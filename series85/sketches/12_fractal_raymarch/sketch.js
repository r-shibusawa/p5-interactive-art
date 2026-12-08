// ============================================
// 12 3D フラクタル ─ 立方体を 3 × 3 × 3 に分けて、まん中の十字の穴をくりぬく。残った 20 個の小さな立方体でも同じことを
// くり返す（メンガーのスポンジ型）。距離関数では、座標を mod で小さな箱にたたみ、3 倍ずつ細かくしながら
// 「十字の穴までの距離」を max で重ねていくだけ。回数を増やしても計算は回数に比例して増えるだけ（マンデルブロ集合はシリーズ 2 の 08）
// ↑↓ くり返しの回数（0〜5）/ ドラッグ カメラを回す / ← → 右下の断面の位置 / P 回転 止める ⇔ 動かす / S 保存
// ============================================

const FS12 = glslTop() + glslSdf3() + `
  uniform vec2 uRes;
  uniform float uYaw;
  uniform float uPitch;
  uniform int uIter;
  float mengerDE(vec3 p) {
    float d = sdBlock3(p, vec3(1.0));                        // まず一辺 2 の立方体
    float s = 1.0;
    for (int m = 0; m < 6; m++) {
      if (m >= uIter) break;
      vec3 a = mod(p * s, 2.0) - 1.0;                        // 小さな箱にたたむ
      s *= 3.0;
      vec3 r = abs(1.0 - 3.0 * abs(a));
      float da = max(r.x, r.y);
      float db = max(r.y, r.z);
      float dc = max(r.z, r.x);
      float c = (min(da, min(db, dc)) - 1.0) / s;            // 十字の穴までの距離（穴の中で +）
      d = max(d, c);                                         // 箱から穴を引く（05 の差と同じ max）
    }
    return d;
  }
  float mapScene(vec3 p) { return mengerDE(p); }
` + glslTrace() + `
  void main() {
    vec2 uv = (vUv * uRes - 0.5 * uRes) / uRes.y;
    vec3 ro = 4.9 * vec3(sin(uYaw) * cos(uPitch), sin(uPitch), cos(uYaw) * cos(uPitch));
    vec3 rd = camRayDir(ro, vec3(0.0), uv, 1.5);
    vec3 col = mix(vec3(0.02, 0.03, 0.1), vec3(0.08, 0.12, 0.3), 0.5 + 0.5 * uv.y);
    float nSteps;
    float t = traceRay(ro, rd, 128, 10.0, nSteps);
    if (t > 0.0) {
      vec3 p = ro + rd * t;
      vec3 n = estNormal(p);
      vec3 L = normalize(vec3(0.6, 0.8, 0.4));
      float dif = max(dot(n, L), 0.0) * softShadow(p + n * 0.003, L, 16.0);
      float occ = calcAO(p, n);
      vec3 base = mix(vec3(1.0, 0.62, 0.25), vec3(0.3, 0.85, 1.0), occ);   // 奥（暗いすき間）ほどアンバー
      col = base * (0.15 + 0.85 * dif) * (0.35 + 0.65 * occ);
      col += 0.08 * vec3(0.4, 0.6, 1.0) * pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    }
    gl_FragColor = vec4(pow(col, vec3(0.9)), 1.0);
  }
`;
let prog = null, iterN = 3, yawA = 0.7, pitchA = 0.45, spinOn = true, sliceZ = 0.95, slice12 = null, sliceKey = '', wantSave = false;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS12, (s) => s.setUniform('uIter', 3));
  slice12 = makeInset(120, 120);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function mengerJS(p, iters) {          // シェーダーの mengerDE と同じ式
  let d = sdBlock3(p, 1, 1, 1), s = 1;
  for (let m = 0; m < 6; m++) {
    if (m >= iters) break;
    let a = [modGL(p[0] * s, 2) - 1, modGL(p[1] * s, 2) - 1, modGL(p[2] * s, 2) - 1];
    s *= 3;
    let r = a.map((v) => Math.abs(1 - 3 * Math.abs(v))), da = Math.max(r[0], r[1]), db = Math.max(r[1], r[2]), dc = Math.max(r[2], r[0]);
    d = Math.max(d, (Math.min(da, db, dc) - 1) / s);
  }
  return d;
}

