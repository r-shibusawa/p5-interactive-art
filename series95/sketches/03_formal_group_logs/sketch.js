// ============================================
// 03 対数の分母 ─ 「a 回微分」= a! ×（a 次の係数）。a! は p でたくさん割れる（02）が、係数の分母がそれを食べてしまう。
// 高さ 1（乗法群）：対数 Σ (−1)^(n+1) X^n / n の分母には p, p², p³, … が全部出る。逆の級数 e^z − 1 の係数は 1/a! で、a! を全部食べる。
// 高さ 2：対数 X + X^(p²)/p + X^(p⁴)/p² + … は p^(2j) 次でやっと p^j。逆の級数の分母は少なく、a! × 係数 には p が γ_p·(a − 1) 回ぶん残る。
// 【古典】級数の計算（BigInt の分数で正確に）。【読み】Eto の解説では、テータの塔の証明は高さ 1 では割り切れが残らないので高さ 2 の形式群を使う、と説明されている。これはその模型。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// 1 2 3 素数 p（2, 3, 5）　← → a を動かす　S 画像を保存
// ============================================

const P_LIST3 = [2, 3, 5];               // 素数の候補
const K_LIST3 = [40, 14, 5];             // ★ 逆の級数を何項まで計算するか（a = 1 + k(p² − 1)、k = 0〜K）
let pi3 = 0, k3 = 8, table3 = [];        // table3[pi] = k ごとの { a, vFact, eat2, left2 }

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  for (let i = 0; i < P_LIST3.length; i++) table3.push(makeTable3(P_LIST3[i], K_LIST3[i]));
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 分数を係数にもつ多項式（k 次まで）
function polyOne3(K) { let o = []; for (let i = 0; i <= K; i++) o.push(fr(i === 0 ? 1 : 0)); return o; }
function polyMul3(A, B, K) {
  let C = []; for (let i = 0; i <= K; i++) C.push(fr(0));
  for (let i = 0; i <= K; i++) { if (A[i][0] === 0n) continue; for (let j = 0; i + j <= K; j++) if (B[j][0] !== 0n) C[i + j] = frAdd(C[i + j], frMul(A[i], B[j])); }
  return C;
}
function polyPow3(A, n, K) { let R = polyOne3(K), B = A; while (n > 0) { if (n & 1) R = polyMul3(R, B, K); n >>= 1; if (n) B = polyMul3(B, B, K); } return R; }
// 高さ 2 の対数 z = X + X^(p²)/p + X^(p⁴)/p² + … の逆 X = z·E(w)、w = z^(p² − 1)。E の係数を k = 0〜K まで求める
// X^(p^(2j)) = z · w^((p^(2j) − 1)/(p² − 1)) · E(w)^(p^(2j)) なので、E = 1 − Σ_j p^(−j) w^(…) E^(p^(2j)) をくり返し代入する
function expSeriesH2(p, K) {
  let N = p * p - 1, E = polyOne3(K);
  for (let it = 0; it <= K; it++) E = residualH2(p, K, E, true);
  return E;
}
function residualH2(p, K, E, next) {     // next = true：次の近似 E を返す。false：z = log(X) からのずれ（全部 0 のはず）を返す
  let N = p * p - 1, R = polyOne3(K);
  for (let j = 1; ; j++) {
    let sh = (Math.pow(p, 2 * j) - 1) / N; if (sh > K) break;
    let P = polyPow3(E, Math.pow(p, 2 * j), K - sh), c = fr(1n, powB(p, j));
    for (let i = 0; i + sh <= K; i++) R[i + sh] = frSub(R[i + sh], frMul(P[i], c));
  }
  if (next) return R;
  return R.map((r, i) => frSub(r, E[i]));
}
function makeTable3(p, K) {
  let E = expSeriesH2(p, K), N = p * p - 1, out = [];
  for (let k = 0; k <= K; k++) { let a = 1 + k * N, vf = legendreV(a, p), ve = vpFr(E[k], p); out.push({ a, vFact: vf, eat2: -ve, left2: vf + ve, coef: E[k] }); }
  return out;
}
function logCoefH1(n) { return fr(n % 2 ? 1 : -1, n); }                  // 乗法群の対数の X^n の係数
function logCoefH2(n, p) { let j = 0, q = 1; while (q < n) { q *= p * p; j++; } return q === n ? fr(1n, powB(p, j)) : fr(0); }   // 高さ 2 の対数の X^n の係数

