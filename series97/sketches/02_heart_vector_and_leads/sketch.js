// ============================================
// 02 心臓ベクトルと誘導 ─ 心臓の電気を、正面から見た 1 本の矢印（心臓ベクトル）で表す。
// 右手 RA・左手 LA・左足 LL を正三角形の頂点に置き（アイントホーフェンの三角形）、矢印を 3 つの辺の向きへ射影したものが
// I・II・III 誘導の波形になる。誘導は 2 つの電極の電位の差なので、どの瞬間も I + III = II（アイントホーフェンの法則）。
// 心電図はここで合成した模型（P・Q・R・S・T の山の和）。本物の記録ではない
// ドラッグ 矢印の向き（電気軸）を変える　← → 5° ずつ回す　A 手足の誘導 aVR・aVL・aVF に切りかえ　スペース 止める　0 もとに戻す　S 画像を保存
// ============================================

const SLOW2 = 0.22;                      // ★ 時間の進む速さ（1 = 本物と同じ速さ）
const MVPX2 = 150;                       // ★ 矢印の長さ：1 mV を何ピクセルで描くか
const T0_2 = -0.30, T1_2 = 0.50;         // 1 拍のうち、見せる時間の範囲 [s]（R の頂点が 0）
let turn2 = 0, tNow2 = T0_2, paused2 = false, showAug2 = false, drag2 = false;
const TRI2 = { cx: 330, cy: 425, r: 205 };   // 三角形の中心と、中心から頂点までの長さ

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  monitorBg();
  hudTitle('心臓ベクトルと誘導：1 本の矢印を、3 つの向きから見る', 'ドラッグ 矢印の向き（電気軸）　← → 5° ずつ回す　A 手足の誘導 aVR・aVL・aVF　スペース 止める／動かす　0 もとに戻す　S 画像を保存');
  if (!paused2) { tNow2 += SLOW2 * Math.min(deltaTime, 50) / 1000; if (tNow2 > T1_2) tNow2 = T0_2; }
  if (drag2) turn2 = Math.round(Math.atan2(mouseY - TRI2.cy, mouseX - TRI2.cx) * 180 / Math.PI - ECG_WAVES[2].ax);
  turn2 = ((turn2 + 180) % 360 + 360) % 360 - 180;
  let hv = heartVec(tNow2, ECG_WAVES, turn2), ld = leadsOf(hv[0], hv[1]);
  drawTriangle2(hv, ld);
  drawStrips2(ld);
  // ---- 数値
  let ax = meanQrsAxis(turn2), y0 = 730;
  note('今の値 [mV]　I = ' + fmtN(ld[0], 3) + '　III = ' + fmtN(ld[2], 3) + '　→　I + III = ' + fmtN(ld[0] + ld[2], 3) + '　　II = ' + fmtN(ld[1], 3), 700, y0, INK, 15);
  note('aVR + aVL + aVF = ' + fmtN(ld[3] + ld[4] + ld[5], 3) + ' mV（いつも 0）', 700, y0 + 24, DIMC, 14);
  note('電気軸（QRS の矢印を平均した向き）= ' + fmtN(ax, 0) + '°　　I と aVF から求めた向き = ' + fmtN(axisFromLeads(turn2), 0) + '°', 60, y0, INK, 15);
  note('右向きが 0°、下向きが +90°。教科書では −30°〜+90° あたりが「ふつうの範囲」の目安とされる', 60, y0 + 24, DIMC, 13);
  toyNote(); drawSelfTest();
}

