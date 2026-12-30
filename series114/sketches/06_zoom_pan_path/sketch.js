// ============================================
// 06 いちばん楽な移動 ─ 遠くの部屋へ画面を動かすとき、横にすべると景色が流れすぎる。一度引いて、動きながら寄ると楽。
// 見た目の動きの長さ：ds² = (ρ²·du² + dw² ÷ ρ²) ÷ w²　（u = 横の位置、w = 見えている幅、ρ = 引き具合の好み）
// この長さがいちばん短い道は、式で書ける（ファンワイクとヌイの考え方）。位置と幅の図では、だ円の一部になる。
// 1〜3 動かし方　← → 引き具合 ρ　↑↓ 遠さ　N 行き先の幅　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const WAY06 = ['横にすべる', '引いて → 動いて → 寄る', 'いちばん楽な道'];
const TIME06 = 6;                        // ★ 移動にかける秒（どの動かし方も同じ）
let way06 = 2, rho06 = 1.4, far06 = 40, wide06 = 0, clock06 = 0, tm06 = 0, path06 = null;
const W06 = [[2.4, 2.4], [2.4, 7], [7, 2.4]];   // はじめとおわりの、見えている幅（部屋の数）

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { way06 = 2; rho06 = 1.4; far06 = 40; wide06 = 0; clock06 = 0; tm06 = 0; plan06(); }
function plan06() { path06 = [0, 1, 2].map((k) => route06(k, ...W06[wide06], far06, rho06)); }

// ---- 3 つの道：{ len: 見た目の長さ, at(s): [u, w] }
function route06(way, w0, w1, d, rho) {
  if (way === 2) return zoomPath(w0, w1, d, rho);
  let top = way === 0 ? Math.max(w0, w1) : Math.max(w0, w1) + d, legs = [[Math.log(top / w0) / rho, (t) => [0, w0 * Math.exp(rho * t)]], [(rho * d) / top, (t) => [(t * top) / rho, top]], [Math.log(top / w1) / rho, (t) => [d, top * Math.exp(-rho * t)]]];   // 引く → 横に動く → 寄る（1 は、引かない）
  return { len: sumOf(legs.map((l) => l[0])), at: (s) => { for (let i = 0; i < 3; i++) { if (s <= legs[i][0] || i === 2) return legs[i][1](clampv(s, 0, legs[i][0])); s -= legs[i][0]; } } };
}
function measure06(pts, rho) {           // 折れ線の道の、見た目の長さ（細かく足し算）
  let s = 0; for (let i = 1; i < pts.length; i++) { let du = pts[i][0] - pts[i - 1][0], dw = pts[i][1] - pts[i - 1][1], w = Math.sqrt(pts[i][1] * pts[i - 1][1]); s += Math.sqrt(rho * rho * du * du + (dw * dw) / (rho * rho)) / w; } return s;
}
function sample06(p, n) { return rangeN(n + 1).map((i) => p.at((p.len * i) / n)); }

