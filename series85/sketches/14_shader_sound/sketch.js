// ============================================
// 14 音と同期するシェーダー 🔊 ─ 小さなシンセで、種から決めた 16 音のメロディをくり返し鳴らす。鳴っている音を Web Audio の
// AnalyserNode で測り、音量（波の 2 乗平均 RMS）と高さ（周波数のいちばん大きな山）をユニフォームとしてシェーダーに渡す。
// 音量で花の形がふくらみ、高さで花びらの数と色が変わる。音が鳴るたびに輪が広がる。音を出す前は、楽譜から計算した値で動く
// クリック 音を出す（音量は小さめ）/ スペース 演奏 止める ⇔ 続ける / ↑↓ テンポ / N 種（メロディ）
// ============================================

const FS14 = glslTop() + `
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uLevel;      // 音量（0〜1）
  uniform float uPitch;      // 高さ（0〜1：200 Hz〜800 Hz を対数で）
  uniform float uSince;      // 最後の音からの時間（秒）
  void main() {
    vec2 p = (vUv * uRes - 0.5 * uRes) / uRes.y * 2.4;
    float r = length(p);
    float a = atan(p.y, p.x);
    float petals = 3.0 + floor(uPitch * 6.0 + 0.5);                          // 高い音ほど花びらが多い
    float R = 0.45 * (1.0 + 0.6 * uLevel) + 0.1 * (1.0 + uLevel) * cos(petals * a + uTime);
    float d = (r - R) * 0.8;                                                 // 花のふちまでの「およその」距離
    vec3 hue = mix(vec3(0.25, 0.85, 1.0), vec3(1.0, 0.62, 0.22), uPitch);    // 低い音 = シアン、高い音 = アンバー
    vec3 col = vec3(0.03, 0.045, 0.13) + 0.05 * hue * (1.0 + cos(40.0 * r - 4.0 * uTime));
    float ring = abs(r - 0.25 - uSince * 1.4) - 0.01;                        // 音が鳴るたびに広がる輪
    col += hue * 0.8 * exp(-2.5 * uSince) * (1.0 - smoothstep(0.0, 0.01, ring));
    col = mix(col, hue * (0.55 + 0.6 * uLevel), 1.0 - smoothstep(-0.01, 0.01, d));
    col = mix(col, vec3(1.0), (1.0 - smoothstep(0.0, 0.012, abs(d))) * 0.8);
    col += hue * 0.25 * uLevel * exp(-3.0 * max(d, 0.0));                    // まわりの光
    gl_FragColor = vec4(col, 1.0);
  }
`;
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79];   // ★ 使う音（5 音音階、69 = ラ 440 Hz）
const TEMPOS = [72, 96, 120, 144];                        // ★ テンポ（1 分に 4 分音符いくつ）。1 音は 8 分音符
let prog = null, seedv = 6, melody = [], stepNo = -1, stepClock = 0, tempoIdx = 1, playOn = true, tNow = 0;
let lastOnset = -10, lastNote = null, levelNow = 0, pitchHz = 0, measured = false, timeBuf = null, freqBuf = null;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS14);
  selfTest();
  newSeed(seedv);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeMelody(sd) {              // 16 拍：音の番号か null（休み）。乱数を決まった順に引く
  seedRng(sd); let out = [], idx = 4;
  for (let i = 0; i < 16; i++) {
    if (rnd() < 0.2) { out.push(null); continue; }
    idx = clampv(idx + rndInt(5) - 2, 0, SCALE.length - 1);   // となりに近い音へ歩く
    out.push(SCALE[idx]);
  }
  return out;
}
function newSeed(sd) { seedv = sd; melody = makeMelody(sd); stepNo = -1; }
function pitchNorm(f) { return clampv(Math.log2(Math.max(f, 1) / 200) / 2, 0, 1); }   // 200 Hz → 0、800 Hz → 1
function envLevel(since) { return since < 0 ? 0 : Math.exp(-6 * since); }            // 楽譜から計算する音量（音を出す前に使う）
function dftMag(x) {                   // 離散フーリエ変換の大きさ（そのまま計算：N² 回）。0〜N/2 番
  let N = x.length, out = [];
  for (let k = 0; k <= N / 2; k++) { let re = 0, im = 0; for (let n = 0; n < N; n++) { re += x[n] * Math.cos((2 * Math.PI * k * n) / N); im -= x[n] * Math.sin((2 * Math.PI * k * n) / N); } out.push(Math.hypot(re, im)); }
  return out;
}

