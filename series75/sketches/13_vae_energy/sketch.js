// ============================================
// 13 VAE とエネルギーモデル ─ 同じ行動のデータ（輪の 8 つの取っ手：どこをつかんでもよい）を、ほかの 2 つのしくみで生成してくらべる。
// VAE：行動を 2 つの数（潜在変数 z）に圧縮して戻す。z = μ + σ·eps（再パラメータ化）で微分できるようにし、損失 = 戻しの誤差 + β·KL。
// 生成は z を N(0, I) から引いて戻すだけ（1 回で速い）。β が小さいと、山と山の「間」にも点が出やすい。
// エネルギーモデル：もっともらしい所ほど低い E(x) を学ぶ（データは下げ、モデルが作った点は上げる）。生成は E の坂を下るランジュバン法（何歩も歩くので遅い。歩幅と歩数で、山のまわりのぼやけ方が変わる）。
// ↑↓ KL の重み β / ← → ランジュバン法の歩幅 / スペース エネルギーの点をまき直す / R 学習をやり直す
// ============================================

const ZD = 2, SIGX2 = 0.02, ALPHA_E = 0.1, NBUF = 512, NL_TRAIN = 5;   // ★ 潜在変数の数、戻しの誤差の重み（1/SIGX2）、エネルギーの大きさの罰、持ち越す点の数、学習中のランジュバン歩数
const HID = 32, BS = 64, NSHOW = 400, MODES = 8;
let klW = 1, langEps = 0.02, dataPts = null, enc, dec, oEnc, oDec, enet, oEne, buf = null, show = null, vaePts = null, vSteps = 0, eSteps = 0;
let vLoss = [], vAcc = 0, eGap = [], eAcc = 0, eMap = null, eMapAt = 0, scores = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rebuild() {
  seedRng(7513); dataPts = makeShape(1, 2000);
  enc = makeNet([2, HID, HID, 2 * ZD]); dec = makeNet([ZD, HID, HID, 2]); oEnc = makeAdam(enc); oDec = makeAdam(dec);
  enet = makeNet([2, HID, HID, 1]); oEne = makeAdam(enet); vSteps = 0; eSteps = 0; vLoss = []; eGap = []; vAcc = 0; eAcc = 0;
  buf = new Float64Array(2 * NBUF); for (let j = 0; j < buf.length; j++) buf[j] = -2.5 + 5 * rnd();
  scatterShow(); for (let k = 0; k < 120; k++) vaeTrainStep(); for (let k = 0; k < 40; k++) ebmTrainStep(); refresh();
}
function scatterShow() { show = new Float64Array(2 * NSHOW); for (let j = 0; j < show.length; j++) show[j] = -2.5 + 5 * rnd(); }
function klOf(mu, lv) { return 0.5 * (mu * mu + Math.exp(lv) - 1 - lv); }   // ★ KL( N(μ, e^lv) ‖ N(0, 1) )（1 次元ぶん）
// ★ VAE の損失と勾配：エンコーダ → (μ, log σ²) → z = μ + σ·eps → デコーダ → x_hat
function vaeLoss(X, E, B, gEnc, gDec) {
  let o = Float64Array.from(netRun(enc, X, B)), Z = new Float64Array(B * ZD), loss = 0;
  for (let n = 0; n < B; n++) for (let d = 0; d < ZD; d++) { let mu = o[n * 2 * ZD + d], lv = clampv(o[n * 2 * ZD + ZD + d], -8, 4); Z[n * ZD + d] = mu + Math.exp(0.5 * lv) * E[n * ZD + d]; loss += klW * klOf(mu, lv); }
  let xh = netRun(dec, Z, B), gx = new Float64Array(B * 2);
  for (let j = 0; j < B * 2; j++) { let e = xh[j] - X[j]; loss += (0.5 * e * e) / SIGX2; gx[j] = e / SIGX2 / B; }
  if (!gEnc) return loss / B;
  let gz = netBack(dec, B, gx, gDec), go = new Float64Array(B * 2 * ZD);
  for (let n = 0; n < B; n++) for (let d = 0; d < ZD; d++) {
    let mu = o[n * 2 * ZD + d], raw = o[n * 2 * ZD + ZD + d], lv = clampv(raw, -8, 4), inside = raw > -8 && raw < 4 ? 1 : 0;
    go[n * 2 * ZD + d] = gz[n * ZD + d] + (klW * mu) / B;                                                                        // ∂/∂μ
    go[n * 2 * ZD + ZD + d] = inside * (gz[n * ZD + d] * 0.5 * Math.exp(0.5 * lv) * E[n * ZD + d] + (klW * 0.5 * (Math.exp(lv) - 1)) / B);   // ∂/∂ log σ²
  }
  netRun(enc, X, B); netBack(enc, B, go, gEnc);
  return loss / B;
}
function vaeTrainStep() {
  let X = new Float64Array(BS * 2), E = new Float64Array(BS * ZD);
  for (let n = 0; n < BS; n++) { let i = Math.floor(rnd() * 2000); X[2 * n] = dataPts[2 * i]; X[2 * n + 1] = dataPts[2 * i + 1]; }
  for (let j = 0; j < E.length; j++) E[j] = randn();
  let gE = zeroGrads(enc), gD = zeroGrads(dec); vAcc += vaeLoss(X, E, BS, gE, gD); adamStep(enc, oEnc, gE, 0.003); adamStep(dec, oDec, gD, 0.003); vSteps++;
  if (vSteps % 50 === 0) { vLoss.push(vAcc / 50); vAcc = 0; }
}
// ---- エネルギーモデル
function energyGrad(x, B) { netRun(enet, x, B); return netBack(enet, B, new Float64Array(B).fill(1), null); }   // ★ ∂E/∂x（入力についての勾配）
function langevin(x, B, n, eps) { for (let s = 0; s < n; s++) { let g = energyGrad(x, B); for (let j = 0; j < x.length; j++) x[j] = clampv(x[j] - 0.5 * eps * clampv(g[j], -20, 20) + Math.sqrt(eps) * randn(), -3, 3); } }
function ebmLoss(xp, xn, B, grads) {     // ★ 損失 = 平均 E(データ) − 平均 E(モデルの点) + α·平均 E²（E が大きくなりすぎないように）
  let ep = Float64Array.from(netRun(enet, xp, B)), gp = new Float64Array(B), loss = 0;
  for (let k = 0; k < B; k++) { loss += ep[k] / B + (ALPHA_E * ep[k] * ep[k]) / B; gp[k] = (1 + 2 * ALPHA_E * ep[k]) / B; }
  if (grads) netBack(enet, B, gp, grads);
  let en = Float64Array.from(netRun(enet, xn, B)), gn = new Float64Array(B);
  for (let k = 0; k < B; k++) { loss += -en[k] / B + (ALPHA_E * en[k] * en[k]) / B; gn[k] = (-1 + 2 * ALPHA_E * en[k]) / B; }
  if (grads) netBack(enet, B, gn, grads);
  return { loss, gap: meanOf(Array.from(en)) - meanOf(Array.from(ep)) };
}
function ebmTrainStep() {                // 持ち越した点（5% はまき直す）を少しランジュバン法で動かして「モデルの点」に
  let B = 64, xp = new Float64Array(2 * B), xn = new Float64Array(2 * B), idx = [];
  for (let k = 0; k < B; k++) {
    let i = Math.floor(rnd() * 2000), b = Math.floor(rnd() * NBUF); xp[2 * k] = dataPts[2 * i]; xp[2 * k + 1] = dataPts[2 * i + 1]; idx.push(b);
    if (rnd() < 0.05) { buf[2 * b] = -2.5 + 5 * rnd(); buf[2 * b + 1] = -2.5 + 5 * rnd(); }
    xn[2 * k] = buf[2 * b]; xn[2 * k + 1] = buf[2 * b + 1];
  }
  langevin(xn, B, NL_TRAIN, 0.02); for (let k = 0; k < B; k++) { buf[2 * idx[k]] = xn[2 * k]; buf[2 * idx[k] + 1] = xn[2 * k + 1]; }
  let grads = zeroGrads(enet), r = ebmLoss(xp, xn, B, grads); adamStep(enet, oEne, grads, 0.002); eSteps++; eAcc += r.gap;
  if (eSteps % 25 === 0) { eGap.push(eAcc / 25); eAcc = 0; }
}
function coverage(pts) {                 // ★ 山を何個とらえたか（山の 0.35 以内に 3% 以上）、どの山からも遠い点の割合
  let n = pts.length / 2, cnt = new Array(MODES).fill(0), off = 0;
  for (let i = 0; i < n; i++) { let best = Infinity, bk = 0; for (let m = 0; m < MODES; m++) { let a = (m * Math.PI) / 4, d = Math.hypot(pts[2 * i] - 1.4 * Math.cos(a), pts[2 * i + 1] - 1.4 * Math.sin(a)); if (d < best) { best = d; bk = m; } } if (best < 0.35) cnt[bk]++; else off++; }
  return { modes: cnt.filter((c) => c >= 0.03 * n).length, off: off / n };
}
function refresh() {                     // VAE の生成、エネルギーの地図、成績
  let Z = new Float64Array(NSHOW * ZD); for (let j = 0; j < Z.length; j++) Z[j] = randn();
  vaePts = Float64Array.from(netRun(dec, Z, NSHOW));
  let G = 36, P = new Float64Array(2 * G * G); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { P[2 * (j * G + i)] = -2.6 + (5.2 * (i + 0.5)) / G; P[2 * (j * G + i) + 1] = 2.6 - (5.2 * (j + 0.5)) / G; }
  eMap = Float64Array.from(netRun(enet, P, G * G));
  let ref = dataPts.subarray(0, 2 * NSHOW);
  scores = { v: Object.assign(coverage(vaePts), { d: swd(vaePts, ref) }), e: Object.assign(coverage(show), { d: swd(show, ref) }) };
}

