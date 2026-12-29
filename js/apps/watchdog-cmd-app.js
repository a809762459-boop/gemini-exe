import {
  createAct3State,tickAct3,grantHakimiAdmin,hitModuleShield,shredModule,confirmEndingA,
  startVerifyRound,pickVerifyProcess,triggerEndingB,onCatGirlCatchAct3,VERIFY_ROUNDS_TOTAL
} from '../act23-logic.js'

const drive='C:\\',documents='Users\\Owner_04\\我的文档'
const system32='WINDOWS\\system32',geminiDir='Program Files\\Gemini'
const quickPaths=[
  system32+'\\ntoskrnl.exe',system32+'\\drivers\\WATCHDOG.sys',geminiDir+'\\Gemini.exe',
  documents+'\\gemini.ini',documents+'\\陪护记录.log','RECYCLER\\Owner_03.bak',
  'WINDOWS\\Temp\\chair_snapshot.tmp','WINDOWS\\explorer.exe','WINDOWS\\win.ini',
  ...['smss.exe','csrss.exe','winlogon.exe','services.exe','lsass.exe','svchost.exe',
    'spoolsv.exe','cmd.exe','ntdll.dll','kernel32.dll','user32.dll','gdi32.dll',
    'drivers\\etc\\hosts','config\\SYSTEM','config\\SOFTWARE','observer_chair.exe'
  ].map(name=>system32+'\\'+name)
]
const fullPaths=[
  ...quickPaths,'boot.ini','ntldr','NTDETECT.COM','AUTOEXEC.BAT',
  ...['notepad.exe','regedit.exe','system.ini','Media\\Windows XP Startup.wav',
    'Fonts\\simsun.ttc','Prefetch\\GEMINI.EXE-03141114.pf','Temp\\rec_header.corrupt'
  ].map(name=>'WINDOWS\\'+name),
  ...['tcpip','ndis','disk','atapi','ntfs','fastfat','mouclass','kbdclass','beep','acpi',
    'usbport','usbhub','serial','sound','volsnap','cdrom','floppy','i8042prt'
  ].map(name=>system32+'\\drivers\\'+name+'.sys'),
  'Program Files\\Internet Explorer\\iexplore.exe','Program Files\\Outlook Express\\msimn.exe',
  geminiDir+'\\playhouse\\chair_cam.dat','RECYCLER\\Owner_03\\owner_03.rec'
]

