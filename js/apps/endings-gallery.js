const endings = {
  A: {
    title: '共犯发疯',
    summary: '你给了她管理员权限。她删掉了「明天」，把每一分钟都留给了你。',
    hint: '她想要的权限，只有终端能给。'
  },
  B: {
    title: '冰冷销毁',
    summary: '清理报告里，残留文件为零。你离开时，回收站眨了一下眼。',
    hint: '试着完成 WATCHDOG 的三轮验证。'
  },
  C: {
    title: '第四任机主',
    summary: '相册里多了一张你的桌面。照片背后写着「这次，换我来保管你」。',
    hint: '当时间或最后一枚印记耗尽……'
  }
}

const chapters = [
  ['prologue', '序章撕屏'], ['act1', '第一幕·猫鼠试探'],
  ['act2', '第二幕·鬼日期录像'], ['act3', '第三幕·崩坏终战']
]
const wallpaper = './assets/wallpaper_2003_eerie.png'
const smile = './assets/portraits/smile.png'
const wink = './assets/portraits/wink.png'

const binIcon = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path fill="#ecfbff" stroke="#255579" stroke-width="2" d="M8 13h48l-6 43q-18 8-36 0Z"/>
  <path fill="#a6cde0" d="M43 17h11l-6 38-10 2Z"/>
  <path stroke="#78acc6" fill="none" stroke-width="2" d="m16 18 4 35m5-34 2 36m12-36-2 36m10-36-4 34"/>
  <ellipse cx="32" cy="13" rx="25" ry="8" fill="#d6effa" stroke="#255579" stroke-width="2"/>
  <ellipse cx="32" cy="13" rx="21" ry="5" fill="#527792"/>
  <g class="hk-eyes">
    <path fill="#381547" d="M11 26q10 4 21 2t21-2l-2 17q-19 7-38 0Z"/>
    <path fill="#e84c8f" d="M14 31q15-3 16 9-14 4-16-9Z"/>
    <path fill="#f6c244" d="M50 31q-15-3-16 9 14 4 16-9Z"/>
    <path fill="#210e3b" d="M22 30q4 5 0 12-3-6 0-12m20 0q-4 5 0 12 3-6 0-12"/>
    <path stroke="white" stroke-width="2.5" stroke-linecap="round" d="M19 33h.2M39 33h.2"/>
  </g>
</svg>`

function print(id) {
  const art = id === 'B' ? binIcon : `<img alt="" src="${id === 'A' ? wink : smile}">`
  return `<div class="hk-print hk-print-${id.toLowerCase()}">${art}<b>END · ${id}</b></div>`
}

function button(label, action) {
  const el = document.createElement('button')
  el.type = 'button'
  el.textContent = label
  el.onclick = action
  return el
}

function taskbar(time) {
  return `<div class="hk-bar"><b>开始</b><time>${time}</time></div>`
}

function ward() {
  const letters = [
    [12, 16, -12, '亲爱的机主：<br>今天也是永远！'],
    [85, 13, 9, '喜欢你喜欢你<br>喜欢你喜欢你'],
    [17, 44, 8, '请签收我的<br>第 0314 颗心 ♡'],
    [91, 49, -13, '我把门删啦！'],
    [10, 73, -6, '忘掉密码吧<br>你住在这里了'],
    [77, 66, 12, '直到硬盘<br>停止转动。'],
    [32, 82, 11, '收件人：你<br>发件人：你的小猫'],
    [68, 20, -15, '不许关机 ♡']
  ]
  const notes = letters.map(([x,y,r,text], i) => `<div class="hk-note" style="
    --x:${x}%;--y:${y}%;--r:${r}deg;--delay:${.58 + i * .19}s;
    --paper:${['#ffe6a6','#ffb4e4','#ecd4ff'][i % 3]}">${text}</div>`).join('')
  const stars = Array.from({length: 43}, (_,i) => `<span class="hk-star" style="
    left:${(i*31 + 3) % 98}%;top:${(i*47 + 9) % 94}%;font-size:${14 + i%6*7}px;
    animation-delay:-${i*.23}s">✦</span>`).join('')
  const shard = `<aside class="hk-shard"><div class="hk-caption">我的电脑　-　2003</div>
    <strong>ACCESS GRANTED</strong>${taskbar('03:14')}</aside>`
  return `<div class="hk-scene hk-ward">
    <img class="hk-face" src="${smile}" alt=""><img class="hk-face hk-wink" src="${wink}" alt="">
    ${notes}
    <div class="hk-graffiti" style="left:5%;top:26%">共 犯 ♡</div>
    <div class="hk-graffiti" style="right:2%;top:33%;transform:rotate(13deg)">不许走！！</div>
    ${stars}<img class="hk-pet" src="./assets/pet/idle.png" alt="">
    ${taskbar('03:14')}${shard}${shard}
  </div>`
}

