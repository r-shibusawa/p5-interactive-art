// ============================================
// 00 p 進の大きさ ─ 【古典】（ヘンゼル、1897）
// 素数 p を 1 つ決める。整数 n が p で割れる回数を付値 v_p(n) といい、p 進の大きさを |n|_p = p^(−v_p(n)) と決める。
// p でたくさん割れる数ほど「小さい」。2 つの数の p 進の距離は |m − n|_p。上の木では「同じ枝に長くいる数どうし」が近い。
// 下はふつうの数直線。同じ色 = 選んだ数からの p 進の距離が同じ。素数や割り算の基本はシリーズ 16（暗号への応用はシリーズ 34）
// 1・2・3 素数 p = 2・3・5　クリック / ← → 数を選ぶ　マウスを乗せる 2 つの距離をくらべる　S 画像を保存
// ============================================

const PLIST00 = [2, 3, 5];               // ★ 使う素数
const LEVELS00 = [5, 3, 2];              // ★ 木の深さ（葉の数は p の 深さ 乗：32・27・25）
let pIdx00 = 0, sel00 = 12, leafX00 = [], order00 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  buildTree00();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function vpNum(n, p) { return n === 0 ? Infinity : vpOf(BigInt(n), BigInt(p)); }   // 付値（0 は何回でも割れるので ∞）
function padicAbs(n, p) { return n === 0 ? 0 : Math.pow(p, -vpNum(n, p)); }          // p 進の大きさ
function leafRank(n, p, lv) {            // 葉を左から並べる順番：下の位（p 進の 1 の位）から順に見る
  let r = 0; for (let k = 0; k < lv; k++) { r = r * p + (n % p); n = Math.floor(n / p); }
  return r;
}
function sharedDepth(m, n, p, lv) {      // 木の根から、m と n が同じ枝にいる段数（= 下の位が何桁そろうか）
  let d = 0; while (d < lv && m % p === n % p) { m = Math.floor(m / p); n = Math.floor(n / p); d++; }
  return d;
}
function buildTree00() {
  let p = PLIST00[pIdx00], lv = LEVELS00[pIdx00], cnt = Math.pow(p, lv);
  leafX00 = []; order00 = [];
  for (let n = 0; n < cnt; n++) { leafX00[n] = 60 + ((leafRank(n, p, lv) + 0.5) / cnt) * 1160; order00[leafRank(n, p, lv)] = n; }
  sel00 = Math.min(sel00, cnt - 1);
}
function nodeX00(res, k, p, lv) {        // 段 k の節（p^k で割った余りが res の数の集まり）の x = 下にある葉の平均
  let cnt = Math.pow(p, lv), stepN = Math.pow(p, k), s = 0, c = 0;
  for (let n = res; n < cnt; n += stepN) { s += leafX00[n]; c++; }
  return s / c;
}
function nearCol00(v, lv) {              // 近いほど濃い緑
  let t = clampv(v / lv, 0, 1);
  return [226 - 192 * t, 222 - 110 * t, 200 - 122 * t];
}

