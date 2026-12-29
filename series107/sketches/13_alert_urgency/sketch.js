// ============================================
// 13 急いでいる音 ─ くり返しの速さ・高さ・立ち上がりで変わる「急ぎ度」。大事さと急ぎ度をそろえると、お知らせはわかりやすくなる。
// 急ぎ度 = 0.45·速さ + 0.30·高さ + 0.25·立ち上がりの鋭さ（それぞれ対数めもりで 0〜1）。この教材で決めた模型で、本物の警報の基準ではない。
// 真珠のような粒 1 つ = 音 1 回。間かく = くり返しの速さ、色 = 高さ、左がわの傾き = 立ち上がり。右の図で、斜めの線に近いほど「そろっている」。
// 1〜3 知らせをえらぶ　← → 速さ　↑↓ 高さ　Z X 立ち上がり　O 大事さにそろえる　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const EV13 = [['お湯がわいた', 0.25, 'あとで行けばよい'], ['扉が開いたまま', 0.55, 'そろそろ行きたい'], ['煙を見つけた', 0.95, 'いますぐ']];   // ★ 知らせと、大事さ（0〜1、この教材で決めた値）
const BAD13 = [[5.2, 2200, 8], [2.4, 700, 40], [0.8, 420, 150]];           // わるい設計：お湯が大さわぎ、煙がのんびり [回/秒, Hz, ms]
const LIM13 = [[0.5, 8], [300, 3000], [5, 200]], WT13 = [0.45, 0.3, 0.25];  // ★ 動かせる範囲と、模型の重み
let set13 = [], goal13 = [], sel13 = 0, last13 = -1, tick13 = 0, pan13 = [], tA13 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); restart13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { set13 = BAD13.map((p) => p.slice()); goal13 = BAD13.map((p) => p.slice()); sel13 = 0; tick13 = 0; last13 = -1; tA13 = 0; pan13 = panel13(2); }
function part13(p) { let q = LIM13.map(([a, b], k) => clampv(Math.log(p[k] / a) / Math.log(b / a), 0, 1)); return [q[0], q[1], 1 - q[2]]; }   // 3 つの性質を 0〜1 に（立ち上がりは、短いほど 1）
function urge13(p) { let q = part13(p); return WT13[0] * q[0] + WT13[1] * q[1] + WT13[2] * q[2]; }
function match13(im) { return LIM13.map(([a, b], k) => a * Math.pow(b / a, k === 2 ? 1 - im : im)); }     // 3 つの性質を、全部「大事さ」と同じ 0〜1 の位置に置く
function gap13(st) { return meanOf(st.map((p, i) => Math.abs(urge13(p) - EV13[i][1]))); }
function panel13(seed) { let o = []; rngPush(1300 + seed); for (let i = 0; i < 30; i++) o.push([1 + 0.25 * randn(), 1 + 0.25 * randn(), 1 + 0.25 * randn(), 0.05 * randn()]); rngPop(); return o; }
function ask13(p, r) { let q = part13(p), a = 0, b = 0; for (let k = 0; k < 3; k++) { let w = Math.max(0.05, r[k]) * WT13[k]; a += w * q[k]; b += w; } return clampv(a / b + r[3], 0, 1); }   // 1 人ずつ、重みのかけ方が少しちがう
function pitchCol13(f) { return mixCol(MIST, ROSE, Math.log(f / 300) / Math.log(10)); }

