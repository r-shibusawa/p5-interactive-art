// ============================================
// 08 格子のテータ級数 ─ 【古典】格子（2 つのベクトル e1, e2 の整数倍の和でできる点の集まり）で、原点から距離 √n の点の数 N(n) を数える。
// これを係数にした級数 Σ N(n)·q^n が格子のテータ級数。正方格子なら 01 の θ²（係数は r2(n)）、六角格子なら 1, 6, 0, 6, 6, 0, 0, 12, …。
// 殻（から）ごとの個数の列は、格子の形で決まる「音色」のようなもの。基底の矢印をドラッグすると、列が変わる。
// 反転公式も格子ごとにある：Θ_L(t) = Θ_L*(1/t) / (面積·t)（L* は双対格子）。平面のタイルと格子はシリーズ 32・33
// ドラッグ 矢印の先を動かす　1 正方格子　2 六角格子　3 長方形の格子　S 画像を保存
// ============================================

const RMAX08 = 5.2;                      // ★ 数える半径（原点からの距離）
let e1v = [1, 0], e2v = [0.5, Math.sqrt(3) / 2], grab08 = 0;   // ★ 最初の基底（六角格子）
let shells08 = [], pts08 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild08();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function latPoints(a, b, rmax) {         // 半径 rmax の中の格子点 m·a + n·b を全部（逆行列で m, n の範囲を決める）
  let det = a[0] * b[1] - a[1] * b[0], out = [];
  if (!(Math.abs(det) > 1e-9)) return out;
  let mm = Math.ceil(rmax * Math.hypot(b[0], b[1]) / Math.abs(det)), nm = Math.ceil(rmax * Math.hypot(a[0], a[1]) / Math.abs(det));
  for (let m = -mm; m <= mm; m++) for (let n = -nm; n <= nm; n++) { let x = m * a[0] + n * b[0], y = m * a[1] + n * b[1], q = x * x + y * y; if (q <= rmax * rmax + 1e-9) out.push([x, y, q]); }
  return out;
}
function shellList(pts) {                // 距離の 2 乗が同じ（差 1e-6 以内）点をまとめる → [[距離², 個数], …]
  let qs = pts.map((p) => p[2]).sort((u, v) => u - v), out = [];
  for (let q of qs) { if (out.length && Math.abs(out[out.length - 1][0] - q) < 1e-6) out[out.length - 1][1]++; else out.push([q, 1]); }
  return out;
}
function latTheta(a, b, t) { let s = 0; for (let p of latPoints(a, b, Math.sqrt(40 / (Math.PI * t)))) s += Math.exp(-Math.PI * t * p[2]); return s; }   // Θ_L(t) = Σ e^(−π t |v|²)
function dualBasis(a, b) { let det = a[0] * b[1] - a[1] * b[0]; return [[b[1] / det, -b[0] / det], [-a[1] / det, a[0] / det]]; }   // 双対格子の基底
function validBasis(a, b) { let la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]); return la >= 0.6 && la <= 2.4 && lb >= 0.6 && lb <= 2.4 && Math.abs(a[0] * b[1] - a[1] * b[0]) >= 0.35; }
function rebuild08() { pts08 = latPoints(e1v, e2v, RMAX08); shells08 = shellList(pts08); }
function shellColor(k) { return phaseRGB(0.55 + k * 2.4, 1); }

