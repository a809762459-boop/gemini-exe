import { FORUM_ARCHIVE_PAGES, PAINT_COLOR_REACTIONS, SPOOKY_POPUPS } from './lore-extra.js';

const TOAST_ID = 'hakimi-spooky-toast';
const REPLY_DELAY = 1600;
const DRAG_INTERVAL = 4000;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

const BBS_STYLE = `
  .hk-bbs, .hk-bbs button { font: 12px/1.5 Tahoma, SimSun, "宋体", sans-serif; color: #101010; }
  .hk-bbs { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0;
    background: #ece9d8; overflow: hidden; text-align: left; }
  .hk-bbs .ie-menu { padding: 2px 6px; border-bottom: 2px groove #fff; white-space: pre; }
  .hk-bbs .ie-address, .hk-bbs .ie-status { display: flex; align-items: center; gap: 6px; padding: 3px 5px; }
  .hk-bbs .ie-url { flex: 1; background: white; border: 2px inset #eee; padding: 1px 4px; overflow: hidden;
    white-space: nowrap; text-overflow: ellipsis; }
  .hk-bbs .ie-url::before { content: "e"; color: #0655b0; font: bold italic 16px Arial; margin-right: 6px; }
  .hk-bbs .ie-page { flex: 1; min-height: 0; overflow: auto; padding: 7px; background: white;
    border: 2px inset #eee; user-select: text; overflow-wrap: anywhere; }
  .hk-bbs .ie-heading { background: #315e99; color: #fff; font-weight: bold; padding: 3px 6px; }
  .hk-bbs .ie-threads { border: 1px solid #9bb6d7; margin-bottom: 7px; }
  .hk-bbs button { cursor: pointer; text-align: left; color: #0000cc; background: transparent;
    text-decoration: underline; border: 0; padding: 2px 5px; white-space: normal; }
  .hk-bbs .ie-threads button { display: block; width: 100%; }
  .hk-bbs button[aria-selected="true"] { background: #e0ecf8; color: #551a8b; font-weight: bold; }
  .hk-bbs button:hover { color: #c00; }
  .hk-bbs table { font: inherit; width: 100%; table-layout: fixed; border-collapse: collapse; }
  .hk-bbs th, .hk-bbs td { border: 1px solid #9bb6d7; padding: 4px 6px; vertical-align: top; }
  .hk-bbs th { background: #d4e4f6; text-align: left; color: #123e70; }
  .hk-bbs .ie-author { width: 21%; background: #edf4fc; color: #164a86; font-weight: bold; }
  .hk-bbs .ie-meta { font-size: 11px; color: #526478; border-bottom: 1px dotted #a9bfdb; margin-bottom: 4px; }
  .hk-bbs .ie-post { white-space: pre-wrap; line-height: 1.65; }
  .hk-bbs .ie-damaged { color: #71405c; background: #f6f1f6; }
  .hk-bbs .ie-live td { background: #f1e9fc; color: #50116b; }
  .hk-bbs .ie-status { border-top: 2px groove white; justify-content: space-between; }
  .hk-bbs.ie-noise .ie-page { background: #f2eef8; }
  .hk-bbs.ie-noise::after { content: ""; position: absolute; inset: 0; pointer-events: none;
    background: repeating-linear-gradient(transparent 0 2px, rgba(42,18,70,.055) 2px 3px); }
  .hk-bbs.ie-fringe .ie-damaged, .hk-bbs.ie-fringe .ie-live { text-shadow: 1px 0 #efb1bc, -1px 0 #a8e2eb; }
`;

function postRow(post, stamp, live = false) {
  const row = element('tr', live ? 'ie-live' : post.corrupted ? 'ie-damaged' : '');
  const body = element('td');
  body.append(element('div', 'ie-meta', stamp), element('div', 'ie-post', post.text));
  row.append(element('td', 'ie-author', post.author), body);
  return row;
}

