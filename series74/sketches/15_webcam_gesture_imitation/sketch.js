// ============================================
// 15 カメラでしぐさをまねる 📷 ─ 明るい物（スマホのライトなど）をカメラの前で動かして形を描き、ロボットのアームにまねさせる。
// 覚え方は「動きの素（DMP）」：ばね（目標へ戻る力）+ 学んだ押し方 f(s)。f は 20 個の山（ガウス）の重ねで、重みは最小二乗で一度に求める。
// だから右の枠をクリックして始点を変えても、同じ形を描いて、ずらした目標にきちんと着く。はじめから 8 の字のお手本が入っている。
// カメラが使えないとき（C で切りかえ）はマウスでドラッグして描く。
// スペース 記録開始 / 終了（マウスのときはドラッグでも）/ クリック（右の枠）始点を変える / P もう一度描く / ↑↓ 山の数 / C カメラ ⇔ マウス / R 8 の字に戻す / S 保存
// ============================================

const CAM_W = 64, CAM_H = 48, NS = 100;   // ★ カメラの粗さ、お手本を何点にそろえるか
const A_Z = 25, B_Z = A_Z / 4, A_S = 4, SUB = 10, T_END = 1.4;   // ★ ばねの強さ・減衰、s の減り方、1 区間の細かい刻み、描く時間（1 = お手本の長さ）
let nBasis = 20, cap = null, useCam = true, recording = false, rawPts = [], demoXY = null, wts = null, repro = null, startPt = null, playK = 0, ptr = null, ptrSeen = false, seedNo = 1;
let camBox = null, robBox = null, dragRec = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  loadFigure8();
  camOpen();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function camLive() { return useCam && cap && cap.width > 0 && cap.elt && cap.elt.readyState >= 2 && cap.elt.videoWidth > 0; }
