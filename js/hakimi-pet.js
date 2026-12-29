const sprites={
  idle:'./assets/pet/idle.png',happy:'./assets/pet/happy.png',grabbed:'./assets/pet/grabbed.png',
  sit:'./assets/pet/sit.png',walk:'./assets/pet/walk.png',uncanny:'./assets/pet/uncanny.png',
  glitch:'./assets/pet/uncanny.png'
}
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
// Sum the union of clipped rectangles, counting stacked windows only once.
function coveredArea(rects){
  if(!rects.length) return 0
  const edges=[...new Set(rects.flatMap(r=>[r.left,r.right]))].sort((a,b)=>a-b)
  rects.sort((a,b)=>a.top-b.top)
  let area=0
  for(let i=1;i<edges.length;i++){
    let bottom=-Infinity
    for(const r of rects){
      if(r.left>=edges[i]||r.right<=edges[i-1]) continue
      area+=(edges[i]-edges[i-1])*Math.max(0,r.bottom-Math.max(bottom,r.top))
      bottom=Math.max(bottom,r.bottom)
    }
  }
  return area
}
export function createHakimiPet(g){
  const { $,audio,state,mouse }=g,el=$('#pet'),img=el.firstChild,menu=$('#petmenu'),speech=$('#speech')
  const bin=$('#icon-recycle'),quit=menu.querySelector('[data-action=quit]')
  const dot=$('#laser-dot'),toyEl=$('#pet-toy'),laserButton=menu.querySelector('[data-action=laser]')
  const size=el.offsetWidth||144
  let x=0,y=0,vx=0,vy=0,drag,flight=false,until=0,mood='',direction=-1,speechTimer,perch,landing=0
  let laser=false,toy,slide=0,walking=false,nextStep=0,nextPerch=0
  let frozen=false,freezeEnd=0,nextFreeze=0,uncannyStare=false,lastMove=0,restUntil=0
  let boxedSince=null
  for(const src of new Set(Object.values(sprites))) new Image().src=src
  const floor=()=>Math.max(0,innerHeight-size-(g.desktop()?38:39))
  const trapped=()=>['trapped_in_bin','stalker_girl'].includes(state.hakimiState)
  function pose(name){
    if(name==='glitch') name='uncanny'
    if(!Object.hasOwn(sprites,name)) name='idle'
    if(img.dataset.pose!==name){img.dataset.pose=name;img.src=sprites[name]}
    el.classList.toggle('facing-right',name==='walk'&&direction>0)
  }
  function face(name,ms=1350){
    mood=name
    until=performance.now()+ms
    if(!frozen&&!drag) pose(name)
  }
  function place(){
    x=clamp(x,0,innerWidth-size)
    y=clamp(y,0,floor())
    el.style.translate=Math.round(x)+'px '+Math.round(y)+'px'
    el.classList.toggle('near-start',x<250&&y+size>innerHeight-385)
    if(!speech.hidden){
      speech.style.left=clamp(x+size/2-speech.offsetWidth/2,6,innerWidth-speech.offsetWidth-6)+'px'
      speech.style.top=(y>speech.offsetHeight+12?y-speech.offsetHeight-5:y+size)+'px'
    }
  }
  function say(line,cold=false,duration=4200){
    clearTimeout(speechTimer)
    speech.hidden=!line
    speech.textContent=line
    speech.classList.toggle('cold',cold)
    place()
    if(line) speechTimer=setTimeout(()=>speech.hidden=true,duration)
  }
  function lockQuitButton(){
    quit.disabled=true
    quit.textContent='已为您选择'
  }
  function setDollFreeze(on){
    frozen=!!on
    if(frozen&&drag){
      const {id}=drag
      drag=null
      if(el.hasPointerCapture(id)) el.releasePointerCapture(id)
      bin.classList.remove('target')
      flight=y<floor()
      vx=vy=0
    }
    freezeEnd=0
    el.classList.toggle('doll-freeze',frozen)
    pose(frozen?'uncanny':'idle')
  }
  function positionDot(){
    dot.style.translate=mouse.x+'px '+mouse.y+'px'
  }
  function toggleLaser(on=!laser){
    laser=!!on
    dot.hidden=!laser
    laserButton.setAttribute('aria-pressed',laser)
    slide=0
    if(laser){
      toy=null
      toyEl.hidden=true
      positionDot()
    }
    return laser
  }
  function dropToy(kind='ball'){
    toggleLaser(false)
    toy={x:clamp(mouse.x-14,0,innerWidth-28),y:-28,vx:mouse.x>innerWidth/2?-.093:.093,vy:0}
    toyEl.dataset.kind=kind
    toyEl.style.translate=toy.x+'px -28px'
    toyEl.hidden=false
  }
  function moveToy(dt){
    const bottom=floor()+size-28
    toy.x+=toy.vx*dt
    toy.y+=(toy.vy+=.0026*dt)*dt
    if(toy.x<0||toy.x>innerWidth-28) toy.vx*=-.7
    toy.x=clamp(toy.x,0,innerWidth-28)
    if(toy.y>=bottom){
      toy.y=bottom
      toy.vy=toy.vy>.18?-toy.vy*.53:0
      toy.vx*=.72
    }
    toyEl.style.translate=Math.round(toy.x)+'px '+Math.round(toy.y)+'px'
    toyEl.style.rotate=Math.round(toy.x*2)+'deg'
  }
  function hide(){
    boxedSince=null
    if(drag&&el.hasPointerCapture(drag.id)) el.releasePointerCapture(drag.id)
    drag=perch=toy=null
    bin.classList.remove('target')
    toggleLaser(false)
    clearTimeout(speechTimer)
    el.hidden=menu.hidden=speech.hidden=toyEl.hidden=true
  }
  function reset(){
    hide()
    const now=performance.now()
    vx=vy=until=restUntil=0
    flight=walking=uncannyStare=false
    lastMove=now
    nextStep=now+2400
    nextPerch=now+4800
    nextFreeze=now+5500
    x=innerWidth*.74
    y=floor()
    el.hidden=false
    el.className=''
    quit.disabled=false
    quit.textContent='退出桌宠'
    setDollFreeze(false)
    place()
  }
  el.oncontextmenu=e=>{
    e.preventDefault()
    if(!g.interactive()) return
    menu.querySelector('[data-action=chat]').hidden=!g.desktop()
    quit.hidden=g.desktop()
    say('')
    menu.hidden=false
    menu.style.left=clamp(e.clientX,4,innerWidth-menu.offsetWidth-5)+'px'
    menu.style.top=clamp(e.clientY-menu.offsetHeight,4,innerHeight-menu.offsetHeight-5)+'px'
  }
  menu.onclick=e=>{
    const key=e.target.dataset.action
    if(!key||e.target.disabled) return
    menu.hidden=true
    g.action(key)
    if(key==='quit') lockQuitButton()
  }
  window.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)) menu.hidden=true},true)
  window.addEventListener('keydown',e=>{if(e.key==='Escape') menu.hidden=true})
  window.addEventListener('pointermove',e=>{
    lastMove=performance.now()
    mouse.x=e.clientX
    mouse.y=e.clientY
    if(laser) positionDot()
    if(uncannyStare){
      uncannyStare=false
      if(!frozen&&!drag){
        pose('idle')
        restUntil=lastMove+180
        nextFreeze=Math.max(nextFreeze,lastMove+2200)
      }
    }
  })
  function overlaps(){
    const r=bin.getBoundingClientRect()
    return g.desktop()&&x+size*.8>r.left&&x+size*.2<r.right&&y+size*.85>r.top&&y+size*.15<r.bottom
  }
  el.onpointerdown=e=>{
    if(e.button!==0||!g.interactive()||drag||frozen||state.hakimiState==='frozen_by_config') return
    boxedSince=null
    el.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,dx:e.clientX-x,dy:e.clientY-y,t:e.timeStamp,x,y,moved:false}
    flight=uncannyStare=false
    perch=null
    vx=vy=slide=0
    pose('grabbed')
    audio.playPetBounce()
  }
  el.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id) return
    const nx=e.clientX-drag.dx,ny=e.clientY-drag.dy,dt=Math.max(8,e.timeStamp-drag.t)
    if(!drag.moved&&Math.hypot(nx-drag.x,ny-drag.y)<5) return
    if(!drag.moved) say('')
    drag.moved=true
    vx=clamp((nx-x)/dt,-2.4,2.4)
    vy=clamp((ny-y)/dt,-2.2,2.2)
    drag.t=e.timeStamp
    x=nx;y=ny
    place()
    bin.classList.toggle('target',overlaps())
  }
  function release(e){
    if(!drag||drag.id!==e.pointerId) return
    const old=drag
    drag=null
    bin.classList.remove('target')
    if(e.type==='pointerup'&&old.moved&&overlaps()) return g.recycle.trap()
    if(e.timeStamp-old.t>95) vx=vy=0
    flight=y<floor()||old.moved
    if(e.type==='pointerup') g.action(old.moved?'toss':'touch')
  }
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=release
  function jumpTo(win){
    if(!win||drag||trapped()||['lured','boxed_by_windows','frozen_by_config'].includes(state.hakimiState)||frozen) return
    flight=false
    perch=win
    landing=performance.now()+4000
    x=win.offsetLeft+Math.min(win.offsetWidth*.55,win.offsetWidth-size)
    y=win.offsetTop-size+10
    pose('sit')
    place()
  }
  const visibleWindows=()=>g.wm?.getVisibleWindowRects?.()||[]
  function hopOntoTopWindow(){
    const top=visibleWindows().at(-1)
    if(!top) return
    until=0
    jumpTo(top.win)
  }
  function isBoxed(rects){
    let leftBlocked=x<=22,rightBlocked=x+size>=innerWidth-22
    const clipped=[]
    for(const r of rects){
      if(r.right>=x-22&&r.left<=x&&r.right<x+size) leftBlocked=true
      if(r.left<=x+size+22&&r.right>=x+size&&r.left>x) rightBlocked=true
      const left=Math.max(x,r.left),right=Math.min(x+size,r.right)
      if(right>left) clipped.push({left,right,top:Math.max(y,r.top),bottom:Math.min(y+size,r.bottom)})
    }
    return (leftBlocked&&rightBlocked&&rects.length>0)||coveredArea(clipped)>=size*size*.65
  }
  function pushWindow(rects){
    const cx=x+size/2,cy=y+size/2
    let target,nearest=Infinity,pushDx=0,pushDy=0
    for(const r of rects){
      const distance=Math.hypot(cx-clamp(cx,r.left,r.right),cy-clamp(cy,r.top,r.bottom))
      if(distance>nearest) continue
      const dx=(r.left+r.right)/2-cx,dy=(r.top+r.bottom)/2-cy
      const side=r.right<=x||r.left>=x+size
      const canMoveX=dx>0?r.right<innerWidth:r.right>100
      const canMoveY=dy>0?r.top<innerHeight-72:r.top>0
      if(!canMoveX&&!canMoveY) continue
      const horizontal=canMoveX&&(side||Math.abs(dx)>=Math.abs(dy)||!canMoveY)
      pushDx=horizontal?(dx>0?4:-4):0
      pushDy=horizontal?0:(dy>0?4:-4)
      nearest=distance
      target=r
    }
    if(target){
      if(pushDx) direction=Math.sign(pushDx)
      g.wm.nudgeWindow(target.id,pushDx,pushDy)
    }
    pose('walk')
  }
  function interactWithWindows(now){
    const boxed=state.hakimiState==='boxed_by_windows'
    if(!g.desktop()||flight||(!boxed&&state.hakimiState!=='roaming')){
      boxedSince=null
      return false
    }
    const rects=visibleWindows().filter(r=>r.win!==perch&&r.bottom>y&&r.top<y+size&&r.right>=x-22&&r.left<=x+size+22)
    if(boxed){
      boxedSince=null
      if(state.windowBoxRemainingMs<=2200) pushWindow(rects)
      else pose('idle')
      return true
    }
    if(!isBoxed(rects)){
      boxedSince=null
      return false
    }
    boxedSince??=now
    if(now-boxedSince>=450){
      boxedSince=perch=null
      g.mode('boxed_by_windows')
      g.logAction?.('用窗口把 Gemini 围在了角落')
      g.say('「哇，您把窗口排得这么整齐，是特意给我搭的小房间吗？谢谢您 ✦」','smile')
    }
    pose('idle')
    return true
  }
  function fly(dt){
    x+=vx*dt
    y+=(vy+=.004*dt)*dt
    if(x<0||x>innerWidth-size) vx*=-.68
    if(y<=0) vy=Math.abs(vy)*.6
    if(y>=floor()){
      if(Math.abs(vy)>.35) audio.playPetBounce()
      vy*=-.48
      vx*=.67
      if(Math.abs(vy)<.19){flight=false;vy=vx=0}
      y=floor()
    }
  }
  function chase(dt,now){
    const target=toy?toy.x+14:mouse.x
    const distance=clamp(target-size/2,0,innerWidth-size)-x
    slide+=(clamp(distance*.006,-.58,.58)-slide)*(1-Math.exp(-dt/107))
    x+=slide*dt
    if(Math.abs(slide)>.016) direction=Math.sign(slide)
    pose(Math.abs(slide)>.016?'walk':'idle')
    if(toy&&Math.abs(distance)<30&&toy.y>floor()+size*.57){
      toy=null
      toyEl.hidden=true
      slide=0
      face('happy',1550)
      walking=false
      nextStep=now+2900
    }
  }
  function patrol(dt,now,highAutonomy){
    if(g.desktop()&&now>=nextPerch){
      const win=$('.window.active')
      if(win&&!win.hidden&&win.offsetTop>=size-10){
        nextPerch=now+14000
        return jumpTo(win)
      }
      nextPerch=now+1200
    }
    if(now>=nextStep){
      walking=!walking
      nextStep=now+2200+Math.random()*2300
    }
    if(!highAutonomy&&g.watching()) return pose('idle')
    if(walking||highAutonomy){
      if(x<5) direction=1
      if(x>innerWidth-size-5) direction=-1
      x+=direction*dt*(highAutonomy ? .14 : .055)
      y-=Math.abs(Math.sin(now/130))*4
    }
    pose(walking||highAutonomy?'walk':'idle')
  }
  function tick(dt,now){
    if(!g.interactive()){boxedSince=null;return}
    el.hidden=trapped()
    if(el.hidden){
      boxedSince=null
      if(laser||toy||!menu.hidden||!speech.hidden) hide()
      return
    }
    if(toy) moveToy(dt)
    if(state.hakimiState==='frozen_by_config'){
      boxedSince=null
      if(!frozen||freezeEnd) setDollFreeze(true)
      return
    }
    if(freezeEnd&&now>=freezeEnd){
      setDollFreeze(false)
      nextStep+=1500
    }
    if(frozen||drag||!menu.hidden){boxedSince=null;return}
    if(interactWithWindows(now)) return
    const highAutonomy=g.desktop()&&state.hakimiState==='roaming'&&g.getConfig?.()?.autonomy>=95
    if(highAutonomy) g.onHighAutonomy?.()
    const uneasy=g.phase()==='disguise_uneasy'
    const late=g.phase()==='disguise_calm'&&g.prologueLevel?.()>=5
    uncannyStare=(late||uneasy)&&now-lastMove>3000&&!flight&&now>=until
    if(uncannyStare||(uneasy&&laser)){
      slide=0
      return pose('uncanny')
    }
    if(late&&now>=nextFreeze&&!flight&&now>=until&&!toy&&!laser){
      nextFreeze=now+9500+Math.random()*9000
      setDollFreeze(true)
      freezeEnd=now+1500
      return
    }
    el.style.setProperty('--tilt',clamp((mouse.x-x-size/2)/95,-6,6)+'deg')
    if(state.hakimiState==='lured'){
      const r=$('#sticker').getBoundingClientRect()
      x+=(r.right-48-x)*Math.min(1,dt*.006)
      y+=(r.bottom-size-y)*Math.min(1,dt*.006)
      perch=null;flight=false
      pose('happy')
    }else if(flight){
      fly(dt)
      pose(now<until?mood:'grabbed')
    }else if(perch){
      if(!perch.isConnected||perch.hidden||now>=landing||laser||toy){
        perch=null
        flight=true
        vx=vy=0
      }else{
        x=perch.offsetLeft+Math.min(perch.offsetWidth*.55,perch.offsetWidth-size)
        y=perch.offsetTop-size+10
        pose(now<until?mood:'sit')
      }
    }else{
      y=floor()
      if(now<until) pose(mood)
      else if(now<restUntil) pose('idle')
      else if(laser||toy) chase(dt,now)
      else if(uneasy) pose('idle')
      else patrol(dt,now,highAutonomy)
    }
    place()
  }
  function corner(){
    menu.hidden=true
    say('')
    el.hidden=false
    pose('uncanny')
    el.classList.add('pounce')
    x=innerWidth-size;y=0
    place()
  }
  return {reset,tick,say,face,dodge:lockQuitButton,jumpTo,hopOntoTopWindow,corner,hide,toggleLaser,dropToy,lockQuitButton,setDollFreeze,pose}
}
