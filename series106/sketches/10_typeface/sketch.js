// ============================================
// 10 文字の表情 ─ 骨組みの線（自作の K・A・N・S・E・I）に、4 つのつまみで肉づけする。
//   太さ　　傾き　　丸み（線の折れ目を丸める）　　強弱（たての線は太く、よこの線は細く）
// 3 つの印象は、つまみの一次式で決めた模型（この教材で決めた模型）。合成の評価から、係数を回帰で取りもどす。
// 1〜5 見本　↑↓ 太さ　← → 傾き　O P 丸み　Z X 強弱　A 自動　R 最初から　S 画像を保存
// ============================================

// ★ 骨組み：[文字の幅, [線（点の列。x は 0〜幅、y は 0 が下・1 が上）…]]
const GLYPH10 = { K: [0.72, [[[0, 0], [0, 1]], [[0.68, 1], [0, 0.42]], [[0.22, 0.6], [0.72, 0]]]], A: [0.86, [[[0, 0], [0.43, 1], [0.86, 0]], [[0.16, 0.34], [0.7, 0.34]]]], N: [0.76, [[[0, 0], [0, 1], [0.76, 0], [0.76, 1]]]],
  S: [0.68, [[[0.66, 0.84], [0.5, 1], [0.16, 1], [0, 0.86], [0, 0.66], [0.14, 0.54], [0.54, 0.47], [0.68, 0.34], [0.68, 0.15], [0.52, 0], [0.15, 0], [0, 0.16]]]], E: [0.62, [[[0.62, 1], [0, 1], [0, 0], [0.62, 0]], [[0, 0.52], [0.5, 0.52]]]], I: [0.1, [[[0.05, 0], [0.05, 1]]]] };
