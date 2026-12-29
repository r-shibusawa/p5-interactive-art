// ============================================
// 01 ことばの相関 ─ 10 組のことばが、どれとどれがいっしょに動くか。相関係数（−1〜+1）を色の表にする。
// ばらばらの順のままではただの模様。|相関| の大きいものどうしを順につないで（平均連結法の樹形図）並べ替えると、似たことばのかたまりが対角線の上に見えてくる。
// ことばの左右（あたたかい ↔ つめたい）をどちらにするかは作り手が決めただけ。F でひっくり返すと、色（符号）は変わるが、つながりの強さは変わらない。
// スペース 並べ替える／ばらす　F いくつかの左右をひっくり返す　マウス 2 つのことばをえらぶ　↑↓ 人数　A 自動　R 最初から　S 画像を保存
// ============================================

const SEED1 = 105;                         // ★ データの種
let nR1 = 30, rows1 = null, flip1 = null, orderA = null, orderB = null, sorted1 = false, pos1 = null, tree1 = null, corr1 = null, clock1 = 0, autoOn = true;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart1(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart1() { nR1 = 30; flip1 = new Array(10).fill(1); sorted1 = false; autoOn = true; clock1 = 0; rngPush(8); orderA = shuffled(10); rngPop(); analyse1(); pos1 = new Array(10).fill(0); orderA.forEach((w, k) => (pos1[w] = k)); }
function analyse1() { rows1 = panelRows(makePanel(SEED1, nR1)).map((r) => r.map((v, j) => v * flip1[j])); corr1 = corrMatrix(rows1); tree1 = linkTree(corr1); orderB = tree1.leaves; }
function linkTree(R) {                     // 平均連結法：グループどうしの |相関| の平均がいちばん大きい 2 つを、順につなぐ
  let g = R.map((r, i) => ({ leaves: [i], at: 1, kids: null }));
  while (g.length > 1) {
    let b = [0, 1], bv = -1;
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { let s = 0; for (let p of g[i].leaves) for (let q of g[j].leaves) s += Math.abs(R[p][q]); s /= g[i].leaves.length * g[j].leaves.length; if (s > bv) { bv = s; b = [i, j]; } }
    let [i, j] = b, m = { leaves: g[i].leaves.concat(g[j].leaves), at: bv, kids: [g[i], g[j]] }; g.splice(j, 1); g[i] = m;
  }
  return g[0];
}
function wordName(j) { return flip1 && flip1[j] < 0 ? ANTIS[j] : WORDS[j]; }

function draw() {
  hudTitle('ことばの相関：並べ替えると、似たことばのかたまりが見える', 'スペース 並べ替える／ばらす　F 左右をひっくり返す　マウス 2 つのことばをえらぶ　↑↓ 人数（' + nR1 + ' 人 × 12 個 = ' + rows1.length + ' 件）　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock1 += secStep(); if (autoOn && clock1 > 7) { clock1 = 0; sorted1 = !sorted1; }
  let od = sorted1 ? orderB : orderA, k = 1 - Math.exp(-secStep() * 3.2); od.forEach((w, i) => (pos1[w] += (i - pos1[w]) * k));
  let x = 150, y = 190, s = Math.min(520, height - 270), c = s / 10, hv = inBox(x, y, s, s), a = 5, b = 6;
  if (hv) { let i = Math.floor((mouseY - y) / c), j = Math.floor((mouseX - x) / c), near1 = (q) => { let m = 0; for (let w = 1; w < 10; w++) if (Math.abs(pos1[w] - q) < Math.abs(pos1[m] - q)) m = w; return m; }; a = near1(i); b = near1(j); }
  sheetBox(x - 2, y - 2, s + 3, s + 3); let ctx = drawingContext; ctx.save();
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { let q = signCol(corr1[i][j]); ctx.fillStyle = 'rgb(' + q.map((v) => Math.round(v)).join(',') + ')'; ctx.fillRect(x + pos1[j] * c, y + pos1[i] * c, c - 1.5, c - 1.5); } ctx.restore();
  let still = Math.max(...od.map((w, i) => Math.abs(pos1[w] - i))) < 0.12;   // 動いている間は数字をかくす
  if (still) for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if (i !== j) note(fmtN(corr1[i][j], 1), x + (pos1[j] + 0.5) * c, y + (pos1[i] + 0.5) * c + 4, cellText(corr1[i][j]), 12, CENTER);
  for (let i = 0; i < 10; i++) { note(wordName(i), x - 10, y + (pos1[i] + 0.5) * c + 5, i === a || i === b ? BADC : flip1[i] < 0 ? SLATE : INK, 14, RIGHT); push(); translate(x + (pos1[i] + 0.62) * c, y - 10); rotate(-0.75); note(wordName(i), 0, 0, i === a || i === b ? BADC : flip1[i] < 0 ? SLATE : INK, 13); pop(); }
  noFill(); stroke(...INK); strokeWeight(2.4); rect(x + pos1[b] * c - 1, y + pos1[a] * c - 1, c + 1, c + 1);
  if (sorted1) { let n1 = tree1.kids[0].leaves.length, al = clampv((clock1 - 1.5) * 1.5, 0, 1); if (!autoOn) al = 1; stroke(...OCHRE, 255 * al); strokeWeight(4); rect(x - 1, y - 1, n1 * c, n1 * c, 4); rect(x + n1 * c, y + n1 * c, (10 - n1) * c, (10 - n1) * c, 4); drawTree(x + s + 14, y, c, 150, al); }
  drawPair1(Math.max(890, x + s + 190), 190, a, b); footNote('合成の評価データ：ことば 10 組は、後ろにある 2 本の軸から作ってある。軸の数や名前を取り出すのは 02〜04'); drawSelfTest();
}
function drawTree(x, y, c, w, al) {        // 樹形図：右へ行くほど |相関| が小さい所でつながる
  stroke(...MOSS, 255 * al); strokeWeight(2); noFill(); let at = (v) => x + (1 - v) * w;
  let go = (g) => { if (!g.kids) return [at(1), y + (pos1[g.leaves[0]] + 0.5) * c]; let p = go(g.kids[0]), q = go(g.kids[1]), gx = at(g.at); line(p[0], p[1], gx, p[1]); line(q[0], q[1], gx, q[1]); line(gx, p[1], gx, q[1]); return [gx, (p[1] + q[1]) / 2]; }; go(tree1);
  note('|相関| 1', x, y + 10 * c + 18, [...DIMC, 255 * al], 12); note('0', x + w, y + 10 * c + 18, [...DIMC, 255 * al], 12, RIGHT);
}
function drawPair1(x, y, a, b) {           // えらんだ 2 つのことばの散布図
  let s = Math.min(320, width - x - 40), g = { x, y, w: s, h: s, x0: -4.2, x1: 4.2, y0: -4.2, y1: 4.2 };
  plotAxes(g, wordName(a) + '（たて） と ' + wordName(b) + '（よこ）', '→ ' + wordName(b), [-2, 0, 2], [-2, 0, 2]); noStroke(); fill(...PLUM, 90); let st = Math.max(1, Math.ceil(rows1.length / 720));
  for (let i = 0; i < rows1.length; i += st) ellipse(gX(g, rows1[i][b]), gY(g, rows1[i][a]), 6, 6);
  let r = corr1[a][b]; stroke(...INK); strokeWeight(2); line(gX(g, -3), gY(g, -3 * r), gX(g, 3), gY(g, 3 * r));
  note('相関係数 r = ' + fmtN(r, 2), x, y + s + 66, r < 0 ? MOSS : PLUM, 22); para(a === b ? '同じことばどうしは、いつも 1' : Math.abs(r) > 0.45 ? '強くつながっている。片方だけ聞いても、もう片方がだいたいわかる' : Math.abs(r) > 0.2 ? 'ゆるくつながっている' : 'ほとんど別々に動く', x, y + s + 92, s + 10, DIMC, 13);
  para('相関は「直線的に、いっしょに動く度合い」。意味が同じという証明ではない', x, y + s + 138, s + 10, DIMC, 13);
}
function keyPressed() {
  if (key === ' ') { sorted1 = !sorted1; autoOn = false; clock1 = 0; }
  if (key === 'f' || key === 'F') { flip1 = flip1.map((v, i) => ([1, 4, 5, 8].includes(i) ? -v : v)); analyse1(); }
  if (key === UP_ARROW) { nR1 = Math.min(120, nR1 * 2); analyse1(); } if (key === DOWN_ARROW) { nR1 = Math.max(4, Math.round(nR1 / 2)); analyse1(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock1 = 0; }
  if (key === 'r' || key === 'R') restart1();
  if (key === 's' || key === 'S') saveCanvas('adjective_correlation', 'png');
  return false;
}

// やってみよう
// 1. ばらばらの表をしばらく見て、かたまりを予想してから、スペースで並べ替えよう
// 2. F で左右をひっくり返すと、どの升目の色が入れかわる？ 数の大きさ（絶対値）は変わる？
// 3. 「落ち着いた」は 2 つのかたまりの両方とつながっている。どちらとは + で、どちらとは − ？
// 4. ↓ で 4 人まで減らすと、かたまりは同じように見える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let rows = panelRows(makePanel(SEED1, 30)), R = corrMatrix(rows), t = linkTree(R), e = eigSym(R), sortNum = (M) => [].concat(...M).sort((a, b) => a - b), od = t.leaves, S = od.map((i) => od.map((j) => R[i][j]));
  check('相関の表は対称、対角は 1、どれも −1〜+1', R.every((r, i) => r[i] === 1 && r.every((v, j) => v === R[j][i] && Math.abs(v) <= 1)));
  check('固有値はどれも 0 以上（−1e-9 まで許す）、合計はことばの数 10', e.vals.every((v) => v >= -1e-9) && near(sumOf(e.vals), 10, 1e-9));
  check('並べ替えても、入っている数の集まりは同じ（場所が変わるだけ）', sortNum(S).every((v, i) => v === sortNum(R)[i]) && od.slice().sort((a, b) => a - b).every((v, i) => v === i) && S.some((r, i) => r.some((v, j) => v !== R[i][j])));
  let big = (k) => (k < 5 ? 0 : 1), two = t.kids.map((g) => g.leaves.map(big)); check('最後に残る 2 つのかたまりは、植えた 2 組（0〜4 番と 5〜9 番）と同じ', two.every((g) => g.length === 5 && g.every((v) => v === g[0])) && two[0][0] !== two[1][0]);
  let win = [], out = []; for (let i = 0; i < 10; i++) for (let j = 0; j < i; j++) (big(i) === big(j) ? win : out).push(Math.abs(R[i][j])); check('かたまりの中の |相関| の平均 ' + fmtN(meanOf(win), 2) + ' は、外の ' + fmtN(meanOf(out), 2) + ' の 2 倍より大きい', meanOf(win) > 2 * meanOf(out));
  let fl = [1, -1, 1, 1, -1, -1, 1, 1, -1, 1], Q = corrMatrix(rows.map((r) => r.map((v, j) => v * fl[j]))); check('左右をひっくり返すと符号だけが変わる：r → ±r（1e-12 以内）', Q.every((r, i) => r.every((v, j) => near(v, R[i][j] * fl[i] * fl[j], 1e-12))) && linkTree(Q).leaves.join() === od.join());
  let ad = 0; for (let i = 1; i < 10; i++) ad += Math.abs(S[i][i - 1]); let ad0 = 0; for (let i = 1; i < 10; i++) ad0 += Math.abs(R[(i * 3) % 10][((i - 1) * 3) % 10]); check('並べ替えると、となりどうしの |相関| の合計がふえる（' + fmtN(ad0, 1) + ' → ' + fmtN(ad, 1) + '）', ad > ad0 + 0.5);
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
// ---- 統計の小さな道具
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function corrMatrix(rows) {            // rows[i][j]（i = 評価 1 件、j = ことば）→ ことばどうしの相関の表
  let n = rows.length, p = rows[0].length, m = new Array(p).fill(0), s = new Array(p).fill(0), R = [];
  for (let r of rows) for (let j = 0; j < p; j++) m[j] += r[j] / n;
  for (let r of rows) for (let j = 0; j < p; j++) s[j] += (r[j] - m[j]) * (r[j] - m[j]);
  for (let a = 0; a < p; a++) { R.push(new Array(p).fill(0)); for (let b = 0; b <= a; b++) { let c = 0; for (let i = 0; i < n; i++) c += (rows[i][a] - m[a]) * (rows[i][b] - m[b]); R[a][b] = R[b][a] = a === b ? 1 : c / Math.sqrt(s[a] * s[b]); } }
  return R;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 線形代数の小さな道具
function eigSym(M) {                   // 対称行列の固有値と固有ベクトル（ヤコビ法）。大きい順。vecs[k] が k 番目の固有ベクトル
  let n = M.length, a = M.map((r) => r.slice()), v = M.map((r, i) => r.map((q, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0, dia = 0; for (let i = 0; i < n; i++) { dia += a[i][i] * a[i][i]; for (let j = 0; j < i; j++) off += a[i][j] * a[i][j]; }
    if (off <= 1e-26 * (dia + 1e-300)) break;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      if (a[p][q] === 0) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let ord = a.map((r, i) => i).sort((i, j) => a[j][j] - a[i][i] || i - j);
  let vecs = ord.map((j) => { let u = v.map((r) => r[j]), b = 0; for (let i = 1; i < n; i++) if (Math.abs(u[i]) > Math.abs(u[b]) + 1e-9) b = i; return u[b] < 0 ? u.map((q) => -q) : u; });   // 向きの約束：絶対値が最大の成分を + に
  return { vals: ord.map((j) => a[j][j]), vecs };
}
function solveLin(A, b) {              // 連立 1 次方程式 A x = b（ピボットつきのガウスの消去法）。解けないときは null
  let n = b.length, m = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < 1e-10) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let i = c + 1; i < n; i++) { let f = m[i][c] / m[c][c]; if (f) for (let j = c; j <= n; j++) m[i][j] -= f * m[c][j]; }
  }
  let x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let j = i + 1; j < n; j++) s -= m[i][j] * x[j]; x[i] = s / m[i][i]; }
  return x;
}
function lsFit(X, y) {                 // 最小二乗法：正規方程式 XᵀX b = Xᵀy。返すのは { b 係数, pred 予測, res 残差, sse 残差の 2 乗和 }
  let p = X[0].length, A = [], c = new Array(p).fill(0);
  for (let i = 0; i < p; i++) A.push(new Array(p).fill(0));
  for (let r = 0; r < X.length; r++) for (let i = 0; i < p; i++) { c[i] += X[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += X[r][i] * X[r][j]; }
  let b = solveLin(A, c); if (!b) return null;
  let pred = X.map((r) => { let s = 0; for (let i = 0; i < p; i++) s += r[i] * b[i]; return s; }), res = pred.map((v, i) => y[i] - v), sse = 0; for (let e of res) sse += e * e;
  return { b, pred, res, sse };
}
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // カード・題（左上）・横軸の名前（右下）・目もり
  sheetBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? MOSS : BADC, 14, RIGHT); }
