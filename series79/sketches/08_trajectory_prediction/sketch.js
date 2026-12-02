// ============================================
// 08 まわりの車の行き先 ─ 交差点に下から来る車が、まっすぐ・左折・右折のどれをするか。過去 1 秒の動きから、次の 3 秒を予測する
// 等速の予測（灰）は 1 本だけ。学習した予測器（MLP）は K = 3 本の軌跡と、それぞれの確率を出す。
// 学び方は「勝者だけ学ぶ」（winner-takes-all）：正解にいちばん近い 1 本だけを正解に寄せ、確率はその 1 本が当たるように学ぶ。
// 3 本の出発点は、3 秒後の点の向きで未来の軌跡を k 平均法で 3 つに分けた平均（アンカー）にしておく（答えのラベルは使わない）
// 測り方：minADE = K 本のうちいちばん近い 1 本の、平均のずれ。minFDE = 3 秒後のずれ（いちばん近い 1 本で）。左側通行の道
// スペース 次の例 / ← → 例をもどる・進む / P 学習の一時停止 / T 学習をやり直す
// ============================================

const KM = 3, NPAST = 5, NFUT = 15, DTP = 0.2;   // ★ 候補の数 K、過去 5 点、未来 15 点（0.2 秒ごと = 3 秒）
const HID8 = 48, LR8 = 0.003, PER_FRAME8 = 4, BATCH8 = 16;   // ★ ネットの幅・学習率・1 コマに学ぶ回数・ミニバッチ
const N_TRAIN8 = 600, N_TEST8 = 150;
let train8 = [], test8 = [], net8 = null, it8 = 0, lossH8 = [], lossAcc8 = 0, evalH8 = [], ex8 = 0, paused8 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(808); train8 = []; test8 = [];
  for (let i = 0; i < N_TRAIN8; i++) train8.push(makeEpisode());
  for (let i = 0; i < N_TEST8; i++) test8.push(makeEpisode());
  initNet8(18);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function initNet8(sd) { seedRng(sd); net8 = mlpNew([2 * NPAST, HID8, HID8, KM * NFUT * 2 + KM]); setAnchors(net8, train8); it8 = 0; lossH8 = []; lossAcc8 = 0; evalH8 = [evalAll()]; }
