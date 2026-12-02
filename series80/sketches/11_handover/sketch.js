// ============================================
// 11 物を手渡す ─ 横から見た図。ロボットの腕（左）が持っている物を、人の手（右から伸びてくる）に渡す。
// ロボットは手の位置を毎コマ見て、最近 12 コマに直線を当てはめて（最小二乗）速度を求め、少し先の手の位置を予測する。
// 予測した手の位置に「腕が間に合ういちばん早い時刻」の点を受け渡しの点にして、そこへ向かう
// はなす決まり：① 早すぎ（自分が点に着いたらはなす）② 遅すぎ（手が 1.5 秒止まってからはなす）③ 合わせる（手が物にふれて 0.2 秒止まったらはなす）
// 1 2 3 はなす決まり / A 自動の人 ⇔ マウス（マウスを押している間 = にぎる）/ スペース 次の人 / R 記録を消す
// ============================================

const L1H = 0.45, L2H = 0.4, VR11 = 0.45;     // ★ 腕の長さ（m）と、腕の先の速さの上限（m/s）
const R0 = [0.3, 0.25], H0 = [1.35, 0.05];    // 腕の先の待つ位置、人の手のふだんの位置（m、根元が原点）
const NFIT = 12, GRIP = 0.02;                 // ★ 速度を求めるコマ数、「手が物にふれた」とみなす距離（m）
const RULES = ['① 早すぎ：自分が着いたらはなす', '② 遅すぎ：手が 1.5 秒止まってからはなす', '③ 合わせる：手がふれて 0.2 秒止まったらはなす'];
let rule11 = 2, auto11 = true, tr11 = null, no11 = 0, log11 = [], stats11 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newTrial11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function minJerk(a, b, s) { s = clampv(s, 0, 1); let k = 10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }   // 人の手らしい、なめらかな動き
function personPlan(seed) { rngPush(seed); let p = { H1: [rndRange(0.55, 0.75), rndRange(0.2, 0.42)], ts: rndRange(0.3, 0.8), dur: rndRange(0.9, 1.4), patience: 0.8 }; rngPop(); return p; }
function newTrialState11(rule, plan) { return { rule, plan, t: 0, hand: H0.slice(), hist: [], grip: R0.slice(), obj: R0.slice(), held: 'robot', meet: R0.slice(), still: 0, near: 0, outcome: '', waitT: 0, retract: -1, objV: 0, gripping: false }; }
function fitVel(hist) {                  // 最近のコマの (時刻, 位置) に直線を当てはめる：傾き = 速度（最小二乗）
  let n = hist.length; if (n < 2) return [0, 0];
  let mt = 0, mx = 0, my = 0; for (let h of hist) { mt += h[0] / n; mx += h[1] / n; my += h[2] / n; }
  let stt = 0, stx = 0, sty = 0; for (let h of hist) { stt += (h[0] - mt) ** 2; stx += (h[0] - mt) * (h[1] - mx); sty += (h[0] - mt) * (h[2] - my); }
  return stt > 1e-12 ? [stx / stt, sty / stt] : [0, 0];
}
function reachable(p) { let r = Math.hypot(p[0], p[1]), rr = clampv(r, 0.12, L1H + L2H - 0.02); return r < 1e-9 ? [rr, 0] : [(p[0] * rr) / r, Math.max(0.02, (p[1] * rr) / r)]; }
function meetPoint(hand, vel, grip) {    // 予測した手の位置 hand + vel·τ に、腕が τ 以内に着ける いちばん小さい τ（1/60 秒きざみ）
  for (let k = 0; k <= 180; k++) { let tau = k / 60, q = reachable([hand[0] + vel[0] * tau, hand[1] + vel[1] * tau]); if (Math.hypot(q[0] - grip[0], q[1] - grip[1]) / VR11 <= tau) return { q, tau }; }
  return { q: reachable(hand), tau: 3 };
}
function handTarget(s) {                 // 自動の人：手を伸ばす → 待つ → 物をもらったら（あきらめたら）引っこめる
  let p = s.plan;
  if (s.retract >= 0) return minJerk(s.retractFrom, H0, (s.t - s.retract) / 0.8);
  return minJerk(H0, p.H1, (s.t - p.ts) / p.dur);
}
function step11(s, handPos, gripping) {
  s.t += 1 / 60; let old = s.hand; s.hand = handPos; s.gripping = gripping;
  s.hist.push([s.t, handPos[0], handPos[1]]); if (s.hist.length > NFIT) s.hist.shift();
  let vel = fitVel(s.hist), sp = Math.hypot(handPos[0] - old[0], handPos[1] - old[1]) * 60;
  if (s.held === 'robot') {
    let m = sp < 0.05 ? { q: reachable(handPos), tau: 0 } : meetPoint(handPos, vel, s.grip); s.meet = m.q;
    let dx = s.meet[0] - s.grip[0], dy = s.meet[1] - s.grip[1], d = Math.hypot(dx, dy), stepL = Math.min(d, VR11 / 60);
    if (s.t > s.plan.ts && d > 1e-9) { s.grip = [s.grip[0] + (dx / d) * stepL, s.grip[1] + (dy / d) * stepL]; }
    s.obj = s.grip.slice();
    let touch = Math.hypot(handPos[0] - s.obj[0], handPos[1] - s.obj[1]) < GRIP && gripping;
    s.still = touch && sp < 0.08 ? s.still + 1 / 60 : 0; if (touch) s.waitT += 1 / 60;
    let release = s.rule === 0 ? s.t > s.plan.ts + 0.3 && d < 0.01 : s.rule === 1 ? s.still >= 1.5 : s.still >= 0.2;
    if (s.rule === 1 && touch && s.retract >= 0 && Math.hypot(handPos[0] - s.grip[0], handPos[1] - s.grip[1]) > 0.01) { s.outcome = '引っぱり合い'; release = true; }
    if (release) { if (touch || s.outcome) { s.held = 'hand'; if (!s.outcome) s.outcome = '成功'; } else { s.held = 'none'; s.outcome = '落とした'; } }
  } else if (s.held === 'hand') s.obj = handPos.slice();
  else { s.objV -= 9.8 / 60; s.obj = [s.obj[0], Math.max(-0.35, s.obj[1] + s.objV / 60)]; }
}
function autoStep(s) {                   // 自動の人の 1 コマ（もらったら、または待ちくたびれたら引っこめる）
  let p = s.plan, there = s.t > p.ts + p.dur;
  if (s.retract < 0 && ((s.held === 'hand' && there) || (there && s.t > p.ts + p.dur + p.patience) || s.held === 'none')) { s.retract = s.t; s.retractFrom = s.hand.slice(); }
  step11(s, handTarget(s), s.t > p.ts + p.dur * 0.8);
}
function runAuto(rule, seed) { let s = newTrialState11(rule, personPlan(seed)); for (let k = 0; k < 600 && !s.outcome; k++) autoStep(s); return s; }
function newTrial11() { no11++; tr11 = newTrialState11(rule11, personPlan(1100 + no11)); }