function draw() {
  paper();
  for (let k = 0; k < 3; k++) vaeTrainStep();
  if (eSteps < 4000) ebmTrainStep();
  langevin(show, NSHOW, 1, langEps);
  if (frameCount >= eMapAt) { refresh(); eMapAt = frameCount + 30; }
  hudTitle('VAE とエネルギーモデル：同じデータを、圧縮して戻す / 坂を下って作る', '↑↓ KL の重み β = ' + fmtN(klW, 2) + '　← → ランジュバン法の歩幅 ' + fmtN(langEps, 3) + '　スペース エネルギーの点をまき直す　R 学習をやり直す');
  let P = Math.min((width - 120) / 3, height - 330), y0 = 120;
  let names = ['データ（輪の 8 つの取っ手）', 'VAE：z ~ N(0, I) → デコーダ', 'エネルギーモデル：ランジュバン法の点'];
  for (let c = 0; c < 3; c++) {
    let x0 = 40 + c * (P + 20), vw = { ox: x0 + P / 2, oy: y0 + P / 2, s: P / 5.6 };
    panelBox(x0, y0, P, P); note(names[c], x0, y0 - 8, [VERM, INDIGO, TEAL][c], 14);
    if (c === 2 && eMap) {               // エネルギーの地図（低い = 濃い）
      let G = 36, cs = (5.2 / G) * vw.s, lo = Math.min(...eMap), hi = Math.max(...eMap); noStroke();
      for (let k = 0; k < G * G; k++) { let v = (eMap[k] - lo) / Math.max(1e-9, hi - lo); let w = 0.35 * (1 - v) * (1 - v); fill(PANEL[0] + w * (TEAL[0] - PANEL[0]), PANEL[1] + w * (TEAL[1] - PANEL[1]), PANEL[2] + w * (TEAL[2] - PANEL[2])); rect(vw.ox + (-2.6 + (5.2 * (k % G)) / G) * vw.s, vw.oy - (2.6 - (5.2 * Math.floor(k / G)) / G) * vw.s, cs + 0.8, cs + 0.8); }
    }
    let pts = c === 0 ? dataPts.subarray(0, 2 * NSHOW) : c === 1 ? vaePts : show;
    if (pts) dots(pts, [VERM, INDIGO, TEAL][c], 150, 3.5, vw, 2.75);
    let sc = c === 1 ? scores && scores.v : c === 2 ? scores && scores.e : null;
    if (sc) { note('とらえた山 ' + sc.modes + ' / 8　山から遠い点 ' + fmtN(sc.off * 100, 0) + ' %', x0, y0 + P + 22, INK, 13); note('データとのずれ ' + fmtN(sc.d, 3), x0, y0 + P + 42, INK, 13); }
  }
  // ---- 下：学習の様子と説明
  let gy = y0 + P + 90, gh = Math.max(50, Math.min(110, height - gy - 40));
  let g1 = { x: 40, y: gy, w: P, h: gh, x0: 0, x1: Math.max(20, vLoss.length), y0: 0, y1: 30 };
  plotAxes(g1, 'VAE 学習（× 50）', 'VAE の損失（戻しの誤差 + β·KL）', [0, g1.x1], [0, 15, 30]); drawCurve(g1, vLoss, INDIGO, 2);
  let g2 = { x: 40 + P + 20, y: gy, w: P, h: gh, x0: 0, x1: 160, y0: -1, y1: 3 };
  plotAxes(g2, 'エネルギー学習（× 25）', 'E(モデルの点) − E(データ)', [0, 80, 160], [-1, 0, 1, 2, 3]); drawCurve(g2, eGap, TEAL, 2);
  let tx = 40 + 2 * (P + 20);
  note('VAE：KL の重み β を上げると z が N(0, I) にそろい、', tx, gy + 6, DIMC, 13);
  note('引いた z がどれも「どこかの山」に戻る。下げると戻しは', tx, gy + 26, DIMC, 13);
  note('正確だが、引いた z が山と山の間に行きやすい', tx, gy + 46, DIMC, 13);
  note('エネルギー：データの E を下げ、ランジュバン法で作った', tx, gy + 76, DIMC, 13);
  note('点の E を上げる。差 > 0 のうちは、作った点がまだ', tx, gy + 96, DIMC, 13); note('データより「ありえない」所にもいる', tx, gy + 116, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) klW = Math.min(8, klW * 1.5);
  if (key === DOWN_ARROW) klW = Math.max(0.05, klW / 1.5);
  if (key === LEFT_ARROW) langEps = Math.max(0.002, langEps / 1.5);
  if (key === RIGHT_ARROW) langEps = Math.min(0.2, langEps * 1.5);
  if (key === ' ') scatterShow();
  if (key === 'r' || key === 'R') rebuild();
  return false;
}

