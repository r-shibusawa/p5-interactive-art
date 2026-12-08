// ============================================
// 00 画素が自分で色を決める ─ シェーダー（フラグメントシェーダー）は「1 つの画素の色を決める関数」。
// GPU は画面の 100 万個の画素のぶんだけこの関数を同時に動かす。画素が知っているのは自分の位置 uv（0〜1）と、
// 全員に同じ値で配られる数（ユニフォーム：時間・マウス）だけ。右下は同じ式を JS（CPU）で 64 × 40 画素だけ計算した見本
// 1〜4 式を切りかえ / マウス 円の中心 / スペース 時間を止める ⇔ 動かす
// ============================================

const FS00 = glslTop() + `
  uniform vec2 uRes;       // 画面の大きさ（画素）
  uniform vec2 uMouse;     // マウス（0〜1）
  uniform float uTime;     // 時間（秒）
  uniform int uMode;
  void main() {
    vec2 uv = vUv;                                         // この画素の位置：左下 (0, 0) 〜 右上 (1, 1)
    vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);      // まん中が 0、縦が −0.5〜0.5（円が丸く見えるように）
    vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(p - m);                               // マウスからの距離
    vec3 col;
    if (uMode == 0) {
      col = vec3(uv.x, uv.y, 0.5);                         // 位置をそのまま色に：右ほど赤、上ほど緑
    } else if (uMode == 1) {
      float inside = 1.0 - smoothstep(0.24, 0.25, r);      // 円の中 1、外 0（ふちだけなめらか）
      col = mix(vec3(0.04, 0.07, 0.2), vec3(1.0, 0.7, 0.25), inside);
    } else if (uMode == 2) {
      float w = 0.5 + 0.5 * sin(30.0 * r - 3.0 * uTime);  // 距離と時間でしま：外へ流れる輪
      col = vec3(0.1, 0.5, 0.9) * w + vec3(0.02, 0.03, 0.1);
    } else {
      float w = 0.5 + 0.5 * sin(30.0 * r - 3.0 * uTime);
      col = mix(vec3(0.2, 0.85, 1.0), vec3(1.0, 0.65, 0.2), uv.x) * w * (1.0 - smoothstep(0.3, 0.6, r));
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;
const MODE_TEXT = [
  ['uv をそのまま色に', 'col = (uv.x, uv.y, 0.5)'],
  ['円の中と外', 'r = |p − m|　中 = 1 − smoothstep(0.24, 0.25, r)'],
  ['時間で動く輪', 'w = 0.5 + 0.5·sin(30·r − 3·t)'],
  ['組み合わせ', 'mix(シアン, アンバー, uv.x) × w × (1 − smoothstep(0.3, 0.6, r))'],
];
let prog = null, modeNo = 0, timeOn = true, tNow = 0, inset00 = null, gpuDiff = [];

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS00);
  inset00 = makeInset(64, 40);
  if (prog) for (let k = 0; k < 4; k++) {   // GPU の答えを読み戻して、JS の答えとくらべる（時間 1 秒、マウス (0.6, 0.45)）
    let px = gpuReadback(prog, 64, 40, (s) => { s.setUniform('uMouse', [0.6, 0.45]); s.setUniform('uTime', 1); s.setUniform('uMode', k); }), worst = 0;
    for (let j = 0; j < 40; j++) for (let i = 0; i < 64; i++) {
      let c = pixelColor((i + 0.5) / 64, 1 - (j + 0.5) / 40, k, [0.6, 0.45], 1, 1.6);
      for (let ch = 0; ch < 3; ch++) worst = Math.max(worst, Math.abs(px[4 * (j * 64 + i) + ch] - c[ch] * 255));
    }
    gpuDiff.push(worst);
  }
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function pixelColor(u, v, mode, m, t, aspect) {   // シェーダーの main と同じ式（JS 版）→ [r, g, b]
  let px = (u - 0.5) * aspect, py = v - 0.5, mx = (m[0] - 0.5) * aspect, my = m[1] - 0.5, r = Math.hypot(px - mx, py - my);
  if (mode === 0) return [u, v, 0.5];
  if (mode === 1) { let ins = 1 - smoothStep(0.24, 0.25, r); return [mixv(0.04, 1, ins), mixv(0.07, 0.7, ins), mixv(0.2, 0.25, ins)]; }
  let w = 0.5 + 0.5 * Math.sin(30 * r - 3 * t);
  if (mode === 2) return [0.1 * w + 0.02, 0.5 * w + 0.03, 0.9 * w + 0.1];
  let f = w * (1 - smoothStep(0.3, 0.6, r));
  return [mixv(0.2, 1, u) * f, mixv(0.85, 0.65, u) * f, mixv(1, 0.2, u) * f];
}
function mouseUv() { return mouseX === 0 && mouseY === 0 ? [0.62, 0.42] : [clampv(mouseX / width, 0, 1), clampv(1 - mouseY / height, 0, 1)]; }

function draw() {
  background(...BG);
  if (timeOn) tNow += deltaTime / 1000;
  let m = mouseUv();
  fullRect(prog, (s) => { s.setUniform('uMouse', m); s.setUniform('uTime', tNow); s.setUniform('uMode', modeNo); });
  paintInset(inset00, (u, v) => pixelColor(u, v, modeNo, m, tNow, width / height));
  hudBegin();
  hudTitle('画素が自分で色を決める：いちばん小さなシェーダー', '1〜4 式を切りかえ　マウス 円の中心　スペース 時間を止める ⇔ 動かす');
  hudPanel(20, height - 176, 610, 146);
  hudNote((modeNo + 1) + '. ' + MODE_TEXT[modeNo][0], 36, height - 146, INK, 17);
  hudNote(MODE_TEXT[modeNo][1], 36, height - 118, CYAN, 15);
  hudNote('どの画素も同じ式。ちがうのは自分の位置 uv だけ　t = ' + fmtN(tNow, 1) + ' 秒' + (timeOn ? '' : '（止めている）'), 36, height - 90, DIMC, 13);
  hudNote('この画面は ' + width + ' × ' + height + ' = ' + (width * height).toLocaleString() + ' 画素 → 1 フレームで式を ' + (width * height).toLocaleString() + ' 回', 36, height - 66, DIMC, 13);
  if (gpuDiff.length) hudNote('GPU の答えと JS の答えの差（64 × 40 画素、最大）：' + gpuDiff.map((d, i) => (i + 1) + '→' + fmtN(d, 1)).join('　') + '（/255）', 36, height - 42, GRN, 13);
  showInset(inset00, width - 360, height - 300, 320, 200, 'CPU（JS）で同じ式：64 × 40 画素だけ');
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '4') modeNo = +key - 1;
  if (key === ' ') timeOn = !timeOn;
  return false;
}

// やってみよう
// 1. モード 1 の vec3(uv.x, uv.y, 0.5) を vec3(uv.y, 0.2, uv.x) にすると？ 左下・右上の色を予想してから実行
// 2. モード 2 の 30.0 を 60.0 に、3.0 を −3.0 にすると、輪の太さと流れる向きはどう変わる？
// 3. smoothstep(0.24, 0.25, r) の 0.24 を 0.1 にすると、円のふちがぼける。なぜ？
// 4. 右下の CPU の見本は 2560 画素。画面全部を JS で計算すると、1 フレームに何画素ぶん計算することになる？

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  let m = [0.6, 0.45], c00 = pixelColor(0, 0, 0, m, 0, 1.6), c11 = pixelColor(1, 1, 0, m, 0, 1.6);
  check('式 1：左下 uv = (0, 0) は (0, 0, 0.5)、右上 (1, 1) は (1, 1, 0.5)', near(c00[0], 0) && near(c00[1], 0) && near(c11[0], 1) && near(c11[1], 1) && near(c11[2], 0.5));
  let ci = pixelColor(0.6, 0.45, 1, m, 0, 1.6), co = pixelColor(0, 1, 1, m, 0, 1.6);
  check('式 2：円の中心はアンバー (1, 0.7, 0.25)、遠い角は紺 (0.04, 0.07, 0.2) にぴったり', near(ci[0], 1) && near(ci[1], 0.7) && near(ci[2], 0.25) && near(co[0], 0.04) && near(co[1], 0.07) && near(co[2], 0.2));
  rngPush(1); let inRange = true, periodic = true;
  for (let i = 0; i < 2000; i++) {
    let u = rnd(), v = rnd(), t = rndRange(0, 100), mm = [rnd(), rnd()];
    for (let k = 0; k < 4; k++) for (let ch of pixelColor(u, v, k, mm, t, 1.6)) if (!(ch >= 0 && ch <= 1)) inRange = false;
    let w1 = pixelColor(u, v, 2, mm, t, 1.6)[1], w2 = pixelColor(u, v, 2, mm, t + (2 * Math.PI) / 3, 1.6)[1];
    if (!near(w1, w2, 1e-9)) periodic = false;
  }
  rngPop();
  check('4 つの式の色は、2000 点・いろいろな時間とマウスで、どれも 0〜1 の中', inRange);
  check('式 3：時間が 2π/3 秒たつと同じ絵にもどる（sin の周期、2000 点で 1e-9）', periodic);
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS00));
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
// ---- CPU（JS）で同じ式を計算する小さな絵：w × h の画素を fn(u, v) → [r, g, b]（0〜1）で塗る。v は下が 0
function makeInset(w, h) { let g = createGraphics(w, h); g.pixelDensity(1); return g; }
function paintInset(g, fn, row0, row1) {   // row0〜row1 の行だけ塗る（重いときは数フレームに分ける）
  g.loadPixels(); let w = g.width, h = g.height;
  for (let j = row0 || 0; j < Math.min(h, row1 === undefined ? h : row1); j++) for (let i = 0; i < w; i++) {
    let c = fn((i + 0.5) / w, 1 - (j + 0.5) / h), k = 4 * (j * w + i);
    g.pixels[k] = clampv(c[0], 0, 1) * 255; g.pixels[k + 1] = clampv(c[1], 0, 1) * 255; g.pixels[k + 2] = clampv(c[2], 0, 1) * 255; g.pixels[k + 3] = 255;
  }
  g.updatePixels();
}
function showInset(g, x, y, w, h, title) { // HUD に拡大して貼る（画素がわかるように、ぼかさない）
  hudPanel(x - 8, y - 30, w + 16, h + 40, 225); hudNote(title, x, y - 10, INK, 13);
  hudG.noSmooth(); hudG.image(g, x, y, w, h); hudG.smooth();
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
