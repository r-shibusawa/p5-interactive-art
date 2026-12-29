// ============================================
// 09 どのくらい上か ─ 2 つを順に見せ、「先に見たほうが、どのくらいにぎやか？」に −2〜+2 の点をつけてもらう（シェッフェの一対比較）。
// 使う形は、原法：順番つきの組（先 i、後 j）ごとに別々の r 人が 1 回だけ答える（個人差は「残り」に入る）。
//   点数 = (αi − αj) + γij + δij + 残り　　α 主効果（合計 0）、γ 組合せ効果（γij = −γji）、δ 順序効果（δij = δji：先に見たほうが有利なら +）
// 平方和は、主効果 + 組合せ効果 + 順序効果 + 残り = 全体　とぴったり分かれる
// O 順序効果を仕込む　K 組合せ効果を仕込む　↑↓ 人数 r　N 別の評価者　R 最初から　S 画像を保存
// ============================================

const PICK9 = [5, 2, 3, 7, 1, 6];        // 使う 6 つの模様（静か → にぎやか）
const T9 = 6, SD9 = 0.8, UNIT9 = 0.42;   // 模様の数、★ ばらつき、★ にぎやかさ → 点数の倍率
let r9 = 10, ord9 = true, cmb9 = false, seed9 = 9, dat9 = null, an9 = null, clk9 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { r9 = 10; ord9 = true; cmb9 = false; seed9 = 9; rebuild9(); }
function gamma9(i, j) { let d = (((j - i) % T9) + T9) % T9; return d === 1 ? 0.5 : d === T9 - 1 ? -0.5 : 0; }     // となりにだけ特別に強い（6 と 1 もとなり）：主効果では説明できない、ぐるりと回る形
function truth9() { return centred(PICK9.map((k) => UNIT9 * livelyOf(MONS[k]))); }
function sim9(a, r, sd, od, cb, raw) {  // x[i][j][k]：先 i、後 j、k 人めの点数
  let x = []; for (let i = 0; i < T9; i++) { x.push([]); for (let j = 0; j < T9; j++) { let c = []; if (i !== j) for (let k = 0; k < r; k++) { let v = a[i] - a[j] + (cb ? gamma9(i, j) : 0) + od + (sd ? sd * randn() : 0); c.push(raw ? v : clampv(Math.round(v), -2, 2)); } x[i].push(c); } } return x;
}
function anova9(x) {                     // シェッフェの分散分析（原法）
  let t = x.length, r = x[0][1].length, m = winZero(t), pi = winZero(t), de = winZero(t), tot = 0, err = 0;
  for (let i = 0; i < t; i++) for (let j = 0; j < t; j++) if (i !== j) { m[i][j] = meanOf(x[i][j]); for (let v of x[i][j]) { tot += v * v; err += (v - m[i][j]) ** 2; } }       // 全体と残りは、点数から別々に計算
  for (let i = 0; i < t; i++) for (let j = 0; j < t; j++) if (i !== j) { pi[i][j] = (m[i][j] - m[j][i]) / 2; de[i][j] = (m[i][j] + m[j][i]) / 2; }
  let al = pi.map((q) => sumOf(q) / t), ga = pi.map((q, i) => q.map((v, j) => (i === j ? 0 : v - (al[i] - al[j])))), sA = 2 * r * t * sumOf(al.map((v) => v * v)), sG = 0, sD = 0;
  for (let i = 0; i < t; i++) for (let j = i + 1; j < t; j++) { sG += 2 * r * ga[i][j] ** 2; sD += 2 * r * de[i][j] ** 2; }
  let df = [t - 1, ((t - 1) * (t - 2)) / 2, (t * (t - 1)) / 2, t * (t - 1) * (r - 1)], ss = [sA, sG, sD, err], ve = df[3] ? err / df[3] : NaN; return { m, al, ga, de, ss, df, tot, F: ss.slice(0, 3).map((s, k) => s / df[k] / ve), ve };
}
function rebuild9() { rngPush(seed9 * 97); dat9 = sim9(truth9(), r9, SD9, ord9 ? 0.35 : 0, cmb9, false); rngPop(); an9 = anova9(dat9); }