function draw() {
  paperBg();
  let p = P_LIST3[pi3], T = table3[pi3], K = T.length - 1, kk = Math.min(k3, K), row = T[kk], N = p * p - 1;
  hudTitle('対数の分母：a! のうち、どれだけが食べられ、どれだけ残るか', '1 2 3 素数 p（2, 3, 5）　← → a を動かす　S 画像を保存');
  tierLine('【古典】級数の正確な計算　【読み】高さ 2 が必要になる理由の模型（Eto の解説による説明をもとにした、この教材の計算）');
  // 上：対数の係数の分母（n 次の係数の分母が p で何回割れるか）
  let nMax = Math.min(p * p * p * p, 81), bx = 60, bw = width - 120, by = 190, cw = bw / nMax;
  note('対数の X^n の係数の分母が p = ' + p + ' で割れる回数（n = 1〜' + nMax + '）', bx, 118, INK, 15);
  for (let h = 0; h < 2; h++) {
    let y0 = by + h * 62, col = h === 0 ? INK : MADDER;
    note(h === 0 ? '高さ 1：1/n' : '高さ 2：p^(2j) 次に 1/p^j', bx, y0 - 34, col, 13);
    stroke(...LINEC); strokeWeight(1); line(bx, y0, bx + bw, y0);
    for (let n = 1; n <= nMax; n++) {
      let c = h === 0 ? logCoefH1(n) : logCoefH2(n, p), v = c[0] === 0n ? 0 : vpBig(c[1], p);
      if (v > 0) { noStroke(); fill(...col); rect(bx + (n - 1) * cw + 1, y0 - v * 7, Math.max(2, cw - 2), v * 7); if (cw > 9 || v >= 2 || h === 1) noteC(String(n), bx + (n - 0.5) * cw, y0 + 13, DIMC, 10); }
    }
  }
  // 下：a! × 係数 の p で割れる回数
  let g = { x: 80, y: 330, w: width - 540, h: height - 330 - 80, x0: 0, x1: T[K].a, y0: 0, y1: Math.max(4, T[K].vFact) };
  plotAxes(g, 'a = 1 + k·(p² − 1)', 'p で割れる回数', [0, T[Math.floor(K / 2)].a, T[K].a], [0, Math.round(g.y1 / 2), g.y1]);
  let xs = T.map((r) => r.a);
  drawCurve(g, xs, T.map((r) => r.vFact), DIMC, 2); drawCurve(g, xs, T.map((r) => r.left2), MADDER, 2.5); drawCurve(g, xs, T.map(() => 0), INK, 2.5);
  for (let r of T) { noStroke(); fill(...MADDER); circle(gX(g, r.a), gY(g, r.left2), 5); fill(...DIMC); circle(gX(g, r.a), gY(g, r.vFact), 4); }
  stroke(...INK); strokeWeight(1); line(gX(g, row.a), g.y, gX(g, row.a), g.y + g.h);
  legend(g.x + 16, g.y + 20, [[DIMC, 'a! が p で割れる回数 v_p(a!)'], [MADDER, '高さ 2：a! × 係数 に残る回数'], [INK, '高さ 1：a! × (1/a!) = 1 → 残り 0']]);
  let rx = width - 420, ry = 330; panelBox(rx, ry, 390, height - ry - 80);
  note('p = ' + p + '、a = ' + row.a + '（k = ' + kk + '）', rx + 16, ry + 30, INK, 18);
  note('v_p(a!) = ' + row.vFact, rx + 16, ry + 62, DIMC, 15);
  note('高さ 1：分母が食べる ' + row.vFact + ' → 残り 0', rx + 16, ry + 92, INK, 15);
  note('高さ 2：分母が食べる ' + row.eat2 + ' → 残り ' + row.left2, rx + 16, ry + 118, MADDER, 15);
  note('γ_p·(a − 1) = ' + p + '/' + N + ' × ' + (row.a - 1) + ' = ' + p * kk, rx + 16, ry + 144, MADDER, 15);
  let cs = frStr(row.coef); if (cs.length > 40) cs = cs.slice(0, 18) + '…' + cs.slice(-18);
  note('z^a の係数 = ' + cs, rx + 16, ry + 174, DIMC, 12);
  para('計算した範囲では、高さ 2 の残りはちょうど γ_p·(a − 1) = p·k。分母が食べる分は a/(p² − 1) くらいで、a/(p − 1) − a/(p² − 1) = γ_p·a となる。', rx + 16, ry + 204, 358, DIMC, 13, 21);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { pi3 = Number(key) - 1; k3 = Math.min(k3, K_LIST3[pi3]); }
  else if (key === RIGHT_ARROW) k3 = Math.min(K_LIST3[pi3], k3 + 1);
  else if (key === LEFT_ARROW) k3 = Math.max(0, k3 - 1);
  else if (key === 's' || key === 'S') saveCanvas('formal_group_logs', 'png');
  return false;
}

