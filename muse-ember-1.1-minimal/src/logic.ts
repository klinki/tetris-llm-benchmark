export const COLS = 10, ROWS = 20, BUFFER = 4, HEIGHT = ROWS + BUFFER;
export type PieceType = 'I'|'O'|'T'|'S'|'Z'|'J'|'L';
export const PIECES: PieceType[] = ['I','O','T','S','Z','J','L'];
export const COLORS: Record<PieceType,string> = {I:'#00f0f0',O:'#f0f000',T:'#a000f0',S:'#00f000',Z:'#f00000',J:'#0000f0',L:'#f0a000'};

// SRS spawn matrices (y down). Rotation = matrix rotation in bounding box.
const BASE: Record<PieceType,string[]> = {
  I: ['....','IIII','....','....'],
  O: ['....','.OO.','.OO.','....'],
  T: ['...','.TTT','.#..','...'].map(s=>s.replace('#','.T')),
  S: ['...','.SS','SS.','...'],
  Z: ['...','ZZ.','.ZZ','...'],
  J: ['...','JJJ','J..','...'],
  L: ['...','LLL','..L','...'],
};
// Fix T base explicitly
BASE.T = ['...','TTT','.T.','...'];
BASE.S = ['...','.SS','SS.','...'];
BASE.Z = ['...','ZZ.','.ZZ','...'];
BASE.J = ['...','JJJ','J..','...'];
BASE.L = ['...','LLL','..L','...'];

export function rotateMatrix(type: PieceType, rot: number): boolean[][] {
  let m = BASE[type].map(r=>r.split('').map(c=>c!=='.'));
  const n = m.length;
  rot = ((rot%4)+4)%4;
  for(let k=0;k<rot;k++){
    const nm = Array.from({length:n},()=>Array(n).fill(false));
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) nm[x][n-1-y]=m[y][x];
    m=nm;
  }
  return m;
}
export function cellsOf(type:PieceType, rot:number, x:number, y:number): [number,number][] {
  const m=rotateMatrix(type,rot), out:[number,number][]=[];
  for(let dy=0;dy<m.length;dy++) for(let dx=0;dx<m.length;dx++) if(m[dy][dx]) out.push([x+dx,y+dy]);
  return out;
}

