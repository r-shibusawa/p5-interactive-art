// ============================================
// 12 ウェアラブルのデータを合わせる ─ 腕の加速度（動きの強さ・歩数のリズム）と、光ではかる脈拍の合成データから「休む・歩く・走る」を見分ける。
// 加速度だけだと、手すりやカートで腕が振れない「歩く」や、歯みがきのように腕だけ動かす「休む」をまちがえる。脈拍だけだと、緊張や個人差でまちがえる。
// 特徴をクラスごとのガウス分布に当てはめ、いちばん確からしいクラスを選ぶ（練習に使っていない別の人たちで成績をはかる）
// データはすべて合成。学習用で、医療用ではありません。主成分分析は series60、k 平均法は series61 へ
// スペース 止める　P 脈拍を「その人の安静時との差」にする　↑↓ 脈波の雑音　N 別の人の 1 日　R 最初から　S 画像を保存
// ============================================

const FS12 = 25, NW12 = 250;             // 標本化 25 Hz、1 区間 = 10 秒
const ACTS12 = ['休む', '歩く', '走る'];
const TRICK12 = 0.25;                    // ★ まぎらわしい場面の割合（腕だけの動き・カート・緊張）
const F12 = [], TB12 = [];               // さがす周波数の表（0.7〜3.5 Hz、0.05 Hz きざみ）と sin・cos の表
for (let f = 0.7; f < 3.51; f += 0.05) { F12.push(f); let s = new Float64Array(NW12), c = new Float64Array(NW12); for (let i = 0; i < NW12; i++) { let w = (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / NW12)); s[i] = w * Math.sin((2 * Math.PI * f * i) / FS12); c[i] = w * Math.cos((2 * Math.PI * f * i) / FS12); } TB12.push([s, c]); }
let personal12 = false, noise12 = 0.5, seed12 = 1042, mdl12 = null, day12s = [], pos12 = 0, run12 = true, clk12 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { personal12 = false; noise12 = 0.5; seed12 = 1042; run12 = true; rebuild12(); }
function rebuild12() { mdl12 = learn12(12, noise12, personal12); newDay12(); }
function newDay12() { rngPush(seed12); let p = person12(), a = 0; day12s = []; for (let k = 0; k < 48; k++) { if (k && rnd() < 0.22) a = (a + 1 + rndInt(2)) % 3; day12s.push(window12(p, a, noise12)); } rngPop(); pos12 = 0; clk12 = 0; }
// ---- 模型：人（安静時の脈拍と、腕の振りの大きさ）→ 10 秒の区間（加速度と脈波）
function person12() { return { rest: 64 + 9 * randn(), arm: Math.exp(0.35 * randn()) }; }
function window12(p, act, nz) {          // act 0 休む・1 歩く・2 走る。返り値に、本当の値と、はかった特徴
  let tricky = rnd() < TRICK12, f = act === 2 ? 2.7 + 0.15 * randn() : 1.8 + 0.12 * randn(), amp = act === 0 ? 0 : (act === 1 ? 0.22 : 0.8) * p.arm, shake = 0.02, hr = p.rest + [0, 32, 72][act] + [5, 8, 11][act] * randn();
  if (tricky) { let u = rnd(); if (act === 0) { if (u < 0.6) { amp = rndRange(0.15, 0.7); f = rndRange(1.6, 2.9); } else hr += 28; } else if (act === 1) { if (u < 0.7) amp *= 0.04; else hr -= 14; } else if (u < 0.5) amp *= 0.3; else hr -= 25; }   // 歯みがきのような腕の動き・緊張／カートで腕が振れない・ゆっくり／腕を振らない・走りはじめ
  let ph = 2 * Math.PI * rnd(), qh = 2 * Math.PI * rnd(), acc = new Float64Array(NW12), ppg = new Float64Array(NW12), fh = clampv(hr, 45, 205) / 60, lp = 0;
  for (let i = 0; i < NW12; i++) {
    let t = i / FS12, w = 2 * Math.PI * f * t + ph; lp += 0.35 * (randn() - lp); acc[i] = amp * (Math.sin(w) + 0.35 * Math.sin(2 * w + 0.6)) + 2 * shake * lp + 0.015 * randn();
    let v = 2 * Math.PI * fh * t + qh; ppg[i] = Math.sin(v) + 0.35 * Math.sin(2 * v - 0.8) + nz * randn() + 0.5 * acc[i];      // 動きは脈波にも混ざる
  }
  let fa = peak12(acc), fp = peak12(ppg);
  return { act, tricky, hr, rest: p.rest, acc, ppg, x: [Math.log(rmsOf(acc)), fa.sharp, fa.f], bpm: fp.f * 60 };   // 特徴：動きの強さ（対数）、リズムの鋭さ、リズムの速さ、脈拍
}
function peak12(y) {                     // いちばん強い周波数 [Hz] と、その鋭さ（山のパワー ÷ 全体のパワー、0〜1 くらい）
  let m = meanOf(y), b = 0, bp = -1, tot = 0; for (let v of y) tot += (v - m) * (v - m);
  for (let k = 0; k < F12.length; k++) { let s = 0, c = 0, [ts, tc] = TB12[k]; for (let i = 0; i < NW12; i++) { s += ts[i] * (y[i] - m); c += tc[i] * (y[i] - m); } let p = s * s + c * c; if (p > bp) { bp = p; b = k; } }
  return { f: F12[b], sharp: (8 * bp) / (NW12 * Math.max(1e-12, tot)) };
}
function feat12(w, mode, personal) { let h = personal ? w.bpm - w.rest : w.bpm; return mode === 0 ? w.x : mode === 1 ? [h] : w.x.concat([h]); }   // mode 0 = 加速度だけ、1 = 脈拍だけ、2 = 両方
// ---- 学習：クラスごとの平均と共分散 → 対数の確からしさがいちばん大きいクラス
function fitGauss12(xs) { let n = xs[0].length, m = [], S = []; for (let i = 0; i < n; i++) m.push(meanOf(xs.map((x) => x[i]))); for (let i = 0; i < n; i++) { S.push([]); for (let j = 0; j < n; j++) { let s = i === j ? 1e-3 : 0; for (let x of xs) s += ((x[i] - m[i]) * (x[j] - m[j])) / xs.length; S[i].push(s); } } let e = symEig(S); return { m, inv: matInv(S), ld: sumOf(e.val.map((v) => Math.log(Math.max(1e-12, v)))) }; }
function logLik12(g, x) { let d = x.map((v, i) => v - g.m[i]); return -0.5 * (vecDot(d, matVec(g.inv, d)) + g.ld + x.length * Math.log(2 * Math.PI)); }
function classify12(gs, x) { return argMax(gs.map((g) => logLik12(g, x))); }
function makeSet12(nPeople, per, nz) { let o = []; for (let p = 0; p < nPeople; p++) { let q = person12(); for (let k = 0; k < per; k++) o.push(window12(q, k % 3, nz)); } return o; }
function learn12(seed, nz, personal) {   // 練習 20 人、試験は別の 20 人（1 人 15 区間）
  rngPush(seed); let tr = makeSet12(20, 15, nz), te = makeSet12(20, 15, nz); rngPop(); let r = { te, acc: [], gs: [], conf: [] };
  for (let mode = 0; mode < 3; mode++) { let gs = [0, 1, 2].map((a) => fitGauss12(tr.filter((w) => w.act === a).map((w) => feat12(w, mode, personal)))), cf = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], ok = 0; for (let w of te) { let g = classify12(gs, feat12(w, mode, personal)); cf[w.act][g]++; if (g === w.act) ok++; } r.gs.push(gs); r.conf.push(cf); r.acc.push(ok / te.length); }
  return r;
}

