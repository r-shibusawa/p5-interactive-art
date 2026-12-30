// ============================================
// 05 光線でさすか、手でつかむか ─ 遠くの花を選ぶ 2 つの方法。
// 光線：手首の角度の小さなふるえが、距離に比例して大きなずれになる（ずれ = 距離 × tan(角度)）。近くなら正確、遠いと小さなものに当てにくい。
// のびる手：手を少しのばすまでは本物と同じ、その先は 2 乗でのびる（ゴーゴー型の写し方）。遠くに届くが、のびた分だけ、手のふるえも大きくなる。
// 届く距離 = r（r ≦ D）、r + k·(r − D)²（r ＞ D）。つなぎ目で、値も傾きもつながっている。
// 1 光線　2 のびる手　← → 的の距離　↑↓ ふるえ　N 別の試行　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const ARM05 = 0.7, D05 = 0.45, K05 = 90;  // ★ うでの長さ [m]、のび始める距離 [m]、のび方 [1/m]（この教材で決めた数）
const HALF05 = 0.12;                      // ★ 的（花）の半分の幅 [m]
const DEG05 = 0.8, MM05 = 2;              // ★ 手首のふるえ [度]、手の前後のふるえ [mm]：標準偏差（この教材で決めた数）
const FAR05 = [0.4, 1, 2, 3, 4, 5, 6];
let way05 = 0, dist05 = 3, shake05 = 1, seed05 = 1, tm05 = 0, clock05 = 0, jit05 = [], last05 = 0, res05 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { way05 = 0; dist05 = 3; shake05 = 1; seed05 = 1; tm05 = 0; clock05 = 0; begin05(); }
function begin05() { res05 = trials05(seed05, shake05, 200); rngPush(50 + seed05); jit05 = []; for (let i = 0; i < 240; i++) jit05.push(randn()); rngPop(); }
function reach05(r) { return r <= D05 ? r : r + K05 * (r - D05) * (r - D05); }                         // 本物の手の距離 → のびた手の距離
function slope05(r) { return r <= D05 ? 1 : 1 + 2 * K05 * (r - D05); }                                 // 手を 1 mm 動かすと、のびた手は何 mm 動くか
function back05(v) { return v <= D05 ? v : D05 + (Math.sqrt(1 + 4 * K05 * (v - D05)) - 1) / (2 * K05); }   // その逆：届かせたい距離 → 手の距離
function spread05(way, d, q) { return way === 0 ? d * Math.tan((DEG05 * q * Math.PI) / 180) : (slope05(back05(d)) * MM05 * q) / 1000; }   // 的の所でのずれの標準偏差 [m]
function erf05(x) { let t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }   // 誤差関数（近似。誤差 2e−7 以下）
function hit05(way, d, q) { let s = spread05(way, d, q); return s <= 0 ? 1 : erf05(HALF05 / (Math.SQRT2 * s)); }              // 当たる割合：ずれが、花の半分の幅より小さい
function trials05(seed, q, n) {           // 合成の試行：ふるえを 1 回ずつ引いて、当たったかを数える
  rngPush(5000 + seed); let o = [0, 1].map((w) => FAR05.map((d) => { let c = 0; for (let i = 0; i < n; i++) { let z = randn(), e = w === 0 ? d * Math.tan((DEG05 * q * z * Math.PI) / 180) : reach05(back05(d) + (MM05 * q * z) / 1000) - d; if (Math.abs(e) <= HALF05) c++; } return c / n; })); rngPop(); return o;
}

