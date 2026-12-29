// ============================================
// 07 どちらが上か ─ 点数をつけず、2 つを見くらべて「どちらがにぎやか？」だけを答えてもらう。勝率から、物差しを作る。
// サーストンの比較判断の法則（ケース V）：感じ方は見るたびにゆれる（正規分布、どの模様も同じ幅）。差が大きいほど勝率は 1 に近づく：P(i が勝つ) = Φ(si − sj)
//   逆に、勝率の z 得点 Φ⁻¹(P) が差 si − sj になる。行ごとに平均すれば si（全体の平均を 0 にそろえる。単位は「差のゆれ」= 1）
// 勝率が 0 や 1 だと z は無限大。そこで（勝ち + 0.5）÷（回数 + 1）と補正する（C で入・切）
// ← → Z X 左右の模様　↑↓ 1 組あたりの回数　C 補正　N 別の評価者　R 最初から　S 画像を保存
// ============================================

const UNIT7 = 0.6;                       // ★ にぎやかさ 1 点が「差のゆれ」の何倍か（大きいほど、はっきり勝負がつく）
const TIMES7 = [5, 10, 20, 50, 100, 200, 500];
let ia7 = 7, ib7 = 1, ti7 = 3, fix7 = true, seed7 = 7, wn7 = null, done7 = 0, clk7 = 0, drops7 = [], fit7 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { ia7 = 7; ib7 = 1; ti7 = 3; fix7 = true; seed7 = 7; rebuild7(); }
function rebuild7() { seedRng(seed7 * 71); wn7 = winZero(8); done7 = 0; clk7 = 0; drops7 = []; fit7 = null; }
function truth7() { return centred(MONS.map((f) => UNIT7 * livelyOf(f))); }
function oneRound(v, wn, log) {          // どの組も 1 回ずつ。i と j の「その瞬間の感じ」を引いて、大きいほうが勝ち（1 つのゆれ σ = 1/√2 → 差のゆれは 1）
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { let a = v[i] + randn() / Math.SQRT2, b = v[j] + randn() / Math.SQRT2; if (a > b) wn[i][j]++; else wn[j][i]++; if (log) log(i, j, a, b); }
}
function countInf(wn) { let c = 0; for (let i = 0; i < wn.length; i++) for (let j = 0; j < wn.length; j++) if (i !== j && wn[i][j] === 0 && wn[j][i] > 0) c++; return c; }        // 勝率がちょうど 0 の組（相手から見れば 1）

