// ============================================
// 13 ドップラーで血流を聞く 🔊 ─ 動いている血液の粒（赤血球）から跳ね返る超音波は、周波数が少しずれる：
//   Δf = 2 · f · v · cos θ / c　（f = 出した周波数、v = 血液の速さ、θ = 音の線と流れの角度、c = 1540 m/s）
// 2 がつくのは「受けるとき」と「跳ね返すとき」の 2 回ずれるから。ずれは数百 Hz〜数 kHz で、ちょうど耳に聞こえる。
// θ = 90° だと cos θ = 0 で、流れていても ずれは 0（聞こえない）
// クリック 音を始める（音量は小さめ）　← → 角度　↑↓ 速さ　F 周波数　スペース 脈打つ／一定　M ざわざわ／純音　Q 音を消す　R 最初から
// ============================================

const CSND = 1540;                       // 音速 [m/s]
const FLIST13 = [2, 4, 8];               // ★ 出す周波数 [MHz]
const BEAT13 = 0.9;                      // 脈の間かく [秒]（模型）
const NH13 = 260, NF13 = 120;            // ずれの記録：横 260 列（約 5 秒）、たて 120
let deg13 = 60, speed13 = 0.5, if13 = 1, beat13 = true, tone13 = false, mute13 = false, clock13 = 0, cells13 = [], hist13 = [], acc13 = 0, gSpec13, grain13 = null;
let src13 = null, lpf13 = null, gn13 = null, osc13 = null, gt13 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gSpec13 = grayNew(NH13, NF13); seedRng(1300); cells13 = []; for (let k = 0; k < 170; k++) cells13.push({ x: rnd(), y: rndRange(-0.95, 0.95) }); grain13 = Float64Array.from({ length: 4096 }, () => 0.35 + 0.65 * rnd());
  for (let k = 0; k < NH13; k++) { clock13 += 1 / 50; hist13.push(peakSpeed(clock13)); }
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function shiftHz(fMHz, v, deg) { return (2 * fMHz * 1e6 * v * Math.cos((deg * Math.PI) / 180)) / CSND; }
function exactShift(fMHz, v, deg) { let u = (v * Math.cos((deg * Math.PI) / 180)) / CSND; return fMHz * 1e6 * ((1 + u) / (1 - u) - 1); }   // 2 回ぶんの正確な式（受ける側が動く + 出す側が動く）
function pulseShape(t) { let p = (t % BEAT13) / BEAT13; return 0.25 + 0.75 * Math.exp(-(((p - 0.18) / 0.09) ** 2)) + 0.12 * Math.exp(-(((p - 0.5) / 0.1) ** 2)); }   // 脈の形（模型）
function peakSpeed(t) { return speed13 * (beat13 ? pulseShape(t) : 1); }  // 管の真ん中の速さ
function topHz() { let m = Math.abs(shiftHz(FLIST13[if13], speed13, deg13)) * 1.15; for (let q of [500, 1000, 2000, 4000, 8000, 16000, 32000]) if (m <= q) return q; return 32000; }

