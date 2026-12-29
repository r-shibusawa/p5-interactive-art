// ============================================
// 01 キンキンする ─ 高い成分に重みをつけた「重心」を、シャープネスという。音の高い側がふくらむほど、するどく感じる。
// S = k·Σ N'(z)·g(z)·z ÷ Σ N'(z)。z は耳の物差し（バーク）、g(z) は 15.8 バークより上で大きくなる重み。
// N'（帯ごとの「感じる大きさ」）はパワー^0.23 だけの、とても簡略化した模型。となりの帯をかくす効果も聞こえる限界も入れない。規格の測定器ではない。
// ← → 高い音をしぼるつまみ　↑↓ 音の大きさ　1 雑音 2 楽器風の倍音 3 シンバル風　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const FS01 = 32768, LEN01 = 32768;       // 1 秒ちょうどの波（くり返して鳴らしても、つぎ目が出ない）
const SRC01 = ['ザーッという雑音', '楽器風の倍音', 'シンバル風'];
let cut01 = 12000, lev01 = 0.5, src01 = 0, show01 = [], play01 = null, base01 = [], nb01 = [], dirty01 = 0, hist01 = [], tAuto01 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); restart01();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { cut01 = 12000; lev01 = 0.5; src01 = 0; hist01 = []; tAuto01 = 0; show01 = new Array(24).fill(0); base01 = comps01(0); renew01(); }
function comps01(s) {                    // 音のもとの成分：[周波数, 振幅, 位相]。周波数は整数 [Hz]（1 秒でぴったりくり返す）
  let o = []; rngPush(400 + s);
  if (s === 0) for (let k = 0; k < 260; k++) o.push([Math.round(60 * Math.pow(15000 / 60, (k + rnd()) / 260)), 0.35 + rnd(), 2 * Math.PI * rnd()]);      // 対数めもりで一様にまいた成分
  if (s === 1) for (let k = 1; k <= 60; k++) o.push([220 * k, 1 / Math.pow(k, 0.7), 2 * Math.PI * rnd()]);
  if (s === 2) for (let k = 0; k < 220; k++) { let f = Math.round(300 * Math.pow(50, Math.sqrt((k + rnd()) / 220))); o.push([Math.min(15800, f), 0.3 + rnd(), 2 * Math.PI * rnd()]); }
  rngPop(); return o;
}
function lowPass01(f, fc) { return 1 / (1 + Math.pow(f / fc, 4)); }          // パワーにかかる倍率（しぼるつまみ fc より上は、1 オクターブで約 12 dB ずつ弱くなる）
function bands01(cs, fc, lev) { return barkBands(cs.map((c) => c[0]), cs.map((c) => Math.pow(lev * c[1], 2) * lowPass01(c[0], fc))); }
function wave01() {                     // 成分 → 1 秒の波（周波数が整数なので、逆向きのフーリエ変換 1 回で足し合わせられる）
  let re = new Float64Array(LEN01), im = new Float64Array(LEN01), e = 0; for (let c of base01) { let a = c[1] * Math.sqrt(lowPass01(c[0], cut01)); re[c[0]] += a * Math.cos(c[2]); im[c[0]] += a * Math.sin(c[2]); e += c[1] * c[1]; }
  fftRun(re, im); let g = (0.35 * lev01) / Math.sqrt(e / 2); return re.map((v) => v * g);
}
function renew01() { nb01 = bands01(base01, cut01, lev01); dirty01 = nowS() + 0.25; }   // 鳴らす波は、つまみが止まってから作りなおす

