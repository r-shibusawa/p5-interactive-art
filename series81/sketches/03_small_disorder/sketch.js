// ============================================
// 03 少しだけ乱す ─ 同心の四角を並べた規則正しい模様。1 つ 1 つの四角を、確率 p で「少しだけ」乱す（回してずらす）。
// p = 0% は完全な秩序、100% は全部が乱れる。1% や 10% のとき、目はどこを見る？ 下の 4 枚で印象をくらべる。
// どの四角も乱数 u を 1 つ持っていて、u < p なら乱れる。だから p を上げると、乱れる四角は「増えるだけ」（前の四角はそのまま）
// 1〜6 確率 p / H 乱れた四角を赤で示す / N 新しい種 / S 画像を保存
// ============================================

const NC = 12, NR = 8, CS = 46, NRING = 4;   // ★ 列・段・マスの大きさ・1 マスの四角の数
const PS = [0, 0.01, 0.03, 0.1, 0.3, 1];     // ★ 確率 p の候補
const JROT = 0.35, JPOS = 5;                 // ★ 乱れの大きさ（回転の最大 rad、ずれの最大 px）
const MX = 50, MY = 120;
let seed3 = 2, pIdx = 1, showHit = false, items3 = [], thumbs3 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  remake3();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeItems(s) {                   // 四角 1 つ = { cx, cy, half, u, rot, dx, dy }。乱数は決まった順に 4 つずつ
  seedRng(s);
  let out = [];
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) for (let k = 0; k < NRING; k++) {
    out.push({ cx: (c + 0.5) * CS, cy: (r + 0.5) * CS, half: (CS * 0.44 * (NRING - k)) / NRING, u: rnd(), rot: JROT * (2 * rnd() - 1), dx: JPOS * (2 * rnd() - 1), dy: JPOS * (2 * rnd() - 1) });
  }
  return out;
}
function itemPoly(it, p) {                // 確率 p のときの四角の折れ線（乱れるのは u < p のものだけ）
  let hit = it.u < p, rot = hit ? it.rot : 0, x = it.cx + (hit ? it.dx : 0), y = it.cy + (hit ? it.dy : 0), q = [];
  for (let j = 0; j <= 4; j++) { let a = rot + Math.PI / 4 + (j * Math.PI) / 2; q.push([x + it.half * Math.SQRT2 * Math.cos(a), y + it.half * Math.SQRT2 * Math.sin(a)]); }
  return q;
}
function countHit(its, p) { let n = 0; for (let it of its) if (it.u < p) n++; return n; }
function remake3() {
  items3 = makeItems(seed3);
  for (let g of thumbs3) g.remove();       // 古い画用紙は片づける
  thumbs3 = [0, 0.01, 0.1, 1].map((p) => {
    let g = createGraphics(NC * CS, NR * CS); g.pixelDensity(1); g.background(...PANEL); g.stroke(...INK); g.strokeWeight(2); g.noFill();
    strokePolys(items3.map((it) => itemPoly(it, p)), g); return g;
  });
}

