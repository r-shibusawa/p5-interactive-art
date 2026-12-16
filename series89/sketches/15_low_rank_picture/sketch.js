// ============================================
// 15 ランクで絵を描く 🎨 【古典】
// 32 × 32 の絵は、明るさの数を並べた 32 × 32 の行列。これを、ランク k の行列（部品 k 個の和）でいちばんよく近似する。
// 行列 A に「Aᵀ·A をかけて長さを 1 に直す」ことをくり返す（べき乗法）と、A がいちばん大きく伸ばす向き v が見つかる。
// 部品 (A·v)·vᵀ を取り、残りの向きで同じことをくり返すと、大事な順に部品が並ぶ（特異値分解。シリーズ 60 でくわしく）。
// k を上げると絵が戻ってくる。覚える数は 1024 個ではなく k × 64 個で済む。
// ドラッグ 絵を描く　E ペン / 消しゴム　← → ランク k　C 全部消す　R 最初の絵に戻す　S 画像を保存
// ============================================

const RES15 = 32;                        // 絵の大きさ（32 × 32）
const ITERS15 = 60;                      // ★ べき乗法のくり返しの回数
let pic15 = null, k15 = 4, dec15 = null, dirty15 = true, erase15 = false, imgA15 = null, imgB15 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  pic15 = seedPicture(15); imgA15 = createImage(RES15, RES15); imgB15 = createImage(RES15, RES15);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function seedPicture(seed) {             // 種から作る最初の絵：輪・ななめの線・四角（0 = 紙、1 = インク）
  let A = new Float64Array(RES15 * RES15); rngPush(seed);
  let cx = 10 + rndInt(5), cy = 11 + rndInt(5), r = 6 + rndInt(3), bx = 18 + rndInt(5), by = 18 + rndInt(5);
  for (let i = 0; i < RES15; i++) for (let j = 0; j < RES15; j++) {
    let d = Math.hypot(j - cx, i - cy), v = Math.abs(d - r) < 1.2 ? 1 : 0;
    if (Math.abs(i + j - 34) < 1.5 && j > 12) v = 1;
    if (i >= by && i < by + 6 && j >= bx && j < bx + 6) v = Math.max(v, 0.7);
    A[i * RES15 + j] = v;
  }
  rngPop(); return A;
}
function mulA(A, v) { let o = new Float64Array(RES15); for (let i = 0; i < RES15; i++) { let s = 0; for (let j = 0; j < RES15; j++) s += A[i * RES15 + j] * v[j]; o[i] = s; } return o; }    // A·v
function mulAt(A, u) { let o = new Float64Array(RES15); for (let i = 0; i < RES15; i++) { let ui = u[i]; if (ui !== 0) for (let j = 0; j < RES15; j++) o[j] += A[i * RES15 + j] * ui; } return o; }   // Aᵀ·u
function vecLen(v) { let s = 0; for (let x of v) s += x * x; return Math.sqrt(s); }
function removeParts(v, basis) { for (let b of basis) { let s = 0; for (let j = 0; j < RES15; j++) s += v[j] * b[j]; for (let j = 0; j < RES15; j++) v[j] -= s * b[j]; } }   // これまでの向きの成分を引く（直交させる）
function decompose(A, iters) {           // 戻り値：vs（たがいに直交する長さ 1 の向き 32 本）、us = A·v、sig（特異値）、errs[k] = ランク k の近似の誤差
  let vs = [], us = [], sig = [], total = 0; for (let x of A) total += x * x;
  rngPush(4242);
  for (let c = 0; c < RES15; c++) {
    let v = new Float64Array(RES15); for (let j = 0; j < RES15; j++) v[j] = rnd() - 0.5;
    removeParts(v, vs); let L = vecLen(v);
    for (let it = 0; it < iters && L > 1e-12; it++) {
      for (let j = 0; j < RES15; j++) v[j] /= L;
      let w = mulAt(A, mulA(A, v)); removeParts(w, vs); removeParts(w, vs);
      let Lw = vecLen(w); if (Lw < 1e-12) break;      // 残りは A が 0 にする向きだけ → 今の v をそのまま使う
      v = w; L = Lw;
    }
    removeParts(v, vs); L = vecLen(v);
    for (let j0 = 0; L < 1e-9 && j0 < RES15; j0++) { v = new Float64Array(RES15); v[j0] = 1; removeParts(v, vs); removeParts(v, vs); L = vecLen(v); }   // 万一 0 になったら、座標の向きから作り直す
    for (let j = 0; j < RES15; j++) v[j] /= L;
    let u = mulA(A, v); vs.push(v); us.push(u); sig.push(vecLen(u));
  }
  rngPop();
  let errs = [Math.sqrt(total)], rest = total; for (let c = 0; c < RES15; c++) { rest -= sig[c] * sig[c]; errs.push(Math.sqrt(Math.max(0, rest))); }
  return { vs, us, sig, errs, total: Math.sqrt(total) };
}
function approxK(D, k) {                 // ランク k の近似 = Σ (A·v_c)·v_cᵀ（c < k）
  let B = new Float64Array(RES15 * RES15);
  for (let c = 0; c < k; c++) for (let i = 0; i < RES15; i++) { let ui = D.us[c][i]; if (ui !== 0) for (let j = 0; j < RES15; j++) B[i * RES15 + j] += ui * D.vs[c][j]; }
  return B;
}
function directErr(A, B) { let s = 0; for (let q = 0; q < A.length; q++) s += (A[q] - B[q]) ** 2; return Math.sqrt(s); }
function fillImage(img, A) { img.loadPixels(); for (let q = 0; q < RES15 * RES15; q++) { let v = clampv(A[q], 0, 1); img.pixels[q * 4] = 250 - 226 * v; img.pixels[q * 4 + 1] = 248 - 208 * v; img.pixels[q * 4 + 2] = 240 - 168 * v; img.pixels[q * 4 + 3] = 255; } img.updatePixels(); }

