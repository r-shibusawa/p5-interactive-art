// ============================================
// 09 光と影 ─ 表面の向き（法線 n）は、距離関数の傾き。x・y・z を少しずつずらした差で求める。
// 拡散光（ランバート）= max(n·L, 0)：光に正面を向くほど明るい。鏡面反射 = 光を n で折り返した向き R が目の向き V に近いほど光る。
// 影 = 表面から光の方へもう一度レイマーチングして、何かに当たったら光が届かない（光の性質はシリーズ 36 で）
// 1 法線を色で / 2 拡散光 / 3 + 鏡面反射 / 4 + 影 ／ マウス 光の向き（横 = 方位、縦 = 高さ）／ P カメラの回転 止める ⇔ 動かす
// ============================================

const FS09 = glslTop() + glslSdf3() + `
  uniform vec2 uRes;
  uniform float uAngle;
  uniform int uLook;
  uniform vec3 uLight;      // 光の来る向き（単位ベクトル）
  float mapScene(vec3 p) {
    float d = p.y;                                                        // 床
    d = min(d, sdBall3(p - vec3(0.0, 1.0, 0.0), 1.0));                    // 球
    d = min(d, sdBlock3(p - vec3(2.1, 0.6, 0.6), vec3(0.6)));             // 箱
    d = min(d, sdTorus3(p - vec3(-2.0, 0.3, 0.6), 0.65, 0.3));            // 輪
    d = min(d, sdBlock3(p - vec3(0.3, 1.4, -2.2), vec3(1.4, 1.4, 0.12))); // 後ろの壁
    return d;
  }
  float materialOf(vec3 p) {
    float d = p.y;
    float m = 0.0;
    float e = sdBall3(p - vec3(0.0, 1.0, 0.0), 1.0);
    if (e < d) { d = e; m = 1.0; }
    e = sdBlock3(p - vec3(2.1, 0.6, 0.6), vec3(0.6));
    if (e < d) { d = e; m = 2.0; }
    e = sdTorus3(p - vec3(-2.0, 0.3, 0.6), 0.65, 0.3);
    if (e < d) { d = e; m = 3.0; }
    e = sdBlock3(p - vec3(0.3, 1.4, -2.2), vec3(1.4, 1.4, 0.12));
    if (e < d) { m = 4.0; }
    return m;
  }
` + glslTrace() + `
  void main() {
    vec2 uv = (vUv * uRes - 0.5 * uRes) / uRes.y;
    vec3 ro = vec3(9.5 * sin(uAngle), 4.4, 9.5 * cos(uAngle));
    vec3 rd = camRayDir(ro, vec3(0.0, 0.6, 0.0), uv, 1.8);
    float nSteps;
    float t = traceRay(ro, rd, 128, 40.0, nSteps);
    vec3 col = vec3(0.04, 0.06, 0.15) + 0.1 * vec3(0.2, 0.5, 1.0) * (1.0 - uv.y);
    if (t > 0.0) {
      vec3 p = ro + rd * t;
      vec3 n = estNormal(p);
      if (uLook == 0) {
        col = 0.5 + 0.5 * n;                                  // 法線の x, y, z をそのまま赤・緑・青に
      } else {
        float m = materialOf(p);
        vec3 base = m < 0.5 ? vec3(0.55, 0.58, 0.7) : (m < 1.5 ? vec3(0.25, 0.85, 1.0) : (m < 2.5 ? vec3(1.0, 0.66, 0.26) : (m < 3.5 ? vec3(0.8, 0.6, 1.0) : vec3(0.6, 0.62, 0.75))));
        float dif = max(dot(n, uLight), 0.0);                 // 拡散光（ランバート）
        vec3 R = reflect(-uLight, n);                         // 光を法線で折り返した向き
        float spe = pow(max(dot(R, -rd), 0.0), 40.0);         // 鏡面反射（フォン）
        float sha = 1.0;
        if (uLook >= 3) {                                     // 影：光の方へもう一度レイマーチング
          float s2;
          if (traceRay(p + n * 0.01, uLight, 64, 20.0, s2) > 0.0) sha = 0.0;
        }
        col = base * (0.12 + 0.88 * dif * sha);
        if (uLook >= 2) col += vec3(1.0) * spe * sha * 0.8;
      }
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;
const LOOK_NAMES = ['法線を色で（x → 赤、y → 緑、z → 青）', '拡散光：max(n·L, 0)', '拡散光 + 鏡面反射：max(R·V, 0)^40', '拡散光 + 鏡面反射 + 影（光の方へもう一度）'];
let prog = null, lookNo = 3, camA = 0.5, spinOn = true;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS09, (s) => s.setUniform('uLight', [0, 1, 0]));
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function lightDir() {                  // マウスの横 = 方位、縦 = 高さ（まだ動かしていなければ右上から）
  let az = mouseX === 0 && mouseY === 0 ? 0.9 : (clampv(mouseX / width, 0, 1) - 0.5) * 2 * Math.PI;
  let el = mouseX === 0 && mouseY === 0 ? 0.75 : 0.08 + (1 - clampv(mouseY / height, 0, 1)) * 1.4;
  return [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
}
function sceneJS(p) { return Math.min(p[1], sdBall3(v3sub(p, [0, 1, 0]), 1), sdBlock3(v3sub(p, [2.1, 0.6, 0.6]), 0.6, 0.6, 0.6), sdTorus3(v3sub(p, [-2, 0.3, 0.6]), 0.65, 0.3), sdBlock3(v3sub(p, [0.3, 1.4, -2.2]), 1.4, 1.4, 0.12)); }
function reflectJS(I, n) { return v3sub(I, v3mul(n, 2 * v3dot(n, I))); }   // GLSL の reflect

function draw() {
  background(...BG);
  if (spinOn) camA += 0.003;
  let L = lightDir();
  fullRect(prog, (s) => { s.setUniform('uAngle', camA); s.setUniform('uLook', lookNo); s.setUniform('uLight', L); });
  hudBegin();
  hudTitle('光と影：法線・拡散光・鏡面反射・影', '1 法線 / 2 拡散光 / 3 + 鏡面反射 / 4 + 影　マウス 光の向き（横 = 方位、縦 = 高さ）　P カメラの回転');
  hudPanel(20, height - 150, 520, 120);
  hudNote((lookNo + 1) + '. ' + LOOK_NAMES[lookNo], 36, height - 120, INK, 15);
  hudNote('光の向き L = (' + L.map((v) => fmtN(v, 2)).join(', ') + ')　高さ ' + fmtN((Math.asin(L[1]) * 180) / Math.PI, 0) + '°', 36, height - 94, CYAN, 14);
  hudNote('法線 n = 距離関数の傾き ≈ (d(p+εx) − d(p−εx), …) を長さ 1 に', 36, height - 70, DIMC, 13);
  hudNote('影の光線も同じレイマーチング（1 画素で 2 回）', 36, height - 48, DIMC, 13);
  let cx = width - 110, cy = height - 140;   // ---- 右下：光の向きの目印（上から見た図 + 高さ）
  hudPanel(cx - 80, cy - 80, 160, 170);
  hudG.noFill(); hudG.stroke(...LINEC); hudG.circle(cx, cy, 120);
  hudG.stroke(...AMB); hudG.strokeWeight(2); hudG.line(cx, cy, cx + L[0] * 60, cy + L[2] * 60);
  hudG.noStroke(); hudG.fill(...AMB); hudG.circle(cx + L[0] * 60, cy + L[2] * 60, 12);
  hudNote('光（上から見た図）', cx - 66, cy + 80, DIMC, 11);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '4') lookNo = +key - 1;
  if (key === 'p' || key === 'P') spinOn = !spinOn;
  return false;
}

// やってみよう
// 1. 1 の法線の色を見よう。上を向いた面は緑、右を向いた面は赤になるのはなぜ？
// 2. pow(…, 40.0) の 40.0 を 5.0 や 200.0 にすると、光の点の大きさはどう変わる？
// 3. マウスを下に動かして光を低くすると、影はどう伸びる？
// 4. estNormal の e（1e-3）を 0.3 にすると、角がぼやけて見える。なぜ？

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  let unit = (p) => sdBall3(p, 1);
  rngPush(909); let radial = true, unitLen = true;
  for (let i = 0; i < 200; i++) {
    let dir = v3norm([rndRange(-1, 1), rndRange(-1, 1), rndRange(-1, 1)]), n = estNormal(dir, unit);
    if (v3len(v3sub(n, dir)) > 1e-3) radial = false;
    let q = [rndRange(-4, 4), rndRange(0, 3), rndRange(-4, 4)]; if (!near(v3len(estNormal(q, sceneJS)), 1, 1e-9)) unitLen = false;
  }
  rngPop();
  check('単位球の表面 200 点で、差で求めた法線 = 中心から外への向き（1e-3）', radial);
  check('場面の 200 点で、法線の長さは 1（1e-9）', unitLen);
  let nf = estNormal([4.5, 0, 3.5], sceneJS);
  check('物から離れた床の上の法線 = 真上 (0, 1, 0)（1e-6）', v3len(v3sub(nf, [0, 1, 0])) < 1e-6);
  rngPush(910); let refl = true;
  for (let i = 0; i < 500; i++) {
    let n = v3norm([rndRange(-1, 1), rndRange(-1, 1), rndRange(-1, 1)]), Lv = v3norm([rndRange(-1, 1), rndRange(-1, 1), rndRange(-1, 1)]), R = reflectJS(v3mul(Lv, -1), n);
    if (!near(v3len(R), 1, 1e-12) || !near(v3dot(R, n), v3dot(Lv, n), 1e-12)) refl = false;   // 長さ 1、入る角 = 出る角
  }
  rngPop();
  check('反射の向き R：長さ 1 で、法線との角度は光と同じ（入る角 = 出る角、500 通り）', refl);
  let under = traceRay([0, 0.01, 0.3], [0, 1, 0], sceneJS, 64, 20), open = traceRay([4.5, 0.01, 3.5], [0, 1, 0], sceneJS, 64, 20);
  check('影：球の真下の床から真上へ → 球に当たる（t = 1 − √(1 − 0.3²) − 0.01）、離れた床から真上へ → 当たらない（光が届く）', under.hit && near(under.t, 1 - Math.sqrt(1 - 0.3 * 0.3) - 0.01, 1e-3) && !open.hit);
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS09));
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