function draw() {
  paperBg();
  let p = PLIST00[pIdx00], lv = LEVELS00[pIdx00], cnt = Math.pow(p, lv);
  hudTitle('p 進の大きさ：p でたくさん割れる数ほど「小さい」', '1・2・3 素数 p = 2・3・5　クリック / ← → 数を選ぶ　マウスを乗せる 2 つの距離をくらべる　S 画像を保存', '【古典】');
  let ty = 130, lh = (430 - ty) / lv, hov = -1;
  for (let n = 0; n < cnt; n++) if (Math.abs(mouseX - leafX00[n]) < 580 / cnt && mouseY > 400 && mouseY < 480) hov = n;
  let ly = 600;
  for (let n = 0; n < cnt; n++) if (Math.abs(mouseX - (60 + ((n + 0.5) / cnt) * 1160)) < 580 / cnt && mouseY > ly - 30 && mouseY < ly + 40) hov = n;
  // 木
  for (let k = 0; k < lv; k++) {
    let stepN = Math.pow(p, k);
    for (let res = 0; res < stepN; res++) for (let d = 0; d < p; d++) {
      let child = res + d * stepN, onPath = sel00 % stepN === res && sel00 % (stepN * p) === child;
      stroke(...(onPath ? REDC : DIMC)); strokeWeight(onPath ? 3 : 1.2);
      line(nodeX00(res, k, p, lv), ty + k * lh, nodeX00(child, k + 1, p, lv), ty + (k + 1) * lh);
    }
  }
  for (let k = 0; k < lv; k++) {         // 段の説明（木の線の上に、紙の色の下地をしいて書く）
    let s = 'mod ' + Math.pow(p, k + 1);
    textSize(12); noStroke(); fill(...PAPER, 235); rect(18, ty + (k + 0.5) * lh - 17, textWidth(s) + 10, 20, 4);
    note(s, 22, ty + (k + 0.5) * lh - 3, DIMC, 12);
  }
  noStroke(); fill(...INK); circle(nodeX00(0, 0, p, lv), ty, 9);
  for (let n = 0; n < cnt; n++) {
    let v = n === sel00 ? lv : sharedDepth(n, sel00, p, lv), c = n === sel00 ? REDC : nearCol00(v, lv);
    stroke(...(n === hov ? INK : LINEC)); strokeWeight(n === hov ? 2 : 1); fill(...c); circle(leafX00[n], 446, cnt > 30 ? 26 : 30);
    noteC(String(n), leafX00[n], 446, n === sel00 || v >= lv * 0.5 ? [255, 255, 255] : INK, 12);
  }
  note('木：左から「下の位がそろう順」に並べた 0〜' + (cnt - 1) + '。赤 = 選んだ数 ' + sel00 + '。濃い緑ほど p 進で近い（同じ枝に長くいる）。左の mod = その段で分ける余り', 60, 492, INK, 14);
  // 数直線
  stroke(...INK); strokeWeight(1.5); line(50, ly, 1230, ly);
  for (let n = 0; n < cnt; n++) {
    let x = 60 + ((n + 0.5) / cnt) * 1160, v = n === sel00 ? lv : sharedDepth(n, sel00, p, lv), c = n === sel00 ? REDC : nearCol00(v, lv);
    stroke(...(n === hov ? INK : LINEC)); strokeWeight(n === hov ? 2 : 1); fill(...c); rect(x - 13, ly - 13, 26, 26, 4);
    noteC(String(n), x, ly, n === sel00 || v >= lv * 0.5 ? [255, 255, 255] : INK, 12);
  }
  note('ふつうの数直線：となりの数は、p 進ではたいてい遠い。p^k だけはなれた数が、p 進では近い', 60, ly + 44, INK, 14);
  // 数字
  panelBox(30, 668, 1220, 96);
  let v0 = vpNum(sel00, p);
  note('p = ' + p + '　選んだ数 n = ' + sel00 + '　付値 v_p(n) = ' + (sel00 === 0 ? '∞（0 は何回でも割れる）' : v0) + '　p 進の大きさ |n|_p = ' + (sel00 === 0 ? '0' : v0 === 0 ? '1' : '1 / ' + Math.pow(p, v0)), 46, 696, INK, 16);
  if (hov >= 0 && hov !== sel00) {
    let dv = vpNum(hov - sel00, p);
    note('m = ' + hov + '：ふつうの距離 |m − n| = ' + Math.abs(hov - sel00) + '　　p 進の距離 |m − n|_p = ' + (dv === 0 ? '1' : '1 / ' + Math.pow(p, dv)) + '（m − n は p で ' + dv + ' 回割れる）', 46, 724, GREENC, 16);
  } else note('葉か、数直線の数にマウスを乗せると、選んだ数とのふつうの距離と p 進の距離が出る', 46, 724, DIMC, 15);
  note('例：|72|_2 = 1/8（72 = 2³ × 9）、|72|_3 = 1/9。p 進の三角不等式は強い：|x + y|_p ≤ max(|x|_p, |y|_p)', 46, 750, DIMC, 14);
  drawSelfTest();
}
function mousePressed() {
  let p = PLIST00[pIdx00], cnt = Math.pow(p, LEVELS00[pIdx00]);
  for (let n = 0; n < cnt; n++) {
    if (Math.abs(mouseX - leafX00[n]) < 580 / cnt && mouseY > 400 && mouseY < 480) sel00 = n;
    if (Math.abs(mouseX - (60 + ((n + 0.5) / cnt) * 1160)) < 580 / cnt && mouseY > 570 && mouseY < 640) sel00 = n;
  }
}
function keyPressed() {
  let cnt = Math.pow(PLIST00[pIdx00], LEVELS00[pIdx00]);
  if (key === '1' || key === '2' || key === '3') { pIdx00 = Number(key) - 1; buildTree00(); }
  else if (key === RIGHT_ARROW) sel00 = (sel00 + 1) % cnt;
  else if (key === LEFT_ARROW) sel00 = (sel00 + cnt - 1) % cnt;
  else if (key === 's' || key === 'S') saveCanvas('p_adic_size', 'png');
  return false;
}

