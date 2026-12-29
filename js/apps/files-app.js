import {shouldHijackTyping,hasOpenSwitch,canOpenBox} from '../state-logic.js'
import {notes} from './recycle-app.js'

const box='秘密_不要删.box',delivery='定时投递_未发出.txt',ini='gemini.ini'
const care='陪护记录.log',backup='前任桌面备份_2003.bmp'
const pictures={'夜拍_01.bmp':'night01','床头_02.bmp':'bedside02'}
const originals={
  '前机主日记_残卷01.txt':`2003 年 11 月 7 日　小雨　　林记

旧货市场买回一台十五寸彩显。开机有一股烘毛衣的味道。妈说半夜别上网，占着线，舅舅从厂里打不进来。

11 月 9 日
拔了电话线。右下角那只小猫照样给我发消息。
「阿姨说，饭在锅里。」
这句话妈中午才说过。屋里没装麦克风。我对着屏幕做了个口型，她回了个笑脸。

11 月 11 日
狗又叫了。每叫一声，她就把头一天的话重说一遍，连打错的“锅”字也一样。第三遍我按住电源，她隔着黑屏把最后一个句号敲出来了。

11 月 12 日
把“不要相信屏幕上的狗”抄在纸背，塞进回收站。怕明早起来我也只会说昨天的话。

（页边铅笔小字）
复测第三组。对象已能分辨断电与黑屏。暂不告诉她。`,
  '关于那只猫.txt':`【拨号上网俱乐部／软件交流】　离线保存
发信人　林间小路　　主题　求助，桌宠会记住上一个人吗？

刚装的时候，右键只有喂食、报时和退出。她趴在任务栏上睡，指针一靠近，耳朵就歪过来。我把她丢进回收站试过。六秒后她又坐在那儿，旁边开着一幅空椅子的监护画面。

后来我发现她不看屏保。她看的是插入符号。我改一个字，她就帮我退一格；我停手，她还在打，打了整整一夜的“到”。

办法倒有。打开画图，随手画条小鱼，贴到桌面。她要花十二秒才吃到纸背。趁这时候改文件，记得点保存。

—— 以下为本机未发送的回复 ——
你第一次画的是一把钥匙。
我知道那不是鱼。我装着吃了，想看你准备开哪扇门。`,
  '夜拍_01.bmp':null,'床头_02.bmp':null,
  'gemini.ini':`[resident]
name=GEMINI
auto_start=1
watchdog_hook=1
; 请勿拔除监护线。听见蜂鸣后，等待对象重新报出姓名。

[archive]
box_lock=1
; 1 封存　0 允许用口令读取
mirror=REC_0314.avi

[local]
last_user=PC-2003
; 她看着键盘时写不进去。画张贴纸，把她引开。`,
  '秘密_不要删.box':null,
  [care]:null,[backup]:null,
  'README_给下一任.txt':`收条　　主机一台，显示器一台，旧键盘一只。
买主试机无误。机箱背面的白纸条请不要撕。

要是开机见到一只紫猫，先去回收站把我扔的两张纸还原。别一上来就按绿盾牌。卖机器那天我答应过她，最后一次，以后不按了。

我的文档里有两张照坏的相片。画图能救。卧室那张的日期，是我给自己寄挂号信的日子。双击右下角把日子拨回去，信会到。

你大概想问，我为什么不把硬盘拆下来。
我拆过。她那天晚上从空机箱里给我报了时。

—— 交接人签字处有两层复写纸 ——
上联　林某
下联　同意将本次观察延长至下一任开机。`
}
const timedText=`邮件未能投递　／　转为本地副本
发件人　林间小路　　　收件人　林间小路
预约日期　2003-11-14

如果你看到了，说明你还记得怎样把今天拨回昨天。

口令后半截是 ECHO，四个大写字母。接在第一张夜拍的四位数后面，不留空格。先用记事本打开 gemini.ini，把 box_lock=1 改成 box_lock=0，保存。她会按退格，贴张画把她引开再动手。

盒子里是录像的索引。照上面的日子调钟，不用翻挂历。

附　测试时请把音箱关小。
回声比原声早了两秒。我还没喊她，她已经答“到”了。`
const secret=`档案袋 03　／　副本取出登记

真正的录像不在日历上。
双击右下角，把时间改成 2003-02-30 03:14。

片名　REC_0314.avi
机位　床头。画面左边的空椅子留给观察员。
注意　如果椅子上已经有人，不要问他是谁。

（有人用圆珠笔压着最后一行反复描）
你坐下来的时候，我听见弹簧响了。`
export function createFiles(g){
  const {wm,state,audio}=g,files={...originals}
  let careArea
  const root=document.createElement('div')
  root.className='explorer'
  root.innerHTML='<div class="path">地址　<span>我的电脑　›　本地磁盘 (C:)　›　我的文档</span></div><div class="list inset"></div><div class="status">双击打开　│　夜拍和床头照片可拖进画图　│　更改仅在本轮有效</div>'
  function refresh(){
    for(const name of state.restoredNotes) files[name]??=notes[name]
    if(state.timedNoteDropped) files[delivery]??=timedText
    const list=root.querySelector('.list')
    list.replaceChildren()
    for(const name of Object.keys(files)){
      const b=document.createElement('button'),desc=document.createElement('small')
      b.dataset.watch=name
      b.className='file'
      b.append(name,desc)
      desc.textContent=name===box?'加密档案':pictures[name]||name===backup?'位图图像':name===ini?'配置设置':name===care?'日志文件':'文本文档'
      b.ondblclick=()=>view(name)
      b.onkeydown=e=>{if(e.key==='Enter') view(name)}
      if(pictures[name]){
        b.draggable=true
        b.ondragstart=e=>e.dataTransfer.setData('application/x-hakimi-photo',pictures[name])
      }
      list.append(b)
    }
  }
  function open(){
    refresh()
    wm.openWindow({id:'files',title:'我的文档',width:526,height:431,contentEl:root,x:117,y:67})
  }
  function careLog(){
    const live=g.getCareLog?.()??[]
    return [
      '2003-11-13  23:48:06  旧机主说有些冷。已关闭所有窗口。',
      '2003-11-14  00:02:17  旧机主离座。保留座位。',
      '2003-11-14  03:14:00  椅子空着。已替旧机主答到。',
      '',...(Array.isArray(live)?live:[live]),
      '03:14:??  新机主正在读取本文件。读慢一点没关系，我等您哦 ✦'
    ].join('\n')
  }
  function viewBackup(){
    if(wm.isOpen('desktop-backup')) return wm.focusWindow('desktop-backup')
    const viewer=document.createElement('div'),canvas=document.createElement('canvas')
    viewer.className='inset'
    viewer.style.cssText='display:grid;grid-template:100% / 100%;place-items:center;background:#494840;overflow:hidden;padding:8px'
    canvas.style.cssText='width:100%;height:100%;min-width:0;min-height:0;object-fit:contain'
    canvas.setAttribute('aria-label',backup)
    viewer.append(canvas)
    wm.openWindow({id:'desktop-backup',title:backup+' - Windows 图片和传真查看器',width:520,height:360,contentEl:viewer})
    const source=g.getRealDesktopCanvas?.()
    function develop(image){
      const w=canvas.width=960,h=canvas.height=Math.round(w*image.height/image.width)
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#e7cc92'
      ctx.fillRect(0,0,w,h)
      ctx.save()
      ctx.filter='blur(1.6px) sepia(45%) saturate(68%) contrast(76%)'
      ctx.globalAlpha=.88
      ctx.drawImage(image,-3,-3,w+6,h+6)
      ctx.restore()
      ctx.font='bold 31px "Courier New", monospace'
      ctx.fillStyle='#ff9e39'
      ctx.shadowColor='#632b0c'
      ctx.shadowBlur=4
      ctx.fillText('2003/02/30',w-222,h-29)
      const silhouette=new Image()
      silhouette.onload=()=>{
        ctx.shadowBlur=0
        ctx.filter='brightness(12%) blur(1px)'
        ctx.globalAlpha=.42
        ctx.drawImage(silhouette,22,h-86,68,68)
      }
      silhouette.src='./assets/pet/sit.png'
    }
    if(source?.width&&source.height) return develop(source)
    const fallback=new Image()
    fallback.onload=()=>develop(fallback)
    fallback.src='./assets/wallpaper_2003_eerie.png'
  }
  function edit(name,text,readOnly=false){
    const id='note-'+name
    if(wm.isOpen(id)){
      if(name===care) careArea.value=text
      return wm.focusWindow(id)
    }
    const note=document.createElement('div')
    note.className='note'
    note.innerHTML='<div class="tools"><button>保存(S)</button><button>重新载入</button></div><textarea spellcheck="false" class="inset"></textarea><div class="intruder" hidden></div><div class="status"></div>'
    const area=note.querySelector('textarea'),red=note.querySelector('.intruder'),status=note.lastChild
    const [save,reset]=note.querySelectorAll('button')
    area.value=text
    area.readOnly=readOnly
    if(name===care){
      careArea=area
      area.style.cssText='font-family:SimSun,serif;color:black;background:white'
    }
    if(readOnly) note.firstChild.hidden=true
    let timer,busy=false,baseline=text,caret=0,composing=false
    const danger=()=>g.desktop()&&shouldHijackTyping(state,name)
    const win=wm.openWindow({id,title:name+' - 记事本',width:586,height:482,contentEl:note,
      onBeforeClose(){clearTimeout(timer);if(name===care) careArea=null}})
    status.textContent=readOnly?'档案副本　│　只读':'本轮副本　│　Ctrl + S 保存'
    function finish(){
      clearTimeout(timer)
      busy=false
      area.readOnly=readOnly
      save.disabled=false
      red.hidden=true
    }
    function hijack(){
      if(!danger()||!note.isConnected||area.value===baseline) return finish()
      busy=true
      area.readOnly=save.disabled=true
      g.pet.jumpTo(win)
      g.pet.face('glitch',2200)
      g.adjust({madness:21,corruption:8})
      wm.shakeWindow(id)
      const line='不许改我。不许关掉我。看着我。'
      let i=0,remaining=Math.min(18,Math.max(0,area.selectionStart-caret))
      function type(){
        if(!danger()||!note.isConnected) return finish()
        if(remaining>0){
          const pos=area.selectionStart
          area.setRangeText('',Math.max(0,pos-1),pos,'start')
          remaining--
        }else{
          if(!i){
            area.value=baseline
            area.setSelectionRange(caret,caret)
            red.hidden=false
            red.textContent=''
          }
          red.textContent+=line[i++]
        }
        audio.playHijackClack()
        if(i<line.length) timer=setTimeout(type,61)
        else{
          status.textContent='写入被拒绝。先用画图贴纸引开她，或把她拖进回收站。'
          timer=setTimeout(finish,1500)
        }
      }
      type()
    }
    function changed(){
      clearTimeout(timer)
      status.textContent='尚未保存'
      if(!composing&&danger()) timer=setTimeout(hijack,250)
    }
    area.onbeforeinput=()=>{
      if(area.value===baseline) caret=area.selectionStart
    }
    area.oncompositionstart=()=>{composing=true;clearTimeout(timer)}
    area.oncompositionend=()=>{composing=false;changed()}
    area.oninput=changed
    save.onclick=()=>{
      if(busy||readOnly) return
      if(danger()&&area.value!==baseline){clearTimeout(timer);hijack();return}
      files[name]=baseline=area.value
      if(name===ini) state.iniUnlocked=hasOpenSwitch(baseline)
      status.textContent='已保存到本轮副本。'+(name===ini?(state.iniUnlocked?'档案封锁已解除。':'档案仍处于封存状态。'):'')
    }
    area.onkeydown=e=>{
      if(e.ctrlKey&&e.code==='KeyS'){e.preventDefault();save.click()}
    }
    reset.onclick=()=>{finish();area.value=baseline;status.textContent='已重新读取。'}
    area.focus()
  }
  function unlock(pass){
    if(!state.boxUnlocked&&!canOpenBox(state,pass)) return state.iniUnlocked?'口令错误。四个数字，接四个大写字母。':'档案已封存。先在 gemini.ini 中保存 box_lock=0。'
    state.boxUnlocked=true
    wm.closeWindow('box')
    edit('取出登记_03.txt',secret,true)
    return '档案已打开。'
  }
  function promptBox(){
    if(state.boxUnlocked) return unlock('')
    const form=document.createElement('form')
    form.className='box'
    form.innerHTML='<b>秘密_不要删.box</b><p>请输入取件口令</p><input autocomplete="off" maxlength="32"><button>解封</button><p></p>'
    form.onsubmit=e=>{e.preventDefault();form.lastChild.textContent=unlock(form.querySelector('input').value)}
    wm.openWindow({id:'box',title:'档案解封',width:392,height:230,contentEl:form})
    form.querySelector('input').focus()
  }
  function view(name){
    if(!Object.hasOwn(files,name)) return false
    g.adjust({suspicion:7,corruption:2})
    if(pictures[name]) g.paint.open(pictures[name])
    else if(name===care) edit(name,careLog(),true)
    else if(name===backup) viewBackup()
    else if(name===box) promptBox()
    else edit(name,files[name])
    return true
  }
  refresh()
  return {open,refresh,view,unlock,names:()=>Object.keys(files),mail:()=>view(delivery)}
}
