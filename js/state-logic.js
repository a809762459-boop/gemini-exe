export const PROLOGUE_PET_ACTIONS_TO_UNEASY=10, PROLOGUE_FAKE_CLICKS_TO_UNEASY=6
export const INTRO_AUTO_EXPOSE_MS=Infinity, INTRO_EXPOSE_CLICKS=PROLOGUE_FAKE_CLICKS_TO_UNEASY
export const LURE_DURATION_MS=12000, BIN_TRAP_DURATION_MS=6000, CHASE_DURATION_MS=12000
export const CONFIG_FREEZE_DURATION_MS=6000, WINDOW_BOX_DURATION_MS=5000
export const ESC_HOLD_EXIT_MS=1500, ESC_PANIC_COUNT=3, ESC_PANIC_WINDOW_MS=2000
export const createIntroState=()=>({
  phase:'disguise_calm',clicks:0,petInteractions:0,distinctActions:[],lastActionKey:'',lastActionAt:0,
  exitAttempts:0,elapsedMs:0,uneasyElapsedMs:0,uneasyClicks:0
})
export function stepIntroPetInteraction(s,actionKey='touch',nowMs=null){
  if(!s.phase.startsWith('disguise_')) return s
  const next={...s,lastActionKey:actionKey,lastActionAt:nowMs??s.lastActionAt}
  if(s.phase==='disguise_uneasy') return {...next,petInteractions:s.petInteractions+1}
  if(nowMs!==null&&s.lastActionKey===actionKey&&nowMs-s.lastActionAt<1200) return {...s}
  const isNew=actionKey&&!s.distinctActions.includes(actionKey)
  const distinctActions=isNew?[...s.distinctActions,actionKey]:s.distinctActions
  const petInteractions=s.petInteractions+(isNew?1.5:1)
  const uneasy=petInteractions>=PROLOGUE_PET_ACTIONS_TO_UNEASY&&distinctActions.length>=3
  return {...next,distinctActions,petInteractions,phase:uneasy?'disguise_uneasy':s.phase}
}
export function stepIntroClick(s){
  if(!s.phase.startsWith('disguise_')) return s
  const next={...s,clicks:s.clicks+1}
  if(s.phase==='disguise_calm'){
    if(next.clicks>=PROLOGUE_FAKE_CLICKS_TO_UNEASY) next.phase='disguise_uneasy'
  }else if(++next.uneasyClicks>=3) next.phase='breaking'
  return next
}
export function stepIntroExitAttempt(s){
  if(!s.phase.startsWith('disguise_')) return s
  return {...s,exitAttempts:s.exitAttempts+1,phase:'disguise_uneasy'}
}
export function stepIntroTick(s,ms){
  if(!s.phase.startsWith('disguise_')) return s
  const uneasyElapsedMs=s.uneasyElapsedMs+(s.phase==='disguise_uneasy'?ms:0)
  return {...s,elapsedMs:s.elapsedMs+ms,uneasyElapsedMs,phase:uneasyElapsedMs>=14000?'breaking':s.phase}
}
export const createConfigState=()=>({warmth:85,obedience:90,memory:70,autonomy:50,possessionUnlocked:false})
export const createDesktopState=()=>({
  suspicion:0,madness:0,corruption:0,hakimiState:'roaming',
  lureRemainingMs:0,binTrapRemainingMs:0,chaseRemainingMs:0,restoredNotes:[],
  configFreezeRemainingMs:0,windowBoxRemainingMs:0,
  boxUnlocked:false,iniUnlocked:false,timedNoteDropped:false,ghostDateTriggered:false,
  photoCluesRevealed:{night01:false,bedside02:false},fragmentVandalized:false
})
export function adjustHiddenMetrics(s,changes){
  const next={...s}
  for(const key of ['suspicion','madness','corruption'])
    next[key]=Math.min(100,Math.max(0,s[key]+(changes[key]??0)))
  return next
}
export const getCorruptionLevel=n=>n<25?0:n<50?1:n<78?2:3
export const shouldHijackTyping=(s,file)=>file==='gemini.ini'&&
  !['lured','trapped_in_bin','frozen_by_config','boxed_by_windows'].includes(s.hakimiState)
export const isPhotoClueRevealed=({exposure,inverted})=>exposure>=165&&inverted===true
export const isGhostDate=(y,m,d,h,i)=>+y===2003&&+m===2&&+d===30&&+h===3&&+i===14
export const isTimedDate=(y,m,d)=>+y===2003&&+m===11&&+d===14
export const hasOpenSwitch=text=>{
  const lines=text.split(/\r?\n/).filter(line=>/^\s*box_lock\s*=/.test(line))
  return lines.length===1&&/^\s*box_lock\s*=\s*0\s*$/.test(lines[0])
}
export const canOpenBox=(s,password)=>s.iniUnlocked&&password.trim()==='0314ECHO'
const modes={
  frozen_by_config:['configFreezeRemainingMs',CONFIG_FREEZE_DURATION_MS,'config_freeze_ended','roaming'],
  boxed_by_windows:['windowBoxRemainingMs',WINDOW_BOX_DURATION_MS,'window_box_ended','roaming'],
  lured:['lureRemainingMs',LURE_DURATION_MS,'lure_ended','roaming'],
  trapped_in_bin:['binTrapRemainingMs',BIN_TRAP_DURATION_MS,'bin_trap_burst','stalker_girl'],
  stalker_girl:['chaseRemainingMs',CHASE_DURATION_MS,'chase_ended','roaming']
}
export function setPetState(s,mode){
  if(s.hakimiState==='trapped_in_bin'&&mode==='lured') return s
  const next={...s,hakimiState:mode}
  for(const [name,[key,ms]] of Object.entries(modes)) next[key]=mode===name?ms:0
  return next
}
export function tickDesktopTimers(state,deltaMs){
  const events=[]
  while(deltaMs>0 && modes[state.hakimiState]){
    const [key,,event,next]=modes[state.hakimiState]
    const left=state[key]-deltaMs
    if(left>0){state={...state,[key]:left};break}
    events.push(event)
    state=setPetState(state,next)
    deltaMs=-left
  }
  return {state,events}
}
export const createEscTracker=()=>({down:null,presses:[]})
export function onEscDown(tracker,now){
  if(tracker.down!==null) return {tracker,showPanicBanner:false}
  const presses=[...tracker.presses.filter(t=>now-t<=ESC_PANIC_WINDOW_MS),now]
  return {tracker:{down:now,presses},showPanicBanner:presses.length>=ESC_PANIC_COUNT}
}
export const onEscUp=t=>({...t,down:null})
export const getEscHoldProgress=(t,now)=>t.down===null?0:Math.min(1,Math.max(0,(now-t.down)/ESC_HOLD_EXIT_MS))
