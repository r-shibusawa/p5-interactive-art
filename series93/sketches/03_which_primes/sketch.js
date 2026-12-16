// ============================================
// 03 どの素数が 2 つの平方の和か ─ 【古典】素数 p が x² + y² と書けるのは、p = 2 か、p を 4 で割って 1 余るときだけ。
// 「書けるかどうか」が「ある数 m で割った余り」だけで決まる。形を x² + xy + y² や x² + 2y² に変えると、m は 3 や 8 に変わる。
// 素数を「m で割った余り」の列に並べ、書ける素数を金色にする。どの列も一色になる m を探そう
// 1〜6 形を選ぶ　← → 割る数 m　S 画像を保存
// ============================================

const PMAX03 = 500;                      // ★ 調べる素数の上限
const FORMS03 = [[1, 0, 1], [1, 1, 1], [1, 0, 2], [1, 0, 3], [1, 1, 2], [1, 0, 5]];   // ★ 形 ax² + bxy + cy² の [a, b, c]
let which03 = 0, m03 = 3;                // ★ 最初の形と、割る数 m
let plist03 = [], rep03 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  plist03 = primesBelow(PMAX03);
  rep03 = FORMS03.map((f) => { let r = repCounts(f, PMAX03); return plist03.map((p) => r[p] > 0); });
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function columnKinds(f, m, pmax) {       // 余りごとに：その列の素数が「全部書ける」1、「全部書けない」−1、「まざる」0、「素数なし」2
  let r = repCounts(f, pmax), kinds = new Array(m).fill(2);
  for (let p of primesBelow(pmax)) { let k = p % m, v = r[p] > 0 ? 1 : -1; kinds[k] = kinds[k] === 2 ? v : kinds[k] === v ? v : 0; }
  return kinds;
}
function isPure(f, m, pmax) { return columnKinds(f, m, pmax).every((k) => k !== 0); }
function smallestPure(f, pmax) { for (let m = 2; m <= 60; m++) if (isPure(f, m, pmax)) return m; return -1; }

function draw() {
  nightBg();
  hudTitle('どの素数が書けるか：余りで決まる規則を探す', '1〜6 形を選ぶ　← → 割る数 m　S 画像を保存');
  let f = FORMS03[which03], kinds = columnKinds(f, m03, PMAX03), pure = kinds.every((k) => k !== 0);
  FORMS03.forEach((g, i) => {
    let x = 30 + i * 200; stroke(...(i === which03 ? GOLD : LINEC)); strokeWeight(i === which03 ? 2 : 1); fill(...PANEL); rect(x, 92, 188, 34, 6);
    noteC((i + 1) + '：' + formStr(g), x + 94, 109, i === which03 ? GOLD : DIMC, 15);
  });
  note('素数 p < ' + PMAX03 + ' を、p を m = ' + m03 + ' で割った余りの列に並べる。金色 = p = ' + formStr(f) + ' と書ける、灰色 = 書けない', 30, 156, INK, 15);
  let x0 = 30, wAll = width - 60, cw = wAll / m03, per = Math.max(1, Math.floor((cw - 6) / 38)), y0 = 200;
  for (let r = 0; r < m03; r++) {
    let x = x0 + r * cw, k = kinds[r];
    noStroke(); fill(...(k === 0 ? [70, 36, 52] : PANEL)); rect(x + 2, y0 - 26, cw - 4, height - y0 - 66, 5);
    noteC('余り ' + r, x + cw / 2, y0 - 12, INK, cw < 50 ? 11 : 13);
    noteC(k === 1 ? '全部 ○' : k === -1 ? '全部 ×' : k === 0 ? 'まざる' : '—', x + cw / 2, height - 108, k === 1 ? GOLD : k === 0 ? ROSE : DIMC, cw < 50 ? 10 : 13);
  }
  let cnt = new Array(m03).fill(0);
  plist03.forEach((p, i) => {
    let r = p % m03, c = cnt[r]++, x = x0 + r * cw + (cw - per * 38) / 2 + (c % per) * 38, y = y0 + 8 + Math.floor(c / per) * 20, on = rep03[which03][i];
    if (y > height - 130) return;
    noStroke(); fill(...(on ? GOLD : [52, 56, 100])); rect(x + 1, y, 36, 17, 3);
    noteC(String(p), x + 19, y + 9, on ? NIGHT : DIMC, 12);
  });
  noteC(pure ? '✓ m = ' + m03 + ' なら、どの列も一色：書けるかどうかは「' + m03 + ' で割った余り」で決まる' : 'm = ' + m03 + ' では、赤い列に書ける素数と書けない素数がまざる。← → で m を変えて、全部の列が一色になる m を探そう', width / 2, height - 72, pure ? OKC : ROSE, 16);
  note('【古典】余りで決まるのは特別な形のときだけ。6 番（x² + 5y²）は m = 20 まで行かないと決まらない（同じ判別式 −20 の形がもう 1 つあるため。09・10）', 30, height - 40, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '6') which03 = Number(key) - 1;
  else if (key === RIGHT_ARROW) m03 = Math.min(24, m03 + 1); else if (key === LEFT_ARROW) m03 = Math.max(2, m03 - 1);
  else if (key === 's' || key === 'S') saveCanvas('which_primes', 'png');
  return false;
}