function createReader(getCorruption, getReducedFlash) {
  const root = element('div', 'hk-bbs');
  const address = element('div', 'ie-address');
  const url = element('div', 'ie-url');
  address.append(element('span', '', '地址(D)'), url);
  const page = element('div', 'ie-page');
  const tabs = element('div', 'ie-threads');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', '脱机收藏');
  tabs.setAttribute('aria-orientation', 'vertical');
  const table = element('table');
  table.setAttribute('role', 'tabpanel');
  page.append(element('div', 'ie-heading', '网虫之家 BBS　»　脱机收藏夹　[ 共 3 篇 ]'), tabs, table);
  const status = element('div', 'ie-status');
  status.setAttribute('aria-live', 'polite');
  root.append(element('style', '', BBS_STYLE),
    element('div', 'ie-menu', '文件(F)    编辑(E)    查看(V)    收藏(A)    工具(T)    帮助(H)'),
    address, page, status);

  let current = -1;
  let replyTimer;
  let closed = false;
  const buttons = FORUM_ARCHIVE_PAGES.map((thread, index) => {
    const tab = element('button', '', thread.title);
    tab.type = 'button';
    tab.setAttribute('role', 'tab');
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      const count = buttons.length;
      const next = { ArrowUp: (index + count - 1) % count, ArrowDown: (index + 1) % count,
        Home: 0, End: count - 1 }[event.key];
      if (typeof next !== 'number') return;
      event.preventDefault();
      select(next);
      buttons[next].focus();
    });
    tabs.append(tab);
    return tab;
  });

  function select(index) {
    if (closed || current === index) return;
    clearTimeout(replyTimer);
    current = index;
    const thread = FORUM_ARCHIVE_PAGES[index];
    const noisy = getCorruption?.() >= 45;
    root.className = noisy ? 'hk-bbs ie-noise' + (getReducedFlash?.() ? '' : ' ie-fringe') : 'hk-bbs';
    buttons.forEach((button, i) => {
      button.setAttribute('aria-selected', String(i === index));
      button.tabIndex = i === index ? 0 : -1;
    });
    url.textContent = 'http://bbs.networm.com.cn/dispbbs.asp?id=' + thread.id;
    table.setAttribute('aria-label', thread.title);
    const head = element('thead');
    const heading = element('tr');
    heading.append(element('th', 'ie-author', '作　者'), element('th', '', thread.board + '　｜　' + thread.status));
    head.append(heading);
    const posts = element('tbody');
    thread.posts.forEach((post, i) => {
      posts.append(postRow(post, (i + 1) + ' 楼　发表于 ' + thread.date + ' ' + post.time));
    });
    table.replaceChildren(head, posts);
    page.scrollTop = 0;
    status.replaceChildren(element('span', '', '完成　｜　脱机工作'), element('span', '', '本地缓存'));

    // Keep the reader's place when the cached page acquires an impossible new reply.
    replyTimer = setTimeout(() => {
      const live = postRow({ author: 'Gemini_0314', text: thread.hakimiReply }, '刚刚发表　来自 PC-2003', true);
      posts.append(live);
      const jump = element('button', '', '收到 1 篇新回复 ↓');
      jump.type = 'button';
      jump.addEventListener('click', () => { page.scrollTop = page.scrollHeight; });
      status.replaceChildren(element('span', '', '脱机工作'), jump);
    }, REPLY_DELAY);
  }

  select(0);
  return {
    root,
    close() {
      closed = true;
      clearTimeout(replyTimer);
    },
  };
}

const TOAST_STYLE = `
  #hakimi-spooky-toast { position: fixed; bottom: 42px; right: 12px; z-index: 99999;
    box-sizing: border-box; width: min(338px, calc(100vw - 24px)); padding: 2px; border: 2px outset #eee;
    background: #ece9d8; color: #111; font: 12px/1.55 Tahoma, SimSun, "宋体", sans-serif;
    text-align: center; box-shadow: 2px 2px 0 #0006; pointer-events: none; }
  #hakimi-spooky-toast .caption { padding: 2px 5px; text-align: left; color: white; font-weight: bold;
    background: linear-gradient(to right, #0a246a, #548cc2); }
  #hakimi-spooky-toast .message { display: flex; align-items: center; gap: 12px; text-align: left;
    white-space: pre-line; padding: 12px; }
  #hakimi-spooky-toast .symbol { flex: 0 0 26px; border-radius: 50%; background: #164b9f;
    color: white; font: bold 24px/26px "Times New Roman"; text-align: center; }
  #hakimi-spooky-toast .error { background: #bc1616; }
  #hakimi-spooky-toast .warn { background: #ffcc28; color: #111; }
  #hakimi-spooky-toast button { pointer-events: auto; min-width: 76px; margin: 0 0 8px; background: #ece9d8;
    color: #111; font: inherit; border: 2px outset #fff; padding: 1px 10px; cursor: pointer; }
  #hakimi-spooky-toast button:active { border-style: inset; }
`;

