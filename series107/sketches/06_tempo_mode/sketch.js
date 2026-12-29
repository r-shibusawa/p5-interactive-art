// ============================================
// 06 速さと長調・短調 ─ 同じ旋律を、速さ・調（長調／短調）・音域だけ変えて、「快さ × 覚醒」の平面の上で動かす。
// 平面での場所は、この教材で決めた模型：覚醒 = 0.75·速さ + 0.2·音域 + 0.05·調、快さ = 0.55·調 + 0.25·速さ + 0.1·音域（−1〜1）。
// 調の手がかりをどう受けとるかは、文化や経験で変わる。グループ B は「調の手がかりを使わない」合成の評価者。人の事実ではなく、確かめるための模型。
// ← → 速さ　M 長調／短調　↑↓ 音域（オクターブ）　G 評価者のグループ　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const TUNE06 = [1, 3, 5, 3, 6, 5, 4, 3, 2, 4, 3, 2, 0, 2, 1, 1];   // ★ 旋律（音階の何番目か。0 は 1 つ下の 7 番目）。8 分音符 16 個
const MAJ06 = [0, 2, 4, 5, 7, 9, 11], MIN06 = [0, 2, 3, 5, 7, 8, 10];   // 長音階と自然短音階（半音の数）
const DEMO06 = [[120, 1, 0], [120, -1, 0], [66, -1, 0], [66, 1, 0], [168, 1, 1], [168, -1, -1]];
let bpm06 = 120, maj06 = 1, reg06 = 0, grp06 = 0, pos06 = 0, last06 = -1, di06 = 0, dl06 = 0, pt06 = [0, 0], trail06 = [], pan06 = [], pop06 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); restart06();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { [bpm06, maj06, reg06] = DEMO06[0]; grp06 = 0; pos06 = 0; last06 = -1; di06 = 0; dl06 = nowS() + 5; trail06 = []; pop06 = []; pan06 = panel06(grp06, 1); pt06 = plane06(120, 1, 0, 0); }
function midi06(d, maj, reg) { let i = (d + 6) % 7, o = d < 1 ? -1 : Math.floor((d - 1) / 7); return 60 + 12 * (o + reg) + (maj > 0 ? MAJ06 : MIN06)[i]; }   // 音階の番号 → 鍵盤の番号（60 = 中央のド）
function hz06(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function onsets06(bpm, dur) { let o = [], d = 60 / bpm / 2; for (let k = 0; k * d < dur - 1e-9; k++) o.push(k * d); return o; }   // dur 秒間の、音の始まりの時刻
function plane06(bpm, maj, reg, grp) {   // 模型：[快さ, 覚醒]。速さは 100 を中心に、2 倍で +1
  let t = clampv(Math.log2(bpm / 100), -1, 1), m = grp === 0 ? maj : 0; return [clampv(0.55 * m + 0.25 * t + 0.1 * reg, -1, 1), clampv(0.75 * t + 0.2 * reg + 0.05 * m, -1, 1)];
}
function panel06(grp, seed) { let o = []; rngPush(600 + seed + 17 * grp); for (let i = 0; i < 40; i++) o.push([1 + 0.25 * randn(), 0.13 * randn(), 1 + 0.2 * randn(), 0.13 * randn()]); rngPop(); return o; }   // 40 人：効き方の倍率と、答えのばらつき
function answers06(p, pan) { return pan.map((r) => [clampv(p[0] * r[0] + r[1], -1, 1), clampv(p[1] * r[2] + r[3], -1, 1)]); }

function draw() {
  hallBg();
  hudTitle('速さと長調・短調', '← → 速さ　M 長調／短調　↑↓ 音域　G 評価者のグループ　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn && nowS() > dl06) { di06 = (di06 + 1) % DEMO06.length; [bpm06, maj06, reg06] = DEMO06[di06]; dl06 = nowS() + 5; if (di06 === 0) { grp06 = 1 - grp06; pan06 = panel06(grp06, 1); } }
  let v = plane06(bpm06, maj06, reg06, grp06), rate = (bpm06 / 60) * 2; pos06 += (Math.min(deltaTime, 100) / 1000) * rate; let ni = Math.floor(pos06);
  if (ni !== last06) { let d = TUNE06[ni % 16], m = midi06(d, maj06, reg06), hold = 1 / rate; playTone(partialsOf6(hz06(m)), nowS(), hold * 1.6, 0.012, 0.5); if (ni % 4 === 0) for (let q of [-6, -4, -2]) playTone([[hz06(midi06(q, maj06, reg06 > 0 ? 0 : reg06)), 1]], nowS(), hold * 4, 0.05, 0.14); pop06.push({ y: m, t: 0, d }); if (pop06.length > 24) pop06.shift(); last06 = ni; }
  for (let k = 0; k < 2; k++) pt06[k] += (v[k] - pt06[k]) * (1 - Math.exp(-deltaTime / 400)); trail06.push(pt06.slice()); if (trail06.length > 220) trail06.shift();
  let col = mixCol(MIST, BRASS, (pt06[0] + 1) / 2), hot = mixCol(col, ROSE, clampv(pt06[1], 0, 1) * 0.7);
  // ---- 左：流れる旋律（色 = 快さ、明るさ = 覚醒）
  let x0 = 40, w = width * 0.56, y0 = 100, h = height * 0.6, Y = (m) => y0 + h * (1 - (m - 44) / 46), dx = w / 13; panelBox(x0, y0, w, h);
  drawingContext.save(); drawingContext.beginPath(); drawingContext.roundRect(x0, y0, w, h, 14); drawingContext.clip();
  for (let d = -6; d <= 15; d++) { let k = ((d + 6) % 7 + 7) % 7 + 1, m = midi06(d, maj06, reg06), key3 = k === 3 || k === 6 || k === 7; stroke(...(key3 ? ROSE : LINEC), key3 ? 90 : 90); strokeWeight(1); line(x0, Y(m), x0 + w, Y(m)); if (k === 1 || key3) say(k, x0 + 10, Y(m) - 4, key3 ? ROSE : DIMC, 11); }
  let pts = []; for (let k = -10; k <= 5; k++) { let q = ni + k; if (q < 0) continue; let m = midi06(TUNE06[q % 16], maj06, reg06), x = x0 + w * 0.68 + (q - pos06) * dx; pts.push([x, Y(m), q, m]); }
  stroke(...col, 120); strokeWeight(3); polyline(pts.filter((p) => p[2] <= ni)); stroke(...DIMC, 60); strokeWeight(1.5); polyline(pts.filter((p) => p[2] >= ni));
  for (let p of pts) { let on = p[2] === ni, past = p[2] < ni; if (on) glowDot(p[0], p[1], 15 + 5 * Math.exp(-(pos06 - ni) * 3), hot, 90); else if (past) glowDot(p[0], p[1], 9, mixCol(HALL, col, clampv(1 - (ni - p[2]) * 0.08, 0.15, 1)), 20); else { noFill(); stroke(...DIMC, 130); strokeWeight(1.5); ellipse(p[0], p[1], 15, 15); } }
  drawingContext.restore(); stroke(...INK, 90); strokeWeight(1); line(x0 + w * 0.68, y0, x0 + w * 0.68, y0 + h);
  say((maj06 > 0 ? '長調' : '短調'), x0 + 4, y0 + h + 44, col, 30); say('速さ ' + bpm06 + ' 拍/分（8 分音符は 1 秒に ' + fmtN(rate, 1) + ' 個）', x0 + 90, y0 + h + 32, INK, 15); say('音域 ' + (reg06 > 0 ? '高い（+1 オクターブ）' : reg06 < 0 ? '低い（−1 オクターブ）' : 'まん中'), x0 + 90, y0 + h + 54, DIMC, 14);
  sayBox('ばら色の線 = 調で変わる 3・6・7 番目の音（短調では半音 1 つ低い）。旋律の形は同じまま', x0 + 4, y0 + h + 84, w - 10, DIMC, 13);
  // ---- 右：快さ × 覚醒の平面
  let R = Math.min((width - x0 - w - 80) / 2, height * 0.29), cx = x0 + w + 40 + R, cy = 124 + R, P = (p) => [cx + p[0] * R, cy - p[1] * R];
  let c = drawingContext, g = c.createRadialGradient(cx, cy, 5, cx, cy, R * 1.02); g.addColorStop(0, 'rgba(36,23,43,0.9)'); g.addColorStop(1, `rgba(${hot.map(Math.round)},0.22)`); c.save(); c.fillStyle = g; c.beginPath(); c.roundRect(cx - R, cy - R, 2 * R, 2 * R, 16); c.fill(); c.restore();
  stroke(...LINEC); strokeWeight(1); noFill(); rect(cx - R, cy - R, 2 * R, 2 * R, 16); line(cx - R, cy, cx + R, cy); line(cx, cy - R, cx, cy + R); say('快い →', cx + R - 8, cy - 8, DIMC, 13, RIGHT); say('← 不快', cx - R + 8, cy - 8, DIMC, 13); say('↑ 高ぶる', cx + 8, cy - R + 20, DIMC, 13); say('↓ 静か', cx + 8, cy + R - 10, DIMC, 13);
  let an = answers06(v, pan06); noStroke(); for (let q of an) { let p = P(q); fill(...DIMC, 130); ellipse(p[0], p[1], 6, 6); }
  trail06.forEach((q, i) => { let p = P(q); noStroke(); fill(...hot, (i / trail06.length) * 90); ellipse(p[0], p[1], 8, 8); }); let p = P(pt06); glowDot(p[0], p[1], 10, hot, 90);
  let m0 = meanOf(an.map((q) => q[0])), m1 = meanOf(an.map((q) => q[1])), pm = P([m0, m1]); stroke(...INK); strokeWeight(2); line(pm[0] - 8, pm[1], pm[0] + 8, pm[1]); line(pm[0], pm[1] - 8, pm[0], pm[1] + 8);
  let ty = cy + R + 34; say('グループ ' + 'AB'[grp06] + '（合成の評価者 40 人）：' + (grp06 === 0 ? '調の手がかりを使う' : '調の手がかりを使わない'), cx - R, ty, INK, 14); say('平均の答え（+）　快さ ' + fmtN(m0) + '　覚醒 ' + fmtN(m1), cx - R, ty + 26, BRASS, 15);
  sayBox('大きな点 = この教材で決めた模型の場所、小さな点 = 1 人ずつの答え。「短調 = 悲しい」は、どの文化・どの人にも当てはまるわけではない', cx - R, ty + 54, 2 * R, DIMC, 13);
  soundBadge(); autoBadge(); drawSelfTest();
}
function partialsOf6(f) { return [[f, 1], [2 * f, 0.4], [3 * f, 0.2], [4 * f, 0.08]]; }
function mousePressed() { firstClick(); return false; }
function keyPressed() {
  if (commonKey('tempo_mode', restart06)) { dl06 = nowS() + 5; return false; }
  if (key === LEFT_ARROW || key === RIGHT_ARROW) bpm06 = clampv(bpm06 + (key === RIGHT_ARROW ? 6 : -6), 48, 208); else if (key === 'm' || key === 'M') maj06 = -maj06;
  else if (key === UP_ARROW) reg06 = Math.min(1, reg06 + 1); else if (key === DOWN_ARROW) reg06 = Math.max(-1, reg06 - 1); else if (key === 'g' || key === 'G') { grp06 = 1 - grp06; pan06 = panel06(grp06, 1); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. M だけを何度か押そう。動く音は何番目？ 点は、平面のどちらの向きに動く？
// 2. 速さと調のどちらが、あなたの聞こえ方を大きく変える？ 模型の重み（plane06）は、あなたに合っている？
// 3. G でグループ B にしてから M を押すと、平均の + はどうなる？ これは何を言うための模型だろう
// 4. ★ TUNE06 を自分の旋律に変えよう。3・6・7 番目の音を使わないと、M を押しても何も変わらない

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let diff = [1, 2, 3, 4, 5, 6, 7].map((d) => midi06(d, -1, 0) - midi06(d, 1, 0)); check('長調と短調でちがうのは 3・6・7 番目だけで、どれも半音 1 つ低い', diff.join() === '0,0,-1,0,0,-1,-1');
  let df = TUNE06.map((d) => [d, midi06(d, -1, 0) - midi06(d, 1, 0)]); check('この旋律で動く音は 3・6・0（1 つ下の 7）番目だけ。動く音は 6 個以上ある', df.every(([d, q]) => (q !== 0) === [3, 6, 0].includes(d)) && df.filter((q) => q[1] !== 0).length >= 6);
  check('1 番目はド（60）、0 番目は 1 つ下のシ（59）、8 番目は 1 オクターブ上（72）', midi06(1, 1, 0) === 60 && midi06(0, 1, 0) === 59 && midi06(8, 1, 0) === 72);
  let a = onsets06(60, 30).length, b = onsets06(120, 30).length; check('速さを 2 倍にすると、30 秒間の音の数も 2 倍（' + a + ' → ' + b + '）', a === 60 && b === 2 * a);
  let ok = true, mono = true; for (let g = 0; g < 2; g++) for (let m of [-1, 1]) for (let r of [-1, 0, 1]) { let last = -9; for (let t = 48; t <= 208; t += 8) { let p = plane06(t, m, r, g); if (Math.abs(p[0]) > 1 || Math.abs(p[1]) > 1) ok = false; if (p[1] < last - 1e-12) mono = false; last = p[1]; } }
  check('模型の点はいつも平面の中。速くすると、覚醒は下がらない', ok && mono && plane06(180, 1, 0, 0)[1] > plane06(60, 1, 0, 0)[1] + 0.5);
  check('グループ A は調で快さが 1.1 変わり、グループ B では変わらない', near(plane06(100, 1, 0, 0)[0] - plane06(100, -1, 0, 0)[0], 1.1, 1e-9) && plane06(100, 1, 0, 1)[0] === plane06(100, -1, 0, 1)[0]);
  let v = plane06(100, 1, 0, 0), an = answers06(v, panel06(0, 1)), m = meanOf(an.map((q) => q[0])); check('40 人の平均は模型の値から ±0.12 以内、1 人ずつはばらつく', near(m, v[0], 0.12) && Math.max(...an.map((q) => q[0])) - Math.min(...an.map((q) => q[0])) > 0.3);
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
