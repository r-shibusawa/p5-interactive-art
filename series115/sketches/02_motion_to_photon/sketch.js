// ============================================
// 02 首を回してから光が届くまで ─ 首の向きをはかり、絵を作り、画面が光るまでには時間がかかる。その間に首は回りつづけるので、仮想の花が、世界からずれて流れる。
// 工夫は 2 つ：① 向きの予測（いまの向き + 回る速さ × 遅れ）　② 出す直前に、新しい向きに合わせて絵をずらす（遅れは、残りの短い時間だけになる）。
// ここでは回る向きだけを扱う。歩いて動くと、近いものと遠いものがちがう量だけ動くので、ずらすだけでは直せない。
// 酔いにくいよう、背景は止めた図で見せる。動くのは、見えている範囲の枠と、ずれた花だけ。首の動きは合成。
// 1〜4 工夫の選び方　← → 遅れ　↑↓ 首の速さ　N 別の首の動き　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const WARP02 = 0.012;                    // ★ 絵をずらしてから光が届くまでの残りの時間 [秒]（この教材で決めた数）
const SENSE02 = 1 / 250, FOV02 = 60, PANO02 = 130;   // 向きをはかる間隔 [秒]、見えている範囲 [度]、図に描く範囲 [度]
const WAYS02 = ['そのまま', '予測', '直前にずらす', '予測 + 直前にずらす'];
const FLOWERS02 = [[-52, 0.62, 0], [-36, 0.7, 2], [-19, 0.6, 1], [-3, 0.72, 2], [14, 0.62, 0], [31, 0.71, 2], [49, 0.63, 1]];
let way02 = 0, lag02 = 0.1, quick02 = 1, seed02 = 1, tm02 = 0, ph02 = 0, clock02 = 0, hist02 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { way02 = 0; lag02 = 0.1; quick02 = 1; seed02 = 1; tm02 = 0; clock02 = 0; hist02 = []; }
function yaw02(t) { let s = seed02 * 1.7; return 17 * Math.sin(1.1 * quick02 * t + s) + 6 * Math.tanh(3.5 * Math.sin(1.9 * quick02 * t + 2 * s)); }   // 合成の首の向き [度]：ゆっくりした動き + ときどき、さっと見る動き
function guess02(f, t, way, L, w) {       // 時刻 t に光が届く絵が、どの向きのために描かれているか。f = 首の向きの関数
  let rate = (s) => (f(s) - f(s - SENSE02)) / SENSE02; w = Math.min(w, L);
  if (way === 0) return f(t - L); if (way === 1) return f(t - L) + rate(t - L) * L; if (way === 2) return f(t - w); return f(t - w) + rate(t - w) * w;
}
function errs02(f, way, L, w, T) { let o = []; for (let t = 1; t < T; t += 1 / 60) o.push(f(t) - guess02(f, t, way, L, w)); return o; }   // ずれ [度] の列

