// ============================================
// 11 同じものをはかる質問たち ─ 「やわらかい？」だけでなく「ふんわり？」「おだやか？」…と、にた質問の点を足すと、1 つずつのばらつきが打ち消し合う。
// クロンバックの α = k/(k−1) ×（1 − 質問ごとの分散の和 ÷ 合計点の分散）　（k は質問の数）
// にた質問を足すほど α は上がる（スピアマン–ブラウンの式 α = k·r / (1 + (k−1)·r)、r は質問どうしの相関の平均）
// 注意：α が高くても「1 つのものをはかっている」証明にはならない。まったく別の 2 つのものをまぜても、質問が多ければ α は高くなる
// 1 1 つの次元　2 2 つの次元　3 ばらばら　↑↓ 質問の数　← → 質問どうしの相関　V 逆向きの質問を 1 つまぜる　N 別の評価者　R 最初から　S 画像を保存
// ============================================

const PEOPLE11 = 300;                    // 合成の評価者の人数（1 つの模様について、全員が全部の質問に答える）
const ASK11 = ['やわらかい', 'ふんわりした', 'やさしい', 'なめらかな', 'おだやかな', 'まろやかな', 'ゆるやかな', 'ほんわかした', 'しなやかな', 'まるい', 'やわらいだ', 'ゆったりした'];
const ALT11 = ['にぎやかな', '元気な', '派手な', 'あざやかな', 'いきいきした', 'はなやかな'];
const MODE11 = ['1 つの次元', '2 つの次元', 'ばらばらの質問'];
let mode11 = 1, k11 = 12, rr11 = 0.6, rev11 = false, seed11 = 11, dat11 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { mode11 = 1; k11 = 12; rr11 = 0.6; rev11 = false; seed11 = 11; rebuild11(); }
// ---- 模型：点数 = √r × 感じ方 + √(1−r) × ばらつき。感じ方は、2 つの次元なら前半と後半で別々（互いに無関係）
function answers11(md, k, r, m, rev) {
  let o = []; for (let i = 0; i < m; i++) { let fa = randn(), fb = randn(), row = []; for (let q = 0; q < k; q++) { let f = md === 2 ? 0 : md === 1 && q >= k / 2 ? fb : fa; row.push((md === 2 ? 0 : Math.sqrt(r) * f) + Math.sqrt(md === 2 ? 1 : 1 - r) * randn()); } if (rev) row[0] = -row[0]; o.push(row); } return o;
}
function covTable(x) { let k = x[0].length, m = x.length, mu = []; for (let q = 0; q < k; q++) mu.push(meanOf(x.map((r) => r[q]))); let c = winZero(k); for (let r of x) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) c[a][b] += ((r[a] - mu[a]) * (r[b] - mu[b])) / (m - 1); return c; }
function alphaOf(c, k) { let tr = 0, all = 0; for (let a = 0; a < k; a++) { tr += c[a][a]; for (let b = 0; b < k; b++) all += c[a][b]; } return all > 0 ? (k / (k - 1)) * (1 - tr / all) : NaN; }     // 合計点の分散 = 分散・共分散の表の全部の和
function spearBrown(k, r) { return (k * r) / (1 + (k - 1) * r); }
function meanCor(c, ok) { let s = 0, n = 0; for (let a = 0; a < c.length; a++) for (let b = 0; b < a; b++) if (ok(a, b)) { s += c[a][b] / Math.sqrt(c[a][a] * c[b][b]); n++; } return n ? s / n : NaN; }
function sub11(c, k) { if (mode11 !== 1) return c.slice(0, k).map((r) => r.slice(0, k)); let h = c.length / 2, id = []; for (let q = 0; q < k; q++) id.push(q % 2 ? h + (q - 1) / 2 : q / 2); return id.map((a) => id.map((b) => c[a][b])); }    // k 個だけ使うとき、2 つの次元なら両方から交互に
function rebuild11() { rngPush(seed11 * 111); let c = covTable(answers11(mode11, 12, rr11, PEOPLE11, rev11)); rngPop(); let cur = []; for (let k = 2; k <= 12; k++) cur.push([k, alphaOf(sub11(c, k), k)]); dat11 = { c, cur }; }

