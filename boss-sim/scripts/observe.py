"""Read the bound Codex thread's public events and verified descendants on demand."""
from contextlib import closing
import json
import os
from pathlib import Path
import re
import sqlite3
from threading import Lock


def excerpt(text, limit=150):
    """Only short, plain-language excerpts. Never expose code, links or credentials."""
    if not text:
        return ''
    if text.startswith('<realtime_delegation>'):
        match = re.search(r'<input>(.*?)</input>', text, re.S)
        text = match[1] if match else ''
    text = re.split(r'\n# Files mentioned|\n<|\x60\x60\x60', text)[0].strip()
    if text.startswith(('<', '# AGENTS.md', 'gAAAAA', '::', '{', '$ ')):
        return ''
    text = re.sub(r'^\[(STATUS|COMPLETE)\]\s*|\*\*', '', text)
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text)
    text = re.sub(r'`[^`]*`|(?:[a-z]+://|/Users/|/private/|~/)\S+', '…', text)
    text = ' '.join(text.split())
    if re.search(r'(?i)(?:api[_ -]?key|secret|bearer\b|token\b|password|passwd|authorization|cookie|private key|密钥|密码|口令|令牌|验证码|凭据|\b(?:curl|sudo|ssh|bash|zsh|export|printenv)\b|sk-[a-z0-9_-]+|[a-z0-9_+=/-]{32,}|^(?:git|rm|sh|python3?|node|npm|cat|rg|ls)\s)', text):
        return '含敏感或命令内容，已隐藏'
    return text[:limit] + ('…' if len(text) > limit else '')


def card(tid, name):
    return dict(id=tid, name=name, status='unknown', task='', progress='',
                result='', updatedAt='')


def action_label(item):
    # Only emit categorical descriptions. Never forward command text or tool output.
    if item['type'] != 'CommandExecution':
        return {'FileChange': '已处理文件变更', 'McpToolCall': '已调用工具', 'ImageView': '已查看图片'}[item['type']]
    for part in item.get('parsed_cmd', []):
        label = {'read': '已读取文件', 'search': '已搜索项目内容', 'list_files': '已查看文件列表'}.get(part['type'])
        if label:
            return label
        if re.match(r'^(?:pytest|python3? -m (?:pytest|unittest)|(?:npm|cargo|go) test|node --test)\b', part.get('cmd','')):
            return '已运行测试'
        if re.match(r'^(?:node --check|python3? -m py_compile)\b', part.get('cmd','')):
            return '已执行语法检查'
    return '已执行本地命令'


class Log:
    def __init__(self, tid, path, parent, agent_path):
        self.path, self.parent = path, parent
        self.agent_path = agent_path or '/root'
        name = self.agent_path.rsplit('/', 1)[-1].replace('_', ' ').replace('-', ' ')
        self.data = card(tid, excerpt(name.title(), 60) if parent else 'Codex')
        self.offset = 0
        self.turn = None
        self.commentary = ''
        self.valid = False

    def read(self):
        with self.path.open('rb') as stream:
            stream.seek(self.offset)
            for line in stream:
                if not line.endswith(b'\n'):
                    break  # A record may still be in the process of being written.
                if self.offset == 0:
                    meta = json.loads(line)
                    payload = meta['payload']
                    if meta['type'] != 'session_meta' or payload['id'] != self.data['id']:
                        return
                    if self.parent:
                        source = payload.get('source')
                        if not isinstance(source, dict):
                            return
                        spawn = source.get('subagent', {}).get('thread_spawn', {})
                        if spawn.get('parent_thread_id') != self.parent:
                            return
                    self.valid = True
                self.offset += len(line)
                if b'"event_msg"' in line:
                    row = json.loads(line)
                    if row['type'] == 'event_msg':
                        self.event(row['payload'], row['timestamp'])

    def event(self, event, stamp):
        kind = event['type']
        data = self.data
        if kind == 'task_started':
            # Forked logs include ancestor turns. Only start at this agent's own turn.
            origin = event.get('turn_attribution', {}).get('initiating_agent_path')
            if self.parent and origin != self.agent_path.rsplit('/', 1)[0]:
                return
            self.turn = event['turn_id']
            self.commentary = ''
            data.update(status='running', task='', progress='', result='', updatedAt=stamp)
            return
        if not self.turn or event.get('turn_id', self.turn) != self.turn:
            return
        if kind == 'item_completed' and event['thread_id'] == data['id']:
            item = event['item']
            what = item['type']
            if what == 'SubAgentActivity' and item['kind'] == 'started':
                if not self.commentary:
                    data['progress'] = '已启动子任务'
            elif what in ('UserMessage', 'AgentMessage'):
                txt = ' '.join(c['text'] for c in item['content'] if c.get('type') in ('text','Text'))
                if what == 'UserMessage' and not self.parent:
                    data['task'] = excerpt(txt)
                elif item.get('phase') == 'commentary':
                    self.commentary = data['progress'] = excerpt(txt)
                elif item.get('phase') == 'final_answer':
                    data['result'] = excerpt(txt, 200)
                else:
                    return
            elif what in ('CommandExecution', 'FileChange', 'McpToolCall', 'ImageView'):
                if not self.commentary:
                    data['progress'] = action_label(item)
            else:
                return
        elif kind == 'task_complete':
            data['status'] = 'completed'
            data['result'] = excerpt(event.get('last_agent_message'), 200) or data['result']
        elif kind in ('turn_aborted', 'task_aborted', 'task_failed'):
            data['status'] = 'failed' if kind == 'task_failed' else 'stopped'
        else:
            return
        data['updatedAt'] = stamp


class Observer:
    def __init__(self, thread_id, home=None):
        self.thread_id = thread_id
        self.home = Path(home or os.environ.get('CODEX_HOME') or Path.home()/'.codex').resolve()
        self.logs = {}
        self.lock = Lock()

    def snapshot(self):
        with self.lock:
            main = card(self.thread_id, 'Codex')
            result = {'connected': False, 'main': main, 'agents': []}
            try:
                with closing(sqlite3.connect((self.home/'state_5.sqlite').as_uri()+'?mode=ro',
                                             uri=True, timeout=0.3)) as db:
                    rows = db.execute('''
                        WITH RECURSIVE family(id, parent) AS (
                            SELECT ?, NULL
                            UNION SELECT child_thread_id, parent_thread_id
                              FROM thread_spawn_edges JOIN family ON parent_thread_id=family.id
                        )
                        SELECT t.id, parent, rollout_path, agent_path
                        FROM family JOIN threads t ON family.id=t.id
                    ''', (self.thread_id,)).fetchall()
            except sqlite3.Error:
                return result
            verified = set()
            for tid, parent, filename, agent_path in rows:
                if parent and parent not in verified:
                    continue
                path = Path(filename).resolve()
                if not path.is_relative_to(self.home/'sessions') or not path.name.endswith('-'+tid+'.jsonl'):
                    continue
                log = self.logs.get(tid)
                try:
                    if not log or log.path != path or path.stat().st_size < log.offset:
                        log = self.logs[tid] = Log(tid, path, parent, agent_path)
                    log.read()
                except (OSError, ValueError, KeyError):
                    continue
                if not log.valid:
                    continue
                verified.add(tid)
                info = log.data.copy()
                if not parent:
                    result.update(connected=True, main=info)
                else:
                    # The assignment body may be encrypted. Show only the public task name.
                    info['task'] = info['task'] or '任务名 · ' + info['name']
                    result['agents'].append(info)
            return result