// ---- 交差点の道すじ（左側通行：北へ向かう車は x = −1.75。左折は小さく、右折は大きく回る）
function pathPoint(man, s) {            // man 0 = まっすぐ、1 = 左折、2 = 右折。s = 出発点 (−1.75, −40) からの道のり
  let x0 = -1.75, y0 = -40, R = man === 1 ? 4.25 : 8.25, ys = man === 1 ? -6 : -6.5, L1 = ys - y0;
  if (man === 0 || s <= L1) return [x0, y0 + s];
  let arc = R * Math.PI / 2, u = Math.min(s - L1, arc) / R, extra = Math.max(0, s - L1 - arc);
  if (man === 1) return [x0 - R + R * Math.cos(u) - extra, ys + R * Math.sin(u)];
  return [x0 + R - R * Math.cos(u) + extra, ys + R * Math.sin(u)];
}
function makeEpisode() {                // 1 つの例：過去 5 点（今をふくむ）と未来 15 点。曲がる車は手前で減速する
  let man = rndInt(3), v0 = rndRange(7, 11), vt = man === 0 ? v0 : rndRange(3.5, 5.5), brakeS = rndRange(10, 22), now = rndRange(1.6, 3.2), s = 0, v = v0, pts = [];
  let k0 = Math.round(now / DTP);
  for (let k = 0; k <= k0 + NFUT; k++) {
    pts.push([k * DTP, pathPoint(man, s)]);
    for (let q = 0; q < 10; q++) { let a = s > brakeS && v > vt ? -2.5 : 0; v = Math.max(vt, v + a * DTP / 10); s += v * DTP / 10; }
  }
  let past = [], fut = [];
  for (let k = k0 - NPAST + 1; k <= k0; k++) past.push([pts[k][1][0] + randn() * 0.05, pts[k][1][1] + randn() * 0.05]);
  for (let k = k0 + 1; k <= k0 + NFUT; k++) fut.push(pts[k][1]);
  let c = past[NPAST - 1], x = [], y = [];
  for (let p of past) x.push((p[0] - c[0]) / 10, (p[1] - c[1]) / 10);
  for (let p of fut) y.push((p[0] - c[0]) / 10, (p[1] - c[1]) / 10);
  return { man, past, fut, c, x, y };
}
// ---- 最初の K 本を、未来の軌跡を k 平均法で 3 つに分けた平均（アンカー）にしておく（全部が 1 本に集まってしまうのを防ぐ）
function endAng(y) { return Math.atan2(y[2 * NFUT - 2], y[2 * NFUT - 1]); }   // 3 秒後の点の向き（まっすぐ前が 0、右が +）
function anchorsOf(data) {             // 3 秒後の点の向きで k 平均法（いちばん遠い例から始める）→ 組ごとの平均の軌跡
  let a = data.map((d) => endAng(d.y)), c = [a[0]];
  while (c.length < KM) { let bi = 0, bd = -1; a.forEach((v, i) => { let m = Math.min(...c.map((q) => Math.abs(q - v))); if (m > bd) { bd = m; bi = i; } }); c.push(a[bi]); }
  let lab = a.map(() => 0);
  for (let it = 0; it < 15; it++) { lab = a.map((v) => argMin(c.map((q) => Math.abs(q - v)))); c = c.map((q, k) => { let m = a.filter((_, i) => lab[i] === k); return m.length ? meanOf(m) : q; }); }
  return c.map((_, k) => { let S = new Array(NFUT * 2).fill(0), n = 0; data.forEach((d, i) => { if (lab[i] === k) { n++; for (let t = 0; t < NFUT * 2; t++) S[t] += d.y[t]; } }); return S.map((v) => v / Math.max(1, n)); });
}
function setAnchors(net, data) {
  let C = anchorsOf(data), L = net.layers[net.layers.length - 1];
  for (let i = 0; i < L.W.length; i++) L.W[i] *= 0.1;
  for (let k = 0; k < KM; k++) for (let i = 0; i < NFUT * 2; i++) L.b[k * NFUT * 2 + i] = C[k][i];
}
// ---- 出力 → K 本の軌跡と確率
function splitOut(o) { let tr = [], lg = []; for (let k = 0; k < KM; k++) tr.push(o.slice(k * NFUT * 2, (k + 1) * NFUT * 2)); for (let k = 0; k < KM; k++) lg.push(o[KM * NFUT * 2 + k]); return { tr, pr: softmaxArr(lg) }; }
function softmaxArr(z) { let m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = sumOf(e); return e.map((v) => v / s); }
function adeOf(a, y) { let s = 0; for (let t = 0; t < NFUT; t++) s += Math.hypot(a[2 * t] - y[2 * t], a[2 * t + 1] - y[2 * t + 1]); return 10 * s / NFUT; }
function fdeOf(a, y) { let t = NFUT - 1; return 10 * Math.hypot(a[2 * t] - y[2 * t], a[2 * t + 1] - y[2 * t + 1]); }
function winnerOf(tr, y) { return argMin(tr.map((a) => adeOf(a, y))); }
function wtaLossGrad(net, ex, kfix, wantGrad) {   // 勝者 k* の軌跡の二乗誤差 + 確率の交差エントロピー −log p(k*)
  let acts = mlpForward(net, ex.x), o = acts[acts.length - 1], sp = splitOut(o), k = kfix === undefined ? winnerOf(sp.tr, ex.y) : kfix;
  let L = 0, dy = new Float64Array(o.length);
  for (let i = 0; i < NFUT * 2; i++) { let d = sp.tr[k][i] - ex.y[i]; L += 0.5 * d * d; dy[k * NFUT * 2 + i] = d; }
  L += -Math.log(Math.max(1e-12, sp.pr[k]));
  for (let j = 0; j < KM; j++) dy[KM * NFUT * 2 + j] = sp.pr[j] - (j === k ? 1 : 0);
  if (wantGrad) mlpBackward(net, acts, dy);
  return { L, k };
}
function trainStep8() {
  mlpZero(net8); let L = 0;
  for (let b = 0; b < BATCH8; b++) L += wtaLossGrad(net8, train8[rndInt(train8.length)], undefined, true).L;
  adamStep(net8, LR8, BATCH8); it8++; lossAcc8 += L / BATCH8;
  if (it8 % 25 === 0) { lossH8.push(lossAcc8 / 25); lossAcc8 = 0; }
  if (it8 % 300 === 0) evalH8.push(evalAll());
}
function cvPred(ex) { let p = ex.past, a = p[NPAST - 1], b = p[NPAST - 2], vx = (a[0] - b[0]) / DTP, vy = (a[1] - b[1]) / DTP, out = []; for (let t = 1; t <= NFUT; t++) out.push(vx * t * DTP / 10, vy * t * DTP / 10); return out; }
function evalAll() {                    // テストの例で minADE・minFDE（学習した K 本）と等速の ADE・FDE
  let r = { it: it8, ade: 0, fde: 0, cvA: 0, cvF: 0 };
  for (let ex of test8) { let sp = splitOut(mlpOut(net8, ex.x)), k = winnerOf(sp.tr, ex.y), cv = cvPred(ex); r.ade += adeOf(sp.tr[k], ex.y); r.fde += Math.min(...sp.tr.map((a) => fdeOf(a, ex.y))); r.cvA += adeOf(cv, ex.y); r.cvF += fdeOf(cv, ex.y); }
  for (let key2 of ['ade', 'fde', 'cvA', 'cvF']) r[key2] /= Math.max(1, test8.length);
  return r;
}

