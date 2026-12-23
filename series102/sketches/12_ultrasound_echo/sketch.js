// ============================================
// 12 超音波のこだま ─ 皮ふの上の探触子から短い音のパルス（数 MHz）を出し、境目で跳ね返ったこだまを待つ。
// 帰ってくるまでの時間 t から、深さ = 音速 × t ÷ 2（行って帰ってくるので 2 で割る。音速は 1540 m/s とみなす）。
// 跳ね返る割合は、音響インピーダンス Z（= 密度 × 音速）の差で決まる：R = ((Z2 − Z1) / (Z2 + Z1))²
// こだまの強さを明るさにして、探触子を動かしながら 1 列ずつ並べると、断面の絵（B モード）になる
// ドラッグ 探触子を動かす　スペース 自動で動かす　↑↓ 周波数　T 深さの補正　R 最初から　S 保存
// ============================================

const SOUND12 = 0.154;                   // 音速 [cm/µs]（= 1540 m/s）
const WCM12 = 6, DCM12 = 8;              // 断面のはばと深さ [cm]
const NX12 = 120, NZ12 = 800;            // 列の数、深さの刻み（0.01 cm）
const FLIST12 = [2, 3.5, 5, 7.5];        // ★ 周波数の選びかた [MHz]
// 学習用の代表的な値：[名前, Z（10⁶ kg/m²s）, 弱まり方 dB/(cm·MHz), 細かい粒の跳ね返り, 絵の色]
const MAT12 = [['皮ふ', 1.62, 0.5, 0.012, [196, 160, 140]], ['脂肪', 1.36, 0.5, 0.004, [214, 190, 120]], ['筋肉', 1.70, 0.6, 0.008, [170, 84, 84]], ['液体のふくろ', 1.50, 0.0, 0.0, [70, 120, 180]], ['臓器', 1.65, 0.5, 0.012, [140, 96, 120]], ['骨', 7.0, 12, 0.02, [226, 220, 200]]];
let probeX = 0, auto12 = true, if12 = 1, tgc12 = true, grain12 = null, bmode12 = null, seen12 = 0, dir12 = 1, clock12 = 0, gScene12, gB12, line12 = null, drag12 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(1200); grain12 = Float32Array.from({ length: NX12 * NZ12 }, () => randn());       // 組織の細かい粒（ざらざら模様のもと）
  gScene12 = grayNew(180, 240); let d = gScene12.id.data; for (let j = 0; j < 240; j++) for (let i = 0; i < 180; i++) { let c = MAT12[matAt(((i + 0.5) / 180 - 0.5) * WCM12, ((j + 0.5) / 240) * DCM12)][4], q = 4 * (j * 180 + i); d[q] = c[0] * 0.75; d[q + 1] = c[1] * 0.75; d[q + 2] = c[2] * 0.75; d[q + 3] = 255; }
  gScene12.cx.putImageData(gScene12.id, 0, 0); gB12 = grayNew(NX12, NZ12 / 4); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { probeX = -WCM12 / 2; dir12 = 1; if12 = 1; tgc12 = true; auto12 = true; bmode12 = new Float64Array(NX12 * (NZ12 / 4)).fill(-99); }
