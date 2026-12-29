export const MAX_MASTER_GAIN=0.65
export function createAudioEngine({AudioContextCtor=globalThis.AudioContext,initialMuted=false}={}){
  let ctx,limiter,master,muted=initialMuted,scratch,quietTimer,silent=false
  let intensity,bed=[],boxTimer,step=0,utterance
  const chimes=new Set(),modem=new Set(),effects=new Set()
  function cancelSpeech(){
    if(!utterance) return
    utterance=null
    try{window.speechSynthesis.cancel()}catch{ /* Speech service unavailable. */ }
  }
  function speakUncanny(text,opts={}){
    if(muted||silent||!(typeof window!=='undefined'&&'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined')) return
    try{
      const line=String(text??'').split(/[\r\n]/,1)[0].trim().slice(0,60)
      if(!line) return
      cancelSpeech()
      const speech=new SpeechSynthesisUtterance(line)
      speech.lang='zh-CN'
      speech.rate=opts.rate??.86
      speech.pitch=opts.pitch??.78
      speech.volume=.42
      speech.onend=speech.onerror=()=>{if(utterance===speech) utterance=null}
      utterance=speech
      window.speechSynthesis.speak(speech)
    }catch{utterance=null}
  }
  function setMuted(value){
    muted=!!value
    if(muted||silent){cancelSpeech();stopBox();stopVoices(modem);stopVoices(effects)}
    if(!master) return
    master.gain.cancelScheduledValues?.(ctx.currentTime)
    master.gain.value=muted||silent?0:Math.min(.48,MAX_MASTER_GAIN)
    if(!muted&&!silent&&bed.length) startBox()
  }
  async function unlock(){
    if(!AudioContextCtor) return
    try{
      if(!ctx){
        ctx=new AudioContextCtor()
        limiter=ctx.createDynamicsCompressor()
        master=ctx.createGain()
        limiter.connect(master)
        master.connect(ctx.destination)
        setMuted(muted)
      }
      if(ctx.state==='suspended') await ctx.resume()
      if(intensity&&!bed.length) setHorrorIntensity(intensity)
      else startBox()
    }catch{ /* Retry on next user gesture. */ }
  }
  // Transients and looping noise share the compressor. No direct route to destination.
  function voice(hz,end,duration,level,type='sine',delay=0,hold=0){
    if(ctx?.state!=='running'||(duration&&(silent||muted))) return
    const t=ctx.currentTime+delay,amp=ctx.createGain()
    let src
    if(type==='noise'){
      src=ctx.createBufferSource()
      const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*(duration||2)),ctx.sampleRate)
      const data=b.getChannelData(0)
      let last=0
      for(let i=0;i<data.length;i++){
        last=last*.72+.28*(Math.random()*2-1)
        data[i]=last*(duration?.25+.75*Math.sin(i/ctx.sampleRate*hz)**6:1)
      }
      src.buffer=b
      src.loop=!duration
    }else{
      src=ctx.createOscillator()
      src.type=type
      src.frequency.setValueAtTime(hz,t)
      if(duration&&hz!==end) src.frequency.exponentialRampToValueAtTime(end,t+duration)
    }
    amp.gain.setValueAtTime(0,t)
    if(duration){
      amp.gain.linearRampToValueAtTime(level,t+.006)
      if(hold) amp.gain.linearRampToValueAtTime(level*.65,t+hold)
      amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
    }
    src.connect(amp)
    amp.connect(limiter)
    src.start(t)
    if(duration) src.stop(t+duration)
    return {src,param:amp.gain,t}
  }
  // A winding-cylinder phrase. The thirds sink first, then the fifths flatten.
  const phrase=[0,7,12,16,19,12,7,null,4,9,16,21,19,16,12,null]
  function stopBox(){
    clearTimeout(boxTimer)
    boxTimer=undefined
    stopVoices(chimes)
  }
  function stopVoices(group){
    for(const src of group) src.stop()
    group.clear()
  }
  function trackedVoice(group,...args){
    const note=voice(...args)
    if(!note) return
    group.add(note.src)
    note.src.onended=()=>group.delete(note.src)
    return note
  }
  function chime(...args){trackedVoice(chimes,...args)}
  function playModemHandshake(){
    stopVoices(modem)
    if(ctx?.state!=='running'||silent||muted) return
    // DTMF 16300, answer tone, then alternating mark/space frequencies.
    const digits=[[697,1209],[770,1477],[697,1477],[941,1336],[941,1336]]
    digits.forEach((pair,i)=>{
      for(const hz of pair) trackedVoice(modem,hz,hz,.085,.035,'sine',i*.115,.072)
    })
    trackedVoice(modem,2100,2095,.45,.038,'sine',.61,.39)
    for(const [delay,mark,space] of [[1.08,980,1180],[1.4,1650,1850],[1.72,1300,2100]]){
      const {src,t}=trackedVoice(modem,mark,mark,.27,.027,'triangle',delay,.24)
      for(let i=1;i<24;i++) src.frequency.setValueAtTime((0x9a65d3>>i)&1?mark:space,t+i*.011)
      trackedVoice(modem,94,0,.27,.064,'noise',delay,.22)
    }
    trackedVoice(modem,660,660,.18,.04,'sine',2.05)
    trackedVoice(modem,990,990,.25,.032,'sine',2.15)
  }
  function playMineSafeShift(){
    trackedVoice(effects,620,740,.11,.042,'sine')
    trackedVoice(effects,930,988,.19,.034,'sine',.075)
  }
  function playSliderCreep(){
    trackedVoice(effects,180,0,.027,.042,'noise')
    trackedVoice(effects,1450,600,.022,.014,'triangle',.009)
  }
  function startBox(){
    if(boxTimer!==undefined||!intensity?.musicBox||muted||silent||ctx?.state!=='running') return
    const k=intensity.depth,n=phrase[step]
    if(n!==null){
      const bend=n%12===4?Math.min(1,2*k):n%12===7?Math.max(0,2*k-1):0
      const hz=523.25*2**((n-7*k-bend)/12)
      chime(hz,hz*(1-.027*k),1.12,.06,'sine',0,.048)
      chime(hz*(2.01-.59*k),hz*(2-.6*k),.52,.009+.012*k)
    }
    if(step%4===3&&Math.random()<.18+.47*k){
      chime(180,0,.036,.055,'noise',.08)
      chime(790,360,.025,.018,'triangle',.108)
    }
    step=(step+1)%phrase.length
    boxTimer=setTimeout(()=>{boxTimer=undefined;startBox()},325+355*k)
    boxTimer.unref?.()
  }
  function setHorrorIntensity({corruption=0,madness=0,musicBox=true}){
    const depth=Math.min(1,Math.max(0,(corruption+madness*.55-20)/80))
    intensity={corruption,madness,musicBox,depth}
    if(ctx?.state!=='running') return
    if(!bed.length) bed=[voice(50,0,0,0,'triangle'),voice(0,0,0,0,'noise'),voice(6800,0,0,0),voice(14000,0,0,0)]
    const k=Math.min(1,(corruption+madness*.55)/125)
    const levels=[.032+.072*k,.018+.066*k,.0004+.004*k*k,.0002+.0015*k]
    bed.forEach(({param},i)=>param.setTargetAtTime(levels[i],ctx.currentTime,.38))
    if(musicBox) startBox()
    else stopBox()
  }
  function stopAmbient(){
    stopBox()
    step=0
    for(const {src} of bed) src.stop()
    bed=[]
    intensity=null
  }
  function enterForestSilence(durationMs=3000){
    clearTimeout(quietTimer)
    silent=true
    setMuted(muted)
    quietTimer=setTimeout(()=>{
      silent=false
      if(!master||muted) return
      const t=ctx.currentTime
      master.gain.setValueAtTime(0,t)
      master.gain.linearRampToValueAtTime(Math.min(.48,MAX_MASTER_GAIN),t+.12)
      startBox()
    },durationMs)
  }
  const enterDeadSilence=enterForestSilence
  function playTearQuietCut(){
    voice(55,28,.17,.39,'sine',0,.105)
    voice(185,46,.145,.105,'triangle',0,.04)
    voice(120,0,.092,.29,'noise')
    voice(2100,230,.068,.045,'sawtooth',.019)
  }
  function playBreakdownBurst(){
    for(const t of [0,.96,1.92,2.64]){
      voice(76,34,.29,.28,'sine',t,.064)
      voice(62,32,.18,.19,'triangle',t+.16,.04)
    }
    voice(495,87,.85,.064,'triangle',0,.3)
    voice(138,0,.24,.28,'noise')
    voice(211,0,.14,.16,'noise',2.84)
  }
  function playMonitorConnect(){
    voice(114,0,.062,.24,'noise')
    voice(850,260,.04,.056,'triangle',.037)
    voice(262,257,.71,.073,'sine',.091,.49)
    voice(80,0,.54,.068,'noise',.084)
  }
  function playMonitorAdvance(){
    voice(87,38,.32,.225,'sine',0,.062)
    voice(122,51,.19,.048,'triangle')
  }
  function stopBinScratch(){clearTimeout(scratch)}
  function startBinScratch(){
    stopBinScratch()
    function rake(){
      voice(76,0,.62,.32,'noise')
      voice(430+Math.random()*180,1600,.55,.048,'sawtooth')
      voice(1950,650,.35,.036,'triangle',.21)
      scratch=setTimeout(rake,850+Math.random()*1200)
    }
    scratch=setTimeout(rake,460)
  }
  return {unlock,setMuted,isMuted:()=>muted,isSpeaking:()=>!!utterance,toggleMute(){setMuted(!muted);return muted},
    setHorrorIntensity,enterDeadSilence,enterForestSilence,startBinScratch,stopBinScratch,stopAmbient,
    playImDing(){voice(880,876,.19,.058);voice(1175,1170,.31,.043,'sine',.095)},
    playWindowNudge(){voice(128,62,.16,.07,'triangle');voice(95,48,.13,.035,'sine',.085)},
    playHddSeek(){voice(180,0,.034,.07,'noise');voice(740,360,.026,.018,'triangle',.025)},
    playTearQuietCut,playBreakdownBurst,playMonitorConnect,playMonitorAdvance,speakUncanny,
    playModemHandshake,playMineSafeShift,playSliderCreep,
    playPurrGreeting(){voice(260,530,.32,.12);voice(63,40,.7,.09,'triangle')},
    playClick:()=>voice(850,310,.06,.08),
    playErrorDing(){voice(670,630,.6,.15);voice(990,945,.43,.06)},
    playGlitchPop:()=>voice(190,38,.16,.1,'sawtooth'),
    playFishCrunch(){for(let i=0;i<3;i++) voice(94,0,.12,.28,'noise',i*.11)},
    playPetBounce:()=>voice(345,100,.2,.13,'triangle'),
    playExitFlee:()=>voice(820,148,.26,.09,'triangle'),
    playBinSlam(){voice(170,41,.55,.38);voice(55,0,.49,.59,'noise');voice(825,743,.7,.09,'triangle')},
    playJumpscareSting:()=>voice(130,65,.28,.045),
    playHijackClack(){voice(110,0,.087,.35,'noise');voice(264,103,.055,.11)},
    playPhotoRevealSting(){voice(199,55,1.5,.24);voice(204,57,1.6,.18)},
    playGhostDateDrone(){voice(54,36,9,.23);voice(56,38,9,.19,'triangle');voice(330,106,4,.055)},
    playTearRip(){voice(85,0,1.4,.62,'noise');voice(128,25,1.1,.21,'triangle')},
    stopAll(){
      cancelSpeech()
      stopVoices(modem)
      stopVoices(effects)
      stopBinScratch()
      stopAmbient()
      clearTimeout(quietTimer)
      silent=false
      ctx?.close?.()?.catch(()=>{})
      ctx=master=limiter=undefined
    }}
}
