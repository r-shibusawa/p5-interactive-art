// ============================================
// 02 少ない試作で全部の効果を（直交表 L8・L9）─ 項目が 7 つ・2 種類ずつなら全部で 128 通り。でも L8 なら 8 個の試作で、7 つの効果を同時に見積もれる。
// しかけは「つり合い」：どの 2 つの列をえらんでも、全部の組が同じ回数だけ出てくる。だから、ある項目の平均をくらべるとき、ほかの項目の影響が打ち消しあう。
// ただし、ただではない。2 つの項目の相性（交互作用）は、L8 では別の 1 つの列にそっくり混ざる（A 列 × B 列 → 3 列）。L9 では残りの 2 列に分かれて混ざる。
// ← → 2 つの列をえらぶ　3 L8 / L9　I 相性 A×B を入れる　D 項目 D を置く列（3 列 / 7 列）　N 誤差　A 自動　R 最初から　S 画像を保存
// ============================================

const EFFT = [0.6, -0.4, 0.3, 0.25], INTER = 0.5;                                  // ★ 植えた効果（A・B・C・D：0 の側 − まん中）と、A×B の相性
const EFF9 = [[0.5, 0, -0.5], [-0.3, 0.4, -0.1], [0.2, 0.1, -0.3], [-0.2, 0, 0.2]];   // ★ L9 用：4 項目 × 3 種類の効果
const FAC3 = [['A 形', 0], ['B 高さ', 1], ['C 色', 2], ['D 光', 3]];
let nine = false, inter = false, dcol = 6, noisy = false, colA = 0, colB = 1, clock2 = 0, autoOn = true, tick2 = 0, show2 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart2(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart2() { nine = false; inter = false; dcol = 6; noisy = false; colA = 0; colB = 1; clock2 = 0; tick2 = 0; autoOn = true; show2 = new Array(12).fill(0); }
function makeL8() { let t = []; for (let i = 0; i < 8; i++) { let a = (i >> 2) & 1, b = (i >> 1) & 1, c = i & 1; t.push([a, b, a ^ b, c, a ^ c, b ^ c, a ^ b ^ c]); } return t; }       // 列の番号 1〜7 は、2 進数の 001〜111 の「足し算（くり上がりなし）」
function makeL9() { let t = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) t.push([i, j, (i + j) % 3, (i + 2 * j) % 3]); return t; }   // 3 で割った余りで作る
function pairCount(t, a, b, q) { let c = []; for (let i = 0; i < q; i++) c.push(new Array(q).fill(0)); t.forEach((r) => c[r[a]][r[b]]++); return c; }
function full2() { let o = []; for (let i = 0; i < 16; i++) o.push([(i >> 3) & 1, (i >> 2) & 1, (i >> 1) & 1, i & 1]); return o; }
function full3() { let o = []; for (let i = 0; i < 81; i++) o.push([Math.floor(i / 27), Math.floor(i / 9) % 3, Math.floor(i / 3) % 3, i % 3]); return o; }
function sg(v) { return v ? -1 : 1; }        // 0 → +1、1 → −1。こう決めると「列の足し算」が「符号のかけ算」になる
function truth2(d, ab) { return EFFT.reduce((s, e, k) => s + e * sg(d[k]), 0) + ab * sg(d[0]) * sg(d[1]); }              // 植えた評価（L8 用）
function truth3(d, ab) { return EFF9.reduce((s, e, k) => s + e[d[k]], 0) + ab * (d[0] - 1) * (d[1] - 1); }               // 植えた評価（L9 用）
function colEffect(col, y) { let s = 0; col.forEach((v, i) => (s += sg(v) * y[i])); return s / y.length; }              // (0 の平均 − 1 の平均) ÷ 2
function levelMeans(col, y) { let m = meanOf(y); return [0, 1, 2].map((v) => meanOf(y.filter((q, i) => col[i] === v)) - m); }
function runs8(dc) { return makeL8().map((r) => [r[0], r[1], r[3], r[dc]]); }        // A → 1 列、B → 2 列、C → 4 列、D → 3 列か 7 列
function rates2() { rngPush(22); let sd = noisy ? 0.25 : 0, ab = inter ? INTER : 0, y = nine ? makeL9().map((d) => truth3(d, ab) + sd * randn()) : runs8(dcol).map((d) => truth2(d, ab) + sd * randn()); rngPop(); return y; }
function lamp2(d) { return nine ? lampOfD([d[0], d[1], d[2], d[3], 1, 1]) : lampOfD([d[1] ? 2 : 0, d[2] ? 2 : 0, 0, d[0] ? 2 : 0, 1, d[3] ? 2 : 0]); }

