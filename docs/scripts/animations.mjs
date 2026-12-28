// Draws the small animations of the docs: pnpm animations
// Every scene is 650 × 220 and 30 frames a second. In a list of layers, the first one is on top.
import { readFileSync, writeFileSync } from 'node:fs'

const INK = '#1d1a4b', YELLOW = '#f8cb2e', WHITE = '#ffffff', PANEL = '#f1f0f9', LINE = '#c9c6e0'
const LINK = '#3b2fc4', LILAC = '#8f85ff', CORAL = '#ff7a59'

const rgb = (hex) => [1, 3, 5].map((i) => +(parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).concat(1)
/** A plain value, or keyframes such as { 0: [10, 20], 30: [50, 20] }. */
const keys = (value) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return { a: 0, k: value }
  const list = Object.entries(value).map(([t, s]) => [+t, [s].flat()]).sort((a, b) => a[0] - b[0])
  return { a: 1, k: list.map(([t, s], i) => (i === list.length - 1 ? { t, s } : { t, s, i: { x: 0.45, y: 1 }, o: { x: 0.55, y: 0 } })) }
}
const still = { ty: 'tr', p: keys([0, 0]), a: keys([0, 0]), s: keys([100, 100]), r: keys(0), o: keys(100) }
const group = (...items) => ({ ty: 'gr', it: [...items, still] })
const color = (c) => keys(typeof c === 'string' ? rgb(c) : Object.fromEntries(Object.entries(c).map(([t, hex]) => [t, rgb(hex)])))
const fill = (c) => ({ ty: 'fl', c: color(c), o: keys(100), r: 1 })
const stroke = (c, width) => ({ ty: 'st', c: color(c), o: keys(100), w: keys(width), lc: 2, lj: 2 })
const rect = (x, y, w, h, r = 0) => ({ ty: 'rc', d: 1, p: keys([x + w / 2, y + h / 2]), s: keys([w, h]), r: keys(r) })
const oval = (x, y, w, h = w) => ({ ty: 'el', d: 1, p: keys([x, y]), s: keys([w, h]) })
const path = (points, closed = false) => {
  const zero = points.map(() => [0, 0])
  return { ty: 'sh', ks: { a: 0, k: { c: closed, v: points, i: zero, o: zero } } }
}
const bar = (x, y, w, h, c, r = 4) => group(rect(x, y, w, h, r), fill(c))
const dot = (x, y, size, c) => group(oval(x, y, size), fill(c))
const stripe = (x1, y1, x2, y2, c, width = 3) => group(path([[x1, y1], [x2, y2]]), stroke(c, width))
const layer = (shapes, { p = [0, 0], s = [100, 100], r = 0, o = 100 } = {}) =>
  ({ shapes, ks: { p: keys(p), a: keys([0, 0]), s: keys(s), r: keys(r), o: keys(o) } })
/** A note whose head is at 0, 0. */
const note = (c) => {
  const head = group(oval(0, 0, 32, 23), fill(c))
  head.it[2] = { ...still, r: keys(-22) }
  return [head, stripe(14, -5, 14, -62, c, 4), group(path([[14, -62], [30, -44], [28, -30]]), stroke(c, 5))]
}
const browser = (x, y, w, h) => [
  ...[0, 1, 2].map((i) => dot(x + 18 + i * 15, y + 15, 8, INK)),
  stripe(x, y + 30, x + w, y + 30, INK),
  group(rect(x, y, w, h, 8), fill(WHITE), stroke(INK, 3)),
]
const beat = (...times) => Object.fromEntries(times.flatMap((t) => [[t - 4, [100, 100]], [t + 4, [112, 112]], [t + 14, [100, 100]]]))
/** Visible from one frame to another. */
const during = (from, to) => ({ [from - 1]: 0, [from + 3]: 100, [to - 4]: 100, [to]: 0 })

const save = (name, frames, layers) =>
  writeFileSync(new URL(`../src/animations/${name}.json`, import.meta.url), JSON.stringify({
    v: '5.13.0', nm: name, fr: 30, ip: 0, op: frames, w: 650, h: 220, ddd: 0, assets: [],
    layers: layers.map((l, i) => ({ ddd: 0, ty: 4, ind: i + 1, sr: 1, ao: 0, bm: 0, ip: 0, op: frames, st: 0, ...l })),
  }) + '\n')