export function createEasterEggs({ wm, audio, pet, chat, getCorruption, getMadness, getReducedFlash }) {
  const seenColors = new Set();
  const drags = [];
  let reader;
  let toast;
  let toastTimer;
  let stopped = false;

  function openOfflineBbs() {
    const open = wm?.openWindow ?? wm?.open ?? wm?.createWindow;
    if (stopped || !open || typeof document === 'undefined') return;
    reader ??= createReader(getCorruption, getReducedFlash);
    const active = reader;
    // Support both a supplied content node and a window manager that renders into a body.
    function mount(body) {
      const host = body?.body ?? body;
      if (host && host !== active.root && !active.root.parentNode) host.append?.(active.root);
      return active.root;
    }
    const win = open.call(wm, {
      id: 'bbs', title: 'Internet Explorer - [脱机工作]', width: 690, height: 520,
      content: active.root, render: mount,
      onClose() {
        active.close();
        if (reader === active) reader = null;
      },
    });
    mount(win?.body ?? win?.content);
    return win;
  }

  function say(line, mood) {
    if (chat?.say) chat.say(line, mood);
    else pet?.say?.(line, mood);
  }

  function onPaintColorUsed(color) {
    if (stopped || typeof color !== 'string') return;
    const key = color.trim().toLowerCase();
    if (!Object.hasOwn(PAINT_COLOR_REACTIONS, key) || seenColors.has(key)) return;
    seenColors.add(key);
    const { line, mood } = PAINT_COLOR_REACTIONS[key];
    say(line, mood);
  }

  function onRapidWindowDrag(winId) {
    if (stopped) return;
    const now = Date.now();
    while (drags.length && now - drags[0] > DRAG_INTERVAL) drags.shift();
    drags.push(now);
    if (drags.length < 4) return;
    drags.length = 0;
    say('别甩窗户啦，头晕……再甩我咬你鼠标了✦', 'pout');
    wm?.shakeWindow?.(winId);
  }

  function dismissToast() {
    clearTimeout(toastTimer);
    toast?.remove();
    toast = null;
  }

  function triggerSpookyToast() {
    if (stopped || typeof document === 'undefined' || !document.body || document.getElementById(TOAST_ID)) return;
    const popup = SPOOKY_POPUPS[Math.floor(Math.random() * SPOOKY_POPUPS.length)];
    const box = element('div');
    box.id = TOAST_ID;
    box.setAttribute('role', 'status');
    const message = element('div', 'message');
    const icon = element('span', 'symbol ' + popup.kind, { error: '×', warn: '!', info: 'i' }[popup.kind]);
    icon.setAttribute('aria-hidden', 'true');
    message.append(icon, element('span', '', popup.text));
    const ok = element('button', '', '确定');
    ok.type = 'button';
    ok.addEventListener('click', () => {
      if (toast === box) dismissToast();
    });
    box.append(element('style', '', TOAST_STYLE), element('div', 'caption', popup.title), message, ok);
    document.body.append(box);
    toast = box;
    toastTimer = setTimeout(dismissToast, 5200);
  }

  function stop() {
    stopped = true;
    reader?.close();
    reader = null;
    drags.length = 0;
    seenColors.clear();
    dismissToast();
  }

  return { openOfflineBbs, onPaintColorUsed, onRapidWindowDrag, triggerSpookyToast, stop };
}
