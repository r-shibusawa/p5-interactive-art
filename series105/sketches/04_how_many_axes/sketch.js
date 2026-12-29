// ============================================
// 04 軸はいくつ ─ 相関の表の固有値は、大きい順に並べると必ず下り坂になる。でたらめなデータでも、1 番目は 1 より大きく出る。
// 平行分析：同じ人数・同じことばの数の「でたらめなデータ」をたくさん作り、その固有値の上から 5 % の線と、順番ごとにくらべる。上まわっている間だけを軸と数える。
// 「1 より大きい固有値を数える」だけだと、でたらめなデータにも軸がいくつも見つかってしまう。固有値と主成分分析はシリーズ60。
// ↑↓ 植えた軸の数（0〜4）　← → 評価の件数　スペース 新しいデータ　A 自動　R 最初から　S 画像を保存
// ============================================

const PW4 = 12, NULLS = 60;                // ことばの数、でたらめなデータを作る回数
const LEVEL4 = 0.95;                       // ★ くらべる線：でたらめの固有値の 95 % がこれより下
let kTrue = 2, nObs = 240, seed4 = 4, real4 = null, null4 = [], clock4 = 0, autoOn = true;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart4(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart4() { kTrue = 2; nObs = 240; seed4 = 4; autoOn = true; begin4(); }
function begin4() { clock4 = 0; null4 = []; rngPush(1000 * kTrue + seed4); let R = corrMatrix(genData(kTrue, nObs)); rngPop(); rngPush(1000 * kTrue + seed4 + 500000); let Q = corrMatrix(genData(0, nObs)); rngPop(); real4 = { R, Q, ev: eigSym(R).vals }; }
function genData(k, n) {                   // k 本の軸をもつ合成の評価 n 件（ことば i は軸 i mod k だけにつながる）
  let lo = []; for (let i = 0; i < PW4; i++) lo.push(k ? [0.8, 0.7, 0.75, 0.65][Math.floor(i / k) % 4] : 0);
  let rows = []; for (let r = 0; r < n; r++) { let f = []; for (let c = 0; c < Math.max(1, k); c++) f.push(randn()); rows.push(lo.map((l, i) => l * f[k ? i % k : 0] + Math.sqrt(1 - l * l) * randn())); } return rows;
}
function nullEig(n, s) { rngPush(s); let v = eigSym(corrMatrix(genData(0, n))).vals; rngPop(); return v; }
function lineAt(list, i) { let a = list.map((v) => v[i]).sort((p, q) => p - q); return a[Math.min(a.length - 1, Math.ceil(LEVEL4 * a.length) - 1)]; }
function countAxes(ev, list) { let c = 0; while (c < ev.length && ev[c] > lineAt(list, c)) c++; return c; }
function countBig(ev) { return ev.filter((v) => v > 1).length; }

function draw() {
  hudTitle('軸はいくつ：でたらめなデータの固有値とくらべる（平行分析）', '↑↓ 植えた軸の数（' + kTrue + '）　← → 評価の件数（' + nObs + '）　スペース 新しいデータ　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock4 += secStep(); if (null4.length < NULLS && clock4 > 1 + null4.length * 0.06) null4.push(nullEig(nObs, 7000 + seed4 * 97 + null4.length));
  if (autoOn && clock4 > 10) { kTrue = (kTrue + 1) % 5; seed4++; begin4(); }
  let s = Math.min(250, (height - 260) / 2), u = easeIO(clock4 / 0.8);
  [['植えた軸が ' + kTrue + ' 本あるデータの相関', real4.R], ['でたらめなデータの相関', real4.Q]].forEach(([t, M], k) => { let y = 140 + k * (s + 62), c = s / PW4; note(t, 40, y - 12, k ? DIMC : INK, 15); sheetBox(40, y, s + 1, s + 1); heatGrid(41, y + 1, c, c, PW4, PW4, (i, j) => signCol(M[i][j] * u)); });
  let top = Math.max(4.2, Math.ceil(real4.ev[0] + 0.4)), g = { x: s + 110, y: 140, w: width - s - 460, h: height - 270, x0: 0.4, x1: PW4 + 0.6, y0: 0, y1: top }; plotAxes(g, '固有値を大きい順に並べる', '順番', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [0, 1, 2, 3, 4].filter((v) => v <= top));
  stroke(...DIMC); strokeWeight(1.2); dashed(true); line(g.x, gY(g, 1), g.x + g.w, gY(g, 1)); dashed(false); note('1 の線', g.x + g.w - 6, gY(g, 1) - 6, DIMC, 12, RIGHT);
  null4.forEach((v, k) => { stroke(...SLATE, k === null4.length - 1 ? 220 : 34); strokeWeight(1.3); polyline(v.map((q, i) => [gX(g, i + 1), gY(g, q)])); });
  let ready = null4.length >= 20, n = ready ? countAxes(real4.ev, null4) : 0;
  if (ready) { stroke(...OCHRE); strokeWeight(3); polyline(real4.ev.map((q, i) => [gX(g, i + 1), gY(g, lineAt(null4, i))])); noStroke(); if (n) { fill(...PLUM, 26); rect(g.x + 1, g.y + 1, gX(g, n + 0.5) - g.x, g.h - 2); } }
  stroke(...PLUM); strokeWeight(2.5); polyline(real4.ev.map((q, i) => [gX(g, i + 1), gY(g, q)])); real4.ev.forEach((q, i) => { let up = ready && i < n; stroke(...PLUM); strokeWeight(2); fill(...(up ? PLUM : SHEET)); ellipse(gX(g, i + 1), gY(g, q), 14, 14); });
  let x = width - 310, kb = countBig(real4.ev); note('━ このデータ', x, 158, PLUM, 14); note('━ でたらめ（' + null4.length + ' / ' + NULLS + ' 回）', x, 182, SLATE, 14); note('━ でたらめの上から 5 % の線', x, 206, OCHRE, 14);
  let rows = [['植えた軸の数', kTrue, INK], ['平行分析の答え', ready ? n : '…', !ready ? DIMC : n === kTrue ? MOSS : BADC], ['「1 より大きい」を数えると', kb, kb === kTrue ? MOSS : BADC]]; rows.forEach(([a, b, c], k) => { let y = 236 + k * 84; sheetBox(x, y, 270, 70); note(a, x + 16, y + 28, INK, 14); note(String(b), x + 250, y + 48, c, 34, RIGHT); });
  para(kTrue === 0 ? 'でたらめなデータでも、1 をこえる固有値がいくつも出る。それだけを見ると、ありもしない軸に名前を付けてしまう' : '軸が 1 本ふえるごとに、オレンジの線をこえる固有値も 1 つふえる', x, 512, 270); para('それでも「正しい数」の保証ではない。軸の意味が読めるか、別のデータでも出るかも合わせて考える', x, 594, 270);
  footNote('合成の評価データ（' + PW4 + ' 語）。でたらめのほうも種つきの乱数。5 % の線なので、でたらめを 1 本と数えてしまうことも 20 回に 1 回ほどある'); drawSelfTest();
}
function keyPressed() {
  let old = [kTrue, nObs, seed4].join();
  if (key === UP_ARROW) kTrue = Math.min(4, kTrue + 1); if (key === DOWN_ARROW) kTrue = Math.max(0, kTrue - 1);
  if (key === RIGHT_ARROW) nObs = Math.min(480, nObs * 2); if (key === LEFT_ARROW) nObs = Math.max(30, nObs / 2);
  if (key === ' ') seed4++;
  if (old !== [kTrue, nObs, seed4].join()) { autoOn = false; begin4(); }
  if (key === 'a' || key === 'A') autoOn = !autoOn;
  if (key === 'r' || key === 'R') restart4();
  if (key === 's' || key === 'S') saveCanvas('how_many_axes', 'png');
  return false;
}

// やってみよう
// 1. ↓ で植えた軸を 0 にしよう。「1 より大きい」を数えると、いくつと答える？
// 2. ← で件数を 30 に減らすと、青い線（でたらめ）は平らに近づく？ それとも急になる？
// 3. 植えた軸 4・件数 30 でスペースをくり返し押そう。答えはいつも当たる？
// 4. ★ LEVEL4 を 0.5（でたらめの中央値）にすると、でたらめなデータに軸が見つかる回数はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let nul = []; for (let b = 0; b < 40; b++) nul.push(nullEig(240, 9000 + b));
  let got = [0, 1, 2, 3, 4].map((k) => { rngPush(4100 + k); let v = eigSym(corrMatrix(genData(k, 240))).vals; rngPop(); return v; }), ans = got.map((v) => countAxes(v, nul));
  check('平行分析の答えは、植えた軸の数 0・1・2・3・4 と同じ（' + ans.join('・') + '）', ans.every((v, k) => v === k));
  check('固有値の合計は、ことばの数 12（どのデータでも）', got.concat(nul).every((v) => near(sumOf(v), PW4, 1e-8)));
  check('でたらめなデータでも、いちばん大きい固有値は必ず 1 より大きい', nul.every((v) => v[0] > 1.05 && v[PW4 - 1] < 0.95));
  check('「1 より大きい」を数えると、軸のないデータに 3 本以上見つけてしまう（' + countBig(got[0]) + ' 本）', countBig(got[0]) >= 3 && ans[0] === 0);
  let few = []; for (let b = 0; b < 20; b++) few.push(nullEig(60, 9500 + b)); check('件数が少ないほど、でたらめの 1 番目の固有値は大きい（60 件 ' + fmtN(meanOf(few.map((v) => v[0])), 2) + ' > 240 件 ' + fmtN(meanOf(nul.map((v) => v[0])), 2) + '）', meanOf(few.map((v) => v[0])) > meanOf(nul.map((v) => v[0])) + 0.15);
  check('くらべる線は順番とともに下がる', got[0].every((v, i) => i === 0 || lineAt(nul, i) < lineAt(nul, i - 1)));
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
