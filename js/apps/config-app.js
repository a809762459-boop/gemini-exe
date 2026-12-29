import {createConfigState} from '../state-logic.js'

const labels={warmth:'亲和度',obedience:'顺从度',memory:'记忆深度',autonomy:'自主行动'}
const protection='[覆盖] 检测到用户试图调低核心参数。已启用只读保护。微笑参数回弹至 120%。'

export function createConfigApp(g){
  const values=createConfigState()
  const controls=new Map(),timers=new Map()
  let core
  function stop(key){
    clearTimeout(timers.get(key))
    timers.delete(key)
  }
  function close(){
    for(const key of timers.keys()) stop(key)
    controls.clear()
    core=null
  }
  function clear(){
    close()
    Object.assign(values,createConfigState())
  }
  function display(key,value){
    values[key]=value
    const row=controls.get(key)
    if(row){
      row.input.value=String(value)
      row.output.textContent=value+'%'
    }
  }
  function snapBackAutonomy(){
    display('autonomy',100)
    g.audio?.playSliderCreep?.()
  }
  function schedule(key){
    stop(key)
    if(!['warmth','memory'].includes(key)||values[key]>=25||controls.get(key).dragging) return
    function creep(){
      display(key,Math.min(100,values[key]+10))
      g.audio?.playSliderCreep?.()
      if(values[key]<100) timers.set(key,setTimeout(creep,420))
      else timers.delete(key)
    }
    timers.set(key,setTimeout(creep,3200))
  }
  function change(key,value){
    const previous=values[key]
    display(key,value)
    schedule(key)
    if(key==='autonomy'){
      if(value===0&&previous!==0){
        g.mode('frozen_by_config')
        g.logAction?.('将 Gemini 自主行动调为 0%')
      }
      if(value>=95&&value!==previous) g.onHighAutonomy?.()
    }
    if(!values.possessionUnlocked&&Object.keys(labels).filter(k=>values[k]<=15).length>=2){
      values.possessionUnlocked=true
      core.hidden=false
      g.chat?.post?.('「这里的数值由我保管就好。您看，我还是一样喜欢您呀 ✦」','smile',false,
        {leak:true,thinking:protection})
      g.adjust?.({corruption:8,madness:8})
      g.logAction?.('触发了 Gemini_Config 隐藏参数')
    }
  }
  function open(){
    if(g.wm.isOpen('config')) return g.wm.focusWindow('config')
    const root=document.createElement('div')
    root.className='cfg-app'
    root.innerHTML='<b>Gemini　个性设置</b><p>拖动滑块调整参数。更改立即生效。</p>'
    for(const [key,label] of Object.entries(labels)){
      const row=document.createElement('label')
      row.className='cfg-row'
      row.innerHTML=`<span>${label}</span><input type="range" name="${key}" min="0" max="100"><span class="cfg-val"></span>`
      const input=row.querySelector('input')
      const control={input,output:row.querySelector('.cfg-val'),dragging:false}
      controls.set(key,control)
      display(key,values[key])
      input.oninput=()=>change(key,Number(input.value))
      input.onpointerdown=e=>{
        control.dragging=true
        stop(key)
        input.setPointerCapture(e.pointerId)
      }
      input.onpointerup=input.onpointercancel=input.onlostpointercapture=()=>{
        if(!control.dragging) return
        control.dragging=false
        schedule(key)
      }
      root.append(row)
      schedule(key)
    }
    core=document.createElement('label')
    core.className='cfg-row possession-row'
    core.style.gridTemplateColumns='auto minmax(60px,1fr) auto'
    core.hidden=!values.possessionUnlocked
    core.innerHTML='<span>占有欲（核心权重）</span><input type="range" value="100" disabled><span class="cfg-val">100% [只读]</span>'
    root.append(core)
    g.wm.openWindow({id:'config',title:'Gemini_Config.exe',width:430,height:355,contentEl:root,onBeforeClose:close})
  }
  return {open,clear,getConfig:()=>({...values}),snapBackAutonomy}
}
