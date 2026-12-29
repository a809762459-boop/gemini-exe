import {isPhotoClueRevealed} from '../state-logic.js'
export const photos={night01:'./assets/photos/photo_night_01.png',bedside02:'./assets/photos/photo_bedside_02.png'}
export function createPaint(g){
  const {wm,audio,state,$}=g
  const root=document.createElement('div')
  root.className='paint'
  root.innerHTML=`<div class="tools"><button data-tool="pen">铅笔</button><button data-tool="erase">橡皮</button><span></span>
    <button data-tool="clear">清空</button><button data-tool="lure">贴到桌面引猫</button></div>
    <div class="tools"><button data-photo="night01">打开夜拍_01.bmp</button><button data-photo="bedside02">打开床头_02.bmp</button>
    <label>曝光 <input type="range" min="100" max="280" value="100"></label><output>100</output><button data-tool="invert">反色 (Invert)</button></div>
    <div class="easel inset"><canvas width="800" height="600"></canvas></div><div class="status"></div>`
  const canvas=root.querySelector('canvas'),c=canvas.getContext('2d',{willReadFrequently:true})
  const status=root.querySelector('.status'),range=root.querySelector('input')
  const tool=name=>root.querySelector('[data-tool="'+name+'"]')
  const images={}
  let photo='',inverted=false,color='#102e80',erase=false,last,dirty=false,revision=0
  function brush(isEraser){
    erase=isEraser
    tool('pen').setAttribute('aria-pressed',!erase)
    tool('erase').setAttribute('aria-pressed',erase)
    for(const b of root.querySelectorAll('[data-color]')) b.setAttribute('aria-pressed',!erase&&b.dataset.color===color)
  }
  for(const [hex,name] of [['#15151a','黑'],['#102e80','蓝'],['#ce273b','红'],['#f38416','橙'],['#969fb0','银']]){
    const b=document.createElement('button')
    b.style.backgroundColor=b.dataset.color=hex
    b.title=name
    b.onclick=()=>{color=hex;brush(false);g.eggs?.onPaintColorUsed(hex)}
    root.querySelector('span').append(b)
  }
  function drawPhoto(){
    const img=images[photo]
    if(!img?.naturalWidth) return
    revision++
    const exposure=+range.value
    c.save()
    // Stretch near-black tones before inversion so faces survive the negative.
    c.filter='brightness('+(inverted?exposure*4.5:exposure)+'%)'+(inverted?' invert(100%) saturate(65%)':'')
    c.drawImage(img,0,0,800,600)
    c.restore()
    status.textContent='位图　800 × 600　│　光线不足。调高曝光并反色。清空后可以画诱饵。'
    if(!isPhotoClueRevealed({exposure,inverted})) return
    c.fillStyle='rgba(13,8,21,.93)'
    c.fillRect(23,469,754,107)
    c.fillStyle='#fff4ce'
    c.font='bold 46px Consolas, monospace'
    c.fillText(photo==='night01'?'0314':'2003-11-14     gemini.ini',44,524)
    c.font='23px SimSun, serif'
    c.fillText(photo==='night01'?'口令前四位　／　另一张背面有投递日期':'双击时钟，拨回投递日。别忘记配置里的锁。',45,558)
    status.textContent='负片　│　乳剂层下发现手写压痕'
    if(!state.photoCluesRevealed[photo]){
      state.photoCluesRevealed[photo]=true
      audio.playPhotoRevealSting()
      g.adjust({corruption:12,suspicion:13})
      g.say(photo==='night01'?'你看清了？我当时站在拍照的人后面。':'床头那只钟没电池。响的是抽屉里的那块硬盘。','surprised')
    }
  }
  function load(id=''){
    revision++
    photo=id;dirty=false;inverted=false;last=null
    range.value=100
    root.querySelector('output').value='100'
    tool('invert').setAttribute('aria-pressed',false)
    range.disabled=tool('invert').disabled=!id
    c.fillStyle=id?'#000':'#fff'
    c.fillRect(0,0,800,600)
    status.textContent=id?'正在读取位图……':'800 × 600　│　画一条鱼，贴到桌面。也可从“我的文档”拖入位图。'
    if(!id) return
    if(!images[id]){
      const img=images[id]=new Image()
      img.onload=()=>{if(photo===id) drawPhoto()}
      img.src=photos[id]
    }
    drawPhoto()
    if(g.watching()) wm.shakeWindow('paint')
  }
  function stroke(e){
    const r=canvas.getBoundingClientRect()
    const x=(e.clientX-r.left)*800/r.width,y=(e.clientY-r.top)*600/r.height
    c.beginPath()
    c.lineWidth=erase?36:8
    c.strokeStyle=erase?'white':color
    c.lineCap='round'
    c.moveTo(last?.x??x,last?.y??y)
    c.lineTo(x+.01,y)
    c.stroke()
    last={x,y}
    if(!erase) dirty=true
    revision++
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0) return
    if(photo){status.textContent='请先清空照片，再画一张贴纸。';return}
    canvas.setPointerCapture(e.pointerId)
    stroke(e)
  }
  canvas.onpointermove=e=>{if(last) stroke(e)}
  canvas.onlostpointercapture=()=>last=null
  root.ondragover=e=>e.preventDefault()
  root.ondrop=e=>{
    e.preventDefault()
    const id=e.dataTransfer.getData('application/x-hakimi-photo')
    if(Object.hasOwn(photos,id)) open(id)
  }
  range.oninput=()=>{root.querySelector('output').value=range.value;drawPhoto()}
  tool('invert').onclick=()=>{inverted=!inverted;tool('invert').setAttribute('aria-pressed',inverted);drawPhoto()}
  tool('clear').onclick=()=>{load();brush(false)}
  tool('pen').onclick=()=>brush(false)
  tool('erase').onclick=()=>brush(true)
  tool('lure').onclick=()=>{
    if(state.hakimiState==='trapped_in_bin') return g.toast('她已经离开了。现在可以编辑 gemini.ini。')
    if(!dirty||photo||!c.getImageData(0,0,800,600).data.some(v=>v<245)) return g.toast('先在空白画布上画点什么。')
    const sticker=$('#sticker')
    sticker.getContext('2d').drawImage(canvas,0,0,180,135)
    if(state.hakimiState==='stalker_girl'){g.recycle.clear();g.pet.reset()}
    g.mode('lured')
    sticker.hidden=false
    audio.playFishCrunch()
    g.say('别动，我闻闻。……这条鱼怎么是方的？','shy')
    wm.minimizeWindow('paint')
  }
  for(const b of root.querySelectorAll('[data-photo]')) b.onclick=()=>load(b.dataset.photo)
  brush(false)
  load()
  let pending=false
  function vandalize(){
    const pieces=window.__hakimiTornFragments
    if(pending||photo||dirty||state.fragmentVandalized||state.madness<40||!pieces?.length||
      !root.isConnected||root.parentElement.hidden||state.hakimiState!=='roaming') return
    pending=true
    const current=revision,img=new Image()
    img.onload=()=>{
      pending=false
      if(current!==revision||!root.isConnected||root.parentElement.hidden||state.hakimiState!=='roaming') return
      state.fragmentVandalized=true
      c.save()
      c.translate(400,300)
      c.rotate(-.13)
      c.drawImage(img,-375,-225,750,450)
      c.lineWidth=9;c.strokeStyle=c.shadowColor='#ae29fe';c.shadowBlur=13
      for(const x of [-105,105]){
        c.beginPath();c.ellipse(x,-40,64,38,0,0,Math.PI*2);c.stroke()
        c.beginPath();c.moveTo(x,-78);c.lineTo(x,-2);c.stroke()
      }
      c.beginPath()
      for(let i=-6;i<=6;i++) c.lineTo(i*32,113-i*i*2+(i%2===0?21:-21))
      c.stroke();c.restore()
      audio.playGlitchPop()
      wm.shakeWindow('paint')
      g.say('还给你。你刚才坐的地方，我替你添了双眼睛。','wink')
    }
    img.src=pieces[1]||pieces[0]
  }
  function open(id){
    wm.openWindow({id:'paint',title:'画图　-　画图板',width:706,height:602,contentEl:root})
    if(id) load(id)
    else vandalize()
  }
  return {open,vandalize}
}
