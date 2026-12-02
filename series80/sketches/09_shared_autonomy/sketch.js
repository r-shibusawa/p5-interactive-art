// ============================================
// 09 人とロボットで分担（共有自律）─ 人がマウスでロボットの手先を動かす。ロボットは 08 と同じベイズ推定で「どの物を取りたいか」を推定し、
// 自信（いちばん大きい確率）に応じて手助けする：命令 = (1 − λ)·人の入力 + λ·目標へまっすぐの助け。λ = 強さ × 自信（4 択の 1/4 を 0 に直したもの）
// 手助けが強いと速く着くが、人の思いとちがう方へ勝手に動くことがある。弱いと思いどおりだが遅い。右は、手のふるえる「自動の人」で 16 回ずつ測った結果
// ↑↓ 手助けの強さ / A 自動の人 ⇔ マウス / 1〜4 自動の人の目標 / スペース もう一度 / R 記録を消す
// ============================================

const GOALS9 = [[0.12, 0.55], [0.35, 0.88], [0.88, 0.42], [0.72, 0.9]];   // ★ 物の位置（08 と同じ）
const GNAME9 = ['コップ', 'ボトル', 'スマホ', '本'];
const STRS = [0, 0.25, 0.5, 0.75, 1];    // ★ 手助けの強さの候補
const VMAX9 = 0.3, BETA9 = 8, START9 = [0.5, 0.1], REACH9 = 0.02;   // ★ 手先の速さの上限（m/s）、β、出発点、着いたとみなす距離
const NOISE9 = 0.25, USPD9 = 0.7;        // ★ 自動の人の手のふるえ（向きのゆらぎの強さ）と、手の速さ（上限の何倍か）
let sIdx = 2, auto9 = true, goal9 = 1, tri = null, eval9 = null, log9 = [], trialNo = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  eval9 = evaluate(); newTrial();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function gcol9(g) { return [SKY, AMB, GRN, LILAC][g]; }
function arbitration(post, strength) { let c = Math.max(...post), k = post.length; return clampv(strength * clampv((c - 1 / k) / (1 - 1 / k), 0, 1), 0, 1); }   // λ
function blendU(uUser, uHelp, lam) { return [(1 - lam) * uUser[0] + lam * uHelp[0], (1 - lam) * uUser[1] + lam * uHelp[1]]; }
function toward(p, g, vmax) { let dx = g[0] - p[0], dy = g[1] - p[1], d = Math.hypot(dx, dy), sp = Math.min(vmax, 3 * d); return d < 1e-9 ? [0, 0] : [(dx / d) * sp, (dy / d) * sp]; }
function newTrialState(g) { return { p: START9.slice(), walked: 0, t: 0, post: [0.25, 0.25, 0.25, 0.25], lam: 0, th: 0, g, uU: [0, 0], u: [0, 0], cosSum: 0, cosN: 0, done: false, reached: -1, path: [START9.slice()] }; }
function autoUser(s) {                    // 自動の人：目標へ向かうが、手の向きがゆらぐ（ゆっくり変わるノイズ）
  s.th = 0.95 * s.th + NOISE9 * randn(); let b = toward(s.p, GOALS9[s.g], VMAX9 * USPD9), c = Math.cos(s.th), sn = Math.sin(s.th);
  return [c * b[0] - sn * b[1], sn * b[0] + c * b[1]];
}
function trialStep(s, uUser, strength) {  // 1 コマ：推定 → λ → 混ぜる → 動かす
  s.post = goalPosterior(START9, s.p, s.walked, GOALS9, BETA9);
  s.lam = arbitration(s.post, strength);
  let help = toward(s.p, GOALS9[argMax(s.post)], VMAX9), u = blendU(uUser, help, s.lam);
  let nu = Math.hypot(uUser[0], uUser[1]), n2 = Math.hypot(u[0], u[1]);
  if (nu > 1e-6 && n2 > 1e-6) { s.cosSum += (u[0] * uUser[0] + u[1] * uUser[1]) / (nu * n2); s.cosN++; }
  let np = [clampv(s.p[0] + u[0] / 60, 0, 1), clampv(s.p[1] + u[1] / 60, 0, 1)];
  s.walked += Math.hypot(np[0] - s.p[0], np[1] - s.p[1]); s.p = np; s.t += 1 / 60; s.uU = uUser; s.u = u;
  s.path.push(np.slice()); if (s.path.length > 1500) s.path.shift();
  for (let k = 0; k < 4; k++) if (Math.hypot(np[0] - GOALS9[k][0], np[1] - GOALS9[k][1]) < REACH9) { s.done = true; s.reached = k; }
  if (s.t > 20) s.done = true;
}
function runTrial(g, strength, seed) { rngPush(seed); let s = newTrialState(g); while (!s.done) trialStep(s, autoUser(s), strength); rngPop(); return s; }
function evaluate() {                     // 強さごとに 16 回（目標は 4 つを 4 回ずつ）。同じ種 → 同じ手のふるえでくらべる
  return STRS.map((st) => { let tsum = 0, ok = 0, cs = 0; for (let k = 0; k < 16; k++) { let s = runTrial(k % 4, st, 900 + k); tsum += s.t; ok += s.reached === s.g ? 1 : 0; cs += s.cosN ? s.cosSum / s.cosN : 1; } return { time: tsum / 16, okRate: ok / 16, agree: cs / 16 }; });
}
function newTrial() { trialNo++; rngPush(5000 + trialNo); tri = newTrialState(goal9); rngPop(); }

