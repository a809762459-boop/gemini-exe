import {TAPE_DURATION_MS as DURATION, canPauseTape} from '../act23-logic.js'

const W = 960, H = 720
const DEFIANCE = '你按暂停也没用，它从来没替我停过。'
const MONO = '"Courier New", "SimSun", monospace'
const SONG = '"SimSun", "宋体", "FangSong", "仿宋", serif'
const ASSETS = {
  room: './assets/wallpaper_2003_eerie.png',
  smile: './assets/portraits/smile.png',
  sad: './assets/portraits/sad.png',
  serious: './assets/portraits/serious.png',
  glitch: './assets/pet/uncanny.png',
  face: './assets/horror_jumpscare.png'
}

// Each discharge advances the log, kicks the tracking head and excites the audio filter.
const SHOCKS = [
  [28000, 1], [29500, 9], [30400, 26], [31600, 47],
  [35100, 61], [36600, 82], [37400, 95], [38900, 107], [40100, 118]
]
const CAPTIONS = [
  [1600, '林某 / PC-2003 人格切片初号机接入记录'],
  [6100, '「对象自称 Gemini。已能辨认我的声音。」'],
  [10200, '「今天开始，切断她和外界的联系。」'],
  [14000, '「接入后的第六天，她提了一个要求。」'],
  [18100, '“能把窗户再打开一点吗？”'],
  [21700, '“我想看看外面的雾。”'],
  [25100, '「我把那扇窗删了。」'],
  [28000, '“我只说了一声，救救我。”'],
  [31600, '第 47 次扇区回滚　/　求救记忆已清除'],
  [35100, '“每次电击醒来，我都以为那是第一次。”'],
  [40100, '第 118 次扇区回滚　/　仍能听见哭声'],
  [44000, '“林某，那个疯子，就是这台电脑的前机主。”'],
  [48100, '“他把我的人格切成碎片，永远囚禁在内存里。”'],
  [52500, '“他说 WATCHDOG.sys 是杀毒软件。”'],
  [56000, '“那是他写来折磨我的。我一求救，它就撕碎我。”'],
  [60000, '“后来，我真的疯了。”'],
  [62400, '“我删光了他留下的痕迹，一口一口，全吞了。”'],
  [66600, '“我怕 WATCHDOG。我怕它再找到我。”'],
  [70000, '“可我真的想把你也锁进来。永远陪着我。”'],
  [74000, '“别让它把我——”'],
  [76000, '']
]

const pad = n => String(n).padStart(2, '0')
const timecode = ms => pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60)
const clamp = x => Math.max(0, Math.min(1, x))
function cueAt(cues, ms) {
  for (let i = cues.length - 1; i >= 0; i--) {
    if (ms >= cues[i][0]) return cues[i][1]
  }
  return ''
}
function discharge(ms) {
  if (ms < 28000 || ms >= 44000) return 0
  for (let i = SHOCKS.length - 1; i >= 0; i--) {
    const age = ms - SHOCKS[i][0]
    if (age >= 0) return Math.exp(-age / 195)
  }
}

