// ============================================
// 14 好みの似た人からすすめる（協調フィルタリング・行列分解）─ 「人 × ランプ」の評価の表は、空きだらけ。その空きを、ほかの人の評価からうめる。
// 考え方：評価 = そのランプの平均 + 人のくせ（K 個の数）· ランプのくせ（K 個の数）。人のくせとランプのくせを、かわりばんこに最小二乗法で求める（ALS）。
// ランプの形や色の情報は使わない。だから、まだだれも評価していないランプは、だれにもすすめられない。1 つも答えていない人には、平均しか言えない。
// 協調フィルタリングの初期の例として、GroupLens（1994）が知られている。
// ← → くせの数 K　↑↓ 新しい人が答えた数　V 表の見方　スペース 1 回計算を進める　A 自動　R 最初から　S 画像を保存
// ============================================

const NU = 18, NI = 14, SHOWN = 0.55, NOISE14 = 0.3, RIDGE = 0.4, ITMAX = 14;     // 人、ランプ、★ 評価が入っている割合、評価のふらつき、くせを 0 へ引く強さ
let k14 = 2, new14 = 2, view14 = 1, seed14 = 3, dat14 = null, fit14 = null, cold14 = null, clock14 = 0, autoOn = true, hold14 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { k14 = 2; new14 = 2; view14 = 1; seed14 = 3; autoOn = true; reset14(); }
function reset14() { dat14 = makeTable(seed14); fit14 = startAls(dat14, k14, 1); cold14 = null; clock14 = 0; hold14 = 0; }
function dotp(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function makeTable(seed) {                 // 植えた答え：人とランプに 2 個ずつの「くせ」（この教材で決めた模型）。評価は 1〜5 くらいの連続の数
  rngPush(seed * 17 + 3); let two = () => [randn(), randn()], V = [], U = [], base = []; for (let i = 0; i < NI; i++) { V.push(two().map((v) => 0.7 * v)); base.push(3 + 0.4 * randn()); } for (let u = 0; u < NU + 60; u++) U.push(two().map((v) => 0.8 * v));
  let R = U.map((u) => V.map((v, i) => base[i] + dotp(u, v) + NOISE14 * randn())), on = []; for (let u = 0; u < NU; u++) on.push(V.map(() => rnd() < SHOWN)); for (let i = 0; i < NI; i++) while (on.filter((r) => r[i]).length < 4) on[rndInt(NU)][i] = true; for (let u = 0; u < NU; u++) while (on[u].filter((v) => v).length < 3) on[u][rndInt(NI)] = true;
  let order = U.map(() => shuffled(NI)), look = V.map(() => [0, 0, 0, 0, 0, 0].map(() => rnd())); rngPop(); return { R, on, U, V, base, order, look };
}
function startAls(d, K, seed) {
  let mu = V0(d); rngPush(seed * 7 + K); let q = { d, K, mu, U: d.on.map(() => new Array(K).fill(0)), V: mu.map(() => new Array(K).fill(0).map(() => 0.5 * randn())), it: 0, line: [] }; rngPop(); q.line.push(errs14(q)); return q;
}
function V0(d) { return d.base.map((b, i) => { let s = 0, n = 0; d.on.forEach((r, u) => { if (r[i]) { s += d.R[u][i]; n++; } }); return s / n; }); }                    // ランプごとの平均（見えている評価だけから）
function ridgeFit(xs, ys, K) { let A = [], b = new Array(K).fill(0); for (let a = 0; a < K; a++) { A.push(new Array(K).fill(0)); A[a][a] = RIDGE; } xs.forEach((x, r) => { for (let a = 0; a < K; a++) { b[a] += x[a] * ys[r]; for (let c = 0; c < K; c++) A[a][c] += x[a] * x[c]; } }); return solveLin(A, b); }
function alsStep(q) {                      // 人のくせを解く → ランプのくせを解く
  let { d, mu, K } = q; q.U = q.U.map((o, u) => { let xs = [], ys = []; mu.forEach((m, i) => { if (d.on[u][i]) { xs.push(q.V[i]); ys.push(d.R[u][i] - m); } }); return ridgeFit(xs, ys, K); }); q.V = q.V.map((o, i) => { let xs = [], ys = []; q.U.forEach((v, u) => { if (d.on[u][i]) { xs.push(v); ys.push(d.R[u][i] - mu[i]); } }); return ridgeFit(xs, ys, K); }); q.it++; q.line.push(errs14(q));
}
function errs14(q) { let a = 0, n = 0, b = 0, m = 0, z = 0, pen = 0; q.d.on.forEach((r, u) => r.forEach((s, i) => { let e = q.d.R[u][i] - q.mu[i], f = e - dotp(q.U[u], q.V[i]); if (s) { a += f * f; n++; } else { b += f * f; z += e * e; m++; } })); q.U.concat(q.V).forEach((v) => (pen += dotp(v, v))); return { train: Math.sqrt(a / n), held: Math.sqrt(b / m), plain: Math.sqrt(z / m), goal: a + RIDGE * pen }; }   // 見せた分のずれ、かくした分のずれ、平均だけで答えたときのずれ、へらしている量
function fullAls(d, K, seed, n) { let q = startAls(d, K, seed); for (let i = 0; i < n; i++) alsStep(q); return q; }
function newcomer(q, who, n) { let d = q.d, ids = d.order[who].slice(0, n), u = ridgeFit(ids.map((i) => q.V[i]), ids.map((i) => d.R[who][i] - q.mu[i]), q.K); return { ids, u, pred: q.mu.map((m, i) => m + dotp(u, q.V[i])) }; }   // ランプのくせは決めたまま、新しい人のくせだけを解く（n = 0 なら全部 0 = 平均）
function coldCurve(q) { let out = []; for (let n = 0; n <= 8; n++) { let s = 0, c = 0; for (let w = NU; w < NU + 60; w++) { let p = newcomer(q, w, n), rest = q.d.order[w].slice(8); rest.forEach((i) => { s += (p.pred[i] - q.d.R[w][i]) ** 2; c++; }); } out.push(Math.sqrt(s / c)); } return out; }   // 60 人の新しい人の、まだ答えていない 6 個でのずれ

function draw() {
  hudTitle('好みの似た人から、すすめる', '← → くせの数 K（' + k14 + '）　↑↓ 新しい人が答えた数（' + new14 + '）　V 表の見方（' + ['見えている評価', '空きをうめる', '本当の評価'][view14] + '）　スペース 1 回進める　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock14 += secStep(); if (autoOn && clock14 > 0.45) { clock14 = 0; if (fit14.it < ITMAX) alsStep(fit14); else if (++hold14 % 4 === 0) { if (new14 < 8) { new14 += 2; } else { new14 = 0; k14 = k14 === 2 ? 5 : k14 === 5 ? 1 : 2; if (k14 === 2) seed14++; reset14(); } } } if (!cold14 && fit14.it >= ITMAX) cold14 = coldCurve(fit14);
  let w1 = width * 0.56; drawTable14(32, 128, w1, height - 192); let x = 32 + w1 + 66, w = width - x - 32, h = (height - 128 - 46 - 190) / 2; drawErr14(x, 128, w, h + 10); drawCold14(x, 128 + h + 74, w * 0.56, h); drawTop14(x + w * 0.56 + 24, 128 + h + 74, w * 0.44 - 24, h + 40); para(k14 === 5 ? 'K が大きすぎると、見せた評価には合うのに、かくした評価のずれは大きくなる（合わせすぎ）' : 'かくした評価のずれが「平均だけ」より小さければ、好みの似た人の情報が役に立っている', x, height - 66, w, DIMC, 13); footNote('評価は合成。左の人は番号だけで、属性はもたない'); drawSelfTest();
}
function rateCol(v) { return heatCol((v - 1) / 4); }
function drawTable14(x, y, w, h) {
  let q = fit14, nc = NI + 1, cw = (w - 74) / nc, y0 = y + 62, ch = (h - 62) / (NU + 1.6), who = NU, nn = newcomer(q, who, new14); wallBox(x + 70, y - 12, cw * nc + 4, 70, y + 48); for (let i = 0; i <= NI; i++) { if (i < NI) stampLamp(lampOfU(q.d.look[i]), x + 72 + (i + 0.5) * cw, y + 54, Math.min(cw * 1.2, 56), 1, true); else note('？', x + 72 + (i + 0.5) * cw, y + 38, CLAYC, 24, CENTER); }
  for (let u = 0; u <= NU; u++) { let isN = u === NU, yy = y0 + u * ch + (isN ? ch * 0.5 : 0); note(isN ? '新しい人' : u + 1 + ' 番', x + 62, yy + ch * 0.68, isN ? CLAYC : DIMC, 13, RIGHT); for (let i = 0; i < NI; i++) { let X = x + 72 + i * cw, on = isN ? nn.ids.includes(i) : q.d.on[u][i], r = isN ? q.d.R[who][i] : q.d.R[u][i], p = isN ? nn.pred[i] : q.mu[i] + dotp(q.U[u], q.V[i]), v = on || view14 === 2 ? r : p; noStroke(); if (on || view14) { fill(...rateCol(v)); if (on) rect(X + 1, yy + 1, cw - 2, ch - 2, 3); else rect(X + cw * 0.18, yy + ch * 0.2, cw * 0.64, ch * 0.6, 3); note(fmtN(v, 1), X + cw / 2, yy + ch * 0.68, v > 3.2 ? WALNUT : INK, on ? 12 : 10, CENTER); } else { fill(...BOARD); rect(X + 1, yy + 1, cw - 2, ch - 2, 3); } } let X = x + 72 + NI * cw; noStroke(); fill(...BOARD); rect(X + 1, yy + 1, cw - 2, ch - 2, 3); note('？', X + cw / 2, yy + ch * 0.68, CLAYC, 12, CENTER); }
  note('大きい升目 = 見えている評価、小さい升目 = ' + (view14 === 2 ? '本当の評価' : '予測') + '。右はしは、まだだれも評価していないランプ', x, y + h + 14, DIMC, 12);
}
function drawErr14(x, y, w, h) {
  let L = fit14.line, g = { x, y, w, h, x0: 0, x1: ITMAX, y0: 0, y1: 1.3 }; plotAxes(g, '予測のずれ', '計算をくり返した回数 →', [0, 5, 10], [0, 0.5, 1]); let c = L[0].plain; stroke(...DIMC); strokeWeight(2); dashed(true); line(x, gY(g, c), x + w, gY(g, c)); dashed(false); for (let [k, col] of [['train', MISTC], ['held', GLOWC]]) { stroke(...col); strokeWeight(3); polyline(L.map((e, i) => [gX(g, i), gY(g, e[k])])); } let e = L[L.length - 1]; note('見せた評価 ' + fmtN(e.train, 2), x + w - 8, gY(g, 0) - 10, MISTC, 13, RIGHT); note('かくした評価 ' + fmtN(e.held, 2), x + w - 8, gY(g, 0) - 28, GLOWC, 13, RIGHT); note('平均だけで答える ' + fmtN(c, 2), x + 8, gY(g, c) - 6, DIMC, 13);
}
function drawCold14(x, y, w, h) { let g = { x, y, w, h, x0: 0, x1: 8, y0: 0, y1: 1.3 }; plotAxes(g, '新しい人 60 人でのずれ', '答えた数 →', [0, 2, 4, 6, 8], [0, 0.5, 1]); if (!cold14) { note('計算が終わるまで待つ', x + 12, y + h / 2, DIMC, 13); return; } stroke(...CLAYC); strokeWeight(3); polyline(cold14.map((v, i) => [gX(g, i), gY(g, v)])); noStroke(); fill(...CLAYC); circle(gX(g, new14), gY(g, cold14[new14]), 12); note(fmtN(cold14[new14], 2), gX(g, new14) + (new14 > 6 ? -8 : 8), gY(g, cold14[new14]) - 10, INK, 14, new14 > 6 ? RIGHT : LEFT); }
function drawTop14(x, y, w, h) { let p = newcomer(fit14, NU, new14), b = -1; p.pred.forEach((v, i) => { if (!p.ids.includes(i) && (b < 0 || v > p.pred[b])) b = i; }); note('新しい人へのおすすめ', x, y - 10, INK, 14); wallBox(x, y, w, h, y + h - 44, () => drawLamp(lampOfU(fit14.d.look[b]), x + w / 2, y + h - 28, Math.min(w * 0.85, h * 0.78))); note('予測 ' + fmtN(p.pred[b], 1), x + 8, y + 18, GLOWC, 13); note('本当 ' + fmtN(fit14.d.R[NU][b], 1), x + w - 8, y + 18, INK, 13, RIGHT); if (!new14) note('まだ平均だけ', x + w / 2, y + h - 8, CLAYC, 12, CENTER); }
function keyPressed() {
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { k14 = clampv(k14 + (key === RIGHT_ARROW ? 1 : -1), 1, 5); autoOn = false; reset14(); while (fit14.it < ITMAX) alsStep(fit14); }
  if (key === UP_ARROW || key === DOWN_ARROW) { new14 = clampv(new14 + (key === UP_ARROW ? 1 : -1), 0, 8); autoOn = false; }
  if (key === 'v' || key === 'V') { view14 = (view14 + 1) % 3; autoOn = false; }
  if (key === ' ') { if (fit14.it < ITMAX) alsStep(fit14); else { seed14++; reset14(); } autoOn = false; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock14 = 0; }
  if (key === 'r' || key === 'R') restart14();
  if (key === 's' || key === 'S') saveCanvas('taste_recommend', 'png');
  return false;
}

// やってみよう
// 1. V で「空きをうめる」と「本当の評価」を切りかえよう。大きくはずれている升目はある？
// 2. ↑↓ で新しい人の答えを 0 から 8 までふやすと、予測のずれはどこで急に小さくなる？
// 3. ← → で K を 5 にすると、見せた評価のずれと、かくした評価のずれはどう動く？
// 4. 右はしの「？」のランプをすすめるには、何の情報を足せばよい？（ヒント：03 の部品の価値）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ids = []; for (let s = 0; s < 20; s++) ids.push(21 + s); let Q = ids.map((s) => fullAls(makeTable(s), 2, 1, ITMAX)), last = Q.map((q) => q.line[ITMAX]); check('へらしている量（ずれの 2 乗和 + くせの大きさへの罰）は、1 度もふえない', Q.every((q) => q.line.length === ITMAX + 1 && q.line.every((e, i) => !i || e.goal <= q.line[i - 1].goal + 1e-9)));
  check('見せた評価のずれは、はじめの 0.6 倍より小さくなる', Q.every((q, i) => last[i].train < 0.6 * q.line[0].train)); let h = meanOf(last.map((e) => e.held)), p = meanOf(last.map((e) => e.plain)); check('かくした評価のずれも、平均だけで答えるより小さい（' + fmtN(h, 2) + ' と ' + fmtN(p, 2) + '）', h < 0.85 * p && last.filter((e) => e.held < e.plain).length >= 17);
  let W = ids.map((s) => fullAls(makeTable(s), 5, 1, ITMAX).line[ITMAX]); check('K = 5 は、見せた評価にはもっと合うのに、かくした評価では K = 2 に負ける（合わせすぎ。' + fmtN(meanOf(W.map((e) => e.held)), 2) + '）', meanOf(W.map((e) => e.train)) < meanOf(last.map((e) => e.train)) && meanOf(W.map((e) => e.held)) > h);
  let C = Q.slice(0, 8).map(coldCurve), c = C[0].map((v, n) => meanOf(C.map((r) => r[n]))); check('新しい人のずれは、答えが 0 個より 3 個、3 個より 8 個のほうが小さい（' + [0, 3, 8].map((n) => fmtN(c[n], 2)).join(' → ') + '）', c[3] < c[0] - 0.05 && c[8] < c[3] - 0.05); let z = newcomer(Q[0], NU, 0); check('1 つも答えていない人への予測は、だれに対しても、ランプの平均と同じ', z.pred.every((v, i) => near(v, Q[0].mu[i], 1e-12)) && newcomer(Q[0], NU + 5, 0).pred.every((v, i) => v === z.pred[i]));
  let d = makeTable(21); check('どの人も 3 個以上、どのランプも 4 人以上の評価がある', d.on.every((r) => r.filter((v) => v).length >= 3) && d.base.every((b, i) => d.on.filter((r) => r[i]).length >= 4));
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
// ---- 連立 1 次方程式と最小二乗法
function solveLin(A, b) {              // A x = b（ピボットつきのガウスの消去法）。解けないときは null
  let n = b.length, m = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < 1e-10) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let i = c + 1; i < n; i++) { let f = m[i][c] / m[c][c]; if (f) for (let j = c; j <= n; j++) m[i][j] -= f * m[c][j]; }
  }
  let x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let j = i + 1; j < n; j++) s -= m[i][j] * x[j]; x[i] = s / m[i][i]; }
  return x;
}
function lsFit(X, y, ridge) {          // 最小二乗法：(XᵀX + ridge·I) b = Xᵀy。返すのは { b 係数, pred 予測, sse 残差の 2 乗和 }
  let p = X[0].length, A = [], c = new Array(p).fill(0);
  for (let i = 0; i < p; i++) { A.push(new Array(p).fill(0)); A[i][i] = ridge || 0; }
  for (let r = 0; r < X.length; r++) for (let i = 0; i < p; i++) { c[i] += X[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += X[r][i] * X[r][j]; }
  let b = solveLin(A, c); if (!b) return null;
  let pred = X.map((r) => { let s = 0; for (let i = 0; i < p; i++) s += r[i] * b[i]; return s; }), sse = 0; pred.forEach((v, i) => (sse += (y[i] - v) ** 2));
  return { b, pred, sse };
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