function draw() {
  navyBoard();
  hudTitle('人とロボットで分担：推定した目標への自信に応じて手助けする', '↑↓ 手助けの強さ　A 自動の人 ⇔ マウス　1〜4 自動の人の目標　スペース もう一度　R 記録を消す');
  let tb = { x: 40, y: 110, s: 540 }, sx = (x) => tb.x + x * tb.s, sy = (y) => tb.y + (1 - y) * tb.s;
  if (!tri.done) {
    let uUser;
    if (auto9) { rngPush(77000 + trialNo * 1000 + (tri.path.length % 1000)); uUser = autoUser(tri); rngPop(); }
    else { let m = [clampv((mouseX - tb.x) / tb.s, 0, 1), clampv(1 - (mouseY - tb.y) / tb.s, 0, 1)]; uUser = toward(tri.p, m, VMAX9); }
    trialStep(tri, uUser, STRS[sIdx]);
    if (tri.done) { log9.unshift([STRS[sIdx], tri.t, tri.reached, auto9 ? tri.g : -1, tri.cosN ? tri.cosSum / tri.cosN : 1]); log9.length = Math.min(6, log9.length); }
  } else if (auto9 && frameCount % 90 === 0) newTrial();
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(tb.x, tb.y, tb.s, tb.s, 8);
  for (let g = 0; g < 4; g++) { let r = 16 + 36 * tri.post[g]; noStroke(); fill(...gcol9(g), 60); circle(sx(GOALS9[g][0]), sy(GOALS9[g][1]), 2 * r); fill(...gcol9(g)); rect(sx(GOALS9[g][0]) - 13, sy(GOALS9[g][1]) - 13, 26, 26, 5); note((g + 1) + ' ' + GNAME9[g], sx(GOALS9[g][0]) - 22, sy(GOALS9[g][1]) - 20, gcol9(g), 13); }
  stroke(...INK, 180); strokeWeight(2); polyline(tri.path.map((p) => [sx(p[0]), sy(p[1])]));
  let px = sx(tri.p[0]), py = sy(tri.p[1]), k = 260;
  stroke(...LILAC); strokeWeight(3); dashLine(px, py, px + tri.uU[0] * k, py - tri.uU[1] * k, 6, 4);
  stroke(...GRN); strokeWeight(4); arrowLine(px, py, px + tri.u[0] * k, py - tri.u[1] * k, 11);
  noStroke(); fill(...INK); circle(px, py, 16);
  legend(tb.x + 10, tb.y + tb.s + 22, [[LILAC, '人の入力（点線）', true], [GRN, '実際の命令（人 + 助け）']]);
  note((auto9 ? '自動の人：' + (goal9 + 1) + ' ' + GNAME9[goal9] + ' をねらう（手がふるえる）' : 'マウス：手先をマウスの方へ') + '　λ = ' + fmtN(tri.lam, 2), tb.x + 220, tb.y + tb.s + 26, INK, 13);
  if (tri.done) note(tri.reached >= 0 ? '着いた：' + GNAME9[tri.reached] + '（' + fmtN(tri.t, 1) + ' 秒）' + (auto9 && tri.reached !== tri.g ? ' ← ねらいとちがう！' : '') : '時間切れ', tb.x + 220, tb.y + tb.s + 48, auto9 && tri.reached !== tri.g ? CORAL : GRN, 14);
  // ---- 右：強さごとの結果（自動の人 16 回ずつ）
  let rx = 640; note('手助けの強さごとの結果（自動の人で 16 回ずつ）', rx, 130, INK, 16);
  let bw = 100, maxT = Math.max(...eval9.map((e) => e.time));
  for (let i = 0; i < STRS.length; i++) {
    let e = eval9[i], x = rx + 20 + i * bw, on = i === sIdx;
    let h1 = 150 * e.time / maxT; noStroke(); fill(...(on ? SKY : [70, 100, 150])); rect(x, 330 - h1, 36, h1, 3);
    let h2 = 150 * clampv(e.agree, 0, 1); fill(...(on ? LILAC : [100, 90, 150])); rect(x + 40, 330 - h2, 36, h2, 3);
    note(fmtN(e.time, 1) + '秒', x - 4, 322 - h1, INK, 11); note(fmtN(e.agree, 2), x + 42, 322 - h2, INK, 11);
    note('強さ ' + STRS[i], x + 4, 350, on ? AMB : DIMC, 13); note(Math.round(e.okRate * 100) + '%', x + 22, 372, e.okRate < 1 ? CORAL : DIMC, 12);
  }
  legend(rx + 20, 400, [[SKY, '着くまでの時間（短いほど速い）'], [LILAC, '思いどおり度 = 人の入力と命令の向きの近さ（1 = 同じ向き）']]);
  note('いちばん下の % = ねらった物に着いた割合（勝手に別の物へ行くと下がる）', rx + 20, 450, DIMC, 13);
  note('最近の試し', rx, 486, INK, 15);
  log9.forEach((r, i) => note('強さ ' + r[0] + '：' + fmtN(r[1], 1) + ' 秒 → ' + (r[2] >= 0 ? GNAME9[r[2]] : '時間切れ') + (r[3] >= 0 ? (r[2] === r[3] ? ' ✓' : ' ×（ねらいは ' + GNAME9[r[3]] + '）') : '') + '　思いどおり度 ' + fmtN(r[4], 2), rx, 510 + i * 21, r[3] >= 0 && r[2] !== r[3] ? CORAL : DIMC, 13));
  note('いまの確率：' + tri.post.map((q, g) => GNAME9[g] + ' ' + Math.round(q * 100) + '%').join('　'), rx, 650, INK, 14);
  note('自信 = いちばん大きい確率。1/4 のときは助けない（λ = 0）', rx, 674, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) sIdx = Math.min(STRS.length - 1, sIdx + 1);
  if (key === DOWN_ARROW) sIdx = Math.max(0, sIdx - 1);
  if (key === 'a' || key === 'A') auto9 = !auto9;
  if (['1', '2', '3', '4'].includes(key)) goal9 = +key - 1;
  if (key === 'r' || key === 'R') log9 = [];
  if ([UP_ARROW, DOWN_ARROW, ' ', 'a', 'A', '1', '2', '3', '4'].includes(key)) newTrial();
  return false;
}