function draw() {
  roomBg();
  hudTitle('ドップラーで血流を聞く：Δf = 2 f v cos θ / c', 'クリック 音を始める　← → 角度　↑↓ 速さ　F 周波数　スペース 脈打つ／一定　M ざわざわ／純音　Q 音を消す　R 最初から');
  let dt = Math.min(deltaTime, 50) / 1000; clock13 += dt; acc13 += dt * 50; let v = peakSpeed(clock13), f = FLIST13[if13]; while (acc13 >= 1) { hist13.push(v); if (hist13.length > NH13) hist13.shift(); acc13 -= 1; }
  let hz = shiftHz(f, v, deg13), hzTop = shiftHz(f, speed13, deg13); updateSound(hz);
  // ---- 左：血管と探触子
  let x0 = 50, w = width * 0.44, vy = 440, vr = 62, cx = x0 + w / 2, a = (deg13 * Math.PI) / 180; noStroke(); fill(60, 44, 50); rect(x0, 130, w, height - 330, 8); fill(110, 40, 48); rect(x0, vy - vr, w, 2 * vr); stroke(214, 130, 130); strokeWeight(4); line(x0, vy - vr, x0 + w, vy - vr); line(x0, vy + vr, x0 + w, vy + vr);
  for (let c of cells13) { let u = v * (1 - c.y * c.y); c.x = (c.x + (u * dt * 0.55) / 1.0) % 1; noStroke(); fill(236, 110 + 60 * (1 - c.y * c.y), 110); ellipse(x0 + 8 + c.x * (w - 16), vy + c.y * (vr - 8), 9, 6); }
  stroke(...INK); strokeWeight(2.5); arrowLine(cx + 80, vy + vr + 26, cx + 80 + 40 + 100 * v, vy + vr + 26, 12); note('流れの向き　真ん中の速さ v = ' + fmtN(v * 100, 0) + ' cm/s', cx - 190, vy + vr + 31, INK, 14);
  let L = Math.min(290, 270 / Math.max(0.35, Math.sin(a))), pr = [cx + L * Math.cos(a), vy - L * Math.sin(a)]; stroke(MINT[0], MINT[1], MINT[2], 60); strokeWeight(22); line(cx, vy, ...pr); noFill();
  for (let k = 0; k < 7; k++) { let q = ((k + clock13 * 0.8) / 7) % 1, back = k % 2, s = back ? q : 1 - q, X = cx + (pr[0] - cx) * s, Y = vy + (pr[1] - vy) * s; stroke(...(back ? AMB : MINT)); strokeWeight(2.5); line(X - 11 * Math.sin(a), Y - 11 * Math.cos(a), X + 11 * Math.sin(a), Y + 11 * Math.cos(a)); }
  push(); translate(...pr); rotate(-a); noStroke(); fill(...MINT); rect(-4, -17, 46, 34, 6); pop(); note('探触子', clampv(pr[0] - 90, x0 + 8, x0 + w - 60), Math.max(180, pr[1] + 4), MINT, 14);
  noFill(); stroke(...INK); strokeWeight(2); arc(cx, vy, 84, 84, -a, 0); note('θ = ' + deg13 + '°', cx + 50, vy - 14, INK, 16); note('緑：出した音　こはく：跳ね返った音', x0 + 12, vy + vr + 74, DIMC, 13);
  // ---- 右上：ずれの時間変化（速さのちがう粒がまざるので、帯になる）
  let gx = x0 + w + 90, gw = width - gx - 50, gh = Math.max(180, height * 0.33), top = topHz(), arr = new Float64Array(NH13 * NF13);
  for (let i = 0; i < hist13.length; i++) { let m = shiftHz(f, hist13[i], deg13); for (let j = 0; j < NF13; j++) { let q = (1 - (j + 0.5) / NF13) * 2 * top - top; if (Math.abs(m) > top / NF13 && q * m > 0 && Math.abs(q) <= Math.abs(m)) arr[j * NH13 + i] = grain13[(i * 131 + j * 57 + Math.floor(clock13 * 50 - hist13.length + i) * 17) & 4095]; } }
  grayPut(gSpec13, arr, 0, 1.1); let g = { x: gx, y: 140, w: gw, h: gh, x0: -NH13 / 50, x1: 0, y0: -top / 1000, y1: top / 1000 }; plotAxes(g, '時間 [秒]（右はしが今）', '周波数のずれ Δf [kHz]（明るさ = その速さの粒の多さ）', [-5, -4, -3, -2, -1, 0], [-top / 1000, 0, top / 1000]); grayDraw(gSpec13, g.x, g.y, g.w, g.h);
  stroke(...DIMC); strokeWeight(1); line(g.x, g.y + g.h / 2, g.x + g.w, g.y + g.h / 2); drawCurve(g, hist13.map((q) => shiftHz(f, q, deg13) / 1000), AMB, 2, hist13.map((q, i) => (i - NH13) / 50));
  tagNote('0 より上：近づく　下：遠ざかる', g.x + 14, g.y + g.h - 12, DIMC, 12);
  // ---- 右下：角度とずれ
  let h = { x: gx, y: g.y + gh + 84, w: gw * 0.55, h: Math.max(110, height - g.y - gh - 180), x0: 0, x1: 180, y0: -1, y1: 1 }, cu = [], xs = []; for (let q = 0; q <= 180; q += 3) { xs.push(q); cu.push(Math.cos((q * Math.PI) / 180)); }
  plotAxes(h, '角度 θ [°]', 'cos θ：角度でずれが変わる', [0, 45, 90, 135, 180], [-1, 0, 1]); stroke(...LINEC); line(h.x, gY(h, 0), h.x + h.w, gY(h, 0)); drawCurve(h, cu, ICE, 2.5, xs); noStroke(); fill(...AMB); ellipse(gX(h, deg13), gY(h, Math.cos(a)), 12, 12);
  let tx = h.x + h.w + 30, ty = h.y + 10; note('今の Δf = ' + fmtN(hz, 0) + ' Hz', tx, ty, AMB, 17); note('いちばん速いとき ' + fmtN(hzTop, 0) + ' Hz', tx, ty + 28, INK, 14); note('f の ' + fmtN((Math.abs(hzTop) / (f * 1e6)) * 100, 3) + ' % のずれ', tx, ty + 52, DIMC, 13);
  note(deg13 === 90 ? '90° では、流れていてもずれは 0' : deg13 < 90 ? '流れは近づく向き → 高くなる' : '流れは遠ざかる向き → 低くなる', tx, ty + 78, deg13 === 90 ? ROSE : ICE, 14);
  // ---- 下の説明
  let by = height - 178; note('f = ' + f + ' MHz（F）　最高の速さ ' + fmtN(speed13 * 100, 0) + ' cm/s（↑↓）　θ = ' + deg13 + '°（← →）　' + (beat13 ? '脈打つ流れ（模型）' : '一定の流れ'), x0, by, AMB, 15);
  let on = audioCtx && audioCtx.state === 'running'; note(on ? (mute13 ? '音：消音中（Q）' : '音：' + (tone13 ? '純音（真ん中の速さのずれ）' : 'ざわざわ（いろいろな速さのずれが混ざった音）') + '　全体の音量 ' + MASTER) : '音：キャンバスをクリックすると始まります（音量は小さめから）', x0, by + 26, on ? OKC : AMB, 14);
  note('管の中の速さは、真ん中が速く、壁の近くはおそい（放物線の模型）。', x0, by + 52, DIMC, 12); note('円い管なら、粒の速さは 0〜最大まで均等にまざる → グラフは「帯」になる', x0, by + 70, DIMC, 12); note('学習用・医療用ではありません。信号はすべて計算で作った模型', x0, by + 92, AMB, 12);
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === RIGHT_ARROW) deg13 = Math.min(180, deg13 + 5);
  if (key === LEFT_ARROW) deg13 = Math.max(0, deg13 - 5);
  if (key === UP_ARROW) speed13 = Math.min(1.5, Math.round((speed13 + 0.1) * 10) / 10);
  if (key === DOWN_ARROW) speed13 = Math.max(0, Math.round((speed13 - 0.1) * 10) / 10);
  if (key === 'f' || key === 'F') if13 = (if13 + 1) % FLIST13.length;
  if (key === ' ') beat13 = !beat13;
  if (key === 'm' || key === 'M') tone13 = !tone13;
  if (key === 'q' || key === 'Q') mute13 = !mute13;
  if (key === 'r' || key === 'R') { deg13 = 60; speed13 = 0.5; if13 = 1; beat13 = true; tone13 = false; mute13 = false; }
  return false;
}
function updateSound(hz) {               // ざわざわ = 白色ノイズを「最大のずれ」までの低い音だけ通したもの。純音 = ずれそのものの高さ
  if (!audioCtx || audioCtx.state !== 'running') return;
  if (!src13) {
    let n = audioCtx.sampleRate * 2, buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), d = buf.getChannelData(0); rngPush(1313); for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1; rngPop();
    src13 = audioCtx.createBufferSource(); src13.buffer = buf; src13.loop = true; lpf13 = audioCtx.createBiquadFilter(); lpf13.type = 'lowpass'; gn13 = audioCtx.createGain(); gn13.gain.value = 0; src13.connect(lpf13); lpf13.connect(gn13); gn13.connect(masterOut); src13.start();
    osc13 = audioCtx.createOscillator(); osc13.type = 'sine'; gt13 = audioCtx.createGain(); gt13.gain.value = 0; osc13.connect(gt13); gt13.connect(masterOut); osc13.start();
  }
  let now = audioCtx.currentTime, a = Math.abs(hz), vol = mute13 || a < 40 ? 0 : 1; lpf13.frequency.setTargetAtTime(clampv(a, 60, 12000), now, 0.03); osc13.frequency.setTargetAtTime(clampv(a, 60, 12000), now, 0.03);
  gn13.gain.setTargetAtTime(tone13 ? 0 : vol * clampv(0.35 + 0.65 * Math.sqrt(800 / Math.max(200, a)), 0, 1), now, 0.04); gt13.gain.setTargetAtTime(tone13 ? vol * 0.4 : 0, now, 0.04);
}