function draw() {
  paperBg();
  hudTitle('どのくらい上か：点数つきの一対比較を、分散分析で分ける（シェッフェの方法）', 'O 順序効果を仕込む（' + (ord9 ? '先に見たほうが +0.35' : 'なし') + '）　K 組合せ効果を仕込む（' + (cmb9 ? 'あり' : 'なし') + '）　↑↓ 1 組の人数 r（' + r9 + '）　N 別の評価者　R 最初から　S 画像を保存');
  clk9 += Math.min(deltaTime, 100) / 1000; let nn = T9 * (T9 - 1), cur = Math.floor(clk9 / 1.3) % nn, ci = Math.floor(cur / (T9 - 1)), cj = cur % (T9 - 1); if (cj >= ci) cj++; let ans = dat9[ci][cj][Math.floor(clk9 / (1.3 * nn)) % r9], ph = (clk9 / 1.3) % 1;
  // ---- 左上：いまの問い（先 → 後 → 点数）
  let s = Math.min(134, width * 0.105), lx = 44 + s / 2; monAt(PICK9[ci], lx, 200, s); note('先に見る：' + MONN[PICK9[ci]], lx, 200 + s / 2 + 24, INK, 15, CENTER); if (ph > 0.25) monAt(PICK9[cj], lx + s + 50, 200, s); note('後に見る：' + MONN[PICK9[cj]], lx + s + 50, 200 + s / 2 + 24, INK, 15, CENTER);
  let sx = lx + s * 1.5 + 90, sw = Math.max(170, width * 0.47 - sx); stroke(...INK); strokeWeight(1.5); line(sx, 214, sx + sw, 214); for (let q = -2; q <= 2; q++) { let x = sx + ((q + 2) / 4) * sw, on = ph > 0.5 && q === ans; stroke(...INK); strokeWeight(1.5); fill(...(on ? SHU : PANEL)); circle(x, 214, on ? 30 : 18); note((q > 0 ? '+' : '') + fmtN(q, 0), x, 250, on ? SHU : DIMC, 15, CENTER); } note('先のほうが、にぎやか？', sx, 178, INK, 14); note('いいえ', sx, 274, DIMC, 12, CENTER); note('はい', sx + sw, 274, DIMC, 12, CENTER);
  // ---- 左下：平均点の表
  let x0 = 104, y0 = 380, cw = Math.min(66, (width * 0.44 - x0) / 6), ch = Math.min(50, (height - y0 - 88) / 6); note('平均点の表（行 = 先、列 = 後）', 36, 342, INK, 14);
  for (let i = 0; i < T9; i++) { monAt(PICK9[i], x0 + (i + 0.5) * cw, y0 - 17, 30); monAt(PICK9[i], x0 - 24, y0 + (i + 0.5) * ch, 34); for (let j = 0; j < T9; j++) { let v = an9.m[i][j]; stroke(...WASHI); strokeWeight(1); fill(...(i === j ? LINEC : mixCol(PANEL, v > 0 ? SHU : AIC, clampv(Math.abs(v) / 2, 0, 1)))); rect(x0 + j * cw, y0 + i * ch, cw, ch); if (i !== j) note(fmtN(v, 1), x0 + (j + 0.5) * cw, y0 + (i + 0.5) * ch + 5, Math.abs(v) > 1 ? PANEL : INK, 14, CENTER); if (i === ci && j === cj) { noFill(); stroke(...KIN); strokeWeight(3); rect(x0 + j * cw + 1, y0 + i * ch + 1, cw - 2, ch - 2); } } }
  let u01 = an9.m[0][5], u10 = an9.m[5][0]; note('対角線をはさんだ 2 つを足すと 0？　' + fmtN(u01, 1) + ' と ' + fmtN(u10, 1) + ' → 順序効果がなければ、ほぼ 0', 36, y0 + 6 * ch + 26, DIMC, 13);
  // ---- 右上：主効果の物差し
  let gx = width * 0.5 + 30, gw = width - gx - 50, tr = truth9(), X = (q) => gx + ((clampv(q, -1.4, 1.4) + 1.4) / 2.8) * gw, ly = 204; note('主効果 α（6 つの模様の物差し。合計 0）', gx, 124, INK, 15); stroke(...INK); strokeWeight(2); line(gx, ly, gx + gw, ly); for (let q = -1; q <= 1; q++) { stroke(...INK); strokeWeight(1.5); line(X(q), ly, X(q), ly + 8); note(fmtN(q, 0), X(q), ly + 24, DIMC, 12, CENTER); }
  tr.forEach((q, i) => { noStroke(); fill(...INK); triangle(X(q), ly - 2, X(q) - 5, ly - 11, X(q) + 5, ly - 11); monAt(PICK9[i], X(an9.al[i]), ly - 36, 44); }); note('黒い三角：仕込んだ値', gx + gw, 124, DIMC, 12, RIGHT);
  // ---- 右中：平方和の分かれ方
  let nm = ['主効果', '組合せ効果', '順序効果', '残り（ばらつき）'], cs = [SHU, KIN, AIC, LINEC], bx = gx, by = 268; note('全体の平方和 ' + fmtN(an9.tot, 1) + ' を分ける', gx, by - 10, INK, 15); an9.ss.forEach((q, k) => { let w = (gw * q) / an9.tot; noStroke(); fill(...cs[k]); rect(bx, by, w, 40); if (w > 44) note(fmtN((100 * q) / an9.tot, 0) + ' %', bx + w / 2, by + 26, k === 3 ? INK : PANEL, 14, CENTER); bx += w; });
  let ty = by + 78, col = [0, 0.36, 0.56, 0.72, 0.88].map((q) => gx + q * gw); ['成分', '平方和', '自由度', '平均平方', 'F'].forEach((h, k) => note(h, col[k], ty, DIMC, 13)); nm.forEach((q, k) => { let y = ty + 30 + k * 28; noStroke(); fill(...cs[k]); rect(col[0], y - 12, 14, 14); note(q, col[0] + 22, y, INK, 14); note(fmtN(an9.ss[k], 1), col[1], y, INK, 14); note(an9.df[k] + '', col[2], y, INK, 14); note(fmtN(an9.ss[k] / an9.df[k], 2), col[3], y, INK, 14); if (k < 3) note(fmtN(an9.F[k], 1), col[4], y, an9.F[k] > 3 ? SHU : INK, 15); });
  note('F = 平均平方 ÷ 残りの平均平方。効果がなければ 1 くらいになる', gx, ty + 146, DIMC, 13);
  let yy = ty + 186; note('順序効果の平均 ' + fmtN(meanOf(an9.de.flatMap((q, i) => q.filter((_, j) => j !== i))), 2) + (ord9 ? '（仕込み 0.35）' : '（仕込み 0）') + '：先に見たほうが、これだけ高くつく', gx, yy, INK, 14); note('組合せ効果：物差しの差だけでは説明できない「この組だけの相性」', gx, yy + 26, INK, 14);
  note('同じ評価者に全部の組を聞いて、個人差も分ける変形もある（中屋の変法など）。', gx, yy + 60, DIMC, 13); note('点数は 5 段階に丸めて範囲も切るので、α は仕込んだ値より少し縮むことがある。', gx, yy + 80, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'o' || key === 'O') { ord9 = !ord9; rebuild9(); }
  if (key === 'k' || key === 'K') { cmb9 = !cmb9; rebuild9(); }
  if (key === UP_ARROW) { r9 = Math.min(60, r9 + 5); rebuild9(); }
  if (key === DOWN_ARROW) { r9 = Math.max(5, r9 - 5); rebuild9(); }
  if (key === 'n' || key === 'N') { seed9++; rebuild9(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('scheffe', 'png');
  return false;
}

// やってみよう
// 1. O で順序効果を切ると、F はどのくらい変わる？ 主効果の物差しは変わる？
// 2. K で組合せ効果を入れると、表のどこが変わる？ 物差しだけを見て気づける？
// 3. 順序効果があっても主効果が正しく出るのは、どの組も両方の順番で聞いているから。片方だけなら？
// 4. 07 の「どちらが上か」だけの答えとくらべて、点数をつけると何が得で、何が手間？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(909);
  let a = truth9(), x = sim9(a, 8, 0.8, 0.3, true, false), A = anova9(x);
  check('主効果 + 組合せ + 順序 + 残り = 全体の平方和（残りは点数から別に計算）、自由度の和 = 点数の数', near(sumOf(A.ss), A.tot, 1e-8) && sumOf(A.df) === T9 * (T9 - 1) * 8 && A.ss.every((s) => s > 0));
  check('主効果の合計は 0、組合せ効果は行ごとの合計も 0 で γij = −γji、順序効果は δij = δji', near(sumOf(A.al), 0, 1e-12) && A.ga.every((q, i) => near(sumOf(q), 0, 1e-12) && q.every((v, j) => near(v, -A.ga[j][i], 1e-12) && near(A.de[i][j], A.de[j][i], 1e-12))));
  let y = anova9(sim9(a, 2, 0, 0.3, false, true)); check('ばらつきも丸めもなければ、主効果と順序効果がそのままもどり、組合せと残りは 0', y.al.every((v, i) => near(v, a[i], 1e-9)) && near(y.de[0][1], 0.3, 1e-9) && near(y.ss[1], 0, 1e-12) && near(y.ss[3], 0, 1e-12));
  let c = anova9(sim9(a.map(() => 0), 2, 0, 0, true, true)); check('組合せ効果だけを仕込むと、主効果 0・組合せ ±0.5 になる（回る形は物差しに表せない）', c.al.every((v) => near(v, 0, 1e-12)) && near(c.ga[0][1], 0.5, 1e-9) && near(c.ga[5][0], 0.5, 1e-9) && near(c.ga[0][3], 0, 1e-9));
  let f0 = [], f1 = []; for (let k = 0; k < 60; k++) { f0.push(anova9(sim9(a, 10, 0.8, 0, false, true)).F[2]); f1.push(anova9(sim9(a, 10, 0.8, 0.35, false, true)).F[2]); } check('順序効果の F は、仕込まなければ平均ほぼ 1（' + fmtN(meanOf(f0), 2) + '）、仕込むと大きい（' + fmtN(meanOf(f1), 1) + '）', near(meanOf(f0), 1, 0.25) && meanOf(f1) > 3);
  let b = anova9(sim9(a, 200, 0.8, 0.35, true, false)); check('200 人ずつ：点数を丸めても、主効果の順番は仕込みどおり', spearman(b.al, a) > 0.999);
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