function draw() {
  background(...BG);
  let dt = deltaTime / 1000; tNow += dt;
  if (playOn) {                          // ---- 演奏：8 分音符ごとに次の拍へ
    stepClock += dt; let stepLen = 30 / TEMPOS[tempoIdx];
    if (stepNo < 0 || stepClock >= stepLen) {
      stepClock = stepNo < 0 ? 0 : stepClock - stepLen; stepNo = (stepNo + 1) % 16;
      let m = melody[stepNo];
      if (m !== null) { lastOnset = tNow; lastNote = m; playTone(midiHz(m), 0.5, Math.min(0.6, stepLen * 1.6), 'triangle'); playTone(midiHz(m) / 2, 0.25, Math.min(0.6, stepLen * 1.6), 'sine'); }
    }
  }
  // ---- 音を測る（音を出す前は、楽譜から計算した値）
  measured = !!(analyserNode && audioCtx && audioCtx.state === 'running');
  if (measured) {
    if (!timeBuf) { timeBuf = new Float32Array(analyserNode.fftSize); freqBuf = new Float32Array(analyserNode.frequencyBinCount); }
    analyserNode.getFloatTimeDomainData(timeBuf); analyserNode.getFloatFrequencyData(freqBuf);
    let rms = rmsOf(timeBuf), mags = Array.from(freqBuf, (db) => Math.pow(10, db / 20)), b = peakBin(mags.slice(0, 200));
    levelNow = mixv(levelNow, clampv(rms / 0.02, 0, 1), 0.3);
    if (rms > 0.002) pitchHz = (b * audioCtx.sampleRate) / analyserNode.fftSize;
  } else {
    levelNow = envLevel(tNow - lastOnset); pitchHz = lastNote ? midiHz(lastNote) : 0;
  }
  let pn = pitchNorm(pitchHz || 200);
  fullRect(prog, (s) => { s.setUniform('uTime', tNow); s.setUniform('uLevel', levelNow); s.setUniform('uPitch', pn); s.setUniform('uSince', Math.min(10, tNow - lastOnset)); });
  hudBegin();
  hudTitle('音と同期するシェーダー：音量と高さをユニフォームに', 'クリック 音を出す（音量は小さめ）　スペース 演奏 止める ⇔ 続ける　↑↓ テンポ　N 種（メロディ）');
  hudPanel(20, height - 176, 560, 146);
  hudNote(measured ? '測っている：AnalyserNode の波形と周波数から' : '音はまだ出ていない（クリックで出す）：楽譜から計算した値で動いている', 36, height - 146, measured ? GRN : AMB, 13);
  hudNote('音量 uLevel = ' + fmtN(levelNow, 2) + '　高さ ' + fmtN(pitchHz, 0) + ' Hz → uPitch = ' + fmtN(pn, 2), 36, height - 120, CYAN, 15);
  hudNote('楽譜の音：' + (lastNote ? lastNote + ' 番 = ' + fmtN(midiHz(lastNote), 1) + ' Hz' : '—') + '　テンポ ' + TEMPOS[tempoIdx] + '　種 ' + seedv + (playOn ? '' : '（止めている）'), 36, height - 94, INK, 13);
  hudNote('周波数の山の位置 = 山の番号 × 標本化周波数 ÷ 2048（1 目もり ≈ 23 Hz）', 36, height - 68, DIMC, 12);
  hudNote('高さ 200 Hz → 0、400 Hz → 0.5、800 Hz → 1（対数）　花びら = 3 + round(6·uPitch)', 36, height - 46, DIMC, 12);
  let bx = width - 470, by = height - 120;   // ---- 右下：16 拍の楽譜
  hudPanel(bx - 14, by - 70, 450, 110);
  hudNote('メロディ（16 拍、種 ' + seedv + '）', bx, by - 48, INK, 12);
  for (let i = 0; i < 16; i++) {
    let m = melody[i], x = bx + i * 26, h = m === null ? 0 : 8 + (SCALE.indexOf(m) / (SCALE.length - 1)) * 40;
    hudG.noStroke(); hudG.fill(...(i === stepNo ? AMB : m === null ? LINEC : CYAN)); hudG.rect(x, by + 20 - h, 20, Math.max(3, h), 3);
  }
  hudEnd();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === ' ') playOn = !playOn;
  if (key === UP_ARROW) tempoIdx = Math.min(TEMPOS.length - 1, tempoIdx + 1);
  if (key === DOWN_ARROW) tempoIdx = Math.max(0, tempoIdx - 1);
  if (key === 'n' || key === 'N') newSeed(seedv + 1);
  return false;
}

