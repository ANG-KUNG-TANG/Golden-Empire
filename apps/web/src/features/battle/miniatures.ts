import { clamp, smooth, impact } from './playback'

export type Context = CanvasRenderingContext2D
const tau = 2 * Math.PI
const edge = '#291e16'
const gold = '#e5a33a'
const gleam = '#ffed99'
const iron = '#475465'
const steel = '#d8e5e9'
export function oval(
  c: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string | CanvasGradient,
  outline?: string,
  weight = 1,
) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, tau)
  c.fillStyle = fill
  c.fill()
  if (outline) {
    c.strokeStyle = outline
    c.lineWidth = weight
    c.stroke()
  }
}
function shape(c: Context, d: number[], fill: string | CanvasGradient, stroke?: string, width = 1) {
  c.beginPath()
  c.moveTo(d[0], d[1])
  for (let i = 2; i < d.length; i += 2) c.lineTo(d[i], d[i + 1])
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}
export function line(c: Context, d: number[], stroke: string | CanvasGradient, width: number) {
  c.beginPath()
  c.moveTo(d[0], d[1])
  for (let i = 2; i < d.length; i += 2) c.lineTo(d[i], d[i + 1])
  c.strokeStyle = stroke
  c.lineWidth = width
  c.stroke()
}
function shade(c: Context, x: number, y: number, x2: number, y2: number, ...colors: string[]) {
  const gradient = c.createLinearGradient(x, y, x2, y2)
  colors.forEach((color, i) => {
    gradient.addColorStop(i / (colors.length - 1), color)
  })
  return gradient
}
export function shadow(c: Context, x: number, y: number, w: number, h: number) {
  for (let k = 0; k < 3; k++)
    oval(c, x + k * 1.4, y + k * 0.5, w * (0.7 + k * 0.2), h * (0.7 + k * 0.2), '#1e180f38')
}
export function standard(
  c: Context,
  time: number,
  enemy: boolean,
  royal = false,
  goal = false,
  regional = false,
  violet = false,
) {
  const pole = goal ? 47 : 52
  line(c, [0, 1, 0, -pole - 1], edge, 2.65)
  line(c, [-0.35, 0, -0.35, -pole - 2], gold, 1.1)
  shape(c, [-2, -pole, 0, -pole - 6, 2, -pole, 0, -pole + 3], gleam, '#723713', 0.85)
  c.save()
  c.translate(0, -pole + 1)
  const cloth = violet
    ? ['#a28ac5', '#634386', '#361f59', '#8661a8']
    : regional
      ? ['#afeada', '#118a80', '#08443f', '#20b0a5']
      : enemy
        ? ['#fe6736', '#ae1e10', '#79140e', '#ec3216']
        : goal
          ? ['#fdcd4d', '#f99c0f', '#cc6300', '#ffe76c']
          : ['#43deea', '#147dbc', '#103676', '#27a9ef']
  const wind = (p: number) => Math.sin(time * 4.2 + p) * 1.3
  const a = wind(2),
    b = wind(4),
    h = wind(5)
  shape(
    c,
    [0, 0, -9, a - 1, -17, b, -25, h - 1, -21, h + 7, -25, h + 15, -15, b + 15, -8, a + 13, 0, 15],
    shade(c, 0, 0, -25, 4, ...cloth),
    edge,
    1.3,
  )
  line(c, [0, 0, -9, a - 1, -17, b, -25, h - 1], gleam, 0.85)
  line(c, [0, 14, -8, a + 12, -15, b + 14, -24, h + 14], gold, 1)
  const symbol = royal || goal ? gleam : '#fffbde'
  if (violet) {
    shape(c, [-17, a + 11, -13, a + 7, -11, a + 1, -9, a + 7, -5, a + 11], gleam)
  } else if (regional) {
    line(c, [-18, a + 11, -11, a + 4, -4, a + 11], gleam, 2)
    line(c, [-14, a + 11, -11, a + 8, -8, a + 11], gold, 1.4)
  } else if (enemy) {
    line(c, [-7, 3 + a, -15, 11 + a], symbol, 1.7)
    line(c, [-7, 11 + a, -15, 3 + a], symbol, 1.7)
  } else {
    shape(c, [-11, 2 + a, -6, 7 + a, -11, 11 + a, -16, 7 + a], symbol)
    oval(c, -11, 7 + a, 1.8, 1.8, goal ? '#9d430c' : '#16547a')
  }
  c.restore()
}

