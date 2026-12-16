// ============================================
// 13 形式的証明の 3 つの問い ─ 「機械が検証した」と聞いたとき、分けて考える 3 つの問い：
//   (1) 検査プログラム（カーネル）は証明を受理するか。どの公理からか　(2) 証明された定理の型は、問題文と同じか　(3) 問題文は、数学者が意味する命題か
// (3) の例：「条件をみたす f すべてについて P(f)」という形の文は、条件をみたす f が 1 つもないと、P が何であっても真になる（空虚な真）。
// 右の実験室では、f : {0, 1, 2} → {0, 1, 2}（全部で 27 個）について、条件と P を切りかえて確かめる。
// 【古典】論理（シリーズ 69「数理論理」）。【読み】3 つの問いに分けるのは Eto の解説による。【主張】確認の報告は 2026-12-16 時点（00 を見よ）。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// 1〜5 条件を選ぶ　Q W E 結論 P を選ぶ　クリックでも選べる　S 画像を保存
// ============================================

const FUNCS13 = [];                      // 27 個の関数 f = [f(0), f(1), f(2)]
for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) FUNCS13.push([a, b, c]);
const CONDS13 = [                        // ★ 条件 C(f)
  ['f は 1 対 1（値が全部ちがう）', (f) => f[0] !== f[1] && f[1] !== f[2] && f[0] !== f[2]],
  ['f は定数（値が全部同じ）', (f) => f[0] === f[1] && f[1] === f[2]],
  ['f(0) < f(1) < f(2)', (f) => f[0] < f[1] && f[1] < f[2]],
  ['f は 1 対 1 で、しかも f(0) = f(1)', (f) => f[0] !== f[1] && f[1] !== f[2] && f[0] !== f[2] && f[0] === f[1]],
  ['どの x でも f(x) > x', (f) => f[0] > 0 && f[1] > 1 && f[2] > 2],
];
const CONCS13 = [                        // ★ 結論 P(f)
  ['f の値に 0, 1, 2 が全部出る', (f) => [0, 1, 2].every((v) => f.indexOf(v) >= 0)],
  ['f(0) = 0', (f) => f[0] === 0],
  ['f(0) ≠ f(0)（決して成り立たない）', (f) => f[0] !== f[0]],
];
const QUESTIONS13 = [
  ['(1) 受理されるか・どの公理からか', '検査プログラム（カーネル）が、証明を 1 行ずつ規則どおりか確かめる。機械が答える問い。', '拡張リーマン予想の Lean の証明について：Eto 自身と、ほか 2 つの公開された報告によれば、コンパイルでき、独立したチェッカー（leanchecker、lean4lean、Comparator）に受理され、標準の 3 つの公理だけを使う。'],
  ['(2) 定理の型は問題文と同じか', '証明された定理が、前もって書かれた問題文とちょうど同じ形（型）か。これも機械が答える問い。', '(1) の欄の報告を見よ。この問いだけを分けた報告は、この教材では集めていない。'],
  ['(3) 問題文は数学者の意味する命題か', '形式的な問題文が、教科書の意味の命題と同じことを言っているか。定義を人が読んで判断する問い。', 'Eto は、形式的な命題が教科書の意味の命題と一致することも確認したと述べている。'],
];
let ci13 = 0, pi13 = 0, btn13 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function forAllHolds(cond, conc) {       // 「C(f) をみたす f すべてについて P(f)」を総当たりで判定
  let nC = 0, nBad = 0; for (let f of FUNCS13) if (cond(f)) { nC++; if (!conc(f)) nBad++; }
  return { truth: nBad === 0, nC, nBad, vacuous: nC === 0 };
}

