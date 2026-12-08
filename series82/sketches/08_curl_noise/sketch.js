// ============================================
// 08 渦の流れ（カールノイズ）─ 07 の流れ場は、粒子がだんだん何本かの筋に集まってしまう（流れが寄ってくる所 = 吸い込み）。
// ノイズ ψ を「流れ関数」と見て、その回転（カール）v = (∂ψ/∂y, −∂ψ/∂x) を流れにすると、湧き出しも吸い込みもない流れになる（発散 0）。
// ψ の等高線に沿って回るだけなので、粒子は固まらない（ψ に、ふちで 0 になる sin をかけて、枠の外へ出ないようにした）。同じ場所から出発した粒子で、左右の散らばり方（ばらつき）をくらべる
// （水や煙の本物の流体の計算はシリーズ 44 へ）
// ↑↓ 粒子の数 / ← → ノイズの細かさ / D 混み具合のマス / R 出発しなおす / N 新しい種 / S 画面を保存
// ============================================

const COUNTS8 = [1000, 2500, 5000];        // ★ 粒子の数の候補（左右それぞれ）
const SCALES8 = [0.003, 0.005, 0.008];     // ★ ノイズの細かさ
const SPEED8 = 1.6;                        // ★ 平均の速さ（画素 / フレーム）
const GRID8 = [12, 8];                     // ★ 混み具合を数えるマスの数（横, 縦）
let seed8 = 1, cI8 = 1, sI8 = 1, dens8 = true, L8 = null, R8 = null, area8 = null, kap8 = 1, cvL8 = [], cvR8 = [], t8 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  restart8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart8(); }
function psi8(x, y, sc, w, h) { return fbm2(x * sc, y * sc, 3, 2, 0.5) * Math.sin((Math.PI * x) / w) * Math.sin((Math.PI * y) / h); }   // 流れ関数：ふちで 0 → ふちに沿って流れ、外へ出ない
function angVel(x, y, sc) { let a = fbm2(x * sc, y * sc, 3, 2, 0.5) * 2 * Math.PI * 1.5; return [SPEED8 * Math.cos(a), SPEED8 * Math.sin(a)]; }   // 07 と同じ：向きだけノイズ
function curlVel8(x, y, sc, kap, w, h) { let v = curlVel((a, b) => psi8(a, b, sc, w, h), x, y, 0.5); return [kap * v[0], kap * v[1]]; }
function speedScale(sc, w, h) {            // カールの速さの平均が SPEED8 になる倍率（ふだんの乱数はずらさない）
  rngPush(999); let s = 0; for (let i = 0; i < 2000; i++) { let v = curlVel((a, b) => psi8(a, b, sc, w, h), rnd() * w, rnd() * h, 0.5); s += Math.hypot(v[0], v[1]); } rngPop();
  return SPEED8 / Math.max(1e-9, s / 2000);
}
function scatter(n, w, h) { let P = { n, x: new Float64Array(n), y: new Float64Array(n) }; for (let i = 0; i < n; i++) { P.x[i] = rnd() * w; P.y[i] = rnd() * h; } return P; }
function copyParts(P) { return { n: P.n, x: Float64Array.from(P.x), y: Float64Array.from(P.y) }; }
function advect(P, vf, w, h) {             // 1 歩（中点法）。はしから出たら反対側へ（数は変わらない）
  for (let i = 0; i < P.n; i++) {
    let v1 = vf(P.x[i], P.y[i]), v2 = vf(P.x[i] + 0.5 * v1[0], P.y[i] + 0.5 * v1[1]);
    P.x[i] = ((P.x[i] + v2[0]) % w + w) % w; P.y[i] = ((P.y[i] + v2[1]) % h + h) % h;
  }
}
function countCV(P, w, h) {                // マスごとの粒子の数のばらつき（標準偏差 ÷ 平均）。一様なら小さい
  let gx = GRID8[0], gy = GRID8[1], c = new Float64Array(gx * gy);
  for (let i = 0; i < P.n; i++) c[Math.min(gy - 1, Math.floor((P.y[i] / h) * gy)) * gx + Math.min(gx - 1, Math.floor((P.x[i] / w) * gx))]++;
  let m = P.n / (gx * gy), v = 0; for (let k = 0; k < c.length; k++) v += (c[k] - m) ** 2;
  return { cv: Math.sqrt(v / c.length) / m, c };
}
function restart8() {
  let pw = Math.floor((width - 110) / 2), ph = Math.max(200, Math.min(Math.round(pw * 0.7), height - 330));
  area8 = { w: pw, h: ph, xa: 40, xb: 70 + pw, y: 120 };
  nzSeed(seed8); seedRng(seed8); kap8 = speedScale(SCALES8[sI8], pw, ph);
  L8 = scatter(COUNTS8[cI8], pw, ph); R8 = copyParts(L8); cvL8 = []; cvR8 = []; t8 = 0;
}

