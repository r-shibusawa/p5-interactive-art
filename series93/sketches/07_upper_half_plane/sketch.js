// ============================================
// 07 上半平面のテータ ─ 【古典】 θ(τ) = Σ e^(πi n² τ)（n は全部の整数）を、複素数 τ = x + iy（y > 0）の関数として色で描く。
// 色あい = θ の偏角（向き）、明るさ = 大きさ。τ → τ + 2 では θ はまったく同じ。τ → −1/τ では θ(−1/τ) = √(τ/i)·θ(τ)（06 の反転公式の複素数版）。
// |θ| そのものは −1/τ で √|τ| 倍に変わるが、y^(1/4)·|θ(τ)| はどちらの変換でも変わらない。だからこの量を明るさにすると、
// 同じ模様のタイル（基本領域 |x| ≤ 1, |τ| ≥ 1 とその像）がしきつめられて見える。色あい（偏角）のほうは τ → −1/τ で変わる。双曲平面のタイルはシリーズ 28
// マウス τ を動かす　B 明るさを切りかえ（y^(1/4)·|θ| ⇔ |θ|）　G タイルの線　S 画像を保存
// ============================================

const XHALF07 = 2.5;                     // ★ 見る範囲：−2.5 ≤ x ≤ 2.5
const DEPTH07 = 7;                       // ★ タイルを作るときの、変換を重ねる回数
let buf07 = null, lines07 = null, row07 = 0, bright07 = 0, showLines07 = true, view07 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  makeView07();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); makeView07(); }
function makeView07() {
  let w = Math.max(300, width - 60), sc = w / (2 * XHALF07), h = Math.max(120, Math.min(2.2 * sc, height - 280));
  view07 = { x: 30, y: 96, w, h, sc };
  buf07 = createGraphics(Math.floor(w / 2), Math.floor(h / 2)); buf07.pixelDensity(1); buf07.background(...PANEL); buf07.loadPixels(); row07 = 0;
  lines07 = createGraphics(Math.floor(w), Math.floor(h)); lines07.pixelDensity(1); drawTiles07();
}
function tauAt(px, py) { return [(px - view07.x) / view07.sc - XHALF07, Math.max(1e-3, (view07.y + view07.h - py) / view07.sc)]; }
function scrOf(t) { return [view07.x + (t[0] + XHALF07) * view07.sc, view07.y + view07.h - t[1] * view07.sc]; }
function invMag(x, y) { return Math.pow(y, 0.25) * cAbs(thetaTau(x, y)); }   // y^(1/4)·|θ(τ)|：τ → τ + 2 と τ → −1/τ で変わらない量
function sMap(t) { let d = t[0] * t[0] + t[1] * t[1]; return [-t[0] / d, t[1] / d]; }   // τ → −1/τ
function reduceTau(x, y) {               // τ + 2 と −1/τ をくり返して、基本領域 |x| ≤ 1, |τ| ≥ 1 の中へ
  for (let k = 0; k < 200; k++) {
    x -= 2 * Math.round(x / 2);
    if (x * x + y * y >= 1) break;
    let d = x * x + y * y; x = -x / d; y = y / d;
  }
  return [x, y];
}
function groupWords(depth) {             // T²（τ + 2）とその逆と S（−1/τ）を depth 回まで重ねた行列 [a, b, c, d]（τ → (aτ + b)/(cτ + d)）
  let seen = {}, cur = [[1, 0, 0, 1]], all = [];
  let gens = [[1, 2, 0, 1], [1, -2, 0, 1], [0, -1, 1, 0]];
  let keyOf = (m) => (m[0] < 0 || (m[0] === 0 && m[2] < 0) ? m.map((v) => -v) : m).join(',');
  seen[keyOf(cur[0])] = 1; all.push(cur[0]);
  for (let s = 0; s < depth; s++) {
    let nxt = [];
    for (let m of cur) for (let g of gens) {
      let p = [m[0] * g[0] + m[1] * g[2], m[0] * g[1] + m[1] * g[3], m[2] * g[0] + m[3] * g[2], m[2] * g[1] + m[3] * g[3]], k = keyOf(p);
      if (!seen[k] && Math.abs(p[2]) < 60) { seen[k] = 1; nxt.push(p); all.push(p); }
    }
    cur = nxt;
  }
  return all;
}
function drawTiles07() {                 // 基本領域の 3 つの辺（x = −1、x = 1、単位円）の像を全部描く。測地線の像は、両端の行き先で決まる
  let g = lines07, sc = view07.sc, done = {};
  g.clear(); g.noFill();
  for (let m of groupWords(DEPTH07)) for (let [p, q] of [[[-1, 1], [1, 0]], [[1, 1], [1, 0]], [[-1, 1], [1, 1]]]) {
    let e = [p, q].map((r) => [m[0] * r[0] + m[1] * r[1], m[2] * r[0] + m[3] * r[1]]);
    let k = e.map((r) => (r[1] === 0 ? 'inf' : r[0] / r[1])).sort().join('|'); if (done[k]) continue; done[k] = 1;
    let first = m[0] === 1 && m[1] === 0 && m[2] === 0;
    g.stroke(first ? 244 : 234, first ? 200 : 236, first ? 92 : 247, first ? 255 : 110); g.strokeWeight(first ? 2.5 : 1);
    if (e[0][1] === 0 || e[1][1] === 0) { let f = e[0][1] === 0 ? e[1] : e[0], xx = (f[0] / f[1] + XHALF07) * sc; g.line(xx, 0, xx, g.height); }
    else { let a = e[0][0] / e[0][1], b = e[1][0] / e[1][1], r = Math.abs(a - b) / 2 * sc; if (r > 2.5) g.arc(((a + b) / 2 + XHALF07) * sc, g.height, 2 * r, 2 * r, Math.PI, 2 * Math.PI); }
  }
}
function renderRows07() {                // 色分けの図を、1 フレームに 8 ミリ秒ぶんずつ下の行から計算する
  let t0 = millis(), bw = buf07.width, bh = buf07.height;
  while (row07 < bh && millis() - t0 < 8) {
    let j = bh - 1 - row07, y = (bh - j - 0.5) * 2 / view07.sc;
    for (let i = 0; i < bw; i++) {
      let x = (i + 0.5) * 2 / view07.sc - XHALF07, th = thetaTau(x, y), mg = cAbs(th);
      let v = bright07 === 0 ? 0.12 + 0.88 * Math.pow(clampv(Math.pow(y, 0.25) * mg / 1.3, 0, 1), 1.3) : 0.12 + 0.88 * (1 - 1 / (1 + 0.6 * mg * mg));
      let c = phaseRGB(cArg(th), v), o = 4 * (j * bw + i);
      buf07.pixels[o] = c[0]; buf07.pixels[o + 1] = c[1]; buf07.pixels[o + 2] = c[2]; buf07.pixels[o + 3] = 255;
    }
    row07++;
  }
  buf07.updatePixels();
}

