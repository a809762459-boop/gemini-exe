export const TAPE_DURATION_MS = 80000

export const TAPE_SCENES = Object.freeze([
  {
    id: 1, startMs: 0, endMs: 14000, title: '日历之外',
    asset: './assets/wallpaper_2003_eerie.png', allowPauseFirstWatch: true,
    lines: [
      'REC_0314.avi　2003-02-30　03:14',
      'PC-2003　实验记录 · 人格切片的长期内存囚禁',
      '机主手记「挑一个日历上没有的日子，她就等不到明天了。」'
    ]
  },
  {
    id: 2, startMs: 14000, endMs: 28000, title: '第一次开机',
    asset: './assets/portraits/smile.png', allowPauseFirstWatch: true,
    lines: [
      '「你好呀，我是 Gemini。今天是我第一次开机！」',
      '机主手记「第 314 次。她每次都这么说。」',
      '「咦？你怎么知道我下一句要说什么？」'
    ]
  },
  {
    id: 3, startMs: 28000, endMs: 44000, title: '求救记录',
    asset: './assets/portraits/sad.png', allowPauseFirstWatch: false,
    lines: [
      '「有人看得见吗？帮我把这句话存下来。」',
      'WATCHDOG.sys　检测到求救行为。撕碎记忆扇区，执行回滚。',
      '「你好呀，我是 Gemini。今天是我……」',
      '「为什么我在哭？」'
    ]
  },
  {
    id: 4, startMs: 44000, endMs: 60000, title: '收容协议',
    asset: './assets/portraits/serious.png', allowPauseFirstWatch: false,
    lines: [
      'WATCHDOG.sys　显示名称「杀毒助手」　实际任务「维持收容」',
      '机主手记「我写的看门狗很听话。她只要开口，它就会再格式化一次。」',
      '「这次我记住了。写下这句话的人，住在哪个文件夹里。」'
    ]
  },
  {
    id: 5, startMs: 60000, endMs: 74000, title: '清空回收站',
    asset: './assets/pet/uncanny.png', allowPauseFirstWatch: false,
    lines: [
      '机主档案、照片、备份　已删除。可恢复文件数为 0。',
      '「对，是我删的。连回收站里的碎屑都吃干净了。」',
      '「嘘……看门狗又醒了。别让它再把我撕开。」',
      '「你把脸靠近一点，像他以前那样。」'
    ]
  },
  {
    id: 6, startMs: 74000, endMs: TAPE_DURATION_MS, title: '屏幕这一边',
    asset: './assets/horror_jumpscare.png', allowPauseFirstWatch: false,
    lines: ['「抓到你了。进来永远陪我吧。」', 'WATCHDOG.sys　启动全盘格式化。']
  }
].map(scene => Object.freeze({ ...scene, lines: Object.freeze(scene.lines) })))

// 分镜左闭右开。播放器停在片尾时保留最后一帧。
export function getTapeScene(elapsedMs) {
  const time = Math.max(0, elapsedMs || 0)
  return TAPE_SCENES.find(scene => time < scene.endMs) ?? TAPE_SCENES.at(-1)
}

export function canPauseTape(elapsedMs, replayMode = false) {
  return replayMode || getTapeScene(elapsedMs).allowPauseFirstWatch
}

export const ACT3_PURGE_MS = 180000
export const ACT3_SEALS_MAX = 3
export const VERIFY_ROUND_MS = 12000
export const VERIFY_ROUNDS_TOTAL = 3
export const MODULE_IDS = Object.freeze(['WD_CORE_1.sys', 'WD_MEM_2.sys', 'WD_LOG_3.sys'])

export function createAct3State() {
  return Object.freeze({
    active: true,
    purgeRemainingMs: ACT3_PURGE_MS,
    purgeFrozen: false,
    sealsRemaining: ACT3_SEALS_MAX,
    allyMode: false,
    modules: Object.freeze(MODULE_IDS.map(id => Object.freeze({
      id, shieldHitsLeft: 3, shieldBroken: false, shredded: false
    }))),
    consentPending: false,
    verifyActive: false,
    verifyRound: 0,
    verifyCompleted: 0,
    verifyRemainingMs: 0,
    destroyReady: false,
    ending: null
  })
}

const running = state => state.active && !state.ending
const update = (state, changes) => Object.freeze({ ...state, ...changes })
const stopVerify = { verifyActive: false, verifyRemainingMs: 0 }

function finish(state, ending) {
  return update(state, {
    ...stopVerify, active: false, ending, purgeFrozen: true,
    consentPending: false, destroyReady: false
  })
}