// A command is typed, then the build shows up as notes on lines, like the real output.
{
  const END = 180, rows = [[430, YELLOW], [330, CORAL], [250, LILAC], [150, WHITE]]
  save('terminal', END, [
    ...rows.map(([x, c], i) => layer([dot(0, 0, 18, c)], { p: { [48 + i * 8]: [70, 104 + i * 27], [80 + i * 8]: [70 + x, 104 + i * 27] }, o: during(48 + i * 8, END - 4) })),
    layer([bar(0, -7, 250, 14, YELLOW)], { p: [70, 63], s: { 8: [0, 100], 34: [100, 100] }, o: { 0: 100, [END - 8]: 100, [END - 1]: 0 } }),
    layer([dot(0, 0, 14, CORAL)], { p: [46, 63], s: beat(4, 40) }),
    ...rows.map((_, i) => layer([stripe(0, 0, 510, 0, LILAC, 2)], { p: [70, 104 + i * 27], s: { [42 + i * 6]: [0, 100], [60 + i * 6]: [100, 100] }, o: { 0: 60, [END - 8]: 60, [END - 1]: 0 } })),
    layer([...[0, 1, 2].map((i) => dot(42 + i * 17, 32, 9, LILAC)), bar(20, 12, 610, 196, INK, 10)]),
  ])
}

// Every framework is a note in the same tune, with its logo in the head.
{
  // Outlines from simple-icons, 24 × 24 each.
  const outlines = JSON.parse(readFileSync(new URL('logos.json', import.meta.url), 'utf8'))
  const logo = (paths, c, size, x = 0, y = 0) => {
    const drawing = group(...paths.map((k) => ({ ty: 'sh', ks: { a: 0, k: { c: true, ...k } } })), fill(c))
    drawing.it[drawing.it.length - 1] = { ...still, a: keys([12, 12]), p: keys([x, y]), s: keys([(size / 24) * 100, (size / 24) * 100]) }
    return drawing
  }
  const { javascript, typescript, react, preact, vue, svelte } = outlines
  const logos = [
    [logo(typescript, '#3178c6', 21, 10, 9), logo(javascript, '#f7df1e', 21, -10, -9), bar(-20, -19, 20, 20, '#000000', 0)],
    [logo(react, '#149eca', 44)],
    [logo(preact, '#673ab8', 42)],
    [logo([vue[1]], '#34495e', 38, 0, 3), logo([vue[0]], '#41b883', 38, 0, 3)],
    [logo(svelte, '#ff3e00', 42)],
  ]
  const heights = [134, 110, 158, 98, 134]
  save('frameworks', 150, [
    ...logos.map((shapes, i) => {
      const x = 95 + i * 112, y = heights[i], t = 12 + i * 22
      return layer([...shapes, group(oval(0, 0, 64), fill(WHITE), stroke(INK, 4)), stripe(32, 0, 32, -76, INK, 5)], {
        p: { [t]: [x, y], [t + 9]: [x, y - 18], [t + 20]: [x, y] }, r: { [t]: 0, [t + 9]: i % 2 ? 8 : -8, [t + 20]: 0 },
      })
    }),
    layer([0, 1, 2, 3, 4].map((i) => stripe(20, 62 + i * 24, 630, 62 + i * 24, INK, 2))),
  ])
}

