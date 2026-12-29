// ============================================
// 15 少ない質問で順序を決める ─ 10 個の総当たりは 45 組。でも、勝負の見えている組を聞いても、分かることは少ない。
// かしこく選ぶ：いまの推定で「勝率が 0.5 に近く」しかも「差がまだ不確か」な組を次に聞く → p(1 − p) × （差の分散）がいちばん大きい組
// 推定はブラッドリー–テリーのモデル（08）に、「強さは 0 のまわりに散らばる（標準偏差 3）」という弱い前提を足したもの（1 問ごとにニュートン法で計算し直す）
// M かしこく選ぶ／総当たり（でたらめな順）　↑↓ 答えのはっきりさ　スペース 止める　A 自分の好みの順（← → で選ぶ）　N 別の評価者　R 最初から　S 画像を保存
// ============================================

const N15 = 10, PRIOR15 = 3, ASKS15 = 90, SEEDS15 = 60;          // 模様の数、前提の標準偏差、1 回の調査の問いの数、くらべるときの調査の回数
const TINT15 = [0.1, 0.7, 0.3, 0.9, 0.5, 0.15, 0.8, 0.35, 0.75, 0.6], TURN15 = [0.3, 0.9, 0.6, 0.0, 0.7, 0.2, 1.0, 0.45, 0.8, 0.1];
const SIGN15 = [0.5, 1, 2];              // ★ 答えのはっきりさ：となりの順位の模様との差（log の強さ）
let fam15 = null, sp15 = 1, smart15 = true, run15 = true, me15 = false, seed15 = 15, st15 = null, clk15 = 0, cur15 = null, bench15 = null, mine15 = null;

