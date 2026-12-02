// ============================================
// 07 失敗の種類 ─ 廊下で A と B のあいだを、コップをのせて往復するロボット。4 つの故障を 1 つずつ入れて、何が起きるか・どう気づくかを見る。
// ① センサの故障：位置のセンサが止まる → 命令した速さで進んだはずの距離と、センサの動きのずれ（0.5 秒分）で気づく
// ② 物のすべり：トレイがぬれて摩擦が小さくなる → コップのずれ（トレイのセンサ）で気づき、加速をやさしくする
// ③ 人の急な動き：横の人が急に廊下へ → 03 の守る間隔（人の速さ 1.6 m/s と見積もる）で気づいて止まる
// ④ 通信の遅れ：命令が 1 秒おくれて届く → 命令についた時刻から「古さ」を見て（見張りのタイマー）止まる
// 気づかないと：①② 壁にぶつかる・コップが落ちる、③ 人にぶつかる、④ ゆれて行きすぎ、壁へ。交差点での判断と急に来る相手はシリーズ 79 の 10 へ
// 1〜4 故障を入れて最初から / 0 故障なし / D 気づく仕組み あり ⇔ なし / R 最初から
// ============================================

const XA = 1.5, XB = 8.5, VMAX7 = 1.2, ACC7 = 1.5, BRK7 = 3.0, KP7 = 2.5;   // ★ 往復する 2 点、最高速、ふつうの加速、止まるときの減速、位置の強さ
const SIG7 = 0.01, DELAY7 = 1.0, T07 = 2.0;   // ★ センサのノイズ（m）、通信の遅れ（秒）、故障を入れる時刻（秒）
const THR7 = [0, 0.15, 0.01, 0, 0.15];        // ★ 気づくしきい値：① ずれ（m）② コップのずれ（m）③ 間隔の不足（m）④ 命令の古さ（秒）
const PY7 = 2.3;                              // ★ 人がふだん立っている、廊下のまん中からの距離（m）
const MU_OK = 0.5, MU_WET = 0.08, GRAV = 9.8, DT7 = 1 / 60;
const NAMES7 = ['故障なし', '① センサの故障', '② 物のすべり', '③ 人の急な動き', '④ 通信の遅れ'];
const WHAT7 = ['', '止まったと思いこみ、進み続けて壁へ', 'ブレーキのたびにコップがすべり、落ちる', '人が廊下に出てきて、ぶつかる', '古い命令で動き、ゆれて行きすぎて壁へ'];
const HOW7 = ['', '命令からの予想とセンサの差 > 0.15 m', 'トレイのセンサでコップのずれ > 1 cm', '人との距離 < 守る間隔（03 の式）', '命令の時刻からの古さ > 0.15 秒'];
const ACT7 = ['', 'その場で止まる（直すまで動かない）', '加速を 1/3 にする（すべらない強さ）', '止まる。人が離れたら動き出す', '止まる。新しい命令が来るまで待つ'];
let fault7 = 0, detOn = true, sim7 = null, sig7 = [], table7 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  table7 = measureAll(); restart7(0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newSim7(fault, det) {
  return { t: 0, x: XA, v: 0, a: 0, zs: [], vs: [], tgt: XB, wait: 0, cupD: 0, cupU: 0, mu: MU_OK, pers: [5, PY7], pvy: 0, persT: -1,
    q: [], lastV: 0, lastTs: 0, fault, det, injected: false, t0: -1, stuckZ: 0, detT: -1, slipT: -1, mode: 'run', accLim: ACC7, harm: '', harmT: -1, signal: 0, trips: 0, alarms: 0 };
}
function sepNeed(v) { let vh = 1.6, tr = 0.1, ts = v / BRK7; return vh * (tr + ts) + v * tr + (v * v) / (2 * BRK7) + 0.8; }   // 03 と同じ形の式（余りに体の大きさ 0.7 m をふくむ）
function step7(s) {
  s.t += DT7;
  // ---- 故障を入れる
  if (!s.injected && s.fault > 0) {
    let go = s.fault === 3 ? (s.v > 0.5 && s.x > 2.6 && s.x < 3.0) : s.t >= T07;
    if (go) { s.injected = true; s.t0 = s.t; if (s.fault === 1) s.stuckZ = s.x; if (s.fault === 2) s.mu = MU_WET; if (s.fault === 3) { s.pvy = -1.6; s.persT = s.t; } }
  }
  // ---- 人（③）：廊下のまん中まで出て 2.5 秒立ち、もとへ戻る
  if (s.pvy !== 0) { s.pers[1] = clampv(s.pers[1] + s.pvy * DT7, 0, PY7); if (s.pers[1] === 0 && s.t - s.persT > 3.4) s.pvy = 1.0; if (s.pers[1] === PY7 && s.pvy > 0) s.pvy = 0; }
  // ---- センサと、制御する側（位置 → 速さの命令。時刻をつけて送る）
  let z = s.fault === 1 && s.injected ? s.stuckZ : s.x + SIG7 * randn();
  if (s.wait > 0) s.wait -= DT7;
  else if (Math.abs(z - s.tgt) < 0.03 && Math.abs(s.v) < 0.05) { s.tgt = s.tgt === XB ? XA : XB; s.wait = 0.5; s.trips++; }
  let vc = s.wait > 0 ? 0 : clampv(KP7 * (s.tgt - z), -VMAX7, VMAX7);
  s.q.push({ v: vc, ts: s.t, at: s.t + (s.fault === 4 && s.injected ? DELAY7 : 0) });
  while (s.q.length && s.q[0].at <= s.t + 1e-9) { let m = s.q.shift(); if (m.ts >= s.lastTs) { s.lastV = m.v; s.lastTs = m.ts; } }
  s.zs.push(z); s.vs.push(s.v * DT7); if (s.zs.length > 31) { s.zs.shift(); s.vs.shift(); }
  // ---- 気づく仕組み（4 つの信号を毎コマ計算。どれか 1 つでもしきい値を越えたら対応）
  let sigs = [0, s.zs.length > 30 ? Math.abs(s.zs[30] - s.zs[0] - sumOf(s.vs.slice(1))) : 0, Math.abs(s.cupD),
    sepNeed(Math.abs(s.v)) - Math.hypot(s.x - s.pers[0], s.pers[1]), s.t - s.lastTs];
  s.signal = s.fault > 0 ? sigs[s.fault] : Math.max(sigs[1] / THR7[1], sigs[2] / THR7[2], sigs[4] / THR7[4]);
  let fire = sigs[1] > THR7[1] || sigs[2] > THR7[2] || sigs[3] > THR7[3] || sigs[4] > THR7[4];
  if (fire) s.alarms++;
  if (s.det && fire) {
    if (s.detT < 0 && s.injected) s.detT = s.t - (s.fault === 2 ? s.slipT : s.t0);   // ② はすべり始めてから
    if (sigs[2] > THR7[2]) s.accLim = ACC7 / 3; else s.mode = 'stop';
  } else if (s.det && s.mode === 'stop' && (s.fault === 3 || s.fault === 4) && sigs[3] < -0.3 && sigs[4] < 0.05) s.mode = 'run';   // ③④ は原因が消えたら動き出す
  // ---- ロボットの動き（命令の速さへ、加速の上限つき）とコップ
  let want = s.mode === 'stop' ? 0 : s.lastV, lim = s.mode === 'stop' ? BRK7 : s.accLim;
  let a = clampv((want - s.v) / DT7, -lim, lim); s.v += a * DT7; s.x += s.v * DT7; s.a = a;
  let fr = s.mu * GRAV;                   // コップ：トレイとの摩擦で動く。すべっていなければ、加速度が μg を越えたときだけすべり出す
  if (s.cupU === 0 && Math.abs(a) > fr) s.cupU = -(a - Math.sign(a) * fr) * DT7;
  else if (s.cupU !== 0) { let u = s.cupU + (-a - Math.sign(s.cupU) * fr) * DT7; s.cupU = Math.sign(u) !== Math.sign(s.cupU) ? 0 : u; }
  s.cupD += s.cupU * DT7; if (s.cupU !== 0 && s.slipT < 0) s.slipT = s.t;
  // ---- 被害
  if (!s.harm) {
    if ((s.x < 0.3 || s.x > 9.7) && Math.abs(s.v) > 0.05) s.harm = '壁にぶつかった';
    else if (Math.abs(s.cupD) > 0.12) s.harm = 'コップが落ちた';
    else if (Math.abs(s.x - s.pers[0]) < 0.5 && s.pers[1] < 0.45 && Math.abs(s.v) > 0.05) s.harm = '人にぶつかった';
    if (s.harm) s.harmT = s.t;
  }
  s.x = clampv(s.x, 0.3, 9.7); if (s.x === 0.3 || s.x === 9.7) s.v = 0;
}
function runFor(f, det, n, seed) { rngPush(seed || 700 + f); let s = newSim7(f, det); for (let k = 0; k < n; k++) step7(s); rngPop(); return s; }
function measureAll() { let out = []; for (let f = 1; f <= 4; f++) { let on = runFor(f, true, 900), off = runFor(f, false, 900); out.push({ detT: on.detT, harmOn: on.harm, harmOff: off.harm }); } return out; }
function restart7(f) { fault7 = f; rngPush(700 + f); sim7 = newSim7(f, detOn); rngPop(); sig7 = []; }

function draw() {
  navyBoard();
  hudTitle('失敗の種類：故障を 1 つずつ入れて、何が起きるか・どう気づくか', '1〜4 故障を入れて最初から　0 故障なし　D 気づく仕組み あり ⇔ なし　R 最初から');
  rngPush(9000 + frameCount); if (!sim7.harm || sim7.t - sim7.harmT < 1.5) step7(sim7); rngPop();
  sig7.push(sim7.signal); if (sig7.length > 600) sig7.shift();
  // ---- 廊下（上から見た図）
  let sx = (x) => 50 + x * 72, sy = (y) => 250 - y * 55;
  noStroke(); fill(...PANEL); rect(sx(0), sy(0.6), 720, 0.6 * 55 * 2);
  hazardRect(sx(0) - 14, sy(0.6), 14, 66, AMB, 8); hazardRect(sx(10), sy(0.6), 14, 66, AMB, 8);
  for (let [x, l] of [[XA, 'A'], [XB, 'B']]) { stroke(...DIMC); strokeWeight(1); dashLine(sx(x), sy(0.6), sx(x), sy(-0.6), 4, 4); note(l, sx(x) - 4, sy(-0.6) + 18, DIMC, 14); }
  noStroke(); fill(...(sim7.mode === 'stop' ? AMB : SKY)); rect(sx(sim7.x) - 22, sy(0) - 18, 44, 36, 5);
  fill(...INK); rect(sx(sim7.x + sim7.cupD) - 7, sy(0) - 9, 14, 18, 3);
  if (sim7.fault === 1 && sim7.injected) { noFill(); stroke(...CORAL); strokeWeight(2); rect(sx(sim7.stuckZ) - 22, sy(0) - 18, 44, 36, 5); note('センサの値', sx(sim7.stuckZ) - 28, sy(0) + 34, CORAL, 12); }
  noStroke(); fill(...LILAC); circle(sx(sim7.pers[0]), sy(sim7.pers[1]), 26); fill(...BG); textSize(11); textAlign(CENTER, CENTER); text('人', sx(sim7.pers[0]), sy(sim7.pers[1]));
  let st = sim7.harm ? '× ' + sim7.harm : sim7.mode === 'stop' ? '止まっている（気づいて対応）' : sim7.accLim < ACC7 ? 'やさしい加速で運転中' : '運転中';
  note(NAMES7[fault7] + '　気づく仕組み ' + (detOn ? 'あり' : 'なし') + '　→ ' + st, 820, 160, sim7.harm ? CORAL : sim7.mode === 'stop' ? AMB : GRN, 16);
  note('経過 ' + fmtN(sim7.t, 1) + ' 秒　往復 ' + sim7.trips + '　' + (sim7.injected ? '故障は ' + fmtN(sim7.t0, 1) + ' 秒に入った' : fault7 ? '故障はまだ（' + (fault7 === 3 ? 'A を出てすぐ' : T07 + ' 秒ごろ') + '）' : ''), 820, 188, DIMC, 13);
  if (sim7.detT >= 0) note('気づくまで ' + fmtN(sim7.detT, 2) + ' 秒', 820, 214, GRN, 15);
  note('四角 = ロボット、白 = コップ（ずれて見える）、黄色 = 止まっている', 820, 244, DIMC, 12);
  // ---- 表（どの故障も、起動時に「あり」「なし」でシミュレーションした結果）
  let cols = [40, 210, 470, 790, 930], ty = 320;
  stroke(...LINEC); strokeWeight(1); line(40, ty + 8, 1240, ty + 8);
  ['故障', '気づかないと', 'どう気づくか', '気づくまで', '対応'].forEach((h, i) => note(h, cols[i], ty, INK, 14));
  for (let f = 1; f <= 4; f++) {
    let y = ty + 26 + (f - 1) * 54, m = table7[f - 1], on = f === fault7;
    if (on) { noStroke(); fill(...PANEL); rect(34, y - 18, 1212, 50, 6); }
    note(NAMES7[f], cols[0], y, on ? AMB : INK, 14); note(WHAT7[f], cols[1], y, DIMC, 13); note('（試すと：' + (m.harmOff || '何も起きない') + '）', cols[1], y + 20, CORAL, 12);
    note(HOW7[f], cols[2], y, DIMC, 13); note(m.detT >= 0 ? fmtN(m.detT, 2) + ' 秒' : '—', cols[3], y, GRN, 14);
    note(ACT7[f], cols[4], y, DIMC, 13); note('（あり：' + (m.harmOn || '被害なし ✓') + '）', cols[4], y + 20, m.harmOn ? CORAL : GRN, 12);
  }
  // ---- 信号のグラフ
  let thr = fault7 ? THR7[fault7] : 1, lo = fault7 === 3 ? -2 : 0, hi = fault7 === 3 ? 1 : fault7 ? THR7[fault7] * 4 : 2;
  let g = { x: 80, y: 600, w: 760, h: 130, x0: 0, x1: 600, y0: lo, y1: hi };
  plotAxes(g, '最後の 10 秒', fault7 ? '気づくための信号（' + HOW7[fault7] + '）' : '3 つの信号 ÷ しきい値 のいちばん大きいもの（1 を越えたら警報）', [], [lo, thr, hi].map((v) => +v.toFixed(3)));
  stroke(...AMB); strokeWeight(1.5); dashLine(g.x, gY(g, thr), g.x + g.w, gY(g, thr), 6, 4);
  drawCurve(g, sig7, SKY, 2);
  note('点線 = しきい値', 870, 640, AMB, 13); note('故障なしで警報が鳴った回数（まちがい）：' + (fault7 === 0 ? sim7.alarms : '—'), 870, 666, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (['0', '1', '2', '3', '4'].includes(key)) restart7(+key);
  if (key === 'd' || key === 'D') { detOn = !detOn; restart7(fault7); }
  if (key === 'r' || key === 'R') restart7(fault7);
  return false;
}

// やってみよう
// 1. D で気づく仕組みを切って、1〜4 を順に入れよう。どれがいちばん危ない？
// 2. ① のしきい値 ★ THR7[1] を 0.02 にすると何が起きる？（故障なしでも警報が鳴る）
// 3. ③ は人の速さを 1.6 m/s と見積もっている。2.5 m/s で飛び出す人がいたら？
// 4. 5 つめの故障を考えよう（モータが弱る、電池が減る…）。どんな信号で気づける？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok0 = runFor(0, true, 1500);
  check('故障なし（25 秒）：警報は一度も鳴らず（まちがいの警報 0）、被害もなく、2 回以上往復する', ok0.alarms === 0 && !ok0.harm && ok0.trips >= 2);
  check('故障なしでは、コップは一度もすべらない（ずれ = ちょうど 0）', ok0.cupD === 0);
  let det = [1, 2, 3, 4].map((f) => runFor(f, true, 900));
  check('4 つの故障とも、起きてから 50 コマ（0.83 秒）以内に気づく（② はすべり始めてから）', det.every((s) => s.detT >= 0 && s.detT <= 50 * DT7 + 1e-9));
  check('気づく仕組みありなら、4 つとも被害なし（15 秒）', det.every((s) => !s.harm));
  let off = [1, 2, 3, 4].map((f) => runFor(f, false, 900));
  check('気づく仕組みなしでは、4 つとも被害が出る（壁・コップ・人・壁）', off.every((s) => !!s.harm));
  reportSelfTest();
}

// ==================================================
// ここから下は「安全の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（安全標識：濃い紺の地に白い文字、黄色 = 注意、緑 = 安全。色だけでなく形や線でも区別する）
const BG = [11, 22, 40];                 // 背景（濃い紺）
const INK = [236, 240, 246];             // 文字（白）
const AMB = [255, 194, 51], GRN = [60, 203, 138], SKY = [120, 186, 250], CORAL = [255, 120, 100], LILAC = [190, 160, 250];
const DIMC = [140, 154, 176], PANEL = [20, 35, 60], LINEC = [58, 78, 110], GRIDC = [17, 31, 53];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function navyBoard() {                  // 紺の地にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hazardRect(x, y, w, h, col, gap, round) {   // 黄色と紺のしま模様（立ち入り禁止の印）。しまは長方形（round なら円）の中だけ
  if (!(w > 1 && h > 1)) return;
  push(); let ctx = drawingContext; ctx.save(); ctx.beginPath();
  if (round) ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI); else ctx.rect(x, y, w, h);
  ctx.clip();
  noStroke(); fill(...BG); rect(x, y, w, h);
  stroke(...(col || AMB)); strokeWeight((gap || 16) * 0.45);
  for (let s = -h; s < w + h; s += gap || 16) line(x + s, y + h, x + s + h, y);
  ctx.restore(); pop();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