function figure8() { let p = []; for (let i = 0; i < NS; i++) { let t = i / (NS - 1), u = t * t * (3 - 2 * t); p.push([0.5 + 0.28 * Math.sin(2 * Math.PI * u), 0.5 + 0.2 * Math.sin(4 * Math.PI * u)]); } return p; }   // ゆっくり始まりゆっくり止まる 8 の字
function loadFigure8() { seedRng(7415 + seedNo); learnDemo(figure8()); }
// ★ いちばん明るい所：最大の明るさ − 20 以上の画素の重心（0〜1）。暗すぎたら null
function brightSpot(gray, w, h) {
  let mx = 0; for (let i = 0; i < gray.length; i++) if (gray[i] > mx) mx = gray[i];
  if (mx < 150) return null;
  let sx = 0, sy = 0, n = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (gray[y * w + x] >= mx - 20) { sx += x; sy += y; n++; }
  return [(sx / n + 0.5) / w, (sy / n + 0.5) / h];
}
function resample(pts, n) { let o = []; for (let i = 0; i < n; i++) { let u = (i / (n - 1)) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k; o.push([pts[k][0] * (1 - f) + pts[k + 1][0] * f, pts[k][1] * (1 - f) + pts[k + 1][1] * f]); } return o; }
// ---- 動きの素（DMP）：時間 t（0〜1）のかわりに s = e^(−A_S t) を使う。f(s) = Σ wᵢ ψᵢ(s) s / Σ ψᵢ(s)
function basisRow(s, nb) { let ps = [], tot = 0; for (let i = 0; i < nb; i++) { let c = Math.exp((-A_S * i) / (nb - 1)), hw = nb * nb / (A_S * A_S) * 1.5, v = Math.exp(-hw * (s - c) * (s - c) / (c * c) * 0.5); ps.push(v); tot += v; } return ps.map((v) => (v * s) / (tot + 1e-12)); }
// ★ 押し方の目標：お手本の加速度 − ばねの力（そこを f が埋めればお手本どおりに動く）
function forceTargets(xy, dim) {
  let dt = 1 / (xy.length - 1), y = xy.map((p) => p[dim]), g = y[y.length - 1], v = [], a = [];
  for (let i = 0; i < y.length; i++) v.push((y[Math.min(y.length - 1, i + 1)] - y[Math.max(0, i - 1)]) / ((Math.min(y.length - 1, i + 1) - Math.max(0, i - 1)) * dt));
  for (let i = 0; i < y.length; i++) a.push((v[Math.min(y.length - 1, i + 1)] - v[Math.max(0, i - 1)]) / ((Math.min(y.length - 1, i + 1) - Math.max(0, i - 1)) * dt));
  return { F: y.map((yi, i) => a[i] - A_Z * (B_Z * (g - yi) - v[i])), v0: v[0] };
}
// ★ 最小二乗：(ΦᵀΦ + λI) w = ΦᵀF をガウスの消去法で解く
function solveLS(Phi, F, lam) {
  let n = Phi[0].length, M = [], r = [];
  for (let i = 0; i < n; i++) { M.push(new Array(n).fill(0)); r.push(0); for (let k = 0; k < Phi.length; k++) { r[i] += Phi[k][i] * F[k]; for (let j = 0; j < n; j++) M[i][j] += Phi[k][i] * Phi[k][j]; } M[i][i] += lam; }
  for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i; [M[c], M[p]] = [M[p], M[c]]; [r[c], r[p]] = [r[p], r[c]]; for (let i = c + 1; i < n; i++) { let f = M[i][c] / M[c][c]; for (let j = c; j < n; j++) M[i][j] -= f * M[c][j]; r[i] -= f * r[c]; } }
  let w = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = r[i]; for (let j = i + 1; j < n; j++) s -= M[i][j] * w[j]; w[i] = s / M[i][i]; } return w;
}
function fitDmp(xy, nb) {
  let Phi = xy.map((_, i) => basisRow(Math.exp((-A_S * i) / (xy.length - 1)), nb)), out = [];
  for (let d = 0; d < 2; d++) { let ft = forceTargets(xy, d); out.push({ w: solveLS(Phi, ft.F, 1e-8), v0: ft.v0 }); }
  return { dims: out, Phi, y0: xy[0].slice(), g: xy[xy.length - 1].slice() };
}
// ★ 動かす：始点 st、目標 = st + (お手本の目標 − お手本の始点)。小さな刻みで積分
function runDmp(dm, st, tEnd) {
  let g = [st[0] + dm.g[0] - dm.y0[0], st[1] + dm.g[1] - dm.y0[1]], y = st.slice(), v = [dm.dims[0].v0, dm.dims[1].v0], out = [y.slice()], dt = 1 / (NS - 1) / SUB, steps = Math.round(tEnd * (NS - 1));
  for (let k = 0; k < steps; k++) for (let m = 0; m < SUB; m++) {
    let t = (k * SUB + m) * dt, row = basisRow(Math.exp(-A_S * t), dm.dims[0].w.length);
    for (let d = 0; d < 2; d++) { let f = 0; for (let i = 0; i < row.length; i++) f += row[i] * dm.dims[d].w[i]; let acc = A_Z * (B_Z * (g[d] - y[d]) - v[d]) + f; v[d] += acc * dt; y[d] += v[d] * dt; }
    if (m === SUB - 1) out.push(y.slice());
  }
  return { pts: out, goal: g };
}
function learnDemo(pts) { demoXY = resample(pts, NS); wts = fitDmp(demoXY, nBasis); startPt = demoXY[0].slice(); replay(); }
function replay() { repro = runDmp(wts, startPt, T_END); playK = 0; }

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap = createCapture(VIDEO, { flipped: true }); cap.size(CAM_W, CAM_H); cap.hide(); } catch (e) { cap = null; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap) camHalt(cap.elt);
}

