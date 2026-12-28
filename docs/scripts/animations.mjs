// Draws the small animations of the docs: pnpm animations
// A scene is 650 × 220 unless it says otherwise, with 30 frames a second. In a list of layers, the first one is on top.
import { readFileSync, writeFileSync } from 'node:fs'

const INK = '#15171f', LIME = '#c6ff3d', LEAF = '#5fc400', WHITE = '#ffffff', PANEL = '#eef0f3', LINE = '#cfd3db', GREY = '#8b90a0'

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
/** The logo around 0, 0. The first of its four colors is the blade at the top. */
const star = (colors, size, turn = 14) => colors.map((c, i) => {
  const blade = group(path([[0, -3.5], [-8.5, -12], [0, -31.5], [8.5, -12]], true), fill(c))
  blade.it[2] = { ...still, r: keys(turn + i * 90), s: keys([(size / 64) * 100, (size / 64) * 100]) }
  return blade
})
/** A star on its way from one point to another, with lines behind it. */
const thrown = (colors, size, from, to, start, end, lines = GREY) => {
  const place = { p: { [start]: from, [end]: to }, o: during(start, end + 1) }
  const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
  return [
    layer(star(colors, size), { ...place, r: { [start]: 0, [end]: 540 } }),
    layer([-0.3, 0, 0.3].map((y) => stripe(-size * (y ? 1.15 : 1.5), y * size, -size * 0.62, y * size, lines, size / 14)), { ...place, r: angle }),
  ]
}
const browser = (x, y, w, h) => [
  ...[0, 1, 2].map((i) => dot(x + 18 + i * 15, y + 15, 8, INK)),
  stripe(x, y + 30, x + w, y + 30, INK),
  group(rect(x, y, w, h, 8), fill(WHITE), stroke(INK, 3)),
]
const beat = (...times) => pulse(112, times)
const pulse = (size, times) =>
  times.length ? Object.fromEntries(times.flatMap((t) => [[t - 4, [100, 100]], [t + 4, [size, size]], [t + 14, [100, 100]]])) : [100, 100]
/** Visible from one frame to another. */
const during = (from, to) => ({ [from - 1]: 0, [from + 3]: 100, [to - 4]: 100, [to]: 0 })

const save = (name, frames, layers, w = 650, h = 220) =>
  writeFileSync(new URL(`../src/animations/${name}.json`, import.meta.url), JSON.stringify({
    v: '5.13.0', nm: name, fr: 30, ip: 0, op: frames, w, h, ddd: 0, assets: [],
    layers: layers.map((l, i) => ({ ddd: 0, ty: 4, ind: i + 1, sr: 1, ao: 0, bm: 0, ip: 0, op: frames, st: 0, ...l })),
  }) + '\n')

// A command is typed, then the build throws a star for every file, like the real output.
{
  const END = 180, rows = [[430, LIME], [330, WHITE], [250, WHITE], [150, WHITE]]
  save('terminal', END, [
    ...rows.map(([x, c], i) => layer(star([c, c, c, c], 24), { p: { [48 + i * 8]: [70, 104 + i * 27], [80 + i * 8]: [70 + x, 104 + i * 27] }, r: { [48 + i * 8]: 0, [80 + i * 8]: 360 }, o: during(48 + i * 8, END - 4) })),
    layer([bar(0, -7, 250, 14, LIME)], { p: [70, 63], s: { 8: [0, 100], 34: [100, 100] }, o: { 0: 100, [END - 8]: 100, [END - 1]: 0 } }),
    layer(star([LIME, LIME, LIME, LIME], 20), { p: [46, 63], s: beat(4, 40) }),
    ...rows.map(([x], i) => layer([stripe(0, 0, x - 16, 0, GREY, 2)], { p: [70, 104 + i * 27], s: { [48 + i * 8]: [0, 100], [80 + i * 8]: [100, 100] }, o: { 0: 60, [END - 8]: 60, [END - 1]: 0 } })),
    layer([...[0, 1, 2].map((i) => dot(42 + i * 17, 32, 9, GREY)), bar(20, 12, 610, 196, INK, 10)]),
  ])
}

