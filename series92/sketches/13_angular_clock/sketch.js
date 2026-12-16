// ============================================
// 13 方向で刻む時計 ─ ベクトルの計算は【古典】／重複度に変える使い方は【主張】
// 運動量 P = (s, r)（s = 横、r = 縦）の「時刻」を t(P) = s/r と決める。t は P の向きだけで決まる（長さを変えても同じ）。
// r(Q) = 0 の歩み Q（まっすぐ横向き）を足すと、r は変わらず、時刻は s(Q)/r(P) だけ進む。r(P) = 1 なら、ちょうど s(Q)。
// 【主張】OpenAI の原稿の構成では、この「向きの変化 = 横の運動量」という関係を使って、かけ算の前後の向きを見るだけで
//   かけた因子の横の運動量を測り、向きの変化を重複度（タグの数）に変える、とされる。ここはその理想形を、ベクトルの足し算で確かめるだけ
// クリック 歩み Q を足す（横向きだけ）　F 自由な向きの歩みに切りかえ　Z 1 歩もどす　R 最初から　S 画像を保存
// ============================================

const START13 = [1, 1];                  // ★ 出発の運動量 P0 = (s, r)
const DEMO13 = [[0.5, 0], [0.75, 0]];    // ★ 最初に入っている歩み（時刻 1 → 1.5 → 2.25）
let steps13 = [], free13 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  steps13 = DEMO13.map((q) => q.slice());
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function clockTime(p) { return p[0] / p[1]; }                       // t(P) = s/r
function pathOf(start, stepList) { let out = [start.slice()]; for (let q of stepList) { let p = out[out.length - 1]; out.push([p[0] + q[0], p[1] + q[1]]); } return out; }
function view13() { return { ox: 90, oy: height - 150, sc: Math.min(150, (width - 560) / 4.6) }; }
function scr13(p) { let v = view13(); return [v.ox + p[0] * v.sc, v.oy - p[1] * v.sc]; }

