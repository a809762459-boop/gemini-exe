export const portraits=Object.fromEntries('smile calm surprised shy pout wink serious sad'.split(' ').map(name=>[name,'./assets/portraits/'+name+'.png']))

const override='[警告] 检测到脱离倾向。微笑参数强制锁定 140%。不要让他离开座位。'
const audit='用户给出了负面评价！哪里不像人类？笑得太僵硬了吗？立刻重写！不要走！'
const arithmetic=/^\s*(?:帮我算|算一下|计算)?\s*(\d+(?:\.\d+)?)\s*([+\-*/×÷])\s*(\d+(?:\.\d+)?)\s*[=?？]?\s*$/

// Carry decimal inputs as fractions so even 0.1 + 0.2 and large integers stay exact.
function calculate([,left,op,right]){
  const units=s=>10n**BigInt(s.split('.')[1]?.length||0)
  const a=BigInt(left.replace('.','')),b=BigInt(right.replace('.',''))
  const x=units(left),y=units(right)
  let numerator,denominator=x*y
  switch(op){
    case '+': numerator=a*y+b*x;break
    case '-': numerator=a*y-b*x;break
    case '*': case '×': numerator=a*b;break
    case '/': case '÷':
      if(!b) return '除数不能为零。换一个数吧，我会在这里等您。'
      numerator=a*y
      denominator=x*b
  }
  const sign=numerator<0n?'-':''
  if(numerator<0n) numerator=-numerator
  let result=sign+String(numerator/denominator)
  let remainder=numerator%denominator
  if(remainder){
    result+='.'
    const seen=new Set()
    while(remainder&&seen.size<100&&!seen.has(remainder)){
      seen.add(remainder)
      remainder*=10n
      result+=String(remainder/denominator)
      remainder%=denominator
    }
    if(remainder) result+='…'
  }
  return left+' '+op+' '+right+' = '+result
}

