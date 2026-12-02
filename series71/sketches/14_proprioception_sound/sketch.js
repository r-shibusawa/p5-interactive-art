// ============================================
// 14 体の感覚を音で ─ 固有感覚（自分の関節の角度・速さ・力の入れぐあい）を聞く
// 重力のある 2 リンクの腕（運動方程式を 4 次のルンゲ–クッタで計算）が目標を追う。関節の角度 → 音の高さ、速さ → 音の大きさ、
// トルク（力の入れぐあい）→ 低いうなり。おもりを持つと、同じ動きでも力が必要になり、うなりが大きくなる。ロボットの音はシリーズ 21 の 14
// クリック 音を出す / W おもり 0 → 1 → 3 kg / A 目標を自動で動かす（OFF ならマウス）/ M 消音 / ↑↓ 目標の速さ
// ============================================

const LA = 0.5, LB = 0.4, MA = 2.0, MB = 1.2, GRAV = 9.81;   // ★ リンクの長さ（m）と、先端の質量（kg）
const KP = [120, 80], KD = [18, 10], TMAX = [60, 35], FRIC = 0.3;   // ★ PD ゲイン、モータのトルクの上限、関節の摩擦
const LOADS = [0, 1, 3];
let tauHist = [], q = [0.4, 0.6], qd = [0, 0], tau = [0, 0], loadIx = 0, autoT = true, muted = false, tSpeed = 1, tgt = [0.5, 0.3], simT = 0, voices = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ★ 運動方程式 M(q) q'' + c(q, q') + g(q) = τ − 摩擦（角度は水平から、上が +）
function massMat(qq, m2) { let c2 = Math.cos(qq[1]), a = (MA + m2) * LA * LA + m2 * LB * LB + 2 * m2 * LA * LB * c2, b = m2 * LB * LB + m2 * LA * LB * c2; return [[a, b], [b, m2 * LB * LB]]; }
function gravTorque(qq, m2) { let c1 = Math.cos(qq[0]), c12 = Math.cos(qq[0] + qq[1]); return [(MA + m2) * GRAV * LA * c1 + m2 * GRAV * LB * c12, m2 * GRAV * LB * c12]; }
function armAcc(qq, qv, tq, m2, fr) {
  let M = massMat(qq, m2), h = m2 * LA * LB * Math.sin(qq[1]), cv = [-h * (2 * qv[0] * qv[1] + qv[1] * qv[1]), h * qv[0] * qv[0]], G = gravTorque(qq, m2);
  let r = [tq[0] - fr * qv[0] - cv[0] - G[0], tq[1] - fr * qv[1] - cv[1] - G[1]], det = M[0][0] * M[1][1] - M[0][1] * M[1][0];
  return [(M[1][1] * r[0] - M[0][1] * r[1]) / det, (M[0][0] * r[1] - M[1][0] * r[0]) / det];
}
function armEnergy(qq, qv, m2) { let M = massMat(qq, m2), ke = 0.5 * (M[0][0] * qv[0] * qv[0] + 2 * M[0][1] * qv[0] * qv[1] + M[1][1] * qv[1] * qv[1]); return ke + (MA + m2) * GRAV * LA * Math.sin(qq[0]) + m2 * GRAV * LB * Math.sin(qq[0] + qq[1]); }
// ★ 制御：PD + 重力の打ち消し（おもりを知らない「いつもの腕」の重さで計算する）→ トルクの上限で頭打ち
function ctrl(qq, qv, goal) { let G = gravTorque(qq, MB); return [0, 1].map((i) => clampv(KP[i] * (goal[i] - qq[i]) - KD[i] * qv[i] + G[i], -TMAX[i], TMAX[i])); }
function ik2(x, y) { let r = clampv(Math.hypot(x, y), 0.15, LA + LB - 0.01), a = Math.atan2(y, x), c2 = clampv((r * r - LA * LA - LB * LB) / (2 * LA * LB), -1, 1), q2 = Math.acos(c2); return [a - Math.atan2(LB * Math.sin(q2), LA + LB * Math.cos(q2)), q2]; }
function pitchOf(angle) { return 220 * Math.pow(2, clampv(angle, -Math.PI, Math.PI) / Math.PI + 0.8); }   // ★ 角度 → 音の高さ（約 190〜770 Hz）

function draw() {
  background(...BG);
  simT += 1 / 60;
  let sc = Math.min(300, height * 0.36), base = [width * 0.22, height * 0.45];
  if (autoT) { let a = simT * 0.9 * tSpeed; tgt = ik2(0.55 + 0.25 * Math.cos(a), 0.15 + 0.3 * Math.sin(2 * a)); }
  else tgt = ik2((mouseX - base[0]) / sc, (base[1] - mouseY) / sc);
  let m2 = MB + LOADS[loadIx];
  for (let k = 0; k < 16; k++) {   // 1 ms × 16
    tau = ctrl(q, qd, tgt);
    let s = rk4((x) => { let a = armAcc([x[0], x[1]], [x[2], x[3]], tau, m2, FRIC); return [x[2], x[3], a[0], a[1]]; }, [q[0], q[1], qd[0], qd[1]], 0.001);
    if (s.every(isFinite)) { q = [s[0], s[1]]; qd = [clampv(s[2], -30, 30), clampv(s[3], -30, 30)]; } else { q = [0.4, 0.6]; qd = [0, 0]; }
  }
  updateSound();
  tauHist.push([tau[0], tau[1], LOADS[loadIx]]); if (tauHist.length > 360) tauHist.shift();
  hudTitle('固有感覚を音で聞く：角度 → 高さ、速さ → 大きさ、力の入れぐあい → うなり', 'クリック 音を出す' + (audioCtx ? '（ON）' : '') + '　W おもり ' + LOADS[loadIx] + ' kg　A 目標を自動で ' + (autoT ? 'ON' : 'OFF（マウス）') + '　M 消音 ' + (muted ? 'ON' : 'OFF') + '　↑↓ 目標の速さ ×' + fmtN(tSpeed, 1));
  // ---- 腕
  let P = (x, y) => [base[0] + x * sc, base[1] - y * sc], e1 = [LA * Math.cos(q[0]), LA * Math.sin(q[0])], e2 = [e1[0] + LB * Math.cos(q[0] + q[1]), e1[1] + LB * Math.sin(q[0] + q[1])];
  let t1 = [LA * Math.cos(tgt[0]), LA * Math.sin(tgt[0])], t2 = [t1[0] + LB * Math.cos(tgt[0] + tgt[1]), t1[1] + LB * Math.sin(tgt[0] + tgt[1])];
  stroke(...TEAL, 110); strokeWeight(4); polyline([P(0, 0), P(...t1), P(...t2)]);
  stroke(...INK); strokeWeight(12); polyline([P(0, 0), P(...e1), P(...e2)]);
  noStroke(); fill(...STEEL); circle(...P(0, 0), 26); fill(...ORANGE); circle(...P(...e1), 20);
  let wsz = 16 + 10 * LOADS[loadIx]; fill(...(LOADS[loadIx] ? GOLD : ORANGE)); rect(P(...e2)[0] - wsz / 2, P(...e2)[1] - wsz / 2, wsz, wsz, 4);
  note('うすい緑 = 目標の姿勢', 40, base[1] + sc * 0.55, DIMC, 13);
  let g = { x: 80, y: height - 230, w: width * 0.5 - 100, h: 150, x0: 0, x1: 360, y0: -TMAX[0], y1: TMAX[0] };
  plotAxes(g, '時間（最近 6 秒）', 'トルク（N·m）：オレンジ = 関節 1、紫 = 関節 2。おもりを持つと上へずれる', [], [-TMAX[0], 0, TMAX[0]]);
  drawCurve(g, tauHist.map((h) => h[0]), ORANGE, 2); drawCurve(g, tauHist.map((h) => h[1]), PLUM, 2);
  // ---- 体の感覚のメーター
  let px = width * 0.6, pw = width - px - 40, rows = [['関節 1 の角度', q[0], Math.PI, STEEL], ['関節 2 の角度', q[1], Math.PI, STEEL], ['関節 1 の速さ', qd[0], 6, TEAL], ['関節 2 の速さ', qd[1], 6, TEAL], ['関節 1 のトルク', tau[0], TMAX[0], ORANGE], ['関節 2 のトルク', tau[1], TMAX[1], ORANGE]];
  note('固有感覚（自分の体の内側のセンサ）', px, 112, INK, 15);
  rows.forEach(([nm, v, top, col], i) => {
    let y = 130 + i * 44, mid = px + 140 + (pw - 200) / 2, half = (pw - 200) / 2;
    note(nm, px, y + 18, INK, 13); noStroke(); fill(...PANEL); rect(px + 140, y + 4, pw - 200, 20, 4);
    fill(...col); let len = clampv(v / top, -1, 1) * half; rect(Math.min(mid, mid + len), y + 4, Math.abs(len), 20, 3);
    stroke(...DIMC); strokeWeight(1.5); line(mid, y, mid, y + 28); note(fmtN(v, 2), px + pw - 50, y + 18, INK, 13);
  });
  let sy = 130 + 6 * 44 + 20;
  note('音にすると：', px, sy, INK, 14);
  note('関節 1 → ' + fmtN(pitchOf(q[0]), 0) + ' Hz、関節 2 → ' + fmtN(pitchOf(q[1]), 0) + ' Hz（三角波、大きさ = 速さ）', px, sy + 24, STEEL, 13);
  note('うなり（のこぎり波 55 Hz）の大きさ = トルクの大きさ ' + fmtN(Math.abs(tau[0]) / TMAX[0] + Math.abs(tau[1]) / TMAX[1], 2), px, sy + 46, ORANGE, 13);
  let sat = Math.abs(tau[0]) >= TMAX[0] - 1e-9 || Math.abs(tau[1]) >= TMAX[1] - 1e-9;
  note(sat ? 'トルクが上限に当たっている！（重すぎる・速すぎる）' : 'おもりは制御に知らされていない。腕は「重い」と感じて、力を足している', px, sy + 76, sat ? CRIM : DIMC, 13);
  if (!audioCtx) note('クリックすると音が出ます（音量は小さめから）', px, sy + 106, CRIM, 14);
  drawSelfTest();
}
// ---- 音：関節ごとに三角波 1 つ、力のうなりにのこぎり波 1 つ（低音を通すフィルタつき）
function makeVoices() {
  if (!audioCtx || voices) return;
  let mk = (type, f) => { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = type; o.frequency.value = f; g.gain.value = 0; o.connect(g); o.start(); return { o, g }; };
  voices = [mk('triangle', 220), mk('triangle', 330), mk('sawtooth', 55)];
  let lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
  voices[0].g.connect(masterOut); voices[1].g.connect(masterOut); voices[2].g.connect(lp); lp.connect(masterOut);
}
function updateSound() {
  if (!voices) return;
  let t = audioCtx.currentTime, on = muted ? 0 : 1;
  for (let i = 0; i < 2; i++) { voices[i].o.frequency.setTargetAtTime(pitchOf(q[i]), t, 0.03); voices[i].g.gain.setTargetAtTime(on * clampv(Math.abs(qd[i]) / 6, 0, 1) * 0.5, t, 0.05); }
  voices[2].g.gain.setTargetAtTime(on * clampv((Math.abs(tau[0]) / TMAX[0] + Math.abs(tau[1]) / TMAX[1]) / 2, 0, 1) * 0.6, t, 0.08);
}
function mousePressed() { startAudio(); makeVoices(); }
function keyPressed() {
  startAudio(); makeVoices();
  if (key === 'w' || key === 'W') loadIx = (loadIx + 1) % LOADS.length;
  if (key === 'a' || key === 'A') autoT = !autoT;
  if (key === 'm' || key === 'M') muted = !muted;
  if (key === UP_ARROW) tSpeed = Math.min(3, tSpeed + 0.25);
  if (key === DOWN_ARROW) tSpeed = Math.max(0.25, tSpeed - 0.25);
  return false;
}

// やってみよう
// 1. 目を閉じて音だけを聞き、腕がいま上にあるか下にあるか当ててみよう
// 2. W でおもりを 3 kg にすると、うなりはどう変わる？ 腕は目標より下がる？（制御はおもりを知らない）
// 3. ↑ で目標を速く動かすと、トルクが上限に当たる。そのとき音と動きはどうなる？
// 4. pitchOf を変えて、角度を和音や音階に対応させてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okM = true; for (let k = 0; k < 20; k++) { let M = massMat([0.3 * k, -3 + 0.3 * k], MB + 1); if (!(M[0][1] === M[1][0] && M[0][0] > 0 && M[0][0] * M[1][1] - M[0][1] * M[1][0] > 0)) okM = false; }
  check('質量行列 M(q) は対称で正定値（20 の姿勢）', okM);
  let s = [0.3, 0.9, 1.5, -2.0], e0 = armEnergy([s[0], s[1]], [s[2], s[3]], MB);
  for (let k = 0; k < 500; k++) s = rk4((x) => { let a = armAcc([x[0], x[1]], [x[2], x[3]], [0, 0], MB, 0); return [x[2], x[3], a[0], a[1]]; }, s, 0.001);
  check('トルク 0・摩擦 0 なら、0.5 秒後も全エネルギーは保存（相対誤差 < 1e-6）', Math.abs(armEnergy([s[0], s[1]], [s[2], s[3]], MB) - e0) / Math.abs(e0) < 1e-6);
  let G = gravTorque([0, 0], MB);
  check('腕をまっすぐ水平にしたときの重力のトルク = (m_A + m_B) g l_A + m_B g l_B と m_B g l_B', near(G[0], (MA + MB) * GRAV * LA + MB * GRAV * LB, 1e-12) && near(G[1], MB * GRAV * LB, 1e-12));
  let a0 = armAcc([0.4, 0.7], [0, 0], gravTorque([0.4, 0.7], MB), MB, FRIC);
  check('重力をちょうど打ち消すトルクなら、止まった腕は止まったまま（加速度 0）', Math.abs(a0[0]) < 1e-12 && Math.abs(a0[1]) < 1e-12);
  check('おもり 3 kg を持つと、同じ姿勢を保つトルクが増える', gravTorque([0.2, 0.3], MB + 3)[0] > gravTorque([0.2, 0.3], MB)[0] && gravTorque([0.2, 0.3], MB + 3)[1] > gravTorque([0.2, 0.3], MB)[1]);
  let okP = true; for (let a = -4; a <= 4; a += 0.1) { let f = pitchOf(a); if (!(f >= 150 && f <= 900)) okP = false; }
  check('どんな角度でも音の高さは 150〜900 Hz に入る', okP);
  let ok = true; for (let k = 0; k < 30; k++) { let x = 0.2 + 0.6 * (k / 30), y = -0.3 + 0.02 * k, t = ik2(x, y), ex = LA * Math.cos(t[0]) + LB * Math.cos(t[0] + t[1]), ey = LA * Math.sin(t[0]) + LB * Math.sin(t[0] + t[1]); if (Math.hypot(ex - x, ey - y) > 1e-9) ok = false; }
  check('目標の姿勢を作る逆運動学：FK(IK(p)) = p', ok);
  reportSelfTest();
}

