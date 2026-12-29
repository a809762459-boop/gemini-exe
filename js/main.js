import * as L from './state-logic.js'
import {createAudioEngine} from './audio.js'
import {attachEscapeGuard,exitSession} from './escape-guard.js'
import {createWindowManager} from './window-manager.js'
import {createTearLayer} from './tear-canvas.js'
import {createHakimiPet} from './hakimi-pet.js'
import {createChat} from './apps/chat-app.js'
import {createRecycle} from './apps/recycle-app.js'
import {createPaint} from './apps/paint-app.js'
import {createFiles} from './apps/files-app.js'
import {createClock} from './apps/clock-app.js'
import {createMinesweeper} from './apps/minesweeper-app.js'
import {createConfigApp} from './apps/config-app.js'
import {createDialupApp} from './apps/dialup-app.js'
import {createSystem,createFinale} from './apps/watchdog-cmd-app.js'
import {createTapePlayer} from './apps/tape-player.js'
import {createEndingsAndGallery} from './apps/endings-gallery.js'
import {createEasterEggs} from './apps/easter-eggs.js'

const $=s=>document.querySelector(s)
const desktop=$('#desktop'),menu=$('nav'),wall=$('#wall'),shock=$('#shock')
const tear=createTearLayer(wall),audio=createAudioEngine(),state=L.createDesktopState()
const defaults={introCompleted:false,exitPromiseMade:false,endingsUnlocked:[],muted:false,reducedFlash:false}
const deskMenu=$('#deskmenu'),undo=deskMenu.querySelector('[data-desk=undo]')
const verify=$('#owner-verify'),ghost=$('#cursor-ghost')
let deletedOnce=false,verified=false,ghostCount=0,ghostTimer,ghostAnimation
let act=0,forestUsed=false,finaleTimer,typing,breakTimer
let desktopSince=0,breakingDown=false,breakdownTimer,nextAutonomyAction=0
const savedLabels=new Map()
let intro={phase:'loading'},exiting=false,settings={...defaults},toastTimer,flashTimer,lastFlash=-Infinity
let watchedTape=false,saveQueue=Promise.resolve()
const mouse={x:innerWidth/2,y:innerHeight/2}
let chatroomExposed=false,wallpaperRevertTimer,wallpaperFade
const screensaver=$('#screensaver'),saverCanvas=screensaver.querySelector('canvas')
let lastActivityAt=performance.now(),lastPointer={x:mouse.x,y:mouse.y}
let screensaverActive=false,idleStartAt=0,saverShownAt=0
let over='',since=0,lastTick=performance.now(),lastCheck=0,history=[],touches=0,uneasyStart,level=0
const onDesktop=()=>intro.phase==='desktop'
function logAction(text){history.push(text)}
const g={$,audio,state,mouse,desktop:onDesktop,phase:()=>intro.phase,
  getConfig:()=>g.configApp?.getConfig?.()||L.createConfigState(),
  setTypingSync:on=>g.chat?.setExternalTyping?.(on),
  onHighAutonomy(){
    const now=performance.now()
    if(!onDesktop()||act!==1||breakingDown||verify.open||now<nextAutonomyAction) return
    nextAutonomyAction=now+18000
    if(!wm.isOpen('mines')) openApp('mines')
    else if(!wm.isOpen('chat')) openApp('chat')
    else{
      const top=wm.getVisibleWindowRects().at(-1)
      if(top) wm.shakeWindow(top.id)
      else wm.focusWindow('mines')
    }
    say('「您把自主行动拉满啦？那我帮您把好玩的东西都打开哦 ✦」','smile')
  },
  logAction,getCareLog:()=>[...history],getRealDesktopCanvas:()=>tear.getSourceCanvas(),
  markDeletedOnce(){deletedOnce=true},prologueLevel:()=>intro.petInteractions,
  interactive:()=>onDesktop()||intro.phase.startsWith('disguise_'),
  watching:()=>state.hakimiState==='roaming'&&(state.suspicion>=35||!!over),
  action,adjust,say,toast,flash,mode,triggerBreakdown,enterAct2,playEnding,tapeWatched:()=>watchedTape}