// やってみよう
// 1. → で角度を 60° から 90° に近づけよう。音はどうなる？ 90° をこえると、グラフは？
// 2. M で純音にして、脈に合わせて高さが変わるのを聞こう
// 3. Δf から速さを計算するには、角度が必要。60° のつもりが 65° だったら、速さは何 % ずれる？（80° のときの 85° は？）
// 4. ★ BEAT13 を 0.6 にすると？ ★ pulseShape の形を変えて、別の「模型の脈」を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('手計算と一致：4 MHz、50 cm/s、60° で Δf = 2 × 4e6 × 0.5 × 0.5 / 1540 = 1298.7 Hz', near(shiftHz(4, 0.5, 60), 2e6 / 1540, 1e-6));
  check('90° ではずれが 0、角度 θ と 180° − θ では逆向きの同じ大きさ', Math.abs(shiftHz(4, 1.5, 90)) < 1e-9 && [0, 20, 45, 70].every((d) => near(shiftHz(4, 1, d), -shiftHz(4, 1, 180 - d), 1e-9)) && shiftHz(4, 1, 0) > 5000);
  let w = 0; for (let v of [0.1, 0.5, 1.5]) for (let d of [0, 40, 120]) w = Math.max(w, Math.abs(shiftHz(8, v, d) / exactShift(8, v, d) - 1)); check('2 回ずれる正確な式との差は 0.1 % 以下（血液の速さは音速よりずっとおそいから。' + fmtN(w * 100, 3) + ' %）', w < 1e-3 && w > 0);
  check('ずれは、速さにも周波数にも比例', near(shiftHz(4, 1, 30), 2 * shiftHz(4, 0.5, 30), 1e-9) && near(shiftHz(8, 1, 30), 4 * shiftHz(2, 1, 30), 1e-9));
  let n = 1024, dt = 5e-5, f0 = 4e6, u = 0.5 * Math.cos(Math.PI / 3), re = new Float64Array(n), im = new Float64Array(n); for (let k = 0; k < n; k++) { let r = 0.03 - u * k * dt, p = -4 * Math.PI * f0 * (r / CSND); re[k] = Math.cos(p); im[k] = Math.sin(p); } fftRun(re, im, false);
  let pk = argMax(re.map((v, k) => (k < n / 2 ? Math.hypot(v, im[k]) : 0))) / (n * dt); check('近づく 1 つの粒の往復の位相を FFT した山（' + fmtN(pk, 0) + ' Hz）が、式の Δf と 1 目もり以内で一致', Math.abs(pk - shiftHz(4, 0.5, 60)) <= 1 / (n * dt));
  let ok = true; for (let t = 0; t < 3; t += 0.01) { let q = pulseShape(t); if (!(q > 0.2 && q <= 1.05 && near(q, pulseShape(t + BEAT13), 1e-9))) ok = false; } check('脈の模型は同じ形をくり返し、いつも正。全体の音量は 0.1 以下', ok && MASTER <= 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「画像をつくる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（読影室：炭色の部屋、青白い画像の光、こはく色の印）
const ROOM = [22, 24, 28];               // 背景（炭色）
const INK = [238, 236, 228];             // 文字（オフホワイト）
const ICE = [158, 204, 240], AMB = [255, 186, 92], MINT = [140, 220, 176], ROSE = [255, 134, 134], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [160, 168, 182], PANEL = [33, 37, 44], LINEC = [78, 86, 100];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function tagNote(s, x, y, col, sz) {     // 絵の上に重ねる文字（うしろに暗い板）
  textSize(sz || 14); noStroke(); fill(ROOM[0], ROOM[1], ROOM[2], 215); rect(x - 6, y - (sz || 14) - 3, textWidth(s) + 12, (sz || 14) + 11, 4); note(s, x, y, col, sz || 14);
}
function roomBg() { background(...ROOM); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ雑音をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function poissonOf(lam) {               // 平均 lam のポアソン分布の乱数。小さい平均は「かけ算で数える」方法、50 以上は正規分布で近似（四捨五入、0 以上）
  if (!(lam > 0)) return 0;
  if (lam >= 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * randn()));
  let lim = Math.exp(-lam), k = 0, p = rnd(); while (p > lim) { k++; p *= rnd(); } return k;
}
// ---- 数の配列 → 白黒の絵（n × n のマス。p5 を通さず、小さなキャンバスに直接書く）
function grayNew(w, h) { let cv = document.createElement('canvas'); cv.width = w; cv.height = h; let cx = cv.getContext('2d'); return { cv, cx, id: cx.createImageData(w, h), w, h }; }
function grayPut(g, arr, lo, hi) {      // arr の値 lo → 黒、hi → 青白い白
  let d = g.id.data, k = 255 / (hi - lo || 1);
  for (let i = 0; i < g.w * g.h; i++) { let v = (arr[i] - lo) * k; v = v > 0 ? (v < 255 ? v : 255) : 0; d[4 * i] = v * 0.95; d[4 * i + 1] = v * 0.985; d[4 * i + 2] = v; d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDiff(g, arr, m) {          // プラスは こはく色、マイナスは 青、0 は黒（差の絵）
  let d = g.id.data;
  for (let i = 0; i < g.w * g.h; i++) { let t = clampv(arr[i] / m, -1, 1), a = Math.abs(t); d[4 * i] = a * (t > 0 ? 255 : 80); d[4 * i + 1] = a * (t > 0 ? 180 : 150); d[4 * i + 2] = a * (t > 0 ? 80 : 255); d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDraw(g, x, y, w, h) {
  let c = drawingContext; c.save(); c.imageSmoothingEnabled = false; c.drawImage(g.cv, x, y, w, h); c.restore();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h);
}
// ---- 高速フーリエ変換（基数 2）。inv = true で逆変換（1/n つき）
function fftRun(re, im, inv) {           // 長さは 2 のべき。その場で書きかえる
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = ((inv ? 2 : -2) * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        let a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
function fft2d(re, im, n, inv) {         // 2 次元：行ごとに 1 次元、つぎに列ごとに 1 次元
  let a = new Float64Array(n), b = new Float64Array(n);
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { a[i] = re[j * n + i]; b[i] = im[j * n + i]; } fftRun(a, b, inv); for (let i = 0; i < n; i++) { re[j * n + i] = a[i]; im[j * n + i] = b[i]; } }
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { a[j] = re[j * n + i]; b[j] = im[j * n + i]; } fftRun(a, b, inv); for (let j = 0; j < n; j++) { re[j * n + i] = a[j]; im[j * n + i] = b[j]; } }
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, delay) {   // 1 つの短い音：やわらかく立ち上がって消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'triangle'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
