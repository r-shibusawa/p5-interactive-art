// ============================================
// 03 動かす想像で選ぶ ─ 手を動かすところを想像すると、反対側の運動野の上のリズム（μ 波、約 11 Hz）が弱まる（模型）。
// 右手の想像 → 左の C3 のあたりが弱まる、左手の想像 → 右の C4 のあたりが弱まる。でも頭皮では、後頭の強い α などが全部の電極に混ざる。
// 共通空間パターン（CSP）：2 つの条件の分散の比がいちばん大きく（小さく）なる重みを、一般化固有値問題 C1·w = λ(C1 + C2)·w で求める。
// 分けた 2 つの成分の強さ（対数パワー）を、線形判別（LDA）の直線で分ける
// ← → 左手・右手を想像する　A 自動　↑↓ リズムの弱まり方　Z X 混ざりの強さ　N 新しい人（種）　R 最初から　S 画像を保存
// ============================================

const EL3 = [['FC3', -0.45, 0.35], ['FC4', 0.45, 0.35], ['C3', -0.5, 0], ['C4', 0.5, 0], ['CP3', -0.45, -0.35], ['CP4', 0.45, -0.35]];   // 電極の名前と頭の図での位置（左右は −/+）
const NCH3 = 6, LEN3 = 500, NTR3 = 40;   // 電極の数、1 回 = 2 秒（250 Hz）、1 条件の練習の回数
const ERD3 = 0.4;                        // ★ 弱まり方：想像した手の反対側の μ が (1 − この値) 倍になる
const MIX3 = 15;                         // ★ 全部の電極に混ざるリズム（後頭の α など）の大きさ [µV]
const SRC3 = [[-0.5, 0.02], [0.5, 0.02], [0, -0.9], [0, 0.8]];   // 源の位置：左の μ、右の μ、後頭の α、前頭の θ〜α
let erd3 = ERD3, mix3 = MIX3, seed3 = 1033, mdl3 = null, auto3 = true, want3 = 0, live3 = null, t3 = 0, nOk3 = 0, nAll3 = 0, cub3 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { erd3 = ERD3; mix3 = MIX3; seed3 = 1033; auto3 = true; rebuild3(); }
function rebuild3() { mdl3 = train3(seed3, erd3, mix3); seedRng(seed3 + 7); nOk3 = nAll3 = 0; t3 = 0; cub3 = 0; want3 = 0; live3 = trial3(want3, erd3, mix3); }
// ---- 模型：4 つの源が、近い電極ほど強く届く。μ の振幅だけが想像で変わる。順番：源 → 電極のノイズ
function lead3(s, e) { let dx = SRC3[s][0] - EL3[e][1], dy = SRC3[s][1] - EL3[e][2]; return Math.exp(-(dx * dx + dy * dy) / (s < 2 ? 0.35 : 1.6)); }   // 源 s から電極 e への届きやすさ
function trial3(cls, erd, mix) {         // cls 0 = 左手の想像、1 = 右手の想像。返り値 [電極][時間] の µV
  let am = [cls === 1 ? 5 * (1 - erd) : 5, cls === 0 ? 5 * (1 - erd) : 5, mix, mix * 0.6], f0 = [11, 11.5, 10, 9], src = [];
  for (let s = 0; s < 4; s++) { let r = rhythmNew(f0[s], 4), o = new Float64Array(LEN3); for (let i = 0; i < 100; i++) rhythmStep(r); let g = am[s] * rndRange(0.8, 1.2); for (let i = 0; i < LEN3; i++) o[i] = g * rhythmStep(r); src.push(o); }
  let x = []; for (let e = 0; e < NCH3; e++) { let o = new Float64Array(LEN3); for (let i = 0; i < LEN3; i++) o[i] = 1.2 * randn(); for (let s = 0; s < 4; s++) { let l = lead3(s, e); for (let i = 0; i < LEN3; i++) o[i] += l * src[s][i]; } x.push(o); }
  return x;
}
function covOf3(x) {                     // 帯域通過（11 Hz のまわり）してから、共分散 ÷ トレース（1 回ごとの大きさをそろえる）
  let y = x.map((r) => bqRun(bqMake('bp', 11, 2.5), r)), c = [], tr = 0;
  for (let i = 0; i < NCH3; i++) { c.push([]); for (let j = 0; j < NCH3; j++) c[i].push(j < i ? c[j][i] : vecDot(y[i], y[j]) / LEN3); tr += c[i][i]; }
  return c.map((r) => r.map((v) => v / tr));
}
function meanCov3(cs) { let o = cs[0].map((r) => r.map(() => 0)); for (let c of cs) o = matAdd(o, c, 1 / cs.length); return o; }
function csp3(c1, c2) {                  // 白色化 P·(C1 + C2)·Pᵀ = I → S = P·C1·Pᵀ の固有ベクトル → w。λ は条件 1 の分散の割合（0〜1、大きい順）
  let e = symEig(matAdd(c1, c2)), P = e.vec.map((v, k) => v.map((q) => q / Math.sqrt(Math.max(1e-12, e.val[k])))), s = symEig(matMul(matMul(P, c1), matT(P)));
  return { w: matMul(s.vec, P), lam: s.val };
}
function logVar3(w, c) { return Math.log(Math.max(1e-12, vecDot(w, matVec(c, w)))); }          // 重み w の成分の対数パワー（共分散から直接）
function lda3(f0, f1) {                  // 2 次元の線形判別：a·x > b なら条件 1
  let m = (f) => [meanOf(f.map((p) => p[0])), meanOf(f.map((p) => p[1]))], m0 = m(f0), m1 = m(f1), s = [[1e-9, 0], [0, 1e-9]];
  for (let [f, mu] of [[f0, m0], [f1, m1]]) for (let p of f) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) s[i][j] += (p[i] - mu[i]) * (p[j] - mu[j]);
  let a = solveLin(s, [m1[0] - m0[0], m1[1] - m0[1]]) || [0, 0]; return { a, b: (a[0] * (m0[0] + m1[0]) + a[1] * (m0[1] + m1[1])) / 2 };
}
function train3(seed, erd, mix) {        // 練習 40 回 × 2 で重みと直線を作り、別の 40 回 × 2 でためす
  rngPush(seed); let sets = []; for (let q = 0; q < 2; q++) { let a = []; for (let cls = 0; cls < 2; cls++) { let cs = []; for (let k = 0; k < NTR3; k++) cs.push(covOf3(trial3(cls, erd, mix))); a.push(cs); } sets.push(a); } rngPop();
  let c0 = meanCov3(sets[0][0]), c1 = meanCov3(sets[0][1]), cp = csp3(c0, c1), wA = cp.w[0], wB = cp.w[NCH3 - 1], unit = (k) => EL3.map((_, i) => (i === k ? 1 : 0));
  let fc = (c) => [logVar3(wA, c), logVar3(wB, c)], fr = (c) => [logVar3(unit(2), c), logVar3(unit(3), c)], L = lda3(sets[0][0].map(fc), sets[0][1].map(fc)), Lr = lda3(sets[0][0].map(fr), sets[0][1].map(fr));
  let acc = (f, l) => { let ok = 0; for (let cls = 0; cls < 2; cls++) for (let c of sets[1][cls]) if ((vecDot(l.a, f(c)) > l.b ? 1 : 0) === cls) ok++; return ok / (2 * NTR3); };
  return { c0, c1, cp, wA, wB, fc, fr, L, Lr, ptC: sets[1].map((s) => s.map(fc)), ptR: sets[1].map((s) => s.map(fr)), accC: acc(fc, L), accR: acc(fr, Lr) };
}
function pattern3(w) { let c = matAdd(mdl3.c0, mdl3.c1), p = matVec(c, w), m = Math.max(...p.map(Math.abs)); return p.map((v) => v / m); }   // 重みではなく「源の広がり方」（パターン = C·w）