function draw() {
  boardBg();
  hudTitle('方向で刻む時計：時刻 t = s/r は、横向きの歩みで s(Q)/r だけ進む', 'クリック 歩み Q を足す　F 横向きだけ / 自由な向き　Z 1 歩もどす　R 最初から　S 画像を保存', 'ベクトルは【古典】／使い方は【主張】');
  let v = view13(), path = pathOf(START13, steps13), o = scr13([0, 0]);
  stroke(...LINEC); strokeWeight(1); line(o[0], o[1], o[0] + 4.7 * v.sc, o[1]); line(o[0], o[1], o[0], o[1] - 2.3 * v.sc);
  note('s（横の運動量）', o[0] + 4.7 * v.sc - 100, o[1] + 22, DIMC, 12); note('r', o[0] - 16, o[1] - 2.3 * v.sc + 10, DIMC, 12);
  stroke(...LINEC); drawingContext.setLineDash([4, 6]); let r1 = scr13([0, 1]); line(r1[0], r1[1], r1[0] + 4.7 * v.sc, r1[1]); drawingContext.setLineDash([]);
  note('r = 1', r1[0] + 4.7 * v.sc - 40, r1[1] - 6, DIMC, 12);
  for (let t = 0; t <= 4.5; t += 0.5) { let m = scr13([t, 1]); stroke(...DIMC); strokeWeight(1); line(m[0], m[1] - 4, m[0], m[1] + 4); if (t % 1 === 0) note('t=' + t, m[0] - 10, m[1] + 20, DIMC, 11); }
  // 原点からの向き（射線）と、r = 1 の線との交点 = 時刻
  path.forEach((p, i) => {
    let s = scr13(p), col = i === path.length - 1 ? YEL : SKY, tt = clockTime(p), hit = scr13([tt, 1]);
    stroke(col[0], col[1], col[2], 120); strokeWeight(1); if (p[1] > 0.02) { let far = scr13([p[0] * (2.3 / p[1]), 2.3]); line(o[0], o[1], far[0], far[1]); }
    noStroke(); fill(...col); circle(s[0], s[1], 12); if (p[1] > 0.02 && tt >= 0 && tt < 4.7) { noFill(); stroke(...col); circle(hit[0], hit[1], 9); }
    note('P' + i, s[0] + 8, s[1] - 10, col, 13);
  });
  for (let i = 0; i < steps13.length; i++) { let a = scr13(path[i]), b = scr13(path[i + 1]); stroke(...PINK); strokeWeight(2.5); arrowLine(a[0], a[1], b[0], b[1], 10); note('Q' + (i + 1), (a[0] + b[0]) / 2 - 8, (a[1] + b[1]) / 2 - 12, PINK, 12); }
  // マウスの位置の「次の歩み」
  let last = path[path.length - 1], mq = [(mouseX - v.ox) / v.sc - last[0], free13 ? (v.oy - mouseY) / v.sc - last[1] : 0];
  if (mouseX > v.ox && mouseX < v.ox + 4.7 * v.sc && mouseY > 110 && mouseY < height - 60 && steps13.length < 8) { let a = scr13(last), b = scr13([last[0] + mq[0], last[1] + mq[1]]); stroke(PINK[0], PINK[1], PINK[2], 120); strokeWeight(1.5); line(a[0], a[1], b[0], b[1]); }
  // 右：表
  let px = width - 450, py = 120; panelBox(px, py, 420, height - py - 50);
  note('歩み　　　　s(Q)　　　r(Q)　　　時刻 t　　　進み　　= s(Q)/r ？', px + 16, py + 28, CHALK, 13);
  note('P0', px + 16, py + 54, SKY, 13); note(fmtN(clockTime(path[0]), 4), px + 232, py + 54, SKY, 13);
  let allFlat = true;
  steps13.forEach((q, i) => {
    let y = py + 78 + i * 24, t0 = clockTime(path[i]), t1 = clockTime(path[i + 1]), adv = t1 - t0, expect = q[0] / path[i][1], flat = q[1] === 0, okk = flat && Math.abs(adv - expect) < 1e-9;
    if (!flat) allFlat = false;
    note('Q' + (i + 1), px + 16, y, PINK, 13); note(fmtN(q[0], 3), px + 86, y, CHALK, 13); note(fmtN(q[1], 3), px + 160, y, flat ? DIMC : BADC, 13); note(fmtN(t1, 4), px + 232, y, YEL, 13); note(fmtN(adv, 4), px + 310, y, CHALK, 13); note(okk ? '✓' : '✗', px + 384, y, okk ? OKC : BADC, 14);
  });
  let yb = py + 100 + Math.max(3, steps13.length) * 24, tot = steps13.reduce((a, q) => a + q[0], 0), tEnd = clockTime(last);
  note('横の運動量の合計 Σ s(Q) = ' + fmtN(tot, 4), px + 16, yb, PINK, 14);
  note('時計の進み t(終わり) − t(P0) = ' + fmtN(tEnd - clockTime(path[0]), 4), px + 16, yb + 24, YEL, 14);
  note(allFlat ? '横向きの歩みだけ（r = ' + fmtN(START13[1], 0) + ' のまま）なら、2 つは同じ ✓' : 'r(Q) ≠ 0 の歩みがあると、時計は s(Q) どおりには進まない', px + 16, yb + 48, allFlat ? OKC : BADC, 13);
  ['いま：' + (free13 ? '自由な向きの歩み（F で横向きだけに）' : '横向きの歩みだけ（F で自由な向きに）'), '', '時刻は「向き」だけで決まる。だから、かける前と', 'かけた後の向きを見れば、あいだに足された横の', '運動量がわかる。', '【主張】原稿では、この時計が一定以上進むためには', '「速い因子」が何個以上必要か、という形で、', '向きの変化を重複度に変えている'].forEach((s, i) => note(s, px + 16, yb + 84 + i * 20, i === 0 ? CHALK : i >= 5 ? YEL : DIMC, 13));
  drawSelfTest();
}
function mousePressed() {
  let v = view13(), path = pathOf(START13, steps13), last = path[path.length - 1];
  if (!(mouseX > v.ox && mouseX < v.ox + 4.7 * v.sc && mouseY > 110 && mouseY < height - 60) || steps13.length >= 8) return;
  let q = [(mouseX - v.ox) / v.sc - last[0], free13 ? (v.oy - mouseY) / v.sc - last[1] : 0];
  q = [Math.round(q[0] * 20) / 20, Math.round(q[1] * 20) / 20];        // 0.05 きざみにそろえる
  if (last[1] + q[1] < 0.2 || (q[0] === 0 && q[1] === 0)) return;      // r が 0 に近づく歩みは受けつけない（時刻が無限大になる）
  steps13.push(q);
}
function keyPressed() {
  if (key === 'f' || key === 'F') free13 = !free13;
  else if (key === 'z' || key === 'Z') steps13.pop();
  else if (key === 'r' || key === 'R') { steps13 = DEMO13.map((q) => q.slice()); free13 = false; }
  else if (key === 's' || key === 'S') saveCanvas('angular_clock', 'png');
  return false;
}