// Many files go into the press, a small folder comes out.
{
  const END = 190, colors = [LINK, CORAL, LILAC, LINK, CORAL, LILAC], inAt = (i) => 10 + i * 13
  const card = (c) => [bar(-14, -17, 20, 6, c, 2), bar(-14, -5, 28, 6, LINE, 2), bar(-14, 7, 24, 6, LINE, 2), group(rect(-22, -28, 44, 56, 5), fill(WHITE), stroke(INK, 3))]
  save('build', END, [
    layer(note(INK), { p: [320, 136], s: beat(...colors.map((_, i) => inAt(i) + 18)) }),
    layer([bar(-62, -68, 124, 136, YELLOW, 10)], { p: [325, 110], s: beat(...colors.map((_, i) => inAt(i) + 18)) }),
    ...colors.map((c, i) => {
      const from = [55 + (i % 3) * 68, i < 3 ? 66 : 154]
      return layer(card(c), { p: { [inAt(i)]: from, [inAt(i) + 20]: [325, 110] }, s: { [inAt(i) + 8]: [100, 100], [inAt(i) + 20]: [30, 30] }, o: { 0: 100, [inAt(i) + 19]: 100, [inAt(i) + 20]: 0, [END - 14]: 0, [END - 2]: 100 } })
    }).map((l, i) => { l.ks.p.k.at(-1).h = 1; l.ks.p.k.push({ t: END - 14, s: [55 + (i % 3) * 68, i < 3 ? 66 : 154] }); l.ks.s.k.at(-1).h = 1; l.ks.s.k.push({ t: END - 14, s: [100, 100] }); return l }),
    layer([bar(-44, -8, 60, 9, YELLOW, 3), bar(-44, 9, 40, 9, LILAC, 3), group(path([[-62, -48], [-20, -48], [-10, -34], [62, -34], [62, 48], [-62, 48]], true), fill(INK), stroke(INK, 8))],
      { p: { 98: [330, 110], 122: [540, 110] }, s: { 98: [20, 20], 122: [108, 108], 132: [100, 100] }, o: { 0: 0, 97: 0, 100: 100, [END - 12]: 100, [END - 2]: 0 } }),
    layer([stripe(385, 110, 460, 110, LINE)]),
  ])
}

// One save changes the laptop and the phone together.
{
  const flips = [34, 104], flip = (a, b) => ({ [flips[0]]: a, [flips[0] + 8]: b, [flips[1]]: b, [flips[1] + 8]: a })
  const wave = (i) => Object.fromEntries(flips.flatMap((t) => [[t - 22 + i * 7, 15], [t - 14 + i * 7, 100], [t + i * 7, 15]]))
  const arc = (r) => group(path(Array.from({ length: 9 }, (_, n) => { const a = -0.7 + n * 0.175; return [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)] })), stroke(LINK, 6))
  const page = (scale, w) => [group(rect(-w / 2, -22, w, 44, 7), fill(flip(YELLOW, CORAL)))]
  save('phone', 140, [
    layer(page(1, 120), { p: [160, 128], s: beat(...flips.map((t) => t + 4)) }),
    layer([bar(75, 70, 110, 10, LINE), ...browser(40, 22, 240, 150), group(path([[18, 184], [302, 184], [286, 202], [34, 202]], true), fill(INK), stroke(INK, 6))]),
    ...[0, 1, 2].map((i) => layer([arc(34 + i * 28)], { p: [310, 108], o: wave(i) })),
    layer(page(1, 62), { p: [520, 128], s: beat(...flips.map((t) => t + 4)) }),
    layer([bar(490, 58, 60, 9, LINE), bar(490, 76, 40, 9, LINE), bar(508, 24, 24, 6, INK, 3), group(rect(472, 12, 96, 196, 14), fill(WHITE), stroke(INK, 5))]),
  ])
}

// Colors leave the palette and land on the page.
{
  const END = 170, at = [14, 40, 66]
  const targets = [[INK, [505, 72], [210, 24]], [CORAL, [446, 122], [92, 52]], [LINK, [564, 122], [92, 52]]]
  save('styles', END, [
    ...targets.map(([c, to], i) => layer([dot(0, 0, 40, c)], { p: { [at[i]]: [70 + i * 62, 85], [at[i] + 22]: to }, s: { [at[i] + 12]: [100, 100], [at[i] + 22]: [40, 40] }, o: { 0: 100, [at[i] + 21]: 100, [at[i] + 23]: 0 } })),
    ...targets.map(([c, p, [w, h]], i) => layer([group(rect(-w / 2, -h / 2, w, h, 6), fill({ [at[i] + 20]: LINE, [at[i] + 28]: c, [END - 18]: c, [END - 6]: LINE }))], { p, s: beat(at[i] + 24) })),
    ...targets.map(([c], i) => layer([dot(0, 0, 40, c)], { p: [70 + i * 62, 85], s: { [END - 22]: [0, 0], [END - 6]: [100, 100] }, o: { 0: 0, [END - 23]: 0, [END - 22]: 100 } })),
    layer([bar(395, 162, 130, 10, LINE), ...browser(380, 22, 250, 176)]),
    layer([...[LILAC, YELLOW].map((c, i) => dot(101 + i * 62, 143, 40, c)), ...[0, 1, 2].map((i) => dot(70 + i * 62, 85, 40, LINE)), bar(30, 45, 204, 138, PANEL, 10)]),
    layer([stripe(240, 110, 376, 110, LINE)]),
  ])
}

