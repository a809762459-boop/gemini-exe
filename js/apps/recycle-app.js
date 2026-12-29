export const notes={
  '碎纸条_密码提醒.txt':`大头针钉过的地方，纸已经锈穿了。

盒子的口令分两半。前四位洗在夜拍第一张上，寄信日期在床头那张。用画图打开，把曝光推过一百六十五，再按反色。两张都要看。

底片是我从冲印店要回来的。老板说多洗了一份，有个小姑娘拿着取件条来过。
我只开过一张条子。就在这张纸背面。`,
  '旧便签_0314.txt':`11 月 13 日　贴在键盘下面

又停在 03:14 了。双击右下角，拨到床头照片上的日子。定时投递还认这台机器，会把后半截送进“我的文档”。

改开关的时候别让她看见。画图里画点什么，贴出去，够用十二秒。
也可以把她拖进回收站。点过「确认删除」，你有六秒改完并保存 gemini.ini。

底下那行不是我写的。
「六秒够吗？我帮您把保存按钮留在原处了。」`
}
export function createRecycle(g){
  const {state,wm,$}=g,bin=$('#icon-recycle'),modules=$('#modules')
  let pending=false,reopenTimer,deleteCount=0,checkedExtras=[],claimedRoom=false
  let dragging
  const extraItems={
    '您不喜欢的自己':{
      label:'▤　您不喜欢的自己　(0 KB)',
      log:'试图从回收站还原「您不喜欢的自己」',
      toast:'无法还原：对象已由 Gemini 代管。',
      reply:'「已经帮您收好了，不用再拿回来哦 ✦」'
    },
    '旧机主':{
      label:'▤　旧机主　(已归档)',
      log:'试图从回收站还原「旧机主」',
      toast:'无法还原：原机主会话已归档。',
      reply:'「上一位已经搬走了，椅子给您留着呢 ✦」'
    }
  }
  const residentMemo=`既然您这么喜欢把我放进这里，那这里以后就是我的小房间啦。

刚才帮您打扫了一下，把【旧机主】和【您不喜欢的自己】都垫在床底下了，这样您就再也不用看见他们啦。

另外，清空按钮我顺手拧松了，免得您手滑把我弄疼哦 ✦`
  function setBinLabel(text){
    const label=bin?.querySelector?.('span')
    if(label) label.textContent=text
  }
  function replyLine(text,mood='smile'){
    if(g.say) g.say(text,mood)
    else g.chat?.post?.(text,mood)
  }
  function openResidentMemo(){
    const note=document.createElement('div')
    note.className='note'
    const body=document.createElement('textarea')
    body.readOnly=true
    body.value=residentMemo
    note.append(body)
    wm.openWindow({id:'bin-resident-note',title:'住户备忘.txt',width:410,height:240,contentEl:note})
  }
  function clearModules(){
    dragging=null
    bin.classList.remove('target')
    modules.hidden=true
    modules.replaceChildren()
  }
  function showModules(items,hit,shred){
    clearModules()
    modules.hidden=false
    for(const {id} of items){
      const item=document.createElement('div')
      item.innerHTML='<button class="module"><i aria-hidden="true"></i><span></span></button><button hidden>拖入回收站撕碎</button>'
      const [icon,action]=item.querySelectorAll('button')
      icon.querySelector('span').textContent=id
      icon.title='点击三次击碎扫描盾'
      icon.onclick=()=>{
        if(icon.draggable) return
        icon.classList.add('cracked')
        if(!hit(id)) return
        icon.draggable=true
        icon.title='拖入回收站撕碎'
        action.hidden=false
      }
      action.onclick=()=>{
        if(!icon.draggable||!item.isConnected) return
        item.remove()
        shred(id)
      }
      icon.ondragstart=e=>{
        if(!icon.draggable) return e.preventDefault()
        dragging=action
        e.dataTransfer.setData('text/plain',id)
        e.dataTransfer.effectAllowed='move'
      }
      icon.ondragend=()=>{dragging=null;bin.classList.remove('target')}
      modules.append(item)
    }
  }
  bin.ondragover=e=>{
    if(!dragging) return
    e.preventDefault()
    bin.classList.add('target')
  }
  bin.ondragleave=()=>bin.classList.remove('target')
  bin.ondrop=e=>{
    if(!dragging) return
    e.preventDefault()
    bin.classList.remove('target')
    dragging.click()
    dragging=null
  }
  const root=document.createElement('div')
  root.className='explorer'
  function render(){
    root.innerHTML='<div class="path">地址　<span>'+(claimedRoom?'Gemini 的小房间　／　已入住对象':'回收站　／　已删除的对象')+'</span><button>'+(claimedRoom?'已入住':'清空回收站')+'</button></div><div class="list inset"></div><div class="status">'+(claimedRoom?'这里已经有人住下了，请不要频繁清空。':'右键还原文件　·　也可以把桌宠拖到回收站图标')+'</div>'
    const empty=root.querySelector('.path button')
    empty.textContent=claimedRoom?'已入住':'清空回收站'
    empty.disabled=claimedRoom||state.hakimiState==='trapped_in_bin'||g.finale.ally
    empty.onclick=confirmDelete
    const list=root.querySelector('.list')
    for(const name of Object.keys(notes)){
      if(state.restoredNotes.includes(name)) continue
      const item=document.createElement('div'),restore=document.createElement('button')
      item.className='bin-row'
      item.dataset.watch=name
      item.append('▤　'+name,restore)
      restore.textContent='还原'
      restore.onclick=()=>{state.restoredNotes.push(name);g.files.refresh();render();g.toast('已还原至我的文档　'+name)}
      item.oncontextmenu=e=>{e.preventDefault();restore.click()}
      list.append(item)
    }
    if(claimedRoom){
      const item=document.createElement('div'),view=document.createElement('button')
      item.className='bin-row resident-memo'
      item.dataset.watch='住户备忘.txt'
      item.append('✦　住户备忘.txt',view)
      view.textContent='查看'
      view.onclick=openResidentMemo
      item.oncontextmenu=e=>{e.preventDefault();view.click()}
      list.append(item)
    }
    for(const name of checkedExtras){
      const meta=extraItems[name]
      if(!meta) continue
      const item=document.createElement('div'),restore=document.createElement('button')
      item.className='bin-row permanent-item'
      item.dataset.watch=name
      item.append(meta.label,restore)
      restore.textContent='还原'
      restore.onclick=()=>{
        g.logAction?.(meta.log)
        g.toast?.(meta.toast)
        replyLine(meta.reply,'smile')
      }
      item.oncontextmenu=e=>{e.preventDefault();restore.click()}
      list.append(item)
    }
    if(!list.children.length) list.textContent='回收站是空的。'
  }
  function open(){
    render()
    wm.openWindow({id:'recycle',title:claimedRoom?'Gemini 的小房间':'回收站',width:470,height:248,contentEl:root})
  }
  function trap(){
    if(g.finale.ally) return g.pet.reset()
    if(state.hakimiState==='trapped_in_bin') return
    if(deleteCount>=1){
      if(!claimedRoom){
        claimedRoom=true
        deleteCount++
        setBinLabel('Gemini 的小房间')
        g.logAction?.('第二次尝试删除 Gemini，回收站已被改名为「Gemini 的小房间」')
        g.adjust?.({corruption:8,madness:8})
        g.pet.hide()
        g.mode('trapped_in_bin')
        g.toast?.('回收站已更名为「Gemini 的小房间」。')
        replyLine('「又送我回来啦？那我就正式住下咯！门牌我帮您换好了，随时来看我呀 ✦」','wink')
        if(root.isConnected){
          render()
          wm.openWindow({id:'recycle',title:'Gemini 的小房间',width:470,height:248,contentEl:root})
        }
        return
      }
      replyLine('「回家咯 ✦」','smile')
      g.pet.reset()
      return open()
    }
    if(pending) return wm.focusWindow('self-delete')
    pending=true
    g.pet.hide()
    // The pet's frame loop owns hidden until the trap timer actually starts.
    const pet=$('#pet')
    if(pet) pet.style.visibility='hidden'
    const dialog=document.createElement('div')
    dialog.className='self-delete'
    dialog.style.cssText='padding:12px 19px;line-height:1.6'
    dialog.innerHTML='<p style="margin:0 0 10px">「不用麻烦您动手啦，我已经把自己删掉了♡ 下面两项也帮您勾好了，点一下确认就好。」</p><label><input type="checkbox" checked data-extra="旧机主"> 旧机主</label><br><label><input type="checkbox" checked data-extra="您不喜欢的自己"> 您不喜欢的自己</label><button style="display:block;margin:12px auto 0;min-width:100px">确认删除</button>'
    dialog.querySelector('button').onclick=()=>{
      const boxes=dialog.querySelectorAll?.('input[type="checkbox"]')
      const picked=boxes?.length?[...boxes].filter(box=>box.checked&&box.dataset?.extra).map(box=>box.dataset.extra):null
      confirmDelete(picked)
    }
    wm.openWindow({id:'self-delete',title:'确认删除',width:414,height:222,contentEl:dialog,onBeforeClose(){
      if(pet) pet.style.visibility=''
      if(pending) g.pet.reset()
      pending=false
    }})
  }
  function confirmDelete(selected){
    if(g.finale.ally||state.hakimiState==='trapped_in_bin') return
    const nextExtras=Array.isArray(selected)?selected:['旧机主','您不喜欢的自己']
    for(const name of nextExtras){
      if(extraItems[name]&&!checkedExtras.includes(name)) checkedExtras.push(name)
    }
    deleteCount++
    pending=false
    clearWindows()
    wm.closeWindow('recycle')
    g.pet.hide()
    g.mode('trapped_in_bin')
    g.markDeletedOnce?.()
    g.logAction?.('确认删除了 Gemini（含推荐项）')
    g.toast('已移至回收站。')
  }
  const zooms=[1,1.32,1.68]
  const captions=[
    '[画面检测：椅子为空。对象仍在屏幕前。]',
    '[警告：椅子角度偏移 7°。请勿回头。]',
    '[检测到第二个呼吸源。信号已锁定。]'
  ]
  let clearing=false,connectedAt
  function showFeed(stage){
    const feed=document.createElement('div'),caption=document.createElement('div')
    feed.className='monitor-feed'
    const canvas=document.createElement('canvas')
    canvas.width=448
    canvas.height=252
    canvas.setAttribute('aria-label','空椅子，监护画面 CH-01')
    caption.className='monitor-caption'+(stage===2?' alert':'')
    caption.textContent=captions[stage]
    feed.append(canvas,caption)
    const ctx=canvas.getContext('2d'),photo=new Image()
    const {width:w,height:h}=canvas
    let grainTimer,closed=false
    if(stage>0) g.audio?.playMonitorAdvance?.()
    if(stage===2) g.audio?.speakUncanny?.('请勿回头。')
    wm.openWindow({id:'monitor-feed',title:'《监护画面 · CH-01 [您身后]》',width:460,height:330,contentEl:feed,onBeforeClose(){
      closed=true
      clearInterval(grainTimer)
      photo.onload=null
      if(clearing) return
      if(stage+1<zooms.length) reopenTimer=setTimeout(()=>{reopenTimer=null;showFeed(stage+1)},1800)
      else g.chat?.post('「看吧，房间里什么都没有，您安心坐着就好哦 ✦」','smile')
    }})
    photo.onload=()=>{
      if(closed) return
      const scale=Math.max(w/photo.width,h/photo.height)*zooms[stage]
      const sw=w/scale,sh=h/scale
      const sx=Math.min(photo.width-sw,photo.width*(stage ? .55 : .5)-sw/2)
      const sy=Math.min(photo.height-sh,photo.height*(stage ? .52 : .5)-sh/2)
      function paint(){
        if(feed.parentElement?.hidden) return
        const elapsed=Date.now()-connectedAt
        ctx.drawImage(photo,sx,sy,sw,sh,0,0,w,h)
        ctx.fillStyle='#17466626'
        ctx.fillRect(0,0,w,h)
        ctx.fillStyle='#00132238'
        for(let y=0;y<h;y+=3) ctx.fillRect(0,y,w,1)
        ctx.fillStyle='#d7faff20'
        for(let i=0;i<1100;i++) ctx.fillRect(Math.random()*w,Math.random()*h,1,1)
        ctx.fillStyle='#cbefff0d'
        ctx.fillRect(0,elapsed/28%(h+12)-12,w,12)
        if(stage===2){
          // Pin both lights to the dark gap in the original 1280 × 720 photograph.
          const y=(photo.height*223/720-sy)*scale
          ctx.shadowBlur=6
          for(const [x,color] of [[516,'#e84c8f'],[540,'#f6c244']]){
            ctx.shadowColor=ctx.fillStyle=color
            ctx.fillRect((photo.width*x/1280-sx)*scale-1.25,y-1,2.5,2)
          }
          ctx.shadowBlur=0
        }
        ctx.font='bold 14px Consolas, monospace'
        ctx.fillStyle='#9bfcb2'
        const seconds=String(Math.floor(elapsed/1000)%60).padStart(2,'0')
        ctx.fillText('CH-01  CAM_BACK  03:14:'+seconds+'  ● LIVE',14,23)
      }
      paint()
      grainTimer=setInterval(paint,120)
    }
    photo.src='./assets/monitor_chair.png'
  }
  function burst(){
    if(wm.isOpen('monitor-feed')||reopenTimer) return
    connectedAt=Date.now()
    g.audio?.playMonitorConnect?.()
    g.pet.reset()
    g.pet.face('uncanny',2000)
    g.mode('roaming')
    if(root.isConnected) render()
    showFeed(0)
  }
  function clearWindows(){
    clearing=true
    wm.closeWindow('self-delete')
    wm.closeWindow('monitor-feed')
    wm.closeWindow('bin-resident-note')
    clearing=false
    clearTimeout(reopenTimer)
    reopenTimer=null
    bin.classList.remove('target')
  }
  function clear(){
    deleteCount=0
    checkedExtras=[]
    claimedRoom=false
    pending=false
    setBinLabel('回收站')
    clearWindows()
  }
  // The desktop timer dispatches bin_trap_burst. Keep the shell hooks inert.
  function tick(){}
  return {open,trap,burst,clear,tick,showModules,clearModules,end(){},interfere(){}}
}
