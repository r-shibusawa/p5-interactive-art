// ============================================
// 15 カメラで見て動く ─ カメラ画像の「いちばん明るい所」（または赤い物）を見つけ、ロボットの首がそれを追う
// 見る（画素を調べて重心を出す）→ 決める（目標の首の角度）→ 動く（P 制御で首を回す）。遅れとノイズを入れると、ゆれたり行きすぎたりする
// カメラが使えないときはマウスの位置を見る。アームでの追従はシリーズ 21 の 15
// V カメラ ↔ マウス / K 明るい所 ↔ 赤い物 / D 遅れ 0 ↔ 250 ms / N ノイズ / ↑↓ ゲイン / S 画像を保存
// ============================================

const CW = 160, CH = 120;                 // ★ カメラ画像の大きさ（小さいほど速い）
const FOV_PAN = 0.9, FOV_TILT = 0.7;      // ★ カメラの視野の半分（rad）
let cap = null, useCam = true, trackRed = false, delayOn = false, noiseOn = false, gain = 4;
let head = { pan: 0, tilt: 0 }, seen = [0.5, 0.5], lagBox, hist = [], found = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camOpen();
  seedRng(715); lagBox = lagNew(0, [0, 0]);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function camLive() { return useCam && cap && cap.width > 0 && cap.elt && cap.elt.readyState >= 2 && cap.elt.videoWidth > 0; }
