// ============================================
// 08 逆強化学習 ─ 専門家の軌跡（黄）だけを見て、「どのマスが好まれるか」という報酬を推し量る（最大エントロピー逆強化学習）。
// 報酬 r(s) = θ・φ(s)（φ = マスの地形 道・草・ぬかるみ・水 とゴールの印）。θ をこう直す：
//   ① ソフト価値反復で、いまの報酬での「ゆらぎのある最適な方策」を求める（max のかわりに log-sum-exp）
//   ② その方策で歩いたときの地形の平均回数（期待特徴量）を、お手本の回数と比べ、③ 差の分だけ θ を動かす（特徴量のマッチング）
// 専門家 = 本当の報酬で最短の道を計画する（ダイクストラ法）。強化学習・価値反復はシリーズ 63 の 01・02。
// スペース 1 回 / A 自動 / R θ を 0 から / クリック 地形を変える / S 推定した報酬の道 ↔ 本当の報酬の道
// ============================================

const GW = 12, GH = 9, NS = GW * GH, HOR = 26;   // ★ 格子の大きさと、1 本の長さ（歩）
const TERR = ['道', '草', 'ぬかるみ', '水'];
const TRUE_TH = [-0.1, -0.5, -1.2, -3, 2];      // ★ 本当の報酬：道・草・ぬかるみ・水・ゴール（専門家だけが知っている）
const MOVES = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];   // とどまる・右・左・下・上
const MAP0 = [
  '111111111111',
  '100011112111',
  '101011122211',
  '101000000011',
  '101133110011',
  '100133310001',
  '111133311101',
  '122211111101',
  '111111111100'];
let terr = [], goalS = 0, starts = [], demoPaths = [], fE = [], theta = [0, 0, 0, 0, 0], iter = 0, gapHist = [], auto = true, showTrue = false, terrCols = [];

function setup() {
  createCanvas(windowWidth, windowHeight); terrCols = [[150, 140, 110], [70, 110, 70], [110, 80, 60], [60, 100, 150]];
  selfTest();
  terr = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) terr.push(+MAP0[y][x]);
  goalS = sIdx(GW - 1, GH - 1); starts = [sIdx(0, 0), sIdx(0, 4), sIdx(0, 8), sIdx(4, 0), sIdx(6, 8), sIdx(2, 6)];
  rebuildDemos();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function sIdx(x, y) { return y * GW + x; }
