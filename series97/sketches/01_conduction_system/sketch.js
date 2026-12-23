// ============================================
// 01 刺激伝導系 ─ 心臓の拍は、右心房の「洞結節」から始まる。興奮は 心房 → 房室結節 → ヒス束 → 脚・プルキンエ線維 → 心室 の順に伝わる。
// それぞれの部分を「長さ [mm] ÷ 伝わる速さ [m/s] = かかる時間 [ms]」の模型にして、時間の図（距離と時間のグラフ、ラダー図、心電図）にする。
// 房室結節はわずか数 mm なのに、いちばん時間がかかる（心房が血液を送り終わるのを待つ）。心電図の PR 間隔 = 心室が興奮を始めるまでの時間の合計。
// 長さと速さは教科書に書かれる目安の値。「伝わらない拍」は模型で、心電図もここで合成したもの（本物の記録ではない）
// ↑↓ 房室結節の速さ　← → 心拍数　B 伝わり方の模型を切りかえ（全部伝わる／だんだん遅れて抜ける／1 回おき）　スペース 止める　S 画像を保存
// ============================================

const SEGS1 = [                          // ★ 長さ [mm] と速さ [m/s]（目安の値）
  { name: '心房の筋肉', len: 40, spd: 0.8 },
  { name: '房室結節', len: 4, spd: 0.05 },
  { name: 'ヒス束', len: 15, spd: 1.5 },
  { name: '脚・プルキンエ線維', len: 70, spd: 3.5 },
  { name: '心室の筋肉', len: 40, spd: 0.5 },
];
const SLOW1 = 0.3;                       // ★ 時間の進む速さ（1 = 本物と同じ）
const WENCK_STEP = 60;                   // ★「だんだん遅れる」模型で、1 拍ごとにのびる遅れ [ms]
const MODES1 = ['全部伝わる', 'だんだん遅れて 4 回に 1 回抜ける（模型）', '1 回おきにしか伝わらない（模型）'];
let hr1 = 66, mode1 = 0, tNow1 = 0.5, paused1 = false, segCols1 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  segCols1 = [AMBC, REDC, VIOC, CYANC, GRNC];
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 模型
function segDelay(s) { return s.len / s.spd; }                    // mm ÷ (m/s) = ms
function prInterval(extra) { let s = extra || 0; for (let i = 0; i < 4; i++) s += segDelay(SEGS1[i]); return s; }   // 心室が興奮を始めるまで [ms]
function beatPlan(k, m) {                // k 拍目：房室結節でよぶんにかかる時間 [ms] と、心室へ伝わるかどうか
  if (m === 1) { let j = ((k % 4) + 4) % 4; return { extra: j * WENCK_STEP, pass: j < 3 }; }
  if (m === 2) return { extra: 0, pass: k % 2 === 0 };
  return { extra: 0, pass: true };
}
function reachAt(tau, extra) {           // 洞結節が興奮してから tau [ms] 後、興奮はどこにいるか → [部分の番号, その中での進み 0〜1]
  for (let i = 0; i < 5; i++) {
    let d = segDelay(SEGS1[i]) + (i === 1 ? extra || 0 : 0);
    if (tau < d) return [i, Math.max(0, tau / d)];
    tau -= d;
  }
  return [5, 0];
}
function beatWaves(pr, pass) {           // その拍の心電図の山：P の始まりを「QRS の始まり − PR」に置く。伝わらない拍は P だけ
  let q0 = ECG_WAVES[1].c - ECG_WAVES[1].h, wv = wavesWith({ P: { c: q0 - pr / 1000 + ECG_WAVES[0].h } });
  return pass ? wv : wv.filter((w) => w.name === 'P');
}
function ecgAt1(t, rr, m, extraBase) {   // 時刻 t [s] の II 誘導（洞結節は k·rr に興奮する）
  let k0 = Math.floor(t / rr), s = 0;
  for (let k = k0 - 2; k <= k0 + 1; k++) {
    let pl = beatPlan(k, m), pr = prInterval(pl.extra), q0 = ECG_WAVES[1].c - ECG_WAVES[1].h;
    s += ecgBeat(t - (k * rr + pr / 1000 - q0), 1, beatWaves(pr, pl.pass));
  }
  return s;
}
function measurePr(wv) {                 // 合成した 1 拍から PR を測る（1000 Hz。P の始まり → QRS の始まり）[ms]
  let on = [], prev = false, quiet = 99;
  for (let i = -600; i <= 400; i++) {
    let act = Math.abs(ecgBeat(i / 1000, 1, wv)) > 2e-6;
    if (act && !prev && quiet > 3) on.push(i - 1);
    quiet = act ? 0 : quiet + 1; prev = act;
  }
  return on.length >= 2 ? on[1] - on[0] : NaN;
}