function draw() {
  background(...BG);
  if (spinOn && !mouseIsPressed) yawA += 0.003;
  if (mouseIsPressed) { yawA -= movedX * 0.006; pitchA = clampv(pitchA + movedY * 0.004, -1.3, 1.3); }
  fullRect(prog, (s) => { s.setUniform('uYaw', yawA); s.setUniform('uPitch', pitchA); s.setUniform('uIter', iterN); });
  if (wantSave) { saveCanvas('menger_' + iterN, 'png'); wantSave = false; }
  let k = iterN + ',' + sliceZ;
  if (k !== sliceKey) {                  // 断面は設定が変わったときだけ JS で塗り直す
    sliceKey = k;
    paintInset(slice12, (u, v) => { let d = mengerJS([(u - 0.5) * 2.4, (v - 0.5) * 2.4, sliceZ], iterN); return d <= 0 ? [1, 0.66, 0.26] : [0.05 + 0.2 * Math.exp(-8 * d), 0.08 + 0.4 * Math.exp(-8 * d), 0.2 + 0.5 * Math.exp(-8 * d)]; });
  }
  hudBegin();
  hudTitle('3D フラクタル：たたんで、くりぬいて、くり返す', '↑↓ くり返しの回数（0〜5）　ドラッグ カメラを回す　← → 右下の断面の位置　P 回転　S 保存');
  hudPanel(20, height - 126, 520, 96);
  hudNote('くり返し ' + iterN + ' 回　残る小さな立方体 20^' + iterN + ' = ' + Math.pow(20, iterN).toLocaleString() + ' 個', 36, height - 96, CYAN, 15);
  hudNote('体積は (20/27)^' + iterN + ' = ' + fmtN(Math.pow(20 / 27, iterN), 3) + '（回数を増やすほど 0 に近づく）', 36, height - 70, INK, 13);
  hudNote('距離関数の計算は回数に比例するだけ（20^n 個を 1 つずつ調べない）', 36, height - 46, DIMC, 13);
  showInset(slice12, width - 270, height - 320, 240, 240, '断面 z = ' + fmtN(sliceZ, 2) + '（JS で同じ式）');
  hudEnd();
}
function keyPressed() {
  if (key === UP_ARROW) iterN = Math.min(5, iterN + 1);
  if (key === DOWN_ARROW) iterN = Math.max(0, iterN - 1);
  if (key === RIGHT_ARROW) sliceZ = Math.min(1, +(sliceZ + 0.05).toFixed(2));
  if (key === LEFT_ARROW) sliceZ = Math.max(-1, +(sliceZ - 0.05).toFixed(2));
  if (key === 'p' || key === 'P') spinOn = !spinOn;
  if (key === 's' || key === 'S') wantSave = true;
  return false;
}