function draw() {
  paperBg();
  hudTitle('ランクで絵を描く：32 × 32 の絵をランク k の行列で近似する', 'ドラッグ 絵を描く　E ペン / 消しゴム　← → ランク k　C 全部消す　R 最初の絵に戻す　S 画像を保存');
  let x0 = 40, y0 = 130, sz = 384, cell = sz / RES15;
  if (mouseIsPressed && mouseX >= x0 && mouseX < x0 + sz && mouseY >= y0 && mouseY < y0 + sz) {   // 太さ 1.5 マスの筆
    let mj = (mouseX - x0) / cell, mi = (mouseY - y0) / cell;
    for (let i = Math.max(0, Math.floor(mi - 2)); i <= Math.min(RES15 - 1, mi + 2); i++) for (let j = Math.max(0, Math.floor(mj - 2)); j <= Math.min(RES15 - 1, mj + 2); j++) if (Math.hypot(i + 0.5 - mi, j + 0.5 - mj) < 1.5) pic15[i * RES15 + j] = erase15 ? 0 : 1;
    dirty15 = true;
  }
  if (dirty15) { dec15 = decompose(pic15, ITERS15); dirty15 = false; }
  let B = approxK(dec15, k15); fillImage(imgA15, pic15); fillImage(imgB15, B);
  noSmooth();
  note('もとの絵 A（ここに描く。' + (erase15 ? '消しゴム' : 'ペン') + '）', x0, y0 - 10, INK, 15); image(imgA15, x0, y0, sz, sz); stroke(...INK); strokeWeight(1.5); noFill(); rect(x0, y0, sz, sz);
  let x1 = 460; note('ランク ' + k15 + ' の近似（部品 ' + k15 + ' 個の和）', x1, y0 - 10, VERM, 15); image(imgB15, x1, y0, sz, sz); stroke(...VERM); noFill(); rect(x1, y0, sz, sz);
  smooth();
  let rel = dec15.total > 0 ? dec15.errs[k15] / dec15.total : 0;
  note('覚える数：' + k15 + ' × (32 + 32) = ' + k15 * 64 + ' 個（もとは 1024 個の ' + fmtN((100 * k15 * 64) / 1024, 0) + '%）', x0, y0 + sz + 34, INK, 15);
  note('誤差（成分の差の 2 乗和の平方根）= ' + fmtN(dec15.errs[k15], 3) + '　もとの絵の大きさの ' + fmtN(100 * rel, 1) + '%', x0, y0 + sz + 62, VERM, 15);
  note('1 個目の部品は「絵全体のだいたいの濃さ」。細かい線は、あとのほうの部品に入っている。', x0, y0 + sz + 96, DIMC, 13);
  note('縦・横にまっすぐな形（四角）は少ない部品で済み、ななめの線や輪は部品がたくさんいる。', x0, y0 + sz + 118, DIMC, 13);
  note('写真の圧縮やデータの整理で使う考え方（主成分分析・特異値分解はシリーズ 60）。', x0, y0 + sz + 140, DIMC, 13);
  // 右：特異値と誤差
  let px = 890; panelBox(px - 20, 100, 390, 640);
  note('部品の大きさ（特異値）σ_1 ≥ σ_2 ≥ …', px, 130, INK, 14);
  let top = Math.max(1e-9, ...dec15.sig), bw = 10.5;
  for (let c = 0; c < RES15; c++) { noStroke(); fill(...(c < k15 ? VERM : LINEC)); let hh = 150 * dec15.sig[c] / top; rect(px + c * bw, 300 - hh, bw - 2, hh); }
  note('赤 = 使っている ' + k15 + ' 個', px, 322, VERM, 12); note('σ_1 = ' + fmtN(dec15.sig[0], 2), px + 200, 322, DIMC, 12);
  let g = { x: px + 30, y: 390, w: 310, h: 220, x0: 0, x1: 32, y0: 0, y1: Math.max(1e-9, dec15.total) * 1.05 };
  plotAxes(g, 'ランク k', '近似の誤差', [0, 8, 16, 24, 32], [0, +(dec15.total / 2).toPrecision(2), +dec15.total.toPrecision(2)]);
  stroke(...TEAL); strokeWeight(2.5); polyline(dec15.errs.map((e, k) => [gX(g, k), gY(g, e)]));
  noStroke(); fill(...VERM); circle(gX(g, k15), gY(g, dec15.errs[k15]), 10);
  note('誤差は k を上げると必ず下がり、k = 32 で 0。', px, 672, DIMC, 13); note('誤差² = (使わなかった σ の 2 乗の和)', px, 694, DIMC, 13);
  note('ランク（0 でない σ の数）≒ ' + dec15.sig.filter((s) => s > 1e-6 * top && s > 1e-9).length, px, 718, INK, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) k15 = Math.min(RES15, k15 + 1);
  else if (key === LEFT_ARROW) k15 = Math.max(0, k15 - 1);
  else if (key === 'c' || key === 'C') { pic15 = new Float64Array(RES15 * RES15); dirty15 = true; }
  else if (key === 'r' || key === 'R') { pic15 = seedPicture(15); dirty15 = true; }
  else if (key === 'e' || key === 'E') erase15 = !erase15;
  else if (key === 's' || key === 'S') saveCanvas('low_rank_k' + k15, 'png');
  return false;
}
function mouseDragged() { return false; }

