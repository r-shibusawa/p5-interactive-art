// ============================================
// 15 カメラで動かす生成方策 📷 ─ カメラ画像のいちばん明るい所（スマホのライトなど）を「障害物」として、08 の条件つきフローの方策に渡す。
// 観測（カメラ）→ 条件 → ノイズから行動（中継点）を生成、という流れを手で体験する。ライトを左右に動かすと、道の山が 2 つ ↔ 1 つに変わる。
// カメラが使えないとき・C でカメラを切ったときはマウスで障害物を動かす。S で画面を保存。
// 画像は 40×30 に小さくし、3×3 の平均でならしてから一番明るいマスを探す（1 つの画素の光りすぎに強くするため）。
// C カメラ ON/OFF / マウス 障害物（カメラが映っていないとき）/ スペース 引き直す / S 画面を保存 / R 学習をやり直す
// ============================================

const CW = 40, CH = 30;                  // ★ カメラ画像を小さくした大きさ
let cap = null, useCam = true, camPix = null, bright = null, smoothObs = [0.05, 0];
const OB_R = 0.25, WALL = 1.15, PASS = 0.55;   // ★ 障害物の半径、壁、お手本が障害物の中心からはなれる距離
const HID = 64, BS = 64, STEPS_PER_FRAME = 4, TRAIN_MAX = 6000, NDEMO = 3000;
const NDRAW = 60, ODE_STEPS = 6;         // ★ 1 回に引く道の数、生成のステップ数（ホイン法）
let obs = [0.05, 0.0], demoW = null, demoC = null, cnet, copt, steps = 0, lossAcc = 0, lossHist = [], drawnW = null, regenAt = 0, wv = { ox: 0, oy: 0, s: 1 }, trainSeed = 75;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camOpen();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function segDist(ax, ay, bx, by, px, py) { let dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = L > 0 ? clampv(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0; return Math.hypot(ax + u * dx - px, ay + u * dy - py); }
function pathHits(wx, wy, ox, oy, margin) { return Math.abs(wx) > WALL || segDist(0, -1, wx, wy, ox, oy) < OB_R + margin || segDist(wx, wy, 0, 1, ox, oy) < OB_R + margin; }   // ★ 道（2 本の線分）が障害物にふれるか
function demoFor(ox, oy) {               // ★ お手本：通れる候補（左・右・まっすぐ）からくじで 1 つ選び、少しゆらす
  let cand = [[ox - PASS, oy], [ox + PASS, oy], [0, oy]].filter((w) => !pathHits(w[0], w[1], ox, oy, 0.12));
  if (!cand.length) cand = [[ox < 0 ? ox + PASS : ox - PASS, oy]];
  let w = cand[Math.floor(rnd() * cand.length)];
  return [w[0] + clampv(0.04 * randn(), -0.08, 0.08), w[1] + clampv(0.04 * randn(), -0.08, 0.08)];
}
function rebuild() {
  seedRng(7508 + trainSeed); demoW = new Float64Array(2 * NDEMO); demoC = new Float64Array(2 * NDEMO);
  for (let i = 0; i < NDEMO; i++) { let ox = -0.9 + 1.8 * rnd(), oy = -0.5 + rnd(), w = demoFor(ox, oy); demoC[2 * i] = ox; demoC[2 * i + 1] = oy; demoW[2 * i] = w[0]; demoW[2 * i + 1] = w[1]; }
  cnet = makeNet([2 + TEMB_N + 2, HID, HID, 2]); copt = makeAdam(cnet); steps = 0; lossAcc = 0; lossHist = [];
  trainSome(250); regen();
}
function lrAt(s) { return 0.008 * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, s / TRAIN_MAX)))); }
function condOf(i) { return [demoC[2 * i], demoC[2 * i + 1]]; }
function trainSome(k) {
  for (let i = 0; i < k && steps < TRAIN_MAX; i++) {
    lossAcc += fmTrainStep(cnet, copt, demoW, 2, BS, lrAt(steps), condOf, 2); steps++;   // ★ 条件つきのフローマッチング
    if (steps % 50 === 0) { lossHist.push(lossAcc / 50); lossAcc = 0; }
  }
}
function generate(ox, oy, n, net) {      // ★ 条件 (ox, oy) のもとで n 個の中継点を生成（ノイズ → ODE）
  let x = new Float64Array(2 * n), cs = new Float64Array(2 * n);
  for (let j = 0; j < 2 * n; j++) x[j] = randn();
  for (let k = 0; k < n; k++) { cs[2 * k] = ox; cs[2 * k + 1] = oy; }
  for (let s = 0; s < ODE_STEPS; s++) odeStep((xx, t) => predVel(net, xx, n, 2, t, cs, 2), x, s / ODE_STEPS, 1 / ODE_STEPS, true);
  return x;
}
function grabSmall() {                  // カメラ画像 → 40×30 の明るさ（0〜255）。まだ映っていなければ null
  if (!cap || !cap.elt || !(cap.elt.readyState >= 2) || !(cap.width > 0) || !(cap.height > 0)) return null;   // まだ映像が届いていない
  cap.loadPixels(); let n = cap.pixels ? cap.pixels.length / 4 : 0; if (n < CW * CH) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap.width) / cap.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let g = new Float64Array(CW * CH);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / CH)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / CW))) * 4; g[y * CW + x] = 0.299 * cap.pixels[q] + 0.587 * cap.pixels[q + 1] + 0.114 * cap.pixels[q + 2]; }
  return g;
}
function brightest(g, w, h) {            // ★ 3×3 の平均がいちばん大きいマス → (列, 行, その明るさ)
  let best = -1, bx = 0, by = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { let xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) { s += g[yy * w + xx]; c++; } }
    if (s / c > best) { best = s / c; bx = x; by = y; }
  }
  return { x: bx, y: by, v: best };
}
function cellToObs(cx, cy, w, h) { return [clampv(-0.9 + (1.8 * (cx + 0.5)) / w, -0.9, 0.9), clampv(0.5 - (1.0 * (cy + 0.5)) / h, -0.5, 0.5)]; }   // ★ 画像のマス → 障害物の位置（左右 −0.9〜0.9、上下 −0.5〜0.5）
function regen() { drawnW = generate(obs[0], obs[1], NDRAW, cnet); regenAt = frameCount + 30; }
function wx(x) { return wv.ox + x * wv.s; }
function wy(y) { return wv.oy - y * wv.s; }

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap = createCapture(VIDEO, { flipped: true }); cap.size(160, 120); cap.hide(); } catch (e) { cap = null; } }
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
  paper();
  trainSome(STEPS_PER_FRAME);
  let S = Math.min(height - 160, width * 0.5); wv = { ox: 40 + S / 2, oy: 110 + S / 2, s: S / 2.6 };
  camPix = useCam ? grabSmall() : null;
  if (camPix) {                          // カメラ：一番明るい所へ、少しずつ寄せる（ゆれを抑える）
    bright = brightest(camPix, CW, CH); if (bright.v < 8) camPix = null;   // 真っ暗（映っていない）ならマウスで
  }
  if (camPix) {
    let o = cellToObs(bright.x, bright.y, CW, CH);
    smoothObs = [0.7 * smoothObs[0] + 0.3 * o[0], 0.7 * smoothObs[1] + 0.3 * o[1]];
    if (Math.hypot(smoothObs[0] - obs[0], smoothObs[1] - obs[1]) > 0.02) { obs = smoothObs.slice(); if (frameCount % 3 === 0) regen(); }
  } else if (mouseX > wx(-1.3) && mouseX < wx(1.3) && mouseY > wy(1.3) && mouseY < wy(-1.3) && (mouseX !== pmouseX || mouseY !== pmouseY)) {
    obs = [clampv((mouseX - wv.ox) / wv.s, -0.9, 0.9), clampv((wv.oy - mouseY) / wv.s, -0.5, 0.5)]; regen();
  }
  if (frameCount >= regenAt) regen();
  hudTitle('カメラで動かす生成方策：いちばん明るい所 = 障害物 📷', 'C カメラ ' + (useCam ? 'ON' : 'OFF') + (useCam && !camPix ? '（まだ映っていない → マウスで）' : '') + '　マウス 障害物（カメラが映っていないとき）　スペース 引き直す　S 画面を保存　R 学習をやり直す　（学習 ' + steps + ' / ' + TRAIN_MAX + ' 回）');
  panelBox(40, 110, S, S);
  stroke(...DIMC); strokeWeight(3); line(wx(-WALL), wy(-1.25), wx(-WALL), wy(1.25)); line(wx(WALL), wy(-1.25), wx(WALL), wy(1.25));
  noStroke(); fill(...MOSS); circle(wx(0), wy(1), 18); fill(...INK); circle(wx(0), wy(-1), 14);
  let nHit = 0, modes = [0, 0, 0];
  for (let k = 0; k < NDRAW; k++) {
    let a = drawnW[2 * k], b = drawnW[2 * k + 1], hit = pathHits(a, b, obs[0], obs[1], 0); if (hit) nHit++;
    modes[a < obs[0] - OB_R ? 0 : a > obs[0] + OB_R ? 2 : 1]++;
    stroke(...(hit ? BADC : INDIGO), 110); strokeWeight(1.5); noFill(); beginShape(); vertex(wx(0), wy(-1)); vertex(wx(a), wy(b)); vertex(wx(0), wy(1)); endShape();
    noStroke(); fill(...(hit ? BADC : INDIGO)); circle(wx(a), wy(b), 5);
  }
  noStroke(); fill(60, 56, 70); circle(wx(obs[0]), wy(obs[1]), 2 * OB_R * wv.s); fill(...BG); textAlign(CENTER, CENTER); textSize(12); text('障害物', wx(obs[0]), wy(obs[1]));
  note('ゴール', wx(0) + 14, wy(1) + 5, MOSS, 13); note('スタート', wx(0) + 12, wy(-1) + 5, INK, 13);
  // ---- 右：行動の空間（中継点）でのお手本と生成
  let px = 40 + S + 50, pw = width - px - 40, G = Math.min(pw, height * 0.42), av = { ox: px + G / 2, oy: 130 + G / 2, s: G / 2.8 };
  panelBox(px, 130, G, G); note('行動の空間：中継点 (x, y)。朱 = この近くの観測のお手本、藍 = 生成', px, 122, INK, 13);
  noStroke(); for (let i = 0; i < NDEMO; i++) if (Math.abs(demoC[2 * i] - obs[0]) < 0.12 && Math.abs(demoC[2 * i + 1] - obs[1]) < 0.12) { fill(VERM[0], VERM[1], VERM[2], 130); circle(av.ox + demoW[2 * i] * av.s, av.oy - demoW[2 * i + 1] * av.s, 6); }
  dots(drawnW, INDIGO, 170, 5, av, 1.38);
  noFill(); stroke(60, 56, 70, 120); strokeWeight(1.5); circle(av.ox + obs[0] * av.s, av.oy - obs[1] * av.s, 2 * OB_R * av.s);
  let ty = 130 + G + 34;
  note('障害物 (' + fmtN(obs[0]) + ', ' + fmtN(obs[1]) + ')　左 ' + modes[0] + '・まん中 ' + modes[1] + '・右 ' + modes[2] + ' 本　ぶつかる ' + nHit + ' / ' + NDRAW, px, ty, INK, 14);
  let g = { x: px, y: ty + 44, w: Math.min(pw, 420), h: Math.max(50, Math.min(120, height - ty - 120)), x0: 0, x1: TRAIN_MAX / 50, y0: 0.2, y1: 1.2 };
  plotAxes(g, '学習（× 50 回）', '速度を当てる損失', [0, 60, 120], [0.2, 0.7, 1.2]); drawCurve(g, lossHist, INDIGO, 2);
  let cx0 = px + G + 24, cw = Math.min(width - cx0 - 30, 240), ch = cw * 0.75, cy0 = 150;   // カメラの小さな画像と、一番明るいマス
  if (cw > 70 && camPix) {
    noStroke(); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { fill(camPix[y * CW + x]); rect(cx0 + (x * cw) / CW, cy0 + (y * ch) / CH, cw / CW + 0.6, ch / CH + 0.6); }
    noFill(); stroke(...VERM); strokeWeight(2.5); rect(cx0 + ((bright.x - 1) * cw) / CW, cy0 + ((bright.y - 1) * ch) / CH, (3 * cw) / CW, (3 * ch) / CH);
    note('カメラ（40×30）', cx0, cy0 - 8, INK, 12); note('朱の枠 = 一番明るい所', cx0, cy0 + ch + 18, VERM, 12);
  }
  drawSelfTest();
}
function keyPressed() {
  if (key === 'c' || key === 'C') useCam = !useCam;
  if (key === 's' || key === 'S') saveCanvas('generative_policy_camera', 'png');
  let d = 0.06;
  if (key === LEFT_ARROW) obs[0] -= d; if (key === RIGHT_ARROW) obs[0] += d; if (key === UP_ARROW) obs[1] += d; if (key === DOWN_ARROW) obs[1] -= d;
  obs = [clampv(obs[0], -0.9, 0.9), clampv(obs[1], -0.5, 0.5)];
  if (key === ' ' || key === LEFT_ARROW || key === RIGHT_ARROW || key === UP_ARROW || key === DOWN_ARROW) regen();
  if (key === 'r' || key === 'R') { trainSeed++; rebuild(); }
  return false;
}

