// ============================================
// 12 形の文法 ─ 「正方形 → 4 つの小さな正方形と 1 本の線」のような置きかえの規則を決めて、何段もくり返す。
// 1 段ごとに、まだ置きかえられる正方形（□）を全部、規則の右側に置きかえる。線や円（終わりの形）はそのまま残る。
// 規則は数行でも、段を重ねると細かい模様になる。上に 0〜5 段目を並べ、下に選んだ段を大きく描く
// 1 2 3 規則を切りかえ / ← → 大きく描く段 / N 新しい種（規則 3）/ S 画像を保存
// ============================================

const GENS = 5;                           // ★ 何段までくり返すか
const KEEP3 = 0.62;                       // ★ 規則 3：小さな正方形が「まだ置きかえられる □」のままでいる確率
let rule12 = 0, sel12 = 3, seed12 = 1, gens12 = [], buf12 = null, dirty12 = true;
const RULE_TXT = [
  ['□ → 4 つの小さな □（一辺 0.45 倍）+ まん中の線', '線の向きは段ごとに縦・横を交互に'],
  ['□ → 3 つの □（一辺 0.5 倍、L 字）+ 右上に ○', '○ は終わりの形（もう置きかえない）'],
  ['□ → 4 つの □（一辺 0.5 倍）。それぞれ 62% で □ のまま', '残りは ○・斜めの線・塗った四角のどれか（種つきの乱数）'],
];

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  rebuild12();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); dirty12 = true; }
function rewrite(shp, rule, rg, bad) {    // 1 段ぶん置きかえる（□ だけ）。bad[0] は「子が親の外に出た」印
  let out = [];
  for (let q of shp) {
    if (q.k !== 'S') { out.push(q); continue; }
    let { x, y, s, d } = q, kids = [];
    if (rule === 0) {
      let c = 0.45 * s, m = 0.025 * s;
      out.push(d % 2 ? { k: 'L', x1: x, y1: y + s / 2, x2: x + s, y2: y + s / 2 } : { k: 'L', x1: x + s / 2, y1: y, x2: x + s / 2, y2: y + s });
      for (let [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) kids.push({ k: 'S', x: x + m + u * s / 2, y: y + m + v * s / 2, s: c, d: d + 1 });
    } else if (rule === 1) {
      for (let [u, v] of [[0, 0], [0, 1], [1, 1]]) kids.push({ k: 'S', x: x + u * s / 2, y: y + v * s / 2, s: s / 2, d: d + 1 });
      out.push({ k: 'C', x: x + 0.75 * s, y: y + 0.25 * s, r: 0.2 * s });
    } else {
      for (let [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        let cx = x + u * s / 2, cy = y + v * s / 2, h = s / 2, p = rndOf(rg);
        if (p < KEEP3) kids.push({ k: 'S', x: cx, y: cy, s: h, d: d + 1 });
        else { let t = rndIntOf(rg, 3); out.push(t === 0 ? { k: 'C', x: cx + h / 2, y: cy + h / 2, r: 0.38 * h } : t === 1 ? (rndOf(rg) < 0.5 ? { k: 'L', x1: cx, y1: cy, x2: cx + h, y2: cy + h } : { k: 'L', x1: cx + h, y1: cy, x2: cx, y2: cy + h }) : { k: 'F', x: cx + 0.15 * h, y: cy + 0.15 * h, s: 0.7 * h }); }
      }
    }
    for (let c of kids) if (c.x < x - 1e-12 || c.y < y - 1e-12 || c.x + c.s > x + s + 1e-12 || c.y + c.s > y + s + 1e-12) bad[0] = true;
    out.push(...kids);
  }
  return out;
}
function allGens(rule, sd) { let rg = makeRng(sd), g = [[{ k: 'S', x: 0, y: 0, s: 1, d: 0 }]], bad = [false]; for (let k = 0; k < GENS; k++) g.push(rewrite(g[k], rule, rg, bad)); g.bad = bad[0]; return g; }
function countK(shp, k) { return shp.filter((q) => q.k === k).length; }
function drawShapes(g, shp, x0, y0, S, thin) {   // 単位正方形 [0,1]² の形を、(x0, y0) から一辺 S で描く
  g.noFill(); g.stroke(...LINEC); g.strokeWeight(1); g.rect(x0, y0, S, S);
  for (let q of shp) {
    if (q.k === 'S') { g.noStroke(); g.fill(...mixCol(CORAL, PANEL, 0.55)); g.rect(x0 + q.x * S, y0 + q.y * S, q.s * S, q.s * S); g.noFill(); g.stroke(...CORAL); g.strokeWeight(thin ? 0.6 : 1); g.rect(x0 + q.x * S, y0 + q.y * S, q.s * S, q.s * S); }
    else if (q.k === 'L') { g.stroke(...INK); g.strokeWeight(thin ? 0.8 : 1.6); g.line(x0 + q.x1 * S, y0 + q.y1 * S, x0 + q.x2 * S, y0 + q.y2 * S); }
    else if (q.k === 'C') { g.noStroke(); g.fill(...LEAF); g.circle(x0 + q.x * S, y0 + q.y * S, 2 * q.r * S); }
    else { g.noStroke(); g.fill(...OCHRE); g.rect(x0 + q.x * S, y0 + q.y * S, q.s * S, q.s * S); }
  }
}
function rebuild12() { gens12 = allGens(rule12, seed12); dirty12 = true; }

function draw() {
  if (dirty12) {                          // 形は、変わったときだけ描き直す（細かい段は形が数千個あるので）
    dirty12 = false; if (buf12) buf12.remove(); buf12 = createGraphics(width, height); buf12.pixelDensity(1);
    let w = Math.min(170, (width - 100) / (GENS + 1) - 12);
    for (let k = 0; k <= GENS; k++) { let x = 40 + k * (w + 14); drawShapes(buf12, gens12[k], x, 112, w, true); buf12.noStroke(); buf12.fill(...(k === sel12 ? CORAL : DIMC)); buf12.textSize(13); buf12.text(k + ' 段目', x, 112 + w + 18); }
    let S = Math.min(height - w - 190, width * 0.42); drawShapes(buf12, gens12[sel12], 40, 112 + w + 40, S, false);
    buf12.S = S; buf12.top = 112 + w + 40;
  }
  paperBoard();
  hudTitle('形の文法：置きかえの規則を、何段もくり返す', '1 2 3 規則を切りかえ　← → 大きく描く段　N 新しい種（規則 3）　S 画像を保存');
  image(buf12, 0, 0);
  let rx = 80 + buf12.S, ty = buf12.top, shp = gens12[sel12], k = sel12;
  panelBox(rx, ty, width - rx - 30, 300);
  note('規則 ' + (rule12 + 1) + '：' + RULE_TXT[rule12][0], rx + 16, ty + 30, CORAL, 16);
  note(RULE_TXT[rule12][1], rx + 16, ty + 54, DIMC, 13);
  note(k + ' 段目：□ ' + countK(shp, 'S') + '　線 ' + countK(shp, 'L') + '　○ ' + countK(shp, 'C') + '　塗った四角 ' + countK(shp, 'F'), rx + 16, ty + 92, INK, 15);
  if (rule12 === 0) { note('式：□ = 4^k = ' + 4 ** k + '、線 = (4^k − 1)/3 = ' + (4 ** k - 1) / 3, rx + 16, ty + 120, LEAF, 14); note('□ の面積の合計 = 0.81^k = ' + fmtN(0.81 ** k, 4) + '（1 段ごとに 4 × 0.45² 倍）', rx + 16, ty + 146, LEAF, 14); }
  if (rule12 === 1) { note('式：□ = 3^k = ' + 3 ** k + '、○ = (3^k − 1)/2 = ' + (3 ** k - 1) / 2, rx + 16, ty + 120, LEAF, 14); note('□ の面積の合計 = (3/4)^k = ' + fmtN(0.75 ** k, 4), rx + 16, ty + 146, LEAF, 14); }
  if (rule12 === 2) { note('□ のままの数は運しだい（平均 4 × 0.62 = 2.48 倍ずつ）　種 ' + seed12, rx + 16, ty + 120, LEAF, 14); note('同じ種なら、何度描いても同じ模様', rx + 16, ty + 146, LEAF, 14); }
  note('サンゴ色の □ = まだ置きかえられる形', rx + 16, ty + 190, CORAL, 13);
  note('こげ茶の線・緑の ○・黄土の四角 = 終わりの形（そのまま残る）', rx + 16, ty + 214, DIMC, 13);
  note('規則の左側（□）を見つけて、右側に置きかえる。それだけ', rx + 16, ty + 238, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { rule12 = +key - 1; rebuild12(); }
  if (key === RIGHT_ARROW) { sel12 = Math.min(GENS, sel12 + 1); dirty12 = true; }
  if (key === LEFT_ARROW) { sel12 = Math.max(0, sel12 - 1); dirty12 = true; }
  if (key === 'n' || key === 'N') { seed12++; rebuild12(); }
  if (key === 's' || key === 'S') saveCanvas('shape_grammar', 'png');
  return false;
}

// やってみよう
// 1. 規則 1 で、子の一辺を 0.45 → 0.5 にすると、すき間がなくなる。面積の合計の式はどう変わる？
// 2. 規則 2 の L 字の置き方を変えて（[0, 0], [0, 1], [1, 1]）、ちがう模様を作ろう
// 3. 規則 3 の KEEP3 を 0.4 と 0.8 にすると、模様の細かさはどう変わる？
// 4. 正方形の代わりに三角形を置きかえる規則を作ってみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let g0 = allGens(0, 1), g1 = allGens(1, 1), ok0 = true, ok1 = true, okA = true;
  for (let k = 0; k <= GENS; k++) {
    if (countK(g0[k], 'S') !== 4 ** k || countK(g0[k], 'L') !== (4 ** k - 1) / 3) ok0 = false;
    if (countK(g1[k], 'S') !== 3 ** k || countK(g1[k], 'C') !== (3 ** k - 1) / 2) ok1 = false;
    let a = 0; for (let q of g0[k]) if (q.k === 'S') a += q.s * q.s; if (!near(a, 0.81 ** k, 1e-12)) okA = false;
  }
  check('規則 1：k 段目の □ = 4^k 個、線 = (4^k − 1)/3 本（k = 0〜' + GENS + '）', ok0);
  check('規則 2：k 段目の □ = 3^k 個、○ = (3^k − 1)/2 個', ok1);
  check('規則 1：□ の面積の合計 = 0.81^k（閉じた式、1e-12）', okA);
  let g2 = allGens(2, 4), g2b = allGens(2, 4), g2c = allGens(2, 5), hh = (g) => { let h = hashStart(); for (let q of g[GENS]) { h = hashInts(h, q.k.charCodeAt(0)); for (let v of [q.x, q.y, q.s, q.x1, q.y1, q.x2, q.y2, q.r]) if (v !== undefined) h = hashInts(h, q6(v)); } return h; };
  check('規則 3：同じ種 → 同じ模様（ハッシュ）、ちがう種 → ちがう模様', hh(g2) === hh(g2b) && hh(g2) !== hh(g2c));
  let okRec = true; for (let k = 0; k < GENS; k++) { let sNow = countK(g2[k], 'S'), sNext = countK(g2[k + 1], 'S'), termAdd = g2[k + 1].length - sNext - (g2[k].length - sNow); if (sNext + termAdd !== 4 * sNow) okRec = false; }
  check('規則 3：次の段の □ + 新しい終わりの形 = 4 × 今の段の □（1 つの □ から必ず 4 つ）', okRec && countK(g2[GENS], 'S') > 0);
  let inside = (g) => g[GENS].every((q) => [q.x, q.y, q.x1, q.y1, q.x2, q.y2].every((v) => v === undefined || (v >= -1e-12 && v <= 1 + 1e-12)) && (q.s === undefined || (q.x + q.s <= 1 + 1e-12 && q.y + q.s <= 1 + 1e-12)));
  check('どの規則でも、子の □ は親の □ の中に収まり、5 段目の形はすべてはじめの正方形の中', !g0.bad && !g1.bad && !g2.bad && inside(g0) && inside(g1) && inside(g2));
  reportSelfTest();
}

// ==================================================
// ここから下は「育てる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本箱：あたたかいクリーム色の台紙に、こげ茶の文字。サンゴ色（明るめ）と葉の緑（暗め）で明るさを変える）
const BG = [244, 238, 224];              // 台紙（クリーム色）
const INK = [62, 44, 32];                // 文字（こげ茶）
const CORAL = [222, 104, 80], LEAF = [58, 122, 68], OCHRE = [196, 146, 58], SLATE = [78, 110, 140], PLUM = [140, 84, 120];
const DIMC = [128, 108, 90], PANEL = [250, 246, 236], LINEC = [204, 190, 168], GRIDC = [235, 227, 210];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function paperBoard() {                 // クリーム色の台紙にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 32) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 32) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hashInts(h, v) { return Math.imul((h ^ (v | 0)) >>> 0, 16777619) >>> 0; }   // 整数を 1 つずつ混ぜるハッシュ（FNV 風）
function hashStart() { return 2166136261; }
function q6(v) { return Math.round(v * 1e6); }   // 小数は 1e-6 に丸めてからハッシュに入れる
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ形が育つ）。r = { s } を 1 つずつ持てば、いくつ育てても混ざらない
function makeRng(s) { return { s: (s >>> 0) || 1 }; }
function rndOf(r) {                    // 0〜1 の一様乱数（mulberry32）
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndIntOf(r, n) { return Math.min(n - 1, Math.floor(rndOf(r) * n)); }
function rndRangeOf(r, a, b) { return a + (b - a) * rndOf(r); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