function draw() {
  let dt = frameSec(); tm06 += dt; if (tm06 > TIME06 + 1.6) { tm06 = 0; if (autoOn) { clock06++; way06 = [2, 0, 1][clock06 % 3]; } } let p = path06[way06], u = clampv((tm06 - 0.8) / TIME06, 0, 1), e = p.at(p.len * u), f = p.at(p.len * clampv(u + 0.004, 0, 1)), run = u > 0 && u < 1 ? Math.abs(f[0] - e[0]) / e[1] / (0.004 * TIME06) : 0;
  yoruBg(); hudTitle('いちばん楽な移動', '1〜3 動かし方　← → 引き具合 ρ　↑↓ 遠さ　N 行き先の幅　A 自動　R はじめから　S 画像を保存'); drawChips(WAY06, way06, 30, 84);
  let x = 30, y = 124, w = width - 60, h = height * 0.42; noStroke(); fill(10, 15, 30); rect(x, y, w, h, 8); clipBox(x, y, w, h, 8, () => { rooms06(x, y, w, h, e, run); noStroke(); fill(10, 15, 30, 190); rect(x, y + h - 36, w, 36); }); if (run > 1.4) { noStroke(); fill(10, 15, 30, 215); rect(x + w / 2 - 170, y + h / 2 - 24, 340, 42, 21); say('速すぎて、どこにいるかわからない', x + w / 2, y + h / 2 + 3, HOSHI, 17, CENTER); } say('時間 ' + fmtN(clampv(tm06 - 0.8, 0, TIME06), 1) + ' / ' + TIME06 + ' 秒　　見えている幅 ' + fmtN(e[1], 1) + ' 部屋　　景色の流れ 1 秒に画面 ' + fmtN(run, 1) + ' 枚分', x + 14, y + h - 14, HOSHI, 14);
  // ---- 左下：位置と幅の図
  let yy = y + h + 18, hh = height - yy - 40, gw = w * 0.6; sheet(x, yy, gw, hh, '位置 u と、見えている幅 w'); let top = (far06 + 8) * 1.08, g = { x: x + 52, y: yy + 50, w: gw - 76, h: hh - 96, x0: 0, x1: far06, y0: 0, y1: top }; plotAxes(g, '横の位置（部屋）', '', [0, far06 / 2, far06], [0, 20, 40, 60].filter((v) => v < top));
  [0, 1, 2].forEach((k) => { let q = sample06(path06[k], 160); stroke(...[AIZOME, LEAF, ENJI][k], k === way06 ? 255 : 110); strokeWeight(k === way06 ? 5 : 2); polyline(q.map((a) => [gX(g, a[0]), gY(g, a[1])])); }); noStroke(); fill(...INK); ellipse(gX(g, e[0]), gY(g, e[1]), 14, 14);
  // ---- 右下：見た目の長さ
  let sx = x + gw + 20, sw = w - gw - 20; sheet(sx, yy, sw, hh, '見た目の動きの長さ（短いほど楽）'); let mx = Math.max(...path06.map((q) => q.len)); path06.forEach((q, k) => { let Y = yy + 52 + k * 40; say((k + 1) + ' ' + WAY06[k], sx + 16, Y, k === way06 ? ENJI : INK, 14); hbar(sx + 16, Y + 8, sw - 90, 12, q.len / mx, [AIZOME, LEAF, ENJI][k]); say(fmtN(q.len, 1), sx + sw - 16, Y + 19, INK, 15, RIGHT); });
  say('ρ = ' + fmtN(rho06, 1) + '　遠さ ' + far06 + ' 部屋　幅 ' + W06[wide06].join(' → '), sx + 16, yy + 186, INK, 14); sayBox('ρ が大きいほど、横の動きがつらいと考えて、よく引く。近い所へは、ほとんど引かずに動く。ちょうどよい ρ は、人や画面で変わる。', sx + 16, yy + 210, sw - 32, DIMC, 13);
  say('速すぎる景色は、横の線に変えて見せています', 30, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function rooms06(x, y, w, h, e, run) {   // 部屋が並ぶ世界。1 部屋 = 幅 1、高さ 0.8
  let k = w / e[1], cx = x + w / 2, cy = y + h * 0.5, i0 = Math.floor(e[0] - e[1] / 2) - 1, i1 = Math.ceil(e[0] + e[1] / 2) + 1, jm = Math.min(9, Math.ceil(h / 2 / (k * 0.8)) + 1), c = drawingContext, blur = smooth01((run - 0.7) / 0.9), T = [ENJI, LEAF, AIZOME, BRASS, FUJI];
  for (let j = -jm; j <= jm; j++) { let yy = cy + (j - 0.5) * k * 0.8; c.fillStyle = css(mixCol(YORU, [96, 84, 70], 0.5)); c.fillRect(x, yy + k * 0.02, w, k * 0.76); if (blur > 0.02) for (let q = 0; q < 14; q++) { c.fillStyle = css(mixCol(T[(q * 3 + j + 90) % 5], KAMI, 0.1 * (q % 4)), 0.42 * blur); c.fillRect(x, yy + k * (0.06 + 0.05 * q), w, k * (0.012 + 0.008 * (q % 3))); } }   // 流れた景色（横の線。ちかちかしないように、止めてある）
  if (blur < 0.98) for (let j = -jm; j <= jm; j++) for (let i = i0; i <= i1; i++) {
    let q = (Math.imul(i * 7349 + 11, 2654435) ^ Math.imul(j * 911 + 5, 97531)) >>> 8, X = cx + (i - 0.5 - e[0]) * k, Y = cy + (j - 0.5) * k * 0.8, goal = j === 0 && (i === 0 || i === far06), a = 1 - blur; c.fillStyle = css(goal ? [250, 222, 160] : mixCol(mixCol(T[q % 5], YORU, 0.55), KAMI, ((q >> 4) % 5) * 0.05), a); c.fillRect(X + k * 0.02, Y + k * 0.02, k * 0.96, k * 0.76); if (k < 26) continue;
    let n = 7; for (let r = 0; r < 2; r++) for (let b = 0; b < n; b++) { let v = (q >> (b + r)) & 7, bh = k * (0.15 + v * 0.012); c.fillStyle = css(mixCol(T[(v + b) % 5], KAMI, 0.15), a); c.fillRect(X + k * (0.1 + b * 0.065), Y + k * (0.34 + r * 0.32) - bh, k * 0.055, bh); } c.fillStyle = css([70, 52, 40], a); c.fillRect(X + k * 0.08, Y + k * 0.34, k * 0.48, k * 0.02); c.fillRect(X + k * 0.08, Y + k * 0.66, k * 0.48, k * 0.02);
    if (goal && a > 0.5) { lampShape(X + k * 0.78, Y + k * 0.68, k * 0.34, 1); if (k > 90) say(i === 0 ? '出発' : '到着', X + k * 0.78, Y + k * 0.2, INK, Math.max(12, k * 0.05), CENTER); }
  }
  for (let i of [0, far06]) if (k < 26) { let X = cx + (i - e[0]) * k; noFill(); stroke(255, 220, 140); strokeWeight(3); ellipse(X, cy, 24, 24); }
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way06 = c; autoOn = false; tm06 = 0; } return false; }
function keyPressed() {
  if (commonKey('zoom-pan', restart06)) return false;
  if (key >= '1' && key <= '3') way06 = +key - 1; else if (key === RIGHT_ARROW) rho06 = Math.min(2.4, rho06 + 0.2); else if (key === LEFT_ARROW) rho06 = Math.max(0.6, rho06 - 0.2); else if (key === UP_ARROW) far06 = Math.min(60, far06 + 10); else if (key === DOWN_ARROW) far06 = Math.max(4, far06 - (far06 > 10 ? 10 : 6)); else if (key === 'n' || key === 'N') wide06 = (wide06 + 1) % 3; else return false;
  if (far06 % 10 === 4 && key === UP_ARROW) far06 = 10; if (far06 === 14) far06 = 10; autoOn = false; tm06 = 0; plan06(); return false;
}

// やってみよう
// 1. 1 と 3 をくらべよう。景色の流れの数は、どれだけちがう？
// 2. ↓ で遠さを 4 部屋にすると、3 はどのくらい引く？
// 3. 自分がいちばん見やすい ρ をさがそう。となりの人と同じ？
// 4. ★ TIME06 を、「見た目の長さ」に比例させるとどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let cs = [[2.4, 2.4, 40, 1.4], [2.4, 7, 20, 1.4], [7, 2.4, 4, 0.8], [3, 3, 0.5, 2]], n = 500, ends = true, unit = true, best = true, close = true, ell = true;
  for (let [w0, w1, d, r] of cs) {
    let p = zoomPath(w0, w1, d, r), a = p.at(0), b = p.at(p.len); if (!near(a[0], 0, 1e-9) || !near(a[1], w0, 1e-9) || !near(b[0], d, 1e-9) || !near(b[1], w1, 1e-9)) ends = false;
    let q = sample06(p, n), m = measure06(q, r); if (!near(m, p.len, 1e-3 * p.len)) unit = false; let r2 = r * r; if (!near(p.len, Math.acosh(1 + ((r2 * d) ** 2 + (w1 - w0) ** 2) / (2 * w0 * w1)) / r, 1e-9)) close = false;
    for (let j = 0; j < 12; j++) { seedRng(60 + j); let A = rndRange(-0.12, 0.12), B = rndRange(-0.2, 0.2), k = 1 + rndInt(3), z = q.map((v, i) => { let s = Math.sin((k * Math.PI * i) / n); return [v[0] + A * d * s, v[1] * Math.exp(B * s)]; }); if (measure06(z, r) < m) best = false; }
    let c0 = (w1 * w1 - w0 * w0 + r2 * r2 * d * d) / (2 * r2 * r2 * d), R = (v) => (r2 * (v[0] - c0)) ** 2 + v[1] * v[1]; if (!q.every((v) => near(R(v) / R(q[0]), 1, 1e-6))) ell = false;
  }
  check('はじめとおわりの位置と幅は、ぴったり', ends); check('式の長さは、細かく足した長さと合う', unit); check('長さは、別の形の式（arcosh）とも一致', close); check('両はしを止めて道をゆがめると、どれも長くなる（48 通り）', best); check('位置と幅の図では、だ円の一部', ell);
  check('横にすべる・引いてから動く より、いつも短い', cs.every((c) => { let l = [0, 1, 2].map((k) => route06(k, ...c).len); return l[2] <= l[0] + 1e-9 && l[2] <= l[1] + 1e-9; })); let z = zoomPath(2, 6, 0, 1.4); check('同じ場所なら、拡大だけ（長さ = ln(幅の比) ÷ ρ）', near(z.len, Math.log(3) / 1.4, 1e-12) && near(z.at(z.len)[1], 6, 1e-9) && z.at(z.len / 2)[0] === 0); reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
function yoruBg() {                      // 夜の図書館：うすい本棚の影と、右上のランプの明かり
  background(...YORU); let c = drawingContext; c.save();
  for (let i = 0, x = 0; x < width; i++) { let w = 10 + ((i * 37) % 11), h = 46 + ((i * 53) % 34); c.fillStyle = 'rgba(255,240,210,' + (0.012 + ((i * 29) % 5) * 0.005) + ')'; for (let y = 100; y < height + 90; y += 100) c.fillRect(x, y - h, w - 2, h); x += w; }
  let g = c.createRadialGradient(width * 0.86, -40, 0, width * 0.86, -40, width * 0.6); g.addColorStop(0, 'rgba(250,206,120,0.20)'); g.addColorStop(1, 'rgba(250,206,120,0)'); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...BRASS); rect(0, 18, 12, 28); textWrap(CHAR); fill(...HOSHI); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMY); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(0, 0, 0, 60); rect(x + 4, y + 5, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BRASS); else fill(44, 56, 86); rect(x, y, w, 28, 14); fill(...(i === sel ? INK : HOSHI)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? DIMY : DIMC, 13); say(shown, x + w, y - 13, dark ? HOSHI : INK, 14, RIGHT);
  stroke(...(dark ? [80, 92, 122] : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...BRASS); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ENJI : BRASS)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(252, 247, 234); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 楽な移動の道：引きながら動き、寄りながら着く（ファンワイクとヌイの考え方）
