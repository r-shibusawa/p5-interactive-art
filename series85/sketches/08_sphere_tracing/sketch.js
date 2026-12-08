// ============================================
// 08 レイマーチング（スフィアトレーシング）─ カメラから画素ごとに光線を出す。今いる点の距離関数の値 d は
// 「この半径の球の中には何もない」という保証なので、d だけ進んでよい。これをくり返すと表面にどんどん近づき、
// d がとても小さくなったら「当たった」。左下の図は、同じ計算を 2D の断面で 1 本だけ JS で描いたもの
// 1 色をつける / 2 かかった歩数 / 3 当たった距離 ／ ↑↓ 歩数の上限 ／ 左下の図の上でマウス 光線の向き ／ P カメラの回転 止める ⇔ 動かす
// ============================================

const FS08 = glslTop() + glslSdf3() + `
  uniform vec2 uRes;
  uniform float uAngle;
  uniform int uView;
  uniform int uMaxSteps;
  float mapScene(vec3 p) {                    // 場面全体の距離関数 = 物の距離関数の min
    float d = p.y;                                                   // 床（高さ 0 の平面）
    d = min(d, sdBall3(p - vec3(-1.2, 1.0, 0.0), 1.0));              // 球
    d = min(d, sdBlock3(p - vec3(1.4, 0.75, 0.3), vec3(0.75)));      // 箱
    d = min(d, sdTorus3(p - vec3(0.2, 0.3, -1.9), 0.7, 0.3));        // 輪
    return d;
  }
  float materialOf(vec3 p) {                  // いちばん近い物の番号（0 床、1 球、2 箱、3 輪）
    float d = p.y;
    float m = 0.0;
    float e = sdBall3(p - vec3(-1.2, 1.0, 0.0), 1.0);
    if (e < d) { d = e; m = 1.0; }
    e = sdBlock3(p - vec3(1.4, 0.75, 0.3), vec3(0.75));
    if (e < d) { d = e; m = 2.0; }
    e = sdTorus3(p - vec3(0.2, 0.3, -1.9), 0.7, 0.3);
    if (e < d) { m = 3.0; }
    return m;
  }
` + glslTrace() + `
  void main() {
    vec2 uv = (vUv * uRes - 0.5 * uRes) / uRes.y;
    vec3 ro = vec3(7.5 * sin(uAngle), 3.6, 7.5 * cos(uAngle));       // カメラの位置
    vec3 rd = camRayDir(ro, vec3(0.0, 0.7, 0.0), uv, 1.6);           // この画素の光線の向き
    float nSteps;
    float t = traceRay(ro, rd, uMaxSteps, 40.0, nSteps);
    vec3 sky = vec3(0.04, 0.06, 0.15) + 0.12 * vec3(0.2, 0.5, 1.0) * (1.0 - uv.y);
    vec3 col = sky;
    if (uView == 1) {                          // かかった歩数：紺 → シアン → アンバー → 白
      float s = nSteps / float(uMaxSteps);
      col = mix(vec3(0.03, 0.05, 0.2), vec3(0.2, 0.85, 1.0), smoothstep(0.0, 0.35, s));
      col = mix(col, vec3(1.0, 0.68, 0.25), smoothstep(0.35, 0.7, s));
      col = mix(col, vec3(1.0), smoothstep(0.7, 1.0, s));
    } else if (t > 0.0) {
      vec3 p = ro + rd * t;
      if (uView == 2) {
        col = vec3(1.0 - clamp(t / 16.0, 0.0, 1.0));                 // 近いほど白
      } else {
        vec3 n = estNormal(p);
        float lam = max(dot(n, normalize(vec3(0.6, 0.9, 0.4))), 0.0);
        float m = materialOf(p);
        vec3 base = m < 0.5 ? vec3(0.5, 0.54, 0.66) : (m < 1.5 ? vec3(0.25, 0.85, 1.0) : (m < 2.5 ? vec3(1.0, 0.68, 0.28) : vec3(0.8, 0.6, 1.0)));
        col = base * (0.18 + 0.82 * lam);
        col = mix(col, sky, 1.0 - exp(-0.002 * t * t));
      }
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;
const STEP_CHOICES = [4, 8, 16, 32, 64, 128];    // ★ 歩数の上限の候補
const VIEW_NAMES = ['色をつける（当たった点の法線で明るさ）', 'かかった歩数（白 = 上限まで使った）', '当たった距離 t（近いほど白）'];
let prog = null, viewNo = 0, stepIdx = 4, camA = 0.6, spinOn = true;
// ---- 左下の図：2D の断面（円 2 つと四角）で 1 本の光線を JS でたどる
const PAN = { x: 30, y: 0, w: 470, h: 290, x0: -0.6, x1: 7.0 };
function de2D(x, y) { return Math.min(sdDisk(x - 4.3, y - 1.2, 0.9), sdRect(x - 4.6, y + 1.15, 0.85, 0.55), sdDisk(x - 2.4, y + 0.45, 0.3)); }
function trace2D(dx, dy, maxSteps) {   // 原点から (dx, dy) の向きへ。通った円（中心と半径）の列
  let t = 0, out = [];
  for (let i = 0; i < maxSteps; i++) {
    let x = t * dx, y = t * dy, d = de2D(x, y); out.push([x, y, d]);
    if (d < 1e-3 || t > 9) break;
    t += d;
  }
  return out;
}

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS08, (s) => s.setUniform('uMaxSteps', 64));
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  background(...BG);
  if (spinOn) camA += 0.004;
  fullRect(prog, (s) => { s.setUniform('uAngle', camA); s.setUniform('uView', viewNo); s.setUniform('uMaxSteps', STEP_CHOICES[stepIdx]); });
  hudBegin();
  hudTitle('レイマーチング：距離の値だけ進むことをくり返す', '1 色 / 2 歩数 / 3 距離　↑↓ 歩数の上限　左下の図の上でマウス 光線の向き　P カメラの回転');
  hudPanel(width - 400, 14, 380, 92, 200);
  hudNote('見かた：' + VIEW_NAMES[viewNo], width - 386, 42, INK, 14);
  hudNote('歩数の上限 = ' + STEP_CHOICES[stepIdx] + '（少ないと遠くや輪郭で届かない）', width - 386, 66, CYAN, 13);
  hudNote('1 フレームの画素 ' + (width * height).toLocaleString() + ' 個が、同時に同じ main を実行', width - 386, 90, DIMC, 12);
  // ---- 左下：2D の断面で 1 本の光線
  PAN.y = height - PAN.h - 40; let sc = PAN.w / (PAN.x1 - PAN.x0), ox = PAN.x - PAN.x0 * sc, oy = PAN.y + PAN.h / 2;
  hudPanel(PAN.x - 10, PAN.y - 30, PAN.w + 20, PAN.h + 40, 245);
  hudNote('2D の断面で 1 本（JS で計算）', PAN.x, PAN.y - 10, INK, 13);
  let ctx = hudG.drawingContext; ctx.save(); ctx.beginPath(); ctx.rect(PAN.x, PAN.y, PAN.w, PAN.h); ctx.clip();   // 図の外にはみ出さない
  let ang = 0.05 + 0.28 * Math.sin(frameCount * 0.01);
  if (mouseX > PAN.x && mouseX < PAN.x + PAN.w && mouseY > PAN.y && mouseY < PAN.y + PAN.h) ang = Math.atan2(oy - mouseY, mouseX - ox);
  hudG.noStroke(); hudG.fill(AMB[0], AMB[1], AMB[2], 200);
  hudG.circle(ox + 4.3 * sc, oy - 1.2 * sc, 1.8 * sc); hudG.rect(ox + (4.6 - 0.85) * sc, oy - (-1.15 + 0.55) * sc, 1.7 * sc, 1.1 * sc); hudG.circle(ox + 2.4 * sc, oy + 0.45 * sc, 0.6 * sc);
  let path = trace2D(Math.cos(ang), Math.sin(ang), STEP_CHOICES[stepIdx]), last = path[path.length - 1];
  hudG.noFill();
  for (let [x, y, d] of path) { hudG.stroke(CYAN[0], CYAN[1], CYAN[2], 150); hudG.strokeWeight(1.2); hudG.circle(ox + x * sc, oy - y * sc, 2 * Math.max(0, d) * sc); }
  hudG.stroke(...INK); hudG.strokeWeight(1.5); hudG.line(ox, oy, ox + Math.cos(ang) * 9 * sc, oy - Math.sin(ang) * 9 * sc);
  hudG.noStroke(); hudG.fill(...CYAN); for (let [x, y] of path) hudG.circle(ox + x * sc, oy - y * sc, 6);
  hudG.fill(...INK); hudG.circle(ox, oy, 10);
  ctx.restore();
  let hit = last[2] < 1e-3;
  hudNote('歩数 ' + path.length + '　' + (hit ? '当たった t = ' + fmtN(Math.hypot(last[0], last[1]), 3) : '当たらない（上限か遠すぎ）'), PAN.x + 200, PAN.y - 10, hit ? GRN : CORAL, 13);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '3') viewNo = +key - 1;
  if (key === UP_ARROW) stepIdx = Math.min(STEP_CHOICES.length - 1, stepIdx + 1);
  if (key === DOWN_ARROW) stepIdx = Math.max(0, stepIdx - 1);
  if (key === 'p' || key === 'P') spinOn = !spinOn;
  return false;
}

// やってみよう
// 1. 2 で歩数を見よう。物のふちをかすめる光線ほど歩数が多い（小さな円をたくさん重ねる）。左下の図で確かめる
// 2. ↓ で上限を 4 や 8 にすると、遠くの床や輪郭が欠ける。なぜ？
// 3. mapScene に自分の物を足そう（例：sdBall3(p - vec3(0.0, 2.5, 0.0), 0.4) を min で）
// 4. 判定の 1e-4 + 5e-4 * t を大きくすると速くなるが、表面がぼこぼこになる

// ---- 自己テスト（JS の同じレイマーチャで）
function selfTest() {
  selfTestResults = [];
  let unit = (p) => sdBall3(p, 1), boxU = (p) => sdBlock3(p, 1, 1, 1);
  let a = traceRay([0, 0, -3], [0, 0, 1], unit, 128, 40);
  check('距離 3 から単位球へまっすぐ：当たって t = 2（1e-4）', a.hit && near(a.t, 2, 1e-4));
  let b = traceRay([0, 0, -3], [0, 0, -1], unit, 128, 40);
  check('反対向き（球から遠ざかる）光線は当たらない', !b.hit && b.t > 40);
  let c = traceRay([0, 0, -3], [0, 0, 1], boxU, 128, 40);
  check('距離 3 から一辺 2 の箱へまっすぐ：t = 2（1e-4）', c.hit && near(c.t, 2, 1e-4));
  let g = traceRay([0.9, 0, -3], [0, 0, 1], unit, 128, 40), tq = 3 - Math.sqrt(1 - 0.9 * 0.9);
  check('ふちに近い光線（x = 0.9）：t は 2 次方程式の解 3 − √(1 − 0.9²) の手前 5e-3 以内（越えない）、歩数は真正面より多い', g.hit && g.t <= tq + 1e-12 && tq - g.t < 5e-3 && g.steps > a.steps + 2);
  let sceneJS = (p) => Math.min(p[1], sdBall3(v3sub(p, [-1.2, 1, 0]), 1), sdBlock3(v3sub(p, [1.4, 0.75, 0.3]), 0.75, 0.75, 0.75), sdTorus3(v3sub(p, [0.2, 0.3, -1.9]), 0.7, 0.3));
  rngPush(808); let noPass = true, hits = 0;
  for (let i = 0; i < 200; i++) {        // 1 歩ずつたどって、どの点も物の外（d ≥ 0）にあること
    let ro = [rndRange(-6, 6), rndRange(2, 4), rndRange(5, 7)], rd = camRayDir(ro, [rndRange(-2, 2), rndRange(0, 1.5), rndRange(-2, 2)], 0, 0, 1), t = 0;
    for (let k = 0; k < 128; k++) { let d = sceneJS(v3add(ro, v3mul(rd, t))); if (d < -1e-9) noPass = false; if (d < 1e-4 + 5e-4 * t) { hits++; break; } t += d; if (t > 40) break; }
  }
  rngPop();
  check('場面に向けた 200 本の光線：どの歩みの点も物の外（突き抜けない）、ほとんどが当たる', noPass && hits >= 190);
  let cL = Math.hypot(2.4, 0.45), p2 = trace2D(2.4 / cL, -0.45 / cL, 128), e2 = p2[p2.length - 1];
  check('左下の 2D の図：小さい円（中心 (2.4, −0.45)、半径 0.3）の中心へ向かう光線は t = 中心までの長さ − 0.3 で当たる（1e-3）', e2[2] < 1e-3 && near(Math.hypot(e2[0], e2[1]), cL - 0.3, 1e-3));
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS08));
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