function draw() {
  let dt = frameDt(); tm02 += dt; if (autoOn) { clock02 += dt; way02 = Math.floor(clock02 / 6) % 4; lag02 = [0.1, 0.05, 0.16][Math.floor(clock02 / 24) % 3]; }
  let now = yaw02(tm02), es = [0, 1, 2, 3].map((k) => now - guess02(yaw02, tm02, k, lag02, WARP02)); hist02.push([tm02, ...es]); while (hist02.length && tm02 - hist02[0][0] > 6) hist02.shift();
  houseBg(); hudTitle('首を回してから光が届くまで', '1〜4 工夫の選び方　← → 遅れ　↑↓ 首の速さ　N 別の首の動き　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 88, w = width * 0.62, h = (height - 140) * 0.72, X = (d) => x + w / 2 + (d / PANO02) * w, fw = (FOV02 / PANO02) * w, cx = X(now), er = es[way02];
  clipBox(x, y, w, h, 16, () => {
    glassHouse(x, y, w, h, 0.6); noStroke(); fill(...NIGHT, 150); rect(x, y, Math.max(0, cx - fw / 2 - x), h); rect(cx + fw / 2, y, w, h);
    for (let f of FLOWERS02) { let fx = X(f[0]), by = y + h * (f[1] + 0.22), s = h * 0.4, spot = () => { noFill(); stroke(255, 255, 255, 220); strokeWeight(2); dashed(true); poly([[fx - s * 0.19, by - s * 0.33], [fx + s * 0.19, by - s * 0.33], [fx + s * 0.13, by], [fx - s * 0.13, by]]); line(fx, by - s * 0.33, fx, by - s); dashed(false); }; if (Math.abs(f[0] - now) >= FOV02 / 2 + 4) spot(); if (Math.abs(f[0] - now) < FOV02 / 2 + 4) { push(); drawingContext.beginPath(); drawingContext.rect(cx - fw / 2, y, fw, h); drawingContext.clip(); potPlant(X(f[0] + er), by, h * 0.4, f[2], 0); if (Math.abs(er) > 0.4) arrowTo(fx, by + 10, X(f[0] + er), by + 10, BADC, 2); pop(); spot(); } }
    noFill(); stroke(...GLASS); strokeWeight(4); rect(cx - fw / 2, y + 6, fw, h - 12, 12); say('いま見えている範囲', cx, y + 28, GLASS, 13, CENTER);
  }); frameBox(x, y, w, h); say('点線 = 本当にあるべき所　花 = いま光って見える所　' + WAYS02[way02] + '：ずれ ' + fmtN(er, 1) + ' 度', x, y + h + 24, INK, 15);
  // ---- 下：時間の帯
  let ty = y + h + 62, th = height - ty - 44, tw = w, g0 = x + 74, U = (tw - 90) / 0.26, bar = (a, b, s, col, yy) => { noStroke(); fill(...col); rect(g0 + a * U, yy, Math.max(2, (b - a) * U), 22, 5); if ((b - a) * U > 46) say(s, g0 + ((a + b) / 2) * U, yy + 16, NIGHT, 12, CENTER); }; panelBox(x, ty - 16, tw, th + 6); say('時間', x + 14, ty + 14, DIMC, 13);
  let L = lag02, wz = Math.min(WARP02, L); bar(0, L * 0.1, '', DUSK, ty); bar(L * 0.1, L - wz, '絵を作る', MOSS, ty); bar(L - wz, L, '', GLASS, ty); arrowTo(g0, ty + 40, g0 + L * U - 8, ty + 40, TERRA, 2); say('首の動きから光まで ' + fmtN(L * 1000, 0) + ' ミリ秒', g0 + L * U + 14, ty + 16, INK, 14);
  if (way02 >= 2) { say('▲ ここで新しい向きに合わせてずらす（残り ' + fmtN(wz * 1000, 0) + ' ミリ秒）', g0 + (L - wz) * U - 6, ty + 62, GLASS, 13); } else if (way02 === 1) say('▲ ここで ' + fmtN(L * 1000, 0) + ' ミリ秒先の向きを予測する', g0 - 6, ty + 62, DUSK, 13); else say('▲ ここではかった向きのまま描く', g0 - 6, ty + 62, DIMC, 13); if (th > 98) say('首の速さ ' + fmtN((yaw02(tm02) - yaw02(tm02 - 0.01)) / 0.01, 0) + ' 度/秒　×　遅れ　≒　ずれ（工夫なしのとき）', x + 14, ty + 84, DIMC, 13);
  // ---- 右：ずれの記録と平均
  let rx = x + w + 62, rw = width - rx - 34, yr = lag02 > 0.12 ? 10 : 6, g = { x: rx, y: 122, w: rw, h: height * 0.3, x0: tm02 - 6, x1: tm02, y0: -yr, y1: yr }, cols = [BADC, DUSK, MOSS, GLASS]; plotAxes(g, '最近の 6 秒', 'ずれ [度]', [], [-yr, 0, yr]); [0, 1, 2, 3].forEach((k) => { let ev = Math.max(1, Math.floor(hist02.length / 180)); stroke(...cols[k], k === way02 ? 255 : 110); strokeWeight(k === way02 ? 3.5 : 1.5); polyline(hist02.filter((_, i) => i % ev === 0).map((q) => [gX(g, q[0]), gY(g, q[1 + k])])); });
  let yy = g.y + g.h + 62; say('ずれの大きさ（合成の首の 12 秒の平均）', rx, yy, INK, 15); if (frameCount % 20 === 1 || !g02) g02 = [0, 1, 2, 3].map((k) => rmsOf(errs02(yaw02, k, lag02, WARP02, 13))); g02.forEach((v, k) => { let q = yy + 28 + k * 42; say(k + 1 + ' ' + WAYS02[k], rx, q, k === way02 ? cols[k] : DIMC, 14); say(fmtN(v, 2) + ' 度', rx + rw, q, INK, 14, RIGHT); hbar(rx, q + 7, rw, 9, v / Math.max(0.1, g02[0], g02[1]), cols[k]); });
  if (yy + 226 < height - 34) sayBox('予測は、向きを変える瞬間にはずれる。遅れが長いほど、はずれも大きい。', rx, yy + 206, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
let g02 = null;
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('motion_to_photon', restart02)) { g02 = null; return false; } g02 = null;
  if (/^[1-4]$/.test(key)) way02 = +key - 1; else if (key === LEFT_ARROW) lag02 = Math.max(0.02, Math.round(lag02 * 100 - 1) / 100); else if (key === RIGHT_ARROW) lag02 = Math.min(0.24, Math.round(lag02 * 100 + 1) / 100); else if (key === UP_ARROW) quick02 = Math.min(1.8, quick02 + 0.1); else if (key === DOWN_ARROW) quick02 = Math.max(0, quick02 - 0.1); else if (key === 'n' || key === 'N') seed02++; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 と 2 をくらべよう。予測がはずれるのは、首がどう動いたとき？
// 2. ← → で遅れを長くしよう。1・2 のずれは増えるのに、3・4 のずれがほとんど変わらないのはなぜ？
// 3. ↑↓ で首の速さを 0 にすると、ずれはどうなる？
// 4. ★ WARP02 を 0.05 にしよう。「直前」でなくなると、どうなる？
// 5. 首を回すかわりに横へ歩いたら、絵を平らにずらすだけで直せるだろうか（ヒント：近い花と遠い花）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let s0 = seed02, q0 = quick02; seed02 = 1; quick02 = 1; let lin = (t) => 5 + 30 * t, E = (f, k, L, w) => rmsOf(errs02(f, k, L, w, 13)), mxE = (f, k, L, w) => Math.max(...errs02(f, k, L, w, 5).map(Math.abs));
  check('一定の速さで回る首なら、予測のずれは 0（遅れがどれだけでも）', [0.02, 0.1, 0.24].every((L) => mxE(lin, 1, L, WARP02) < 1e-9)); check('工夫なしのずれ = 回る速さ × 遅れ', [0.02, 0.1, 0.24].every((L) => near(mxE(lin, 0, L, WARP02), 30 * L, 1e-9)));
  check('直前にずらすと、残るのは「残りの時間に回った分」だけ。元の遅れにはよらない', [0.05, 0.2].every((L) => near(mxE(lin, 2, L, 0.012), 0.36, 1e-9)) && errs02(yaw02, 2, 0.2, 0.012, 4).every((v, i) => { let t = 1 + i / 60; return near(v, yaw02(t) - yaw02(t - 0.012), 1e-6); }));
  let e = [0, 1, 2, 3].map((k) => E(yaw02, k, 0.1, WARP02)); check('合成の首（遅れ 0.1 秒）：予測も直前のずらしも、そのままより良い。両方がいちばん良い', e[0] > 1.5 * e[1] && e[0] > 3 * e[2] && e[1] > 2 * e[3] && e[2] > 2 * e[3]);
  check('遅れを 2 倍にすると、予測のずれは 3 倍以上（向きの変化は読めない）。そのままのずれは約 2 倍', E(yaw02, 1, 0.12, 0.01) > 3 * E(yaw02, 1, 0.06, 0.01) && near(E(yaw02, 0, 0.12, 0.01) / E(yaw02, 0, 0.06, 0.01), 2, 0.15));
  check('首が止まっていれば、どの方法でもずれは 0', [0, 1, 2, 3].every((k) => mxE(() => 12, k, 0.2, WARP02) === 0)); check('遅れが残りの時間より短いとき、ずらしても悪くならない', near(E(yaw02, 2, 0.01, 0.05), E(yaw02, 0, 0.01, 0.05), 1e-9)); seed02 = s0; quick02 = q0; reportSelfTest();
}

// ==================================================
// ここから下は「空間の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function houseBg() {                     // すみれ色の夕やみと、温室の骨組み
  background(...NIGHT); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); c.save(); g.addColorStop(0, 'rgba(84,66,104,0.55)'); g.addColorStop(0.5, 'rgba(46,38,62,0.1)'); g.addColorStop(1, 'rgba(120,74,70,0.4)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(250,206,128,0.05)'; c.lineWidth = 2; for (let x = -height; x < width; x += 150) { c.beginPath(); c.moveTo(x, height); c.lineTo(x + height * 0.6, 0); c.stroke(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...TERRA); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function frameDt() { return Math.min(deltaTime, 100) / 1000; }               // 1 コマの時間 [秒]（止まっていたあとでも 0.1 秒まで）
function wrapPi(a) { return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); }   // 角度を −π〜π に
function rk4(f, y, t, h) {              // ルンゲ–クッタ法（RK4）の 1 歩。y は数の配列、f(t, y) が傾き
  let ad = (a, b, k) => a.map((v, i) => v + b[i] * k), k1 = f(t, y), k2 = f(t + h / 2, ad(y, k1, h / 2)), k3 = f(t + h / 2, ad(y, k2, h / 2)), k4 = f(t + h, ad(y, k3, h));
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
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
// ---- 統計の小さな道具（相関、最小二乗法など）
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
// ---- 絵の道具：温室・鉢植え・人・手
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16); }
function poly(pts) { beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE); }
function glassHouse(x, y, w, h, fl) {    // 夕空、遠くの木、温室の骨組み、床（fl = 床の高さ 0〜1）
  let c = drawingContext, gy = y + h * fl; gradBox(x, y, w, gy - y, [104, 82, 138], [246, 172, 120]); softDot(x + w * 0.72, y + h * fl * 0.72, h * 0.5, [255, 220, 150], 0.75);
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css([[150, 112, 134], [104, 92, 104], [70, 82, 74]][q]); c.beginPath(); c.moveTo(x, gy); for (let i = 0; i <= 50; i++) { let u = i / 50; c.lineTo(x + w * u, gy - h * (0.2 - 0.055 * q + 0.05 * Math.sin(u * (6 + 5 * q) + q * 2) + 0.02 * Math.sin(u * 41 + q))); } c.lineTo(x + w, gy); c.fill(); c.restore(); }
  stroke(66, 54, 74); strokeWeight(4); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6, y, x + (w * i) / 6, gy); strokeWeight(3); line(x, y + h * fl * 0.42, x + w, y + h * fl * 0.42); stroke(255, 236, 190, 60); strokeWeight(1); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6 + 3, y, x + (w * i) / 6 + 3, gy);
  gradBox(x, gy, w, y + h - gy, [142, 92, 78], [82, 58, 72]); stroke(60, 44, 60, 90); strokeWeight(1.5); for (let i = 1; i < 6; i++) { let yy = gy + ((y + h - gy) * i * i) / 36; line(x, yy, x + w, yy); } for (let i = -8; i <= 8; i++) line(x + w / 2 + i * w * 0.07, gy, x + w / 2 + i * w * 0.2, y + h);
}
function potPlant(x, y, s, kind, sway) { // 鉢植え。(x, y) = 鉢の底のまん中、s = 高さ。kind 0 = 広い葉、1 = 細い葉、2 = 花
  let ph = s * 0.3, pw = s * 0.36, ty = y - ph; noStroke(); fill(20, 14, 30, 70); ellipse(x, y, pw * 1.3, s * 0.07); stroke(...mixCol(MOSS, [40, 60, 50], 0.35)); noFill();
  for (let i = 0; i < 7; i++) { let u = (i - 3) / 3, a = u * 0.95 + (sway || 0) * (1 - 0.4 * Math.abs(u)), L = s * (0.68 - 0.16 * Math.abs(u) + 0.05 * Math.sin(i * 2.7)), tx = x + Math.sin(a) * L, tt = ty - Math.cos(a) * L, mx = x + Math.sin(a * 0.4) * L * 0.55, my = ty - L * 0.55; noFill(); stroke(...mixCol(MOSS, [40, 60, 50], 0.4)); strokeWeight(Math.max(1.5, s * 0.014)); bezier(x, ty, x, ty - L * 0.3, mx, my, tx, tt);
    let col = mixCol(MOSS, i % 2 ? [92, 140, 96] : [196, 206, 116], 0.4); noStroke(); fill(...col); push(); translate(tx, tt); rotate(a); if (kind === 1) ellipse(0, s * 0.1, s * 0.055, s * 0.36); else ellipse(0, s * 0.05, s * 0.15, s * 0.25); pop();
    if (kind === 2) { fill(...(i % 2 ? GLASS : TERRA)); for (let k = 0; k < 5; k++) circle(tx + Math.cos(k * 1.257) * s * 0.04, tt + Math.sin(k * 1.257) * s * 0.04, s * 0.055); fill(255, 246, 214); circle(tx, tt, s * 0.04); } }
  noStroke(); fill(...TERRA); poly([[x - pw / 2, ty], [x + pw / 2, ty], [x + pw * 0.36, y], [x - pw * 0.36, y]]); fill(...mixCol(TERRA, [255, 220, 180], 0.25)); rect(x - pw * 0.56, ty - s * 0.03, pw * 1.12, s * 0.075, s * 0.015); fill(90, 40, 40, 60); poly([[x + pw * 0.1, ty + s * 0.045], [x + pw / 2, ty + s * 0.045], [x + pw * 0.36, y], [x + pw * 0.12, y]]);
}
function topWalker(x, y, a, s, col, gear) {   // 上から見た人。a = 向き（右が 0）、gear = 頭にかぶる表示
  push(); translate(x, y); rotate(a); noStroke(); fill(10, 8, 20, 70); ellipse(-s * 0.04, s * 0.06, s * 0.62, s * 1.05); fill(...mixCol(col, NIGHT, 0.25)); ellipse(0, 0, s * 0.46, s); fill(...mixCol(col, [255, 240, 210], 0.35)); circle(s * 0.03, 0, s * 0.5); if (gear) { fill(...INK); rect(s * 0.16, -s * 0.2, s * 0.16, s * 0.4, s * 0.06); } else { fill(...mixCol(col, NIGHT, 0.55)); arc(s * 0.0, 0, s * 0.5, s * 0.5, Math.PI / 2, (3 * Math.PI) / 2); } pop();
}
function stander(x, y, s, col, o) {      // 横や前から見た人（顔は描かない）。(x, y) = 足もと、s = 身長。o = { dir: 1 右 / −1 左 / 0 後ろ姿, gear, hand: [手の x, y], seat: 車いす }
  o = o || {}; let d = o.dir === undefined ? 1 : o.dir, dk = mixCol(col, NIGHT, 0.35), top = y - s, hr = s * 0.075; noStroke(); fill(10, 8, 20, 80); ellipse(x, y, s * 0.34, s * 0.05);
  if (o.seat) { noFill(); stroke(...DIMC); strokeWeight(s * 0.022); circle(x, y - s * 0.2, s * 0.4); line(x - s * 0.14, y - s * 0.42, x + s * 0.14, y - s * 0.42); stroke(...dk); strokeWeight(s * 0.09); line(x - s * 0.05, y - s * 0.42, x + s * 0.1, y - s * 0.38); } else { stroke(...dk); strokeWeight(s * 0.075); line(x - s * 0.04, y - s * 0.46, x - s * 0.05, y - s * 0.04); line(x + s * 0.04, y - s * 0.46, x + s * 0.05, y - s * 0.04); }
  noStroke(); fill(...col); rect(x - s * 0.1, top + s * 0.17, s * 0.2, s * 0.37, s * 0.08); if (o.hand) { stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.055); line(x + d * s * 0.05, top + s * 0.23, o.hand[0], o.hand[1]); noStroke(); fill(...mixCol(col, INK, 0.5)); circle(o.hand[0], o.hand[1], s * 0.07); }
  noStroke(); fill(...mixCol(col, INK, 0.45)); circle(x, top + hr, hr * 2); if (o.gear) { fill(...INK); rect(x + (d > 0 ? hr * 0.2 : -hr * 1.3), top + hr * 0.55, hr * 1.1, hr * 0.85, hr * 0.3); }
}
function handIcon(x, y, s, a, col, grab) {   // 手（指は上向き、a だけ回す）。grab = にぎり具合 0〜1
  push(); translate(x, y); rotate(a || 0); let L = 1 - 0.6 * (grab || 0); stroke(...mixCol(col, NIGHT, 0.35)); strokeWeight(s * 0.19); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12); stroke(...col); strokeWeight(s * 0.15); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12);
  noStroke(); fill(...col); rect(-s * 0.35, -s * 0.2, s * 0.7, s * 0.56, s * 0.2); pop();
}
function arrowTo(x1, y1, x2, y2, col, w) { let a = Math.atan2(y2 - y1, x2 - x1), k = 5 + 2 * w; stroke(...col); strokeWeight(w); line(x1, y1, x2, y2); noStroke(); fill(...col); poly([[x2 + Math.cos(a) * k, y2 + Math.sin(a) * k], [x2 + Math.cos(a + 2.3) * k, y2 + Math.sin(a + 2.3) * k], [x2 + Math.cos(a - 2.3) * k, y2 + Math.sin(a - 2.3) * k]]); }
function dashed(on) { drawingContext.setLineDash(on ? [6, 6] : []); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