// やってみよう
// 1. β を 0.1 まで下げると VAE の点はどうなる？ 4 まで上げると？（とらえた山と、山から遠い点の割合を見る）
// 2. スペースでエネルギーの点をまき直し、ランジュバン法で山に集まるまでの時間を見よう。歩幅を変えると？
// 3. ZD を 1 にすると（z が 1 つの数）、8 つの山を輪のように並べて表せる？
// 4. 3 つの作り方（拡散・フロー 04〜07、VAE、エネルギー）を、速さ・山のとらえ方でくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7524); let okK = true; for (let k = 0; k < 200; k++) if (!(klOf(randn() * 2, randn() * 2) >= 0)) okK = false;
  check('KL の項は 0 以上（200 通り）で、μ = 0・σ = 1 のときちょうど 0', okK && klOf(0, 0) === 0);
  let keepE = enc, keepD = dec, keepN = enet, keepB = klW;
  enc = makeNet([2, 6, 5, 2 * ZD]); dec = makeNet([ZD, 6, 5, 2]); klW = 0.7;
  let X = new Float64Array(10), E = new Float64Array(5 * ZD); for (let j = 0; j < 10; j++) X[j] = randn(); for (let j = 0; j < E.length; j++) E[j] = randn();
  let gE = zeroGrads(enc), gD = zeroGrads(dec); vaeLoss(X, E, 5, gE, gD);
  check('VAE：デコーダの勾配 = 中心差分（同じ eps で、相対誤差 < 1e-4）', gradCheck(dec, () => vaeLoss(X, E, 5, null, null), gD, 6) < 1e-4);
  check('VAE：再パラメータ化を通したエンコーダの勾配 = 中心差分（KL の項こみ）', gradCheck(enc, () => vaeLoss(X, E, 5, null, null), gE, 6) < 1e-4);
  enet = makeNet([2, 6, 5, 1]); let xx = Float64Array.of(0.3, -0.7, 1.1, 0.4), gx = energyGrad(Float64Array.from(xx), 2), worst = 0, h = 1e-6;
  for (let j = 0; j < 4; j++) { let p = Float64Array.from(xx), m = Float64Array.from(xx); p[j] += h; m[j] -= h; let ep = netRun(enet, p, 2), e1 = ep[0] + ep[1], em = netRun(enet, m, 2), e2 = em[0] + em[1], fd = (e1 - e2) / (2 * h); worst = Math.max(worst, Math.abs(fd - gx[j]) / Math.max(1e-6, Math.abs(fd) + Math.abs(gx[j]))); }
  check('エネルギーの入力についての勾配 ∂E/∂x = 中心差分（ランジュバン法で使う）', worst < 1e-5);
  let xp = Float64Array.of(0.2, 0.1, -0.5, 0.9), xn = Float64Array.of(1.5, -1.2, 0.3, 0.3), g2 = zeroGrads(enet); ebmLoss(xp, xn, 2, g2);
  check('エネルギーモデルの損失（データ − モデルの点 + α·E²）の勾配 = 中心差分', gradCheck(enet, () => ebmLoss(xp, xn, 2, null).loss, g2, 6) < 1e-4);
  enc = makeNet([2, 16, 16, 2 * ZD]); dec = makeNet([ZD, 16, 16, 2]); klW = 1;
  let oe = makeAdam(enc), od = makeAdam(dec), d = makeShape(1, 200), Ef = new Float64Array(100 * ZD); for (let j = 0; j < Ef.length; j++) Ef[j] = randn();
  let l0 = vaeLoss(d.subarray(0, 200), Ef, 100, null, null);
  for (let s = 0; s < 200; s++) { let a = zeroGrads(enc), b = zeroGrads(dec); vaeLoss(d.subarray(0, 200), Ef, 100, a, b); adamStep(enc, oe, a, 0.003); adamStep(dec, od, b, 0.003); }
  check('VAE を 200 回学習すると（同じ eps で）損失が下がる', vaeLoss(d.subarray(0, 200), Ef, 100, null, null) < l0);
  check('取っ手の数え方：データそのものは 8 つの山を全部とらえる', coverage(makeShape(1, 800)).modes === 8);
  enc = keepE; dec = keepD; enet = keepN; klW = keepB;
  reportSelfTest();
}