function draw() {
  paperBg();
  hudTitle('形式的証明の 3 つの問い：「機械が検証した」は何を意味するか', '1〜5 条件を選ぶ　Q W E 結論 P を選ぶ　クリックでも選べる　S 画像を保存');
  tierLine('【古典】論理　【読み】3 つの問いに分けるのは Eto の解説による　【主張】確認の報告は 2026-12-16 時点のもの');
  // 左：3 つの問い
  let lx = 30, lw = 480, y = 104;
  for (let k = 0; k < 3; k++) {
    let Q = QUESTIONS13[k], h0 = k === 0 ? 178 : 132; panelBox(lx, y, lw, h0, k === 2 ? INK : null);
    note(Q[0], lx + 14, y + 26, INK, 16);
    let yy = para(Q[1], lx + 14, y + 50, lw - 28, INK, 13, 20);
    para('報告：' + Q[2], lx + 14, yy + 4, lw - 28, DIMC, 12, 19);
    y += h0 + 10;
  }
  panelBox(lx, y, lw, height - y - 44);
  note('まだのこと', lx + 14, y + 26, INK, 16);
  para('「Lean の証明が論文の議論と一歩ずつ対応すること」は確認していない、と Eto は述べている。算術テンソル幾何の一般的な枠組みは Lean の検証範囲に含まれていない（リポジトリ自身の説明）。どの原稿も査読を経ていない。', lx + 14, y + 50, lw - 28, DIMC, 12, 19);
  // 右：空虚な真の実験室
  let rx = lx + lw + 20, rw = width - rx - 30, ry = 104; panelBox(rx, ry, rw, height - ry - 44);
  note('実験室：「条件 C をみたす f すべてについて、P(f)」は真か', rx + 16, ry + 28, INK, 16);
  btn13 = []; let by = ry + 48;
  note('条件 C', rx + 16, by + 16, DIMC, 13); note('結論 P', rx + rw / 2 + 8, by + 16, DIMC, 13);
  for (let k = 0; k < CONDS13.length; k++) drawBtn13(rx + 16, by + 26 + k * 30, rw / 2 - 28, (k + 1) + '　' + CONDS13[k][0], k === ci13, ['c', k]);
  for (let k = 0; k < CONCS13.length; k++) drawBtn13(rx + rw / 2 + 8, by + 26 + k * 30, rw / 2 - 24, 'QWE'[k] + '　' + CONCS13[k][0], k === pi13, ['p', k]);
  let res = forAllHolds(CONDS13[ci13][1], CONCS13[pi13][1]), gy = by + 26 + 5 * 30 + 26;
  // 27 個の関数
  note('27 個の関数 f（棒の高さ = f(0), f(1), f(2)）。色つき = 条件をみたす。✓ = P が成り立つ、✗ = 成り立たない', rx + 16, gy, DIMC, 12);
  let cw = (rw - 32) / 9, chh = 62;
  for (let i = 0; i < 27; i++) {
    let f = FUNCS13[i], x = rx + 16 + (i % 9) * cw, yy = gy + 12 + Math.floor(i / 9) * (chh + 6), inC = CONDS13[ci13][1](f), okP = CONCS13[pi13][1](f);
    stroke(...(inC ? INK : LINEC)); strokeWeight(inC ? 2 : 1); fill(...(inC ? [255, 255, 255] : PANEL)); rect(x + 2, yy, cw - 6, chh, 4);
    for (let j = 0; j < 3; j++) { noStroke(); fill(...(inC ? (okP ? COBALT : MADDER) : LINEC)); let bh = 8 + f[j] * 14; rect(x + 10 + j * 13, yy + chh - 8 - bh, 10, bh); }
    if (inC) note(okP ? '✓' : '✗', x + cw - 26, yy + 18, okP ? COBALT : MADDER, 15);
  }
  let vy = gy + 12 + 3 * (chh + 6) + 26;
  note('条件をみたす f：' + res.nC + ' 個　　そのうち P が成り立たない f：' + res.nBad + ' 個', rx + 16, vy, INK, 15);
  note('この文は ' + (res.truth ? '真' : '偽') + (res.vacuous ? '（空虚な真）' : ''), rx + 16, vy + 32, res.vacuous ? BADC : res.truth ? OKC : MADDER, 22);
  para(res.vacuous ? '条件をみたす f が 1 つもないので、確かめる相手がいない。P が何であっても（決して成り立たない P でも）、文は真になる。「すべての〜について」という形の定理を読むときは、条件をみたすものが本当にあるかを別に確かめる必要がある。' : res.truth ? '条件をみたす f が ' + res.nC + ' 個あり、その全部で P が成り立つ。中身のある真。' : '条件をみたす f の中に、P が成り立たないもの（反例）が ' + res.nBad + ' 個ある。', rx + 16, vy + 60, rw - 32, INK, 13, 21);
  drawSelfTest();
}
function drawBtn13(x, y, w, s, on, what) {
  stroke(...(on ? INK : LINEC)); strokeWeight(on ? 2 : 1); fill(...(on ? [255, 255, 255] : PANEL)); rect(x, y, w, 25, 5);
  noStroke(); fill(...(on ? INK : DIMC)); textSize(13); textAlign(LEFT, CENTER); text(s, x + 10, y + 12.5); textAlign(LEFT, BASELINE);
  btn13.push({ x, y, w, h: 25, what });
}
function mousePressed() { for (let b of btn13) if (hitBox(b.x, b.y, b.w, b.h)) { if (b.what[0] === 'c') ci13 = b.what[1]; else pi13 = b.what[1]; } }
function keyPressed() {
  if (key >= '1' && key <= '5') ci13 = Number(key) - 1;
  else if (key === 'q' || key === 'Q') pi13 = 0;
  else if (key === 'w' || key === 'W') pi13 = 1;
  else if (key === 'e' || key === 'E') pi13 = 2;
  else if (key === 's' || key === 'S') saveCanvas('three_questions', 'png');
  return false;
}