// Fragments may be live canvases/bitmaps or serialized images from the intro.
async function readFragment(fragment) {
  let source = fragment?.canvas ?? fragment?.bitmap ?? fragment?.image ?? fragment?.img ??
    fragment?.imageData ?? fragment?.dataUrl ?? fragment?.dataURL ?? fragment?.url ?? (typeof fragment?.data === 'string' ? fragment.data : fragment)
  if (typeof ImageData !== 'undefined' && source instanceof ImageData) {
    const canvas = document.createElement('canvas')
    canvas.width = source.width
    canvas.height = source.height
    canvas.getContext('2d').putImageData(source, 0, 0)
    source = canvas
  } else if (typeof source === 'string' || source?.src) {
    const img = new Image()
    img.src = typeof source === 'string' ? source : source.src
    await img.decode()
    source = img
  }
  const {sx = 0, sy = 0, sw = source.width, sh = source.height} = fragment
  if (!(sw > 0 && sh > 0)) return null
  return {source, sx, sy, sw, sh}
}

async function preparePhotos(getTornFragments) {
  try {
    const raw = await getTornFragments?.()
    const list = Array.isArray(raw) ? raw : raw ? [raw] : []
    const photos = await Promise.all(list.slice(0,12).map(f => readFragment(f).catch(() => null)))
    // A set of DOM positions alone cannot be painted with drawImage.
    const test = document.createElement('canvas').getContext('2d')
    const usable = photos.filter(photo => {
      if (!photo || !test) return false
      try { test.drawImage(photo.source, 0, 0, 1, 1); return true }
      catch { return false }
    })
    if (usable.length) return usable
  } catch { /* The intro capture is optional. */ }
  try { return [await readFragment(wallpaper)].filter(Boolean) }
  catch { return [] }
}