g.markChatroomExposed=()=>{chatroomExposed=true}
g.isChatroomExposed=()=>chatroomExposed
const wm=g.wm=createWindowManager({desktopEl:$('#windows'),taskbarEl:$('#tasks'),onFocus(){
  if(!typing) audio.playClick()
  g.recycle?.interfere()
}})
const pet=g.pet=createHakimiPet(g)
g.chat=createChat(g)
g.recycle=createRecycle(g)
g.paint=createPaint(g)
g.files=createFiles(g)
g.clock=createClock(g)
g.mines=createMinesweeper(g)
g.configApp=createConfigApp(g)
g.dialup=createDialupApp(g)
const finale=g.finale=createFinale(g)
g.system=createSystem(g)
const eggs=g.eggs=createEasterEggs({wm,audio,pet,chat:g.chat,getCorruption:()=>state.corruption,getMadness:()=>state.madness,getReducedFlash:()=>settings.reducedFlash})
const apps={chat:g.chat.open,bbs:eggs.openOfflineBbs,recycle:g.recycle.open,files:g.files.open,paint:()=>g.paint.open(),clock:g.clock.open,
  mines:g.mines.open,config:g.configApp.open,dialup:g.dialup.open,...g.system}
const getReducedFlash=()=>settings.reducedFlash
const tapePlayer=createTapePlayer({wm,audio,getReducedFlash,onTapeComplete(){
  watchedTape=true
  clearScene()
  enterAct3()
}})
const endings=createEndingsAndGallery({
  desktopEl:desktop,audio,getReducedFlash,getTornFragments:()=>tear.getTornFragments(),
  getUnlockedEndings:()=>settings.endingsUnlocked,
  onUnlockEnding(id){
    const endingsUnlocked=[...new Set([...settings.endingsUnlocked,id])]
    persist({endingsUnlocked})
    $('#gallery').disabled=false
  },
  onJumpChapter:jumpChapter,onReplayIntro:()=>jumpChapter('prologue'),onExit:exit,
  async onResetSave(){
    await writeSave(defaults)
    settings={...defaults}
    watchedTape=false
    sync()
    jumpChapter('prologue')
  }
})