// SRS wall kicks, converted to y-down (negate wiki y-up).
type Kick=[number,number][];
const JLSTZ: Record<string,Kick> = {
 '0>1':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
 '1>0':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],
 '1>2':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],
 '2>1':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
 '2>3':[[0,0],[1,0],[1,-1],[0,2],[1,2]],
 '3>2':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
 '3>0':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
 '0>3':[[0,0],[1,0],[1,-1],[0,2],[1,2]],
};
const IK: Record<string,Kick> = {
 '0>1':[[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
 '1>0':[[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
 '1>2':[[0,0],[-1,0],[2,0],[-1,-2],[2,1]],
 '2>1':[[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
 '2>3':[[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
 '3>2':[[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
 '3>0':[[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
 '0>3':[[0,0],[-1,0],[2,0],[-1,-2],[2,1]],
};
export function gravityForLevel(level:number):number{ // seconds per row, Guideline formula
  const t=Math.pow(0.8-(level-1)*0.007, level-1);
  return Math.max(0.01, Math.min(1, t));
}
export interface Active {type:PieceType;rot:number;x:number;y:number}

export class Game {
  board: (PieceType|null)[][] = Array.from({length:HEIGHT},()=>Array(COLS).fill(null));
  active: Active|null = null;
  hold: PieceType|null = null; canHold=true;
  queue: PieceType[] = [];
  score=0; lines=0; level=1; combo=-1; b2b=false; pieces=0;
  over=false; dropAcc=0; lockTimer=0; lockResets=0; softDrop=false;
  lastClear=''; tspin=false;
  constructor(private rng:()=>number=Math.random){ this.refill(); this.spawn(); }
  private refill(){ while(this.queue.length<14){ const bag=[...PIECES]; for(let i=bag.length-1;i>0;i--){const j=Math.floor(this.rng()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]} this.queue.push(...bag);} }
  get next(){ this.refill(); return this.queue.slice(0,5); }
  collides(type:PieceType,rot:number,x:number,y:number){
    for(const [cx,cy] of cellsOf(type,rot,x,y)){
      if(cx<0||cx>=COLS||cy>=HEIGHT) return true;
      if(cy>=0 && this.board[cy][cx]) return true;
    } return false;
  }
  spawn(type?:PieceType){
    this.refill();
    const t = type ?? this.queue.shift()!;
    this.refill();
    // SRS spawn: columns 4-5 (1-indexed 4-5?) guideline spawns in cols 4-5, rows 21-22.
    // In board coords (buffer on top): x such that bounding box starts col3 for 3-wide, col3 for I(4-wide -> cols 4-7 cells?) Guideline: piece occupies cols 4-5 at spawn => for 3-box x=3, I-box x=3, O-box x=3.
    const x=3, y = type==='O'? BUFFER-2 : BUFFER-2; // rows BUFFER-1.. visible top area; bounding box top at BUFFER-2
    // Adjust so lowest spawn row = 21-22 equivalent: cells should be just above/at top of visible field. BUFFER-2 works; for I top row empty so cells at BUFFER-1.
    const a:Active={type:t,rot:0,x,y};
    if(this.collides(t,0,x,y) || this.collides(t,0,x,y-1)){
      // try y-1 already collision check original coordinates; if blocked top-out
      // Check standard spawn; if fails try one lower? Guideline top-out if spawn blocked.
      if(this.collides(t,0,x,y)){ this.over=true; this.active=null; return; }
    }
    this.active=a; this.dropAcc=0; this.lockTimer=0; this.lockResets=0; this.canHold=true; this.tspin=false;
    this.pieces++;
  }
  ghostY():number{
    if(!this.active) return 0; let y=this.active.y;
    while(!this.collides(this.active.type,this.active.rot,this.active.x,y+1)) y++;
    return y;
  }
  move(dx:number):boolean{
    if(!this.active||this.over) return false; const a=this.active;
    if(this.collides(a.type,a.rot,a.x+dx,a.y)) return false;
    a.x+=dx; this.touched(); return true;
  }
  rotate(dir:1|-1):boolean{
    if(!this.active||this.over) return false; const a=this.active;
    if(a.type==='O') return false;
    const from=a.rot, to=((from+dir)%4+4)%4;
    const table = a.type==='I'?IK:JLSTZ;
    const kicks = table[`${from}>${to}`] ?? [[0,0]];
    for(const [kx,ky] of kicks){
      if(!this.collides(a.type,to,a.x+kx,a.y+ky)){
        // T-spin detection: T placed with 3 corners filled (set before rotating flag if last move was rotate handled below)
        a.x+=kx; a.y+=ky; a.rot=to;
        // T-spin if kicks index 4 is special? Proper: check 3 corners now
        if(a.type==='T') this.tspin = this.cornerCount(a)>=3;
        this.touched(); return true;
      }
    } return false;
  }
  private cornerCount(a:Active):number{
    // bounding box of T is 3x3 at a.x,a.y corners
    const corners=[[a.x,a.y],[a.x+2,a.y],[a.x,a.y+2],[a.x+2,a.y+2]];
    let c=0; for(const [x,y] of corners){ if(x<0||x>=COLS||y>=HEIGHT||(y>=0&&this.board[y][x])) c++; } return c;
  }
  private touched(){ // lock delay reset, max 15
    if(this.active && this.isGrounded() && this.lockResets<15){ this.lockTimer=0; this.lockResets++; }
  }
  isGrounded(){ const a=this.active; return !!a && this.collides(a.type,a.rot,a.x,a.y+1); }
  hardDrop():number{
    if(!this.active||this.over) return 0; const gy=this.ghostY(); const dist=gy-this.active.y;
    this.active.y=gy; this.score+=dist*2; this.lock(); return dist;
  }
  holdPiece(){
    if(!this.canHold||this.over) return; const cur=this.active?.type; if(!cur) return;
    this.canHold=false;
    if(this.hold===null){ this.hold=cur; this.spawn(); this.canHold=false; }
    else { const h=this.hold; this.hold=cur; this.spawn(h); this.canHold=false; }
    this.lockTimer=0;
  }
  stepDown():boolean{ // soft drop one cell, score 1
    const a=this.active; if(!a||this.over) return false;
    if(!this.collides(a.type,a.rot,a.x,a.y+1)){ a.y++; this.score+=1; this.dropAcc=0; this.lockTimer=0; return true; }
    return false;
  }
  update(dtMs:number){
    if(this.over||!this.active) return;
    const a=this.active;
    let interval = gravityForLevel(this.level)*1000;
    if(this.softDrop) interval=Math.min(interval, interval/20);
    this.dropAcc+=dtMs;
    while(this.dropAcc>=interval && !this.over){
      this.dropAcc-=interval;
      if(!this.collides(a.type,a.rot,a.x,a.y+1)){ a.y++; if(this.softDrop) this.score+=1; this.lockTimer=0; }
      else break;
    }
    if(this.isGrounded()){
      this.lockTimer+=dtMs;
      if(this.lockTimer>=500) this.lock();
    } else this.lockTimer=0;
  }
  lock(){
    const a=this.active; if(!a) return;
    // T-spin final check if last action rotate set it; also if T grounded with 3 corners and last move was rotate (approx: tspin flag)
    const isTspin = a.type==='T' && this.tspin && this.cornerCount(a)>=3;
    for(const [x,y] of cellsOf(a.type,a.rot,a.x,a.y)){
      if(y<0){ this.over=true; }
      else this.board[y][x]=a.type;
    }
    this.active=null;
    // clear lines
    let cleared=0;
    this.board=this.board.filter(row=>{ if(row.every(c=>c)) {cleared++; return false;} return true; });
    while(this.board.length<HEIGHT) this.board.unshift(Array(COLS).fill(null));
    const base=[0,100,300,500,800][cleared] ?? 0;
    let pts=base*this.level;
    const isTetris = cleared===4;
    if(isTspin && cleared>0) pts = ([0,800,1200,1600][cleared]??1600)*this.level;
    if((isTetris||isTspin) && cleared>0 && this.b2b) pts=Math.floor(pts*1.5);
    if(cleared>0){
      if(isTetris||isTspin&&cleared>0) this.b2b=true;
      else if(cleared>0) this.b2b=false;
      this.combo++; pts+=50*this.combo*this.level;
    } else { this.combo=-1; }
    this.score+=pts;
    this.lines+=cleared; this.level=Math.floor(this.lines/10)+1;
    this.lastClear = isTspin&&cleared>0 ? `T-Spin ${['','Single','Double','Triple'][cleared]}` : cleared===4?'Tetris':cleared?['','Single','Double','Triple'][cleared]:'';
    if(this.over) return;
    this.spawn();
  }
  restart(){ const rng=this.rng; Object.assign(this,new Game(rng)); }
}