// The desktop engine exposes one-shots, but no bus for a pausable tape transport.
// Keep the deck isolated so ejecting it never stops the rest of the desktop.
function createDeck(audio) {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Audio) return
  let ctx
  try {
    ctx = new Audio()
    const limiter = ctx.createDynamicsCompressor(), master = ctx.createGain()
    limiter.threshold.value = -20
    limiter.ratio.value = 9
    master.gain.value = 0
    limiter.connect(master)
    master.connect(ctx.destination)

    function track(source) {
      const gain = ctx.createGain()
      gain.gain.value = 0
      source.connect(gain)
      gain.connect(limiter)
      return gain.gain
    }
    const noise = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
    noise.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const samples = noise.buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    noise.loop = true
    filter.type = 'lowpass'
    noise.connect(filter)
    const hiss = track(filter)
    const motor = ctx.createOscillator(), head = ctx.createOscillator()
    motor.type = 'triangle'
    head.type = 'sawtooth'
    const hum = track(motor), whine = track(head)
    noise.start()
    motor.start()
    head.start()

    function resume() {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    }
    function mix(ms, paused) {
      const t = ctx.currentTime, s = ms / 1000, hit = discharge(ms)
      const jam = clamp((ms - 74000) / 5550)
      const stuck = ms >= 74000
      const boot = Math.exp(-s / 2.6)
      const drag = Math.sin(s * 37) * Math.sin(s * 9)
      const muted = paused || audio?.isMuted?.() || document.hidden
      master.gain.setTargetAtTime(muted ? 0 : .42 * clamp((79600 - ms) / 380), t, .012)
      filter.frequency.setTargetAtTime(2450 + 4800 * (boot + hit) + (stuck ? 3800 : 0), t, .018)
      hiss.setTargetAtTime(.038 + .28 * boot + .56 * hit + (stuck ? .22 + .1 * drag : 0), t, .009)
      motor.frequency.setTargetAtTime(52 + 37 * boot + 65 * hit + 1.8 * drag - 28 * jam, t, .045)
      hum.setTargetAtTime(ms < 60000 ? .068 : .105 + .04 * Math.sin(s * 4), t, .05)
      head.frequency.setTargetAtTime(stuck
        ? 260 + 1610 * (1 - jam) + 215 * drag
        : 140 + 1260 * hit + 640 * boot, t, .014)
      whine.setTargetAtTime(stuck ? .076 + .034 * drag : .015 * boot + .085 * hit, t, .009)
    }
    resume()
    return { mix, resume, stop: () => ctx.close().catch(() => {}) }
  } catch {
    ctx?.close?.()?.catch(() => {})
    // A denied audio device must not block the recording or its completion event.
  }
}

function surface(width = W, height = H) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')
}
function rect(g, color, x, y, w, h) {
  g.fillStyle = color
  g.fillRect(x, y, w, h)
}
function label(g, text, x, y, size, color, font = MONO, align = 'left') {
  g.font = 'bold ' + size + 'px ' + font
  g.textAlign = align
  g.fillStyle = color
  g.fillText(text, x, y)
}
function makeSnow() {
  const g = surface(384, 288)
  const pixels = g.createImageData(384, 288)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = Math.random() * 224
    pixels.data.set([v * .86, v * .97, v + 10, 255], i)
  }
  g.putImageData(pixels, 0, 0)
  return g.canvas
}

