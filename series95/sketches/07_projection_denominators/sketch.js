// ============================================
// 07 射影すると分母が出る ─ 整数のベクトル v を、整数のベクトル b の張る直線に射影すると、(v·b / b·b)·b となり、成分は分数になる。
// 分母は b·b（部分格子のグラム行列式）を割り切る。b が 2 本以上のときも同じで、分母は「内積の表」の行列式を割り切る。
// 【古典】射影の公式とクラメルの公式。【読み】Eto の解説では、テータの塔の証明は整数のベクトルを「リフトの空間」に射影するので分母が現れ、
// それをガロア・コホモロジーで抑える、と説明されている（「費用の管理」）。これは分母が出るしくみだけの模型。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// b と v の先をドラッグ（格子点に吸いつく）　N 3 次元の例を変える　R はじめにもどす　S 画像を保存
// ============================================

const CELL7 = 44;                        // ★ 格子の 1 目盛り（ピクセル）
let b7 = [3, 1], v7 = [1, 3], drag7 = -1, seed7 = 1, ex7 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  ex7 = makeExample7(seed7);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function origin7() { return [Math.round((width - 450) / 2), Math.round(height / 2 + 40)]; }
function toScreen7(x, y) { let o = origin7(); return [o[0] + x * CELL7, o[1] - y * CELL7]; }
function dotB(a, b) { let s = 0n; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
// v を、行ベクトル rows（BigInt、独立）の張る空間に射影する。G·c = (rows·v) をクラメルの公式で解き、P v = Σ c_i·rows_i（成分は分数）
function projectExact(rows, v) {
  let G = gramB(rows), dG = detB(G), k = rows.length, rhs = rows.map((r) => dotB(r, v)), c = [];
  for (let i = 0; i < k; i++) { let Gi = G.map((r, a) => r.map((x, j) => (j === i ? rhs[a] : x))); c.push(fr(detB(Gi), dG)); }
  let out = []; for (let j = 0; j < v.length; j++) { let s = fr(0); for (let i = 0; i < k; i++) s = frAdd(s, frMul(c[i], fr(rows[i][j]))); out.push(s); }
  return { vec: out, detG: dG, coef: c };
}
function lcmDen(fs) { let L = 1n; for (let f of fs) L = L / bgcd(L, f[1]) * f[1]; return L; }      // 分母の最小公倍数
function makeExample7(seed) {            // 3 次元の例：独立な 2 本と v（種つき）
  seedRng(7000 + seed);
  for (let t = 0; t < 100; t++) {
    let rows = [0, 1].map(() => [0, 1, 2].map(() => BigInt(rndIntIn(-3, 3)))), v = [0, 1, 2].map(() => BigInt(rndIntIn(-4, 4)));
    if (detB(gramB(rows)) !== 0n) return { rows, v, pr: projectExact(rows, v) };
  }
  let rows = [[1n, 0n, 1n], [0n, 1n, 1n]], v = [1n, 2n, 0n]; return { rows, v, pr: projectExact(rows, v) };
}

function draw() {
  paperBg();
  hudTitle('射影すると分母が出る：分母はグラム行列式を割り切る', 'b と v の先をドラッグ（格子点に吸いつく）　N 3 次元の例を変える　R はじめにもどす　S 画像を保存');
  tierLine('【古典】射影の公式　【読み】射影の分母を抑えるのが「費用の管理」（実際の証明ではガロア・コホモロジーで抑える、と Eto の解説は説明している）');
  let o = origin7(), nx = Math.floor((width - 460) / CELL7 / 2), ny = Math.floor((height - 220) / CELL7 / 2);
  noStroke(); fill(...LINEC);
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) circle(o[0] + i * CELL7, o[1] - j * CELL7, 4);
  let zeroB = b7[0] === 0 && b7[1] === 0, rx = width - 430, ry = 110;
  panelBox(rx, ry, 400, height - ry - 50);
  if (!zeroB) {
    let pr = projectExact([b7.map(BigInt)], v7.map(BigInt)), px = frNum(pr.vec[0]), py = frNum(pr.vec[1]), L = lcmDen(pr.vec);
    // b の張る直線と、その上の格子点（b の整数倍）
    let far = 30, e1 = toScreen7(-b7[0] * far, -b7[1] * far), e2 = toScreen7(b7[0] * far, b7[1] * far);
    stroke(...LINEC); strokeWeight(2); line(e1[0], e1[1], e2[0], e2[1]);
    for (let t = -8; t <= 8; t++) { let q = toScreen7(b7[0] * t, b7[1] * t); if (q[0] > 10 && q[0] < width - 440 && q[1] > 100 && q[1] < height - 20) { noStroke(); fill(...INK); circle(q[0], q[1], 8); } }
    let sb = toScreen7(b7[0], b7[1]), sv = toScreen7(v7[0], v7[1]), sp = toScreen7(px, py);
    stroke(...DIMC); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(sv[0], sv[1], sp[0], sp[1]); drawingContext.setLineDash([]);
    stroke(...INK); strokeWeight(3); arrowLine(o[0], o[1], sb[0], sb[1], 12); stroke(...COBALT); arrowLine(o[0], o[1], sv[0], sv[1], 12);
    noStroke(); fill(...MADDER); circle(sp[0], sp[1], 13); fill(...INK); circle(sb[0], sb[1], 11); fill(...COBALT); circle(sv[0], sv[1], 11);
    note('b = (' + b7 + ')', sb[0] + 12, sb[1] + 18, INK, 14); note('v = (' + v7 + ')', sv[0] + 12, sv[1] - 10, COBALT, 14); note('P v', sp[0] + 10, sp[1] + 20, MADDER, 14);
    panelBox(rx, ry, 400, height - ry - 50);
    note('平面の例：直線への射影', rx + 16, ry + 28, INK, 16);
    note('b·b = ' + pr.detG + '　　v·b = ' + dotB(b7.map(BigInt), v7.map(BigInt)), rx + 16, ry + 56, INK, 15);
    note('P v = (v·b / b·b)·b = (' + frStr(pr.vec[0]) + ', ' + frStr(pr.vec[1]) + ')', rx + 16, ry + 82, MADDER, 16);
    note('分母の最小公倍数 = ' + L + '　→　' + pr.detG + ' を割り切る ' + (pr.detG % L === 0n ? '✓' : '✗'), rx + 16, ry + 108, pr.detG % L === 0n ? OKC : BADC, 15);
    para('赤い点（射影）は、直線の上の黒い格子点（b の整数倍）のあいだに落ちることがある。' + L + ' 倍すれば必ず整数の点になる。', rx + 16, ry + 136, 368, DIMC, 13, 21);
  } else { note('b = (0, 0) では直線が決まらない。b を動かそう', rx + 16, ry + 40, BADC, 15); let sv = toScreen7(v7[0], v7[1]); noStroke(); fill(...COBALT); circle(sv[0], sv[1], 11); fill(...INK); circle(o[0], o[1], 11); }
  // 3 次元の例（数だけ）
  let y = ry + 220, E = ex7, L3 = lcmDen(E.pr.vec);
  stroke(...LINEC); strokeWeight(1); line(rx + 16, y - 20, rx + 384, y - 20);
  note('3 次元の例（N で変える）：2 本の張る平面への射影', rx + 16, y, INK, 15);
  note('b1 = (' + E.rows[0] + ')　b2 = (' + E.rows[1] + ')', rx + 16, y + 26, INK, 14);
  note('v = (' + E.v + ')', rx + 16, y + 48, COBALT, 14);
  note('P v = (' + E.pr.vec.map(frStr).join(', ') + ')', rx + 16, y + 72, MADDER, 15);
  note('グラム行列式 = ' + E.pr.detG + '　分母の最小公倍数 = ' + L3 + ' ' + (E.pr.detG % L3 === 0n ? '✓' : '✗'), rx + 16, y + 96, OKC, 14);
  para('分母がいくつまで大きくなりうるかを前もって抑えられないと、「整数だから 1 以上」（06）という議論が使えない。', rx + 16, y + 126, 368, DIMC, 13, 21);
  drawSelfTest();
}
function mousePressed() {
  drag7 = -1; let pb = toScreen7(b7[0], b7[1]), pv = toScreen7(v7[0], v7[1]), db = Math.hypot(mouseX - pb[0], mouseY - pb[1]), dv = Math.hypot(mouseX - pv[0], mouseY - pv[1]);
  if (Math.min(db, dv) < 22) drag7 = db <= dv ? 0 : 1;
}
function mouseDragged() {
  if (drag7 < 0) return;
  let o = origin7(), q = [clampv(Math.round((mouseX - o[0]) / CELL7), -8, 8), clampv(Math.round((o[1] - mouseY) / CELL7), -6, 6)];
  if (drag7 === 0) b7 = q; else v7 = q;
}
function mouseReleased() { drag7 = -1; }
function keyPressed() {
  if (key === 'n' || key === 'N') { seed7++; ex7 = makeExample7(seed7); }
  else if (key === 'r' || key === 'R') { b7 = [3, 1]; v7 = [1, 3]; seed7 = 1; ex7 = makeExample7(seed7); }
  else if (key === 's' || key === 'S') saveCanvas('projection_denominators', 'png');
  return false;
}