// ==================================================
// ここから下は「フィジカル AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房の朝：明るい灰色の作業台、信号のオレンジ = 行動・命令、鋼の青 = 知覚・センサ）
const BG = [236, 233, 227];             // 背景（あたたかい明るい灰色）
const INK = [34, 36, 42];               // 文字（濃い墨色）
const ORANGE = [226, 100, 28], STEEL = [44, 98, 150], TEAL = [20, 130, 112], PLUM = [132, 72, 156], GOLD = [184, 134, 10], CRIM = [200, 50, 60];
const DIMC = [112, 108, 102], PANEL = [224, 220, 212], LINEC = [184, 178, 168], OKC = [34, 136, 70];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapPi(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function sampleFrom(p) { let u = rnd() * sumOf(p), c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }   // 確率 p[i] で i を返す
// ---- 物理の道具
function rk4(f, x, dt) {               // ★ 4 次のルンゲ–クッタ：x' = f(x) を dt だけ進める
  let k1 = f(x), k2 = f(x.map((v, i) => v + 0.5 * dt * k1[i])), k3 = f(x.map((v, i) => v + 0.5 * dt * k2[i])), k4 = f(x.map((v, i) => v + dt * k3[i]));
  return x.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
function lagNew(n, v0) { return { buf: new Array(Math.max(1, n + 1)).fill(v0), k: 0 }; }   // 遅れの箱：n 回前に入れた値が出てくる
function lagPush(d, v) { d.buf[d.k] = v; d.k = (d.k + 1) % d.buf.length; return d.buf[d.k]; }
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
function drawCurve(g, arr, col, sw, xOf) {   // arr[i] を x = xOf(i)（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xOf ? xOf(i) : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); fill(drawingContext.strokeStyle); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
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
  gn.gain.setValueAtTime(0.0001, when); gn.gain.exponentialRampToValueAtTime(clampv(vol === undefined ? 0.6 : vol, 0.001, 1), when + 0.02);
  gn.gain.exponentialRampToValueAtTime(0.001, when + dur);
  o.connect(gn); gn.connect(masterOut); o.start(when); o.stop(when + dur + 0.05);
}
function midiHz(mi) { return 440 * Math.pow(2, (mi - 69) / 12); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : CRIM)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