// やってみよう
// 1. マウスで（A）コップを取りに行こう。強さ 0 と 1 で、手ごたえはどうちがう？
// 2. 強さ 1 で、わざと本とボトルのあいだをねらうと？ ロボットが勝手に決めてしまう瞬間はどこ？
// 3. 右のグラフで、速さと思いどおり度のちょうどよい強さはどれ？
// 4. 自信が低いときは助けない、という決まりを変えて、λ = 強さ（いつも同じ）にしたら？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let uU = [0.1, -0.2], uH = [0.25, 0.1];
  check('自信 0（どれも 1/4）なら λ = 0、命令 = 人の入力そのもの', arbitration([0.25, 0.25, 0.25, 0.25], 1) === 0 && blendU(uU, uH, 0).every((v, i) => v === uU[i]));
  check('強さ 1・自信 1 なら λ = 1、命令 = 助けそのもの', arbitration([0, 1, 0, 0], 1) === 1 && blendU(uU, uH, 1).every((v, i) => near(v, uH[i], 1e-15)));
  let ok = true; rngPush(91);
  for (let k = 0; k < 500; k++) { let p = [rnd(), rnd(), rnd(), rnd()], s = sumOf(p); p = p.map((v) => v / s); let lam = arbitration(p, STRS[k % 5]), a = [rndRange(-1, 1), rndRange(-1, 1)], b = [rndRange(-1, 1), rndRange(-1, 1)]; let na = Math.hypot(...a), nb = Math.hypot(...b); a = a.map((v) => (v / na) * VMAX9); b = b.map((v) => (v / nb) * VMAX9); if (lam < 0 || lam > 1 || Math.hypot(...blendU(a, b, lam)) > VMAX9 + 1e-12) ok = false; }
  rngPop();
  check('どんな確率でも 0 ≤ λ ≤ 1、混ぜた命令の速さは上限以下（500 通り）', ok);
  let a0 = runTrial(2, 0, 4242); rngPush(4242); let b0 = newTrialState(2); while (!b0.done) { let u = autoUser(b0), np = [clampv(b0.p[0] + u[0] / 60, 0, 1), clampv(b0.p[1] + u[1] / 60, 0, 1)]; b0.walked += Math.hypot(np[0] - b0.p[0], np[1] - b0.p[1]); b0.p = np; b0.t += 1 / 60; for (let k = 0; k < 4; k++) if (Math.hypot(np[0] - GOALS9[k][0], np[1] - GOALS9[k][1]) < REACH9) { b0.done = true; b0.reached = k; } if (b0.t > 20) b0.done = true; } rngPop();
  check('強さ 0 の試しは、助けなしで人の入力だけで動かした場合とまったく同じ道', a0.t === b0.t && a0.p[0] === b0.p[0] && a0.p[1] === b0.p[1]);
  let ev = evaluate();
  check('自動の人 16 回：手助け 1 は 0 より速く着くが、思いどおり度は下がる（速さと思いどおりの取りかえ）', ev[4].time < ev[0].time && ev[4].agree < ev[0].agree);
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
// ---- 人の目標の推定：人は「だいたい合理的」（短い道を選びやすい）と仮定する（ボルツマン合理性）
// P(ここまでの動き | 目標 g) ∝ exp(−β·(ここまで進んだ長さ + 今の場所から g まで)) / exp(−β·(出発点から g まで))
// → ベイズの定理で、目標ごとの確率（事前確率 × 上の尤度、合計 1）
function goalPosterior(start, cur, walked, gl, betaR, prior) {
  let z = gl.map((g, i) => -betaR * (walked + Math.hypot(cur[0] - g[0], cur[1] - g[1]) - Math.hypot(start[0] - g[0], start[1] - g[1])) + Math.log(prior ? Math.max(prior[i], 1e-300) : 1));
  let m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = sumOf(e);
  return e.map((v) => v / s);
}
function pathLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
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