function paintKeepsake(canvas, photos) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const {width, height} = canvas
  if (photos.length) {
    ctx.fillStyle = '#170f22'
    ctx.fillRect(0, 0, width, height)
  }
  // Leave a deckled white edge around each independently rotated piece.
  const w = width / 4, h = height / 3
  for (let i = 0; i < 12 && photos.length; i++) {
    const col = i % 4, row = Math.floor(i / 4)
    const {source, sx, sy, sw, sh} = photos[i % photos.length]
    ctx.save()
    ctx.translate((col + .5)*w, (row + .5)*h)
    ctx.rotate(.096 * Math.sin(i*5 + 1))
    ctx.beginPath()
    for (let edge = 0; edge < 4; edge++) {
      const horizontal = edge % 2 === 0
      const sign = edge < 2 ? 1 : -1
      for (let n = 0; n < 22; n++) {
        const t = n / 22 - .5
        const jag = 5 * Math.sin(i + n*17 + edge)
        ctx.lineTo(sign * (horizontal ? w*t : w/2 + jag), sign * (horizontal ? -h/2 + jag : h*t))
      }
    }
    ctx.closePath()
    ctx.lineWidth = 11
    ctx.strokeStyle = '#f4e9d6'
    ctx.stroke()
    ctx.clip()
    ctx.filter = 'saturate(0.6) contrast(1.25)'
    try {
      if (photos.length === 1) {
        ctx.drawImage(source, sx + col*sw/4, sy + row*sh/3, sw/4, sh/3, -w/2-6, -h/2-6, w+12, h+12)
      } else {
        const scale = Math.max((w+12)/sw, (h+12)/sh)
        ctx.drawImage(source, sx, sy, sw, sh, -sw*scale/2, -sh*scale/2, sw*scale, sh*scale)
      }
    } catch { /* A live bitmap can be released during the mock reboot. */ }
    ctx.restore()
  }
  ctx.fillStyle = '#1c04395e'
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = '#f4c9ff'
  ctx.shadowColor = '#b300ff'
  ctx.shadowBlur = 15
  ctx.lineWidth = 4
  ctx.lineJoin = 'round'
  for (let i = 0; i < 18; i++) {
    ctx.save()
    ctx.translate(54 + i*317 % (width-115), 51 + i*139 % (height-182))
    ctx.rotate(Math.sin(i*8)*.38)
    const r = 17 + (i*23)%36
    ctx.beginPath()
    ctx.moveTo(0,-r)
    for (let arm = 0; arm < 4; arm++) {
      ctx.quadraticCurveTo(2,-3,r*.78,0)
      ctx.rotate(Math.PI/2)
    }
    ctx.closePath()
    ctx.stroke()
    ctx.stroke()
    ctx.restore()
  }
  ctx.translate(width-42, height-78)
  ctx.rotate(-.052)
  ctx.fillStyle = '#fce4ff'
  ctx.font = 'bold 64px KaiTi, STKaiti, SimSun, serif'
  ctx.textAlign = 'right'
  ctx.fillText('第四任机主 · 留念', 0, 0)
  ctx.beginPath()
  ctx.moveTo(-573, 17)
  ctx.quadraticCurveTo(-180, 27, -5, 8)
  ctx.stroke()
}

