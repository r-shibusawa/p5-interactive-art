// ============================================
// 03 GPU でノイズ ─ 格子の点ごとにハッシュで乱数を置き、あいだをなめらかにつなぐと「値ノイズ」。細かさ 2 倍・強さ 1/2 を
// 重ねると fBm（雲のような模様）。座標をノイズでずらす（ドメインワープ）と、流れるような模様になる。
// 下のグラフは画面のまん中の横 1 本：線 = JS で計算した値、点 = GPU が計算した値を読み戻したもの（ノイズの基本はシリーズ 82）
// 1 値ノイズ / 2 fBm / 3 ワープ / 4 大理石 ／ ↑↓ 重ねる枚数 ／ ← → 大きさ ／ スペース 流す ⇔ 止める ／ N 種 ／ S 保存
// ============================================

const FS03 = glslTop() + glslHash() + `
  uniform vec2 uRes;
  uniform int uMode;
  uniform int uOct;
  uniform float uScale;
  uniform vec2 uShift;      // 流れ（時間）と種のずらし
  uniform int uRaw;         // 1 なら値をそのまま灰色で（読み戻して JS とくらべる用）
  float fieldValue(vec2 p) {
    if (uMode == 0) return valueNoise(p);
    if (uMode == 1) return fbm2(p, uOct);
    if (uMode == 2) {                                  // ドメインワープ：ノイズでずらした場所のノイズ
      vec2 q = vec2(fbm2(p, uOct), fbm2(p + vec2(5.0, 1.0), uOct));
      return fbm2(p + 2.0 * q, uOct);
    }
    return 0.5 + 0.5 * sin(p.x * 2.0 + 6.0 * fbm2(p, uOct));   // 大理石：しまをノイズでゆがめる
  }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0) * uScale + uShift;
    float v = fieldValue(p);
    vec3 col = mix(vec3(0.03, 0.05, 0.16), vec3(0.2, 0.78, 1.0), smoothstep(0.2, 0.65, v));
    col = mix(col, vec3(1.0, 0.92, 0.78), smoothstep(0.6, 0.9, v));
    if (uMode == 3) col = mix(vec3(0.08, 0.07, 0.12), vec3(1.0, 0.7, 0.3), v);
    if (uRaw == 1) col = vec3(v);
    gl_FragColor = vec4(col, 1.0);
  }
`;
const MODE_NAMES = ['値ノイズ（格子の乱数をなめらかにつなぐ）', 'fBm（細かさ 2 倍・強さ 1/2 を重ねる）', 'ドメインワープ（ノイズでずらした場所のノイズ）', '大理石（sin のしまをノイズでゆがめる）'];
const LINE_N = 256;                    // ★ くらべる横 1 本の画素の数
let prog = null, modeNo = 1, octN = 5, scaleK = 4, seedv = 3, seedOff = [0, 0], flowOn = true, tNow = 0, wantSave = false;
let lineJS = [], lineGPU = [], lineDiff = 0, lineKey = '';

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS03, (s) => { s.setUniform('uOct', 4); s.setUniform('uScale', 4); });
  selfTest();
  newSeed(seedv);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newSeed(sd) { seedv = sd; seedRng(sd); seedOff = [rndInt(200), rndInt(200)]; }
