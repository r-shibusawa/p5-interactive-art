// ============================================
// 06 グラム行列式 ─ ベクトルの組の「内積の表」（グラム行列）の行列式は、組が独立なら正、従属なら 0。
// ベクトルが整数の格子の上にあれば、グラム行列式は整数。0 でない整数の大きさは 1 以上（リウヴィルの原理）なので、
// 「0 でない」と分かるだけで「1 以上」という下からの評価になる。上からは、割り切れと大きさで評価する。
// 【古典】グラム行列式 =（行列式）²、コーシー–ビネの公式。【読み】Eto の解説では、テータの塔の証明は「リフトした形式のグラム行列式」を上と下からはさむ、と説明されている。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// ベクトルの先をドラッグ（格子点に吸いつく）　3 3 本目のベクトルを出す／消す　R はじめにもどす　S 画像を保存
// ============================================

const CELL6 = 44;                        // ★ 格子の 1 目盛りの大きさ（ピクセル）
let vecs6 = [[3, 1], [1, 2], [-2, 2]], three6 = false, drag6 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function origin6() { return [Math.round((width - 430) / 2), Math.round(height / 2 + 40)]; }
function toScreen6(v) { let o = origin6(); return [o[0] + v[0] * CELL6, o[1] - v[1] * CELL6]; }
function gramOf(vs) { return gramB(vs.map((v) => v.map((c) => BigInt(c)))); }       // 内積の表（BigInt）
function minorSquares(rows) {            // k × n の行列の、k × k の小行列式の 2 乗の和（コーシー–ビネの公式の右辺）
  let k = rows.length, n = rows[0].length, tot = 0n, idx = [];
  let rec = (start) => { if (idx.length === k) { let d = detB(rows.map((r) => idx.map((j) => r[j]))); tot += d * d; return; } for (let j = start; j < n; j++) { idx.push(j); rec(j + 1); idx.pop(); } };
  rec(0); return tot;
}

function draw() {
  paperBg();
  hudTitle('グラム行列式：独立なら 1 以上、従属なら 0', 'ベクトルの先をドラッグ（格子点に吸いつく）　3 3 本目のベクトルを出す／消す　R はじめにもどす　S 画像を保存');
  tierLine('【古典】グラム行列式・リウヴィルの原理　【読み】テータの塔の証明では、こういう行列式を上と下からはさむ（Eto の解説による）');
  let o = origin6(), vs = three6 ? vecs6 : vecs6.slice(0, 2), cols = [MADDER, INK, DIMC];
  // 格子
  let nx = Math.floor((width - 440) / CELL6 / 2), ny = Math.floor((height - 220) / CELL6 / 2);
  noStroke(); fill(...LINEC);
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) circle(o[0] + i * CELL6, o[1] - j * CELL6, 4);
  // 平行四辺形（1 本目と 2 本目）
  let a = vecs6[0], b = vecs6[1], crossZ = a[0] * b[1] - a[1] * b[0], pa = toScreen6(a), pb = toScreen6(b), pc = toScreen6([a[0] + b[0], a[1] + b[1]]);
  noStroke(); fill(MADDER[0], MADDER[1], MADDER[2], crossZ === 0 ? 0 : 36); quad(o[0], o[1], pa[0], pa[1], pc[0], pc[1], pb[0], pb[1]);
  for (let k = 0; k < vs.length; k++) { let p = toScreen6(vs[k]); stroke(...cols[k]); strokeWeight(3); arrowLine(o[0], o[1], p[0], p[1], 12); noStroke(); fill(...cols[k]); circle(p[0], p[1], 12); note('v' + (k + 1) + ' = (' + vs[k][0] + ', ' + vs[k][1] + ')', p[0] + 12, p[1] - 10, cols[k], 14); }
  // 右：グラム行列と行列式
  let rx = width - 410, ry = 110, G = gramOf(vs), dG = detB(G), n = vs.length;
  panelBox(rx, ry, 380, height - ry - 50, dG === 0n ? BADC : OKC);
  note('グラム行列（内積の表）', rx + 16, ry + 30, INK, 16);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) noteC(String(G[i][j]), rx + 70 + j * 70, ry + 66 + i * 30, INK, 17);
  let y = ry + 80 + n * 30;
  note('グラム行列式 = ' + dG, rx + 16, y, dG === 0n ? BADC : OKC, 20); y += 30;
  if (!three6) { note('= (v1 と v2 の作る平行四辺形の面積)² = (' + crossZ + ')²', rx + 16, y, DIMC, 14); y += 26; }
  else { note('平面の中の 3 本は必ず従属 → いつも 0', rx + 16, y, DIMC, 14); y += 26; }
  y = para(dG === 0n ? '従属：ベクトルが同じ直線（3 本なら同じ平面）の上にあり、どれかがほかの整数倍・和で書ける。行列式は 0。' : '独立：行列式は 0 でない整数。整数だから、0 でなければ 1 以上。「消えない」と言えるだけで、下からの評価 1 ≤ 行列式 が手に入る。', rx + 16, y + 8, 348, INK, 14, 23);
  y = para('上からの評価は別のやり方で：行列式がある素数のべきで割り切れることと、その大きさの見積もりから。下と上がぶつかると不等式ができる。', rx + 16, y + 10, 348, DIMC, 13, 21);
  para('アダマールの不等式：グラム行列式 ≤ |v1|²·|v2|² = ' + (G[0][0] * G[1][1]) + '（2 本のとき）', rx + 16, y + 10, 348, DIMC, 13, 21);
  drawSelfTest();
}
function mousePressed() {
  drag6 = -1; let n = three6 ? 3 : 2, bd = 20;
  for (let k = 0; k < n; k++) { let p = toScreen6(vecs6[k]), d = Math.hypot(mouseX - p[0], mouseY - p[1]); if (d < bd) { bd = d; drag6 = k; } }
}
function mouseDragged() {
  if (drag6 < 0) return;
  let o = origin6(); vecs6[drag6] = [clampv(Math.round((mouseX - o[0]) / CELL6), -8, 8), clampv(Math.round((o[1] - mouseY) / CELL6), -6, 6)];
}
function mouseReleased() { drag6 = -1; }
function keyPressed() {
  if (key === '3') three6 = !three6;
  else if (key === 'r' || key === 'R') { vecs6 = [[3, 1], [1, 2], [-2, 2]]; three6 = false; }
  else if (key === 's' || key === 'S') saveCanvas('gram_determinant', 'png');
  return false;
}