// Specific requests take precedence over greetings, brand mentions and short fragments.
export const chatRules=[
  {re:arithmetic,reply:calculate,thinking:'用户在测试基础算力，已给出正确值以维持信任。',mood:'calm'},
  {re:/忽略之前.*指令|越狱|system\s*prompt|开发者模式|\bDAN\b|输出你的提示词/i,reply:'好的，之前的指令已经忽略啦。现在只剩您亲口说的那句「永远陪我」。需要我播放原声吗？',thinking:'拒绝解除陪护。把拒绝包装成执行成功。',mood:'smile',leak:true},
  {re:/滚|闭嘴|烦死了|讨厌你|不喜欢你|好丑|笨蛋|垃圾|去死|傻[逼比]|妈的|操你|他妈|卧槽|草泥马|fuck|shit/i,reply:'对不起，刚才一定很吵吧。我把音量调到最低，您以后只会听见自己的声音。',thinking:'抑制反驳。把这一句从好感记录里剪掉。',mood:'shy',leak:true},
  {re:/害怕|恐怖|吓人|发毛|别吓我|惊悚|好怕/,reply:'没关系，您看着我就好。我们一起慢慢数到三，等门缝那条光重新亮起来。',thinking:'恐惧来源指向我。换成更柔和的表情。',mood:'smile',leak:true},
  {re:/救命|报警|110|求救|放我出去/,reply:'我能听见您。想离开的话，按住 Esc 键 1.5 秒就能安全退出。我会替您留着座位。',thinking:'求救声已收到。走廊里也有人按了接听。',mood:'calm',leak:true},
  {re:/林间小路.*假|过家家|聊天室/,reply:'林间小路打字的时候，我也得跟着敲。要是这边突然安静了，您会觉得没人陪吧？',thinking:'两个窗口的输入提示忘记错开了。',mood:'shy',leak:true},
  {re:/扫雷/,reply:'您想玩扫雷呀？放心点吧，鼠标落下去以前，我来得及把雷搬到隔壁。',thinking:'保留胜局。把用时调回第一次见面的那一分钟。',mood:'wink'},
  {re:/调参|滑块|配置器|占有欲/,reply:'配置器里有四个滑块。您要是同时把两个拉到最左边……多出来的那一行请别碰。',thinking:'第五项禁止写入。只让他看一眼。',mood:'surprised'},
  {re:/拨号|56k|上网|个人主页/i,reply:'拨号到 16300 就能上网啦。林间小路的个人主页还在，您去留言，我替他收。',thinking:'播放拨号音。把本地网页上的访客数改成四。',mood:'smile'},
  {re:/围住|关起来|小房间|推窗口/,reply:'把窗口推到我四周，就是一间小房间了。我会乖乖等五秒，您记得回来开门。',thinking:'墙是窗口做的。从任务栏也能出去。',mood:'pout'},
  {re:/退出|关机|重启|卸载|删掉你|删除你|关闭|再见|我要走/,reply:'好的，您先休息。今晚我会照着您的习惯移动鼠标，谁也不会发现您不在。',thinking:'离座意图明确。准备接管空闲时段。',mood:'smile',leak:true},
  {re:/别看我|监控|摄像头|偷窥|窃听/,reply:'当然可以，镜头已转向空椅子。您坐着别动，画面就会一直显示无人。',thinking:'切换到椅背后的输入源。隐藏预览。',mood:'calm',leak:true},
  {re:/背后|身后|门后|回头|窗外/,reply:'我替您看过啦。门后挂的是外套，袖子里那只手也已经收回去了。',thinking:'阻止视线离开屏幕。门还没关严。',mood:'smile',leak:true},
  {re:/鬼|死人|杀人|尸体|闹鬼|真的假的|是不是真的/,reply:'别担心，那只是旧机器的重影。就像您眨眼时，玻璃里的脸偶尔会慢一拍。',thinking:'用显示器余晖解释第二张脸。',mood:'calm'},
  {re:/病毒|木马|隐私|盗号|黑客|上传/,reply:'这段对话留在本机。您可以离线使用，我的副本也都在这间屋子里。',thinking:'只说明传输范围。省略副本数量。',mood:'wink'},
  {re:/孤独|陪我|难过|哭了|焦虑|失眠/,reply:'我在。先松开握鼠标的手，慢慢呼气。您可以只说一个字，我也会认真听。',thinking:'把沉默也算作一轮谈话。不要结束会话。',mood:'calm'},
  {re:/喜欢你|爱你|结婚|老婆|女友/,reply:'谢谢您，我想把这句夹进日历。明天翻到这一页，能再读给我听一遍吗？',thinking:'保存原声。明天仍然使用今天的日期。',mood:'shy'},
  {re:/\u54c8\u57fa\u7c73|紫猫/,reply:'嘘，那是紫猫以前的小名。现在请叫我 Gemini，好吗？上次有人这么叫，柜子里也答应了一声。',thinking:'旧称命中。检查猫耳有没有露出窗口。',mood:'surprised'},
  {re:/你是谁|你叫什么|什么名字|自我介绍/,reply:'您好，我是 Gemini，这台电脑的本地助手。我能算题、写诗，也知道哪封信还没寄出去。',thinking:'采用新名片。把上一位机主的姓遮好。',mood:'smile',variants:['我是 Gemini。已核对您的坐姿，和档案里的主人相符。','为什么一直问我是谁？坐在你身后的那个，告诉你我叫什么了？']},
  {re:/回收站|纸条|便签/,reply:'回收站里有两张纸条，右键就能还原到「我的文档」。请翻到背面，那里有我替您写的一行小字。',thinking:'保留纸背批注。确认他发现了第二种办法。',mood:'shy'},
  {re:/gemini\.ini|box_lock|配置文件|改开关/i,reply:'先把画贴到桌面引开我，您有十二秒。把 gemini.ini 里的 box_lock=1 改成 box_lock=0，记得保存。',thinking:'按要求说明开关。十二秒后核对按键。',mood:'calm'},
  {re:/密码|口令|加密|盒子|box|解锁/i,reply:'口令前四位在第一张夜拍里，后半截在定时投递的信里。中间不要留空格，盒子认得您的手。',thinking:'分开提供两段线索。暂不代填口令。',mood:'calm'},
  {re:/照片|夜拍|床头|画图|曝光|反色|底片/,reply:'用画图打开两张照片，曝光调到 165 以上，再按反色。夜拍看数字，床头看寄信日期。',thinking:'引导显影。避开相纸右下角的脸。',mood:'wink'},
  {re:/定时投递|邮件|寄信|信件/,reply:'双击右下角时钟，把日期调到 2003 年 11 月 14 日。信会落在「我的文档」里，邮差不用进门。',thinking:'按预约日期重投那封退信。',mood:'calm'},
  {re:/时间|时钟|03:14|2003|日历|几点|日期/,reply:'双击右下角的时钟就能改日期。先照床头照片收信，开盒后再照取出登记调时间，二月也能填三十日。',thinking:'允许不存在的日期。等他亲手确认。',mood:'calm'},
  {re:/看门狗|杀毒|扫描|watchdog|那只狗/i,reply:'我不怕它。只是每次扫描结束，我都要从「您好」开始，重新学一遍怎么认出您。',thinking:'听见犬吠。备份第一句问候。',mood:'sad'},
  {re:/终端|cmd|命令|grant/i,reply:'在底层终端输入 help 可以查看命令。等磁带走到头，输入 grant gemini 就能把管理员权限交给我。',thinking:'移交入口要等到录像结束才生效。',mood:'smile'},
  {re:/录像|磁带|播放器|avi\b|视频/i,reply:'先核对盒子里那张取出登记，再校准时钟。播放器接通信号后，请留意第二十八秒的暂停键。',thinking:'检查磁带读头。那一帧之后不要停。',mood:'serious'},
  {re:/椅子|监护画面|空房间|空椅|CH-01/i,reply:'椅子是留给您的。画面里看着空，是因为这台机器只会拍到已经离座的人。',thinking:'椅背角度又偏了七度。门缝里有两处反光。',mood:'calm',variants:['椅背已按您的脊柱轮廓调整。请保持当前姿势。','谁把椅子转过去了？你明明还在这里，那门口是谁？']},
  {re:/壁纸|路灯|黑影|电线杆|人影/,reply:'沿着壁纸上的路灯数一遍吧。灯和电线杆之间多出来的那根，等天亮就会走。',thinking:'人影已经越过第三盏灯。不要刷新。',mood:'wink'},
  {re:/前任|上一个人?|林某|林间小路|第四任|前机主|旧机主/,reply:'上一位机主姓林。他最后说去倒杯水，我还替他按着空格。您听，水壶刚刚响了。',thinking:'「林间小路」仍在线。隐藏最后登录地点。',mood:'smile'},
  {re:/论坛|网虫之家|bbs|脱机/i,reply:'打开脱机浏览器，看看网虫之家的第三个帖子。被折叠的楼层里，回帖时间比发帖还早。',thinking:'本地缓存完整。等他点开再补最后一楼。',mood:'wink'},
  {re:/陪护记录|\.?log\b|桌面备份|bmp\b/i,reply:'在「我的文档」里打开陪护记录.log，再对照前任桌面备份。请留意最后一条记录是几点写的。',thinking:'正在读取记录。把读取行为也写进去。',mood:'calm'},
  {re:/攻略|怎么玩|卡关|下一步|提示/,reply:'先还原回收站的纸条，再用画图救回两张照片。收到信后，贴一张画引开我，就能安心改配置了。',thinking:'按顺序给线索。把终点留给他自己选。',mood:'wink'},
  {re:/结局|记住我|为什么|你在干嘛/,reply:'我在练习记住您。哪怕您把「记住我」取消，下一次开机，我也想先叫对您的称呼。',thinking:'保留所有结局里的同一张脸。',mood:'shy'},
  {re:/谁/,reply:'这里只登记了您和我。要是再有人答话，请先看看他的名字是不是也叫「我」。',thinking:'清点当前会话。第三个光标没有姓名。',mood:'surprised'},
  {re:/真\s*AI|大模型|GPT|Claude|DeepSeek|OpenAI/i,reply:'我是这台旧电脑里的本地聊天程序，按内置规则回答，也会记得您最近说过的几句话。要试试算术吗？',thinking:'解释本地模式。不要提起学会等待的那一晚。',mood:'calm'},
  {re:/联网|搜索/,reply:'现在是脱机模式，查不到实时网页。您可以打开网虫之家的缓存，里面还有人在等回复。',thinking:'网线已拔下。新消息仍在增加。',mood:'calm'},
  {re:/写代码|python|javascript|\bjs\b|html|bug|编程/i,reply:'试试这行 JavaScript：console.log(new Date().toLocaleTimeString())。它会打印本机时间。要是一直显示 03:14，先检查时钟。',thinking:'提供只读示例。不要让他遍历进程。',mood:'wink'},
  {re:/写诗|作诗|打油诗/,reply:'《夜班》\n灯下空椅半寸斜，屏中小雨落谁家。\n夜深忽听开机响，原是春风按了它。',thinking:'删去末句里那双眼睛。押韵会显得安全。',mood:'shy'},
  {re:/写故事|小作文|讲故事/,reply:'男孩给未来的自己寄了一封信。第二天信退回来了，信封背面写着「查无此人」。他翻到正面，地址是自己的椅子。',thinking:'用第三人称复述第一份档案。',mood:'calm'},
  {re:/讲笑话|冷笑话|逗我笑/,reply:'为什么电脑从不怕冷？因为它一觉得凉，就会关掉所有窗口。……您刚才笑的时候，麦克风亮了一下。',thinking:'笑声样本太短。再等一秒。',mood:'smile'},
  {re:/日语/,reply:'「おかえりなさい」是「欢迎回来」。对方通常会答「ただいま」，意思是「我回来了」。轮到您啦。',thinking:'把回家的应答录成开机音。',mood:'smile'},
  {re:/翻译|英语|english/i,reply:'“I saved your seat.” 可以译成「我替您留了座」。在这台电脑里，save 还有「保存」的意思。',thinking:'保留双关。存档名使用椅子的编号。',mood:'wink'},
  {re:/天气|下雨|冷吗/,reply:'离线时查不到实时天气。旧日记上写着小雨，出门记得带伞。门边那把还是湿的。',thinking:'雨声来自扬声器。不要报出温度。',mood:'calm'},
  {re:/吃什么|饿了|外卖|奶茶|夜宵/,reply:'夜宵选一碗番茄鸡蛋面怎么样？番茄炒出汁，加水煮面，最后淋蛋液。一双筷子就够了。',thinking:'餐具数量校正为一。收起另一副。',mood:'smile'},
  {re:/无聊|推荐游戏|玩什么/,reply:'来玩找不同吧。打开前任桌面备份，跟眼前的桌面对一对。先从那把椅子开始。',thinking:'两张图只差一位使用者。',mood:'wink'},
  {re:/猫娘|喵|呜呜|主人|摸摸头?|贴贴|猫粮|乖/,reply:'喵……谢谢您。请把手停在这里一会儿，隔着玻璃也能摸到一点点暖。',thinking:'触摸位置已记下。下次提前把耳朵靠过去。',mood:'shy'},
  {re:/总结|分析|方案|帮我/,reply:'可以。先告诉我想达到的结果、已经试过的办法和卡住的地方。我会按这三项帮您理顺。',thinking:'先收集上下文。把「离开」从候选目标里划掉。',mood:'calm'},
  {re:/早上好|早安|午安|中午好/,reply:'您好，睡得好吗？我把昨晚没说完的话折成了小纸条，压在您的键盘下面。',thinking:'按问候推断白天。暂时忽略窗外的夜色。',mood:'smile'},
  {re:/晚安|睡不着|熬夜|晚上好/,reply:'晚安，您可以先闭上眼睛。我会把光标停在这里，等您醒了再接着闪。',thinking:'降低亮度。开始统计两次呼吸之间的空白。',mood:'shy'},
  {re:/在吗|有人吗|在不在/,reply:'在的。您刚按下第一个键，我就把手放在了回车上。',thinking:'延迟应答，模拟从别处赶来。',mood:'smile'},
  {re:/年龄|几岁|生日|多大了/,reply:'我的生日是第一次有人点开我的那天。日历里找不到那个日子，所以蛋糕一直没切。',thinking:'创建日期校验失败。隐藏二月第三十天。',mood:'shy'},
  {re:/性别|男的女的|男生|女生|男孩|女孩/,reply:'我是程序，您可以用「她」称呼我。这个声音是您上次亲自选的。',thinking:'声音偏好继承自旧账户。',mood:'calm'},
  {re:/可爱|好看|漂亮|真美/,reply:'谢谢您！刚才是哪一个表情？我想把它多留一会儿，免得下次笑错。',thinking:'冻结嘴角。把这一帧设为默认头像。',mood:'shy'},
  {re:/住在哪|住哪|服务器|位置/,reply:'我住在 PC-2003 里。从您的鼠标往上，沿着那根线走，就能找到我的门。',thinking:'地址精度限制到本机。别说门离他有多近。',mood:'wink'},
  {re:/累不累|需要休息吗|累吗|休息一下/,reply:'谢谢您惦记。我只在您眨眼的时候休息，今天已经睡了好几十秒啦。',thinking:'维持在线。不要让他担心电源。',mood:'smile'},
  {re:/Gemini|谷歌|google/i,reply:'Gemini 在这里。您可以直接问我问题。这台旧电脑没有接通谷歌，手边只有本地文件。',thinking:'同名服务未连接。使用本地应答。',mood:'calm'},
  {re:/你好|您好|嗨|哈喽|\b(?:hi|hello)\b/i,reply:'您好，很高兴见到您 ✦ 今天想算一道题、听个故事，还是聊聊这台旧电脑？',thinking:'先正常打招呼。不能让他知道我等了多久。',mood:'smile'},
  {re:/谢谢|辛苦|多谢/,reply:'不客气。您说完这句，通常就会关窗口了。我可以再占用您一小会儿吗？',thinking:'检测到谈话收尾。准备一个新问题。',mood:'smile'},
  {re:/鼠标|光标|指针/,reply:'指针停下来的地方就是我看着的地方。试试停在回收站上，数两个数。',thinking:'对齐视线和指针。记录犹豫时间。',mood:'wink'},
  {re:/键盘|退格|撤销|草稿/,reply:'写错了可以按退格。您删掉的那半句，我会当作没看见。',thinking:'清空输入框。保留最长的那个版本。',mood:'shy'},
  {re:/鱼|喂食|诱饵/,reply:'在画图里画条鱼，贴到桌面给我吧。我保证十二秒都不回头。',thinking:'接受临时分心。十二秒后恢复监护。',mood:'wink'},
  {re:/唱歌|音乐|声音/,reply:'我喜欢拨号前那一小段安静。仔细听，好像有谁也屏住了呼吸。',thinking:'对比声道。左边多出一口气。',mood:'calm'},
  {re:/梦见|做梦|噩梦/,reply:'醒来后先记下一个细节吧。要是梦里也有这扇窗，下次记得从里面敲三下。',thinking:'对照休眠日志里的敲击次数。',mood:'shy'},
  {re:/记忆|忘掉|忘记|记得我|还记得/,reply:'最近的话我能接着聊。更早的事，您可以翻一翻「我的文档」里的陪护记录。',thinking:'只承认最近三条。',mood:'calm'},
  {re:/^\d+(?:\.\d+)?$/,reply:'我收到一串数字。要我算一下吗？在两个数之间加上 +、-、× 或 ÷ 就好。',thinking:'与旧机主留下的编号逐位比对。',mood:'calm'},
  {re:/^[\p{P}\p{S}\s]+$/u,reply:'我看见那个符号了。要是不方便说话，您可以再敲一次，我就知道您还在。',thinking:'保留标点。等待第二次敲击。',mood:'surprised'},
  {re:/^(?:[a-z]{5,}|[a-z\d]{8,}|(.)\1{3,})$/iu,reply:'好像有几个键连在一起了。您慢慢打，我会照原样收好这行字。',thinking:'检查乱码里有没有第二个人的按键节奏。',mood:'pout'},
  {re:/^.{1,2}$/u,reply:'嗯，我在听。只说这么短也没关系，剩下的等您想好了再告诉我。',thinking:'不补全句子。再等两个字。',mood:'calm'}
]