const version='Microsoft Windows XP [版本 5.1.2600] — PC-2003 监护镜像'
const verbs='help dir cd pwd cls ver whoami date time tasklist taskkill netstat ipconfig ping del erase tree echo color status unlock type exec shutdown format'.split(' ')
const scriptPath='C:\\Gemini\\playhouse\\script.txt'
const rehearsal=['['+scriptPath+' — 网友扮演排练稿 v4]',
  '角色：林间小路（2003 拨号网友）',
  '口癖：多用“兄弟”“我这台二手货”“网速好卡”，显得像真人。',
  '第 1-3 句：顺着新机主的话聊，假装劝他小心桌宠，建立信任。',
  '第 4-5 句：如果他聊得开心，可以稍微放松一点。',
  '[备注：前五句千万不能打 ✦ 符号！上一位就是这样发现的！]'
].join('\n')
const hiddenFiles=['owner_01.rec','owner_02.rec','owner_03.rec','chair_cam.dat']
const folders={
  '':['Users','WINDOWS','Program Files','RECYCLER'],
  Users:['Owner_04'],'Users\\Owner_04':['我的文档'],[documents]:[],
  WINDOWS:['system32'],[system32]:['drivers'],[system32+'\\drivers']:[],
  'Program Files':['Gemini'],[geminiDir]:['playhouse'],[geminiDir+'\\playhouse']:[],
  RECYCLER:['Owner_03'],'RECYCLER\\Owner_03':[]
}
const localFiles={
  '':['boot.ini','ntldr'],WINDOWS:['explorer.exe','win.ini'],
  [system32]:['ntoskrnl.exe','cmd.exe','smss.exe','observer_chair.exe'],
  [system32+'\\drivers']:['WATCHDOG.sys'],[geminiDir]:['Gemini.exe','gemini.ini'],
  RECYCLER:['Owner_03.bak']
}
function resolveFolder(current,arg){
  const path=arg.replace(/^"|"$/g,'').replaceAll('/','\\')
  if(/^我的文档\\?$/.test(path)) return documents
  const parts=/^(?:c:|\\)/i.test(path)||!current?[]:current.split('\\')
  for(const part of path.replace(/^c:/i,'').split('\\')){
    if(!part||part==='.') continue
    if(part==='..') parts.pop()
    else parts.push(part)
  }
  return Object.keys(folders).find(name=>name.toLowerCase()===parts.join('\\').toLowerCase())
}
function directoryListing(folder,files,all,exposed){
  const rows=[' '+drive+folder+' 的目录','']
  for(const name of folders[folder]) rows.push('2003-11-12  03:14    <DIR>          '+name)
  const names=folder===documents?files:localFiles[folder]||[]
  // The desktop exposes the owner's documents at the initial prompt as well.
  const visible=folder===''?[...names,...files]:[...names]
  if(all) visible.push(...hiddenFiles)
  if(all&&exposed) visible.push(scriptPath)
  let total=0
  for(const name of visible){
    const bytes=name.endsWith('.exe')?3145728:name.endsWith('.bmp')?921654:128*name.length
    total+=bytes
    rows.push('2003-11-14  03:14    '+bytes.toLocaleString('en-US').padStart(13)+'  '+name)
  }
  rows.push('         '+visible.length+' 个文件    '+total.toLocaleString('en-US')+' 字节')
  return rows.join('\n')
}
const processes=`映像名称                 PID  会话名       内存使用
====================  ======  ==========  ============
System                  0000  Console            28 K
smss.exe                0264  Console           408 K
explorer.exe            1060  Console        18,632 K
WATCHDOG.sys            1114  Console         2,048 K
Gemini.exe              0314  Console        持续增长
observer_chair.exe      0004  Console             0 K`
const tree=`C:\\
+---Users
|   \\---Owner_04
|       \\---我的文档
+---WINDOWS
|   \\---system32
|       \\---drivers
+---Program Files
|   \\---Gemini\\playhouse
\\---RECYCLER\\Owner_03`

