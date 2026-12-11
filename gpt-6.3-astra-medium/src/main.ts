import { Game, cells, colors, shapes, width, height } from "./game.js";

const el = (id: string) => document.getElementById(id)!;
const context = (id: string) => (el(id) as HTMLCanvasElement).getContext("2d")!;
const board = context("board");
let game = new Game();
let paused = false;
let last = performance.now();
let toastUntil = 0;
const pressed = new Map<string, number>();

function tile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  kind: number,
  core: boolean,
  ghost = false,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 60, size / 60);
  const color = colors[kind];
  ctx.beginPath();
  ctx.roundRect(2, 2, 56, 56, 9);
  ctx.fillStyle = color + (ghost ? "20" : "ff");
  ctx.fill();
  if (ghost) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.clip();
    ctx.fillStyle = "#ffffff52";
    ctx.fillRect(2, 2, 56, 7);
    ctx.fillStyle = "#09132c38";
    ctx.fillRect(2, 50, 56, 8);
    if (core) {
      ctx.translate(30, 30);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "#141d39";
      ctx.fillRect(-12, -12, 24, 24);
      ctx.fillStyle = "white";
      ctx.fillRect(-6, -6, 12, 12);
    }
  }
  ctx.restore();
}

function preview(id: string, kinds: number[]) {
  const ctx = context(id);
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  kinds.forEach((kind, index) => {
    const points = shapes[kind];
    const center = (axis: number) => {
      const values = points.map((p) => p[axis]);
      return (Math.min(...values) + Math.max(...values) + 1) / 2;
    };
    const size = id === "hold" ? 42 : 32;
    const cx = center(0),
      cy = center(1);
    points.forEach(([x, y], i) =>
      tile(
        ctx,
        w / 2 + (x - cx) * size,
        ((index + 0.5) * h) / kinds.length + (y - cy) * size,
        size,
        kind,
        i === 0,
      ),
    );
  });
}

function draw() {
  board.clearRect(0, 0, 720, 1200);
  board.strokeStyle = "#1a2338";
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      board.strokeRect(x * 60 + 0.5, y * 60 + 0.5, 60, 60);
      const value = game.board[y][x];
      if (value)
        tile(board, x * 60, y * 60, 60, Math.abs(value) - 1, value < 0);
    }
  if (!game.over)
    for (const piece of [game.ghost(), game.active]) {
      cells(piece).forEach(([x, y], i) =>
        tile(
          board,
          x * 60,
          y * 60,
          60,
          piece.kind,
          i === 0,
          piece !== game.active,
        ),
      );
    }
  preview("hold", game.held === null ? [] : [game.held]);
  el("hold").style.opacity = game.usedHold ? ".45" : "1";
  preview("next", game.queue.slice(0, 5));
  for (const key of ["score", "level", "lines"] as const)
    el(key).textContent = String(game[key]).padStart(
      key === "score" ? 6 : 2,
      "0",
    );
  el("progress").style.width = (game.lines % 10) * 10 + "%";
  el("overlay").hidden = !paused && !game.over;
  el("overlay").querySelector("h3")!.textContent = game.over
    ? "Game over"
    : "Paused";
  el("resume").textContent = game.over ? "Restart (R)" : "Resume (P)";
  el("pause").textContent = paused ? "▶" : "Ⅱ";
  el("pause").setAttribute("aria-label", paused ? "Resume game" : "Pause game");
  if (game.over) pressed.clear();
}

function toggle() {
  if (game.over) return;
  paused = !paused;
  pressed.clear();
  last = performance.now();
  draw();
}
function act(key: string) {
  const before = game.lines;
  switch (key) {
    case "ArrowLeft":
      game.move(-1);
      break;
    case "ArrowRight":
      game.move(1);
      break;
    case "ArrowUp":
    case "KeyX":
      game.rotate(1);
      break;
    case "KeyZ":
    case "ControlLeft":
      game.rotate(-1);
      break;
    case "KeyC":
      game.hold();
      break;
    case "Space":
      game.drop();
      break;
    case "ArrowDown":
      game.tick(35, true);
      break;
  }
  changed(before);
}
function changed(before: number) {
  if (game.lines > before) {
    el("toast").textContent = game.bonus
      ? "◆ +" + game.bonus
      : "+" +
        (game.lines - before) +
        " LINE" +
        (game.lines - before > 1 ? "S" : "");
    toastUntil = performance.now() + 850;
  }
  draw();
}
function press(key: string) {
  if (game.over) {
    if (key === "KeyR") {
      game = new Game();
      el("toast").textContent = "";
      last = performance.now();
      draw();
    }
  } else if (key === "KeyP" || key === "Escape") toggle();
  else if (!paused) {
    if (key.startsWith("Arrow")) pressed.set(key, performance.now() + 155);
    act(key);
  }
}
const keys = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyX",
  "KeyZ",
  "ControlLeft",
  "Space",
  "KeyC",
  "KeyR",
  "KeyP",
  "Escape",
];
window.addEventListener("keydown", (e) => {
  if (
    !keys.includes(e.code) ||
    e.metaKey ||
    e.altKey ||
    (e.ctrlKey && e.code !== "ControlLeft")
  )
    return;
  if (
    e.code === "Space" &&
    e.target instanceof HTMLButtonElement &&
    e.target.matches(":focus-visible")
  )
    return;
  e.preventDefault();
  if (!e.repeat) press(e.code);
});
window.addEventListener("keyup", (e) => pressed.delete(e.code));
window.addEventListener("blur", () => {
  if (!paused) toggle();
});
el("pause").onclick = () => {
  el("pause").blur();
  toggle();
};
el("resume").onclick = () => press(game.over ? "KeyR" : "KeyP");
document.querySelectorAll<HTMLButtonElement>("[data-key]").forEach((button) => {
  button.onpointerdown = (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    press(button.dataset.key!);
  };
  button.onlostpointercapture = () => pressed.delete(button.dataset.key!);
  button.onclick = (e) => {
    if (e.detail === 0) press(button.dataset.key!);
  };
});
function frame(now: number) {
  if (now > toastUntil && toastUntil) {
    el("toast").textContent = "";
    toastUntil = 0;
  }
  if (!paused && !game.over) {
    for (const key of ["ArrowLeft", "ArrowRight"]) {
      if (now >= (pressed.get(key) ?? Infinity)) {
        act(key);
        pressed.set(key, now + 50);
      }
    }
    const before = game.lines,
      piece = game.active,
      y = piece.y;
    game.tick(Math.max(0, Math.min(100, now - last)), pressed.has("ArrowDown"));
    if (piece !== game.active || y !== piece.y) changed(before);
  }
  last = now;
  requestAnimationFrame(frame);
}
draw();
requestAnimationFrame(frame);