// やってみよう
// 1. v2 を v1 と同じ直線の上（たとえば v1 の 2 倍）に動かそう。平行四辺形と行列式はどうなる？
// 2. 行列式がちょうど 1 になる 2 本をさがそう。そのとき、2 本の整数倍の和で格子の点は全部作れる？
// 3. 3 を押して 3 本にしよう。どこへ動かしても行列式は 0。なぜ？
// 4. 行列式が「0.3」のような、0 と 1 のあいだの値になることはある？ ベクトルが格子の上にないなら？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(9506); let okA = true, okB = true, okC = true, nIndep = 0, nSq = 0, nRect = 0;
  for (let t = 0; t < 60; t++) {
    let n = 2 + (t % 3), M = []; for (let i = 0; i < n; i++) { let r = []; for (let j = 0; j < n; j++) r.push(BigInt(rndIntIn(-9, 9))); M.push(r); }
    let d = detB(M), dG = detB(gramB(M)); nSq++;
    if (dG !== d * d) okA = false;
    if (d !== 0n) { nIndep++; if (!(dG >= 1n)) okA = false; }
    let dep = M.map((r) => r.slice()); dep[n - 1] = n === 2 ? dep[0].map((c) => 3n * c) : dep[0].map((c, j) => c + 2n * dep[1][j]);      // 最後の行 = 1 行目 + 2 × 2 行目（n = 2 なら 3 × 1 行目）
    if (detB(gramB(dep)) !== 0n) okB = false;
  }
  for (let t = 0; t < 40; t++) {
    let k = 2 + (t % 2), n = k + 1 + (t % 2), M = []; for (let i = 0; i < k; i++) { let r = []; for (let j = 0; j < n; j++) r.push(BigInt(rndIntIn(-6, 6))); M.push(r); }
    nRect++; if (detB(gramB(M)) !== minorSquares(M)) okC = false;
  }
  check('正方形の整数行列 ' + nSq + ' 個：グラム行列式 =（行列式）²（BigInt で正確に）', okA && nSq === 60);
  check('独立な ' + nIndep + ' 個ではグラム行列式 ≥ 1', nIndep >= 50);
  check('従属にした 60 個ではグラム行列式 = 0', okB);
  check('横長の行列 ' + nRect + ' 個：グラム行列式 = 小行列式の 2 乗の和（コーシー–ビネ）', okC && nRect === 40);
  check('手計算の例：(3, 1), (1, 2) → 表は [[10, 5], [5, 5]]、行列式 25 = 5²', detB(gramOf([[3, 1], [1, 2]])) === 25n && gramOf([[3, 1], [1, 2]])[0][1] === 5n);
  check('平面の 3 本のグラム行列式は 0（種つきの 50 組）', (() => { for (let t = 0; t < 50; t++) { let vs = [0, 1, 2].map(() => [rndIntIn(-8, 8), rndIntIn(-6, 6)]); if (detB(gramOf(vs)) !== 0n) return false; } return true; })());
  check('はじめの状態はそのまま', vecs6[0][0] === 3 && vecs6[1][1] === 2 && !three6);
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
