function neighbors({rows,cols,cells},{r,c}){
  const result=[]
  for(let y=Math.max(0,r-1);y<=Math.min(rows-1,r+1);y++)
    for(let x=Math.max(0,c-1);x<=Math.min(cols-1,c+1);x++)
      if(y!==r||x!==c) result.push(cells[y*cols+x])
  return result
}

function recount(board){
  for(const cell of board.cells) cell.adj=neighbors(board,cell).filter(n=>n.mine).length
}

export function createMineBoard(rows=9,cols=9,mineCount=10,seed=1){
  const cells=Array.from({length:rows*cols},(_,i)=>({
    r:Math.floor(i/cols),c:i%cols,mine:false,adj:0,revealed:false,flagged:false
  }))
  // Shuffle references only, keeping the board in row-major order.
  const pool=cells.slice()
  for(let i=0;i<Math.min(mineCount,cells.length);i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const j=i+Math.floor(seed/2**32*(pool.length-i))
    const chosen=pool[j]
    pool[j]=pool[i]
    chosen.mine=true
  }
  const board={rows,cols,cells}
  recount(board)
  return board
}

export function relocateMine(board,r,c){
  const hit=board.cells[r*board.cols+c]
  if(!hit?.mine||hit.r!==r||hit.c!==c) return
  const target=board.cells.find(cell=>!cell.mine&&!cell.revealed)
  hit.mine=false
  if(target) target.mine=true
  recount(board)
}

function reveal(board,first){
  const queue=[first]
  first.revealed=true
  for(let i=0;i<queue.length;i++){
    if(queue[i].adj) continue
    for(const next of neighbors(board,queue[i])){
      if(next.revealed||next.mine||next.flagged) continue
      next.revealed=true
      queue.push(next)
    }
  }
}

// Two rows of tiny digits, 03 above 14.
const clue=[
  '011101110','010100110','010100010','011101110',
  '000000000',
  '001001010','011001010','001001110','011100010'
]
const digits=value=>String(Math.min(999,Math.max(0,value))).padStart(3,'0')

export function createMinesweeper(g){
  let timer,seed=1
  function clear(){
    clearInterval(timer)
    timer=null
  }
  function say(text){
    if(g.say) g.say(text,'smile')
    else g.chat?.post?.(text,'smile')
  }
  function open(){
    if(g.wm.isOpen('mines')) return g.wm.focusWindow('mines')
    const root=document.createElement('div')
    root.className='mines'
    root.innerHTML=`<div class="mine-top">
      <span class="mine-led" aria-label="剩余雷数"></span>
      <button class="mine-face" title="重新开始"></button>
      <span class="mine-led" aria-label="用时"></span>
    </div><div class="mine-grid"></div>`
    const [counter,clock]=root.querySelectorAll('.mine-led')
    const face=root.querySelector('.mine-face'),grid=root.querySelector('.mine-grid')
    let board,rigCount,locked,won,seconds
    const buttons=Array.from({length:81},(_,i)=>{
      const button=document.createElement('button')
      button.onclick=()=>play(board.cells[i],false)
      button.oncontextmenu=e=>{
        e.preventDefault()
        play(board.cells[i],true)
      }
      grid.append(button)
      return button
    })
    function draw(){
      const left=board.cells.reduce((n,cell)=>n+Number(cell.mine)-Number(cell.flagged),0)
      counter.textContent=locked||won?'000':digits(left)
      clock.textContent=locked?'0314':digits(seconds)
      face.textContent=won?'◉_◉':rigCount?'✦':'☺'
      face.style.fontSize=won?'12px':''
      board.cells.forEach(({r,c,mine,adj,revealed,flagged},i)=>{
        const button=buttons[i]
        const flag=flagged||(won&&mine)
        button.className='mine-cell'+(revealed?' revealed open m'+adj:'')+(flag?' flagged':'')+
          (won&&clue[r][c]==='1'?' clue':'')
        button.dataset.adj=revealed?String(adj):''
        button.textContent=flag?'⚑':revealed&&adj?String(adj):''
        button.title=`第 ${r+1} 行，第 ${c+1} 列 · ${flag?'已标记':revealed?adj+' 颗雷':'未翻开'}`
      })
    }
    function play(cell,flag){
      if(won||cell.revealed||(!flag&&cell.flagged)) return
      if(timer==null&&!locked) timer=setInterval(()=>{clock.textContent=digits(++seconds)},1000)
      if(flag){
        cell.flagged=!cell.flagged
        if(cell.flagged&&!cell.mine){
          locked=true
          // Make an incorrect guess true without disturbing any correct flags.
          const donor=board.cells.find(other=>other.mine&&!other.flagged)
          if(donor){
            donor.mine=false
            cell.mine=true
            recount(board)
          }
        }
      }else{
        if(cell.mine){
          relocateMine(board,cell.r,cell.c)
          if(++rigCount===1){
            g.audio?.playMineSafeShift?.()
            g.logAction?.('在扫雷里差点踩雷，Gemini 把雷挪走了')
            say('「差点吓到您呢！我顺手把那颗雷挪走啦，您继续赢就好 ✦」')
            g.adjust?.({corruption:4})
          }else locked=true
        }
        reveal(board,cell)
      }
      won=board.cells.every(other=>other.mine||other.revealed)
      if(locked||won) clear()
      draw()
      if(won){
        g.logAction?.(`新机主在扫雷里刻意踩雷 ${rigCount} 次。他好像在测试我愿不愿意让他输。`)
        say('「恭喜您，又赢啦！输掉的那几局，我已经替您从记忆里删干净了 ✦」')
      }
    }
    function reset(){
      clear()
      board=createMineBoard(9,9,10,seed++)
      rigCount=seconds=0
      locked=won=false
      draw()
    }
    face.onclick=reset
    reset()
    g.wm.openWindow({id:'mines',title:'扫雷',width:310,height:390,contentEl:root,onBeforeClose:clear})
  }
  return {open,clear}
}
