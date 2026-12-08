// ============================================
// 07 流れ場 ─ 画面のどの場所にも「向き」を 1 つ決める：角度 = ノイズの値 × 2π × 回り方。これが流れ場（矢印の場）。
// その上にたくさんの粒子を置き、毎フレーム矢印の向きに少しだけ進めて、通ったあとをうすい線で残していく。
// 粒子はしばらく進むと、乱数で決めた新しい場所から出直す。同じ種なら、同じ絵ができる
// ↑↓ 粒子の数 / ← → ノイズの細かさ / A 矢印 / C 消す / スペース 止める ⇔ 進める / N 新しい種 / S 画面を保存
// ============================================

const COUNTS7 = [500, 1500, 3000, 6000];   // ★ 粒子の数の候補
const SCALES7 = [0.0012, 0.0025, 0.005, 0.01];   // ★ ノイズの細かさ（1 画素あたりのノイズの座標）
const STEP7 = 1.6;                         // ★ 1 フレームに進む長さ（画素）
const TURN7 = 1.5;                         // ★ 回り方（角度 = ノイズ × 2π × これ）
const LIFE7 = 160;                         // ★ 粒子が出直すまでのフレーム数（だいたい）
const ALPHA7 = 26;                         // ★ 線の濃さ（0〜255）
let seed7 = 1, cI7 = 2, sI7 = 1, arrows7 = false, run7 = true, art7 = null, P7 = null, area7 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  restart7();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart7(); }
function flowAngle(x, y, sc) { return fbm2(x * sc, y * sc, 3, 2, 0.5) * 2 * Math.PI * TURN7; }
function newParts(n, w, h) {               // 粒子：位置 x, y と、残りの寿命
  let P = { n, x: new Float64Array(n), y: new Float64Array(n), life: new Int32Array(n), px: new Float64Array(n), py: new Float64Array(n) };
  for (let i = 0; i < n; i++) respawn(P, i, w, h);
  return P;
}
function respawn(P, i, w, h) { P.x[i] = rnd() * w; P.y[i] = rnd() * h; P.px[i] = P.x[i]; P.py[i] = P.y[i]; P.life[i] = LIFE7 / 2 + rndInt(LIFE7); }
function stepParts(P, w, h, sc) {          // 1 歩：矢印の向きに STEP7 だけ進む。外に出たか寿命が来たら出直す
  for (let i = 0; i < P.n; i++) {
    let a = flowAngle(P.x[i], P.y[i], sc);
    P.px[i] = P.x[i]; P.py[i] = P.y[i];
    P.x[i] += STEP7 * Math.cos(a); P.y[i] += STEP7 * Math.sin(a); P.life[i]--;
    if (P.x[i] < 0 || P.y[i] < 0 || P.x[i] >= w || P.y[i] >= h || P.life[i] <= 0) respawn(P, i, w, h);
  }
}
function restart7() {
  area7 = { x: 40, y: 96, w: Math.max(200, width - 380), h: Math.max(200, height - 150) };
  if (art7) art7.remove();
  art7 = createGraphics(area7.w, area7.h); art7.pixelDensity(1); art7.background(...PANEL);
  seedRng(seed7); nzSeed(seed7); P7 = newParts(COUNTS7[cI7], area7.w, area7.h);
}

