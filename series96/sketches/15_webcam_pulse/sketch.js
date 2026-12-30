// ============================================
// 15 カメラで脈波をさがす ─ 心臓が打つたびに皮膚の血液の量がわずかに変わり、顔の色（とくに緑）がごくわずかに明るくなったり暗くなったりする。
// 枠の中の緑の明るさの平均を時系列にし、20 Hz にならして 0.7〜3 Hz（42〜180 回/分）だけ通し、スペクトルのいちばん高い山をさがす。
// カメラが使えないときは、脈のある合成映像（顔の模型。緑が ± 0.4 % ゆれる）で同じ計算をする。C で切りかえ。
// 学習用・医療用ではありません。出てくる数字は正確ではなく、体調の判断には使えません
// 📷 カメラを使います（アドレスバーで許可。画像はブラウザの中だけで使い、どこにも送らない）
// C カメラ ／ 合成映像　↑↓ 合成映像の脈の速さ　E 色の変化を 50 倍にして見せる（合成映像）　S 画像を保存
// ============================================

const FSU15 = 20, NWIN15 = 256, NFFT15 = 1024;   // ★ ならしたあとのサンプリング周波数（Hz）、解析する点の数（12.8 秒）、FFT の長さ（0 を足してのばす）
const BAND15 = [0.7, 3];                   // ★ 通す周波数帯（Hz）= 42〜180 回/分
const SW15 = 48, SH15 = 36;                // 合成映像の大きさ（ピクセル）
const PULSE15 = 0.004, NOISE15 = 2.0;      // ★ 合成映像：緑のゆれの大きさ（割合）、1 ピクセルあたりの雑音（明るさ 0〜255 の単位）
let cap15 = null, useCam15 = true, bpmSet15 = 72, boost15 = false, tS15 = [], gS15 = [], res15 = null, img15 = null, noCam15 = 0, frame15 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  camOpen();
  img15 = createImage(SW15, SH15);
  seedRng(1515);
  if (!useCam15) prefill15();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function pulseShape(t, bpm) { let w = (2 * Math.PI * bpm * t) / 60; return Math.sin(w) + 0.3 * Math.sin(2 * w + 1.0); }   // 脈波の形の模型（基本の波 + 2 倍の波）
