(() => {
  const cutouts = new Map()

  function cutout(kind, theme, image, x, y) {
    const w = 418
    const h = { boss: 317, desk: 284, cat: 118 }[kind]
    const piece = document.createElement('canvas')
    piece.width = w
    piece.height = h
    const c = piece.getContext('2d')
    c.drawImage(image, x, y, w, h, 0, 0, w, h)
    const pixels = c.getImageData(0, 0, w, h)
    const rgba = pixels.data
    const rug = kind === 'cat'
    // 沿原图的描边从外向内去掉连通的地板，保留发梢及屏幕支架间的空隙。
    const floor = {
      warm: (r, g, b) => r >= 150 && g >= 62,
      studio: (r, g, b) => r >= 130,
      night: (r, g, b) => b >= 75 || g >= 31
    }[theme]
    const queue = new Int32Array(w * h)
    let tail = 0
    function clear(i) {
      if (rgba[i * 4 + 3]) {
        rgba[i * 4 + 3] = 0
        queue[tail++] = i
      }
    }
    const top = rug ? 5 : 44
    const bottom = rug ? 106 : h - 4
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        if (row < top || row >= bottom || col < 20 || col >= w - 20) clear(row * w + col)
      }
    }
    function visit(i) {
      const p = i * 4
      if (rgba[p + 3] && floor(rgba[p], rgba[p + 1], rgba[p + 2])) clear(i)
    }
    for (let n = 0; n < tail; n++) {
      const i = queue[n]
      visit(i - 1)
      visit(i + 1)
      visit(i - w)
      visit(i + w)
    }
    // 编织地垫和夜景椅背的高光会穿过描边。按同一行的左右轮廓恢复内部。
    function span(row, left, right) {
      const offset = row * w * 4 + 3
      while (left < right && !rgba[offset + left * 4]) left++
      while (right > left && !rgba[offset + right * 4]) right--
      if (rug && theme === 'night' && (row === 28 || row === 29)) right = 354
      if (rug && theme === 'warm' && row === 24) right = 308
      for (let col = left; col <= right; col++) rgba[offset + col * 4] = 255
    }
    if (rug && theme !== 'studio') {
      for (let row = theme === 'night' ? 25 : 19; row < bottom; row++) span(row, 20, 397)
    } else if (kind === 'boss' && theme === 'night') {
      for (let row = 140; row < 210; row++) span(row, 55, 210)
    }
    c.putImageData(pixels, 0, 0)
    c.globalCompositeOperation = 'destination-over'
    c.fillStyle = theme === 'night' ? '#08052066' : '#27142244'
    if (rug) {
      c.beginPath()
      c.ellipse(209, 92, theme === 'warm' ? 126 : 177, 16, 0, 0, Math.PI * 2)
      c.fill()
    } else {
      c.fillRect(35, h - 8, 350, 6)
      for (const foot of [35, 368]) {
        c.fillRect(foot - 5, h - 7, 24, 6)
        c.fillRect(foot, h - 6, 15, 5)
      }
    }
    return piece
  }

  window.paintFurniture = (ctx, kind, theme, image, x, y) => {
    const key = kind + theme
    if (!cutouts.has(key)) cutouts.set(key, cutout(kind, theme, image, x, y))
    ctx.drawImage(cutouts.get(key), 0, 0)
  }
})()
