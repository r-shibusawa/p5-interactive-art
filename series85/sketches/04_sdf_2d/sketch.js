// ============================================
// 04 符号つき距離関数 ─ 「この点から形のふちまで、いちばん近くて何 px？」を返す関数（SDF）。外は +、中は −、ふちは 0。
// 距離の値で等高線（しま）を描くと、形のまわりに同じ距離の線がならぶ。マウスの点を中心に、半径 = 距離 の円を描くと、
// その円はちょうど形に「接する」（はみ出さず、すき間もない）。シェーダーも JS も同じ式で計算する
// 1〜4 形（円・四角・線分・三角）/ マウス 距離を測る点 / ← → 大きさ / スペース しま あり ⇔ なし
// ============================================

const FS04 = glslTop() + glslSdf2() + `
  uniform vec2 uRes;
  uniform vec2 uMouse;
  uniform int uShape;
  uniform float uSize;
  uniform float uStripes;
  float shapeDist(vec2 p) {                  // 今の形の距離関数
    if (uShape == 0) return sdDisk(p, 0.55 * uSize);
    if (uShape == 1) return sdRect(p, vec2(0.7, 0.4) * uSize);
    if (uShape == 2) return sdSeg(p, vec2(-0.6, -0.3) * uSize, vec2(0.6, 0.35) * uSize) - 0.12 * uSize;
    return sdTriEq(p, 0.6 * uSize);
  }
  void main() {
    vec2 p = (vUv * uRes - 0.5 * uRes) / uRes.y * 2.4;     // 画面のまん中が 0、縦が −1.2〜1.2
    float d = shapeDist(p);
    vec3 col = d > 0.0 ? vec3(0.25, 0.78, 0.98) : vec3(1.0, 0.64, 0.22);   // 外はシアン、中はアンバー
    col *= 1.0 - exp(-5.0 * abs(d));                       // ふちに近いほど暗く
    col *= 1.0 - uStripes * (0.25 + 0.25 * cos(90.0 * d)); // 距離の等高線（しま）
    col = mix(col, vec3(1.0), 1.0 - smoothstep(0.0, 0.012, abs(d)));        // ふち（d = 0）は白
    vec2 m = (uMouse - 0.5 * uRes) / uRes.y * 2.4;
    float dm = shapeDist(m);
    col = mix(col, vec3(1.0, 1.0, 0.6), 1.0 - smoothstep(0.004, 0.009, abs(length(p - m) - abs(dm))));   // 距離の円
    col = mix(col, vec3(1.0), 1.0 - smoothstep(0.012, 0.02, length(p - m)));
    gl_FragColor = vec4(col, 1.0);
  }
`;
const SHAPE_NAMES = ['円', '四角', '線分（太さ 0.12）', '正三角形'];
const SHAPE_EXPR = ['d = |p| − r', 'q = |p| − b、d = |max(q, 0)| + min(max(qx, qy), 0)', 'h = 線分の上のいちばん近い点の位置（0〜1）、d = |p − a − h·(b − a)| − 太さ', '左右の鏡（|x|）と 120° の折りたたみで、1 つの辺の問題にする'];
let prog = null, shapeNo = 0, sizeK = 1, stripesOn = true;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS04);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function shapeDistJS(x, y, no, k) {    // シェーダーの shapeDist と同じ式
  if (no === 0) return sdDisk(x, y, 0.55 * k);
  if (no === 1) return sdRect(x, y, 0.7 * k, 0.4 * k);
  if (no === 2) return sdSeg(x, y, -0.6 * k, -0.3 * k, 0.6 * k, 0.35 * k) - 0.12 * k;
  return sdTriEq(x, y, 0.6 * k);
}
function probePoint() {                // マウスの点（まだ動かしていなければ、形の右上の点）
  if (mouseX === 0 && mouseY === 0) return [width / 2 + 0.95 * height / 2.4, height / 2 - 0.62 * height / 2.4];
  return [clampv(mouseX, 0, width), clampv(mouseY, 0, height)];
}