// やってみよう
// 1. 条件 1（1 対 1）で、結論を Q、W、E と切りかえよう。真になるのはどれ？ 反例は何個？
// 2. 条件 4 か 5 を選ぼう。結論 E（決して成り立たない）でも「真」になるのはなぜ？
// 3. 「条件をみたす関数すべてについて、ゼロ点は線の上にある」という形の定理があったら、まず何を確かめたい？
// 4. 3 つの問いのうち、機械だけでは答えられないのはどれ？ それはなぜ？（証明と型の関係はシリーズ 69 の 09）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let counts = CONDS13.map((c) => FUNCS13.filter(c[1]).length);
  check('関数は 27 個。条件をみたす個数は 6, 3, 1, 0, 0', FUNCS13.length === 27 && counts.join(',') === '6,3,1,0,0');
  let okV = true; for (let ci of [3, 4]) for (let P of CONCS13) { let r = forAllHolds(CONDS13[ci][1], P[1]); if (!(r.truth && r.vacuous)) okV = false; }
  check('条件をみたす f がないとき、どの結論でも（決して成り立たない P でも）文は真（空虚な真、6 通り）', okV);
  let okN = true, nTrue = 0, nFalse = 0;
  for (let ci of [0, 1, 2]) for (let P of CONCS13) { let r = forAllHolds(CONDS13[ci][1], P[1]), direct = FUNCS13.filter(CONDS13[ci][1]).every(P[1]); if (r.truth !== direct || r.vacuous) okN = false; if (r.truth) nTrue++; else nFalse++; }
  check('条件をみたす f があるとき、文の真偽は 1 つずつ確かめた結果と一致（真 ' + nTrue + '、偽 ' + nFalse + '）', okN && nTrue === 3 && nFalse === 6);
  check('決して成り立たない P は、27 個のどの f でも成り立たない', FUNCS13.every((f) => !CONCS13[2][1](f)));
  check('1 対 1 の 6 個は、値に 0, 1, 2 が全部出る（{0, 1, 2} では 1 対 1 ⇔ 全部出る）', FUNCS13.every((f) => CONDS13[0][1](f) === CONCS13[0][1](f)));
  let rep = QUESTIONS13.map((q) => q[2]).join('');
  check('3 つの問いがあり、報告の文に「証明された」と言い切る文がない', QUESTIONS13.length === 3 && rep.indexOf('証明された') < 0 && rep.indexOf('正しいことが') < 0);
  check('はじめの状態はそのまま', ci13 === 0 && pi13 === 0);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