function drawTriangle2(hv, ld) {
  let c = TRI2, v = LIMB_DIR.map((u) => [c.cx + u[0] * c.r, c.cy + u[1] * c.r]);   // RA, LA, LL の位置
  let names = ['RA（右手）', 'LA（左手）', 'LL（左足）'];
  stroke(...LINEC); strokeWeight(2); noFill(); triangle(v[0][0], v[0][1], v[1][0], v[1][1], v[2][0], v[2][1]);
  noteC(names[0], v[0][0], v[0][1] - 12, INK, 14); noteC(names[1], v[1][0], v[1][1] - 12, INK, 14); noteC(names[2], v[2][0], v[2][1] + 24, INK, 14);
  // 1 拍のあいだに矢印の先がたどる道（うすい線）
  let pts = [];
  for (let t = T0_2; t <= T1_2; t += 0.002) { let h = heartVec(t, ECG_WAVES, turn2); pts.push([c.cx + h[0] * MVPX2, c.cy + h[1] * MVPX2]); }
  stroke(...LINEC); strokeWeight(1.5); polyline(pts);
  // 3 つの辺への射影（辺のまん中から、辺にそって）
  let sides = [[0, 1, REDC, 'I'], [0, 2, CYANC, 'II'], [1, 2, AMBC, 'III']];
  for (let k = 0; k < 3; k++) {
    let [a, b, col, nm] = sides[k], mx = (v[a][0] + v[b][0]) / 2, my = (v[a][1] + v[b][1]) / 2;
    let ux = (v[b][0] - v[a][0]) / (c.r * Math.sqrt(3)), uy = (v[b][1] - v[a][1]) / (c.r * Math.sqrt(3));   // 辺の向き（長さ 1）
    let ox = k === 0 ? 0 : (k === 1 ? -1 : 1) * 16, oy = k === 0 ? -16 : 10;      // 辺の少し外側に描く
    stroke(...col); strokeWeight(5); line(mx + ox, my + oy, mx + ox + ux * ld[k] * MVPX2, my + oy + uy * ld[k] * MVPX2);
    noStroke(); fill(...col); circle(mx + ox, my + oy, 7);
    note(nm + ' 誘導', mx + ox * 3.2 - (k === 1 ? 62 : 0) + (k === 0 ? -30 : 0), my + oy * 2.4 + (k === 0 ? -6 : 14), col, 15);
    // 矢印の先から辺へおろした線（射影）
    stroke(col[0], col[1], col[2], 90); strokeWeight(1);
    line(c.cx + hv[0] * MVPX2, c.cy + hv[1] * MVPX2, mx + ox + ux * ld[k] * MVPX2, my + oy + uy * ld[k] * MVPX2);
  }
  // 心臓ベクトル
  stroke(...INK); strokeWeight(4); arrowLine(c.cx, c.cy, c.cx + hv[0] * MVPX2, c.cy + hv[1] * MVPX2, 14);
  noStroke(); fill(...INK); circle(c.cx, c.cy, 8);
  // 電気軸の向き（点線の代わりに短い印）
  let ax = meanQrsAxis(turn2) * Math.PI / 180;
  stroke(...GRNC); strokeWeight(2); line(c.cx + Math.cos(ax) * 178, c.cy + Math.sin(ax) * 178, c.cx + Math.cos(ax) * 194, c.cy + Math.sin(ax) * 194);
  note('電気軸', c.cx + Math.cos(ax) * 214 - 20, c.cy + Math.sin(ax) * 214 + 5, GRNC, 13);
  note('心臓ベクトル（白い矢印）と、1 拍でその先がたどる道。P → QRS → T の順に、3 つの輪を描く', 60, 122, DIMC, 13);
}

function drawStrips2(ld) {
  let idx = showAug2 ? [3, 4, 5] : [0, 1, 2], cols = [REDC, CYANC, AMBC];
  for (let k = 0; k < 3; k++) {
    let g = { x: 700, y: 150 + k * 185, w: 520, h: 140, x0: T0_2, x1: T1_2, y0: -1.3, y1: 1.3 };
    plotAxes(g, k === 2 ? '時間 [s]（R の頂点 = 0）' : '', LEAD_NAMES[idx[k]] + ' 誘導 [mV]', [-0.2, 0, 0.2, 0.4], [-1, 0, 1]);
    drawFn(g, (t) => ecgBeat(t, idx[k], ECG_WAVES, turn2), cols[k], 2, 520);
    let xv = gX(g, tNow2), yv = gY(g, ld[idx[k]]);
    stroke(...DIMC); strokeWeight(1); line(xv, g.y, xv, g.y + g.h);
    noStroke(); fill(...cols[k]); circle(xv, yv, 9);
  }
  note(showAug2 ? '手足の誘導：1 つの電極と、残り 2 つの平均との差' : '標準の 3 つの誘導：I = LA − RA、II = LL − RA、III = LL − LA', 700, 118, DIMC, 13);
}

// QRS の矢印（Q・R・S）を時間で平均した向き [度]。山の面積は a·h なので、a·h の重みでベクトルを足す
function meanQrsAxis(turnDeg) {
  let sx = 0, sy = 0;
  for (let w of ECG_WAVES) if ('QRS'.indexOf(w.name) >= 0) { let th = (w.ax + turnDeg) * Math.PI / 180; sx += w.a * w.h * Math.cos(th); sy += w.a * w.h * Math.sin(th); }
  return Math.atan2(sy, sx) * 180 / Math.PI;
}
// 波形から求める：I 誘導と aVF 誘導の QRS の面積（上を正、下を負）から。aVF の誘導ベクトルは長さが √3/2 なので、2/√3 倍してから使う
function axisFromLeads(turnDeg) {
  let s1 = 0, sf = 0;
  for (let i = -60; i <= 60; i++) { let h = heartVec(i / 1000, ECG_WAVES, turnDeg), ld = leadsOf(h[0], h[1]); s1 += ld[0]; sf += ld[5]; }
  return Math.atan2(sf * 2 / Math.sqrt(3), s1) * 180 / Math.PI;
}

