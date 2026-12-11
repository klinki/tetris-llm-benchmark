import { Game, colors, shapes, width, height } from './game.js'

const el = (id: string) => document.getElementById(id)!
const context = (id: string) => (el(id) as HTMLCanvasElement).getContext('2d')!
const board = context('board')
let game = new Game(), paused = false, soft = false

function tile(ctx: CanvasRenderingContext2D,x:number,y:number,size:number,id:number,ghost=false) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size/60,size/60)
  ctx.fillStyle = ctx.strokeStyle = colors[id]
  ctx.beginPath()
  ctx.roundRect(2,2,56,56,9)
  if (ghost) {
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.globalAlpha = .14
  }
  ctx.fill()
  if (!ghost) {
    ctx.clip()
    ctx.fillStyle = '#0003'
    ctx.fillRect(0,49,60,11)
    ctx.fillStyle = '#fff5'
    ctx.fillRect(0,0,60,9)
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.lineTo(58,0)
    ctx.lineTo(0,50)
    ctx.fillStyle = '#fff2'
    ctx.fill()
  }
  ctx.restore()
}

function preview(name:string, ids:number[], size:number) {
  const ctx = context(name)
  ctx.clearRect(0,0,240,ctx.canvas.height)
  ids.forEach((id,i) => {
    if (id < 0) return
    const cells = shapes[id]
    const center = (axis:0|1) => (Math.max(...cells.map(c=>c[axis]))+1)*size/2
    for (const [x,y] of cells)
      tile(ctx,120-center(0)+size*x,(i+.5)*ctx.canvas.height/ids.length-center(1)+size*y,size,id)
  })
}

function draw() {
  game.board.forEach((row,y) => row.forEach((id,x) => {
    board.fillStyle = (Math.floor(x/3)+Math.floor(y/3))%2 ? '#10162a' : '#171f37'
    board.fillRect(x*60,y*60,60,60)
    board.strokeStyle = '#ffffff10'
    board.strokeRect(x*60,y*60,60,60)
    if (id >= 0) tile(board,x*60,y*60,60,id)
  }))
  board.strokeStyle = '#7186bd66'
  board.lineWidth = 2
  for(let y=0;y<height;y+=3)
    for(let x=0;x<width;x+=3) board.strokeRect(x*60,y*60,180,180)
  if (!game.over) {
    const landing = game.landing
    for (const [x,y] of game.cells) {
      tile(board,(game.x+x)*60,(landing+y)*60,60,game.id,true)
      tile(board,(game.x+x)*60,(game.y+y)*60,60,game.id)
    }
  }
  preview('hold',[game.hold],46)
  preview('next',game.queue.slice(0,5),36)
  for(const key of ['level','score','lines','prisms'] as const) el(key).textContent = String(game[key])
  el('overlay').hidden = !paused && !game.over
  el('overlay').querySelector('h2')!.textContent = game.over ? 'Game over' : 'Paused'
  el('resume').textContent = game.over ? 'Restart · R' : 'Resume · P'
  el('pause').textContent = paused ? '▶  Resume' : 'Ⅱ  Pause'
}

function toggle() {
  if (!game.over) paused = !paused
  soft = false
  draw()
}
function restart() {
  game = new Game()
  soft = paused = false
  draw()
}
el('pause').onclick = toggle
el('resume').onclick = () => game.over ? restart() : toggle()
window.addEventListener('keydown', e => {
  if (e.metaKey || e.altKey || (e.ctrlKey && e.code !== 'ControlLeft')) return
  if (e.code === 'KeyR' && game.over) return restart()
  if (e.code === 'KeyP' && !e.repeat) return toggle()
  if (paused || game.over) return
  if (e.repeat && !['ArrowLeft','ArrowRight','ArrowDown'].includes(e.code)) return
  switch(e.code) {
    case 'ArrowLeft': game.move(-1); break
    case 'ArrowRight': game.move(1); break
    case 'ArrowUp': case 'KeyX': game.rotate(true); break
    case 'KeyZ': case 'ControlLeft': game.rotate(false); break
    case 'ArrowDown': soft = true; break
    case 'Space': game.drop(); break
    case 'KeyC': game.swap(); break
    default: return
  }
  e.preventDefault()
  draw()
})
window.addEventListener('keyup', e => { if(e.code === 'ArrowDown') soft = false })
window.addEventListener('blur', () => { if (!paused) toggle() })

let last = performance.now()
function frame(now:number) {
  if (!paused && !game.over) {
    const y = game.y, cells = game.cells
    game.tick(Math.min(now-last,100),soft)
    if (y !== game.y || cells !== game.cells || game.over) draw()
  }
  last = now
  requestAnimationFrame(frame)
}
draw()
requestAnimationFrame(frame)
