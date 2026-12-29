// ============================================
// 15 本当に良くなったか（A/B テスト）─ 直したランプ B は、もとの A より満足されている？　来た人を A と B に分けて、満足の平均をくらべる。
// z = 平均の差 ÷ その差のふらつき。|z| が 1.96 をこえたら「差がある」と言うことにすれば、本当は差がないのにまちがえる割合は 5 %。ただし、見るのが最後の 1 回だけなら。
// 途中で何度ものぞいて、こえたところで「差がある！」とやめると、まちがいはどんどんふえる（10 回のぞくと約 19 %）。
// 直し方の 1 つ：のぞく回数に合わせて線を高くする（10 回なら 2.555）。はじめに「何回見るか」を決めておくのが大事。
// ← → のぞく回数　C 線を高くする　D 本当の差　スペース やり直す　A 自動　R 最初から　S 画像を保存
// ============================================

const LOOKS = [1, 2, 5, 10, 20], LINE1 = 1.96, LINEK = [1.96, 2.178, 2.413, 2.555, 2.672];   // のぞく回数と、まちがい全体を 5 % にする線の高さ（自己テストで計算して確かめる）
const NMAX = 400, TESTS = 400, REAL15 = 0.28;                                     // 1 回のテストの人数（A・B それぞれ）、★ くり返すテストの数、D で入れる本当の差（満足のふらつきを 1 としたとき）
let look15 = 3, fixed15 = false, real15 = false, seed15 = 1, sim15 = null, prog15 = 0, clock15 = 0, autoOn = true, stage15 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { look15 = 3; fixed15 = false; real15 = false; seed15 = 1; stage15 = 0; autoOn = true; run15(); }
function run15() { sim15 = manyTests(TESTS, 20, real15 ? REAL15 : 0, seed15); prog15 = 0; clock15 = 0; }
function manyTests(n, K, d, seed) {        // n 回の A/B テスト。1 回のテストの z の歩み（K 回分）。A の満足 ~ 平均 0、B ~ 平均 d、ふらつき 1（合成の評価）
  rngPush(seed * 1009 + 5); let m = NMAX / K, out = []; for (let t = 0; t < n; t++) { let s = 0, z = []; for (let k = 1; k <= K; k++) { s += m * d + Math.sqrt(2 * m) * randn(); z.push(s / Math.sqrt(2 * m * k)); } out.push(z); } rngPop(); return out;   // m 人ずつの差の合計は、平均 m·d・分散 2m の正規分布
}
function lookAt(K) { let o = []; for (let k = 1; k <= K; k++) o.push((20 / K) * k - 1); return o; }                   // 20 等分した時刻のうち、K 回だけ見る
function stopAt(z, K, line) { for (let i of lookAt(K)) if (Math.abs(z[i]) > line) return i; return -1; }              // こえたら、そこでやめる
function rateOf(sim, K, line) { return sim.filter((z) => stopAt(z, K, line) >= 0).length / sim.length; }
function exactRate(K, line, h) {           // まちがいの割合の計算：まだこえていない分の確率を、1 回分ずつ先へ送る（数値積分。幅 h）
  let M = Math.ceil((line * Math.sqrt(K)) / h) + 2, N = 2 * M + 1, at = (i) => (i - M) * h, ker = [], f = new Float64Array(N), out = []; for (let d = 0; d * h <= 6; d++) ker.push(normPdf(d * h) * h); for (let i = 0; i < N; i++) f[i] = normPdf(at(i));
  for (let k = 1; k <= K; k++) { if (k > 1) { let g = new Float64Array(N); for (let i = 0; i < N; i++) { let s = 0; for (let j = Math.max(0, i - ker.length + 1); j <= Math.min(N - 1, i + ker.length - 1); j++) s += f[j] * ker[Math.abs(i - j)]; g[i] = s; } f = g; } let b = line * Math.sqrt(k), t = 0; for (let i = 0; i < N; i++) { f[i] *= clampv((b - Math.abs(at(i))) / h + 0.5, 0, 1); t += f[i] * h; } out.push(1 - t); } return out;
}
let table15 = null;