function draw() {
  background(...BG);
  let mp = probePoint();
  fullRect(prog, (s) => { s.setUniform('uMouse', [mp[0], height - mp[1]]); s.setUniform('uShape', shapeNo); s.setUniform('uSize', sizeK); s.setUniform('uStripes', stripesOn ? 1 : 0); });
  hudBegin();
  hudTitle('符号つき距離関数：ふちまでの距離で形を表す', '1〜4 形（円・四角・線分・三角）　マウス 距離を測る点　← → 大きさ　スペース しま あり ⇔ なし');
  let u = height / 2.4, px = (mp[0] - width / 2) / u, py = (height / 2 - mp[1]) / u, d = shapeDistJS(px, py, shapeNo, sizeK);
  hudPanel(20, height - 190, 520, 160);
  hudNote('形：' + SHAPE_NAMES[shapeNo] + '　（大きさ × ' + fmtN(sizeK, 2) + '）', 36, height - 160, INK, 16);
  hudNote(SHAPE_EXPR[shapeNo], 36, height - 134, CYAN, 13);
  hudNote('マウスの点 p = (' + fmtN(px, 2) + ', ' + fmtN(py, 2) + ')　d(p) = ' + fmtN(d, 3) + (d > 0 ? '（外）' : d < 0 ? '（中）' : '（ふち）'), 36, height - 104, d > 0 ? CYAN : AMB, 15);
  hudNote('黄色い円の半径 = |d(p)| → 円は形にちょうど接する', 36, height - 78, INK, 13);
  hudNote('しま 1 本 = 距離 ' + fmtN((2 * Math.PI) / 90, 3) + '　シアン = 外（+）、アンバー = 中（−）、白 = ふち（0）', 36, height - 54, DIMC, 13);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '4') shapeNo = +key - 1;
  if (key === RIGHT_ARROW) sizeK = Math.min(1.6, sizeK + 0.1);
  if (key === LEFT_ARROW) sizeK = Math.max(0.4, sizeK - 0.1);
  if (key === ' ') stripesOn = !stripesOn;
  return false;
}

// やってみよう
// 1. マウスを形のまわりで動かして、黄色い円がいつも形に接することを確かめよう。中に入ると d はどうなる？
// 2. 四角の角の外側では、しまが丸くなる。なぜ？（いちばん近いのは「角の点」だから）
// 3. shapeDist の中に、自分の形（例：sdDisk を 2 つ）を足してみよう。min(a, b) で 2 つの形の和になる（05 で続き）
// 4. cos(90.0 * d) の 90.0 を変えると、しまの間隔が変わる

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  rngPush(404); let okC = true, okR = true, okS = true, okT = true, nIn = 0, nOut = 0;
  for (let i = 0; i < 300; i++) {
    let x = rndRange(-1.5, 1.5), y = rndRange(-1.5, 1.5), r = 0.55, L = Math.hypot(x, y);
    // 円：いちばん近いふちの点は p を半径 r にのばした点。距離 |p − その点|、中なら −
    let cd = Math.hypot(x - (r * x) / L, y - (r * y) / L) * (L < r ? -1 : 1);
    if (!near(sdDisk(x, y, r), cd, 1e-12)) okC = false;
    // 四角：外なら「四角に押しこんだ点」までの距離、中なら近いほうの辺までの距離に −
    let bx = 0.7, by = 0.4, inside = Math.abs(x) < bx && Math.abs(y) < by;
    let rd = inside ? -Math.min(bx - Math.abs(x), by - Math.abs(y)) : Math.hypot(x - clampv(x, -bx, bx), y - clampv(y, -by, by));
    if (!near(sdRect(x, y, bx, by), rd, 1e-12)) okR = false;
    if (inside) nIn++; else nOut++;
    // 線分：線分の上の 4001 点との距離の最小（総当たり）
    let bf = Infinity; for (let k = 0; k <= 4000; k++) { let t = k / 4000; bf = Math.min(bf, Math.hypot(x - (-0.6 + 1.2 * t), y - (-0.3 + 0.65 * t))); }
    let sd = sdSeg(x, y, -0.6, -0.3, 0.6, 0.35); if (!(sd <= bf + 1e-12 && bf - sd < 2e-4)) okS = false;
    // 正三角形：3 本の辺までの距離の最小、中（3 本の辺の内側）なら −
    let tr = 0.6, h = tr * Math.sqrt(3), V = [[-tr, -h / 3], [tr, -h / 3], [0, (2 * h) / 3]], m = Infinity, inT = true;
    for (let k = 0; k < 3; k++) { let A = V[k], B = V[(k + 1) % 3]; m = Math.min(m, sdSeg(x, y, A[0], A[1], B[0], B[1])); if ((B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0]) < 0) inT = false; }
    if (!near(sdTriEq(x, y, tr), inT ? -m : m, 1e-9)) okT = false;
  }
  rngPop();
  check('円：sdDisk = いちばん近いふちの点までの距離（中は −）、300 点で 1e-12', okC);
  check('四角：sdRect = 四角に押しこんだ点までの距離（中は近い辺まで −）、300 点（中と外の両方）で 1e-12', okR && nIn > 10 && nOut > 10);
  check('線分：sdSeg = 線分の上の 4001 点との距離の最小（総当たり）と 2e-4 以内、しかも小さすぎない', okS);
  check('正三角形：sdTriEq = 3 本の辺までの距離の最小（中は −）と 1e-9', okT);
  check('4 つの形はどれも 1-リプシッツ：2000 組で |d(p) − d(q)| ≤ |p − q|', [0, 1, 2, 3].every((no) => lipschitzOk((x, y) => shapeDistJS(x, y, no, 1), 2000, 1.5, 40 + no)));
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS04));
  reportSelfTest();
}