// やってみよう
// 1. 上の図で、高さ 1 の棒（黒）と高さ 2 の棒（赤）の数をくらべよう。p = 3 で n = 81 までに、分母に p が出るのはそれぞれ何か所？
// 2. e^z − 1 = z + z²/2! + z³/3! + … を a 回微分して z = 0 を入れるといくつ？ a! はどこへ行った？
// 3. p = 2 で a を動かし、赤い線の「残り」が 2k になっていることを確かめよう（a = 1 + 3k）
// 4. 残りの傾き γ_p = p/(p² − 1) は、02 のどの階段の傾きと同じ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okA = true, okB = true, cntA = 0;
  for (let p of P_LIST3) for (let n = 1; n <= p * p * p * p; n++) {
    cntA++;
    let c1 = logCoefH1(n); if (vpBig(c1[1], p) !== vpInt(n, p) || babs(c1[0]) !== 1n) okA = false;
    let c2 = logCoefH2(n, p), want = n === 1 ? 0 : n === p * p ? 1 : n === p * p * p * p ? 2 : -1;
    if (want < 0 ? c2[0] !== 0n : !(c2[0] === 1n && c2[1] === powB(p, want))) okB = false;
  }
  check('高さ 1 の対数：X^n の係数は ±1/n、分母は p でちょうど v_p(n) 回割れる（n ≤ p⁴、p = 2, 3, 5、' + cntA + ' 通り）', okA && cntA === 16 + 81 + 625);
  check('高さ 2 の対数：n ≤ p⁴ で 0 でない係数は n = 1, p², p⁴ の 1, 1/p, 1/p² だけ', okB);
  // e^z − 1 が高さ 1 の対数の逆であること：log(1 + (e^z − 1)) = z を 12 次まで分数で
  let D = 12, ex = [fr(0)]; for (let a = 1; a <= D; a++) ex.push(fr(1n, factorialB(a)));
  let acc = []; for (let i = 0; i <= D; i++) acc.push(fr(0));
  let pw = polyOne3(D); for (let n = 1; n <= D; n++) { pw = polyMul3(pw, ex, D); for (let i = 0; i <= D; i++) acc[i] = frAdd(acc[i], frMul(pw[i], logCoefH1(n))); }
  check('高さ 1：対数に e^z − 1 を代入すると z に戻る（12 次まで分数で一致）→ a! × 係数 = 1', acc.every((c, i) => frEq(c, fr(i === 1 ? 1 : 0))));
  let okC = true, okD = true, okE = true, cntC = 0;
  for (let i = 0; i < P_LIST3.length; i++) {
    let p = P_LIST3[i], T = table3[i], E = T.map((r) => r.coef);
    if (!residualH2(p, T.length - 1, E, false).every((c) => c[0] === 0n)) okC = false;
    for (let k = 0; k < T.length; k++) { cntC++; if (T[k].left2 !== p * k) okD = false; if (!(T[k].left2 >= legendreOdd(T[k].a, p) && T[k].eat2 >= 0)) okE = false; let d = T[k].coef[1]; while (d % BigInt(p) === 0n) d /= BigInt(p); if (d !== 1n) okE = false; }
  }
  check('高さ 2：求めた級数を対数に代入すると z に戻る（p = 2, 3, 5、分数で正確に）', okC);
  check('高さ 2：a! × 係数 が p で割れる回数 = p·k = γ_p·(a − 1)（計算した ' + cntC + ' 通り全部）', okD && cntC === 41 + 15 + 6);
  check('高さ 2：残りは 02 の「奇数の項の和」以上で、係数の分母は p のべきだけ', okE);
  check('はじめの状態はそのまま（p = 2、k = 8）', pi3 === 0 && k3 === 8);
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, xs, ys, col, sw) {
  let pts = []; for (let i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
