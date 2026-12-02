// ============================================
// 14 ノイズから音が生まれる 🔊 ─ 8 音のメロディ（音の高さの列、半音で測った連続の数）を、04 と同じ拡散モデルで学んで生成する。
// お手本は 5 音音階（ド レ ミ ソ ラ）の上を小さく動くメロディ 600 本。生成はノイズ（でたらめな高さ）から 40 段で戻す。
// 段ごとに音を鳴らすと、はじめはでたらめな跳び、だんだんなめらかな動きに。最後の数段で「音階ガイダンス」（一番近い音階の音へ少し引く、10 のガイダンスと同じ考え）が音を音階に寄せる。
// まずクリックで音を ON（音量は小さめ）。拡散モデルで音楽を作る考え方をうんと小さくしたおもちゃ版。
// スペース 生成して聞く / P いまの段を鳴らす / N 音階にそろえて鳴らす / G 音階ガイダンス / ↑↓ 速さ / R 学習をやり直す
// ============================================

const NOTE = 8, NT = 40, PENTA = [0, 2, 4, 7, 9], BASE = 60;   // ★ 音の数、段の数、5 音音階（ドからの半音）、いちばん下の音（MIDI 60 = ド）
const HID = 64, BS = 64, STEPS_PER_FRAME = 4, TRAIN_MAX = 6000, NMEL = 600, MID_SEMI = 9, SCALEV = 6;   // 高さ v = (半音 − 9) / 6 で学ぶ
const LISTEN_AT = [40, 30, 20, 12, 6, 0], GUIDE = 0.3;   // ★ 鳴らす段、音階ガイダンスの強さ
let sch = null, melData = null, mnet, mopt, steps = 0, lossAcc = 0, lossHist = [], cur = null, curT = 0, hist = [], devHist = [], jumpHist = [], useGuide = true, playing = false, frameGap = 3, noteDur = 0.16;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  sch = makeSched(NT, 1e-3, 0.25); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function degToSemi(d) { return 12 * Math.floor(d / 5) + PENTA[((d % 5) + 5) % 5]; }   // 音階の何番目（0〜9）→ ドからの半音
function makeMelody() {                  // お手本：ド・ミ・ソから始め、−2〜+2 段ずつ動き、最後はド（低い or 高い）
  let d = [0, 2, 4][Math.floor(rnd() * 3)] + (rnd() < 0.4 ? 5 : 0), out = [];
  for (let i = 0; i < NOTE; i++) {
    if (i === NOTE - 1) d = d >= 3 ? 5 : 0;
    out.push(degToSemi(d)); let st = [-2, -1, -1, 0, 1, 1, 2][Math.floor(rnd() * 7)]; d = clampv(d + st, 0, 9);
  }
  return out;
}
function rebuild() {
  seedRng(7514); melData = new Float64Array(NOTE * NMEL);
  for (let k = 0; k < NMEL; k++) { let m = makeMelody(); for (let i = 0; i < NOTE; i++) melData[k * NOTE + i] = (m[i] - MID_SEMI) / SCALEV; }
  mnet = makeNet([NOTE + TEMB_N, HID, HID, NOTE]); mopt = makeAdam(mnet); steps = 0; lossAcc = 0; lossHist = [];
  trainSome(250); startGen(false);
}
function lrAt(s) { return 0.006 * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, s / TRAIN_MAX)))); }
function trainSome(k) {
  for (let i = 0; i < k && steps < TRAIN_MAX; i++) {
    lossAcc += diffTrainStep(mnet, mopt, sch, melData, NOTE, BS, lrAt(steps)); steps++;
    if (steps % 50 === 0) { lossHist.push(lossAcc / 50); lossAcc = 0; }
  }
}
function semiOf(v) { return v * SCALEV + MID_SEMI; }
function nearestScale(semi) { let best = 0, bd = Infinity; for (let d = 0; d <= 9; d++) { let q = degToSemi(d), e = Math.abs(semi - q); if (e < bd) { bd = e; best = q; } } return best; }   // ★ 一番近い音階の音
function scaleDev(x) { let s = 0; for (let i = 0; i < NOTE; i++) { let m = semiOf(x[i]); s += Math.abs(m - nearestScale(clampv(m, -6, 27))); } return s / NOTE; }   // 音階からの平均のずれ（半音）
function jumpOf(x) { let s = 0; for (let i = 1; i < NOTE; i++) s += Math.abs(semiOf(x[i]) - semiOf(x[i - 1])); return s / (NOTE - 1); }   // となりの音との平均の跳び（半音）
function startGen(play) { cur = new Float64Array(NOTE); for (let i = 0; i < NOTE; i++) cur[i] = randn(); curT = NT; hist = [Float64Array.from(cur)]; devHist = [scaleDev(cur)]; jumpHist = [jumpOf(cur)]; playing = play; if (play) playMel(cur, false); }
function scaleGuide(x, t) {             // ★ 音階ガイダンス：一番近い音階の音へ、残りの段が少ないほど強く引く
  let g = GUIDE * (1 - t / NT) ** 2;
  for (let i = 0; i < NOTE; i++) { let m = semiOf(x[i]), q = nearestScale(clampv(m, -6, 27)); x[i] += (g * (q - m)) / SCALEV; }
}
function reverseOne() {                  // ★ 逆向きの 1 段（04 と同じ）
  let eh = Float64Array.from(predEps(mnet, cur, 1, NOTE, curT, NT)); ddpmStep(sch, curT, cur, eh); curT--;
  if (useGuide) scaleGuide(cur, curT);
  hist.push(Float64Array.from(cur)); devHist.push(scaleDev(cur)); jumpHist.push(jumpOf(cur));
  if (playing && LISTEN_AT.includes(curT)) playMel(cur, false);
}
function playMel(x, snap) {              // 8 音を順に（音の高さはそのまま = 音階から外れた音も鳴る）
  startAudio(); if (!audioCtx) return;
  let t0 = audioCtx.currentTime + 0.03;
  for (let i = 0; i < NOTE; i++) { let m = clampv(semiOf(x[i]), -12, 30); if (snap) m = nearestScale(m); playNote(midiHz(BASE + m), t0 + i * noteDur, noteDur * 0.95, 'triangle', 0.5); }
}

