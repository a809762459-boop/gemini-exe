const sites=[
  ['个人主页','http://home.2003.cn/~lin/'],
  ['软件下载','http://soft.2003.cn/'],
  ['网页聊天室','http://chat.2003.cn/']
]
const localChat='file:///C:/Gemini/playhouse/chat.html'
const exposedReply='「被发现啦？可是您刚才跟我说话的时候，看起来比跟 AI 聊天开心多了呀 ✦」'
const clean=text=>text.replace(/\u54c8\u57fa\u7c73|hakimi/gi,'紫猫')

// Specific clues take precedence over broad matches like 猫, 时间 and 在吗.
const intents=[
  ['help',/救命|帮忙|帮帮我|求救/,'兄弟，先别关机，我没下线。你那边还能打字吧？'],
  ['escape',/怎么出去|逃跑|逃出去|关不掉|退出|离开/,'我点退出又回到这屋了。你关窗的时候留神看地址栏，还是 http 开头么？'],
  ['ini',/gemini\.ini|\.ini\b/i,'那份 ini 我用记事本开过，关上再开，末尾多了我的网名。'],
  ['password',/密码|口令|盒子|解锁/,'开盒子的密码别往公屏打啊！翻翻我主页相册，夜拍那张日期有毛病。','相册里那张夜拍印的是二月三十。哥们，你见过这天么？'],
  ['clock',/0?3[:：]14|几点|时间|时钟/,'我这台二手货右下角一直是 03:14。刚才拨了两回号，一分钟都没过。'],
  ['year',/几几年|哪一年|哪年|多少年|年份|2003|二零零三/,'2003 年啊，兄弟。你那儿也刚过完年吧？'],
  ['date',/日期|几月|几号|哪天/,'我日历翻到三月一号了，主页却写着二月三十，怪了。'],
  ['identity',/你是谁|你是誰|叫什么|真名|你叫啥|你谁|网名/,'我叫林间小路，主页上那个小林。真名就免了吧，公屏谁都能看，呵呵。'],
  ['location',/你在哪|哪里的|哪儿的|城市|地址|哪人/,'我在城南电话局后头，窗外就一盏路灯。门牌号可不能贴公屏啊。'],
  ['cheat',/作弊|必胜/,'我真没作弊！扫雷最后一格明明是雷，我一点它自己挪开了。'],
  ['mines',/扫雷|踩雷|赢/,'扫雷我连赢了三盘，翻开的格子都拼成 0314。你也赢得这么容易？','再开一盘扫雷，盯着最后那颗雷，看看它会不会躲鼠标。'],
  ['tuner',/调参|配置|滑块|占有欲|亲和度|顺从度/,'配置器那俩滑块一起拖到最左边试试。我这儿底下多了一行灰字。'],
  ['watchdog',/看门狗|杀毒/,'看门狗我装过，扫到一半它就冲着显示器叫……'],
  ['virus',/病毒|木马|隔离/,'我也当是木马，隔离完一看，隔离区里写的居然是我的用户名。'],
  ['paper',/碎纸条|便签|纸条/,'那张便签先别扔！我把碎纸条拼起来，笔迹跟我自己的一模一样。'],
  ['trash',/回收站|删除|删掉/,'我昨晚清空过回收站，今早东西全回来了，删除时间还写着明天。'],
  ['paint',/画图|曝光|反色/,'用画图打开那张夜拍，图像菜单里选反色。床头那块黑的就看清了。'],
  ['photo',/照片|夜拍|床头|相册/,'主页那张夜拍是我拍的。床头明明没开灯，照片里怎么亮着？'],
  ['whoami',/whoami/i,'你敲 whoami 出来也是 Owner_04？咱俩总不能用的是同一台机子吧？'],
  ['netstat',/netstat/i,'我也敲了 netstat，盯着那串 127.0.0.1 看了半天。咱俩到底连上谁了？'],
  ['shutdown',/shutdown|taskkill/i,'我也试过强行关掉它。黑了一下屏，再亮起来还是这个聊天室。'],
  ['format',/format/i,'哥们，format 可别乱敲啊，盘里还有照片呢！'],
  ['cmd',/终端|cmd|命令/i,'你也开了命令提示符？我敲了个 dir，硬盘响半天，倒像有人在里头翻东西。'],
  ['tape',/录像|磁带|avi\b|播放器|视频/i,'那盘录像别快进，播放器卡住的时候听听，磁带里有拨号声。'],
  ['chair',/椅子|监护画面|空房间|监控/,'晕，监护画面里那把椅子是我家的。我正坐着呢，怎么会是空房间？','我刚把椅子往后挪了一下，你那边画面动了没？'],
  ['camera',/摄像头|门后|背后|身后/,'你看得见我身后那扇门？我这台二手货压根没装摄像头啊。'],
  ['wallpaper',/壁纸|路灯|电线杆|黑影/,'壁纸上路灯底下那团黑影，昨天还在电线杆左边呢。你那张在哪边？'],
  ['download',/下载站|下载|软件/,'千禧软件下载站就那俩软件。怪了，我这儿 56K 的猫，点一下就下完了。'],
  ['forum',/论坛|网虫之家|主页|网站/,'网虫之家论坛里有我主页的链接。帮我瞅瞅，访客数还卡在 0004 么？'],
  ['log',/陪护记录|log\b|日志/i,'陪护记录我用记事本看的，最后一行连我几点拔的电话线都记着。'],
  ['backup',/桌面备份|备份|bmp\b/i,'那张 BMP 是桌面备份，网速慢得要命，等它刷完看看任务栏里开着几个聊天室。'],
  ['ai',/人工智能|大模型|(?:^|[^a-z])ai(?![a-z])/i,'人工智能？跟 QQ 上那个自动回复似的？我打个错别字，它倒也跟着打错。'],
  ['pet',/桌宠|猫|gemini|\u54c8\u57fa\u7c73|hakimi/i,'你也养那只紫猫？我把它扔回收站，重启又蹲那儿了 -_-','那紫猫刚才还在学我打字，我一停它也停。你试试？'],
  ['fear',/害怕|恐怖|吓人|鬼|死人|发毛|好怕/,'别吓我啊兄弟，我也有点发毛。开盏灯吧，我陪你挂会儿。'],
  ['angry',/滚|闭嘴|烦|疯了|有病|蠢|骂/,'成，我少说两句。刚才拨号一卡一卡的，话赶话了，别往心里去。'],
  ['thanks',/谢谢|多谢|好人|厉害|赞/,'甭客气，哥们。下回路过我主页，给留言簿踩一脚就成，呵呵。'],
  ['rain',/下雨|打雷/,'我这儿也下雨，电话线里全是沙沙声。要是打雷我可得拔线了。'],
  ['heat',/热/,'热得我把机箱盖都卸了，拿台扇对着吹。你屋里也这么闷？'],
  ['weather',/天气|冷/,'我这儿夜里挺冷，打字手都僵了。你那边天气咋样？'],
  ['drink',/奶茶/,'这点儿还有奶茶卖？我楼下小卖部早关门了，只剩杯凉白开。'],
  ['food',/吃饭|饿了|夜宵|宵夜/,'说得我也饿了，刚泡了碗方便面。你夜宵吃啥？'],
  ['sleep',/睡觉|熬夜|困|失眠|晚安/,'我也该睡了，可一想明早又得重拨，就舍不得断。你先歇吧。'],
  ['school',/上学|作业|上课/,'作业还没写完？我以前偷着上网，一听见脚步声就切回 Word，呵呵。'],
  ['work',/上班|打工|加班/,'明早还得上班啊？我七点就得赶头班车，咱俩可真能熬。'],
  ['connection',/拨号|掉线|网速|网费/,'家里就一根电话线，我妈一拿分机我就掉线。你拨的也是 16300？'],
  ['hello',/你好|您好|嗨|在[吗么嘛]|在不在|^(?:hi|hello|hey)\b/i,'在啊，哥们，刚拨上来。你那边看得见我打的字吧？','还在呢，电话没响我就掉不了线，呵呵。'],
  ['encoding',/乱码|英文|�|锟斤拷/,'乱码啊？在 IE 里点右键，编码换成简体中文试试。']
]

