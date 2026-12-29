// ============================================
// 12 好みの地図 ─ カップを印象の地図に置き、その上に 1 人ずつの好みを重ねる。好みの形には 2 種類あると考える：
//   ベクトル模型：「はなやかなほど好き」のように、1 つの向きへ行くほど好き（矢印）。好み = a + b·x + c·y
//   理想点模型：「ちょうどこのくらい」が好きで、離れるほど好きでなくなる（丸）。好み = 最大 − k·(理想の点からの距離)²　→ x² + y² の項を 1 つ足せば解ける
// 12 個のカップの評価だけから、その人がどちらの型かを、情報量規準（BIC）で決める。
// ← → 人をえらぶ　マウス 地図の上に「新しいカップ」を置く　V 1 人／全員　A 自動　R 最初から　S 画像を保存
// ============================================

const NP = 24;                             // 評価者の数（半分がベクトル型、半分が理想点型。順番はまぜてある）
const SDP = 0.35;                          // ★ 評価の誤差
let maps = null, who12 = 0, clock12 = 0, autoOn = true, crowd = false, shade = null, shKey = '';

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { maps = makeTastes(1205, SDP); who12 = 0; clock12 = 0; autoOn = true; crowd = false; shKey = ''; }
function likeOf(t, x, y) { return t.kind ? 1.6 - 0.7 * ((x - t.c[0]) ** 2 + (y - t.c[1]) ** 2) : t.d[0] * x + t.d[1] * y; }   // 植えた好み
function makeTastes(seed, sd) {            // 合成の好み（この教材で決めた模型）
  rngPush(seed); let P = cupPlaces(), ord = shuffled(NP), ppl = [];
  for (let i = 0; i < NP; i++) { let kind = ord[i] < NP / 2 ? 0 : 1, a = 2 * Math.PI * rnd(), r = 1.2 * Math.sqrt(rnd()), g = 0.8 + 0.4 * rnd(), t = { kind, d: [g * Math.cos(a), g * Math.sin(a)], c: [r * Math.cos(a), r * Math.sin(a)] }; t.y = P.map(([x, y]) => likeOf(t, x, y) + sd * randn()); t.f = fitTaste(P, t.y); ppl.push(t); }
  rngPop(); return { P, ppl };
}
function fitTaste(P, y) {                  // 2 つの模型を当てはめ、BIC = n·ln(残差の 2 乗和/n) + 係数の数·ln n が小さいほうをえらぶ
  let n = P.length, v = lsFit(P.map(([a, b]) => [1, a, b]), y), q = lsFit(P.map(([a, b]) => [1, a, b, a * a + b * b]), y), bic = (f, k) => n * Math.log(Math.max(1e-12, f.sse / n)) + k * Math.log(n), k = q.b[3], ok = k < -1e-9;
  let kind = ok && bic(q, 4) < bic(v, 3) ? 1 : 0, b = kind ? q.b : v.b.concat([0]); return { kind, b, v: v.b, q: q.b, c: ok ? [-q.b[1] / (2 * k), -q.b[2] / (2 * k)] : null, gap: bic(v, 3) - bic(q, 4), m: meanOf(y) };
}
function guess12(f, x, y) { return f.b[0] + f.b[1] * x + f.b[2] * y + f.b[3] * (x * x + y * y); }
function fansAt(x, y) { let n = 0; for (let t of maps.ppl) if (guess12(t.f, x, y) > t.f.m + 0.5) n++; return n / NP; }   // 「自分の平均より 0.5 以上高い」と予測される人の割合