function draw() {
  nightBg();
  hudTitle('上半平面のテータ：θ(τ) を色で描く（色あい = 偏角、明るさ = 大きさ）', 'マウス τ を動かす　B 明るさを切りかえ（y^(1/4)·|θ| ⇔ |θ|）　G タイルの線　S 画像を保存');
  if (row07 < buf07.height) renderRows07();
  let v = view07;
  image(buf07, v.x, v.y, v.w, v.h);
  if (showLines07) image(lines07, v.x, v.y, v.w, v.h);
  noFill(); stroke(...LINEC); strokeWeight(1); rect(v.x, v.y, v.w, v.h);
  for (let k = -2; k <= 2; k++) noteC(String(k), scrOf([k, 0])[0], v.y + v.h + 10, DIMC, 12);
  noStroke(); fill(0, 0, 0, 130); rect(v.x + 2, v.y + 4, 560, showLines07 ? 44 : 24, 4);
  note('明るさ：' + (bright07 === 0 ? 'y^(1/4)·|θ(τ)|（タイルごとに同じ模様になる）' : '|θ(τ)|（τ → −1/τ で √|τ| 倍に変わるので、タイルごとに明るさがちがう）'), v.x + 8, v.y + 20, INK, 13);
  if (showLines07) note('金色の線 = 基本領域（|x| ≤ 1, |τ| ≥ 1）', v.x + 8, v.y + 40, GOLD, 13);
  // マウスの τ と、その行き先
  let inside = mouseX > v.x && mouseX < v.x + v.w && mouseY > v.y && mouseY < v.y + v.h - 3;
  let tau = inside ? tauAt(mouseX, mouseY) : [0.3, 0.8];
  let pts = [['τ', tau, INK], ['τ + 2', [tau[0] + 2, tau[1]], AQUA], ['τ − 2', [tau[0] - 2, tau[1]], AQUA], ['−1/τ', sMap(tau), GOLD]];
  for (let [nm, t, col] of pts) {
    let s = scrOf(t); if (s[0] < v.x || s[0] > v.x + v.w || s[1] < v.y) continue;
    noFill(); stroke(0, 0, 0, 160); strokeWeight(4); circle(s[0], s[1], 14); stroke(...col); strokeWeight(2); circle(s[0], s[1], 14);
    noStroke(); fill(0, 0, 0, 150); rect(s[0] + 10, s[1] - 22, textWidth(nm) + 10, 18, 4); note(nm, s[0] + 15, s[1] - 8, col, 13);
  }
  // 下：数
  let py = v.y + v.h + 26, th = thetaTau(tau[0], tau[1]), s2 = sMap(tau), thS = thetaTau(s2[0], s2[1]), thT = thetaTau(tau[0] + 2, tau[1]);
  let fac = cSqrt([tau[1], -tau[0]]), want = cMul(fac, th), red = reduceTau(tau[0], tau[1]);
  panelBox(30, py, width - 60, 128);
  let rows = [['τ = ' + cStr(tau, 3), th, tau[1], INK], ['τ + 2', thT, tau[1], AQUA], ['−1/τ = ' + cStr(s2, 3), thS, s2[1], GOLD]];
  note('点', 46, py + 22, DIMC, 12); note('θ の値', 300, py + 22, DIMC, 12); note('|θ|', 520, py + 22, DIMC, 12); note('y^(1/4)·|θ|', 620, py + 22, DIMC, 12);
  rows.forEach(([nm, val, yy, col], k) => {
    let y = py + 46 + k * 24;
    note(nm, 46, y, col, 15); note(cStr(val, 5), 300, y, INK, 15); note(fmtN(cAbs(val), 5), 520, y, INK, 15); note(fmtN(Math.pow(yy, 0.25) * cAbs(val), 5), 620, y, OKC, 15);
  });
  note('θ(τ + 2) = θ(τ)　ずれ ' + fmtE(cDist(thT, th)), 760, py + 46, AQUA, 14);
  note('θ(−1/τ) = √(τ/i)·θ(τ)　√(τ/i)·θ(τ) = ' + cStr(want, 5), 760, py + 70, GOLD, 14);
  note('　ずれ ' + fmtE(cDist(thS, want)) + '　　|√(τ/i)| = ' + fmtN(cAbs(fac), 4), 760, py + 94, GOLD, 14);
  note('基本領域の中の代表点 ' + cStr(red, 3) + (inside ? '' : '　（マウスを図の上に動かすと τ が変わる）'), 46, py + 118, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'b' || key === 'B') { bright07 = 1 - bright07; row07 = 0; }
  else if (key === 'g' || key === 'G') showLines07 = !showLines07;
  else if (key === 's' || key === 'S') saveCanvas('upper_half_plane', 'png');
  return false;
}

