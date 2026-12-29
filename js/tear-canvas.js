// Normalized x of the peeling edge. Seeded harmonics keep fibres stable between frames.
export function edgeX(y,t){
  const rough=.016*Math.sin(y*37)+.007*Math.sin(y*165)+.004*Math.sin(y*639)
  return 1.06+.84*y-2.12*(t*t*(3-2*t))+rough
}

function demoWallpaper(c,w,h){
  const sky=c.createLinearGradient(0,0,w,h)
  sky.addColorStop(0,'#edf7ff')
  sky.addColorStop(1,'#91b9e8')
  c.fillStyle=sky
  c.fillRect(0,0,w,h)
  c.save()
  c.translate(w*.55,h*.49)
  const r=Math.min(w*.45,h*.53)
  for(let i=0;i<19;i++){
    c.rotate(.31)
    const g=c.createLinearGradient(-r*.5,0,r*.65,r*.24)
    for(const [at,color] of [[0,'#073294'],[.3,'#1762ed'],[.62,'#08239a'],[.86,'#308cf6'],[1,'#a6efff']]) g.addColorStop(at,color)
    c.fillStyle=g
    c.beginPath()
    c.moveTo(-.34*r,.1*r)
    c.bezierCurveTo(-r,-r,r*.89,-r,r*.62,-r*.39)
    c.bezierCurveTo(r*.34,r*.2,r*.13,-r*.42,-r*.34,.1*r)
    c.fill()
  }
  c.restore()
  c.textAlign='center'
  c.font='13px "Microsoft YaHei"'
  for(const [i,label] of ['此电脑','回收站','新建文档.txt','浏览器'].entries()){
    const y=22+i*94
    c.save()
    c.translate(50,y+17)
    const box=(x,y,w,h,r,color)=>{
      c.fillStyle=color
      c.beginPath()
      c.roundRect(x,y,w,h,r)
      c.fill()
    }
    if(i===0){
      box(-3,8,6,8,1,'#68798c')
      box(-11,14,22,3,1,'#8797ab')
      box(-20,-15,40,27,3,'#233d54')
      box(-18,-13,36,21,1,'#368ce3')
      box(-15,-10,16,2,1,'#90d3ff')
    }else if(i===1){
      box(-13,-15,26,32,5,'#a7bdce')
      box(-11,-12,22,27,4,'#edfaff')
      box(-15,-16,30,5,2,'#859ba9')
      c.font='bold 19px "Segoe UI Symbol"'
      c.fillStyle='#19885f'
      c.fillText('♻',0,10)
    }else if(i===2){
      box(-13,-17,27,36,2,'#95a9c6')
      box(-12,-16,25,34,1,'#fff')
      for(let j=0;j<5;j++) box(-8,-9+j*5,j===4?10:17,1,0,'#69869f')
    }else{
      const swirl=c.createConicGradient(0,0,0)
      for(const [at,color] of [[0,'#13469e'],[.4,'#1295ea'],[.8,'#20d4a7'],[1,'#13469e']]) swirl.addColorStop(at,color)
      box(-18,-18,36,36,18,swirl)
      box(-8,-7,16,15,8,'#dbeafb')
      box(0,-2,17,5,2,'#0a98c3')
    }
    c.restore()
    c.fillStyle='#102944'
    c.fillText(label,50,y+53)
  }
  c.fillStyle='#f1f7ffdb'
  c.fillRect(0,h-48,w,48)
  for(let i=0;i<4;i++){
    c.fillStyle='#1478da'
    c.fillRect(w/2-83+i%2*12,h-35+Math.floor(i/2)*12,10,10)
    c.fillStyle=['#adbccd','#efb639','#139eac','#346bdd'][i]
    c.beginPath()
    c.roundRect(w/2-38+i*45,h-35,23,23,i===2?12:4)
    c.fill()
  }
  c.fillStyle='#202733'
  c.fillText(new Date().toTimeString().slice(0,5),w-46,h-20)
}