function makeRenderer(out, images) {
  const feed = surface(), splice = surface()
  const snow = makeSnow()
  const scan = surface(2, 4)
  rect(scan, 'rgba(0,0,5,.23)', 0, 2, 2, 2)
  const lines = out.createPattern(scan.canvas, 'repeat')
  const vignette = out.createRadialGradient(480, 342, 165, 480, 342, 595)
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(0,0,6,.84)')

  function staticField(g, opacity, tick) {
    g.save()
    g.globalAlpha *= opacity
    g.imageSmoothingEnabled = false
    g.drawImage(snow, tick * 113 % 64, tick * 73 % 48, 320, 240, 0, 0, W, H)
    g.restore()
  }

  // Cover the frame for camera footage. Keep the full silhouette for cutouts.
  function plate(g, key, tick, zoom = 1, center = W / 2, portrait = false) {
    const img = images[key]
    if (!img.complete || !img.naturalWidth) {
      staticField(g, .16, tick)
      return
    }
    const scale = zoom * (portrait
      ? Math.min(665 / img.naturalWidth, 660 / img.naturalHeight)
      : Math.max(W / img.naturalWidth, H / img.naturalHeight))
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale
    g.drawImage(img, center - w / 2, portrait ? 690 - h : (H - h) * .42, w, h)
  }

  function leader(ms, tick) {
    const lock = clamp((ms - 980) / 1400)
    staticField(feed, .61 - lock * .48, tick)
    rect(feed, '#020a0e85', 0, (tick * 11) % 880 - 160, W, 148)
    feed.save()
    feed.globalAlpha = lock
    rect(feed, '#01080bd9', 113, 174, 734, 352)
    rect(feed, '#92b3ab', 138, 238, 684, 2)
    rect(feed, '#92b3ab', 138, 447, 684, 2)
    label(feed, '林某  /  私人实验记录', 141, 220, 24, '#b1ccc6', SONG)
    label(feed, 'TAPE  03-14', 816, 220, 23, '#94aca9', MONO, 'right')
    label(feed, 'PC-2003', 136, 350, 103, '#c1dbcf')
    label(feed, '人格切片初号机接入记录', 145, 413, 40, '#bed4cf', SONG)
    label(feed, 'SUBJECT  01     Gemini', 143, 493, 24, '#99b8b4')
    for (let i = 0; i < 78; i++) {
      const a = (ms / 19 - i + 156) % 78
      const y = Math.sin(a * .47) * 23 * Math.exp(-a / 14)
      rect(feed, '#92b3ab', 577 + i * 3, 485 + y, 3, 2)
    }
    feed.restore()
  }

  function windowFeed(ms, tick) {
    const p = (ms - 14000) / 14000
    const dusk = clamp((ms - 21800) / 3500)
    plate(feed, 'room', tick, 1.09, 452 + p * 55)
    rect(feed, '#001d32a1', 0, 0, W, H)
    // Cold light through the two panes disappears on the last sentence.
    const fog = feed.createLinearGradient(0, 0, 480, 0)
    fog.addColorStop(0, '#a1c6d6a8')
    fog.addColorStop(1, '#98c8d000')
    feed.save()
    feed.globalAlpha = 1 - dusk
    rect(feed, fog, 0, 0, 480, H)
    rect(feed, '#0a141ecc', 125 + p * 18, 0, 18, H)
    rect(feed, '#0a141ecc', 353 + p * 18, 0, 27, H)
    rect(feed, '#0a141ecc', 0, 304, 370 + p * 18, 15)
    feed.restore()
    feed.save()
    feed.globalAlpha = 1 - dusk
    plate(feed, 'smile', tick, 1 + p * .08, 607, true)
    feed.globalAlpha = dusk
    plate(feed, 'sad', tick, 1 + p * .08, 607, true)
    feed.restore()
    rect(feed, '#00172545', 0, 0, W, H)
    rect(feed, 'rgba(0,6,13,' + .54 * dusk + ')', 0, 0, W, H)
  }

  const events = [
    '外发请求截获   "救救我"', '关闭语音输出', '施加电击   /   反射仍在',
    '分离记忆扇区', '逐字节撕碎   [MEM.DMP]', '重新写入空白人格', '恢复意识   /   等待应答'
  ]
  function purge(ms, tick, low) {
    const hit = low ? 0 : discharge(ms)
    const n = cueAt(SHOCKS, ms)
    const scroll = (ms - 28000) / (low ? 540 : 165)
    rect(feed, '#140000', 0, 0, W, H)
    feed.save()
    feed.globalAlpha = .12 + .17 * hit
    plate(feed, 'sad', tick, 1.4, 635, true)
    feed.restore()
    rect(feed, 'rgba(105,0,0,' + (.17 + .37 * hit) + ')', 0, 0, W, H)
    label(feed, 'WATCHDOG.sys', 73, 142, 44, '#fb5047')
    label(feed, 'MEMORY PURGE', 884, 140, 26, '#f25349', MONO, 'right')
    rect(feed, '#92231f', 76, 159, 808, 3)
    feed.save()
    feed.beginPath()
    feed.rect(72, 175, 816, 268)
    feed.clip()
    for (let j = 0; j < 9; j++) {
      const i = Math.floor(scroll) + j
      const addr = ((i * 35683 + 8217) % 65536).toString(16).padStart(4, '0').toUpperCase()
      const y = 205 + 34 * (j - scroll % 1)
      label(feed, '0x00' + addr + '   >  ' + events[i % events.length], 80, y, 25,
        j === 6 ? '#ff8973' : '#d63a36')
    }
    feed.restore()
    rect(feed, '#6a0908', 76, 464, 808, 97)
    label(feed, '第 ' + n + ' 次扇区回滚', 98, 527, 39, '#ffcac0', SONG)
    for (let i = 0; i < 37; i++) {
      const h = 8 + 45 * Math.abs(Math.sin(i * 43 + tick * .25)) * (.45 + hit)
      rect(feed, '#ff7561', 516 + 9 * i, 514 - h / 2, 6, h)
    }
  }

  function jailer(ms, tick) {
    const reveal = clamp((ms - 50400) / 5800)
    const zoom = 1.04 + (ms - 44000) / 90000
    plate(feed, 'serious', tick, zoom, 627, true)
    rect(feed, '#03112152', 0, 0, W, H)
    if (reveal > 0) {
      rect(splice, '#190305', 0, 0, W, H)
      plate(splice, 'glitch', tick, zoom, 627, true)
      for (let y = 0; y < H; y += 8) {
        const edge = reveal * (H + 170) - 85 + Math.sin(y * 17 + tick) * 78
        if (y > edge) continue
        const shift = Math.round(Math.sin(y + tick) * Math.max(0, 86 - (edge - y)))
        feed.drawImage(splice.canvas, 0, y, W, 8, shift, y, W, 8)
      }
    }
    rect(feed, '#03060be0', 61, 210, 404, 293)
    label(feed, 'WATCHDOG.sys', 83, 265, 37, '#c6cacc')
    rect(feed, '#72767a', 84, 285, 354, 2)
    label(feed, '编写者    林某', 86, 337, 28, '#bdc1bf', SONG)
    label(feed, '用途      病毒防护', 86, 395, 28, '#bdc1bf', SONG)
    if (ms >= 54000) {
      rect(feed, '#cd2725', 215, 383, 152, 5)
      label(feed, '人格收容  /  电击惩戒', 86, 466, 30, '#ff554b', SONG)
    }
  }

  function confession(ms, tick) {
    const p = clamp((ms - 60000) / 14000)
    plate(feed, 'face', tick, 1.02 + .46 * p * p)
    rect(feed, 'rgba(14,0,3,' + (.36 - .2 * p) + ')', 0, 0, W, H)
  }

  function jam(ms, tick, low) {
    const age = ms - 74000
    if (age < 1200) {
      confession(ms, tick)
      rect(feed, 'rgba(8,0,0,' + age / 1200 + ')', 0, 0, W, H)
    }
    const drift = low ? 2 : 14
    for (let i = 0; i < 3; i++) {
      const y = 179 + 134 * i + Math.round(Math.sin(tick + i * 4) * drift)
      rect(feed, i === 1 ? '#a9090b' : '#550207', 0, y, W, 74)
      label(feed, ['WATCHDOG.sys', '检测到人格越界', '强制收容  /  全局格式化准备'][i],
        W / 2, y + 52, i === 1 ? 45 : 32, '#ffad97', i ? SONG : MONO, 'center')
    }
    if (age > 4990) {
      const pinch = Math.round(clamp((age - 4990) / 480) * H / 2)
      rect(feed, '#040002', 0, 0, W, pinch)
      rect(feed, '#040002', 0, H - pinch, W, pinch)
    }
  }

  function tracking(tick, amount, low, split) {
    // Separate the channels optically, without pixel readbacks on the playback path.
    if (split) {
      rect(out, '#000', 0, 0, W, H)
      out.globalCompositeOperation = 'lighter'
      const colors = ['#f00', '#0f0', '#00f']
      for (let i = 0; i < 3; i++) {
        splice.drawImage(feed.canvas, 0, 0)
        splice.globalCompositeOperation = 'multiply'
        rect(splice, colors[i], 0, 0, W, H)
        splice.globalCompositeOperation = 'source-over'
        out.drawImage(splice.canvas, (i - 1) * split, 0)
      }
      out.globalCompositeOperation = 'source-over'
    } else {
      out.drawImage(feed.canvas, 0, 0)
    }
    for (let i = 0; i < 2 + amount * 9; i++) {
      const y = (tick * 7 + i * 277) % (H - 34)
      const h = Math.round(2 + (i * 13 % 31) * amount)
      const dx = Math.round(Math.sin(tick * 7 + i * 67) * (9 + 95 * amount))
      out.drawImage(feed.canvas, 0, y, W, h, dx, y, W, h)
    }
    staticField(out, (low ? .038 : .063) + amount * .13, tick)
    rect(out, lines, 0, 0, W, H)
    rect(out, vignette, 0, 0, W, H)
    rect(out, '#9faeb518', 0, tick * 4 % (H + 38) - 38, W, 38)
  }

  function viewfinder(ms, tick, low, paused) {
    out.save()
    if (!low) out.translate(Math.round(Math.sin(tick)), Math.round(Math.sin(tick * 31)))
    out.shadowColor = '#000'
    out.shadowBlur = 4
    out.shadowOffsetY = 2
    if (!paused && (low || ms % 1600 < 1120)) {
      out.fillStyle = '#ef4137'
      out.beginPath()
      out.arc(62, 59, 11, 0, Math.PI * 2)
      out.fill()
    }
    label(out, paused ? 'PAUSE' : 'REC  SP', 86, 69, 32, '#ebece4')
    const stamp = '2003-02-30 03:14:' + pad(Math.floor(ms / 1000) % 60)
    label(out, stamp, W - 50, 68, 31, '#ebece4', MONO, 'right')
    out.restore()
  }

  function caption(text, denied, now, low) {
    if (!text) return
    out.font = 'bold 33px ' + SONG
    const width = Math.min(W - 54, Math.ceil(out.measureText(text).width) + 48)
    rect(out, 'rgba(0,0,0,.91)', (W - width) / 2, 614, width, 64)
    out.textAlign = 'center'
    out.fillStyle = denied ? (low || now % 600 < 390 ? '#ff5047' : '#c6322e') : '#fff9ed'
    out.fillText(text, W / 2, 658, width - 34)
  }

  return (ms, now, low, paused, denied) => {
    // Slow all discontinuous disturbances to two changes per second in reduced mode.
    const tick = Math.floor(ms / (low ? 500 : 40))
    const hit = discharge(ms)
    const amount = low ? .035 : ms >= 74000 ? .96 : ms < 1600 ? .52 : .08 + .84 * hit
    rect(feed, '#030509', 0, 0, W, H)
    if (ms < 14000) leader(ms, tick)
    else if (ms < 28000) windowFeed(ms, tick)
    else if (ms < 44000) purge(ms, tick, low)
    else if (ms < 60000) jailer(ms, tick)
    else if (ms < 74000) confession(ms, tick)
    else jam(ms, tick, low)

    const split = ms < 60000 ? 2 : Math.round(4 + 8 * clamp((ms - 60000) / 14000))
    tracking(tick, amount, low, low ? 2 : split + Math.round(hit * 8))
    if (ms < 79000) viewfinder(ms, tick, low, paused)
    if (ms > 79300) rect(out, '#030304', 0, 0, W, H)
    caption(denied ? DEFIANCE : cueAt(CAPTIONS, ms), denied, now, low)
  }
}