// やってみよう
// 1. 形 1（x² + y²）で m = 3 から始めて、m = 4 にしよう。余り 1 の列は全部金色、余り 3 の列は全部灰色。余り 2 の列には 2 だけ
// 2. 形 2（x² + xy + y²）は m = 3、形 3（x² + 2y²）は m = 8 で決まる。m = 12 や 16 でも一色になるのはなぜ？
// 3. 形 5（x² + xy + 2y²）の m を探そう（ヒント：b² − 4ac = −7）
// 4. 形 6（x² + 5y²）は m = 4, 5, 10 ではだめで、m = 20 で初めて一色になる。余り 3 と 7 の素数はどこへ行った？（09 で 2x² + 2xy + 3y² を見る）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ps = primesBelow(500), rr = FORMS03.map((f) => repCounts(f, 500)), ok = [true, true, true, true, true, true];
  for (let p of ps) {
    if ((rr[0][p] > 0) !== (p === 2 || p % 4 === 1)) ok[0] = false;
    if ((rr[1][p] > 0) !== (p === 3 || p % 3 === 1)) ok[1] = false;
    if ((rr[2][p] > 0) !== (p === 2 || p % 8 === 1 || p % 8 === 3)) ok[2] = false;
    if ((rr[3][p] > 0) !== (p === 3 || p % 3 === 1)) ok[3] = false;
    if ((rr[4][p] > 0) !== (p === 7 || p % 7 === 1 || p % 7 === 2 || p % 7 === 4)) ok[4] = false;
    if ((rr[5][p] > 0) !== (p === 5 || p % 20 === 1 || p % 20 === 9)) ok[5] = false;
  }
  check('素数 p < 500（' + ps.length + ' 個）：p = x² + y² ⇔ p = 2 か p ≡ 1 (mod 4)', ok[0] && ps.length === 95);
  check('p = x² + xy + y² ⇔ p = 3 か p ≡ 1 (mod 3)', ok[1]);
  check('p = x² + 2y² ⇔ p = 2 か p ≡ 1, 3 (mod 8)', ok[2]);
  check('p = x² + 3y² ⇔ p = 3 か p ≡ 1 (mod 3)、p = x² + xy + 2y² ⇔ p = 7 か p ≡ 1, 2, 4 (mod 7)', ok[3] && ok[4]);
  check('p = x² + 5y² ⇔ p = 5 か p ≡ 1, 9 (mod 20)', ok[5]);
  let sm = FORMS03.map((f) => smallestPure(f, 500));
  check('どの列も一色になるいちばん小さい m は、形の順に 4, 3, 8, 3, 7, 20（計算結果 ' + sm.join(', ') + '）', sm.join() === '4,3,8,3,7,20');
  check('x² + y² は m = 3 では決まらない（余り 1 の列に 7 と 13 がまざる）', !isPure([1, 0, 1], 3, 500) && rr[0][7] === 0 && rr[0][13] > 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「テータ関数の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の格子：深い藍の地、やわらかい白の文字、金と水色のしるし）
const NIGHT = [17, 19, 46];              // 背景（夜の藍）
const INK = [234, 236, 247];             // 文字（やわらかい白）
const GOLD = [244, 200, 92], AQUA = [96, 216, 208], ROSE = [246, 138, 156], OKC = [130, 224, 154], BADC = [255, 120, 110];
const DIMC = [160, 165, 202], PANEL = [27, 30, 66], LINEC = [64, 69, 122];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function fmtE(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (v === 0) return '0'; return v.toExponential(d === undefined ? 1 : d).replace('e-', ' × 10^−').replace('e+', ' × 10^'); }
function nightBg() { background(...NIGHT); }
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...GOLD); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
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
// ---- 整数の道具（どれも 2^53 より小さい整数だけを使うので、JavaScript の数でも正確）
function gcdN(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function divisorsOf(n) { let d = []; for (let k = 1; k * k <= n; k++) if (n % k === 0) { d.push(k); if (k * k !== n) d.push(n / k); } return d.sort((x, y) => x - y); }
function isPrimeN(n) { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true; }
function primesBelow(n) { let o = []; for (let k = 2; k < n; k++) if (isPrimeN(k)) o.push(k); return o; }
function r2Brute(n) {                  // x² + y² = n となる整数の組 (x, y) を全部数える（符号と順番も区別）
  let c = 0, m = Math.floor(Math.sqrt(n)) + 1;
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) if (x * x + y * y === n) c++;
  return c;
}
function r2Table(N) {                  // r2(0)…r2(N) をまとめて数える
  let t = new Array(N + 1).fill(0), m = Math.floor(Math.sqrt(N));
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) { let s = x * x + y * y; if (s <= N) t[s]++; }
  return t;
}
function r2Jacobi(n) {                 // ヤコビの公式：4 ×（4 で割って 1 余る約数の数 − 3 余る約数の数）
  let d1 = 0, d3 = 0; for (let d of divisorsOf(n)) { if (d % 4 === 1) d1++; else if (d % 4 === 3) d3++; }
  return 4 * (d1 - d3);
}
function r4Jacobi(n) { let s = 0; for (let d of divisorsOf(n)) if (d % 4 !== 0) s += d; return 8 * s; }   // 8 ×（4 で割れない約数の和）
// ---- 二次形式 ax² + bxy + cy²（判別式 D = b² − 4ac < 0）
function reducedForms(D) {             // 簡約された原始的な形式を全部：−a < b ≤ a ≤ c、a = c なら b ≥ 0、gcd(a, b, c) = 1
  let out = [];
  if (D >= 0 || (((D % 4) + 4) % 4 !== 0 && ((D % 4) + 4) % 4 !== 1)) return out;
  for (let a = 1; 3 * a * a <= -D; a++) for (let b = -a + 1; b <= a; b++) {
    let num = b * b - D; if (num % (4 * a) !== 0) continue;
    let c = num / (4 * a); if (c < a || (a === c && b < 0)) continue;
    if (gcdN(gcdN(a, b), c) === 1) out.push([a, b, c]);
  }
  return out;
}
function repCounts(f, N) {             // r[n] = 形式 f が n を表す (x, y) の組の数（n = 0…N）。4a·Q = (2ax + by)² + |D|y² を使って範囲を決める
  let [a, b, c] = f, r = new Array(N + 1).fill(0), Dm = 4 * a * c - b * b, ym = Math.floor(Math.sqrt(4 * a * N / Dm)) + 1;
  for (let y = -ym; y <= ym; y++) {
    let xm = Math.floor((Math.sqrt(4 * a * N) + Math.abs(b * y)) / (2 * a)) + 1;
    for (let x = -xm; x <= xm; x++) { let v = a * x * x + b * x * y + c * y * y; if (v <= N) r[v]++; }
  }
  return r;
}
function formStr(f) {
  let [a, b, c] = f, s = (a === 1 ? '' : a) + 'x²';
  if (b !== 0) s += (b < 0 ? ' − ' : ' + ') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'xy';
  return s + ' + ' + (c === 1 ? '' : c) + 'y²';
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