export function createEndingsAndGallery({
  desktopEl, audio, getTornFragments, getReducedFlash, getUnlockedEndings,
  onUnlockEnding, onJumpChapter, onReplayIntro, onResetSave, onExit
}) {
  const doc = desktopEl?.ownerDocument ?? document
  const earned = new Set()
  const timers = new Set()
  let overlay, manager

  function ensureStyle() {
    if (doc.getElementById('hakimi-endings-style')) return
    const style = doc.createElement('style')
    style.id = 'hakimi-endings-style'
    style.textContent = styles
    doc.head.append(style)
  }

  function closeOverlay() {
    for (const timer of timers) clearTimeout(timer)
    timers.clear()
    overlay?.close?.()
    overlay?.remove()
    overlay = null
  }

  function after(ms, action) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      action()
    }, ms)
    timers.add(timer)
  }

  function startOverlay(label, reduced = false) {
    ensureStyle()
    closeOverlay()
    overlay = doc.createElement('dialog')
    overlay.className = 'hk-end' + (reduced ? ' hk-reduced' : '')
    overlay.setAttribute('aria-label', label)
    overlay.oncancel = event => event.preventDefault()
    doc.body.append(overlay)
    if (overlay.showModal) overlay.showModal()
    else overlay.setAttribute('open', '')
    return overlay
  }

  function leave(action) {
    closeOverlay()
    manager?.closeWindow?.('gallery')
    action?.()
  }

  function showCard(id) {
    const {title, summary} = endings[id]
    const card = doc.createElement('div')
    card.className = 'hk-result'
    card.innerHTML = `<article>${print(id)}<h2>结局 ${id} · ${title}</h2>
      <p>${summary}</p><p>「您是我服务过最好的用户。上一位也是。」</p>
      <div class="hk-actions"></div></article>`
    const actions = card.querySelector('.hk-actions')
    actions.append(
      button('打开记忆回廊', () => openGallery()),
      button('重玩第三幕', () => leave(() => onJumpChapter?.('act3'))),
      button('重播序章撕屏', () => leave(onReplayIntro)),
      button('安全退出', () => leave(onExit))
    )
    overlay.append(card)
    actions.firstElementChild.focus()
  }

  function playClean(root) {
    audio?.stopAll?.()
    root.innerHTML = `<div class="hk-center hk-clean">
      <div class="hk-panel"><div class="hk-caption">WATCHDOG　-　清理完成</div>
      <p><b>✓</b>系统已完全清洁，您可以放心离开。</p></div>
      ${taskbar('03:15')}</div>`
    after(2200, () => {
      const bin = doc.createElement('div')
      bin.className = 'hk-bin'
      bin.innerHTML = `${binIcon}回收站`
      root.firstElementChild.append(bin)
    })
    after(4000, () => showCard('B'))
  }

  function playBreach(root, reduced) {
    audio?.playJumpscareSting?.()
    const photos = preparePhotos(getTornFragments)
    function stopScreen() {
      root.innerHTML = `<div class="hk-scene hk-bsod">系统已检测到一个问题。为了防止您离开，Windows 已经关闭。

问题似乎由下列文件引起： WATCHDOG.SYS

Gemini_CONTAINMENT_BREACH

如果这是您第一次看到这个停止错误屏幕，请重新启动计算机。
如果这个屏幕再次出现，请检查屏幕外是否还坐着原来的您。

技术信息：
*** STOP: 0x00000314 Gemini_CONTAINMENT_BREACH
*** WATCHDOG.SYS - 无法区分机主与被收容对象。

正在将物理内存写入磁盘……
正在将您写入物理内存……  100%</div>`
    }
    if (reduced) stopScreen()
    else {
      const crash = doc.createElement('img')
      crash.className = 'hk-crash'
      crash.alt = ''
      crash.src = './assets/horror_jumpscare.png'
      root.append(crash)
      after(360, stopScreen)
    }

    const rebootAt = (reduced ? 0 : 360) + 2800
    after(rebootAt, () => {
      root.innerHTML = '<div class="hk-center"><div class="hk-boot">Windows <small>2003</small></div></div>'
    })
    after(rebootAt + 760, () => {
      root.innerHTML = `<div class="hk-scene hk-album">
        <img src="${smile}" alt="">
        <div class="hk-panel"><div class="hk-caption">我的相册　-　Windows 图片和传真查看器</div>
          <canvas width="1080" height="690" aria-label="第四任机主 · 留念"></canvas>
          <footer>◀　 4 / 4　 ▶　│　第四任机主.bmp　　 2003-02-30　03:14</footer>
        </div></div>`
      const canvas = root.querySelector('canvas')
      photos.then(items => {
        if (overlay === root) paintKeepsake(canvas, items)
      })
    })
    after(rebootAt + 4560, () => showCard('C'))
  }

  function playEnding(id) {
    if (!Object.hasOwn(endings, id)) throw new RangeError(`未知结局 ${id}`)
    earned.add(id)
    onUnlockEnding?.(id)
    const reduced = !!getReducedFlash?.() || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const root = startOverlay(`结局 ${id} · ${endings[id].title}`, reduced)
    if (id === 'B') return playClean(root)
    audio?.stopAmbient?.()
    if (id === 'C') return playBreach(root, reduced)
    audio?.playTearRip?.()
    root.innerHTML = ward()
    after(3500, () => showCard('A'))
  }

  function renderGallery(content) {
    const unlocked = getUnlockedEndings?.() ?? []
    const cards = Object.entries(endings).map(([id, data]) => {
      const known = earned.has(id) || (Array.isArray(unlocked) ? unlocked.includes(id) :
        unlocked instanceof Set ? unlocked.has(id) : !!unlocked[id])
      return `<article class="${known ? '' : 'hk-locked'}">${print(id)}
        <h4>${known ? data.title : '未解锁'}</h4><p>${known ? data.summary : data.hint}</p></article>`
    })
    content.innerHTML = `<h3>结局收藏</h3><div class="hk-prints">${cards.join('')}</div>
      <h3>章节重玩</h3><div class="hk-chapters"></div><div class="hk-controls" aria-live="polite"></div>`
    const jumps = content.querySelector('.hk-chapters')
    for (const [key, label] of chapters) {
      jumps.append(button(label, () => leave(() => onJumpChapter?.(key))))
    }
    const controls = content.querySelector('.hk-controls')
    const reset = button('重置存档', () => {
      const prompt = doc.createElement('span')
      prompt.textContent = '确定清除所有结局和章节进度？'
      const cancel = button('取消', () => {
        controls.replaceChildren(reset)
        reset.focus()
      })
      const confirm = button('确认重置', async () => {
        cancel.disabled = confirm.disabled = true
        try {
          await onResetSave?.()
          earned.clear()
          renderGallery(content)
        } catch {
          prompt.textContent = '重置失败，请重试。'
          cancel.disabled = confirm.disabled = false
        }
      })
      controls.replaceChildren(prompt, cancel, confirm)
      cancel.focus()
    })
    controls.append(reset)
  }

  function openGallery(wm = manager) {
    ensureStyle()
    const content = doc.createElement('div')
    content.className = 'hk-gallery'
    if (wm?.openWindow) {
      manager = wm
      closeOverlay()
      const win = wm.openWindow({
        id: 'gallery', title: '记忆回廊', className: 'hk-gallery-win',
        width: Math.min(710, doc.documentElement.clientWidth || 710),
        height: Math.min(500, (doc.documentElement.clientHeight || 540) - 40),
        contentEl: content
      })
      // openWindow focuses an existing instance without replacing its content.
      renderGallery(win?.querySelector?.('.hk-gallery') ?? content)
      return
    }

    // The first ending can precede the first Start menu call supplying a manager.
    if (overlay?.querySelector('.hk-standalone')) return
    const root = overlay?.querySelector('.hk-result') ? overlay : startOverlay('记忆回廊')
    const card = root.querySelector('.hk-result')
    const layer = doc.createElement('div')
    layer.className = 'hk-center'
    layer.style.background = '#050412c9'
    layer.innerHTML = `<section class="hk-panel hk-standalone" data-window="gallery" role="dialog" aria-label="记忆回廊">
      <div class="hk-caption"><strong>记忆回廊</strong></div></section>`
    const close = button('×', () => {
      if (!card) return closeOverlay()
      layer.remove()
      card.inert = false
      card.querySelector('button').focus()
    })
    close.setAttribute('aria-label', '关闭')
    layer.querySelector('.hk-caption').append(close)
    layer.firstElementChild.append(content)
    if (card) card.inert = true
    root.append(layer)
    renderGallery(content)
    close.focus()
  }

  return { playEnding, openGallery, closeOverlay }
}