function toast(text){
  const el=$('#toast')
  clearTimeout(toastTimer)
  el.textContent=text
  el.hidden=false
  toastTimer=setTimeout(()=>el.hidden=true,2550)
}
function say(line,mood='calm'){
  g.chat.post(line,mood)
  pet.say(line,['serious','sad'].includes(mood))
}
function restoreBreakdown(){
  clearTimeout(breakdownTimer)
  if(!breakingDown) return
  breakingDown=false
  for(const [label,text] of savedLabels){
    label.textContent=text
    label.closest('.app')?.classList.remove('hijacked')
  }
  savedLabels.clear()
  document.body.classList.remove('breakdown')
  $('#pet').classList.remove('breakdown-stare')
  pet.setDollFreeze(state.hakimiState==='frozen_by_config')
}
function triggerBreakdown(reason='generic',durationMs=3000){
  if(breakingDown||exiting||!onDesktop()) return
  breakingDown=true
  document.body.classList.add('breakdown')
  audio.playBreakdownBurst?.()
  const labels=['别关掉我','门后有人','看椅子','别回头','留下来','你在看谁','门已反锁','不要走']
  document.querySelectorAll('#apps .app span').forEach((label,i)=>{
    savedLabels.set(label,label.textContent)
    label.closest('.app').classList.add('hijacked')
    label.textContent=labels[i%labels.length]
  })
  $('#pet').classList.add('breakdown-stare')
  pet.setDollFreeze(true)
  if(reason==='dislike') audio.speakUncanny?.('不要走。',{rate:.82,pitch:.72})
  logAction('系统发生 3 秒异常波动')
  breakdownTimer=setTimeout(()=>{
    restoreBreakdown()
    say('「抱歉，刚才系统有点卡顿呢，我们继续吧 ✦」','smile')
  },durationMs)
}
function flash(subtle=false,duration=subtle?220:185){
  const now=performance.now()
  if(settings.reducedFlash||now-lastFlash<400) return
  lastFlash=now
  shock.style.opacity=subtle?.32:1
  shock.hidden=false
  clearTimeout(flashTimer)
  flashTimer=setTimeout(()=>shock.hidden=true,duration)
}
function writeSave(patch){
  const request=saveQueue.then(async()=>{
    const response=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(patch),keepalive:true})
    if(!response.ok) throw Error('save')
  })
  saveQueue=request.catch(()=>{})
  return request
}
function persist(patch){
  Object.assign(settings,patch)
  writeSave(patch).catch(()=>toast('本次进度或设置没有保存。'))
}
function sync(){
  $('#gallery').disabled=!settings.endingsUnlocked.length
  document.body.classList.toggle('reduced-flash',settings.reducedFlash)
  if(settings.reducedFlash) shock.hidden=true
  audio.setMuted(settings.muted)
  $('#sound').textContent=settings.muted?'◀×':'◀))'
  $('#mute').setAttribute('aria-pressed',settings.muted)
  $('#flash').setAttribute('aria-pressed',settings.reducedFlash)
}
function toggle(key){
  persist({[key]:!settings[key]})
  sync()
  toast((key==='muted'?'静音':'降低频闪')+(settings[key]?'已开启':'已关闭'))
}
function cleanup(){
  exiting=true
  tear.hide()
  clearScene()
  window.__hakimiTornFragments=[]
}
function exit(){
  if(exiting) return
  try{cleanup()}finally{exitSession()}
}
window.addEventListener('pagehide',()=>{
  if(!exiting){cleanup();navigator.sendBeacon('/api/session/exit')}
})
attachEscapeGuard({bannerEl:$('#banner'),onExit:exit,onToggleMute:()=>toggle('muted'),onToggleReducedFlash:()=>toggle('reducedFlash')})
function adjust(changes){
  Object.assign(state,L.adjustHiddenMetrics(state,changes))
  if(state.ghostDateTriggered) state.corruption=Math.max(88,state.corruption)
  desktop.classList.remove('corruption-0','corruption-1','corruption-2','corruption-3')
  level=L.getCorruptionLevel(state.corruption)
  desktop.classList.add('corruption-'+level)
  document.body.classList.toggle('frenzy',state.madness>=40)
  if(onDesktop()) audio.setHorrorIntensity(state)
}
function mode(name){
  if(finale.ally&&name!=='overdrive_ally') return
  const wasFrozen=state.hakimiState==='frozen_by_config'
  Object.assign(state,L.setPetState(state,name))
  if(wasFrozen&&name!=='frozen_by_config'&&!breakingDown) pet.setDollFreeze(false)
  if(state.hakimiState!=='lured') $('#sticker').hidden=true
}
function resetScreensaver(){
  screensaverActive=false
  screensaver.hidden=true
  idleStartAt=saverShownAt=0
  lastActivityAt=performance.now()
}
function recordActivity(e){
  if(e.type!=='keydown'){
    if(screensaverActive&&e.type==='pointermove'&&
      Math.hypot(e.clientX-lastPointer.x,e.clientY-lastPointer.y)<=12) return
    lastPointer={x:e.clientX,y:e.clientY}
  }
  lastActivityAt=performance.now()
  if(!screensaverActive) return
  const idleSec=Math.max(40,Math.round((performance.now()-idleStartAt)/1000))
  resetScreensaver()
  logAction('触发了 2003 闲置屏保')
  g.chat.post(`「您刚才发呆了 ${idleSec} 秒。呼吸很平稳呢 ✦」`)
}
for(const event of ['pointermove','pointerdown','keydown']) window.addEventListener(event,recordActivity,true)
function tickScreensaver(now){
  if(!onDesktop()||finale.active||verify.open||exiting){
    if(screensaverActive) resetScreensaver()
    return
  }
  if(!screensaverActive){
    if(now-lastActivityAt<40000) return
    idleStartAt=lastActivityAt
    saverShownAt=now
    screensaverActive=true
    screensaver.hidden=false
  }
  const t=(now-saverShownAt)/1000,w=innerWidth,h=innerHeight
  if(saverCanvas.width!==w||saverCanvas.height!==h){
    saverCanvas.width=w
    saverCanvas.height=h
  }
  const ctx=saverCanvas.getContext('2d')
  ctx.clearRect(0,0,w,h)
  ctx.font='bold '+Math.min(42,w/12)+'px Tahoma, SimSun, serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  const bounce=(span,speed)=>span-Math.abs((span*.6+t*speed)%(2*span)-span)
  const dx=Math.min(w/2,Math.max(ctx.measureText('Windows 2003').width,ctx.measureText('那我看着您睡就好 ✦').width)/2+12)
  const x=settings.reducedFlash?w/2:dx+bounce(Math.max(1,w-2*dx),78)
  const y=settings.reducedFlash?h/2:36+bounce(Math.max(1,h-72),49)
  const lines=['Windows 2003','睡着了吗？','那我看着您睡就好 ✦']
  const stage=t>=11?2:t>=5?1:0
  const mix=stage?Math.min(1,(t-(stage===1?5:11))/.8):1
  ctx.fillStyle='#e2e8f3'
  if(mix<1){
    ctx.globalAlpha=1-mix
    ctx.fillText(lines[stage-1],x,y)
  }
  ctx.globalAlpha=mix
  ctx.fillText(lines[stage],x,y)
  if(stage===2){
    ctx.font='16px serif'
    ctx.shadowBlur=12
    for(const [offset,color] of [[-19,'#e84c8f'],[19,'#f6c244']]){
      ctx.shadowColor=ctx.fillStyle=color
      ctx.fillText('✦',w/2+offset,h*.28)
    }
    ctx.shadowBlur=0
  }
  ctx.globalAlpha=1
}
function startMenu(show){
  menu.hidden=!show
  $('#start').setAttribute('aria-expanded',show)
}
window.addEventListener('keydown',e=>{
  audio.unlock()
  if(e.key==='Escape'){startMenu(false);deskMenu.hidden=true}
})
window.addEventListener('pointerdown',e=>{
  audio.unlock()
  if(!e.target.closest('nav,#start')) startMenu(false)
  if(!deskMenu.contains(e.target)) deskMenu.hidden=true
},true)
document.oncontextmenu=e=>e.preventDefault()
function regret(on){
  undo.textContent=on?'撤销 后悔(U)':'撤销 删除(U)'
  undo.classList.toggle('undo-regret',on)
}
desktop.addEventListener('contextmenu',e=>{
  if(!onDesktop()||e.target!==desktop) return
  e.preventDefault()
  undo.hidden=undo.disabled=!deletedOnce
  regret(false)
  deskMenu.hidden=false
  deskMenu.style.left=Math.max(0,Math.min(e.clientX,innerWidth-deskMenu.offsetWidth))+'px'
  deskMenu.style.top=Math.max(0,Math.min(e.clientY,innerHeight-38-deskMenu.offsetHeight))+'px'
})
undo.onpointerenter=()=>regret(true)
undo.onpointerleave=()=>regret(false)
deskMenu.onclick=e=>{
  deskMenu.hidden=true
  switch(e.target.dataset.desk){
    case 'undo':
      if(deletedOnce) say('「已经撤销啦。您想留着的东西，我都会替您看好。」')
      break
    case 'refresh': desktop.focus();audio.playHddSeek();break
    case 'chat': g.chat.open();break
    case 'props': openDisplayProps();break
  }
}
function resetWallpaper(){
  clearTimeout(wallpaperRevertTimer)
  wallpaperFade?.remove()
  wallpaperFade=null
  desktop.classList.remove('sunny-bg','classic-teal-bg')
}
function applyWallpaper(key){
  resetWallpaper()
  if(key==='eerie') return
  desktop.classList.add(key==='sunny'?'sunny-bg':'classic-teal-bg')
  wallpaperRevertTimer=setTimeout(()=>{
    // Gradients and image URLs cannot interpolate directly.
    const layer=wallpaperFade=document.createElement('div')
    layer.className='wallpaper-fade'
    layer.style.background=getComputedStyle(desktop,'::before').background
    desktop.prepend(layer)
    desktop.classList.remove('sunny-bg','classic-teal-bg')
    layer.animate([{opacity:1},{opacity:0}],{duration:1200,easing:'ease'}).onfinish=()=>layer.remove()
    logAction('试图更换 2003 桌面壁纸')
    say('「外面太阳太刺眼啦，还是阴天对眼睛好哦 ✦」')
  },3000)
}
function openDisplayProps(){
  const id='display-props'
  if(wm.isOpen(id)) return wm.focusWindow(id)
  const contentEl=document.createElement('div')
  contentEl.innerHTML=`<fieldset><legend>背景</legend>
    <div class="crt-preview"><div></div></div>
    墙纸(W)
    <div class="wp-list" role="listbox" aria-label="墙纸">
      <button role="option" data-wp="eerie">雾夜电线杆 (当前)</button>
      <button role="option" data-wp="sunny">阳光蓝天草地 (Bliss)</button>
      <button role="option" data-wp="teal">Win2000 经典青绿</button>
    </div></fieldset>
    <div class="props-buttons"><button>确定</button><button>取消</button><button>应用(A)</button></div>`
  const preview=contentEl.querySelector('.crt-preview div')
  const options=contentEl.querySelectorAll('.wp-list button')
  function select(key){
    preview.dataset.wp=key
    for(const option of options) option.setAttribute('aria-selected',option.dataset.wp===key)
  }
  for(const option of options) option.onclick=()=>select(option.dataset.wp)
  select(desktop.classList.contains('sunny-bg')?'sunny':desktop.classList.contains('classic-teal-bg')?'teal':'eerie')
  const [ok,cancel,apply]=contentEl.querySelectorAll('.props-buttons button')
  apply.onclick=()=>applyWallpaper(preview.dataset.wp)
  cancel.onclick=()=>wm.closeWindow(id)
  ok.onclick=()=>{apply.onclick();wm.closeWindow(id)}
  wm.openWindow({id,title:'显示属性',width:420,height:375,className:'display-props',contentEl})
}
function verifyOwner(){
  verified=true
  audio.playErrorDing()
  const canvas=verify.querySelector('canvas'),ctx=canvas.getContext('2d')
  const {width,height}=canvas
  ctx.filter='grayscale(1) brightness(.53)'
  ctx.drawImage(tear.getSourceCanvas(),0,0,width,height)
  const frame=ctx.getImageData(0,0,width,height)
  for(let y=0;y<height;y++){
    const scanline=y%3===2 ? .69 : 1
    for(let i=y*width*4;i<(y+1)*width*4;i+=4){
      const value=(frame.data[i]+Math.random()*15-7)*scanline
      frame.data[i]=value*.76
      frame.data[i+1]=value*1.08+8
      frame.data[i+2]=value*.97+6
    }
  }
  ctx.putImageData(frame,0,0)
  startMenu(false)
  deskMenu.hidden=true
  verify.showModal()
}
verify.querySelector('button').onclick=()=>{
  verify.close()
  logAction('通过了机主活性核验')
  say('「核验通过。欢迎您，第 4 号机主 ✦」')
}
function hideGhost(){
  clearTimeout(ghostTimer)
  ghostAnimation?.cancel()
  ghostAnimation=null
  ghost.hidden=true
}
for(const icon of [$('#icon-watchdog'),$('#icon-recycle')]){
  icon.addEventListener('pointerenter',()=>{
    if(!onDesktop()||state.corruption<40||ghostCount>=2||!ghost.hidden) return
    clearTimeout(ghostTimer)
    ghostTimer=setTimeout(()=>{
      if(!onDesktop()||verify.open||state.corruption<40||!icon.matches(':hover')) return
      ghostCount++
      const r=$('#icon-chat').getBoundingClientRect()
      ghost.hidden=false
      ghostAnimation=ghost.animate([
        {transform:'translate('+mouse.x+'px,'+mouse.y+'px)'},
        {transform:'translate('+(r.left+r.width/2)+'px,'+(r.top+r.height/2)+'px)'}
      ],{duration:1650,easing:'ease-in-out',fill:'forwards'})
      ghostAnimation.onfinish=hideGhost
      toast('「是不是有点累、手滑啦？没关系，我帮你扶一下鼠标哦 ✦」')
    },900)
  })
  icon.addEventListener('pointerleave',()=>clearTimeout(ghostTimer))
}
$('#start').onclick=()=>{if(!typing) audio.playClick();startMenu(menu.hidden)}
$('#mute').onclick=$('#sound').onclick=()=>toggle('muted')
$('#flash').onclick=()=>toggle('reducedFlash')
$('#exit').onclick=exit
$('#replay').onclick=()=>jumpChapter('prologue')
$('#gallery').onclick=()=>{startMenu(false);endings.openGallery(wm)}
$('#mail').ondblclick=g.files.mail
const explorationApps=new Set(['files','recycle','paint','clock','bbs','mines','config','dialup'])
function openApp(key){
  if(onDesktop()&&explorationApps.has(key)) adjust({corruption:Math.min(4,100-state.corruption)})
  return apps[key]()
}
$('#clock').ondblclick=()=>openApp('clock')
for(const b of document.querySelectorAll('[data-open]')){
  const fn=()=>openApp(b.dataset.open)
  if(b.classList.contains('app')){
    b.dataset.watch=b.textContent.trim()
    b.ondblclick=fn
    b.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat){e.preventDefault();fn()}}
  }else b.onclick=()=>{startMenu(false);fn()}
}
function action(key){
  if(!g.interactive()) return
  if(key==='chat') return g.chat.open()
  if(key==='quit'){
    persist({exitPromiseMade:true,introCompleted:true})
    pet.lockQuitButton()
    logAction('选择了退出桌宠')
    pet.say('「好的！已为您记住退出前状态，下次开机直接回到这里，就不用再选啦 ✦」',false,6200)
    return transition(L.stepIntroExitAttempt(intro))
  }
  if(key==='touch'){touches++;audio.playPurrGreeting();pet.face('happy',1450)}
  if(key==='fish'){pet.dropToy('fish');audio.playFishCrunch();pet.face('happy',500)}
  const laserOn=key==='laser'&&pet.toggleLaser()
  if(key==='ball') pet.dropToy('ball')
  if(key==='toss'&&onDesktop()) adjust({madness:12})
  const time=onDesktop()?g.clock.time():new Date().toTimeString().slice(0,5)
  const lines={
    touch:[touches%2?'嗯……再往左一点。对，耳朵后面。':'这边也摸一下，不然另一只耳朵要吃醋了。','shy'],
    fish:['咔嚓。尾巴那一截给你留着，别说我小气。','smile'],
    fortune:['今日小吉。宜赖床，忌把热茶放在键盘边上。幸运色是紫色。','wink'],
    time:['现在是 '+time+'。要不要起来接杯水？','calm'],
    rest:['那我小声一点。你忙完了，碰一下我的耳朵就好。','calm'],
    laser:[laserOn?'这颗小红点，是你在动吗？':'咦，小红点躲到哪里去了？','wink'],
    ball:['捡到了就还你。说好了，别再扔那么远呀。','smile'],
    toss:['哎！放低点，下面是硬的！','pout']
  }
  if(!lines[key]) return
  logAction(({touch:'摸头',fish:'喂鱼',time:'报时',fortune:'运势',rest:'发呆',toss:'拎起',
    laser:laserOn?'打开了激光笔':'关掉了激光笔',ball:'丢了毛线球'})[key])
  if(onDesktop()) return say(...lines[key])
  if(intro.phase==='disguise_calm') pet.say(lines[key][0])
  transition(L.stepIntroPetInteraction(intro,key,performance.now()))
  drainWallpaper()
}
function drainWallpaper(){
  tear.setBgDrain(Math.min(0.32,(intro.clicks+intro.petInteractions)*0.018))
}
wall.onclick=e=>{
  if(!intro.phase.startsWith('disguise_')) return
  logAction('('+e.clientX+','+e.clientY+')')
  tear.stampClickWear(e.clientX,e.clientY)
  if(intro.phase==='disguise_calm'){
    if(intro.clicks===0) pet.say('「点不开别急呀，可能那个图标本来就是画在纸上的。」')
    if(intro.clicks===3) pet.say('「你的鼠标好轻，我这边听起来像隔着一层玻璃。」')
  }
  transition(L.stepIntroClick(intro))
  drainWallpaper()
}
function transition(next){
  const old=intro.phase
  intro=next
  if(next.phase==='disguise_uneasy'){
    if(old!==next.phase){
      uneasyStart=performance.now()
      level=1
      tear.setUneasyLevel(1)
      audio.setHorrorIntensity({corruption:13,musicBox:false})
      document.body.classList.add('uneasy')
    }
    if(old!==next.phase&&!intro.exitAttempts)
      pet.say('摸了我 '+touches+' 次。桌面点了 '+intro.clicks+' 下。\n我没记错吧？',false,4200)
  }else if(next.phase==='breaking'&&old!==next.phase){
    document.body.classList.remove('uneasy')
    pet.hide()
    audio.speakUncanny?.('桌面已经为您恢复好了。')
    pet.say('「桌面已经为您恢复好了。」',false,1300)
    const speechDeadline=performance.now()+3200
    breakTimer=setTimeout(function impact(){
      // Let slower voices finish before the cut, without waiting on a stalled service.
      if(audio.isSpeaking?.()&&performance.now()<speechDeadline){
        breakTimer=setTimeout(impact,80)
        return
      }
      pet.hide()
      tear.playJumpscareBreak({audio,flash,reducedFlash:settings.reducedFlash,
        onTear(){
          intro.phase='tearing'
          desktop.hidden=false
          document.body.classList.add('tearing')
          pet.corner()
        },
        onComplete(){
          persist({introCompleted:true})
          reveal()
        }})
    },1300)
  }
}
function showDesktop(chapter=1){
  act=chapter
  desktopSince=performance.now()
  lastActivityAt=desktopSince
  intro.phase='desktop'
  document.body.classList.remove('tearing')
  desktop.hidden=desktop.inert=$('#crt').hidden=false
  tear.hide()
  pet.reset()
}
function reveal(returning=false){
  showDesktop()
  verified=false
  ghostCount=0
  desktop.classList.remove('watch-bg')
  // adjust also starts the desktop ambience, or queues it until audio unlocks.
  adjust({corruption:Math.max(0,20-state.corruption)})
  if(returning) return say('「欢迎回来，我按约定把上次的画面留好了，不用再选啦 ✦」','smile')
  say('欢迎回来。……叫错了。右键点我，或者去回收站看看他留的东西。','smile')
}
function clearScene(){
  chatroomExposed=false
  resetWallpaper()
  resetScreensaver()
  lastPointer={x:mouse.x,y:mouse.y}
  act=0
  nextAutonomyAction=0
  restoreBreakdown()
  clearTimeout(breakTimer)
  clearTimeout(finaleTimer)
  typing?.remove()
  typing=null
  hideGhost()
  if(verify.open) verify.close()
  deskMenu.hidden=true
  g.mines?.clear?.()
  g.configApp?.clear?.()
  g.dialup?.clear?.()
  pet.setDollFreeze?.(false)
  pet.hide()
  startMenu(false)
  endings.closeOverlay()
  tapePlayer.close()
  for(const id of wm.getOpenWindowIds()) wm.closeWindow(id)
  finale.stop()
  eggs.stop()
  g.recycle.clear()
  mode('roaming')
  clearTimeout(toastTimer)
  clearTimeout(flashTimer)
  $('#toast').hidden=shock.hidden=$('#speech').hidden=$('#petmenu').hidden=true
  audio.stopAll()
  document.body.classList.remove('frenzy','uneasy','tearing')
  lastTick=performance.now()
  over=''
}
function begin(){
  desktop.inert=desktop.hidden=$('#crt').hidden=true
  history=[];touches=0;level=0;deletedOnce=false
  desktop.classList.remove('watch-bg','corruption-1','corruption-2','corruption-3')
  $('#clock').classList.remove('jump')
  intro=L.createIntroState()
  tear.resetToDisguise()
  pet.reset()
  pet.say('我叫 Gemini。摸摸头，或者右键叫我吃饭吧 ✦',false,6500)
}
function enterAct2(replayMode=watchedTape){
  clearScene()
  showDesktop(2)
  g.clock.reset(true)
  adjust({corruption:Math.max(0,88-state.corruption),madness:35})
  audio.playGhostDateDrone?.()
  flash(true)
  say('别回头。摄像机拍得到你身后。','serious')
  tapePlayer.open({replayMode})
}
function enterAct3(){
  if(typing||finale.active) return
  const first=!forestUsed
  if(first){
    forestUsed=true
    audio.enterForestSilence(3000)
    logAction('系统进入静默')
  }
  showDesktop(3)
  g.clock.reset(true)
  adjust({corruption:100,madness:100})
  if(!first) return finale.start()
  typing=document.createElement('div')
  typing.className='status'
  typing.textContent='Gemini 正在输入……'
  g.chat.open()
  const chatBody=$('.im')||$('.window.active .content')
  chatBody?.append(typing)
  finaleTimer=setTimeout(()=>{
    typing.remove()
    typing=null
    if(!exiting&&act===3) finale.start()
  },5500)
}
function playEnding(id){
  // The gallery can return to a usable desktop after dismissing the ending.
  jumpChapter('act1')
  endings.playEnding(id)
}
function jumpChapter(id){
  if(id!=='act2') clearScene()
  Object.assign(state,L.createDesktopState())
  $('#mail').hidden=true
  g.clock.reset()
  if(id==='prologue') return begin()
  if(id==='act2') return enterAct2(true)
  if(id==='act3') return enterAct3()
  if(id==='act1') reveal()
}
function loop(now){
  if(exiting) return
  const dt=Math.max(0,now-lastTick)
  lastTick=now
  if(intro.phase==='disguise_uneasy'){
    const elapsed=now-uneasyStart
    const stage=elapsed>10300?3:elapsed>6600?2:1
    if(stage!==level&&elapsed<14000){
      level=stage
      tear.setUneasyLevel(stage)
      audio.setHorrorIntensity({corruption:stage*27,madness:stage*4,musicBox:false})
      pet.face('uncanny')
      pet.say(stage===2?'你点的地方，我这边也会凹下去。':'上一个人点到这里，就把手拿开了。\n你怎么还在动？',true)
    }
    transitionTick(elapsed)
  }else if(onDesktop()){
    if(finale.active) finale.tick(dt)
    const result=L.tickDesktopTimers(state,dt)
    Object.assign(state,result.state)
    for(const event of result.events){
      if(event==='bin_trap_burst') g.recycle.burst()
      if(event==='chase_ended') g.recycle.end()
      if(event==='config_freeze_ended'){
        pet.setDollFreeze?.(false)
        if(breakingDown) pet.setDollFreeze(true)
        g.configApp?.snapBackAutonomy?.()
        say('「原来把我调成 0%，是为了偷偷改配置呀？真聪明呢 ✦」','wink')
      }
      if(event==='window_box_ended'){
        pet.hopOntoTopWindow?.()
        say('「门稍微有点小呢，我帮您推宽一点哦 ✦」','smile')
      }
      if(event==='lure_ended'){
        mode('roaming')
        say('纸背也吃完了。你刚才在改什么？','pout')
      }
    }
    g.recycle.tick(Math.min(60,dt),now)
    if(now-lastCheck>=100){
      lastCheck=now
      if(state.corruption>=35&&!desktop.classList.contains('watch-bg')&&
        (wm.getOpenWindowIds().length>0||now-desktopSince>=35000))
        desktop.classList.add('watch-bg')
      if(!verified&&act===1&&state.corruption>=28) verifyOwner()
      const name=document.elementFromPoint(mouse.x,mouse.y)?.closest('[data-watch]')?.dataset.watch||''
      if(over!==name){over=name;since=now}
      if(!typing) g.chat.tick(name,(now-since)/1000)
      g.paint.vandalize()
      if(!state.ghostDateTriggered&&level>=2){
        const jump=now%13700<560
        $('#clock').classList.toggle('jump',jump)
        $('#clock').textContent=jump?'03:14':g.clock.time()
      }
    }
  }
  tickScreensaver(now)
  pet.tick(Math.min(40,dt),now)
  requestAnimationFrame(loop)
}
function transitionTick(elapsed){
  const next=L.stepIntroTick(intro,Math.max(0,elapsed-intro.uneasyElapsedMs))
  if(next.phase!==intro.phase) transition(next)
  else intro=next
}
const info=await fetch('/api/session/info').then(r=>r.json()).catch(()=>({}))
Object.assign(settings,info.save)
watchedTape=settings.endingsUnlocked.length>0
sync()
const response=await fetch('/api/session/desktop-capture',{cache:'no-store'}).catch(()=>null)
await tear.loadWallpaper({imageBlobOrNull:response?.status===200?await response.blob():null})
if(settings.exitPromiseMade||settings.endingsUnlocked?.length){
  reveal(true)
}
else begin()
requestAnimationFrame(loop)
