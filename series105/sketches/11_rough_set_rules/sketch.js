// ============================================
// 11 「もし〜なら」の規則を取り出す（ラフ集合）─ 見た目の特徴だけでは区別できないカップを 1 つの箱に入れる。箱の中の答えが
//   全部「あたたかい」→ 下近似（確かに言える）／ 1 つでも「あたたかい」→ 上近似（かもしれない）／ その差 → 境界（特徴だけでは決められない、あいまいな場合）
// 縮約：特徴をへらしても、確かに言える範囲が変わらない、いちばん小さい組み合わせ。1 つとは限らない。そこから「もし 形 = 丸い かつ 素材 = 土もの なら あたたかい」を作る。
// 1〜4 使う特徴の入／切（形・色・素材・取っ手）　C 「あたたかい」／「あたたかくない」　スペース 縮約を順に見る　A 自動　R 最初から　S 画像を保存
// ============================================

const ATTN = ['形', '色', '素材', '取っ手'];
const ATTV = [['丸い', 'まっすぐ', '角ばった'], ['淡い', '深い'], ['土もの', 'ガラス'], ['丸い取っ手', '細い取っ手', 'なし']];
const SHORT = [['丸い', '直', '角'], ['淡い', '深い'], ['土', 'ガラス'], ['丸い手', '細い手', '手なし']];   // せまい箱に書く短い名前
// ★ 植えた決まり（この教材で決めた模型）：1 = あたたかい、0 = そうでない、2 = 人によって割れる。[形][素材]
const PLANTW = [[1, 1], [2, 0], [0, 0]];
let cases = null, usedA = null, target = 1, reds = null, clock11 = 0, autoOn = true, tour11 = 0, slot11 = null;
const TOUR = [[1, 1, 1, 1], [1, 0, 1, 0], [0, 0, 1, 1], [1, 0, 0, 0], [0, 1, 1, 0], [0, 1, 0, 0]];   // 自動で見せる特徴の組

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { cases = makeCases(); usedA = [1, 1, 1, 1]; target = 1; reds = reducts(cases); clock11 = 0; tour11 = 0; autoOn = true; slot11 = null; }
function makeCases() { let a = []; for (let o = 0; o < 12; o++) for (let k = 0; k < 2; k++) { let c = cupOf(o), p = PLANTW[c.form][c.mat]; a.push({ o, a: [c.form, c.colr, c.mat, c.form], d: p === 2 ? k : p }); } return a; }   // 12 個のカップ × 2 人 = 24 件。取っ手は形で決まっている
function granules(cs, use) {               // 使う特徴がすべて同じものを 1 つの箱に（識別不能な組）
  let m = {}, out = []; cs.forEach((c, i) => { let k = c.a.map((v, j) => (use[j] ? v : '*')).join(''); if (!m[k]) { m[k] = { key: k, ids: [] }; out.push(m[k]); } m[k].ids.push(i); }); return out.sort((p, q) => (p.key < q.key ? -1 : 1));
}
function approx(cs, use, d) { let lo = [], up = []; for (let g of granules(cs, use)) { let n = g.ids.filter((i) => cs[i].d === d).length; if (n === g.ids.length) lo.push(...g.ids); if (n > 0) up.push(...g.ids); } return { lo, up }; }
function certain(cs, use) { return approx(cs, use, 1).lo.length + approx(cs, use, 0).lo.length; }   // どちらかに確かに言えるカップの件数（正領域）
function subsetOf(b) { return [0, 1, 2, 3].map((j) => (b >> j) & 1); }
function reducts(cs) { let full = certain(cs, [1, 1, 1, 1]), ok = []; for (let b = 0; b < 16; b++) if (certain(cs, subsetOf(b)) === full) ok.push(b); return ok.filter((b) => !ok.some((q) => q !== b && (q & b) === q)).map(subsetOf); }
function rulesOf(cs, use, d) {             // 下近似の箱ごとに、条件をへらせるだけへらした規則
  let out = [], seen = {};
  for (let g of granules(cs, use)) {
    if (!g.ids.every((i) => cs[i].d === d)) continue; let a = cs[g.ids[0]].a, best = null;
    for (let b = 1; b < 16; b++) { let s = subsetOf(b); if (s.some((v, j) => v && !use[j])) continue; let hit = cs.filter((c) => c.a.every((v, j) => !s[j] || v === a[j])); if (!hit.every((c) => c.d === d)) continue; let n = sumOf(s); if (!best || n < best.n || (n === best.n && hit.length > best.hit)) best = { s, a, n, hit: hit.length }; }
    let k = best.s.map((v, j) => (v ? a[j] : '*')).join(''); if (!seen[k]) { seen[k] = 1; out.push(best); }
  }
  return out;
}
function ruleText(r, d) { return 'もし ' + r.s.map((v, j) => (v ? ATTN[j] + ' = ' + ATTV[j][r.a[j]] : '')).filter((s) => s).join(' かつ ') + ' なら ' + (d ? 'あたたかい' : 'あたたかくない'); }