function draw() {
  background(...BG);
  hudTitle('まわりの車の行き先：等速の予測 1 本 ⇔ 学習した K = 3 本の候補と確率（勝者だけ学ぶ）', 'スペース 次の例　← → 例をもどる・進む（いま ' + (ex8 + 1) + ' / ' + N_TEST8 + '）　P 学習の一時停止 ' + (paused8 ? '（止めている）' : '') + '　T 学習をやり直す');
  if (!paused8 && it8 < 20000) for (let k = 0; k < PER_FRAME8; k++) trainStep8();
  // ---- 左：交差点
  let size0 = Math.min(height - 130, width - 560), sc = size0 / 50, vw = { cx: 30 + size0 / 2, cy: 105 + size0 * 0.62, sc };
  noStroke(); fill(...GROUNDC); rect(30, 100, size0, size0);
  fill(...ROADC); rect(wX(vw, -3.5), 100, 7 * sc, size0); rect(30, wY(vw, 3.5), size0, 7 * sc);
  stroke(...LANEY); strokeWeight(2); drawingContext.setLineDash([8, 8]); line(wX(vw, 0), 100, wX(vw, 0), wY(vw, 3.5)); line(wX(vw, 0), wY(vw, -3.5), wX(vw, 0), 100 + size0);
  line(30, wY(vw, 0), wX(vw, -3.5), wY(vw, 0)); line(wX(vw, 3.5), wY(vw, 0), 30 + size0, wY(vw, 0)); drawingContext.setLineDash([]);
  let ex = test8[ex8], sp = splitOut(mlpOut(net8, ex.x)), toW = (a) => { let out = [ex.c]; for (let t = 0; t < NFUT; t++) out.push([ex.c[0] + 10 * a[2 * t], ex.c[1] + 10 * a[2 * t + 1]]); return out; };
  let cols = [HEADC, LILAC, ORNG], kw = winnerOf(sp.tr, ex.y);
  insetDraw(30, 100, size0, size0, () => {
    wPath(vw, toW(ex.y), MINT, 4, 200);
    wPath(vw, toW(cvPred(ex)), DIMC, 2);
    sp.tr.forEach((a, k) => { let pts = toW(a); wPath(vw, pts, cols[k], 1 + 5 * sp.pr[k]); let e = pts[pts.length - 1]; noStroke(); fill(...cols[k]); circle(wX(vw, e[0]), wY(vw, e[1]), 8); note(fmtN(sp.pr[k] * 100, 0) + '%', wX(vw, e[0]) + 8, wY(vw, e[1]) - 6, cols[k], 14); });
    for (let p of ex.past) { noStroke(); fill(...INK); circle(wX(vw, p[0]), wY(vw, p[1]), 7); }
    drawVeh(vw, { x: ex.c[0], y: ex.c[1] - VEH_REAR - 1, th: Math.PI / 2, dl: 0, L: WBASE }, [200, 206, 216]);
  });
  note('正解：' + ['まっすぐ', '左折', '右折'][ex.man] + '　いちばん近い候補 = ' + ['水色', '紫', 'オレンジ'][kw] + '　ADE ' + fmtN(adeOf(sp.tr[kw], ex.y), 2) + ' m', 30, 100 + size0 + 22, INK, 14);
  legend(40, 118, [[INK, '過去 1 秒（白い点）'], [MINT, '本当の未来 3 秒'], [DIMC, '等速の予測']]);
  // ---- 右：学習の様子と成績
  let rx = 30 + size0 + 50, gw = width - rx - 30;
  lossPlot({ x: rx + 10, y: 130, w: gw - 20, h: 150 }, lossH8, LANEY, '勝者だけ学ぶ損失（対数、25 回ごと）');
  let g = { x: rx + 10, y: 340, w: gw - 20, h: 170, x0: 0, x1: Math.max(3000, it8), y0: 0, y1: 6 };
  plotAxes(g, '学習の回数', 'テスト ' + N_TEST8 + ' 例のずれ（m）', [0, g.x1], [0, 2, 4, 6]);
  let last = evalH8[evalH8.length - 1];
  stroke(...DIMC); strokeWeight(1.5); drawingContext.setLineDash([6, 5]); line(g.x, gY(g, last.cvA), g.x + g.w, gY(g, last.cvA)); stroke(...TAILR); line(g.x, gY(g, last.cvF), g.x + g.w, gY(g, last.cvF)); drawingContext.setLineDash([]);
  stroke(...LANEY); strokeWeight(2.5); polyline(evalH8.map((r) => [gX(g, r.it), gY(g, r.ade)])); stroke(...ORNG); polyline(evalH8.map((r) => [gX(g, r.it), gY(g, r.fde)]));
  let ty = g.y + g.h + 50;
  note('　　　　　　平均のずれ（ADE）　3 秒後のずれ（FDE）', rx, ty, DIMC, 13);
  note('等速 1 本　　　' + fmtN(last.cvA, 2) + ' m　　　　　　' + fmtN(last.cvF, 2) + ' m', rx, ty + 24, DIMC, 15);
  note('学習 K = 3　 min ' + fmtN(last.ade, 2) + ' m　　　　　min ' + fmtN(last.fde, 2) + ' m', rx, ty + 48, LANEY, 15);
  note('学習 ' + it8 + ' 回。点線 = 等速（灰 ADE、赤 FDE）、黄・オレンジの線 = 学習（minADE・minFDE）', rx, ty + 76, DIMC, 12);
  note('曲がる車は手前で減速する → 過去 1 秒の速さの変わり方が手がかり', rx, ty + 96, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ' || key === RIGHT_ARROW) ex8 = (ex8 + 1) % N_TEST8;
  if (key === LEFT_ARROW) ex8 = (ex8 + N_TEST8 - 1) % N_TEST8;
  if (key === 'p' || key === 'P') paused8 = !paused8;
  if (key === 't' || key === 'T') initNet8(18 + frameCount);
  return false;
}

// やってみよう
// 1. 学習の前（T の直後）と 10 秒後で、3 本の候補はどう変わる？ それぞれ何を担当するようになった？
// 2. スペースで例を進め、まだ減速していない車では確率がどう分かれるか見よう
// 3. KM を 1 にすると（候補 1 本）、曲がるかどうかわからない車の予測はどうなる？（平均 = まん中を通る）
// 4. minADE は「K 本のどれかが当たれば OK」の測り方。どんなときに甘い測り方になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(888); let eps = []; for (let i = 0; i < 6; i++) eps.push(makeEpisode());
  let net = mlpNew([2 * NPAST, 8, 8, KM * NFUT * 2 + KM]), ex = eps[0], k0 = wtaLossGrad(net, ex).k;
  mlpZero(net); wtaLossGrad(net, ex, k0, true);
  let worst = 0, h = 1e-5;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let keep = P[i]; P[i] = keep + h; let lp = wtaLossGrad(net, ex, k0).L; P[i] = keep - h; let lm = wtaLossGrad(net, ex, k0).L; P[i] = keep;
    let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  check('勝者だけ学ぶ損失の勾配（勝者を固定）= 中心差分（相対誤差 < 1e-4）', worst < 1e-4);
  check('K 本の確率（ソフトマックス）の合計 = 1', near(sumOf(splitOut(mlpOut(net, ex.x)).pr), 1, 1e-12));
  let L0 = 0; for (let e of eps) L0 += wtaLossGrad(net, e).L;
  for (let s = 0; s < 80; s++) { mlpZero(net); for (let e of eps) wtaLossGrad(net, e, undefined, true); adamStep(net, 0.01, eps.length); }
  let L1 = 0; for (let e of eps) L1 += wtaLossGrad(net, e).L;
  check('80 回の学習で損失が下がる', L1 < L0);
  let st = { past: [], fut: [] }; for (let k = 0; k < NPAST; k++) st.past.push([-1.75, -30 + 8 * k * DTP]); let yv = []; for (let t = 1; t <= NFUT; t++) yv.push(0, 8 * t * DTP / 10);
  check('まっすぐ・等速の車なら、等速の予測のずれ = 0', adeOf(cvPred(st), yv) < 1e-9 && fdeOf(cvPred(st), yv) < 1e-9);
  let sp = splitOut(mlpOut(net, ex.x)), best = argMax(sp.pr);
  check('minADE（K 本のいちばん近い 1 本）≤ いちばん確率の高い 1 本の ADE', adeOf(sp.tr[winnerOf(sp.tr, ex.y)], ex.y) <= adeOf(sp.tr[best], ex.y) + 1e-12);
  let p1 = pathPoint(1, 34 + 4.25 * Math.PI / 2), p2 = pathPoint(2, 33.5 + 8.25 * Math.PI / 2);
  check('道すじ：左折の終わりは (−6, −1.75)、右折の終わりは (6.5, 1.75)', near(p1[0], -6, 1e-9) && near(p1[1], -1.75, 1e-9) && near(p2[0], 6.5, 1e-9) && near(p2[1], 1.75, 1e-9));
  rngPop();
  reportSelfTest();
}