// ==================================================
// ここから下は「シェーダーの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜のスクリーン：濃い紺の地に明るい文字、アクセントは電気のシアンと温かいアンバー）
const BG = [9, 13, 32];                  // 背景（濃い紺）
const INK = [232, 238, 250];             // 文字（白に近い）
const CYAN = [64, 222, 255], AMB = [255, 178, 64], GRN = [110, 226, 160], CORAL = [255, 112, 112], LILAC = [184, 154, 255];
const DIMC = [150, 162, 196], PANEL = [12, 18, 42], LINEC = [60, 76, 124];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
// GLSL と同じ名前・同じ定義の関数（JS で同じ式を計算して、シェーダーの答えを確かめるため）
function fract1(x) { return x - Math.floor(x); }                     // GLSL の fract
function modGL(x, y) { return x - y * Math.floor(x / y); }            // GLSL の mod（負の数でも 0〜y）
function mixv(a, b, t) { return a + (b - a) * t; }                    // GLSL の mix
function stepFn(e, x) { return x < e ? 0 : 1; }                       // GLSL の step
function smoothStep(e0, e1, x) { let t = clampv((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }   // GLSL の smoothstep
// ---- 画面の上の文字（HUD）は 2D の別の画用紙 hudG に描いて、最後にシェーダーの絵の上に重ねる
let hudG = null;
function hudBegin() {
  if (!hudG || hudG.width !== width || hudG.height !== height) { hudG = createGraphics(width, height); hudG.pixelDensity(1); }
  hudG.clear(); hudG.textWrap(CHAR);
}
function hudEnd() {                     // 自己テストの行とエラーを描いて、画面に重ねる
  drawGlError(); drawSelfTest();
  resetShader(); push(); noStroke(); image(hudG, -width / 2, -height / 2, width, height); pop();
}
function hudPanel(x, y, w, h, a) { hudG.stroke(...LINEC); hudG.strokeWeight(1); hudG.fill(PANEL[0], PANEL[1], PANEL[2], a === undefined ? 215 : a); hudG.rect(x, y, w, h, 8); }
function hudTitle(t, sub, w) {          // 左上の見出しと操作の説明（うす暗い板の上に）
  w = w || Math.min(width - 40, 760);
  hudG.textSize(14); let lines = Math.max(1, Math.ceil(hudG.textWidth(sub) / (w - 40)));
  hudPanel(20, 14, w, 60 + lines * 19, 200);
  hudG.noStroke(); hudG.fill(...INK); hudG.textSize(21); hudG.textAlign(LEFT, BASELINE); hudG.text(t, 34, 42);
  hudG.fill(...DIMC); hudG.textSize(14); hudG.textLeading(19); hudG.text(sub, 34, 52, w - 28);
}
function hudNote(s, x, y, col, sz) { hudG.noStroke(); hudG.fill(...(col || DIMC)); hudG.textSize(sz || 13); hudG.textAlign(LEFT, BASELINE); hudG.text(s, x, y); }
// ---- シェーダーの道具。頂点シェーダーは全部のスケッチで同じ：画面いっぱいの四角形を描くだけ
// vUv = 画面の位置（左下 0,0 〜 右上 1,1）、vTex = テクスチャ（画像）を読むときの位置（上下が逆）
function vertSrc() {
  return `
  precision highp float;
  attribute vec3 aPosition;
  attribute vec2 aTexCoord;
  uniform mat4 uModelViewMatrix;
  uniform mat4 uProjectionMatrix;
  varying vec2 vUv;
  varying vec2 vTex;
  void main() {
    vUv = vec2(aTexCoord.x, 1.0 - aTexCoord.y);
    vTex = aTexCoord;
    gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
  }`;
}
function glslTop() { return `
  precision highp float;
  varying vec2 vUv;
  varying vec2 vTex;
`; }
let glErr = '';
function makeShaderSafe(fsrc, setU) {   // 作って、小さな画用紙に 1 回描いてみる（失敗したら null とエラー文）
  let s = null;
  try {
    s = createShader(vertSrc(), fsrc);
    let px = gpuReadback(s, 8, 6, setU);
    let lit = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 0) lit++;
    s.probeOk = lit === 48;              // 8 × 6 の全部の画素が描かれた
    return s;
  } catch (e) {
    try { resetShader(); } catch (e2) { }
    glErr = String(e && e.message ? e.message : e).slice(0, 400);
    console.error('シェーダーのエラー: ' + glErr);
    return null;
  }
}
function gpuReadback(s, w, h, setU) {   // シェーダーを w × h の画用紙に描いて、画素（RGBA、上の行から）を読み戻す
  let f = createFramebuffer({ width: w, height: h, density: 1 });
  f.begin();
  try { clear(); shader(s); s.setUniform('uRes', [w, h]); if (setU) setU(s); noStroke(); rect(-w / 2, -h / 2, w, h); }
  finally { resetShader(); f.end(); }
  f.loadPixels(); let px = Array.from(f.pixels); f.remove();
  return px;
}
function fullRect(s, setU) {           // 画面いっぱいの四角形をシェーダーで塗る（画素ごとに main が 1 回ずつ動く）
  if (!s) return;
  shader(s); s.setUniform('uRes', [width, height]); if (setU) setU(s);
  noStroke(); rect(-width / 2, -height / 2, width, height); resetShader();
}
function mouseGL() { return [clampv(mouseX, 0, width), height - clampv(mouseY, 0, height)]; }   // シェーダーの向き（下が 0）のマウス
function shaderCheck(s, src) { return !!s && s.probeOk === true && src.indexOf('void main') >= 0; }
function drawGlError() {
  if (!glErr) return;
  hudPanel(width / 2 - 360, height / 2 - 90, 720, 180, 240);
  hudG.noStroke(); hudG.fill(...CORAL); hudG.textSize(20); hudG.textAlign(LEFT, BASELINE);
  hudG.text('シェーダーのコンパイルに失敗しました', width / 2 - 336, height / 2 - 52);
  hudG.fill(...INK); hudG.textSize(13); hudG.textLeading(18); hudG.text(glErr + '\n→ GLSL の文字列（` ` の中）の書きまちがいを確かめよう', width / 2 - 336, height / 2 - 36, 672, 120);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵）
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
let rngSaved = [];                     // 自己テストで乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 2D の距離関数（符号つき：外 +、中 −、ふち 0）。同じ式の GLSL 版が glslSdf2()
function sdDisk(x, y, r) { return Math.hypot(x, y) - r; }                                    // 円
function sdRect(x, y, bx, by) {                                                               // 四角（半分の幅 bx、半分の高さ by）
  let qx = Math.abs(x) - bx, qy = Math.abs(y) - by;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
}
function sdSeg(x, y, ax, ay, bx, by) {                                                        // 線分 a〜b（太さ 0）
  let pax = x - ax, pay = y - ay, bax = bx - ax, bay = by - ay;
  let h = clampv((pax * bax + pay * bay) / (bax * bax + bay * bay + 1e-12), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}
function sdTriEq(x, y, r) {                                                                   // 正三角形（上向き、半分の辺 r）
  const k = Math.sqrt(3);
  x = Math.abs(x) - r; y = y + r / k;
  if (x + k * y > 0) { let nx = (x - k * y) / 2, ny = (-k * x - y) / 2; x = nx; y = ny; }
  x -= clampv(x, -2 * r, 0);
  return -Math.hypot(x, y) * Math.sign(y);
}
function softMin(a, b, k) {            // なめらかな min：差が k より小さいところだけ、角を丸めて少し下げる（いちばん下げても k/4）
  if (k <= 1e-6) return Math.min(a, b);
  let h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
function opSub(a, b) { return Math.max(-a, b); }                                              // b から a を引く
function repeatCoord(x, c) { return x - c * Math.floor(x / c + 0.5); }                        // 間隔 c でくり返す（−c/2〜c/2 に戻す）
function rot2(x, y, a) { let c = Math.cos(a), s = Math.sin(a); return [c * x - s * y, s * x + c * y]; }
function foldPolar(x, y, n) {          // n 回の回転対称 + 鏡：角度を 0〜π/n にたたむ
  let sec = (2 * Math.PI) / n, a = Math.atan2(y, x);
  a = modGL(a + sec * 0.5, sec) - sec * 0.5; a = Math.abs(a);
  let r = Math.hypot(x, y); return [r * Math.cos(a), r * Math.sin(a)];
}
function glslSdf2() { return `
  float sdDisk(vec2 p, float r) { return length(p) - r; }
  float sdRect(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  }
  float sdSeg(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / (dot(ba, ba) + 1e-12), 0.0, 1.0);
    return length(pa - ba * h);
  }
  float sdTriEq(vec2 p, float r) {
    float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }
  float softMin(float a, float b, float k) {
    if (k <= 1e-6) return min(a, b);
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
  }
  float opSub(float a, float b) { return max(-a, b); }
  vec2 repeatCoord(vec2 p, vec2 c) { return p - c * floor(p / c + 0.5); }
  vec2 rot2(vec2 p, float a) { float c = cos(a); float s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
  vec2 foldPolar(vec2 p, float n) {
    float sec = 6.2831853 / n;
    float a = atan(p.y, p.x);
    a = mod(a + sec * 0.5, sec) - sec * 0.5;
    a = abs(a);
    return length(p) * vec2(cos(a), sin(a));
  }
`; }
// ---- 距離関数の性質「1-リプシッツ」：2 点の距離の値の差は、2 点の間の長さを超えない |d(p) − d(q)| ≤ |p − q|
function lipschitzOk(fn, nPairs, spread, seedv) {   // 種つきの乱数で nPairs 組（近い組と遠い組をまぜる）
  rngPush(seedv || 12345); let ok = true, worst = 0;
  for (let i = 0; i < nPairs; i++) {
    let px = rndRange(-spread, spread), py = rndRange(-spread, spread), r = i % 2 ? rndRange(0, 0.05) : rndRange(0, spread), a = rndRange(0, 2 * Math.PI);
    let qx = px + r * Math.cos(a), qy = py + r * Math.sin(a);
    let lhs = Math.abs(fn(px, py) - fn(qx, qy)), rhs = Math.hypot(px - qx, py - qy);
    if (!(lhs <= rhs + 1e-9)) ok = false; worst = Math.max(worst, lhs - rhs);
  }
  rngPop(); return ok;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) {
  x = x === undefined ? width - 200 : x; y = y === undefined ? height - 16 : y;
  hudPanel(x - 10, y - 22, 190, 32, 210);
  hudG.noStroke(); hudG.fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); hudG.textSize(14); hudG.textAlign(LEFT, BASELINE); hudG.text(selfTestLine(), x, y);
}