// Every framework fits the same star, with its logo in the middle.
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
    [logo(typescript, '#3178c6', 17, 8, 7), logo(javascript, '#f7df1e', 17, -8, -7), bar(-16, -15, 16, 16, '#000000', 0)],
    [logo(react, '#149eca', 34)],
    [logo(preact, '#673ab8', 32)],
    [logo([vue[1]], '#34495e', 29, 0, 2), logo([vue[0]], '#41b883', 29, 0, 2)],
    [logo(svelte, '#ff3e00', 32)],
  ]
  save('frameworks', 150, [
    ...logos.map((shapes, i) => layer([...shapes, group(oval(0, 0, 52), fill(PANEL))], { p: [95 + i * 112, 110], s: beat(18 + i * 22) })),
    ...logos.map((_, i) => layer(star([LEAF, INK, INK, INK], 122), { p: [95 + i * 112, 110], r: { [8 + i * 22]: 0, [30 + i * 22]: 360 } })),
  ])
}

// Many files go into the press, a small folder comes out.
{
  const END = 190, colors = [LEAF, INK, GREY, LEAF, INK, GREY], inAt = (i) => 10 + i * 13
  const card = (c) => [bar(-14, -17, 20, 6, c, 2), bar(-14, -5, 28, 6, LINE, 2), bar(-14, 7, 24, 6, LINE, 2), group(rect(-22, -28, 44, 56, 5), fill(WHITE), stroke(INK, 3))]
  save('build', END, [
    layer(star([LIME, WHITE, WHITE, WHITE], 96), { p: [325, 110], r: { 8: 0, 98: 720 } }),
    layer([bar(-62, -62, 124, 124, INK, 26)], { p: [325, 110], s: beat(...colors.map((_, i) => inAt(i) + 18)) }),
    ...colors.map((c, i) => {
      const from = [55 + (i % 3) * 68, i < 3 ? 66 : 154]
      return layer(card(c), { p: { [inAt(i)]: from, [inAt(i) + 20]: [325, 110] }, s: { [inAt(i) + 8]: [100, 100], [inAt(i) + 20]: [30, 30] }, o: { 0: 100, [inAt(i) + 19]: 100, [inAt(i) + 20]: 0, [END - 14]: 0, [END - 2]: 100 } })
    }).map((l, i) => { l.ks.p.k.at(-1).h = 1; l.ks.p.k.push({ t: END - 14, s: [55 + (i % 3) * 68, i < 3 ? 66 : 154] }); l.ks.s.k.at(-1).h = 1; l.ks.s.k.push({ t: END - 14, s: [100, 100] }); return l }),
    layer([bar(-44, -8, 60, 9, LIME, 3), bar(-44, 9, 40, 9, GREY, 3), group(path([[-62, -48], [-20, -48], [-10, -34], [62, -34], [62, 48], [-62, 48]], true), fill(INK), stroke(INK, 8))],
      { p: { 98: [330, 110], 122: [540, 110] }, s: { 98: [20, 20], 122: [108, 108], 132: [100, 100] }, o: { 0: 0, 97: 0, 100: 100, [END - 12]: 100, [END - 2]: 0 } }),
    layer([stripe(385, 110, 460, 110, LINE)]),
  ])
}

