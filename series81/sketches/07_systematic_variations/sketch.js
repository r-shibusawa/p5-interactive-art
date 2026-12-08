// ============================================
// 07 組み合わせを全部並べる ─ 正方形の 4 本の辺を「ある・なし」で選ぶと 2⁴ = 16 通り。偶然ではなく「全部」を体系的に並べる作品。
// 16 通りに 0〜15 の番号をつけ、4 けたの 2 進数の各けたを 1 本の線の「ある・なし」にする（1 けためが上、2 けためが右 …）。
// 並べ方を 2 進数の順・線の本数の順・グレイコードの順で切り替える。グレイコードの順では、となりどうしで線が 1 本だけ変わる
// 1 2 3 並べ方 / T 線の種類（辺・中心から角・角の弧）/ ← → 1 つずつ見る / スペース 自動で進める / S 画像を保存
// ============================================

const ORDERS = ['2 進数の順', '線の本数の順', 'グレイコードの順'];
const MOTIFS = ['正方形の 4 辺', '中心から 4 つの角へ', '4 つの角の弧'];
const CELLW = 128, GAPW = 22, VX = 50, VY = 130;
let ord7 = 2, motif7 = 0, cur7 = 0, auto7 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function popcount(v) { let c = 0; while (v) { c += v & 1; v >>= 1; } return c; }
function sequenceOf(k) {                  // 並べ方 k → 0〜15 の並び
  let a = []; for (let i = 0; i < 16; i++) a.push(i);
  if (k === 1) a.sort((x, y) => popcount(x) - popcount(y) || x - y);
  if (k === 2) a = a.map((i) => i ^ (i >> 1));        // グレイコード：i と i を 1 けた右にずらしたものの「排他的論理和」
  return a;
}
function motifPolys(v, m, x, y, s) {      // 番号 v（4 けた）の絵：けた b が 1 なら b 番めの線を描く
  let out = [], c = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
  for (let b = 0; b < 4; b++) {
    if (!((v >> b) & 1)) continue;
    if (m === 0) out.push([c[b], c[(b + 1) % 4]]);                               // 上・右・下・左の辺
    if (m === 1) out.push([[x + s / 2, y + s / 2], c[b]]);                       // 中心から 左上・右上・右下・左下 の角
    if (m === 2) { let p = [], a0 = (b * Math.PI) / 2; for (let j = 0; j <= 16; j++) { let a = a0 + (j / 16) * (Math.PI / 2); p.push([c[b][0] + (s / 2) * Math.cos(a), c[b][1] + (s / 2) * Math.sin(a)]); } out.push(p); }   // 角を中心にした四分円
  }
  return out;
}
function changes(seq) { let t = 0; for (let i = 1; i < seq.length; i++) t += popcount(seq[i] ^ seq[i - 1]); return t; }