function inFace(x, y) { return ((x - SW15 / 2) / (0.30 * SW15)) ** 2 + ((y - SH15 / 2) / (0.42 * SH15)) ** 2 <= 1; }
function roi15(w, h) { return { x0: Math.floor(0.36 * w), x1: Math.ceil(0.64 * w), y0: Math.floor(0.30 * h), y1: Math.ceil(0.62 * h) }; }   // はかる枠（まん中）
function synthFrame(t, bpm, pulseAmp) {    // 合成映像の 1 枚：[R, G, B] の 3 面（0〜255）。照明がゆっくりゆれ、顔の緑だけが脈でゆれ、全体に雑音。乱数は rnd の続きから
  let n = SW15 * SH15, r = new Float64Array(n), g = new Float64Array(n), b = new Float64Array(n), lum = 1 + 0.02 * Math.sin(2 * Math.PI * 0.1 * t), pv = pulseAmp * pulseShape(t, bpm);
  for (let y = 0; y < SH15; y++) for (let x = 0; x < SW15; x++) {
    let i = y * SW15 + x, face = inFace(x, y);
    r[i] = (face ? 205 : 70) * lum + NOISE15 * randn(); g[i] = (face ? 150 * (1 + pv) : 80) * lum + NOISE15 * randn(); b[i] = (face ? 128 : 90) * lum + NOISE15 * randn();
  }
  return [r, g, b];
}
function roiMean(g, w, h) { let q = roi15(w, h), s = 0, c = 0; for (let y = q.y0; y < q.y1; y++) for (let x = q.x0; x < q.x1; x++) { s += g[y * w + x]; c++; } return c ? s / c : 0; }   // 枠の中の平均
function resample15(ts, gs, tEnd) {        // ばらばらの時刻の値 → 20 Hz の等間隔（直線でつなぐ）。tEnd までの 12.8 秒
  let u = new Float64Array(NWIN15), j = 0;
  for (let i = 0; i < NWIN15; i++) {
    let t = tEnd - (NWIN15 - 1 - i) / FSU15;
    while (j + 1 < ts.length - 1 && ts[j + 1] < t) j++;
    let t0 = ts[j], t1 = ts[j + 1], a = t1 > t0 ? clampv((t - t0) / (t1 - t0), 0, 1) : 0; u[i] = (1 - a) * gs[j] + a * gs[j + 1];
  }
  return u;
}
function bandGain(f) { return bqMag(bqMake('hp', FSU15, BAND15[0], 0.707), f, FSU15) * bqMag(bqMake('lp', FSU15, BAND15[1], 0.707), f, FSU15); }
function analyse15(u) {                    // 平均を引く → 0.7〜3 Hz を通す → ハン窓 → FFT → 帯の中のいちばん高い山（となりの 2 点を使って放物線で細かく）
  let m = meanOf(u), d = u.map((v) => v - m), y = bqRun(bqMake('lp', FSU15, BAND15[1], 0.707), bqRun(bqMake('hp', FSU15, BAND15[0], 0.707), d, true), true);
  let w = hannWin(NWIN15), z = new Float64Array(NFFT15); for (let i = 0; i < NWIN15; i++) z[i] = y[i] * w[i];
  let p = periodogram(z, 0, NFFT15, FSU15, null), k0 = Math.ceil((BAND15[0] * NFFT15) / FSU15), k1 = Math.floor((BAND15[1] * NFFT15) / FSU15), kb = k0, tot = 0;
  for (let k = k0; k <= k1; k++) { tot += p[k]; if (p[k] > p[kb]) kb = k; }
  let a = p[kb - 1], b = p[kb], c = p[kb + 1], den = a - 2 * b + c, off = Math.abs(den) > 1e-30 ? clampv((0.5 * (a - c)) / den, -0.5, 0.5) : 0;
  let near5 = 0; for (let k = Math.max(k0, kb - 5); k <= Math.min(k1, kb + 5); k++) near5 += p[k];
  return { d, y, p, bpm: (60 * (kb + off) * FSU15) / NFFT15, share: tot > 0 ? near5 / tot : 0 };   // share = 山のまわり（± 6 回/分）に集まっているパワーの割合
}
function offline15(bpm, pulseAmp, seed, jitter) {   // 13.5 秒ぶんの合成映像（毎秒 30 枚、jitter = 時刻のゆらぎ）を作って解析する
  rngPush(seed); let ts = [], gs = [];
  for (let k = 0; k < 405; k++) { let t = k / 30 + (jitter || 0) * (rnd() - 0.5); ts.push(t); gs.push(roiMean(synthFrame(t, bpm, pulseAmp)[1], SW15, SH15)); }
  rngPop(); return analyse15(resample15(ts, gs, 13.4));
}
function prefill15() { tS15 = []; gS15 = []; let t1 = millis() / 1000; for (let k = 400; k >= 1; k--) { let t = t1 - k / 30; tS15.push(t); gS15.push(roiMean(synthFrame(t, bpmSet15, PULSE15)[1], SW15, SH15)); } res15 = null; }   // 合成映像は、13 秒前からの分を先に作っておく
function grabCam15() {                     // カメラの画像 → 枠の中の緑の平均。映像がまだなら null
  if (!cap15 || !(cap15.width > 0)) return null;
  let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null;
  cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < 400) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let q = roi15(W, H), s = 0, c = 0; for (let y = q.y0; y < q.y1; y += 2) for (let x = q.x0; x < q.x1; x += 2) { s += cap15.pixels[4 * (y * W + x) + 1]; c++; }
  return c ? s / c : null;
}

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); } catch (e) { cap15 = null; useCam15 = false; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap15) camHalt(cap15.elt);
}