function scatter3(g, pts, L, now, xl, yl, ttl) {   // 2 つの条件の点と、線形判別の直線
  let all = pts[0].concat(pts[1]), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  g.x0 = Math.min(...xs) - 0.2; g.x1 = Math.max(...xs) + 0.2; g.y0 = Math.min(...ys) - 0.2; g.y1 = Math.max(...ys) + 0.2;
  plotAxes(g, xl, ttl, [], []); noStroke(); for (let c = 0; c < 2; c++) { fill(...(c ? MAGE : SKYC), 190); for (let p of pts[c]) circle(gX(g, p[0]), gY(g, p[1]), 7); }
  let ln = []; for (let k = 0; k <= 200; k++) { let x = g.x0 + ((g.x1 - g.x0) * k) / 200, y = (L.b - L.a[0] * x) / (Math.abs(L.a[1]) < 1e-9 ? 1e-9 : L.a[1]); if (y >= g.y0 && y <= g.y1) ln.push([gX(g, x), gY(g, y)]); }
  stroke(...INK); strokeWeight(1.5); polyline(ln); if (now) { noFill(); stroke(...AMBR); strokeWeight(3); circle(gX(g, now[0]), gY(g, now[1]), 15); }
  note(yl, g.x + 6, g.y + 16, DIMC, 12);
}
function draw() {
  dawnBg();
  hudTitle('動かす想像で選ぶ：2 つの条件の差が最大になる重み（CSP）で、混ざりをほどく', '← → 左手・右手を想像する　A 自動（' + (auto3 ? '入' : '切') + '）　↑↓ 弱まり方（' + fmtN(100 * erd3, 0) + ' %）　Z X 混ざり（' + mix3 + ' µV）　N 新しい人　R 最初から　S 画像を保存');
  t3 += Math.min(deltaTime, 100) / 1000; let shown = Math.min(LEN3, Math.floor(t3 * FS)), c = null, dec = -1;
  if (shown >= LEN3) { c = covOf3(live3); dec = vecDot(mdl3.L.a, mdl3.fc(c)) > mdl3.L.b ? 1 : 0; }
  if (t3 > 3) { nAll3++; if (dec === want3) nOk3++; cub3 = clampv(cub3 + (dec === 1 ? 1 : -1), -4, 4); if (auto3) want3 = rndInt(2); live3 = trial3(want3, erd3, mix3); t3 = 0; shown = 0; c = null; dec = -1; }
  // ---- 左：6 本の電極の波形
  note('6 つの電極の脳波（模型、2 秒）　いま：' + (want3 ? '右手' : '左手') + 'を動かす想像', 40, 116, want3 ? MAGE : SKYC, 15);
  for (let e = 0; e < NCH3; e++) { let y = 146 + e * 36; note(EL3[e][0], 40, y + 4, DIMC, 12); stroke(...LINEC); strokeWeight(1); line(80, y, 480, y); traceRow(Array.from(live3[e], (v, i) => (i < shown ? v : NaN)), 80, y, 400, 2.4, e === 2 || e === 3 ? INK : DIMC, 1); }
  scaleBar(86, 384, 40, 2.4, 0.5, 200);
  // ---- 左下：CSP の 2 つの成分
  note('CSP で作った 2 つの成分（同じ脳波の重みつきの和）', 40, 428, INK, 14);
  for (let k = 0; k < 2; k++) { let w = k ? mdl3.wB : mdl3.wA, y = 462 + k * 48, o = new Array(LEN3).fill(NaN), sc = 0; for (let e = 0; e < NCH3; e++) sc += w[e] * w[e]; sc = Math.sqrt(sc) || 1; for (let i = 0; i < shown; i++) { let s = 0; for (let e = 0; e < NCH3; e++) s += (w[e] / sc) * live3[e][i]; o[i] = s; } note(k ? '成分 6' : '成分 1', 40, y + 4, k ? MAGE : SKYC, 12); traceRow(o, 90, y, 390, 0.5, k ? MAGE : SKYC, 1.2); }
  note('成分 1：左手の想像で強いまま　成分 6：右手の想像で強いまま', 40, 556, DIMC, 13);
  // ---- 左下：動かすもの
  note('判定で動く玉：左 ← → 右', 40, 604, INK, 14); stroke(...LINEC); strokeWeight(3); line(60, 634, 460, 634); noStroke(); fill(...MINT); circle(260 + cub3 * 48, 634, 26);
  note(dec < 0 ? '計測中…' : '判定：' + (dec ? '右手' : '左手') + (dec === want3 ? '（正解）' : '（まちがい）'), 40, 682, dec < 0 ? DIMC : dec === want3 ? OKC : BADC, 15);
  note('成績 ' + nOk3 + ' / ' + nAll3 + '　でたらめなら 50 %', 200, 682, INK, 14);
  note('1 回 3 秒・2 択：' + fmtN(itrPerMin(2, mdl3.accC, 3), 1) + ' ビット/分（CSP）、' + fmtN(itrPerMin(2, mdl3.accR, 3), 1) + '（C3・C4 だけ）', 40, 710, MINT, 15);
  // ---- 右上：2 つの散布図
  let gw = (width - 560 - 110) / 2;
  scatter3({ x: 550, y: 130, w: gw, h: 250 }, mdl3.ptR, mdl3.Lr, c ? mdl3.fr(c) : null, 'C3 の強さ（対数）', '↑ C4 の強さ', '電極 C3・C4 だけ：' + fmtN(100 * mdl3.accR, 0) + ' %');
  scatter3({ x: 550 + gw + 70, y: 130, w: gw, h: 250 }, mdl3.ptC, mdl3.L, c ? mdl3.fc(c) : null, '成分 1 の強さ（対数）', '↑ 成分 6 の強さ', 'CSP の 2 成分：' + fmtN(100 * mdl3.accC, 0) + ' %');
  note('青：左手の想像、マゼンタ：右手の想像（練習と別の各 40 回）。白い線：LDA の境目。黄の輪：いまの 1 回', 550, 434, DIMC, 13);
  // ---- 右下：成分の広がり方と固有値
  for (let k = 0; k < 2; k++) { let cx = 640 + k * 190, cy = 580, r = 68, p = pattern3(k ? mdl3.wB : mdl3.wA); drawHead3(cx, cy, r); for (let e = 0; e < NCH3; e++) { let v = Math.abs(p[e]); noStroke(); fill(...(k ? MAGE : SKYC), 40 + 215 * v); circle(cx + EL3[e][1] * r * 1.3, cy - EL3[e][2] * r * 1.3, 24); fill(...INK); textSize(10); textAlign(CENTER, CENTER); text(EL3[e][0], cx + EL3[e][1] * r * 1.3, cy - EL3[e][2] * r * 1.3); } textAlign(LEFT, BASELINE); note((k ? '成分 6' : '成分 1') + ' の届き方', cx - 46, cy + 98, k ? MAGE : SKYC, 13); }
  note('固有値 λ（左手の想像のときの分散の割合）', 940, 476, INK, 14);
  for (let i = 0; i < NCH3; i++) { let y = 492 + i * 30, l = mdl3.cp.lam[i]; note('成分 ' + (i + 1), 940, y + 14, DIMC, 12); hbar(1000, y + 3, 160, 13, l, i === 0 ? SKYC : i === NCH3 - 1 ? MAGE : DIMC); note(fmtN(l, 3), 1170, y + 14, INK, 12); }
  stroke(...INK); strokeWeight(1); line(1080, 490, 1080, 668);
  note('0.5 から遠い成分ほど、2 つの条件の差が大きい', 940, 700, DIMC, 13);
  drawSelfTest();
}
function drawHead3(cx, cy, r) { noFill(); stroke(...DIMC); strokeWeight(2); circle(cx, cy, 2 * r); line(cx - 7, cy - r, cx, cy - r - 9); line(cx + 7, cy - r, cx, cy - r - 9); }   // 上から見た頭（上が鼻）
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { auto3 = false; want3 = key === RIGHT_ARROW ? 1 : 0; live3 = trial3(want3, erd3, mix3); t3 = 0; shown = 0; c = null; dec = -1; }
  if (key === UP_ARROW) { erd3 = Math.min(0.9, +(erd3 + 0.1).toFixed(1)); rebuild3(); }
  if (key === DOWN_ARROW) { erd3 = Math.max(0, +(erd3 - 0.1).toFixed(1)); rebuild3(); }
  if (key === 'x' || key === 'X') { mix3 = Math.min(24, mix3 + 3); rebuild3(); }
  if (key === 'z' || key === 'Z') { mix3 = Math.max(0, mix3 - 3); rebuild3(); }
  if (key === 'n' || key === 'N') { seed3++; rebuild3(); }
  if (key === 'a' || key === 'A') auto3 = !auto3;
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('motor_imagery_csp', 'png');
  return false;
}