function draw() {
  background(...BG);
  hudTitle('渦の流れ（カールノイズ）：ノイズの回転を流れにすると、粒子が固まらない', '↑↓ 粒子の数　← → ノイズの細かさ　D 混み具合のマス　R 出発しなおす　N 新しい種　S 画面を保存');
  let sc = SCALES8[sI8], w = area8.w, h = area8.h;
  if (t8 < 3000) {
    advect(L8, (x, y) => angVel(x, y, sc), w, h); advect(R8, (x, y) => curlVel8(x, y, sc, kap8, w, h), w, h); t8++;
    let a = countCV(L8, w, h), b = countCV(R8, w, h); cvL8.push(a.cv); cvR8.push(b.cv);
  }
  let panels = [[area8.xa, L8, '07 と同じ流れ場：向き = ノイズ × 2π', RUST, cvL8], [area8.xb, R8, 'カールノイズ：v = (∂ψ/∂y, −∂ψ/∂x)、ψ はふちで 0', MOSS, cvR8]];
  for (let [px, P, title, col, cv] of panels) {
    noStroke(); fill(...PANEL); rect(px, area8.y, w, h);
    if (dens8) {                            // 混み具合：平均より多いマスは濃く
      let r = countCV(P, w, h), gx = GRID8[0], gy = GRID8[1], m = P.n / (gx * gy);
      for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { let k = r.c[j * gx + i] / m; fill(...col, clampv((k - 1) * 70, 0, 140)); rect(px + (i * w) / gx, area8.y + (j * h) / gy, w / gx, h / gy); }
    }
    let ctx = drawingContext; ctx.fillStyle = 'rgb(' + INK.join(',') + ')';
    for (let i = 0; i < P.n; i++) ctx.fillRect(px + P.x[i] - 1, area8.y + P.y[i] - 1, 2, 2);
    frameBox(px, area8.y, w, h);
    note(title, px, area8.y - 12, INK, 15);
    note('ばらつき（標準偏差 ÷ 平均）= ' + fmtN(cv[cv.length - 1] || 0, 3), px, area8.y + h + 22, col, 15);
  }
  // ---- 下：ばらつきの変化
  let g = { x: area8.xa + 40, y: area8.y + h + 60, w: width - area8.xa - 110, h: Math.max(80, height - (area8.y + h + 60) - 80), x0: 0, x1: Math.max(300, cvL8.length), y0: 0, y1: Math.max(0.5, ...cvL8.slice(-300), ...cvR8.slice(-300)) * 1.1 };
  plotAxes(g, 'フレーム', 'マスごとの粒子の数のばらつき（最初はどちらも同じ）', [0, g.x1], [0, +g.y1.toFixed(2)]);
  drawCurve(g, cvL8, RUST, 2); drawCurve(g, cvR8, MOSS, 2.5);
  legend(g.x + 12, g.y + 16, [[RUST, '向き = ノイズ（07）'], [MOSS, 'カールノイズ']]);
  note('種 ' + seed8 + '　粒子 ' + L8.n + ' 個ずつ　フレーム ' + t8, area8.xa, height - 16, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { cI8 = Math.min(COUNTS8.length - 1, cI8 + 1); restart8(); }
  if (key === DOWN_ARROW) { cI8 = Math.max(0, cI8 - 1); restart8(); }
  if (key === RIGHT_ARROW) { sI8 = Math.min(SCALES8.length - 1, sI8 + 1); restart8(); }
  if (key === LEFT_ARROW) { sI8 = Math.max(0, sI8 - 1); restart8(); }
  if (key === 'd' || key === 'D') dens8 = !dens8;
  if (key === 'r' || key === 'R') restart8();
  if (key === 'n' || key === 'N') { seed8++; restart8(); }
  if (key === 's' || key === 'S') saveCanvas('curl_noise', 'png');
  return false;
}

// やってみよう
// 1. しばらく待って、左の粒子が何本の筋に集まるか数えよう。右はどう？
// 2. 下のグラフで、左のばらつきはどこまで上がる？ 右は？
// 3. 右の粒子は、ψ の等高線（04 の線）に沿ってぐるぐる回っている。どこで速く、どこで遅い？
// 4. curlVel8 の (∂ψ/∂y, −∂ψ/∂x) を (∂ψ/∂x, ∂ψ/∂y)（ψ の坂の向き）にかえると、何が起きる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(91); seedRng(91); let sc = 0.005, w = 360, h = 240, kap = speedScale(sc, w, h);
  let cvf = (x, y) => curlVel8(x, y, sc, kap, w, h), avf = (x, y) => angVel(x, y, sc), dC = 0, dA = 0, mag = 0, perp = 0;
  for (let i = 0; i < 400; i++) {
    let x = rnd() * w, y = rnd() * h; dC += Math.abs(divAt(cvf, x, y, 0.85)); dA += Math.abs(divAt(avf, x, y, 0.85));
    let v = cvf(x, y), e = 1e-3, gx = (psi8(x + e, y, sc, w, h) - psi8(x - e, y, sc, w, h)) / (2 * e), gy = (psi8(x, y + e, sc, w, h) - psi8(x, y - e, sc, w, h)) / (2 * e);
    mag += Math.hypot(v[0], v[1]); perp += Math.abs(v[0] * gx + v[1] * gy) / (Math.hypot(v[0], v[1]) * Math.hypot(gx, gy) + 1e-30);
  }
  check('カールノイズの発散（中心差分）≈ 0：平均 ' + dC.toExponential(1) + '、速さ ÷ 長さの目安 ' + fmtN(mag / 400 / 100, 3) + ' の 100 分の 1 未満', dC / 400 < (mag / 400 / 100) / 100);
  check('07 の流れ場の発散はずっと大きい（カールの 100 倍より大きい）', dA > 100 * dC && dA / 400 > 1e-3);
  check('カールの流れは ψ の坂の向きと直角（ψ の等高線に沿う）：cos の平均 < 1e-3', perp / 400 < 1e-3);
  let A = scatter(1500, w, h), B = copyParts(A), cv0 = countCV(A, w, h).cv;
  for (let k = 0; k < 250; k++) { advect(A, avf, w, h); advect(B, cvf, w, h); }
  let cA = countCV(A, w, h).cv, cB = countCV(B, w, h).cv;
  check('同じ場所から 250 歩：ばらつきは 向き = ノイズ（' + fmtN(cA, 2) + '）> カール（' + fmtN(cB, 2) + '）、カールは最初（' + fmtN(cv0, 2) + '）の 2 倍未満', cA > cB && cB < 2 * cv0);
  let run = (sd) => { nzSeed(sd); seedRng(sd); let P = scatter(200, w, h), k2 = speedScale(sc, w, h); for (let k = 0; k < 60; k++) advect(P, (x, y) => curlVel8(x, y, sc, k2, w, h), w, h); return hashNums(Array.from(P.x).concat(Array.from(P.y))); };
  let h1 = run(5), h2 = run(5), h3 = run(6);
  check('同じ種 → 60 歩あとの位置の指紋が同じ、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
  reportSelfTest();
}

// ==================================================
// ここから下は「ノイズの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（「霧と苔」：うすい灰緑の地、濃い炭色の文字、苔の緑とさびの橙。明るさもはっきり変える）
const BG = [232, 236, 228];              // 背景（霧のような灰緑）
const INK = [36, 40, 42];                // 文字（炭色）
const MOSS = [78, 116, 52], RUST = [184, 86, 43], SLATE = [58, 98, 128], SAND = [196, 160, 88], PLUM = [126, 84, 118];
const DIMC = [104, 112, 106], PANEL = [246, 248, 243], LINEC = [192, 200, 188], GRIDC = [220, 226, 216];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function meanArr(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h); }
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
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
// ---- 自作のノイズ（p5 の noise() は使わない）。格子点ごとの乱数の表を、種から作る
// nzP：0〜255 を混ぜた並び（2 回くり返して 512 個）、nzV：格子点の値（−1〜1）、nzGx・nzGy：格子点の傾き（8 方向の長さ 1 の矢印）
const nzP = new Uint16Array(512), nzV = new Float64Array(256), nzGx = new Float64Array(256), nzGy = new Float64Array(256);
let nzSeedNow = null;
function nzSeed(s) {                   // 種 s から表を作る（ふだんの乱数の列はずらさない）
  rngPush(s);
  for (let i = 0; i < 256; i++) nzP[i] = i;
  for (let i = 255; i > 0; i--) { let j = rndInt(i + 1), t = nzP[i]; nzP[i] = nzP[j]; nzP[j] = t; }   // フィッシャー–イェーツで混ぜる
  for (let i = 0; i < 256; i++) nzP[i + 256] = nzP[i];
  for (let i = 0; i < 256; i++) nzV[i] = rnd() * 2 - 1;
  for (let i = 0; i < 256; i++) { let k = rndInt(8); nzGx[i] = Math.cos((k * Math.PI) / 4); nzGy[i] = Math.sin((k * Math.PI) / 4); }
  rngPop(); nzSeedNow = s;
}
function fadeLin(t) { return t; }                                  // つなぎ方：直線（かどができる）
function fade3(t) { return t * t * (3 - 2 * t); }                  // 3 次：3t² − 2t³（傾きが 0 でつながる）
function fade5(t) { return t * t * t * (t * (t * 6 - 15) + 10); }  // 5 次：6t⁵ − 15t⁴ + 10t³（曲がり方も 0 でつながる）
let nzFade = fade5;                    // 値ノイズのつなぎ方（00・01 で切りかえる）
function hash1(i) { return nzP[i & 255]; }
function hash2(i, j) { return nzP[nzP[i & 255] + (j & 255)]; }
function hash3(i, j, k) { return nzP[nzP[nzP[i & 255] + (j & 255)] + (k & 255)]; }
function vnoise1(x) {                  // 1 次元の値ノイズ（−1〜1）。整数の点ではその格子点の値そのもの
  let i = Math.floor(x), a = nzV[hash1(i)], b = nzV[hash1(i + 1)];
  return a + (b - a) * nzFade(x - i);
}
function vnoise2(x, y) {               // 2 次元の値ノイズ（−1〜1）：4 すみの値を、なめらかな重みでまぜる
  let i = Math.floor(x), j = Math.floor(y), u = nzFade(x - i), v = nzFade(y - j);
  let a = nzV[hash2(i, j)], b = nzV[hash2(i + 1, j)], c = nzV[hash2(i, j + 1)], d = nzV[hash2(i + 1, j + 1)];
  let top = a + (b - a) * u, bot = c + (d - c) * u;
  return top + (bot - top) * v;
}
function vnoise3(x, y, z) {            // 3 次元の値ノイズ（−1〜1）。8 すみ。10 のループで使う
  let i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = fade5(x - i), v = fade5(y - j), w = fade5(z - k);
  let c = (di, dj, dk) => nzV[hash3(i + di, j + dj, k + dk)];
  let x00 = c(0, 0, 0) + (c(1, 0, 0) - c(0, 0, 0)) * u, x10 = c(0, 1, 0) + (c(1, 1, 0) - c(0, 1, 0)) * u;
  let x01 = c(0, 0, 1) + (c(1, 0, 1) - c(0, 0, 1)) * u, x11 = c(0, 1, 1) + (c(1, 1, 1) - c(0, 1, 1)) * u;
  let y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}