function draw() {
  camSync(useCam15);
  screenBg();
  hudTitle('カメラで脈波をさがす：顔の緑の明るさのゆれ → 0.7〜3 Hz → スペクトルの山', 'C カメラ ／ 合成映像（今：' + (useCam15 ? 'カメラ' : '合成映像') + '）　↑↓ 合成映像の脈 = ' + bpmSet15 + ' 回/分　E 色の変化を 50 倍に（' + (boost15 ? 'ON' : 'OFF') + '）　S 画像を保存　📷 画像はブラウザの中だけ');
  let t = millis() / 1000, vx = 70, vy = 130, vw = 400, vh = 300, gv = null;
  panelBox(vx - 1, vy - 1, vw + 2, vh + 2);
  if (useCam15) {
    gv = grabCam15();
    if (gv === null) { noCam15++; note('カメラを待っています…（許可が必要です）', vx + 20, vy + 40, AMBER, 14); if (noCam15 > 240) { useCam15 = false; prefill15(); } }   // 4 秒待っても映像が来なければ、合成映像に切りかえる
    else { noCam15 = 0; image(cap15, vx, vy, vw, vh); }
  }
  if (!useCam15) {
    frame15 = synthFrame(t, bpmSet15, PULSE15); gv = roiMean(frame15[1], SW15, SH15);
    let ex = boost15 ? 49 * 150 * PULSE15 * pulseShape(t, bpmSet15) : 0; img15.loadPixels();
    for (let i = 0; i < SW15 * SH15; i++) { let f = inFace(i % SW15, Math.floor(i / SW15)); img15.pixels[4 * i] = clampv(frame15[0][i], 0, 255); img15.pixels[4 * i + 1] = clampv(frame15[1][i] + (f ? ex : 0), 0, 255); img15.pixels[4 * i + 2] = clampv(frame15[2][i], 0, 255); img15.pixels[4 * i + 3] = 255; }
    img15.updatePixels(); drawingContext.imageSmoothingEnabled = false; image(img15, vx, vy, vw, vh); drawingContext.imageSmoothingEnabled = true;
  }
  let q = roi15(100, 100); noFill(); stroke(...AMBER); strokeWeight(2); rect(vx + (vw * q.x0) / 100, vy + (vh * q.y0) / 100, (vw * (q.x1 - q.x0)) / 100, (vh * (q.y1 - q.y0)) / 100);
  note('はかる枠（ここに顔のほおや額を入れる）', vx, vy + vh + 22, AMBER, 13);
  if (gv !== null && isFinite(gv)) { tS15.push(t); gS15.push(gv); while (tS15.length > 2 && tS15[0] < t - 16) { tS15.shift(); gS15.shift(); } }
  let have = tS15.length > 2 ? t - tS15[0] : 0, need = NWIN15 / FSU15;
  if (have >= need && (frameCount % 10 === 0 || !res15)) res15 = analyse15(resample15(tS15, gS15, t));
  note('緑の平均 = ' + (gv === null ? '—' : fmtN(gv, 2)) + '（0〜255）　' + (useCam15 ? 'カメラの映像' : '合成映像（顔の模型、' + SW15 + ' × ' + SH15 + ' ピクセル）'), vx, vy + vh + 48, DIMC, 13);
  note('学習用・医療用ではありません', vx, vy + vh + 76, ROSE, 14);
  note('数字は正確ではありません。動き・照明の変化・カメラの自動調整で', vx, vy + vh + 100, DIMC, 12); note('簡単にまちがった山が立ちます。体調の判断には使えません', vx, vy + vh + 118, DIMC, 12);
  // ---- 右：時系列とスペクトル
  let gx = 560, gw = 660;
  if (!res15) { note('データをためています… ' + fmtN(have, 1) + ' / ' + fmtN(need, 1) + ' 秒', gx, 200, AMBER, 16); drawSelfTest(); return; }
  let r = res15, rng1 = 1e-6, rng2 = 1e-6; for (let v of r.d) rng1 = Math.max(rng1, Math.abs(v)); for (let v of r.y) rng2 = Math.max(rng2, Math.abs(v));
  let gA = { x: gx, y: 130, w: gw, h: 110, x0: -need, x1: 0, y0: -1.15 * rng1, y1: 1.15 * rng1 };
  plotAxes(gA, '時間（秒、0 = 今）', '枠の中の緑の平均 − その平均（明るさの単位）　20 Hz にならしたもの', [-12, -9, -6, -3, 0], [+(-rng1).toPrecision(2), 0, +rng1.toPrecision(2)]);
  drawTrace(gA, r.d, DIMC, 1.3, 0, NWIN15, FSU15, -need);
  let gB = { x: gx, y: 310, w: gw, h: 110, x0: -need, x1: 0, y0: -1.15 * rng2, y1: 1.15 * rng2 };
  plotAxes(gB, '時間（秒）', '0.7〜3 Hz だけを通したあと（脈波の候補）', [-12, -9, -6, -3, 0], [+(-rng2).toPrecision(2), 0, +rng2.toPrecision(2)]);
  drawTrace(gB, r.y, GREEN, 1.6, 0, NWIN15, FSU15, -need);
  let pm = 1e-30, k0 = Math.ceil((BAND15[0] * NFFT15) / FSU15), k1 = Math.floor((BAND15[1] * NFFT15) / FSU15); for (let k = k0; k <= k1; k++) pm = Math.max(pm, r.p[k]);
  let gC = { x: gx, y: 490, w: gw, h: 170, x0: 30, x1: 200, y0: 0, y1: 1.1 };
  plotAxes(gC, '1 分あたりの回数（= 周波数 × 60）', 'スペクトル（いちばん高い山を 1）', [42, 60, 90, 120, 150, 180], [0, 0.5, 1]);
  let pts = []; for (let k = Math.floor((0.5 * NFFT15) / FSU15); k <= Math.ceil((3.34 * NFFT15) / FSU15); k++) pts.push([gX(gC, (60 * k * FSU15) / NFFT15), gY(gC, Math.min(1.1, r.p[k] / pm))]);
  stroke(...GREEN); strokeWeight(2); polyline(pts);
  stroke(...AMBER); strokeWeight(1.5); line(gX(gC, r.bpm), gC.y, gX(gC, r.bpm), gC.y + gC.h);
  if (!useCam15) { stroke(CYAN[0], CYAN[1], CYAN[2], 160); strokeWeight(1); line(gX(gC, bpmSet15), gC.y, gX(gC, bpmSet15), gC.y + gC.h); }
  note('スペクトルの山 = ' + fmtN(r.bpm, 1) + ' 回/分' + (useCam15 ? '' : '　（合成映像に入れた脈 = ' + bpmSet15 + ' 回/分）'), gx, 722, AMBER, 16);
  note('山のまわり（± 6 回/分）に集まっているパワー = ' + fmtN(100 * r.share, 0) + ' %' + (r.share < 0.5 ? '　← 山がはっきりしない。信用できない' : ''), gx, 748, r.share < 0.5 ? ROSE : DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'c' || key === 'C') { useCam15 = !useCam15 && !!cap15; noCam15 = 0; tS15 = []; gS15 = []; res15 = null; if (!useCam15) prefill15(); }
  if (key === UP_ARROW) { bpmSet15 = Math.min(150, bpmSet15 + 6); if (!useCam15) prefill15(); }
  if (key === DOWN_ARROW) { bpmSet15 = Math.max(48, bpmSet15 - 6); if (!useCam15) prefill15(); }
  if (key === 'e' || key === 'E') boost15 = !boost15;
  if (key === 's' || key === 'S') saveCanvas('webcam_pulse', 'png');
  return false;
}