// やってみよう
// 1. スマホのライトをカメラに向け、左はし → まん中 → 右はしへゆっくり動かそう。道の山の数はどう変わる？
// 2. 部屋の明かりを消す・つけると、一番明るい所はどこに飛ぶ？ 観測がまちがうと行動はどうなる？
// 3. smoothObs の 0.7 / 0.3 を 0.95 / 0.05 にすると、動きはどう変わる？（反応の速さとゆれ）
// 4. brightest() を「いちばん赤い所」にすると、赤い物を障害物にできる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7530); let okB = true;
  for (let k = 0; k < 20; k++) { let g = new Float64Array(CW * CH); for (let j = 0; j < g.length; j++) g[j] = 60 * rnd(); let x = 2 + Math.floor(rnd() * (CW - 4)), y = 2 + Math.floor(rnd() * (CH - 4)); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) g[(y + dy) * CW + x + dx] = 240; g[3] = 255; let b = brightest(g, CW, CH); if (b.x !== x || b.y !== y) okB = false; }
  check('作った画像（明るい 3×3 の点 + 光りすぎた 1 画素）で、一番明るい所 = 点の中心（20 枚）', okB);
  let c0 = cellToObs(0, 0, CW, CH), c1 = cellToObs(CW - 1, CH - 1, CW, CH), cm = cellToObs(CW / 2 - 0.5, CH / 2 - 0.5, CW, CH);
  check('画像のマス → 障害物の位置：左上 → 左・上、右下 → 右・下、まん中 → (0, 0)', c0[0] < -0.85 && c0[1] > 0.45 && c1[0] > 0.85 && c1[1] < -0.45 && near(cm[0], 0, 1e-12) && near(cm[1], 0, 1e-12));
  seedRng(7519); let bad = 0; for (let k = 0; k < 500; k++) { let ox = -0.9 + 1.8 * rnd(), oy = -0.5 + rnd(), w = demoFor(ox, oy); if (pathHits(w[0], w[1], ox, oy, 0)) bad++; }
  check('お手本の道は障害物にも壁にもふれない（500 本）', bad === 0);
  let agree = true;
  for (let k = 0; k < 200; k++) {
    let ax = rnd() * 2 - 1, ay = rnd() * 2 - 1, bx = rnd() * 2 - 1, by = rnd() * 2 - 1, cx = rnd() - 0.5, cy = rnd() - 0.5, d = segDist(ax, ay, bx, by, cx, cy), best = Infinity;
    for (let i = 0; i <= 2000; i++) { let u = i / 2000; best = Math.min(best, Math.hypot(ax + u * (bx - ax) - cx, ay + u * (by - ay) - cy)); }
    if (!(d <= best + 1e-12 && best - d < 2e-3)) agree = false;
  }
  check('線分と点の距離 = 線分上の 2001 点の総当たり（200 通り）', agree);
  let X = buildIn(Float64Array.of(0.1, 0.2, 0.3, 0.4), 2, 2, [0.25, 0.75], Float64Array.of(-0.5, 0.6, 0.7, -0.8), 2), w = 2 + TEMB_N + 2;
  check('入力の並び：[x_t, 時刻の特徴, 条件]（幅 ' + w + '、条件は最後の 2 列）', X.length === 2 * w && X[0] === 0.1 && X[2] === 0.25 && X[w - 2] === -0.5 && X[2 * w - 1] === -0.8);
  let n0 = makeNet([2 + TEMB_N + 2, 6, 5, 2]), Y = new Float64Array(4); for (let j = 0; j < 4; j++) Y[j] = randn();
  let gr = zeroGrads(n0); mseStep(n0, X, Y, 2, gr);
  check('条件つきの入力で、逆伝播の勾配 = 中心差分（相対誤差 < 1e-4）', gradCheck(n0, () => mseLoss(n0, X, Y, 2), gr, 6) < 1e-4);
  let n = 300, dw = new Float64Array(2 * n), dc = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) { let ox = -0.9 + 1.8 * rnd(), oy = -0.5 + rnd(), ww = demoFor(ox, oy); dc[2 * i] = ox; dc[2 * i + 1] = oy; dw[2 * i] = ww[0]; dw[2 * i + 1] = ww[1]; }
  let n1 = makeNet([2 + TEMB_N + 2, 32, 32, 2]), o1 = makeAdam(n1), ex = new Float64Array(2 * n), ev = new Float64Array(2 * n), et = [];
  for (let k = 0; k < n; k++) { let t = rnd(); et.push(t); for (let q = 0; q < 2; q++) { let z = randn(); ex[2 * k + q] = (1 - t) * z + t * dw[2 * k + q]; ev[2 * k + q] = dw[2 * k + q] - z; } }
  let EX = buildIn(ex, n, 2, et, dc, 2), l0 = mseLoss(n1, EX, ev, n);
  for (let k = 0; k < 300; k++) fmTrainStep(n1, o1, dw, 2, 32, 0.006, (i) => [dc[2 * i], dc[2 * i + 1]], 2);
  check('300 回学習すると、決まった評価用の組で（条件つきの）速度を当てる損失が下がる', mseLoss(n1, EX, ev, n) < l0);
  reportSelfTest();
}

