(() => {
  const labels = {
    running: '工作中', completed: '已完成', failed: '执行失败',
    stopped: '已停止', idle: '待命', unknown: '状态未知'
  };
  const dialog = document.createElement('dialog');
  dialog.id = 'computer';
  dialog.setAttribute('aria-labelledby', 'pc-name');
  dialog.innerHTML = `
    <div class="pc-top">
      <button type="button" autofocus>
        <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
          <path fill="currentColor" d="M0 5h2V3h2V1h2v2H4v2h10v2H4v2h2v2H4V9H2V7H0Z"/>
        </svg>办公室
      </button>
      <span>本机 · 只读</span>
    </div>
    <div class="pc-screen">
      <div class="pc-line"><strong role="status"></strong><time></time></div>
      <h2 id="pc-name"></h2>
      <div class="pc-content" tabindex="0" aria-label="任务详情">
        <section><h3>任务</h3><p></p></section>
        <section><h3>最近进展</h3><p></p></section>
        <section><h3>交付结果</h3><p></p></section>
      </div>
    </div>
    <div class="pc-base" aria-hidden="true">BOSS SIM</div>`;
  document.body.append(dialog);
  const name = dialog.querySelector('h2');
  const status = dialog.querySelector('strong');
  const time = dialog.querySelector('time');
  const [task, progress, result] = dialog.querySelectorAll('p');
  const content = dialog.querySelector('.pc-content');
  dialog.querySelector('button').onclick = () => dialog.close();

  function put(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function render(agent) {
    const { updatedAt } = agent;
    dialog.dataset.status = agent.status;
    put(name, agent.name);
    put(status, labels[agent.status] || labels.unknown);
    put(time, updatedAt ? new Date(updatedAt).toLocaleTimeString('zh-CN', { hour12: false }) : '');
    time.title = updatedAt ? new Date(updatedAt).toLocaleString('zh-CN') : '';
    put(task, agent.task || '暂无任务记录');
    put(progress, agent.progress || '暂无公开进展');
    progress.parentElement.hidden = !!agent.result && (!agent.progress || agent.progress === agent.result);
    put(result, agent.result || '暂无结果记录');
    result.parentElement.hidden = !agent.result && agent.status !== 'completed';
  }

  window.openComputer = agent => {
    dialog.dataset.id = agent.id;
    render(agent);
    dialog.showModal();
    content.scrollTop = 0;
  };
  window.updateComputer = agent => {
    if (dialog.open && dialog.dataset.id === agent.id) render(agent);
  };
})();
