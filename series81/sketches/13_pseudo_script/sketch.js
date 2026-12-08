// ============================================
// 13 読めない文字 ─ 自作の規則で「文字のようなもの」を 24 個つくり、文章のように並べる。読めないのに、文字に見える。
// 1 文字 = 3 × 4 の点の格子の上を、となりの点へ 1〜3 歩たどる「画」を何本か。角をチャイキン法で丸めると筆記体のようになる。
// 文字の出やすさに差をつける（1 番めの文字は 2 番めの 2 倍、3 番めの 3 倍 出る）と、本物の文章らしさが増す
// ↑↓ 画数 / ← → 曲がり方（角の丸め）/ W 文字の幅 / N 新しい文字の種 / S 画像を保存
// ============================================

const NGLYPH = 24;                        // ★ 文字の数
const STROKE_RANGES = [[1, 2], [2, 3], [3, 4]];   // ★ 1 文字の画数の範囲
const WIDTHS = [0.45, 0.65, 0.9];          // ★ 文字の幅（高さ 1 に対して）
const GS = 26, TX13 = 50, TY13 = 130, TW13 = 720, TH13 = 600;   // 文章の文字の大きさと範囲
let seed13 = 1, srI = 1, curl13 = 2, wI = 1, glyphs13 = [], buf13 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  remake13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeGlyph(sr, curl, w) {         // 乱数はいまの列から。座標は幅 w、高さ 1 の箱の中
  let out = [], ns = sr[0] + rndInt(sr[1] - sr[0] + 1);
  for (let s = 0; s < ns; s++) {
    let cx = rndInt(3), cy = rndInt(4), pts = [[cx, cy]], steps = 1 + rndInt(3);
    for (let k = 0; k < steps; k++) {      // となり（斜めもふくむ）の、まだ通っていない点へ
      let cand = [];
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { let nx = cx + dx, ny = cy + dy; if ((dx || dy) && nx >= 0 && nx < 3 && ny >= 0 && ny < 4 && !pts.some((q) => q[0] === nx && q[1] === ny)) cand.push([nx, ny]); }
      if (!cand.length) break;
      [cx, cy] = cand[rndInt(cand.length)]; pts.push([cx, cy]);
    }
    let poly = pts.map((q) => [clampv((q[0] / 2) * w + rndRange(-0.04, 0.04), 0, w), clampv(q[1] / 3 + rndRange(-0.04, 0.04), 0, 1)]);
    out.push(chaikin(poly, curl));
  }
  return out;
}
function makeAlphabet(s, sr, curl, w) { seedRng(s); let a = []; for (let i = 0; i < NGLYPH; i++) a.push(makeGlyph(sr, curl, w)); return a; }
function pickGlyph() {                    // i 番めの文字の出やすさ ∝ 1 / (i + 1)
  let tot = 0; for (let i = 0; i < NGLYPH; i++) tot += 1 / (i + 1);
  let u = rnd() * tot; for (let i = 0; i < NGLYPH; i++) { u -= 1 / (i + 1); if (u < 0) return i; }
  return NGLYPH - 1;
}
function layoutText(s, w, maxW, maxH) {   // 文章：単語（1〜6 文字）をすきまをあけて並べ、行を折り返す。段落は 2〜5 行
  seedRng(s * 7 + 3);
  let out = [], x = 0, y = 0, adv = (w + 0.3) * GS, lineH = GS * 1.9, lines = 0, paraLen = 2 + rndInt(4);
  while (y + GS <= maxH) {
    let len = 1 + rndInt(6);
    if (x > 0 && x + len * adv > maxW) { x = 0; y += lineH; lines++; if (lines >= paraLen) { y += lineH * 0.6; lines = 0; paraLen = 2 + rndInt(4); x = adv * 2; } if (y + GS > maxH) break; }
    for (let k = 0; k < len; k++) { out.push({ g: pickGlyph(), x, y }); x += adv; }
    x += adv * 0.8;
  }
  return out;
}
function remake13() {
  let w = WIDTHS[wI];
  glyphs13 = makeAlphabet(seed13, STROKE_RANGES[srI], curl13, w);
  if (buf13) buf13.remove();
  buf13 = createGraphics(TW13, TH13); buf13.pixelDensity(1); buf13.background(...PANEL); buf13.noFill(); buf13.stroke(...INK); buf13.strokeWeight(1.8); buf13.strokeCap(ROUND); buf13.strokeJoin(ROUND);
  let polys = [];
  for (let t of layoutText(seed13, w, TW13 - 40, TH13 - 40)) for (let p of glyphs13[t.g]) polys.push(p.map((q) => [20 + t.x + q[0] * GS, 20 + t.y + q[1] * GS]));
  strokePolys(polys, buf13);
}