function draw() {
  monitorBg();
  hudTitle('刺激伝導系：興奮が心臓を伝わる道すじと、かかる時間', '↑↓ 房室結節の速さ　← → 心拍数　B 伝わり方の模型を切りかえ　スペース 止める／動かす　S 画像を保存');
  if (!paused1) tNow1 += SLOW1 * Math.min(deltaTime, 50) / 1000;
  let rr = 60 / hr1, k = Math.floor(tNow1 / rr), pl = beatPlan(k, mode1), tau = (tNow1 - k * rr) * 1000;
  drawHeart1(tau, pl);
  drawDistance1(tau, pl);
  drawLadder1(rr);
  // ---- 数値
  let pr = prInterval(pl.extra);
  note('伝わり方：' + MODES1[mode1], 60, 668, mode1 ? REDC : INK, 15);
  note('心拍数 ' + hr1 + ' /分（洞結節が ' + fmtN(rr * 1000, 0) + ' ms ごとに興奮）　　房室結節の速さ ' + fmtN(SEGS1[1].spd, 3) + ' m/s', 60, 694, INK, 14);
  note('この拍の PR 間隔 = ' + [0, 1, 2, 3].map((i) => fmtN(segDelay(SEGS1[i]) + (i === 1 ? pl.extra : 0), 0)).join(' + ') + ' = ' + fmtN(pr, 0) + ' ms' + (pl.pass ? '' : '　→ 房室結節で止まり、心室へ伝わらない（模型）'), 60, 720, pl.pass ? CYANC : REDC, 15);
  note('目安として教科書に書かれる PR 間隔は 120〜200 ms', 60, 744, DIMC, 13);
  toyNote(); drawSelfTest();
}