function draw() {
  camSync(useCam);
  background(...BG);
  hudTitle('カメラでしぐさをまねる：動きの素（DMP）で形を覚える', 'スペース 記録 ' + (recording ? '中（もう一度で終了）' : '開始') + '　クリック（右）始点を変える　P もう一度　↑↓ 山の数 ' + nBasis + '　C ' + (camLive() ? 'カメラ' : 'マウス') + '　R 8 の字　S 保存');
  let bs = Math.min((width - 120) / 2, height - 230);
  camBox = { x: 30, y: 110, w: bs, h: bs * 0.75 }; robBox = { x: 30 + bs + 60, y: 110, w: bs, h: bs };
  // ---- 入力：カメラの明るい点、またはマウス
  if (camLive()) {
    cap.loadPixels();
    if (cap.pixels && cap.pixels.length >= CAM_W * CAM_H * 4) {
      let gr = new Float32Array(CAM_W * CAM_H); for (let i = 0; i < gr.length; i++) gr[i] = (cap.pixels[4 * i] + cap.pixels[4 * i + 1] + cap.pixels[4 * i + 2]) / 3;
      let sp = brightSpot(gr, CAM_W, CAM_H); ptrSeen = !!sp; if (sp) ptr = ptr ? [ptr[0] * 0.5 + sp[0] * 0.5, ptr[1] * 0.5 + sp[1] * 0.5] : sp;
    }
    image(cap, camBox.x, camBox.y, camBox.w, camBox.h);
  } else {
    noStroke(); fill(...PANEL); rect(camBox.x, camBox.y, camBox.w, camBox.h, 8);
    let mx = (mouseX - camBox.x) / camBox.w, my = (mouseY - camBox.y) / camBox.h; ptrSeen = mx >= 0 && mx <= 1 && my >= 0 && my <= 1; if (ptrSeen) ptr = [mx, my];
    if (mouseIsPressed && ptrSeen && !recording) { recording = true; rawPts = []; dragRec = true; }   // ドラッグで記録
    if (!mouseIsPressed && recording && dragRec) { dragRec = false; finishRec(); }
  }
  if (recording && ptrSeen && ptr) { let last = rawPts[rawPts.length - 1]; if (!last || Math.hypot(ptr[0] - last[0], ptr[1] - last[1]) > 0.002) rawPts.push(ptr.slice()); }
  let CX = (p) => camBox.x + p[0] * camBox.w, CY = (p) => camBox.y + p[1] * camBox.h;
  noFill(); stroke(...CHALK); strokeWeight(3); if (demoXY && !recording) polyline(demoXY.map((p) => [CX(p), CY(p)]));
  stroke(...PINK); strokeWeight(3); if (recording) polyline(rawPts.map((p) => [CX(p), CY(p)]));
  if (ptr && ptrSeen) { noFill(); stroke(...(recording ? PINK : SKY)); strokeWeight(2.5); circle(CX(ptr), CY(ptr), 22); }
  note(recording ? '記録中… ' + rawPts.length + ' 点（スペースで終わる）' : camLive() ? (ptrSeen ? '明るい点を追っている。スペースで記録' : '明るい物が見えない（ライトを向けよう）') : 'マウス：ドラッグで描く', camBox.x, camBox.y + camBox.h + 24, recording ? PINK : INK, 14);
  note('黄 = いまのお手本（' + NS + ' 点にそろえた）', camBox.x, camBox.y + camBox.h + 48, CHALK, 13);
  // ---- ロボット：アームが DMP の動きをなぞる
  noStroke(); fill(...PANEL); rect(robBox.x, robBox.y, robBox.w, robBox.h, 8);
  let RX = (p) => robBox.x + (0.1 + p[0] * 0.8) * robBox.w, RY = (p) => robBox.y + (0.05 + p[1] * 0.6) * robBox.h;
  if (repro) {
    playK = Math.min(repro.pts.length - 1, playK + 1);
    stroke(CHALK[0], CHALK[1], CHALK[2], 70); strokeWeight(2); noFill(); polyline(demoXY.map((p) => [RX([p[0] - demoXY[0][0] + startPt[0], 0]), RY([0, p[1] - demoXY[0][1] + startPt[1]])]));
    stroke(...PINK); strokeWeight(3); polyline(repro.pts.slice(0, playK + 1).map((p) => [RX(p), RY(p)]));
    noFill(); stroke(...LEAF); strokeWeight(2); circle(RX(repro.goal), RY(repro.goal), 18); noStroke(); fill(...SKY); circle(RX(startPt), RY(startPt), 10);
    let arm = { bx: robBox.x + robBox.w / 2, by: robBox.y + robBox.h * 0.97, l1: robBox.h * 0.52, l2: robBox.h * 0.5 }, p = repro.pts[playK], tx = RX(p), ty = RY(p);
    let q = armIk(arm, tx, ty, 1), q2 = armIk(arm, tx, ty, -1); if (armFk(arm, q2.q1, q2.q2).y1 < armFk(arm, q.q1, q.q2).y1) q = q2;
    drawArm(arm, q.q1, q.q2, SKY);
  }
  note('桃 = ロボットが描いた線　うすい黄 = お手本をずらした線　水色 = 始点　緑 = 目標', robBox.x, robBox.y + robBox.h + 24, INK, 13);
  note('枠の中をクリックすると、そこを始点にして同じ形を描く', robBox.x, robBox.y + robBox.h + 48, DIMC, 13);
  drawSelfTest();
}
function finishRec() { recording = false; if (rawPts.length >= 10) learnDemo(rawPts); rawPts = []; }