// The page keeps playing while the worker turns below.
{
  const END = 160, gear = Array.from({ length: 32 }, (_, n) => { const a = (n * Math.PI) / 16, r = n % 4 < 2 ? 44 : 33; return [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)] })
  save('worker', END, [
    ...[0, 1, 2, 3, 4].map((i) => layer([dot(0, 0, 20, i % 2 ? LINK : INK)], { p: { [i * 28]: [120, 50], [i * 28 + 44]: [610, 50] }, o: during(i * 28, i * 28 + 44) })),
    layer([dot(0, 0, 26, CORAL)], { p: { 104: [330, 156], 128: [330, 50] }, s: { 104: [60, 60], 112: [100, 100], 128: [100, 100], 134: [150, 150] }, o: during(104, 138) }),
    layer([dot(0, 0, 26, YELLOW), group(path(gear, true), fill(INK), stroke(INK, 5))], { p: [330, 156], r: { 0: 0, [END - 1]: 360 } }),
    layer([bar(0, -6, 150, 12, YELLOW)], { p: [430, 156], s: { 6: [0, 100], 100: [100, 100], 140: [100, 100], 150: [0, 100] } }),
    layer([bar(430, 150, 150, 12, LINE), bar(40, 116, 590, 80, PANEL, 10)]),
    layer([group(rect(24, 32, 64, 36, 6), fill(WHITE), stroke(INK, 3)), stripe(24, 43, 88, 43, INK), stripe(100, 50, 630, 50, LINE)]),
    layer([bar(66, 150, 90, 12, LILAC), bar(66, 172, 60, 8, LINE)]),
  ])
}

// Public variables reach the browser. The secret does not.
{
  const END = 170, row = (c, w) => [bar(-w / 2, -9, w, 18, c)]
  const send = (y, t) => ({ [t]: [125, y], [t + 34]: [525, y], [END - 1]: [525, y] })
  save('env', END, [
    layer(row(LINK, 130), { p: send(80, 12), o: { 0: 100, [END - 10]: 100, [END - 2]: 0 } }),
    layer(row(YELLOW, 100), { p: send(112, 34), o: { 0: 100, [END - 10]: 100, [END - 2]: 0 } }),
    layer([dot(-42, 0, 10, WHITE), ...row(CORAL, 120)], { p: { 62: [125, 148], 78: [252, 148], 84: [238, 148], 100: [125, 148] }, r: { 78: 0, 84: -9, 100: 0 } }),
    layer([bar(-8, -74, 16, 74, INK, 5)], { p: [330, 204], r: { 76: 0, 80: 4, 90: 0 } }),
    layer([bar(322, 18, 16, 46, INK, 5)]),
    layer([bar(436, 148, 120, 12, LINE), ...browser(410, 22, 224, 176)]),
    layer([bar(44, 46, 60, 10, LINE), group(rect(20, 22, 210, 176, 8), fill(PANEL), stroke(INK, 3))]),
  ])
}

// A picture, some data, a style and a package are all imported by one script.
{
  const END = 170, icon = {
    picture: [group(path([[-24, 16], [-8, -8], [4, 8], [12, -2], [24, 16]], true), fill(INK)), dot(12, -14, 11, YELLOW), bar(-28, -26, 56, 46, CORAL, 5)],
    data: [bar(-16, -14, 32, 6, WHITE, 2), bar(-16, -3, 20, 6, WHITE, 2), bar(-16, 8, 26, 6, WHITE, 2), bar(-28, -26, 56, 46, LINK, 5)],
    style: [dot(-12, -3, 14, YELLOW), dot(8, -3, 14, CORAL), bar(-28, -26, 56, 46, LILAC, 5)],
    box: [stripe(-28, -8, 28, -8, INK, 4), stripe(0, -26, 0, -8, INK, 4), bar(-28, -26, 56, 46, YELLOW, 5)],
  }
  const from = [[70, 62], [70, 162], [580, 62], [580, 162]]
  save('imports', END, [
    ...Object.values(icon).map((shapes, i) => {
      const t = 12 + i * 22, y = 62 + i * 32
      return layer(shapes, { p: { [t]: from[i], [t + 20]: [270, y], [END - 20]: [270, y], [END - 2]: from[i] }, s: { [t + 6]: [120, 120], [t + 20]: [42, 42], [END - 20]: [42, 42], [END - 2]: [120, 120] }, r: { [t]: 0, [t + 10]: i % 2 ? 12 : -12, [t + 20]: 0 } })
    }),
    ...[0, 1, 2, 3].map((i) => layer([bar(0, -6, [100, 76, 110, 88][i], 12, LINE)], { p: [296, 60 + i * 32], s: { [26 + i * 22]: [0, 100], [40 + i * 22]: [100, 100], [END - 22]: [100, 100], [END - 10]: [0, 100] } })),
    layer([group(rect(235, 20, 190, 180, 8), fill(PANEL), stroke(INK, 3))]),
    layer([...from.map(([x, y]) => stripe(x, y, 325, 110, LINE, 2))]),
  ])
}