function nextS(s, a) { let x = (s % GW) + MOVES[a][0], y = Math.floor(s / GW) + MOVES[a][1]; return x < 0 || x >= GW || y < 0 || y >= GH ? s : sIdx(x, y); }
function phi(tr, g, s) { let f = [0, 0, 0, 0, 0]; f[tr[s]] = 1; if (s === g) f[4] = 1; return f; }   // ★ 特徴量 φ(s)
function rewardOf(tr, g, th) { let r = []; for (let s = 0; s < NS; s++) r.push(phi(tr, g, s).reduce((a, v, i) => a + v * th[i], 0)); return r; }
// ★ 専門家の計画：コスト −r(s)（入ったマスで払う）の最短路をダイクストラ法で。ゴールに着いたらとどまる
function expertPath(tr, g, s0) {
  let cost = rewardOf(tr, g, TRUE_TH).map((v) => -v), dist = new Array(NS).fill(Infinity), prev = new Array(NS).fill(-1), done = new Array(NS).fill(false);
  dist[g] = 0;                            // ゴールから逆向きに：dist[s] = s からゴールまでのコスト
  for (let it = 0; it < NS; it++) {
    let u = -1; for (let s = 0; s < NS; s++) if (!done[s] && (u < 0 || dist[s] < dist[u])) u = s;
    if (u < 0 || dist[u] === Infinity) break; done[u] = true;
    for (let a = 1; a < 5; a++) { let v = nextS(u, a); if (v !== u && !done[v] && dist[u] + cost[u] < dist[v]) { dist[v] = dist[u] + cost[u]; prev[v] = u; } }
  }
  let path = [s0]; while (path.length < HOR) { let s = path[path.length - 1]; path.push(s === g || prev[s] < 0 ? s : prev[s]); }
  return { path, dist };
}
function rebuildDemos() {
  demoPaths = starts.map((s) => expertPath(terr, goalS, s).path);
  fE = [0, 0, 0, 0, 0]; for (let p of demoPaths) for (let s of p) phi(terr, goalS, s).forEach((v, i) => (fE[i] += v / demoPaths.length));
  resetTheta();
}
function resetTheta() { theta = [0, 0, 0, 0, 0]; iter = 0; gapHist = []; }
// ★ ソフト価値反復（有限の長さ HOR）：V_{T−1} = r、Q_t(s, a) = r(s) + V_{t+1}(s′)、V_t = log Σ_a e^Q、π_t(a|s) = e^(Q − V)
function softVI(r) {
  let V = r.slice(), pol = new Array(HOR - 1), V0 = null;
  for (let t = HOR - 2; t >= 0; t--) {
    let nv = new Array(NS), pt = [];
    for (let s = 0; s < NS; s++) {
      let q = MOVES.map((_, a) => r[s] + V[nextS(s, a)]), m = Math.max(...q), z = 0; for (let v of q) z += Math.exp(v - m);
      nv[s] = m + Math.log(z); pt.push(q.map((v) => Math.exp(v - nv[s])));
    }
    pol[t] = pt; V = nv;
  }
  V0 = V;
  return { pol, V0 };
}
// ★ 期待特徴量：はじめの分布 D_0 から方策で歩かせ、各時刻の「どのマスにいるか」の確率 D_t を足していく
function expectedFeatures(tr, g, pol, startList) {
  let D = new Array(NS).fill(0), f = [0, 0, 0, 0, 0], Ds = [];
  for (let s of startList) D[s] += 1 / startList.length;
  for (let t = 0; t < HOR; t++) {
    Ds.push(D);
    for (let s = 0; s < NS; s++) if (D[s] > 0) phi(tr, g, s).forEach((v, i) => (f[i] += D[s] * v));
    if (t === HOR - 1) break;
    let nd = new Array(NS).fill(0); for (let s = 0; s < NS; s++) if (D[s] > 0) for (let a = 0; a < 5; a++) nd[nextS(s, a)] += D[s] * pol[t][s][a];
    D = nd;
  }
  return { f, Ds };
}
function irlStep() {
  let sv = softVI(rewardOf(terr, goalS, theta)), ef = expectedFeatures(terr, goalS, sv.pol, starts), gap = 0;
  for (let i = 0; i < 5; i++) { let gr = fE[i] - ef.f[i]; theta[i] += 0.05 * gr; gap += Math.abs(gr); }   // ★ 勾配 = お手本の特徴量 − 期待特徴量
  if (iter % 5 === 0) gapHist.push(gap); iter++;
}
function greedyPath(th, s0) {            // 推定した報酬でのいちばんありそうな道（各時刻の π の最大）
  let pol = softVI(rewardOf(terr, goalS, th)).pol, p = [s0];
  for (let t = 0; t < HOR - 1; t++) { let s = p[p.length - 1], b = argMax(pol[t][s]); p.push(nextS(s, b)); }
  return p;
}