function mousePressed() {
  if (robBox && repro && mouseX > robBox.x && mouseX < robBox.x + robBox.w && mouseY > robBox.y && mouseY < robBox.y + robBox.h) {
    startPt = [clampv(((mouseX - robBox.x) / robBox.w - 0.1) / 0.8, -0.1, 1.1), clampv(((mouseY - robBox.y) / robBox.h - 0.05) / 0.6, -0.1, 1.4)]; replay();
  }
}
function keyPressed() {
  if (key === ' ') { if (recording) finishRec(); else { recording = true; rawPts = []; dragRec = false; } }
  if (key === 'p' || key === 'P') replay();
  if (key === 'c' || key === 'C') { useCam = !useCam; recording = false; rawPts = []; }
  if (key === 'r' || key === 'R') { recording = false; rawPts = []; loadFigure8(); }
  if (key === UP_ARROW && nBasis < 40) { nBasis += 5; wts = fitDmp(demoXY, nBasis); replay(); }
  if (key === DOWN_ARROW && nBasis > 5) { nBasis -= 5; wts = fitDmp(demoXY, nBasis); replay(); }
  if (key === 's' || key === 'S') saveCanvas('gesture_imitation', 'png');
  return false;
}

// やってみよう
// 1. 山の数を 5 にすると、細かい形はどうなる？ 40 にすると？（学ぶ力 ↔ なめらかさ）
// 2. 右の枠をいろいろな所でクリック。形はくずれずに動く？ アームが届かない所では？
// 3. 円や星を描いてまねさせよう。速く描いた所・ゆっくり描いた所は、ロボットでも同じ速さ？
// 4. 物の位置に合わせて目標を変える（つかむ・置く）にはどうする？ DMP はロボットの実験で広く使われてきた

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7415);
  let d8 = figure8(), dm = fitDmp(d8, 20), rp = runDmp(dm, d8[0], 1), worst = 0;
  for (let i = 0; i < NS; i++) worst = Math.max(worst, Math.hypot(rp.pts[i][0] - d8[i][0], rp.pts[i][1] - d8[i][1]));
  check('DMP がお手本の 8 の字をなぞる（いちばん大きいずれ ' + fmtN(worst, 4) + ' < 0.01）', worst < 0.01);
  let ln = runDmp(dm, d8[0], 2.5), end = ln.pts[ln.pts.length - 1];
  check('時間がたつと目標に着いて止まる（残り ' + Math.hypot(end[0] - ln.goal[0], end[1] - ln.goal[1]).toExponential(1) + '）', Math.hypot(end[0] - ln.goal[0], end[1] - ln.goal[1]) < 1e-3);
  let sh = runDmp(dm, [d8[0][0] + 0.2, d8[0][1] - 0.1], 1), w2 = 0; for (let i = 0; i < NS; i++) w2 = Math.max(w2, Math.hypot(sh.pts[i][0] - rp.pts[i][0] - 0.2, sh.pts[i][1] - rp.pts[i][1] + 0.1));
  check('始点をずらすと、同じ形がそのままずれる（差 ' + w2.toExponential(1) + '）', w2 < 1e-9);
  let ft = forceTargets(d8, 0), res = dm.Phi.map((r, k) => sumOf(r.map((v, i) => v * dm.dims[0].w[i])) - ft.F[k]), worstG = 0;
  for (let i = 0; i < 20; i++) worstG = Math.max(worstG, Math.abs(sumOf(dm.Phi.map((r, k) => r[i] * res[k])) + 1e-8 * dm.dims[0].w[i]));
  check('最小二乗の答え：残差は山の形と直交 Φᵀ(Φw − F) + λw = 0（' + worstG.toExponential(1) + '）', worstG < 1e-6 * Math.max(1, Math.max(...ft.F.map(Math.abs))));
  let gr = new Float32Array(CAM_W * CAM_H).fill(40); for (let y = 30; y < 34; y++) for (let x = 10; x < 14; x++) gr[y * CAM_W + x] = 250;
  let sp = brightSpot(gr, CAM_W, CAM_H);
  check('いちばん明るい所の重心 = 置いた光の中心（' + fmtN(sp[0] * CAM_W, 2) + ', ' + fmtN(sp[1] * CAM_H, 2) + '）、暗い画像 → なし', near(sp[0] * CAM_W, 12, 1e-9) && near(sp[1] * CAM_H, 32, 1e-9) && brightSpot(new Float32Array(CAM_W * CAM_H).fill(60), CAM_W, CAM_H) === null);
  let rs = resample([[0, 0], [1, 2], [3, 2]], 5);
  check('お手本を等間隔にそろえる：点の数・はじめと終わりが変わらない', rs.length === 5 && rs[0].join() === '0,0' && rs[4].join() === '3,2' && near(rs[2][0], 1, 1e-12));
  let arm = { bx: 0, by: 0, l1: 0.52, l2: 0.5 }, we = 0; for (let k = 0; k < 40; k++) { let a = rnd() * Math.PI * 2, r = 0.1 + rnd() * 0.85, q = armIk(arm, r * Math.cos(a), r * Math.sin(a), k % 2 ? 1 : -1), f = armFk(arm, q.q1, q.q2); we = Math.max(we, Math.hypot(f.x - r * Math.cos(a), f.y - r * Math.sin(a))); }
  check('アームの逆運動学 → 順運動学（ひじの向き 2 通り、誤差 ' + we.toExponential(1) + '）', we < 1e-9);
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
// ---- 2 関節のアーム（長さ L1, L2、根もと bx, by）。順運動学と逆運動学（ひじは片側だけ）
function armFk(arm, q1, q2) { let x1 = arm.bx + arm.l1 * Math.cos(q1), y1 = arm.by + arm.l1 * Math.sin(q1); return { x1, y1, x: x1 + arm.l2 * Math.cos(q1 + q2), y: y1 + arm.l2 * Math.sin(q1 + q2) }; }
function armIk(arm, x, y, elbow) {      // 届かない点は届くところまで縮める。elbow = −1 でひじを反対側に
  let dx = x - arm.bx, dy = y - arm.by, r = Math.hypot(dx, dy), rMax = arm.l1 + arm.l2 - 1e-6, rMin = Math.abs(arm.l1 - arm.l2) + 1e-6;
  if (r < 1e-9) { dx = rMin; dy = 0; r = rMin; }
  let rr = clampv(r, rMin, rMax); dx *= rr / r; dy *= rr / r;
  let c2 = clampv((rr * rr - arm.l1 * arm.l1 - arm.l2 * arm.l2) / (2 * arm.l1 * arm.l2), -1, 1), q2 = (elbow || 1) * Math.acos(c2);
  let q1 = Math.atan2(dy, dx) - Math.atan2(arm.l2 * Math.sin(q2), arm.l1 + arm.l2 * c2);
  return { q1, q2, reach: rr === r };
}
function drawArm(arm, q1, q2, col) {
  let f = armFk(arm, q1, q2);
  stroke(...col); strokeWeight(12); line(arm.bx, arm.by, f.x1, f.y1); strokeWeight(9); line(f.x1, f.y1, f.x, f.y);
  noStroke(); fill(...INK); circle(arm.bx, arm.by, 18); circle(f.x1, f.y1, 12); fill(...col); circle(f.x, f.y, 14);
  return f;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
