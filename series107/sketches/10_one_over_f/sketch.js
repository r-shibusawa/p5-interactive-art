// ============================================
// 10 ゆらぎと旋律 ─ 白（前の音と無関係）、1/f、1/f²（少しずつ動く）の 3 種類のゆらぎで旋律を作り、パワースペクトルの傾きをはかる。
// 作り方：周波数 f の成分に、種つきの乱数 × f^(−β/2) をかけて逆フーリエ変換（4096 点）。β = 0、1、2。傾きは −β になる。
// 4 本めは「跳び幅だけ 1/f にそろえた」旋律（前の値の ρ 倍 + 白）。スペクトルは 1/f ではないのに、合成の評価はほぼ同じになる。
// 1〜4 旋律をえらぶ　N 別の種　← → 速さ　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const N10 = 4096, SEG10 = 48;            // 列の長さと、旋律に使う長さ
const PENTA10 = [0, 2, 4, 7, 9];         // ★ 使う音（ド レ ミ ソ ラ）
const KIND10 = [['白いゆらぎ', '前の音と関係なく跳ぶ'], ['1/f のゆらぎ', '小さく動き、ときどき大きく'], ['1/f² のゆらぎ', '少しずつしか動かない'], ['跳び幅だけそろえた列', '1/f と同じ跳び幅、別の作り方']];
const COL10 = [[160, 194, 214], [236, 126, 152], [224, 180, 100], [168, 128, 196]];
let sel10 = 0, seed10 = 1, rate10 = 4, pos10 = 0, last10 = -1, fam10 = [], exp10 = null, rho10 = 0.6;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); exp10 = experiment10(24); restart10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { sel10 = 0; seed10 = 1; rate10 = 4; pos10 = 0; last10 = -1; renew10(); }
function shaped10(beta, seed) {          // スペクトルの形を決めて作るゆらぎ。平均 0、標準偏差 1 にそろえる
  let re = new Float64Array(N10), im = new Float64Array(N10); rngPush(10000 + seed);
  for (let k = 1; k < N10 / 2; k++) { let a = Math.pow(k, -beta / 2), u = a * randn(), v = a * randn(); re[k] = u; im[k] = v; re[N10 - k] = u; im[N10 - k] = -v; } rngPop(); fftRun(re, im); return unit10(re);
}
function linked10(rho, seed) { let x = new Float64Array(N10), v = 0, s = Math.sqrt(1 - rho * rho); rngPush(20000 + seed); for (let i = -50; i < N10; i++) { v = rho * v + s * randn(); if (i >= 0) x[i] = v; } rngPop(); return unit10(x); }
function unit10(x) { let m = meanOf(x), s = 0; for (let v of x) s += (v - m) * (v - m); s = Math.sqrt(s / x.length); return Float64Array.from(x, (v) => (v - m) / s); }
function spec10(x) { let re = Float64Array.from(x), im = new Float64Array(N10), o = []; fftRun(re, im); for (let k = 0; k < N10 / 2; k++) o.push((re[k] * re[k] + im[k] * im[k]) / N10); return o; }
function binned10(p, k0, k1) {           // 対数めもりで等しい幅の区間ごとに平均する → [log10 f, log10 パワー]
  let o = []; for (let a = k0; a < k1; ) { let b = Math.min(k1, Math.max(a + 1, Math.round(a * 1.35))), s = 0; for (let k = a; k < b; k++) s += p[k]; o.push([Math.log10(Math.sqrt(a * (b - 1)) / N10), Math.log10(s / (b - a) + 1e-30)]); a = b; } return o;
}
function slope10(pt) { let mx = meanOf(pt.map((q) => q[0])), my = meanOf(pt.map((q) => q[1])), a = 0, b = 0; for (let q of pt) { a += (q[0] - mx) * (q[1] - my); b += (q[0] - mx) * (q[0] - mx); } return { s: a / b, c: my - (a / b) * mx }; }   // 最小二乗法の直線
function tune10(x, off) {                // 列の一部 → 音の番号 0〜14（いちばん低い所と高い所を、両はしに合わせる）
  let s = Array.from(x.slice(off, off + SEG10)), a = Math.min(...s), b = Math.max(...s); return s.map((v) => Math.round((14 * (v - a)) / (b - a || 1)));
}
function jump10(t) { let s = 0; for (let i = 1; i < t.length; i++) s += Math.abs(t[i] - t[i - 1]); return s / (t.length - 1); }   // 平均の跳び幅
function make10(k, seed) { return k < 3 ? shaped10(k, seed + 100 * k) : linked10(rho10, seed + 300); }
function avgJump10(k, n) { let s = 0; for (let q = 0; q < n; q++) { let x = make10(k, 50 + q); for (let j = 0; j < 8; j++) s += jump10(tune10(x, 200 + j * 460)); } return s / (8 * n); }
function tuneRho10() {                   // 跳び幅が 1/f の旋律と同じになる ρ を、二分法でさがす
  let goal = avgJump10(1, 4), a = 0.1, b = 0.99; for (let i = 0; i < 9; i++) { rho10 = (a + b) / 2; if (avgJump10(3, 3) > goal) a = rho10; else b = rho10; } rho10 = Math.round(rho10 * 200) / 200; return goal;
}
function taste10(j, best) { return Math.exp(-Math.pow(Math.log2(j / best) / 0.9, 2)); }     // 植えつけた好み：1/f は見ていない。「跳び幅のほどよさ」だけ
function experiment10(nr) {              // 合成の評価者 nr 人 × 4 種類。別の種の旋律を聞かせる
  tuneRho10(); let best = avgJump10(1, 4), xs = [0, 1, 2, 3].map((k) => [1, 2, 3].map((s) => make10(k, 700 + s))), o = [[], [], [], []]; rngPush(1010);
  for (let r = 0; r < nr; r++) { let mine = best * Math.pow(2, 0.25 * randn()); for (let k = 0; k < 4; k++) { let s = 0; for (let j = 0; j < 6; j++) s += taste10(jump10(tune10(xs[k][j % 3], 40 + ((r * 6 + j) * 157) % 3900)), mine); o[k].push(clampv(s / 6 + 0.07 * randn(), 0, 1)); } } rngPop(); return o;
}
function renew10() { fam10 = [0, 1, 2, 3].map((k) => { let x = make10(k, seed10), p = spec10(x), b = binned10(p, 4, N10 / 4), lo = slope10(binned10(p, 4, 90)), t = tune10(x, 0); return { x, b, fit: slope10(b), lo, t, j: jump10(t) }; }); }