function fieldJS(x, y, mode, oct) {    // シェーダーの fieldValue と同じ式
  if (mode === 0) return valueNoise(x, y);
  if (mode === 1) return fbm2(x, y, oct);
  if (mode === 2) { let qx = fbm2(x, y, oct), qy = fbm2(x + 5, y + 1, oct); return fbm2(x + 2 * qx, y + 2 * qy, oct); }
  return 0.5 + 0.5 * Math.sin(x * 2 + 6 * fbm2(x, y, oct));
}
function shiftNow() { return [seedOff[0] + 0.12 * tNow, seedOff[1] + 0.05 * tNow]; }
function compareLine() {               // まん中の横 1 本：GPU（読み戻し）と JS
  let sh = shiftNow(), asp = width / height;
  let px = gpuReadback(prog, LINE_N, 1, (s) => { s.setUniform('uMode', modeNo); s.setUniform('uOct', octN); s.setUniform('uScale', scaleK); s.setUniform('uShift', sh); s.setUniform('uRaw', 1); s.setUniform('uRes', [LINE_N, LINE_N / asp]); });
  lineJS = []; lineGPU = []; lineDiff = 0;
  for (let i = 0; i < LINE_N; i++) {
    let x = ((i + 0.5) / LINE_N - 0.5) * asp * scaleK + sh[0], y = sh[1], v = fieldJS(x, y, modeNo, octN);
    lineJS.push(v); lineGPU.push(px[4 * i] / 255); lineDiff = Math.max(lineDiff, Math.abs(px[4 * i] - v * 255));
  }
}

function draw() {
  background(...BG);
  if (flowOn) tNow += deltaTime / 1000;
  let sh = shiftNow();
  fullRect(prog, (s) => { s.setUniform('uMode', modeNo); s.setUniform('uOct', octN); s.setUniform('uScale', scaleK); s.setUniform('uShift', sh); s.setUniform('uRaw', 0); });
  if (wantSave) { saveCanvas('noise_seed' + seedv, 'png'); wantSave = false; }
  let k = [modeNo, octN, scaleK, seedv].join(',');
  if (prog && (k !== lineKey || frameCount % 30 === 0)) { lineKey = k; compareLine(); }   // 0.5 秒ごと（と設定を変えたとき）にくらべ直す
  hudBegin();
  hudTitle('GPU でノイズ：ハッシュ → 値ノイズ → fBm → ワープ', '1 値ノイズ / 2 fBm / 3 ワープ / 4 大理石　↑↓ 重ねる枚数　← → 大きさ　スペース 流す ⇔ 止める　N 種　S 保存');
  hudG.stroke(INK[0], INK[1], INK[2], 120); hudG.strokeWeight(1); for (let x = 0; x < width; x += 14) hudG.line(x, height / 2, x + 7, height / 2);
  let pg = { x: 70, y: height - 190, w: 560, h: 140, x0: 0, x1: 1, y0: 0, y1: 1 };
  plotFrame(pg, '画面のまん中の横 1 本（点線）の位置', '値（0〜1）');
  if (lineJS.length) {
    plotFn(pg, (x) => lineJS[Math.min(LINE_N - 1, Math.floor(x * LINE_N))], CYAN, 2, LINE_N - 1);
    hudG.noStroke(); hudG.fill(...AMB); for (let i = 0; i < LINE_N; i += 8) hudG.circle(gX(pg, (i + 0.5) / LINE_N), gY(pg, lineGPU[i]), 5);
  }
  hudPanel(660, height - 190, 420, 142);
  hudNote(MODE_NAMES[modeNo], 676, height - 162, INK, 14);
  hudNote('重ねる枚数 ' + octN + '　大きさ ' + scaleK + '　種 ' + seedv, 676, height - 136, CYAN, 14);
  hudNote('線 = JS の値、点 = GPU の値（読み戻し）', 676, height - 110, DIMC, 13);
  hudNote('GPU と JS の差：最大 ' + fmtN(lineDiff, 1) + ' / 255', 676, height - 84, lineDiff <= 3 ? GRN : AMB, 15);
  hudNote('（GPU は 32 ビットの小数、JS は 64 ビット。整数のハッシュは同じ）', 676, height - 60, DIMC, 12);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '4') modeNo = +key - 1;
  if (key === UP_ARROW) octN = Math.min(8, octN + 1);
  if (key === DOWN_ARROW) octN = Math.max(1, octN - 1);
  if (key === RIGHT_ARROW) scaleK = Math.min(16, scaleK + 1);
  if (key === LEFT_ARROW) scaleK = Math.max(1, scaleK - 1);
  if (key === ' ') flowOn = !flowOn;
  if (key === 'n' || key === 'N') newSeed(seedv + 1);
  if (key === 's' || key === 'S') wantSave = true;
  return false;
}