// やってみよう
// 1. マウスを動かして、τ・τ + 2・−1/τ の 3 つの点の「y^(1/4)·|θ|」がいつも同じになることを確かめよう
// 2. B で明るさを |θ| に変えると、タイルの模様はどう変わる？ 下のほうの小さなタイルほど明るいのはなぜ？（|θ(−1/τ)| = √|τ|·|θ(τ)|）
// 3. x = ±1 の近く（実軸のそば）は暗い。そこでは θ が 0 に近づく。x = 0 や ±2 の近くでは逆に大きくなる
// 4. ★ DEPTH07 を 3 や 10 にして、タイルが実軸に向かって細かくなっていく様子を見よう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let P = [[0.3, 0.8], [-0.7, 0.5], [1.4, 1.2], [0.1, 0.35], [-1.6, 2.0]], w1 = 0, w2 = 0, w3 = 0, w4 = 0;
  for (let [x, y] of P) {
    let a = thetaTau(x, y), s = sMap([x, y]), c = thetaTau(s[0], s[1]);
    w1 = Math.max(w1, cDist(a, thetaTau(x + 2, y)));
    w2 = Math.max(w2, cDist(c, cMul(cSqrt([y, -x]), a)));
    w3 = Math.max(w3, Math.abs(invMag(x, y) - invMag(s[0], s[1])), Math.abs(invMag(x, y) - invMag(x - 2, y)));
    let alt = [1, 0]; for (let n = 1; n < 40; n++) { let e = cExp([-Math.PI * n * n * y, Math.PI * n * n * x]); alt = cAdd(alt, [2 * (n % 2 ? -1 : 1) * e[0], 2 * (n % 2 ? -1 : 1) * e[1]]); }
    w4 = Math.max(w4, cDist(thetaTau(x + 1, y), alt));
  }
  check('θ(τ + 2) = θ(τ)（5 点、ずれ < 1e-9）', w1 < 1e-9 && P.length === 5);
  check('θ(−1/τ) = √(τ/i)·θ(τ)（5 点、ずれ < 1e-9。平方根は実部が正の方）', w2 < 1e-9);
  check('y^(1/4)·|θ(τ)| は τ → τ ± 2 と τ → −1/τ で変わらない（5 点、1e-9）', w3 < 1e-9);
  check('θ(τ + 1) = Σ (−1)^n e^(πi n² τ)（1 だけずらすと別の関数になる。5 点、1e-9）', w4 < 1e-9);
  check('虚軸の上では 06 の ϑ と同じ：θ(iy) = ϑ(y)（y = 0.3, 1, 2.5）', [0.3, 1, 2.5].every((y) => near(thetaTau(0, y)[0], thetaDirect(y).v, 1e-12) && thetaTau(0, y)[1] === 0));
  let words = groupWords(5), okDet = words.every((m) => m[0] * m[3] - m[1] * m[2] === 1), okPar = words.every((m) => { let p = m.map((v) => Math.abs(v) % 2).join(''); return p === '1001' || p === '0110'; });
  check('重ねた変換（' + words.length + ' 個）はどれも行列式 1 で、2 で割った余りが単位行列か [[0,1],[1,0]]', okDet && okPar && words.length > 50);
  seedRng(7); let w5 = 0, inF = true;
  for (let k = 0; k < 20; k++) { let x = -2.4 + 4.8 * rnd(), y = 0.05 + 1.2 * rnd(), r = reduceTau(x, y); w5 = Math.max(w5, Math.abs(invMag(x, y) - invMag(r[0], r[1]))); if (Math.abs(r[0]) > 1 + 1e-9 || r[0] * r[0] + r[1] * r[1] < 1 - 1e-9) inF = false; }
  check('種 7 の 20 点：基本領域へ移しても y^(1/4)·|θ| は同じ（1e-9）、移した先は |x| ≤ 1, |τ| ≥ 1 の中', w5 < 1e-9 && inF);
  reportSelfTest();
}

