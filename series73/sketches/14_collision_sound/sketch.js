// ============================================
// 14 衝突を音で 🔊 ─ 物理エンジンの「新しい接触」ごとに音を鳴らす。音量 = 撃力の大きさ、音の高さ = 物の大きさ、音色 = 材質
// 撃力（N·s）は 01 の逐次撃力法で求めた値そのもの。小さい物ほど高い音、金属は長くひびき、木は短く、ゴムは低くこもる
// クリック ボールを投げる（左下から、マウスの方へ）/ 1 木 2 金属 3 ゴム（投げるボールの材質）/ スペース 積み木を組み直す / ↑↓ 音量 / R やり直し
// 音はまずクリックで ON。音量は小さめから（全体の音量 MASTER は 0.2 以下）
// ============================================

const MATS = [                                           // ★ 材質：色、基本の高さ [Hz]、音色、ひびく長さ [秒]、上の倍音、反発係数、摩擦
  { name: '木', col: [222, 170, 110], f0: 520, wave: 'triangle', dur: 0.18, partial: 2.3, e: 0.3, mu: 0.6 },
  { name: '金属', col: [190, 210, 230], f0: 880, wave: 'sine', dur: 0.9, partial: 2.76, e: 0.5, mu: 0.3 },
  { name: 'ゴム', col: [240, 116, 96], f0: 180, wave: 'sine', dur: 0.12, partial: 0, e: 0.75, mu: 0.9 },
];
const MAX_SOUNDS = 5, MAX_ITEMS = 50;                    // ★ 1 コマに鳴らす音の数の上限、物の数の上限
let space, vw, throwMat = 1, volScale = 0.6, rings = [], played = 0, lastPlay = new Map(), buildNo = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  build();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function setMat(b, k) { let m = MATS[k]; b.mat = k; b.e = m.e; b.mu = b.muK = m.mu; b.col = m.col; return b; }
function build() {                       // ★ 積み木の塔（大きさと材質はいろいろ）
  space = newSpace({ iters: 12 }); seedRng(73 + buildNo++); rings = [];
  for (let w of [makeWall(0, -0.5, 6, 0.5), makeWall(-5.5, 3, 0.3, 4), makeWall(5.5, 3, 0.3, 4)]) { w.col = DIMC; w.mat = 0; space.items.push(w); }
  let y = 0;
  for (let r = 0; r < 7; r++) {
    let hh = rndRange(0.12, 0.3), hw = rndRange(0.2, 0.7);
    space.items.push(setMat(makeBlock(1.5 + rndRange(-0.05, 0.05), y + hh, hw, hh, 1), Math.floor(rnd() * 3))); y += 2 * hh + 0.005;
  }
  for (let i = 0; i < 4; i++) space.items.push(setMat(makeBlock(-1.8 + i * 0.5, 0.15, 0.12 + 0.04 * i, 0.15, 1), i % 3));
}
function sizeOf(b) { return b.kind === 0 ? b.r : Math.sqrt(b.hw * b.hh); }
function pitchOf(size, mat) { return clampv(MATS[mat].f0 * (0.25 / Math.max(0.02, size)), 60, 4000); }   // ★ 小さいほど高い音
function hitVolume(P) { let v = Math.log10(1 + 30 * Math.max(0, P || 0)) / 2; return clampv(v, 0, 1); }     // ★ 撃力 → 音量（対数でまるめる）
function pickHits(hits, maxN) {           // 大きい撃力から maxN 個まで
  return hits.filter((c) => c.Pn > 0.02).sort((a, b) => b.Pn - a.Pn).slice(0, maxN);
}