function draw() {
  paperBoard();
  hudTitle('組み合わせを全部並べる：4 本の線の「ある・なし」16 通りを体系的に', '1 2 3 並べ方（2 進数・線の本数・グレイコード）　T 線の種類　← → 1 つずつ見る　スペース 自動で進める　S 画像を保存');
  if (auto7 && frameCount % 45 === 0) cur7 = (cur7 + 1) % 16;
  let seq = sequenceOf(ord7);
  for (let i = 0; i < 16; i++) {
    let x = VX + (i % 4) * (CELLW + GAPW), y = VY + Math.floor(i / 4) * (CELLW + GAPW + 10), v = seq[i], pv = seq[(i + 15) % 16];
    noStroke(); fill(...(i === cur7 ? [255, 236, 226] : PANEL)); rect(x - 8, y - 8, CELLW + 16, CELLW + 16, 4);
    stroke(...GRIDC); strokeWeight(1); noFill(); rect(x, y, CELLW, CELLW);
    stroke(...INK); strokeWeight(5); strokeCap(ROUND); strokePolys(motifPolys(v & ~(v ^ pv), motif7, x, y, CELLW));
    if (ord7 === 2 || i === cur7) { stroke(...RED); strokeWeight(5); strokePolys(motifPolys(v & (v ^ pv), motif7, x, y, CELLW)); }   // 前から増えた線を赤で
    else { stroke(...INK); strokeWeight(5); strokePolys(motifPolys(v & (v ^ pv), motif7, x, y, CELLW)); }
    noStroke(); fill(...(i === cur7 ? RED : DIMC)); textSize(13); textAlign(LEFT, BASELINE); textFont('monospace');
    text(String(i + 1).padStart(2, ' ') + '  ' + v.toString(2).padStart(4, '0') + ' = ' + v, x, y + CELLW + 22); textFont('sans-serif');
  }
  // ---- 右：いまの 1 つを大きく
  let rx = 700, v = seq[cur7], pv = seq[(cur7 + 15) % 16];
  panelBox(rx, VY - 8, 540, 300);
  stroke(...GRIDC); strokeWeight(1); noFill(); rect(rx + 30, VY + 22, 240, 240);
  stroke(...INK); strokeWeight(9); strokePolys(motifPolys(v & ~(v ^ pv), motif7, rx + 30, VY + 22, 240));
  stroke(...RED); strokePolys(motifPolys(v & (v ^ pv), motif7, rx + 30, VY + 22, 240));
  stroke(...RED, 140); strokeWeight(3); drawingContext.setLineDash([8, 8]); strokePolys(motifPolys(pv & ~v, motif7, rx + 30, VY + 22, 240)); drawingContext.setLineDash([]);   // 前にあって消えた線（点線）
  memo((cur7 + 1) + ' 番め / 16', rx + 300, VY + 40, INK, 18);
  textFont('monospace'); memo('2 進数 ' + v.toString(2).padStart(4, '0'), rx + 300, VY + 76, RED, 22); textFont('sans-serif');
  memo('= ' + v + '（線 ' + popcount(v) + ' 本）', rx + 300, VY + 106, INK, 16);
  memo('前から変わった線 ' + popcount(v ^ pv) + ' 本', rx + 300, VY + 136, INK, 16);
  memo('赤 = 増えた線、赤い点線 = 消えた線', rx + 300, VY + 166, RED, 14);
  memo('けた：1 = ' + ['上', '左上'][Math.min(motif7, 1)] + '　2 = ' + ['右', '右上'][Math.min(motif7, 1)] + '　4 = ' + ['下', '右下'][Math.min(motif7, 1)] + '　8 = ' + ['左', '左下'][Math.min(motif7, 1)], rx + 300, VY + 196, DIMC, 13);
  let ty = VY + 330;
  memo('並べ方：' + ORDERS[ord7] + '　　線の種類：' + MOTIFS[motif7], rx, ty, INK, 17);
  memo('1 周（16 → 1 にもどるまで）で変わる線の合計', rx, ty + 36, INK, 15);
  for (let k = 0; k < 3; k++) { let s = sequenceOf(k); memo(ORDERS[k] + '：' + (changes(s) + popcount(s[15] ^ s[0])) + ' 本', rx + 20, ty + 62 + k * 24, k === ord7 ? RED : DIMC, 15); }
  memo('グレイコード：i XOR (i ÷ 2 の切り捨て)。となりどうしで 1 けただけ変わる', rx, ty + 150, DIMC, 13);
  memo('偶然ではなく「全部を順に並べる」ことも、規則でつくる作品の 1 つの形', rx, ty + 172, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '3') ord7 = +key - 1;
  if (key === 't' || key === 'T') motif7 = (motif7 + 1) % 3;
  if (key === RIGHT_ARROW) { cur7 = (cur7 + 1) % 16; auto7 = false; }
  if (key === LEFT_ARROW) { cur7 = (cur7 + 15) % 16; auto7 = false; }
  if (key === ' ') auto7 = !auto7;
  if (key === 's' || key === 'S') saveCanvas('systematic_' + ord7 + '_' + motif7, 'png');
  return false;
}

// やってみよう
// 1. 3 つの並べ方で、16 個の見え方の「流れ」をくらべよう。どれがいちばん落ち着いて見える？
// 2. 線を 5 本（例：正方形の 4 辺 + 対角線 1 本）にすると、何通り？ motifPolys と 16 を書きかえてみよう
// 3. グレイコードの順で、赤い線（変わった線）は 4 か所のどこに多い？
// 4. 3 × 3 の点のうち 2 点を結ぶ線から 4 本を選ぶ、など自分の「全部並べる」を考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let distinct = true;
  for (let m = 0; m < 3; m++) { let hs = new Set(); for (let v = 0; v < 16; v++) hs.add(hashPolys(motifPolys(v, m, 0, 0, 100)) + ':' + motifPolys(v, m, 0, 0, 100).length); if (hs.size !== 16) distinct = false; }
  check('3 種類の線のどれでも、16 通りの絵はすべて違う（指紋が 16 個）', distinct);
  check('3 つの並べ方はどれも 0〜15 をちょうど 1 回ずつ並べる', [0, 1, 2].every((k) => { let s = sequenceOf(k); return s.length === 16 && new Set(s).size === 16 && s.every((v) => v >= 0 && v < 16); }));
  let g = sequenceOf(2), one = true; for (let i = 0; i < 16; i++) if (popcount(g[i] ^ g[(i + 1) % 16]) !== 1) one = false;
  check('グレイコードの順は、となりどうし（16 → 1 も）で線がちょうど 1 本だけ変わる', one);
  let c = sequenceOf(1), mono = true; for (let i = 1; i < 16; i++) if (popcount(c[i]) < popcount(c[i - 1]) || (popcount(c[i]) === popcount(c[i - 1]) && c[i] < c[i - 1])) mono = false;
  check('線の本数の順は 0, 1, 1, 1, 1, 2, … 本と減らない（本数の数え 1, 4, 6, 4, 1）', mono && [0, 1, 2, 3, 4].every((k) => c.filter((v) => popcount(v) === k).length === [1, 4, 6, 4, 1][k]));
  check('2 進数の順で 1 → 16 まで変わる線の合計 = 15 + 11 = 26、グレイコードは 15（手計算）', changes(sequenceOf(0)) === 26 && changes(g) === 15);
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