// やってみよう
// 1. N でメロディを変えて、花びらの数が音の高さで変わるのを見よう（低い音 = 少ない、高い音 = 多い）
// 2. シェーダーの 0.6 * uLevel を 2.0 * uLevel にすると、音量でもっと大きくふくらむ
// 3. SCALE を別の音の並び（例：[60, 62, 64, 65, 67, 69, 71, 72]）にすると、雰囲気はどう変わる？
// 4. 輪の速さ uSince * 1.4 をテンポに合わせて変えてみよう

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  check('音の番号 → 周波数：69 番 = 440 Hz、81 番 = 880 Hz（1 オクターブ上は 2 倍）、57 番 = 220 Hz', near(midiHz(69), 440, 1e-9) && near(midiHz(81), 880, 1e-9) && near(midiHz(57), 220, 1e-9));
  let A = 0.3, sine = []; for (let n = 0; n < 4800; n++) sine.push(A * Math.sin((2 * Math.PI * 500 * n) / 48000));
  check('振幅 0.3 のサイン波（ちょうど 50 周期）の RMS = 0.3/√2（1e-12）', near(rmsOf(sine), A / Math.SQRT2, 1e-12));
  let N = 1024, sr = 48000, x = []; for (let n = 0; n < N; n++) x.push(Math.sin((2 * Math.PI * 440 * n) / sr));
  let pk = peakBin(dftMag(x)), fEst = (pk * sr) / N;
  check('440 Hz のサイン波を DFT すると、いちばん大きな山は 440 Hz から 1 目もり（' + fmtN(sr / N, 1) + ' Hz）以内：' + fmtN(fEst, 1) + ' Hz', Math.abs(fEst - 440) <= sr / N);
  let m1 = makeMelody(17), m2 = makeMelody(17), m3 = makeMelody(18);
  check('同じ種なら同じメロディ、ちがう種ならちがう。音はどれも 5 音音階の中', JSON.stringify(m1) === JSON.stringify(m2) && JSON.stringify(m1) !== JSON.stringify(m3) && m1.every((m) => m === null || SCALE.includes(m)) && m1.some((m) => m !== null));
  let pnOk = SCALE.every((m) => pitchNorm(midiHz(m)) >= 0 && pitchNorm(midiHz(m)) <= 1);
  for (let i = 1; i < SCALE.length; i++) if (!(pitchNorm(midiHz(SCALE[i])) > pitchNorm(midiHz(SCALE[i - 1])))) pnOk = false;
  check('高さの値 uPitch：使う音はどれも 0〜1 で、高い音ほど大きい。400 Hz はちょうど 0.5', pnOk && near(pitchNorm(400), 0.5, 1e-12));
  let envOk = near(envLevel(0), 1) && envLevel(-1) === 0; for (let t = 0; t < 3; t += 0.01) if (!(envLevel(t + 0.01) < envLevel(t) && envLevel(t) <= 1)) envOk = false;
  check('楽譜から計算する音量：鳴った瞬間 1、そのあと減るだけ、鳴る前は 0', envOk);
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS14));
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
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, analyserNode = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER);
    analyserNode = audioCtx.createAnalyser(); analyserNode.fftSize = 2048; analyserNode.smoothingTimeConstant = 0.6;
    masterOut.connect(analyserNode); analyserNode.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, delay) {   // 1 つの音：やわらかく立ち上がって消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'sine'; o.frequency.setValueAtTime(clampv(freq, 40, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }   // 音の番号（69 = ラ 440 Hz）→ 周波数
function rmsOf(arr) { let s = 0; for (let v of arr) s += v * v; return arr.length ? Math.sqrt(s / arr.length) : 0; }
function peakBin(mag) { let b = 1; for (let i = 2; i < mag.length - 1; i++) if (mag[i] > mag[b]) b = i; return b; }   // いちばん大きい山（0 番＝直流は除く）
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
