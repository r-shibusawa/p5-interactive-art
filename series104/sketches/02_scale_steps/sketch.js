// ============================================
// 02 何段階で聞くか ─ 3・5・7・11 段階と、連続の線（目もりなし）。段階が少ないと、近い 2 つの模様が同じ点数になってしまう。
// 丸めで生まれる誤差の 2 乗平均は、段の幅 h の 2 乗 ÷ 12（値がまんべんなく広がっているとき）。
// 答える人のばらつき σ があると、段の幅が σ より細かくなったところから、段階を増やしても誤差はほとんど減らない（この模型では、増えもしない）
// ← → 段階の数　↑↓ 答える人のばらつき　スペース 止める　N 別の答え　R 最初から　S 画像を保存
// ============================================

const KS2 = [3, 5, 7, 11, 0];            // 段階の数（0 は連続の線）
const HALF2 = 3;                         // 物差しは −3〜+3（にぎやかさ）
let ki2 = 2, noise2 = 0.5, run2 = true, clk2 = 0, curve2 = null, resp2 = [], seed2 = 1;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { ki2 = 2; noise2 = 0.5; run2 = true; seed2 = 1; rebuild2(); }
function rebuild2() { curve2 = []; for (let k = 2; k <= 15; k++) curve2.push([k, mse2(k, noise2, 6000, 21)]); resp2 = []; clk2 = 0; seedRng(900 + seed2); }
function stepW(k) { return k ? (2 * HALF2) / (k - 1) : 0; }                                                     // 段の幅 h
function snap2(v, k) { v = clampv(v, -HALF2, HALF2); return k ? -HALF2 + stepW(k) * Math.round((v + HALF2) / stepW(k)) : v; }   // いちばん近い段へ
function mse2(k, sd, n, seed) { rngPush(seed); let s = 0; for (let i = 0; i < n; i++) { let v = -HALF2 + 2 * HALF2 * ((i + 0.5) / n), a = snap2(v + sd * randn(), k); s += (a - v) ** 2; } rngPop(); return s / n; }   // 値をまんべんなく並べたときの、答えと本当の値の差の 2 乗平均