function draw() {
  blueprint();
  vw = { ox: width * 0.42, oy: height - 60, s: Math.min(95, (width - 380) / 12) };
  hudTitle('衝突を音で：撃力 → 音量、大きさ → 音の高さ、材質 → 音色', 'クリック ボールを投げる　1 木　2 金属　3 ゴム（投げるボール）　スペース 組み直す　↑↓ 音量　R やり直し　（まずクリックで音 ON・音量は小さめから）');
  played = 0;
  for (let k = 0; k < 2; k++) {
    physStep(space, 1 / 120);
    for (let c of pickHits(space.hits, MAX_SOUNDS)) {
      let b = isDyn(c.B) ? c.B : c.A, now = millis(); if (now - (lastPlay.get(b.id) || -1e9) < 70 || played >= MAX_SOUNDS) continue;
      lastPlay.set(b.id, now); played++;
      let vol = hitVolume(c.Pn) * volScale, mt = MATS[b.mat || 0];
      playHit(pitchOf(sizeOf(b), b.mat || 0), vol, mt.dur, mt.wave, mt.partial || null);
      rings.push({ x: c.px, y: c.py, r: 6, a: 255, vol, col: mt.col });
    }
  }
  for (let b of space.items) drawItem(vw, b);
  for (let g of rings) { noFill(); stroke(g.col[0], g.col[1], g.col[2], g.a); strokeWeight(2 + 4 * g.vol); circle(scrX(vw, g.x), scrY(vw, g.y), g.r); g.r += 3 + 6 * g.vol; g.a -= 9; }
  rings = rings.filter((g) => g.a > 0);
  stroke(...DIMC); strokeWeight(1); drawingContext.setLineDash([4, 6]); line(scrX(vw, -4.6), scrY(vw, 0.6), mouseX, mouseY); drawingContext.setLineDash([]);
  // ---- 右上のパネル
  let rx = width - 330; panelBox(rx, 100, 310, 250);
  note('投げるボール：' + MATS[throwMat].name + '（1 2 3）', rx + 16, 128, MATS[throwMat].col, 16);
  note('音量 ' + Math.round(volScale * 100) + '%（↑↓）　全体 ≤ ' + MASTER, rx + 16, 154, INK, 14);
  note(audioCtx && audioCtx.state === 'running' ? '音 ON' : 'クリックで音 ON', rx + 16, 178, audioCtx && audioCtx.state === 'running' ? MINT : CORAL, 14);
  for (let i = 0; i < 3; i++) note(MATS[i].name + '：' + MATS[i].f0 + ' Hz・' + MATS[i].dur + ' 秒・反発 ' + MATS[i].e, rx + 16, 210 + i * 22, MATS[i].col, 13);
  note('音量 = log(1 + 30 × 撃力)、高さ ∝ 1 / 大きさ', rx + 16, 290, DIMC, 12);
  note('同じ物は 70 ms に 1 回、1 コマに ' + MAX_SOUNDS + ' 音まで', rx + 16, 312, DIMC, 12);
  note('物の数 ' + space.items.filter(isDyn).length + ' / ' + MAX_ITEMS, rx + 16, 334, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {
  startAudio();
  if (!vw || mouseY < 90) return;
  let sx = -4.6, sy = 0.6, tx = (mouseX - vw.ox) / vw.s, ty = (vw.oy - mouseY) / vw.s, dx = tx - sx, dy = ty - sy, L = Math.hypot(dx, dy) || 1, sp = clampv(L * 3, 3, 16);
  let b = setMat(makeBall(sx, sy, throwMat === 1 ? 0.14 : 0.2, throwMat === 1 ? 3 : 1), throwMat); b.vx = (dx / L) * sp; b.vy = (dy / L) * sp; space.items.push(b);
  let dyn = space.items.filter(isDyn); if (dyn.length > MAX_ITEMS) space.items.splice(space.items.indexOf(dyn[0]), 1);
}
function keyPressed() {
  startAudio();
  if (key === '1' || key === '2' || key === '3') throwMat = +key - 1;
  if (key === ' ' || key === 'r' || key === 'R') build();
  if (key === UP_ARROW) volScale = Math.min(1, +(volScale + 0.1).toFixed(1));
  if (key === DOWN_ARROW) volScale = Math.max(0, +(volScale - 0.1).toFixed(1));
  return false;
}

// やってみよう
// 1. 同じ高さから木と金属のボールを投げて、音のちがいを聞こう。何がちがう？
// 2. 塔の下の段をねらうと、たくさんの音が一度に鳴る。MAX_SOUNDS を 1 にするとどう聞こえる？
// 3. pitchOf() の 0.25 を変えて、大きい物ほど高い音にすると、どんな感じがする？
// 4. 撃力ではなく速さで音量を決めるとどうなる？（重い物と軽い物で考えよう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let sp = newSpace(), g = makeWall(0, -0.5, 5, 0.5), b = makeBall(0, 1, 0.2, 1); b.e = 0.5; g.e = 0; sp.items.push(g, b); let hit = null;
  for (let k = 0; k < 200 && !hit; k++) { physStep(sp, 1 / 120); if (sp.hits.length) hit = sp.hits[0]; }
  check('落としたボールの最初の撃力 = m (1 + e) × ぶつかる速さ', hit && near(hit.Pn, b.m * 1.5 * -hit.vn0, 1e-9) && hit.vn0 < -3);
  let s2 = newSpace(), bx = makeBlock(0, 0.21, 0.3, 0.2, 1); s2.items.push(makeWall(0, -0.5, 5, 0.5), bx); let late = 0;
  for (let k = 0; k < 240; k++) { physStep(s2, 1 / 120); if (k >= 120) late += s2.hits.length; }
  check('止まっている箱からは新しい衝突（音）が出ない', late === 0);
  check('音の高さ：小さい物ほど高い、同じ大きさなら金属 > 木 > ゴム', pitchOf(0.1, 0) > pitchOf(0.3, 0) && pitchOf(0.2, 1) > pitchOf(0.2, 0) && pitchOf(0.2, 0) > pitchOf(0.2, 2));
  check('音量はどんな撃力でも 0〜1（負・NaN・とても大きい値でも）', [-1, 0, 0.01, 1, 1e9, NaN, undefined].every((p) => { let v = hitVolume(p); return v >= 0 && v <= 1; }) && hitVolume(1) > hitVolume(0.1));
  let many = []; for (let i = 0; i < 50; i++) many.push({ Pn: 0.05 + i * 0.01 });
  let pk = pickHits(many, MAX_SOUNDS);
  check('一度に 50 個ぶつかっても、鳴らすのは大きい順に ' + MAX_SOUNDS + ' 個まで', pk.length === MAX_SOUNDS && near(pk[0].Pn, 0.54, 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「シミュレータの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（設計図：濃い青の紙、白い線、工事の黄色とさんご色）
const BG = [14, 38, 72];                 // 背景（設計図の青）
const INK = [226, 240, 250];             // 文字（うすい水色がかった白）
const YEL = [255, 204, 40], CORAL = [240, 116, 96], SKY = [120, 196, 236], MINT = [130, 220, 170], LILAC = [184, 164, 240], ORNG = [250, 160, 70];
const DIMC = [140, 168, 200], PANEL = [22, 54, 96], LINEC = [56, 92, 140], GRIDC = [30, 62, 104];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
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
// 画面への変換：vw = { ox, oy, s }（画面の原点と 1 m あたりの画素数）。y は上向き
function scrX(vw, x) { return vw.ox + x * vw.s; }
function scrY(vw, y) { return vw.oy - y * vw.s; }
let paperBuf = null;
function blueprint() {                  // 設計図の方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...(x % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...(y % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(0, y, width, y); }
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndIn(st, i) {                // 配列 st の i 番目を種にした mulberry32（並列の世界ごとに別の乱数列）
  st[i] = (st[i] + 0x6d2b79f5) >>> 0;
  let t = st[i];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// ---- 小さな 2D 剛体エンジン（単位は m・kg・秒、y は上向き）
// 1 ステップ：力を集める → 速度を更新 → ぶつかりを見つける → 撃力をくり返し解く（逐次撃力法）→ 位置を更新（半陰的オイラー法）
// 物体 b = { kind: 0 円 / 1 箱, x, y, a（角度）, vx, vy, w（角速度）, invMx, invMy（1/質量）, invI（1/慣性モーメント）, e（反発係数）, mu（静止摩擦）, muK（動摩擦） }
let itemCount = 0;
function newItem(kind, x, y, m, I) {
  let st = m > 0;
  return { id: itemCount++, kind, x, y, a: 0, vx: 0, vy: 0, w: 0, r: 0, hw: 0, hh: 0, m, invMx: st ? 1 / m : 0, invMy: st ? 1 / m : 0, invI: st && I > 0 ? 1 / I : 0,
    e: 0.2, mu: 0.6, muK: 0.6, gs: 1, fx: 0, fy: 0, tq: 0, grp: 0, col: null };   // grp が同じ 0 以外の物どうしはぶつからない
}
function makeBall(x, y, r, dens) { let m = dens * Math.PI * r * r, b = newItem(0, x, y, m, 0.5 * m * r * r); b.r = r; return b; }
function makeBlock(x, y, hw, hh, dens, a) { let m = dens * 4 * hw * hh, b = newItem(1, x, y, m, (m * (hw * hw + hh * hh)) / 3); b.hw = hw; b.hh = hh; b.a = a || 0; return b; }
function makeWall(x, y, hw, hh, a) { let b = newItem(1, x, y, 0, 0); b.hw = hw; b.hh = hh; b.a = a || 0; return b; }   // 動かない箱（地面・坂）
function setMass(b, m) { let k = m / b.m; b.m = m; b.invMx = b.invMy = 1 / m; b.invI = b.invI / k; }
function newSpace(opt) {               // ★ シミュレータの設定：iters = 反復回数、beta = めり込み補正の強さ、slop = 許すめり込み
  return Object.assign({ items: [], links: [], gx: 0, gy: -9.8, iters: 10, beta: 0.2, slop: 0.005, posFix: true, warm: true,
    restThresh: 0.5, slideThresh: 0.02, contacts: [], cache: new Map(), hits: [], time: 0 }, opt || {});
}
function isDyn(b) { return b.invMx > 0 || b.invMy > 0 || b.invI > 0; }
// ---- ぶつかりを見つける。接触 c = { A, B, nx, ny（A → B の向き）, px, py（接触点）, pen（めり込み）, key }
function collideCC(A, B, out) {
  let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), rr = A.r + B.r;
  if (d >= rr) return;
  let nx = d > 1e-9 ? dx / d : 0, ny = d > 1e-9 ? dy / d : 1, pen = rr - d;
  out.push({ A, B, nx, ny, px: A.x + nx * (A.r - pen / 2), py: A.y + ny * (A.r - pen / 2), pen, key: A.id + '_' + B.id });
}
function collideBC(Bx, C, flip, out) {  // 箱 Bx と円 C（法線は箱 → 円。flip なら円 → 箱の順で記録）
  let c = Math.cos(Bx.a), s = Math.sin(Bx.a), dx = C.x - Bx.x, dy = C.y - Bx.y, lx = c * dx + s * dy, ly = -s * dx + c * dy;
  let qx = clampv(lx, -Bx.hw, Bx.hw), qy = clampv(ly, -Bx.hh, Bx.hh), nlx, nly, pen;
  if (qx === lx && qy === ly) {          // 中心が箱の中：近い面から押し出す
    let px = Bx.hw - Math.abs(lx), py = Bx.hh - Math.abs(ly);
    if (px < py) { nlx = lx < 0 ? -1 : 1; nly = 0; pen = px + C.r; qx = nlx * Bx.hw; } else { nlx = 0; nly = ly < 0 ? -1 : 1; pen = py + C.r; qy = nly * Bx.hh; }
  } else {
    let ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
    if (d >= C.r) return;
    nlx = ex / d; nly = ey / d; pen = C.r - d;
  }
  let nx = c * nlx - s * nly, ny = s * nlx + c * nly, px = Bx.x + c * qx - s * qy, py = Bx.y + s * qx + c * qy;
  if (flip) out.push({ A: C, B: Bx, nx: -nx, ny: -ny, px, py, pen, key: C.id + '_' + Bx.id });
  else out.push({ A: Bx, B: C, nx, ny, px, py, pen, key: Bx.id + '_' + C.id });
}
function collideBB(A, B, out) {         // 箱どうし：分離軸（4 本）でめり込みの一番小さい軸 → 基準の面に相手の面を切り取って最大 2 点
  let ax = [[Math.cos(A.a), Math.sin(A.a)], [-Math.sin(A.a), Math.cos(A.a)]], bx = [[Math.cos(B.a), Math.sin(B.a)], [-Math.sin(B.a), Math.cos(B.a)]];
  let ea = [A.hw, A.hh], eb = [B.hw, B.hh], dx = B.x - A.x, dy = B.y - A.y, best = null;
  for (let k = 0; k < 4; k++) {
    let u = k < 2 ? ax[k] : bx[k - 2];
    let ra = ea[0] * Math.abs(u[0] * ax[0][0] + u[1] * ax[0][1]) + ea[1] * Math.abs(u[0] * ax[1][0] + u[1] * ax[1][1]);
    let rb = eb[0] * Math.abs(u[0] * bx[0][0] + u[1] * bx[0][1]) + eb[1] * Math.abs(u[0] * bx[1][0] + u[1] * bx[1][1]);
    let dd = dx * u[0] + dy * u[1], pen = ra + rb - Math.abs(dd);
    if (pen <= 0) return;
    let score = k < 2 ? pen : pen * 1.05 + 0.0005;          // A の面を少しひいきにする（向きがちらつかない）
    if (!best || score < best.score) best = { k, u, dd, score };
  }
  let refA = best.k < 2, R = refA ? A : B, I = refA ? B : A, ra2 = refA ? ax : bx, ia = refA ? bx : ax, er = refA ? ea : eb, ei = refA ? eb : ea;
  let kk = best.k % 2, sg = (best.dd >= 0 ? 1 : -1) * (refA ? 1 : -1), nRx = best.u[0] * sg, nRy = best.u[1] * sg;   // 基準の箱 R → 相手 I の向き
  let tx = ra2[1 - kk][0], ty = ra2[1 - kk][1], eN = er[kk], eT = er[1 - kk];
  let jBest = 0, sBest = 0, dMin = Infinity;                 // 相手の面のうち、いちばん向かい合う面
  for (let j = 0; j < 2; j++) for (let sj of [-1, 1]) { let d = sj * (ia[j][0] * nRx + ia[j][1] * nRy); if (d < dMin) { dMin = d; jBest = j; sBest = sj; } }
  let fcx = I.x + sBest * ei[jBest] * ia[jBest][0], fcy = I.y + sBest * ei[jBest] * ia[jBest][1], o = 1 - jBest;
  let v = [[fcx + ei[o] * ia[o][0], fcy + ei[o] * ia[o][1]], [fcx - ei[o] * ia[o][0], fcy - ei[o] * ia[o][1]]];
  let s0 = (v[0][0] - R.x) * tx + (v[0][1] - R.y) * ty, s1 = (v[1][0] - R.x) * tx + (v[1][1] - R.y) * ty;
  for (let q = 0; q < 2; q++) {
    let s = q === 0 ? s0 : s1, so = q === 0 ? s1 : s0, p = v[q], po = v[1 - q];
    if (s < -eT || s > eT) {               // 基準の面の外 → 面のはしまで切り取る
      let lim = s < -eT ? -eT : eT; if ((so - lim) * (s - lim) > 0 || so === s) continue;
      let f = (lim - s) / (so - s); p = [p[0] + (po[0] - p[0]) * f, p[1] + (po[1] - p[1]) * f];
    }
    let sep = (p[0] - R.x) * nRx + (p[1] - R.y) * nRy - eN;
    if (sep >= 0) continue;
    out.push({ A, B, nx: refA ? nRx : -nRx, ny: refA ? nRy : -nRy, px: p[0], py: p[1], pen: -sep, key: A.id + '_' + B.id + '_' + best.k + jBest + sBest + q });
  }
}
function collidePair(A, B, out) {
  if (A.kind === 0 && B.kind === 0) collideCC(A, B, out);
  else if (A.kind === 1 && B.kind === 0) collideBC(A, B, false, out);
  else if (A.kind === 0 && B.kind === 1) collideBC(B, A, true, out);
  else collideBB(A, B, out);
}
function reachOf(b) { return b.kind === 0 ? b.r : Math.hypot(b.hw, b.hh); }
function relVel(c) {                    // 接触点での相対速度（B − A）
  let A = c.A, B = c.B;
  return [B.vx - B.w * c.rby - A.vx + A.w * c.ray, B.vy + B.w * c.rbx - A.vy - A.w * c.rax];
}
function pushPair(A, B, rax, ray, rbx, rby, px, py) {   // 撃力 (px, py) を B に、−(px, py) を A に
  A.vx -= px * A.invMx; A.vy -= py * A.invMy; A.w -= A.invI * (rax * py - ray * px);
  B.vx += px * B.invMx; B.vy += py * B.invMy; B.w += B.invI * (rbx * py - rby * px);
}
function prepContact(sp, c, dt) {
  let A = c.A, B = c.B, nx = c.nx, ny = c.ny, tx = -ny, ty = nx;
  c.rax = c.px - A.x; c.ray = c.py - A.y; c.rbx = c.px - B.x; c.rby = c.py - B.y;
  let rnA = c.rax * ny - c.ray * nx, rnB = c.rbx * ny - c.rby * nx, rtA = c.rax * ty - c.ray * tx, rtB = c.rbx * ty - c.rby * tx;
  let kn = (A.invMx + B.invMx) * nx * nx + (A.invMy + B.invMy) * ny * ny + A.invI * rnA * rnA + B.invI * rnB * rnB;
  let kt = (A.invMx + B.invMx) * tx * tx + (A.invMy + B.invMy) * ty * ty + A.invI * rtA * rtA + B.invI * rtB * rtB;
  c.mn = kn > 1e-12 ? 1 / kn : 0; c.mt = kt > 1e-12 ? 1 / kt : 0;
  let rv = relVel(c), vn = rv[0] * nx + rv[1] * ny, vt = rv[0] * tx + rv[1] * ty;
  let prev = sp.cache.get(c.key);         // すべっていたか：前のステップの終わりの速さで決める（新しい接触は重力の 1 歩分を引いて）
  c.vn0 = vn; c.sliding = prev ? prev[2] : Math.abs(vt) > sp.slideThresh + Math.hypot(sp.gx, sp.gy) * dt;
  c.mu = c.sliding ? Math.sqrt(A.muK * B.muK) : Math.sqrt(A.mu * B.mu);       // ★ すべっていれば動摩擦、止まっていれば静止摩擦
  c.bias = vn < -sp.restThresh ? -Math.max(A.e, B.e) * vn : 0;                // ★ 反発：はね返った後の速さ = −e × 前の速さ
  if (sp.posFix) c.bias = Math.max(c.bias, (sp.beta / dt) * Math.max(0, c.pen - sp.slop));   // ★ めり込みの補正（バウムガルテ）
  let old = sp.warm ? prev : null;
  c.fresh = !prev; c.Pn = old ? old[0] : 0; c.Pt = old ? old[1] : 0;
}
function warmContact(c) {               // 前のステップの撃力から始める（ウォームスタート）。反発の計算が終わってから全部まとめて
  if (c.Pn || c.Pt) pushPair(c.A, c.B, c.rax, c.ray, c.rbx, c.rby, c.Pn * c.nx - c.Pt * c.ny, c.Pn * c.ny + c.Pt * c.nx);
}
function solveContact(c) {
  let nx = c.nx, ny = c.ny, tx = -ny, ty = nx, rv = relVel(c);
  let vn = rv[0] * nx + rv[1] * ny, p0 = c.Pn;
  c.Pn = Math.max(0, p0 + c.mn * (c.bias - vn));                             // 押すだけ（引っぱらない）
  let dn = c.Pn - p0; pushPair(c.A, c.B, c.rax, c.ray, c.rbx, c.rby, dn * nx, dn * ny);
  rv = relVel(c); let vt = rv[0] * tx + rv[1] * ty, t0 = c.Pt, lim = c.mu * c.Pn;
  c.Pt = clampv(t0 - c.mt * vt, -lim, lim);                                  // ★ 摩擦円錐：|接線の撃力| ≤ μ × 垂直の撃力
  let dt2 = c.Pt - t0; pushPair(c.A, c.B, c.rax, c.ray, c.rbx, c.rby, dt2 * tx, dt2 * ty);
}
// ---- 回転関節：A の点 (lax, lay) と B の点 (lbx, lby) を同じ場所に保つ。B = null なら空間に固定（pin）
function addHinge(sp, A, B, wx, wy) {   // 世界の点 (wx, wy) で A と B をつなぐ
  let pin = B || newItem(1, wx, wy, 0, 0);
  let la = toLocal(A, wx, wy), lb = toLocal(pin, wx, wy);
  let jn = { A, B: pin, lax: la[0], lay: la[1], lbx: lb[0], lby: lb[1], Px: 0, Py: 0, motor: false, speed: 0, maxT: 0, Pm: 0, err: 0 };
  sp.links.push(jn); return jn;
}
function toLocal(b, wx, wy) { let c = Math.cos(b.a), s = Math.sin(b.a), dx = wx - b.x, dy = wy - b.y; return [c * dx + s * dy, -s * dx + c * dy]; }
function toWorld(b, lx, ly) { let c = Math.cos(b.a), s = Math.sin(b.a); return [b.x + c * lx - s * ly, b.y + s * lx + c * ly]; }
function prepJoint(sp, jn, dt) {
  let A = jn.A, B = jn.B, ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(B.a), sb = Math.sin(B.a);
  jn.rax = ca * jn.lax - sa * jn.lay; jn.ray = sa * jn.lax + ca * jn.lay; jn.rbx = cb * jn.lbx - sb * jn.lby; jn.rby = sb * jn.lbx + cb * jn.lby;
  let k11 = A.invMx + B.invMx + A.invI * jn.ray * jn.ray + B.invI * jn.rby * jn.rby, k22 = A.invMy + B.invMy + A.invI * jn.rax * jn.rax + B.invI * jn.rbx * jn.rbx;
  let k12 = -A.invI * jn.rax * jn.ray - B.invI * jn.rbx * jn.rby, det = k11 * k22 - k12 * k12;
  jn.m11 = det > 1e-12 ? k22 / det : 0; jn.m22 = det > 1e-12 ? k11 / det : 0; jn.m12 = det > 1e-12 ? -k12 / det : 0;
  let ex = B.x + jn.rbx - A.x - jn.rax, ey = B.y + jn.rby - A.y - jn.ray;
  jn.err = Math.hypot(ex, ey); jn.bx = (-sp.beta / dt) * ex; jn.by = (-sp.beta / dt) * ey;
  let iw = A.invI + B.invI; jn.mm = iw > 0 ? 1 / iw : 0;
  if (!sp.warm) { jn.Px = jn.Py = jn.Pm = 0; }
  if (!jn.motor) jn.Pm = 0;
  pushPair(A, B, jn.rax, jn.ray, jn.rbx, jn.rby, jn.Px, jn.Py); A.w -= A.invI * jn.Pm; B.w += B.invI * jn.Pm;
}
function solveJoint(jn, dt) {
  let A = jn.A, B = jn.B;
  if (jn.motor) {                        // ★ モータ：相対角速度を speed に近づける（トルクは maxT まで）
    let p0 = jn.Pm, lim = jn.maxT * dt; jn.Pm = clampv(p0 - jn.mm * (B.w - A.w - jn.speed), -lim, lim);
    let d = jn.Pm - p0; A.w -= A.invI * d; B.w += B.invI * d;
  }
  let vx = B.vx - B.w * jn.rby - A.vx + A.w * jn.ray, vy = B.vy + B.w * jn.rbx - A.vy - A.w * jn.rax;
  let ux = jn.bx - vx, uy = jn.by - vy, px = jn.m11 * ux + jn.m12 * uy, py = jn.m12 * ux + jn.m22 * uy;
  jn.Px += px; jn.Py += py; pushPair(A, B, jn.rax, jn.ray, jn.rbx, jn.rby, px, py);
}
function jointError(sp) { let e = 0; for (let jn of sp.links) { let a = toWorld(jn.A, jn.lax, jn.lay), b = toWorld(jn.B, jn.lbx, jn.lby); e = Math.max(e, Math.hypot(a[0] - b[0], a[1] - b[1])); } return e; }
function physStep(sp, dt) {             // ★ シミュレータの 1 ステップ（固定の時間刻み dt）
  let its = sp.items, cs = [];
  for (let b of its) if (isDyn(b)) {      // ① 力を集めて速度を更新
    b.vx += dt * (sp.gx * b.gs + b.fx * b.invMx); b.vy += dt * (sp.gy * b.gs + b.fy * b.invMy); b.w += dt * b.tq * b.invI;
  }
  for (let i = 0; i < its.length; i++) for (let j = i + 1; j < its.length; j++) {   // ② ぶつかりを見つける
    let A = its[i], B = its[j];
    if ((!isDyn(A) && !isDyn(B)) || (A.grp && A.grp === B.grp)) continue;
    let rr = reachOf(A) + reachOf(B); if (Math.abs(A.x - B.x) > rr || Math.abs(A.y - B.y) > rr) continue;
    collidePair(A, B, cs);
  }
  for (let c of cs) prepContact(sp, c, dt);
  for (let c of cs) warmContact(c);
  for (let jn of sp.links) prepJoint(sp, jn, dt);
  for (let k = 0; k < sp.iters; k++) {    // ③ 撃力をくり返し解く（関節 → 接触）
    for (let jn of sp.links) solveJoint(jn, dt);
    for (let c of cs) solveContact(c);
  }
  for (let b of its) if (isDyn(b)) {      // ④ 新しい速度で位置を更新（半陰的オイラー法）。暴れないように上限
    b.vx = safeNum(b.vx, 60); b.vy = safeNum(b.vy, 60); b.w = safeNum(b.w, 120);
    b.x = safeNum(b.x + dt * b.vx, 1000); b.y = safeNum(b.y + dt * b.vy, 1000); b.a = safeNum(b.a + dt * b.w, 1e6);
  }
  let cache = new Map(); sp.hits = [];
  for (let c of cs) { let rv = relVel(c); cache.set(c.key, [c.Pn, c.Pt, Math.abs(-rv[0] * c.ny + rv[1] * c.nx) > sp.slideThresh]); if (c.fresh && c.Pn > 0) sp.hits.push(c); }
  sp.cache = cache; sp.contacts = cs; sp.time += dt;
}
function safeNum(v, lim) { return v !== v ? 0 : v > lim ? lim : v < -lim ? -lim : v; }
// ---- 描く道具
function drawItem(vw, b, col, wt) {
  let c = col || b.col || INK;
  push(); translate(scrX(vw, b.x), scrY(vw, b.y)); rotate(-b.a);
  stroke(...c); strokeWeight(wt || 2); fill(c[0], c[1], c[2], isDyn(b) ? 60 : 30);
  if (b.kind === 0) { circle(0, 0, 2 * b.r * vw.s); line(0, 0, b.r * vw.s, 0); }
  else rect(-b.hw * vw.s, -b.hh * vw.s, 2 * b.hw * vw.s, 2 * b.hh * vw.s);
  pop();
}
function drawContacts(vw, sp, col) {     // 接触点と法線（長さ = 撃力）
  for (let c of sp.contacts) {
    let x = scrX(vw, c.px), y = scrY(vw, c.py), L = clampv(c.Pn * 3, 6, 40);
    stroke(...(col || CORAL)); strokeWeight(2); line(x, y, x + c.nx * L, y - c.ny * L); noStroke(); fill(...(col || CORAL)); circle(x, y, 6);
  }
}
// ---- 音の道具（Web Audio）。全体の音量 MASTER は 0.2 以下
const MASTER = 0.12;                   // ★ 全体の音量（0.2 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.2, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playHit(freq, vol, dur, wave, partial) {   // 1 回の「コン」：すぐ立ち上がって指数的に消える。partial = 上の倍音の比
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime, gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(v, now); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  for (let k of partial ? [1, partial] : [1]) {
    let o = audioCtx.createOscillator(); o.type = wave || 'triangle'; o.frequency.setValueAtTime(clampv(freq * k, 30, 8000), now);
    o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
  }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