// One save changes the laptop and the phone together.
{
  const flips = [34, 104], flip = (a, b) => ({ [flips[0]]: a, [flips[0] + 8]: b, [flips[1]]: b, [flips[1] + 8]: a })
  const wave = (i) => Object.fromEntries(flips.flatMap((t) => [[t - 22 + i * 7, 15], [t - 14 + i * 7, 100], [t + i * 7, 15]]))
  const arc = (r) => group(path(Array.from({ length: 9 }, (_, n) => { const a = -0.7 + n * 0.175; return [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)] })), stroke(LEAF, 6))
  const page = (scale, w) => [group(rect(-w / 2, -22, w, 44, 7), fill(flip(LIME, LEAF)))]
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
  const targets = [[INK, [505, 72], [210, 24]], [LIME, [446, 122], [92, 52]], [LEAF, [564, 122], [92, 52]]]
  save('styles', END, [
    ...targets.map(([c, to], i) => layer([dot(0, 0, 40, c)], { p: { [at[i]]: [70 + i * 62, 85], [at[i] + 22]: to }, s: { [at[i] + 12]: [100, 100], [at[i] + 22]: [40, 40] }, o: { 0: 100, [at[i] + 21]: 100, [at[i] + 23]: 0 } })),
    ...targets.map(([c, p, [w, h]], i) => layer([group(rect(-w / 2, -h / 2, w, h, 6), fill({ [at[i] + 20]: LINE, [at[i] + 28]: c, [END - 18]: c, [END - 6]: LINE }))], { p, s: beat(at[i] + 24) })),
    ...targets.map(([c], i) => layer([dot(0, 0, 40, c)], { p: [70 + i * 62, 85], s: { [END - 22]: [0, 0], [END - 6]: [100, 100] }, o: { 0: 0, [END - 23]: 0, [END - 22]: 100 } })),
    layer([bar(395, 162, 130, 10, LINE), ...browser(380, 22, 250, 176)]),
    layer([...[GREY, WHITE].map((c, i) => dot(101 + i * 62, 143, 40, c)), ...[0, 1, 2].map((i) => dot(70 + i * 62, 85, 40, LINE)), bar(30, 45, 204, 138, PANEL, 10)]),
    layer([stripe(240, 110, 376, 110, LINE)]),
  ])
}

// The page keeps playing while the worker turns below.
{
  const END = 160
  save('worker', END, [
    ...[0, 1, 2, 3, 4].map((i) => layer([dot(0, 0, 20, i % 2 ? LEAF : INK)], { p: { [i * 28]: [120, 50], [i * 28 + 44]: [610, 50] }, o: during(i * 28, i * 28 + 44) })),
    layer([dot(0, 0, 26, LEAF)], { p: { 104: [330, 156], 128: [330, 50] }, s: { 104: [60, 60], 112: [100, 100], 128: [100, 100], 134: [150, 150] }, o: during(104, 138) }),
    layer(star([LEAF, INK, INK, INK], 104), { p: [330, 156], r: { 0: 0, [END - 1]: 360 } }),
    layer([bar(0, -6, 150, 12, LIME)], { p: [430, 156], s: { 6: [0, 100], 100: [100, 100], 140: [100, 100], 150: [0, 100] } }),
    layer([bar(430, 150, 150, 12, LINE), bar(40, 116, 590, 80, PANEL, 10)]),
    layer([group(rect(24, 32, 64, 36, 6), fill(WHITE), stroke(INK, 3)), stripe(24, 43, 88, 43, INK), stripe(100, 50, 630, 50, LINE)]),
    layer([bar(66, 150, 90, 12, GREY), bar(66, 172, 60, 8, LINE)]),
  ])
}

// Public variables reach the browser. The secret does not.
{
  const END = 170, row = (c, w) => [bar(-w / 2, -9, w, 18, c)]
  const send = (y, t) => ({ [t]: [125, y], [t + 34]: [525, y], [END - 1]: [525, y] })
  save('env', END, [
    layer(row(LEAF, 130), { p: send(80, 12), o: { 0: 100, [END - 10]: 100, [END - 2]: 0 } }),
    layer(row(LIME, 100), { p: send(112, 34), o: { 0: 100, [END - 10]: 100, [END - 2]: 0 } }),
    layer([dot(-42, 0, 10, WHITE), ...row(INK, 120)], { p: { 62: [125, 148], 78: [252, 148], 84: [238, 148], 100: [125, 148] }, r: { 78: 0, 84: -9, 100: 0 } }),
    layer([bar(-8, -74, 16, 74, GREY, 5)], { p: [330, 204], r: { 76: 0, 80: 4, 90: 0 } }),
    layer([bar(322, 18, 16, 46, GREY, 5)]),
    layer([bar(436, 148, 120, 12, LINE), ...browser(410, 22, 224, 176)]),
    layer([bar(44, 46, 60, 10, LINE), group(rect(20, 22, 210, 176, 8), fill(PANEL), stroke(INK, 3))]),
  ])
}