export type Motion = {
  time: number
  walk: number
  stride: number
  attack: number
  hurt: number
  fall: number
  direction: number
  slope: number
  hp: number
  initialHp: number
  loss: number
}

function soldier(
  c: Context,
  m: Motion,
  side: boolean,
  chief: boolean,
  spear: boolean,
  bow: boolean,
  index: number,
  kit: string[] = [],
  mounted = false,
  violet = false,
  firearm = false,
  crew = false,
  reload = false,
) {
  const clock = m.time * 3 + index * 2.7
  const step = m.stride + index * 0.9
  const stride = Math.sin(step) * m.walk
  const p = m.attack - (index % 3) * 0.017
  const windup = smooth(p / 0.29) - smooth((p - 0.29) / 0.13)
  const cut = smooth((p - 0.3) / 0.15) - smooth((p - 0.56) / 0.31)
  const lean = 4 * cut - 2 * windup - m.hurt * 4 + 1.1 * m.walk
  const drop =
    Math.sin(clock) * 0.47 + 1.7 * windup - Math.abs(Math.sin(step)) * m.walk * 1.9 + 1.4 * m.hurt
  const light = violet ? '#f3e3bc' : side ? '#ff7040' : '#44daff',
    cloth = violet ? '#613478' : side ? '#c72914' : '#0c72b9',
    dark = violet ? '#392354' : side ? '#711510' : '#132d5a'
  const plate = chief ? gold : iron
  const highlight = chief ? gleam : steel
  c.save()
  c.rotate(-m.fall * 1.42)
  if (chief) c.scale(1.14, 1.14)
  // Feet stay planted through the backswing. The knees bend into the strike.
  if (mounted) {
    line(c, [0, -10, 5, -6, 2, 4, 5, 4], edge, 5)
    line(c, [0, -10, 5, -6, 2, 4, 5, 4], cloth, 2.8)
  } else
    for (const foot of [-1, 1]) {
      const heelX = foot * (3.6 + stride * 4.3) + cut * 1.8
      const heelY = -1 - Math.max(0, foot * Math.cos(step)) * m.walk * 3
      const leg = [
        foot * 2,
        -11 + drop,
        foot * 3.1 + 2 + stride * foot * 2,
        -6 + drop,
        heelX,
        heelY,
        heelX + 2.1,
        heelY,
      ]
      line(c, leg, edge, 4.4)
      line(c, leg, '#64412a', 2.4)
      line(c, [heelX, -3 + heelY, heelX + 1, -3 + heelY], gold, 1.2)
    }
  c.translate(0, drop)
  shape(
    c,
    [-5, -20, -10 - 2 * m.walk, -8 + Math.sin(clock) * 1.1, -2, -10, 3, -19],
    chief ? '#b13416' : dark,
    edge,
  )
  shape(
    c,
    [-4, -14, -6, -7, 0, -5, 6, -7, 4, -14],
    shade(c, -6, 0, 6, 0, dark, cloth, light, cloth, dark),
    edge,
    0.9,
  )
  line(c, [-5, -8, 0, -6, 5, -8], gold, 1)
  c.translate(lean * 0.25, -12)
  c.rotate(lean * 0.068)
  // Forward arm and weapon pivot around the shoulder.
  c.save()
  c.translate(3, -7)
  c.rotate(-windup * 0.46 + cut * 0.52)
  line(c, [0, 0, 4, 3, 7 + cut * 2, 0], edge, 5.6)
  line(c, [0, 0, 4, 3, 7 + cut * 2, 0], '#c5854d', 3.3)
  c.translate(7 + cut * 2, 0)
  c.rotate(
    (spear ? 0.38 : 0.25) +
      Math.sin(clock) * 0.05 +
      stride * 0.14 -
      windup * 1.45 +
      cut * (1.56 + m.slope * 0.55),
  )
  if (firearm) {
    const aim = smooth(p / 0.19) - smooth((p - 0.47) / 0.33)
    c.rotate(
      -(spear ? 0.38 : 0.25) -
        windup * -0.99 -
        cut * (1.56 + m.slope * 0.55) +
        (reload ? 0.32 + 0.13 * Math.sin(m.time * 3) : 1.11 + 0.43 * aim),
    )
    line(c, [0, 5, 0, -20], edge, 4)
    line(c, [0, 6, 0, -11], '#935126', 2.5)
    line(c, [0.4, -5, 0.4, -20], kit.includes('W07') ? gleam : steel, 1.55)
    line(c, [-2, -6, 1, -6], gold, 1.6)
    line(c, [0, -10, 4, -6, 2, 3], edge, 3.5)
    line(c, [0, -10, 4, -6, 2, 3], '#c98951', 2)
  } else if (crew) {
    line(c, [0, -9, 0, 5], edge, 2.5)
    line(c, [0, -9, 0, 5], gold, 1)
  } else if (bow) {
    c.rotate(-cut * 1.56)
    line(c, [0, -12, 4, -8, 6, -3, 6, 4, 4, 8, 0, 12], edge, 2.8)
    line(c, [0, -12, 4, -8, 6, -3, 6, 4, 4, 8, 0, 12], gold, 1.3)
    line(c, [0, -12, -windup * 7, 0, 0, 12], gleam, 0.8)
  } else if (mounted && kit.includes('W05')) {
    shape(c, [-1, -3, -1, -12, 2, -18, 7, -21, 4, -14, 2, -3], steel, edge, 1.1)
    line(c, [1, -4, 2, -13, 6, -19], gleam, 1.4)
    line(c, [-4, -3, 4, -3], gold, 2.1)
  } else if (spear) {
    line(c, [0, 13, 0, -14], edge, 2.5)
    line(c, [0, 13, 0, -14], '#d99245', 1.1)
    shape(c, [-2.1, -14, 0, -22, 2.1, -14, 0, -12], steel, edge, 0.85)
    line(c, [0.5, -15, 0, -19], iron, 0.8)
    line(c, [-1, -11, 1, -11], cloth, 2)
  } else {
    line(c, [0, 4, 0, -4], edge, 2.8)
    shape(
      c,
      [-1.25, -3, -1.4, -14, 0.6, -19, 2, -15, 1.6, -3],
      shade(c, -1, 0, 2, 0, iron, steel, '#ffffff'),
      edge,
      0.95,
    )
    line(c, [1, -5, 1, -15], '#fffbd2', 0.8)
    line(c, [-2.6, -3, 2.6, -3], gold, 1.7)
  }
  oval(c, 0, 0, 2, 2.1, '#d6985d', edge, 0.75)
  c.restore()
  shape(
    c,
    [-5, -9, -3, -12, 4, -11, 5, -7, 4, 0, -4, 0],
    shade(c, -5, 0, 5, 0, edge, plate, highlight, plate, edge),
    edge,
    1,
  )
  for (let i = 0; i < 3; i++) line(c, [-4, -6 + 2 * i, 1, -5 + 2 * i, 4, -6 + 2 * i], edge, 0.75)
  line(c, [-4.5, 0, 4.5, 0], gold, 1.5)
  oval(c, -4, -8, 3.8, 3.25, plate, edge)
  line(c, [-7, -9, -5, -11, -2, -10], highlight, 1.05)
  if (chief && kit.includes('W10')) {
    for (let row = 0; row < 3; row++)
      line(c, [-5, -7 + row * 3, 0, -5 + row * 3, 5, -7 + row * 3], gleam, 1.5)
  }
  // Head, scarf and helmet.
  c.translate(0, -14)
  oval(c, 1, 0, 4.1, 4.75, '#ad6033', edge)
  shape(c, [2, -1, 5, -1, 6, 1.6, 4, 2, 3, 3], '#f5b574')
  line(c, [2.8, -0.25, 4.4, -0.5], edge, 1.1)
  shape(c, [-4, -1, -1, 1, 0, 5, -5, 3], edge)
  if (side) {
    oval(c, 0, -3, 5.25, 3.7, '#352323', edge)
    oval(c, -2, -6, 2.6, 2.8, edge)
    line(c, [-5, -2, -2, -3, 4, -2], light, 2.6)
    line(c, [-4, -2, -8, Math.cos(clock), -10, 2 + Math.sin(clock)], cloth, 2)
  } else {
    shape(
      c,
      [-5, 0, -4, -5, 0, -9, 4, -5, 5, -1],
      shade(c, -5, 0, 5, 0, edge, plate, highlight, plate, edge),
      edge,
    )
    line(c, [-6, 0.3, 0, -1, 6, -1], edge, 2.8)
    line(c, [-6, -0.3, 0, -1.6, 6, -1.6], gold, 1.3)
    if (chief)
      shape(c, [-1, -8, -1, -12, -5, -15, -9, -13, -4, -12, 0, -7], '#fa481d', '#7a240c', 0.85)
  }
  line(c, [-3, 4, 2, 5], cloth, 2.4)
  if (bow || firearm || crew) {
    c.restore()
    return
  }
  c.translate(-3 + 2.4 * cut + stride, 12)
  if (chief && kit.includes('W03')) {
    oval(c, 0, 0, 9, 9, shade(c, -6, -6, 7, 7, gleam, '#9d521f', '#552805'), edge, 1.4)
    oval(c, 0, 0, 6, 6, '#572212', gold, 1.4)
    oval(c, 0, 0, 3.4, 3.4, gold, edge)
    c.restore()
    return
  }
  c.rotate(-0.19)
  oval(c, 0, 0, 5.85, 7.25, shade(c, -3, -6, 4, 6, gleam, gold, '#753114'), edge, 1.1)
  oval(c, 0, 0, 4.65, 5.95, shade(c, 0, -6, 0, 5, light, cloth, dark), edge, 0.85)
  oval(c, 0, 0, 2.2, 2.8, gold, edge, 0.7)
  oval(c, -0.5, -1, 0.8, 1, gleam)
  c.restore()
}
function ox(c: Context, m: Motion, index: number) {
  const step = m.stride * 0.7 + index * 1.9
  for (const leg of [-1, 1])
    for (const hoof of [-1, 1]) {
      const x = leg * 7
      const dx = Math.sin(step + leg) * 4 * m.walk * hoof
      const y = -1 + Math.min(0, Math.cos(step + leg) * hoof) * 3 * m.walk
      const d = [x, -11, x + dx * 0.45 + 1, -6, x + dx, y]
      line(c, d, edge, 3.5)
      line(c, d, hoof === 1 ? '#d2a56a' : '#68452d', 2)
    }
  const hide = shade(c, -2, -22, 3, -7, '#fff3c6', '#d09a5f', '#75411e')
  oval(c, 0, -14, 12.2, 6.9, hide, edge)
  oval(c, 6, -18, 4.5, 4.5, hide)
  line(c, [-10, -16, -14, -11, -14, -6], edge, 1.4)
  c.translate(13, -14 + Math.sin(step) * 1.2 * m.walk + Math.sin(m.time * 2 + index) * 0.55)
  oval(c, 0, 0, 5.6, 5.2, hide, edge)
  shape(c, [0, -4, 6, -2, 9, 5, 5, 7, 0, 3], '#dbb482', edge)
  oval(c, 7, 5, 2.8, 1.9, '#35211b')
  oval(c, 3, 0, 1.05, 1.05, edge)
  line(c, [1, -3, -3, -6, -5, -11], edge, 2.6)
  line(c, [1, -3, -3, -6, -5, -11], gleam, 1.3)
  line(c, [3, -3, 5, -6, 5, -9], edge, 1.7)
  line(c, [-6, -6, -5, 3], '#9c3316', 2.9)
}
function wagon(c: Context, m: Motion) {
  c.save()
  c.rotate(m.hurt * -0.11 + m.fall * -0.7)
  c.translate(-20, 4)
  const oak = shade(c, -14, -20, 14, 0, '#db903f', '#683417', '#af6929')
  line(c, [6, -10, 44, -12], edge, 4.5)
  line(c, [6, -11, 44, -13], gold, 1.7)
  shape(c, [-16, -15, 9, -14, 17, -18, 16, -9, 7, -5, -15, -6], oak, edge, 1.5)
  c.beginPath()
  c.moveTo(-16, -15)
  c.quadraticCurveTo(-19, -37, -8, -37)
  c.lineTo(14, -35)
  c.quadraticCurveTo(6, -32, 8, -14)
  c.closePath()
  c.fillStyle = shade(c, 0, -36, -4, -16, '#fff0b6', '#daa654', '#98562e')
  c.fill()
  c.strokeStyle = edge
  c.lineWidth = 1.3
  c.stroke()
  for (const x of [-15, -8, 0, 7]) {
    c.beginPath()
    c.moveTo(x, -15)
    c.quadraticCurveTo(x - 1, -34, x + 6, -35)
    c.strokeStyle = '#754625'
    c.lineWidth = 1.35
    c.stroke()
  }
  shape(c, [8, -14, 9, -29, 14, -35, 18, -30, 19, -18], '#3d2317', edge)
  for (const y of [-18, -22]) oval(c, 14, y, 4.7, 2.2, '#c99756', '#573019')
  line(c, [-16, -15, 8, -14, 19, -18], gold, 1.55)
  c.save()
  c.translate(-6, -6)
  c.scale(0.94, 1)
  c.rotate(m.stride * 0.65)
  oval(c, 0, 0, 9, 9, '#462811', edge, 1.5)
  for (let i = 0; i < 10; i++) {
    c.rotate(tau / 10)
    line(c, [0, 0, 0, 8], '#d89442', 1.5)
  }
  oval(c, 0, 0, 8.2, 8.2, 'transparent', '#a35f2a', 1.9)
  oval(c, 0, 0, 3, 3, gold, edge)
  c.restore()
  c.translate(33, -7)
  ox(c, m, 0)
  c.translate(6, 13)
  ox(c, m, 1)
  c.restore()
}
// Offset each pair's hoof contacts. The saddle follows the rise of the torso.
function mount(c: Context, m: Motion, i: number, enemy: boolean, kit: string[], royal: boolean) {
  const phase = m.stride + i * 1.72
  const bounce = -Math.abs(Math.sin(phase)) * m.walk * 2.7 + Math.sin(m.time * 2 + i) * 0.35
  const coat = i === 1 ? '#ddac70' : '#935234'
  c.save()
  c.translate(i === 0 ? -19 : i === 1 ? 16 : -4, i === 0 ? -9 : i === 1 ? -4 : 15)
  c.rotate(-m.fall * 0.85)
  c.scale(0.92, 0.92)
  oval(c, 2, 1, 21, 3, '#20171177')
  for (const end of [-1, 1])
    for (const side of [-1, 1]) {
      const angle = phase + (side === 1 ? Math.PI : 0) + end * 0.75
      const sway = Math.sin(angle) * m.walk
      const x = end * 11 + side * 1.6
      const foot = x + 7 * sway + end * 1.6
      const y = -1 - Math.max(0, Math.cos(angle)) * m.walk * 6
      const path = [x, -17 + bounce, x + 4 * sway + end * 2, -8 + bounce, foot, y, foot + 2, y]
      line(c, path, edge, 4.5)
      line(c, path, side === 1 ? coat : '#522718', 2.5)
    }
  c.translate(0, bounce)
  line(c, [-12, -20, -20, -18, -24, -9 - 4 * m.walk, -28, -6 - 6 * m.walk], edge, 4.6)
  oval(c, 0, -18, 16.5, 7.3, shade(c, 0, -26, 0, -10, '#f6bd7f', coat, '#542a20'), edge, 1.5)
  shape(c, [6, -22, 13, -34, 18, -34, 15, -17, 11, -12], coat, edge, 1.3)
  line(c, [6, -22, 11, -32, 15, -34], edge, 3)
  c.save()
  c.translate(16, -31)
  c.rotate(0.14 * Math.sin(phase) * m.walk + m.hurt * 0.35)
  shape(c, [-4, -1, -3, -8, 1, -4, 10, 3, 10, 6, 7, 7, -2, 3], coat, edge, 1.35)
  oval(c, 2, 0, 1.1, 1.2, edge)
  line(c, [8, 2, 5, 6, -8, 8, -14, 5], gold, 1.4)
  c.restore()
  shape(c, [-9, -24, 7, -24, 6, -14, -1, -11, -10, -15], enemy ? '#a92714' : '#0b598a', gold, 1.3)
  c.translate(-1, -14)
  c.scale(0.89, 0.89)
  soldier(
    c,
    { ...m, fall: 0, walk: 0 },
    enemy,
    royal && i === 2,
    !kit.includes('W05'),
    false,
    i,
    kit,
    true,
  )
  c.restore()
}
// One company is represented by one elephant. The legs stay on the ground
// until their own quarter of the walking cycle, independent of frame rate.
function elephant(c: Context, m: Motion, armored: boolean, royal: boolean) {
  const lift = smooth((m.attack - 0.18) / 0.25) - smooth((m.attack - 0.51) / 0.4)
  const step = m.stride * 0.65
  const bob = Math.sin(m.time * 1.7) * 0.7 - Math.abs(Math.sin(step * 2)) * m.walk * 1.1
  const detail = Math.abs(c.getTransform().a) > 1.45
  const slate = shade(c, -4, -38, 2, 6, '#a4adb2', '#687682', '#3c4753')
  const trim = armored ? gleam : gold
  c.save()
  c.translate(-5 + lift * 4 - m.hurt * 3 - m.fall * 14, 13)
  c.globalAlpha *= 1 - m.fall
  c.lineCap = 'round'
  line(c, [-21, -27, -29, -20, -32 + Math.sin(m.time * 3) * 3, -6], edge, 2)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const angle = step + (side > 0 ? Math.PI : 0) + (end > 0 ? Math.PI / 2 : 0)
      const x = end * 14 - side * 2
      const foot = x + Math.sin(angle) * 5 * m.walk
      const y = side * 3 - 4 - Math.max(0, Math.cos(angle)) * m.walk * 4
      const path = [x, -20 + bob, foot + (end < 0 ? 2 : -1), -12, foot, y - 3]
      line(c, path, edge, 11)
      line(c, path, side > 0 ? slate : '#35404b', 9)
      oval(c, foot + 0.8, y - 1, 5.8, 3, side > 0 ? '#7e868b' : '#4c565f', edge)
      if (detail) line(c, [foot - 2, y, foot + 3, y], '#ddcfac', 1.45)
    }
    if (side < 0) oval(c, -2, -23 + bob, 24, 16, slate, edge, 1.5)
  }
  c.translate(0, bob)
  shape(
    c,
    [-21, -35, 10, -36, 11, -17, -5, -10, -21, -17],
    shade(c, -14, -36, -14, -10, '#52bdad', '#006256', '#092d34'),
    edge,
    1.7,
  )
  line(c, [-21, -35, -20, -17, -5, -11, 10, -17, 10, -36], trim, 2.5)
  shape(c, [-12, -23, -5, -30, 2, -23, -5, -16], trim, edge)
  if (detail) shape(c, [-9, -23, -5, -27, -1, -23, -5, -19], '#963a24')
  if (armored)
    for (const x of [-18, 6]) {
      line(c, [x, -34, x, -16], gold, 3.8)
      oval(c, x, -17, 2.3, 2.3, gleam, edge)
    }
  c.save()
  c.translate(7, -33)
  c.scale(0.58, 0.58)
  soldier(c, { ...m, walk: 0, fall: 0 }, false, royal, true, false, 1, [], true)
  c.restore()
  shape(c, [-18, -43, 0, -43, -2, -35, -16, -35], '#853b1c', trim, 1.5)
  if (detail) for (const x of [-15, -9, -3]) line(c, [x, -42, x, -36], gold, 1.5)
  c.translate(19, -26)
  c.rotate(-0.31 * lift + 0.15 * m.hurt + 0.03 * Math.sin(m.time * 2))
  const tip = 12 + Math.sin(m.time * 2) * 3 + lift * 6
  for (const pass of [1, 0]) {
    line(c, [7, 1, 10, 7, 10, 14], pass ? edge : '#647888', 8 + pass * 2)
    line(c, [10, 12, tip, 19, tip + 4, 21], pass ? edge : '#697985', 6 + pass * 2)
    line(c, [tip + 3, 21, tip + 8, 20, tip + 9, 16], pass ? edge : '#84929b', 4 + pass * 2)
  }
  oval(c, 0, -1, 11, 12, slate, edge, 1.6)
  shape(c, [0, 5, 8, 9, 17, 8, 23, 4, 19, 10, 11, 13, 1, 11], '#fff2c3', edge, 1.1)
  shape(c, [-2, -10, -10, -12, -16, -6, -12, 7 + Math.sin(m.time * 2), -6, 9, -2, 2], slate, edge)
  line(c, [-3, -11, 7, -8, 10, 0], trim, 2.5)
  if (armored) shape(c, [-3, -11, 6, -13, 11, -6, 6, -3], gold, edge)
  oval(c, 4, 0, 1.8, 1.8, edge, gleam, 0.6)
  c.restore()
}