function draw() {
  paper();
  trainSome(STEPS_PER_FRAME);
  if (curT > 0 && frameCount % frameGap === 0) reverseOne();
  hudTitle('ノイズから音が生まれる：拡散モデルでメロディを作り、段ごとに聞く 🔊', 'スペース 生成して聞く　P いまの段を鳴らす　N 音階にそろえて鳴らす　G 音階ガイダンス ' + (useGuide ? 'あり' : 'なし') + '　↑↓ 速さ　R 学習をやり直す　（学習 ' + steps + ' / ' + TRAIN_MAX + '、まずクリックで音 ON）');
  let gw = Math.min(width - 460, 760), g = { x: 70, y: 120, w: gw, h: Math.min(height - 260, 460), x0: -0.5, x1: NOTE - 0.5, y0: -4, y1: 24 };
  plotAxes(g, '何番目の音', '音の高さ（横線 = 5 音音階の音）　段 t = ' + curT, [0, 1, 2, 3, 4, 5, 6, 7], []);
  let nm = ['ド', 'レ', 'ミ', 'ソ', 'ラ'];
  for (let d = 0; d <= 9; d++) { let m = degToSemi(d); stroke(...LINEC); strokeWeight(d % 5 === 0 ? 2 : 1); line(g.x, gY(g, m), g.x + g.w, gY(g, m)); note(nm[d % 5], g.x - 28, gY(g, m) + 5, DIMC, 12); }
  for (let k = 0; k < hist.length; k++) {   // 段ごとの軌跡（古いほどうすい）
    let a = 30 + (190 * k) / Math.max(1, hist.length - 1), pts = []; for (let i = 0; i < NOTE; i++) pts.push([gX(g, i), gY(g, semiOf(hist[k][i]))]);
    stroke(INDIGO[0], INDIGO[1], INDIGO[2], k === hist.length - 1 ? 255 : a * 0.35); strokeWeight(k === hist.length - 1 ? 2.5 : 1); polyline(pts);
  }
  for (let i = 0; i < NOTE; i++) { let m = semiOf(cur[i]), q = nearestScale(clampv(m, -6, 27)); noStroke(); fill(...INDIGO); circle(gX(g, i), gY(g, m), 14); if (curT === 0) { fill(...VERM); circle(gX(g, i), gY(g, q), 7); } }
  if (curT === 0) note('朱の小さな点 = 一番近い音階の音（N で鳴らす）', g.x, g.y + g.h + 56, VERM, 13);
  // ---- 右：音階からのずれと学習
  let px = g.x + g.w + 50, pw = width - px - 30, gh = Math.max(70, Math.min(150, (height - 380) / 2));
  let g2 = { x: px, y: 140, w: pw, h: gh, x0: 0, x1: NT, y0: 0, y1: 8 };
  plotAxes(g2, '逆向きに進んだ段の数', '朱 = 音階からのずれ、藍 = となりの音との跳び（半音）', [0, 20, 40], [0, 4, 8]);
  drawCurve(g2, devHist, VERM, 2.5); drawCurve(g2, jumpHist, INDIGO, 2);
  note('お手本の跳び ≈ 2.6 半音。音階ガイダンス（G）' + (useGuide ? 'あり' : 'なし'), g2.x, g2.y + g2.h + 50, DIMC, 12);
  let g3 = { x: px, y: g2.y + gh + 100, w: pw, h: gh, x0: 0, x1: TRAIN_MAX / 50, y0: 0, y1: 1.6 };
  plotAxes(g3, '学習（× 50 回）', 'ノイズを当てる損失', [0, 60, 120], [0, 0.8, 1.6]); drawCurve(g3, lossHist, INDIGO, 2);
  note('鳴らす段：' + LISTEN_AT.join('・') + '（スペースで）', px, g3.y + g3.h + 50, INK, 13);
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === ' ') startGen(true);
  if (key === 'p' || key === 'P') playMel(cur, false);
  if (key === 'n' || key === 'N') playMel(cur, true);
  if (key === 'g' || key === 'G') useGuide = !useGuide;
  if (key === UP_ARROW) { frameGap = Math.max(1, frameGap - 1); noteDur = Math.max(0.08, noteDur - 0.02); }
  if (key === DOWN_ARROW) { frameGap = Math.min(8, frameGap + 1); noteDur = Math.min(0.3, noteDur + 0.02); }
  if (key === 'r' || key === 'R') rebuild();
  return false;
}