// A picture, some data, a style and a package are all imported by one script.
{
  const END = 170, icon = {
    picture: [group(path([[-24, 16], [-8, -8], [4, 8], [12, -2], [24, 16]], true), fill(INK)), dot(12, -14, 11, WHITE), bar(-28, -26, 56, 46, LIME, 5)],
    data: [bar(-16, -14, 32, 6, WHITE, 2), bar(-16, -3, 20, 6, WHITE, 2), bar(-16, 8, 26, 6, WHITE, 2), bar(-28, -26, 56, 46, INK, 5)],
    style: [dot(-12, -3, 14, LIME), dot(8, -3, 14, WHITE), bar(-28, -26, 56, 46, GREY, 5)],
    box: [stripe(-28, -8, 28, -8, INK, 4), stripe(0, -26, 0, -8, INK, 4), bar(-28, -26, 56, 46, LIME, 5)],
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
  const END = 180, pins = [[478, 74, LIME], [548, 112, WHITE], [470, 146, LIME]]
  save('deploy', END, [
    ...pins.map(([x, y, c], i) => layer([dot(0, -26, 12, INK), group(path([[0, 0], [-15, -20], [-15, -34], [0, -44], [15, -34], [15, -20]], true), fill(c), stroke(INK, 3))], { p: [x, y], s: { [70 + i * 12]: [0, 0], [82 + i * 12]: [120, 120], [90 + i * 12]: [100, 100], [END - 14]: [100, 100], [END - 4]: [0, 0] } })),
    layer([bar(-34, -6, 46, 8, LIME, 3), bar(-34, 9, 30, 8, GREY, 3), group(path([[-48, -38], [-16, -38], [-8, -26], [48, -26], [48, 38], [-48, 38]], true), fill(INK), stroke(INK, 6))],
      { p: { 14: [105, 128], 32: [230, 62], 58: [510, 110] }, s: { 32: [90, 90], 58: [10, 10] }, r: { 14: 0, 32: -10, 58: 12 }, o: { 0: 100, 56: 100, 60: 0 } }),
    layer([bar(-34, -6, 46, 8, LIME, 3), bar(-34, 9, 30, 8, GREY, 3), group(path([[-48, -38], [-16, -38], [-8, -26], [48, -26], [48, 38], [-48, 38]], true), fill(INK), stroke(INK, 6))],
      { p: [105, 128], s: { [END - 24]: [0, 0], [END - 6]: [100, 100] }, o: { 0: 0, [END - 25]: 0, [END - 24]: 100 } }),
    layer([group(oval(510, 110, 70, 176), stroke(LEAF, 3)), stripe(422, 110, 598, 110, LEAF), stripe(434, 66, 586, 66, LEAF), stripe(434, 154, 586, 154, LEAF), group(oval(510, 110, 176), fill(PANEL), stroke(LEAF, 3))]),
    layer([group(path([[105, 128], [230, 62], [510, 110]]), stroke(LINE, 3)), bar(45, 178, 120, 8, LINE)]),
  ])
}

// Options are sliders. Most stay where they are.
{
  const END = 150, moves = [[150, 150], [70, 126], [150, 150], [118, 66], [150, 150], [94, 150]]
  save('faders', END, [
    ...moves.map(([a, b], i) => layer([stripe(-12, 0, 12, 0, INK, 3), group(rect(-24, -13, 48, 26, 5), fill(a === b ? WHITE : LIME), stroke(INK, 3))], { p: a === b ? [90 + i * 94, a] : { [10 + i * 8]: [90 + i * 94, a], [34 + i * 8]: [90 + i * 94, b], [90 + i * 6]: [90 + i * 94, b], [114 + i * 5]: [90 + i * 94, a] } })),
    layer(moves.map((_, i) => stripe(90 + i * 94, 44, 90 + i * 94, 176, INK, 5))),
    layer([bar(20, 12, 610, 196, PANEL, 10)]),
  ])
}

// The hero: every blade of the big star is a file. Thrown stars build the page, then one changed blade changes one part.
{
  const END = 300, center = [330, 300], grey = '#5b6070'
  // The parts belong to the blades at the top, right, bottom and left.
  const parts = [[[1010, 190], [440, 60]], [[1130, 315], [200, 130]], [[1010, 440], [440, 60]], [[890, 315], [200, 130]]]
  const throws = [16, 34, 52, 70], changes = [[128, 1], [174, 3], [220, 0]], land = 22
  const blade = (i) => Object.fromEntries([[0, WHITE], ...changes.filter(([, n]) => n === i).flatMap(([t]) => [[t - 8, WHITE], [t, LIME], [t + 38, LIME], [t + 46, WHITE]]), [END - 1, WHITE]])
  const part = (i) => Object.fromEntries([[0, grey], ...changes.filter(([, n]) => n === i).flatMap(([t]) => [[t + land - 1, grey], [t + land + 1, LIME], [t + 60, LIME], [t + 70, grey]]), [END - 1, grey]])
  const pops = (i) => [throws[i] + land + 4, ...changes.filter(([, n]) => n === i).map(([t]) => t + land + 4)]
  const pages = (i, [w, h]) => i === 1
    ? [group(path([[-70, 38], [-25, -20], [5, 14], [28, -10], [70, 38]], true), fill(INK)), group(rect(-w / 2, -h / 2, w, h, 10), fill(part(i)))]
    : i === 3
      ? [bar(-w / 2, -58, w, 22, part(i), 6), bar(-w / 2, -20, w * 0.85, 12, part(i), 6), bar(-w / 2, 6, w * 0.6, 12, part(i), 6), bar(-w / 2, 36, 90, 28, part(i), 8)]
      : i === 0
        ? [bar(-w / 2, -14, 90, 28, part(i), 8), bar(90, -8, 55, 16, part(i), 8), bar(165, -8, 55, 16, part(i), 8)]
        : [0, 1, 2].map((n) => bar(-w / 2 + n * 153, -h / 2, 134, h, part(i), 10))
  const turns = { 0: 0, 10: 0 }
  throws.forEach((t, i) => { turns[t] = i * 90; turns[t + 10] = (i + 1) * 90 })
  changes.forEach(([t], i) => { turns[t] = 360 + i * 360; turns[t + 16] = 720 + i * 360 })
  save('hero', END, [
    ...throws.flatMap((t, i) => thrown([WHITE, WHITE, WHITE, WHITE], 84, center, parts[i][0], t, t + land, grey)),
    ...changes.flatMap(([t, i]) => thrown([LIME, WHITE, WHITE, WHITE], 96, center, parts[i][0], t, t + land, LIME)),
    layer(star([0, 1, 2, 3].map(blade), 400), { p: center, r: turns }),
    ...parts.map(([p, size], i) => {
      const s = pulse(104, pops(i))
      return layer(pages(i, size), { p, s, o: { [throws[i] + land - 1]: 0, [throws[i] + land + 2]: 100, [END - 20]: 100, [END - 8]: 0 } })
    }),
    layer(parts.map(([[x, y], [w, h]]) => group(rect(x - w / 2, y - h / 2, w, h, 10), stroke('#2b2f3b', 3)))),
    layer([...[0, 1, 2].map((i) => dot(776 + i * 24, 118, 12, grey)), stripe(742, 142, 1278, 142, '#2b2f3b', 3), group(rect(740, 94, 540, 412, 16), fill('#1c1f29'), stroke('#3a3f4d', 4))]),
  ], 1400, 600)
}

// The star of the footer. It turns by one blade, waits, and turns again.
save('star', 160, [layer(star([WHITE, INK, INK, INK], 290), { p: [150, 150], r: Object.fromEntries([0, 1, 2, 3].flatMap((i) => [[i * 40 + 12, i * 90], [i * 40 + 32, (i + 1) * 90]])) })], 300, 300)

// Three saves: each one changes a single part of the page.
{
  const END = 168, saves = [[10, 1], [62, 2], [114, 3]]
  const on = (i, rest, delay) => { const [t] = saves.find(([, n]) => n === i) ?? []; return t === undefined ? rest : { [t + delay]: rest, [t + delay + 5]: LEAF, [t + delay + 32]: LEAF, [t + delay + 40]: rest } }
  const parts = [[[510, 74], [200, 18]], [[570, 124], [80, 56]], [[510, 176], [200, 18]], [[460, 124], [100, 56]]]
  save('update', END, [
    ...saves.flatMap(([t, i]) => thrown([LEAF, INK, INK, INK], 44, [140, 110], parts[i][0], t + 6, t + 26, GREY)),
    layer(star([0, 1, 2, 3].map((i) => on(i, INK, 0)), 190), { p: [140, 110], s: beat(...saves.map(([t]) => t + 4)) }),
    ...parts.map(([p, [w, h]], i) => layer([group(rect(-w / 2, -h / 2, w, h, 6), fill(on(i, LINE, 24)))], { p, s: beat(...saves.filter(([, n]) => n === i).map(([t]) => t + 28)) })),
    layer(browser(385, 14, 250, 192)),
  ])
}

// The browser asks for a file, Subito prepares it, and the page grows by one part.
{
  const END = 170, asks = [8, 58, 108], y = (i) => 84 + i * 40
  save('request', END, [
    ...asks.map((t, i) => layer([dot(0, 0, 14, INK)], { p: { [t]: [250, y(i)], [t + 14]: [400, 110] }, o: during(t, t + 15) })),
    ...asks.map((t, i) => layer([bar(-28, -9, 56, 18, LEAF, 5)], { p: { [t + 26]: [400, 110], [t + 42]: [120, y(i)] }, o: during(t + 26, t + 44) })),
    ...asks.map((t, i) => layer([bar(0, -11, [180, 140, 100][i], 22, [INK, LEAF, GREY][i], 5)], { p: [50, y(i)], s: { [t + 40]: [0, 100], [t + 50]: [100, 100] }, o: { [END - 12]: 100, [END - 3]: 0 } })),
    layer(star([LIME, WHITE, WHITE, WHITE], 96), { p: [410, 110], r: Object.fromEntries(asks.flatMap((t, i) => [[t + 12, i * 360], [t + 30, (i + 1) * 360]])) }),
    layer([bar(348, 48, 124, 124, INK, 26)]),
    layer([0, 1, 2].flatMap((i) => [bar(566, y(i) - 21, 34, 6, LEAF, 2), bar(566, y(i) - 9, 44, 6, LINE, 2)])),
    layer([0, 1, 2].map((i) => group(rect(552, y(i) - 30, 74, 34, 5), fill(WHITE), stroke(INK, 3)))),
    layer([stripe(472, 110, 552, 110, LINE), stripe(280, 110, 348, 110, LINE), ...browser(24, 22, 256, 176)]),
  ])
}

// The star goes past the target and gets stuck in the wall.
{
  const END = 150, hit = 34
  save('missed', END, [
    layer(star([LEAF, INK, INK, INK], 74), { p: { 8: [-50, 150], [hit]: [588, 44] }, r: { 8: 0, [hit]: 700, [hit + 4]: 712, [hit + 9]: 694, [hit + 15]: 704, [hit + 22]: 700 }, o: { 0: 100, [END - 10]: 100, [END - 2]: 0 } }),
    layer([stripe(-12, -16, -18, -30, GREY, 4), stripe(-26, 0, -42, 0, GREY, 4), stripe(-14, 18, -22, 30, GREY, 4)], { p: [566, 48], o: during(hit, hit + 26) }),
    layer([dot(0, 0, 26, INK), dot(0, 0, 66, WHITE), dot(0, 0, 106, INK), group(oval(0, 0, 140), fill(WHITE), stroke(INK, 4))], { p: [440, 128] }),
    layer([bar(600, 8, 26, 204, INK, 5), bar(30, 205, 570, 7, LINE, 3), stripe(412, 190, 398, 206, INK, 6), stripe(468, 190, 482, 206, INK, 6)]),
  ])
}