function mousePressed() { if (Math.hypot(mouseX - TRI2.cx, mouseY - TRI2.cy) < TRI2.r * 1.1) drag2 = true; }
function mouseReleased() { drag2 = false; }
function keyPressed() {
  if (key === LEFT_ARROW) turn2 -= 5;
  if (key === RIGHT_ARROW) turn2 += 5;
  if (key === 'a' || key === 'A') showAug2 = !showAug2;
  if (key === ' ') paused2 = !paused2;
  if (key === '0') turn2 = 0;
  if (key === 's' || key === 'S') saveCanvas('heart_vector_and_leads', 'png');
  return false;
}

// やってみよう
// 1. 矢印をドラッグして真下（+90°）に向けよう。I 誘導の R 波はどうなる？ なぜ？
// 2. II 誘導の R 波がいちばん高くなるのは、電気軸が何度のとき？ III 誘導では？
// 3. A で aVR を見よう。ふつうの電気軸のとき、aVR はなぜ下向きの波になる？
// 4. ★ ECG_WAVES（道具の中）の T の向き ax を 45 から −135 にすると、どの誘導の T 波が逆さになる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(2); let e1 = 0, e2 = 0, big = 0;
  for (let k = 0; k < 1000; k++) {
    let h = heartVec(-0.25 + 0.7 * rnd(), ECG_WAVES, 360 * rnd() - 180), ld = leadsOf(h[0], h[1]);
    e1 = Math.max(e1, Math.abs(ld[0] + ld[2] - ld[1])); e2 = Math.max(e2, Math.abs(ld[3] + ld[4] + ld[5])); big = Math.max(big, Math.abs(ld[1]));
  }
  rngPop();
  check('アイントホーフェンの法則 I + III = II（1000 個の時刻と向きで、ずれ < 1e-12 mV）', e1 < 1e-12 && big > 0.3);
  check('aVR + aVL + aVF = 0（同じ 1000 個で、ずれ < 1e-12 mV）', e2 < 1e-12);
  let u60 = leadsOf(Math.cos(Math.PI / 3), Math.sin(Math.PI / 3)), u90 = leadsOf(0, 1), u0 = leadsOf(1, 0);
  check('長さ 1 の矢印：0° のとき I = 1、60° のとき II = 1、90° のとき I = 0', near(u0[0], 1, 1e-12) && near(u60[1], 1, 1e-12) && near(u90[0], 0, 1e-12));
  check('aVF の誘導ベクトルは下向きで長さ √3/2（下向きの矢印で aVF = 0.866…、右向きで 0）', near(u90[5], Math.sqrt(3) / 2, 1e-12) && near(u0[5], 0, 1e-12));
  let okAx = true;
  for (let tn of [-90, -20, 0, 45, 100]) { let d = axisFromLeads(tn) - meanQrsAxis(tn); d = ((d + 180) % 360 + 360) % 360 - 180; if (!(Math.abs(d) < 0.05)) okAx = false; }
  check('I と aVF の波形から求めた電気軸 = 矢印を平均した向き（5 通りの向きで、差 < 0.05°）', okAx);
  let a = heartVec(0.003, ECG_WAVES, 30), b = heartVec(0.003, ECG_WAVES, 210), la = leadsOf(a[0], a[1]), lb = leadsOf(b[0], b[1]);
  check('矢印を 180° 回すと、6 つの誘導がすべて逆さになる', la.every((v, i) => near(v, -lb[i], 1e-12)) && Math.abs(la[1]) > 0.3);
  let pk = 0, tp = 0; for (let i = -300; i <= 500; i++) { let v = ecgBeat(i / 1000, 1); if (v > pk) { pk = v; tp = i; } }
  check('II 誘導の R 波：頂点は t = 0、高さは 0.9〜1.3 mV（実際の心電図と同じくらいの大きさ）', tp === 0 && pk > 0.9 && pk < 1.3);
  reportSelfTest();
}