function draw() {
  hallBg();
  hudTitle('ゆらぎと旋律', '1〜4 旋律をえらぶ　N 別の種　← → 速さ　A 自動　R はじめから　Q 音　S 画像を保存');
  pos10 += (Math.min(deltaTime, 100) / 1000) * rate10; if (pos10 >= (autoOn ? 24 : SEG10)) { pos10 = 0; last10 = -1; if (autoOn) sel10 = (sel10 + 1) % 4; }
  let k = Math.floor(pos10); if (k !== last10) { last10 = k; let d = fam10[sel10].t[k], m = 57 + 12 * Math.floor(d / 5) + PENTA10[d % 5], f = 440 * Math.pow(2, (m - 69) / 12); playTone([[f, 1], [2 * f, 0.3], [3 * f, 0.1]], nowS(), 1.3 / rate10, 0.008, 0.5); }
  let x0 = 40, w = width * 0.57, rh = (height - 150) / 4;
  fam10.forEach((q, i) => {              // ---- 左：4 本の川（ゆらぎの列）と、その上の旋律
    let y = 90 + i * rh, on = i === sel10, h = rh - 12, col = COL10[i]; panelBox(x0, y, w, h); if (on) { noFill(); stroke(...col); strokeWeight(2); rect(x0, y, w, h, 14); }
    say((i + 1) + '  ' + KIND10[i][0], x0 + 16, y + 26, on ? INK : DIMC, 16); say(KIND10[i][1], x0 + 16, y + 46, DIMC, 12); let gx = x0 + 180, gw = w - 200, Y = (d) => y + h - 14 - (d / 14) * (h - 28), X = (j) => gx + (gw * (j + 0.5)) / SEG10;
    let c = drawingContext, gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(${col},${on ? 0.55 : 0.25})`); gr.addColorStop(1, `rgba(${col},0.03)`); c.save(); c.fillStyle = gr; c.beginPath(); c.moveTo(X(0), y + h - 6); q.t.forEach((d, j) => { if (j) { let a = X(j - 1), b = X(j), m = (a + b) / 2; c.bezierCurveTo(m, Y(q.t[j - 1]), m, Y(d), b, Y(d)); } else c.lineTo(X(0), Y(d)); }); c.lineTo(X(SEG10 - 1), y + h - 6); c.fill(); c.restore();
    q.t.forEach((d, j) => { if (on && j === k) glowDot(X(j), Y(d), 7, INK, 90); else { noStroke(); fill(col[0], col[1], col[2], on ? (j < k ? 255 : 120) : 110); ellipse(X(j), Y(d), on ? 8 : 6, on ? 8 : 6); } });
  });
  // ---- 右上：両対数のスペクトルと傾き
  let rx = x0 + w + 62, rw = width - rx - 30, g = { x: rx, y: 122, w: rw, h: height * 0.3, x0: -3.1, x1: -0.55, y0: -3.2, y1: 3.2 }; plotAxes(g, '', '細かさ f とパワー（両方とも対数めもり）', [], []);
  fam10.forEach((q, i) => { let on = i === sel10; noStroke(); fill(COL10[i][0], COL10[i][1], COL10[i][2], on ? 255 : 90); for (let b of q.b) ellipse(gX(g, b[0]), gY(g, b[1]), on ? 7 : 4, on ? 7 : 4); if (i < 3) { stroke(...COL10[i], on ? 255 : 80); strokeWeight(on ? 2.5 : 1); line(gX(g, -3), gY(g, q.fit.s * -3 + q.fit.c), gX(g, -0.6), gY(g, q.fit.s * -0.6 + q.fit.c)); } });
  say('← ゆっくりした変化', g.x + 8, g.y + g.h - 8, DIMC, 12); say('速い変化 →', g.x + g.w - 8, g.y + g.h - 8, DIMC, 12, RIGHT); let q = fam10[sel10];
  say(sel10 < 3 ? 'はかった傾き ' + fmtN(q.fit.s, 2) + '（設計は ' + (sel10 ? '−' + sel10 : '0') + '）' : '低い側の傾き ' + fmtN(q.lo.s, 2) + '（1/f なら −1）', rx, g.y + g.h + 26, COL10[sel10], 17); say('この旋律の平均の跳び幅 ' + fmtN(q.j, 1) + ' 段', rx, g.y + g.h + 48, DIMC, 13);
  // ---- 右下：合成の実験
  let ey = g.y + g.h + 98, eh = height * 0.2; say('合成の評価者 24 人の「好み」（0〜1）', rx, ey - 14, INK, 14); panelBox(rx, ey, rw, eh, 10);
  exp10.forEach((a, i) => { let x = rx + (rw * (i + 0.5)) / 4, Y = (v) => ey + eh - 24 - v * (eh - 38), m = meanOf(a); a.forEach((v, j) => { noStroke(); fill(COL10[i][0], COL10[i][1], COL10[i][2], 120); ellipse(x + ((j * 13) % 23) - 11, Y(v), 5, 5); }); stroke(...INK); strokeWeight(3); line(x - 20, Y(m), x + 20, Y(m)); say(['白', '1/f', '1/f²', '跳び幅'][i], x, ey + eh - 7, i === sel10 ? INK : DIMC, 12, CENTER); });
  sayBox('種明かし：この評価者は「跳び幅のほどよさ」だけで答える（この教材で決めた模型）。だから、1/f ではない 4 番も、1/f と同じくらい好まれる。「1/f の点が高い」だけでは「1/f だから快い」とは言えない。', rx, ey + eh + 24, rw, DIMC, 13);
  soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { firstClick(); let i = Math.floor((mouseY - 90) / ((height - 150) / 4)); if (mouseX > 40 && mouseX < 40 + width * 0.57 && i >= 0 && i < 4) { sel10 = i; pos10 = 0; last10 = -1; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('one_over_f', restart10)) return false;
  if (key >= '1' && key <= '4') { sel10 = +key - 1; pos10 = 0; last10 = -1; } else if (key === 'n' || key === 'N') { seed10++; renew10(); } else if (key === LEFT_ARROW) rate10 = Math.max(1.5, rate10 * 0.85); else if (key === RIGHT_ARROW) rate10 = Math.min(10, rate10 / 0.85); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1・2・3 を聞きくらべて、「でたらめ」「ほどよい」「たいくつ」を自分のことばで言ってみよう。N で種を変えても同じ？
// 2. 2 と 4 を目をとじて聞き分けられる？ 4 は 1/f ではない（低い側の傾きがほぼ平ら）
// 3. 「音楽は 1/f に近い」という報告（ヴォスとクラーク 1975）と、「1/f なら快い」は、どうちがう？
// 4. ★ PENTA10 を [0, 1, 6, 7, 11] に変えると、同じゆらぎでも印象はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let sl = (k) => meanOf([1, 2, 3].map((s) => slope10(binned10(spec10(shaped10(k, s + 40)), 4, N10 / 4)).s)), s = [0, 1, 2].map(sl);
  check('パワースペクトルの傾きは 0・−1・−2 から ±0.3 以内（' + s.map((v) => fmtN(v, 2)).join('、') + '）', s.every((v, i) => Math.abs(v + i) < 0.3));
  let x = shaped10(1, 7), p = spec10(x), e = 0; for (let v of x) e += v * v; check('スペクトルの合計 = 列の 2 乗の合計（エネルギーは変わらない）', near((2 * sumOf(p)) / e, 1, 1e-6) && e > 1000);
  let mx = 0, im = 0, re = new Float64Array(16), ii = new Float64Array(16); for (let i = 0; i < 16; i++) re[i] = Math.cos((2 * Math.PI * 3 * i) / 16); fftRun(re, ii); check('自作のフーリエ変換：cos の波 1 つは、3 番と 13 番だけに 8 ずつ', re.every((v, i) => near(v, i === 3 || i === 13 ? 8 : 0, 1e-9)) && ii.every((v) => near(v, 0, 1e-9)));
  let goal = tuneRho10(), j = [0, 1, 2, 3].map((k) => avgJump10(k, 4)); check('平均の跳び幅は 白 > 1/f > 1/f²（' + j.slice(0, 3).map((v) => fmtN(v, 1)).join(' > ') + ' 段）', j[0] > j[1] + 0.5 && j[1] > j[2] + 0.5);
  let lo = meanOf([1, 2, 3].map((q) => slope10(binned10(spec10(linked10(rho10, q)), 4, 90)).s)); check('4 本めは跳び幅が 1/f とほぼ同じ（±12 %）で、低い側の傾きは平ら（' + fmtN(lo, 2) + '、1/f なら −1）', Math.abs(j[3] / j[1] - 1) < 0.12 && Math.abs(lo) < 0.3 && goal > 0);
  let ex = experiment10(24).map(meanOf); check('合成の実験：1/f は白と 1/f² より高いが、4 本めとの差は小さい（' + ex.map((v) => fmtN(v)).join('、') + '）', ex[1] > ex[0] + 0.1 && ex[1] > ex[2] + 0.1 && Math.abs(ex[1] - ex[3]) < 0.08);
  check('同じ種なら同じ列（1e-6 に丸めて一致）、ちがう種ならちがう列', intHash([shaped10(1, 3)]) === intHash([shaped10(1, 3)]) && intHash([shaped10(1, 3)]) !== intHash([shaped10(1, 4)]));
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
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 信号の道具：高速フーリエ変換（長さは 2 のべき乗）、スペクトル、包絡（音の大きさの輪かく）
const fftTab = {};                       // 回転の表（長さごとに 1 回だけ作る）
function fftRun(re, im) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  if (!fftTab[n]) { let c = new Float64Array(n / 2), d = new Float64Array(n / 2); for (let k = 0; k < n / 2; k++) { c[k] = Math.cos((2 * Math.PI * k) / n); d[k] = -Math.sin((2 * Math.PI * k) / n); } fftTab[n] = [c, d]; }
  let [wr, wi] = fftTab[n];
  for (let len = 2; len <= n; len <<= 1) {
    let h = len >> 1, sk = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0, q = 0; k < h; k++, q += sk) {
      let a = i + k, b = a + h, xr = re[b] * wr[q] - im[b] * wi[q], xi = re[b] * wi[q] + im[b] * wr[q];
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
function powTwo(n) { let m = 1; while (m < n) m <<= 1; return m; }
function powerSpec(x, fs) {              // ハン窓をかけたパワースペクトル → { f: 周波数, p: パワー }
  let n = powTwo(x.length), re = new Float64Array(n), im = new Float64Array(n), L = x.length;
  for (let i = 0; i < L; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / L));
  fftRun(re, im); let f = new Float64Array(n / 2), p = new Float64Array(n / 2);
  for (let i = 1; i < n / 2; i++) { f[i] = (i * fs) / n; p[i] = re[i] * re[i] + im[i] * im[i]; }
  return { f, p };
}
function centroidOf(sp) { let a = 0, b = 0; for (let i = 0; i < sp.f.length; i++) { a += sp.f[i] * sp.p[i]; b += sp.p[i]; } return b > 0 ? a / b : 0; }   // 重心 [Hz]（パワーで重みづけた平均の周波数）
function envRms(x, fs, hop, win) {       // hop 秒ごとの、長さ win 秒の窓の実効値
  let h = Math.round(hop * fs), w = Math.round(win * fs), out = [];
  for (let c = 0; c < x.length; c += h) { let s = 0, m = 0, e = Math.min(x.length, c + (w >> 1)); for (let i = Math.max(0, e - w); i < e; i++) { s += x[i] * x[i]; m++; } out.push(Math.sqrt(s / Math.max(1, m))); }
  return out;
}
function attackOf(env, hop) {            // 立ち上がり [秒]：最大の 10 % → 90 % の時間 ÷ 0.8（まっすぐな立ち上がりなら全体の時間）
  let mx = Math.max(...env), at = (q) => { for (let i = 0; i < env.length; i++) if (env[i] >= q * mx) { if (!i) return 0; return (i - 1 + (q * mx - env[i - 1]) / (env[i] - env[i - 1])) * hop; } return 0; };
  return mx > 0 ? (at(0.9) - at(0.1)) / 0.8 : 0;
}
function envHilbert(x) {                 // 包絡：負の周波数を消した信号の大きさ（長さは 2 のべき乗）
  let n = x.length, re = Float64Array.from(x), im = new Float64Array(n); fftRun(re, im);
  for (let i = 1; i < n / 2; i++) { re[i] *= 2; im[i] *= 2; } for (let i = n / 2 + 1; i < n; i++) re[i] = im[i] = 0;
  for (let i = 0; i < n; i++) im[i] = -im[i]; fftRun(re, im);
  return re.map((v, i) => Math.hypot(v, im[i]) / n);
}
function modSpec(env, fs) {              // 包絡のゆれ：ゆれの速さ f [回/秒] ごとの深さ m（1 = 完全に消えるまでゆれる）
  let n = env.length, a = meanOf(env), re = new Float64Array(n), im = new Float64Array(n); if (!(a > 0)) return { f: [0], m: [0] };
  for (let i = 0; i < n; i++) re[i] = (env[i] / a - 1) * (1 - Math.cos((2 * Math.PI * i) / n));
  fftRun(re, im); let k = Math.min(n / 2, Math.ceil((300 * n) / fs)), f = [], m = [];
  for (let i = 0; i < k; i++) { f.push((i * fs) / n); m.push(i < 2 ? 0 : (2 * Math.hypot(re[i], im[i])) / n); }
  return { f, m };
}
function hillAt(f, f0) { return f > 0 ? 2 / (f / f0 + f0 / f) : 0; }     // f = f0 で 1 になる山（この教材で決めた形）
function modFeel(ms, f0, fMax) { let s = 0; for (let i = 0; i < ms.f.length; i++) if (!fMax || ms.f[i] <= fMax) s += Math.pow(ms.m[i] * hillAt(ms.f[i], f0), 2) / 1.5; return Math.sqrt(s); }   // f0 = 4 → ゆらぎ、70 → ざらつき（1.5 はハン窓のぶん）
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