// ---- 左：心臓の模式図（正面から見た形。左が右心房・右心室）
function drawHeart1(tau, pl) {
  let rc = reachAt(tau, pl.extra), si = rc[0], fr = rc[1], blocked = !pl.pass;
  if (blocked && si >= 2) { si = 9; }    // 伝わらない拍：房室結節より先へは進まない
  let ctx = drawingContext, lit = (i) => si !== 9 && (si > i || (si === i && fr > 0));
  // 心房
  stroke(...LINEC); strokeWeight(2); fill(...PANEL); ellipse(215, 245, 170, 140); ellipse(385, 240, 160, 130);
  let aFade = tau < 260 ? 1 : Math.max(0, 1 - (tau - 260) / 120);
  if (tau >= 0 && aFade > 0) {
    ctx.save(); ctx.beginPath(); ctx.ellipse(215, 245, 84, 69, 0, 0, 2 * Math.PI); ctx.ellipse(385, 240, 79, 64, 0, 0, 2 * Math.PI); ctx.clip();
    noStroke(); fill(AMBC[0], AMBC[1], AMBC[2], 120 * aFade); circle(175, 195, 2 * 330 * Math.min(1, tau / segDelay(SEGS1[0]) * 0.8));
    ctx.restore();
  }
  // 心室
  let vx = [140, 460, 478, 300, 122], vy = [335, 335, 440, 630, 440];
  stroke(...LINEC); strokeWeight(2); fill(...PANEL); beginShape(); for (let i = 0; i < 5; i++) vertex(vx[i], vy[i]); endShape(CLOSE);
  let tV = prInterval(pl.extra), vAmt = blocked ? 0 : clampv((tau - tV) / segDelay(SEGS1[4]), 0, 1), vFade = tau < tV + 330 ? 1 : Math.max(0, 1 - (tau - tV - 330) / 120);
  if (vAmt > 0 && vFade > 0) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(vx[0], vy[0]); for (let i = 1; i < 5; i++) ctx.lineTo(vx[i], vy[i]); ctx.closePath(); ctx.clip();
    noStroke(); fill(GRNC[0], GRNC[1], GRNC[2], 110 * vFade); rect(110, 630 - 300 * vAmt, 380, 300 * vAmt);
    ctx.restore();
  }
  // 伝導路：ヒス束 → 左右の脚 → プルキンエ線維
  let his = [[300, 322], [300, 378]], legs = [[[300, 378], [276, 560], [165, 425]], [[300, 378], [324, 560], [440, 425]]];
  pathPart1(his, lit(2) ? (si === 2 ? fr : 1) : 0, VIOC);
  for (let lg of legs) pathPart1(lg, lit(3) ? (si === 3 ? fr : 1) : 0, CYANC);
  // 洞結節と房室結節
  noStroke(); fill(...(tau < 60 ? AMBC : DIMC)); circle(175, 195, tau < 60 ? 22 : 16);
  let avOn = si === 1 || (blocked && tau >= segDelay(SEGS1[0]) && tau < segDelay(SEGS1[0]) + 200);
  fill(...(avOn ? REDC : DIMC)); circle(300, 322, avOn ? 24 : 16);
  if (blocked && avOn) { stroke(...REDC); strokeWeight(3); line(286, 344, 314, 344); }
  note('洞結節', 96, 168, AMBC, 14); note('右心房', 186, 290, DIMC, 13); note('左心房', 368, 286, DIMC, 13);
  note('房室結節', 318, 318, REDC, 14); note('ヒス束', 312, 362, VIOC, 13);
  note('右心室', 196, 470, DIMC, 13); note('左心室', 352, 470, DIMC, 13); note('脚・プルキンエ線維', 330, 600, CYANC, 13);
  let nm = si === 9 ? '房室結節で止まった（模型）' : si < 5 ? SEGS1[si].name + ' を伝わっている' : '次の拍を待っている';
  note('洞結節の興奮から ' + fmtN(tau, 0) + ' ms：' + nm, 60, 124, si === 9 ? REDC : INK, 15);
}
function pathPart1(pts, frac, col) {     // 折れ線を、うすい色で全部 + 進んだ分だけ明るく
  stroke(...LINEC); strokeWeight(4); polyline(pts);
  if (frac <= 0) return;
  let total = 0, lens = [];
  for (let i = 1; i < pts.length; i++) { lens.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); total += lens[i - 1]; }
  let left = total * Math.min(1, frac), out = [pts[0]];
  for (let i = 1; i < pts.length && left > 0; i++) {
    let f = Math.min(1, left / lens[i - 1]); out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]); left -= lens[i - 1];
  }
  stroke(...col); strokeWeight(4); polyline(out);
}

// ---- 右上：距離と時間のグラフ（傾き = 速さ。房室結節はほとんど水平）
function drawDistance1(tau, pl) {
  let total = prInterval(pl.extra) + segDelay(SEGS1[4]), g = { x: 640, y: 150, w: 590, h: 190, x0: 0, x1: Math.max(260, Math.ceil(total / 20) * 20), y0: 0, y1: 180 };
  plotAxes(g, '洞結節の興奮からの時間 [ms]', '伝わった道のり [mm]（傾き = 速さ）', [0, 50, 100, 150, 200, 250].filter((v) => v <= g.x1), [0, 50, 100, 150]);
  let t = 0, d = 0;
  for (let i = 0; i < 5; i++) {
    let dl = segDelay(SEGS1[i]) + (i === 1 ? pl.extra : 0), s = SEGS1[i];
    if (!pl.pass && i >= 2) break;
    stroke(...segCols1[i]); strokeWeight(3); line(gX(g, t), gY(g, d), gX(g, t + dl), gY(g, d + s.len));
    note(s.name + '　' + s.len + ' mm ÷ ' + s.spd + ' m/s = ' + fmtN(segDelay(s), 0) + ' ms' + (i === 1 && pl.extra ? '（+ ' + pl.extra + ' ms）' : ''), g.x + 14, g.y + 22 + i * 18, segCols1[i], 12);
    t += dl; d += s.len;
  }
  let rc = reachAt(tau, pl.extra);
  if (rc[0] < 5 && (pl.pass || rc[0] < 2)) {
    let tt = 0, dd = 0; for (let i = 0; i < rc[0]; i++) { tt += segDelay(SEGS1[i]) + (i === 1 ? pl.extra : 0); dd += SEGS1[i].len; }
    noStroke(); fill(...INK); circle(gX(g, tau), gY(g, dd + SEGS1[rc[0]].len * rc[1]), 10);
  }
  let xp = gX(g, prInterval(pl.extra));
  if (pl.pass) { stroke(...CYANC); strokeWeight(1); line(xp, g.y, xp, g.y + g.h); note('PR', xp + 5, g.y + 16, CYANC, 13); }
}