function draw() {
  hallBg();
  hudTitle('キンキンする ─ シャープネス', '← → 高い音をしぼる　↑↓ 音の大きさ　1 雑音 2 楽器風 3 シンバル風　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn && !soundOn) { tAuto01 += deltaTime / 1000; cut01 = 1200 * Math.pow(10, 0.5 + 0.5 * Math.cos(tAuto01 * 0.45)); nb01 = bands01(base01, cut01, lev01); }
  if (autoOn && soundOn && nowS() > dirty01 + 2.2) { tAuto01 += 1.4; cut01 = 1200 * Math.pow(10, 0.5 + 0.5 * Math.cos(tAuto01)); renew01(); }
  if (soundOn && dirty01 && nowS() > dirty01 && (!play01 || play01.at !== dirty01)) { fadeOut(play01); play01 = playBuf(wave01(), FS01, nowS(), 0.8, true); if (play01) play01.at = dirty01; }
  if (!soundOn && play01) { fadeOut(play01); play01 = null; }
  let sh = sharpnessOf(nb01), x0 = 60, w = width - 380, y0 = height * 0.62, hMax = height * 0.38, bw = w / 24, X = (z) => x0 + z * bw, mx = 24;
  hist01.push(sh); if (hist01.length > 260) hist01.shift();
  // ---- 重み g(z)·z の帯（背景にうすく）
  noStroke(); for (let i = 0; i < 24; i++) { let q = (sharpG(i + 0.5) * (i + 0.5)) / 110; fill(236, 126, 152, 14 + 150 * clampv(q, 0, 1)); rect(X(i), y0 - hMax, bw, hMax); }
  let gp = []; for (let z = 0; z <= 24; z += 0.25) gp.push([X(z), y0 - (sharpG(z) / 5.5) * hMax]); stroke(...ROSE); strokeWeight(2); polyline(gp); say('重み g(z)：15.8 バークまで 1、その上で大きくなる', X(24) - 4, y0 - hMax - 10, ROSE, 14, RIGHT);
  stroke(ROSE[0], ROSE[1], ROSE[2], 110); strokeWeight(1); line(X(15.8), y0 - hMax, X(15.8), y0);
  // ---- 24 本の帯：光る管（パイプオルガンのように）
  let top = Math.max(...nb01, 1e-9);
  for (let i = 0; i < 24; i++) {
    show01[i] += (nb01[i] - show01[i]) * (1 - Math.exp(-deltaTime / 90)); let h = clampv(show01[i] / 3.2, 0, 1) * hMax * 0.96, c = mixCol(MIST, i > 15 ? ROSE : BRASS, i / 23), g = drawingContext.createLinearGradient(0, y0 - h, 0, y0);
    g.addColorStop(0, `rgb(${c.map(Math.round)})`); g.addColorStop(1, `rgba(${c.map(Math.round)},0.25)`); drawingContext.save(); drawingContext.fillStyle = g; drawingContext.fillRect(X(i) + 3, y0 - h, bw - 6, h); drawingContext.restore();
    noStroke(); fill(255, 246, 230, 210); if (h > 3) rect(X(i) + 3, y0 - h, bw - 6, 3, 2);
  }
  // ---- 天びん：重みつきの重心の所に支点
  let cz = sharpRaw(nb01), px = X(clampv(cz, 0, 24)); stroke(...LINEC); strokeWeight(5); line(x0, y0 + 5, x0 + w, y0 + 5);
  noStroke(); fill(...BRASS); triangle(px, y0 + 8, px - 17, y0 + 40, px + 17, y0 + 40); say('重みつきの重心 ' + fmtN(cz, 1), clampv(px, x0 + 80, x0 + w - 80), y0 + 62, BRASS, 15, CENTER);
  for (let f of [100, 200, 500, 1000, 2000, 5000, 10000]) { let q = X(barkOf(f)); stroke(...DIMC); strokeWeight(1); line(q, y0 + 8, q, y0 + 14); if (Math.abs(q - px) > 24) say(f >= 1000 ? f / 1000 + 'k' : f, q, y0 + 30, DIMC, 12, CENTER); }
  say('低い ←　耳の物差し（24 バーク）　→ 高い　[Hz]', x0, y0 + 92, DIMC, 13);
  // ---- 右：大きな目もりの針
  let gx = width - 160, gy = 250, R = 108, a0 = Math.PI * 0.8, span = Math.PI * 1.4, an = a0 + span * clampv(sh / 4, 0, 1);
  noFill(); strokeWeight(12); for (let k = 0; k < 40; k++) { stroke(...mixCol(MIST, ROSE, k / 39), 170); arc(gx, gy, 2 * R, 2 * R, a0 + (span * k) / 40, a0 + (span * (k + 1.1)) / 40); }
  stroke(...INK); strokeWeight(4); line(gx, gy, gx + Math.cos(an) * R * 0.82, gy + Math.sin(an) * R * 0.82); noStroke(); fill(...INK); ellipse(gx, gy, 14, 14);
  say(fmtN(sh, 2), gx, gy + 74, INK, 40, CENTER); say('シャープネス（簡略な模型）', gx, gy + 100, DIMC, 13, CENTER); say(sh < 1.15 ? 'こもる・やわらかい側' : sh < 2 ? '中くらい' : 'するどい・キンキンする側', gx, gy + 128, ROSE, 15, CENTER);
  // ---- 下：これまでの動き
  let g = { x: 60, y: height - 150, w: w, h: 80, x0: 0, x1: 260, y0: 0, y1: 4 }; panelBox(g.x, g.y, g.w, g.h, 8); drawCurve(g, hist01, BRASS, 2.5); say('シャープネスの動き', g.x + 12, g.y + 20, DIMC, 13);
  sayBox(SRC01[src01] + '\n高い音をしぼるつまみ ' + fmtN(cut01, 0) + ' Hz\n大きさ × ' + fmtN(lev01, 2) + '\n\n大きさを変えても、この模型のシャープネスは変わらない（本物の耳や規格の式では、少し変わる）', width - 290, 440, 262, INK, 14);
  soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { firstClick(); renew01(); return false; }
function keyPressed() {
  if (commonKey('sharpness', restart01)) { renew01(); return false; }
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { autoOn = false; cut01 = clampv(cut01 * (key === RIGHT_ARROW ? 1.15 : 1 / 1.15), 400, 16000); }
  if (key === UP_ARROW || key === DOWN_ARROW) { autoOn = false; lev01 = clampv(lev01 * (key === UP_ARROW ? 1.2 : 1 / 1.2), 0.1, 1); }
  if (key === '1' || key === '2' || key === '3') { src01 = +key - 1; base01 = comps01(src01); }
  renew01(); return false;
}

// やってみよう
// 1. ← でつまみをしぼっていこう。天びんの支点はどちらへ動く？ 3 つの音で動き方はちがう？
// 2. ↑↓ で大きさを変えても、支点が動かないのはなぜ？（どの帯も同じ倍率で変わるとき、重心は…）
// 3. ★ sharpG の 0.85 と 0.15 を変えて、重みをいつも 1 にすると、ふつうの重心になる。3 のシンバルでくらべよう
// 4. 「大きすぎないのに耳ざわり」な音を、身のまわりから 3 つ挙げてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('重み g(z) は 15.8 バークでつながっていて（0.15 + 0.85 = 1）、その上で増えつづける', near(sharpG(15.8), 1, 1e-12) && near(sharpG(15.8 + 1e-7), 1, 1e-6) && sharpG(20) > sharpG(17) && sharpG(17) > 1 && sharpG(3) === 1);
  let fr = [], p1 = []; for (let f = 925; f <= 1075; f += 5) { fr.push(f); p1.push(1); }
  check('基準：1 kHz の帯の雑音のシャープネスは 1', near(sharpnessOf(barkBands(fr, p1)), 1, 1e-9));
  let ok = true, last = 0; for (let f of [150, 400, 1000, 2500, 5000, 9000]) { let s = sharpnessOf(barkBands([f], [1])); if (!(s > last)) ok = false; last = s; }
  check('同じ強さの成分を高い側へ動かすと、シャープネスは上がりつづける（6 か所）', ok);
  let mono = true, inv = true, big = true;
  for (let s = 0; s < 3; s++) { let cs = comps01(s), prev = 0, vals = []; for (let fc = 500; fc <= 16000; fc *= 1.3) { let v = sharpnessOf(bands01(cs, fc, 0.5)); if (v < prev - 0.12) mono = false; prev = v; vals.push(v); if (!near(v, sharpnessOf(bands01(cs, fc, 0.05)), 1e-9)) inv = false; } if (!(vals[vals.length - 1] > vals[0] * 1.3)) big = false; }
  check('高い音をしぼると下がる（つまみ 16 kHz → 500 Hz で 3 つの音とも 1.3 倍以上の差）', mono && big);
  check('この模型では、音を 20 dB 小さくしてもシャープネスは同じ', inv);
  let bb = barkBands([500, 520, 3000], [1, 1, 4]); check('帯の強さは足してから 0.23 乗する（同じ帯の 2 つの成分 = パワー 2）', near(bb[Math.floor(barkOf(510))], Math.pow(2, 0.23), 1e-9) && near(bb[Math.floor(barkOf(3000))], Math.pow(4, 0.23), 1e-9) && bb.filter((v) => v > 0).length === 2);
  check('バークの物差しは単調で、1 kHz は約 8.5', near(barkOf(1000), 8.5, 0.05) && [100, 500, 2000, 8000, 15000].every((f, i, a) => !i || barkOf(f) > barkOf(a[i - 1])));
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
// ---- 耳の物差し（バーク）と、とても簡略化した大きさの模型（規格の測定器ではない）
function barkOf(f) { return 13 * Math.atan(0.00076 * f) + 3.5 * Math.atan(Math.pow(f / 7500, 2)); }   // 周波数 [Hz] → バーク（よく使われる近似式）
function sharpG(z) { return z <= 15.8 ? 1 : 0.15 * Math.exp(0.42 * (z - 15.8)) + 0.85; }              // 高い所にかける重み g(z)
function barkBands(fr, pw) {             // 成分（周波数、パワー）→ 1 バークごと 24 本の「感じる大きさ」N' = パワー^0.23
  let e = new Float64Array(24); for (let i = 0; i < fr.length; i++) { let z = Math.floor(barkOf(fr[i])); if (z >= 0 && z < 24) e[z] += pw[i]; }
  let mx = Math.max(...e); return Array.from(e, (v) => (v > mx * 1e-6 ? Math.pow(v, 0.23) : 0));       // いちばん強い帯より 60 dB 以上弱い帯は 0 とみなす
}
function sharpRaw(nb) { let a = 0, b = 0; for (let i = 0; i < 24; i++) { a += nb[i] * sharpG(i + 0.5) * (i + 0.5); b += nb[i]; } return b > 0 ? a / b : 0; }
const SHARP_K = 1 / 8.5;                 // 1 kHz の帯（920〜1080 Hz ≒ 8〜9 バーク）の雑音がちょうど 1 になる係数
function sharpnessOf(nb) { return SHARP_K * sharpRaw(nb); }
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
