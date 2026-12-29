// ============================================
// 09 ノリ ─ 1 小節 16 目もりのリズムで「シンコペーション」（強い所を休んで、弱い所で打つ）の量を数える。
// 目もりの強さ：頭 0、半分 −1、4 分 −2、8 分 −3、16 分 −4。打った音と次の音のあいだの休みに、打った音より強い所があれば、その差を足す。
// 「ノリたさ」の山（逆 U 字：少なすぎず多すぎず）は、この教材で決めた模型。わずかな時間のずれは点に入れていない（耳でくらべる用）。
// 1〜6 リズム　輪をクリック 打つ・消す　← → 速さ　↑↓ スネアのずれ [ms]　N でたらめ　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const PAT09 = [                          // ★ 金色の輪のリズム（打つ目もり 0〜15）
  ['4 つ打ち', [0, 4, 8, 12]], ['8 分で全部', [0, 2, 4, 6, 8, 10, 12, 14]], ['3・3・2', [0, 3, 6, 8, 11, 14]], ['前のめり', [0, 3, 6, 10, 14]], ['うら打ち', [2, 6, 10, 14]], ['はぐらかす', [1, 3, 7, 9, 11, 15]],
];
const KICK09 = [0, 8], SNARE09 = [4, 12], HAT09 = [0, 2, 4, 6, 8, 10, 12, 14];
let hits09 = [], sel09 = 0, bpm09 = 104, late09 = 0, t009 = 0, next09 = 0, seed09 = 0, pan09 = [], drum09 = null, loops09 = 0, flash09 = new Array(16).fill(0);

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); restart09();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { bpm09 = 104; late09 = 0; seed09 = 0; pan09 = panel09(5); choose09(0); begin09(); }
function begin09() { t009 = nowS() + 0.1; next09 = 0; loops09 = 0; }
function choose09(i) { sel09 = i; hits09 = new Array(16).fill(0); for (let k of PAT09[i][1]) hits09[k] = 1; }
function weight09(k) { k = ((k % 16) + 16) % 16; return k === 0 ? 0 : k === 8 ? -1 : k % 4 === 0 ? -2 : k % 2 === 0 ? -3 : -4; }
function synco09(h) {                    // シンコペーションの量。each = 目もりごとの内わけ
  let each = new Array(16).fill(0); if (!sumOf(h)) return { all: 0, each };
  for (let n = 0; n < 16; n++) if (h[n]) { let mx = -9; for (let m = n + 1; m < n + 16 && !h[m % 16]; m++) mx = Math.max(mx, weight09(m)); if (mx > weight09(n)) each[n] = mx - weight09(n); } return { all: sumOf(each), each };
}
function panel09(seed) { let o = []; rngPush(900 + seed); for (let i = 0; i < 40; i++) o.push([5 + 1.6 * randn(), 3.6 + 0.5 * randn(), 0.07 * randn()]); rngPop(); return o; }   // 40 人：ちょうどよい量、山の広さ、ばらつき
function want09(s) { return pan09.map((p) => clampv(Math.exp(-Math.pow((s - p[0]) / p[1], 2)) + p[2], 0, 1)); }
function drumKit09() {                   // 太鼓の音も計算で作る（22050 Hz）
  let fs = 22050, mk = (d, f) => { let x = new Float64Array(Math.floor(d * fs)); for (let i = 0; i < x.length; i++) x[i] = f(i / fs); return x; }, p = 0, lp = 0; rngPush(99);
  let k = mk(0.28, (t) => { p += (2 * Math.PI * (48 + 90 * Math.exp(-t / 0.025))) / fs; return Math.sin(p) * Math.exp(-t / 0.09); }), s = mk(0.2, (t) => (0.55 * (2 * rnd() - 1) + 0.4 * Math.sin(2 * Math.PI * 190 * t)) * Math.exp(-t / 0.045)), h = mk(0.06, (t) => { let w = 2 * rnd() - 1, v = w - lp; lp = w; return 0.32 * v * Math.exp(-t / 0.014); }), c = mk(0.16, (t) => (0.6 * Math.sin(2 * Math.PI * 820 * t) + 0.3 * Math.sin(2 * Math.PI * 1230 * t)) * Math.exp(-t / 0.035)); rngPop(); return { k, s, h, c, fs };
}