const WORD10 = 'KANSEI', KNOB10 = ['太さ', '傾き', '丸み', '強弱'], AXN10 = ['力強さ', 'やわらかさ', '上品さ'];
// ★ 模型の係数：行 = 印象、列 = つまみ（0〜1）。まん中（0.5）からの差にかける
const COEF10 = [[4.0, 0.6, -1.0, 0.4], [-0.8, 0.4, 4.2, -0.8], [-2.8, 1.2, 0.4, 3.0]];
const PRE10 = [['ふつう', [0.35, 0, 0.25, 0.1]], ['どっしり', [1, 0, 0.1, 0.1]], ['ころころ', [0.75, 0, 1, 0]], ['すらり', [0.12, 0.3, 0.2, 0.85]], ['さらさら', [0.3, 0.9, 0.9, 0.6]]];
let kn10 = [], goal10 = [], pre10 = 0, auto10 = true, tm10 = 0, est10 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  est10 = regress10(panel10()); resetAll10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll10() { pre10 = 0; kn10 = PRE10[0][1].slice(); goal10 = kn10.slice(); auto10 = true; tm10 = 0; }
function roundPath10(p, r) {             // 折れ目を 2 次のベジエ曲線で丸める（S のように折れ目の多い線は大きく、A や N は控えめに。丸み 0 なら折れたまま）。点の列を返す
  let o = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    let a = p[i - 1], b = p[i], c = p[i + 1], l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), t = (p.length > 4 ? 0.5 : 0.2) * r * Math.min(l1, l2); if (t < 1e-6) { o.push(b); continue; }
    let s = [b[0] + ((a[0] - b[0]) * t) / l1, b[1] + ((a[1] - b[1]) * t) / l1], e = [b[0] + ((c[0] - b[0]) * t) / l2, b[1] + ((c[1] - b[1]) * t) / l2];
    for (let k = 0; k <= 8; k++) { let u = k / 8; o.push([(1 - u) ** 2 * s[0] + 2 * u * (1 - u) * b[0] + u * u * e[0], (1 - u) ** 2 * s[1] + 2 * u * (1 - u) * b[1] + u * u * e[1]]); }
  }
  o.push(p[p.length - 1]); return o;
}
function penW10(kn, dx, dy) {            // 線の向き → 線の太さ（文字の高さ = 1）。強弱があると、よこ向きほど細い
  let L = Math.hypot(dx, dy) || 1, c = Math.abs(dx) / L; return (0.025 + 0.2 * kn[0]) * (1 - 0.82 * kn[3] * c);
}
function glyph10(ch, kn) {               // 1 文字 → 線分の列 [x1, y1, x2, y2, 太さ] と、文字の幅・外枠・すみの量
  let g = GLYPH10[ch], sl = Math.tan((kn[1] * 24 * Math.PI) / 180), segs = [], box = [1e9, 1e9, -1e9, -1e9], ink = 0;
  for (let st of g[1]) { let p = roundPath10(st, kn[2]), one = []; for (let i = 1; i < p.length; i++) { let a = p[i - 1], b = p[i], w = penW10(kn, b[0] - a[0], b[1] - a[1]); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-9) continue; one.push([a[0] + a[1] * sl, a[1], b[0] + b[1] * sl, b[1], w]); ink += w * Math.hypot(b[0] - a[0], b[1] - a[1]); } segs.push(one); }
  for (let st of segs) for (let s of st) for (let k of [0, 2]) { box[0] = Math.min(box[0], s[k] - s[4] / 2); box[2] = Math.max(box[2], s[k] + s[4] / 2); box[1] = Math.min(box[1], s[k + 1] - s[4] / 2); box[3] = Math.max(box[3], s[k + 1] + s[4] / 2); }
  return { segs, wide: g[0], box, ink };
}
function impr10(kn) { return COEF10.map((r) => 4 + sumOf(r.map((c, i) => c * (kn[i] - 0.5) * 0.6))); }          // 印象（1〜7 のまん中が 4）
function panel10() { rngPush(1000); let o = []; for (let i = 0; i < 40; i++) { let k = [rnd(), rnd(), rnd(), rnd()], v = impr10(k); o.push([k, v.map((t) => { let s = 0; for (let j = 0; j < 20; j++) s += t + 0.9 * randn(); return s / 20; })]); } rngPop(); return o; }
function regress10(P) { return AXN10.map((a, j) => lsFit(P.map((p) => [1, ...p[0].map((v) => (v - 0.5) * 0.6)]), P.map((p) => p[1][j]))); }
function wordW10(kn, gap) { let w = 0; for (let ch of WORD10) w += GLYPH10[ch][0] + gap; return w - gap; }
function drawWord10(kn, x, y, h, col) {  // x = 左はし、y = 下の線
  let gap = 0.24 + 0.14 * kn[0], c = drawingContext; c.save(); c.strokeStyle = 'rgb(' + col.join(',') + ')'; c.fillStyle = c.strokeStyle;
  for (let ch of WORD10) {
    let g = glyph10(ch, kn); c.lineCap = kn[2] > 0.4 ? 'round' : 'butt';
    for (let st of g.segs) st.forEach((s, i) => { c.lineWidth = Math.max(0.6, s[4] * h); c.beginPath(); c.moveTo(x + s[0] * h, y - s[1] * h); c.lineTo(x + s[2] * h, y - s[3] * h); c.stroke(); if (i) { let w = Math.min(s[4], st[i - 1][4]); c.beginPath(); c.arc(x + s[0] * h, y - s[1] * h, (w * h) / 2, 0, 7); c.fill(); } });
    x += (g.wide + gap) * h;
  }
  c.restore();
}