function setup() { createCanvas(windowWidth, windowHeight); fam15 = family15(); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { sp15 = 1; smart15 = true; run15 = true; me15 = false; seed15 = 15; bench15 = null; rebuild15(); }
function family15() { return TINT15.map((w, i) => { let t = -1.9 + 0.42 * [3, 7, 0, 9, 5, 1, 8, 4, 2, 6][i], d = ((t - 0.8 * (2 * w - 1)) / 1.7 + 1) / 2; return [TURN15[i], clampv(d, 0, 1), w]; }); }     // にぎやかさの順位が [3, 7, 0, …] になる 10 個
function truth15(sp) { return centred([3, 7, 0, 9, 5, 1, 8, 4, 2, 6].map((k) => k * SIGN15[sp])); }

// ---- 推定：th 強さの対数、cv その不確かさ（共分散）
function newEst(n) { let cv = winZero(n); for (let i = 0; i < n; i++) cv[i][i] = PRIOR15 * PRIOR15; return { n, wn: winZero(n), th: new Array(n).fill(0), cv, deck: [], t: 0 }; }
function invSym(a) { let n = a.length, m = a.map((r, i) => { let q = r.concat(new Array(n).fill(0)); q[n + i] = 1; return q; }); for (let c = 0; c < n; c++) { let p = m[c][c]; for (let k = c; k < 2 * n; k++) m[c][k] /= p; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c]; if (f) for (let k = c; k < 2 * n; k++) m[r][k] -= f * m[c][k]; } } return m.map((r) => r.slice(n)); }      // 正定値の対称行列の逆（掃き出し法）
function refit(e, iters) {               // 事後確率が最大になる th をニュートン法で。1 回の動きは 1 まで
  for (let it = 0; it < iters; it++) {
    let g = e.th.map((v) => -v / PRIOR15 ** 2), H = winZero(e.n); for (let i = 0; i < e.n; i++) H[i][i] = 1 / PRIOR15 ** 2;
    for (let i = 0; i < e.n; i++) for (let j = i + 1; j < e.n; j++) { let m = e.wn[i][j] + e.wn[j][i]; if (!m) continue; let p = logistic(e.th[i] - e.th[j]), r = e.wn[i][j] - m * p, q = m * p * (1 - p); g[i] += r; g[j] -= r; H[i][i] += q; H[j][j] += q; H[i][j] -= q; H[j][i] -= q; }
    e.cv = invSym(H); let big = 0; for (let i = 0; i < e.n; i++) { let d = clampv(vdot15(e.cv[i], g), -1, 1); e.th[i] += d; big = Math.max(big, Math.abs(d)); } if (big < 1e-6) break;
  }
}
function vdot15(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function worth15(e, i, j) { let p = logistic(e.th[i] - e.th[j]); return p * (1 - p) * (e.cv[i][i] + e.cv[j][j] - 2 * e.cv[i][j]); }                // この組を聞く値打ち
function nextPair(e, smart) {
  if (!smart) { if (!e.deck.length) { let d = []; for (let i = 0; i < e.n; i++) for (let j = i + 1; j < e.n; j++) d.push([i, j]); e.deck = shuffled(d); } return e.deck.pop(); }       // 総当たり：45 組を切りまぜて順に
  let b = -1, o = null; for (let i = 0; i < e.n; i++) for (let j = i + 1; j < e.n; j++) { let w = worth15(e, i, j) * (1 + 1e-6 * rnd()); if (w > b) { b = w; o = [i, j]; } } return rnd() < 0.5 ? o : [o[1], o[0]];
}
function tell15(e, i, j) { e.wn[i][j]++; e.t++; refit(e, 6); }     // i が j に勝った
function survey15(tr, smart, asks) { let e = newEst(tr.length), out = []; for (let t = 0; t < asks; t++) { let [i, j] = nextPair(e, smart); if (rnd() < logistic(tr[i] - tr[j])) tell15(e, i, j); else tell15(e, j, i); out.push(spearman(e.th, tr)); } return out; }
function benchNew(sp) { return { sp, k: 0, cnt: [0, 0], a: [new Float64Array(ASKS15), new Float64Array(ASKS15)] }; }
function benchAdd(b) { let m = b.cnt[0] > b.cnt[1] ? 1 : 0; rngPush(5000 + b.cnt[m] * 7 + m); let r = survey15(truth15(b.sp), m === 1, ASKS15); rngPop(); for (let t = 0; t < ASKS15; t++) b.a[m][t] += r[t]; b.cnt[m]++; b.k = b.cnt[1]; }      // 1 回に片方ずつ（1 コマの計算を軽くする）
function reach15(b, m, z) { for (let t = 0; t < ASKS15; t++) if (b.a[m][t] / Math.max(1, b.cnt[m]) >= z) return t + 1; return Infinity; }                             // 平均が z に届くまでの問いの数
function rebuild15() { seedRng(seed15 * 151); st15 = newEst(N15); st15.log = []; cur15 = nextPair(st15, smart15); clk15 = 0; if (!bench15 || bench15.sp !== sp15) bench15 = benchNew(sp15); }
function startMine() { seedRng(777 + seed15); mine15 = newEst(N15); cur15 = nextPair(mine15, true); }

function draw() {
  paperBg();
  hudTitle('少ない質問で順序を決める：次に聞く組を、かしこく選ぶ', 'M ' + (smart15 ? 'かしこく選ぶ → 総当たりへ' : '総当たり → かしこく選ぶへ') + '　↑↓ 答えのはっきりさ（' + ['あいまい', 'ふつう', 'はっきり'][sp15] + '）　スペース ' + (run15 ? '止める' : '動かす') + '　A ' + (me15 ? '自分の答えをやめる' : '自分の好みの順（← → で選ぶ）') + '　N 別の評価者　R 最初から　S 画像を保存');
  if (bench15.k < SEEDS15) benchAdd(bench15);
  let tr = truth15(sp15), e = me15 ? mine15 : st15;
  if (!me15 && run15 && e.t < ASKS15) { clk15 += Math.min(deltaTime, 100) / 1000; if (clk15 > (e.t < 6 ? 1.0 : 0.28)) { clk15 = 0; let [i, j] = cur15; if (rnd() < logistic(tr[i] - tr[j])) tell15(e, i, j); else tell15(e, j, i); e.log.push(spearman(e.th, tr)); cur15 = nextPair(e, smart15); } }
  // ---- 左上：いまの問い
  let s = Math.min(230, width * 0.19), y = 118 + s / 2, [i, j] = cur15; monAt(fam15[i], 40 + s / 2, y, s); monAt(fam15[j], 40 + s * 1.5 + 60, y, s); note('？', 40 + s + 30, y + 10, SHU, 30, CENTER);
  let done = me15 && e.t >= 25; note(me15 ? (done ? '25 問おわりました（つづけてもよい）' : '問い ' + (e.t + 1) + ' / 25：どちらが好き？ ← 左　右 →（クリックでも可）') : '問い ' + (e.t + 1) + '：どちらがにぎやか？（合成の評価者）', 40, y + s / 2 + 30, me15 ? KIN : INK, 16);
  let p = logistic(e.th[i] - e.th[j]), sd = Math.sqrt(Math.max(0, e.cv[i][i] + e.cv[j][j] - 2 * e.cv[i][j])); note('いまの予想：左が選ばれる確率 ' + fmtN(p, 2) + '　差の不確かさ（標準偏差）' + fmtN(sd, 2), 40, y + s / 2 + 54, DIMC, 13);
  // ---- 右上：どの組を何回聞いたか
  let tx = 40 + 2 * s + 170, ord = e.th.map((_, k) => k).sort((a, b) => (me15 ? e.th[b] - e.th[a] : tr[b] - tr[a])), cw = Math.min(27, (s + 6) / 10), ty = 146; note(me15 ? '聞いた回数（いまの推定の順）' : '聞いた回数（本当の順）', tx - 26, 116, INK, 14); let mxc = 1; for (let a = 0; a < N15; a++) for (let b = 0; b < N15; b++) mxc = Math.max(mxc, e.wn[a][b] + e.wn[b][a]);
  ord.forEach((a, r) => { monAt(fam15[a], tx + (r + 0.5) * cw, ty - 13, 22); monAt(fam15[a], tx - 14, ty + (r + 0.5) * cw, 22); ord.forEach((b, q) => { let c = e.wn[a][b] + e.wn[b][a], on = (a === i && b === j) || (a === j && b === i); stroke(...(on ? KIN : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...(a === b ? LINEC : mixCol(PANEL, SHU, c / mxc))); rect(tx + q * cw + 1, ty + r * cw + 1, cw - 2, cw - 2, 2); if (c && a !== b) note(c + '', tx + (q + 0.5) * cw, ty + (r + 0.5) * cw + 4, c / mxc > 0.5 ? PANEL : INK, 11, CENTER); }); });
  let nx = tx + 10 * cw + 24; if (nx + 150 < width) { note(me15 || smart15 ? 'かしこく選ぶと、' : '総当たりは、', nx, ty + 20, INK, 14); note(me15 || smart15 ? 'まだ区別のつかない' : '勝負の見えた組も', nx, ty + 42, INK, 14); note(me15 || smart15 ? '近い順位どうし（対角線' : '同じだけ聞く。', nx, ty + 64, INK, 14); if (me15 || smart15) note('の近く）に集まる。', nx, ty + 86, INK, 14); }
  // ---- 左下：いまの順位と不確かさ
  let ly = y + s / 2 + 96, lw = width * 0.47 - 60, rk = e.th.map((_, k) => k).sort((a, b) => e.th[b] - e.th[a]), rh = (height - ly - 60) / 10, mx = Math.max(3, ...e.th.map((v) => Math.abs(v))) + 1.6, X = (v) => 130 + ((clampv(v, -mx, mx) + mx) / (2 * mx)) * (lw - 100); note(me15 ? 'あなたの回答から計算した順（棒：不確かさ ±1 標準偏差）' : '推定した順（棒：不確かさ ±1 標準偏差、黒い三角：仕込んだ値）', 40, ly - 10, INK, 14);
  rk.forEach((k, r) => { let yy = ly + (r + 0.5) * rh, q = Math.sqrt(e.cv[k][k]); note(r + 1 + ' 位', 40, yy + 5, DIMC, 12); monAt(fam15[k], 100, yy, Math.min(34, rh * 0.96)); stroke(...AIC, 120); strokeWeight(7); line(X(e.th[k] - q), yy, X(e.th[k] + q), yy); noStroke(); fill(...SHU); circle(X(e.th[k]), yy, 10); if (!me15) { fill(...INK); triangle(X(tr[k]), yy - 5, X(tr[k]) - 5, yy - 13, X(tr[k]) + 5, yy - 13); } });
  // ---- 右下：何問で正しい順になるか
  let gx = width * 0.5 + 40, g = { x: gx, y: 442, w: width - gx - 40, h: height - 442 - 148, x0: 0, x1: ASKS15, y0: 0, y1: 1 }; plotAxes(g, '問いの数', '本当の順との順位相関（' + bench15.k + ' 回の調査の平均）', [0, 15, 30, 45, 60, 75, 90], [0, 0.5, 0.95]); stroke(...LINEC); strokeWeight(1.5); line(g.x, gY(g, 0.95), g.x + g.w, gY(g, 0.95)); line(gX(g, 45), g.y, gX(g, 45), g.y + g.h); note('総当たり 1 回り', gX(g, 45) + 5, g.y + g.h - 8, DIMC, 12);
  let ts = Array.from({ length: ASKS15 }, (_, t) => t + 1); [AIC, SHU].forEach((c, m) => drawCurve(g, ts, Array.from(bench15.a[m], (v) => v / Math.max(1, bench15.cnt[m])), c, 3)); if (!me15 && st15.log.length) drawCurve(g, ts, st15.log, [150, 140, 128], 1.5); let r0 = reach15(bench15, 0, 0.95), r1 = reach15(bench15, 1, 0.95), f = (v) => (isFinite(v) ? v + ' 問' : ASKS15 + ' 問でも届かない');
  legendRow(gx, g.y + g.h + 54, [[SHU, 'かしこく選ぶ'], [AIC, '総当たり'], [[150, 140, 128], 'いまの 1 人']]); note('平均 0.95 まで：かしこく ' + f(r1) + ' ／ 総当たり ' + f(r0) + (isFinite(r0) && isFinite(r1) ? '（' + fmtN(r0 / r1, 1) + ' 倍）' : ''), gx, g.y + g.h + 80, SHU, 15); note('答えがあいまいなほど、かしこく選ぶ得は小さくなる', gx, g.y + g.h + 102, DIMC, 13);
  drawSelfTest();
}
function pick15(k) { if (!me15) return; let [i, j] = cur15; if (k) tell15(mine15, j, i); else tell15(mine15, i, j); cur15 = nextPair(mine15, true); }
function mousePressed() { let s = Math.min(230, width * 0.19), y = 118 + s / 2; if (Math.hypot(mouseX - 40 - s / 2, mouseY - y) < s / 2) pick15(0); else if (Math.hypot(mouseX - 100 - s * 1.5, mouseY - y) < s / 2) pick15(1); }
function keyPressed() {
  if (key === 'm' || key === 'M') { smart15 = !smart15; me15 = false; rebuild15(); }
  if (key === UP_ARROW) { sp15 = Math.min(2, sp15 + 1); me15 = false; rebuild15(); }
  if (key === DOWN_ARROW) { sp15 = Math.max(0, sp15 - 1); me15 = false; rebuild15(); }
  if (key === ' ') run15 = !run15;
  if (key === LEFT_ARROW) pick15(0);
  if (key === RIGHT_ARROW) pick15(1);
  if (key === 'a' || key === 'A') { me15 = !me15; if (me15) startMine(); else rebuild15(); }
  if (key === 'n' || key === 'N') { seed15++; me15 = false; rebuild15(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('smart_comparison', 'png');
  return false;
}

// やってみよう
// 1. M で切りかえて、「聞いた回数」の表をくらべよう。かしこく選ぶと、どこに集まる？
// 2. ↑↓ で答えのはっきりさを変えると、0.95 に届くまでの問いの数はどう変わる？
// 3. A で自分の好みの順を作ろう。25 問の答えで、上位と下位は決まる？ まん中は？
// 4. 「好き」に順番があるとはかぎらない（10 の堂々めぐり）。このモデルが当てはまらないのは、どんなとき？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(1515); if (!fam15) fam15 = family15();
  let lv = fam15.map(livelyOf); check('10 個の模様の「にぎやかさ」は、仕込んだ順位どおりで、となりとの差は 0.42 ずつ', near(spearman(lv, truth15(1)), 1, 1e-9) && lv.slice().sort((a, b) => a - b).every((v, i, a) => i === 0 || near(v - a[i - 1], 0.42, 1e-9)));
  let e = newEst(4); [[0, 1], [0, 2], [1, 2], [3, 0], [0, 3], [0, 3]].forEach(([i, j]) => tell15(e, i, j)); refit(e, 20); let gr = e.th.map((v, i) => { let g = -v / 9; for (let j = 0; j < 4; j++) if (j !== i) { let m = e.wn[i][j] + e.wn[j][i]; g += e.wn[i][j] - m * logistic(v - e.th[j]); } return g; }); check('推定した強さでは、事後確率の傾きが 0（いちばん高い所）。強さの合計も 0', gr.every((v) => near(v, 0, 1e-6)) && near(sumOf(e.th), 0, 1e-6));
  let I = winZero(4); e.cv.forEach((r, i) => r.forEach((v, j) => { I[i][j] = v - e.cv[j][i]; })); check('不確かさの表（共分散）は対称で、聞くほど小さくなる', I.every((r) => r.every((v) => near(v, 0, 1e-9))) && e.cv.every((r, i) => r[i] > 0 && r[i] < PRIOR15 ** 2));
  let q = nextPair(e, true), best = Math.max(...[[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(([i, j]) => worth15(e, i, j))); check('かしこく選んだ組は、値打ち p(1 − p) × 差の分散 が 6 組の中で最大', near(worth15(e, q[0], q[1]), best, 1e-5 * best));
  let rr = newEst(10), seen = new Set(); for (let k = 0; k < 45; k++) { let [i, j] = nextPair(rr, false); seen.add(i * 10 + j); } check('総当たりの 1 回りは、45 組を 1 回ずつ', seen.size === 45);
  let b = benchNew(1); for (let k = 0; k < 80; k++) benchAdd(b); let r0 = reach15(b, 0, 0.95), r1 = reach15(b, 1, 0.95); check('40 回の調査の平均：順位相関 0.95 まで、かしこく選ぶと ' + r1 + ' 問、総当たりでは ' + r0 + ' 問', r1 <= 0.8 * r0 && r1 < 45);
  rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「感性をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（和紙と墨と朱：あたたかい紙の色の地に、墨の文字、朱と藍のしるし）
const WASHI = [244, 237, 222];           // 背景（和紙）
const INK = [44, 39, 41];                // 文字（墨）
const SHU = [200, 62, 38], AIC = [38, 74, 122], KIN = [176, 124, 32], MATSU = [62, 108, 80], FUJI = [116, 88, 146], OKC = [42, 104, 66], BADC = [190, 30, 50];
const DIMC = [112, 101, 92], PANEL = [252, 248, 239], LINEC = [208, 195, 172];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }   // 2 つの色のあいだ
let paperImg = null;
function paperBg() {                     // 和紙の地：うすい繊維を 1 回だけ描いて使いまわす
  if (!paperImg || paperImg.width !== width || paperImg.height !== height) {
    if (paperImg) paperImg.remove();
    paperImg = createGraphics(width, height); paperImg.pixelDensity(1); paperImg.background(...WASHI);
    let c = paperImg.drawingContext; rngPush(104);
    for (let i = 0; i < 380; i++) { let x = rnd() * width, y = rnd() * height, a = rnd() * 6.283, L = 10 + 26 * rnd(), b = a + (rnd() - 0.5) * 1.6; c.strokeStyle = rnd() < 0.5 ? 'rgba(255,253,246,0.75)' : 'rgba(176,156,122,0.16)'; c.lineWidth = 0.6 + rnd() * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L * Math.cos(a), y + L * Math.sin(a), x + L * (Math.cos(a) + Math.cos(b)), y + L * (Math.sin(a) + Math.sin(b))); c.stroke(); }
    rngPop();
  }
  image(paperImg, 0, 0, width, height);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 18, 14, 26);
  textWrap(CHAR); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext; c.save(); c.fillStyle = c.strokeStyle; c.beginPath();
  c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  c.closePath(); c.fill(); c.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「合成の評価者」をくり返せる）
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
function shuffled(a) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { let r = rndInt(k + 1), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }   // 分散（n で割る）
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function rankAvg(a) {                  // 小さい順の順位 1〜n（同じ値は、順位の平均）
  let o = a.map((_, i) => i).sort((i, j) => a[i] - a[j] || i - j), r = new Array(a.length);
  for (let s = 0; s < o.length;) { let e = s; while (e + 1 < o.length && a[o[e + 1]] === a[o[s]]) e++; for (let k = s; k <= e; k++) r[o[k]] = (s + e) / 2 + 1; s = e + 1; }
  return r;
}
function spearman(a, b) { return corrOf(rankAvg(a), rankAvg(b)); }     // 順位の相関
function centred(a) { let m = meanOf(a); return a.map((v) => v - m); } // 平均を 0 にそろえる
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 標準正規分布：密度 φ、累積 Φ、逆関数（z 得点）
function gaussPdf(x) { return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); }
function gaussCdf(x) {                 // Φ(x) = 1/2 + φ(x)·(x + x³/3 + x⁵/(3·5) + …)
  if (x > 7) return 1; if (x < -7) return 0;
  let t = x, s = x; for (let k = 3; k < 220; k += 2) { t *= (x * x) / k; s += t; if (Math.abs(t) < 1e-17 * Math.abs(s)) break; }
  return 0.5 + gaussPdf(x) * s;
}
function probit(p) {                   // Φ(z) = p になる z（二分法のあとニュートン法で仕上げ）
  if (!(p > 0)) return -Infinity; if (p >= 1) return Infinity;
  let a = -7, b = 7; for (let k = 0; k < 14; k++) { let m = (a + b) / 2; if (gaussCdf(m) < p) a = m; else b = m; }
  let z = (a + b) / 2; for (let k = 0; k < 4; k++) z = clampv(z - (gaussCdf(z) - p) / Math.max(1e-12, gaussPdf(z)), a, b);
  return z;
}
// ---- 8 つの模様：1 つの家族。特徴は「まるみ」「こまかさ」「あたたかさ」の 3 つだけ（どれも 0〜1）
const MONS = [[0.90, 0.05, 0.65], [0.10, 0.85, 0.25], [0.70, 0.40, 0.20], [0.20, 0.25, 0.85], [1.00, 0.90, 0.55], [0.35, 0.10, 0.10], [0.55, 0.95, 0.90], [0.00, 0.58, 0.45]];   // ★ A〜H の [まるみ, こまかさ, あたたかさ]
const MONN = 'ABCDEFGHIJKL';
function monPaint(c, f, x, y, s) {     // c = drawingContext。中心 (x, y)、直径 s に模様を描く
  let [ro, de, wa] = f, R = s / 2, col = [mixCol([38, 74, 122], [200, 62, 38], wa), mixCol([112, 166, 178], [230, 166, 62], wa), mixCol([54, 104, 96], [140, 44, 66], wa)], css = (v) => 'rgb(' + v.map((q) => Math.round(q)).join(',') + ')';
  c.save(); c.translate(x, y);
  c.fillStyle = css(mixCol([221, 232, 231], [250, 227, 202], wa)); c.beginPath(); c.arc(0, 0, R, 0, 2 * Math.PI); c.fill();
  c.strokeStyle = css(col[0]); c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); c.arc(0, 0, R * 0.965, 0, 2 * Math.PI); c.stroke();
  let nr = 2 + Math.round(3 * de), base = 6 + Math.round(6 * de), p = 0.72 + 1.4 * ro, un = R * 0.93 / (nr + 0.45);   // 輪の数、花びらの数、花びらの角ばり（|x|^p + |y|^p = 1）
  for (let r = nr - 1; r >= 0; r--) {
    let rc = un * (r + 0.95), n = base + r * Math.max(2, Math.round(base / 2)), a = un * 0.56, b = Math.min((Math.PI * rc / n) * 0.96, un * 0.62);
    c.fillStyle = css(col[r % 3]); 
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate((2 * Math.PI * (i + (r % 2) / 2)) / n); c.beginPath();
      for (let k = 0; k < 28; k++) { let t = (2 * Math.PI * k) / 28, u = Math.cos(t), v = Math.sin(t), px = Math.sign(u) * Math.pow(Math.abs(u), 2 / p), py = Math.sign(v) * Math.pow(Math.abs(v), 2 / p); if (k) c.lineTo(rc + a * px, b * py); else c.moveTo(rc + a * px, b * py); }
      c.closePath(); c.fill(); c.restore();
    }
  }
  c.fillStyle = css(col[1]); c.beginPath(); c.arc(0, 0, un * 0.3, 0, 2 * Math.PI); c.fill(); c.restore();
}
let monCache = {};
function monAt(k, x, y, s, lab) {      // k 番目の模様（または [まるみ, こまかさ, あたたかさ]）を中心 (x, y)、直径 s で。同じ模様は 1 回だけ描いて使いまわす
  let f = typeof k === 'number' ? MONS[k] : k, id = f.join(','), g = monCache[id];
  if (!g) { g = createGraphics(320, 320); g.pixelDensity(1); monPaint(g.drawingContext, f, 160, 160, 316); monCache[id] = g; }
  drawingContext.imageSmoothingQuality = 'high'; image(g, x - s / 2, y - s / 2, s, s);
  if (lab !== undefined) note(lab, x, y + s / 2 + 16, INK, 14, CENTER);
}
// ---- 特徴 → 印象の対応（この教材で決めた模型。人についての事実ではない）。x = 2·特徴 − 1 を −1〜1 として、印象 = 重みつきの和（0 がまん中）
const IMPR = [                           // [左のことば, 右のことば, まるみ・こまかさ・あたたかさの重み] ★
  ['かたい', 'やわらかい', [1.9, -0.2, 0.5]], ['つめたい', 'あたたかい', [0.3, 0, 1.9]], ['しずかな', 'にぎやかな', [0, 1.7, 0.8]], ['単純な', '複雑な', [-0.3, 2.0, 0]],
  ['地味な', '派手な', [-0.3, 0.8, 1.5]], ['おちつかない', 'おちつく', [1.0, -1.1, -0.6]], ['好ましくない', '好ましい', [0.8, 0.5, 0.2]]];
function imprOf(q, f) { let w = IMPR[q][2]; return w[0] * (2 * f[0] - 1) + w[1] * (2 * f[1] - 1) + w[2] * (2 * f[2] - 1); }
function livelyOf(f) { return imprOf(2, f); }        // 「にぎやかさ」の本当の値（仕込んだ値）
// ---- 一対比較の道具：wn[i][j] = i が j に勝った回数
function winZero(n) { let o = []; for (let i = 0; i < n; i++) o.push(new Array(n).fill(0)); return o; }
function winSim(v, m, pf) { let n = v.length, wn = winZero(n); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = 0; k < m; k++) if (rnd() < pf(v[i] - v[j])) wn[i][j]++; else wn[j][i]++; return wn; }   // どの組も m 回ずつ
function logistic(x) { return 1 / (1 + Math.exp(-x)); }
function thurstoneV(wn, fix) {         // サーストンの比較判断の法則（ケース V）：勝率 → z 得点 → 行の平均。単位は「差のばらつき」√2·σ = 1、平均 0
  let n = wn.length, zz = winZero(n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) { let t = wn[i][j] + wn[j][i], p = fix ? (wn[i][j] + 0.5) / (t + 1) : t ? wn[i][j] / t : 0.5; zz[i][j] = probit(p); }
  return { zz, sv: zz.map((r) => sumOf(r) / n) };
}
function btLogLik(wn, pw) { let s = 0; for (let i = 0; i < wn.length; i++) for (let j = 0; j < wn.length; j++) if (i !== j && wn[i][j]) s += wn[i][j] * Math.log(pw[i] / (pw[i] + pw[j])); return s; }
function btStep(wn, pw) {              // MM 法の 1 回：πi ← （i の勝ち数）÷ Σj（ij の対戦数）/(πi + πj)。そのあと幾何平均を 1 にそろえる
  let n = wn.length, o = new Array(n);
  for (let i = 0; i < n; i++) { let w = 0, d = 0; for (let j = 0; j < n; j++) if (j !== i) { w += wn[i][j]; d += (wn[i][j] + wn[j][i]) / (pw[i] + pw[j]); } o[i] = d > 0 ? Math.max(1e-12, w / d) : 1; }
  let g = Math.exp(meanOf(o.map(Math.log))); return o.map((v) => v / g);
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, xs, ys, col, sw) { let pts = []; for (let i = 0; i < ys.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function legendRow(x, y, its) {        // its = [[色, 名前], …] を横に並べる
  for (let [c, s] of its) { stroke(...c); strokeWeight(4); line(x, y - 5, x + 18, y - 5); note(s, x + 24, y, INK, 13); textSize(13); x += 44 + textWidth(s); }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine() + '　合成の評価データ', width - 24, height - 12, selfTestResults.every((r) => r.ok) ? OKC : BADC, 13, RIGHT); }