// ---- 右下：ラダー図（A = 心房、AV = 房室結節、V = 心室）と、同じ時間の心電図
function drawLadder1(rr) {
  let span = 4.2, t0 = tNow1 - span * 0.8, x0 = 640, w = 590, yA = 420, yV = 500, X = (t) => x0 + (t - t0) / span * w;
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x0, yA - 14, w, yV - yA + 28);
  stroke(...FAINT); line(x0, yA + 12, x0 + w, yA + 12); line(x0, yV - 12, x0 + w, yV - 12);
  noteR('A', x0 - 8, yA + 6, AMBC, 13); noteR('AV', x0 - 8, (yA + yV) / 2 + 5, REDC, 13); noteR('V', x0 - 8, yV + 4, GRNC, 13);
  note('ラダー図：縦線 = 心房・心室の興奮、斜めの線 = 房室結節を通る時間（× = 伝わらない）', x0, yA - 22, DIMC, 12);
  drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(x0, yA - 14, w, 240); drawingContext.clip();
  for (let k = Math.floor(t0 / rr) - 1; k <= Math.floor(tNow1 / rr); k++) {
    let pl = beatPlan(k, mode1), ta = k * rr, t1 = ta + segDelay(SEGS1[0]) / 1000, t2 = t1 + (segDelay(SEGS1[1]) + pl.extra) / 1000, tv = ta + prInterval(pl.extra) / 1000;
    let cut = (t) => Math.min(t, tNow1);
    if (ta > tNow1) continue;
    stroke(...AMBC); strokeWeight(2.5); line(X(ta), yA - 12, X(ta), yA + 12);
    if (t1 < tNow1) {
      let f = (cut(t2) - t1) / (t2 - t1), xe = X(t1) + (X(t2) - X(t1)) * f, ye = yA + 12 + (yV - yA - 24) * f;
      if (!pl.pass) { f = Math.min(f, 0.5); xe = X(t1) + (X(t2) - X(t1)) * f; ye = yA + 12 + (yV - yA - 24) * f; }
      stroke(...REDC); strokeWeight(2); line(X(t1), yA + 12, xe, ye);
      if (!pl.pass && cut(t2) - t1 >= (t2 - t1) * 0.5) { line(xe - 5, ye - 5, xe + 5, ye + 5); line(xe - 5, ye + 5, xe + 5, ye - 5); }
    }
    if (pl.pass && tv < tNow1) { stroke(...GRNC); strokeWeight(2.5); line(X(tv), yV - 12, X(tv), yV + 12); }
  }
  drawingContext.restore();
  let g = { x: x0, y: 540, w: w, h: 100, x0: t0, x1: t0 + span, y0: -0.5, y1: 1.3 };
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  let pts = [];
  for (let px = 0; px <= w * 0.8; px += 1.5) { let t = t0 + px / w * span; pts.push([x0 + px, gY(g, ecgAt1(t, rr, mode1))]); }
  stroke(...GRNC); strokeWeight(2); polyline(pts);
  note('心電図（II 誘導、模型）[mV]', x0 + 6, g.y + 16, DIMC, 12);
  stroke(...DIMC); strokeWeight(1); line(X(tNow1), yA - 14, X(tNow1), g.y + g.h);
}

function keyPressed() {
  if (key === UP_ARROW) SEGS1[1].spd = clampv(+(SEGS1[1].spd + 0.005).toFixed(3), 0.02, 0.1);
  if (key === DOWN_ARROW) SEGS1[1].spd = clampv(+(SEGS1[1].spd - 0.005).toFixed(3), 0.02, 0.1);
  if (key === LEFT_ARROW) hr1 = clampv(hr1 - 2, 40, 100);
  if (key === RIGHT_ARROW) hr1 = clampv(hr1 + 2, 40, 100);
  if (key === 'b' || key === 'B') mode1 = (mode1 + 1) % 3;
  if (key === ' ') paused1 = !paused1;
  if (key === 's' || key === 'S') saveCanvas('conduction_system', 'png');
  return false;
}

