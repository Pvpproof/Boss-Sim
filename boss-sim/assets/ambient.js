(() => {
  function sleep(ctx, t, image, x, y) {
    // Only the upper back rises. The face, curled tail and rug stay still.
    const lift = [0, 0, 1, 2, 3, 3, 2, 2, 1, 1, 0, 0][Math.floor(t / 300) % 12]
    if (lift) {
      for (const [left, top, width, bottom, rise] of [
        [153, 25, 7, 40, 1], [160, 16, 11, 42, Math.ceil(lift / 2)],
        [171, 4, 54, 24, lift], [171, 24, 37, 40, lift],
        [225, 9, 11, 16, Math.ceil(lift / 2)]
      ]) {
        ctx.drawImage(image, x + left, y + top, width, bottom - top,
          x + left, y + top - rise, width, bottom - top)
      }
    }
    const twitch = [0, 2, 3, 1, 0, 0, 2, 0][Math.floor((t + 400) % 10800 / 100)]
    if (twitch) {
      ctx.drawImage(image, x + 210, y + 21, 18, 18, x + 210, y + 21 + twitch, 18, 18)
    }
  }

  function petals(ctx, t) {
    for (let i = 0; i < 6; i++) {
      const f = (t / (5200 + i * 340) + i * .37) % 1
      const x = Math.round(226 + i * 22 + 42 * f + 12 * Math.sin(10 * f + i))
      const y = Math.round(48 + 179 * f)
      if (Math.abs(x - 300) < 8 || Math.abs(y - 89) < 6 || (x > 344 && (y < 110 || y > 177))) continue
      const width = Math.sin(18 * f + i) > 0 ? 5 : 3
      ctx.fillStyle = '#f289af'
      ctx.fillRect(x, y + 1, width, 3)
      ctx.fillStyle = '#fff1fa'
      ctx.fillRect(x + 1, y, width, 2)
      ctx.fillRect(x + width, y - 1, 2, 2)
    }
  }

  function birds(ctx, t) {
    const f = t % 16000 / 5400
    if (f > 1) return
    for (let i = 0; i < 3; i++) {
      const x = Math.round(129 + 245 * f - i * 16)
      const y = Math.round(108 + [0, -8, 6][i] - 6 * f + 3 * Math.sin(f * 8 + i))
      if (x < 144 || x > 330 || Math.abs(x - 210) < 8 || Math.abs(x - 275) < 8) continue
      const wing = [-2, -1, 1, 0, -1][Math.floor(t / 130 + i) % 5]
      ctx.fillStyle = '#375278'
      ctx.fillRect(x, y, 3, 2)
      ctx.fillRect(x - 2, y + wing, 3, 2)
      ctx.fillRect(x + 2, y + wing, 3, 2)
    }
  }

  function rain(ctx, t) {
    for (let i = 0; i < 38; i++) {
      const x = 126 + (i * 67) % 281
      const y = 104 + Math.floor((t * (.076 + (i % 5) * .014) + i * 43) % 122)
      if (Math.abs(x - 294) < 6 || Math.abs(y - 186) < 6 ||
          (x > 346 && y < 135) || (x > 356 && y > 181)) continue
      ctx.fillStyle = i % 3 ? '#61c8ff66' : '#82eeff9c'
      ctx.fillRect(x, y, 1, 4 + i % 6)
    }
    if (t % 3600 < 500) {
      ctx.fillStyle = '#baffff'
      ctx.fillRect(264, 112, 2, 5)
    }
  }

  window.paintAmbient = (ctx, kind, theme, t, image, x, y) => {
    if (kind === 'cat') return sleep(ctx, t, image, x, y)
    ctx.save()
    ctx.translate(x, y)
    if (theme === 'warm') petals(ctx, t)
    else if (theme === 'studio') birds(ctx, t)
    else rain(ctx, t)
    ctx.restore()
  }
})()

window.paintFloor = (ctx, theme, width, height) => {
  const [base, wood, light, strength] = {
    warm:   [[244, 154, 84], [1, 1, .69], [39, 72, 60], 1],
    studio: [[218, 206, 221], [.53, .5, .32], [26, 32, 33], .38],
    night:  [[52, 55, 136], [.31, .33, .52], [3, 36, 46], .23]
  }[theme]
  // Keep the grain fixed when windows move or themes change.
  let seed = 719
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const floor = ctx.createImageData(width, height)
  const pixels = floor.data
  const middle = width / 2
  const sides = Float32Array.from({ length: width }, (_, x) => 15 * ((x - middle) / middle) ** 4)
  const clamp = n => Math.max(0, Math.min(1, n))
  let row = 0
  while (row < height) {
    const size = Math.floor(7 + random() * 4 + row / height * 2)
    const grain = new Float32Array(width * size)
    // Staggered end joints and short, tapered fibres inside each plank.
    for (let start = -Math.floor(random() * 250); start < width;) {
      const end = start + Math.floor(168 + random() * 250)
      const tone = (random() - .5) * 7
      for (let i = 0; i < size; i++) {
        const line = tone + (random() - .5) * 4
        const seam = i === 0 ? -16 : i === 1 ? 7 : i === size - 1 ? -5 : 0
        for (let x = Math.max(0, start); x < Math.min(width, end); x++) {
          grain[i * width + x] = line + seam + (x === start ? -14 : x === start + 1 ? 5 : 0)
        }
      }
      start = end
    }
    for (let k = 0; k < width * .09; k++) {
      const i = 1 + Math.floor(random() * (size - 2))
      const start = Math.floor(random() * width)
      const len = 3 + Math.floor(random() ** 2 * 44)
      const delta = (random() - .56) * 18
      for (let j = 0; j < len && start + j < width; j++) {
        grain[i * width + start + j] += delta * (1 - Math.abs(2 * j / len - 1))
      }
    }
    for (let y = row; y < Math.min(height, row + size); y++) {
      const depth = y / height
      const glow = Math.exp(-y / 405)
      const penumbra = 2 + y * .035
      const wall = 35 * Math.exp(-y / 12) + 7 * depth
      const offset = Math.round(.64 * y) - middle - 75
      const bar = clamp((Math.abs(y - 94) - 6) / penumbra)
      const beam = strength * bar * Math.exp(-y / 248)
      for (let x = 0; x < width; x++) {
        // Project a single window down to the left, softening its mullions with distance.
        const u = x + offset
        const edge = clamp((122 + penumbra - Math.abs(u)) / penumbra)
        const frame = clamp((Math.abs(u - 16) - 5) / penumbra)
        const halo = .47 * glow / (1 + (u / 180) ** 2)
        const shine = edge * frame * beam + halo
        const tone = grain[(y - row) * width + x] + (random() - .5) * 4 - wall - sides[x]
        const p = (y * width + x) * 4
        pixels[p] = base[0] + wood[0] * tone + light[0] * shine
        pixels[p+1] = base[1] + wood[1] * tone + light[1] * shine
        pixels[p+2] = base[2] + wood[2] * tone + light[2] * shine
        pixels[p+3] = 255
      }
    }
    row += size
  }
  ctx.putImageData(floor, 0, 0)
}
