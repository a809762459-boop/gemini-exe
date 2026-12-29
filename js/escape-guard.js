import {createEscTracker,onEscDown,onEscUp,getEscHoldProgress} from './state-logic.js'

export async function exitSession(){
  const url='/api/session/exit'
  try {
    await fetch(url,{method:'POST',keepalive:true,signal:AbortSignal.timeout(800)})
  } catch { navigator.sendBeacon?.(url) }
  window.close()
}
export function attachEscapeGuard({bannerEl,onExit=exitSession,onToggleMute,onToggleReducedFlash}){
  let tracker=createEscTracker(), frame, timer
  const controller=new AbortController()
  function release(){
    cancelAnimationFrame(frame)
    tracker=onEscUp(tracker)
  }
  function update(){
    const p=getEscHoldProgress(tracker,performance.now())
    if(p>=1){ release();onExit() }
    else frame=requestAnimationFrame(update)
  }
  function down(e){
    if(e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
    if(e.key!=='Escape'&&(e.isComposing||e.target?.matches?.('input:not([type=range]),textarea,[contenteditable=true]'))) return
    if(e.code==='KeyM') onToggleMute?.()
    if(e.code==='KeyV') onToggleReducedFlash?.()
    if(e.key!=='Escape') return
    e.preventDefault()
    const result=onEscDown(tracker,performance.now())
    tracker=result.tracker
    if(result.showPanicBanner){
      clearTimeout(timer)
      bannerEl.classList.add('show')
      timer=setTimeout(()=>bannerEl.classList.remove('show'),5000)
    }
    update()
  }
  for(const [event,handler] of Object.entries({keydown:down,keyup:e=>{
    if(e.key==='Escape') release()
  },blur:release})) window.addEventListener(event,handler,{signal:controller.signal})
  return {destroy(){controller.abort();release();clearTimeout(timer);bannerEl.classList.remove('show')}}
}