// やってみよう
// 1. 2 で重ねる枚数を 1 → 8 にしよう。細かい部分が増えるが、大きな形は変わらない
// 2. 3 の 2.0 * q の 2.0 を 4.0 にすると、ゆがみが強くなる
// 3. 4 の sin(p.x * 2.0 + …) を sin(length(p) * 4.0 + …) にすると、木の年輪のような模様に
// 4. 下のグラフで、値ノイズは格子の点（整数の位置）でハッシュの値をちょうど通ることを確かめよう

// ---- 自己テスト（JS の同じノイズで）
function selfTest() {
  selfTestResults = [];
  rngPush(303); let inR = true, lat = true, lip = true, fb = true;
  for (let i = 0; i < 2000; i++) {
    let x = rndRange(-100, 300), y = rndRange(-100, 300), v = valueNoise(x, y), f = fbm2(x, y, 1 + (i % 8));
    if (!(v >= 0 && v < 1) || !(f >= 0 && f <= 1)) inR = false;
    let ix = Math.floor(x), iy = Math.floor(y); if (valueNoise(ix, iy) !== hash2i(ix, iy)) lat = false;
    let a = rndRange(0, 2 * Math.PI), r = rndRange(0, 0.3), dv = Math.abs(valueNoise(x + r * Math.cos(a), y + r * Math.sin(a)) - v);
    if (!(dv <= 1.5 * Math.SQRT2 * r + 1e-12)) lip = false;
    if (fbm2(x, y, 1) !== valueNoise(x, y)) fb = false;
  }
  rngPop();
  check('値ノイズは 0〜1 未満、fBm（1〜8 枚）は 0〜1 の中（2000 点）', inR);
  check('格子の点（整数の位置）では、値ノイズ = その点のハッシュ（ちょうど）', lat);
  check('なめらか：近い 2 点の差 ≤ 1.5·√2·（2 点の距離）（2000 組。3t² − 2t³ の傾きは最大 1.5）', lip);
  check('fBm を 1 枚だけ重ねると、値ノイズそのもの', fb);
  let digest = (sd) => { seedRng(sd); let o = [rndInt(200), rndInt(200)], s = 0; for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) s = (s * 131 + Math.round(fbm2(o[0] + i * 0.37, o[1] + j * 0.37, 5) * 1e6)) % 1000000007; return s; };
  check('同じ種なら同じ模様（24 × 24 点の値を 1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', digest(9) === digest(9) && digest(9) !== digest(10));
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS03));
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
// ---- 格子の点ごとの乱数（ハッシュ関数）と値ノイズ。整数の計算だけなので GPU（32 ビットの小数）でも JS でも同じ値
// permute(x) = (34x² + x) を 289 で割った余り。2 回使って (i, j) を 0〜288 の数にし、289 で割る
function mod289(x) { return x - 289 * Math.floor(x / 289); }
function permute289(x) { return mod289((x * 34 + 1) * x); }
function hash2i(i, j) { return permute289(mod289(permute289(mod289(i)) + mod289(j))) / 289; }   // 0〜288/289
function valueNoise(x, y) {            // 格子の 4 つの角の乱数を、なめらかな重み（3t² − 2t³）で混ぜる → 0〜1
  let ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  let ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  let a = hash2i(ix, iy), b = hash2i(ix + 1, iy), c = hash2i(ix, iy + 1), d = hash2i(ix + 1, iy + 1);
  return mixv(mixv(a, b, ux), mixv(c, d, ux), uy);
}
function fbm2(x, y, oct) {             // fBm：細かさ 2 倍・強さ 1/2 のノイズを oct 枚重ねて、合計の強さで割る（0〜1）
  let s = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < 8; i++) {
    if (i >= oct) break;
    s += amp * valueNoise(x, y); tot += amp;
    x = x * 2 + 17; y = y * 2 + 31; amp *= 0.5;
  }
  return s / tot;
}
function glslHash() { return `
  float mod289(float x) { return x - 289.0 * floor(x / 289.0); }
  float permute289(float x) { return mod289((x * 34.0 + 1.0) * x); }
  float hash2i(float i, float j) { return permute289(mod289(permute289(mod289(i)) + mod289(j))) / 289.0; }
  float valueNoise(vec2 p) {
    vec2 ip = floor(p);
    vec2 f = p - ip;
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash2i(ip.x, ip.y);
    float b = hash2i(ip.x + 1.0, ip.y);
    float c = hash2i(ip.x, ip.y + 1.0);
    float d = hash2i(ip.x + 1.0, ip.y + 1.0);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }
  float fbm2(vec2 p, int oct) {
    float s = 0.0;
    float amp = 0.5;
    float tot = 0.0;
    for (int i = 0; i < 8; i++) {
      if (i >= oct) break;
      s += amp * valueNoise(p);
      tot += amp;
      p = p * 2.0 + vec2(17.0, 31.0);
      amp *= 0.5;
    }
    return s / tot;
  }
`; }
// ---- HUD にグラフを描く道具：pg = { x, y, w, h, x0, x1, y0, y1 }
function gX(pg, v) { return pg.x + clampv((v - pg.x0) / (pg.x1 - pg.x0), -0.02, 1.02) * pg.w; }
function gY(pg, v) { return pg.y + pg.h - clampv((v - pg.y0) / (pg.y1 - pg.y0), -0.02, 1.02) * pg.h; }
function plotFrame(pg, xl, yl) {
  hudPanel(pg.x - 46, pg.y - 30, pg.w + 62, pg.h + 62, 225);
  hudG.stroke(...LINEC); hudG.strokeWeight(1); hudG.noFill(); hudG.rect(pg.x, pg.y, pg.w, pg.h);
  if (pg.y0 < 0 && pg.y1 > 0) { hudG.stroke(LINEC[0], LINEC[1], LINEC[2], 180); hudG.line(pg.x, gY(pg, 0), pg.x + pg.w, gY(pg, 0)); }
  hudG.noStroke(); hudG.fill(...DIMC); hudG.textSize(11); hudG.textAlign(RIGHT, CENTER);
  hudG.text(+pg.y1.toPrecision(3), pg.x - 4, pg.y); hudG.text(+pg.y0.toPrecision(3), pg.x - 4, pg.y + pg.h);
  hudG.textAlign(LEFT, TOP); hudG.text(+pg.x0.toPrecision(3), pg.x, pg.y + pg.h + 3); hudG.textAlign(RIGHT, TOP); hudG.text(+pg.x1.toPrecision(3), pg.x + pg.w, pg.y + pg.h + 3);
  hudG.textAlign(LEFT, BASELINE); hudG.fill(...INK); hudG.textSize(12); hudG.text(yl, pg.x, pg.y - 10);
  hudG.textAlign(CENTER, TOP); hudG.text(xl, pg.x + pg.w / 2, pg.y + pg.h + 14); hudG.textAlign(LEFT, BASELINE);
}
function plotFn(pg, fn, col, sw, n) {  // y = fn(x) を n 本の線分で
  n = n || 240; hudG.stroke(...col); hudG.strokeWeight(sw || 2); hudG.noFill(); hudG.beginShape();
  for (let i = 0; i <= n; i++) { let x = pg.x0 + ((pg.x1 - pg.x0) * i) / n, y = fn(x); if (isFinite(y)) hudG.vertex(gX(pg, x), gY(pg, y)); }
  hudG.endShape();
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