function draw() {
  paperBg();
  let v = truth7(), m = TIMES7[ti7];
  hudTitle('どちらが上か：勝率から物差しを作る（サーストンの比較判断の法則）', '← → 左の模様　Z X 右の模様　↑↓ 1 組あたりの回数（' + m + ' 回）　C 勝率 0・1 の補正（' + (fix7 ? '入' : '切') + '）　N 別の評価者　R 最初から　S 画像を保存');
  if (done7 < m) { clk7 += Math.min(deltaTime, 100) / 1000; if (clk7 > 0.05) { clk7 = 0; let k = Math.max(1, Math.round(m / 60)); while (k-- > 0 && done7 < m) { oneRound(v, wn7, (i, j, a, b) => { if ((i === ia7 && j === ib7) || (i === ib7 && j === ia7)) drops7.push(i === ia7 ? [a, b] : [b, a]); }); done7++; } if (drops7.length > 14) drops7.splice(0, drops7.length - 14); fit7 = null; } }
  if (!fit7) fit7 = thurstoneV(wn7, fix7);
  // ---- 左上：2 つの正規分布の重なり
  let gx = 60, gw = width * 0.5 - 80, ms = Math.min(140, height * 0.17), base = 420, X = (q) => gx + ((q + 3) / 6) * gw, H = 105, pt = gaussCdf(v[ia7] - v[ib7]);
  [[ia7, SHU], [ib7, AIC]].forEach(([k, c], s) => {
    let mx = s ? gx + gw - ms / 2 : gx + ms / 2; monAt(k, mx, 188, ms); note('模様 ' + MONN[k], mx, 188 + ms / 2 + 22, c, 16, CENTER);
    noStroke(); fill(...c, 60); beginShape(); for (let i = 0; i <= 80; i++) { let q = -3 + (6 * i) / 80; vertex(X(q), base - H * Math.SQRT2 * gaussPdf((q - v[k]) * Math.SQRT2) * 1.7); } vertex(X(3), base); vertex(X(-3), base); endShape(CLOSE);
    stroke(...c); strokeWeight(2); line(X(v[k]), base, X(v[k]), base - H * 0.957);
  });
  stroke(...INK); strokeWeight(1.5); line(gx, base, gx + gw, base); note('← 静か　　その瞬間の感じ方　　にぎやか →', gx + gw / 2, base + 94, DIMC, 13, CENTER);
  drops7.forEach(([a, b], i) => { let y = base + 8 + (drops7.length - i) * 5; stroke(...(a > b ? SHU : AIC), 110); strokeWeight(2); line(X(clampv(a, -3, 3)), y, X(clampv(b, -3, 3)), y); noStroke(); fill(...SHU); circle(X(clampv(a, -3, 3)), y, 6); fill(...AIC); circle(X(clampv(b, -3, 3)), y, 6); });
  let nn = wn7[ia7][ib7] + wn7[ib7][ia7], cx = gx + gw / 2; note(ia7 === ib7 ? '同じ模様' : MONN[ia7] + ' が勝った割合', cx, 158, INK, 14, CENTER); note(ia7 === ib7 ? '—' : fmtN(nn ? wn7[ia7][ib7] / nn : 0.5, 2), cx, 198, SHU, 34, CENTER); note(ia7 === ib7 ? '' : '仕込んだ確率 Φ(' + fmtN(v[ia7] - v[ib7], 2) + ') = ' + fmtN(pt, 2), cx, 224, DIMC, 13, CENTER);
  // ---- 右上：勝率の表
  let tx = width * 0.5 + 76, cw = Math.min(56, (width - tx - 40) / 8), ch = 37, ty = 156; note('勝率の表（行が列に勝った割合）　' + done7 + ' / ' + m + ' 回', tx - 34, 120, INK, 14);
  for (let j = 0; j < 8; j++) { monAt(j, tx + (j + 0.5) * cw, ty - 14, 27); monAt(j, tx - 18, ty + (j + 0.5) * ch, 30); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    let x = tx + j * cw, y = ty + i * ch, t = wn7[i][j] + wn7[j][i], p = t ? wn7[i][j] / t : 0.5, ex = i !== j && t && (p === 0 || p === 1); stroke(...WASHI); strokeWeight(1); fill(...(i === j ? LINEC : p > 0.5 ? mixCol(PANEL, SHU, (p - 0.5) * 1.7) : mixCol(PANEL, AIC, (0.5 - p) * 1.7))); rect(x, y, cw, ch);
    if (i !== j) note(fmtN(p, 2), x + cw / 2, y + ch / 2 + 5, Math.abs(p - 0.5) > 0.3 ? PANEL : INK, ex ? 15 : 13, CENTER);
    if ((i === ia7 && j === ib7) || (i === ib7 && j === ia7)) { noFill(); stroke(...KIN); strokeWeight(3); rect(x + 1, y + 1, cw - 2, ch - 2); }
  }
  // ---- 下：できた物差し
  let sv = fit7.sv, bad = sv.some((q) => !isFinite(q)), ly = height - 112, lx = 90, lw = width - 180, S = (q) => lx + ((clampv(q, -2.2, 2.2) + 2.2) / 4.4) * lw; note('できた物差し（模様：推定した位置　黒い三角：仕込んだ位置）', 36, ly - 76, INK, 15);
  stroke(...INK); strokeWeight(2); line(lx, ly, lx + lw, ly); for (let q = -2; q <= 2; q++) { stroke(...INK); strokeWeight(1.5); line(S(q), ly, S(q), ly + 8); note(fmtN(q, 0), S(q), ly + 24, DIMC, 12, CENTER); }
  v.forEach((q, i) => { noStroke(); fill(...INK); triangle(S(q), ly - 2, S(q) - 6, ly - 13, S(q) + 6, ly - 13); if (isFinite(sv[i])) { monAt(i, S(sv[i]), ly - 38, 44); } });
  let inf = countInf(wn7); note(bad ? '勝率 0 や 1 の組が ' + inf + ' 組あり、z が無限大になって位置を決められない（C で補正）' : '勝率が 0 か 1 の組：' + inf + ' 組' + (inf ? '（補正して使う。その組の差は小さめに見積もられる）' : '') + '　　仕込んだ値との相関 ' + fmtN(corrOf(sv, v), 3), 36, ly + 56, bad ? BADC : MATSU, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) { ia7 = (ia7 + 1) % 8; drops7 = []; }
  if (key === LEFT_ARROW) { ia7 = (ia7 + 7) % 8; drops7 = []; }
  if (key === 'x' || key === 'X') { ib7 = (ib7 + 1) % 8; drops7 = []; }
  if (key === 'z' || key === 'Z') { ib7 = (ib7 + 7) % 8; drops7 = []; }
  if (key === UP_ARROW) { ti7 = Math.min(TIMES7.length - 1, ti7 + 1); rebuild7(); }
  if (key === DOWN_ARROW) { ti7 = Math.max(0, ti7 - 1); rebuild7(); }
  if (key === 'c' || key === 'C') { fix7 = !fix7; fit7 = null; }
  if (key === 'n' || key === 'N') { seed7++; rebuild7(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('thurstone', 'png');
  return false;
}

// やってみよう
// 1. 左右の模様を変えて、2 つの山の重なりと勝率の関係を見よう。山がぴったり重なると勝率は？
// 2. ↓ で 5 回にすると、勝率 0 や 1 の組はいくつ出る？ C で補正を切ると物差しはどうなる？
// 3. ★ UNIT7 を 2 にすると、ほとんどの組で勝負がはっきりする。物差しは正確になる？（だれもまよわないと、差の大きさは分からない）
// 4. 物差しに「0」はある？ ここで 0 は平均の位置で、「まったくにぎやかでない」という意味ではない

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(707);
  check('Φ(0) = 0.5、Φ(1.96) = 0.975、Φ(x) + Φ(−x) = 1、Φ⁻¹ はちょうど逆', near(gaussCdf(0), 0.5, 1e-15) && near(gaussCdf(1.959964), 0.975, 1e-6) && [0.3, 1.1, 2.7, 4].every((x) => near(gaussCdf(x) + gaussCdf(-x), 1, 1e-12) && near(probit(gaussCdf(x)), x, 1e-6)));
  let v = truth7(), ex = v.map((a) => v.map((b) => gaussCdf(a - b) * 1e6)), f0 = thurstoneV(ex, false); check('勝率が仕込んだ確率どおりなら、物差しは仕込んだ値と一致（平均 0 にそろえて ±1e-5）', f0.sv.every((q, i) => near(q, v[i], 1e-5)));
  let wn = winZero(8); for (let k = 0; k < 3000; k++) oneRound(v, wn); let f = thurstoneV(wn, true); check('どの組も 3000 回：推定は仕込んだ値と ±0.08、平均 0', f.sv.every((q, i) => near(q, v[i], 0.08)) && near(meanOf(f.sv), 0, 1e-9));
  let sse = (s) => { let t = 0; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (i !== j) t += (f.zz[i][j] - (s[i] - s[j])) ** 2; return t; }, b0 = sse(f.sv); check('行の平均は、z 得点の表への最小 2 乗の当てはめ（どの値を少し動かしても、ずれは大きくなる）', f.sv.every((_, i) => [-0.01, 0.01].every((d) => sse(f.sv.map((q, k) => q + (k === i ? d : 0))) > b0)));
  let w1 = winZero(2); w1[0][1] = 5; let r0 = thurstoneV(w1, false), r1 = thurstoneV(w1, true); check('5 戦全勝：補正なしでは無限大、補正すると (5 + 0.5) / (5 + 1) = 0.917 として有限', !isFinite(r0.sv[0]) && isFinite(r1.sv[0]) && near(r1.zz[0][1], probit(5.5 / 6), 1e-9) && near(r1.zz[0][1], -r1.zz[1][0], 1e-6));
  let p = f.zz.every((r, i) => r.every((q, j) => near(q, -f.zz[j][i], 1e-6))); check('z 得点の表は、行と列を入れかえると符号が逆になる', p && f.zz[6][5] > 1);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine() + '　合成の評価データ', width - 24, height - 12, selfTestResults.every((r) => r.ok) ? OKC : BADC, 13, RIGHT); }