function draw() {
  hudTitle('「もし〜なら」の規則を取り出す（ラフ集合）', '1〜4 使う特徴（' + (ATTN.filter((n, j) => usedA[j]).join('・') || 'なし') + '）　C 調べる答え：' + (target ? 'あたたかい' : 'あたたかくない') + '　スペース 縮約を順に見る　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock11 += secStep(); if (autoOn && clock11 > 6) { clock11 = 0; tour11 = (tour11 + 1) % TOUR.length; usedA = TOUR[tour11].slice(); }
  let gs = granules(cases, usedA), A = approx(cases, usedA, target); drawChips(40, 104); drawBoxes(40, 175, width - 470, height - 260, gs); drawSide11(width - 390, 118, 350, A); footNote('合成の評価データ：12 個のカップを 2 人が評価した 24 件（● あたたかい、○ そうでない）。決まりは、この教材で決めた模型'); drawSelfTest();
}
function drawChips(x, y) { ATTN.forEach((n, j) => { let on = usedA[j]; stroke(...(on ? MOSS : RULE)); strokeWeight(1.5); fill(...(on ? MOSS : PAPER)); rect(x + j * 132, y, 120, 34, 17); note(j + 1 + '　' + n, x + j * 132 + 60, y + 23, on ? SHEET : DIMC, 15, CENTER); }); }
function drawBoxes(x, y, w, h, gs) {
  let n = gs.length, nc = n <= 2 ? n : n <= 4 ? 2 : n <= 6 ? 3 : 4, nr = Math.ceil(n / nc), bw = w / nc, bh = h / nr, k = 1 - Math.exp(-secStep() * 6), tg = cases.map(() => null);
  gs.forEach((g, q) => {
    let bx = x + (q % nc) * bw, by = y + Math.floor(q / nc) * bh, m = g.ids.filter((i) => cases[i].d === target).length, c = m === g.ids.length ? PLUM : m > 0 ? OCHRE : MOSS; noStroke(); fill(...c, m === g.ids.length ? 46 : m > 0 ? 50 : 30); rect(bx, by, bw - 12, bh - 12, 8); stroke(...c); strokeWeight(m > 0 ? 2.6 : 1.2); noFill(); rect(bx, by, bw - 12, bh - 12, 8);
    let nm = cases[g.ids[0]].a.map((v, j) => (usedA[j] ? (nc > 3 ? SHORT[j] : ATTV[j])[v] : '')).filter((s) => s).join('・') || '（全部同じに見える）'; note(nm, bx + 12, by + 21, INK, nc > 3 ? 12 : 14); note(m === g.ids.length ? '確かにそう' : m > 0 ? 'どちらとも言えない' : 'ちがう', bx + 12, by + bh - 22, c, 14);
    let N = g.ids.length, iw = bw - 30, ih = bh - 66, cc = 1, sz = (q) => Math.min(iw / q, ih / Math.ceil(N / q), 100); for (let q = 2; q <= 12; q++) if (sz(q) > sz(cc) + 0.01) cc = q; let s = sz(cc); g.ids.forEach((i, t) => (tg[i] = [bx + 9 + (iw - cc * s) / 2 + ((t % cc) + 0.5) * s, by + 32 + (Math.floor(t / cc) + 0.5) * s, s]));
  });
  if (!slot11) slot11 = tg.map((p) => p.slice()); slot11.forEach((p, i) => { for (let q = 0; q < 3; q++) p[q] += (tg[i][q] - p[q]) * k; drawCup(cases[i].o, p[0], p[1], p[2] * 0.7); let hot = cases[i].d === 1; stroke(...PLUM); strokeWeight(1.6); fill(...(hot ? PLUM : SHEET)); ellipse(p[0] + p[2] * 0.3, p[1] - p[2] * 0.34, 10, 10); });
}
function drawSide11(x, y, w, A) {
  let T = cases.filter((c) => c.d === target).length, rows = [['下近似（確かに言える）', A.lo.length, PLUM], ['「' + (target ? 'あたたかい' : 'あたたかくない') + '」と答えた件数', T, INK], ['上近似（かもしれない）', A.up.length, OCHRE]]; note('下近似 ⊆ もとの集まり ⊆ 上近似', x, y, INK, 16);
  rows.forEach(([n, v, c], i) => { let yy = y + 32 + i * 32; noStroke(); fill(...c, 60); rect(x, yy - 16, (v / 24) * w, 24, 3); note(n, x + 8, yy + 1, INK, 13); note(v + ' 件', x + w, yy + 2, c, 16, RIGHT); });
  let full = certain(cases, [1, 1, 1, 1]), now = certain(cases, usedA), y2 = y + 152; note('はっきり言える件数 ' + now + ' / ' + cases.length + (now === full ? '（全部の特徴と同じ）' : '（全部使えば ' + full + '）'), x, y2, now === full ? MOSS : BADC, 14); note('縮約：これだけで足りる、いちばん小さい組', x, y2 + 34, INK, 15);
  reds.forEach((r, i) => { let on = r.every((v, j) => v === usedA[j]); note((on ? '▶ ' : '・ ') + r.map((v, j) => (v ? ATTN[j] : '')).filter((s) => s).join(' + '), x + 10, y2 + 60 + i * 24, on ? PLUM : DIMC, 15); }); let core = ATTN.filter((n, j) => reds.every((r) => r[j])); note('どの縮約にも入る特徴（核）：' + (core.join('・') || 'なし'), x + 10, y2 + 62 + reds.length * 24, DIMC, 13);
  let y3 = y2 + 110 + reds.length * 24, R = rulesOf(cases, usedA, target); note('取り出した規則（' + R.length + ' 本）', x, y3, INK, 15); if (!R.length) note('この特徴だけでは、確かに言える規則がない', x + 10, y3 + 28, BADC, 14);
  R.slice(0, 6).forEach((r, i) => { let t = ruleText(r, target); noStroke(); fill(...PLUM, 24); rect(x, y3 + 12 + i * 46, w, 40, 4); para(t + '（' + r.hit + ' 件）', x + 10, y3 + 28 + i * 46, w - 16, INK, 13); });
}
function keyPressed() {
  if ('1234'.includes(key) && key.length === 1) { let j = +key - 1; usedA[j] = 1 - usedA[j]; autoOn = false; }
  if (key === 'c' || key === 'C') target = 1 - target;
  if (key === ' ') { let i = reds.findIndex((r) => r.every((v, j) => v === usedA[j])); usedA = reds[(i + 1) % reds.length].slice(); autoOn = false; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock11 = 0; }
  if (key === 'r' || key === 'R') restart11();
  if (key === 's' || key === 'S') saveCanvas('rough_set_rules', 'png');
  return false;
}

// やってみよう
// 1. 特徴を 1 つずつ外して、「はっきり言える件数」が減らないものをさがそう。それは答えに関係ない特徴？
// 2. 取っ手は、形を見ればわかる。だから縮約は 2 つある。どちらを使うのが、作る人にとって便利？
// 3. 黄土色の箱（どちらとも言えない）を減らすには、どんな特徴を足せばよいだろう
// 4. ★ PLANTW の 2 を 1 に変えると、境界はどうなる？ 縮約は変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let cs = makeCases(), X = (d) => cs.map((c, i) => i).filter((i) => cs[i].d === d), sub = (a, b) => a.every((v) => b.includes(v)), ok = true, strict = 0;
  for (let b = 0; b < 16; b++) for (let d of [0, 1]) { let A = approx(cs, subsetOf(b), d); if (!sub(A.lo, X(d)) || !sub(X(d), A.up)) ok = false; if (A.lo.length < X(d).length && X(d).length < A.up.length) strict++; } check('下近似 ⊆ もとの集まり ⊆ 上近似（特徴の組 16 通り × 答え 2 通り。どちらも等しくない場合が ' + strict + ' 通り）', ok && strict > 5);
  let a1 = approx(cs, [1, 1, 1, 1], 1), a0 = approx(cs, [1, 1, 1, 1], 0); check('「あたたかい」の上近似 = 全体 − 「あたたかくない」の下近似', a1.up.length === cs.length - a0.lo.length && a1.up.every((i) => !a0.lo.includes(i)) && a1.up.length > a1.lo.length);
  let mono = true; for (let b = 0; b < 16; b++) for (let j = 0; j < 4; j++) if (certain(cs, subsetOf(b | (1 << j))) < certain(cs, subsetOf(b))) mono = false; check('特徴をふやして、はっきり言える件数が減ることはない', mono && certain(cs, [1, 0, 0, 0]) < certain(cs, [1, 0, 1, 0]));
  let R = reducts(cs), nm = R.map((r) => r.join('')).sort().join(' '); check('縮約は「形 + 素材」と「素材 + 取っ手」の 2 つ（色はいらない）', nm === '0011 1010');
  check('縮約は下近似をそのまま保ち、1 つでも外すと減る', R.every((r) => [0, 1].every((d) => approx(cs, r, d).lo.slice().sort((p, q) => p - q).join() === approx(cs, [1, 1, 1, 1], d).lo.slice().sort((p, q) => p - q).join()) && r.every((v, j) => !v || certain(cs, r.map((q, k) => (k === j ? 0 : q))) < certain(cs, r))));
  let rl = [0, 1].map((d) => rulesOf(cs, [1, 0, 1, 0], d)), good = true, cov = 0; [0, 1].forEach((d) => { let s = {}; rl[d].forEach((r) => cs.forEach((c, i) => { if (c.a.every((v, j) => !r.s[j] || v === r.a[j])) { s[i] = 1; if (c.d !== d) good = false; } })); cov += Object.keys(s).length; }); check('取り出した規則に反する例は 1 つもなく、はっきり言える ' + cov + ' 件をすべて説明する', good && cov === certain(cs, [1, 1, 1, 1]) && rl[0].length > 0 && rl[1].length > 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「感性データの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（植物標本：生成りの台紙、深い苔の緑、黄土、梅紫）
const PAPER = [246, 240, 224], SHEET = [253, 250, 241], RULE = [208, 198, 172];   // 台紙・標本カード・けい線
const INK = [40, 48, 38], DIMC = [104, 106, 88];                                  // 文字・うすい文字
const MOSS = [58, 94, 62], OCHRE = [190, 128, 34], PLUM = [128, 54, 94], SLATE = [70, 108, 128], BADC = [196, 50, 40];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // 台紙と、左上の見出し・操作の説明
  background(...PAPER); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function sheetBox(x, y, w, h) {         // 標本カード（うすい影と、紙の色の四角）
  noStroke(); fill(120, 104, 70, 26); rect(x + 3, y + 4, w, h, 5); stroke(...RULE); strokeWeight(1); fill(...SHEET); rect(x, y, w, h, 5);
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c, i) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45));
}
function noteApart(used, s, x, y, col, sz, al) {   // 前に書いた名札（used）と重ならない高さまで、少しずつ下へずらして書く
  textSize(sz); let w = textWidth(s), x0 = al === RIGHT ? x - w : x, t = 0; while (t++ < 12 && used.some((q) => x0 < q[0] + q[2] + 4 && q[0] < x0 + w + 4 && Math.abs(y - q[1]) < sz + 1)) y += 4; used.push([x0, y, w]); note(s, x, y, col, sz, al);
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function signCol(t) {                   // −1〜+1 → 苔の緑（−）・紙の色（0）・梅紫（+）
  t = clampv(t, -1, 1); return t < 0 ? mixCol(SHEET, [44, 92, 66], -t) : mixCol(SHEET, [134, 44, 92], t);
}
function cellText(t) { return Math.abs(t) > 0.55 ? SHEET : INK; }                // こい升目の上は白い文字
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function arrowTo(x1, y1, x2, y2, hs) {   // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 1)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L, c = drawingContext; hs = Math.min(hs || 9, L);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  c.save(); c.setLineDash([]); c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); c.closePath(); c.fill(); c.restore();
}
function heatGrid(x, y, cw, ch, nr, nc, colAt) {   // 色の表：colAt(行, 列) が [r, g, b] を返す（速く描くために drawingContext を直接使う）
  let c = drawingContext; c.save(); for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { let q = colAt(i, j); if (!q) continue; c.fillStyle = 'rgb(' + Math.round(q[0]) + ',' + Math.round(q[1]) + ',' + Math.round(q[2]) + ')'; c.fillRect(x + j * cw, y + i * ch, cw - 1, ch - 1); } c.restore();
}
function quadCell(ax, ay, bx, by, dx, dy, ex, ey, q) { let c = drawingContext; c.fillStyle = 'rgb(' + Math.round(q[0]) + ',' + Math.round(q[1]) + ',' + Math.round(q[2]) + ')'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(dx, dy); c.lineTo(ex, ey); c.closePath(); c.fill(); }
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
// ---- 合成の評価データ：12 個のカップ × 10 組のことば × 30 人（この教材で決めた模型。人についての事実ではない）
const FORMN = ['丸い', 'まっすぐ', '角ばった'], COLN = ['淡い', '深い'], MATN = ['土もの', 'ガラス'];
const WORDS = ['あたたかい', 'やわらかい', '親しみやすい', '素朴な', '落ち着いた', 'はなやかな', '個性的な', '動きのある', '軽やかな', '新しい'];
const ANTIS = ['つめたい', 'かたい', 'よそよそしい', '手のこんだ', '落ち着かない', '地味な', 'ふつうの', '静かな', '重々しい', '古風な'];
const LOADT = [[0.85, 0.05], [0.78, -0.05], [0.72, 0.15], [0.66, -0.2], [0.58, -0.45], [0.1, 0.84], [-0.1, 0.74], [0.05, 0.78], [0.35, 0.55], [-0.3, 0.62]];   // ★ 植えた答え：軸 1「温かみ」と軸 2「はなやかさ」への負荷量
function cupOf(o) { return { form: Math.floor(o / 4), colr: Math.floor(o / 2) % 2, mat: o % 2 }; }   // カップの番号 0〜11 → 形・色・素材
function cupName(o) { let c = cupOf(o); return ['丸', '直', '角'][c.form] + '・' + ['淡', '深'][c.colr] + '・' + ['土', '硝'][c.mat]; }
function cupTruth() {                  // 植えた答え：12 個のカップの [温かみ, はなやかさ]。それぞれ平均 0・分散 1、たがいに無相関
  let f = [], s1 = Math.sqrt(2 / 3 + 0.64), s2 = Math.sqrt(0.5 + 1);
  for (let o = 0; o < 12; o++) { let c = cupOf(o); f.push([([1, 0, -1][c.form] + 0.8 * [1, -1][c.mat]) / s1, ([0.5, -1, 0.5][c.form] + [-1, 1][c.colr]) / s2]); }
  return f;
}
function makePanel(seed, nR) {         // x[人][カップ][ことば]：平均 0・分散 1 の連続の目もり
  rngPush(seed); let F = cupTruth(), x = [], h = Math.SQRT1_2;
  for (let r = 0; r < nR; r++) {
    let one = [];
    for (let o = 0; o < 12; o++) {     // 共通の軸 = カップの印象（半分）+ その人がそのカップに感じたずれ（半分）
      let f = [h * F[o][0] + h * randn(), h * F[o][1] + h * randn()];
      one.push(LOADT.map((l) => l[0] * f[0] + l[1] * f[1] + Math.sqrt(1 - l[0] * l[0] - l[1] * l[1]) * randn()));   // 共通の分 + そのことばだけの分
    }
    x.push(one);
  }
  rngPop(); return x;
}
function panelRows(x) { let rows = []; for (let r of x) for (let o of r) rows.push(o); return rows; }   // 人 × カップの 1 件ずつを縦に積む
// ---- カップの絵（形 0 丸い・1 まっすぐ・2 角ばった、色 0 淡い・1 深い、素材 0 土もの・1 ガラス）。s は高さ [px]
const CUPC = [[219, 178, 104], [122, 52, 90]];
function drawCup(o, x, y, s, al) { let c = cupOf(o); drawCupF(c.form, c.colr, c.mat, x, y, s, al); }
function drawCupF(form, colr, mat, x, y, s, al) {
  let c = drawingContext, b = CUPC[colr], tw = [0.44, 0.33, 0.45][form], bw = [0.2, 0.31, 0.27][form], top = -0.36, bot = 0.42, rh = form === 2 ? 0.07 : 0.085, css = (q, a) => 'rgba(' + q.map((v) => Math.round(clampv(v, 0, 255))).join(',') + ',' + a + ')';
  let lite = mixCol(b, [255, 250, 235], 0.42), dark = mixCol(b, [30, 22, 26], 0.38);
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = al === undefined ? 1 : al; c.setLineDash([]); c.lineJoin = 'round';
  c.fillStyle = 'rgba(80,66,40,0.16)'; c.beginPath(); c.ellipse(0.04, bot + 0.02, bw + 0.14, 0.05, 0, 0, 7); c.fill();
  if (form < 2) { c.lineWidth = form === 0 ? 0.075 : 0.045; c.strokeStyle = css(mat ? mixCol(b, [255, 255, 255], 0.35) : mixCol(b, dark, 0.35), mat ? 0.75 : 1); c.beginPath(); if (form === 0) c.ellipse(0.42, -0.08, 0.15, 0.17, 0.2, -1.9, 2.2); else { c.moveTo(tw - 0.01, -0.22); c.lineTo(tw + 0.17, -0.18); c.lineTo(tw + 0.13, 0.18); c.lineTo(tw - 0.02, 0.2); } c.stroke(); }
  let body = () => { c.beginPath(); c.moveTo(-tw, top); if (form === 0) { c.bezierCurveTo(-tw - 0.02, 0.12, -bw - 0.13, bot - 0.02, -bw, bot); c.lineTo(bw, bot); c.bezierCurveTo(bw + 0.13, bot - 0.02, tw + 0.02, 0.12, tw, top); } else { c.lineTo(-bw, bot); if (form === 1) c.quadraticCurveTo(0, bot + 0.05, bw, bot); else { c.lineTo(-bw * 0.45, bot + 0.035); c.lineTo(bw * 0.45, bot + 0.035); c.lineTo(bw, bot); } c.lineTo(tw, top); } c.closePath(); };
  let g = c.createLinearGradient(-tw, 0, tw, 0);
  if (mat === 0) { g.addColorStop(0, css(mixCol(b, dark, 0.35), 1)); g.addColorStop(0.3, css(lite, 1)); g.addColorStop(0.62, css(b, 1)); g.addColorStop(1, css(dark, 1)); }
  else { g.addColorStop(0, css(b, 0.75)); g.addColorStop(0.16, css(b, 0.36)); g.addColorStop(0.75, css(b, 0.42)); g.addColorStop(1, css(b, 0.85)); }
  body(); c.fillStyle = g; c.fill();
  c.save(); body(); c.clip();
  if (form === 2) { c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.moveTo(-tw, top); c.lineTo(-tw * 0.45, top); c.lineTo(-bw * 0.45, 0.5); c.lineTo(-bw, 0.5); c.fill(); c.fillStyle = 'rgba(30,15,25,0.2)'; c.beginPath(); c.moveTo(tw, top); c.lineTo(tw * 0.45, top); c.lineTo(bw * 0.45, 0.5); c.lineTo(bw, 0.5); c.fill(); }
  if (mat === 0) { c.fillStyle = css(dark, 0.5); for (let i = 0; i < 26; i++) { let u = (i * 0.618034) % 1, v = (i * 0.754877) % 1; c.fillRect(-0.44 + 0.88 * u, top + 0.06 + 0.7 * v, 0.014, 0.012); } c.fillStyle = css(mixCol(lite, [255, 255, 255], 0.3), 0.55); c.fillRect(-0.5, top, 1, 0.11); }
  else { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(-tw * 0.72, top + 0.1); c.lineTo(-tw * 0.55, top + 0.1); c.lineTo(-bw * 0.62, bot - 0.1); c.lineTo(-bw * 0.8, bot - 0.1); c.fill(); }
  c.restore();
  c.beginPath(); if (form === 2) { c.moveTo(-tw, top); c.lineTo(-tw * 0.45, top - rh); c.lineTo(tw * 0.45, top - rh); c.lineTo(tw, top); c.lineTo(tw * 0.45, top + rh); c.lineTo(-tw * 0.45, top + rh); c.closePath(); } else c.ellipse(0, top, tw, rh, 0, 0, 7);
  c.fillStyle = mat ? css(mixCol(b, [255, 255, 255], 0.6), 0.55) : css(mixCol(b, [20, 14, 16], 0.55), 1); c.fill(); c.lineWidth = 0.022; c.strokeStyle = css(mat ? mixCol(b, [255, 255, 255], 0.25) : lite, 1); c.stroke();
  c.restore();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? MOSS : BADC, 14, RIGHT); }