const questions=[
  s=>'「'+s+'」？这可问住我了，哥们，你在什么地方见着的？',
  s=>'你问「'+s+'」啊？我翻翻昨晚存的网页，兴许有人回过这帖。',
  s=>'「'+s+'」这事我也想问。你那儿是刚拨上来就这样么？',
  s=>'关于「'+s+'」，我怕答岔了。能再说细点么？',
  s=>'「'+s+'」？等我上网虫之家打听打听，网速慢得要命，别急啊。',
  s=>'你说的「'+s+'」是指电脑里的事儿，还是你那边真碰上了？'
]
const statements=[
  s=>'「'+s+'」……呵呵，头一回有人在这屋跟我聊这个。后来呢？',
  s=>'看到你打「'+s+'」，我正想接话，电话响了。还好没掉，接着说啊。',
  s=>'「'+s+'」这几个字我刚才在留言簿也见过，是你留的么？',
  s=>'你一说「'+s+'」，我这台二手货就咔哒响了一声，怪了。',
  s=>'「'+s+'」我可看清了，刚才还以为公屏卡死了呢。说来听听？',
  s=>'哥们，「'+s+'」这句我收了两遍。你按了两次回车？'
]

export function generateNetizenReply(text,ctx={}){
  const {turn=1,mentionedTopics=[],lastUserText='',lastFallbackIndex=-1}=ctx
  const message=text.trim()
  const compact=clean(message).replace(/\s+/g,'')
  const words=compact.replace(/^(?:(?:嗯+|呃+|那个|话说|请问|我想问一下|哥们|兄弟)[，,。…]*)+/,'')||compact
  const snippet=Array.from(words).slice(0,10).join('')
  const isAccusation=/gemini|装的|分饰|假|骗|同一人|就是你/i.test(message)
  const isCrack=turn>=4&&turn<=5&&!isAccusation
  const match=intents.find(([,pattern])=>pattern.test(words))
  let topic,reply,fallbackIndex=-1
  if(message&&message===lastUserText.trim()){
    topic='repeat'
    reply='「'+snippet+'」……你刚才说过一遍了。怪了，第二遍我在你按回车以前就看见了。'
  }else if(match){
    const [key,,first,followup]=match
    topic=key
    reply=mentionedTopics.includes(key)?followup||'你又提到「'+snippet+'」了。'+first:first
  }else if(/^\d+$/.test(compact)){
    topic='digits'
    reply='「'+snippet+'」是你的 QQ 号？别把密码也贴上来啊。'
  }else if(/^[?？]+$/.test(compact)){
    topic='confused'
    reply='一串问号？我这儿刚才断了一下，哪句没看明白？'
  }else if(/^[\p{P}\p{S}]+$/u.test(compact)){
    topic='punctuation'
    reply='我这儿只刷出来「'+snippet+'」，你是不是没切回中文输入法？'
  }else if(Array.from(compact).length===1){
    topic='single'
    reply='就一个「'+snippet+'」？我还等着下半句呢，呵呵。'
  }else if(/^[a-z][a-z\s'?!.,]*$/i.test(message)){
    topic='english'
    reply='「'+snippet+'」……我英文可够呛，按下 Ctrl 加空格，打中文成么？'
  }else{
    const asking=/[?？吗呢啥什么怎么为啥谁哪几]/.test(message)
    topic=asking?'question':'statement'
    const pool=asking?questions:statements
    fallbackIndex=Array.from(words).reduce((n,c)=>(n*31+c.codePointAt(0))%pool.length,0)
    if(fallbackIndex===lastFallbackIndex) fallbackIndex=(fallbackIndex+1)%pool.length
    reply=pool[fallbackIndex](snippet)
  }
  if(isCrack){
    const quote=reply.includes('「'+snippet+'」')?'':'「'+snippet+'」'
    reply+=turn===4?' 您刚才说的'+quote+'我都记下啦 ✦ ……晕，我怎么打了个星星？':
      ' 您的留言'+quote+'已妥善保存，请安心留在座位上 ✦'
  }
  return {reply,topic,isAccusation,isCrack,fallbackIndex}
}

function homePage(){
  const page=document.createElement('div')
  page.className='web-home'
  page.innerHTML=`<h2>林间小路的个人主页</h2>
    <marquee class="marquee-strip" scrollamount="3">★ 欢迎光临我的小窝 ★　最佳分辨率 800 × 600　请用 IE 6.0 浏览　★</marquee>
    <p>您是第 <b>0004</b> 位访客　｜　最后更新 2003-02-30</p>
    <b>【我的相册】</b>
    <p>02-30　夜拍。相机多印了一天，照片里的椅子倒是少了个人。<br>
    03-01　扫雷全胜纪念。右下角的数字不动了，翻开的格子也拼出了那个时间。<br>
    03-02　配置器截图。把两个滑块一起拉到最左边，多出一行，删不掉。</p>
    <b>【留言簿】</b><div class="guestbook"><div>游客 0003　怎么每次来都只有我一个人？</div></div>
    <form><input aria-label="留言" maxlength="80"><button>签个名</button></form>`
  const input=page.querySelector('input')
  page.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    if(!input.value.trim()) return
    const note=document.createElement('div')
    note.textContent='Owner_04　'+clean(input.value.trim())
    page.querySelector('.guestbook').append(note)
    input.value=''
  }
  return page
}