// やってみよう
// 1. スペースで何回か生成して、t = 40（ノイズ）と t = 0 の音をくらべよう。どの段から「音楽らしく」聞こえる？
// 2. 学習の最初（R の直後）と 6000 回後で、最後のずれ（右上のグラフ）はどう変わる？
// 3. makeMelody() の動き方を「大きく跳ぶ」に変えると、生成されるメロディも跳ぶようになる？
// 4. G で音階ガイダンスを消すと、最後の音はどれぐらい音階から外れる？ GUIDE を 1 にすると何が困る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('全体の音量 MASTER ≤ 0.2', MASTER <= 0.2);
  seedRng(7525); let onScale = true; for (let k = 0; k < 200; k++) for (let m of makeMelody()) if (nearestScale(m) !== m) onScale = false;
  check('お手本のメロディの音は全部 5 音音階の上（200 本）', onScale);
  let okN = true; for (let k = 0; k < 300; k++) { let m = rnd() * 21, q = nearestScale(m); if (!(Math.abs(m - q) <= 1.5) || nearestScale(q) !== q) okN = false; }
  check('一番近い音階の音：ずれは 1.5 半音以内、そろえた音をもう一度そろえても同じ', okN);
  let s1 = makeSched(NT, 1e-3, 0.25);
  check('最後の段 alpha_bar_40 < 0.01（ほぼただのノイズから始められる）', s1.abar[NT] < 0.01);
  let n0 = makeNet([NOTE + TEMB_N, 6, 5, NOTE]), xs = new Float64Array(3 * NOTE), Y = new Float64Array(3 * NOTE); for (let j = 0; j < xs.length; j++) { xs[j] = randn(); Y[j] = randn(); }
  let X = buildIn(xs, 3, NOTE, [0.2, 0.5, 0.9], null, 0), gr = zeroGrads(n0); mseStep(n0, X, Y, 3, gr);
  check('8 音の入力で、逆伝播の勾配 = 中心差分（相対誤差 < 1e-4）', gradCheck(n0, () => mseLoss(n0, X, Y, 3), gr, 6) < 1e-4);
  let d = new Float64Array(NOTE * 100); for (let k = 0; k < 100; k++) { let m = makeMelody(); for (let i = 0; i < NOTE; i++) d[k * NOTE + i] = (m[i] - MID_SEMI) / SCALEV; }
  let n1 = makeNet([NOTE + TEMB_N, 24, 24, NOTE]), o1 = makeAdam(n1), ex = new Float64Array(NOTE * 100), ee = new Float64Array(NOTE * 100), et = [];
  for (let k = 0; k < 100; k++) { let t = 1 + Math.floor(rnd() * NT), a = s1.abar[t]; et.push(t / NT); for (let i = 0; i < NOTE; i++) { let e = randn(); ee[k * NOTE + i] = e; ex[k * NOTE + i] = Math.sqrt(a) * d[k * NOTE + i] + Math.sqrt(1 - a) * e; } }
  let EX = buildIn(ex, 100, NOTE, et, null, 0), l0 = mseLoss(n1, EX, ee, 100);
  for (let s = 0; s < 300; s++) diffTrainStep(n1, o1, s1, d, NOTE, 32, 0.005);
  check('300 回学習すると、決まった評価用の組でノイズを当てる損失が下がる', mseLoss(n1, EX, ee, 100) < l0);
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
// ---- ノイズのスケジュール：x_t = √alpha_bar_t · x_0 + √(1 − alpha_bar_t) · eps
function makeSched(nT, b0, b1) {        // ★ β を b0 から b1 まで直線で増やす。alpha_bar_t = Π (1 − β_s)
  let beta = [0], abar = [1];
  for (let t = 1; t <= nT; t++) { let bt = b0 + ((b1 - b0) * (t - 1)) / Math.max(1, nT - 1); beta.push(bt); abar.push(abar[t - 1] * (1 - bt)); }
  return { nT, beta, abar };
}
// ★ 逆向きの 1 段（確率的）：x_{t−1} = (x_t − β_t/√(1 − alpha_bar_t) · eps_hat)/√(1 − β_t) + σ_t z
function ddpmStep(sch, t, x, eh) {
  let bt = sch.beta[t], a = 1 / Math.sqrt(1 - bt), c = bt / Math.sqrt(1 - sch.abar[t]), sg = t > 1 ? Math.sqrt((bt * (1 - sch.abar[t - 1])) / (1 - sch.abar[t])) : 0;
  for (let j = 0; j < x.length; j++) x[j] = clampv(a * (x[j] - c * eh[j]) + (sg > 0 ? sg * randn() : 0), -8, 8);
}
// ★ DDIM の 1 段（決定的）：x_0 を予想 → 前の段 tp の位置へ。tp = 0 なら x_0 そのもの
function ddimStep(sch, t, tp, x, eh) {
  let at = sch.abar[t], ap = sch.abar[tp];
  for (let j = 0; j < x.length; j++) { let x0 = clampv((x[j] - Math.sqrt(1 - at) * eh[j]) / Math.sqrt(at), -8, 8); x[j] = Math.sqrt(ap) * x0 + Math.sqrt(1 - ap) * eh[j]; }
}
function ddimTimes(nT, k) { let ts = []; for (let i = 0; i <= k; i++) ts.push(Math.round((nT * (k - i)) / k)); return ts; }   // k 段の DDIM で通る段（nT → 0）
// ---- 拡散モデル（DDPM）：ネットは x_t と段 t から、足されたノイズ eps を当てる
// ★ 学習の 1 歩：データから bs 個、段 t、ノイズ eps を引き、x_t から eps を当てる二乗誤差。condOf(i) = データ i の条件（なければ null）
function diffTrainStep(net, opt, sch, xs, dim, bs, lr, condOf, cdim) {
  let n = xs.length / dim, x = new Float64Array(bs * dim), eps = new Float64Array(bs * dim), ts = new Float64Array(bs), cs = cdim ? new Float64Array(bs * cdim) : null;
  for (let k = 0; k < bs; k++) {
    let i = Math.floor(rnd() * n), t = 1 + Math.floor(rnd() * sch.nT), a = Math.sqrt(sch.abar[t]), s = Math.sqrt(1 - sch.abar[t]);
    for (let d = 0; d < dim; d++) { let e = randn(); eps[k * dim + d] = e; x[k * dim + d] = a * xs[i * dim + d] + s * e; }
    ts[k] = t / sch.nT; if (cdim) { let c = condOf(i); for (let j = 0; j < cdim; j++) cs[k * cdim + j] = c[j]; }
  }
  let grads = zeroGrads(net), loss = mseStep(net, buildIn(x, bs, dim, ts, cs, cdim), eps, bs, grads);
  adamStep(net, opt, grads, lr); return loss;
}
function predEps(net, x, B, dim, t, nT, cs, cdim) { return netRun(net, buildIn(x, B, dim, t / nT, cs, cdim), B); }   // ネットの eps_hat（B 行）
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
// ---- 音の道具（Web Audio）。全体の音量 MASTER は 0.2 以下
const MASTER = 0.12;                   // ★ 全体の音量（0.2 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.2, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playNote(freq, when, dur, wave, vol) {   // 1 音（やわらかく立ち上がって消える）
  if (!audioCtx) return;
  let o = audioCtx.createOscillator(), gn = audioCtx.createGain();
  o.type = wave || 'triangle'; o.frequency.setValueAtTime(clampv(freq, 40, 4000), when);
  gn.gain.setValueAtTime(0.0001, when); gn.gain.exponentialRampToValueAtTime(clampv(vol === undefined ? 0.6 : vol, 0.001, 1), when + 0.02);
  gn.gain.exponentialRampToValueAtTime(0.001, when + dur);
  o.connect(gn); gn.connect(masterOut); o.start(when); o.stop(when + dur + 0.05);
}
function midiHz(mi) { return 440 * Math.pow(2, (mi - 69) / 12); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