// やってみよう
// 1. b = (1, 0) にしよう。射影の分母は？ b = (1, 1)、(2, 1)、(3, 1) では？
// 2. b = (3, 1) のまま v を動かして、分母がちょうど 10 になる v、5 になる v、1 になる v をさがそう
// 3. b = (2, 2) と b = (1, 1) は同じ直線。分母の上界 b·b はどうちがう？ 実際の分母は？
// 4. N で 3 次元の例をいくつか見よう。分母の最小公倍数がグラム行列式と等しくなる例、小さくなる例はある？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(9507); let okA = true, okB = true, okC = true, cnt = 0, nFrac = 0;
  while (cnt < 30) {
    let n = 2 + (cnt % 3), k = 1 + (cnt % Math.min(3, n)), rows = []; if (k > n - 1 && n > 2) k = n - 1; if (n === 2) k = 1;
    for (let i = 0; i < k; i++) { let r = []; for (let j = 0; j < n; j++) r.push(BigInt(rndIntIn(-5, 5))); rows.push(r); }
    if (detB(gramB(rows)) === 0n) continue;
    let v = []; for (let j = 0; j < n; j++) v.push(BigInt(rndIntIn(-7, 7)));
    let pr = projectExact(rows, v), L = lcmDen(pr.vec); cnt++;
    if (L > 1n) nFrac++;
    if (pr.detG % L !== 0n) okA = false;
    for (let r of rows) { let s = fr(0); for (let j = 0; j < n; j++) s = frAdd(s, frMul(frSub(fr(v[j]), pr.vec[j]), fr(r[j]))); if (s[0] !== 0n) okB = false; }   // v − Pv は部分空間と直交
    let again = pr.vec.map((f) => f[0] * (pr.detG / f[1])), pr2 = projectExact(rows, again);                                              // (detG·Pv) をもう一度射影しても動かない
    if (!pr2.vec.every((f, j) => f[1] === 1n && f[0] === again[j])) okC = false;
  }
  check('種つきの 30 例（2〜4 次元、1〜3 本）：射影の分母の最小公倍数はグラム行列式を割り切る（分数で正確に）', okA && cnt === 30);
  check('そのうち ' + nFrac + ' 例で本当に分母が出る（1 より大きい）', nFrac >= 15);
  check('v − P v は部分空間の全部のベクトルと直交（内積がちょうど 0）', okB);
  check('グラム行列式 × P v は整数のベクトルで、もう一度射影しても動かない', okC);
  let pr = projectExact([[3n, 1n]], [1n, 3n]);
  check('手計算の例：b = (3, 1)、v = (1, 3) → P v = (9/5, 3/5)、b·b = 10', frEq(pr.vec[0], fr(9, 5)) && frEq(pr.vec[1], fr(3, 5)) && pr.detG === 10n);
  check('3 次元の例は種で決まる（同じ種なら同じ例）', JSON.stringify(makeExample7(3).rows.map((r) => r.map(String))) === JSON.stringify(makeExample7(3).rows.map((r) => r.map(String))) && makeExample7(1).pr.detG > 0n);
  check('はじめの状態はそのまま', b7[0] === 3 && v7[1] === 3 && seed7 === 1);
  reportSelfTest();
}