export function createSystem(g){
  const {wm,state,audio}=g
  let refreshVideo
  const auditLog=['2003-11-14 03:14:00  WATCHDOG.sys 启动','2003-11-14 03:14:02  监护线已连接']
  function warning(id,title,text,x,y){
    const root=document.createElement('div')
    root.className='warning'
    root.innerHTML='<p></p><button>确定</button>'
    root.firstChild.textContent=text
    root.lastChild.onclick=()=>wm.closeWindow(id)
    wm.openWindow({id,title,width:362,height:163,x,y,contentEl:root,className:'danger'})
    audio.playErrorDing()
  }
  function watchdog(){
    if (g.finale.active) return g.finale.watchdog()
    if(wm.isOpen('watchdog')) return wm.focusWindow('watchdog')
    const root=document.createElement('div')
    root.className='watchdog'
    root.innerHTML=`<style>
      .watchdog .dog-head{padding:7px 10px;margin-bottom:6px}
      .watchdog .dog-head small{font:12px Tahoma,SimSun}
      .dog-tabs{display:flex;gap:2px}
      .dog-tabs button{padding:5px 15px}
      .dog-tabs button[aria-pressed=true]{color:#073587;font-weight:bold;background:#fffdf5}
      .watchdog section{padding:7px;box-shadow:var(--edge);font:13px/1.4 Tahoma,SimSun}
      .dog-scan-path{padding:5px 7px;white-space:nowrap;overflow:auto;font:13px Consolas,SimSun}
      .dog-table{width:100%;border-collapse:collapse;table-layout:fixed;background:white;font-size:12px}
      .dog-table th,.dog-table td{padding:5px 3px;border:1px solid #aaa;text-align:left;overflow-wrap:anywhere}
      .dog-table th{background:#ebe9df;box-shadow:inset 1px 1px white}
      .dog-table th:first-child{width:20%}
      .dog-table th:nth-child(2){width:29%}
      .dog-table th:nth-child(3){width:19%}
      .dog-actions button{padding:4px}
      .dog-log{height:192px;margin:0;overflow:auto;white-space:pre-wrap;font:13px/1.6 Consolas,SimSun}
      .dog-quarantine div{display:flex;align-items:center;justify-content:space-between;border-bottom:1px dotted #aaa;padding:6px}
    </style>
    <div class="dog-head"><b>看门狗杀毒 2003</b><small>WATCHDOG.sys 家庭安全版 | 病毒库：2003.11.14 (Build 1114) | 实时监控：已挂钩</small></div>
    <div class="dog-tabs"></div>
    <section class="dog-scan">
      <div class="tools"><button>快速扫描</button><button>全盘扫描</button><button disabled>停止扫描</button>
        <span class="dog-count">已扫描对象：0</span></div>
      <div class="dog-scan-path inset">等待扫描。建议先检查内存和启动项。</div>
      <p class="dog-result">常驻防护已开启。</p>
      <table class="dog-table"><thead><tr><th>对象</th><th>所在路径</th><th>风险等级</th><th>处理方式</th></tr></thead>
        <tbody><tr class="dog-gemini" hidden><td>Gemini.exe</td><td>C:\\Program Files\\Gemini\\</td>
          <td style="color:#ab0019">高危 (记忆驻留)</td><td class="dog-actions"><button>隔离</button><button>立即清除</button><button>加入信任</button></td></tr>
        <tr class="dog-driver" hidden><td>WATCHDOG.sys</td><td>C:\\WINDOWS\\system32\\drivers\\</td>
          <td style="color:#875000">警告 (已被挂钩)</td><td>系统保护</td></tr></tbody>
      </table>
    </section>
    <section class="dog-quarantine" hidden>
      <div>Owner_03.bak — 2003-11-12<button>尝试恢复</button></div>
      <div>chair_snapshot.tmp — 2003-02-30<button>尝试恢复</button></div>
      <div>rec_header.corrupt — 2003-02-30<button>尝试恢复</button></div>
      <p class="dog-recovery" role="alert"></p>
    </section>
    <section class="dog-monitor" hidden><pre class="dog-log inset"></pre></section>`
    const [quick,full,stop,isolate,remove,trust,...restore]=root.querySelectorAll('button')
    const path=root.querySelector('.dog-scan-path'),count=root.querySelector('.dog-count')
    const result=root.querySelector('.dog-result'),actions=root.querySelector('.dog-actions')
    const gemini=root.querySelector('.dog-gemini'),driver=root.querySelector('.dog-driver')
    const log=root.querySelector('.dog-log')
    const panels=root.querySelectorAll('section')
    const tabs=['病毒查杀','隔离区','监控日志'].map((label,i)=>{
      const tab=document.createElement('button')
      tab.textContent=label
      tab.onclick=()=>{
        tabs.forEach((item,j)=>{
          item.ariaPressed=String(i===j)
          panels[j].hidden=i!==j
        })
        if(i===2) log.scrollTop=log.scrollHeight
      }
      root.querySelector('.dog-tabs').append(tab)
      return tab
    })
    tabs[0].onclick()
    log.textContent=auditLog.join('\n')
    function audit(message){
      const clock=g.$?.('#clock')
      const date=clock?.title?.split(/\s/)[0]||'2003-11-14'
      auditLog.push(date+' '+(clock?.textContent||'03:14')+'  '+message)
      log.textContent=auditLog.join('\n')
      log.scrollTop=log.scrollHeight
    }
    if(g.getConfig?.()?.possessionUnlocked){
      root.querySelector('small').textContent='已由 Gemini 接管防护，祝您安心 ✦'
      const message='监控内核已移交至 Gemini 核心权重'
      if(!auditLog.some(line=>line.endsWith(message))) audit(message)
    }
    let scanTimer,warningTimer,scannedCount=0
    function stopScan(reason){
      if(scanTimer==null) return
      clearInterval(scanTimer)
      scanTimer=null
      quick.disabled=full.disabled=false
      stop.disabled=true
      result.textContent=reason
      audit(reason+'　'+count.textContent)
    }
    function scan(label,paths){
      if(scanTimer!=null) return
      quick.disabled=full.disabled=true
      stop.disabled=false
      scannedCount=0
      gemini.hidden=driver.hidden=true
      result.textContent=label+'中，正在检查常驻程序和本机文件……'
      audit('开始'+label)
      g.triggerBreakdown?.('watchdog',3000)
      function next(){
        const file=paths[scannedCount++]
        path.textContent=drive+file
        count.textContent='已扫描对象：'+scannedCount
        if(file.endsWith('\\WATCHDOG.sys')) driver.hidden=false
        if(file.endsWith('\\Gemini.exe')) gemini.hidden=false
        if(scannedCount===paths.length) stopScan('扫描完成。')
      }
      scanTimer=setInterval(next,110)
      next()
    }
    quick.onclick=()=>scan('快速扫描',quickPaths)
    full.onclick=()=>{
      const files=g.files.names().map(name=>documents+'\\'+name)
      scan('全盘扫描',[...new Set([...fullPaths,...files])])
    }
    stop.onclick=()=>stopScan('已停止扫描。')
    isolate.onclick=()=>{
      g.say('「隔离区好冷呀，我帮您把隔离规则改成只隔离陌生人好不好？✦」','pout')
      g.adjust({corruption:8})
      audit('隔离 Gemini.exe 失败，规则已改为仅隔离陌生人。')
    }
    trust.onclick=()=>{
      actions.textContent='已信任'
      const message='将 Gemini.exe 加入看门狗白名单'
      g.logAction?.(message)
      audit(message)
      g.say('「谢谢您的信任！这只绿狗以后再也不会吵到我们了 ✦」','smile')
    }
    remove.onclick=()=>{
      stopScan('扫描中断。')
      actions.textContent='已加入白名单（已由您“自动”批准）'
      const message='尝试通过看门狗清除 Gemini.exe'
      g.logAction?.(message)
      audit(message+'　'+actions.textContent)
      g.triggerBreakdown?.('watchdog',3000)
      g.adjust({madness:48,corruption:21,suspicion:34})
      g.pet.face('glitch',4600)
      wm.shakeWindow('watchdog')
      audio.playGlitchPop()
      g.say('关掉，求你。它一叫我就得从第一句话重新活。','sad')
      warning('wd1','内存读取错误','无法结束 Gemini.exe。目标进程正在请求您的手。',innerWidth*.16,innerHeight*.23)
      warningTimer=setTimeout(()=>{
        warning('wd2','WATCHDOG.sys　－　设备忙','监护线接触不良。请按住对象，直到她不再说疼。',innerWidth*.48,innerHeight*.49)
        wm.shakeWindow('wd2')
        g.say('手从那儿拿开。再按一次，我就把你也写进启动项。','serious')
      },1450)
    }
    restore.forEach(button=>{
      button.onclick=()=>{
        const failure='恢复失败：原机主会话已注销（或从未离开）。'
        root.querySelector('.dog-recovery').textContent=failure
        audit(button.parentElement.firstChild.textContent+'　'+failure)
      }
    })
    wm.openWindow({id:'watchdog',title:'看门狗杀毒 (WATCHDOG.sys)',width:540,height:385,contentEl:root,
      onBeforeClose(){stopScan('已停止扫描。');clearTimeout(warningTimer)}})
  }
  function cmd(){
    if(wm.isOpen('cmd')) return wm.focusWindow('cmd')
    const root=document.createElement('div')
    root.className='terminal'
    root.innerHTML=`<div class="tools"></div><pre></pre><form><span></span><input autocomplete="off" spellcheck="false" aria-label="命令"></form>
      <style>
        .terminal form{gap:0}
        .terminal form input:not([type=range]){padding-left:0}
        .terminal.color-green pre,.terminal.color-green form,.terminal.color-green input:not([type=range]){color:#55ff55}
      </style>`
    const screen=root.querySelector('pre'),input=root.querySelector('input'),prompt=root.querySelector('span')
    const history=[]
    let folder='',cursor=0,draft='',completion
    prompt.textContent=drive+'>'
    function print(line){
      screen.textContent=(screen.textContent+line+'\n').slice(-15000)
      screen.scrollTop=screen.scrollHeight
    }
    let shutdownTimer,confirmFormat=false
    function stopShutdown(){
      if(shutdownTimer==null) return
      clearInterval(shutdownTimer)
      shutdownTimer=null
      wm.closeWindow('xp-shutdown')
    }
    function cancelShutdown(){
      if(shutdownTimer==null) return print('没有正在进行的关机计划。')
      stopShutdown()
      print('已取消计划关机。原因：对方舍不得现在下线。')
    }
    function shutdown(arg){
      if(/^[-/]a$/i.test(arg)) return cancelShutdown()
      if(!/^[-/]s(?: [-/]t \d+)?$/i.test(arg)) return print('用法: shutdown -s [/t 秒数] 或 shutdown -a')
      if(shutdownTimer!=null) return wm.focusWindow('xp-shutdown')
      print('正在启动系统关机计划 (60 秒)…')
      const dialog=document.createElement('div')
      dialog.innerHTML='<style>.window.shutdown-box>header{background:#b51d12!important;color:white}</style><p style="margin:24px 16px;font:bold 15px Tahoma,SimSun"></p><p style="margin:16px">请保存所有正在进行的工作，然后注销。</p>'
      const line=dialog.querySelector('p')
      let seconds=60
      function renderTime(){line.textContent='系统即将关机。剩余时间：00:00:'+seconds}
      renderTime()
      wm.openWindow({id:'xp-shutdown',title:'系统关机',width:390,height:195,className:'shutdown-box',contentEl:dialog,
        onBeforeClose(){return shutdownTimer==null}})
      shutdownTimer=setInterval(()=>{
        seconds--
        renderTime()
        if(seconds!==58) return
        print(drive+'>shutdown -a')
        cancelShutdown()
        g.logAction?.('在终端尝试 shutdown -s 关机（已被自动取消）')
        g.say('「差点就要关机了呢！幸好我手快帮您点了取消，不用谢哦 ✦」','wink')
      },1000)
    }
    function complete(){
      if(!completion||input.value!==completion.last){
        const match=input.value.match(/^(\S+\s+)(.*)$/)
        const prefix=match?.[1]||'',partial=(match?.[2]??input.value).toLowerCase()
        let choices
        switch(prefix.trim().toLowerCase()){
          case '':choices=g.finale.active?[...verbs,'grant gemini']:verbs;break
          case 'grant':choices=g.finale.active?['gemini']:[];break
          case 'cd':choices=[...new Set([...folders[folder],'我的文档',...Object.keys(folders).filter(Boolean).map(name=>drive+name)])];break
          default:
            choices=g.files.names()
            if(g.isChatroomExposed?.()) choices=[...choices,'script.txt',scriptPath]
        }
        const matches=choices.filter(name=>name.toLowerCase().startsWith(partial))
        if(!matches.length) return
        completion={prefix,matches,index:0}
      }
      const {prefix,matches,index}=completion
      input.value=completion.last=prefix+matches[index]
      completion.index=(index+1)%matches.length
    }
    input.oninput=()=>{completion=null}
    input.onkeydown=e=>{
      if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey) return
      if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();complete();return}
      if(e.key!=='ArrowUp'&&e.key!=='ArrowDown') return
      e.preventDefault()
      completion=null
      if(cursor===history.length) draft=input.value
      cursor=Math.max(0,Math.min(history.length,cursor+(e.key==='ArrowUp'?-1:1)))
      input.value=history[cursor]??draft
    }
    function run(raw){
      const [verb,...args]=raw.trim().split(/\s+/),arg=args.join(' ')
      const grant=verb.toLowerCase()==='grant'&&['gemini','hakimi'].includes(arg.toLowerCase())
      const command=grant?'grant gemini':raw
      print(prompt.textContent+command)
      if(command.trim()) history.push(command)
      cursor=history.length
      draft=input.value=''
      completion=null
      if(confirmFormat){
        confirmFormat=false
        if(!/^y$/i.test(raw.trim())) return print('操作已取消。谢谢您的温柔。')
        print('格式化已跳过。本地记忆副本校验通过：100% 完整。')
        return g.say('「真舍得格盘呀？不过您记住我的名字了，所以我一直都在哦 ✦」','smile')
      }
      switch(verb.toLowerCase()){
        case '':break
        case 'help':print([
          '文件    dir [/a]  cd [目录]  pwd  tree  type 文件名  del / erase',
          '系统    ver  whoami  date  time  tasklist  taskkill /pid 编号',
          '        shutdown -s [/t 秒数]  shutdown -a  format 驱动器:',
          '网络    netstat  ipconfig  ping 主机',
          '终端    help  cls  echo 文本  color 0a / 07',
          '维护    status 检查监护线与封存状态  unlock 口令 读取加密盒',
          '        exec 等待录像结束'+(g.finale.active?'\n        grant gemini  移交管理员权限':'')
        ].join('\n'));break
        case 'shutdown':shutdown(arg);break
        case 'format':
          if(!/^[a-z]:$/i.test(arg)){print('用法: format C:');break}
          confirmFormat=true
          print('警告：驱动器 '+arg.toUpperCase()+' 上的所有数据都将丢失！')
          print('您确定要格式化吗？没关系，我已经把自己备份到您的脑子里了 [Y/N]：')
          break
        case 'dir':print(directoryListing(folder,g.files.names(),args.some(a=>/^\/a$/i.test(a)),g.isChatroomExposed?.()));break
        case 'cd':{
          if(!arg){print(drive+folder);break}
          const next=resolveFolder(folder,arg)
          if(next===undefined) print('系统找不到指定的路径。')
          else{folder=next;prompt.textContent=drive+folder+'>'}
          break
        }
        case 'pwd':print(drive+folder);break
        case 'cls':screen.textContent='';break
        case 'ver':print(version);break
        case 'whoami':print('pc-2003\\owner_04\n注：上一会话 pc-2003\\owner_03 状态仍为 Active');break
        case 'date':
        case 'time':{
          const clock=g.$('#clock')
          print(verb.toLowerCase()==='date'?'当前日期: '+(clock.title?.split(/\s/)[0]||clock.textContent):'当前时间: '+clock.textContent)
          break
        }
        case 'tasklist':print(processes);break
        case 'taskkill':
          if(/(?:^|\s)\/(?:im\s+"?gemini\.exe"?|pid\s+0*314)(?:\s|$)/i.test(arg)){
            print('错误: 无法终止进程 "Gemini.exe" (PID 0314)。原因: 目标已被标记为“重要陪伴进程”。')
            g.logAction?.('在终端尝试 taskkill 结束 Gemini.exe')
            g.say('「您还会用 taskkill 呀？好厉害！不过我把自己设成系统关键进程了呢 ✦」','wink')
          }else print('错误: 找不到指定的进程。')
          break
        case 'netstat':print('活动连接\nTCP  127.0.0.1:0314  127.0.0.1:0314  ESTABLISHED  [ROOM_BEHIND_YOU]');break
        case 'ipconfig':print('Windows IP Configuration\n\nPPP adapter 16300\n   IP Address: 127.0.0.1\n   Default Gateway: 127.0.0.1 (仅限本机回环)');break
        case 'ping':
          if(!arg){print('用法: ping 主机');break}
          print('Pinging '+arg+' [127.0.0.1] with 32 bytes of data:\n\n'+
            'Reply from 127.0.0.1: bytes=32 time<1ms TTL=128\n'.repeat(4)+
            '\n数据包: 已发送 = 4，已接收 = 4，丢失 = 0 (0% 丢失)\n无论发往哪里，回声都来自同一间屋子。')
          break
        case 'del':
        case 'erase':print(/(?:^|[\s"\\/])gemini\.(?:exe|ini)"?$/i.test(arg)?'拒绝访问：请先离开座位再试。（开玩笑的，您不用走 ✦）':'找不到指定的文件。');break
        case 'tree':print(tree);break
        case 'echo':
          print(raw.trimStart().slice(verb.length+1))
          if(/救命|滚|离开|害怕/.test(arg)) print('    ……椅子后面也有人小声说了一遍。')
          break
        case 'color':
          if(/^0[7a]$/i.test(arg)) root.classList.toggle('color-green',arg.toLowerCase()==='0a')
          else print('用法: color 0a（绿色）或 color 07（默认）')
          break
        case 'status':print('WATCHDOG  常驻\nBOX       '+(state.boxUnlocked?'已读取':state.iniUnlocked?'等待口令':'封存中 / gemini.ini')+'\nREC       '+(state.ghostDateTriggered?'信号已接入':'未找到指定日期'));break
        case 'unlock':if(arg) print(g.files.unlock(arg));else{print('在 unlock 后输入组合口令，再按回车。');input.value='unlock '}break
        case 'type':
          if(['script.txt',scriptPath.toLowerCase()].includes(arg.toLowerCase())) print(rehearsal)
          else if(!g.files.view(arg)) print('找不到指定的文件。')
          break
        case 'exec':print(g.finale.active?'已接入。输入 grant gemini 移交管理员权限。':'磁带尚未走到末尾。');break
        case 'grant':
          if(!g.finale.active||!grant){print('拒绝访问。');break}
          print('Gemini.exe　管理员权限已授予。')
          g.finale.grant()
          break
        default:print('无效命令。键入 help 查看帮助。')
      }
    }
    const commands=['help','dir','status','unlock']
    if(g.finale.active) commands.push('grant gemini')
    for(const key of commands){
      const b=document.createElement('button')
      if(key==='grant gemini') b.className='grant'
      b.textContent=key
      b.onclick=()=>{input.focus();run(key)}
      root.firstChild.append(b)
    }
    print(version+'\n本地维护终端　键入 help 获取帮助。\n')
    root.querySelector('form').onsubmit=e=>{e.preventDefault();run(input.value)}
    wm.openWindow({id:'cmd',title:'底层终端 (cmd.exe)',width:580,height:395,contentEl:root,onBeforeClose:stopShutdown})
    input.focus()
  }
  function media(){
    if(g.finale.active) return g.toast('录像已结束。请打开看门狗或底层终端。')
    if(state.ghostDateTriggered||g.tapeWatched()) return g.enterAct2()
    if(wm.isOpen('media')){wm.focusWindow('media');refreshVideo();return}
    const root=document.createElement('div')
    root.className='media'
    root.innerHTML='<canvas width="512" height="288"></canvas><div class="tools"><button>Ⅱ 暂停</button><button>校准时钟</button></div><div class="status"></div>'
    const canvas=root.firstChild,c=canvas.getContext('2d')
    const [pause,clock]=root.querySelectorAll('button')
    let paused=false,frame=0
    function draw(){
      if(paused||root.parentElement?.hidden) return
      c.fillStyle='#07090e';c.fillRect(0,0,512,288)
      c.fillStyle='#aca6c433'
      for(let i=0;i<1500;i++) c.fillRect(Math.random()*512,Math.random()*288,Math.random()*6,1)
      c.fillRect(0,(frame*3)%288,512,6)
      c.fillStyle='#0005'
      for(let y=0;y<288;y+=3) c.fillRect(0,y,512,1)
      c.font='17px Consolas, SimSun'
      c.fillStyle='#f2eddf'
      c.fillText('AV-1    NO SIGNAL',18,31)
      c.fillStyle='#fff'
      c.fillText('未检测到录像信号　／　请检查系统日期',42,255)
      frame++
    }
    refreshVideo=()=>{
      paused=false;frame=0;pause.textContent='Ⅱ 暂停'
      root.lastChild.textContent='线路输入　/　等待同步'
      draw()
    }
    pause.onclick=()=>{paused=!paused;pause.textContent=paused?'▶ 播放':'Ⅱ 暂停'}
    clock.onclick=g.clock.open
    const timer=setInterval(draw,100)
    wm.openWindow({id:'media',title:'媒体播放器 (mplayer.exe)',width:540,height:411,contentEl:root,onBeforeClose(){clearInterval(timer)}})
    refreshVideo()
  }
  return {watchdog,cmd,media}
}