// ==================================================
// ここから下は「テータ関数の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の格子：深い藍の地、やわらかい白の文字、金と水色のしるし）
const NIGHT = [17, 19, 46];              // 背景（夜の藍）
const INK = [234, 236, 247];             // 文字（やわらかい白）
const GOLD = [244, 200, 92], AQUA = [96, 216, 208], ROSE = [246, 138, 156], OKC = [130, 224, 154], BADC = [255, 120, 110];
const DIMC = [160, 165, 202], PANEL = [27, 30, 66], LINEC = [64, 69, 122];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function fmtE(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (v === 0) return '0'; return v.toExponential(d === undefined ? 1 : d).replace('e-', ' × 10^−').replace('e+', ' × 10^'); }
function nightBg() { background(...NIGHT); }
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...GOLD); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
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
// ---- 複素数の道具（[実部, 虚部] の配列）
function cAdd(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
function cSub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function cMul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
function cDiv(a, b) { let d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
function cAbs(a) { return Math.hypot(a[0], a[1]); }
function cArg(a) { return Math.atan2(a[1], a[0]); }
function cExp(a) { let e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; }
function cSqrt(a) { let r = Math.sqrt(cAbs(a)), t = cArg(a) / 2; return [r * Math.cos(t), r * Math.sin(t)]; }   // 実部が 0 以上の方の平方根
function cPowR(x, s) { let l = Math.log(x); return cExp([s[0] * l, s[1] * l]); }   // 正の実数 x の複素数乗 x^s
function cDist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function cStr(a, d) { return fmtN(a[0], d) + (a[1] < -0.5 * Math.pow(10, -(d === undefined ? 2 : d)) ? ' − ' : ' + ') + fmtN(Math.abs(a[1]), d) + ' i'; }
// ---- テータ関数の値（級数を、項が 1e-17 より小さくなるまで足す）
function thetaDirect(t) {              // ϑ(t) = Σ e^(−π n² t)（n は全部の整数）。t > 0。返すのは { v: 値, terms: 足した n の数 }
  let v = 1, n = 1;
  for (; n < 5000; n++) { let e = Math.exp(-Math.PI * n * n * t); v += 2 * e; if (e < 1e-17) break; }
  return { v, terms: n };
}
function thetaFast(t) { return t >= 1 ? thetaDirect(t).v : thetaDirect(1 / t).v / Math.sqrt(t); }   // 反転公式で、いつも速い側を使う
function thetaTau(x, y) {              // θ(τ) = Σ e^(πi n² τ)、τ = x + iy（y > 0）
  let re = 1, im = 0;
  for (let n = 1; n < 400; n++) {
    let e = Math.exp(-Math.PI * n * n * y); if (e < 1e-17) break;
    let ph = Math.PI * ((n * n * x) % 2); re += 2 * e * Math.cos(ph); im += 2 * e * Math.sin(ph);
  }
  return [re, im];
}
function phaseRGB(ang, v) {            // 偏角 → 色あい、v（0〜1）→ 明るさ
  let h = ((ang / (2 * Math.PI)) % 1 + 1) % 1 * 6, k = Math.floor(h), f = h - k, s = 0.72, p = v * (1 - s), q = v * (1 - s * f), u = v * (1 - s * (1 - f));
  let c = k === 0 ? [v, u, p] : k === 1 ? [q, v, p] : k === 2 ? [p, v, u] : k === 3 ? [p, q, v] : k === 4 ? [u, p, v] : [v, p, q];
  return [255 * c[0], 255 * c[1], 255 * c[2]];
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