function draw() {
  glazeBg();
  let dt = Math.min(0.05, deltaTime / 1000); if (auto10) { tm10 += dt; if (tm10 > 3.4) { tm10 = 0; pre10 = (pre10 + 1) % 5; goal10 = PRE10[pre10][1].slice(); } }
  for (let i = 0; i < 4; i++) kn10[i] += (goal10[i] - kn10[i]) * Math.min(1, dt * 3.5);
  hudTitle('文字の表情：同じ骨組みに、ちがう肉づけ', '1〜5 見本（' + (pre10 < 0 ? '自分の形' : PRE10[pre10][0]) + '）　↑↓ 太さ　← → 傾き　O P 丸み　Z X 強弱　A 自動' + (auto10 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  let top = 96, h0 = height * 0.42; panelBox(40, top, width - 80, h0);
  let W = wordW10(kn10, 0.24 + 0.14 * kn10[0]) + 0.3 * kn10[1], h = Math.min(h0 * 0.6, (width - 180) / W); stroke(...LINEC); strokeWeight(1); let by = top + h0 / 2 + h / 2; line(70, by, width - 70, by); line(70, by - h, width - 70, by - h);
  drawWord10(kn10, width / 2 - (W * h) / 2, by, h, INK);
  // ---- 左下：つまみ
  let y = top + h0 + 44, w1 = width * 0.26; KNOB10.forEach((s, i) => { let yy = y + i * 40; note(s, 50, yy + 5, INK, 15); noStroke(); fill(...LINEC); rect(100, yy - 3, w1 - 50, 6, 3); fill(...IRON); circle(100 + (w1 - 50) * kn10[i], yy, 16); });
  let ink = sumOf([...WORD10].map((c) => glyph10(c, kn10).ink)); note('すみの量（線の太さ × 長さ）　' + fmtN(ink, 2), 50, y + 168, DIMC, 14);
  // ---- まん中下：印象
  let x2 = 50 + w1 + 80, w2 = width * 0.26, v = impr10(kn10); AXN10.forEach((s, i) => { let yy = y + 14 + i * 58; note(s, x2, yy - 12, INK, 15); noStroke(); fill(...LINEC); rect(x2, yy, w2, 14, 7); fill(...[IRON, CELADON, COBALT][i]); rect(x2, yy, w2 * clampv((v[i] - 1) / 6, 0.02, 1), 14, 7); noteR(fmtN(v[i], 1), x2 + w2, yy - 12, INK, 16); }); note('この教材で決めた模型の印象（1〜7）', x2, y + 178);
  // ---- 右下：係数（植えた値と、回帰で取りもどした値）
  let x3 = x2 + w2 + 70, w3 = width - x3 - 44, cw = w3 / 3; note('どのつまみが、どの印象に効くか', x3, y - 8, INK, 15);
  AXN10.forEach((s, j) => { let cx = x3 + (j + 0.5) * cw; noteC(s, cx, y + 14, [IRON, CELADON, COBALT][j], 13); KNOB10.forEach((k, i) => { let yy = y + 36 + i * 28, u = (cw * 0.4) / 4.6; noStroke(); fill(...[IRON, CELADON, COBALT][j], 150); let a = COEF10[j][i] * u; rect(Math.min(cx, cx + a), yy - 8, Math.abs(a), 14, 2); fill(...INK); circle(cx + est10[j][i + 1] * u, yy - 1, 7); if (j === 0) noteR(k, x3 - 4, yy + 4, DIMC, 12); }); stroke(...DIMC); strokeWeight(1); line(cx, y + 24, cx, y + 130); });
  note('帯 = 植えた係数　● = 合成の評価 40 書体 × 20 人からの回帰', x3, y + 156, DIMC, 12);
  // ---- いちばん下：見本
  let n = 5, sw = (width - 80) / n, sy = height - 34; PRE10.forEach((p, i) => { let hh = 30, ww = wordW10(p[1], 0.24 + 0.14 * p[1][0]) * hh, on = i === pre10; drawWord10(p[1], 40 + sw * (i + 0.5) - ww / 2, sy, hh, on ? IRON : [150, 138, 126]); noteC((i + 1) + ' ' + p[0], 40 + sw * (i + 0.5), sy - 44, on ? INK : DIMC, 13); });
  drawSelfTest(width - 170, height - 8);
}
function nudge10(i, d) { auto10 = false; pre10 = -1; goal10[i] = clampv(goal10[i] + d, 0, 1); }
function preset10(i) { pre10 = i; goal10 = PRE10[i][1].slice(); auto10 = false; }
function mousePressed() { preset10((pre10 + 1) % 5); }
function keyPressed() {
  if (key >= '1' && key <= '5') preset10(+key - 1);
  if (key === UP_ARROW) nudge10(0, 0.06); if (key === DOWN_ARROW) nudge10(0, -0.06);
  if (key === RIGHT_ARROW) nudge10(1, 0.08); if (key === LEFT_ARROW) nudge10(1, -0.08);
  if (key === 'p' || key === 'P') nudge10(2, 0.1); if (key === 'o' || key === 'O') nudge10(2, -0.1);
  if (key === 'x' || key === 'X') nudge10(3, 0.1); if (key === 'z' || key === 'Z') nudge10(3, -0.1);
  if (key === 'a' || key === 'A') { auto10 = !auto10; tm10 = 0; }
  if (key === 'r' || key === 'R') resetAll10();
  if (key === 's' || key === 'S') saveCanvas('typeface', 'png');
  return false;
}

// やってみよう
// 1. 「力強くて、やわらかい」文字を作ろう。どのつまみを動かす？　模型と、あなたの回答は合う？
// 2. 強弱を大きくすると、細い線が消えそうになる。小さく見たときに読みにくいのは、どの見本？（読みやすさは series84）
// 3. 同じことばを、内容に合う形と合わない形で書いてみよう（「しずかに」を太く、など）
// 4. ★ GLYPH10 に、自分の名前の頭文字を点の列で足し、WORD10 を変えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let mono = true, inkUp = true, slant = true, thin = true, topX = (g) => { let m = 0; for (let st of g.segs) for (let s of st) for (let k of [0, 2]) if (s[k + 1] > 1 - 1e-9) m = Math.max(m, s[k]); return m; };
  for (let ch of Object.keys(GLYPH10)) {
    let pw = 0, ph = 0, pi = 0; for (let k = 0; k <= 10; k++) { let g = glyph10(ch, [k / 10, 0.2, 0.5, 0.4]), w = g.box[2] - g.box[0], h = g.box[3] - g.box[1]; if (!(w > pw && h > ph)) mono = false; if (!(g.ink > pi)) inkUp = false; pw = w; ph = h; pi = g.ink; }
    let a = glyph10(ch, [0.3, 0, 0, 0]), b = glyph10(ch, [0.3, 1, 0, 0]); if (!near(a.box[3] - a.box[1], b.box[3] - b.box[1], 1e-9) || !near(topX(b) - topX(a), Math.tan((24 * Math.PI) / 180), 1e-9)) slant = false;
    if (glyph10(ch, [0.5, 0, 0.5, 0.9]).ink > glyph10(ch, [0.5, 0, 0.5, 0]).ink + 1e-12) thin = false;
  }
  check('太さを増やすと、6 文字とも外枠のたて・よこが必ず大きくなる', mono); check('太さを増やすと、すみの量も必ず増える', inkUp);
  check('傾けても文字の高さは変わらず、上のはしは tan 24° だけ右へ動く', slant); check('強弱をつけても、すみの量は増えない', thin);
  let s = GLYPH10.S[1][0], p0 = roundPath10(s, 0), p1 = roundPath10(s, 1), maxT = (p) => { let m = 0; for (let i = 1; i < p.length - 1; i++) { let a = [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]], b = [p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]]; if (Math.hypot(...a) > 1e-9 && Math.hypot(...b) > 1e-9) m = Math.max(m, Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]))); } return m; };
  check('丸み 1 にすると、線の折れる角度の最大が半分以下になる', maxT(p1) < 0.5 * maxT(p0) && p0.length === s.length);
  check('強弱の決まり：たての線は太さそのまま、よこの線は細い', near(penW10([1, 0, 0, 1], 0, 1), 0.225, 1e-12) && penW10([1, 0, 0, 1], 1, 0) < 0.05);
  let e = regress10(panel10()), d = 0; e.forEach((r, j) => COEF10[j].forEach((c, i) => (d = Math.max(d, Math.abs(r[i + 1] - c))))); check('合成の評価から、植えた 12 個の係数を取りもどす（どれも ±0.8）', d < 0.8);
  reportSelfTest();
}

// ==================================================
// ここから下は「印象の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（釉薬：灰白の地、鉄の茶色の文字、青磁とコバルト）
const ASHW = [238, 234, 224];            // 背景（灰白の釉薬）
const INK = [58, 42, 34];                // 文字（濃い鉄の茶色）
const CELADON = [92, 142, 124], COBALT = [40, 82, 150], IRON = [166, 88, 48], AMBERC = [196, 148, 62], OKC = [46, 118, 86], BADC = [190, 40, 40];
const DIMC = [112, 97, 85], PANEL = [249, 246, 239], LINEC = [208, 200, 185];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function glazeBg() { background(...ASHW); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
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
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