// やってみよう
// 1. p = 2 で 0 を選ぼう。濃い緑の数（0 に 2 進で近い数）はどれ？ 16 と 1 では、どちらが 0 に近い？
// 2. p = 3 に変えて 12 を選ぶと、近い数はどう変わる？（12 − m が 3 で何回割れるかを数えよう）
// 3. 数直線でとなりどうしの数（n と n + 1）の p 進の距離は、いつも 1。なぜ？
// 4. ★ LEVELS00 の 2 進の深さを 6 にすると、葉は 64 個。木はどう見える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('|72|_2 = 1/8、|72|_3 = 1/9、|72|_5 = 1', padicAbs(72, 2) === 1 / 8 && near(padicAbs(72, 3), 1 / 9, 1e-15) && padicAbs(72, 5) === 1);
  let okMul = true, okUlt = true, cnt = 0;
  for (let p of PLIST00) for (let x = -40; x <= 40; x++) for (let y = -40; y <= 40; y++) {
    if (x === 0 || y === 0) continue;
    if (vpNum(x * y, p) !== vpNum(x, p) + vpNum(y, p)) okMul = false;
    if (x + y !== 0 && vpNum(x + y, p) < Math.min(vpNum(x, p), vpNum(y, p))) okUlt = false;
    cnt++;
  }
  check('v_p(x·y) = v_p(x) + v_p(y)（' + cnt + ' 組、p = 2, 3, 5）', okMul && cnt > 19000);
  check('強い三角不等式 v_p(x + y) ≥ min(v_p(x), v_p(y))（同じ ' + cnt + ' 組）', okUlt);
  let okTree = true, okPerm = true, pairs = 0;
  for (let k = 0; k < PLIST00.length; k++) {
    let p = PLIST00[k], lv = LEVELS00[k], n = Math.pow(p, lv), seen = new Set();
    for (let a = 0; a < n; a++) { seen.add(leafRank(a, p, lv)); for (let b = 0; b < n; b++) if (a !== b) { pairs++; if (sharedDepth(a, b, p, lv) !== Math.min(lv, vpNum(a - b, p))) okTree = false; } }
    if (seen.size !== n) okPerm = false;
  }
  check('木で同じ枝にいる段数 = v_p(m − n)（全部の組 ' + pairs + '）', okTree && pairs > 2000);
  check('葉の並べ方は 0〜p^L − 1 の並べかえ（重なりなし）', okPerm);
  reportSelfTest();
}