// The finished folder flies to a host, and people can open it.
{
  const END = 180, pins = [[478, 74, CORAL], [548, 112, YELLOW], [470, 146, LILAC]]
  save('deploy', END, [
    ...pins.map(([x, y, c], i) => layer([dot(0, -26, 12, INK), group(path([[0, 0], [-15, -20], [-15, -34], [0, -44], [15, -34], [15, -20]], true), fill(c), stroke(INK, 3))], { p: [x, y], s: { [70 + i * 12]: [0, 0], [82 + i * 12]: [120, 120], [90 + i * 12]: [100, 100], [END - 14]: [100, 100], [END - 4]: [0, 0] } })),
    layer([bar(-34, -6, 46, 8, YELLOW, 3), bar(-34, 9, 30, 8, LILAC, 3), group(path([[-48, -38], [-16, -38], [-8, -26], [48, -26], [48, 38], [-48, 38]], true), fill(INK), stroke(INK, 6))],
      { p: { 14: [105, 128], 32: [230, 62], 58: [510, 110] }, s: { 32: [90, 90], 58: [10, 10] }, r: { 14: 0, 32: -10, 58: 12 }, o: { 0: 100, 56: 100, 60: 0 } }),
    layer([bar(-34, -6, 46, 8, YELLOW, 3), bar(-34, 9, 30, 8, LILAC, 3), group(path([[-48, -38], [-16, -38], [-8, -26], [48, -26], [48, 38], [-48, 38]], true), fill(INK), stroke(INK, 6))],
      { p: [105, 128], s: { [END - 24]: [0, 0], [END - 6]: [100, 100] }, o: { 0: 0, [END - 25]: 0, [END - 24]: 100 } }),
    layer([group(oval(510, 110, 70, 176), stroke(LINK, 3)), stripe(422, 110, 598, 110, LINK), stripe(434, 66, 586, 66, LINK), stripe(434, 154, 586, 154, LINK), group(oval(510, 110, 176), fill(PANEL), stroke(LINK, 3))]),
    layer([group(path([[105, 128], [230, 62], [510, 110]]), stroke(LINE, 3)), bar(45, 178, 120, 8, LINE)]),
  ])
}

// Options are sliders. Most stay where they are.
{
  const END = 150, moves = [[150, 150], [70, 126], [150, 150], [118, 66], [150, 150], [94, 150]]
  save('faders', END, [
    ...moves.map(([a, b], i) => layer([stripe(-12, 0, 12, 0, INK, 3), group(rect(-24, -13, 48, 26, 5), fill(a === b ? LILAC : [YELLOW, CORAL, YELLOW][i >> 1]), stroke(INK, 3))], { p: a === b ? [90 + i * 94, a] : { [10 + i * 8]: [90 + i * 94, a], [34 + i * 8]: [90 + i * 94, b], [90 + i * 6]: [90 + i * 94, b], [114 + i * 5]: [90 + i * 94, a] } })),
    layer(moves.map((_, i) => stripe(90 + i * 94, 44, 90 + i * 94, 176, INK, 5))),
    layer([0, 1, 2, 3, 4].map((i) => stripe(40, 58 + i * 26, 610, 58 + i * 26, LINE, 2))),
    layer([bar(20, 12, 610, 196, PANEL, 10)]),
  ])
}
