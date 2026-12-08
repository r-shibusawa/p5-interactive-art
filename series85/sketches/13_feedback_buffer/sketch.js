// ============================================
// 13 前の画面を使う ─ シェーダーは「今のフレーム」しか知らない。そこで、描いた絵をフレームバッファ（見えない画用紙）に
// とっておき、次のフレームでテクスチャとして読む。読む位置を少し回転・拡大し、色を少し回し、少し暗くしてから、新しい形を描き込む。
// 画用紙を 2 枚交互に使う（ピンポン）。これをくり返すと、形が渦を巻いて流れる模様になる
// ドラッグ 描き込む（はなすと自動の筆）/ ↑↓ 拡大 / ← → 回転 / 1〜3 色の回り方 / スペース 自動の筆 止める ⇔ 動かす / C 消す / S 保存
// ============================================

const FS13 = glslTop() + glslSdf2() + `
  uniform vec2 uRes;
  uniform sampler2D uPrev;   // 前のフレーム
  uniform float uRot;
  uniform float uZoom;
  uniform float uDecay;
  uniform float uHue;
  uniform vec2 uBrush;       // 筆の位置（0〜1、上が 0）
  uniform float uBrushR;
  uniform vec3 uBrushCol;
  vec3 hueTurn(vec3 c, float a) {            // 色を灰色の軸のまわりに a だけ回す（明るさの合計は変わらない）
    vec3 k = vec3(0.57735027);
    return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a));
  }
  void main() {
    vec2 asp = vec2(uRes.x / uRes.y, 1.0);
    vec2 q = rot2((vTex - 0.5) * asp, uRot) / uZoom;        // 読む位置：中心のまわりに回して、縮める（→ 絵は広がる）
    vec2 src = q / asp + 0.5;
    vec3 c = texture2D(uPrev, src).rgb;
    if (src.x < 0.0 || src.x > 1.0 || src.y < 0.0 || src.y > 1.0) c = vec3(0.0);
    c = hueTurn(c, uHue);
    c = max(c * uDecay - 0.5 / 255.0, 0.0);                  // 少し暗く（引き算もして、必ず 0 まで消える）
    float b1 = abs(length((vTex - uBrush) * asp) - uBrushR) - 0.004;          // 筆：輪（円の距離関数の絶対値）
    float b2 = abs(length((vTex - (1.0 - uBrush)) * asp) - uBrushR) - 0.004;  // 中心について反対側にもう 1 つ
    c = mix(c, uBrushCol, 1.0 - smoothstep(-0.003, 0.003, min(b1, b2)));
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }
`;
const ZOOMS = [0.98, 0.99, 1.0, 1.006, 1.012, 1.02, 1.035];   // ★ 1 フレームの拡大率
const ROTS = [-3, -1.5, -0.6, 0, 0.6, 1.5, 3];                  // ★ 1 フレームの回転（度）
const HUES = [0.015, 0, 0.05];                                  // ★ 1 フレームに色を回す量（ラジアン）
const DECAY = 0.985;                                            // ★ 1 フレームで残す明るさの割合
let prog = null, fbs = [], cur = 0, zoomIdx = 4, rotIdx = 4, hueIdx = 0, autoOn = true, tNow = 0, wantSave = false, wantClear = true;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS13, (s) => { s.setUniform('uZoom', 1); s.setUniform('uDecay', DECAY); });
  makeBuffers();
  selfTest();
}
function makeBuffers() { for (let f of fbs) f.remove(); fbs = [0, 1].map(() => createFramebuffer({ width: width, height: height, density: 1, depth: false })); wantClear = true; }
function windowResized() { resizeCanvas(windowWidth, windowHeight); makeBuffers(); }
function brushNow() {                  // 筆の位置（0〜1）。ドラッグ中はマウス、そうでなければ自動の筆
  if (mouseIsPressed) return [clampv(mouseX / width, 0, 1), clampv(mouseY / height, 0, 1)];
  if (!autoOn) return [-1, -1];
  return [0.5 + 0.3 * Math.sin(tNow * 1.3), 0.5 + 0.28 * Math.sin(tNow * 1.9 + 1)];
}