function draw() {
  dawnBg();
  hudTitle('ウェアラブルのデータを合わせる：休む・歩く・走る', 'スペース ' + (run12 ? '止める' : '動かす') + '　P 脈拍の使い方（' + (personal12 ? 'その人の安静時との差' : 'そのままの値') + '）　↑↓ 脈波の雑音（' + fmtN(noise12, 1) + '）　N 別の人の 1 日　R 最初から　S 画像を保存');
  if (run12) { clk12 += Math.min(deltaTime, 100) / 1000; if (clk12 > 1.2) { clk12 = 0; pos12++; if (pos12 >= day12s.length) { seed12++; newDay12(); } } }
  let w = day12s[pos12], AC = [SKYC, MINT, MAGE], NM = ['加速度だけ', '脈拍だけ', '両方'], got = [0, 1, 2].map((m) => classify12(mdl12.gs[m], feat12(w, m, personal12)));
  // ---- 左上：いまの 10 秒の波形
  note('いまの 10 秒：腕の加速度（重力を引いた残り）', 50, 116, INK, 14); panelBox(50, 126, 520, 96); let pl = (y, yc, k, c) => { let p = []; for (let i = 0; i < NW12; i++) p.push([50 + (i / NW12) * 520, yc - clampv(y[i] * k, -46, 46)]); stroke(...c); strokeWeight(1.5); polyline(p); }; pl(w.acc, 174, 30, SKYC); note('±1.5 g', 520, 140, DIMC, 11);
  note('光ではかった脈波（動きと雑音も混ざる）', 50, 248, INK, 14); panelBox(50, 258, 520, 80); pl(w.ppg, 298, 14, MAGE);
  note('動きの強さ ' + fmtN(Math.exp(w.x[0]), 2) + ' g　リズム ' + fmtN(w.x[2], 2) + ' Hz（1 分に ' + fmtN(w.x[2] * 60, 0) + ' 回）　脈拍の推定 ' + fmtN(w.bpm, 0) + ' 回/分（本当 ' + fmtN(w.hr, 0) + '）', 50, 362, DIMC, 13);
  // ---- 左中：判定
  note('本当：' + ACTS12[w.act] + (w.tricky ? '　（まぎらわしい場面）' : ''), 50, 398, AC[w.act], 18);
  for (let m = 0; m < 3; m++) note(NM[m] + ' → ' + ACTS12[got[m]], 50 + m * 175, 426, got[m] === w.act ? OKC : BADC, 15);
  // ---- 左下：1 日の帯
  note('合成した「ある人」の 48 区間（8 分ぶん）', 50, 470, INK, 14); let cw = (520 - 80) / day12s.length;
  ['本当'].concat(NM).forEach((s, r) => { let y = 486 + r * 32; note(s, 50, y + 17, DIMC, 12); for (let k = 0; k <= pos12; k++) { let q = day12s[k], a = r === 0 ? q.act : classify12(mdl12.gs[r - 1], feat12(q, r - 1, personal12)); noStroke(); fill(...AC[a], r && a !== q.act ? 255 : 170); rect(130 + k * cw, y, cw - 1, 24); if (r && a !== q.act) { fill(...BADC); rect(130 + k * cw, y + 20, cw - 1, 5); } } });
  legend(56, 634, [[SKYC, '休む'], [MINT, '歩く'], [MAGE, '走る']]); note('赤い下線：まちがい', 150, 638, BADC, 12);
  // ---- 右上：散布図
  let hs = mdl12.te.map((q) => (personal12 ? q.bpm - q.rest : q.bpm)), g = { x: 680, y: 130, w: Math.max(300, width - 740), h: 250, x0: -4.6, x1: 0.8, y0: personal12 ? -40 : 40, y1: personal12 ? 140 : 190 };
  plotAxes(g, '動きの強さ（対数、右ほど強い）', personal12 ? '脈拍 − その人の安静時 [回/分]' : '脈拍 [回/分]', [], personal12 ? [0, 50, 100] : [60, 100, 150, 200]); noStroke();
  mdl12.te.forEach((q, i) => { fill(...AC[q.act], 170); circle(gX(g, q.x[0]), gY(g, hs[i]), 6); }); noFill(); stroke(...AMBR); strokeWeight(3); circle(gX(g, w.x[0]), gY(g, personal12 ? w.bpm - w.rest : w.bpm), 16);
  note('練習に使っていない 20 人 × 15 区間。黄の輪：いまの区間', 680, 424, DIMC, 12);
  // ---- 右下：成績と混同行列
  note('別の人たちでの正答率（でたらめなら 33 %）', 680, 462, INK, 15);
  for (let m = 0; m < 3; m++) { let y = 476 + m * 28; note(NM[m], 680, y + 15, DIMC, 14); hbar(780, y + 2, 260, 16, mdl12.acc[m], m === 2 ? MINT : SKYC); note(fmtN(100 * mdl12.acc[m], 1) + ' %', 1052, y + 15, INK, 15); }
  for (let m = 0; m < 3; m++) { let x = 700 + m * 190, y = 614; note(NM[m], x - 20, y - 14, DIMC, 11); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let v = mdl12.conf[m][i][j] / 100; noStroke(); fill(...(i === j ? MINT : BADC), 25 + 200 * v); rect(x + j * 42, y + i * 32, 40, 30, 3); fill(...INK); textSize(12); textAlign(CENTER, CENTER); text(fmtN(100 * v, 0), x + j * 42 + 20, y + i * 32 + 15); } textAlign(LEFT, BASELINE); for (let i = 0; i < 3; i++) note(ACTS12[i][0], x - 18, y + 20 + i * 32, DIMC, 12); }
  note('たて：本当、横：判定 [%]', 680, 730, DIMC, 12);
  note('学習用・医療用ではありません（データはすべて合成）', 50, 738, AMBR, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run12 = !run12;
  if (key === 'p' || key === 'P') { personal12 = !personal12; mdl12 = learn12(12, noise12, personal12); }
  if (key === UP_ARROW) { noise12 = Math.min(3, +(noise12 + 0.5).toFixed(1)); rebuild12(); }
  if (key === DOWN_ARROW) { noise12 = Math.max(0, +(noise12 - 0.5).toFixed(1)); rebuild12(); }
  if (key === 'n' || key === 'N') { seed12++; newDay12(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('wearable_fusion', 'png');
  return false;
}

// やってみよう
// 1. 「まぎらわしい場面」で、どちらのセンサがまちがえ、両方だとどうなるかを見よう
// 2. P で脈拍を「その人の安静時との差」にすると、脈拍だけの成績はどう変わる？ なぜ個人に合わせると効く？
// 3. ↑ で脈波の雑音を増やすと、両方の成績はどうなる？ 悪いセンサを足すと損をすることはある？
// 4. ★ TRICK12（まぎらわしい場面の割合）を 0 にすると、加速度だけで十分？

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  let r = learn12(51, 0.5, false);
  check('別の人たちでの正答率：両方（' + fmtN(100 * r.acc[2], 0) + ' %）は、加速度だけ（' + fmtN(100 * r.acc[0], 0) + ' %）・脈拍だけ（' + fmtN(100 * r.acc[1], 0) + ' %）以上（この種の 300 区間で）', r.acc[2] >= r.acc[0] && r.acc[2] >= r.acc[1] && r.acc[2] > 0.8);
  let q = learn12(51, 0.5, true);
  check('脈拍を安静時との差にすると、脈拍だけの正答率が上がる（' + fmtN(100 * r.acc[1], 0) + ' → ' + fmtN(100 * q.acc[1], 0) + ' %）', q.acc[1] > r.acc[1]);
  let y = new Float64Array(NW12); for (let i = 0; i < NW12; i++) y[i] = 0.3 * Math.sin((2 * Math.PI * 1.8 * i) / FS12 + 1); let p = peak12(y);
  check('1.8 Hz のきれいなゆれ → いちばん強い周波数は 1.8 Hz（±0.05）、鋭さは 0.9 以上、0.2 g の RMS（0.3/√2）', near(p.f, 1.8, 0.051) && p.sharp > 0.9 && near(rmsOf(y), 0.3 / Math.SQRT2, 0.005));
  rngPush(52); let e = 0; for (let k = 0; k < 30; k++) { let w = window12({ rest: 65, arm: 1 }, 0, 0.5); e += Math.abs(w.bpm - w.hr) / 30; } rngPop();
  check('休んでいるときの脈拍の推定の誤差は、平均 ' + fmtN(e, 1) + ' 回/分（3 より小さい）', e < 3);
  check('混同行列のどの行も、足すと 100 区間（1 クラス 100 区間 × 3）', r.conf.every((c) => c.every((v) => sumOf(v) === 100)));
  let g = fitGauss12([[0, 0], [2, 0], [0, 2], [2, 2]]);
  check('ガウス分布の当てはめ：平均 (1, 1)、いちばん確からしい点は平均', near(g.m[0], 1, 1e-12) && near(g.m[1], 1, 1e-12) && logLik12(g, [1, 1]) > logLik12(g, [1.5, 1]));
  let mk = (s) => { rngPush(s); let w = window12(person12(), 1, 0.5); rngPop(); return intHash([w.acc, w.ppg]); };
  check('同じ種なら同じ記録（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(5) === mk(5) && mk(5) !== mk(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳と機械をつなぐ道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜明けの実験室：青みがかった黒、ミントとやわらかいマゼンタ、オフホワイトの文字）
const DAWN = [11, 17, 28];               // 背景（夜明け前の青みがかった黒）
const INK = [240, 236, 226];             // 文字（オフホワイト）
const MINT = [122, 226, 190], MAGE = [232, 138, 196], AMBR = [246, 200, 110], SKYC = [120, 180, 246], OKC = [122, 226, 150], BADC = [255, 116, 116];
const DIMC = [150, 168, 186], PANEL = [20, 30, 46], LINEC = [52, 72, 96];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function dawnBg() { background(...DAWN); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
function button3(x, y, w, h, s, on) {   // 押せる場所・えらばれているものの箱
  stroke(...(on ? MINT : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...PANEL); rect(x, y, w, h, 8);
  noStroke(); fill(...(on ? INK : DIMC)); textSize(14); textAlign(CENTER, CENTER); text(s, x + w / 2, y + h / 2); textAlign(LEFT, BASELINE);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 小さな線形代数（行列は「行の配列」）
function matMul(a, b) { let n = a.length, m = b[0].length, k = b.length, o = []; for (let i = 0; i < n; i++) { let r = new Array(m).fill(0); for (let t = 0; t < k; t++) { let v = a[i][t]; if (v !== 0) for (let j = 0; j < m; j++) r[j] += v * b[t][j]; } o.push(r); } return o; }
function matT(a) { let o = []; for (let j = 0; j < a[0].length; j++) { let r = []; for (let i = 0; i < a.length; i++) r.push(a[i][j]); o.push(r); } return o; }
function matVec(a, x) { let o = []; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = 0; j < x.length; j++) s += a[i][j] * x[j]; o.push(s); } return o; }
function vecDot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function vecNorm(a) { return Math.sqrt(vecDot(a, a)); }
function solveLin(a0, b0) {            // a·x = b を解く（ガウスの消去法、部分ピボット選択）。解けないときは null
  let n = a0.length, a = a0.map((r, i) => r.concat([b0[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (!(Math.abs(a[p][c]) > 1e-300)) return null;
    let t = a[c]; a[c] = a[p]; a[p] = t;
    for (let r = c + 1; r < n; r++) { let f = a[r][c] / a[c][c]; if (f !== 0) for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = a[r][n]; for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k]; x[r] = s / a[r][r]; }
  return x;
}
function symEig(a0) {                  // 対称行列の固有値と固有ベクトル（ヤコビ法）。vec[k] が k 番目の固有ベクトル、固有値は大きい順
  let n = a0.length, a = a0.map((r) => r.slice()), v = []; for (let i = 0; i < n; i++) { v.push(new Array(n).fill(0)); v[i][i] = 1; }
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let idx = []; for (let i = 0; i < n; i++) idx.push(i);
  idx.sort((i, j) => a[j][j] - a[i][i]);
  return { val: idx.map((i) => a[i][i]), vec: idx.map((i) => v.map((r) => r[i])) };
}
function matInv(a) {                    // 逆行列（1 列ずつ連立方程式を解く）
  let n = a.length, cols = []; for (let j = 0; j < n; j++) { let e = new Array(n).fill(0); e[j] = 1; cols.push(solveLin(a, e) || new Array(n).fill(0)); }
  return matT(cols);
}
function matAdd(a, b, s) { return a.map((r, i) => r.map((v, j) => v + (s === undefined ? 1 : s) * b[i][j])); }   // a + s·b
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
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