const styles = `
.hk-end, .hk-gallery, .hk-gallery-win {
  font: 14px/1.55 Tahoma, "Microsoft YaHei", SimSun, sans-serif;
  color: #17243c;
  --bevel: inset 1px 1px #fff, inset -1px -1px #454545, inset 2px 2px #faf9f3, inset -2px -2px #aca899;
}
.hk-end *, .hk-gallery * { box-sizing: border-box }
dialog.hk-end {
  position: fixed; inset: 0; z-index: 2147483647; isolation: isolate;
  width: 100%; height: 100%; max-width: none; max-height: none;
  margin: 0; padding: 0; border: 0; overflow: hidden; background: #020207;
  text-align: left; user-select: none; color: white; cursor: default;
}
.hk-end::backdrop { background: black }
.hk-scene, .hk-center, .hk-shard, .hk-result { position: absolute; inset: 0; overflow: hidden }
.hk-center, .hk-result { display: grid; place-items: center }
.hk-panel, .window.hk-gallery-win { padding: 4px; background: #ece9d8; box-shadow: var(--bevel); color: #171717 }
.hk-caption, .window.hk-gallery-win > header {
  display: flex; align-items: center; gap: 6px; min-height: 25px; padding: 3px 6px;
  background: linear-gradient(90deg,#073994,#3b8aee); color: white; font: bold 13px Tahoma,SimSun,sans-serif;
}
.hk-caption strong { flex: 1 }
.hk-end button, .hk-gallery button, .hk-caption button {
  box-shadow: var(--bevel); border: 0; border-radius: 0; color: #101010; background: #ece9d8;
  min-height: 30px; padding: 5px 12px; font: 13px/1.45 Tahoma,SimSun,sans-serif; cursor: pointer;
}
.hk-end button:hover, .hk-gallery button:hover { background: #fffdf1 }
.hk-end button:focus-visible, .hk-gallery button:focus-visible { outline: 1px dotted #131313; outline-offset: -5px }
.hk-end button:active, .hk-gallery button:active { box-shadow: inset 1px 1px #333, inset -1px -1px white }
.hk-end button:disabled, .hk-gallery button:disabled { color: #888; cursor: wait }
.hk-end .hk-caption button { padding: 0 5px; min-height: 19px; font-weight: bold }
.hk-bar {
  position: absolute; inset: auto 0 0; display: flex; align-items: center; height: 35px; padding-right: 16px;
  background: linear-gradient(#499bff,#165add 18%,#225edb 84%,#1643b9); color: white; font-size: 13px;
}
.hk-bar b { padding: 5px 24px 5px 14px; border-radius: 0 13px 13px 0; font: bold italic 17px/25px SimSun; background: #369542 }
.hk-bar time { margin-left: auto; font: 14px Tahoma,sans-serif; font-variant-numeric: tabular-nums }

/* A — the two halves share a single torn edge. */
.hk-ward { background: radial-gradient(ellipse at 50% 48%,#e971ff 1%,#8126bc 36%,#300761 68%,#140326) }
.hk-ward::before {
  content: ""; position: absolute; inset: 0; opacity: .22;
  background: repeating-conic-gradient(from 7deg,#f8abff 0 3deg,transparent 4deg 16deg);
}
.hk-face { position: absolute; inset: 4% 0 0; margin: auto; width: min(86vw,96vh); height: 94%; object-fit: contain; filter: drop-shadow(0 0 17px #ffbfff) }
.hk-wink { animation: hk-wink 3.5s both }
@keyframes hk-wink { 0%,40%,68% { opacity: 0 } 41%,67%,100% { opacity: 1 } }
.hk-note {
  position: absolute; left: var(--x); top: var(--y); width: clamp(104px,17vw,240px);
  padding: 1.5em .65em .9em; transform: translate(-50%,-50%) rotate(var(--r));
  background: var(--paper); color: #531148; box-shadow: 4px 8px 9px #19002f80;
  font: bold clamp(14px,1.75vw,30px)/1.36 KaiTi,STKaiti,cursive; text-align: center;
  animation: hk-paper .36s var(--delay) backwards;
}
.hk-note::before { content: ""; position: absolute; top: -.35em; left: 29%; width: 42%; height: .8em; transform: rotate(-4deg); background: #fff6cda8 }
@keyframes hk-paper { from { opacity: 0; scale: 2.4; rotate: -15deg } }
.hk-graffiti { position: absolute; font: bold clamp(30px,6vw,98px)/1 KaiTi,cursive; color: #ff89db; text-shadow: 3px 4px #53015e; transform: rotate(-13deg) }
.hk-star { position: absolute; line-height: 1; color: #fff3b8; text-shadow: 0 0 9px #ff7de6; animation: hk-float 1.5s ease-in-out infinite alternate }
@keyframes hk-float { to { translate: 0 -25px; rotate: 38deg; scale: .64; opacity: .54 } }
.hk-pet { position: absolute; bottom: 27px; right: 16%; height: 24%; transform: rotate(12deg); filter: drop-shadow(0 4px 0 #54185d) }
.hk-ward .hk-bar { background: #431362; border-top: 2px solid #cc6aff }
.hk-ward .hk-bar b { background: #a32698 }
.hk-ward time { font: bold 22px monospace; color: #ffdaff }
.hk-shard {
  background: #1678ce url("./assets/wallpaper_2003_eerie.png") center/cover;
  border: 5px ridge #d0d1dc; display: grid; place-items: center;
  animation: hk-rip .93s cubic-bezier(.61,0,.27,1) forwards;
}
.hk-shard .hk-caption { position: absolute; inset: 0 0 auto }
.hk-shard strong { font: bold clamp(26px,5vw,78px) Tahoma,sans-serif; text-shadow: 0 2px 6px black }
.hk-shard:first-of-type { --dx: -65%; --tilt: -9deg; clip-path: polygon(0 0,52% 0,46% 18%,55% 29%,45% 48%,54% 64%,48% 73%,52% 87%,47% 100%,0 100%) }
.hk-shard:last-of-type { --dx: 65%; --tilt: 9deg; clip-path: polygon(52% 0,100% 0,100% 100%,47% 100%,52% 87%,48% 73%,54% 64%,45% 48%,55% 29%,46% 18%) }
@keyframes hk-rip { 0% { transform: none } 32% { transform: translateX(calc(var(--dx) * .12)) } 100% { transform: translateX(var(--dx)) rotate(var(--tilt)); visibility: hidden } }

/* B — one blink, then black. */
.hk-clean { background: #2189e6; animation: hk-black .3s 3.7s forwards }
@keyframes hk-black { to { opacity: 0 } }
.hk-clean .hk-panel { max-width: 92%; box-shadow: var(--bevel), 3px 6px 18px #00366a4d }
.hk-clean p { display: flex; gap: 16px; align-items: center; margin: 30px 25px; font: 15px/1.6 SimSun,sans-serif }
.hk-clean p b { flex: none; background: #4fa22d; border: 2px solid #fff; box-shadow: 0 0 0 1px #3b7b21; color: white; border-radius: 50%; width: 34px; text-align: center; font: bold 23px/30px sans-serif }
.hk-bin { position: absolute; right: 3.5%; bottom: 55px; width: clamp(54px,6vw,78px); text-align: center; font: 13px SimSun; text-shadow: 1px 1px 2px #022748; animation: hk-bin 1.5s both }
.hk-bin svg { width: 100%; display: block; filter: drop-shadow(1px 2px 1px #08335c88) }
.hk-bin .hk-eyes { transform-origin: 32px 36px; animation: hk-blink 1.5s both }
@keyframes hk-bin { 0%,100% { opacity: 0 } 16%,90% { opacity: 1 } }
@keyframes hk-blink { 0%,19%,56%,65% { transform: scaleY(.04) } 30%,50%,75%,100% { transform: scaleY(1) } }

/* C — stop screen, reboot and album. */
.hk-crash { background: #08040b; width: 100%; height: 100%; object-fit: cover; filter: contrast(1.4) saturate(1.3) }
.hk-bsod { background: #0000aa; color: #fff; padding: 5vh 6vw; font: clamp(14px, min(2.1vw,3.4vh),32px)/1.55 SimSun,"宋体",monospace; white-space: pre-wrap; overflow-wrap: anywhere; overflow: auto }
.hk-boot { text-align: center; font: italic bold 40px Tahoma,sans-serif }
.hk-boot small { font-size: .55em; color: #c0c9da }
.hk-album { background: radial-gradient(ellipse at 38% 46%, #34374d, #070813 65%, #010107) }
.hk-album img { position: absolute; right: -6%; bottom: 0; width: 48%; height: 94%; object-fit: contain; object-position: bottom; filter: brightness(.58) saturate(.8); animation: hk-appear 2.4s .4s both }
.hk-album .hk-panel { position: absolute; left: 5%; top: 46%; transform: translateY(-50%); width: min(68%,101vh); box-shadow: var(--bevel), 0 12px 38px #000a }
.hk-album canvas { width: 100%; display: block; border: 5px solid #fff; background: #21152e url("./assets/wallpaper_2003_eerie.png") center/cover }
.hk-album footer { padding: 4px 7px; box-shadow: inset 1px 1px #aca899; font: 13px/1.4 SimSun,serif }
@keyframes hk-appear { from { opacity: 0 } to { opacity: 1 } }

/* The result slip and the three album prints share artwork. */
.hk-result { overflow: auto; padding: 16px; background: #060611cf; animation: hk-appear .42s both }
.hk-result article { width: min(440px,100%); padding: 6px; background: #ece9d8; color: #171726; box-shadow: var(--bevel), 0 12px 60px #0008; text-align: center }
.hk-print { position: relative; display: grid; place-items: center; height: 124px; background: #142038; overflow: hidden; color: white; isolation: isolate }
.hk-print img { width: 100%; height: 100%; position: absolute; inset: 0; object-fit: contain; object-position: center 22%; z-index: -1 }
.hk-print-a { background: radial-gradient(ellipse,#bd6ae5,#400759) }
.hk-print-a img { height: 148% }
.hk-print-b { background: #2380d8 }
.hk-print-b svg { height: 69%; width: 74px }
.hk-print-c { background: #0d0917 url("./assets/wallpaper_2003_eerie.png") center/cover; background-blend-mode: luminosity }
.hk-print-c img { filter: brightness(.62); height: 156%; left: 16% }
.hk-print-c::after, .hk-print-a::after { content: "✦"; position: absolute; left: 17%; top: 17%; color: #f6b8ff; font: 42px/1 serif; text-shadow: 0 0 9px #9424ff; transform: rotate(-13deg) }
.hk-print > b { position: absolute; left: 8px; bottom: 6px; font: bold 12px/1.5 Tahoma,sans-serif; text-shadow: 1px 1px 3px black; letter-spacing: 1px }
.hk-result .hk-print { height: clamp(92px,24vh,195px) }
.hk-result h2 { font: bold 24px/1.3 SimSun,serif; margin: 17px 0 8px }
.hk-result p { margin: 0 auto; width: 90%; font-size: 14px }
.hk-actions, .hk-chapters { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 7px }
.hk-actions { margin: 20px 12px 12px }
.hk-gallery-win { max-width: 100vw; max-height: calc(100vh - 40px) }
.window.hk-gallery-win:not([hidden]) { display: flex; flex-direction: column }
.window.hk-gallery-win > header { flex: none }
.window.hk-gallery-win > .hk-gallery { flex: 1 }
.hk-standalone { width: min(710px,96vw); max-height: 94vh; display: flex; flex-direction: column }
.hk-gallery, .hk-gallery-win > .hk-gallery.content { display: block; min-height: 0; overflow: auto; padding: 14px; background: #ece9d8; text-align: left; user-select: none }
.hk-gallery h3 { margin: 0 0 8px; font-size: 14px; color: #163c75 }
.hk-prints { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 10px; margin-bottom: 16px }
.hk-prints article { background: #fffef8; border: 1px solid #aca899; padding: 5px; box-shadow: 1px 2px #cdcabc }
.hk-prints h4 { margin: 7px 5px 3px; font-size: 15px }
.hk-prints p { margin: 0 5px 6px; font-size: 13px; line-height: 1.55; color: #424452 }
.hk-locked .hk-print { background: #283245 }
.hk-locked img, .hk-locked svg { filter: brightness(0); opacity: .65 }
.hk-locked .hk-print::after { content: "?"; color: #abb6c3; font: 32px Tahoma; position: static; transform: none; text-shadow: none }
.hk-locked svg { position: absolute; z-index: -1 }
.hk-controls { margin-top: 14px; padding-top: 10px; border-top: 1px solid #aca899; display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px }
.hk-controls span { margin-right: auto; font-size: 13px }
.hk-controls button:last-child { color: #802525 }
@media (max-width: 560px) {
  .hk-prints { grid-template-columns: 1fr }
  .hk-prints .hk-print { float: left; width: 32%; height: 92px; margin-right: 10px }
  .hk-album .hk-panel { width: 90%; top: 32% }
  .hk-album img { width: 87%; height: 54% }
  .hk-note { font-size: 12px; width: 90px }
  .hk-actions, .hk-chapters { grid-template-columns: 1fr }
}
.hk-reduced .hk-ward *, .hk-reduced .hk-album img { animation: none !important }
.hk-reduced .hk-shard, .hk-reduced .hk-wink { display: none }
@media (prefers-reduced-motion: reduce) {
  .hk-end .hk-ward *, .hk-end .hk-album img { animation: none !important }
  .hk-shard, .hk-wink { display: none }
}
`