function draw() {
  paperBg();
  hudTitle('何段階で聞くか：丸めの誤差と、答える人のばらつき', '← → 段階の数（' + (KS2[ki2] || '連続の線') + '）　↑↓ 答える人のばらつき σ（' + fmtN(noise2, 1) + '）　スペース ' + (run2 ? '止める' : '動かす') + '　N 別の答え　R 最初から　S 画像を保存');
  if (run2 && resp2.length < 24) { clk2 += Math.min(deltaTime, 100) / 1000; if (clk2 > 0.22) { clk2 = 0; resp2.push(MONS.map((f) => randn())); } }
  let x0 = 120, w = width - 240, X = (v) => x0 + ((v + HALF2) / (2 * HALF2)) * w, k = KS2[ki2], tr = MONS.map(livelyOf);
  note('しずか', x0 - 18, 252, INK, 16, RIGHT); note('にぎやか', x0 + w + 18, 252, INK, 16);
  // ---- 本当の値の軸に 8 つの模様
  let ms = Math.min(82, w / 12.6); stroke(...INK); strokeWeight(1.5); line(x0, 246, x0 + w, 246);
  MONS.forEach((f, i) => { let x = X(tr[i]); monAt(i, x, 166, ms); stroke(...INK); strokeWeight(1); line(x, 166 + ms / 2 + 4, x, 246); noStroke(); fill(...INK); circle(x, 246, 7); note(MONN[i], x, 118, INK, 14, CENTER); });
  // ---- 選んだ物差し：段と、答えの点
  let y1 = 340; stroke(...SHU); strokeWeight(3); line(x0, y1, x0 + w, y1); if (k) for (let j = 0; j < k; j++) { let x = X(-HALF2 + j * stepW(k)); stroke(...SHU); strokeWeight(3); line(x, y1 - 9, x, y1 + 9); note(String(j + 1), x, y1 + 28, SHU, 14, CENTER); }
  MONS.forEach((f, i) => { let a = snap2(tr[i], k); stroke(...AIC, 150); strokeWeight(1.5); arrowLine(X(tr[i]), 254, X(a), y1 - 12, 8); });
  note((k ? k + ' 段階：段の幅 h = ' + fmtN(stepW(k), 2) : '連続の線：どこにでも印をつけられる') + '。矢印は、ばらつきがないときの答え', x0, y1 + 54, INK, 14);
  resp2.forEach((r, j) => r.forEach((e, i) => { let a = snap2(tr[i] + noise2 * e, k); noStroke(); fill(...[SHU, AIC, KIN, MATSU, FUJI, INK, [180, 90, 110], [80, 140, 150]][i], 120); circle(X(a) + (i - 3.5) * 5, y1 + 74 + j * 2.6, 6); }));
  note('点：本当の値にばらつきを足して答えた、合成の評価者 ' + resp2.length + ' 人（色は模様ごと）', x0, y1 + 156, DIMC, 12);
  let groups = {}; tr.forEach((v, i) => { let a = fmtN(snap2(v, k), 3); (groups[a] = groups[a] || []).push(MONN[i]); }); let same = Object.values(groups).filter((g) => g.length > 1);
  note(same.length ? '区別が消えた模様：' + same.map((g) => g.join(' = ')).join('　') : '8 つとも、ちがう答えになる', x0 + w, y1 + 54, same.length ? SHU : MATSU, 15, RIGHT);
  // ---- 下：誤差の曲線
  let gy = 552, gh = Math.max(90, height - gy - 90), g = { x: x0, y: gy, w: w * 0.52, h: gh, x0: 1.5, x1: 15.5, y0: 0, y1: 1.5 };
  plotAxes(g, '段階の数', '答えと本当の値の差（2 乗平均）', [3, 5, 7, 9, 11, 13, 15], [0, 0.5, 1, 1.5]);
  for (let [q, v] of curve2) { let bw = g.w / 14 * 0.56, x = gX(g, q), h = stepW(q); noStroke(); fill(...AIC, 60); rect(x - bw / 2, gY(g, noise2 * noise2), bw, g.y + g.h - gY(g, noise2 * noise2)); fill(...SHU, 90); let y2 = gY(g, Math.min(1.5, noise2 * noise2 + (h * h) / 12)); rect(x - bw / 2, y2, bw, gY(g, noise2 * noise2) - y2); fill(...(q === k ? SHU : INK)); circle(x, gY(g, Math.min(1.5, v)), q === k ? 13 : 7); }
  let tx = g.x + g.w + 50; noStroke(); fill(...AIC, 60); rect(tx, gy + 2, 16, 14); note('答える人のばらつき σ² = ' + fmtN(noise2 * noise2, 2), tx + 24, gy + 14, INK, 14); fill(...SHU, 90); rect(tx, gy + 28, 16, 14); note('丸めの誤差 h² / 12 = ' + fmtN(stepW(k) ** 2 / 12, 3), tx + 24, gy + 40, INK, 14);
  noStroke(); fill(...INK); circle(tx + 8, gy + 62, 8); note('6000 回答えさせて数えた値', tx + 24, gy + 67, INK, 14);
  note('σ より細かい段を増やしても、合計はほとんど変わらない。', tx, gy + 100, DIMC, 13); note('はしの近くでは、範囲の外へ出られないぶん、数えた値は少し小さい。', tx, gy + 119, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) ki2 = Math.min(KS2.length - 1, ki2 + 1);
  if (key === LEFT_ARROW) ki2 = Math.max(0, ki2 - 1);
  if (key === UP_ARROW) { noise2 = Math.min(1, Math.round(noise2 * 10 + 1) / 10); rebuild2(); }
  if (key === DOWN_ARROW) { noise2 = Math.max(0, Math.round(noise2 * 10 - 1) / 10); rebuild2(); }
  if (key === ' ') run2 = !run2;
  if (key === 'n' || key === 'N') { seed2++; rebuild2(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('scale_steps', 'png');
  return false;
}

// やってみよう
// 1. ← で 3 段階にすると、どの模様の区別が消える？ 7 段階では？
// 2. ↓ でばらつきを 0 にすると、段階を増やす意味はどう変わる？ ↑ で 1.0 にすると？
// 3. 段階が偶数（4 や 6）だと「どちらでもない」が選べない。よい点と、困る点は？ ★ KS2 に 4 を入れてみよう
// 4. 段階が多すぎると、選ぶ手間がふえる。これは、この模型に入っていない。何段階なら答えやすい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('丸めの誤差の 2 乗平均は h² / 12（ばらつきなし、値をまんべんなく並べたとき、3・5・7・11 段階で ±1 %）', [3, 5, 7, 11].every((k) => near(mse2(k, 0, 6000, 1) / (stepW(k) ** 2 / 12), 1, 0.01)));
  check('答えは必ず段の上にのり、もとの値とのずれは段の幅の半分まで', [3, 5, 7, 11].every((k) => { for (let i = 0; i <= 300; i++) { let v = -3 + i * 0.02, a = snap2(v, k), j = (a + 3) / stepW(k); if (!near(j, Math.round(j), 1e-9) || Math.abs(a - v) > stepW(k) / 2 + 1e-9) return false; } return true; }));
  check('連続の線では、丸めの誤差は 0', near(mse2(0, 0, 500, 1), 0, 1e-15) && snap2(1.234, 0) === 1.234);
  let m = [3, 5, 7, 11, 0].map((k) => mse2(k, 0.5, 6000, 2)); check('ばらつきがあるとき、3 → 5 段階では大きく減り、7 → 11 段階ではほとんど減らない', m[0] - m[1] > 0.3 && m[2] - m[3] < 0.1 && m[2] - m[3] > 0);
  let hmid = 0, nq = 20000; rngPush(3); for (let i = 0; i < nq; i++) { let v = -1.5 + 3 * (i + 0.5) / nq, y = v + 0.5 * randn(), a = -3 + Math.round(y + 3); hmid += (a - v) ** 2 / nq; } rngPop();
  check('はしの影響がないとき、誤差の合計は σ² + h² / 12（7 段階、±5 %）', near(hmid / (0.25 + 1 / 12), 1, 0.05));
  let sp = (k) => { let s = new Set(MONS.map((f) => fmtN(snap2(livelyOf(f), k), 4))); return s.size; }; check('8 つの模様のうち区別できる数は、段階を増やすと 3 段階 ' + sp(3) + ' → 11 段階 ' + sp(11) + ' → 連続 8', sp(3) <= 3 && sp(11) > sp(3) && sp(0) === 8);
  reportSelfTest();
}

// ==================================================
// ここから下は「感性をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（和紙と墨と朱：あたたかい紙の色の地に、墨の文字、朱と藍のしるし）
const WASHI = [244, 237, 222];           // 背景（和紙）
const INK = [44, 39, 41];                // 文字（墨）
const SHU = [200, 62, 38], AIC = [38, 74, 122], KIN = [176, 124, 32], MATSU = [62, 108, 80], FUJI = [116, 88, 146], OKC = [42, 104, 66], BADC = [190, 30, 50];
const DIMC = [112, 101, 92], PANEL = [252, 248, 239], LINEC = [208, 195, 172];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }   // 2 つの色のあいだ
let paperImg = null;
function paperBg() {                     // 和紙の地：うすい繊維を 1 回だけ描いて使いまわす
  if (!paperImg || paperImg.width !== width || paperImg.height !== height) {
    if (paperImg) paperImg.remove();
    paperImg = createGraphics(width, height); paperImg.pixelDensity(1); paperImg.background(...WASHI);
    let c = paperImg.drawingContext; rngPush(104);
    for (let i = 0; i < 380; i++) { let x = rnd() * width, y = rnd() * height, a = rnd() * 6.283, L = 10 + 26 * rnd(), b = a + (rnd() - 0.5) * 1.6; c.strokeStyle = rnd() < 0.5 ? 'rgba(255,253,246,0.75)' : 'rgba(176,156,122,0.16)'; c.lineWidth = 0.6 + rnd() * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L * Math.cos(a), y + L * Math.sin(a), x + L * (Math.cos(a) + Math.cos(b)), y + L * (Math.sin(a) + Math.sin(b))); c.stroke(); }
    rngPop();
  }
  image(paperImg, 0, 0, width, height);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 18, 14, 26);
  textWrap(CHAR); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext; c.save(); c.fillStyle = c.strokeStyle; c.beginPath();
  c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  c.closePath(); c.fill(); c.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「合成の評価者」をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(a) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { let r = rndInt(k + 1), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 8 つの模様：1 つの家族。特徴は「まるみ」「こまかさ」「あたたかさ」の 3 つだけ（どれも 0〜1）
const MONS = [[0.90, 0.05, 0.65], [0.10, 0.85, 0.25], [0.70, 0.40, 0.20], [0.20, 0.25, 0.85], [1.00, 0.90, 0.55], [0.35, 0.10, 0.10], [0.55, 0.95, 0.90], [0.00, 0.58, 0.45]];   // ★ A〜H の [まるみ, こまかさ, あたたかさ]
const MONN = 'ABCDEFGHIJKL';
function monPaint(c, f, x, y, s) {     // c = drawingContext。中心 (x, y)、直径 s に模様を描く
  let [ro, de, wa] = f, R = s / 2, col = [mixCol([38, 74, 122], [200, 62, 38], wa), mixCol([112, 166, 178], [230, 166, 62], wa), mixCol([54, 104, 96], [140, 44, 66], wa)], css = (v) => 'rgb(' + v.map((q) => Math.round(q)).join(',') + ')';
  c.save(); c.translate(x, y);
  c.fillStyle = css(mixCol([221, 232, 231], [250, 227, 202], wa)); c.beginPath(); c.arc(0, 0, R, 0, 2 * Math.PI); c.fill();
  c.strokeStyle = css(col[0]); c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); c.arc(0, 0, R * 0.965, 0, 2 * Math.PI); c.stroke();
  let nr = 2 + Math.round(3 * de), base = 6 + Math.round(6 * de), p = 0.72 + 1.4 * ro, un = R * 0.93 / (nr + 0.45);   // 輪の数、花びらの数、花びらの角ばり（|x|^p + |y|^p = 1）
  for (let r = nr - 1; r >= 0; r--) {
    let rc = un * (r + 0.95), n = base + r * Math.max(2, Math.round(base / 2)), a = un * 0.56, b = Math.min((Math.PI * rc / n) * 0.96, un * 0.62);
    c.fillStyle = css(col[r % 3]); 
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate((2 * Math.PI * (i + (r % 2) / 2)) / n); c.beginPath();
      for (let k = 0; k < 28; k++) { let t = (2 * Math.PI * k) / 28, u = Math.cos(t), v = Math.sin(t), px = Math.sign(u) * Math.pow(Math.abs(u), 2 / p), py = Math.sign(v) * Math.pow(Math.abs(v), 2 / p); if (k) c.lineTo(rc + a * px, b * py); else c.moveTo(rc + a * px, b * py); }
      c.closePath(); c.fill(); c.restore();
    }
  }
  c.fillStyle = css(col[1]); c.beginPath(); c.arc(0, 0, un * 0.3, 0, 2 * Math.PI); c.fill(); c.restore();
}
let monCache = {};
function monAt(k, x, y, s, lab) {      // k 番目の模様（または [まるみ, こまかさ, あたたかさ]）を中心 (x, y)、直径 s で。同じ模様は 1 回だけ描いて使いまわす
  let f = typeof k === 'number' ? MONS[k] : k, id = f.join(','), g = monCache[id];
  if (!g) { g = createGraphics(320, 320); g.pixelDensity(1); monPaint(g.drawingContext, f, 160, 160, 316); monCache[id] = g; }
  drawingContext.imageSmoothingQuality = 'high'; image(g, x - s / 2, y - s / 2, s, s);
  if (lab !== undefined) note(lab, x, y + s / 2 + 16, INK, 14, CENTER);
}
// ---- 特徴 → 印象の対応（この教材で決めた模型。人についての事実ではない）。x = 2·特徴 − 1 を −1〜1 として、印象 = 重みつきの和（0 がまん中）
const IMPR = [                           // [左のことば, 右のことば, まるみ・こまかさ・あたたかさの重み] ★
  ['かたい', 'やわらかい', [1.9, -0.2, 0.5]], ['つめたい', 'あたたかい', [0.3, 0, 1.9]], ['しずかな', 'にぎやかな', [0, 1.7, 0.8]], ['単純な', '複雑な', [-0.3, 2.0, 0]],
  ['地味な', '派手な', [-0.3, 0.8, 1.5]], ['おちつかない', 'おちつく', [1.0, -1.1, -0.6]], ['好ましくない', '好ましい', [0.8, 0.5, 0.2]]];
function imprOf(q, f) { let w = IMPR[q][2]; return w[0] * (2 * f[0] - 1) + w[1] * (2 * f[1] - 1) + w[2] * (2 * f[2] - 1); }
function livelyOf(f) { return imprOf(2, f); }        // 「にぎやかさ」の本当の値（仕込んだ値）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, xs, ys, col, sw) { let pts = []; for (let i = 0; i < ys.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function legendRow(x, y, its) {        // its = [[色, 名前], …] を横に並べる
  for (let [c, s] of its) { stroke(...c); strokeWeight(4); line(x, y - 5, x + 18, y - 5); note(s, x + 24, y, INK, 13); textSize(13); x += 44 + textWidth(s); }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine() + '　合成の評価データ', width - 24, height - 12, selfTestResults.every((r) => r.ok) ? OKC : BADC, 13, RIGHT); }