// ==================================================
// ここから下は「生成モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（インクのにじみ：生成りの紙、墨の文字、藍 = 生成したもの、朱 = お手本・データ）
const BG = [245, 241, 232];             // 背景（生成りの紙）
const INK = [30, 32, 44];               // 文字（墨）
const INDIGO = [46, 64, 152], VERM = [218, 72, 40], MOSS = [60, 126, 84], OCHRE = [186, 132, 24], PLUM = [126, 66, 140], TEAL = [22, 122, 136];
const DIMC = [114, 108, 100], PANEL = [234, 228, 216], LINEC = [192, 184, 170], OKC = [36, 128, 68], BADC = [200, 40, 50];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paper() {                      // 紙の地（にじみの点を一度だけ描いて使い回す。乱数の列は使わない）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.noStroke();
    for (let k = 0; k < 260; k++) {
      let hx = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, hy = Math.abs(Math.sin(k * 78.233) * 12345.678) % 1, hr = Math.abs(Math.sin(k * 3.7)) % 1;
      paperBuf.fill(INDIGO[0], INDIGO[1], INDIGO[2], 5); paperBuf.circle(hx * width, hy * height, 20 + 90 * hr);
    }
  }
  image(paperBuf, 0, 0);
}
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
// ---- 小さなニューラルネット（全結合、隠れ層は tanh、出力はそのまま）。誤差逆伝播は手書き、最適化は Adam
// net = { sizes: [入力, 隠れ, …, 出力], L: [{ W, b }, …] }（W[o * nin + i] = 入力 i → 出力 o の重み）
// まとめて計算：入力 X は B 行 × nin 列を 1 本の Float64Array に並べたもの（行 = 1 つの例）
function makeNet(sizes, gain) {
  let L = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nin * nout), sc = (gain || 1) * Math.sqrt(1 / nin);
    for (let j = 0; j < W.length; j++) W[j] = randn() * sc;
    L.push({ W, b: new Float64Array(nout), nin, nout });
  }
  return { sizes: sizes.slice(), L, acts: null, nB: 0 };
}
function netRun(net, X, B) {           // 前向き：B 個の例をまとめて。各層の出力を net.acts に残す（逆伝播で使う）
  if (net.nB !== B || !net.acts) { net.acts = [null]; for (let k = 0; k < net.L.length; k++) net.acts.push(new Float64Array(B * net.L[k].nout)); net.nB = B; }
  net.acts[0] = X;
  for (let k = 0; k < net.L.length; k++) {
    let { W, b, nin, nout } = net.L[k], h = net.acts[k], out = net.acts[k + 1], last = k === net.L.length - 1;
    for (let n = 0; n < B; n++) {
      let hi = n * nin, oi = n * nout;
      for (let o = 0; o < nout; o++) { let s = b[o], r = o * nin; for (let i = 0; i < nin; i++) s += W[r + i] * h[hi + i]; out[oi + o] = last ? s : Math.tanh(s); }
    }
  }
  return net.acts[net.L.length];
}
function netOut(net, x) { return Float64Array.from(netRun(net, Float64Array.from(x), 1)); }   // 1 つだけ
function zeroGrads(net) { return net.L.map((l) => ({ W: new Float64Array(l.W.length), b: new Float64Array(l.b.length) })); }
// ★ 逆伝播：gOut = ∂損失/∂出力（B 行）を受け取り、層を逆にたどって ∂損失/∂W, ∂損失/∂b を grads に足す。戻り値 = ∂損失/∂入力
function netBack(net, B, gOut, grads) {
  let g = gOut;
  for (let k = net.L.length - 1; k >= 0; k--) {
    let { W, nin, nout } = net.L[k], h = net.acts[k], gin = new Float64Array(B * nin), gW = grads ? grads[k].W : null, gb = grads ? grads[k].b : null;
    for (let n = 0; n < B; n++) {
      let hi = n * nin, oi = n * nout;
      for (let o = 0; o < nout; o++) {
        let go = g[oi + o], r = o * nin; if (go === 0) continue;
        if (gb) gb[o] += go;
        for (let i = 0; i < nin; i++) { if (gW) gW[r + i] += go * h[hi + i]; gin[hi + i] += go * W[r + i]; }
      }
    }
    if (k > 0) for (let j = 0; j < gin.length; j++) gin[j] *= 1 - h[j] * h[j];   // tanh の微分 1 − tanh²
    g = gin;
  }
  return g;
}
function makeAdam(net) { return { t: 0, m: zeroGrads(net), v: zeroGrads(net) }; }
function adamStep(net, opt, grads, lr) {   // Adam：勾配の平均 m と 2 乗の平均 v で 1 歩ずつ大きさをそろえる
  opt.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, opt.t), c2 = 1 - Math.pow(b2, opt.t);
  for (let k = 0; k < net.L.length; k++) for (let key2 of ['W', 'b']) {
    let p = net.L[k][key2], g = grads[k][key2], m = opt.m[k][key2], v = opt.v[k][key2];
    for (let j = 0; j < p.length; j++) {
      let gj = clampv(g[j], -1e3, 1e3); m[j] = b1 * m[j] + (1 - b1) * gj; v[j] = b2 * v[j] + (1 - b2) * gj * gj;
      p[j] -= (lr * (m[j] / c1)) / (Math.sqrt(v[j] / c2) + 1e-8);
    }
  }
}
// ★ 回帰の損失：0.5 × Σ(出力 − 正解)² の平均（B 行）。勾配を grads に足して損失を返す
function mseStep(net, X, Y, B, grads) {
  let out = netRun(net, X, B), g = new Float64Array(out.length), loss = 0;
  for (let j = 0; j < out.length; j++) { let e = out[j] - Y[j]; loss += 0.5 * e * e; g[j] = e / B; }
  netBack(net, B, g, grads); return loss / B;
}
function mseLoss(net, X, Y, B) { let out = netRun(net, X, B), s = 0; for (let j = 0; j < out.length; j++) s += 0.5 * (out[j] - Y[j]) ** 2; return s / B; }
function copyNet(net) { return { sizes: net.sizes.slice(), L: net.L.map((l) => ({ W: Float64Array.from(l.W), b: Float64Array.from(l.b), nin: l.nin, nout: l.nout })), acts: null, nB: 0 }; }
// ★ 勾配チェック：手で書いた勾配と、重みを ±h だけ動かした差分 (L(θ+h) − L(θ−h)) / 2h をくらべる（相対誤差の最大）
function gradCheck(net, lossOnly, grads, count) {
  let worst = 0, h = 1e-5;
  for (let k = 0; k < net.L.length; k++) for (let key2 of ['W', 'b']) {
    let p = net.L[k][key2], g = grads[k][key2];
    for (let c = 0; c < Math.min(count || 6, p.length); c++) {
      let j = Math.floor(rnd() * p.length), old = p[j];
      p[j] = old + h; let lp = lossOnly(); p[j] = old - h; let lm = lossOnly(); p[j] = old;
      let num = (lp - lm) / (2 * h), err = Math.abs(num - g[j]) / Math.max(1e-6, Math.abs(num) + Math.abs(g[j]));
      worst = Math.max(worst, err);
    }
  }
  return worst;
}
// ---- 時刻の埋め込み：t（0〜1）を sin と cos の特徴にして入力に足す（ネットが「いまどの段か」を知るため）
const TEMB_F = [1, 2, 4, 8];            // ★ 周波数（× π）
const TEMB_N = 1 + 2 * TEMB_F.length;   // 特徴の数（t そのもの + sin・cos）
function tEmbInto(arr, at, t) { arr[at] = t; for (let k = 0; k < TEMB_F.length; k++) { arr[at + 1 + 2 * k] = Math.sin(TEMB_F[k] * Math.PI * t); arr[at + 2 + 2 * k] = Math.cos(TEMB_F[k] * Math.PI * t); } }
// 入力の行を組み立てる：[x（dim 個）, 時刻の特徴, 条件（cdim 個）]。ts = 時刻（数 1 つ or B 個の配列）、cs = 条件（B × cdim、なければ null）
function buildIn(xs, B, dim, ts, cs, cdim) {
  let w = dim + TEMB_N + (cdim || 0), X = new Float64Array(B * w);
  for (let n = 0; n < B; n++) {
    let r = n * w; for (let i = 0; i < dim; i++) X[r + i] = xs[n * dim + i];
    tEmbInto(X, r + dim, typeof ts === 'number' ? ts : ts[n]);
    for (let i = 0; i < (cdim || 0); i++) X[r + dim + TEMB_N + i] = cs[n * cdim + i];
  }
  return X;
}
// ---- フローマッチング：x_t = (1 − t) · x_0 + t · x_1（x_0 = ノイズ、x_1 = データ）。ネットは速度 x_1 − x_0 を当てる
function fmTrainStep(net, opt, xs, dim, bs, lr, condOf, cdim, pairs) {   // pairs があれば（ノイズ, データ）の組をそのまま使う（リフロー）
  let n = xs.length / dim, x = new Float64Array(bs * dim), v = new Float64Array(bs * dim), ts = new Float64Array(bs), cs = cdim ? new Float64Array(bs * cdim) : null;
  for (let k = 0; k < bs; k++) {
    let i = Math.floor(rnd() * n), t = rnd();
    for (let d = 0; d < dim; d++) { let z = pairs ? pairs[i * dim + d] : randn(), x1 = xs[i * dim + d]; x[k * dim + d] = (1 - t) * z + t * x1; v[k * dim + d] = x1 - z; }
    ts[k] = t; if (cdim) { let c = condOf(i); for (let j = 0; j < cdim; j++) cs[k * cdim + j] = c[j]; }
  }
  let grads = zeroGrads(net), loss = mseStep(net, buildIn(x, bs, dim, ts, cs, cdim), v, bs, grads);
  adamStep(net, opt, grads, lr); return loss;
}
function predVel(net, x, B, dim, t, cs, cdim) { return netRun(net, buildIn(x, B, dim, t, cs, cdim), B); }
// ★ 常微分方程式 dx/dt = v(x, t) を 1 歩：オイラー法 / ホイン法（2 回聞いて平均）。velFn(x, t) は速度の配列を返す
function odeStep(velFn, x, t, h, heun) {
  let v1 = Float64Array.from(velFn(x, t));
  if (!heun) { for (let j = 0; j < x.length; j++) x[j] = clampv(x[j] + h * v1[j], -8, 8); return; }
  let xe = new Float64Array(x.length); for (let j = 0; j < x.length; j++) xe[j] = x[j] + h * v1[j];
  let v2 = velFn(xe, t + h); for (let j = 0; j < x.length; j++) x[j] = clampv(x[j] + 0.5 * h * (v1[j] + v2[j]), -8, 8);
}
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOff, xs) {   // arr[i] を x = i（xs があれば xs[i]）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function log10s(v) { return Math.log10(Math.max(1e-9, v)); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（線の色で先も塗る）
  let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1e-6) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = Math.min(hs || 7, L * 0.6);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; push(); noStroke(); fill(c); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function dots(pts, col, a, d, vw, r) {  // 点の集まり [x0, y0, …] を画面に（vw = { ox, oy, s }、y は上向き。r があれば −r〜r の外は描かない）
  noStroke(); fill(col[0], col[1], col[2], a);
  for (let i = 0; i < pts.length / 2; i++) { let x = pts[2 * i], y = pts[2 * i + 1]; if (r && (Math.abs(x) > r || Math.abs(y) > r)) continue; circle(vw.ox + x * vw.s, vw.oy - y * vw.s, d); }
}
function frameBox(vw, r, lab) {         // 正方形の窓（−r〜r）の枠と見出し
  noFill(); stroke(...LINEC); strokeWeight(1); rect(vw.ox - r * vw.s, vw.oy - r * vw.s, 2 * r * vw.s, 2 * r * vw.s, 6);
  if (lab) note(lab, vw.ox - r * vw.s, vw.oy - r * vw.s - 8, INK, 14);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