function matAt(x, z) {                   // 断面の模型（自作の形）：上から 皮ふ → 脂肪 → 筋肉 → 臓器。中に液体のふくろと骨
  if (((x + 1.1) / 0.95) ** 2 + ((z - 3.9) / 0.75) ** 2 < 1) return 3;
  if (((x - 1.5) / 0.85) ** 2 + ((z - 4.6) / 0.4) ** 2 < 1) return 5;
  if (z < 0.25) return 0; if (z < 1.15 + 0.15 * Math.sin(1.7 * x)) return 1; if (z < 2.7 + 0.2 * Math.sin(1.1 * x + 1)) return 2; return 4;
}
function reflR(z1, z2) { return ((z2 - z1) / (z2 + z1)) ** 2; }          // 跳ね返るエネルギーの割合
function depthOf(tUs) { return (SOUND12 * tUs) / 2; }                    // 時間 [µs] → 深さ [cm]
function bounds12(matF, x) { let out = [], m = matF(x, 0.005); for (let k = 1; k < NZ12; k++) { let q = matF(x, (k + 0.5) * 0.01); if (q !== m) { out.push({ z: k * 0.01, a: m, b: q }); m = q; } } return out; }
function sigmaCm(f) { return (0.7 * SOUND12) / f; }                      // パルスの長さのめやす（波長 = 音速 / 周波数 の 0.7 倍）
function aLine(matF, x, f, grain) {      // 1 本の線のこだまの大きさ（包絡線）。跳ね返る点ごとに、短い波束を足し合わせる
  let re = new Float64Array(NZ12), im = new Float64Array(NZ12), env = new Float64Array(NZ12), amp = 1, m = matF(x, 0.005), sg = sigmaCm(f) / Math.SQRT2, W = Math.ceil((3.5 * sg) / 0.01), kw = [];
  for (let q = -W; q <= W; q++) { let z = q * 0.01, e = Math.exp(-(z * z) / (2 * sg * sg)), p = (4 * Math.PI * f * z) / SOUND12; kw.push([e * Math.cos(p), e * Math.sin(p)]); }
  for (let k = 0; k < NZ12; k++) {
    let n = matF(x, (k + 0.5) * 0.01), r = grain ? MAT12[n][3] * grain[k] : 0;
    if (n !== m) { let g = (MAT12[n][1] - MAT12[m][1]) / (MAT12[n][1] + MAT12[m][1]); r += g; }                // 境目：圧力の跳ね返り（2 乗すると R）
    if (r !== 0) for (let q = -W; q <= W; q++) { let t = k + q; if (t >= 0 && t < NZ12) { re[t] += amp * r * kw[q + W][0]; im[t] += amp * r * kw[q + W][1]; } }
    if (n !== m) { amp *= 1 - reflR(MAT12[m][1], MAT12[n][1]); m = n; }                                          // 行きと帰りで境目を 2 回通る：1 − R
    amp *= Math.pow(10, (-2 * MAT12[n][2] * f * 0.01) / 20);                                                    // 往復の弱まり
  }
  for (let k = 0; k < NZ12; k++) env[k] = Math.hypot(re[k], im[k]); return env;
}
function toDb(v, k, f) { return 20 * Math.log10(Math.max(1e-7, v)) + (tgc12 ? 2 * 0.5 * f * k * 0.01 : 0); }      // 深さの補正（TGC）：0.5 dB/(cm·MHz) ぶんを足しもどす