// やってみよう
// 1. 合成映像（C）で ↑↓ を押して脈の速さを変えよう。スペクトルの山は何秒くらいで追いつく？ なぜすぐには変わらない？
// 2. E を押すと、顔の色のゆれが 50 倍になって見える。ふだんは見えないほど小さい変化だとわかる
// 3. ★ PULSE15 を 0.0005 にすると、山はまだ見つかる？ NOISE15 を 10 にすると？「集まっているパワー」の数字はどう変わる？
// 4. カメラで試すときは、顔を動かさず、明るい場所で。手で顔をあおぐと何が起きる？（動きの雑音。03 と同じ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = offline15(72, PULSE15, 15, 0), b = offline15(96, PULSE15, 16, 0);
  check('合成映像から脈の速さを取りもどす：72 → ' + fmtN(a.bpm, 1) + '、96 → ' + fmtN(b.bpm, 1) + ' 回/分（どちらも ± 3 以内）', near(a.bpm, 72, 3) && near(b.bpm, 96, 3));
  let c = offline15(84, PULSE15, 17, 0.02);
  check('映像の時刻が ± 10 ms ばらついても、ならして取りもどせる（84 → ' + fmtN(c.bpm, 1) + ' 回/分、± 3 以内）', near(c.bpm, 84, 3));
  let z = offline15(72, 0, 15, 0);
  check('脈を入れない映像では、山のまわりに集まるパワーが小さい（' + fmtN(100 * z.share, 0) + ' % < 脈あり ' + fmtN(100 * a.share, 0) + ' % の半分）', a.share > 0.7 && z.share < 0.5 * a.share);
  check('通す帯：1.2 Hz は 0.8 以上、0.1 Hz（照明のゆれ）は 0.05 以下、8 Hz は 0.2 以下', bandGain(1.2) > 0.8 && bandGain(0.1) < 0.05 && bandGain(8) < 0.2 && bandGain(0) < 1e-9);
  let flat = new Float64Array(SW15 * SH15).fill(123), q = roi15(SW15, SH15), allIn = true, cnt = 0; for (let y = q.y0; y < q.y1; y++) for (let x = q.x0; x < q.x1; x++) { cnt++; if (!inFace(x, y)) allIn = false; }
  check('枠の平均：どこも 123 の画像なら 123。枠（' + cnt + ' ピクセル）は全部、顔の模型の中', near(roiMean(flat, SW15, SH15), 123, 1e-9) && allIn && cnt > 100);
  let ts = [], gs = []; for (let k = 0; k < 405; k++) { ts.push(k / 30); gs.push(150 + Math.sin((2 * Math.PI * 1.23 * k) / 30)); }
  let s = analyse15(resample15(ts, gs, 13.4));
  check('1.23 Hz の正弦波（73.8 回/分）→ ' + fmtN(s.bpm, 2) + ' 回/分（± 0.5 以内。山の位置を放物線で細かく読む）', near(s.bpm, 73.8, 0.5));
  check('同じ種なら同じ結果、種を変えると雑音が変わる', a.bpm === offline15(72, PULSE15, 15, 0).bpm && intHash([a.d]) !== intHash([offline15(72, PULSE15, 99, 0).d]));
  reportSelfTest();
}