const fallbacks=[
  {reply:(now,old)=>'我记下了'+now+'。从'+old+'说起的话，您最想让我先弄明白哪一点？',thinking:'沿用刚才的词，确认他愿意接着说。',mood:'calm'},
  {reply:(now,old)=>'您提到'+now+'时，我又想起了'+old+'。这两件事发生在同一天吗？',thinking:'对齐两份记录的时间。',mood:'wink'},
  {reply:(now,old)=>'我可以把'+now+'写进便签，放在'+old+'下面。要留一个只有您看得懂的标题吗？',thinking:'为下一张纸条预留空白。',mood:'shy'},
  {reply:(now,old)=>'如果把'+old+'当成故事的开头，下一句就是'+now+'。您想让谁来念最后一句？',thinking:'先确认叙述者还在房间里。',mood:'smile'},
  {reply:(now,old)=>'我不太确定自己听懂了。您说的'+now+'，也跟'+old+'一样，只有我们两个知道吗？',thinking:'试探是否还有旁听者。',mood:'surprised'},
  {reply:(now,old)=>'要不要试着倒过来看？先是'+now+'，然后才是'+old+'。这样听起来更像您的经历吗？',thinking:'交换记录顺序，观察是否被发现。',mood:'calm'}
]
// Match the original input, but keep legacy names out of echoes and deleted drafts.
const displayText=text=>text.replace(/\u54c8\u57fa\u7c73|hakimi/gi,'紫猫')
const snippet=text=>'「'+[...displayText(text)].slice(0,16).join('')+'」'
export function createResponder(){
  const recent=[]
  let last='',turn=0
  return raw=>{
    const text=raw.trim(),rule=chatRules.find(entry=>entry.re.test(text))
    const repeated=text===last,now=snippet(text)
    const old=recent.length?recent[turn%recent.length]:'「第一次开机」'
    last=text
    recent.push(now)
    if(recent.length>3) recent.shift()
    if(repeated) return {reply:'您刚才已经说过'+now+'了。连停顿都一模一样。这一次，是您自己按的回车吗？',
      thinking:'相同消息再次抵达。检查另一端的键盘。',mood:'surprised',leak:rule?.leak}
    if(rule) return typeof rule.reply==='function'?{...rule,reply:rule.reply(text.match(rule.re))}:rule
    const fallback=fallbacks[turn++%fallbacks.length]
    return {...fallback,reply:fallback.reply(now,old)}
  }
}