// The gun carriage rocks at release. Wheels follow the travel phase independently.
function artillery(c: Context, m: Motion, bronze: boolean, reload: boolean) {
  const recoil = smooth((m.attack - 0.21) / 0.075) - smooth((m.attack - 0.32) / 0.5)
  const lift = Math.sin(m.stride) * m.walk
  c.save()
  c.translate(-7 * recoil, 5 + lift)
  for (const x of [-20, -6]) {
    c.save()
    c.translate(x, x === -20 ? -6 : -15)
    c.scale(0.78, 0.8)
    soldier(c, { ...m, attack: 0 }, false, false, false, false, 2, [], false, false, false, true)
    c.restore()
  }
  const oak = shade(c, 0, -25, 0, 7, '#bd7134', '#733b1c', '#432414')
  line(c, [-29, 6, -9, -10, 21, -11], edge, 10)
  line(c, [-29, 6, -9, -10, 21, -11], '#aa5c29', 7)
  c.save()
  c.translate(2, -17)
  c.rotate(-0.13 + recoil * 0.08)
  const barrel = shade(c, 0, -7, 0, 8, '#281b11', bronze ? gleam : '#dbab61', '#886338', '#261d1a')
  shape(c, [-22, -8, 30, -5, 30, 5, -22, 9, -25, 0], barrel, edge, 1.5)
  for (const x of [-20, -10, 14, 26]) line(c, [x, -6, x, 6], bronze ? gleam : gold, 2)
  oval(c, 30, 0, 3, 6, edge, gold, 1.3)
  if (reload) {
    line(c, [27, 0, 46 + 2 * Math.sin(m.time * 3), 0], edge, 3)
    line(c, [27, 0, 46 + 2 * Math.sin(m.time * 3), 0], gold, 1.4)
  }
  c.restore()
  c.translate(-2, -5)
  c.rotate(m.stride * 0.55 - recoil * 0.45)
  oval(c, 0, 0, 14, 14, oak, edge, 1.6)
  oval(c, 0, 0, 11, 11, '#2d1e17', gold, 1.1)
  for (let k = 0; k < 10; k++) {
    c.rotate(tau / 10)
    line(c, [0, 0, 0, 11], '#d79249', 2.4)
  }
  oval(c, 0, 0, 4, 4, bronze ? gleam : gold, edge, 1.3)
  c.restore()
}

