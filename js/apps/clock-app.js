import {isGhostDate,isTimedDate} from '../state-logic.js'
const pad=n=>String(n).padStart(2,'0')
export function createClock(g){
  const {wm,state,audio,$}=g,clock=$('#clock')
  let values=[2003,11,13,3,14]
  const time=()=>pad(values[3])+':'+pad(values[4])
  function display(){
    clock.textContent=time()
    clock.title=values.slice(0,3).map(pad).join('-')+(state.ghostDateTriggered?'　时钟已冻结':'　双击调整日期和时间')
    clock.classList.remove('jump')
    clock.classList.toggle('frozen',state.ghostDateTriggered)
  }
  function reset(frozen=false){
    state.ghostDateTriggered=frozen
    values=frozen?[2003,2,30,3,14]:[2003,11,13,3,14]
    display()
  }
  function open(){
    if(state.ghostDateTriggered) return g.toast('时钟已冻结在 2003-02-30　03:14')
    if(wm.isOpen('clock')) return wm.focusWindow('clock')
    const form=document.createElement('form')
    form.className='clock-form'
    form.innerHTML='<fieldset><legend>日期(D)</legend></fieldset><fieldset><legend>时间(T)</legend></fieldset><div class="status">时区　北京时间　GMT +08:00</div><button>确定</button> <button type="button">取消</button>'
    const fields=form.querySelectorAll('fieldset')
    for(const [i,name] of ['年','月','日','时','分'].entries()){
      const label=document.createElement('label'),input=document.createElement('input')
      input.type='number'
      input.min=[1,1,1,0,0][i]
      input.max=[9999,12,31,23,59][i]
      input.required=true
      input.value=pad(values[i])
      label.append(input,name)
      fields[i<3?0:1].append(label)
    }
    form.lastChild.onclick=()=>wm.closeWindow('clock')
    form.onsubmit=e=>{
      e.preventDefault()
      values=[...form.querySelectorAll('input')].map(el=>+el.value)
      wm.closeWindow('clock')
      g.adjust({suspicion:12,corruption:5})
      if(isTimedDate(...values)&&!state.timedNoteDropped){
        state.timedNoteDropped=true
        g.files.refresh()
        $('#mail').hidden=false
        audio.playErrorDing()
        g.toast('收到本地投递　·　“我的文档”新增一封信')
        g.say('十一月十四。那封信我明明已经替你签收了。','surprised')
      }
      if(isGhostDate(...values)) return g.enterAct2()
      display()
    }
    wm.openWindow({id:'clock',title:'日期和时间属性',width:411,height:302,contentEl:form})
  }
  display()
  return {open,time,display,reset}
}
