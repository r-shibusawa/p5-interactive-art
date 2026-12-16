// ============================================
// 15 自分の手で確かめる 🎨 ─ このブロック（シリーズ 89〜95）に出てきた「小さな恒等式」を 6 つ集めた。数を自分で入れて、両辺を計算させる。
//   ① 積公式 |n| × Π|n|_p = 1　② W = 凸包の周の半分 = (π/2) × 平均の幅　③ [[1, 1], [1, 1 + p]] → diag(1, p)
//   ④ r₂(n) = 4·(d₁(n) − d₃(n))　⑤ b^m ≡ b (mod q)（m は q のべき）　⑥ Z·X = ω·X·Z
// 両辺が合った数を Enter で記録すると、その数から決まる小さな模様が下に 1 つ増える。
// 【古典】6 つとも古典的な恒等式。これらは 2 つの証明の部品の「いちばん小さい例」で、証明そのものではない。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// ↑ ↓ 恒等式を選ぶ（クリックでも）　← → 数を ±1　数字キー 数を打つ　Backspace 1 文字消す　Enter 記録する　C 模様を消す　S 画像を保存
// ============================================

const NAMES15 = ['① 積公式', '② W = 周の半分', '③ 成分には見えない p', '④ 2 つの平方の和', '⑤ b^m ≡ b (mod q)', '⑥ ZX = ωXZ'];
const HOME15 = ['シリーズ 91 の 01', 'シリーズ 90 の 02・03', 'シリーズ 91 の 05', 'シリーズ 93 の 02', 'シリーズ 92 の 09', 'シリーズ 94 の 01'];
const N_MIN15 = [1, 1, 2, 1, 0, 0], N_MAX15 = [999999, 9999, 9999, 5000, 999999, 99];   // ★ 入れられる数の範囲
const ODD_P15 = [3, 5, 7, 11, 13];
let card15 = 0, vals15 = [360, 7, 5, 65, 10, 0], typing15 = '', done15 = [], cache15 = {};

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- ① 積公式：n を素因数分解し、n × Π p^(−v) がちょうど 1 になることを分数で確かめる
function factorize15(n) { let out = []; for (let p = 2; p * p <= n; p++) if (n % p === 0) { let v = 0; while (n % p === 0) { n /= p; v++; } out.push([p, v]); } if (n > 1) out.push([n, 1]); return out; }
function evalProduct15(n) {
  let fs = factorize15(n), acc = fr(n); for (let [p, v] of fs) acc = frMul(acc, fr(1n, powB(p, v)));
  return { ok: frEq(acc, fr(1)), lines: [n + ' = ' + (fs.length ? fs.map(([p, v]) => p + (v > 1 ? '^' + v : '')).join(' · ') : '1'), '|n| × Π|n|_p = ' + n + ' × ' + (fs.length ? fs.map(([p, v]) => '1/' + Math.pow(p, v)).join(' × ') : '1'), '= ' + frStr(acc)] };
}
// ---- ② W：種 n から作った点の凸包の周の半分と、(π/2) × 方向ごとの幅の平均
function pointsFromSeed15(n) { seedRng(1500 + n); let k = 3 + rndInt(4), pts = []; for (let i = 0; i < k; i++) pts.push([rndIntIn(-5, 5), rndIntIn(-5, 5)]); return pts; }
function hullOf15(pts) {                 // 凸包（アンドリューの方法）
  let P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
  if (P.length < 3) return P;
  let cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (let p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { let p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function halfPerimeter15(pts) { let H = hullOf15(pts), s = 0; if (H.length < 2) return 0; for (let i = 0; i < H.length; i++) { let a = H[i], b = H[(i + 1) % H.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s / 2; }
function meanWidthSide15(pts) {          // (π/2) × 幅の平均（方向を 8192 通り）。凸包は使わない
  let K = 8192, s = 0;
  for (let k = 0; k < K; k++) { let a = Math.PI * k / K, c = Math.cos(a), sn = Math.sin(a), lo = Infinity, hi = -Infinity; for (let p of pts) { let t = p[0] * c + p[1] * sn; if (t < lo) lo = t; if (t > hi) hi = t; } s += hi - lo; }
  return (Math.PI / 2) * s / K;
}
function evalWidth15(n) { let pts = pointsFromSeed15(n), a = halfPerimeter15(pts), b = meanWidthSide15(pts); return { ok: Math.abs(a - b) < 1e-6, pts, lines: ['点（種 ' + n + '）：' + pts.map((p) => '(' + p + ')').join(' '), '凸包の周の半分 = ' + a.toFixed(7), '(π/2) × 幅の平均 = ' + b.toFixed(7)] }; }
// ---- ③ U = [[1, 1], [1, 1 + p]] に「2 行目 − 1 行目」「2 列目 − 1 列目」をすると diag(1, p)
function evalHidden15(p) {
  let P = BigInt(p), U = [[1n, 1n], [1n, 1n + P]], A = [U[0].slice(), [U[1][0] - U[0][0], U[1][1] - U[0][1]]], B = A.map((r) => [r[0], r[1] - r[0]]);
  let unitEntries = U.every((r) => r.every((x) => bgcd(x, P) === 1n || x === 1n));
  return { ok: B[0][0] === 1n && B[0][1] === 0n && B[1][0] === 0n && B[1][1] === P && detB(U) === P, unitEntries, lines: ['U = [[1, 1], [1, ' + (1n + P) + ']]　行列式 = ' + detB(U), '行と列を引く → [[' + B[0] + '], [' + B[1] + ']]', unitEntries ? '成分はどれも p と互いに素（p は見えない）' : '（1 + p と p はいつも互いに素）'] };
}
// ---- ④ r₂(n)：x² + y² = n の整数の組の数 = 4 ×（4 で割って 1 余る約数の数 − 3 余る約数の数）
function countTwoSquares15(n) { let c = 0, r = intSqrt(n); for (let x = -r; x <= r; x++) { let y2 = n - x * x, y = intSqrt(y2); if (y * y === y2) c += y === 0 ? 1 : 2; } return c; }
function divisorDiff15(n) { let d1 = 0, d3 = 0; for (let d = 1; d <= n; d++) if (n % d === 0) { if (d % 4 === 1) d1++; else if (d % 4 === 3) d3++; } return [d1, d3]; }
function evalSquares15(n) { let r = countTwoSquares15(n), [d1, d3] = divisorDiff15(n); return { ok: r === 4 * (d1 - d3), lines: ['数え上げ：r₂(' + n + ') = ' + r, '約数：d₁ = ' + d1 + '、d₃ = ' + d3, '4·(d₁ − d₃) = ' + 4 * (d1 - d3)] }; }
// ---- ⑤ フェルマーの小定理：m が q のべきなら b^m ≡ b (mod q)
function evalFrobenius15(b) { let q = [3, 5, 7, 11][b % 4], k = 1 + (b % 3), m = powB(q, k), lhs = modPowB(BigInt(b), m, BigInt(q)), rhs = BigInt(b) % BigInt(q); return { ok: lhs === rhs, q, k, lines: ['b = ' + b + '、q = ' + q + '、m = q^' + k + ' = ' + m, 'b^m を q で割った余り = ' + lhs, 'b を q で割った余り = ' + rhs] }; }
// ---- ⑥ p 次元の「ずらす」X と「波をかける」Z：Z·X = ω·X·Z（ω = e^(2πi/p)）。(行列の成分を全部くらべる)
function evalShift15(n) {
  let p = ODD_P15[n % 5], worst = 0, cnt = 0;
  // X e_j = e_(j+1)、Z e_j = ω^j e_j。成分 (i, j)：(ZX) = ω^i·[i = j + 1]、(ωXZ) = ω^(j+1)·[i = j + 1]
  for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) {
    let on = i === (j + 1) % p ? 1 : 0, a1 = 2 * Math.PI * i / p, zx = [on * Math.cos(a1), on * Math.sin(a1)];
    let xz = [on * Math.cos(2 * Math.PI * j / p), on * Math.sin(2 * Math.PI * j / p)], w = [Math.cos(2 * Math.PI / p), Math.sin(2 * Math.PI / p)], wxz = [w[0] * xz[0] - w[1] * xz[1], w[0] * xz[1] + w[1] * xz[0]];
    worst = Math.max(worst, Math.hypot(zx[0] - wxz[0], zx[1] - wxz[1])); cnt += on;
  }
  return { ok: worst < 1e-12 && cnt === p, p, lines: ['p = ' + p + '（数 ' + n + ' を 5 で割った余りで決める）', 'Z·X と ω·X·Z の成分の差の最大 = ' + worst.toExponential(1), 'X^p = Z^p = 単位行列、ω^p = 1'] };
}
const EVALS15 = [evalProduct15, evalWidth15, evalHidden15, evalSquares15, evalFrobenius15, evalShift15];
function evalCard15(c, n) { let k = c + ':' + n; if (!cache15[k]) cache15[k] = EVALS15[c](n); return cache15[k]; }
function recordCard15() { let k = card15 + ':' + vals15[card15]; if (evalCard15(card15, vals15[card15]).ok && done15.indexOf(k) < 0) { done15.push(k); if (done15.length > 96) done15.shift(); } }
function drawMotif15(key, x, y, r) {     // 記録した（恒等式, 数）から決まる小さな模様
  let parts = key.split(':'), c = Number(parts[0]), n = Number(parts[1]); seedRng(15000 + c * 100003 + n);
  let petals = 3 + rndInt(7), inner = rndRange(0.25, 0.6), twist = rndRange(0, Math.PI), col = [COBALT, INK, MADDER][c % 3];
  noFill(); stroke(...col); strokeWeight(1.3); beginShape();
  for (let k = 0; k <= 2 * petals; k++) { let a = twist + Math.PI * k / petals, rr = r * (k % 2 ? inner : 1); vertex(x + rr * Math.cos(a), y + rr * Math.sin(a)); }
  endShape(); noStroke(); fill(...col); circle(x, y, 3 + (c < 3 ? 2 : 0));
}

function draw() {
  paperBg();
  hudTitle('自分の手で確かめる：数を入れて、両辺を計算させる', '↑ ↓ 恒等式を選ぶ（クリックでも）　← → 数を ±1　数字キー 数を打つ　Backspace 1 文字消す　Enter 記録する　C 模様を消す　S 画像を保存');
  tierLine('【古典】6 つとも古典的な恒等式。2 つの証明の部品の「いちばん小さい例」で、証明そのものではない');
  let cw = (width - 60 - 32) / 3, ch = 196;
  for (let c = 0; c < 6; c++) {
    let x = 30 + (c % 3) * (cw + 16), y = 100 + Math.floor(c / 3) * (ch + 12), on = c === card15, R = evalCard15(c, vals15[c]);
    panelBox(x, y, cw, ch, on ? INK : null);
    note(NAMES15[c], x + 14, y + 28, INK, 17); textSize(12); note(HOME15[c], x + cw - textWidth(HOME15[c]) - 14, y + 26, DIMC, 12);
    let shown = on && typing15.length ? typing15 + '｜' : String(vals15[c]);
    note('数 = ' + shown, x + 14, y + 58, on ? [COBALT, INK, MADDER][c % 3] : DIMC, 18);
    let yy = y + 86; for (let s of R.lines) { yy = para(s, x + 14, yy, cw - 28, INK, 13, 20) + 2; }
    note(R.ok ? '両辺が合った ✓' : '合わない ✗', x + 14, y + ch - 14, R.ok ? OKC : BADC, 15);
    if (done15.indexOf(c + ':' + vals15[c]) >= 0) { textSize(12); note('記録ずみ', x + cw - 70, y + ch - 14, DIMC, 12); }
    if (c === 1 && R.pts) { let H = hullOf15(R.pts), ox = x + cw - 66, oy = y + ch - 66, sc = 5; stroke(...COBALT); strokeWeight(1.5); noFill(); if (H.length >= 2) { beginShape(); for (let p of H) vertex(ox + p[0] * sc, oy - p[1] * sc); endShape(CLOSE); } noStroke(); fill(...INK); for (let p of R.pts) circle(ox + p[0] * sc, oy - p[1] * sc, 5); }
  }
  // 模様の庭
  let gy = 100 + 2 * (ch + 12) + 8, slot = 44, cols = Math.max(1, Math.floor((width - 60) / slot)), rowsMax = Math.max(1, Math.floor((height - gy - 40) / slot));
  note('記録した模様：' + done15.length + ' 個（Enter で、いま選んでいる恒等式と数を記録）', 30, gy + 6, INK, 14);
  let first = Math.max(0, done15.length - cols * rowsMax);
  for (let i = first; i < done15.length; i++) { let k = i - first; drawMotif15(done15[i], 30 + slot / 2 + (k % cols) * slot, gy + 20 + slot / 2 + Math.floor(k / cols) * slot, slot * 0.42); }
  drawSelfTest();
}
function setVal15(v) { vals15[card15] = clampv(Math.round(v), N_MIN15[card15], N_MAX15[card15]); }
function mousePressed() {
  let cw = (width - 60 - 32) / 3, ch = 196;
  for (let c = 0; c < 6; c++) if (hitBox(30 + (c % 3) * (cw + 16), 100 + Math.floor(c / 3) * (ch + 12), cw, ch)) { card15 = c; typing15 = ''; }
}
function keyPressed() {
  if (key === UP_ARROW) { card15 = (card15 + 5) % 6; typing15 = ''; }
  else if (key === DOWN_ARROW) { card15 = (card15 + 1) % 6; typing15 = ''; }
  else if (key === RIGHT_ARROW) { typing15 = ''; setVal15(vals15[card15] + 1); }
  else if (key === LEFT_ARROW) { typing15 = ''; setVal15(vals15[card15] - 1); }
  else if (key >= '0' && key <= '9' && key.length === 1) { if (typing15.length < 6) typing15 += key; setVal15(Number(typing15)); }
  else if (key === BACKSPACE) { typing15 = typing15.slice(0, -1); if (typing15.length) setVal15(Number(typing15)); }
  else if (key === ENTER) { typing15 = ''; recordCard15(); }
  else if (key === 'c' || key === 'C') done15 = [];
  else if (key === 's' || key === 'S') saveCanvas('check_it_yourself', 'png');
  return false;
}

// やってみよう
// 1. ① に自分の誕生日（たとえば 1225）を入れよう。素因数分解と、積がちょうど 1 になることを確かめよう
// 2. ④ で r₂(n) = 0 になる n を 3 つさがそう。それらの素因数に共通することは？（シリーズ 93 の 03）
// 3. ⑤ で b を 1 ずつ増やそう。q と m が変わっても、いつも余りが合う。なぜ？（フェルマーの小定理）
// 4. 30 個の模様を集めて、S で保存しよう。どの恒等式の模様がいちばん多い？ 自分の「確かめた記録」として題をつけよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(9515); let ins = []; for (let c = 0; c < 6; c++) { let a = []; for (let t = 0; t < 100; t++) a.push(rndIntIn(N_MIN15[c], c === 0 || c === 4 ? 99999 : c === 1 ? 300 : N_MAX15[c])); ins.push(a); }
  for (let c = 0; c < 6; c++) { let bad = 0; for (let n of ins[c]) if (!EVALS15[c](n).ok) bad++; check(NAMES15[c] + '：種つきの 100 個の数で両辺が合う', bad === 0 && ins[c].length === 100); }
  check('① 360 = 2³·3²·5、④ r₂(65) = 16、r₂(3) = 0、r₂(25) = 12', factorize15(360).join(';') === '2,3;3,2;5,1' && countTwoSquares15(65) === 16 && countTwoSquares15(3) === 0 && countTwoSquares15(25) === 12);
  check('② 手計算の例：3-4-5 の直角三角形 → 周の半分 6、正方形（1 辺 2）→ 4、線分（長さ 5）→ 5', near(halfPerimeter15([[0, 0], [3, 0], [0, 4]]), 6, 1e-12) && near(halfPerimeter15([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]]), 4, 1e-12) && near(halfPerimeter15([[0, 0], [3, 4]]), 5, 1e-12) && near(meanWidthSide15([[0, 0], [3, 4]]), 5, 1e-6));
  check('こわれた式は「合わない」と出る：r₂(n) = 8·(d₁ − d₃) は n = 5 で合わない、b^(q+1) ≡ b は b = 2、q = 5 で合わない', countTwoSquares15(5) !== 8 * (divisorDiff15(5)[0] - divisorDiff15(5)[1]) && modPowB(2n, 6n, 5n) !== 2n);
  check('模様は（恒等式, 数）で決まり、記録は重ならない', (() => { let keep = done15.slice(), c0 = card15; card15 = 0; recordCard15(); recordCard15(); let ok = done15.length === keep.length + 1; done15 = keep; card15 = c0; return ok; })());
  check('はじめの状態はそのまま', card15 === 0 && vals15.join(',') === '360,7,5,65,10,0' && done15.length === 0);
  cache15 = {};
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
// ---- 整数の道具（ふつうの数で足りる範囲）
function isPrimeN(n) { if (n < 2) return false; for (let q = 2; q * q <= n; q++) if (n % q === 0) return false; return true; }
function primeListUpTo(n) { let out = []; for (let k = 2; k <= n; k++) if (isPrimeN(k)) out.push(k); return out; }
function vpInt(n, p) { n = Math.abs(n); if (n === 0) return Infinity; let v = 0; while (n % p === 0) { n /= p; v++; } return v; }   // 付値：n が p で何回割れるか
function legendreV(a, p) { let s = 0; for (let q = p; q <= a; q *= p) s += Math.floor(a / q); return s; }               // v_p(a!) = Σ_e ⌊a / p^e⌋
function legendreOdd(a, p) { let s = 0, e = 1; for (let q = p; q <= a; q *= p, e++) if (e & 1) s += Math.floor(a / q); return s; }   // e が奇数の項だけ
function intSqrt(n) { let r = Math.floor(Math.sqrt(n)); while (r * r > n) r--; while ((r + 1) * (r + 1) <= n) r++; return r; }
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
