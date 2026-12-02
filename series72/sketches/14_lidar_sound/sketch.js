// ============================================
// 14 LiDAR を音で聞く ─ くるくる回る距離センサ（LiDAR）が測った距離を、音の高さに変えて聞く
//   近い壁 = 高い音、ひらけた方向 = 低い音。光線の向きで左右のスピーカーに振り分ける（右を向くと右から聞こえる）
//   H で部屋をかくして、音だけで部屋の形を当てよう。耳で聞いた距離を点にすると、右の「聞こえた地図」ができる
//   はじめにキャンバスをクリック（音が出る）。音量はひかえめ（MASTER ≤ 0.2）
// クリック 音 ON / スペース 音 止める・出す / H 部屋をかくす / 1 2 3 部屋 / ↑↓ 回る速さ / 矢印 ← → ロボットを回す / ドラッグ ロボットを動かす
// ============================================

const F_NEAR = 880, F_FAR = 110;        // ★ 近いとき・遠いときの音の高さ（Hz）
const D_MIN = 0.3, D_MAX = 6;           // ★ 距離のはんい（m）
let spinSpeed = 0.035, beamAng = 0, hideRoom = false, roomNo = 1, soundOn = true, bot = { x: 0, y: 0, th: 0 }, heard = [], dragging = false;
let tone = null;                        // { osc, gain, pan }

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function roomWalls(k) {                 // 部屋の壁（線分 [x1, y1, x2, y2]、m）
  if (k === 1) return [[-4, -3, 4, -3], [4, -3, 4, 3], [4, 3, -4, 3], [-4, 3, -4, -3]];                     // 長方形
  if (k === 2) return [[-4, -3, 1, -3], [1, -3, 1, 0], [1, 0, 4, 0], [4, 0, 4, 3], [4, 3, -4, 3], [-4, 3, -4, -3]];   // L 字
  return [[-4, -3, 4, -3], [4, -3, 4, 3], [4, 3, -4, 3], [-4, 3, -4, -3], [-1.5, 1, -0.5, 1], [-0.5, 1, -0.5, 2], [-0.5, 2, -1.5, 2], [-1.5, 2, -1.5, 1], [1.5, -1.8, 2.5, -1.8], [2.5, -1.8, 2.5, -0.8], [2.5, -0.8, 1.5, -0.8], [1.5, -0.8, 1.5, -1.8]];   // 柱が 2 本
}
// ★ 光線と壁の交点までの距離（いちばん近い壁）
function rayDist(ox, oy, a, walls) {
  let dx = Math.cos(a), dy = Math.sin(a), best = D_MAX;
  for (let w of walls) {
    let ex = w[2] - w[0], ey = w[3] - w[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
    let s = ((w[0] - ox) * ey - (w[1] - oy) * ex) / den, u = ((w[0] - ox) * dy - (w[1] - oy) * dx) / den;
    if (s > 1e-9 && u >= 0 && u <= 1 && s < best) best = s;
  }
  return best;
}
// ★ 距離 → 音の高さ：近いほど高い。音の高さは「比」で感じるので、対数でつなぐ
function distToFreq(d) { let u = clampv((d - D_MIN) / (D_MAX - D_MIN), 0, 1); return F_NEAR * Math.pow(F_FAR / F_NEAR, u); }
function panOf(rel) { return clampv(-Math.sin(rel), -1, 1); }   // rel = ロボットの前から左回りの角度。左 = −1、右 = +1

function draw() {
  background(...BG);
  let walls = roomWalls(roomNo);
  beamAng = (beamAng + spinSpeed) % (2 * Math.PI);
  let a = bot.th + beamAng, d = rayDist(bot.x, bot.y, a, walls), fq = distToFreq(d);
  heard.push([bot.x + d * Math.cos(a), bot.y + d * Math.sin(a), d < D_MAX - 1e-9]); if (heard.length > Math.round((2 * Math.PI) / spinSpeed) * 2) heard.shift();
  updateTone(fq, panOf(beamAng), d < D_MAX - 1e-9 ? 1 : 0.35);
  hudTitle('LiDAR を音で聞く：近い = 高い音、遠い = 低い音', (audioCtx ? '' : 'まずクリック（音 ON）　') + 'スペース 音 ' + (soundOn ? 'ON' : 'OFF') + '　H 部屋をかくす ' + (hideRoom ? 'ON' : 'OFF') + '　1 2 3 部屋　↑↓ 回る速さ　← → ロボットを回す　ドラッグ ロボットを動かす');
  let S = Math.min((width * 0.5) / 9, (height - 170) / 7), ox = 30 + 4.5 * S, oy = 120 + 3.5 * S, toS = (x, y) => [ox + x * S, oy - y * S];
  noFill(); stroke(...LINEC); strokeWeight(1); rect(ox - 4.5 * S, oy - 3.5 * S, 9 * S, 7 * S);
  if (!hideRoom) { stroke(...INK); strokeWeight(3); for (let w of walls) { let p = toS(w[0], w[1]), q = toS(w[2], w[3]); line(p[0], p[1], q[0], q[1]); } }
  else { noStroke(); fill(...DIMC); textAlign(CENTER, CENTER); textSize(16); text('部屋はかくれている。音だけで形を当てよう', ox, oy - 3.5 * S + 20); }
  let b = toS(bot.x, bot.y), e = toS(bot.x + d * Math.cos(a), bot.y + d * Math.sin(a));
  stroke(...LID); strokeWeight(2); line(b[0], b[1], e[0], e[1]); noStroke(); fill(...LID); circle(e[0], e[1], 9);
  fill(...AMB); circle(b[0], b[1], 18); stroke(...BG); strokeWeight(2); line(b[0], b[1], b[0] + 10 * Math.cos(bot.th), b[1] - 10 * Math.sin(bot.th));
  // ---- 右：聞こえた地図と、音の高さ
  let mx = ox + 4.5 * S + 60, mS = Math.min((width - mx - 40) / 9, S * 0.75), mox = mx + 4.5 * mS, moy = 120 + 3.5 * mS;
  noFill(); stroke(...LINEC); strokeWeight(1); rect(mx, moy - 3.5 * mS, 9 * mS, 7 * mS);
  note('聞こえた地図（距離を点にしたもの、新しいほど明るい）', mx, moy - 3.5 * mS - 10, INK, 13);
  noStroke(); heard.forEach((h, i) => { if (!h[2]) return; fill(...LID, 40 + (215 * i) / heard.length); circle(mox + h[0] * mS, moy - h[1] * mS, 4); });
  let ty = moy + 3.5 * mS + 40;
  note('距離 ' + fmtN(d, 2) + ' m' + (d >= D_MAX - 1e-9 ? '（とどかない）' : '') + ' → ' + Math.round(fq) + ' Hz　' + (panOf(beamAng) < -0.3 ? '左から' : panOf(beamAng) > 0.3 ? '右から' : '前か後ろ'), mx, ty, AMB, 16);
  let g = { x: mx + 30, y: ty + 40, w: 9 * mS - 30, h: 130, x0: 0, x1: D_MAX, y0: 100, y1: 900 }, pts = [];
  plotAxes(g, '距離（m）', '音の高さ（Hz）', [0, 2, 4, 6], [110, 440, 880]);
  for (let x = 0; x <= D_MAX; x += 0.05) pts.push([gX(g, x), gY(g, distToFreq(x))]); stroke(...MAG); strokeWeight(2); polyline(pts);
  noStroke(); fill(...AMB); circle(gX(g, Math.min(d, D_MAX)), gY(g, fq), 9);
  drawSelfTest();
}
function updateTone(fq, pn, vol) {
  if (!audioCtx || !tone) return;
  let tt = audioCtx.currentTime;
  tone.osc.frequency.setTargetAtTime(fq, tt, 0.015);
  tone.pan.pan.setTargetAtTime(pn, tt, 0.03);
  tone.gain.gain.setTargetAtTime(soundOn ? 0.25 * vol : 0, tt, 0.03);
}
function startTone() {
  startAudio(); if (!audioCtx || tone) return;
  let osc = audioCtx.createOscillator(), gain = audioCtx.createGain(), pan = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
  osc.type = 'triangle'; gain.gain.value = 0; osc.connect(gain);
  if (pan) { gain.connect(pan); pan.connect(masterOut); } else gain.connect(masterOut);
  osc.start(); tone = { osc, gain, pan: pan || { pan: { setTargetAtTime() {} } } };
}

function mousePressed() {
  startTone();
  let S = Math.min((width * 0.5) / 9, (height - 170) / 7), ox = 30 + 4.5 * S, oy = 120 + 3.5 * S, b = [ox + bot.x * S, oy - bot.y * S];
  dragging = Math.hypot(mouseX - b[0], mouseY - b[1]) < 30;
}
function mouseDragged() {
  if (!dragging) return;
  let S = Math.min((width * 0.5) / 9, (height - 170) / 7), ox = 30 + 4.5 * S, oy = 120 + 3.5 * S;
  bot.x = clampv((mouseX - ox) / S, -3.8, 3.8); bot.y = clampv((oy - mouseY) / S, -2.8, 2.8); heard = [];
}
function mouseReleased() { dragging = false; }
function keyPressed() {
  startTone();
  if (key === ' ') soundOn = !soundOn;
  if (key === 'h' || key === 'H') hideRoom = !hideRoom;
  if (key === '1' || key === '2' || key === '3') { roomNo = Number(key); heard = []; }
  if (key === UP_ARROW) spinSpeed = Math.min(0.12, spinSpeed + 0.01);
  if (key === DOWN_ARROW) spinSpeed = Math.max(0.01, spinSpeed - 0.01);
  if (key === LEFT_ARROW) { bot.th += 0.2; heard = []; }
  if (key === RIGHT_ARROW) { bot.th -= 0.2; heard = []; }
  return false;
}

// やってみよう
// 1. H でかくして、1 2 3 のどの部屋か音だけで当てよう
// 2. ロボットを壁のすぐそばへドラッグすると、1 周の音はどう変わる？
// 3. distToFreq を「近いほど低い」に変えると、聞きやすい？
// 4. 回る速さを上げると、柱の「ピッ」という高い音は聞き分けられる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let sq = roomWalls(1), worst = 0;
  for (let k = 0; k < 360; k++) { let a = (2 * Math.PI * k) / 360 + 0.001, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), ex = Math.min(c > 1e-12 ? 4 / c : Infinity, s > 1e-12 ? 3 / s : Infinity); worst = Math.max(worst, Math.abs(rayDist(0, 0, a, sq) - Math.min(D_MAX, ex))); }
  check('長方形の部屋のまん中：360 方向の距離 = 式 min(4/|cos|, 3/|sin|)（6 m で打ち切り）', worst < 1e-9);
  check('光線の距離：(1, 0) から右へ 3 m、上へ 3 m', near(rayDist(1, 0, 0, sq), 3, 1e-12) && near(rayDist(1, 0, Math.PI / 2, sq), 3, 1e-12));
  let mono = true; for (let d = 0; d < 7; d += 0.01) if (distToFreq(d + 0.01) > distToFreq(d) + 1e-12) mono = false;
  check('遠いほど音は低くなる（増えない）', mono);
  check('いちばん近い = ' + F_NEAR + ' Hz、いちばん遠い = ' + F_FAR + ' Hz、まん中の距離 = 2 つの音の幾何平均', near(distToFreq(D_MIN), F_NEAR, 1e-9) && near(distToFreq(D_MAX), F_FAR, 1e-9) && near(distToFreq((D_MIN + D_MAX) / 2), Math.sqrt(F_NEAR * F_FAR), 1e-9));
  check('左右の振り分けは −1〜1（左 90° = −1、右 90° = +1）', near(panOf(Math.PI / 2), -1, 1e-12) && near(panOf(-Math.PI / 2), 1, 1e-12) && near(panOf(0), 0, 1e-12));
  let okAll = true; for (let k = 0; k < 300; k++) { let r = rndInt(1, 3), x = rndIn(-3.8, 3.8), y = rndIn(-2.8, 2.8), d = rayDist(x, y, rndIn(0, 7), roomWalls(r)); if (!(d > 0 && d <= D_MAX)) okAll = false; }
  check('どこから、どの向きでも距離は 0 < d ≤ 6 m（300 回）', okAll);
  reportSelfTest();
}

