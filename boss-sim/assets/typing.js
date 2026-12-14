(() => {
  // 各图列的左右食指指尖、末行光标，均相对本工位左上角。
  const anchors = {
    boss:   { warm: [129, 159, 211, 292, 163], studio: [116, 147, 211, 288, 165], night: [120, 152, 211, 293, 165] },
    first:  { warm: [128, 158, 178, 292, 123], studio: [115, 146, 178, 288, 126], night: [119, 149, 178, 293, 126] },
    second: { warm: [127, 158, 174, 292, 119], studio: [114, 146, 174, 288, 122], night: [121, 153, 174, 293, 122] },
    third:  { warm: [127, 158, 174, 292, 119], studio: [115, 146, 174, 288, 122], night: [121, 153, 174, 293, 122] }
  }
  const light = { warm: '#fff2a2', studio: '#bcf9ff', night: '#66fff5' }
  // 正负控制左右手，绝对值为食指起算的指序。空拍让手腕回落。
  const rhythm = [-1, 2, -2, 0, 1, -1, 3, 0, 0, -2, 1, -3, 2, 0, 1, 0, 0, 0,
                  2, -1, 1, -2, 0, 3, -1, 2, 0, 0, -2, 1, -1, 0, 0, 0, 0, 0]

  window.paintTyping = (ctx, kind, theme, t, image, x, y, typing) => {
    const [left, right, tip, cursorX, cursorY] = anchors[kind][theme]
    const beat = Math.floor(t / 135) % rhythm.length
    const finger = typing && rhythm[beat]
    if (finger) {
      const side = Math.sign(finger)
      const index = x + (side < 0 ? left : right)
      const palm = index + side * 10 - 14
      const key = index + side * (Math.abs(finger) - 1) * 7 - 4
      const base = y + tip
      // 先压低手腕，再沿原图指缝单独下压指尖。
      ctx.drawImage(image, palm - 2, base - 17, 32, 21, palm - 2, base - 15, 32, 21)
      ctx.drawImage(image, key, base - 8, 8, 11, key, base - 5, 8, 11)
      ctx.drawImage(image, key, base - 4, 8, 8, key, base + 1, 8, 8)
    }
    const length = typing ? 4 * (rhythm.slice(0,beat+1).filter(Boolean).length % 10) : 0
    ctx.save()
    if (length) {
      ctx.fillStyle = theme === 'night' ? '#fb72f9' : '#62e6e2'
      ctx.fillRect(x + cursorX, y + cursorY - 2, length, 4)
    }
    if (finger || Math.floor(t / 500) % 2 === 0) {
      ctx.fillStyle = light[theme]
      ctx.fillRect(x + cursorX + length + 2, y + cursorY - 4, 4, 8)
    }
    ctx.restore()
  }
})()