function draw() {
  nightBg();
  hudTitle('格子のテータ級数：殻ごとの点の数を数える', 'ドラッグ 矢印の先を動かす　1 正方格子　2 六角格子　3 長方形の格子　S 画像を保存');
  let cx = 330, cy = 420, u = 50;
  noFill(); strokeWeight(1);
  shells08.forEach(([q], k) => { if (k > 0 && k < 14) { let c = shellColor(k); stroke(c[0], c[1], c[2], 70); circle(cx, cy, 2 * Math.sqrt(q) * u); } });
  for (let p of pts08) { let k = shells08.findIndex((s) => Math.abs(s[0] - p[2]) < 1e-6), c = k === 0 ? INK : k < 14 ? shellColor(k) : DIMC; noStroke(); fill(...c); circle(cx + p[0] * u, cy - p[1] * u, k < 14 ? 8 : 5); }
  for (let [v, col, nm] of [[e1v, GOLD, 'e1'], [e2v, AQUA, 'e2']]) {
    stroke(...col); strokeWeight(3); line(cx, cy, cx + v[0] * u, cy - v[1] * u); noStroke(); fill(...col); circle(cx + v[0] * u, cy - v[1] * u, 15);
    note(nm, cx + v[0] * u + 10, cy - v[1] * u - 10, col, 15);
  }
  // 右：殻の表と「音色」
  let px = 660, pw = width - px - 30, ar = Math.abs(e1v[0] * e2v[1] - e1v[1] * e2v[0]);
  let g = { x: px, y: 130, w: pw, h: 170, x0: 0, x1: RMAX08 * RMAX08, y0: 0, y1: 14 };
  plotAxes(g, '距離の 2 乗 n', '殻ごとの点の数 N(n)（格子の「音色」）', [0, 5, 10, 15, 20, 25], [0, 6, 12]);
  shells08.forEach(([q, c], k) => { let col = k === 0 ? INK : k < 14 ? shellColor(k) : DIMC; stroke(...col); strokeWeight(3); line(gX(g, q), gY(g, 0), gX(g, q), gY(g, Math.min(c, 14))); });
  panelBox(px, 350, pw, 330);
  note('内側の殻から：距離² → 点の数', px + 20, 380, INK, 15);
  for (let k = 0; k < Math.min(12, shells08.length); k++) {
    let [q, c] = shells08[k], col = k === 0 ? INK : shellColor(k), x = px + 20 + (k % 6) * ((pw - 40) / 6), y = 410 + Math.floor(k / 6) * 52;
    note(fmtN(q, Math.abs(q - Math.round(q)) < 1e-6 ? 0 : 2), x, y, col, 15); note(c + ' 個', x, y + 22, INK, 16);
  }
  let isInt = shells08.slice(0, 12).every((s) => Math.abs(s[0] - Math.round(s[0])) < 1e-6);
  if (isInt) { let seq = []; for (let n = 0; n <= 16; n++) { let s = shells08.find((v) => Math.abs(v[0] - n) < 1e-6); seq.push(s ? s[1] : 0); } note('N(0), N(1), N(2), … = ' + seq.join(', ') + ', …', px + 20, 528, GOLD, 15); }
  else note('距離の 2 乗が整数にならない格子（列はばらばらの位置に立つ）', px + 20, 528, DIMC, 14);
  let dual = dualBasis(e1v, e2v), th = latTheta(e1v, e2v, 1), thd = latTheta(dual[0], dual[1], 1) / ar;
  note('e1 = (' + fmtN(e1v[0]) + ', ' + fmtN(e1v[1]) + ')　e2 = (' + fmtN(e2v[0]) + ', ' + fmtN(e2v[1]) + ')　基本の平行四辺形の面積 ' + fmtN(ar, 4), px + 20, 566, DIMC, 14);
  note('Θ_L(1) = Σ e^(−π|v|²) = ' + fmtN(th, 10), px + 20, 598, AQUA, 16);
  note('Θ_L*(1) / 面積 = ' + fmtN(thd, 10) + '　（双対格子の側で計算。差 ' + fmtE(Math.abs(th - thd)) + '）', px + 20, 626, ROSE, 16);
  note('【古典】格子ごとの反転公式（2 次元のポアソン和公式）。いちばん内側の殻は、六角格子の 6 個が最大', px + 20, 660, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {
  let cx = 330, cy = 420, u = 50; grab08 = 0;
  if (Math.hypot(mouseX - cx - e1v[0] * u, mouseY - cy + e1v[1] * u) < 18) grab08 = 1; else if (Math.hypot(mouseX - cx - e2v[0] * u, mouseY - cy + e2v[1] * u) < 18) grab08 = 2;
}
function mouseDragged() {
  if (!grab08) return;
  let v = [(mouseX - 330) / 50, (420 - mouseY) / 50], a = grab08 === 1 ? v : e1v, b = grab08 === 2 ? v : e2v;
  if (validBasis(a, b)) { e1v = a; e2v = b; rebuild08(); }   // つぶれた格子（面積が小さすぎる）にはしない
}
function mouseReleased() { grab08 = 0; }
function keyPressed() {
  if (key === '1') { e1v = [1, 0]; e2v = [0, 1]; } else if (key === '2') { e1v = [1, 0]; e2v = [0.5, Math.sqrt(3) / 2]; } else if (key === '3') { e1v = [1, 0]; e2v = [0, 1.5]; }
  else if (key === 's' || key === 'S') saveCanvas('lattice_theta', 'png');
  rebuild08();
  return false;
}

// やってみよう
// 1. 1 で正方格子にしよう。列 1, 4, 4, 0, 4, 8, 0, 0, 4, … は 00・01 の r2(n) と同じ
// 2. 2 の六角格子：1, 6, 0, 6, 6, 0, 0, 12, …。n = 2, 5, 6 に点がない。x² + xy + y² と書けない数（03 の形 2）
// 3. e2 の先を少しだけドラッグしよう。6 個の殻が 2 + 2 + 2 個に分かれる。対称性が高い格子ほど、1 つの殻に点が集まる
// 4. e2 を e2 + e1 の位置（六角格子なら (1.5, 0.87)）に動かしても、点の集まりは同じ → 列も同じ。基底の選び方によらない量

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let hexa = shellList(latPoints([1, 0], [0.5, Math.sqrt(3) / 2], Math.sqrt(30.5))), cnt = (sh, n) => { let s = sh.find((v) => Math.abs(v[0] - n) < 1e-6); return s ? s[1] : 0; };
  let seq = []; for (let n = 0; n <= 7; n++) seq.push(cnt(hexa, n));
  check('六角格子：N(0)…N(7) = 1, 6, 0, 6, 6, 0, 0, 12（計算結果 ' + seq.join(', ') + '）', seq.join() === '1,6,0,6,6,0,0,12');
  let hf = repCounts([1, 1, 1], 30), okH = true; for (let n = 0; n <= 30; n++) if (cnt(hexa, n) !== hf[n]) okH = false;
  check('六角格子の殻の数 = x² + xy + y² = n の整数解の数（n = 0…30）', okH);
  let sq = shellList(latPoints([1, 0], [0, 1], Math.sqrt(100.5))), tab = r2Table(100), okS = true; for (let n = 0; n <= 100; n++) if (cnt(sq, n) !== tab[n]) okS = false;
  check('正方格子の殻の数 = r2(n)（n = 0…100）', okS && cnt(sq, 25) === 12);
  let a = [1.1, 0.2], b = [0.3, 0.9], d = dualBasis(a, b), ar = Math.abs(a[0] * b[1] - a[1] * b[0]), w = 0;
  for (let t of [0.5, 1, 2]) w = Math.max(w, Math.abs(latTheta(a, b, t) - latTheta(d[0], d[1], 1 / t) / (ar * t)));
  check('格子の反転公式 Θ_L(t) = Θ_L*(1/t) / (面積·t)（ななめの格子、t = 0.5, 1, 2、差 < 1e-10）', w < 1e-10 && near(a[0] * d[0][0] + a[1] * d[0][1], 1, 1e-12) && near(a[0] * d[1][0] + a[1] * d[1][1], 0, 1e-12));
  let s1 = shellList(latPoints(a, b, 4)), s2 = shellList(latPoints(a, [a[0] + b[0], a[1] + b[1]], 4));
  check('基底を (e1, e2) → (e1, e1 + e2) に取りかえても殻の列は同じ（' + s1.length + ' 個の殻）', s1.length === s2.length && s1.length > 10 && s1.every((v, i) => Math.abs(v[0] - s2[i][0]) < 1e-9 && v[1] === s2[i][1]));
  check('つぶれた基底は受けつけない：面積 0.1 や長さ 5 の矢印は validBasis が false', !validBasis([1, 0], [1, 0.1]) && !validBasis([5, 0], [0, 1]) && validBasis([1, 0], [0, 1]));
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
// ---- 整数の道具（どれも 2^53 より小さい整数だけを使うので、JavaScript の数でも正確）
function gcdN(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function divisorsOf(n) { let d = []; for (let k = 1; k * k <= n; k++) if (n % k === 0) { d.push(k); if (k * k !== n) d.push(n / k); } return d.sort((x, y) => x - y); }
function isPrimeN(n) { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true; }
function primesBelow(n) { let o = []; for (let k = 2; k < n; k++) if (isPrimeN(k)) o.push(k); return o; }
function r2Brute(n) {                  // x² + y² = n となる整数の組 (x, y) を全部数える（符号と順番も区別）
  let c = 0, m = Math.floor(Math.sqrt(n)) + 1;
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) if (x * x + y * y === n) c++;
  return c;
}
function r2Table(N) {                  // r2(0)…r2(N) をまとめて数える
  let t = new Array(N + 1).fill(0), m = Math.floor(Math.sqrt(N));
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) { let s = x * x + y * y; if (s <= N) t[s]++; }
  return t;
}
function r2Jacobi(n) {                 // ヤコビの公式：4 ×（4 で割って 1 余る約数の数 − 3 余る約数の数）
  let d1 = 0, d3 = 0; for (let d of divisorsOf(n)) { if (d % 4 === 1) d1++; else if (d % 4 === 3) d3++; }
  return 4 * (d1 - d3);
}
function r4Jacobi(n) { let s = 0; for (let d of divisorsOf(n)) if (d % 4 !== 0) s += d; return 8 * s; }   // 8 ×（4 で割れない約数の和）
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
// ---- 二次形式 ax² + bxy + cy²（判別式 D = b² − 4ac < 0）
function reducedForms(D) {             // 簡約された原始的な形式を全部：−a < b ≤ a ≤ c、a = c なら b ≥ 0、gcd(a, b, c) = 1
  let out = [];
  if (D >= 0 || (((D % 4) + 4) % 4 !== 0 && ((D % 4) + 4) % 4 !== 1)) return out;
  for (let a = 1; 3 * a * a <= -D; a++) for (let b = -a + 1; b <= a; b++) {
    let num = b * b - D; if (num % (4 * a) !== 0) continue;
    let c = num / (4 * a); if (c < a || (a === c && b < 0)) continue;
    if (gcdN(gcdN(a, b), c) === 1) out.push([a, b, c]);
  }
  return out;
}
function repCounts(f, N) {             // r[n] = 形式 f が n を表す (x, y) の組の数（n = 0…N）。4a·Q = (2ax + by)² + |D|y² を使って範囲を決める
  let [a, b, c] = f, r = new Array(N + 1).fill(0), Dm = 4 * a * c - b * b, ym = Math.floor(Math.sqrt(4 * a * N / Dm)) + 1;
  for (let y = -ym; y <= ym; y++) {
    let xm = Math.floor((Math.sqrt(4 * a * N) + Math.abs(b * y)) / (2 * a)) + 1;
    for (let x = -xm; x <= xm; x++) { let v = a * x * x + b * x * y + c * y * y; if (v <= N) r[v]++; }
  }
  return r;
}
function formStr(f) {
  let [a, b, c] = f, s = (a === 1 ? '' : a) + 'x²';
  if (b !== 0) s += (b < 0 ? ' − ' : ' + ') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'xy';
  return s + ' + ' + (c === 1 ? '' : c) + 'y²';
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
function drawCurve(g, xs, ys, col, sw) {
  let pts = []; for (let i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]);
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