function gnoise2(x, y) {               // 2 次元の勾配ノイズ（パーリンノイズのしくみ、−1〜1）：すみの傾きと、すみからの向きの内積をまぜる
  let i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fade5(fx), v = fade5(fy);
  let h00 = hash2(i, j), h10 = hash2(i + 1, j), h01 = hash2(i, j + 1), h11 = hash2(i + 1, j + 1);
  let n00 = nzGx[h00] * fx + nzGy[h00] * fy, n10 = nzGx[h10] * (fx - 1) + nzGy[h10] * fy;
  let n01 = nzGx[h01] * fx + nzGy[h01] * (fy - 1), n11 = nzGx[h11] * (fx - 1) + nzGy[h11] * (fy - 1);
  let top = n00 + (n10 - n00) * u, bot = n01 + (n11 - n01) * u;
  return Math.SQRT2 * (top + (bot - top) * v);   // 2 次元では最大 √½ なので √2 倍して −1〜1 に
}
function fbm2(x, y, oct, lac, gain, nf) {   // fBm：周波数を lac 倍・振幅を gain 倍にして oct 枚重ねる。振幅の合計で割るので −1〜1
  nf = nf || gnoise2; let s = 0, a = 1, f = 1, tot = 0;
  for (let o = 0; o < oct; o++) { s += a * nf(x * f + o * 31.7, y * f - o * 17.3); tot += a; a *= gain; f *= lac; }
  return s / tot;
}
function fbm3(x, y, z, oct, lac, gain) {    // 3 次元の値ノイズを重ねた fBm（−1〜1）
  let s = 0, a = 1, f = 1, tot = 0;
  for (let o = 0; o < oct; o++) { s += a * vnoise3(x * f + o * 31.7, y * f - o * 17.3, z * f + o * 11.1); tot += a; a *= gain; f *= lac; }
  return s / tot;
}
// ---- 流れ関数 ψ の回転（カール）：v = (∂ψ/∂y, −∂ψ/∂x)。中心差分で。湧き出しも吸い込みもない（発散 0）流れになる
function curlVel(psi, x, y, h) {
  return [(psi(x, y + h) - psi(x, y - h)) / (2 * h), -(psi(x + h, y) - psi(x - h, y)) / (2 * h)];
}
function divAt(vf, x, y, h) {          // 発散 ∂vx/∂x + ∂vy/∂y（中心差分）
  return (vf(x + h, y)[0] - vf(x - h, y)[0]) / (2 * h) + (vf(x, y + h)[1] - vf(x, y - h)[1]) / (2 * h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 800 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 800)), pts = [];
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
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MOSS : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function hashNums(arr) {               // 数の列を 1e-6 に丸めた整数にして混ぜた「指紋」（同じ列なら同じ数）
  let h = 2166136261;
  for (let v of arr) { let q = Math.round(v * 1e6); h = Math.imul(h ^ (q | 0), 16777619) >>> 0; h = Math.imul(h ^ Math.floor(q / 4294967296), 16777619) >>> 0; }
  return h;
}