// やってみよう
// 1. 距離と時間のグラフで、いちばん傾きが急なのはどこ？ いちばん平らなのは？ 速さは何倍ちがう？
// 2. ↓ で房室結節を遅くしよう。PR 間隔が 200 ms をこえるのは、速さがいくつのとき？ 心電図のどこがのびる？
// 3. B で「だんだん遅れて抜ける」模型にして、ラダー図の斜めの線と、心電図の P と QRS の間を見くらべよう
// 4. ★ SEGS1 のプルキンエ線維の速さを 3.5 から 0.5（心室の筋肉と同じ）にすると、PR は何 ms のびる？ なぜ速い線維が必要？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let d = SEGS1.map(segDelay), spd0 = SEGS1[1].spd;
  check('かかる時間 = 長さ ÷ 速さ：50・80・10・20・80 ms（手計算）', near(d[0], 50, 1e-9) && near(d[1], 80, 1e-9) && near(d[2], 10, 1e-9) && near(d[3], 20, 1e-9) && near(d[4], 80, 1e-9));
  check('心室までの 4 つの時間の合計 = 表示する PR 間隔（160 ms）', near(prInterval(0), d[0] + d[1] + d[2] + d[3], 1e-9) && near(prInterval(0), 160, 1e-9));
  let okPr = true;
  for (let ex of [0, 60, 120]) if (!(Math.abs(measurePr(beatWaves(prInterval(ex), true)) - prInterval(ex)) <= 2)) okPr = false;
  check('合成した心電図から測った PR（P の始まり → QRS の始まり）= 時間の合計（2 ms 以内、遅れ 0・60・120 ms）', okPr);
  check('房室結節はいちばん短い（4 mm）のに、PR 間隔の半分を占める', SEGS1.every((s) => s.len >= SEGS1[1].len) && near(d[1] / prInterval(0), 0.5, 1e-9));
  let mono = true, last = -1;
  for (let tau = 0; tau <= 250; tau += 0.5) { let r = reachAt(tau, 0), pos = r[0] + r[1]; if (pos < last - 1e-12) mono = false; last = pos; }
  let e1 = reachAt(50 - 1e-6, 0), e2 = reachAt(50 + 1e-6, 0), endV = reachAt(240 + 1e-6, 0);
  check('興奮の位置は時間とともに先へ進み、部分のつなぎ目でとぎれない（50 ms で心房 → 房室結節、240 ms で心室の終わり）', mono && e1[0] === 0 && e1[1] > 0.999 && e2[0] === 1 && e2[1] < 0.001 && endV[0] === 5);
  let v1 = 0, v2 = 0, inc = true;
  for (let k = 0; k < 400; k++) { let p1 = beatPlan(k, 1); if (p1.pass) v1++; if (beatPlan(k, 2).pass) v2++; if (k % 4 > 0 && k % 4 < 3 && !(p1.extra > beatPlan(k - 1, 1).extra)) inc = false; }
  check('模型：400 拍のうち「だんだん遅れて抜ける」は 300 拍、「1 回おき」は 200 拍が心室へ伝わる。遅れは抜けるまで増える', v1 === 300 && v2 === 200 && inc);
  SEGS1[1].spd = spd0 / 2; let pr2 = prInterval(0); SEGS1[1].spd = spd0;
  check('房室結節の速さを半分にすると、PR はちょうど 80 ms のびる（ほかは変わらない）', near(pr2 - prInterval(0), 80, 1e-9) && SEGS1[1].spd === spd0);
  reportSelfTest();
}