// ==================================================
// ここから下は「生成モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（インクのにじみ：生成りの紙、墨の文字、藍 = 生成したもの、朱 = お手本・データ）
const BG = [245, 241, 232];             // 背景（生成りの紙）
const INK = [30, 32, 44];               // 文字（墨）
const INDIGO = [46, 64, 152], VERM = [218, 72, 40], MOSS = [60, 126, 84], OCHRE = [186, 132, 24], PLUM = [126, 66, 140], TEAL = [22, 122, 136];
const DIMC = [114, 108, 100], PANEL = [234, 228, 216], LINEC = [192, 184, 170], OKC = [36, 128, 68], BADC = [200, 40, 50];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paper() {                      // 紙の地（にじみの点を一度だけ描いて使い回す。乱数の列は使わない）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.noStroke();
    for (let k = 0; k < 260; k++) {
      let hx = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, hy = Math.abs(Math.sin(k * 78.233) * 12345.678) % 1, hr = Math.abs(Math.sin(k * 3.7)) % 1;
      paperBuf.fill(INDIGO[0], INDIGO[1], INDIGO[2], 5); paperBuf.circle(hx * width, hy * height, 20 + 90 * hr);
    }
  }
  image(paperBuf, 0, 0);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 小さなニューラルネット（全結合、隠れ層は tanh、出力はそのまま）。誤差逆伝播は手書き、最適化は Adam
