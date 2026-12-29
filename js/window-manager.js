export function clampPosition(x,y,width,w=innerWidth,h=innerHeight){
  return {x:Math.round(Math.max(100-width,Math.min(x,w-width))),y:Math.round(Math.max(0,Math.min(y,h-72)))}
}
export function createWindowManager({desktopEl,taskbarEl,onFocus,onClose}){
  const windows=new Map()
  let active
  function move(win,x,y){
    const p=clampPosition(x,y,win.offsetWidth)
    win.style.left=p.x+'px'
    win.style.top=p.y+'px'
  }
  // Map order follows the stacking order, with the foreground window last.
  function getVisibleWindowRects(){
    const rects=[]
    for(const [id,{win}] of windows){
      if(win.hidden) continue
      const left=win.offsetLeft,top=win.offsetTop,width=win.offsetWidth,height=win.offsetHeight
      rects.push({id,win,left,top,right:left+width,bottom:top+height,width,height})
    }
    return rects
  }
  function nudgeWindow(id,dx,dy){
    const entry=windows.get(id)
    if(!entry||entry.win.hidden) return
    move(entry.win,entry.win.offsetLeft+dx,entry.win.offsetTop+dy)
  }
  function select(id){
    active=id
    for(const [key,{win,button}] of windows){
      win.classList.toggle('active',key===id)
      button.setAttribute('aria-pressed',key===id)
    }
  }
  function focusWindow(id){
    const entry=windows.get(id)
    if(!entry) return
    entry.win.hidden=false
    if(active===id) return
    windows.delete(id)
    windows.set(id,entry)
    let z=0
    for(const {win} of windows.values()) win.style.zIndex=++z
    select(id)
    onFocus?.(id)
  }
  function promote(){
    select([...windows.keys()].reverse().find(id=>!windows.get(id).win.hidden))
  }
  function minimizeWindow(id){
    const entry=windows.get(id)
    if(!entry) return
    entry.win.hidden=true
    if(active===id) promote()
  }
  function closeWindow(id){
    const entry=windows.get(id)
    if(!entry||entry.onBeforeClose?.()===false) return
    entry.win.remove()
    entry.button.remove()
    windows.delete(id)
    if(active===id) promote()
    onClose?.(id)
  }
  function openWindow({id,title,iconSvg,width=500,height=346,x,y,contentEl,onBeforeClose,className=''}){
    if(windows.has(id)){focusWindow(id);return windows.get(id).win}
    const win=document.createElement('section'),button=document.createElement('button')
    win.className='window '+className
    win.dataset.window=id
    win.dataset.watch=title
    win.style.width=width+'px'
    win.style.height=height+'px'
    win.innerHTML='<header><i></i><strong></strong><button aria-label="最小化">_</button><button aria-label="关闭">×</button></header>'
    const bar=win.firstElementChild
    bar.querySelector('strong').textContent=button.textContent=button.title=title
    if(iconSvg) bar.firstChild.innerHTML=iconSvg
    contentEl.classList.add('content')
    win.append(contentEl)
    desktopEl.append(win)
    taskbarEl.append(button)
    button.onclick=()=>active===id?minimizeWindow(id):focusWindow(id)
    const offset=(windows.size%6)*24
    move(win,x??Math.max(0,(innerWidth-win.offsetWidth)*.42+offset),y??Math.max(0,(innerHeight-win.offsetHeight-40)*.32+offset))
    windows.set(id,{win,button,onBeforeClose})
    const [min,close]=bar.querySelectorAll('button')
    min.onclick=()=>minimizeWindow(id)
    close.onclick=()=>closeWindow(id)
    win.addEventListener('pointerdown',()=>focusWindow(id),true)
    win.onfocusin=()=>focusWindow(id)
    bar.onpointerdown=e=>{
      if(e.button!==0||e.target.closest('button')) return
      bar.setPointerCapture(e.pointerId)
      const dx=e.clientX-win.offsetLeft,dy=e.clientY-win.offsetTop
      bar.onpointermove=p=>move(win,p.clientX-dx,p.clientY-dy)
      bar.onlostpointercapture=()=>{bar.onpointermove=null}
    }
    focusWindow(id)
    return win
  }
  window.addEventListener('resize',()=>{
    for(const {win} of windows.values()){
      const hidden=win.hidden
      win.hidden=false
      move(win,win.offsetLeft,Math.min(win.offsetTop,innerHeight-win.offsetHeight-40))
      win.hidden=hidden
    }
  })
  return {openWindow,focusWindow,minimizeWindow,closeWindow,getVisibleWindowRects,nudgeWindow,closeActiveWindow:()=>closeWindow(active),
    getOpenWindowIds:()=>[...windows.keys()],isOpen:id=>windows.has(id),
    shakeWindow(id){
      if(!document.body.classList.contains('reduced-flash'))
        windows.get(id)?.win.animate([{translate:'-6px 2px'},{translate:'5px -1px'},{translate:'0px'}],{duration:96,iterations:4})
    }}
}