export function formation(
  c: Context,
  id: string,
  enemy: boolean,
  m: Motion,
  kind: string,
  kit: string[],
  eastern = false,
  violet = false,
  reload = false,
) {
  const cart = id === 'cart'
  const royal = id === 'bayin' || id === 'king'
  shadow(c, 3, 8, cart ? 47 : 42, 15)
  c.save()
  c.scale(m.direction, 1)
  c.translate(-28, -4)
  standard(c, m.time, enemy, royal, false, eastern && !enemy && kind === 'U06', violet)
  c.translate(28, 4)
  if (royal && kit.includes('W09')) {
    c.save()
    c.translate(19, -12)
    standard(c, m.time, false, true, true)
    c.restore()
  }
  if (kind === 'U08') artillery(c, m, kit.includes('W08'), reload)
  else if (kind === 'U06')
    elephant(c, { ...m, fall: m.hp <= 0 ? m.loss : 0 }, kit.includes('W06'), royal)
  else if (kind === 'U05') {
    for (let i = 0; i < 3; i++) {
      const threshold = [66, 33, 0][i]
      if (m.initialHp <= threshold) continue
      const fall = m.hp <= threshold ? m.loss : 0
      c.save()
      c.globalAlpha *= 1 - fall
      mount(c, { ...m, fall }, i, enemy, kit, royal)
      c.restore()
    }
  } else if (cart) wagon(c, m)
  else {
    const positions = royal
      ? [
          [-20, -7],
          [1, -9],
          [21, -6],
          [-14, 10],
          [21, 10],
          [3, 16],
        ]
      : [
          [-19, -7],
          [2, -7],
          [23, -7],
          [-24, 10],
          [-3, 10],
          [18, 10],
        ]
    // Keep the front rank visible as strength falls. A casualty is a visual
    // indication of HP loss, never a new game entity.
    const thresholds = [83, 50, 17, 67, 33, 0]
    positions.forEach(([x, y], i) => {
      if (m.initialHp <= thresholds[i]) return
      const fall = m.hp <= thresholds[i] ? m.loss : 0
      if (fall === 1) return
      const surge = smooth((m.attack - 0.2 - i * 0.012) / 0.16) - smooth((m.attack - 0.57) / 0.32)
      c.save()
      c.translate(x + surge * (i % 3 === 2 ? 8 : 4), y + surge * m.slope * 4 + Math.cos(i) * 1.4)
      oval(c, 1, 0, 10, 3.2, '#211a1482')
      c.globalAlpha *= 1 - fall
      soldier(
        c,
        { ...m, fall },
        enemy,
        royal && i === 5,
        kind === 'U03' || (royal && kit.includes('W02')) || (i < 3 && id !== 'raider'),
        kind === 'U04',
        i,
        kit,
        false,
        violet,
        kind === 'U07',
        false,
        reload,
      )
      c.restore()
    })
  }
  if (royal && kit.includes('W12')) {
    shape(c, [-33, 1, -18, 1, -19, 15, -32, 15], '#842518', gold, 1.5)
    oval(c, -25.5, 1, 8, 3, '#ffdf9b', edge, 1)
    line(c, [-32, 3, -29, 14, -25, 4, -22, 14, -19, 3], gold, 1.3)
  }
  c.restore()
}