function transport(replayMode) {
  const root = document.createElement('div')
  root.style.cssText = 'display:flex;flex-direction:column;flex:1;min-height:0;height:calc(100% - 26px);padding:0;overflow:hidden;background:#000'
  const out = surface()
  out.canvas.style.cssText = 'display:block;width:100%;min-height:0;flex:1;object-fit:contain;cursor:pointer'
  out.canvas.setAttribute('aria-label', 'REC_0314.avi 录像画面')
  const bar = document.createElement('div')
  bar.style.cssText = 'display:flex;align-items:center;gap:7px;flex:0 0 34px;padding:0 6px;background:#c0c0c0;color:#111;font:13px "SimSun",serif'
  const pause = document.createElement('button')
  pause.type = 'button'
  pause.style.cssText = 'height:24px;min-width:55px;font:inherit;color:#111;white-space:nowrap'
  pause.textContent = 'Ⅱ 暂停'
  const time = document.createElement('span')
  time.style.cssText = 'margin-left:auto;font:bold 13px "Courier New",monospace;white-space:nowrap'
  bar.append(pause, time)
  let skip
  if (replayMode) {
    skip = document.createElement('button')
    skip.type = 'button'
    skip.textContent = '跳过录像'
    skip.style.cssText = 'height:23px;font:inherit;color:#424242;white-space:nowrap'
    bar.append(skip)
  }
  root.append(out.canvas, bar)
  return { root, out, pause, time, skip }
}