function draw() {
  background(...BG);
  hudTitle('流れ場：ノイズの値を「向き」にして、粒子を流して線を残す', '↑↓ 粒子の数　← → ノイズの細かさ　A 矢印　C 消す　スペース 止める ⇔ 進める　N 新しい種　S 画面を保存');
  let sc = SCALES7[sI7];
  if (run7) {
    stepParts(P7, area7.w, area7.h, sc);
    let ctx = art7.drawingContext, cols = [MOSS, RUST, SLATE];
    ctx.lineWidth = 1;
    for (let c = 0; c < 3; c++) {          // 3 色に分けて、まとめて描く（速い）
      ctx.strokeStyle = 'rgba(' + cols[c][0] + ',' + cols[c][1] + ',' + cols[c][2] + ',' + ALPHA7 / 255 + ')'; ctx.beginPath();
      for (let i = c; i < P7.n; i += 3) { if (Math.abs(P7.x[i] - P7.px[i]) > STEP7 + 1e-9 || Math.abs(P7.y[i] - P7.py[i]) > STEP7 + 1e-9) continue; ctx.moveTo(P7.px[i], P7.py[i]); ctx.lineTo(P7.x[i], P7.y[i]); }
      ctx.stroke();
    }
  }
  image(art7, area7.x, area7.y); frameBox(area7.x, area7.y, area7.w, area7.h);
  if (arrows7) {
    let gs = 40;
    for (let y = gs / 2; y < area7.h; y += gs) for (let x = gs / 2; x < area7.w; x += gs) {
      let a = flowAngle(x, y, sc), X = area7.x + x, Y = area7.y + y;
      stroke(...INK, 170); strokeWeight(1.5); arrowLine(X - 13 * Math.cos(a), Y - 13 * Math.sin(a), X + 13 * Math.cos(a), Y + 13 * Math.sin(a), 7);
    }
  }
  let rx = area7.x + area7.w + 24;
  panelBox(rx, area7.y, width - rx - 30, 300);
  note('粒子 ' + P7.n + ' 個', rx + 16, area7.y + 32, INK, 17);
  note('ノイズの細かさ ' + sc, rx + 16, area7.y + 60, INK, 14);
  note('角度 = fbm(x, y) × 2π × ' + TURN7, rx + 16, area7.y + 86, RUST, 14);
  note('1 歩 = 向き (cos, sin) × ' + STEP7 + ' 画素', rx + 16, area7.y + 110, INK, 14);
  note('フレーム ' + frameCount + (run7 ? '' : '（止めている）'), rx + 16, area7.y + 140, DIMC, 13);
  note('種 ' + seed7 + '（同じ種 → 同じ絵）', rx + 16, area7.y + 164, DIMC, 13);
  note('A で矢印を出すと、線が矢印に', rx + 16, area7.y + 196, DIMC, 13);
  note('沿っているのがわかる', rx + 16, area7.y + 216, DIMC, 13);
  note('線が集まって濃い所 = 流れが', rx + 16, area7.y + 248, DIMC, 13);
  note('寄ってくる所（08 でくらべる）', rx + 16, area7.y + 268, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { cI7 = Math.min(COUNTS7.length - 1, cI7 + 1); restart7(); }
  if (key === DOWN_ARROW) { cI7 = Math.max(0, cI7 - 1); restart7(); }
  if (key === RIGHT_ARROW) { sI7 = Math.min(SCALES7.length - 1, sI7 + 1); restart7(); }
  if (key === LEFT_ARROW) { sI7 = Math.max(0, sI7 - 1); restart7(); }
  if (key === 'a' || key === 'A') arrows7 = !arrows7;
  if (key === 'c' || key === 'C') art7.background(...PANEL);
  if (key === ' ') run7 = !run7;
  if (key === 'n' || key === 'N') { seed7++; restart7(); }
  if (key === 's' || key === 'S') saveCanvas('flow_field', 'png');
  return false;
}

// やってみよう
// 1. ← → でノイズの細かさを変えると、線の曲がり方はどう変わる？
// 2. ★ TURN7 を 0.3 にすると？ 4 にすると？（渦がふえる？）
// 3. ★ STEP7 と ALPHA7 を変えて、えんぴつ・墨・絹糸のような線にしてみよう
// 4. N で種を変えて気に入った絵ができたら S で保存。同じ種なら、もう一度同じ絵が描ける

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(81); seedRng(81); let w = 400, h = 300, sc = 0.004, P = newParts(800, w, h), stepOk = true, inside = true, moved = 0;
  for (let k = 0; k < 120; k++) {
    stepParts(P, w, h, sc);
    for (let i = 0; i < P.n; i++) {
      if (!(P.x[i] >= 0 && P.y[i] >= 0 && P.x[i] < w && P.y[i] < h)) inside = false;
      if (P.x[i] !== P.px[i] || P.y[i] !== P.py[i]) { let d = Math.hypot(P.x[i] - P.px[i], P.y[i] - P.py[i]); if (d < STEP7 * 3) { moved++; if (!near(d, STEP7, 1e-12)) stepOk = false; } }
    }
  }
  check('粒子の 1 歩の長さは、いつもちょうど ' + STEP7 + ' 画素（出直し以外の ' + moved + ' 歩、1e-12）', stepOk && moved > 50000);
  check('120 歩のあとも、粒子は全部 枠の中', inside);
  let dirOk = true;
  for (let k = 0; k < 300; k++) { let i = k % P.n, a = flowAngle(P.px[i], P.py[i], sc); if (P.life[i] < LIFE7 / 2 - 1 && P.x[i] !== P.px[i]) { let dx = P.x[i] - P.px[i], dy = P.y[i] - P.py[i]; if (Math.hypot(dx, dy) < STEP7 * 3 && !near(dx * Math.sin(a) - dy * Math.cos(a), 0, 1e-9)) dirOk = false; } }
  check('進んだ向きは、その場所の矢印の向きと同じ（外積 0）', dirOk);
  let rng = true; seedRng(3);
  for (let k = 0; k < 20000; k++) { let a = flowAngle(rnd() * 5000, rnd() * 5000, sc); if (!(Math.abs(a) <= 2 * Math.PI * TURN7 + 1e-12)) rng = false; }
  check('角度はいつも ±2π × ' + TURN7 + ' の中（2 万点）', rng);
  let run = (sd) => { nzSeed(sd); seedRng(sd); let Q = newParts(300, w, h); for (let k = 0; k < 100; k++) stepParts(Q, w, h, sc); return hashNums(Array.from(Q.x).concat(Array.from(Q.y))); };
  let h1 = run(5), h2 = run(5), h3 = run(6);
  check('同じ種 → 100 歩あとの粒子の位置の指紋が同じ、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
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
