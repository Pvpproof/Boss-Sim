(() => {
  const room = new Image(), vacant = new Image()
  room.src = 'office.png'
  vacant.src = 'vacant.png'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const strips = { window:[0,259], boss:[259,317], first:[576,284], second:[860,284], third:[860,284], cat:[1136,118] }
  const columns = { warm:0, studio:1, night:2 }
  const floor = document.createElement('canvas')
  floor.id = 'floor'
  floor.setAttribute('aria-hidden', 'true')
  document.querySelector('#room').prepend(floor)
  function drawFloor() {
    const width = document.querySelector('.cat').getBoundingClientRect().width
    floor.width = Math.round(418 * floor.clientWidth / width)
    floor.height = Math.round(418 * floor.clientHeight / width)
    window.paintFloor(floor.getContext('2d'),document.documentElement.dataset.theme,floor.width,floor.height)
  }
  window.addEventListener('resize',() => requestAnimationFrame(drawFloor))
  document.querySelector('#theme').addEventListener('change',() => requestAnimationFrame(drawFloor))
  document.addEventListener('DOMContentLoaded',drawFloor)
  const eyes = {
    boss: [[126,161],[114,148],[118,152]],
    first: [[125,160],[113,147],[117,151]],
    second: [[123,156],[112,145],[118,151]],
    third: [[123,157],[112,146],[119,152]]
  }

  function blink(ctx, kind, column, x, t) {
    const time = t % 9700
    if (!(time < 185 || (time >= 4280 && time < 4440) || (time >= 4590 && time < 4700))) return
    const boss = kind === 'boss'
    const top = boss ? 373 : kind === 'first' ? 664 : 937
    const w = boss ? 7 : 10
    for (const center of eyes[kind][column]) {
      const cx = center + x
      // Stay inside the spectacle rims and below the fringe.
      ctx.fillStyle = '#ffe1bd'
      ctx.fillRect(cx - w, top + 2, w * 2, boss ? 13 : 16)
      ctx.fillRect(cx - w + 2, top, w * 2 - 4, 4)
      ctx.fillStyle = '#422430'
      ctx.fillRect(cx - w + 2, top + 9, 2 * w - 4, 3)
      ctx.fillRect(cx - w, top + 7, 3, 3)
      ctx.fillRect(cx + w - 3, top + 7, 3, 3)
    }
  }

  // The figures are cut out of the original sheet. Only the figure and the
  // interior of the display are drawn over the permanent empty workstation.
  const silhouettes = {
    first: new Path2D('M-10 4 H2 L13 11 L28 16 L34 26 L32 36 L49 43 L56 53 L54 61 L49 67 L62 77 L67 86 V99 L61 105 L51 111 L42 114 L42 124 L33 132 L43 143 L61 168 V181 L56 184 H-56 L-61 180 V169 L-45 148 L-34 132 L-42 124 L-46 114 L-56 111 L-67 102 L-69 86 L-65 76 L-55 67 L-64 55 L-60 44 L-40 36 L-42 27 L-37 17 L-30 11 L-18 8Z'),
    second: new Path2D('M-4 8 L15 7 L7 16 L35 16 L32 27 L51 35 L44 44 L49 51 L61 59 L51 67 L56 78 L47 83 L42 94 L35 102 L26 108 L38 115 L45 125 L48 135 L61 152 L65 171 L61 179 H-58 L-64 171 L-63 153 L-53 136 L-46 121 L-29 108 L-43 100 L-54 91 L-55 83 L-64 80 L-58 67 L-69 61 L-54 46 L-61 35 L-46 32 L-40 27 L-45 18 L-20 17Z'),
    third: new Path2D('M-14 11 L7 11 L18 21 L31 27 L41 38 L49 52 L58 61 L49 68 L55 77 L47 84 L44 95 L29 108 L42 123 L46 137 L62 157 L64 170 L56 179 H-56 L-64 170 L-61 155 L-47 134 L-41 117 L-29 108 L-49 95 L-54 85 L-65 77 L-59 68 L-69 60 L-55 47 L-60 36 L-47 33 L-35 23 L-13 16Z')
  }
  const screens = [[250,68,94,62], [234,62,121,74], [240,62,120,74]]
  const stagger = { first:0, second:135, third:270 }
  const gate = 2920
  const coat = {
    first:  ['#fff5de','#ffe4c4','#dc946e','#aa654b'],
    second: ['#595071','#352f50','#292339','#171628'],
    third:  ['#fff398','#ffc52b','#ed8d19','#9d471f']
  }

  // Room coordinates along the turn around the left corner of the desk.
  // The reverse path ends at the keyboard. The walking figure has its own
  // torso, swinging sleeves, shifting hips and two articulated legs.
  function walk(ctx, kind, col, image, x, y, t, margin) {
    const chair = [142,130,134][col]
    const path = [[820,chair,247],[990,chair-5,241],[1140,102,241],[1390,51,242],
      [1650,0,246],[1840,-12,253],[2110,-14,266],[2280,-23,271],
      [2500,-61,271],[gate,-margin-81,270]]
    const k = path.findIndex(p => p[0] >= t)
    if (k < 1) return
    const [start,sx,sy] = path[k-1], [end,ex,ey] = path[k]
    const f = (t-start)/(end-start)
    const cx = Math.round(sx+(ex-sx)*f)
    const floor = Math.round(sy+(ey-sy)*f)
    const step = (chair-cx+Math.max(0,floor-246)*1.8)*Math.PI/43
    const sway = Math.round(2*Math.sin(step))
    const rise = Math.round(3*Math.abs(Math.sin(step)))
    const [light,cloth,shade,edge] = coat[kind]
    const ink = '#201928'
    const silver = kind === 'second'
    const neck = kind === 'first' ? 130 : 109
    ctx.save()
    // Everything below the desk top is behind the furniture until it clears
    // the left edge. The shadow moves on the floor, independent of the feet.
    const top = y+(kind === 'first' ? 173 : 169)
    ctx.beginPath()
    ctx.moveTo(x-margin,y-8)
    ctx.lineTo(x+230,y-8)
    ctx.lineTo(x+230,top)
    ctx.lineTo(x+47,top)
    ctx.lineTo(x+28,top+26)
    ctx.lineTo(x+28,top+42)
    ctx.lineTo(x+34,top+42)
    ctx.lineTo(x+34,y+284)
    ctx.lineTo(x-margin,y+284)
    ctx.clip()
    ctx.translate(x+cx,y+floor-244)
    function box(color,l,b,w,h) {
      ctx.fillStyle = color
      ctx.fillRect(l,b,w,h)
    }
    function oval(color,u,v,rx,ry) {
      ctx.fillStyle=color
      for (let j=-ry;j<ry;j+=2) {
        const d=Math.round(rx*Math.sqrt(1-((j+1)/ry)**2))
        ctx.fillRect(u-d,v+j,d*2,2)
      }
    }
    function segment(color,x1,y1,x2,y2,r) {
      const n=Math.ceil(Math.max(Math.abs(y2-y1),Math.abs(x2-x1))/2)
      for(let j=0;j<=n;j++) box(color,Math.round(x1+(x2-x1)*j/n)-r,Math.round(y1+(y2-y1)*j/n)-r,2*r,2*r)
    }
    oval('#24182e36',-6,244,51,8)
    oval('#25183629',-1,244,38,5)
    for (const side of [-1,1]) {
      const swing = Math.round(10*side*Math.sin(step))
      const lift = Math.round(12*Math.max(0,-side*Math.cos(step)))
      const heel = side*17+swing
      const knee = side*17+Math.round(swing*.38)-Math.round(lift*.55)
      const sole = 244-lift
      if (lift<3) oval('#180e26a8',heel-3,244,18,3)
      for(const [c,r] of [[ink,12],['#3d3755',10],['#514868',7]]) {
        segment(c,side*16+sway,189-rise,knee,207-lift/2,r)
        segment(c,knee,207-lift/2,heel,sole-17,r)
      }
      box('#302944',knee-8,206-Math.floor(lift/2),10,3)
      box('#696184',knee-8,209-Math.floor(lift/2),6,2)
      box(ink,heel-13,sole-17,26,16)
      box(ink,heel-20,sole-12,30,12)
      box('#fff3d9',heel-10,sole-15,20,10)
      box('#e7dbcd',heel-17,sole-10,24,7)
      box(edge,heel-10,sole-13,16,5)
      box('#fffced',heel-16,sole-9,8,3)
      box('#b98d82',heel-16,sole-5,25,2)
    }
    ctx.translate(sway,-rise)
    // Stepped shoulders, fitted hem and hood/knit details.
    box(ink,-32,neck,64,194-neck)
    box(ink,-37,neck+12,74,178-neck)
    box(shade,-33,neck+10,66,177-neck)
    box(cloth,-28,neck,56,187-neck)
    box(edge,-30,187,60,4)
    box(light,-25,neck+15,4,158-neck)
    if (kind === 'first') {
      for (let n=-20;n<=20;n+=8) box(shade,n,neck+18,2,165-neck)
      box(light,-24,181,48,4)
    } else {
      box(shade,-20,167,40,14)
      box(cloth,-16,164,32,14)
      box(light,-2,neck+12,4,63)
      box(light,-17,neck+20,3,22)
      box(light,14,neck+20,3,17)
    }
    // Original collar, embroidered trim and drawstrings.
    ctx.drawImage(image,x+chair-29,y+neck-4,58,160-neck,-29,neck-4,58,160-neck)
    if (kind !== 'first') {
      for (const side of [-1,1]) {
        box('#ffe7aa',side*13-1,143,3,11)
        box('#a45e31',side*13-2,154,5,3)
      }
    }
    for(const side of [-1,1]) {
      const swing = Math.round(-side*12*Math.sin(step))
      const elbow=side*40+Math.round(swing*.4)
      const wrist=side*35+swing
      const palm=181-Math.round(Math.abs(swing)*.7)
      for(const [c,r] of [[ink,11],[shade,8],[cloth,6]]) {
        segment(c,side*26,neck+14,elbow,157,r)
        segment(c,elbow,157,wrist,palm-6,r)
      }
      segment(light,side*31,neck+15,elbow,154,2)
      box(edge,elbow-6,158,9,2)
      box(light,elbow-5,160,6,2)
      if(silver) {
        box('#ffca5d',elbow-4,151,8,3)
        box('#fff6b0',elbow-1,148,3,9)
      }
      oval(ink,wrist,palm+3,10,12)
      oval('#ed9972',wrist,palm+3,8,9)
      oval('#ffdfbd',wrist-1,palm+1,7,7)
      box('#ffd2a2',wrist-side*6-2,palm,5,6)
      box(edge,wrist-10,palm-10,20,6)
      box(light,wrist-8,palm-10,14,3)
    }
    // Preserve the exact hair, face and accessories. End the mask at the jaw.
    ctx.translate(Math.round(2*Math.sin(step)),0)
    ctx.clip(silhouettes[kind])
    ctx.beginPath()
    ctx.moveTo(-72,0)
    ctx.lineTo(72,0)
    ctx.lineTo(72,neck-10)
    ctx.lineTo(34,neck-10)
    ctx.lineTo(16,neck+3)
    ctx.lineTo(-18,neck+3)
    ctx.lineTo(-37,neck-10)
    ctx.lineTo(-72,neck-10)
    ctx.clip()
    ctx.drawImage(image,x+chair-72,y,144,neck+4,-72,0,144,neck+4)
    ctx.restore()
  }

  function actor(ctx,kind,col,image,x,y,elapsed,margin) {
    if (elapsed>820) return walk(ctx,kind,col,image,x,y,elapsed,margin)
    const cx=x+[142,130,134][col]
    ctx.save()
    ctx.translate(cx,y+(elapsed>670 ? 3 : 0))
    ctx.clip(silhouettes[kind])
    ctx.drawImage(image,cx-72,y,144,186,-72,0,144,186)
    ctx.restore()
  }

  function monitor(ctx, kind, col, image, x, y, power, result) {
    if (power <= 0) return
    const [left,top,w,h] = screens[col]
    const sx = x + left, sy = y + top - (kind === 'first' ? 0 : 4)
    const midX = sx + Math.floor(w/2), midY = sy + h/2
    const half = Math.max(1,Math.round(h*power/2))
    ctx.save()
    ctx.beginPath()
    ctx.rect(sx,midY-half,w,half*2)
    ctx.clip()
    if (result) {
      const success = result === 'completed'
      ctx.fillStyle = success ? '#134943' : '#512f35'
      ctx.fillRect(sx,sy,w,h)
      ctx.fillStyle = success ? '#8dffb4' : '#ffd183'
      const glyph = success ? ['0000001','0000011','1000110','1101100','0111000','0010000']
        : result === 'failed' ? ['0110','0110','0110','0110','0000','0110'] : ['11011','11011','11011','11011','11011','11011']
      glyph.forEach((row,j) => {
        for (let i=0;i<row.length;i++) if (row[i]==='1') {
          ctx.fillRect(midX + (i-row.length/2)*6,midY + (j-3)*6,6,6)
        }
      })
    } else {
      ctx.drawImage(image,sx,y+top-(kind==='first'?0:6),w,h,sx,sy,w,h)
    }
    if (power < 1) {
      ctx.fillStyle = '#c1ffff'
      ctx.fillRect(sx,midY-half,w,2)
      ctx.fillRect(sx,midY+half-2,w,2)
    }
    ctx.restore()
  }

  function glints(ctx, col, x, y, ms) {
    const [left,top,w] = screens[col]
    const frame = Math.floor(ms/100)
    for (let i=0; i<3; i++) {
      const r = [0,2,4,6,3,1,0][frame-i] || 0
      if (!r) continue
      const px = x+left+[9,w-12,w-26][i], py = y+top-13-i*5-frame*3
      ctx.fillStyle = '#fff6a4'
      ctx.fillRect(px-r,py-2,r*2,4)
      ctx.fillRect(px-2,py-r,4,r*2)
      ctx.fillStyle = '#fff'
      ctx.fillRect(px-2,py-2,4,4)
    }
  }

  let nextOffset = 0
  function mount(node, kind) {
    const canvas = document.createElement('canvas')
    const [y,h] = strips[kind]
    canvas.width = 418
    canvas.height = h
    if (kind in silhouettes) {
      // Walk in at the room edge, not at the narrower edge of the desk.
      const extend = () => {
        const width = node.getBoundingClientRect().width
        const extra = (document.querySelector('#room').clientWidth-width)/2
        canvas.width = 418 + Math.round(extra * 418 / width)
        canvas.style.cssText = 'left:auto;width:' + (100 * canvas.width / 418) + '%;aspect-ratio:' + canvas.width + '/284'
        canvas.getContext('2d').imageSmoothingEnabled = false
        canvas.draw?.(performance.now())
      }
      extend()
      window.addEventListener('resize',extend)
    }
    canvas.setAttribute('aria-hidden', 'true')
    node.append(canvas)
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    const offset = (nextOffset++ * 1627) % 9700
    canvas.draw = now => {
      const theme = document.documentElement.dataset.theme
      const col = columns[theme], x = col * 418
      const image = kind === 'third' ? vacant : room
      ctx.resetTransform()
      ctx.clearRect(0,0,canvas.width,h)
      if (!room.naturalWidth || !vacant.naturalWidth) return
      const base = kind === 'second' || kind === 'third' ? 4 : 0
      const margin = canvas.width - 418
      if (kind !== 'window') {
        ctx.save()
        ctx.translate(margin,0)
        if (kind in silhouettes) window.paintFurniture(ctx,'desk',theme,vacant,x,576)
        else window.paintFurniture(ctx,kind,theme,room,x,y)
        ctx.restore()
      }
      ctx.translate(margin-x,base-y)
      if (kind === 'cat' || kind === 'window') {
        if (!reduced.matches) window.paintAmbient(ctx,kind,theme,now,image,x,y)
        return
      }
      if (!canvas.person) return
      if (kind !== 'boss') {
        const departing = canvas.exit != null
        const elapsed = now - (departing ? canvas.exit : canvas.enter)
        const travel = reduced.matches ? 0 : departing ? elapsed : gate-elapsed
        actor(ctx,kind,col,image,x,y,travel,margin)
        const power = reduced.matches ? 1 : Math.min(1, (960-travel)/280)
        monitor(ctx,kind,col,image,x,y,power,departing && canvas.status)
        if (departing && canvas.status === 'completed' && !reduced.matches) glints(ctx,col,x,y,elapsed)
        if (travel>670 || departing || power < 1) return
      }
      if (reduced.matches) return
      blink(ctx,kind,col,x,now + offset)
      if (node.classList.contains('running')) {
        window.paintTyping(ctx,kind,theme,now+offset,image,x,y,node.classList.contains('typing'))
      }
    }
    return canvas
  }

  window.animateSeat = (node, kind, agent) => {
    const canvas = node.querySelector('canvas') || mount(node,kind)
    const now = performance.now()
    const id = agent?.id
    if (canvas.person !== id) {
      canvas.person = id
      canvas.enter = now
      canvas.exit = null
    }
    if (node.classList.contains('depart')) canvas.exit ??= now
    else if (canvas.exit != null) {
      // A resumed agent keeps the same seat and reverses any step away.
      canvas.enter = now - stagger[kind] - Math.max(0,gate-(now-canvas.exit))
      canvas.exit = null
    }
    canvas.status = agent?.status
    const ongoing = agent?.status === 'running'
    const waiting = ongoing && /等待(?:你|您|用户)(?:的)?(?:确认|回复|授权|批准)/.test(agent.progress)
    node.classList.toggle('typing',ongoing && !waiting && Date.now()-Date.parse(agent.updatedAt)<25000)
    node.dataset.rest = waiting ? '等确认' : agent?.status === 'completed' && kind === 'boss' ? '待命' : ''
    canvas.draw(now)
  }
  for (const kind of ['window','cat']) mount(document.querySelector('.' + kind),kind)
  let timer
  function tick() {
    clearTimeout(timer)
    if (document.hidden) return
    const now = performance.now()
    for (const canvas of document.querySelectorAll('.slice canvas')) canvas.draw(now)
    if (!reduced.matches) timer = setTimeout(tick,65)
  }
  document.addEventListener('visibilitychange',tick)
  document.querySelector('#theme').addEventListener('change',() => requestAnimationFrame(tick))
  reduced.addEventListener('change',tick)
  room.addEventListener('load',tick)
  vacant.addEventListener('load',tick)
  tick()
})()