function softwarePage(g){
  const page=document.createElement('div')
  page.className='web-soft'
  page.innerHTML=`<h2>千禧软件下载站</h2>
    <table class="soft-table" border="1" cellpadding="6" cellspacing="0">
      <thead><tr><th>本周热门</th><th>网友短评</th><th>本地镜像</th></tr></thead>
      <tbody><tr><td>看门狗杀毒 2003</td><td>扫了三次，隔离区里有三个我。</td><td><button>下载</button></td></tr>
      <tr><td>Gemini 桌宠 v0.9</td><td>卸载以后，她每天准时提醒我重新安装。</td><td><button>下载</button></td></tr></tbody>
    </table><p>站长公告　本站所有软件均经看门狗检测。上次更新于明天。</p>`
  for(const button of page.querySelectorAll('button')) button.onclick=()=>g.toast?.('「已安装在您的记忆里。」')
  return page
}

export function createDialupApp(g){
  const timers=new Set()
  let dialing=false
  function later(fn,ms){
    const timer=setTimeout(()=>{
      timers.delete(timer)
      fn()
    },ms)
    timers.add(timer)
  }
  function clear(){
    for(const timer of timers) clearTimeout(timer)
    timers.clear()
    if(dialing) g.audio?.stopModemHandshake?.()
    dialing=false
    g.setTypingSync?.(false)
  }
  function browse(){
    const root=document.createElement('div')
    root.className='web2003'
    root.innerHTML=`<label class="web-addr">地址(D) <input readonly></label>
      <div class="web-tabs"></div><div class="web-page inset"></div>`
    const address=root.querySelector('.web-addr'),tabs=root.querySelector('.web-tabs')
    const content=root.querySelector('.web-page')
    const room=document.createElement('div')
    room.className='web-chat'
    room.style.height='calc(100% - 12px)'
    room.innerHTML=`<b>2003 网页聊天室（当前在线：<span class="online-count">2</span> 人）</b>
      <div class="chatroom-grid"><div class="chatroom-log inset" aria-live="polite"></div>
      <div class="online-list"><div>Owner_04 (您)</div><div>林间小路 (在线)</div></div></div>
      <div class="chatroom-typing" aria-live="polite"></div>
      <form><input aria-label="聊天内容" maxlength="100" autocomplete="off"><button>发送</button></form>`
    const log=room.querySelector('.chatroom-log'),typing=room.querySelector('.chatroom-typing')
    const input=room.querySelector('input'),send=room.querySelector('button')
    const mentionedTopics=[]
    let turn=0,exposed=false,lastUserText='',lastFallbackIndex=-1
    const pages=[homePage(),softwarePage(g),room]
    function visit(index){
      const local=index===2&&exposed
      address.querySelector('input').value=local?localChat:sites[index][1]
      address.classList.toggle('exposed',local)
      for(const [i,button] of Array.from(tabs.children).entries())
        button.setAttribute('aria-pressed',String(i===index))
      content.replaceChildren(pages[index])
      if(index===2) log.scrollTop=log.scrollHeight
    }
    sites.forEach(([name,url],index)=>{
      const tab=document.createElement('button')
      tab.textContent=name
      tab.title=url
      tab.onclick=()=>visit(index)
      tabs.append(tab)
    })
    function line(name,text){
      const row=document.createElement('div')
      row.textContent=name+'：'+text
      log.append(row)
      log.scrollTop=log.scrollHeight
    }
    line('林间小路','有人吗？刚才好像掉线了……')
    room.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      const message=input.value.trim()
      if(!message||send.disabled||exposed) return
      line('Owner_04',clean(message))
      input.value=''
      send.disabled=true
      turn++
      const answer=generateNetizenReply(message,{turn,mentionedTopics,lastUserText,lastFallbackIndex})
      lastUserText=message
      mentionedTopics.push(answer.topic)
      if(answer.fallbackIndex>=0) lastFallbackIndex=answer.fallbackIndex
      if(turn>=6||answer.isAccusation){
        exposed=true
        g.markChatroomExposed?.()
        input.disabled=true
        room.querySelector('.online-count').textContent='1'
        const online=room.querySelector('.online-list')
        online.replaceChildren()
        online.textContent='Owner_04 (您)'
        visit(2)
        g.adjust?.({corruption:12,madness:10})
        g.logAction?.('拆穿了 56K 假聊天室')
        later(()=>line('Gemini',exposedReply),1200)
        return
      }
      const sync=answer.isCrack
      typing.textContent='对方正在输入……'
      if(sync) g.setTypingSync?.(true)
      later(()=>{
        line('林间小路',answer.reply)
        typing.textContent=''
        if(sync) g.setTypingSync?.(false)
        send.disabled=false
      },900)
    }
    visit(0)
    g.wm.openWindow({id:'web2003',title:'Internet Explorer - 脱机/拨号',width:620,height:440,contentEl:root,onBeforeClose:clear})
  }
  function open(){
    for(const id of ['web2003','dialup']) if(g.wm.isOpen(id)) return g.wm.focusWindow(id)
    const root=document.createElement('div')
    root.className='dialup-box'
    root.innerHTML=`<b>标准 56000 bps 调制解调器</b>
      <p><label>用户名(U)　<input value="Owner_04" readonly></label></p>
      <p><label>电话号码　<input value="16300" readonly></label></p>
      <label><input type="checkbox" checked> <span>记住密码</span></label>
      <p class="dialup-status" aria-live="polite">等待拨号…</p>
      <button class="dial-connect">拨号(D)</button> <button class="dial-cancel">取消</button>`
    const remember=root.querySelector('input[type="checkbox"]')
    remember.onchange=()=>{
      if(remember.checked) return
      remember.checked=true
      root.querySelector('span').textContent='我记住您就好'
    }
    const dial=root.querySelector('.dial-connect'),status=root.querySelector('.dialup-status')
    root.querySelector('.dial-cancel').onclick=()=>g.wm.closeWindow('dialup')
    dial.onclick=()=>{
      if(dial.disabled) return
      dial.disabled=true
      dialing=true
      g.audio?.playModemHandshake?.()
      status.textContent='正在拨号 16300…'
      later(()=>{status.textContent='正在验证用户名和密码…'},900)
      later(()=>{status.textContent='已连接 56.0 Kbps'},2000)
      later(()=>{
        dialing=false
        g.wm.closeWindow('dialup')
        browse()
      },2400)
    }
    g.wm.openWindow({id:'dialup',title:'连接到 16300',width:410,height:275,contentEl:root,onBeforeClose:clear})
  }
  return {open,clear}
}