// ==================================================
// ここから下は「生体信号の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（計測器の画面：暗い緑の地、蛍光の緑の波形、こはく色の合図）
const BGC = [9, 20, 16];              // 背景
const INK = [228, 238, 231];             // 文字
const GREEN = [84, 232, 142], AMBER = [255, 186, 66], CYAN = [102, 204, 238], ROSE = [255, 112, 104];
const OKC = [84, 232, 142], BADC = [255, 112, 104];
const DIMC = [146, 168, 156], PANEL = [14, 30, 24], LINEC = [44, 74, 62];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function screenBg() { background(...BGC); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号・同じ雑音をくり返せる）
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
function whiteNoise(n, seed) { rngPush(seed); let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); rngPop(); return o; }   // 平均 0・分散 1 の白色雑音
// ---- 2 次の IIR フィルタ（バイカッド）。係数は RBJ の式。y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
function bqMake(kind, fs, f0, Q) {     // kind = 'lp' ローパス / 'hp' ハイパス / 'bp' バンドパス（山の高さ 1）/ 'notch' ノッチ
  let w = (2 * Math.PI * f0) / fs, cw = Math.cos(w), al = Math.sin(w) / (2 * Q), b0, b1, b2, a0 = 1 + al;
  if (kind === 'lp') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; }
  else if (kind === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; }
  else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1; b1 = -2 * cw; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * cw) / a0, a2: (1 - al) / a0 };
}
function bqRun(c, x, warm) {           // 1 サンプルずつ計算（転置直接形 II）。warm = true なら、x[0] がずっと続いていたものとして始める
  let n = x.length, y = new Float64Array(n), z1 = 0, z2 = 0;
  if (warm && n) { let g = (c.b0 + c.b1 + c.b2) / (1 + c.a1 + c.a2), y0 = g * x[0]; z1 = y0 - c.b0 * x[0]; z2 = z1 - c.b1 * x[0] + c.a1 * y0; }
  for (let i = 0; i < n; i++) { let v = x[i], o = c.b0 * v + z1; z1 = c.b1 * v - c.a1 * o + z2; z2 = c.b2 * v - c.a2 * o; y[i] = o; }
  return y;
}
function bqMag(c, f, fs) {             // 周波数 f での通しやすさ |H(f)|（上と同じ係数から計算）
  let w = (2 * Math.PI * f) / fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = c.b0 + c.b1 * c1 + c.b2 * c2, ni = -(c.b1 * s1 + c.b2 * s2), dr = 1 + c.a1 * c1 + c.a2 * c2, di = -(c.a1 * s1 + c.a2 * s2);
  return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
}
// ---- 高速フーリエ変換（基数 2。長さは 2 のべき）。re, im を書きかえる。X[k] = Σ x[n]·exp(−2πi·kn/N)
function fftInPlace(re, im) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        let ur = re[i + k], ui = im[i + k], vr = re[i + k + half] * cr - im[i + k + half] * ci, vi = re[i + k + half] * ci + im[i + k + half] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + half] = ur - vr; im[i + k + half] = ui - vi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function hannWin(n) { let w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); return w; }
function periodogram(x, i0, n, fs, win) {   // x[i0 .. i0+n) のパワースペクトル密度（片側、単位² / Hz）。長さ n/2 + 1、k 番目の周波数は k·fs/n
  let re = new Float64Array(n), im = new Float64Array(n), ws = 0;
  for (let i = 0; i < n; i++) { let w = win ? win[i] : 1; re[i] = x[i0 + i] * w; ws += w * w; }
  fftInPlace(re, im);
  let p = new Float64Array(n / 2 + 1);
  for (let k = 0; k <= n / 2; k++) p[k] = ((k === 0 || k === n / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k])) / (fs * ws);
  return p;
}
// ---- 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
function intHash(arrs) {
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1, lx（横軸を対数に）, ly（縦軸を対数に） }
function gX(g, v) { let u = g.lx ? Math.log(Math.max(v, 1e-300) / g.x0) / Math.log(g.x1 / g.x0) : (v - g.x0) / (g.x1 - g.x0); return g.x + clampv(u, -0.02, 1.02) * g.w; }
function gY(g, v) { let u = g.ly ? Math.log(Math.max(v, 1e-300) / g.y0) / Math.log(g.y1 / g.y0) : (v - g.y0) / (g.y1 - g.y0); return g.y + g.h - clampv(u, -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {   // 枠・目もりの線・数字・軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 130);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawTrace(g, arr, col, sw, i0, n, fs, t0) {   // 波形：arr[i0 .. i0+n) を、時刻 t0 + k/fs の位置に。点が多いときは画面の 1 列ごとに最小と最大を描く（とがった山を落とさない）
  i0 = i0 || 0; n = n === undefined ? arr.length - i0 : n; fs = fs || 1; t0 = t0 || 0;
  let per = Math.max(1, Math.floor(n / (g.w * 1.5))), pts = [];
  for (let k = 0; k < n; k += per) {
    let lo = Infinity, hi = -Infinity, e = Math.min(n, k + per);
    for (let j = k; j < e; j++) { let v = arr[i0 + j]; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (!(hi >= lo)) continue;
    let x = gX(g, t0 + k / fs); pts.push([x, gY(g, lo)]); if (per > 1) pts.push([x, gY(g, hi)]);
  }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
