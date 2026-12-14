(() => {
  const desks = document.querySelector('#desks')
  const connection = document.querySelector('#connection')
  const history = document.querySelector('#history')
  const records = document.querySelector('#records')
  const theme = document.querySelector('#theme')
  const statuses = { running: '工作中', completed: '已完成', failed: '失败', stopped: '已停止', idle: '空闲', unknown: '状态未知' }
  let main, members = [], selected, timer, pending = false

  theme.value = localStorage.getItem('boss-sim-theme') || 'warm'
  document.documentElement.dataset.theme = theme.value
  theme.onchange = () => {
    document.documentElement.dataset.theme = theme.value
    localStorage.setItem('boss-sim-theme', theme.value)
  }

  function inspect(agent) {
    if (history.open) history.close()
    selected = agent.id
    window.openComputer(agent)
  }

  function renderRecords() {
    const all = [...members].sort((a, b) =>
      Number(b.status === 'running') - Number(a.status === 'running') || b.updatedAt.localeCompare(a.updatedAt))
    const rows = all.map(agent => {
      const row = document.createElement('button')
      const name = document.createElement('strong')
      const status = document.createElement('span')
      const summary = document.createElement('small')
      name.textContent = agent.name
      status.textContent = statuses[agent.status]
      summary.textContent = agent.result || agent.progress || agent.task || '暂无记录'
      row.append(name, status, summary)
      row.onclick = () => inspect(agent)
      return row
    })
    if (!rows.length) {
      const empty = document.createElement('p')
      empty.textContent = '暂无子 Agent 工作记录'
      rows.push(empty)
    }
    records.replaceChildren(...rows)
  }

  document.querySelector('#historyButton').onclick = () => {
    renderRecords()
    history.showModal()
  }

  // Only extract a short clause from this person's already filtered public text.
  function activity(agent) {
    if (!agent) return ''
    if (agent.status !== 'running') return statuses[agent.status] || '暂无进展'
    const action = /^(正在|准备|检查|核对|验证|调整|修改|整理|测试|确认|修复|排查|实现|更新|绘制|编写|分析|阅读|查看|设计|优化|处理|对比|补充|添加|生成|提取|录制|切换|部署|定位|调查|等待)/
    for (const source of [agent.progress, agent.task]) {
      if (!source || /^(任务名 · |含敏感或命令内容|已执行本地命令|已调用工具)/.test(source)) continue
      const parts = source.split(/[。！？；，,\n]/).map(s => s.trim()
        .replace(/^(现在|接下来)?我(正在|会|将|先|再)?/, (_, time, verb) =>
          verb === '会' || verb === '将' ? '准备' : verb === '正在' ? verb : ''))
      const line = parts.find(s => action.test(s)) || parts[0]
      if (line && !/[<>$|{}=]/.test(line)) {
        const text = source === agent.task ? '任务 · ' + line : line
        return text.length > 13 ? text.slice(0,12) + '…' : text
      }
    }
    return ['已执行本地命令','已调用工具'].includes(agent.progress) ? agent.progress : '等待进展'
  }

  const seats = ['boss', 'first', 'second', 'third'].map(kind => {
    const button = document.createElement('button')
    button.className = 'slice empty ' + kind
    button.dataset.id = ''
    button.disabled = true
    button.innerHTML = '<span class="badge"><span class="plate"></span><span class="activity"></span></span>'
    const seat = { kind, button, agent: null, departure: 0 }
    button.onclick = () => inspect(seat.agent)
    desks.append(button)
    return seat
  })
  const staff = seats.slice(1)

  const office = document.querySelector('.office')
  const toolbar = document.querySelector('.toolbar')

  function fitRoom() {
    const width = document.documentElement.clientWidth
    const height = window.innerHeight - toolbar.offsetHeight
    // 四排固定同一比例，保留窗沿和完整的猫垫。
    const view = Math.min(76, height * .1)
    const scale = (seats.length * 284 + 118) / 418
    const size = Math.floor(Math.min(width, 418, Math.max(165, Math.min(width * .70, (height - view) / scale))))
    const roomWidth = Math.min(width, Math.max(418, size + 100))
    const remaining = height - size * scale
    office.style.width = roomWidth + 'px'
    office.style.setProperty('--size', size + 'px')
    office.style.setProperty('--view', Math.floor(Math.min(roomWidth * 259 / 418, Math.max(view, remaining))) + 'px')
  }
  window.addEventListener('resize', fitRoom)
  fitRoom()

  function assign(seat, agent) {
    clearTimeout(seat.departure)
    seat.departure = 0
    seat.agent = agent
  }

  function renderDesks() {
    seats[0].agent = main
    for (const seat of staff) {
      if (!seat.agent) continue
      const current = members.find(a => a.id === seat.agent.id)
      if (['completed', 'failed', 'stopped'].includes(current?.status)) {
        seat.agent = current
        if (!seat.departure) {
          seat.departure = setTimeout(() => {
            assign(seat, null)
            renderDesks()
          }, 3000)
        }
      } else {
        assign(seat, current?.status === 'running' ? current : null)
      }
    }
    for (const agent of members) {
      if (agent.status !== 'running' || staff.some(s => s.agent?.id === agent.id)) continue
      const seat = staff.find(s => !s.agent) || staff.find(s => s.departure)
      if (!seat) break
      assign(seat, agent)
    }
    for (const { kind, button, agent, departure } of seats) {
      button.dataset.id = agent?.id || ''
      button.disabled = !agent
      button.classList.toggle('empty', !agent)
      button.classList.toggle('running', agent?.status === 'running')
      button.classList.toggle('depart', !!departure)
      button.querySelector('.plate').textContent = agent?.name || ''
      button.querySelector('.activity').textContent = activity(agent)
      button.setAttribute('aria-label', agent?.name || '空位')
      button.title = agent ? agent.name + ' · 查看电脑' : ''
      window.animateSeat(button, kind, agent)
    }
  }

  function applyState(data) {
    connection.classList.toggle('online', data.connected)
    connection.textContent = data.connected ? '已连接' : '未连接'
    main = data.main
    const previous = members
    members = data.connected ? data.agents : []
    renderDesks()
    if (history.open && JSON.stringify(previous) !== JSON.stringify(members)) renderRecords()
    const detail = [main, ...members].find(a => a.id === selected)
    if (detail) window.updateComputer(detail)
    else if (selected && !data.connected) window.updateComputer({ id: selected, name: '未连接', status: 'unknown' })
  }

  async function refresh() {
    clearTimeout(timer)
    if (document.hidden || pending) return
    pending = true
    let data
    try {
      const response = await fetch('./state', { cache: 'no-store' })
      if (!response.ok) throw Error('offline')
      data = await response.json()
    } catch {
      data = { connected: false, main: { id: 'main', name: 'Codex', status: 'unknown' }, agents: [] }
    } finally {
      pending = false
      if (!document.hidden) timer = setTimeout(refresh, 1500)
    }
    applyState(data)
  }
  document.addEventListener('visibilitychange', refresh)
  refresh()
})()