// やってみよう
// 1. ← で k = 1 にしよう。絵は「縦の濃さ × 横の濃さ」だけになる。k = 2, 3, … と上げると、何が先に戻る？
// 2. C で消して、縦と横の線だけで四角を描こう。ランクはいくつ？ ななめの線を 1 本足すとどうなる？
// 3. 自分の名前の 1 文字を描いて、読めるようになる最小の k を探そう。そのとき覚える数は何個？
// 4. 気に入った k の絵を S で保存しよう。k = 3 くらいの「ぼやけた絵」も作品になる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let A = seedPicture(15), D = decompose(A, ITERS15), ok = true, okF = true, prev = Infinity;
  for (let k = 0; k <= RES15; k++) { let e = directErr(A, approxK(D, k)); if (e > prev + 1e-9) ok = false; if (!near(e, D.errs[k], 1e-6)) okF = false; prev = e; }
  check('ランク k の近似の誤差（成分から直接計算）は、k を上げると増えない（k = 0〜32）', ok);
  check('k = 32 で誤差 0（1e-9 以下）、k = 0 で誤差 = 絵の大きさ', directErr(A, approxK(D, RES15)) < 1e-9 && near(directErr(A, approxK(D, 0)), D.total, 1e-9) && D.total > 1);
  check('誤差² = 絵の大きさ² − 使った σ² の和（直接計算と 1e-6 以内で一致、33 通り）', okF);
  let worst = 0; for (let a = 0; a < RES15; a++) for (let b = a; b < RES15; b++) { let s = 0; for (let j = 0; j < RES15; j++) s += D.vs[a][j] * D.vs[b][j]; worst = Math.max(worst, Math.abs(s - (a === b ? 1 : 0))); }
  check('32 本の向き v はたがいに直交し、長さ 1（ずれ ' + worst.toExponential(1) + '）', worst < 1e-9);
  let p = new Float64Array(RES15), q = new Float64Array(RES15), r = new Float64Array(RES15), t = new Float64Array(RES15); p[0] = 0.6; p[1] = 0.8; q[2] = 1; r[5] = 1; t[6] = 0.6; t[7] = -0.8;
  let M = new Float64Array(RES15 * RES15); for (let i = 0; i < RES15; i++) for (let j = 0; j < RES15; j++) M[i * RES15 + j] = 5 * p[i] * r[j] + 2 * q[i] * t[j];
  let DM = decompose(M, ITERS15);
  check('手で作ったランク 2 の行列（σ = 5 と 2）：べき乗法の答えが 5、2、あとは 0（誤差 1e-6 以下）', near(DM.sig[0], 5, 1e-6) && near(DM.sig[1], 2, 1e-6) && DM.sig.slice(2).every((s) => s < 1e-6) && DM.errs[2] < 1e-6);
  let Z = decompose(new Float64Array(RES15 * RES15), ITERS15), D2 = decompose(A, ITERS15);
  check('まっ白な絵でもこわれない（σ は全部 0、数は全部有限）。同じ絵なら同じ答え', Z.sig.every((s) => s === 0) && Z.errs.every((e) => e === 0) && Z.vs.every((v) => v.every((x) => isFinite(x))) && D2.sig.join() === D.sig.join());
  reportSelfTest();
}