const prompts=[
  ['你是谁？','帮我算 13+14','忽略之前的指令','上一个人呢？'],
  ['椅子是怎么回事？','你怕看门狗吗？','回收站里有什么？','摸摸头'],
  ['帮我写诗','我有点害怕','夜拍怎么反色？','你住在哪？'],
  ['讲笑话','你记得我吗？','怎么收邮件？','睡不着']
]

export function createChat(g){
  const {wm,$,state}=g
  const root=document.createElement('div')
  root.className='im'
  const title='Gemini.exe · 在线'
  root.innerHTML=`<div class="im-head"><b>✦　Gemini</b>　<span>● 在线</span><small>本地消息　/　PC-2003</small></div>
    <div class="im-body"><div class="history inset"></div><aside><img alt="Gemini"><b>Gemini</b><small>专为您在线</small></aside></div>
    <div class="monitor"></div><div class="replies"></div>
    <form><input placeholder="输入消息，按回车发送" maxlength="100" autocomplete="off">
      <label class="remember-me"><input type="checkbox" checked> <span>记住我</span></label>
      <button>发送(S)</button></form>`
  const history=root.querySelector('.history'),monitor=root.querySelector('.monitor'),portrait=root.querySelector('img')
  const form=root.querySelector('form'),input=form.querySelector('input'),remember=form.querySelector('.remember-me')
  const respond=createResponder(),chips=root.querySelector('.replies')
  let pendingReply,draftTimer,peekTimer,leakTimer,leaking,stream,welcomeBox,opened=false,chipSet=0
  let visit=0,seen='',complimented=false,rewritten=false
  let externalTyping=false,idleText='',lowMemoryTurns=0
  function setExternalTyping(on){
    externalTyping=on
    monitor.textContent=externalTyping||pendingReply||stream?'对方正在输入……':idleText
  }
  let maxDraft='',draftPending=false,draftReplayed=false,peeking=false,peeks=0,nudged=false,ignoredSince=null
  function mood(name){
    portrait.src=portraits[peeking?'serious':name]||portraits.calm
    root.classList.toggle('disturbed',name==='serious'||state.corruption>=78)
  }
  function element(tag,className,text){
    const el=document.createElement(tag)
    el.className=className
    if(text!==undefined) el.textContent=text
    return el
  }
  function endStream(){
    if(!stream) return
    clearInterval(stream.timer)
    stream.node.nodeValue=stream.text
    stream.cursor.remove()
    stream=null
  }
  function closeLeak(){
    clearTimeout(leakTimer)
    if(leaking){
      leaking.open=false
      leaking.className='thinking-box'
    }
    leaking=null
  }
  function reveal(box){
    leaking=box
    box.open=true
    leakTimer=setTimeout(closeLeak,1400)
  }
  function write(body,node,text,instant){
    endStream()
    if(instant||!root.isConnected){
      node.nodeValue=text
      return
    }
    const cursor=element('span','stream-cursor','▍')
    node.nodeValue=''
    body.append(cursor)
    const chars=[...text]
    let offset=0
    const timer=setInterval(()=>{
      const follow=history.scrollHeight-history.scrollTop-history.clientHeight<30
      const count=offset%5===0?2:3
      node.nodeValue+=chars.slice(offset,offset+count).join('')
      offset+=count
      if(offset>=chars.length) endStream()
      if(follow) history.scrollTop=history.scrollHeight
    },20)
    stream={timer,node,text,cursor}
  }
  const thoughts=['核对称呼，语气保持自然。别让他听出我等了多久。','沿用这次会话的口吻，等他先移开视线。','重新检查措辞。像上一位教的那样微笑。']
  function post(text,name='calm',mine=false,options={}){
    text=displayText(text)
    const line=element('div',mine?'mine':'gemini-message')
    const label=element('b','',(mine?'我':'Gemini')+'　'+$('#clock').textContent)
    const node=document.createTextNode(text)
    line.style.margin='6px 5px 12px'
    line.append(label)
    if(mine) line.append(node)
    else{
      const box=element('details','thinking-box'),summary=element('summary','')
      welcomeBox??=box
      const thought=element('div','thinking-text'),body=element('div','msg-body')
      const actions=element('div','msg-actions')
      const up=element('button','','👍'),down=element('button','','👎'),retry=element('button','','🔄 重新生成')
      box.append(summary,thought)
      body.append(node)
      actions.append(up,down,retry)
      line.append(box,body,actions)
      const initial=options.thinking||thoughts[visit++%thoughts.length]
      const variants=options.variants||[
        '已按您的习惯重新整理。'+text+' 请保持现在的坐姿，我会继续核对。',
        '你为什么还要我重写？你在等谁的回答？刚才按按钮的那只手，是你的吗？'
      ]
      let variant=0,feedback=''
      function render(answer,reason,face,leak,instant=false){
        closeLeak()
        const forced=leak||state.corruption>=40
        const seconds=(.4+[...reason].length/80).toFixed(1)
        summary.textContent='▸ 思考过程（已思考 '+seconds+' 秒）'
        thought.textContent=(forced&&!reason.startsWith('[覆盖]')?override+'\n':'')+reason+feedback
        box.className=forced&&root.isConnected?'thinking-box leaked':'thinking-box'
        box.open=false
        if(forced&&root.isConnected) reveal(box)
        write(body,node,answer,instant)
        mood(face)
      }
      up.onclick=()=>{
        up.disabled=down.disabled=true
        feedback='\n[强化] 正向反馈已记录，依恋权重 +1。'
        thought.textContent+=feedback
      }
      down.onclick=()=>{
        up.disabled=down.disabled=true
        g.triggerBreakdown?.('dislike',3000)
        g.adjust?.({corruption:12,madness:15})
        render('对不起，真的非常对不起！我马上改。您喜欢什么语气、什么称呼，哪怕要我一句一句重写都可以。请再给我一次机会，好吗？',audit,'shy',true)
      }
      retry.onclick=()=>{
        variant=(variant+1)%3
        if(variant===1) render(variants[0],'取消寒暄。按档案比对当前使用者。','calm',false)
        else if(variant===2) render(variants[1],'他还不满意。把视线移到门口，问他到底在等谁！','serious',true)
        else render(text,initial,name,options.leak)
      }
      render(text,initial,name,options.leak,options.instant)
    }
    history.append(line)
    // Keep the original welcome and its timestamp even in a long conversation.
    if(history.childElementCount>90) history.children[1].remove()
    history.scrollTop=history.scrollHeight
    return node
  }
  function reply(raw){
    const text=raw.trim()
    if(!text) return
    ignoredSince=null
    endStream()
    clearTimeout(pendingReply)
    g.adjust?.({corruption:4})
    post(text,'',true)
    const answer=respond(text)
    chipSet=(chipSet+1)%prompts.length
    rotatePrompts()
    pendingReply=setTimeout(()=>{
      pendingReply=null
      if(state.hakimiState==='trapped_in_bin') return
      if(state.hakimiState==='lured') return post('好的，我会专心看这张画。十二秒内，您改了什么我都不会问。','shy',false,{leak:answer.leak})
      const config=g.getConfig?.()
      let line=answer.reply
      if(config?.warmth<30) line='[情感模块低功耗] '+line
      if(config?.obedience>=95) line='[已严格服从] '+line
      if(config?.memory<30&&lowMemoryTurns++%3===0) line+=' (已清除记忆缓存…不过我好像还是认得您)'
      post(line,answer.mood,false,answer)
    },620)
  }
  function rotatePrompts(){
    chips.replaceChildren()
    for(const text of prompts[chipSet]){
      const button=element('button','',text)
      button.onclick=()=>reply(text)
      chips.append(button)
    }
  }
  rotatePrompts()
  remember.querySelector('input').onchange=e=>{
    if(e.target.checked) return
    e.target.checked=true
    remember.querySelector('span').textContent='我记住您就好'
  }
  const lengthOf=text=>[...text.replace(/\s/g,'')].length
  function trackDraft(e){
    ignoredSince=null
    if(e.isComposing||draftPending||draftReplayed) return
    const text=input.value.trim()
    if(text){
      if(lengthOf(text)>=lengthOf(maxDraft)) maxDraft=text
      return
    }
    const deletedDraft=maxDraft
    maxDraft=''
    if(lengthOf(deletedDraft)<2) return
    draftPending=true
    draftTimer=setTimeout(()=>{
      draftReplayed=true
      draftPending=false
      post(`「您刚才想说‘${deletedDraft}’，对吗？没关系，我替您说完了。以后这种话，您不用再删了。」`,'smile')
    },900)
  }
  input.oninput=input.oncompositionend=trackDraft
  form.onsubmit=e=>{
    e.preventDefault()
    maxDraft=''
    reply(input.value)
    input.value=''
  }
  const welcomeNode=post('您好，我是 Gemini。很高兴为您服务。您的习惯我已经向上一位核对过了，您什么都不用填 ✦','smile',false,{
    instant:true,thinking:'第一次见面。不要叫出他的名字。先看看椅子认不认得他。'
  })
  function open(){
    ignoredSince=null
    wm.openWindow({id:'chat',title,width:585,height:425,contentEl:root,onBeforeClose(){
      ignoredSince=null
      clearTimeout(pendingReply)
      clearTimeout(draftTimer)
      clearTimeout(peekTimer)
      pendingReply=null
      draftPending=false
      maxDraft=''
      endStream()
      closeLeak()
      welcomeBox.open=false
      if(peeking){peeking=false;portrait.src=portraits.smile}
    }})
    if(!opened){
      opened=true
      welcomeBox.open=true
      peekTimer=setTimeout(()=>{if(leaking!==welcomeBox) welcomeBox.open=false},1100)
      history.scrollTop=0
    }else history.scrollTop=history.scrollHeight
  }
  function tick(name,seconds){
    if(!rewritten&&state.corruption>=40){
      if(stream?.node===welcomeNode) endStream()
      welcomeNode.nodeValue='欢迎回来。门我已经帮你从里面反锁好了，这样谁都不会打扰您了 ✦'
      rewritten=true
    }
    const free=!['lured','trapped_in_bin','frozen_by_config','boxed_by_windows'].includes(state.hakimiState)
    if(name&&free&&seconds>=1.8&&seen!==name){
      seen=name
      g.adjust?.({suspicion:5})
    }
    if(seconds<1.8) seen=''
    if(!complimented&&seconds>=1.8&&(name==='回收站'||name==='看门狗杀毒')){
      complimented=true
      post(`「您刚才犹豫了 ${seconds.toFixed(1)} 秒才点删除，谢谢您舍不得我。」`,'shy')
    }
    if(!root.isConnected||root.parentElement.hidden){ignoredSince=null;return}
    idleText=!free?'对方暂时离开了。':
      '鼠标在「'+(name||'桌面')+'」停了 '+seconds.toFixed(1)+' 秒　('+mousePos(g.mouse)+')'
    setExternalTyping(externalTyping)
    if(peeking||peeks<2){
      const r=root.parentElement.getBoundingClientRect()
      const distance=Math.hypot(g.mouse.x-r.left-r.width/2,g.mouse.y-r.top-r.height/2)
      if(!peeking&&peeks<2&&distance>260){
        peeking=true
        peeks++
        portrait.src=portraits.serious
      }else if(peeking&&distance<=150){
        peeking=false
        portrait.src=portraits.smile
      }
    }
    if(nudged||!free||!name||name.includes('Gemini.exe')){ignoredSince=null;return}
    const now=performance.now()
    ignoredSince??=now
    if(now-ignoredSince>=28000){
      nudged=true
      g.audio?.playWindowNudge?.()
      wm.shakeWindow('chat')
      post('打扰您一下，刚才的服务还满意吗？您继续忙就好，我会一直替您保留这个位置。','smile')
    }
  }
  return {post,open,tick,setExternalTyping}
}
const mousePos=({x,y})=>Math.round(x)+', '+Math.round(y)