function draw() {
  paperBoard();
  hudTitle('少しだけ乱す：規則正しい模様の四角を、確率 p で少しだけ回してずらす', '1〜6 確率 p　H 乱れた四角を赤で示す　N 新しい種　S 画像を保存');
  let p = PS[pIdx];
  noStroke(); fill(...PANEL); rect(MX, MY, NC * CS, NR * CS);
  push(); translate(MX, MY); noFill();
  stroke(...INK); strokeWeight(1.4); strokePolys(items3.filter((it) => !(showHit && it.u < p)).map((it) => itemPoly(it, p)));
  if (showHit) { stroke(...RED); strokeWeight(2); strokePolys(items3.filter((it) => it.u < p).map((it) => itemPoly(it, p))); }
  pop();
  // ---- 右：数
  let rx = MX + NC * CS + 40, n = items3.length, h = countHit(items3, p);
  panelBox(rx, MY, 1240 - rx, NR * CS);
  memo('確率 p = ' + fmtN(100 * p, 0) + '%', rx + 18, MY + 40, RED, 26);
  memo('四角の数 n = ' + NC + ' × ' + NR + ' × ' + NRING + ' = ' + n, rx + 18, MY + 80, INK, 16);
  memo('乱れた四角　 ' + h + ' 個（' + fmtN((100 * h) / n, 1) + '%）', rx + 18, MY + 110, INK, 16);
  memo('期待値 n·p = ' + fmtN(n * p, 1) + ' 個', rx + 18, MY + 138, DIMC, 15);
  memo('乱れ：回転 ±' + fmtN((JROT * 180) / Math.PI, 0) + '°、ずれ ±' + JPOS + ' px', rx + 18, MY + 166, DIMC, 15);
  memo(showHit ? '赤 = 乱れた四角（H で隠す）' : 'H で乱れた四角を赤で示す。まずは自分の目でさがそう', rx + 18, MY + 200, showHit ? RED : TEAL, 14);
  memo('p を上げても、前に乱れた四角はそのまま。', rx + 18, MY + 240, INK, 14);
  memo('新しく乱れる四角が足されるだけ（u < p）', rx + 18, MY + 262, INK, 14);
  memo('種 ' + seed3 + '　指紋 ' + hex8(hashPolys(items3.map((it) => itemPoly(it, p)))), rx + 18, MY + 300, DIMC, 13);
  // ---- 下：4 枚でくらべる
  let ty = MY + NR * CS + 36, tw = (NC * CS) / 2.1, th = (NR * CS) / 2.1;
  [0, 0.01, 0.1, 1].forEach((pp, i) => {
    let x = MX + i * (tw + 22); image(thumbs3[i], x, ty, tw, th); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, ty, tw, th);
    memo('p = ' + fmtN(100 * pp, 0) + '%（' + countHit(items3, pp) + ' 個）', x, ty + th + 20, Math.abs(pp - p) < 1e-12 ? RED : INK, 14);
  });
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '6') pIdx = +key - 1;
  if (key === 'h' || key === 'H') showHit = !showHit;
  if (key === 'n' || key === 'N') { seed3++; remake3(); }
  if (key === 's' || key === 'S') saveCanvas('small_disorder_' + seed3, 'png');
  return false;
}

// やってみよう
// 1. p = 1% のとき、H を押す前に乱れた四角を全部見つけられる？ 3% では？
// 2. 下の 4 枚で、いちばん「おもしろい」と感じるのはどれ？ 理由を言葉にしよう
// 3. JROT と JPOS を 2 倍にすると、1% の印象はどう変わる？
// 4. 乱れた四角だけ色を変える・線を太くするなど、「乱れ方」を自分で決めよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = makeItems(4), b = makeItems(4), c = makeItems(5), hp = (its, p) => hashPolys(its.map((it) => itemPoly(it, p)));
  check('同じ種なら、p = 10% の絵の指紋が同じ', hp(a, 0.1) === hp(b, 0.1) && a.length === NC * NR * NRING);
  check('種を変えると、p = 10% の絵の指紋が変わる', hp(a, 0.1) !== hp(c, 0.1));
  let exact = a.every((it) => { let q = itemPoly(it, 0); return near(q[0][0], it.cx + it.half, 1e-9) && near(q[0][1], it.cy + it.half, 1e-9); });
  check('p = 0 なら乱れは 0 個で、どの四角もマスの真ん中にまっすぐ', countHit(a, 0) === 0 && exact);
  check('p = 100% なら全部（' + a.length + ' 個）が乱れる', countHit(a, 1) === a.length);
  let nested = true; for (let i = 0; i + 1 < PS.length; i++) for (let it of a) if (it.u < PS[i] && !(it.u < PS[i + 1])) nested = false;
  check('p を上げると、乱れた四角の集まりは前の集まりをふくむ（増えるだけ）', nested && countHit(a, 0.01) <= countHit(a, 0.1));
  let tot = 0, ns = 300; for (let s = 1; s <= ns; s++) tot += countHit(makeItems(1000 + s), 0.1);
  check('300 個の種で、p = 10% の乱れた割合の平均 = ' + fmtN(tot / (ns * a.length), 4) + '（0.10 ± 0.01）', near(tot / (ns * a.length), 0.1, 0.01));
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
