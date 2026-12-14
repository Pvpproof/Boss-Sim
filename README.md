# Boss-Sim 像素办公室

Boss-Sim 是一款本地 Codex 技能。它把当前聊天里的主 Agent 和子 Agent 带进右侧的像素办公室。看一眼桌前的铭牌，就知道谁在做什么。点开工位，还能查看任务、最近进展和交付结果。

指令照常在聊天里发。办公室只读观察，不改变 Agent 的分工。

## 安装与调用

需要 macOS、Codex 桌面应用、Python 3.9 或更高版本，以及可读取的本机会话记录。运行时只用 Python 标准库和浏览器内置功能。

**1. 复制这句话发给 Codex，安装技能。** 只需安装一次。

```text
请用 $skill-installer 安装 https://github.com/Pvpproof/Boss-Sim/tree/main/boss-sim 并指定 --dest "$HOME/.agents/skills"。
```

请保留 `--dest` 参数。技能从 `~/.agents/skills/boss-sim/` 启动，安装器默认使用另一个目录。

**2. 在想查看的聊天里发送下面的指令。** 安装完成后，下一轮对话就可以调用。如果技能列表尚未刷新，请重启 Codex，再打开目标聊天。

```text
$boss-sim
```

办公室只在显式调用时打开。若右侧面板没有自动打开，点击 Codex 返回的本地链接即可。

<details>
<summary>手动安装（可选）</summary>

[下载并解压仓库](https://github.com/Pvpproof/Boss-Sim/archive/refs/heads/main.zip)，在包含 `README.md` 的仓库根目录运行以下命令。

```sh
mkdir -p "$HOME/.agents/skills"
if [ ! -e "$HOME/.agents/skills/boss-sim" ] && [ ! -L "$HOME/.agents/skills/boss-sim" ]; then
  ln -s "$PWD/boss-sim" "$HOME/.agents/skills/boss-sim"
else
  echo "已有同名技能，已跳过。请核对 ~/.agents/skills/boss-sim 的位置。"
fi
```

手动安装会创建符号链接，请保留仓库目录并避免移动它。安装后按上面的第二步调用。

</details>

## 三种办公室主题

在左上角切换主题。下图使用同一组示例姓名和任务，点击图片可查看原图。

| 日系暖阳 | 现代工作室 | 赛博夜景 |
| :---: | :---: | :---: |
| [![日系暖阳，樱花窗景与四个木质工位](docs/images/warm.webp)](docs/images/warm.webp) | [![现代工作室，城市天际线与四个浅色工位](docs/images/studio.webp)](docs/images/studio.webp) | [![赛博夜景，雨夜霓虹与四个发光工位](docs/images/night.webp)](docs/images/night.webp) |

- **四个固定工位**　主管常驻第一席。子 Agent 入座后位置固定，离开后原位熄屏。没有子 Agent 时，其余三席保持空闲。
- **工作记录**　点击右上角「记录」查看全部子 Agent，包括已经离场的成员。即使有超过三名子 Agent 同时工作，也能在这里看到未入座的成员。
- **像素动画**　角色会走到桌前坐下、打字、眨眼，交付后起身离开。支持系统的「减少动态效果」。

## 本地运行

也可以在提供了 `CODEX_THREAD_ID` 的 Codex 终端中直接启动。重复执行会复用当前聊天的服务并输出完整链接。

```sh
python3 -B "$HOME/.agents/skills/boss-sim/scripts/serve.py"
```

在普通终端中，可在命令末尾加 `--thread <当前聊天的 UUID>` 明确指定会话。缺少标识时脚本会停止，不会自行选择最近的聊天。用 `--restart` 原址重启运行中的服务，或用 `--stop` 停止该会话的服务。关闭标签页后停止轮询，本机服务会保留到手动停止或系统退出。

## 数据范围与限制

- 每个服务只监听 `127.0.0.1`，绑定一个聊天。页面不能切换数据源。链接带有随机访问路径，请勿转发。
- 按需只读访问 `CODEX_HOME`（默认 `~/.codex`）下的 `state_5.sqlite` 和 `sessions/`。根据父子关系和会话元数据核对成员，仅展示所绑定的会话及其子 Agent。
- 页面可见时约每 1.5 秒读取一次状态。活动文字来自公开消息和事件类别，可能滞后。动画仅表示近期活动，无法反映精确进度或每次授权等待。
- 不派发任务，不要求额外汇报，不调用模型，办公室不会上传会话数据。页面不显示私有思考、原始工具命令或工具输出。公开消息的短摘录仍可能包含项目内容，分享屏幕前请留意。
- 加密分工正文不可见。没有公开细节时显示任务名或等待提示。本地记录格式变化、权限受限或会话尚未落盘时，可能出现未连接或记录不全。