// やってみよう
// 1. ← と → で想像する手を変えよう。6 本の波形を見て分かる？ CSP の 2 つの成分では？
// 2. Z で混ざりを 0 にすると、C3・C4 だけの成績と CSP の成績の差はどうなる？ X で増やすと？
// 3. ↓ で弱まり方を 0 % にすると、固有値はいくつに近づく？ 成績は？
// 4. ★ NTR3（練習の回数）を 5 にすると、CSP の成績はどうなる？（練習が少ないと、たまたまの差を拾う）

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  let m = train3(41, ERD3, MIX3), W = m.cp.w, D1 = matMul(matMul(W, m.c0), matT(W)), D2 = matMul(matMul(W, m.c1), matT(W)), off = 0, sum1 = 0;
  for (let i = 0; i < NCH3; i++) for (let j = 0; j < NCH3; j++) { if (i !== j) off = Math.max(off, Math.abs(D1[i][j]), Math.abs(D2[i][j])); else sum1 = Math.max(sum1, Math.abs(D1[i][i] + D2[i][i] - 1), Math.abs(D1[i][i] - m.cp.lam[i])); }
  check('CSP の重みは、両方の条件の共分散を同時に対角にする（対角でない成分 < 1e-8）', off < 1e-8);
  check('対角の成分は λ と 1 − λ（足して 1）', sum1 < 1e-8 && m.cp.lam.every((l) => l > 0 && l < 1));
  rngPush(42); let best = 0; for (let k = 0; k < 3000; k++) { let w = EL3.map(() => randn()), a = vecDot(w, matVec(m.c0, w)), b = vecDot(w, matVec(m.c1, w)); best = Math.max(best, a / (a + b)); } rngPop();
  let r1 = vecDot(m.wA, matVec(m.c0, m.wA)); r1 = r1 / (r1 + vecDot(m.wA, matVec(m.c1, m.wA)));
  check('成分 1 の分散の割合は最大の固有値（' + fmtN(m.cp.lam[0], 3) + '）で、でたらめな 3000 通りの重み（最大 ' + fmtN(best, 3) + '）はこえない', near(r1, m.cp.lam[0], 1e-8) && best <= m.cp.lam[0] + 1e-9 && best > 0.5);
  check('混ざりがあるとき、CSP（' + fmtN(100 * m.accC, 0) + ' %）は C3・C4 だけ（' + fmtN(100 * m.accR, 0) + ' %）より当たる', m.accC > m.accR + 0.05 && m.accC >= 0.8);
  let z = train3(43, 0, MIX3);
  check('リズムが弱まらない（0 %）なら、でたらめと同じくらい（' + fmtN(100 * z.accC, 0) + ' %、30〜70 %）', z.accC > 0.3 && z.accC < 0.7);
  let sm = (cls) => m.ptR[cls].map((p) => p[0] - p[1]);
  check('左手の想像では C4 が弱まり、右手の想像では C3 が弱まる（反対側）：C3 − C4 の差の平均は 左手 > 右手', meanOf(sm(0)) > meanOf(sm(1)));
  let mk = (s) => { rngPush(s); let o = trial3(0, 0.5, 6); rngPop(); return intHash(o); };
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
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数は、書かなければ FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q, fs) {       // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / (fs || FS), c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'lp') { b1 = 1 - c; b0 = b2 = (1 - c) / 2; }
  else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
  else { b0 = 1; b1 = -2 * c; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
function bqStep(f, x) {                // 1 点入れて 1 点出す：y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
  let y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y;
}
function bqReset(f) { f.x1 = f.x2 = f.y1 = f.y2 = 0; }
function bqRun(f, arr) { bqReset(f); let o = new Float64Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = bqStep(f, arr[i]); bqReset(f); return o; }
function bqGain(f, freq, fs) {           // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / (fs || FS), c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return Math.hypot(nr, ni) / Math.hypot(dr, di);
}
function bqNoiseGain(f) {              // 白色ノイズ（RMS 1）を通したときの出力の RMS = √(Σ h[n]²)（h はインパルス応答）
  let g = { b0: f.b0, b1: f.b1, b2: f.b2, a1: f.a1, a2: f.a2, x1: 0, x2: 0, y1: 0, y2: 0 }, s = 0;
  for (let n = 0; n < 6000; n++) { let h = bqStep(g, n === 0 ? 1 : 0); s += h * h; }
  return Math.sqrt(s);
}
// ---- 合成の脳波：リズム = 白色ノイズを共振するバイカッド（帯域通過）に通したもの。背景 = 1/f に近いノイズ
// （本物の記録は使わない。振幅の単位は µV）
function rhythmNew(f0, q) { let f = bqMake('bp', f0, q); return { f, g: 1 / bqNoiseGain(f) }; }
function rhythmStep(r) { return bqStep(r.f, randn()) * r.g; }        // RMS がほぼ 1 のリズムを 1 点
let pinkGain = 0;
function pinkNew() {                   // 1/f に近いノイズ（1 次の低域通過 3 つの和）+ 0.5 Hz の高域通過（アンプの時定数のかわり）
  let p = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 };
  if (!pinkGain) {                       // 雑音利得は 1 回だけ計算して使いまわす
    let q = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 }, s = 0;
    for (let n = 0; n < 20000; n++) { let h = pinkRaw(q, n === 0 ? 1 : 0); s += h * h; }
    pinkGain = 1 / Math.sqrt(s);
  }
  p.g = pinkGain; return p;
}
function pinkRaw(p, w) {
  p.s0 = 0.99765 * p.s0 + w * 0.099046; p.s1 = 0.963 * p.s1 + w * 0.2965164; p.s2 = 0.57 * p.s2 + w * 1.0526913;
  return bqStep(p.hp, p.s0 + p.s1 + p.s2 + w * 0.1848);
}
function pinkStep(p) { return pinkRaw(p, randn()) * p.g; }           // RMS がほぼ 1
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
// ---- 情報転送率（ウォルポーの式）：N 個から 1 つを選ぶとき、正答率 P の 1 回の選択が運ぶ情報 [ビット]
// B = log2 N + P·log2 P + (1 − P)·log2((1 − P)/(N − 1))　（どの選択肢も同じ確率で選ばれ、まちがいも残りに均等、という仮定）
function itrBits(n, p) {
  if (!(n >= 2) || !(p > 1 / n)) return 0;                 // でたらめ（P = 1/N）以下は 0 とみなす（式そのものは、P が 1/N より下がるとまた増える）
  if (p >= 1) return Math.log2(n);                         // 0·log 0 = 0 とみなす
  return Math.log2(n) + p * Math.log2(p) + (1 - p) * Math.log2((1 - p) / (n - 1));
}
function itrPerMin(n, p, sec) { return sec > 0 ? (itrBits(n, p) * 60) / sec : 0; }   // 1 回に sec 秒かかるときの [ビット/分]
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