// ★ 見る：明るさ（または赤さ）がいちばん大きい画素を探し、それに近い画素の重心を返す（0〜1 の位置）
function findTarget(px, w, h, useColor) {
  let best = -1e9, score = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { let r = px[4 * i], g = px[4 * i + 1], b = px[4 * i + 2]; score[i] = useColor ? r - (g + b) / 2 : 0.299 * r + 0.587 * g + 0.114 * b; if (score[i] > best) best = score[i]; }
  let sx = 0, sy = 0, n = 0, th = best - (useColor ? 25 : 12);
  for (let i = 0; i < w * h; i++) if (score[i] >= th) { sx += i % w; sy += Math.floor(i / w); n++; }
  if (useColor && best < 40) return null;   // 赤い物が見つからない
  return n ? [(sx / n + 0.5) / w, (sy / n + 0.5) / h] : null;
}
function targetAngles(p) { return [(p[0] - 0.5) * 2 * FOV_PAN, (p[1] - 0.5) * 2 * FOV_TILT]; }   // 画像の位置 → 首を向けたい角度
// ★ 動く：ずれ = 見つけた向き − いまの首の向き（首にカメラがついたロボットなら、これが画像に写るずれ）。遅れの箱を通った古いずれを見て、P 制御で回す（1/60 秒）
function headStep(hd, err, k, dt) { hd.pan += clampv(k * err[0], -4, 4) * dt; hd.tilt += clampv(k * err[1], -4, 4) * dt; }
function errOf(hd, goal) { return [goal[0] - hd.pan, goal[1] - hd.tilt]; }

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap = createCapture(VIDEO, { flipped: true }); cap.size(CW, CH); cap.hide(); } catch (e) { cap = null; } }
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
  let live = camLive(), p = null;
  if (live) { cap.loadPixels(); if (cap.pixels && cap.pixels.length >= CW * CH * 4) p = findTarget(cap.pixels, CW, CH, trackRed); }
  else p = [clampv(mouseX / width, 0, 1), clampv(mouseY / height, 0, 1)];
  found = !!p; if (p) seen = p;
  let meas = errOf(head, targetAngles(seen)); if (noiseOn) meas = [meas[0] + 0.08 * randn(), meas[1] + 0.08 * randn()];
  let wantN = delayOn ? 15 : 0; if (lagBox.buf.length !== wantN + 1) lagBox = lagNew(wantN, [0, 0]);   // 15 フレーム = 250 ms
  headStep(head, lagPush(lagBox, meas), gain, 1 / 60);
  hist.push([targetAngles(seen)[0], head.pan]); if (hist.length > 300) hist.shift();
  hudTitle('カメラで見て動く：見る → 決める → 動く を 1 秒に 60 回', 'V ' + (live ? 'カメラ' : 'マウス（カメラなし）') + '　K ' + (trackRed ? '赤い物を追う' : '明るい所を追う') + '　D 遅れ ' + (delayOn ? '250 ms' : '0') + '　N ノイズ ' + (noiseOn ? 'ON' : 'OFF') + '　↑↓ ゲイン ' + fmtN(gain, 1) + '　S 保存');
  // ---- カメラの画像と、見つけた点
  let vx = 40, vy = 110, vw = Math.min(width * 0.42, (height - 200) * (4 / 3)), vh = vw * 0.75;
  noStroke(); fill(...PANEL); rect(vx, vy, vw, vh, 6);
  if (live) image(cap, vx, vy, vw, vh); else { note('カメラなし：マウスの位置を「見ている」', vx + 20, vy + 30, DIMC, 14); noFill(); stroke(...LINEC); line(vx + vw / 2, vy, vx + vw / 2, vy + vh); line(vx, vy + vh / 2, vx + vw, vy + vh / 2); }
  if (found) { noFill(); stroke(...ORANGE); strokeWeight(3); circle(vx + seen[0] * vw, vy + seen[1] * vh, 30); line(vx + seen[0] * vw - 22, vy + seen[1] * vh, vx + seen[0] * vw + 22, vy + seen[1] * vh); }
  else note('見つからない', vx + 20, vy + vh - 20, CRIM, 14);
  note('オレンジ = 見つけた点（' + (trackRed ? '赤さ r − (g + b)/2' : '明るさ') + 'がいちばん大きい所の重心）', vx, vy + vh + 24, DIMC, 13);
  let ly = vy + vh + 60;
  note('見る：' + CW + ' × ' + CH + ' = ' + CW * CH + ' 画素を毎回全部調べる', vx, ly, STEEL, 14);
  note('決める：ずれ = 見つけた点の向き − いまの首の向き', vx, ly + 24, INK, 14);
  note('動く：ずれ × ゲイン の速さで首を回す（' + (delayOn ? '250 ms 前に見たずれを使う' : '遅れなし') + '）', vx, ly + 48, ORANGE, 14);
  note('首が回るとずれが小さくなる（ループが閉じている）。首にカメラがあるロボットなら、このずれが画像に写る', vx, ly + 76, DIMC, 13);
  // ---- ロボットの頭
  let hx = vx + vw + (width - vx - vw) / 2, hy = vy + 170, R0 = Math.min(110, (width - vx - vw) * 0.25);
  noStroke(); fill(...STEEL); rect(hx - 20, hy + R0 * 0.8, 40, 90, 6); fill(...PANEL); stroke(...INK); strokeWeight(3); circle(hx, hy, 2 * R0);
  let ex = hx + Math.sin(head.pan) * R0 * 0.6, ey = hy + Math.sin(head.tilt) * R0 * 0.6;
  noStroke(); fill(255); circle(ex, ey, R0 * 0.75); fill(...INK); circle(ex, ey, R0 * 0.35); fill(...ORANGE); circle(ex + R0 * 0.08, ey - R0 * 0.08, R0 * 0.1);
  note('首の角度：左右 ' + fmtN(head.pan, 2) + '、上下 ' + fmtN(head.tilt, 2) + ' rad', hx - 120, hy + R0 + 110, INK, 14);
  // ---- 目標と首の角度（左右）の時間変化
  let g = { x: vx + vw + 60, y: hy + R0 + 150, w: width - vx - vw - 100, h: Math.max(100, height - hy - R0 - 220), x0: 0, x1: 300, y0: -FOV_PAN, y1: FOV_PAN };
  plotAxes(g, '時間（最近 5 秒）', '左右の角度：細い = 見た目標、太い = 首', [], [-0.8, 0, 0.8]);
  drawCurve(g, hist.map((h) => h[0]), STEEL, 1.5); drawCurve(g, hist.map((h) => h[1]), ORANGE, 3);
  drawSelfTest();
}

function keyPressed() {
  if (key === 'v' || key === 'V') useCam = !useCam;
  if (key === 'k' || key === 'K') trackRed = !trackRed;
  if (key === 'd' || key === 'D') delayOn = !delayOn;
  if (key === 'n' || key === 'N') noiseOn = !noiseOn;
  if (key === UP_ARROW) gain = Math.min(20, gain * 1.5);
  if (key === DOWN_ARROW) gain = Math.max(0.5, gain / 1.5);
  if (key === 's' || key === 'S') saveCanvas('webcam_sense_act', 'png');
  return false;
}