function draw() {
  hallBg();
  hudTitle('急いでいる音', '1〜3 知らせ　← → 速さ　↑↓ 高さ　Z X 立ち上がり　O 大事さにそろえる　A 自動　R はじめから　Q 音　S 画像を保存');
  let dt = Math.min(deltaTime, 100) / 1000; if (autoOn) { tA13 += dt; let p = tA13 % 18; goal13 = (p < 7 ? BAD13 : EV13.map((e) => match13(e[1]))).map((q) => q.slice()); sel13 = Math.floor(tA13 / 2.4) % 3; }
  set13.forEach((s, i) => s.forEach((v, k) => (s[k] = Math.exp(Math.log(v) + (Math.log(goal13[i][k]) - Math.log(v)) * (1 - Math.exp(-dt / 0.35))))));
  tick13 += dt * set13[sel13][0]; let n = Math.floor(tick13); if (n !== last13) { last13 = n; let p = set13[sel13], d = Math.min(0.32, 0.55 / p[0]); playTone([[p[1], 1], [p[1] * 2, 0.4], [p[1] * 3, 0.2]], nowS(), Math.max(d, p[2] / 1000 + 0.05), p[2] / 1000, 0.4); }
  // ---- 左：3 つの知らせ。粒の列がゆっくり流れる
  let x0 = 36, w = width * 0.56, ch = (height - 150) / 3; EV13.forEach((e, i) => {
    let y = 92 + i * ch, h = ch - 14, p = set13[i], u = urge13(p), on = i === sel13, col = pitchCol13(p[1]); panelBox(x0, y, w, h); if (on) { noFill(); stroke(...col); strokeWeight(2.5); rect(x0, y, w, h, 14); }
    say((i + 1) + '  ' + e[0], x0 + 18, y + 32, on ? INK : DIMC, 20); say('大事さ ' + fmtN(e[1]) + '：' + e[2], x0 + 18, y + 56, BRASS, 13); let sx = x0 + 18, sw = w - 36, by = y + h - 58, amp = h * 0.27, spanT = 3, c = drawingContext, t0 = (millis() / 1000) * 0.22;
    c.save(); c.beginPath(); c.rect(sx, y + 62, sw, h - 88); c.clip(); let gap = 1 / p[0], dur = Math.min(0.62 * gap, 0.34), r1 = Math.min(p[2] / 1000, dur * 0.7), k0 = Math.floor(t0 / gap) - 1; for (let k = k0; k * gap < t0 + spanT; k++) { let X = (t) => sx + (sw * (k * gap + t - t0)) / spanT, g = c.createLinearGradient(0, by - amp, 0, by + amp * 0.4); g.addColorStop(0, `rgb(${mixCol(col, INK, 0.35).map(Math.round)})`); g.addColorStop(1, `rgba(${col.map(Math.round)},0.25)`); c.fillStyle = g; c.beginPath(); c.moveTo(X(0), by); c.lineTo(X(r1), by - amp); c.quadraticCurveTo(X(dur), by - amp * 0.95, X(dur), by); c.quadraticCurveTo(X(dur), by + amp * 0.38, X(r1), by + amp * 0.4); c.lineTo(X(0), by); c.fill(); } c.restore();
    say(fmtN(p[0], 1) + ' 回/秒　' + fmtN(p[1], 0) + ' Hz　立ち上がり ' + fmtN(p[2], 0) + ' ms', x0 + 18, y + h - 12, INK, 13); say('急ぎ度 ' + fmtN(u), x0 + w - 18, y + 34, col, 22, RIGHT); let d = u - e[1]; say(Math.abs(d) < 0.08 ? '大事さとそろっている' : d > 0 ? 'さわぎすぎ' : 'のんびりしすぎ', x0 + w - 18, y + 56, Math.abs(d) < 0.08 ? OKC : BADC, 13, RIGHT);
  });
  // ---- 右上：大事さ × 急ぎ度
  let gx = x0 + w + 66, gs = Math.min(width - gx - 40, height * 0.46), g = { x: gx, y: 122, w: gs, h: gs, x0: 0, x1: 1, y0: 0, y1: 1 }; plotAxes(g, '知らせの大事さ', '音の急ぎ度（この教材で決めた模型）', [0, 0.5, 1], [0, 0.5, 1]); let c = drawingContext, gr = c.createLinearGradient(g.x, g.y + g.h, g.x + g.w, g.y); gr.addColorStop(0, 'rgba(160,194,214,0.35)'); gr.addColorStop(1, 'rgba(236,126,152,0.45)'); c.save(); c.beginPath(); c.rect(g.x, g.y, g.w, g.h); c.clip(); c.strokeStyle = gr; c.lineWidth = gs * 0.16; c.beginPath(); c.moveTo(g.x, g.y + g.h); c.lineTo(g.x + g.w, g.y); c.stroke(); c.restore();
  say('さわぎすぎ', g.x + 14, g.y + 26, DIMC, 14); say('のんびりしすぎ', g.x + g.w * 0.8, g.y + g.h - 16, DIMC, 14, RIGHT);
  EV13.forEach((e, i) => { let px = gX(g, e[1]), py = gY(g, urge13(set13[i])), col = pitchCol13(set13[i][1]); stroke(...col, 130); strokeWeight(1.5); line(px, py, px, gY(g, e[1])); if (i === sel13) for (let r of pan13) { noStroke(); fill(...INK, 80); ellipse(px + r[3] * 160, gY(g, ask13(set13[i], r)), 5, 5); } glowDot(px, py, i === sel13 ? 10 : 7, col, 60); say(i + 1, px, py + 5, HALL, 13, CENTER); });
  // ---- 右下：内わけ
  let y = g.y + g.h + 66, q = part13(set13[sel13]); say(EV13[sel13][0] + ' の急ぎ度の内わけ', gx, y, INK, 15); [['くり返しの速さ', 0, ROSE], ['高さ', 1, BRASS], ['立ち上がりの鋭さ', 2, MIST]].forEach(([nm, k, col], i) => { say(nm, gx, y + 28 + i * 24, DIMC, 13); hbar(gx + 124, y + 18 + i * 24, gs - 214, 11, q[k], col); say(fmtN(q[k]) + ' × ' + fmtN(WT13[k]), gx + gs, y + 28 + i * 24, INK, 12, RIGHT); });
  say('大事さとのずれの平均 ' + fmtN(gap13(set13), 2), gx, y + 112, gap13(set13) < 0.06 ? OKC : BADC, 18); sayBox('O でそろえる。小さな点 = 合成の評価者 30 人。どの知らせもさわがしいと、本当に急ぐときに気づきにくい', gx, y + 138, gs, DIMC, 13); soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { firstClick(); let i = Math.floor((mouseY - 92) / ((height - 150) / 3)); if (mouseX < 36 + width * 0.56 && i >= 0 && i < 3) { sel13 = i; tick13 = 0; last13 = -1; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('alert_urgency', restart13)) return false; let g = goal13[sel13], mv = (k, r) => (g[k] = clampv(g[k] * r, LIM13[k][0], LIM13[k][1]));
  if (key >= '1' && key <= '3') sel13 = +key - 1; else if (key === RIGHT_ARROW) mv(0, 1.15); else if (key === LEFT_ARROW) mv(0, 1 / 1.15); else if (key === UP_ARROW) mv(1, 1.12); else if (key === DOWN_ARROW) mv(1, 1 / 1.12); else if (key === 'z' || key === 'Z') mv(2, 1 / 1.25); else if (key === 'x' || key === 'X') mv(2, 1.25); else if (key === 'o' || key === 'O') goal13 = EV13.map((e) => match13(e[1])); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. わるい設計のまま 1 と 3 を聞きくらべよう。画面を見ないで、どちらが「いますぐ」に聞こえる？
// 2. O を使わず、← → だけで 3 つをそろえてみよう。速さだけで足りる？ 足りないときは何を変える？
// 3. ★ EV13 を、自分の部屋や学校の知らせに書きかえよう。大事さは、だれが・いつ決める？
// 4. 音が聞こえにくい人・場面では？ 光やふるえと組み合わせる設計を考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let base = [2, 900, 40], up = true; for (let k = 0; k < 3; k++) for (let i = 0; i < 20; i++) { let a = base.slice(), b = base.slice(), [lo, hi] = LIM13[k]; a[k] = lo * Math.pow(hi / lo, i / 20); b[k] = lo * Math.pow(hi / lo, (i + 1) / 20); let d = urge13(b) - urge13(a); if (k === 2 ? !(d < -1e-6) : !(d > 1e-6)) up = false; }
  check('速くする・高くする・立ち上がりを短くすると、それぞれ急ぎ度は必ず上がる（3 × 20 か所）', up);
  check('いちばんのんびり = 0、いちばん急ぎ = 1、重みの合計は 1', near(urge13([0.5, 300, 200]), 0, 1e-12) && near(urge13([8, 3000, 5]), 1, 1e-12) && near(sumOf(WT13), 1, 1e-12)); check('速さは比で効く：0.5 → 1 と 4 → 8 回/秒 の差は同じ', near(urge13([1, 900, 40]) - urge13([0.5, 900, 40]), urge13([8, 900, 40]) - urge13([4, 900, 40]), 1e-12) && urge13([1, 900, 40]) - urge13([0.5, 900, 40]) > 0.05);
  check('「そろえる」と、急ぎ度 = 大事さ になる（11 段階）', [...Array(11).keys()].every((i) => near(urge13(match13(i / 10)), i / 10, 1e-9)));
  let bad = gap13(BAD13), good = gap13(EV13.map((e) => match13(e[1]))); check('わるい設計のずれ（' + fmtN(bad) + '）は、そろえると 0 になる', bad > 0.25 && good < 1e-9); check('わるい設計では、お湯のほうが煙より急いで聞こえる（順番が逆）', urge13(BAD13[0]) > urge13(BAD13[2]) + 0.3 && EV13[0][1] < EV13[2][1]);
  let pn = panel13(2), m = (p) => meanOf(pn.map((r) => ask13(p, r))); check('30 人の平均は模型の値から ±0.05 以内', [BAD13[0], BAD13[1], BAD13[2], match13(0.5)].every((p) => near(m(p), urge13(p), 0.05)) && new Set(pn.map((r) => fmtN(ask13(BAD13[1], r), 3))).size > 10);
  reportSelfTest();
}

// ==================================================
// ここから下は「音の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜のホール：なすび色の暗がり、真ちゅう、ばら色、うすい霧の色）
const HALL = [22, 13, 27];               // 背景（なすび色の暗がり）
const INK = [246, 237, 226];             // 文字（オフホワイト）
const BRASS = [224, 180, 100], ROSE = [236, 126, 152], MIST = [160, 194, 214], PLUM = [150, 104, 172], OKC = [150, 212, 172], BADC = [255, 96, 96];
const DIMC = [180, 164, 184], PANEL = [36, 23, 43], LINEC = [84, 62, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hallBg() {                      // 舞台のあかりのような、まるくやわらかい背景
  background(...HALL);
  let c = drawingContext, g = c.createRadialGradient(width * 0.5, height * 1.05, 40, width * 0.5, height * 1.05, Math.max(width, height) * 0.85);
  g.addColorStop(0, 'rgba(112,52,86,0.42)'); g.addColorStop(0.5, 'rgba(62,32,66,0.25)'); g.addColorStop(1, 'rgba(22,13,27,0)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(PANEL[0], PANEL[1], PANEL[2], 215); rect(x, y, w, h, r === undefined ? 14 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function glowDot(x, y, r, col, a) {      // ぼんやり光る点
  noStroke(); for (let k = 3; k >= 1; k--) { fill(col[0], col[1], col[2], (a === undefined ? 40 : a) / k); ellipse(x, y, r * (2 + k * 1.1), r * (2 + k * 1.1)); }
  fill(...col); ellipse(x, y, r * 2, r * 2);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function nowS() { return performance.now() / 1000; }
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function whenAt(te) { return audioCtx.currentTime + Math.max(0, te - nowS()) + 0.03; }   // 画面の時刻 te [秒] → 音の時刻
function playTone(ps, te, dur, atk, vol) {   // ps = [[周波数, 強さ], …] を時刻 te から dur 秒。atk 秒で立ち上がり、最後は 0 へ
  if (!soundOn || !ps.length) return; let t = whenAt(te), g = audioCtx.createGain(), tot = 0; for (let p of ps) tot += p[1];
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + atk); g.gain.setTargetAtTime(Math.min(0.6, vol) * 0.5, t + atk, dur * 0.3); g.gain.setTargetAtTime(0, t + Math.max(atk, dur * 0.8), dur * 0.06 + 0.01); g.connect(masterOut.inlet);
  for (let p of ps) { if (p[0] > 9000) continue; let o = audioCtx.createOscillator(), a = audioCtx.createGain(); o.frequency.value = p[0]; a.gain.value = p[1] / tot; o.connect(a); a.connect(g); o.start(t); o.stop(t + dur * 1.4 + 0.1); }
}
function playBuf(x, fs, te, vol, looped) {   // 計算した波 x をそのまま鳴らす → 止めるための { src, g }
  if (!soundOn) return null; let b = audioCtx.createBuffer(1, x.length, fs), d = b.getChannelData(0), t = whenAt(te); for (let i = 0; i < x.length; i++) d[i] = x[i];
  let src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; src.loop = !!looped; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.8, vol), t + (looped ? 0.08 : 0.002)); src.connect(g); g.connect(masterOut.inlet); src.start(t); return { src, g };
}
function fadeOut(h) { if (!h) return; let t = audioCtx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.04); h.src.stop(t + 0.35); }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? BRASS : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　Q 音　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'q' || key === 'Q') { toggleSound(); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ROSE : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