// やってみよう
// 1. 回数を 0 → 5 と増やそう。何回目から、細かい穴が画素より小さくなって見えなくなる？
// 2. 断面の位置を動かすと、四角い穴の模様が変わる。z = 0 と z = 0.35 をくらべよう
// 3. mod(p * s, 2.0) の 2.0 と s *= 3.0 の 3.0 は組になっている。3.0 を 4.0 にすると、どんな形になる？
// 4. カメラを中に入れる（ro の 4.9 を 0.9 に）と、穴の中の世界が見える

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  rngPush(1212); let geBox = true, outside = true, edgeOk = true, mono = true, nOut = 0;
  let E = []; for (let s1 of [-1, 1]) for (let s2 of [-1, 1]) { E.push([[-1, s1, s2], [1, s1, s2]]); E.push([[s1, -1, s2], [s1, 1, s2]]); E.push([[s1, s2, -1], [s1, s2, 1]]); }   // 立方体の 12 本の辺
  let segDist = (p, a, b) => { let ab = v3sub(b, a), h = clampv(v3dot(v3sub(p, a), ab) / v3dot(ab, ab), 0, 1); return v3len(v3sub(p, v3add(a, v3mul(ab, h)))); };
  for (let i = 0; i < 2000; i++) {
    let p = [rndRange(-2, 2), rndRange(-2, 2), rndRange(-2, 2)], it = i % 6, d = mengerJS(p, it), b = sdBlock3(p, 1, 1, 1);
    if (!(d >= b)) geBox = false;
    if (b > 0) { nOut++; if (!(d >= 0)) outside = false; }
    let ed = Math.min(...E.map((e) => segDist(p, e[0], e[1])));
    if (!(d <= ed + 1e-12)) edgeOk = false;
    if (it < 5 && !(mengerJS(p, it + 1) >= d)) mono = false;
  }
  rngPop();
  check('スポンジの距離 ≥ 元の立方体の距離（くりぬくだけで、ふくらまない。2000 点、0〜5 回）', geBox);
  check('外側の箱の外では距離 ≥ 0（' + nOut + ' 点）', outside && nOut > 500);
  check('距離は大きすぎない：残っている立方体の 12 本の辺までの距離以下（2000 点）', edgeOk);
  check('回数を 1 回増やすと、距離は減らない（穴が増えるだけ）', mono);
  check('中心は穴（1 回以上で距離 > 0）、角のすぐ内側は中身（どの回数でも距離 ≤ 0）', [1, 2, 3, 4, 5].every((it) => mengerJS([0, 0, 0], it) > 0) && [0, 1, 2, 3, 4, 5].every((it) => mengerJS([0.999, 0.999, 0.999], it) <= 0));
  let de3 = (p) => mengerJS(p, 3), hitA = traceRay([0.99, 0.99, -3], [0, 0, 1], de3, 128, 10), passC = traceRay([0, 0, -3], [0, 0, 1], de3, 128, 10), box0 = traceRay([0, 0, -3], [0, 0, 1], (p) => mengerJS(p, 0), 128, 10);
  check('3 回：角に近い所へ向かう光線は面 z = −1 に t = 2 で当たり（2e-3）、中心の穴を通る光線は当たらない（0 回なら t = 2 で当たる）', hitA.hit && near(hitA.t, 2, 2e-3) && !passC.hit && box0.hit && near(box0.t, 2, 1e-4));
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS12));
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
// ---- 3D のベクトル（[x, y, z] の配列）と 3D の距離関数。同じ式の GLSL 版が glslSdf3()
function v3add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function v3sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function v3mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function v3dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function v3len(a) { return Math.hypot(a[0], a[1], a[2]); }
function v3norm(a) { let L = v3len(a) || 1; return [a[0] / L, a[1] / L, a[2] / L]; }
function v3cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function sdBall3(p, r) { return v3len(p) - r; }                                               // 球
function sdBlock3(p, bx, by, bz) {                                                            // 箱（半分の大きさ bx, by, bz）
  let qx = Math.abs(p[0]) - bx, qy = Math.abs(p[1]) - by, qz = Math.abs(p[2]) - bz;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, Math.max(qy, qz)), 0);
}
function sdTorus3(p, R, r) { return Math.hypot(Math.hypot(p[0], p[2]) - R, p[1]) - r; }        // 輪（ドーナツ）
function camRayDir(ro, ta, u, v, fl) {  // カメラ ro が ta を見るときの、画面の点 (u, v) を通る光線の向き（fl = 焦点距離）
  let f = v3norm(v3sub(ta, ro)), r = v3norm(v3cross(f, [0, 1, 0])), up = v3cross(r, f);
  return v3norm(v3add(v3add(v3mul(r, u), v3mul(up, v)), v3mul(f, fl)));
}
function glslSdf3() { return `
  float sdBall3(vec3 p, float r) { return length(p) - r; }
  float sdBlock3(vec3 p, vec3 b) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
  }
  float sdTorus3(vec3 p, float R, float r) { return length(vec2(length(p.xz) - R, p.y)) - r; }
  vec3 camRayDir(vec3 ro, vec3 ta, vec2 uv, float fl) {
    vec3 f = normalize(ta - ro);
    vec3 r = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
    vec3 u = cross(r, f);
    return normalize(uv.x * r + uv.y * u + fl * f);
  }
`; }
// ---- スフィアトレーシング：今いる点の距離の値 d だけ進めば、どの物体にもぶつからない → くり返して表面に近づく
// de(p) は 3D の距離関数。当たりの判定は d < 1e-4 + 5e-4·t（遠いほど少しゆるく）
function traceRay(ro, rd, de, maxSteps, tMax) {
  let t = 0;
  for (let i = 0; i < 128; i++) {
    if (i >= maxSteps) break;
    let d = de(v3add(ro, v3mul(rd, t)));
    if (d < 1e-4 + 5e-4 * t) return { hit: true, t: t, steps: i + 1 };
    t += d;
    if (t > tMax) return { hit: false, t: t, steps: i + 1 };
  }
  return { hit: false, t: t, steps: maxSteps };
}
function estNormal(p, de) {            // 法線 = 距離関数の傾き（勾配）。x・y・z の両側の差で求める
  let e = 1e-3;
  return v3norm([de([p[0] + e, p[1], p[2]]) - de([p[0] - e, p[1], p[2]]), de([p[0], p[1] + e, p[2]]) - de([p[0], p[1] - e, p[2]]), de([p[0], p[1], p[2] + e]) - de([p[0], p[1], p[2] - e])]);
}
function softShadowJS(ro, rd, de, k) {  // やわらかい影：光へ向かう途中で、物にどれだけ近づいたか（近いほど暗い）
  let res = 1, t = 0.02;
  for (let i = 0; i < 48; i++) {
    let h = de(v3add(ro, v3mul(rd, t)));
    res = Math.min(res, (k * h) / t); t += clampv(h, 0.02, 0.4);
    if (res < 0.001 || t > 12) break;
  }
  return clampv(res, 0, 1);
}
function calcAOJS(p, n, de) {           // アンビエント・オクルージョン：法線の向きに少し進んだ点が、物にどれだけ近いか
  let occ = 0, sca = 1;
  for (let i = 0; i < 5; i++) { let h = 0.01 + (0.12 * i) / 4, d = de(v3add(p, v3mul(n, h))); occ += (h - d) * sca; sca *= 0.95; }
  return clampv(1 - 3 * occ, 0, 1);
}
// GLSL 版。この文字列の前に float mapScene(vec3 p) を書いておくこと
function glslTrace() { return `
  float gLastT;                               // 当たらなかったときに、最後に進んでいた距離
  float traceRay(vec3 ro, vec3 rd, int maxSteps, float tMax, out float nSteps) {
    float t = 0.0;
    nSteps = 0.0;
    for (int i = 0; i < 128; i++) {
      if (i >= maxSteps) break;
      float d = mapScene(ro + rd * t);
      nSteps += 1.0;
      if (d < 1e-4 + 5e-4 * t) return t;
      t += d;
      if (t > tMax) break;
    }
    gLastT = t;
    return -1.0;
  }
  vec3 estNormal(vec3 p) {
    vec2 e = vec2(1e-3, 0.0);
    return normalize(vec3(mapScene(p + e.xyy) - mapScene(p - e.xyy), mapScene(p + e.yxy) - mapScene(p - e.yxy), mapScene(p + e.yyx) - mapScene(p - e.yyx)));
  }
  float softShadow(vec3 ro, vec3 rd, float k) {
    float res = 1.0;
    float t = 0.02;
    for (int i = 0; i < 48; i++) {
      float h = mapScene(ro + rd * t);
      res = min(res, k * h / t);
      t += clamp(h, 0.02, 0.4);
      if (res < 0.001 || t > 12.0) break;
    }
    return clamp(res, 0.0, 1.0);
  }
  float calcAO(vec3 p, vec3 n) {
    float occ = 0.0;
    float sca = 1.0;
    for (int i = 0; i < 5; i++) {
      float h = 0.01 + 0.12 * float(i) / 4.0;
      float d = mapScene(p + h * n);
      occ += (h - d) * sca;
      sca *= 0.95;
    }
    return clamp(1.0 - 3.0 * occ, 0.0, 1.0);
  }
`; }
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