// net = { sizes: [入力, 隠れ, …, 出力], L: [{ W, b }, …] }（W[o * nin + i] = 入力 i → 出力 o の重み）
// まとめて計算：入力 X は B 行 × nin 列を 1 本の Float64Array に並べたもの（行 = 1 つの例）
function makeNet(sizes, gain) {
  let L = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nin * nout), sc = (gain || 1) * Math.sqrt(1 / nin);
    for (let j = 0; j < W.length; j++) W[j] = randn() * sc;
    L.push({ W, b: new Float64Array(nout), nin, nout });
  }
  return { sizes: sizes.slice(), L, acts: null, nB: 0 };
}
function netRun(net, X, B) {           // 前向き：B 個の例をまとめて。各層の出力を net.acts に残す（逆伝播で使う）
  if (net.nB !== B || !net.acts) { net.acts = [null]; for (let k = 0; k < net.L.length; k++) net.acts.push(new Float64Array(B * net.L[k].nout)); net.nB = B; }
  net.acts[0] = X;
  for (let k = 0; k < net.L.length; k++) {
    let { W, b, nin, nout } = net.L[k], h = net.acts[k], out = net.acts[k + 1], last = k === net.L.length - 1;
    for (let n = 0; n < B; n++) {
      let hi = n * nin, oi = n * nout;
      for (let o = 0; o < nout; o++) { let s = b[o], r = o * nin; for (let i = 0; i < nin; i++) s += W[r + i] * h[hi + i]; out[oi + o] = last ? s : Math.tanh(s); }
    }
  }
  return net.acts[net.L.length];
}
function netOut(net, x) { return Float64Array.from(netRun(net, Float64Array.from(x), 1)); }   // 1 つだけ
function zeroGrads(net) { return net.L.map((l) => ({ W: new Float64Array(l.W.length), b: new Float64Array(l.b.length) })); }
// ★ 逆伝播：gOut = ∂損失/∂出力（B 行）を受け取り、層を逆にたどって ∂損失/∂W, ∂損失/∂b を grads に足す。戻り値 = ∂損失/∂入力
function netBack(net, B, gOut, grads) {
  let g = gOut;
  for (let k = net.L.length - 1; k >= 0; k--) {
    let { W, nin, nout } = net.L[k], h = net.acts[k], gin = new Float64Array(B * nin), gW = grads ? grads[k].W : null, gb = grads ? grads[k].b : null;
    for (let n = 0; n < B; n++) {
      let hi = n * nin, oi = n * nout;
      for (let o = 0; o < nout; o++) {
        let go = g[oi + o], r = o * nin; if (go === 0) continue;
        if (gb) gb[o] += go;
        for (let i = 0; i < nin; i++) { if (gW) gW[r + i] += go * h[hi + i]; gin[hi + i] += go * W[r + i]; }
      }
    }
    if (k > 0) for (let j = 0; j < gin.length; j++) gin[j] *= 1 - h[j] * h[j];   // tanh の微分 1 − tanh²
    g = gin;
  }
  return g;
}
function makeAdam(net) { return { t: 0, m: zeroGrads(net), v: zeroGrads(net) }; }
function adamStep(net, opt, grads, lr) {   // Adam：勾配の平均 m と 2 乗の平均 v で 1 歩ずつ大きさをそろえる
  opt.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, opt.t), c2 = 1 - Math.pow(b2, opt.t);
  for (let k = 0; k < net.L.length; k++) for (let key2 of ['W', 'b']) {
    let p = net.L[k][key2], g = grads[k][key2], m = opt.m[k][key2], v = opt.v[k][key2];
    for (let j = 0; j < p.length; j++) {
      let gj = clampv(g[j], -1e3, 1e3); m[j] = b1 * m[j] + (1 - b1) * gj; v[j] = b2 * v[j] + (1 - b2) * gj * gj;
      p[j] -= (lr * (m[j] / c1)) / (Math.sqrt(v[j] / c2) + 1e-8);
    }
  }
}
// ★ 回帰の損失：0.5 × Σ(出力 − 正解)² の平均（B 行）。勾配を grads に足して損失を返す
function mseStep(net, X, Y, B, grads) {
  let out = netRun(net, X, B), g = new Float64Array(out.length), loss = 0;
  for (let j = 0; j < out.length; j++) { let e = out[j] - Y[j]; loss += 0.5 * e * e; g[j] = e / B; }
  netBack(net, B, g, grads); return loss / B;
}
function mseLoss(net, X, Y, B) { let out = netRun(net, X, B), s = 0; for (let j = 0; j < out.length; j++) s += 0.5 * (out[j] - Y[j]) ** 2; return s / B; }
function copyNet(net) { return { sizes: net.sizes.slice(), L: net.L.map((l) => ({ W: Float64Array.from(l.W), b: Float64Array.from(l.b), nin: l.nin, nout: l.nout })), acts: null, nB: 0 }; }
// ★ 勾配チェック：手で書いた勾配と、重みを ±h だけ動かした差分 (L(θ+h) − L(θ−h)) / 2h をくらべる（相対誤差の最大）
function gradCheck(net, lossOnly, grads, count) {
  let worst = 0, h = 1e-5;
  for (let k = 0; k < net.L.length; k++) for (let key2 of ['W', 'b']) {
    let p = net.L[k][key2], g = grads[k][key2];
    for (let c = 0; c < Math.min(count || 6, p.length); c++) {
      let j = Math.floor(rnd() * p.length), old = p[j];
      p[j] = old + h; let lp = lossOnly(); p[j] = old - h; let lm = lossOnly(); p[j] = old;
      let num = (lp - lm) / (2 * h), err = Math.abs(num - g[j]) / Math.max(1e-6, Math.abs(num) + Math.abs(g[j]));
      worst = Math.max(worst, err);
    }
  }
  return worst;
}
// ---- 2 次元の点の形（データ）。どれも種つきの乱数で作る。n 点を [x0, y0, x1, y1, …] に
function makeShape(kind, n) {
  let out = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) {
    let x, y;
    if (kind === 0) {                    // 三日月 2 つ
      let u = rnd() * Math.PI, top = rnd() < 0.5;
      x = top ? Math.cos(u) - 0.5 : 0.5 - Math.cos(u); y = top ? Math.sin(u) - 0.25 : 0.25 - Math.sin(u);
      x = x * 1.1 + 0.06 * randn(); y = y * 1.1 + 0.06 * randn();
    } else if (kind === 1) {             // 輪の上の 8 つの山
      let k = Math.floor(rnd() * 8), a = (k * Math.PI) / 4; x = 1.4 * Math.cos(a) + 0.1 * randn(); y = 1.4 * Math.sin(a) + 0.1 * randn();
    } else {                             // うずまき
      let u = rnd(), r = 0.25 + 1.35 * u, a = 4.2 * Math.PI * u; x = r * Math.cos(a) + 0.05 * randn(); y = r * Math.sin(a) + 0.05 * randn();
    }
    out[2 * i] = x; out[2 * i + 1] = y;
  }
  return out;
}
const SHAPE_NAMES = ['三日月 2 つ', '輪の 8 つの山', 'うずまき'];
// ---- 分布どうしのずれ
function w1Sorted(a, b) {               // 1 次元のワッサースタイン距離（並べた値を分位点ごとにくらべる。長さがちがってもよい）
  let A = Array.from(a).sort((p, q) => p - q), B2 = Array.from(b).sort((p, q) => p - q), m = 200, s = 0;
  if (!A.length || !B2.length) return 0;
  for (let k = 0; k < m; k++) { let u = (k + 0.5) / m; s += Math.abs(A[Math.min(A.length - 1, Math.floor(u * A.length))] - B2[Math.min(B2.length - 1, Math.floor(u * B2.length))]); }
  return s / m;
}
function swd(P, Q, nd) {                // ★ スライス・ワッサースタイン：決まった nd 本の向きに影を落として 1 次元の距離を平均
  let s = 0; nd = nd || 12;
  for (let k = 0; k < nd; k++) {
    let a = (k * Math.PI) / nd, c = Math.cos(a), sn = Math.sin(a), pa = [], qa = [];
    for (let i = 0; i < P.length / 2; i++) pa.push(c * P[2 * i] + sn * P[2 * i + 1]);
    for (let i = 0; i < Q.length / 2; i++) qa.push(c * Q[2 * i] + sn * Q[2 * i + 1]);
    s += w1Sorted(pa, qa);
  }
  return s / nd;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOff, xs) {   // arr[i] を x = i（xs があれば xs[i]）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function log10s(v) { return Math.log10(Math.max(1e-9, v)); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（線の色で先も塗る）
  let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1e-6) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = Math.min(hs || 7, L * 0.6);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; push(); noStroke(); fill(c); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function dots(pts, col, a, d, vw, r) {  // 点の集まり [x0, y0, …] を画面に（vw = { ox, oy, s }、y は上向き。r があれば −r〜r の外は描かない）
  noStroke(); fill(col[0], col[1], col[2], a);
  for (let i = 0; i < pts.length / 2; i++) { let x = pts[2 * i], y = pts[2 * i + 1]; if (r && (Math.abs(x) > r || Math.abs(y) > r)) continue; circle(vw.ox + x * vw.s, vw.oy - y * vw.s, d); }
}
function frameBox(vw, r, lab) {         // 正方形の窓（−r〜r）の枠と見出し
  noFill(); stroke(...LINEC); strokeWeight(1); rect(vw.ox - r * vw.s, vw.oy - r * vw.s, 2 * r * vw.s, 2 * r * vw.s, 6);
  if (lab) note(lab, vw.ox - r * vw.s, vw.oy - r * vw.s - 8, INK, 14);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