// ==================================================
// ここから下は「心臓と循環の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（心電図モニタの画面：濃い紺の地、赤 = 心臓・拍、水色 = 測った値、緑 = 波形）
const BGC = [9, 14, 26];                 // 背景（濃い紺）
const INK = [232, 236, 242];             // 文字（オフホワイト）
const REDC = [255, 98, 98], CYANC = [120, 220, 240], GRNC = [112, 232, 152], AMBC = [255, 198, 92], VIOC = [186, 160, 255];
const OKC = [112, 232, 152], BADC = [255, 98, 98];
const DIMC = [132, 148, 170], PANEL = [15, 23, 40], LINEC = [44, 60, 88], FAINT = [26, 38, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function monitorBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 心電図を合成する道具（心臓ベクトルの模型）
// 心臓の電気を、正面から見た平面の 1 本の矢印 H(t) で表す。H は P・Q・R・S・T の「なめらかな山」の和。
// 山 = 0.5·(1 + cos(π·(t − c)/h))（|t − c| < h のときだけ。c = 山の中心の時刻、h = 半分の幅）
// 時刻 t は R 波の頂点を 0 とする秒。a = 大きさ [mV]、ax = 向き [度]（右向きが 0°、下向きが +90°）
const ECG_WAVES = [
  { name: 'P', c: -0.160, h: 0.045, a: 0.15, ax: 50 },
  { name: 'Q', c: -0.030, h: 0.014, a: 0.12, ax: -130 },
  { name: 'R', c: 0.000, h: 0.022, a: 1.10, ax: 60 },
  { name: 'S', c: 0.030, h: 0.016, a: 0.25, ax: -110 },
  { name: 'T', c: 0.260, h: 0.090, a: 0.32, ax: 45 },
];
const LEAD_NAMES = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];
function hannBump(t, c, h) { let d = (t - c) / h; return d <= -1 || d >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * d)); }
function heartVec(t, wv, turnDeg) {    // 時刻 t の心臓ベクトル [mV]。turnDeg で全体を回す（電気軸を変える）
  let hx = 0, hy = 0;
  for (let w of wv || ECG_WAVES) {
    let b = hannBump(t, w.c, w.h); if (b === 0) continue;
    let th = (w.ax + (turnDeg || 0)) * Math.PI / 180;
    hx += w.a * b * Math.cos(th); hy += w.a * b * Math.sin(th);
  }
  return [hx, hy];
}
// アイントホーフェンの三角形：右手 RA・左手 LA・左足 LL を正三角形の頂点に置く。
// 電極の電位は「心臓ベクトル · 電極の方向」に比例。誘導は電位の差なので、I + III = II は作り方から必ず成り立つ
const LIMB_K = 1 / Math.sqrt(3);         // 誘導ベクトルの長さを 1 にする係数
const LIMB_DIR = [[-Math.sqrt(3) / 2, -0.5], [Math.sqrt(3) / 2, -0.5], [0, 1]];   // RA, LA, LL の方向（y は下向きが正）
function limbPot(hx, hy) { return LIMB_DIR.map((u) => LIMB_K * (hx * u[0] + hy * u[1])); }   // [ΦRA, ΦLA, ΦLL]
function leadsOf(hx, hy) {             // → [I, II, III, aVR, aVL, aVF]（mV）
  let [ra, la, ll] = limbPot(hx, hy);
  return [la - ra, ll - ra, ll - la, ra - (la + ll) / 2, la - (ra + ll) / 2, ll - (ra + la) / 2];
}
function ecgBeat(t, li, wv, turnDeg) { let h = heartVec(t, wv, turnDeg); return leadsOf(h[0], h[1])[li === undefined ? 1 : li]; }   // 1 拍ぶん（t は R からの秒）
function ecgRecord(beatList, fs, dur, li, turnDeg) {   // 拍のリスト [{ t: R の時刻, wv: 波の組（省略可） }] → 長さ dur 秒の記録（mV、fs Hz）
  let n = Math.round(dur * fs), out = new Float64Array(n);
  for (let b of beatList) {
    let i0 = Math.max(0, Math.ceil((b.t - 0.45) * fs)), i1 = Math.min(n - 1, Math.floor((b.t + 0.75) * fs));
    for (let i = i0; i <= i1; i++) out[i] += ecgBeat(i / fs - b.t, li, b.wv, turnDeg);
  }
  return out;
}
function wavesWith(changes) {          // もとの波の組を写して、一部だけ変える：wavesWith({ P: { a: 0 }, T: { c: 0.3 } })
  return ECG_WAVES.map((w) => Object.assign({}, w, changes[w.name] || {}));
}
function beatTimes(rr, t0) { let out = [], t = t0 || 0; for (let v of rr) { out.push(t); t += v; } return out; }   // RR 間隔の列 → R の時刻の列
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