// ==================================================
// ここから下は「台帳の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（帳簿：クリーム色の罫紙、こげ茶の文字、帳簿の緑と赤茶）
const PAPER = [246, 240, 224];           // 背景（帳簿の紙）
const INK = [48, 36, 28];                // 文字（こげ茶）
const GREENC = [34, 112, 78], REDC = [164, 62, 38], GOLDC = [176, 124, 22], BLUEC = [52, 96, 140];
const DIMC = [128, 112, 94], PANEL = [253, 250, 240], LINEC = [212, 200, 174], RULEC = [226, 216, 192];
const PCOLS = [[34, 112, 78], [164, 62, 38], [52, 96, 140], [176, 124, 22], [120, 72, 140], [30, 130, 140], [150, 90, 60], [90, 110, 50]];   // 素数ごとの色
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function paperBg() {                     // 罫線の入った帳簿の紙
  background(...PAPER); stroke(...RULEC); strokeWeight(1);
  for (let y = 92; y < height; y += 28) line(0, y + 0.5, width, y + 0.5);
  stroke(214, 170, 150); line(18.5, 0, 18.5, height);
}
function hudTitle(t, sub, tier) {        // 左上の見出し、確かさの段（【古典】【主張】【読み】）、操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  if (tier) { let x = 30 + textWidth(t) + 16; textSize(15); for (let k of tier.split(' ')) { fill(...tierCol(k)); text(k, x, 37); x += textWidth(k) + 4; } }
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function tierCol(k) { return k.indexOf('古典') >= 0 ? GREENC : k.indexOf('主張') >= 0 ? REDC : GOLDC; }
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function pcol(k) { return PCOLS[((k % PCOLS.length) + PCOLS.length) % PCOLS.length]; }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function inBox(mx, my, x, y, w, h) { return mx >= x && mx <= x + w && my >= y && my <= y + h; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ例をくり返せる）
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
function rndBetween(a, b) { return a + rndInt(b - a + 1); }   // a〜b の整数
// ---- 大きな整数（BigInt）の道具：整数の計算は全部ぴったり。小数にするのは log を取るときだけ
function bAbs(a) { return a < 0n ? -a : a; }
function bGcd(a, b) { a = bAbs(a); b = bAbs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function vpOf(n, p) {                  // 付値 v_p(n)：n が p で何回割れるか（n ≠ 0。n, p は BigInt）
  let k = 0; n = bAbs(n); if (n === 0n) return Infinity;
  while (n % p === 0n) { n /= p; k++; }
  return k;
}
function primesUpTo(n) {               // n 以下の素数（ふるい）。ふつうの数の配列
  let sv = new Uint8Array(n + 1), out = [];
  for (let i = 2; i <= n; i++) { if (!sv[i]) { out.push(i); for (let j = i * i; j <= n; j += i) sv[j] = 1; } }
  return out;
}
function isPrimeNum(n) { if (n < 2 || n % 1 !== 0) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
function factorBig(n) {                // 素因数分解（試し割り）→ [[p, 指数], …]。p は BigInt、指数はふつうの数
  n = bAbs(n); let out = [];
  if (n < 2n) return out;
  for (let d = 2n, cnt = 0; d * d <= n && cnt < 3000000; d += (d === 2n ? 1n : 2n), cnt++) {
    if (n % d === 0n) { let e = 0; while (n % d === 0n) { n /= d; e++; } out.push([d, e]); }
  }
  if (n > 1n) out.push([n, 1]);
  return out;
}
function bigLn(n) {                    // 自然対数 log n（n > 0 の BigInt。とても大きくても OK）
  let s = n.toString();
  if (s.length <= 15) return Math.log(Number(n));
  return Math.log(Number(s.slice(0, 16))) + (s.length - 16) * Math.LN10;
}
function bBinom(n, k) {                // 二項係数 C(n, k)（ぴったり）
  if (k < 0 || k > n) return 0n; k = Math.min(k, n - k);
  let r = 1n; for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
  return r;
}
function bPow(b, e) { let r = 1n; for (let i = 0; i < e; i++) r *= b; return r; }
function bStr(n) { let s = n.toString(); return s.length > 22 ? s.slice(0, 8) + '…（' + s.length + ' 桁）' : s.replace('-', '−'); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
