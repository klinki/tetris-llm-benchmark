export const width = 12, height = 21
export const colors = ['#52ebcc','#ff9860','#aa91ff','#ffe078','#56bcff','#ff779e','#b6ef67']
export type Cell = [number, number]
export const shapes = [
  ['###'], ['##','#.'], ['.#.','###','.#.'], ['#.#','###'],
  ['##.','.##','..#'], ['##','##','#.'], ['###','.#.','.#.']
].map(rows => rows.flatMap((row,y) => [...row].flatMap((c,x): Cell[] => c === '#' ? [[x,y]] : [])))

const blank = () => Array<number>(width).fill(-1)
const span = (cells: Cell[], axis: 0|1) => Math.max(...cells.map(c => c[axis])) + 1

export class Game {
  board = Array.from({length: height}, blank)
  queue: number[] = []
  hold = -1
  usedHold = false
  over = false
  score = 0
  lines = 0
  prisms = 0
  id = 0
  cells: Cell[] = []
  x = 0
  y = 0
  private fall = 0
  private grounded = 0
  private resets = 0

  constructor(private random = Math.random) { this.spawn() }
  get level() { return 1 + Math.floor((this.lines + this.prisms) / 8) }

  private spawn(id?: number) {
    if (this.queue.length < 6) {
      const bag = shapes.map((_,i) => i)
      while (bag.length) this.queue.push(...bag.splice(Math.floor(this.random()*bag.length),1))
    }
    this.id = id ?? this.queue.shift()!
    this.cells = shapes[this.id]
    this.x = Math.floor((width - span(this.cells,0))/2)
    this.y = this.fall = this.grounded = this.resets = 0
    this.over = !this.fits(this.x, this.y)
  }

  private fits(x: number, y: number, cells = this.cells) {
    return cells.every(([dx,dy]) => this.board[y+dy]?.[x+dx] === -1)
  }

  get landing() {
    let y = this.y
    while (this.fits(this.x,y+1)) y++
    return y
  }

  private adjust(x: number, y: number, cells: Cell[]) {
    if (this.over || !this.fits(x,y,cells)) return false
    if (!this.fits(this.x,this.y+1) && this.resets < 15) {
      this.grounded = 0
      this.resets++
    }
    this.x = x
    this.y = y
    this.cells = cells
    return true
  }

  move(dx: -1|1) { return this.adjust(this.x+dx,this.y,this.cells) }

  rotate(clockwise: boolean) {
    const w = span(this.cells,0), h = span(this.cells,1)
    const next = this.cells.map(([x,y]): Cell => clockwise ? [h-1-y,x] : [y,w-1-x])
    const offset = Math.trunc((w-h)/2)
    for (const [dx,dy] of [[0,0],[-1,0],[1,0],[0,-1],[-2,0],[2,0],[0,-2]]) {
      if (this.adjust(this.x+offset+dx,Math.max(0,this.y-offset)+dy,next)) return
    }
  }

  swap() {
    if (this.usedHold || this.over) return
    const old = this.hold
    this.hold = this.id
    this.usedHold = true
    this.spawn(old < 0 ? undefined : old)
  }

  drop() {
    if (this.over) return
    const y = this.landing
    this.score += 2*(y-this.y)
    this.y = y
    this.lock()
  }

  tick(ms: number, soft = false) {
    if (this.over) return
    const interval = Math.max(35, 900 * .81 ** (this.level-1)) / (soft ? 20 : 1)
    while (ms > 0) {
      if (!this.fits(this.x,this.y+1)) {
        this.grounded += ms
        if (this.grounded >= 500) this.lock()
        return
      }
      const step = Math.min(ms, Math.max(0,interval-this.fall))
      ms -= step
      this.fall += step
      if (this.fall < interval) return
      this.fall = 0
      this.y++
      if (soft) this.score++
    }
  }

  private lock() {
    for (const [dx,dy] of this.cells) this.board[this.y+dy][this.x+dx] = this.id
    // Score overlapping rows and sectors before removing either.
    const rows = this.board.map(row => row.every(v => v >= 0))
    const count = rows.filter(Boolean).length
    let sectors = 0
    for (let y=0; y<height; y+=3) {
      for (let x=0; x<width; x+=3) {
        const block = this.board.slice(y,y+3)
        if (block.every(row => row.slice(x,x+3).every(v => v >= 0))) {
          sectors++
          for (const row of block) row.fill(-1,x,x+3)
        }
      }
    }
    this.board = [...Array.from({length:count},blank), ...this.board.filter((_,i) => !rows[i])]
    this.score += (100*count*count + 150*sectors + 100*count*sectors)*this.level
    this.lines += count
    this.prisms += sectors
    this.usedHold = false
    this.spawn()
  }
}