// ==================================================
// ここから下は「空間知覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（点群の夜：黒い夜空に、LiDAR の緑と深さのマゼンタ）
const BG = [10, 12, 17];                // 背景（ほぼ黒）
const INK = [236, 240, 245];            // 文字（白）
const LID = [70, 236, 140], MAG = [226, 72, 176], SKY = [90, 180, 245], AMB = [250, 196, 84], VIO = [160, 132, 245], CORAL = [250, 120, 100];
const DIMC = [140, 148, 162], PANEL = [24, 28, 37], LINEC = [58, 66, 82];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(tt, sub) {            // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(tt, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function mixCol(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
// ★ 深さの色：近い = マゼンタ → 紫 → 青 → 遠い = 緑（u = 0〜1）
const DEPTH_STOPS = [[255, 80, 190], [170, 90, 245], [70, 150, 245], [50, 210, 190], [90, 240, 120]];
function depthCol(u) {
  u = clampv(u, 0, 1) * (DEPTH_STOPS.length - 1); let i = Math.min(DEPTH_STOPS.length - 2, Math.floor(u));
  return mixCol(DEPTH_STOPS[i], DEPTH_STOPS[i + 1], u - i);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let a = rngState;
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function rndIn(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xOff) {   // arr[i] を x = i (+ xOff) に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 音の道具（Web Audio）。全体の音量 MASTER は 0.2 以下
const MASTER = 0.12;                   // ★ 全体の音量（0.2 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.2, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playNote(freq, when, dur, wave, vol) {   // 1 音（やわらかく立ち上がって消える）
  if (!audioCtx) return;
  let o = audioCtx.createOscillator(), gn = audioCtx.createGain();
  o.type = wave || 'triangle'; o.frequency.setValueAtTime(freq, when);
  gn.gain.setValueAtTime(0.0001, when); gn.gain.exponentialRampToValueAtTime(clampv(vol === undefined ? 0.6 : vol, 0.001, 1), when + 0.01);
  gn.gain.exponentialRampToValueAtTime(0.001, when + dur);
  o.connect(gn); gn.connect(masterOut); o.start(when); o.stop(when + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LID : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