export function createTearLayer(canvas){
  const ctx=canvas.getContext('2d')
  const source=document.createElement('canvas')
  const paper=source.getContext('2d')
  let image,w,h,dpr,frame,fragments=[],tearing=false
  let sequence=0
  const getSourceCanvas=()=>source
  function stampClickWear(x,y){
    const wear=paper.createRadialGradient(x,y,0,x,y,14)
    wear.addColorStop(0,'rgba(38,38,38,.145)')
    wear.addColorStop(.45,'rgba(56,56,56,.07)')
    wear.addColorStop(1,'rgba(64,64,64,0)')
    paper.save()
    paper.fillStyle=wear
    paper.fillRect(x-14,y-14,28,28)
    paper.restore()
    if(!tearing) paint()
  }
  function setBgDrain(amount){
    const k=Math.max(0,Math.min(.35,amount))
    canvas.style.filter=k?'saturate('+(1-k)+') brightness('+(1-k*.45)+')':'none'
  }
  function paint(){
    ctx.clearRect(0,0,w,h)
    ctx.drawImage(source,0,0,w,h)
  }
  function resize(){
    w=innerWidth
    h=innerHeight
    dpr=devicePixelRatio
    for(const el of [canvas,source]){
      el.width=Math.round(w*dpr)
      el.height=Math.round(h*dpr)
      el.getContext('2d').scale(dpr,dpr)
    }
    if(image){
      const k=Math.max(w/image.width,h/image.height)
      const a=image.width*k,b=image.height*k
      paper.drawImage(image,(w-a)/2,(h-b)/2,a,b)
    } else demoWallpaper(paper,w,h)
    if(!tearing) paint()
  }
  window.addEventListener('resize',resize)
  async function loadWallpaper({imageBlobOrNull}){
    image?.close()
    image=null
    if(imageBlobOrNull){
      try{ image=await createImageBitmap(imageBlobOrNull) }catch{ /* use demo */ }
    }
    resize()
  }
  function crop(x,y){
    const piece=document.createElement('canvas')
    piece.width=Math.round(source.width*.19)
    piece.height=Math.round(source.height*.16)
    const c=piece.getContext('2d')
    c.beginPath()
    for(let i=0;i<=50;i++){
      const a=i*Math.PI/25, r=.44+.045*Math.sin(17*a)
      c.lineTo(piece.width*(.5+r*Math.cos(a)),piece.height*(.5+r*Math.sin(a)))
    }
    c.clip()
    c.drawImage(source,-x*source.width,-y*source.height)
    return piece.toDataURL('image/png')
  }
  function setUneasyLevel(level){
    cancelAnimationFrame(frame)
    paint()
    if(!level) return
    let last=0
    function track(now){
      frame=requestAnimationFrame(track)
      if(now-last<76) return
      last=now
      paint()
      const soft=document.body.classList.contains('reduced-flash')
      ctx.save()
      const y=(now*.075)%(h+60)-40
      ctx.globalAlpha=.045*level
      ctx.fillStyle='#d5ecff'
      ctx.fillRect(0,y,w,23)
      if(!soft){
        ctx.globalAlpha=.85
        for(let i=0;i<6;i++){
          const row=i<3?y+i*5:Math.random()*h
          const size=1+Math.random()*5
          ctx.drawImage(source,0,row*dpr,w*dpr,size*dpr,(Math.random()-.5)*level*13,row,w,size)
        }
      }
      const g=ctx.createRadialGradient(w/2,h/2,h*.21,w/2,h/2,Math.hypot(w,h)*.54)
      g.addColorStop(0,'transparent')
      g.addColorStop(1,'#160019')
      ctx.globalAlpha=.22*level
      ctx.fillStyle=g
      ctx.fillRect(0,0,w,h)
      ctx.restore()
    }
    frame=requestAnimationFrame(track)
  }
  async function playJumpscareBreak({audio,flash,reducedFlash,onTear,onComplete}){
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    const token=++sequence
    const shock=document.querySelector('#shock')
    setUneasyLevel(0)
    audio.stopAmbient?.()
    audio.playTearQuietCut?.()
    if(!reducedFlash) flash(false,170)
    await wait(170)
    if(token!==sequence) return
    shock.hidden=true
    audio.enterForestSilence?.(1050)
    await wait(1050)
    if(token!==sequence) return
    onTear?.()
    playTearAnimation({reducedFlash,onComplete})
  }
  function playTearAnimation({onComplete,reducedFlash}){
    cancelAnimationFrame(frame)
    tearing=true
    fragments=[crop(.8,.01),crop(.04,.42),crop(.41,.83)]
    window.__hakimiTornFragments=fragments
    const start=performance.now()
    function draw(now){
      const t=Math.min(1,(now-start)/1400)
      const edge=new Path2D()
      edge.moveTo(-w,0)
      for(let i=0;i<=480;i++) edge.lineTo(w*edgeX(i/480,t),h*i/480)
      edge.lineTo(-w,h)
      edge.closePath()
      ctx.clearRect(0,0,w,h)
      ctx.save()
      ctx.shadowColor='#09071fe0'
      ctx.shadowBlur=25*dpr
      ctx.shadowOffsetX=14*dpr
      ctx.fill(edge)
      ctx.restore()
      ctx.save()
      ctx.clip(edge)
      ctx.drawImage(source,0,0,w,h)
      // Nested strokes follow the torn fibres and shade the rolled paper back.
      ctx.lineJoin='round'
      const curl=1.1*Math.sin(Math.PI*t)
      for(const [size,color] of [[126,'#170e362d'],[94,'#15102966'],[78,'#746986']]){
        ctx.lineWidth=Math.max(1,size*curl)
        ctx.strokeStyle=color
        ctx.stroke(edge)
      }
      for(let size=76;size>=2;size-=2){
        const u=size/76
        const light=94+132*Math.sin(Math.PI*(u*.9+.13))+25*(1-u)
        const color='rgb('+light+','+(light-3)+','+(light+8)+')'
        ctx.lineWidth=Math.max(1,size*curl)
        ctx.strokeStyle=color
        ctx.stroke(edge)
      }
      ctx.restore()
      if(t<1) frame=requestAnimationFrame(draw)
      else {tearing=false;hide();onComplete?.()}
    }
    frame=requestAnimationFrame(draw)
  }
  function hide(){sequence++;cancelAnimationFrame(frame);canvas.hidden=true}
  function resetToDisguise(){
    sequence++
    cancelAnimationFrame(frame)
    tearing=false
    fragments=[]
    window.__hakimiTornFragments=[]
    setBgDrain(0)
    canvas.hidden=false
    resize()
  }
  return {loadWallpaper,getSourceCanvas,stampClickWear,setBgDrain,setUneasyLevel,playJumpscareBreak,playTearAnimation,resetToDisguise,hide,getTornFragments:()=>[...fragments]}
}