function draw() {
  let K = LOOKS[look15], c = fixed15 ? LINEK[look15] : LINE1; hudTitle('本当に良くなったか：途中でのぞくと、まちがいがふえる', '← → のぞく回数（' + K + ' 回）　C 線を高くする（' + (fixed15 ? '入' : '切') + '）　D 本当の差（' + (real15 ? 'あり' : 'なし') + '）　スペース やり直す　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  let dt = secStep(); prog15 = Math.min(20, prog15 + dt * 5); clock15 += dt; if (autoOn && clock15 > 7) { stage15 = (stage15 + 1) % 5; [look15, fixed15, real15] = [[3, false, false], [0, false, false], [4, false, false], [3, true, false], [3, true, true]][stage15]; if (!stage15) seed15++; run15(); }
  let w1 = width * 0.56, h1 = height * 0.5; drawPaths(66, 128, w1 - 34, h1, K, c); drawLamps15(32, 128 + h1 + 78, w1, height - (128 + h1 + 78) - 46, K, c); let x = 32 + w1 + 66, w = width - x - 32; drawBars15(x, 128, w, height * 0.4, K); drawCount15(x - 26, 128 + height * 0.4 + 76, w + 26, K, c); footNote('満足は合成（平均の差とふらつきだけの模型）。' + (real15 ? '本当の差は ' + REAL15 + '（ふらつきを 1 として）' : 'この世界では、A と B に差はない')); drawSelfTest();
}
function drawPaths(x, y, w, h, K, c) {
  let g = { x, y, w, h, x0: 0, x1: NMAX, y0: -4.6, y1: real15 ? 7 : 4.6 }, n = 60, show = Math.floor(prog15); plotAxes(g, 'くり返した A/B テスト ' + n + ' 回分の z（1 本の線 = 1 回のテスト）', '見た人の数（A・B それぞれ）→', [0, 100, 200, 300, 400], [-4, -2, 0, 2, 4]); let X = (i) => gX(g, ((i + 1) * NMAX) / 20);
  stroke(...GLOWC, 60); strokeWeight(1); lookAt(K).forEach((i) => line(X(i), y, X(i), y + h)); noFill(); for (let pass = 0; pass < 2; pass++) sim15.slice(0, n).forEach((z) => { let s = stopAt(z, K, c), hit = s >= 0 && s < show; if (hit !== (pass === 1)) return; let e = Math.min(show, hit ? s + 1 : 20), col = hit ? (real15 ? OKC : BADC) : MISTC, k = drawingContext; k.strokeStyle = cssRgb(col, hit ? 0.95 : 0.3); k.lineWidth = hit ? 1.8 : 1; k.beginPath(); for (let i = 0; i < e; i++) { let py = gY(g, z[i]); if (i) k.lineTo(X(i), py); else k.moveTo(X(i), py); } k.stroke(); if (hit) { noStroke(); fill(...col); circle(X(s), gY(g, z[s]), 9); noFill(); } });
  stroke(...CLAYC); strokeWeight(2.5); for (let s of [1, -1]) line(x, gY(g, s * c), x + w, gY(g, s * c)); note('線 ±' + fmtN(c, 3).replace(/0$/, ''), x + 8, gY(g, c) - 8, CLAYC, 14); note('■ たて線 = のぞく時', x, y + h + 40, GLOWC, 13); note('● こえたので「差がある」と言ってやめた', x + 150, y + h + 40, real15 ? OKC : BADC, 13);
}
function drawLamps15(x, y, w, h, K, c) {
  let hw = w / 2 - 6, z = sim15[0], i = clampv(Math.floor(prog15) - 1, 0, 19), a = lampOfU([0.7, 0.3, 0.45, 0.35, 0.85, 0.75]), b = lampOfU([0.85, 0.45, 0.5, 0.45, 0.95, 0.85]); note('A：もとのランプ', x, y - 8, MISTC, 14); note('B：直したランプ', x + w / 2 + 6, y - 8, GLOWC, 14); wallBox(x, y, hw, h, y + h - 32, () => drawLamp(a, x + hw * 0.3, y + h - 22, h * 0.86)); wallBox(x + w / 2 + 6, y, hw, h, y + h - 32, () => drawLamp(b, x + w / 2 + 6 + hw * 0.3, y + h - 22, h * 0.86));
  let n = ((i + 1) * NMAX) / 20, d = z[i] * Math.sqrt(2 / n); note('1 本目のテスト', x + hw * 0.56, y + 26, DIMC, 13); note(n + ' 人が見た', x + hw * 0.56, y + 50, INK, 16); note('B − A の差', x + w / 2 + 6 + hw * 0.56, y + 26, DIMC, 13); note((d > 0 ? '+' : '') + fmtN(d, 2) + '（z = ' + fmtN(z[i], 1) + '）', x + w / 2 + 6 + hw * 0.56, y + 50, INK, 16);
}
function drawBars15(x, y, w, h, K) {
  if (!table15) table15 = { a: LOOKS.map((q) => exactRate(q, LINE1, 0.1)[q - 1]), b: LOOKS.map((q, i) => exactRate(q, LINEK[i], 0.1)[q - 1]) }; let g = { x, y, w, h, x0: 0, x1: 5, y0: 0, y1: 0.3 }; plotAxes(g, '差がないのに「差がある」と言う割合（計算）', 'のぞく回数', [], [0, 0.1, 0.2, 0.3]); let bw = w / 5; LOOKS.forEach((q, i) => { let X = x + i * bw; noStroke(); fill(...BADC, i === look15 ? 255 : 120); rect(X + bw * 0.12, gY(g, table15.a[i]), bw * 0.36, y + h - gY(g, table15.a[i])); fill(...OKC, i === look15 ? 255 : 120); rect(X + bw * 0.52, gY(g, table15.b[i]), bw * 0.36, y + h - gY(g, table15.b[i])); note(fmtN(100 * table15.a[i], 0) + '%', X + bw * 0.3, gY(g, table15.a[i]) - 6, INK, 13, CENTER); note(q + ' 回', X + bw / 2, y + h + 18, i === look15 ? GLOWC : DIMC, 14, CENTER); });
  stroke(...CLAYC); strokeWeight(1.5); dashed(true); line(x, gY(g, 0.05), x + w, gY(g, 0.05)); dashed(false); note('5 %', x + w - 4, gY(g, 0.05) - 6, CLAYC, 12, RIGHT); note('■ 線はいつも 1.96', x, y + h + 42, BADC, 13); note('■ 回数に合わせて線を高く', x + 132, y + h + 42, OKC, 13);
}
function drawCount15(x, y, w, K, c) {
  let r = rateOf(sim15, K, c), used = meanOf(sim15.map((z) => { let s = stopAt(z, K, c); return ((s < 0 ? 20 : s + 1) * NMAX) / 20; })); boardBox(x, y, w, 128); note('いまのやり方で ' + TESTS + ' 回テストすると', x + 14, y + 26, DIMC, 14); note(fmtN(100 * r, 1) + ' % で「差がある」', x + 14, y + 62, real15 ? OKC : r > 0.08 ? BADC : OKC, 25); note(real15 ? '（本当に差があるので、正しい）' : '（本当は差がないので、まちがい）', x + 14, y + 88, INK, 14); note('使った人数の平均 ' + fmtN(used, 0) + ' / ' + NMAX, x + 14, y + 112, DIMC, 14);
  para(real15 ? '線を高くしても、本当の差は見つけられる。早くわかれば、早くやめられるのが、のぞくことの良い面' : '「差がある」と出るまで待てば、いつかは出てしまう。はじめに、いつ・何回見るかを決めておこう', x, y + 156, w, DIMC, 13);
}
function keyPressed() {
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { look15 = clampv(look15 + (key === RIGHT_ARROW ? 1 : -1), 0, 4); autoOn = false; }
  if (key === 'c' || key === 'C') { fixed15 = !fixed15; autoOn = false; }
  if (key === 'd' || key === 'D') { real15 = !real15; autoOn = false; run15(); }
  if (key === ' ') { seed15++; autoOn = false; run15(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock15 = 0; }
  if (key === 'r' || key === 'R') restart15();
  if (key === 's' || key === 'S') saveCanvas('ab_test', 'png');
  return false;
}

// やってみよう
// 1. ← → でのぞく回数を 1 回から 20 回にすると、赤い線は何本にふえる？
// 2. C で線を高くすると、まちがいは何 % にもどる？
// 3. D で本当の差を入れよう。線を高くすると見つけにくくなる？　使う人数は？
// 4. ★ REAL15 を 0.1 にすると、「差がある」と言える割合は？　「差があると言えない」は「差がない」と同じ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let S = manyTests(4000, 20, 0, 151), r = LOOKS.map((K) => rateOf(S, K, LINE1)), e = LOOKS.map((K) => exactRate(K, LINE1, 0.1)[K - 1]), f = LOOKS.map((K, i) => exactRate(K, LINEK[i], 0.1)[K - 1]); check('最後に 1 回だけ見るなら、まちがいは約 5 %（4000 回で ' + fmtN(100 * r[0], 1) + ' %）', near(r[0], 0.05, 0.012) && near(e[0], 0.05, 0.001));
  check('10 回のぞくと約 19 %、20 回で約 25 %（' + fmtN(100 * r[3], 1) + ' %、' + fmtN(100 * r[4], 1) + ' %）', near(r[3], 0.193, 0.025) && near(r[4], 0.248, 0.03) && r[3] > 3 * 0.05); check('くり返しの割合と、計算の割合が合う（どの回数でも 3 % 以内）', r.every((v, i) => near(v, e[i], 0.03)) && e.every((v, i) => !i || v > e[i - 1] + 0.02));
  check('回数に合わせて線を高くすると、どの回数でも 5 % にもどる（計算 ' + f.map((v) => fmtN(100 * v, 1)).join('・') + '）', f.every((v) => near(v, 0.05, 0.001)) && LOOKS.every((K, i) => near(rateOf(S, K, LINEK[i]), 0.05, 0.015)));
  let D = manyTests(2000, 20, REAL15, 152), p1 = rateOf(D, 1, LINE1), p2 = rateOf(D, 10, LINEK[3]), n2 = meanOf(D.map((z) => { let s = stopAt(z, 10, LINEK[3]); return (s < 0 ? 20 : s + 1) / 20; })); check('本当に差があるとき：線を高くして 10 回のぞくと、見つける割合は少し下がる（' + fmtN(100 * p1, 0) + ' → ' + fmtN(100 * p2, 0) + ' %）が、使う人数は平均 ' + fmtN(100 * n2, 0) + ' % ですむ', p2 < p1 && p2 > p1 - 0.2 && n2 < 0.8);
  let z = S.map((q) => q[19]), m = meanOf(z), v = meanOf(z.map((q) => (q - m) ** 2)); check('差がないとき、z は平均 0・分散 1', near(m, 0, 0.06) && near(v, 1, 0.1));
  reportSelfTest();
}

// ==================================================
// ここから下は「ランプ工房の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房のランプ：くるみの木、電球のあかり、真ちゅう、夕方のしっくいの壁）
const WALNUT = [35, 26, 21], BOARD = [51, 39, 32], RIMC = [96, 76, 60];           // 背景・板（グラフの地）・けい線
const WALLC = [66, 75, 82], INK = [246, 236, 218], DIMC = [190, 172, 150];        // しっくいの壁・文字・うすい文字
const GLOWC = [255, 200, 116], BRASSC = [212, 166, 86], CLAYC = [226, 124, 88], SAGEC = [140, 192, 164], MISTC = [158, 190, 212], BADC = [255, 112, 100], OKC = [150, 210, 160];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // くるみ色の背景と、左上の見出し・操作の説明
  background(...WALNUT); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function boardBox(x, y, w, h) { stroke(...RIMC); strokeWeight(1); fill(...BOARD); rect(x, y, w, h, 6); }       // グラフや表の下にしく板
function wallBox(x, y, w, h, fl, inside) {   // しっくいの壁と、木の棚（fl = 棚の面の高さ）。inside() で描いたものは、壁の外にはみ出さない
  let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgb(52,60,67)'); g.addColorStop(1, 'rgb(76,85,91)'); c.save(); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.clip();
  if (fl !== undefined) { let q = c.createLinearGradient(0, fl, 0, y + h); q.addColorStop(0, 'rgb(122,86,58)'); q.addColorStop(1, 'rgb(70,48,34)'); c.fillStyle = q; c.fillRect(x, fl, w, y + h - fl); c.fillStyle = 'rgba(255,220,170,0.25)'; c.fillRect(x, fl, w, 1.5); } if (inside) inside(); c.restore();
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）。書いたあとの下の端を返す
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45)); return y + wrapped[k].length * sz * 1.45;
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function cssRgb(q, a) { return 'rgba(' + Math.round(clampv(q[0], 0, 255)) + ',' + Math.round(clampv(q[1], 0, 255)) + ',' + Math.round(clampv(q[2], 0, 255)) + ',' + (a === undefined ? 1 : a) + ')'; }
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function barH(x, y, w, h, col) { noStroke(); fill(...col); rect(w < 0 ? x + w : x, y, Math.abs(w), h, 2); }   // 横の棒（マイナスなら左へのびる）
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 2.5); rect(x, y, w, h, 6); }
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
// ---- ガウス過程の道具（なめらかな関数の推定。値と、自信のなさ）
function normPdf(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
function normCdf(z) {                  // 標準正規分布の下側の確率（erfc の近似式。相対誤差 1.2e-7 以下）
  let x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x), q = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z > 0 ? 1 - q / 2 : q / 2;
}
function kernSE(a, b, ell) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) * (a[i] - b[i]); return Math.exp(-s / (2 * ell * ell)); }   // 近いデザインほど、好みも似ている（ell = 似ている距離）
function cholOf(A) {                   // 正定値の対称行列 A = L Lᵀ（コレスキー分解）。だめなら null
  let n = A.length, L = A.map((r) => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (!(s > 0)) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; }
  return L;
}
function forwardSub(L, b) { let n = b.length, y = new Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; } return y; }
function backSub(L, y) { let n = y.length, x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; } return x; }
function gpRate(xs, ys, ell, sn, sf) { // 点数のデータから：平均 0 にそろえた y、誤差 sn、好みの高低の大きさ sf
  sf = sf || 1; let m = meanOf(ys), n = xs.length, A = xs.map((a, i) => xs.map((b, j) => sf * sf * kernSE(a, b, ell) + (i === j ? sn * sn + 1e-9 : 0))), L = cholOf(A), al = backSub(L, forwardSub(L, ys.map((v) => v - m)));
  return (x) => { let k = xs.map((a) => sf * sf * kernSE(a, x, ell)), v = forwardSub(L, k), mu = m, s2 = sf * sf; for (let i = 0; i < n; i++) { mu += k[i] * al[i]; s2 -= v[i] * v[i]; } return { mu, sd: Math.sqrt(Math.max(0, s2)), s2 }; };
}
function gpPair(xs, duels, ell, sn) {  // くらべた結果 duels = [勝った番号, 負けた番号] から：P(a が勝つ) = Φ((f(a) − f(b)) / (√2·sn))。ラプラス近似（ニュートン法 + コレスキー分解）
  let c = 1 / (Math.SQRT2 * sn), m = duels.length, kz = (a, b) => c * c * (kernSE(xs[a[0]], xs[b[0]], ell) - kernSE(xs[a[0]], xs[b[1]], ell) - kernSE(xs[a[1]], xs[b[0]], ell) + kernSE(xs[a[1]], xs[b[1]], ell));
  if (!m) return { at: () => ({ mu: 0, sd: 1, s2: 1 }), grad: 0, steps: 0 };
  let Kz = duels.map((a) => duels.map((b) => kz(a, b))), z = new Array(m).fill(0), g = z, sw = z, L = null, it = 0, dif = 1;
  let slope = () => { g = z.map((v) => normPdf(v) / Math.max(1e-300, normCdf(v))); sw = z.map((v, i) => Math.sqrt(Math.max(1e-12, g[i] * (v + g[i])))); L = cholOf(Kz.map((r, i) => r.map((v, j) => sw[i] * v * sw[j] + (i === j ? 1 : 0)))); };
  for (; it < 60 && dif > 1e-10; it++) {
    slope(); let b = z.map((v, i) => sw[i] * sw[i] * v + g[i]), kb = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * b[j]; return s; }), q = backSub(L, forwardSub(L, kb.map((v, i) => sw[i] * v))), a = b.map((v, i) => v - sw[i] * q[i]);
    let nz = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * a[j]; return s; }); dif = Math.max(...nz.map((v, i) => Math.abs(v - z[i]))); z = nz;
  }
  slope(); let kg = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * g[j]; return s; }), grad = Math.max(...kg.map((v, i) => Math.abs(v - z[i])));   // 山の頂上では z = K·(対数尤度の傾き)
  let at = (x) => { let kx = xs.map((p) => kernSE(p, x, ell)), k = duels.map((d) => c * (kx[d[0]] - kx[d[1]])), v = forwardSub(L, k.map((q, i) => q * sw[i])), mu = 0, s2 = 1; for (let i = 0; i < m; i++) { mu += k[i] * g[i]; s2 -= v[i] * v[i]; } return { mu, sd: Math.sqrt(Math.max(0, s2)), s2 }; };
  return { at, grad, steps: it, Kz };
}
// ---- ランプの絵：1 個のランプは 9 つの数で決まる
//   wt・wb かさの上と下の半分の幅、bu ふくらみ、hs かさの高さ、ht 全体の高さ、col かさの色、wm 光のあたたかさ（0 白 〜 1 電球色）、lum 明るさ、st 台（0 三脚・1 真ちゅうの棒・2 石の台）
const SHADEC = [[240, 226, 196], [146, 180, 168], [196, 92, 58], [78, 70, 82]];  // かさの色：生成り・青磁・れんが・墨
function lampOfU(u) {                  // 0〜1 の 6 つの数（丸み・すその広がり・高さ・色の深さ・光のあたたかさ・明るさ）→ ランプ
  let v = u.map((q) => clampv(q, 0, 1)), k = v[3] * 3, i = Math.min(2, Math.floor(k)), ramp = [[242, 230, 204], [222, 178, 112], [184, 88, 58], [84, 44, 48]];
  return { wt: 0.27 - 0.17 * v[1], wb: 0.24 + 0.17 * v[1], bu: 0.17 * v[0] * (1 - 0.4 * v[1]), hs: 0.34, ht: 0.6 + 0.4 * v[2], col: mixCol(ramp[i], ramp[i + 1], k - i), wm: v[4], lum: 0.3 + 0.7 * v[5], st: 1 };
}
function lightCol(wm) { return mixCol([206, 224, 255], [255, 170, 84], clampv(wm, 0, 1)); }
function shadePath(c, p) {             // かさの輪かく：上の口 → 横（まっすぐな線 + ふくらみ）→ 下の口
  let t = -p.ht, b = -p.ht + p.hs, x1 = p.wt + (p.wb - p.wt) / 3 + 1.5 * p.bu, x2 = p.wt + ((p.wb - p.wt) * 2) / 3 + 1.25 * p.bu, y1 = t + p.hs / 3 - 0.42 * p.bu, y2 = t + (p.hs * 2) / 3 + 0.1 * p.bu;
  c.beginPath(); c.moveTo(-p.wt, t); c.bezierCurveTo(-x1, y1, -x2, y2, -p.wb, b); c.quadraticCurveTo(0, b + 0.06, p.wb, b); c.bezierCurveTo(x2, y2, x1, y1, p.wt, t); c.quadraticCurveTo(0, t - 0.03, -p.wt, t); c.closePath();
}
function paintLamp(c, p, noGlow) {     // 台の下のまん中が (0, 0)、大きさ 1 の絵。c は 2D の描画コンテキスト
  let L = lightCol(p.wm), t = -p.ht, b = -p.ht + p.hs, mid = (t + b) / 2, g; c.lineCap = 'round'; c.lineJoin = 'round';
  if (!noGlow) {                       // 壁に広がるあかりと、棚に落ちるあかり
    c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(0, mid, 0.05, 0, mid, 0.78); g.addColorStop(0, cssRgb(L, 0.5 * p.lum)); g.addColorStop(0.35, cssRgb(L, 0.2 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.8, mid - 0.8, 1.6, Math.min(1.6, -mid + 0.8)); 
    c.translate(0, 0.015); c.scale(1, 0.13); g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.6); g.addColorStop(0, cssRgb(L, 0.55 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.62, -0.62, 1.24, 1.24); c.restore();
  }
  let metal = (w) => { let q = c.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, 'rgb(104,72,34)'); q.addColorStop(0.35, 'rgb(248,216,150)'); q.addColorStop(0.6, 'rgb(196,146,72)'); q.addColorStop(1, 'rgb(92,62,30)'); return q; };
  if (p.st === 0) {                    // 木の三脚
    for (let [x, q] of [[0, 'rgb(84,54,34)'], [-0.19, 'rgb(150,102,64)'], [0.19, 'rgb(122,80,50)']]) { c.strokeStyle = q; c.lineWidth = 0.034; c.beginPath(); c.moveTo(x * 0.1, b + 0.02); c.lineTo(x, x ? 0.005 : -0.03); c.stroke(); }
  } else if (p.st === 1) {             // 真ちゅうの棒と丸い台
    c.fillStyle = metal(0.018); c.fillRect(-0.013, b - 0.04, 0.026, -b + 0.03); c.fillStyle = metal(0.16); c.beginPath(); c.ellipse(0, 0, 0.155, 0.03, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,205,0.35)'; c.beginPath(); c.ellipse(-0.02, -0.008, 0.12, 0.016, 0, 0, 7); c.fill();
  } else {                             // 丸い石の台
    c.fillStyle = metal(0.016); c.fillRect(-0.012, b - 0.04, 0.024, 0.1); let th = Math.min(-0.03, b + 0.045); g = c.createLinearGradient(-0.12, 0, 0.13, 0); g.addColorStop(0, 'rgb(98,104,108)'); g.addColorStop(0.35, 'rgb(206,208,204)'); g.addColorStop(1, 'rgb(84,88,94)'); c.fillStyle = g; c.beginPath(); c.moveTo(-0.045, th); c.quadraticCurveTo(-0.17, th * 0.45, -0.1, 0.012); c.quadraticCurveTo(0, 0.034, 0.1, 0.012); c.quadraticCurveTo(0.17, th * 0.45, 0.045, th); c.closePath(); c.fill();
  }
  c.fillStyle = cssRgb(mixCol(L, [255, 255, 255], 0.5), 0.35 + 0.65 * p.lum); c.beginPath(); c.ellipse(0, b, p.wb * 0.97, 0.036, 0, 0, 7); c.fill();       // かさの下の口
  let lit = [0, 1, 2].map((i) => clampv((p.col[i] * (0.42 + 0.5 * p.lum) * (0.55 + 0.45 * (L[i] / 255))) + 26 * p.lum, 0, 255)), hot = mixCol(lit, L, 0.62 * p.lum), dk = mixCol(lit, [24, 16, 14], 0.42), wm = Math.max(p.wt, p.wb) + p.bu;
  shadePath(c, p); g = c.createLinearGradient(-wm, 0, wm, 0); g.addColorStop(0, cssRgb(dk)); g.addColorStop(0.28, cssRgb(lit)); g.addColorStop(0.5, cssRgb(hot)); g.addColorStop(0.74, cssRgb(lit)); g.addColorStop(1, cssRgb(dk)); c.fillStyle = g; c.fill();
  g = c.createRadialGradient(0, mid + 0.05, 0.01, 0, mid + 0.05, 0.26); g.addColorStop(0, cssRgb(mixCol(L, [255, 255, 240], 0.55), 0.62 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fill();
  c.strokeStyle = cssRgb(mixCol(lit, [255, 244, 220], 0.35), 0.85); c.lineWidth = 0.009; c.stroke();
}
function drawLamp(p, x, y, s, noGlow, al) { let c = drawingContext; c.save(); c.translate(x, y); c.scale(s, s); if (al !== undefined) c.globalAlpha = al; paintLamp(c, p, noGlow); c.restore(); }   // その場で描く（大きいランプ・動くランプ用）
let lampCache = new Map();             // 小さいランプは 1 度描いた絵を使い回す（たくさん並べても軽い）
function stampLamp(p, x, y, s, al, noGlow) {
  let k = [p.wt, p.wb, p.bu, p.hs, p.ht, p.wm, p.lum].map((v) => Math.round(v * 250)).join() + '|' + p.col.map(Math.round).join() + p.st + (noGlow ? 'n' : '') + Math.round(s), q = lampCache.get(k), d = Math.min(2, pixelDensity());
  if (!q) { if (lampCache.size > 900) lampCache.clear(); q = document.createElement('canvas'); q.width = Math.ceil(1.6 * s * d); q.height = Math.ceil(1.72 * s * d); let c = q.getContext('2d'); c.scale(s * d, s * d); c.translate(0.8, 1.6); paintLamp(c, p, noGlow); lampCache.set(k, q); }
  let c = drawingContext; c.save(); if (al !== undefined) c.globalAlpha = al; c.drawImage(q, x - 0.8 * s, y - 1.6 * s, 1.6 * s, 1.72 * s); c.restore();
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // 板・題（左上）・横軸の名前（右下）・目もり
  boardBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function heatCol(t) { t = clampv(t, 0, 1); return t < 0.5 ? mixCol([44, 52, 62], [150, 92, 62], t * 2) : mixCol([150, 92, 62], [255, 214, 138], t * 2 - 1); }   // 低い（夕方の壁の色）→ 高い（あかりの色）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