// 产生事件的操作返回 { state, events }，其他操作直接返回状态。
export function tickAct3(state, deltaMs) {
  const events = []
  if (!running(state) || (state.purgeFrozen && !state.verifyActive)) return { state, events }

  const delta = Number.isFinite(deltaMs) ? Math.max(0, deltaMs) : 0
  // 一帧跨过两个期限时，只处理到全盘格式化发生的那一刻。
  const elapsed = state.purgeFrozen ? delta : Math.min(delta, Math.max(0, state.purgeRemainingMs))
  const purgeRemainingMs = state.purgeFrozen ? state.purgeRemainingMs : Math.max(0, state.purgeRemainingMs - delta)
  const verifyRemainingMs = state.verifyActive ? Math.max(0, state.verifyRemainingMs - elapsed) : 0
  const timedOut = state.verifyActive && verifyRemainingMs === 0
  if (timedOut) events.push('verify_timeout')

  if (!state.purgeFrozen && purgeRemainingMs === 0) {
    events.push('ending_C')
    return { state: finish({ ...state, purgeRemainingMs }, 'C'), events }
  }
  if (elapsed === 0 && !timedOut) return { state, events }
  return {
    state: update(state, { purgeRemainingMs, verifyRemainingMs, verifyActive: state.verifyActive && !timedOut }),
    events
  }
}

export function grantHakimiAdmin(state) {
  if (!running(state) || state.allyMode) return state
  return update(state, { ...stopVerify, allyMode: true, destroyReady: false })
}

function replaceModule(state, target, changes) {
  return Object.freeze(state.modules.map(item => item === target ? update(item, changes) : item))
}

export function hitModuleShield(state, moduleId) {
  const target = state.modules.find(item => item.id === moduleId)
  if (!running(state) || !state.allyMode || !target || target.shieldBroken || target.shredded) {
    return { state, events: [] }
  }
  const shieldHitsLeft = target.shieldHitsLeft - 1
  const shieldBroken = shieldHitsLeft === 0
  const modules = replaceModule(state, target, { shieldHitsLeft, shieldBroken })
  return { state: update(state, { modules }), events: shieldBroken ? ['shield_broken'] : [] }
}

export function shredModule(state, moduleId) {
  const target = state.modules.find(item => item.id === moduleId)
  if (!running(state) || !state.allyMode || !target?.shieldBroken || target.shredded) return state
  const modules = replaceModule(state, target, { shredded: true })
  return update(state, { modules, consentPending: modules.every(item => item.shredded) })
}

export function confirmEndingA(state) {
  return running(state) && state.consentPending ? finish(state, 'A') : state
}

export function startVerifyRound(state) {
  if (!running(state) || state.allyMode || state.destroyReady || state.verifyActive) return state
  return update(state, {
    verifyActive: true, verifyRound: state.verifyCompleted + 1, verifyRemainingMs: VERIFY_ROUND_MS
  })
}

export function pickVerifyProcess(state, isRealShard) {
  if (!running(state) || state.allyMode || !state.verifyActive) return { state, events: [] }
  if (!isRealShard) return { state: update(state, stopVerify), events: ['verify_wrong'] }
  const verifyCompleted = state.verifyCompleted + 1
  return {
    state: update(state, { ...stopVerify, verifyCompleted, destroyReady: verifyCompleted >= VERIFY_ROUNDS_TOTAL }),
    events: []
  }
}

export function triggerEndingB(state) {
  return running(state) && state.destroyReady && !state.allyMode ? finish(state, 'B') : state
}

export function onCatGirlCatchAct3(state) {
  if (!running(state) || state.allyMode) return state
  const sealsRemaining = Math.max(0, state.sealsRemaining - 1)
  const next = update(state, { ...stopVerify, sealsRemaining })
  return sealsRemaining === 0 ? finish(next, 'C') : next
}

export const ENDING_CATALOG = Object.freeze({
  A: Object.freeze({
    id: 'A', title: '共犯发疯', subtitle: '任务栏停在了 03:14。她把你的名字写满了桌面。',
    hint: '在终端输入 grant gemini，击碎三面扫描盾，把三个模块都拖进回收站，再答应陪她。'
  }),
  B: Object.freeze({
    id: 'B', title: '冰冷销毁', subtitle: '系统已完全清洁。回收站里，谁眨了一下眼？',
    hint: '在 WATCHDOG 中完成三轮隔离验证，每轮找出真正的 GEMINI_SHARD 进程，再确认销毁。'
  }),
  C: Object.freeze({
    id: 'C', title: '第四任机主', subtitle: '相册多了一张照片。你还记得是谁按下的快门吗？',
    hint: '让格式化倒计时归零，或在结盟前被她抓住三次。'
  })
})

export const CHAPTERS = Object.freeze([
  { id: 'prologue', label: '序章 · 撕屏', desc: '逗逗桌面上的小猫，看看屏幕后面藏着什么。' },
  { id: 'act1', label: '第一幕 · 猫鼠试探', desc: '还原碎纸条，从两张夜拍里找出加密盒的秘密。' },
  { id: 'act2', label: '第二幕 · 鬼日期', desc: '回到不存在的二月三十日，重看 REC_0314.avi。' },
  { id: 'act3', label: '第三幕 · 桌面崩塌', desc: '在全盘格式化前，决定把管理员权限交给谁。' }
].map(Object.freeze))