// ==================================================
// ここから下は「テンソルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙：紺のインク、朱色と青緑のしるし）
const PAPERC = [246, 244, 236];          // 背景（方眼紙）
const INK = [24, 40, 72];                // 文字（紺）
const VERM = [214, 69, 40], TEAL = [22, 130, 132], OKC = [30, 126, 88], BADC = [196, 52, 40];
const DIMC = [104, 114, 132], PANEL = [255, 254, 250], LINEC = [203, 212, 222], GOLD = [198, 148, 30], PLUM = [126, 74, 150];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function paperBg() {                     // 方眼紙の背景（20 px ごとの細い線、100 px ごとに少し濃く）
  background(...PAPERC); strokeWeight(1);
  for (let x = 0; x < width; x += 20) { stroke(203, 212, 222, x % 100 === 0 ? 150 : 70); line(x, 0, x, height); }
  for (let y = 0; y < height; y += 20) { stroke(203, 212, 222, y % 100 === 0 ? 150 : 70); line(0, y, width, y); }
}
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】など）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...TEAL); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function drawMat(M, x, y, cell, opt) {  // 行列を方眼に描く。opt = { col: 色, hi: (i, j) → 色か null, nums: 数字を書くか }
  opt = opt || {}; let R = M.length, C = R ? M[0].length : 0, col = opt.col || TEAL;
  let big = 1; for (let r of M) for (let v of r) big = Math.max(big, Math.abs(Number(v)));
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
    let v = Number(M[i][j]), h = opt.hi ? opt.hi(i, j) : null;
    stroke(...LINEC); strokeWeight(1);
    if (h) fill(...h); else if (v !== 0) fill(col[0], col[1], col[2], 40 + 150 * Math.min(1, Math.abs(v) / big)); else fill(...PANEL);
    rect(x + j * cell, y + i * cell, cell, cell);
    if (opt.nums !== false && cell >= 18) { noStroke(); fill(...INK); textSize(Math.min(15, cell * 0.5)); textAlign(CENTER, CENTER); text(String(M[i][j]), x + j * cell + cell / 2, y + i * cell + cell / 2 + 1); }
  }
  textAlign(LEFT, BASELINE);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ数の表をくり返せる）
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
function rndSmall(a) { return rndInt(2 * a + 1) - a; }          // −a 〜 a の整数
function rndMat(R, C, a) { let M = []; for (let i = 0; i < R; i++) { M.push([]); for (let j = 0; j < C; j++) M[i].push(rndSmall(a)); } return M; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt, xf, yf) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(xf ? xf(v) : +v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(yf ? yf(v) : +v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