function draw() {
  paperBoard();
  hudTitle('読めない文字：自作の規則で「文字のようなもの」をつくり、文章のように並べる', '↑↓ 画数　← → 曲がり方（角の丸め）　W 文字の幅　N 新しい文字の種　S 画像を保存');
  image(buf13, TX13, TY13); noFill(); stroke(...LINEC); rect(TX13, TY13, TW13, TH13);
  // ---- 右：文字の一覧（出やすい順）
  let rx = 810, ry = 130, w = WIDTHS[wI], cs = 64;
  panelBox(rx, ry, 430, 4 * (cs + 26) + 20);
  for (let i = 0; i < NGLYPH; i++) {
    let x = rx + 18 + (i % 6) * 68, y = ry + 18 + Math.floor(i / 6) * (cs + 26), sc = 52;
    stroke(...GRIDC); strokeWeight(1); noFill(); rect(x, y, w * sc + 8, sc + 8);
    stroke(...(i < 3 ? RED : INK)); strokeWeight(2.2); strokeCap(ROUND); strokePolys(glyphs13[i].map((p) => p.map((q) => [x + 4 + q[0] * sc, y + 4 + q[1] * sc])));
    memo(String(i + 1), x, y + sc + 22, DIMC, 11);
  }
  let ty = ry + 4 * (cs + 26) + 50;
  memo('画数 ' + STROKE_RANGES[srI][0] + '〜' + STROKE_RANGES[srI][1] + '　角の丸め ' + curl13 + ' 回　幅 ' + w + '　種 ' + seed13, rx, ty, INK, 15);
  memo('文字の指紋 ' + hex8(hashPolys(glyphs13.flat())), rx, ty + 24, DIMC, 13);
  memo('規則：3 × 4 の点の格子で、となりの点へ 1〜3 歩たどる画を', rx, ty + 54, DIMC, 13);
  memo('何本か。少し手でゆらし（± 0.04）、角を丸める', rx, ty + 74, DIMC, 13);
  memo('赤 = よく出る文字（1 番めは 24 番めの 24 倍出る）', rx, ty + 100, RED, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) srI = Math.min(STROKE_RANGES.length - 1, srI + 1);
  if (key === DOWN_ARROW) srI = Math.max(0, srI - 1);
  if (key === RIGHT_ARROW) curl13 = Math.min(4, curl13 + 1);
  if (key === LEFT_ARROW) curl13 = Math.max(0, curl13 - 1);
  if (key === 'w' || key === 'W') wI = (wI + 1) % WIDTHS.length;
  if (key === 'n' || key === 'N') seed13++;
  if (key === 's' || key === 'S') { saveCanvas('pseudo_script_' + seed13, 'png'); return false; }
  remake13();
  return false;
}