// やってみよう
// 1. 懐中電灯やスマホの画面をカメラに向けて動かそう。首はついてくる？
// 2. D で 250 ms の遅れを入れ、↑ でゲインを上げると、首が行きすぎてゆれる（05 と同じこと）
// 3. N でノイズを入れると首がぶるぶるする。ゲインを下げるとどうなる？（反応の速さとのかね合い）
// 4. K で赤い物を追うモードにして、赤いペンを動かそう。しきい値（25）を変えると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = 40, h = 30, img = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { img[4 * i] = 60; img[4 * i + 1] = 60; img[4 * i + 2] = 60; img[4 * i + 3] = 255; }
  for (let y = 10; y <= 12; y++) for (let x = 30; x <= 32; x++) { let i = y * w + x; img[4 * i] = 250; img[4 * i + 1] = 250; img[4 * i + 2] = 250; }
  let p = findTarget(img, w, h, false);
  check('いちばん明るい所：3×3 の明るい点の重心 (31.5/40, 11.5/30) を見つける', p && near(p[0], 31.5 / 40, 1e-12) && near(p[1], 11.5 / 30, 1e-12));
  for (let y = 20; y <= 21; y++) for (let x = 5; x <= 6; x++) { let i = y * w + x; img[4 * i] = 230; img[4 * i + 1] = 40; img[4 * i + 2] = 40; }
  let pc = findTarget(img, w, h, true);
  check('赤い物：白い点ではなく、赤い 2×2 の重心 (6/40, 21/30) を見つける', pc && near(pc[0], 6 / 40, 1e-12) && near(pc[1], 21 / 30, 1e-12));
  let gray = new Uint8ClampedArray(w * h * 4).fill(90);
  check('赤い物がないときは「見つからない」', findTarget(gray, w, h, true) === null);
  check('画像のまん中 = 首の角度 0、右はし = 視野の半分', near(targetAngles([0.5, 0.5])[0], 0, 1e-15) && near(targetAngles([1, 0.5])[0], FOV_PAN, 1e-15));
  let hd = { pan: 0, tilt: 0 }; for (let k = 0; k < 180; k++) headStep(hd, errOf(hd, [0.5, -0.2]), 4, 1 / 60);
  check('遅れなし：3 秒で首は目標に近づく（誤差 < 0.001 rad）', Math.abs(hd.pan - 0.5) < 1e-3 && Math.abs(hd.tilt + 0.2) < 1e-3);
  let h2 = { pan: 0, tilt: 0 }, box = lagNew(15, [0, 0]), peak = 0;
  for (let k = 0; k < 300; k++) { headStep(h2, lagPush(box, errOf(h2, [0.5, 0])), 4, 1 / 60); peak = Math.max(peak, h2.pan); }
  check('遅れ 250 ms・ゲイン 4：首は目標を 20% 以上行きすぎる（最大 ' + fmtN(peak, 2) + ' rad、目標 0.5）', peak > 0.6);
  reportSelfTest();
}

// ==================================================
// ここから下は「フィジカル AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房の朝：明るい灰色の作業台、信号のオレンジ = 行動・命令、鋼の青 = 知覚・センサ）
const BG = [236, 233, 227];             // 背景（あたたかい明るい灰色）
const INK = [34, 36, 42];               // 文字（濃い墨色）
const ORANGE = [226, 100, 28], STEEL = [44, 98, 150], TEAL = [20, 130, 112], PLUM = [132, 72, 156], GOLD = [184, 134, 10], CRIM = [200, 50, 60];
const DIMC = [112, 108, 102], PANEL = [224, 220, 212], LINEC = [184, 178, 168], OKC = [34, 136, 70];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapPi(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function sampleFrom(p) { let u = rnd() * sumOf(p), c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }   // 確率 p[i] で i を返す
// ---- 物理の道具
function rk4(f, x, dt) {               // ★ 4 次のルンゲ–クッタ：x' = f(x) を dt だけ進める
  let k1 = f(x), k2 = f(x.map((v, i) => v + 0.5 * dt * k1[i])), k3 = f(x.map((v, i) => v + 0.5 * dt * k2[i])), k4 = f(x.map((v, i) => v + dt * k3[i]));
  return x.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
function lagNew(n, v0) { return { buf: new Array(Math.max(1, n + 1)).fill(v0), k: 0 }; }   // 遅れの箱：n 回前に入れた値が出てくる
function lagPush(d, v) { d.buf[d.k] = v; d.k = (d.k + 1) % d.buf.length; return d.buf[d.k]; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xOf) {   // arr[i] を x = xOf(i)（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xOf ? xOf(i) : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); fill(drawingContext.strokeStyle); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : CRIM)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