function draw() {
  background(...BG);
  if (auto && iter < 2000) for (let k = 0; k < 4; k++) irlStep();
  hudTitle('逆強化学習：お手本の道から「好まれるマス」を推し量る（最大エントロピー IRL）', 'スペース 1 回　A 自動 ' + (auto ? 'ON' : 'OFF') + '　R θ を 0 から　クリック 地形を変える（道 → 草 → ぬかるみ → 水）　S 右の道 = ' + (showTrue ? '本当の報酬' : '推定した報酬') + '　（' + iter + ' 回）');
  let cell = Math.min((width - 90) / (2 * GW), (height - 370) / GH), x1 = 30, x2 = 30 + cell * GW + 30, y0 = 110;
  // ---- 左：地形とお手本
  note('地形と、専門家の道（黄）', x1, y0 - 10, INK, 14);
  for (let s = 0; s < NS; s++) { noStroke(); fill(...terrCols[terr[s]]); rect(x1 + (s % GW) * cell, y0 + Math.floor(s / GW) * cell, cell - 1, cell - 1, 2); }
  for (let p of demoPaths) { stroke(...CHALK); strokeWeight(3); polyline(p.map((s) => [x1 + (s % GW + 0.5) * cell, y0 + (Math.floor(s / GW) + 0.5) * cell])); }
  for (let s of starts) { noStroke(); fill(...INK); circle(x1 + (s % GW + 0.5) * cell, y0 + (Math.floor(s / GW) + 0.5) * cell, 10); }
  noStroke(); fill(...LEAF); textAlign(CENTER, CENTER); textSize(cell * 0.5); text('★', x1 + (goalS % GW + 0.5) * cell, y0 + (Math.floor(goalS / GW) + 0.5) * cell);
  // ---- 右：推定した報酬のヒートマップと、その報酬で計画した道
  let r = rewardOf(terr, goalS, theta), lo = Math.min(...r), hi = Math.max(...r);
  note('推定した報酬 r(s) = θ・φ(s)（明るい = 好まれる）と、' + (showTrue ? '本当の報酬で' : 'それで') + '計画した道（桃）', x2, y0 - 10, INK, 14);
  for (let s = 0; s < NS; s++) { let v = hi > lo ? (r[s] - lo) / (hi - lo) : 0.5; noStroke(); fill(30 + 210 * v, 40 + 180 * v, 50 + 120 * v); rect(x2 + (s % GW) * cell, y0 + Math.floor(s / GW) * cell, cell - 1, cell - 1, 2); }
  for (let s0 of starts) { let p = greedyPath(showTrue ? TRUE_TH : theta, s0); stroke(...PINK); strokeWeight(3); polyline(p.map((s) => [x2 + (s % GW + 0.5) * cell, y0 + (Math.floor(s / GW) + 0.5) * cell])); }
  // ---- 下：θ の棒と、特徴量の差のグラフ
  let by = y0 + GH * cell + 40;
  note('θ　桃 = 推定、うすい = 本当の値', x1, by, INK, 14); note('全部に同じ数を足しても同じ道になる → 差だけが意味をもつ', x1, by + 18, DIMC, 12);
  let names = TERR.concat(['ゴール']), bw = Math.min(90, (x2 + GW * cell - x1) / 5 - 10), mid = by + 92, bs = 55 / Math.max(3, ...theta.map(Math.abs));
  stroke(...LINEC); line(x1, mid, x1 + 5 * (bw + 10), mid);
  for (let i = 0; i < 5; i++) {
    let bx = x1 + i * (bw + 10); noStroke();
    fill(CHALK[0], CHALK[1], CHALK[2], 60); rect(bx, mid, bw * 0.45, -TRUE_TH[i] * bs);
    fill(...PINK); rect(bx + bw * 0.5, mid, bw * 0.45, -theta[i] * bs);
    note(names[i] + ' ' + fmtN(theta[i], 1), bx, mid + 72, INK, 12);
  }
  let gx = x1 + 5 * (bw + 10) + 60, g = { x: gx, y: by + 20, w: width - gx - 40, h: 130, x0: 0, x1: 2000, y0: -1, y1: 1 };
  if (g.w > 120) { plotAxes(g, '回数', '特徴量の差 Σ|お手本 − 期待|（log10）', [0, 1000, 2000], [-1, 0, 1]); drawCurve(g, gapHist.map(log10s), SKY, 2, 0, gapHist.map((_, i) => i * 5)); }
  drawSelfTest();
}

function mousePressed() {
  let cell = Math.min((width - 90) / (2 * GW), (height - 370) / GH), cx = Math.floor((mouseX - 30) / cell), cy = Math.floor((mouseY - 110) / cell);
  if (cx >= 0 && cx < GW && cy >= 0 && cy < GH) { let s = sIdx(cx, cy); if (s !== goalS) { terr[s] = (terr[s] + 1) % 4; rebuildDemos(); } }
}
function keyPressed() {
  if (key === ' ') { irlStep(); auto = false; }
  if (key === 'a' || key === 'A') auto = !auto;
  if (key === 'r' || key === 'R') resetTheta();
  if (key === 's' || key === 'S') showTrue = !showTrue;
  return false;
}