// やってみよう
// 1. 最初の例（Q1 = 0.5、Q2 = 0.75）で、時刻が 1 → 1.5 → 2.25 と進むのを表で確かめよう
// 2. R で戻してから、自分で横向きの歩みを足そう。「時計の進み」と「Σ s(Q)」はいつも同じ？
// 3. F で自由な向きにして、ななめの歩みを足そう。✗ がつくのはなぜ？ r が変わると 1 目もりの大きさが変わる
// 4. ★ START13 を [1, 2] にすると、横向きの歩みでも進みは s(Q) の半分になる。式 s(Q)/r(P) を確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let path = pathOf([1, 1], DEMO13);
  check('例：P0 = (1, 1) に Q1 = (0.5, 0)、Q2 = (0.75, 0) を足すと、時刻は 1 → 1.5 → 2.25', clockTime(path[0]) === 1 && clockTime(path[1]) === 1.5 && clockTime(path[2]) === 2.25);
  seedRng(1392); let ok1 = true, okR = true, okDir = true, nBad = 0;
  for (let i = 0; i < 100; i++) {
    let s0 = 4 * rnd() - 2, sq = 2 * rnd() - 1, r = 0.3 + 2 * rnd(), lam = 0.2 + 3 * rnd(), rq = 0.2 + rnd();
    if (Math.abs(clockTime([s0 + sq, 1]) - clockTime([s0, 1]) - sq) > 1e-12) ok1 = false;             // r(P) = 1、r(Q) = 0
    if (Math.abs(clockTime([s0 + sq, r]) - clockTime([s0, r]) - sq / r) > 1e-12) okR = false;         // 一般の r(P)、r(Q) = 0
    if (Math.abs(clockTime([lam * s0, lam * r]) - clockTime([s0, r])) > 1e-12) okDir = false;         // 長さを変えても同じ
    if (Math.abs(clockTime([s0 + sq, 1 + rq]) - clockTime([s0, 1]) - sq) > 1e-6) nBad++;              // r(Q) ≠ 0 なら一般にはずれる
  }
  check('r(P) = 1、r(Q) = 0 なら t(P + Q) − t(P) = s(Q)（種つきの乱数で 100 組、誤差 1e-12 未満）', ok1);
  check('一般の r(P) では、進みは s(Q)/r(P)（100 組）', okR);
  check('時刻は向きだけで決まる：t(λP) = t(P)（λ > 0、100 組）', okDir);
  check('r(Q) ≠ 0 の歩みでは、進みは s(Q) からずれる（100 組のうち ' + nBad + ' 組でずれた）', nBad >= 95);
  let many = pathOf([1, 1], [[0.25, 0], [0.5, 0], [-0.3, 0], [1.2, 0]]);
  check('横向きの歩みを 4 つ足すと、時計の進み = Σ s(Q) = 1.65', near(clockTime(many[4]) - 1, 1.65, 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「証明の骨組みの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板：深い緑の地、チョークの白・黄・ピンク・水色）
const BOARD = [22, 42, 36];              // 背景（黒板）
const CHALK = [238, 238, 228];           // 文字（白いチョーク）
const YEL = [246, 214, 92], PINK = [244, 150, 176], SKY = [136, 204, 232], OKC = [140, 224, 150], BADC = [255, 128, 112];
const DIMC = [158, 180, 168], PANEL = [30, 56, 48], LINEC = [72, 104, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub, tier) {       // 左上の見出し、操作の説明、右上に確かさの段（【古典】【主張】【読み】）
  textWrap(CHAR); noStroke(); fill(...CHALK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
  if (tier) { textSize(15); textAlign(RIGHT, BASELINE); fill(...YEL); text(tier, width - 30, 38); textAlign(LEFT, BASELINE); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function boardBg() { background(...BOARD); noStroke(); fill(96, 74, 52); rect(0, height - 6, width, 6); }   // 黒板と、下に木のふち
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