function draw() {
  navyBoard();
  hudTitle('物を手渡す：手の位置を予測して、受け渡しの点とはなすタイミングを決める', '1 2 3 はなす決まり　A 自動の人 ⇔ マウス（マウスを押している間 = にぎる）　スペース 次の人　R 記録を消す');
  let ov = { x: 90, y: 520, s: 400 }, sx = (x) => ov.x + x * ov.s, sy = (y) => ov.y - y * ov.s;
  if (!tr11.outcome || tr11.t < 30) {
    if (auto11) autoStep(tr11);
    else step11(tr11, [clampv((mouseX - ov.x) / ov.s, -0.2, 1.6), clampv((ov.y - mouseY) / ov.s, -0.3, 0.9)], mouseIsPressed);
    if (tr11.outcome && !tr11.logged) { tr11.logged = true; let k = { '成功': 0, '落とした': 1, '引っぱり合い': 2 }[tr11.outcome]; stats11[rule11][k]++; log11.unshift([rule11, tr11.outcome, tr11.waitT]); log11.length = Math.min(6, log11.length); }
  }
  if (auto11 && tr11.outcome && tr11.retract >= 0 && tr11.t - tr11.retract > 1.5) newTrial11();
  // ---- 机と腕と手
  noStroke(); fill(...PANEL); rect(sx(-0.2), sy(0), 1.95 * ov.s, 14);
  fill(...LILAC, 90); rect(sx(1.55), sy(0.55), 0.14 * ov.s, 0.55 * ov.s, 10); circle(sx(1.62), sy(0.66), 0.16 * ov.s);   // 人の体（横から）
  stroke(...LINEC); strokeWeight(1); noFill(); arc(sx(0), sy(0), 2 * (L1H + L2H) * ov.s, 2 * (L1H + L2H) * ov.s, -Math.PI, 0);
  let q = ik2(tr11.grip[0], tr11.grip[1], L1H, L2H, -1), jp = fk2(q, L1H, L2H);
  stroke(...INK); strokeWeight(14); line(sx(0), sy(0), sx(jp[0][0]), sy(jp[0][1])); strokeWeight(10); line(sx(jp[0][0]), sy(jp[0][1]), sx(jp[1][0]), sy(jp[1][1]));
  noStroke(); fill(...DIMC); rect(sx(0) - 26, sy(0) - 18, 52, 22, 4);
  stroke(...GRN); strokeWeight(2); noFill(); let mq = tr11.meet; line(sx(mq[0]) - 8, sy(mq[1]) - 8, sx(mq[0]) + 8, sy(mq[1]) + 8); line(sx(mq[0]) - 8, sy(mq[1]) + 8, sx(mq[0]) + 8, sy(mq[1]) - 8);
  stroke(...LILAC); strokeWeight(16); line(sx(1.55), sy(0.25), sx(tr11.hand[0]), sy(tr11.hand[1]));
  noStroke(); fill(...LILAC); circle(sx(tr11.hand[0]), sy(tr11.hand[1]), tr11.gripping ? 22 : 30);
  fill(...AMB); rect(sx(tr11.obj[0]) - 10, sy(tr11.obj[1]) - 16, 20, 32, 4);
  let vel = fitVel(tr11.hist); stroke(...SKY); strokeWeight(2); arrowLine(sx(tr11.hand[0]), sy(tr11.hand[1]), sx(tr11.hand[0] + vel[0] * 0.4), sy(tr11.hand[1] + vel[1] * 0.4), 9);
  legend(ov.x - 50, ov.y + 50, [[GRN, '× = 受け渡しの点（予測した手に間に合ういちばん早い点）'], [SKY, '手の速度（直線の当てはめ）× 0.4 秒'], [AMB, '渡す物（黄色）'], [LILAC, '人の手（にぎると小さくなる）']]);
  // ---- 右：決まり、結果
  let rx = 800; panelBox(rx, 120, 450, 170);
  note('はなす決まり：' + RULES[rule11], rx + 16, 150, AMB, 15);
  note((auto11 ? '自動の人 ' + no11 + ' 人め' : 'マウスの手（押すとにぎる）') + '　時刻 ' + fmtN(tr11.t, 1) + ' 秒', rx + 16, 180, INK, 14);
  note('結果：' + (tr11.outcome || '受け渡し中…'), rx + 16, 212, tr11.outcome === '成功' ? GRN : tr11.outcome ? CORAL : INK, 17);
  note('手が物にふれていた時間：' + fmtN(tr11.waitT, 2) + ' 秒', rx + 16, 240, DIMC, 14);
  note('手の速さ（推定）' + fmtN(Math.hypot(vel[0], vel[1]), 2) + ' m/s', rx + 16, 266, DIMC, 14);
  note('決まりごとの結果（成功 / 落とした / 引っぱり合い）', rx, 330, INK, 15);
  for (let r = 0; r < 3; r++) { let st = stats11[r]; note(RULES[r].split('：')[0] + '　' + st[0] + ' / ' + st[1] + ' / ' + st[2], rx, 358 + r * 26, r === rule11 ? AMB : DIMC, 14); }
  note('最近の受け渡し', rx, 460, INK, 15);
  log11.forEach((l, i) => note(RULES[l[0]].split('：')[0] + '：' + l[1] + '（ふれていた ' + fmtN(l[2], 2) + ' 秒）', rx, 486 + i * 22, l[1] === '成功' ? GRN : CORAL, 13));
  note('早すぎ → 手が来る前にはなして落とす', rx, 640, DIMC, 13); note('遅すぎ → 人が待ちくたびれて引っぱる', rx, 662, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { rule11 = +key - 1; newTrial11(); }
  if (key === 'a' || key === 'A') { auto11 = !auto11; newTrial11(); }
  if (key === ' ') newTrial11();
  if (key === 'r' || key === 'R') { stats11 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; log11 = []; }
  return false;
}

// やってみよう
// 1. 1 2 3 を切りかえて、自動の人に 5 回ずつ渡そう。成功が多いのはどれ？
// 2. A でマウスの手にして、③ で受け取ろう。押す（にぎる）前にはなされることはある？
// 3. ★ NFIT を 3 にすると、速度の矢印はどう変わる？ 受け渡しの点はどうなる？
// 4. 人どうしで物を渡すとき、どうやってタイミングを合わせている？ 目・力・声…

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let h = []; for (let k = 0; k < NFIT; k++) h.push([k / 60, 1.2 - 0.5 * k / 60, 0.1 + 0.3 * k / 60]);
  let v = fitVel(h);
  check('等速で動く手：最小二乗の速度 = 本当の速度（−0.5, 0.3）m/s（1e-9）', near(v[0], -0.5, 1e-9) && near(v[1], 0.3, 1e-9));
  let ok = true; rngPush(111);
  for (let k = 0; k < 50; k++) { let r = rndRange(0.15, 0.8), a = rndRange(0.1, 3.0), p = [r * Math.cos(a), r * Math.sin(a)], q = ik2(p[0], p[1], L1H, L2H, 1), e = fk2(q, L1H, L2H)[1]; if (!near(e[0], p[0], 1e-9) || !near(e[1], p[1], 1e-9)) ok = false; }
  rngPop();
  check('腕の逆運動学 → 順運動学で、もとの点に戻る（届く 50 点、1e-9）', ok);
  let m = meetPoint([1.2, 0.3], [-0.5, 0], R0), ok2 = Math.hypot(m.q[0] - R0[0], m.q[1] - R0[1]) / VR11 <= m.tau + 1e-12;
  let prev = m.tau - 1 / 60, qp = reachable([1.2 - 0.5 * prev, 0.3]);
  check('受け渡しの点：腕はその時刻までに着ける。1 コマ前の時刻では間に合わない（いちばん早い）', ok2 && m.tau > 0 && Math.hypot(qp[0] - R0[0], qp[1] - R0[1]) / VR11 > prev);
  let seeds = [1, 2, 3, 4, 5].map((k) => 1100 + k), res = [0, 1, 2].map((r) => seeds.map((sd) => runAuto(r, sd).outcome));
  check('自動の人 5 人：③ 合わせる は 5 人とも成功', res[2].every((o) => o === '成功'));
  check('自動の人 5 人：① 早すぎ は落とすことがあり、② 遅すぎ は引っぱり合いになることがある', res[0].some((o) => o === '落とした') && res[1].some((o) => o === '引っぱり合い'));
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
// ---- 2 関節の腕（根元が原点）。順運動学と逆運動学（届かない点は届くいちばん近い点にする）
function fk2(q, l1, l2) { let x1 = l1 * Math.cos(q[0]), y1 = l1 * Math.sin(q[0]); return [[x1, y1], [x1 + l2 * Math.cos(q[0] + q[1]), y1 + l2 * Math.sin(q[0] + q[1])]]; }
function ik2(x, y, l1, l2, elbow) {
  let r = Math.hypot(x, y), lo = Math.abs(l1 - l2) + 1e-6, hi = l1 + l2 - 1e-6, rr = clampv(r, lo, hi);
  if (r < 1e-9) { x = rr; y = 0; } else { x *= rr / r; y *= rr / r; }
  let c2 = clampv((rr * rr - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1), q2 = (elbow || 1) * Math.acos(c2);
  return [Math.atan2(y, x) - Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2)), q2];
}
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