// ==================================================
// ここから下は「心臓と循環の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（心電図モニタの画面：濃い紺の地、赤 = 心臓・拍、水色 = 測った値、緑 = 波形）
const BGC = [9, 14, 26];                 // 背景（濃い紺）
const INK = [232, 236, 242];             // 文字（オフホワイト）
const REDC = [255, 98, 98], CYANC = [120, 220, 240], GRNC = [112, 232, 152], AMBC = [255, 198, 92], VIOC = [186, 160, 255];
const OKC = [112, 232, 152], BADC = [255, 98, 98];
const DIMC = [132, 148, 170], PANEL = [15, 23, 40], LINEC = [44, 60, 88], FAINT = [26, 38, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function monitorBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 心電図を合成する道具（心臓ベクトルの模型）
// 心臓の電気を、正面から見た平面の 1 本の矢印 H(t) で表す。H は P・Q・R・S・T の「なめらかな山」の和。
// 山 = 0.5·(1 + cos(π·(t − c)/h))（|t − c| < h のときだけ。c = 山の中心の時刻、h = 半分の幅）
// 時刻 t は R 波の頂点を 0 とする秒。a = 大きさ [mV]、ax = 向き [度]（右向きが 0°、下向きが +90°）
const ECG_WAVES = [
  { name: 'P', c: -0.160, h: 0.045, a: 0.15, ax: 50 },
  { name: 'Q', c: -0.030, h: 0.014, a: 0.12, ax: -130 },
  { name: 'R', c: 0.000, h: 0.022, a: 1.10, ax: 60 },
  { name: 'S', c: 0.030, h: 0.016, a: 0.25, ax: -110 },
  { name: 'T', c: 0.260, h: 0.090, a: 0.32, ax: 45 },
];
const LEAD_NAMES = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];
function hannBump(t, c, h) { let d = (t - c) / h; return d <= -1 || d >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * d)); }
function heartVec(t, wv, turnDeg) {    // 時刻 t の心臓ベクトル [mV]。turnDeg で全体を回す（電気軸を変える）
  let hx = 0, hy = 0;
  for (let w of wv || ECG_WAVES) {
    let b = hannBump(t, w.c, w.h); if (b === 0) continue;
    let th = (w.ax + (turnDeg || 0)) * Math.PI / 180;
    hx += w.a * b * Math.cos(th); hy += w.a * b * Math.sin(th);
  }
  return [hx, hy];
}
// アイントホーフェンの三角形：右手 RA・左手 LA・左足 LL を正三角形の頂点に置く。
// 電極の電位は「心臓ベクトル · 電極の方向」に比例。誘導は電位の差なので、I + III = II は作り方から必ず成り立つ
const LIMB_K = 1 / Math.sqrt(3);         // 誘導ベクトルの長さを 1 にする係数
const LIMB_DIR = [[-Math.sqrt(3) / 2, -0.5], [Math.sqrt(3) / 2, -0.5], [0, 1]];   // RA, LA, LL の方向（y は下向きが正）
function limbPot(hx, hy) { return LIMB_DIR.map((u) => LIMB_K * (hx * u[0] + hy * u[1])); }   // [ΦRA, ΦLA, ΦLL]
function leadsOf(hx, hy) {             // → [I, II, III, aVR, aVL, aVF]（mV）
  let [ra, la, ll] = limbPot(hx, hy);
  return [la - ra, ll - ra, ll - la, ra - (la + ll) / 2, la - (ra + ll) / 2, ll - (ra + la) / 2];
}
function ecgBeat(t, li, wv, turnDeg) { let h = heartVec(t, wv, turnDeg); return leadsOf(h[0], h[1])[li === undefined ? 1 : li]; }   // 1 拍ぶん（t は R からの秒）
function ecgRecord(beatList, fs, dur, li, turnDeg) {   // 拍のリスト [{ t: R の時刻, wv: 波の組（省略可） }] → 長さ dur 秒の記録（mV、fs Hz）
  let n = Math.round(dur * fs), out = new Float64Array(n);
  for (let b of beatList) {
    let i0 = Math.max(0, Math.ceil((b.t - 0.45) * fs)), i1 = Math.min(n - 1, Math.floor((b.t + 0.75) * fs));
    for (let i = i0; i <= i1; i++) out[i] += ecgBeat(i / fs - b.t, li, b.wv, turnDeg);
  }
  return out;
}
function wavesWith(changes) {          // もとの波の組を写して、一部だけ変える：wavesWith({ P: { a: 0 }, T: { c: 0.3 } })
  return ECG_WAVES.map((w) => Object.assign({}, w, changes[w.name] || {}));
}
function beatTimes(rr, t0) { let out = [], t = t0 || 0; for (let v of rr) { out.push(t); t += v; } return out; }   // RR 間隔の列 → R の時刻の列
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