// ==================================================
// ここから下は「読みくらべの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（二色刷り：あたたかい灰色の紙、黒に近い文字、コバルト = テンソルの証明の側、茜色 = テータの塔の証明の側）
const PAPERC = [233, 230, 224];          // 背景（紙）
const INK = [30, 30, 34];                // 文字
const COBALT = [0, 71, 171];             // テンソルの証明（OpenAI、12 月 11–12 日公開）の色
const MADDER = [176, 40, 52];            // テータの塔の証明（Alpöge–Claude、11 月 20 日）の色
const DIMC = [108, 105, 100], PANEL = [246, 244, 239], LINEC = [196, 192, 184], OKC = [36, 118, 80], BADC = [190, 96, 0];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function paperBg() { background(...PAPERC); }
function hudTitle(t, sub) {              // 左上の見出しと操作の説明
  noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); text(sub, 30, 62);
}
function tierLine(s, x, y) {             // 確かさの段のラベル（【古典】【主張】【読み】）を 1 行で
  noStroke(); fill(...INK); textSize(13); textAlign(LEFT, BASELINE); text(s, x === undefined ? 30 : x, y === undefined ? 84 : y);
}
function panelBox(x, y, w, h, col) { stroke(...(col || LINEC)); strokeWeight(col ? 2 : 1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
const wrapCache = {};                    // 折り返しの結果を覚えておく（毎フレーム測り直さない）
function wrapLines(s, w, sz) {           // 日本語の文を幅 w で 1 文字ずつ折り返す（行のはじめに 、。）などを置かない）
  let k = sz + '|' + w + '|' + s; if (wrapCache[k]) return wrapCache[k];
  textSize(sz); let out = [], cur = '';
  for (let ch of s) {
    if (ch === '\n') { out.push(cur); cur = ''; continue; }
    if (textWidth(cur + ch) > w && cur.length && '、。）」』】・：'.indexOf(ch) < 0) {
      let last = cur[cur.length - 1], carry = '「（『【'.indexOf(last) >= 0 && cur.length > 1 ? last : '';
      if (!carry && isAsciiWord(ch) && isAsciiWord(last)) { let i = cur.length - 1; while (i >= 0 && isAsciiWord(cur[i])) i--; if (i >= 0 && cur.length - 1 - i <= 14) carry = cur.slice(i + 1); }   // 数や英字のまん中では折らない
      out.push(carry ? cur.slice(0, cur.length - carry.length) : cur); cur = carry + ch;
    } else cur += ch;
  }
  if (cur.length) out.push(cur);
  wrapCache[k] = out; return out;
}
function isAsciiWord(c) { let k = c.charCodeAt(0); return k > 32 && k < 127; }
function para(s, x, y, w, col, sz, lead) {   // 折り返した段落を描き、次の行の y を返す
  sz = sz || 13; lead = lead || Math.round(sz * 1.55);
  let L = wrapLines(s, w, sz); noStroke(); fill(...(col || INK)); textSize(sz); textAlign(LEFT, BASELINE);
  for (let i = 0; i < L.length; i++) text(L[i], x, y + i * lead);
  return y + L.length * lead;
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hitBox(x, y, w, h) { return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function rndIntIn(a, b) { return a + rndInt(b - a + 1); }   // a 以上 b 以下の整数
// ---- 正確な計算の道具（BigInt と、BigInt の分数 [分子, 分母]。分母はいつも正で、約分してある）
function bgcd(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { let t = a % b; a = b; b = t; } return a; }
function babs(a) { return a < 0n ? -a : a; }
function fr(n, d) { n = BigInt(n); d = d === undefined ? 1n : BigInt(d); if (d < 0n) { n = -n; d = -d; } let g = bgcd(n, d) || 1n; return [n / g, d / g]; }
function frAdd(a, b) { return fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
function frSub(a, b) { return fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]); }
function frMul(a, b) { return fr(a[0] * b[0], a[1] * b[1]); }
function frCmp(a, b) { let l = a[0] * b[1], r = b[0] * a[1]; return l < r ? -1 : l > r ? 1 : 0; }
function frEq(a, b) { return a[0] === b[0] && a[1] === b[1]; }
function frNum(a) { return Number(a[0]) / Number(a[1]); }
function frStr(a) { return a[1] === 1n ? String(a[0]) : a[0] + '/' + a[1]; }
function vpBig(n, p) { p = BigInt(p); n = babs(n); if (n === 0n) return Infinity; let v = 0; while (n % p === 0n) { n /= p; v++; } return v; }
function vpFr(a, p) { return vpBig(a[0], p) - vpBig(a[1], p); }           // 分数の付値（分母が p で割れると負）
function factorialB(n) { let f = 1n; for (let k = 2n; k <= BigInt(n); k++) f *= k; return f; }
function powB(b, e) { return BigInt(b) ** BigInt(e); }
function modPowB(b, e, m) { b = ((b % m) + m) % m; let r = 1n; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
function detB(M) {                       // BigInt の行列式（分数を使わないバレイスの消去法）
  let n = M.length, A = M.map((r) => r.slice()), sgn = 1n, prev = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (A[k][k] === 0n) { let s = -1; for (let i = k + 1; i < n; i++) if (A[i][k] !== 0n) { s = i; break; } if (s < 0) return 0n; let t = A[k]; A[k] = A[s]; A[s] = t; sgn = -sgn; }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) A[i][j] = (A[i][j] * A[k][k] - A[i][k] * A[k][j]) / prev;
    prev = A[k][k];
  }
  return n ? sgn * A[n - 1][n - 1] : 1n;
}
function gramB(rows) { return rows.map((a) => rows.map((b) => { let s = 0n; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; })); }   // グラム行列（内積の表）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