function draw() {
  paperBg();
  hudTitle('同じものをはかる質問たち：クロンバックの α と、その落とし穴', '1〜3 質問の集まり（' + MODE11[mode11] + '）　↑↓ 質問の数（' + k11 + '）　← → 同じ次元の質問どうしの相関（' + fmtN(rr11, 1) + '）　V 逆向きの質問（' + (rev11 ? 'あり' : 'なし') + '）　N 別の評価者　R 最初から　S 画像を保存');
  // ---- 左：模様と質問のことば
  let ms = Math.min(210, width * 0.165), cx = 40 + ms / 2; monAt(0, cx, 216, ms); note('この模様は、どのくらい…？', cx, 216 + ms / 2 + 28, INK, 14, CENTER);
  let c = sub11(dat11.c, k11), h = Math.min(27, (height - 440) / 12), use = []; for (let q = 0; q < k11; q++) use.push(mode11 === 1 && q % 2 ? 1 : 0); let cnt = [0, 0], nm = use.map((s, q) => (mode11 === 2 ? (q % 2 ? ALT11[(q - 1) / 2] : ASK11[q / 2]) : s ? ALT11[cnt[1]++] : ASK11[cnt[0]++]));
  // 2 つの次元のときは、表では同じ次元の質問をとなりに並べる
  let ord = use.map((_, q) => q).sort((a, b) => use[a] - use[b] || a - b); ord.forEach((q, j) => { let y = 380 + j * h; noStroke(); fill(...(use[q] ? AIC : SHU), mode11 === 2 ? 60 : 200); rect(40, y - 11, 12, 14); note(nm[q] + (rev11 && q === 0 ? ' → 逆：かたい' : ''), 62, y, INK, 14); });
  // ---- まん中：相関の表
  let x0 = 40 + ms + 80, sz = Math.min(width * 0.33, height - 330, 400), cw = sz / k11, y0 = 150; note('質問どうしの相関（' + PEOPLE11 + ' 人の合成の評価者）', x0, 122, INK, 14);
  ord.forEach((a, i) => ord.forEach((b, j) => { let r = c[a][b] / Math.sqrt(c[a][a] * c[b][b]); stroke(...WASHI); strokeWeight(1); fill(...(i === j ? LINEC : mixCol(PANEL, r > 0 ? SHU : AIC, clampv(Math.abs(r) * 1.15, 0, 1)))); rect(x0 + j * cw, y0 + i * cw, cw, cw, 2); if (cw > 29 && i !== j) note(fmtN(r, 1), x0 + (j + 0.5) * cw, y0 + (i + 0.5) * cw + 4, Math.abs(r) > 0.5 ? PANEL : INK, 11, CENTER); }));
  let within = meanCor(c, (a, b) => use[a] === use[b]), across = meanCor(c, (a, b) => use[a] !== use[b]), y = y0 + sz + 32;
  note(mode11 === 1 ? '同じ次元の中の相関：平均 ' + fmtN(within, 2) : '相関の平均 r = ' + fmtN(within, 2), x0, y, SHU, 15); if (mode11 === 1) note('ちがう次元の間の相関：平均 ' + fmtN(across, 2) + '（無関係）', x0, y + 24, AIC, 15);
  // ---- 右：α
  let gx = x0 + sz + 84, gw = width - gx - 44, al = alphaOf(c, k11), rb = meanCor(c, () => true); note('クロンバックの α', gx, 136, INK, 15); note(fmtN(al, 2), gx, 188, SHU, 46);
  let g = { x: gx, y: 250, w: gw, h: Math.min(230, height - 500), x0: 1.5, x1: 12.5, y0: 0, y1: 1 }; plotAxes(g, '質問の数 k', 'α', [2, 4, 6, 8, 10, 12], [0, 0.2, 0.4, 0.6, 0.8, 1]);
  let ks = [], ys = []; for (let k = 2; k <= 12; k += 0.25) { ks.push(k); ys.push(clampv(spearBrown(k, clampv(rb, -0.05, 1)), 0, 1)); } drawCurve(g, ks, ys, KIN, 3); for (let [k, v] of dat11.cur) { noStroke(); fill(...(k === k11 ? SHU : INK)); if (isFinite(v)) circle(gX(g, k), gY(g, clampv(v, 0, 1)), k === k11 ? 13 : 7); }
  let ty = g.y + g.h + 58; note('点：数えた α　金の線：いまの平均相関 ' + fmtN(rb, 2) + ' のときの式', gx, ty, DIMC, 12);
  let msg = mode11 === 0 ? ['質問を足すと α は上がる。', 'ばらつきが打ち消し合い、合計点が安定する。'] : mode11 === 1 ? ['α は高いのに、中身は無関係な 2 つのもの。', 'α だけ見て「1 つのものをはかれた」と言えない。', '相関の表を見る・因子を調べる（次のシリーズ）。'] : [rev11 ? 'にていない質問では、α は 0 のまわり。逆向きがまざると負にもなる。' : 'にていない質問を足しても、α は 0 に近いまま。']; if (rev11 && mode11 !== 2) msg = ['1 つだけ、ことばの向きが逆の質問がまざっている。', '点数を 8 − 点 に直してから足さないと、α は下がる。']; msg.forEach((s, i) => note(s, gx, ty + 30 + i * 22, mode11 === 1 || (rev11 && mode11 !== 2) ? SHU : MATSU, 14));
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '3') { mode11 = +key - 1; rebuild11(); }
  if (key === UP_ARROW) k11 = Math.min(12, k11 + 1);
  if (key === DOWN_ARROW) k11 = Math.max(2, k11 - 1);
  if (key === RIGHT_ARROW) { rr11 = Math.min(0.9, Math.round(rr11 * 10 + 1) / 10); rebuild11(); }
  if (key === LEFT_ARROW) { rr11 = Math.max(0.1, Math.round(rr11 * 10 - 1) / 10); rebuild11(); }
  if (key === 'v' || key === 'V') { rev11 = !rev11; rebuild11(); }
  if (key === 'n' || key === 'N') { seed11++; rebuild11(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('reliability', 'png');
  return false;
}

// やってみよう
// 1. 1（1 つの次元）で、相関を 0.3 にして質問を 2 → 12 に増やそう。α はどう変わる？
// 2. 2（2 つの次元）で、α が 0.8 をこえるのは質問が何個のとき？ 表を見れば、2 つのかたまりに気づく？
// 3. V で逆向きの質問をまぜると、表のどこが藍色になる？ 直し方は？
// 4. 質問を 12 個も聞かれたら、答える人はどうなる？ α 以外に考えることは？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(1111);
  let par = (k, r) => { let c = winZero(k); for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) c[a][b] = a === b ? 1 : r; return c; };
  check('どの質問も同じ相関 r なら、α はスピアマン–ブラウンの式とぴったり同じ（k = 2・5・12、r = 0.1・0.3・0.8）', [2, 5, 12].every((k) => [0.1, 0.3, 0.8].every((r) => near(alphaOf(par(k, r), k), spearBrown(k, r), 1e-12))));
  let x = answers11(0, 8, 0.4, 400, false), c = covTable(x), tot = x.map((r) => sumOf(r)), vt = (varOf(tot) * 400) / 399; check('分散・共分散の表の和 = 合計点の分散。そこから計算した α も、定義どおり', near(sumOf(c.map(sumOf)), vt, 1e-9) && near(alphaOf(c, 8), (8 / 7) * (1 - sumOf(c.map((r, i) => r[i])) / vt), 1e-9));
  check('400 人の α は、仕込んだ相関 0.4 からの予想 ' + fmtN(spearBrown(8, 0.4), 2) + ' と ±0.05', near(alphaOf(c, 8), spearBrown(8, 0.4), 0.05));
  let two = covTable(answers11(1, 12, 0.6, 2000, false)), a2 = alphaOf(two, 12), ac = meanCor(two, (a, b) => (a < 6) !== (b < 6)); check('無関係な 2 つの次元をまぜても α = ' + fmtN(a2, 2) + '（0.75 以上）。2 つの間の相関は 0 に近い（' + fmtN(ac, 2) + '）', a2 > 0.75 && near(ac, 0, 0.05));
  check('全部の質問に同じ点なら α = 1、ばらばらの質問なら α は 0 に近い', near(alphaOf(par(5, 1), 5), 1, 1e-12) && Math.abs(alphaOf(covTable(answers11(2, 12, 0, 2000, false)), 12)) < 0.15);
  let r0 = covTable(answers11(0, 6, 0.5, 500, false)), r1 = r0.map((r, a) => r.map((v, b) => ((a === 0) !== (b === 0) ? -v : v))); check('質問を 1 つ逆向きにすると、α ははっきり下がる（' + fmtN(alphaOf(r0, 6), 2) + ' → ' + fmtN(alphaOf(r1, 6), 2) + '）', alphaOf(r1, 6) < alphaOf(r0, 6) - 0.15);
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