function draw() {
  let dt = frameDt(); tm05 += dt; if (autoOn) { clock05 += dt; let c = Math.floor(clock05 / 3.5); way05 = Math.floor(c / 5) % 2; dist05 = [0.4, 1, 2, 4, 6][c % 5]; }
  houseBg(); hudTitle('光線でさすか、手でつかむか', '1 光線　2 のびる手　← → 的の距離　↑↓ ふるえ × ' + fmtN(shake05, 1) + '　N 別の試行　A 自動　R はじめから　S 画像を保存');
  // ---- 上：横から見た温室（0〜6.5 m）
  let x = 40, y = 88, w = width - 80, h = (height - 130) * 0.5, m = (w - 170) / 6.4, ox = x + 90, fy = y + h * 0.9, hy = fy - h * 0.46, X = (d) => ox + 26 + d * m, u = tm05 * 9, z = jit05[Math.floor(u) % 240] * (1 - (u % 1)) + jit05[(Math.floor(u) + 1) % 240] * (u % 1), hr = way05 === 0 ? 0.35 : back05(dist05), hx = X(0) + 40 + hr * 40;
  clipBox(x, y, w, h, 16, () => { glassHouse(x, y, w, h, 0.72); for (let d of FAR05) { let on = Math.abs(d - dist05) < 0.01, sx = X(d); noStroke(); fill(82, 58, 66); rect(sx - 4, hy + 30, 8, fy - hy - 30); fill(...(on ? GLASS : [120, 86, 80])); rect(sx - 24, hy + 26, 48, 7, 3); if (on) softDot(sx, hy, 62, GLASS, 0.75); potPlant(sx, hy + 27, 62, 2, 0); say(fmtN(d, 1) + ' m', sx, fy + 16, INK, 13, CENTER); }
    stander(ox - 40, fy, h * 0.72, TERRA, { gear: true, hand: [hx - 48, hy + 4] }); let ex = X(dist05), px = hx - 40;
    if (way05 === 0) { let a = ((DEG05 * shake05 * Math.PI) / 180) * z, sp = spread05(0, dist05, shake05) * m, L = X(6.5) - px; noStroke(); fill(...BADC, 60); let q = Math.tan((DEG05 * shake05 * Math.PI) / 90) * m * 6.5; poly([[px, hy], [px + L, hy - q], [px + L, hy + q]]); stroke(...BADC); strokeWeight(2.5); line(px, hy, ex, hy + dist05 * Math.tan(a) * m); noStroke(); fill(...INK); circle(ex, hy + dist05 * Math.tan(a) * m, 9); say('ずれの広がり（±2σ）', X(5.05), hy - 60 - q * 0.4, BADC, 13); }
    else { let gx = X(reach05(back05(dist05) + (MM05 * shake05 * z) / 1000)), s2 = 2 * spread05(1, dist05, shake05) * m; stroke(...DUSK, 200); strokeWeight(3); dashed(true); line(px, hy, gx - 16, hy); dashed(false); noStroke(); fill(...DUSK, 70); rect(ex - s2, hy - 42, 2 * s2, 84, 10); handIcon(gx, hy, 44, Math.PI / 2, DUSK, 0.3); }
  }); frameBox(x, y, w, h); let sp = spread05(way05, dist05, shake05); noStroke(); fill(...NIGHT, 215); rect(x + 14, y + 12, 470, 32, 9); say((way05 === 0 ? '光線' : 'のびる手') + '　' + fmtN(dist05, 1) + ' m 先　ずれ（標準偏差）' + fmtN(sp * 100, 1) + ' cm　当たる割合 ' + fmtN(hit05(way05, dist05, shake05) * 100, 0) + ' %', x + 26, y + 33, INK, 14);
  // ---- 下の 3 つの図
  let gy0 = y + h + 52, gh = height - gy0 - 78, gw = (w - 200) / 3, col = [BADC, DUSK], ds = []; for (let d = 0.2; d <= 6.41; d += 0.1) ds.push(d); let rs = []; for (let i = 0; i <= 70; i++) rs.push(i / 100);
  let g1 = { x: x + 44, y: gy0, w: gw, h: gh, x0: 0, x1: 6.5, y0: 0, y1: 20 }; plotAxes(g1, '的までの距離 [m]', '的の所でのずれ [cm]', [0, 2, 4, 6], [0, 10, 20]); [0, 1].forEach((k) => drawCurve(g1, ds.map((d) => spread05(k, d, shake05) * 100), col[k], k === way05 ? 4 : 2, ds)); noStroke(); fill(...INK); circle(gX(g1, dist05), gY(g1, sp * 100), 11); say('光線', g1.x + g1.w - 40, g1.y + 18, BADC, 13); say('のびる手', g1.x + g1.w - 66, g1.y + 36, DUSK, 13);
  let g2 = { x: g1.x + gw + 70, y: gy0, w: gw, h: gh, x0: 0, x1: 6.5, y0: 0, y1: 1 }; plotAxes(g2, '的までの距離 [m]', '当たる割合（線は式、点は合成の 200 回）', [0, 2, 4, 6], [0, 0.5, 1]); [0, 1].forEach((k) => { drawCurve(g2, ds.map((d) => hit05(k, d, shake05)), col[k], k === way05 ? 4 : 2, ds); noStroke(); fill(...col[k]); FAR05.forEach((d, i) => circle(gX(g2, d), gY(g2, res05[k][i]), 8)); });
  let g3 = { x: g2.x + gw + 70, y: gy0, w: gw, h: gh, x0: 0, x1: ARM05, y0: 0, y1: 6.5 }; plotAxes(g3, '本物の手をのばした距離 [m]', 'のびた手の距離 [m]', [0, 0.45, 0.7], [0, 2, 4, 6]); drawCurve(g3, rs.map(reach05), DUSK, 4, rs); drawCurve(g3, rs, DIMC, 1.5, rs); stroke(...GLASS); strokeWeight(1.5); dashed(true); line(gX(g3, D05), g3.y, gX(g3, D05), g3.y + g3.h); dashed(false); noStroke(); fill(...INK); circle(gX(g3, back05(dist05)), gY(g3, dist05), 11); say('ここから、のびる', gX(g3, D05) - 6, g3.y + 18, GLASS, 13, RIGHT); autoBadge(); drawSelfTest();
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('ray_or_hand', restart05)) return false; let i = argMin(FAR05.map((d) => Math.abs(d - dist05)));
  if (key === '1' || key === '2') way05 = +key - 1; else if (key === LEFT_ARROW) dist05 = FAR05[Math.max(0, i - 1)]; else if (key === RIGHT_ARROW) dist05 = FAR05[Math.min(FAR05.length - 1, i + 1)]; else if (key === UP_ARROW) { shake05 = Math.min(3, Math.round(shake05 * 10 + 2) / 10); begin05(); } else if (key === DOWN_ARROW) { shake05 = Math.max(0.2, Math.round(shake05 * 10 - 2) / 10); begin05(); } else if (key === 'n' || key === 'N') { seed05++; begin05(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1（光線）で距離を 2 倍にすると、ずれは何倍になる？ 2（のびる手）ではどう？
// 2. ↑ でふるえを大きくしよう。どちらの方法が先に当たらなくなる？ 距離によって答えは変わる？
// 3. 右の図の「ここから、のびる」の手前では、手の動きはそのまま。なぜ、近くはのばさないほうがよい？
// 4. ★ K05 を小さくすると、ずれは減る。そのかわり、いちばん遠くはどこまで届く？
// 5. 光線のふるえをならすには？（ならすと、少し遅れる → 入力のしくみの回）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; check('光線のずれは、距離に比例する（2 倍の距離で 2 倍）', [0.5, 1, 3].every((d) => near(spread05(0, 2 * d, 1) / spread05(0, d, 1), 2, 1e-9)));
  check('のびる手：つなぎ目で、値も傾きもつながる', near(reach05(D05 + 1e-7), reach05(D05), 1e-6) && near(slope05(D05 + 1e-7), slope05(D05), 1e-4) && near((reach05(D05 + 1e-5) - reach05(D05 - 1e-5)) / 2e-5, 1, 1e-2)); check('のび始めるまでは、本物の手と同じ', [0, 0.1, 0.3, 0.45].every((r) => reach05(r) === r && slope05(r) === 1));
  let rs = []; for (let r = 0.01; r < 0.7; r += 0.01) rs.push(r); check('手をのばすほど、のびた手も必ず遠くへ。逆の写し方でもとにもどる', rs.every((r, i) => (!i || reach05(r) > reach05(rs[i - 1])) && near(back05(reach05(r)), r, 1e-9)) && reach05(ARM05) > 6);
  check('傾きの式は、少し動かしてはかった傾きと合う', [0.2, 0.5, 0.65].every((r) => near((reach05(r + 1e-5) - reach05(r - 1e-5)) / 2e-5, slope05(r), 1e-5))); let t = trials05(9, 1, 4000); check('合成の 4000 回の当たる割合は、式と 4 % 以内で合う', [0, 1].every((k) => FAR05.every((d, i) => near(t[k][i], hit05(k, d, 1), 0.04))) && hit05(0, 6, 3) < 0.7);
  check('ふるえが 0 に近ければ必ず当たり、ふるえが大きいほど当たりにくい', [0, 1].every((k) => near(hit05(k, 4, 1e-6), 1, 1e-6) && hit05(k, 5, 1) > hit05(k, 5, 2))); reportSelfTest();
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