function draw() {
  background(...BG);
  tNow += deltaTime / 1000;
  if (prog) {
    if (wantClear) { for (let f of fbs) { f.begin(); clear(); background(0); f.end(); } wantClear = false; }
    let src = fbs[cur], dst = fbs[1 - cur], b = brushNow(), ph = tNow * 0.7;
    dst.begin(); clear(); shader(prog);
    prog.setUniform('uRes', [width, height]); prog.setUniform('uPrev', src); prog.setUniform('uRot', (ROTS[rotIdx] * Math.PI) / 180); prog.setUniform('uZoom', ZOOMS[zoomIdx]);
    prog.setUniform('uDecay', DECAY); prog.setUniform('uHue', HUES[hueIdx]); prog.setUniform('uBrush', b); prog.setUniform('uBrushR', 0.035);
    prog.setUniform('uBrushCol', [0.6 + 0.4 * Math.sin(ph), 0.65 + 0.35 * Math.sin(ph + 2), 0.7 + 0.3 * Math.sin(ph + 4)]);
    noStroke(); rect(-width / 2, -height / 2, width, height); resetShader(); dst.end();
    cur = 1 - cur;
    image(fbs[cur], -width / 2, -height / 2, width, height);
  }
  if (wantSave) { saveCanvas('feedback', 'png'); wantSave = false; }
  hudBegin();
  hudTitle('前の画面を使う：フィードバック', 'ドラッグ 描き込む　↑↓ 拡大　← → 回転　1〜3 色の回り方　スペース 自動の筆　C 消す　S 保存');
  hudPanel(20, height - 150, 660, 120);
  hudNote('1 フレームごとに：前の絵を読む → ' + ROTS[rotIdx] + '° 回す・× ' + ZOOMS[zoomIdx] + ' 広げる → 色を ' + HUES[hueIdx] + ' 回す → × ' + DECAY + ' → 筆', 36, height - 120, INK, 13);
  hudNote('n フレームあとの明るさ ≈ ' + DECAY + '^n：1 秒（60 フレーム）で ' + fmtN(Math.pow(DECAY, 60), 2) + ' 倍、2 秒で ' + fmtN(Math.pow(DECAY, 120), 2) + ' 倍', 36, height - 94, CYAN, 13);
  hudNote('画用紙 2 枚を交互に使う：読むほう ' + (1 - cur) + ' 番 → 書くほう ' + cur + ' 番', 36, height - 68, DIMC, 13);
  hudNote(autoOn ? '自動の筆：動いている（ドラッグで自分で描く）' : '自動の筆：止めている', 36, height - 44, DIMC, 13);
  hudEnd();
}
function keyPressed() {
  if (key === UP_ARROW) zoomIdx = Math.min(ZOOMS.length - 1, zoomIdx + 1);
  if (key === DOWN_ARROW) zoomIdx = Math.max(0, zoomIdx - 1);
  if (key === RIGHT_ARROW) rotIdx = Math.min(ROTS.length - 1, rotIdx + 1);
  if (key === LEFT_ARROW) rotIdx = Math.max(0, rotIdx - 1);
  if (key >= '1' && key <= '3') hueIdx = +key - 1;
  if (key === ' ') autoOn = !autoOn;
  if (key === 'c' || key === 'C') wantClear = true;
  if (key === 's' || key === 'S') wantSave = true;
  return false;
}

// やってみよう
// 1. 拡大を 1.0 にして回転だけにすると？ 拡大を 1.0 より小さくすると、模様は中心へ吸いこまれる
// 2. DECAY を 0.99 にすると残像が長く、0.9 にすると短くなる。1 秒後に何倍になるか計算してから試そう
// 3. 筆の輪を 04 の四角や三角（距離関数の絶対値）に変えてみよう
// 4. 読む位置 q に sin(…) で小さな波を足すと、流れがゆらぐ

// ---- 自己テスト（JS の同じ式で）
function feedbackSrc(u, v, rot, zoom, asp) {   // シェーダーの「読む位置」と同じ式
  let q = rot2((u - 0.5) * asp, v - 0.5, rot); return [q[0] / zoom / asp + 0.5, q[1] / zoom + 0.5];
}
function hueTurnJS(c, a) {
  let k = 0.57735027, kc = k * (c[0] + c[1] + c[2]), cr = [k * (c[2] - c[1]), k * (c[0] - c[2]), k * (c[1] - c[0])];   // k × c
  return [0, 1, 2].map((i) => c[i] * Math.cos(a) + cr[i] * Math.sin(a) + k * kc * (1 - Math.cos(a)));
}
function decayStep(v) { return Math.max(v * DECAY - 0.5 / 255, 0); }
function selfTest() {
  selfTestResults = [];
  rngPush(1313); let ident = true, round = true, gray = true, sum = true, back = true;
  for (let i = 0; i < 2000; i++) {
    let u = rnd(), v = rnd(), a = feedbackSrc(u, v, 0, 1, 1.6);
    if (!near(a[0], u, 1e-12) || !near(a[1], v, 1e-12)) ident = false;
    let rot = rndRange(-0.1, 0.1), zm = rndRange(0.95, 1.05), b = feedbackSrc(u, v, rot, zm, 1.6), c = feedbackSrc(b[0], b[1], -rot, 1 / zm, 1.6);
    if (!near(c[0], u, 1e-12) || !near(c[1], v, 1e-12)) round = false;
    let col = [rnd(), rnd(), rnd()], ang = rndRange(-3, 3), h = hueTurnJS(col, ang), g = rnd(), hg = hueTurnJS([g, g, g], ang);
    if (!near(hg[0], g, 1e-7) || !near(hg[1], g, 1e-7) || !near(hg[2], g, 1e-7)) gray = false;
    if (!near(h[0] + h[1] + h[2], col[0] + col[1] + col[2], 1e-7)) sum = false;
    let hb = hueTurnJS(h, -ang); if (!near(hb[0], col[0], 1e-7) || !near(hb[1], col[1], 1e-7) || !near(hb[2], col[2], 1e-7)) back = false;
  }
  rngPop();
  check('回転 0・拡大 1 なら、読む位置 = 自分の位置（何も動かない、2000 点）', ident);
  check('回して広げた位置を、逆に回して縮めると元にもどる（2000 点で 1e-12）', round);
  check('色を回す：灰色はそのまま、r + g + b は変わらない、逆に回すと元の色（2000 色）', gray && sum && back);
  let v = 1, ok = true, s = 0.5 / 255;
  for (let n = 1; n <= 60; n++) { v = decayStep(v); let cf = Math.pow(DECAY, n) - (s * (1 - Math.pow(DECAY, n))) / (1 - DECAY); if (!near(v, Math.max(cf, 0), 1e-12)) ok = false; }
  check('暗くする式を 60 回 = 閉じた式 0.985ⁿ − s(1 − 0.985ⁿ)/(1 − 0.985)（1e-12）', ok);
  let worst = 0;
  for (let v0 = 1; v0 <= 255; v0++) { let q = v0, n = 0; while (q > 0 && n < 2000) { q = Math.round(255 * decayStep(q / 255)); n++; } worst = Math.max(worst, q > 0 ? Infinity : n); }
  check('8 ビット（0〜255 の整数）でくり返しても、どの明るさも必ず 0 まで消える（最長 ' + worst + ' フレーム < 600）', worst < 600);
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS13));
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