function geo12() { let h = Math.min(500, height - 290), w = (h * WCM12) / DCM12; return { h, w, y: 132, x1: 70, x2: 70 + w + 70, x3: 70 + 2 * w + 150 }; }
function draw() {
  roomBg();
  hudTitle('超音波のこだま：深さ = 音速 × 時間 ÷ 2', 'ドラッグ 探触子を動かす　スペース 自動で動かす　↑↓ 周波数　T 深さの補正　R 最初から　S 保存');
  let { h, w, y, x1, x2, x3 } = geo12(), f = FLIST12[if12], n = 1;
  if (drag12) { auto12 = false; probeX = clampv(((mouseX - x1) / w - 0.5) * WCM12, -WCM12 / 2, WCM12 / 2); }
  if (auto12) { n = 1; probeX += (dir12 * WCM12) / NX12 * 0.75; if (probeX > WCM12 / 2) { probeX = WCM12 / 2; dir12 = -1; } if (probeX < -WCM12 / 2) { probeX = -WCM12 / 2; dir12 = 1; } }
  let col = Math.min(NX12 - 1, Math.floor((probeX / WCM12 + 0.5) * NX12)), cx = ((col + 0.5) / NX12 - 0.5) * WCM12; line12 = aLine(matAt, cx, f, grain12.subarray(col * NZ12, (col + 1) * NZ12));
  for (let j = 0; j < NZ12 / 4; j++) { let v = 0; for (let q = 0; q < 4; q++) v = Math.max(v, line12[4 * j + q]); bmode12[j * NX12 + col] = toDb(v, 4 * j + 2, f); }
  grayPut(gB12, bmode12, -66, -12); grayDraw(gScene12, x1, y, w, h); grayDraw(gB12, x2, y, w, h);
  note('断面の模型（本当の形）', x1, y - 34, INK, 14); note('B モードの絵（こだまの強さを明るさに）', x2, y - 34, AMB, 14); note('今の 1 列のこだま（A モード）', x3, y - 34, INK, 14);
  noStroke(); fill(...DIMC); textSize(12); textAlign(RIGHT, CENTER); for (let z = 0; z <= 8; z += 2) { text(z + ' cm', x1 - 6, y + (z / 8) * h); text(z + ' cm', x2 - 6, y + (z / 8) * h); }
  let px = x1 + ((col + 0.5) / NX12) * w, qx = x2 + ((col + 0.5) / NX12) * w; fill(...MINT); rect(px - 16, y - 24, 32, 22, 4); stroke(MINT[0], MINT[1], MINT[2], 150); strokeWeight(1); line(px, y, px, y + h); line(qx, y, qx, y + h);
  // ---- 進むパルスと、もどるこだま（ゆっくり）
  let bs = bounds12(matAt, cx); clock12 = (clock12 + Math.min(deltaTime, 50) / 1000) % 5.4; let far = clock12 * 3; noFill(); if (far < DCM12) { stroke(...AMB); strokeWeight(4); line(px - 14, y + (far / 8) * h, px + 14, y + (far / 8) * h); }
  for (let b of bs) { let z = 2 * b.z - far; if (far > b.z && z > 0) { stroke(158, 204, 240, 90 + 165 * Math.min(1, 3 * Math.sqrt(reflR(MAT12[b.a][1], MAT12[b.b][1])))); strokeWeight(2.5); line(px - 11, y + (z / 8) * h, px + 11, y + (z / 8) * h); } }
  // ---- A モード
  let g = { x: x3, y, w: Math.max(160, width - x3 - 50), h, x0: -70, x1: 0, y0: DCM12, y1: 0 }; plotAxes(g, '強さ [dB]' + (tgc12 ? '（深さの補正あり）' : '（補正なし）'), '', [-60, -40, -20, 0], []);
  let pts = []; for (let k = 0; k < NZ12; k += 2) pts.push([gX(g, toDb(Math.max(line12[k], line12[k + 1]), k, f)), gY(g, k * 0.01)]); stroke(...ICE); strokeWeight(1.5); polyline(pts); noStroke(); fill(...DIMC); textSize(12); textAlign(RIGHT, CENTER); for (let z = 0; z <= 8; z += 2) text(fmtN((2 * z) / SOUND12, 0) + ' µs', x3 - 6, y + (z / 8) * h);
  // ---- 下：境目の表
  let ty = y + h + 54; note('周波数 ' + f + ' MHz（波長 ' + fmtN((SOUND12 / f) * 10, 2) + ' mm）　高いほど細かく見えるが、深くまで届かない', 50, ty, AMB, 15);
  bs.slice(0, 6).forEach((b, k) => { let x = 50 + (k % 3) * ((width - 280) / 3), yy = ty + 26 + Math.floor(k / 3) * 22; note(MAT12[b.a][0] + '→' + MAT12[b.b][0] + '　' + fmtN((2 * b.z) / SOUND12, 1) + ' µs → ' + fmtN(b.z, 2) + ' cm　R = ' + fmtN(reflR(MAT12[b.a][1], MAT12[b.b][1]) * 100, 2) + ' %', x, yy, INK, 13); });
  note('液体のふくろ：中は黒く、うしろが明るい（弱まらないから）。骨：うしろに影ができる。値は学習用の代表的な値、横のぼけや斜めの反射は入れていない', 50, ty + 74, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { let { h, w, y, x1 } = geo12(); drag12 = mouseX > x1 - 20 && mouseX < x1 + w + 20 && mouseY > y - 40 && mouseY < y + h; }
function mouseReleased() { drag12 = false; }
function keyPressed() {
  if (key === ' ') auto12 = !auto12;
  if (key === UP_ARROW) if12 = Math.min(FLIST12.length - 1, if12 + 1);
  if (key === DOWN_ARROW) if12 = Math.max(0, if12 - 1);
  if (key === 't' || key === 'T') tgc12 = !tgc12;
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('ultrasound', 'png');
  return false;
}

// やってみよう
// 1. 骨の上に探触子を置こう。骨のうしろのこだまはどうなる？ 液体のふくろのうしろは？
// 2. ↑↓ で周波数を変えて 1 往復させよう。境目の線の細さと、深い所の見え方は？
// 3. T で深さの補正を切ると、どこが暗くなる？
// 4. ★ MAT12 の筋肉の Z を 0.0004（空気）にすると、その先は見える？（検査でゼリーを塗る理由）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('深さ = 音速 × 時間 ÷ 2：100 µs で 7.7 cm、往復の計算で元にもどる', near(depthOf(100), 7.7, 1e-9) && near(depthOf((2 * 3.21) / SOUND12), 3.21, 1e-12));
  let p = MAT12.map((m) => m[1]), sym = true, ene = true; for (let a of p) for (let b of p) { if (reflR(a, b) !== reflR(b, a)) sym = false; let t = (4 * a * b) / (a + b) ** 2; if (!near(reflR(a, b) + t, 1, 1e-12)) ene = false; }
  check('R は Z1 と Z2 を入れかえても同じ。跳ね返る分 R + 通る分 4Z1Z2/(Z1 + Z2)² = 1', sym && ene);
  check('同じ物質なら R = 0、筋肉と空気では 99.9 % 以上が跳ね返る、筋肉と骨は 30〜50 %', reflR(1.7, 1.7) === 0 && reflR(1.7, 0.0004) > 0.999 && reflR(1.7, 7) > 0.3 && reflR(1.7, 7) < 0.5);
  let one = (x, z) => (z < 3 ? 1 : 2), e = aLine(one, 0, 3.5, null), pk = argMax(e), g0 = (1.7 - 1.36) / (1.7 + 1.36), at = Math.pow(10, (-2 * 0.5 * 3.5 * 3) / 20);
  check('境目が 3 cm にあると、こだまの山も 3 cm（±0.02 cm）。高さ = √R × 往復の弱まり（±2 %）', Math.abs((pk + 0.5) * 0.01 - 3) < 0.02 && Math.abs(e[pk] / (g0 * at) - 1) < 0.02);
  let wid = (f) => { let v = aLine(one, 0, f, null), m = Math.max(...v), c = 0; for (let q of v) if (q > m / 2) c++; return c; }; check('周波数が高いほど、こだまの山は細い（2 MHz：' + wid(2) + ' 点、7.5 MHz：' + wid(7.5) + ' 点）', wid(2) > 2 * wid(7.5) && wid(7.5) > 0);
  let deep = (f) => { let v = aLine((x, z) => (z < 6 ? 1 : 2), 0, f, null); return Math.max(...v); }; check('周波数が高いほど、深い所（6 cm）のこだまは弱い', deep(7.5) < 0.1 * deep(2) && deep(7.5) > 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「画像をつくる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（読影室：炭色の部屋、青白い画像の光、こはく色の印）
const ROOM = [22, 24, 28];               // 背景（炭色）
const INK = [238, 236, 228];             // 文字（オフホワイト）
const ICE = [158, 204, 240], AMB = [255, 186, 92], MINT = [140, 220, 176], ROSE = [255, 134, 134], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [160, 168, 182], PANEL = [33, 37, 44], LINEC = [78, 86, 100];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function tagNote(s, x, y, col, sz) {     // 絵の上に重ねる文字（うしろに暗い板）
  textSize(sz || 14); noStroke(); fill(ROOM[0], ROOM[1], ROOM[2], 215); rect(x - 6, y - (sz || 14) - 3, textWidth(s) + 12, (sz || 14) + 11, 4); note(s, x, y, col, sz || 14);
}
function roomBg() { background(...ROOM); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ雑音をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function poissonOf(lam) {               // 平均 lam のポアソン分布の乱数。小さい平均は「かけ算で数える」方法、50 以上は正規分布で近似（四捨五入、0 以上）
  if (!(lam > 0)) return 0;
  if (lam >= 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * randn()));
  let lim = Math.exp(-lam), k = 0, p = rnd(); while (p > lim) { k++; p *= rnd(); } return k;
}
// ---- 数の配列 → 白黒の絵（n × n のマス。p5 を通さず、小さなキャンバスに直接書く）
function grayNew(w, h) { let cv = document.createElement('canvas'); cv.width = w; cv.height = h; let cx = cv.getContext('2d'); return { cv, cx, id: cx.createImageData(w, h), w, h }; }
function grayPut(g, arr, lo, hi) {      // arr の値 lo → 黒、hi → 青白い白
  let d = g.id.data, k = 255 / (hi - lo || 1);
  for (let i = 0; i < g.w * g.h; i++) { let v = (arr[i] - lo) * k; v = v > 0 ? (v < 255 ? v : 255) : 0; d[4 * i] = v * 0.95; d[4 * i + 1] = v * 0.985; d[4 * i + 2] = v; d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDiff(g, arr, m) {          // プラスは こはく色、マイナスは 青、0 は黒（差の絵）
  let d = g.id.data;
  for (let i = 0; i < g.w * g.h; i++) { let t = clampv(arr[i] / m, -1, 1), a = Math.abs(t); d[4 * i] = a * (t > 0 ? 255 : 80); d[4 * i + 1] = a * (t > 0 ? 180 : 150); d[4 * i + 2] = a * (t > 0 ? 80 : 255); d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDraw(g, x, y, w, h) {
  let c = drawingContext; c.save(); c.imageSmoothingEnabled = false; c.drawImage(g.cv, x, y, w, h); c.restore();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