// 見た目の動きの長さ ds² = (ρ²·du² + dw²/ρ²) / w²　（u = 横の位置、w = 見えている幅、ρ = 引き具合の好み）を最小にする道
function zoomPath(w0, w1, d, rho) {      // 幅 w0 で u = 0 → 幅 w1 で u = d。len = 道の長さ、at(s) = [u, w]
  let r2 = rho * rho; if (d < 1e-9 * Math.min(w0, w1)) { let g = w1 < w0 ? -1 : 1, len = Math.abs(Math.log(w1 / w0)) / rho; return { len, at: (s) => [d * (len > 0 ? s / len : 1), w0 * Math.exp(g * rho * s)] }; }   // 同じ場所なら、拡大だけ
  let b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d * d) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d * d) / (2 * w1 * r2 * d), r0 = -Math.asinh(b0), r1 = -Math.asinh(b1);
  return { len: (r1 - r0) / rho, at: (s) => [(w0 / r2) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0)), (w0 * Math.cosh(r0)) / Math.cosh(rho * s + r0)] };
}
// ---- 絵の道具：本・ランプ・しおり
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function bookSpine(x, y, w, h, col) {    // 本の背。(x, y) = 左下
  noStroke(); fill(...col); rect(x, y - h, w, h, 2); fill(255, 240, 200, 120); rect(x, y - h * 0.86, w, Math.max(1.5, h * 0.03)); rect(x, y - h * 0.2, w, Math.max(1.5, h * 0.03)); fill(0, 0, 0, 40); rect(x + w * 0.82, y - h, w * 0.18, h);
}
function lampShape(x, y, s, lit, col) {  // 机のランプ。(x, y) = 台の下、s = 高さ、lit = 明るさ 0〜1
  col = col || [255, 206, 120]; if (lit > 0) softDot(x, y - s * 0.66, s * 1.5, col, 0.55 * lit); stroke(...BRASS); strokeWeight(s * 0.05); line(x, y, x, y - s * 0.7); noStroke(); fill(...BRASS); ellipse(x, y, s * 0.5, s * 0.1);
  fill(...mixCol([40, 70, 58], col, 0.25 + 0.6 * lit)); beginShape(); vertex(x - s * 0.2, y - s); vertex(x + s * 0.2, y - s); vertex(x + s * 0.36, y - s * 0.62); vertex(x - s * 0.36, y - s * 0.62); endShape(CLOSE); fill(...col, 60 + 195 * lit); ellipse(x, y - s * 0.62, s * 0.7, s * 0.07);
}
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? [236, 196, 110] : DIMY, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