// やってみよう
// 1. 学習が進むと、桃色の道は黄色の道（お手本）に重なる？ θ の棒は本当の値と同じになる？（同じでなくても同じ道になることがある）
// 2. 水のマスをクリックで道に変えて、お手本の道と推定した報酬がどう変わるか見よう
// 3. お手本がまったく通らない地形（たとえばぬかるみ）の θ はどう決まる？
// 4. 報酬がわかると、地形が変わった新しい地図でも計画できる。まねる（00）と何がちがう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tr = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) tr.push(+MAP0[y][x]);
  let g = sIdx(GW - 1, GH - 1), st = [sIdx(0, 0), sIdx(0, 8), sIdx(5, 3)];
  let th0 = [0.3, -0.2, -0.7, -1.5, 1], sv = softVI(rewardOf(tr, g, th0)), okRow = true;
  for (let t = 0; t < HOR - 1; t++) for (let s = 0; s < NS; s++) if (!near(sumOf(sv.pol[t][s]), 1, 1e-9)) okRow = false;
  check('ソフト価値反復の方策：どの時刻・どのマスでも π(·|s) の合計 = 1', okRow);
  let ef = expectedFeatures(tr, g, sv.pol, st);
  check('訪れる確率 D_t の合計はどの時刻でも 1、期待特徴量の合計 = ' + HOR + '（毎歩 1 つの地形にいる）', ef.Ds.every((D) => near(sumOf(D), 1, 1e-9)) && near(ef.f.slice(0, 4).reduce((a, b) => a + b, 0), HOR, 1e-9));
  // お手本の対数尤度 LL(θ) = θ・f(お手本) − V_0(s_0) の平均。その勾配 = f_E − 期待特徴量
  let paths = st.map((s) => expertPath(tr, g, s).path), fe = [0, 0, 0, 0, 0];
  for (let p of paths) for (let s of p) phi(tr, g, s).forEach((v, i) => (fe[i] += v / paths.length));
  let LL = (th) => { let v = softVI(rewardOf(tr, g, th)).V0; let s = 0; for (let p of paths) s += (p.reduce((a, q) => a + phi(tr, g, q).reduce((b, w, i) => b + w * th[i], 0), 0) - v[p[0]]) / paths.length; return s; };
  let LLdirect = (th) => { let pol = softVI(rewardOf(tr, g, th)).pol, s = 0; for (let p of paths) { for (let t = 0; t + 1 < p.length; t++) { let a = MOVES.findIndex((_, k) => nextS(p[t], k) === p[t + 1]); s += Math.log(pol[t][p[t]][a]) / paths.length; } } return s; };
  check('お手本の対数尤度：Σ log π(a_t|s_t) = θ・f − V_0(s_0)（打ち消し合いの式）', near(LL(th0), LLdirect(th0), 1e-8));
  let worst = 0; for (let i = 0; i < 5; i++) { let tp = th0.slice(), tm = th0.slice(); tp[i] += 1e-5; tm[i] -= 1e-5; let num = (LL(tp) - LL(tm)) / 2e-5, ana = fe[i] - ef.f[i]; worst = Math.max(worst, Math.abs(num - ana) / Math.max(1e-6, Math.abs(num) + Math.abs(ana))); }
  check('最大エントロピー IRL の勾配 = お手本の特徴量 − 期待特徴量 = 対数尤度の差分（相対誤差 ' + worst.toExponential(1) + '）', worst < 1e-4);
  let th = [0, 0, 0, 0, 0], gaps = [];
  for (let k = 0; k < 60; k++) { let e2 = expectedFeatures(tr, g, softVI(rewardOf(tr, g, th)).pol, st).f, gp = 0; for (let i = 0; i < 5; i++) { th[i] += 0.05 * (fe[i] - e2[i]); gp += Math.abs(fe[i] - e2[i]); } gaps.push(gp); }
  check('特徴量の差が小さくなる（60 回で ' + fmtN(gaps[0], 2) + ' → ' + fmtN(gaps[59], 2) + '）', gaps[59] < gaps[0]);
  check('推定した報酬でも「道」は「水」より好まれる（θ_道 = ' + fmtN(th[0], 2) + ' > θ_水 = ' + fmtN(th[3], 2) + '）', th[0] > th[3]);
  // ダイクストラの距離 = 素朴なくり返し（ベルマン-フォード）の距離
  let ep = expertPath(tr, g, st[0]), cost = rewardOf(tr, g, TRUE_TH).map((v) => -v), bf = new Array(NS).fill(Infinity); bf[g] = 0;
  for (let k = 0; k < NS; k++) for (let s = 0; s < NS; s++) if (s !== g) for (let a = 1; a < 5; a++) { let v = nextS(s, a); if (v !== s && bf[v] + cost[v] < bf[s]) bf[s] = bf[v] + cost[v]; }
  check('専門家の計画：ダイクストラ法の距離 = ベルマン-フォード（全部のマスで一致）', ep.dist.every((d, s) => near(d, bf[s], 1e-9)));
  reportSelfTest();
}

// ==================================================
// ここから下は「模倣学習の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板とチョーク：黄 = お手本（専門家）、桃 = まねした方策（学習したロボット））
const BG = [24, 36, 31];                // 背景（深い緑の黒板）
const INK = [238, 238, 228];            // 文字（チョークの白）
const CHALK = [246, 220, 110], PINK = [242, 140, 168], SKY = [128, 196, 232], LEAF = [150, 214, 134], ORNG = [240, 168, 96], LILAC = [184, 164, 236];
const DIMC = [150, 166, 158], PANEL = [34, 50, 44], LINEC = [72, 94, 84];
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
function wrapAng(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