// ==================================================
// ここから下は「自動運転の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の高速道路：アスファルトの濃い灰色、白い文字、車線の黄色、テールランプの赤）
const BG = [34, 36, 40];                 // 背景（夜のアスファルト）
const INK = [236, 236, 230];             // 文字（白）
const LANEY = [246, 198, 56], TAILR = [238, 70, 64], HEADC = [120, 196, 246], MINT = [120, 216, 150], LILAC = [184, 160, 240], ORNG = [246, 146, 60];
const DIMC = [150, 152, 160], PANEL = [48, 51, 57], LINEC = [84, 88, 98], ROADC = [62, 65, 71], EDGEC = [214, 214, 206], GROUNDC = [26, 29, 32];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapAng(a) { if (!isFinite(a)) return 0; a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function toDeg(a) { return a * 180 / Math.PI; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function insetDraw(x, y, w, h, fn) {    // (x, y, w, h) の四角の中だけに描く（はみ出しを切る）
  push(); drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(x, y, w, h); drawingContext.clip(); fn(); drawingContext.restore(); pop();
}
// ---- 地面の座標（メートル、y は上が +）→ 画面。vw = { cx, cy, sc }（sc = 1 m あたりの画素）
function wX(vw, x) { return vw.cx + x * vw.sc; }
function wY(vw, y) { return vw.cy - y * vw.sc; }
function wPath(vw, pts, col, sw, al) {  // ワールド座標の点列を折れ線で（2 点以上のときだけ）
  if (pts.length < 2) return;
  stroke(col[0], col[1], col[2], al === undefined ? 255 : al); strokeWeight(sw || 2); noFill();
  beginShape(); for (let p of pts) vertex(wX(vw, p[0]), wY(vw, p[1])); endShape();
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 運動学の自転車モデル：前の 2 輪を 1 輪、後ろの 2 輪を 1 輪にまとめた車。位置 (x, y) は後ろの車軸のまん中
//   dx/dt = v cos θ、dy/dt = v sin θ、dθ/dt = v tan δ / L（δ = 前輪の角度、L = ホイールベース = 前後の車軸の距離）
const WBASE = 2.7;                      // ★ ホイールベース L（m）
const DMAX = 0.6;                       // ★ 前輪の最大の角度（rad、約 34°）
const DRATE = 1.2;                      // ★ ハンドルを切る速さの上限（rad/s）
const VEH_LEN = 4.5, VEH_WID = 1.8, VEH_REAR = 0.9;   // 車体の長さ・幅・後ろの車軸から後ろの端まで（m）
function vehNew(x, y, th, v, L) { return { x, y, th, v: v || 0, dl: 0, L: L || WBASE, tau: 0, hint: -1 }; }
function bikeDeriv(L, s, dl) { return [s[3] * Math.cos(s[2]), s[3] * Math.sin(s[2]), s[3] * Math.tan(dl) / L]; }
function vehStep(c, dcmd, acc, dt, vmin, vmax) {  // 1 歩：ハンドルの指令 dcmd に、遅れ tau と速さの上限つきで近づけ、RK4 で進める
  let tgt = clampv(dcmd, -DMAX, DMAX), want = c.tau > 0 ? c.dl + (tgt - c.dl) * Math.min(1, dt / c.tau) : tgt;
  c.dl = clampv(c.dl + clampv(want - c.dl, -DRATE * dt, DRATE * dt), -DMAX, DMAX);
  let s = [c.x, c.y, c.th, c.v], add = (p, k, h) => [p[0] + k[0] * h, p[1] + k[1] * h, p[2] + k[2] * h, p[3]];
  let k1 = bikeDeriv(c.L, s, c.dl), k2 = bikeDeriv(c.L, add(s, k1, dt / 2), c.dl), k3 = bikeDeriv(c.L, add(s, k2, dt / 2), c.dl), k4 = bikeDeriv(c.L, add(s, k3, dt), c.dl);
  c.x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); c.y += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
  c.th = wrapAng(c.th + dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]));
  c.v = clampv(c.v + (acc || 0) * dt, vmin === undefined ? -5 : vmin, vmax === undefined ? 40 : vmax);
  if (!isFinite(c.x) || !isFinite(c.y)) { c.x = 0; c.y = 0; c.v = 0; }
}
function frontOf(c) { return [c.x + c.L * Math.cos(c.th), c.y + c.L * Math.sin(c.th)]; }   // 前の車軸のまん中
function turnRadius(L, dl) { return Math.abs(dl) < 1e-9 ? Infinity : L / Math.tan(Math.abs(dl)); }  // 後ろの車軸が描く円の半径
function drawVeh(vw, c, col, opt) {     // 上から見た車（ロゴなどは描かない、ただの箱）。opt.ghost なら半透明
  opt = opt || {}; let s = vw.sc, al = opt.ghost ? 110 : 255;
  push(); translate(wX(vw, c.x), wY(vw, c.y)); rotate(-c.th);
  let L = c.L || WBASE, len = Math.max(VEH_LEN, L + 1.6), r0 = -VEH_REAR, w = VEH_WID;
  noStroke(); fill(16, 16, 18, al);                                     // タイヤ
  for (let [px, ang] of [[0, 0], [L, -(c.dl || 0)]]) for (let sy of [-1, 1]) { push(); translate(px * s, sy * w * 0.42 * s); rotate(ang); rect(-0.36 * s, -0.12 * s, 0.72 * s, 0.24 * s, 2); pop(); }
  fill(col[0], col[1], col[2], al); stroke(0, 0, 0, al * 0.6); strokeWeight(1);
  rect(r0 * s, -w / 2 * s, len * s, w * s, 0.35 * s);
  noStroke(); fill(20, 26, 34, al * 0.7); rect((L - 0.2) * s, -w * 0.4 * s, 0.7 * s, w * 0.8 * s, 2);   // 前の窓
  fill(...TAILR, al); rect(r0 * s, -w * 0.45 * s, 0.18 * s, 0.4 * s); rect(r0 * s, w * 0.05 * s, 0.18 * s, 0.4 * s);   // テールランプ
  fill(250, 246, 220, al); rect((r0 + len - 0.16) * s, -w * 0.45 * s, 0.16 * s, 0.36 * s); rect((r0 + len - 0.16) * s, w * 0.09 * s, 0.16 * s, 0.36 * s);
  pop();
}
// ---- 小さなニューラルネット（tanh の隠れ層、出力は線形）。勾配は手で書いた逆伝播
function mlpNew(sizes, wscale) {
  let layers = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nout * nin), sc = (wscale || 1) / Math.sqrt(nin);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    layers.push({ nin, nout, W, b: new Float64Array(nout), gW: new Float64Array(nout * nin), gb: new Float64Array(nout),
      mW: new Float64Array(nout * nin), vW: new Float64Array(nout * nin), mb: new Float64Array(nout), vb: new Float64Array(nout) });
  }
  return { layers, t: 0 };
}
function mlpForward(net, x) {           // 戻り値 acts：acts[0] = 入力、acts[k] = k 層目の出力（最後が答え）
  let acts = [x], h = x, nl = net.layers.length;
  for (let li = 0; li < nl; li++) {
    let L = net.layers[li], o = new Float64Array(L.nout);
    for (let i = 0; i < L.nout; i++) { let s = L.b[i], r = i * L.nin; for (let j = 0; j < L.nin; j++) s += L.W[r + j] * h[j]; o[i] = li < nl - 1 ? Math.tanh(s) : s; }
    acts.push(o); h = o;
  }
  return acts;
}
function mlpOut(net, x) { let a = mlpForward(net, x); return a[a.length - 1]; }
function mlpBackward(net, acts, dy) {    // dy = ∂損失/∂出力。勾配 gW, gb に足し込み、∂損失/∂入力 を返す
  let g = Float64Array.from(dy);
  for (let li = net.layers.length - 1; li >= 0; li--) {
    let L = net.layers[li], inp = acts[li], gin = new Float64Array(L.nin);
    for (let i = 0; i < L.nout; i++) { let r = i * L.nin; L.gb[i] += g[i]; for (let j = 0; j < L.nin; j++) { L.gW[r + j] += g[i] * inp[j]; gin[j] += L.W[r + j] * g[i]; } }
    if (li > 0) for (let j = 0; j < L.nin; j++) gin[j] *= 1 - inp[j] * inp[j];   // tanh の微分 = 1 − tanh²
    g = gin;
  }
  return g;
}
function mlpZero(net) { for (let L of net.layers) { L.gW.fill(0); L.gb.fill(0); } }
function adamStep(net, lr, nb) {        // Adam（勾配は nb 個の平均にする）
  net.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
  for (let L of net.layers) for (let [P, G, M, V] of [[L.W, L.gW, L.mW, L.vW], [L.b, L.gb, L.mb, L.vb]])
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
}
function mlpLoss(net, xs, ys) {         // 平均二乗誤差 ½ mean (y − ŷ)²
  let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpOut(net, xs[k]); for (let i = 0; i < o.length; i++) s += 0.5 * (o[i] - ys[k][i]) ** 2; }
  return xs.length ? s / xs.length : 0;
}
function mlpTrain(net, xs, ys, idx, lr) { // ミニバッチ idx で 1 回学習
  mlpZero(net);
  for (let k of idx) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = o[i] - ys[k][i]; mlpBackward(net, a, dy); }
  adamStep(net, lr, Math.max(1, idx.length));
}
function mlpGradCheck(net, xs, ys) {    // 逆伝播の勾配 = 中心差分（相対誤差の最大）
  mlpZero(net); for (let k = 0; k < xs.length; k++) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = (o[i] - ys[k][i]) / xs.length; mlpBackward(net, a, dy); }
  let worst = 0, h = 1e-5;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let keep = P[i]; P[i] = keep + h; let lp = mlpLoss(net, xs, ys); P[i] = keep - h; let lm = mlpLoss(net, xs, ys); P[i] = keep;
    let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  mlpZero(net); return worst;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  if (g.y0 < 0 && g.y1 > 0) { stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); }
  noStroke(); textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function lossPlot(g, hist, col, lab) {  // 学習曲線（縦は対数）
  let lo = Infinity, hi = -Infinity; for (let v of hist) if (v > 0 && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!(hi > 0)) { lo = 0.01; hi = 1; }
  let L0 = Math.floor(Math.log10(lo)), L1 = Math.max(L0 + 1, Math.ceil(Math.log10(hi))), gg = Object.assign({}, g, { x0: 0, x1: Math.max(10, hist.length), y0: L0, y1: L1 });
  plotAxes(gg, '学習の回数', lab || '損失（対数）', [0, gg.x1], []);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let e = L0; e <= L1; e++) text('1e' + e, g.x - 4, gY(gg, e));
  drawCurve(gg, hist.map((v) => Math.log10(Math.max(v, 1e-12))), col, 2);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : TAILR)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