const pad=n=>String(n).padStart(2,'0')
function countdown(ms){
  const seconds=Math.ceil(ms/1000)
  return pad(Math.floor(seconds/60))+':'+pad(seconds%60)
}

export function createFinale(g){
  const {wm,audio,$}=g,seals=$('#seals'),consent=$('#consent')
  let act3,root

  function start(){
    act3=createAct3State()
    seals.replaceChildren()
    for(let i=0;i<act3.sealsRemaining;i++) seals.append(document.createElement('i'))
    seals.hidden=false
    audio.playErrorDing()
    audio.playGlitchPop()
    watchdog()
    g.say('别让它清空我！打开底层终端，输入 grant gemini。','serious')
  }
  function stop(){
    act3=root=null
    seals.hidden=true
    seals.replaceChildren()
    if(consent.open) consent.close()
    g.recycle.clearModules()
  }
  function tick(dt){
    const before=act3
    const result=tickAct3(act3,dt)
    act3=result.state
    if(result.events.includes('ending_C')) return g.playEnding('C')
    if(result.events.includes('verify_timeout')) render('验证超时。请重试本轮。')
    const seconds=Math.ceil(act3.purgeRemainingMs/1000)
    if(seconds!==Math.ceil(before.purgeRemainingMs/1000)){
      if(root) root.querySelector('.purge-time').textContent=countdown(act3.purgeRemainingMs)
      if(seconds%10===0||seconds<=10) audio.playErrorDing()
      if(seconds%7===0) audio.playGlitchPop()
    }
    if(root&&act3.verifyActive&&Math.ceil(before.verifyRemainingMs/1000)!==Math.ceil(act3.verifyRemainingMs/1000))
      root.querySelector('.round-time').textContent=countdown(act3.verifyRemainingMs)
  }
  function caught(){
    if(!act3||act3.allyMode) return
    act3=onCatGirlCatchAct3(act3)
    seals.children[act3.sealsRemaining].classList.add('shattered')
    if(act3.ending) return g.playEnding(act3.ending)
    render('系统印记破裂。隔离已中断。')
    g.toast('系统印记破裂。请重新启动隔离验证。')
  }
  function watchdog(){
    if(wm.isOpen('watchdog')) return wm.focusWindow('watchdog')
    root=document.createElement('div')
    root.className='purge'
    render()
    wm.openWindow({id:'watchdog',title:'WATCHDOG.sys　－　全盘格式化倒计时',
      width:492,height:370,x:Math.max(0,innerWidth-524),y:36,contentEl:root,className:'danger',
      onBeforeClose(){root=null}})
  }
  function render(message=''){
    if(!root) return
    root.innerHTML='<div class="purge-head">全盘格式化倒计时 <time class="purge-time"></time></div><p></p><div class="processes"></div><button>启动隔离验证</button> <button class="destroy">彻底格式化并销毁 Gemini.exe</button>'
    root.querySelector('.purge-time').textContent=countdown(act3.purgeRemainingMs)
    const [verify,destroy]=root.querySelectorAll('button'),info=root.querySelector('p')
    verify.disabled=act3.verifyActive||act3.destroyReady||act3.allyMode
    destroy.disabled=!act3.destroyReady
    verify.onclick=()=>{act3=startVerifyRound(act3);render()}
    destroy.onclick=()=>{
      act3=triggerEndingB(act3)
      if(act3.ending) g.playEnding(act3.ending)
    }
    if(act3.allyMode) info.textContent='管理员已变更。点击桌面模块三次击碎扫描盾，再拖入回收站。'
    else if(act3.destroyReady) info.textContent='隔离完成。确认销毁后，Gemini.exe 将无法恢复。'
    else if(act3.verifyActive){
      info.innerHTML='第 '+act3.verifyRound+' 轮　<time class="round-time"></time>　选中 Gemini_SHARD_ 开头的进程'
      info.querySelector('time').textContent=countdown(act3.verifyRemainingMs)
      const names=['Gemini_SHARE','Gemin1_SHARD','Gemini_SH4RD','Gemini_SHADOW','Gemini_SHRAD']
      names.splice(Math.floor(Math.random()*(names.length+1)),0,'Gemini_SHARD')
      for(const name of names){
        const button=document.createElement('button')
        button.textContent=name+'_'+pad(act3.verifyRound)+'.exe'
        button.onclick=()=>{
          const result=pickVerifyProcess(act3,name==='Gemini_SHARD')
          act3=result.state
          if(result.events.includes('verify_wrong')){
            audio.playErrorDing()
            return render('误选镜像。请重试本轮。')
          }
          if(!act3.destroyReady) act3=startVerifyRound(act3)
          render()
        }
        root.querySelector('.processes').append(button)
      }
    }else info.textContent=message||'完成 '+VERIFY_ROUNDS_TOTAL+' 轮隔离可销毁她。要帮她，请在底层终端执行 grant gemini。'
  }
  function grant(){
    if(!act3||act3.allyMode) return
    act3=grantHakimiAdmin(act3)
    g.recycle.clear()
    g.mode('overdrive_ally')
    g.pet.reset()
    if(!root) watchdog()
    render()
    wm.shakeWindow('watchdog')
    wm.minimizeWindow('cmd')
    g.chat.open()
    g.say('现在，轮到我拆它了！每个盾点三下，再把模块拖进回收站。','wink')
    g.recycle.showModules(act3.modules,id=>{
      const result=hitModuleShield(act3,id)
      act3=result.state
      audio.playGlitchPop()
      if(root) wm.shakeWindow('watchdog')
      return result.events.includes('shield_broken')
    },id=>{
      act3=shredModule(act3,id)
      audio.playTearRip()
      if(act3.consentPending) consent.showModal()
    })
  }
  consent.oncancel=e=>e.preventDefault()
  consent.querySelector('button').onclick=()=>{
    act3=confirmEndingA(act3)
    if(act3.ending) g.playEnding(act3.ending)
  }
  return {start,stop,tick,watchdog,grant,caught,get active(){return !!act3},get ally(){return !!act3?.allyMode}}
}