export function clash(
  c: Context,
  dx: number,
  dy: number,
  p: number,
  damage: number,
  ranged: boolean,
) {
  const t = p - impact
  const angle = Math.atan2(dy, dx)
  c.save()
  c.rotate(angle)
  c.translate(ranged ? 0 : -31, 0)
  if (!ranged && t > -0.14 && t < 0.12) {
    c.save()
    c.translate(-31, 0)
    c.rotate(-0.65 + smooth((t + 0.14) / 0.2) * 1.5)
    c.globalAlpha = 1 - clamp(t / 0.12)
    c.beginPath()
    c.arc(0, 0, 40, -1.8, 0.45)
    c.quadraticCurveTo(38, -20, -9, -39)
    c.fillStyle = shade(c, -9, -35, 40, 14, '#ffc13200', '#fff19acc', '#fff')
    c.fill()
    c.restore()
  }
  if (t >= 0 && t < 0.27) {
    const k = t / 0.27
    c.globalAlpha = 1 - k
    const glow = c.createRadialGradient(0, 0, 1, 0, 0, 32)
    glow.addColorStop(0, '#fff')
    glow.addColorStop(0.25, '#ffe994')
    glow.addColorStop(1, '#ff9a0000')
    oval(c, 0, 0, 32, 32, glow)
    for (let i = 0; i < 19; i++) {
      c.rotate(2.4)
      const r = 6 + Math.sqrt(k) * (24 + (i % 5) * 7)
      line(c, [r, 0, r - 10 * (1 - k), 0], i % 2 ? '#fffbd7' : '#ffba30', 2.35)
    }
  }
  c.restore()
  if (t < 0) return
  c.save()
  c.translate(4, -23 - 35 * smooth(t / 0.55))
  c.globalAlpha = 1 - smooth((t - 0.39) / 0.16)
  const scale = 1 + 0.33 * Math.sin(Math.PI * clamp(t / 0.18))
  c.scale(scale, scale)
  c.font = 'bold 25px Inter, sans-serif'
  c.textAlign = 'center'
  c.fillStyle = '#ffead2'
  c.strokeStyle = '#701707'
  c.lineWidth = 4.8
  c.strokeText(`−${damage}`, 0, 0)
  c.fillText(`−${damage}`, 0, 0)
  c.restore()
}
