// ============================================
// 15 カメラ映像をシェーダーで 📷 ─ カメラの画像をテクスチャとしてシェーダーに渡すと、画素ごとに「どこの色を読むか」「読んだ色をどう変えるか」を
// 自由に決められる。読む位置を sin の波でずらす（ゆがみ）、色を n 段にまとめる（ポスタリゼーション）、距離関数の形の中だけ映す（切り抜き）。
// カメラが使えないときは、種から作った自作の模様をテクスチャにする
// 1 波でゆがめる / 2 ポスタリゼーション / 3 距離関数で切り抜く / 4 全部 ／ ↑↓ 段の数 ／ ← → 波の強さ ／ マウス 切り抜きの位置 ／ C カメラ ⇔ 模様 ／ N 模様の種 ／ S 保存
// ============================================

const FS15 = glslTop() + glslSdf2() + `
  uniform vec2 uRes;
  uniform sampler2D uTex;
  uniform float uTexAsp;     // テクスチャの横 ÷ 縦
  uniform float uMirror;     // 1 ならカメラなので左右を反転（鏡のように）
  uniform int uFx;
  uniform float uLevels;
  uniform float uAmp;
  uniform float uTime;
  uniform vec2 uCut;         // 切り抜きの中心（画面の単位）
  vec2 coverUv(vec2 s) {                     // 画面をすき間なくおおうように、テクスチャの読む位置を決める（はみ出す分は切る）
    float k = (uRes.x / uRes.y) / uTexAsp;
    vec2 t = k > 1.0 ? vec2(s.x, (s.y - 0.5) / k + 0.5) : vec2((s.x - 0.5) * k + 0.5, s.y);
    if (uMirror > 0.5) t.x = 1.0 - t.x;
    return t;
  }
  void main() {
    vec2 s = vTex;
    if (uFx == 0 || uFx == 3) s += uAmp * vec2(sin(s.y * 22.0 + uTime * 2.0), cos(s.x * 17.0 + uTime * 1.6));   // 波でゆがめる
    s = clamp(s, 0.0, 1.0);
    vec3 c = texture2D(uTex, coverUv(s)).rgb;
    if (uFx == 1 || uFx == 3) c = min(floor(c * uLevels), uLevels - 1.0) / (uLevels - 1.0);   // n 段にまとめる
    if (uFx == 2 || uFx == 3) {
      vec2 p = (vUv * uRes - 0.5 * uRes) / uRes.y * 2.4;
      float d = softMin(sdDisk(p - uCut, 0.45), sdRect(p - uCut - vec2(0.55, -0.3), vec2(0.3, 0.18)) - 0.05, 0.25);
      float lum = dot(c, vec3(0.299, 0.587, 0.114));
      vec3 outside = mix(vec3(0.03, 0.05, 0.15), vec3(0.15, 0.4, 0.6), lum) * (0.75 + 0.25 * sin(120.0 * p.y));   // 外は暗い青のしま
      c = mix(outside, c, 1.0 - smoothstep(-0.005, 0.005, d));
      c = mix(c, vec3(1.0, 0.7, 0.3), 1.0 - smoothstep(0.0, 0.012, abs(d)));        // 切り抜きのふち
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;
const FX_NAMES = ['波でゆがめる：読む位置 + 強さ·(sin, cos)', 'ポスタリゼーション：色を n 段に', '距離関数で切り抜く：形の中だけカメラ', '全部いっしょに'];
let prog = null, cap = null, useCam = true, fxNo = 3, levels = 4, ampIdx = 2, seedv = 7, patG = null, tNow = 0, wantSave = false;
const AMPS = [0, 0.004, 0.01, 0.02, 0.035];   // ★ 波の強さ

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS15, (s) => { s.setUniform('uTexAsp', 4 / 3); s.setUniform('uLevels', 4); });
  camOpen();
  selfTest();
  newSeed(seedv);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function camReady() { return !!(cap && cap.elt && cap.elt.readyState >= 2 && cap.elt.videoWidth > 0); }
function patternSpec(sd) {             // 自作の模様の中身（円と帯の列）。乱数を決まった順に引く
  seedRng(sd); let out = [];
  for (let i = 0; i < 14; i++) out.push({ kind: rnd() < 0.6 ? 'circle' : 'band', x: rndRange(0, 640), y: rndRange(0, 480), s: rndRange(30, 150), a: rndRange(0, Math.PI), c: rndInt(4) });
  return out;
}
function newSeed(sd) {                 // 模様を画用紙に描く（カメラがないときのテクスチャ）
  seedv = sd; if (!patG) { patG = createGraphics(640, 480); patG.pixelDensity(1); }
  let pal = [[64, 222, 255], [255, 178, 64], [184, 154, 255], [232, 238, 250]];
  for (let y = 0; y < 480; y++) { patG.stroke(10 + y * 0.06, 16 + y * 0.08, 40 + y * 0.12); patG.line(0, y, 640, y); }
  patG.noStroke();
  for (let q of patternSpec(sd)) {
    patG.fill(...pal[q.c], 210);
    if (q.kind === 'circle') patG.circle(q.x, q.y, q.s);
    else { patG.push(); patG.translate(q.x, q.y); patG.rotate(q.a); patG.rect(-q.s, -10, 2 * q.s, 20, 10); patG.pop(); }
  }
}
function cutCenter() { if (mouseX === 0 && mouseY === 0) return [-0.3, 0.1]; let u = height / 2.4; return [(clampv(mouseX, 0, width) - width / 2) / u, (height / 2 - clampv(mouseY, 0, height)) / u]; }

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap = createCapture(VIDEO); cap.size(640, 480); cap.hide(); } catch (e) { cap = null; } }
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
  tNow += deltaTime / 1000;
  let live = useCam && camReady(), tex = live ? cap : patG, asp = live ? cap.elt.videoWidth / cap.elt.videoHeight : 640 / 480;
  fullRect(prog, (s) => { s.setUniform('uTex', tex); s.setUniform('uTexAsp', asp); s.setUniform('uMirror', live ? 1 : 0); s.setUniform('uFx', fxNo); s.setUniform('uLevels', levels); s.setUniform('uAmp', AMPS[ampIdx]); s.setUniform('uTime', tNow); s.setUniform('uCut', cutCenter()); });
  if (wantSave) { saveCanvas('camera_shader', 'png'); wantSave = false; }
  hudBegin();
  hudTitle('カメラ映像をシェーダーで：読む位置と色を変える', '1 波 / 2 ポスタリゼーション / 3 切り抜き / 4 全部　↑↓ 段の数　← → 波の強さ　マウス 切り抜きの位置　C カメラ ⇔ 模様　N 模様の種　S 保存');
  hudPanel(20, height - 126, 580, 96);
  hudNote((fxNo + 1) + '. ' + FX_NAMES[fxNo], 36, height - 96, INK, 15);
  hudNote('段の数 n = ' + levels + '　波の強さ = ' + AMPS[ampIdx] + '　テクスチャ：' + (live ? 'カメラ（' + cap.elt.videoWidth + ' × ' + cap.elt.videoHeight + '）' : '自作の模様（種 ' + seedv + '）' + (useCam ? '：カメラを待っている / 使えない' : '')), 36, height - 70, live ? GRN : AMB, 13);
  hudNote('どの効果も、画素ごとに「読む位置」か「読んだ色」を変えているだけ', 36, height - 46, DIMC, 13);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '4') fxNo = +key - 1;
  if (key === UP_ARROW) levels = Math.min(8, levels + 1);
  if (key === DOWN_ARROW) levels = Math.max(2, levels - 1);
  if (key === RIGHT_ARROW) ampIdx = Math.min(AMPS.length - 1, ampIdx + 1);
  if (key === LEFT_ARROW) ampIdx = Math.max(0, ampIdx - 1);
  if (key === 'c' || key === 'C') useCam = !useCam;
  if (key === 'n' || key === 'N') newSeed(seedv + 1);
  if (key === 's' || key === 'S') wantSave = true;
  return false;
}

// やってみよう
// 1. 2 で段の数を 2 にすると、写真がポスターのようになる。n を 8 にすると？
// 2. 波の sin(s.y * 22.0 + …) の 22.0 を 5.0 にすると、ゆがみの細かさが変わる
// 3. 切り抜きの形を 04・05 の距離関数で自分の形にしよう（例：sdTriEq を足す）
// 4. c = vec3(c.g, c.b, c.r) のように色を入れかえる行を足してみよう

// ---- 自己テスト（JS の同じ式で）
function posterJS(v, n) { return Math.min(Math.floor(v * n), n - 1) / (n - 1); }
function coverUvJS(sx, sy, scrAsp, texAsp) {
  let k = scrAsp / texAsp; return k > 1 ? [sx, (sy - 0.5) / k + 0.5] : [(sx - 0.5) * k + 0.5, sy];
}
function selfTest() {
  selfTestResults = [];
  let lv = true, idem = true;
  for (let n = 2; n <= 8; n++) {
    let seen = new Set();
    for (let i = 0; i <= 1000; i++) { let v = i / 1000, q = posterJS(v, n); seen.add(q); if (posterJS(q, n) !== q || q < 0 || q > 1) idem = false; }
    if (seen.size !== n) lv = false;
  }
  check('ポスタリゼーション：0〜1 の 1001 個の値が、ちょうど n 種類（n = 2〜8）の 0〜1 の値になる', lv);
  check('ポスタリゼーションを 2 回かけても 1 回と同じ（もう段になっている）', idem);
  rngPush(1515); let waveOk = true, cover = true;
  for (let i = 0; i < 2000; i++) {
    let sx = rnd(), sy = rnd(), t = rndRange(0, 50), amp = AMPS[i % AMPS.length], wx = amp * Math.sin(sy * 22 + t * 2), wy = amp * Math.cos(sx * 17 + t * 1.6);
    if (!(Math.hypot(wx, wy) <= amp * Math.SQRT2 + 1e-15 && Math.abs(wx) <= amp && Math.abs(wy) <= amp)) waveOk = false;
    let scr = rndRange(0.5, 2.5), tex = rndRange(0.5, 2.5), c = coverUvJS(sx, sy, scr, tex);
    if (!(c[0] >= 0 && c[0] <= 1 && c[1] >= 0 && c[1] <= 1)) cover = false;
    let c2 = coverUvJS(sx + 0.01, sy, scr, tex), c3 = coverUvJS(sx, sy + 0.01, scr, tex);   // 画面の横 0.01 と縦 0.01 が、画像の上で同じ縦横比になる
    if (!near(((c2[0] - c[0]) * tex) / ((c3[1] - c[1]) * 1), scr, 1e-9)) cover = false;
  }
  rngPop();
  check('波のずれは、どの位置・時刻でも縦横それぞれ「強さ」以下（2000 点）', waveOk);
  check('画面をおおう読む位置は 0〜1 の中で、画像の縦横比をゆがめない（2000 通りの画面と画像の形）', cover);
  let cutD = (x, y, cx, cy) => softMin(sdDisk(x - cx, y - cy, 0.45), sdRect(x - cx - 0.55, y - cy + 0.3, 0.3, 0.18) - 0.05, 0.25);
  check('切り抜きの形：中心は中（距離 < 0）、遠くは外（距離 > 0）、ふちは 1-リプシッツ（2000 組）', cutD(0.2, 0.1, 0.2, 0.1) < 0 && cutD(3, 1, 0.2, 0.1) > 0 && lipschitzOk((x, y) => cutD(x, y, 0.2, 0.1), 2000, 1.5, 151));
  let a = JSON.stringify(patternSpec(3)), b = JSON.stringify(patternSpec(3)), c = JSON.stringify(patternSpec(4));
  check('カメラがないときの模様：同じ種なら同じ中身、ちがう種ならちがう', a === b && a !== c);
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS15));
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