function draw() {
  hallBg(); let sd = 60 / bpm09 / 4, now = nowS();
  hudTitle('ノリ', '1〜6 リズム　輪をクリック 打つ・消す　← → 速さ　↑↓ スネアのずれ　N でたらめ　A 自動　R はじめから　Q 音　S 画像を保存');
  if (now - (t009 + next09 * sd) > 0.3) { t009 = now - next09 * sd; }          // タブを離れていたときは、いまから続ける
  while (t009 + next09 * sd < now + 0.12) {   // 0.12 秒先までの音を、音の時計で予約する
    let k = next09 % 16, te = t009 + next09 * sd; if (k === 0 && next09 > 0) { loops09++; if (autoOn && loops09 % 2 === 0) choose09((sel09 + 1) % 6); }
    if (soundOn && !drum09) drum09 = drumKit09(); if (soundOn) { if (KICK09.includes(k)) playBuf(drum09.k, drum09.fs, te, 0.75); if (SNARE09.includes(k)) playBuf(drum09.s, drum09.fs, te + late09 / 1000, 0.42); if (HAT09.includes(k)) playBuf(drum09.h, drum09.fs, te, 0.3); if (hits09[k]) playBuf(drum09.c, drum09.fs, te, 0.6); } next09++;
  }
  let ph = (((now - t009) / sd) % 16 + 16) % 16, cur = Math.floor(ph), sy = synco09(hits09); for (let i = 0; i < 16; i++) flash09[i] = i === cur && hits09[i] ? 1 : flash09[i] * Math.exp(-deltaTime / 160);
  // ---- 左：リズムの輪
  let [cx, cy, R] = wheel09(), at = (k, r) => { let a = (k / 16) * 2 * Math.PI - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  noStroke(); let pa = (ph / 16) * 2 * Math.PI - Math.PI / 2, c = drawingContext; for (let q = 0; q < 24; q++) { fill(...ROSE, 34 * (1 - q / 24)); arc(cx, cy, 2.24 * R, 2.24 * R, pa - 0.03 * (q + 1), pa - 0.03 * q, PIE); }
  for (let k = 0; k < 16; k++) { let wt = 5 + weight09(k), a = at(k, R * 1.16), b = at(k, R * 1.16 + 6 * wt); stroke(...BRASS, 60 + 38 * wt); strokeWeight(3); line(...a, ...b); }
  noFill(); stroke(...LINEC); strokeWeight(1.2); for (let r of [1, 0.74, 0.56, 0.38]) ellipse(cx, cy, 2 * R * r, 2 * R * r);
  let on = []; for (let k = 0; k < 16; k++) if (hits09[k]) on.push(at(k, R)); if (on.length > 2) { fill(...BRASS, 26); stroke(...BRASS, 150); strokeWeight(1.5); beginShape(); for (let p of on) vertex(...p); endShape(CLOSE); }
  for (let k = 0; k < 16; k++) { let p = at(k, R); if (hits09[k]) { glowDot(p[0], p[1], 11 + 6 * flash09[k], sy.each[k] ? ROSE : BRASS, 40 + 60 * flash09[k]); if (sy.each[k]) say('+' + sy.each[k], p[0], p[1] + 5, HALL, 13, CENTER); } else { noStroke(); fill(...PANEL); stroke(...LINEC); strokeWeight(1); ellipse(p[0], p[1], 15, 15); } }
  for (let [arr, r, col, s] of [[HAT09, 0.74, DIMC, 5], [SNARE09, 0.56, MIST, 9], [KICK09, 0.38, PLUM, 13]]) for (let k of arr) { let p = at(k + (arr === SNARE09 ? late09 / 1000 / sd : 0), R * r), d = (ph - k + 16) % 16; glowDot(p[0], p[1], s * (1 + 0.5 * Math.exp(-d * 1.2)), col, 30); }
  stroke(...INK); strokeWeight(2); line(cx, cy, ...at(ph, R * 1.12)); noStroke(); fill(...INK); ellipse(cx, cy, 8, 8);
  say('外の金色の線 = 目もりの強さ。ばら色 = シンコペーションになる打ち方', cx, cy + R * 1.16 + 56, DIMC, 13, CENTER); say('内側：灰 ハイハット、霧 スネア、むらさき キック（いつも同じ伴奏）', cx, cy + R * 1.16 + 76, DIMC, 13, CENTER);
  // ---- 右：量と、ノリたさの山
  let rx = width * 0.55, rw = width - rx - 40, nm = sel09 < 0 ? '自分のリズム' : PAT09[sel09][0]; say(nm, rx, 128, BRASS, 26); say('シンコペーションの量', rx, 166, DIMC, 14); say(sy.all, rx + 156, 170, ROSE, 34); say(bpm09 + ' 拍/分　スネアのずれ ' + (late09 > 0 ? '+' : '') + late09 + ' ms' + (late09 > 0 ? '（うしろへ）' : late09 < 0 ? '（前へ）' : ''), rx + 210, 168, INK, 14);
  for (let k = 0; k < 16; k++) { let x = rx + (rw / 16) * k; noStroke(); fill(...(k === cur ? ROSE : hits09[k] ? BRASS : PANEL)); rect(x, 190, rw / 16 - 3, 28, 4); say(sy.each[k] ? '+' + sy.each[k] : '', x + rw / 32 - 1, 236, ROSE, 12, CENTER); }
  let g = { x: rx + 10, y: 286, w: rw - 10, h: height * 0.34, x0: -0.8, x1: 18, y0: 0, y1: 1.05 }; plotAxes(g, 'シンコペーションの量', '「体を動かしたい」の評価（合成の評価者 40 人）', [0, 3, 6, 9, 12, 15, 18], [0, 0.5, 1]); let xs = [], ys = []; for (let q = 0; q <= 18; q += 0.2) { xs.push(q); ys.push(meanOf(want09(q))); } drawCurve(g, ys, PLUM, 3, xs);
  PAT09.forEach((p, i) => { let h = new Array(16).fill(0); for (let k of p[1]) h[k] = 1; let s = synco09(h).all; glowDot(gX(g, s + (i === 1 ? 0.25 : 0)), gY(g, meanOf(want09(s))), 5, i === sel09 ? ROSE : BRASS, 30); say(i + 1, gX(g, s + (i === 1 ? 0.25 : 0)) + (i === 1 ? 6 : 0), gY(g, meanOf(want09(s))) - 14, INK, 12, CENTER); });
  want09(sy.all).forEach((v, i) => { noStroke(); fill(...DIMC, 120); ellipse(gX(g, sy.all) + ((i * 37) % 17) - 8, gY(g, v), 4, 4); }); glowDot(gX(g, sy.all), gY(g, meanOf(want09(sy.all))), 8, ROSE, 60);
  sayBox('山の形も「ちょうどよい量」も、この教材で決めた模型。ずれ（↑↓）の効果は、わざと点に入れていない。同じリズムで 0 ms と +20 ms を聞きくらべて、自分のことばで言ってみよう。', rx, g.y + g.h + 66, rw, DIMC, 13);
  soundBadge(); autoBadge(); drawSelfTest();
}
function wheel09() { return [width * 0.27, height * 0.485, Math.min(width * 0.18, height * 0.275)]; }
function mousePressed() {
  firstClick(); let [cx, cy, R] = wheel09(), d = Math.hypot(mouseX - cx, mouseY - cy); if (d > R * 0.85 && d < R * 1.3) { let k = ((Math.round(((Math.atan2(mouseY - cy, mouseX - cx) + Math.PI / 2) / (2 * Math.PI)) * 16) % 16) + 16) % 16; hits09[k] = 1 - hits09[k]; sel09 = -1; autoOn = false; } return false;
}
function keyPressed() {
  if (commonKey('groove', restart09)) { if (autoOn && sel09 < 0) choose09(0); return false; }
  if (key >= '1' && key <= '6') choose09(+key - 1); else if (key === LEFT_ARROW || key === RIGHT_ARROW) { let ph = (nowS() - t009) / (60 / bpm09 / 4); bpm09 = clampv(bpm09 + (key === RIGHT_ARROW ? 4 : -4), 60, 160); t009 = nowS() - ph * (60 / bpm09 / 4); }
  else if (key === UP_ARROW) late09 = Math.min(40, late09 + 5); else if (key === DOWN_ARROW) late09 = Math.max(-40, late09 - 5); else if (key === 'n' || key === 'N') { rngPush(950 + ++seed09); hits09 = hits09.map(() => (rnd() < 0.4 ? 1 : 0)); if (!sumOf(hits09)) hits09[0] = 1; rngPop(); sel09 = -1; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 → 3 → 6 と聞きくらべよう。体が動くのはどれ？ 山の模型と、あなたの答えは合う？
// 2. 輪をクリックして、シンコペーションの量が 5 くらいのリズムを作ろう。同じ量でも、ノリはちがう？
// 3. スネアを +20 ms おくらせると、どんな感じ？ −20 ms では？ 40 ms では「まちがい」に聞こえる？
// 4. ★ KICK09 と SNARE09 を変えると、同じ金色の輪でも聞こえ方が変わる

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; pan09 = panel09(5); let H = (a) => { let h = new Array(16).fill(0); for (let k of a) h[k] = 1; return h; }, V = (a) => synco09(H(a)).all;
  check('拍どおりのリズム（4 つ打ち、8 分で全部、16 分で全部）では 0', V([0, 4, 8, 12]) === 0 && V(PAT09[1][1]) === 0 && V([...Array(16).keys()]) === 0);
  check('4 つ打ちを 8 分だけずらすと、手計算どおり 1 + 2 + 1 + 3 = 7', synco09(H([2, 6, 10, 14])).each.filter((v) => v).join() === '1,2,1,3' && V([2, 6, 10, 14]) === 7);
  check('16 分だけずらすと、もっと大きい（2 + 3 + 2 + 4 = 11）', V([1, 5, 9, 13]) === 11);
  let w = [...Array(16).keys()].map(weight09), cnt = [0, -1, -2, -3, -4].map((v) => w.filter((q) => q === v).length); check('目もりの強さの数：0 が 1 つ、−1 が 1 つ、−2 が 2 つ、−3 が 4 つ、−4 が 8 つ', cnt.join() === '1,1,2,4,8');
  let vals = PAT09.map((p) => V(p[1])); check('6 つのリズムの量は 0 から 12 以上まで広がる（' + vals.join('、') + '）', vals[0] === 0 && Math.max(...vals) >= 12 && new Set(vals).size >= 5);
  let m = (s) => meanOf(want09(s)); check('植えつけた逆 U 字：平均は 5 のあたりが高く、0 と 15 では低い', m(5) > m(0) + 0.3 && m(5) > m(15) + 0.3); check('何も打たないときも、1 つだけのときも、数えられる（0 と 4）', V([]) === 0 && V([1]) === 4);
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
