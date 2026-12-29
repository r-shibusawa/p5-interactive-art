// ============================================
// 03 軸を回す ─ 因子分析が決めるのは「平面」まで。その中で軸をどちらに向けるかは、データだけでは決まらない。
// 軸を回すと負荷量（各ことばの目もり）は変わるが、作り直した相関 ΛΛᵀ と共通性はまったく変わらない。だから「正しい向き」はなく、読みやすい向きをえらぶ。
// バリマックス回転：各軸で「負荷量の 2 乗」のばらつきを最大にする（大きいものはより大きく、小さいものは 0 に近く）。山は 90° ごとに 1 つ。
// ← → 軸を回す（ドラッグでも）　V バリマックスまで回す　U 回す前（主軸）へ　N 軸の名前　A 自動　R 最初から　S 画像を保存
// ============================================

const SPIN3 = 0.35;                        // ★ 自動で回す速さ [ラジアン/秒]
let base3 = null, th3 = 0, goal3 = null, best3 = 0, named3 = true, clock3 = 0, autoOn = true, grab3 = null, lay3 = [], heads3 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart3(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart3() { base3 = pafFit(corrMatrix(panelRows(makePanel(105, 30))), 2, 150).L; best3 = varimaxAngle(base3); th3 = 0; goal3 = null; named3 = true; clock3 = 0; autoOn = true; grab3 = null; }
function lawful(th) { return ((th % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; }        // −180°〜+180° に直す
function toBest(th) { return best3 + (Math.PI / 2) * Math.round((th - best3) / (Math.PI / 2)); }     // いまの向きからいちばん近い山

function draw() {
  hudTitle('軸を回す：読みやすくなるが、説明できることは変わらない', '← → 軸を回す（図の上をドラッグでも）　V バリマックスまで回す　U 回す前（主軸）　N 軸の名前 ' + (named3 ? '入' : '切') + '　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock3 += secStep();
  if (autoOn) { let t = clock3 % 14; if (t < 5) th3 = lawful(th3 + SPIN3 * secStep()); else th3 += (toBest(th3) - th3) * (1 - Math.exp(-secStep() * 2)); }
  else if (goal3 !== null) { th3 += (goal3 - th3) * (1 - Math.exp(-secStep() * 4)); if (Math.abs(goal3 - th3) < 1e-4) { th3 = goal3; goal3 = null; } }
  let L = rotateL(base3, th3), s = Math.min(540, height - 200); drawPlane3(40, 120, s, L); drawLoads3(s + 160, 150, 330, height - 420, L); drawCrit3(s + 100, height - 185, width - s - 140, 110); drawSame3(s + 545, 150, width - s - 585, L);
  footNote('合成の評価データ。軸に「本当の名前」はない。名前は、軸の近くに来たことばを見て、人が付ける'); drawSelfTest();
}
function drawPlane3(x, y, s, L) {          // 負荷量の平面。ことばは動かず、軸のほうが回る
  sheetBox(x, y, s, s); let cx = x + s / 2, cy = y + s / 2, k = s * 0.41, c = Math.cos(th3), sn = Math.sin(th3); noFill(); stroke(...RULE); strokeWeight(1); ellipse(cx, cy, 2 * k, 2 * k); ellipse(cx, cy, k, k);
  let ax = [[c, sn, MOSS], [-sn, c, OCHRE]];
  let heads = []; ax.forEach(([u, v, col], q) => { stroke(...col); strokeWeight(3); arrowTo(cx - u * k, cy + v * k, cx + u * k, cy - v * k, 16); heads.push([named3 ? axisName(L, q) : '軸 ' + (q + 1), u, v, col]); });
  base3.forEach(([a, b], i) => { let px = cx + a * k, py = cy - b * k; ax.forEach(([u, v, col], q) => { let t = a * u + b * v; stroke(...col, 90); strokeWeight(1.2); dashed(true); line(px, py, cx + u * t * k, cy - v * t * k); dashed(false); }); stroke(...SHEET); strokeWeight(1.5); fill(...PLUM); ellipse(px, py, 13, 13); });
  let its = base3.map(([a, b], i) => ({ s: WORDS[i], x: cx + a * k, y: cy - b * k, sz: 14, col: INK })), far = (r) => Math.max(0, ...[0, 1, 2, 3].map((q) => Math.hypot(r[0] + (q % 2) * r[2] - cx, r[1] + (q > 1 ? r[3] : 0) - cy) - k + 4));
  lay3 = placeLabels(its, its.map((t) => [t.x - 7, t.y - 7, 14, 14]), far); drawLabels(its, lay3, SHEET);   // ことばの名札は円の内側、軸の名前は円の外側
  heads3 = heads.map(([nm, u, v, col]) => { textSize(16); let w = textWidth(nm), h = 18, hx = s / 2 - 6 - w / 2, mx = clampv(u * (k + 10 + w / 2), -hx, hx), ix = Math.max(0, Math.abs(mx) - w / 2), iy = Math.sqrt(Math.max(0, (k + 5) ** 2 - ix * ix)), my = (v >= 0 ? -1 : 1) * Math.max(iy + h / 2, Math.min(Math.abs(v) * (k + 14), s / 2 - 28)); note(nm, cx + mx, cy + my + 6, col, 16, CENTER); return [cx + mx - w / 2, cy + my - h / 2, w, h]; });
  note('点線 = それぞれの軸に下ろした目もり（負荷量）', x + 12, y + s - 6, DIMC, 13);
}
function axisName(L, q) { let b = 0; for (let i = 1; i < 10; i++) if (Math.abs(L[i][q]) > Math.abs(L[b][q])) b = i; return '「' + (L[b][q] > 0 ? WORDS[b] : ANTIS[b]) + '」の軸？'; }
function drawLoads3(x, y, w, h, L) {
  let st = h / 10, hw = w / 2 - 14; note('負荷量の表', x - 60, y - 34, INK, 15); note('軸 1', x + 40 + hw / 2, y - 12, MOSS, 14, CENTER); note('軸 2', x + 68 + hw * 1.5, y - 12, OCHRE, 14, CENTER);
  for (let i = 0; i < 10; i++) { let py = y + i * st; note(WORDS[i], x + 34, py + st * 0.65, INK, 14, RIGHT); [MOSS, OCHRE].forEach((col, q) => { let v = L[i][q], mx = x + 40 + q * (hw + 28) + hw / 2; stroke(...RULE); strokeWeight(1); line(mx, py + 2, mx, py + st - 2); noStroke(); fill(...col, 60 + 195 * Math.abs(v)); rect(Math.min(mx, mx + (v * hw) / 2), py + 5, Math.abs((v * hw) / 2), st - 10, 2); note(fmtN(v, 2), v >= 0 ? mx - 4 : mx + 4, py + st * 0.65, Math.abs(v) < 0.3 ? DIMC : INK, 12, v >= 0 ? RIGHT : LEFT); }); }
}
function drawCrit3(x, y, w, h) {           // バリマックスの基準を、角度の関数として描く
  let g = { x, y, w, h, x0: -180, x1: 180, y0: 0, y1: 0.16 }, deg = (lawful(th3) * 180) / Math.PI; plotAxes(g, 'バリマックスの基準（負荷量の 2 乗のばらつき）', '軸を回した角度 [°]', [-180, -90, 0, 90, 180], []);
  drawCurve(g, (q) => varimaxCrit(rotateL(base3, (q * Math.PI) / 180)), MOSS, 2.5, 180); let v = varimaxCrit(rotateL(base3, th3)); stroke(...SHEET); strokeWeight(2); fill(...PLUM); ellipse(gX(g, deg), gY(g, v), 15, 15); note(fmtN(v, 3), clampv(gX(g, deg) + 14, x, x + w - 50), gY(g, v) + 18, PLUM, 14);
}
function drawSame3(x, y, w, L) {           // 変わらないもの
  let A = reproCorr(base3), B = reproCorr(L), d = 0; A.forEach((r, i) => r.forEach((q, j) => (d = Math.max(d, Math.abs(q - B[i][j]))))); let c = Math.min(17, (w - 4) / 10);
  note('変わらないもの：ΛΛᵀ', x, y - 34, INK, 15); sheetBox(x, y - 14, c * 10 + 1, c * 10 + 1); heatGrid(x + 1, y - 13, c, c, 10, 10, (i, j) => signCol(B[i][j])); let t = y + c * 10 + 14; note('作り直した相関のちがい', x, t, DIMC, 13); note(d < 1e-12 ? '0（計算の誤差だけ）' : fmtN(d, 6), x, t + 22, MOSS, 16);
  note('共通性の合計', x, t + 54, DIMC, 13); note(fmtN(L.reduce((s, [a, b]) => s + a * a + b * b, 0), 3), x, t + 76, MOSS, 16); note('どの向きでも同じ', x, t + 100, DIMC, 13);
}
function mousePressed() { let s = Math.min(540, height - 200); if (inBox(40, 120, s, s)) { grab3 = Math.atan2(120 + s / 2 - mouseY, mouseX - 40 - s / 2) - th3; autoOn = false; goal3 = null; } }
function mouseDragged() { let s = Math.min(540, height - 200); if (grab3 !== null) th3 = lawful(Math.atan2(120 + s / 2 - mouseY, mouseX - 40 - s / 2) - grab3); return false; }
function mouseReleased() { grab3 = null; }
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { autoOn = false; goal3 = null; th3 = lawful(th3 + (key === LEFT_ARROW ? 1 : -1) * (Math.PI / 60)); }
  if (key === 'v' || key === 'V') { autoOn = false; goal3 = toBest(th3); }
  if (key === 'u' || key === 'U') { autoOn = false; goal3 = 0; }
  if (key === 'n' || key === 'N') named3 = !named3;
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock3 = 0; }
  if (key === 'r' || key === 'R') restart3();
  if (key === 's' || key === 'S') saveCanvas('rotation', 'png');
  return false;
}

// やってみよう
// 1. ← → で回しながら、右の表の「0 に近い数」がいちばん多くなる向きをさがそう。V の答えと合う？
// 2. U で回す前（主軸）にもどすと、軸の名前は付けやすい？
// 3. 180° 回すと、負荷量の表はどう変わる？ 軸の名前は？
// 4. ★ 道具の LOADT で「落ち着いた」の 2 つの数を同じにすると、読みやすい向きは決まる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let L = pafFit(corrMatrix(panelRows(makePanel(105, 30))), 2, 150).L, a = varimaxAngle(L), V = rotateL(L, a), c0 = varimaxCrit(L), c1 = varimaxCrit(V), same = (A, B, t) => A.every((r, i) => r.every((v, j) => near(v, B[i][j], t)));
  check('バリマックス回転で基準が上がる（' + fmtN(c0, 3) + ' → ' + fmtN(c1, 3) + '）', c1 > c0 + 0.02);
  let g = 0; for (let i = 0; i < 3600; i++) g = Math.max(g, varimaxCrit(rotateL(L, (i * Math.PI) / 7200))); check('閉じた式の角度は、0〜90° を 0.025° ずつしらべたどの角度にも負けない', c1 >= g - 1e-12 && near(c1, g, 1e-5));
  check('ΛΛᵀ（作り直した相関）は、どう回しても変わらない（1e-9 以内）', [a, 0.3, 1.7, -2.9].every((t) => same(reproCorr(rotateL(L, t)), reproCorr(L), 1e-9)) && !same(rotateL(L, 0.3), L, 0.01));
  let h = (M) => M.map(([p, q]) => p * p + q * q); check('ことばごとの共通性も変わらない', h(V).every((v, i) => near(v, h(L)[i], 1e-12)));
  check('90° 回しても基準は同じ（軸の番号と符号が入れかわるだけ）', near(varimaxCrit(rotateL(V, Math.PI / 2)), c1, 1e-12) && rotateL(V, Math.PI / 2).every(([p, q], i) => near(p, V[i][1], 1e-12) && near(q, -V[i][0], 1e-12)));
  let cg = (x, y) => { let s = 0, u = 0, w = 0; x.forEach((v, i) => { s += v * y[i]; u += v * v; w += y[i] * y[i]; }); return Math.abs(s) / Math.sqrt(u * w); }, col = (M, k) => M.map((r) => r[k]), m1 = Math.max(cg(col(V, 0), col(LOADT, 0)) + cg(col(V, 1), col(LOADT, 1)), cg(col(V, 0), col(LOADT, 1)) + cg(col(V, 1), col(LOADT, 0))) / 2, m0 = Math.max(cg(col(L, 0), col(LOADT, 0)) + cg(col(L, 1), col(LOADT, 1)), cg(col(L, 0), col(LOADT, 1)) + cg(col(L, 1), col(LOADT, 0))) / 2;
  check('回したあとの軸は、植えた 2 本の軸とよく合う（一致係数 ' + fmtN(m0, 2) + ' → ' + fmtN(m1, 2) + '。順と符号は合わせる）', m1 > 0.95 && m1 > m0 + 0.05);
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
// ---- 因子分析：主因子法（共通性の推定 → 固有ベクトル → 共通性…をくり返す）と、バリマックス回転
function pafFit(R, k, iters) {         // 返すのは { L 負荷量[ことば][軸], h2 共通性, uniq 独自性 }
  let p = R.length, h2 = R.map((r, i) => Math.max(...r.map((v, j) => (j === i ? 0 : Math.abs(v))))), L = null;
  for (let it = 0; it < (iters || 60); it++) {
    let e = eigSym(R.map((r, i) => r.map((v, j) => (i === j ? h2[i] : v)))), nx;
    L = h2.map((q, i) => { let row = []; for (let c = 0; c < k; c++) row.push(e.vecs[c][i] * Math.sqrt(Math.max(0, e.vals[c]))); return row; });
    nx = L.map((r) => clampv(r.reduce((s, v) => s + v * v, 0), 0, 0.995));
    let dif = Math.max(...nx.map((v, i) => Math.abs(v - h2[i]))); h2 = nx; if (dif < 1e-7) break;
  }
  return { L, h2, uniq: h2.map((v) => 1 - v) };
}
function pcaLoad(R, k) { let e = eigSym(R), L = R.map((r, i) => { let row = []; for (let c = 0; c < k; c++) row.push(e.vecs[c][i] * Math.sqrt(Math.max(0, e.vals[c]))); return row; }); return { L, h2: L.map((r) => r.reduce((s, v) => s + v * v, 0)), vals: e.vals }; }
function reproCorr(L) { return L.map((a) => L.map((b) => a.reduce((s, v, c) => s + v * b[c], 0))); }   // ΛΛᵀ：軸だけで作り直した相関
function offRms(R, Q) { let s = 0, n = 0; for (let i = 0; i < R.length; i++) for (let j = 0; j < i; j++) { s += (R[i][j] - Q[i][j]) ** 2; n++; } return Math.sqrt(s / n); }   // 対角の外だけの食い違い
function varimaxCrit(L) { let p = L.length, k = L[0].length, v = 0; for (let c = 0; c < k; c++) { let a = 0, b = 0; for (let i = 0; i < p; i++) { let q = L[i][c] * L[i][c]; a += q * q; b += q; } v += a / p - (b / p) * (b / p); } return v; }   // 各軸で「負荷量の 2 乗」の分散を足したもの
function rotateL(L, th) { let c = Math.cos(th), s = Math.sin(th); return L.map(([a, b]) => [a * c + b * s, -a * s + b * c]); }      // 軸を th だけ左に回したときの、新しい目もり
function varimaxAngle(L) {             // 2 つの軸のときの、いちばんよい角度（閉じた式）
  let p = L.length, A = 0, B = 0, C = 0, D = 0;
  for (let [a, b] of L) { let u = a * a - b * b, v = 2 * a * b; A += u; B += v; C += u * u - v * v; D += 2 * u * v; }
  return Math.atan2(D - (2 * A * B) / p, C - (A * A - B * B) / p) / 4;
}
function projDiff(A, B) {              // 2 つの負荷量の表が張る平面のちがい（射影行列の差の大きさ ÷ √(2k)。0 = 同じ、1 = 直交）
  let k = A[0].length, prj = (L) => { let e = eigSym(reproCorr(L)), p = L.length, P = []; for (let i = 0; i < p; i++) { P.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let c = 0; c < k; c++) s += e.vecs[c][i] * e.vecs[c][j]; P[i].push(s); } } return P; };
  let x = prj(A), y = prj(B), s = 0; for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length; j++) s += (x[i][j] - y[i][j]) ** 2; return Math.sqrt(s / (2 * k));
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
function overlapArea(a, b, m) { return Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) + m) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) + m); }   // 四角 [x, y, 幅, 高さ] の重なり（すき間 m もほしい）
function bestRect(cands, blocks, extra) { let b = null, bc = Infinity; cands.forEach((r) => { let c = (extra ? extra(r) : 0) + 10 * blocks.reduce((s, q) => s + overlapArea(r, q, 3), 0); if (c < bc - 1e-9) { bc = c; b = r; } }); return b; }
function placeLabels(items, blocks, fits) { // 名札の置き場所：点 {s, x, y, sz} のまわりの候補から、重なりがいちばん小さく近い所をえらぶ。乱数なし。fits(四角) = 枠からのはみ出し
  let cand = items.map((t) => { textSize(t.sz); let w = textWidth(t.s), h = t.sz * 1.15, o = []; [10, 18, 28, 40, 54, 70, 90].forEach((d) => { for (let a = 0; a < 16; a++) { let u = Math.cos((a * Math.PI) / 8), v = Math.sin((a * Math.PI) / 8); o.push([t.x + u * (d + w / 2) - w / 2, t.y + v * (d + h / 2) - h / 2, w, h, d]); } }); return o; });
  let put = []; for (let pass = 0; pass < 4; pass++) items.forEach((t, i) => { put[i] = bestRect(cand[i], blocks.concat(put.filter((q, j) => j !== i)), (r) => r[4] * 2 + 50 * fits(r)); }); return put;
}
function drawLabels(items, put, halo) {    // 遠くへ動かした名札には、細い引き出し線を付ける
  items.forEach((t, i) => { let r = put[i], ex = clampv(t.x, r[0], r[0] + r[2]), ey = clampv(t.y, r[1], r[1] + r[3]); if (r[4] > 18) { stroke(...t.col, 150); strokeWeight(1); line(t.x, t.y, ex, ey); } });
  items.forEach((t, i) => { let r = put[i]; stroke(...halo); strokeWeight(5); strokeJoin(ROUND); fill(...t.col); textSize(t.sz); textAlign(LEFT, BASELINE); text(t.s, r[0], r[1] + r[3] * 0.8); });
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? MOSS : BADC, 14, RIGHT); }