// やってみよう
// 1. 角の丸め 0 回と 3 回で、書体の雰囲気はどう変わる？ 画数を 1〜2 にすると？
// 2. 格子を 3 × 4 から 2 × 5 にすると、どんな文字に見える？（makeGlyph の 3 と 4 を変える）
// 3. pickGlyph の出やすさを全部同じにすると、文章らしさは変わる？
// 4. 文字の下に、ときどき「点」や「線」をつける規則を足してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = makeAlphabet(4, [2, 3], 2, 0.65), b = makeAlphabet(4, [2, 3], 2, 0.65), c = makeAlphabet(5, [2, 3], 2, 0.65);
  check('同じ種なら同じ 24 文字（指紋が同じ）、種を変えると違う', a.length === NGLYPH && hashPolys(a.flat()) === hashPolys(b.flat()) && hashPolys(a.flat()) !== hashPolys(c.flat()));
  let p = [[0, 0], [1, 0.3], [0.2, 1], [0.9, 0.8]], q = chaikin(p, 1), q3 = chaikin(p, 3);
  check('チャイキン法：両端の点はそのまま、点の数は n → 2(n − 1) + 2、3 回で 4 → 8 → 16 → 32', q[0] === p[0] && q[q.length - 1] === p[3] && q.length === 2 * 3 + 2 && q3.length === 32 && near(q[1][0], 0.25, 1e-15) && near(q[1][1], 0.075, 1e-15));
  let inside = true, cnt = 0;
  for (let sr of STROKE_RANGES) for (let cu = 0; cu <= 3; cu++) for (let w of WIDTHS) for (let g of makeAlphabet(9, sr, cu, w)) for (let st of g) for (let pt of st) { cnt++; if (pt[0] < -1e-12 || pt[0] > w + 1e-12 || pt[1] < -1e-12 || pt[1] > 1 + 1e-12) inside = false; }
  check('どの設定でも、文字の線はすべて文字の箱（幅 w × 高さ 1）の中（' + cnt + ' 点）', inside && cnt > 1000);
  let hs = new Set(a.map((g) => hashPolys(g)));
  check('24 文字はどれも違う形（指紋が 24 個）', hs.size === NGLYPH);
  rngPush(77); let ct = new Array(NGLYPH).fill(0); for (let i = 0; i < 20000; i++) ct[pickGlyph()]++; rngPop();
  check('文字の出やすさ：20000 文字で 1 番めは 2 番めの約 2 倍（' + fmtN(ct[0] / ct[1], 2) + '、± 15%）、24 番めの 10 倍以上', near(ct[0] / ct[1], 2, 0.3) && ct[0] > 10 * ct[NGLYPH - 1]);
  reportSelfTest();
}

// ==================================================
// ここから下は「ペンと方眼紙の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙とペン：うすいクリーム色の紙、紺に近い黒のインク、プロッタの赤と青緑）
const BG = [246, 243, 234];              // 紙の色
const INK = [30, 36, 58];                // インク（紺に近い黒）
const RED = [206, 58, 46], TEAL = [14, 122, 126], OCHRE = [190, 132, 20], PLUM = [118, 70, 140], SKYB = [52, 110, 190];
const DIMC = [98, 104, 120], PANEL = [252, 250, 244], LINEC = [178, 188, 202], GRIDC = [218, 228, 238];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function memo(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paperBoard() {                 // 紙にうすい方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.pixelDensity(1); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...GRIDC, x % 100 === 0 ? 255 : 120); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...GRIDC, y % 100 === 0 ? 255 : 120); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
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
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 絵の「指紋」：折れ線の座標を 1e-6 に丸めた整数から作る 32 ビットのハッシュ（同じ種 → 同じ指紋）
function hashMix(h, v) { return Math.imul(h ^ (v | 0), 16777619) >>> 0; }
function hashPolys(ps) {
  let h = 2166136261;
  for (let p of ps) {
    h = hashMix(h, p.length);
    for (let q of p) for (let c = 0; c < 2; c++) { let v = Math.round(q[c] * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); }
  }
  return h >>> 0;
}
function hashNums(a) { let h = 2166136261; for (let x of a) { let v = Math.round(x * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); } return h >>> 0; }
function hex8(h) { return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
// ---- 折れ線の道具：折れ線 = 点 [x, y] の配列。絵 = 折れ線の配列（ペンを下ろして、動かして、上げる）
function polyLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function polysLen(ps) { let s = 0; for (let p of ps) s += polyLen(p); return s; }
function strokePolys(ps, gb) {           // 折れ線をまとめて描く（色と太さは先に stroke / strokeWeight で。gb を渡すとその画用紙に）
  let ctx = gb ? gb.drawingContext : drawingContext; ctx.beginPath();
  for (let p of ps) { if (p.length < 2) continue; ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); }
  ctx.stroke();
}
function chaikin(p, it) {                // 角を丸める（チャイキン法）：各辺を 1/4 と 3/4 で切る。両端の点はそのまま
  for (let k = 0; k < it; k++) {
    if (p.length < 3) return p;
    let q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) {
      let a = p[i], b = p[i + 1];
      q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    q.push(p[p.length - 1]); p = q;
  }
  return p;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