function draw() {
  hudTitle('少ない試作で、全部の効果を：直交表 ' + (nine ? 'L9（9 個で 3 種類 × 4 項目）' : 'L8（8 個で 2 種類 × 7 列）'), '← → 2 つの列をえらぶ　3 L8 / L9　I 相性 A×B（' + (inter ? 'あり' : 'なし') + '）　D 項目 D を置く列（' + (nine ? '—' : dcol + 1 + ' 列') + '）　N 誤差（' + (noisy ? 'あり' : 'なし') + '）　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock2 += secStep(); if (autoOn && clock2 > 1.6) { clock2 = 0; tick2++; nextPair(1); if (tick2 % 6 === 0) { let q = (tick2 / 6) % 5; nine = q === 4; inter = q > 0; dcol = q === 1 || q === 2 ? (q === 1 ? 2 : 6) : 6; colA = 0; colB = 1; } }
  let t = nine ? makeL9() : makeL8(), y = rates2(), w1 = Math.min(560, width * 0.44); drawTable(32, 132, w1, height - 178, t, y); drawPairs(32 + w1 + 34, 132, width - w1 - 98, 176, t); drawEffects(32 + w1 + 34, 350, width - w1 - 98, height - 396, t, y); footNote('合成の評価。効果の大きさは、この教材で決めた模型。効果 =（0 の平均 − 1 の平均）÷ 2。L9 では、各種類の平均 − 全体の平均'); drawSelfTest();
}
function nextPair(s) { let n = nine ? 4 : 7, k = colA * n + colB; do k = (k + s + n * n) % (n * n); while (Math.floor(k / n) >= k % n); colA = Math.floor(k / n); colB = k % n; }
function drawTable(x, y, w, h, t, yv) {
  let n = t.length, nc = t[0].length, ch = (h - 30) / n, cw = Math.min(42, (w - 200) / nc), tx = x + 118, names = nine ? ['A', 'B', 'C', 'D'] : ['A', 'B', dcol === 2 ? 'D' : '', 'C', '', '', dcol === 6 ? 'D' : '']; note('試作するランプ', x, y - 8, INK, 14); note('列', tx - 14, y + 16, DIMC, 12, RIGHT); wallBox(x, y + 26, 92, h - 26);
  for (let j = 0; j < nc; j++) { let on = j === colA || j === colB; note(j + 1, tx + (j + 0.5) * cw, y - 8, on ? GLOWC : DIMC, 14, CENTER); note(names[j], tx + (j + 0.5) * cw, y + 16, BRASSC, 16, CENTER); }
  t.forEach((r, i) => { let yy = y + 26 + i * ch, d = nine ? r : runs8(dcol)[i]; stampLamp(lamp2(d), x + 46, yy + ch * 0.96, Math.min(66, ch * 0.8), 1, true); r.forEach((v, j) => { let on = j === colA || j === colB, c = nine ? [CLAYC, BRASSC, MISTC][v] : v ? MISTC : CLAYC; noStroke(); fill(...(on ? mixCol(c, BOARD, 0.1) : mixCol(c, BOARD, 0.72))); rect(tx + j * cw + 2, yy + 3, cw - 4, ch - 6, 5); note(v, tx + (j + 0.5) * cw, yy + ch / 2 + 6, on ? WALNUT : DIMC, 16, CENTER); }); note('評価 ' + fmtN(yv[i], 2), x + w, yy + ch / 2 + 6, INK, 15, RIGHT); });
}
function drawPairs(x, y, w, h, t) {
  let q = nine ? 3 : 2, c = pairCount(t, colA, colB, q), cs = q === 3 ? 44 : 58, all = 0, ok = true, nc = t[0].length; for (let a = 0; a < nc; a++) for (let b = a + 1; b < nc; b++) { all++; if (!pairCount(t, a, b, q).every((r) => r.every((v) => v === t.length / q / q))) ok = false; }
  note((colA + 1) + ' 列と ' + (colB + 1) + ' 列の組の数', x, y - 8, INK, 15); for (let i = 0; i < q; i++) { note((colA + 1) + ' 列 = ' + i, x + 66, y + 32 + (i + 0.6) * cs, DIMC, 12, RIGHT); note(i, x + 78 + (i + 0.5) * cs, y + 22, DIMC, 13, CENTER); for (let j = 0; j < q; j++) { noStroke(); fill(...mixCol(BOARD, GLOWC, 0.8)); rect(x + 78 + j * cs + 2, y + 30 + i * cs + 2, cs - 4, cs - 4, 5); note(c[i][j] + ' 回', x + 78 + (j + 0.5) * cs, y + 30 + (i + 0.5) * cs + 6, WALNUT, 17, CENTER); } }
  let tx = x + 78 + q * cs + 30; note(all + ' 組の列の全部で', tx, y + 40, DIMC, 14); note(ok ? 'どの組も同じ回数 ✓' : 'かたよっている ✗', tx, y + 66, ok ? OKC : BADC, 18); para(nine ? '全部作ると 81 個。直交表なら 9 個' : '4 項目なら 16 個、7 項目なら 128 個のところを、8 個', tx, y + 94, w - (tx - x), DIMC, 14);
}
function drawEffects(x, y, w, h, t, yv) {
  let lab, est, tru, ab = inter ? INTER : 0; if (nine) { lab = []; est = []; tru = []; for (let k = 0; k < 4; k++) { levelMeans(t.map((r) => r[k]), yv).forEach((v, j) => { est.push(v); tru.push(EFF9[k][j]); lab.push(FAC3[k][0] + ' ' + j); }); } }
  else { est = [0, 1, 2, 3, 4, 5, 6].map((j) => colEffect(t.map((r) => r[j]), yv)); lab = est.map((v, j) => (j === 0 ? 'A 光' : j === 1 ? 'B 形' : j === 3 ? 'C 高さ' : j === dcol ? 'D 台' : '空き') + '（' + (j + 1) + ' 列）'); tru = est.map((v, j) => (j === 0 ? EFFT[0] : j === 1 ? EFFT[1] : j === 3 ? EFFT[2] : j === dcol ? EFFT[3] : 0)); }
  let n = est.length, st = (h - 90) / n, zx = x + 110 + (w - 120) / 2, U = (w - 130) / 2 / 1.0, k = 1 - Math.exp(-secStep() * 7); note((nine ? '9' : '8') + ' 個だけから計算した効果', x, y - 8, INK, 15); boardBox(x, y, w, n * st + 8); stroke(...RIMC); line(zx, y + 4, zx, y + n * st + 4);
  est.forEach((v, j) => { show2[j] += (v - show2[j]) * k; let cy = y + 4 + (j + 0.5) * st, off = Math.abs(v - tru[j]) > 0.05 && ab > 0; note(lab[j], x + 104, cy + 5, off ? BADC : tru[j] || nine ? INK : DIMC, 13, RIGHT); barH(zx, cy - st * 0.28, clampv(show2[j], -0.95, 0.95) * U, st * 0.56, off ? BADC : show2[j] > 0 ? GLOWC : MISTC); stroke(...CLAYC); strokeWeight(3); line(zx + tru[j] * U, cy - st * 0.38, zx + tru[j] * U, cy + st * 0.38); });
  let yy = y + n * st + 28; note('■ 計算　', x, yy, GLOWC, 13); note('┃ 植えた効果', x + 60, yy, CLAYC, 13); note('■ 相性が混ざってずれた所', x + 164, yy, BADC, 13);
  para(!inter ? '相性がなければ、全部の組み合わせを作ったときと同じ答えになる。I で相性を入れてみよう' : nine ? '3 種類の表では、A×B の相性が、残りの C と D の両方の列に少しずつ混ざる' : dcol === 2 ? 'A×B の相性は 3 列にそっくり混ざる。そこに D を置いたので、D の効果は ' + fmtN(EFFT[3], 2) + ' なのに ' + fmtN(est[2], 2) + ' に見える' : 'A×B の相性は 3 列に出た。D を 7 列に置けば、4 つの効果には混ざらない（3 列は C×D とも区別がつかない）', x, yy + 24, w, DIMC, 14);
}
function keyPressed() {
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { nextPair(key === RIGHT_ARROW ? 1 : -1); autoOn = false; }
  if (key === '3') { nine = !nine; colA = 0; colB = 1; autoOn = false; }
  if (key === 'i' || key === 'I') { inter = !inter; autoOn = false; }
  if (key === 'd' || key === 'D') { dcol = 8 - dcol; autoOn = false; }
  if (key === 'n' || key === 'N') { noisy = !noisy; autoOn = false; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock2 = 0; }
  if (key === 'r' || key === 'R') restart2();
  if (key === 's' || key === 'S') saveCanvas('orthogonal_array', 'png');
  return false;
}

// やってみよう
// 1. ← → で列を変えながら、組の数がいつも同じことを確かめよう
// 2. I で相性を入れ、D で項目 D を 3 列に置くと、D の効果はどう見える？　ランプを見るだけで、まちがいに気づける？
// 3. 7 列に置いたときの「空き」の 3 列の棒は、何を教えてくれる？
// 4. ★ INTER を −0.5 にすると、D の効果（3 列）はどう見える？　先に予想しよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let t8 = makeL8(), t9 = makeL9(), bal = (t, q) => { let n = 0; for (let a = 0; a < t[0].length; a++) for (let b = a + 1; b < t[0].length; b++) { if (!pairCount(t, a, b, q).every((r) => r.every((v) => v === t.length / (q * q)))) return -1; n++; } return n; };
  check('L8：7 列の 21 組すべてで、4 通りの組が 2 回ずつ', bal(t8, 2) === 21 && t8.length === 8); check('L9：4 列の 6 組すべてで、9 通りの組が 1 回ずつ', bal(t9, 3) === 6 && t9.length === 9);
  let f2 = full2(), f3 = full3(), yf = f2.map((d) => truth2(d, 0)), y8 = runs8(2).map((d) => truth2(d, 0)), cols = [0, 1, 3, 2], e8 = cols.map((j) => colEffect(t8.map((r) => r[j]), y8)), ef = [0, 1, 2, 3].map((k) => colEffect(f2.map((d) => d[k]), yf));
  check('相性がなく誤差もないとき、L8 の効果 = 16 個全部を作ったときの効果 = 植えた効果', e8.every((v, k) => near(v, ef[k], 1e-9) && near(v, EFFT[k], 1e-9)));
  let y9 = t9.map((d) => truth3(d, 0)), g3 = f3.map((d) => truth3(d, 0)), ok9 = [0, 1, 2, 3].every((k) => { let a = levelMeans(t9.map((d) => d[k]), y9), b = levelMeans(f3.map((d) => d[k]), g3); return a.every((v, j) => near(v, b[j], 1e-9) && near(v, EFF9[k][j], 1e-9)); }); check('L9 でも、9 個の効果 = 81 個全部の効果 = 植えた効果', ok9);
  let yi = runs8(2).map((d) => truth2(d, INTER)), e3 = colEffect(t8.map((r) => r[2]), yi); check('A×B の相性は 3 列にそっくり混ざる：D の見かけの効果 = D + 相性（' + fmtN(e3, 2) + '）', near(e3, EFFT[3] + INTER, 1e-9) && [0, 1, 3].every((j, q) => near(colEffect(t8.map((r) => r[j]), yi), EFFT[q], 1e-9)));
  let y7 = runs8(6).map((d) => truth2(d, INTER)); check('D を 7 列に置けば 4 つの効果は正しいまま、相性は空きの 3 列に出る', near(colEffect(t8.map((r) => r[2]), y7), INTER, 1e-9) && [0, 1, 3, 6].every((j, q) => near(colEffect(t8.map((r) => r[j]), y7), EFFT[q], 1e-9)));
  let z9 = t9.map((d) => truth3(d, INTER)), dv = [0, 1, 2, 3].map((k) => Math.max(...levelMeans(t9.map((d) => d[k]), z9).map((v, j) => Math.abs(v - EFF9[k][j])))); check('L9 では、A×B の相性は C と D の 2 列に分かれて混ざる（A と B は正しいまま）', dv[0] < 1e-9 && dv[1] < 1e-9 && dv[2] > 0.1 && dv[3] > 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「ランプ工房の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房のランプ：くるみの木、電球のあかり、真ちゅう、夕方のしっくいの壁）
const WALNUT = [35, 26, 21], BOARD = [51, 39, 32], RIMC = [96, 76, 60];           // 背景・板（グラフの地）・けい線
const WALLC = [66, 75, 82], INK = [246, 236, 218], DIMC = [190, 172, 150];        // しっくいの壁・文字・うすい文字
const GLOWC = [255, 200, 116], BRASSC = [212, 166, 86], CLAYC = [226, 124, 88], SAGEC = [140, 192, 164], MISTC = [158, 190, 212], BADC = [255, 112, 100], OKC = [150, 210, 160];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // くるみ色の背景と、左上の見出し・操作の説明
  background(...WALNUT); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function boardBox(x, y, w, h) { stroke(...RIMC); strokeWeight(1); fill(...BOARD); rect(x, y, w, h, 6); }       // グラフや表の下にしく板
function wallBox(x, y, w, h, fl, inside) {   // しっくいの壁と、木の棚（fl = 棚の面の高さ）。inside() で描いたものは、壁の外にはみ出さない
  let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgb(52,60,67)'); g.addColorStop(1, 'rgb(76,85,91)'); c.save(); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.clip();
  if (fl !== undefined) { let q = c.createLinearGradient(0, fl, 0, y + h); q.addColorStop(0, 'rgb(122,86,58)'); q.addColorStop(1, 'rgb(70,48,34)'); c.fillStyle = q; c.fillRect(x, fl, w, y + h - fl); c.fillStyle = 'rgba(255,220,170,0.25)'; c.fillRect(x, fl, w, 1.5); } if (inside) inside(); c.restore();
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）。書いたあとの下の端を返す
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45)); return y + wrapped[k].length * sz * 1.45;
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function cssRgb(q, a) { return 'rgba(' + Math.round(clampv(q[0], 0, 255)) + ',' + Math.round(clampv(q[1], 0, 255)) + ',' + Math.round(clampv(q[2], 0, 255)) + ',' + (a === undefined ? 1 : a) + ')'; }
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function barH(x, y, w, h, col) { noStroke(); fill(...col); rect(w < 0 ? x + w : x, y, Math.abs(w), h, 2); }   // 横の棒（マイナスなら左へのびる）
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 2.5); rect(x, y, w, h, 6); }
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(n) { let a = []; for (let i = 0; i < n; i++) a.push(i); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- ランプの絵：1 個のランプは 9 つの数で決まる
//   wt・wb かさの上と下の半分の幅、bu ふくらみ、hs かさの高さ、ht 全体の高さ、col かさの色、wm 光のあたたかさ（0 白 〜 1 電球色）、lum 明るさ、st 台（0 三脚・1 真ちゅうの棒・2 石の台）
const SHADEC = [[240, 226, 196], [146, 180, 168], [196, 92, 58], [78, 70, 82]];  // かさの色：生成り・青磁・れんが・墨
function lampOfU(u) {                  // 0〜1 の 6 つの数（丸み・すその広がり・高さ・色の深さ・光のあたたかさ・明るさ）→ ランプ
  let v = u.map((q) => clampv(q, 0, 1)), k = v[3] * 3, i = Math.min(2, Math.floor(k)), ramp = [[242, 230, 204], [222, 178, 112], [184, 88, 58], [84, 44, 48]];
  return { wt: 0.27 - 0.17 * v[1], wb: 0.24 + 0.17 * v[1], bu: 0.17 * v[0] * (1 - 0.4 * v[1]), hs: 0.34, ht: 0.6 + 0.4 * v[2], col: mixCol(ramp[i], ramp[i + 1], k - i), wm: v[4], lum: 0.3 + 0.7 * v[5], st: 1 };
}
function lightCol(wm) { return mixCol([206, 224, 255], [255, 170, 84], clampv(wm, 0, 1)); }
function shadePath(c, p) {             // かさの輪かく：上の口 → 横（まっすぐな線 + ふくらみ）→ 下の口
  let t = -p.ht, b = -p.ht + p.hs, x1 = p.wt + (p.wb - p.wt) / 3 + 1.5 * p.bu, x2 = p.wt + ((p.wb - p.wt) * 2) / 3 + 1.25 * p.bu, y1 = t + p.hs / 3 - 0.42 * p.bu, y2 = t + (p.hs * 2) / 3 + 0.1 * p.bu;
  c.beginPath(); c.moveTo(-p.wt, t); c.bezierCurveTo(-x1, y1, -x2, y2, -p.wb, b); c.quadraticCurveTo(0, b + 0.06, p.wb, b); c.bezierCurveTo(x2, y2, x1, y1, p.wt, t); c.quadraticCurveTo(0, t - 0.03, -p.wt, t); c.closePath();
}
function paintLamp(c, p, noGlow) {     // 台の下のまん中が (0, 0)、大きさ 1 の絵。c は 2D の描画コンテキスト
  let L = lightCol(p.wm), t = -p.ht, b = -p.ht + p.hs, mid = (t + b) / 2, g; c.lineCap = 'round'; c.lineJoin = 'round';
  if (!noGlow) {                       // 壁に広がるあかりと、棚に落ちるあかり
    c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(0, mid, 0.05, 0, mid, 0.78); g.addColorStop(0, cssRgb(L, 0.5 * p.lum)); g.addColorStop(0.35, cssRgb(L, 0.2 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.8, mid - 0.8, 1.6, Math.min(1.6, -mid + 0.8)); 
    c.translate(0, 0.015); c.scale(1, 0.13); g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.6); g.addColorStop(0, cssRgb(L, 0.55 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.62, -0.62, 1.24, 1.24); c.restore();
  }
  let metal = (w) => { let q = c.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, 'rgb(104,72,34)'); q.addColorStop(0.35, 'rgb(248,216,150)'); q.addColorStop(0.6, 'rgb(196,146,72)'); q.addColorStop(1, 'rgb(92,62,30)'); return q; };
  if (p.st === 0) {                    // 木の三脚
    for (let [x, q] of [[0, 'rgb(84,54,34)'], [-0.19, 'rgb(150,102,64)'], [0.19, 'rgb(122,80,50)']]) { c.strokeStyle = q; c.lineWidth = 0.034; c.beginPath(); c.moveTo(x * 0.1, b + 0.02); c.lineTo(x, x ? 0.005 : -0.03); c.stroke(); }
  } else if (p.st === 1) {             // 真ちゅうの棒と丸い台
    c.fillStyle = metal(0.018); c.fillRect(-0.013, b - 0.04, 0.026, -b + 0.03); c.fillStyle = metal(0.16); c.beginPath(); c.ellipse(0, 0, 0.155, 0.03, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,205,0.35)'; c.beginPath(); c.ellipse(-0.02, -0.008, 0.12, 0.016, 0, 0, 7); c.fill();
  } else {                             // 丸い石の台
    c.fillStyle = metal(0.016); c.fillRect(-0.012, b - 0.04, 0.024, 0.1); let th = Math.min(-0.03, b + 0.045); g = c.createLinearGradient(-0.12, 0, 0.13, 0); g.addColorStop(0, 'rgb(98,104,108)'); g.addColorStop(0.35, 'rgb(206,208,204)'); g.addColorStop(1, 'rgb(84,88,94)'); c.fillStyle = g; c.beginPath(); c.moveTo(-0.045, th); c.quadraticCurveTo(-0.17, th * 0.45, -0.1, 0.012); c.quadraticCurveTo(0, 0.034, 0.1, 0.012); c.quadraticCurveTo(0.17, th * 0.45, 0.045, th); c.closePath(); c.fill();
  }
  c.fillStyle = cssRgb(mixCol(L, [255, 255, 255], 0.5), 0.35 + 0.65 * p.lum); c.beginPath(); c.ellipse(0, b, p.wb * 0.97, 0.036, 0, 0, 7); c.fill();       // かさの下の口
  let lit = [0, 1, 2].map((i) => clampv((p.col[i] * (0.42 + 0.5 * p.lum) * (0.55 + 0.45 * (L[i] / 255))) + 26 * p.lum, 0, 255)), hot = mixCol(lit, L, 0.62 * p.lum), dk = mixCol(lit, [24, 16, 14], 0.42), wm = Math.max(p.wt, p.wb) + p.bu;
  shadePath(c, p); g = c.createLinearGradient(-wm, 0, wm, 0); g.addColorStop(0, cssRgb(dk)); g.addColorStop(0.28, cssRgb(lit)); g.addColorStop(0.5, cssRgb(hot)); g.addColorStop(0.74, cssRgb(lit)); g.addColorStop(1, cssRgb(dk)); c.fillStyle = g; c.fill();
  g = c.createRadialGradient(0, mid + 0.05, 0.01, 0, mid + 0.05, 0.26); g.addColorStop(0, cssRgb(mixCol(L, [255, 255, 240], 0.55), 0.62 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fill();
  c.strokeStyle = cssRgb(mixCol(lit, [255, 244, 220], 0.35), 0.85); c.lineWidth = 0.009; c.stroke();
}
function drawLamp(p, x, y, s, noGlow, al) { let c = drawingContext; c.save(); c.translate(x, y); c.scale(s, s); if (al !== undefined) c.globalAlpha = al; paintLamp(c, p, noGlow); c.restore(); }   // その場で描く（大きいランプ・動くランプ用）
let lampCache = new Map();             // 小さいランプは 1 度描いた絵を使い回す（たくさん並べても軽い）
function stampLamp(p, x, y, s, al, noGlow) {
  let k = [p.wt, p.wb, p.bu, p.hs, p.ht, p.wm, p.lum].map((v) => Math.round(v * 250)).join() + '|' + p.col.map(Math.round).join() + p.st + (noGlow ? 'n' : '') + Math.round(s), q = lampCache.get(k), d = Math.min(2, pixelDensity());
  if (!q) { if (lampCache.size > 900) lampCache.clear(); q = document.createElement('canvas'); q.width = Math.ceil(1.6 * s * d); q.height = Math.ceil(1.72 * s * d); let c = q.getContext('2d'); c.scale(s * d, s * d); c.translate(0.8, 1.6); paintLamp(c, p, noGlow); lampCache.set(k, q); }
  let c = drawingContext; c.save(); if (al !== undefined) c.globalAlpha = al; c.drawImage(q, x - 0.8 * s, y - 1.6 * s, 1.6 * s, 1.72 * s); c.restore();
}
// ---- デザインの部品表：6 つの項目 × 2〜4 種類 = 648 通り。デザイン d = [形, 高さ, 色, 光, 明るさ, 台] の番号の列
const ATTRS = [['かさの形', ['まるい', 'すそ広がり', 'つつ形']], ['高さ', ['低い', '中くらい', '高い']], ['かさの色', ['生成り', '青磁', 'れんが', '墨']], ['光の色', ['電球色', 'あいだ', '白い光']], ['明るさ', ['ほの暗い', '明るい']], ['台', ['木の三脚', '真ちゅう', '石']]];
const NDES = ATTRS.reduce((s, a) => s * a[1].length, 1);
function desOf(i) { let d = new Array(ATTRS.length); for (let k = ATTRS.length - 1; k >= 0; k--) { let n = ATTRS[k][1].length; d[k] = i % n; i = Math.floor(i / n); } return d; }   // 番号 0〜647 → 部品（けたごとに何進法かがちがう数）
function idxOf(d) { return d.reduce((s, v, k) => s * ATTRS[k][1].length + v, 0); }
function lampOfD(d) {
  let f = [[0.15, 0.31, 0.12], [0.11, 0.4, 0], [0.26, 0.26, 0]][d[0]];
  return { wt: f[0], wb: f[1], bu: f[2], hs: 0.35, ht: [0.62, 0.8, 1][d[1]], col: SHADEC[d[2]], wm: [1, 0.5, 0][d[3]], lum: [0.42, 0.95][d[4]], st: d[5] };
}
function desName(d) { return d.map((v, k) => ATTRS[k][1][v]).join('・'); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