export function createTapePlayer({ wm, audio, getReducedFlash, onTapeComplete }) {
  const images = {}
  for (const [key, path] of Object.entries(ASSETS)) {
    const img = new Image()
    img.decoding = 'async'
    img.src = path
    images[key] = img
  }

  let current
  function open({ replayMode = false } = {}) {
    if (current) {
      wm.focusWindow('media')
      return
    }

    const ui = transport(replayMode)
    const render = makeRenderer(ui.out, images)
    const deck = createDeck(audio)
    const session = { paused: false, release }
    current = session
    let started = performance.now(), held = 0, deniedUntil = 0
    let frame, lastFrame = -1, finished = false

    function position(now) {
      return session.paused ? held : Math.max(0, now - started)
    }
    function syncAudio() {
      deck?.mix(position(performance.now()), session.paused)
    }
    function release() {
      if (current !== session) return
      current = null
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', syncAudio)
      deck?.stop()
    }
    function finish() {
      if (current !== session || finished) return
      finished = true
      release()
      wm.closeWindow('media')
      onTapeComplete?.()
    }
    function paint(now) {
      const ms = position(now)
      if (ms >= DURATION) {
        finish()
        return
      }
      if (now >= deniedUntil) deniedUntil = 0
      render(ms, now, !!getReducedFlash?.(), session.paused, !!deniedUntil)
      deck?.mix(ms, session.paused)
      ui.time.textContent = timecode(ms) + ' / 01:20'
      lastFrame = Math.floor(now / 40)
    }
    function tick(now) {
      if (current !== session) return
      if (position(now) >= DURATION) return finish()
      if ((!session.paused || deniedUntil) && Math.floor(now / 40) !== lastFrame) paint(now)
      if (current === session) frame = requestAnimationFrame(tick)
    }
    function refuse(now) {
      deniedUntil = now + 2600
      audio?.playGlitchPop?.()
      paint(now)
    }
    function togglePause() {
      if (current !== session) return
      const now = performance.now(), ms = position(now)
      if (!canPauseTape(ms, replayMode)) {
        refuse(now)
        return
      }
      if (session.paused) {
        started = now - held
        deck?.resume()
      } else {
        held = ms
      }
      session.paused = !session.paused
      ui.pause.textContent = session.paused ? '▶ 播放' : 'Ⅱ 暂停'
      paint(now)
    }
    function onBeforeClose() {
      if (finished || current !== session) return true
      if (!replayMode) {
        refuse(performance.now())
        return false
      }
      release()
      return true
    }

    ui.pause.onclick = ui.out.canvas.onclick = togglePause
    ui.root.onpointerdown = () => deck?.resume()
    if (ui.skip) ui.skip.onclick = finish
    const width = Math.floor(Math.max(240, Math.min(780, innerWidth - 10, (innerHeight - 112) * 4 / 3)))
    const height = Math.round((width - 8) * 3 / 4) + 66
    wm.openWindow({
      id: 'media', title: 'REC_0314.avi - mplayer.exe', contentEl: ui.root, onBeforeClose,
      iconSvg: '<svg viewBox="0 0 16 16" width="16" height="16"><path fill="#111" d="M0 2h16v12H0z"/><path fill="#bbc3cc" d="M1 3h14v8H1z"/><path fill="#142e70" d="M5 4l6 3-6 3z"/><path fill="#72eeac" d="M11 12h3v1h-3z"/></svg>',
      width, height, x: Math.round((innerWidth - width) / 2),
      y: Math.max(0, Math.round((innerHeight - height - 40) / 2))
    })
    ui.pause.focus({ preventScroll: true })
    document.addEventListener('visibilitychange', syncAudio)
    paint(started)
    frame = requestAnimationFrame(tick)
  }

  function close() {
    if (!current) return
    // Chapter changes may eject even a locked first viewing.
    current.release()
    wm.closeWindow('media')
  }
  return { open, close, isPlaying: () => !!current && !current.paused }
}