function draw() {
  hudTitle('好みの地図：向きで好む人と、ちょうどよい点がある人', '← → 人をえらぶ（' + (who12 + 1) + ' 人目 / ' + NP + '）　マウス 「新しいカップ」を置く　V 1 人／全員（' + (crowd ? '全員' : '1 人') + '）　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock12 += secStep(); if (autoOn && clock12 > 2.6) { clock12 = 0; who12++; if (who12 % 6 === 0) crowd = !crowd; who12 %= NP; }
  let H = height - 220, W = Math.min(width - 440, H * 1.25), g = { x: 60, y: 135, w: W, h: H, x0: -2.7, x1: 2.7, y0: (-2.7 * H) / W, y1: (2.7 * H) / W }, t = maps.ppl[who12]; drawShade(g, t);
  let px = gX(g, 0), py = gY(g, 0), U = W / 5.4; noFill(); stroke(...RULE); strokeWeight(1); line(g.x, py, g.x + W, py); line(px, g.y, px, g.y + H); note('→ 温かみ', g.x + W - 10, py - 8, DIMC, 13, RIGHT); note('↑ はなやかさ', px + 8, g.y + 20, DIMC, 13);
  drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(g.x, g.y, g.w, g.h); drawingContext.clip(); if (crowd) maps.ppl.forEach((q) => drawTaste(g, q, 0.55, false)); else drawTaste(g, t, 1, true); drawingContext.restore();
  maps.P.forEach(([x, y], o) => { let v = t.y[o] - t.f.m, s = crowd ? 44 : clampv(46 + 16 * v, 26, 84); drawCup(o, gX(g, x), gY(g, y), s); if (!crowd) note((v > 0 ? '+' : '') + fmtN(v, 1), gX(g, x), gY(g, y) + s * 0.5 + 12, v > 0 ? PLUM : MOSS, 13, CENTER); });
  note(crowd ? '全員の好み。こい所ほど、好きになる人の割合が多い' : (who12 + 1) + ' 人目の好み。カップの大きさと数字 = その人の評価（自分の平均との差）', g.x, g.y - 12, INK, 16); drawSide12(W + 100, 135, width - W - 140, g, t);
  footNote('合成の評価データ。好みの型・向き・理想の点は乱数で植えたもので、人の属性とは結びつけていない'); drawSelfTest();
}
function drawShade(g, t) {                 // 予測された好みの等高線ふうの色（粗い格子で計算して引きのばす。人が変わったときだけ）
  let k = [who12, crowd, g.w, g.h].join(); if (k !== shKey) { shKey = k; if (shade) shade.remove(); shade = createGraphics(135, 108); shade.pixelDensity(1); let k2 = shade.drawingContext; for (let i = 0; i < 108; i++) for (let j = 0; j < 135; j++) { let x = g.x0 + ((j + 0.5) / 135) * (g.x1 - g.x0), y = g.y1 - ((i + 0.5) / 108) * (g.y1 - g.y0), c = crowd ? mixCol(SHEET, PLUM, 0.85 * clampv((fansAt(x, y) - 0.1) / 0.6, 0, 1)) : mixCol(SHEET, signCol(Math.round(clampv((guess12(t.f, x, y) - t.f.m) / 2.4, -1, 1) * 6) / 6), 0.55); k2.fillStyle = 'rgb(' + c.map(Math.round).join(',') + ')'; k2.fillRect(j, i, 1, 1); } }
  sheetBox(g.x, g.y, g.w, g.h); image(shade, g.x, g.y, g.w, g.h);
}
function drawTaste(g, t, al, full) {
  let cx = gX(g, 0), cy = gY(g, 0), U = g.w / 5.4, f = t.f;
  if (full) { stroke(...INK); strokeWeight(1.6); dashed(true); noFill(); if (t.kind) { ellipse(gX(g, t.c[0]), gY(g, t.c[1]), 26, 26); } else { let L = Math.hypot(...t.d); line(cx, cy, cx + (t.d[0] / L) * U * 1.7, cy - (t.d[1] / L) * U * 1.7); } dashed(false); }
  if (f.kind) { let x = gX(g, f.c[0]), y = gY(g, f.c[1]); if (full) for (let r of [0.6, 1.2, 1.8]) { noFill(); stroke(...OCHRE, 150); strokeWeight(1.6); ellipse(x, y, 2 * r * U, 2 * r * U); } stroke(...SHEET); strokeWeight(1.5); fill(...OCHRE, 255 * al + 40); ellipse(x, y, full ? 18 : 13, full ? 18 : 13); } else { let L = Math.hypot(f.b[1], f.b[2]) || 1; stroke(...SLATE, 255 * al + 30); strokeWeight(full ? 5 : 2.4); arrowTo(cx, cy, cx + (f.b[1] / L) * U * 1.7, cy - (f.b[2] / L) * U * 1.7, full ? 20 : 11); }
}
function drawSide12(x, y, w, g, t) {
  let f = t.f, nI = maps.ppl.filter((q) => q.f.kind).length, hit = maps.ppl.filter((q) => q.f.kind === q.kind).length; note(crowd ? '全員では' : 'この人の好みの型', x, y, INK, 16); sheetBox(x, y + 14, w, 96); note(crowd ? '矢印型 ' + (NP - nI) + ' 人・理想点型 ' + nI + ' 人' : f.kind ? '理想点型' : 'ベクトル型（矢印）', x + 16, y + 48, f.kind || crowd ? OCHRE : SLATE, crowd ? 19 : 23);
  note(crowd ? '型を当てられた人：' + hit + ' / ' + NP : 'BIC の差 ' + fmtN(Math.abs(f.gap), 1) + '（大きいほど確か）' + (f.kind === t.kind ? ' ✓' : ' ✗ 植えた型とちがう'), x + 16, y + 82, DIMC, 13);
  let on = inBox(g.x, g.y, g.w, g.h), mx = on ? g.x0 + ((mouseX - g.x) / g.w) * (g.x1 - g.x0) : 0, my = on ? g.y1 - ((mouseY - g.y) / g.h) * (g.y1 - g.y0) : 0, ys = y + 160; if (on) { stroke(...BADC); strokeWeight(2.5); noFill(); ellipse(mouseX, mouseY, 26, 26); }
  note('新しいカップを' + (on ? 'ここに置くと' : '地図のまん中に置くと'), x, ys, INK, 15); note(fmtN(100 * fansAt(mx, my), 0) + ' %', x, ys + 44, PLUM, 36); note('の人が「好き」になりそう', x + 100, ys + 42, INK, 14); note('（自分の平均より 0.5 以上高い、と予測）', x, ys + 68, DIMC, 12);
  let b = [0, 0, -1]; for (let i = -10; i <= 10; i++) for (let j = -9; j <= 9; j++) { let v = fansAt(i * 0.24, j * 0.24); if (v > b[2]) b = [i * 0.24, j * 0.24, v]; } if (crowd) { stroke(...INK); strokeWeight(2.5); let bx = gX(g, b[0]), by = gY(g, b[1]); line(bx - 9, by, bx + 9, by); line(bx, by - 9, bx, by + 9); } note('いちばん多い場所でも ' + fmtN(100 * b[2], 0) + ' %' + (crowd ? '（＋ 印）' : ''), x, ys + 100, INK, 14);
  para('矢印型の人には「行けば行くほどよい」が、理想点型の人には「行きすぎ」がある。1 つの場所で全員を満足させることはできない', x, ys + 134, w, DIMC, 14); note('点線 = 植えた答え', x, ys + 240, INK, 13); note('● 理想の点（推定）', x, ys + 262, OCHRE, 13); note('→ 好みの向き（推定）', x, ys + 284, SLATE, 13);
}
function keyPressed() {
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { who12 = (who12 + (key === RIGHT_ARROW ? 1 : NP - 1)) % NP; autoOn = false; crowd = false; }
  if (key === 'v' || key === 'V') { crowd = !crowd; autoOn = false; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock12 = 0; }
  if (key === 'r' || key === 'R') restart12();
  if (key === 's' || key === 'S') saveCanvas('preference_map', 'png');
  return false;
}

// やってみよう
// 1. → で 1 人ずつ見て、カップの大きさだけから、矢印型か理想点型かを当ててみよう
// 2. V で全員を重ね、マウスで「いちばん多くの人が好きになりそうな場所」をさがそう
// 3. その場所を好きにならないのは、どんな好みの人たち？ その人たちのための 2 つ目のカップはどこに置く？
// 4. ★ SDP を 1.0 にすると、型の見分けはどれくらいまちがう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let Z = makeTastes(5, 0), id = Z.ppl.filter((t) => t.kind), ve = Z.ppl.filter((t) => !t.kind); check('誤差がなければ、理想の点がそのまま戻る（1e-6 以内、' + id.length + ' 人）', id.length === 12 && id.every((t) => t.f.kind === 1 && near(t.f.c[0], t.c[0], 1e-6) && near(t.f.c[1], t.c[1], 1e-6) && near(t.f.q[3], -0.7, 1e-6)));
  check('誤差がなければ、ベクトル型の向きもそのまま戻る', ve.length === 12 && ve.every((t) => near(t.f.v[1], t.d[0], 1e-9) && near(t.f.v[2], t.d[1], 1e-9) && near(t.f.q[3], 0, 1e-9)));
  let A = makeTastes(1205, SDP), hit = A.ppl.filter((t) => t.f.kind === t.kind).length; check('誤差 ' + SDP + ' でも、' + NP + ' 人中 20 人以上の型を当てる（' + hit + ' 人）', hit >= 20);
  let er = A.ppl.filter((t) => t.kind && t.f.kind).map((t) => Math.hypot(t.f.c[0] - t.c[0], t.f.c[1] - t.c[1])); check('理想の点のずれは、平均 0.35 より小さい（' + fmtN(meanOf(er), 2) + '）', er.length >= 8 && meanOf(er) < 0.35);
  let co = A.ppl.filter((t) => !t.kind).map((t) => (t.f.v[1] * t.d[0] + t.f.v[2] * t.d[1]) / Math.hypot(t.f.v[1], t.f.v[2]) / Math.hypot(...t.d)); check('矢印の向きのずれは、平均 20° より小さい', co.length === 12 && meanOf(co.map((c) => Math.acos(clampv(c, -1, 1)))) < (20 * Math.PI) / 180);
  let t = id[0], top = likeOf(t, t.c[0], t.c[1]), ok = true; for (let k = 0; k < 24; k++) for (let r of [0.2, 1]) if (likeOf(t, t.c[0] + r * Math.cos(k), t.c[1] + r * Math.sin(k)) >= top) ok = false; check('理想の点から離れると、どの向きへ行っても好みは下がる', ok);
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
// ---- 地図づくり（多次元尺度構成法）の道具
function distTable(P) { return P.map((a) => P.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))); }
function doubleCentre(D) {             // −1/2 × 2 乗した距離から、行の平均・列の平均を引き、全体の平均を足す
  let n = D.length, S = D.map((r) => r.map((v) => (-v * v) / 2)), m = S.map(meanOf), g = meanOf(m); return S.map((r, i) => r.map((v, j) => v - m[i] - m[j] + g));
}
function classicalMds(D) { let B = doubleCentre(D), e = eigSym(B); return { B, vals: e.vals, P: D.map((r, i) => [0, 1].map((c) => e.vecs[c][i] * Math.sqrt(Math.max(0, e.vals[c])))) }; }
function centred(P) { let mx = meanOf(P.map((p) => p[0])), my = meanOf(P.map((p) => p[1])); return P.map((p) => [p[0] - mx, p[1] - my]); }
function procrustes(P, T, useScale) {  // P を回転・裏返し（と拡大）で T に重ねる。{ P 重ねた点, rms ずれの大きさ ÷ T の広がり }
  let a = centred(P), t = centred(T), best = null, mx = meanOf(T.map((p) => p[0])), my = meanOf(T.map((p) => p[1])), sst = sumOf(t.map((p) => p[0] * p[0] + p[1] * p[1])), ssa = sumOf(a.map((p) => p[0] * p[0] + p[1] * p[1]));
  for (let f of [1, -1]) {
    let c = 0, s = 0; a.forEach((p, i) => { let y = f * p[1]; c += p[0] * t[i][0] + y * t[i][1]; s += p[0] * t[i][1] - y * t[i][0]; });
    let r = Math.hypot(c, s) || 1, k = useScale && ssa > 0 ? r / ssa : 1, q = a.map((p) => { let y = f * p[1]; return [(k * (c * p[0] - s * y)) / r, (k * (s * p[0] + c * y)) / r]; });
    let e = 0; q.forEach((p, i) => (e += (p[0] - t[i][0]) ** 2 + (p[1] - t[i][1]) ** 2));
    if (!best || e < best.e) best = { e, P: q.map((p) => [p[0] + mx, p[1] + my]), rms: Math.sqrt(e / sst), turn: Math.atan2(s, c), flip: f };
  }
  return best;
}
function cupPlaces() {                 // 植えた地図：12 個のカップの本当の場所 [温かみ, はなやかさ]（少しだけ不規則にずらす）
  rngPush(77); let P = cupTruth().map((f) => [f[0] + 0.6 * (rnd() - 0.5), f[1] + 0.9 * (rnd() - 0.5)]); rngPop(); return centred(P);
}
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
