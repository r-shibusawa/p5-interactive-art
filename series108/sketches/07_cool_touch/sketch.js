// ============================================
// 07 金属はなぜ冷たい ─ 部屋にあるものは、どれも同じ室温。それでも、触れると金属だけがひんやりする。
//   触れた瞬間の境目の温度 T = (e皮ふ·T皮ふ + e材料·T材料) / (e皮ふ + e材料)　　e = √(kρc)：熱のしみこみやすさ（熱浸透率）
// 手と材料の温度の広がりを、差分法で計算する：T[i] ← T[i] + r·(T[i−1] − 2T[i] + T[i+1])、r = α·dt/dx² = 0.3（0.5 より大きいと、こわれる）
// dt = 0.0075 秒の陽解法。マスの幅 dx は、手と材料で別々に √(α·dt/r) と決める。血の流れと、手の表面の空気は考えない。
// 1〜6 えらぶ　↑↓ 材料の温度　スペース もう一度触れる　A 自動　R はじめから　S 画像を保存
// ============================================

const DT07 = 0.0075, RR07 = 0.3, NC07 = 90, TS07 = 33;   // 時間のきざみ [秒]、r、マスの数、皮ふの温度 [℃]
const HOLD07 = 4;                        // 触れている長さ [秒]
let sel07 = 0, room07 = 23, time07 = 0, left07 = 0, clock07 = 0, runs07 = [], hist07 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { sel07 = 0; room07 = 23; clock07 = 0; touch07(); }
function touch07() { time07 = 0; left07 = 0; runs07 = MATS.map((m) => rod07(m, room07, RR07)); hist07 = MATS.map(() => []); }
function rod07(m, tm, r) {               // 手のマス a（境目から奥へ）と、材料のマス b。g = 境目までの熱の通りやすさ 2k/dx
  let dx = (q, rr) => Math.sqrt((diffus(q) * DT07) / rr), da = dx(SKINM, RR07), db = dx(m, r); return { a: new Float64Array(NC07).fill(TS07), b: new Float64Array(NC07).fill(tm), na: new Float64Array(NC07), nb: new Float64Array(NC07), da, db, ga: (2 * SKINM[1]) / da, gb: (2 * m[1]) / db, r, ti: 0, q: 0 };
}
function step07(w) {                     // 1 きざみ：境目の温度は「出る熱 = 入る熱」から決まる
  let ti = (w.ga * w.a[0] + w.gb * w.b[0]) / (w.ga + w.gb), n = NC07; w.ti = ti; w.q += w.ga * (w.a[0] - ti) * DT07;
  for (let [t, nx, r] of [[w.a, w.na, RR07], [w.b, w.nb, w.r]]) for (let i = 0; i < n; i++) nx[i] = t[i] + r * ((i ? t[i - 1] - t[i] : 2 * (ti - t[i])) + (i < n - 1 ? t[i + 1] - t[i] : 0));
  [w.a, w.na] = [w.na, w.a]; [w.b, w.nb] = [w.nb, w.b];
}
function erf07(x) { let s = 0, n = 200, h = x / n; for (let i = 0; i < n; i++) s += (Math.exp(-((i * h) ** 2)) + 4 * Math.exp(-(((i + 0.5) * h) ** 2)) + Math.exp(-(((i + 1) * h) ** 2))) / 6; return (2 / Math.sqrt(Math.PI)) * s * h; }   // 誤差関数（シンプソンの公式）
function heatCol07(t) { return t < 28 ? mixCol([46, 104, 140], [226, 218, 202], (t - 8) / 20) : mixCol([226, 218, 202], [190, 66, 34], (t - 28) / 14); }
function tempAt07(w, z) { let k = z < 0 ? -z / w.da - 0.5 : z / w.db - 0.5, t = z < 0 ? w.a : w.b; if (k < 0) return mixv(w.ti, t[0], clampv(1 + 2 * k, 0, 1)); let i = Math.min(NC07 - 1, Math.floor(k)); return mixv(t[i], t[Math.min(NC07 - 1, i + 1)], k - i); }   // 境目から z [m]（−：手、＋：材料）

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); clock07 += dt; if (time07 < HOLD07) { left07 += dt; while (left07 >= DT07 && time07 < HOLD07) { runs07.forEach(step07); left07 -= DT07; time07 += DT07; } if (hist07[0].length < time07 / 0.05) runs07.forEach((w, i) => hist07[i].push(w.ti)); } else if (autoOn) { left07 += dt; if (left07 > 1.8) { sel07 = (sel07 + 1) % 6; room07 = [23, 23, 5, 23, 23, 45][sel07]; touch07(); } }
  hudTitle('金属はなぜ冷たい：同じ ' + room07 + ' ℃ なのに', '1〜6 えらぶ（' + MATS[sel07][0] + '）　↑↓ 材料の温度 ' + room07 + ' ℃　スペース もう一度触れる　A 自動　R はじめから　S 画像を保存');
  let cw = (width - 60 - 5 * 14) / 6, h = height * 0.42, y0 = 98, mid = y0 + h * 0.46, scA = (h * 0.4) / 0.004, scB = (h * 0.54) / 0.012, c = drawingContext;
  MATS.forEach((m, i) => {               // ---- 上：6 つの材料に、同時に触れる
    let x = 30 + i * (cw + 14), w = runs07[i]; panelBox(x, y0, cw, h, 12); push(); c.beginPath(); c.roundRect(x, y0, cw, h, 12); c.clip(); noStroke();
    for (let y = mid; y < y0 + h; y += 3) { fill(...heatCol07(tempAt07(w, (y - mid) / scB + 1e-6))); rect(x, y, cw, 3.5); } fill(...m[4], 90); rect(x, mid, 9, h); rect(x + cw - 9, mid, 9, h);
    c.beginPath(); c.moveTo(x + cw * 0.17, y0 - 4); c.lineTo(x + cw * 0.17, mid - 46); c.quadraticCurveTo(x + cw * 0.17, mid, x + cw * 0.36, mid); c.lineTo(x + cw * 0.64, mid); c.quadraticCurveTo(x + cw * 0.83, mid, x + cw * 0.83, mid - 46); c.lineTo(x + cw * 0.83, y0 - 4); c.clip(); for (let y = y0; y < mid; y += 3) { fill(...heatCol07(tempAt07(w, (y - mid) / scA - 1e-6))); rect(x, y, cw, 3.5); } pop();
    noFill(); stroke(...(i === sel07 ? DEEPG : LINEC)); strokeWeight(i === sel07 ? 4 : 1); rect(x, y0, cw, h, 12); say(fmtN(w.ti, 1) + ' ℃', x + cw / 2, mid + 34, w.ti < 14 ? [255, 255, 255] : INK, 24, CENTER); say(i + 1 + ' ' + m[0], x + cw / 2, y0 + h + 24, i === sel07 ? INK : DIMC, 16, CENTER);
  });
  say('手（上 4 mm）', 40, y0 + 20, INK, 12); say('材料（下 12 mm）', 42, y0 + h - 10, INK, 12); say('色 = 温度。境目の数字 = 触れている所の温度。触れてから ' + fmtN(time07, 1) + ' 秒', 30, y0 + h + 50, DIMC, 14);
  // ---- 左下：深さと温度
  let y1 = y0 + h + 92, gh = height - y1 - 84, lo = Math.min(room07, 20) - 3, hi = Math.max(36, room07 + 3), g = { x: 70, y: y1, w: width * 0.42, h: gh, x0: -4, x1: 12, y0: lo, y1: hi }, tk = []; for (let t = 10 * Math.ceil(lo / 10); t <= hi; t += 10) tk.push(t); plotAxes(g, '境目からの深さ [mm]（左：手　右：材料）', '温度 [℃]', [-4, 0, 4, 8, 12], tk); noStroke(); fill(222, 166, 140, 70); rect(g.x, g.y, gX(g, 0) - g.x, g.h);
  MATS.forEach((m, i) => { let p = [], xs = []; for (let z = -4; z <= 12; z += 0.05) { xs.push(z); p.push(tempAt07(runs07[i], z / 1000 + 1e-9)); } if (i !== sel07) drawCurve(g, p, [170, 160, 146], 1.5, xs); }); let p = [], xs = []; for (let z = -4; z <= 12; z += 0.05) { xs.push(z); p.push(tempAt07(runs07[sel07], z / 1000 + 1e-9)); } drawCurve(g, p, TERRA, 4, xs); noStroke(); fill(...DEEPG); circle(gX(g, 0), gY(g, runs07[sel07].ti), 13);
  // ---- 右下：熱のしみこみやすさと、境目の温度
  let g2 = { x: g.x + g.w + 80, y: y1, w: width - g.x - g.w - 116, h: gh, x0: 1.4, x1: 4.6, y0: lo, y1: hi }; plotAxes(g2, '熱のしみこみやすさ e（対数めもり、おおよその値）', '境目の温度 [℃]：線 = 式、点 = 差分法', [], tk); for (let v of [2, 3, 4]) say(['100', '1000', '10000'][v - 2], gX(g2, v), g2.y + g2.h + 17, DIMC, 12, CENTER); let es = effus(SKINM), cv = [], cx = []; for (let v = 1.4; v <= 4.6; v += 0.05) { cx.push(v); cv.push(contactT(es, TS07, Math.pow(10, v), room07)); } drawCurve(g2, cv, SLATE, 2.5, cx); stroke(...LINEC); line(gX(g2, Math.log10(es)), g2.y, gX(g2, Math.log10(es)), g2.y + g2.h); say('皮ふの e', gX(g2, Math.log10(es)) + 5, g2.y + 16, DIMC, 12);
  MATS.forEach((m, i) => { let v = Math.log10(effus(m)), t = runs07[i].ti || contactT(es, TS07, effus(m), room07); noStroke(); fill(...(i === sel07 ? TERRA : DEEPG)); circle(gX(g2, v), gY(g2, t), i === sel07 ? 15 : 10); say(m[0], gX(g2, v) + (i === 0 ? -4 : i === 5 ? -16 : 0), gY(g2, t) + ((i === 5 ? room07 >= TS07 : room07 < TS07) ? -13 : 24), i === sel07 ? INK : DIMC, 12, i === 0 ? RIGHT : i === 5 ? LEFT : CENTER); });
  say('「冷たい」のは温度計の温度ではなく、皮ふの温度がどれだけ、どれだけ速く動くか。' + (room07 > TS07 ? '材料が手より熱いと、順番は逆：金属がいちばん熱い' : ''), 30, height - 14, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function mousePressed() { autoOn = false; sel07 = (sel07 + 1) % 6; touch07(); return false; }
function keyPressed() {
  if (commonKey('cool_touch', restart07)) return false;
  if (key >= '1' && key <= '6') sel07 = +key - 1; else if (key === UP_ARROW) { room07 = Math.min(60, room07 + 2); touch07(); } else if (key === DOWN_ARROW) { room07 = Math.max(3, room07 - 2); touch07(); } else if (key === ' ') touch07(); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 机の脚（金属）と天板（木）に触れてみよう。同じ部屋にあるのに、温度がちがうと感じる？
// 2. ↑ で材料を 33 ℃ にすると、6 つの差はどうなる？　45 ℃ では、順番はどう変わる？（熱い金属に本当に触れてはいけない）
// 3. ステンレスのコップと陶器のカップ。同じ熱さのお茶で、持ちやすいのは？　式で説明しよう
// 4. ★ RR07 を 0.6 にすると、計算がこわれる。画面には何が起きる？　（見たら 0.3 にもどす）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let es = effus(SKINM), run = (m, t, r, n) => { let w = rod07(m, t, r); for (let i = 0; i < n; i++) step07(w); return w; };
  check('差分法の r は 0.5 以下（計算がこわれない）', RR07 <= 0.5 && RR07 > 0); check('6 つの材料で、触れている間の境目の温度 = 式の値', MATS.every((m) => near(run(m, 23, 0.3, 200).ti, contactT(es, TS07, effus(m), 23), 1e-6)));
  let bad = 0, good = 0; for (let m of MATS) { let T = contactT(es, TS07, effus(m), 23); bad = Math.max(bad, Math.abs(run(m, 23, 0.1, 1).ti - T)); good = Math.max(good, Math.abs(run(m, 23, 0.1, 150).ti - T)); } check('別の細かさのマスで計算しても同じ温度に落ち着く（最初の 1 歩だけは合わない）', bad > 0.2 && good < 0.02);
  let w = run(MATS[2], 23, 0.3, 270), t = 270 * DT07, T = contactT(es, TS07, effus(MATS[2]), 23), e1 = 0; for (let i = 0; i < 60; i++) e1 = Math.max(e1, Math.abs(w.a[i] - (T + (TS07 - T) * erf07(((i + 0.5) * w.da) / (2 * Math.sqrt(diffus(SKINM) * t)))))); check('手の中の温度の広がりが、誤差関数の式と合う（2 秒後、±0.01 ℃）', e1 < 0.01);
  let out = sumOf(w.a.map((v) => TS07 - v)) * w.da * SKINM[2] * SKINM[3], inn = sumOf(w.b.map((v) => v - 23)) * w.db * MATS[2][2] * MATS[2][3]; check('手から出た熱 = 材料に入った熱', out > 100 && near(out / inn, 1, 1e-9) && near(w.q / out, 1, 1e-9));
  let Ts = MATS.map((m) => contactT(es, TS07, effus(m), 23)), Th = MATS.map((m) => contactT(es, TS07, effus(m), 50)); check('室温ではアルミがいちばん冷たく、発泡スチロールがいちばん手の温度に近い。50 ℃ なら逆', Ts.every((v, i) => i === 0 || v > Ts[i - 1]) && Th.every((v, i) => i === 0 || v < Th[i - 1]));
  check('材料が皮ふと同じ温度なら、何も起きない', near(run(MATS[0], TS07, 0.3, 50).ti, TS07, 1e-9)); reportSelfTest();
}

// ==================================================
// ここから下は「質感の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（布と石：生成りの麻、石板のねずみ色、素焼きの赤茶、うす青の釉薬）
const LINEN = [233, 226, 212];           // 背景（生成りの麻）
const INK = [46, 54, 64];                // 文字（石板の濃いねずみ色）
const TERRA = [178, 88, 56], GLAZE = [132, 176, 190], DEEPG = [40, 108, 128], SLATE = [98, 112, 126], OCHRE = [192, 144, 70], OKC = [46, 112, 92], BADC = [186, 40, 40];
const DIMC = [104, 99, 92], PANEL = [248, 244, 236], LINEC = [208, 198, 181];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [mixv(a[0], b[0], t), mixv(a[1], b[1], t), mixv(a[2], b[2], t)]; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
let linenTile = null;
function linenBg() {                     // 織り目のうっすら見える麻の地
  if (!linenTile) {
    let c = document.createElement('canvas'); c.width = c.height = 8; let k = c.getContext('2d'); k.fillStyle = `rgb(${LINEN})`; k.fillRect(0, 0, 8, 8);
    k.fillStyle = 'rgba(255,252,244,0.45)'; k.fillRect(0, 0, 4, 1); k.fillRect(4, 4, 4, 1); k.fillStyle = 'rgba(120,100,70,0.07)'; k.fillRect(4, 0, 1, 4); k.fillRect(0, 4, 1, 4);
    linenTile = drawingContext.createPattern(c, 'repeat');
  }
  background(...LINEN); drawingContext.save(); drawingContext.fillStyle = linenTile; drawingContext.fillRect(0, 0, width, height); drawingContext.restore();
}
function hudTitle(t, sub) {              // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 10 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function knobRow(x, y, w, name, frac, valText, on, col) {   // つまみ 1 本：名前、棒、値
  say(name, x, y, on ? INK : DIMC, 15); let c = on ? col || TERRA : SLATE; noStroke(); fill(...LINEC); rect(x + 92, y - 8, w - 160, 6, 3); fill(...c); rect(x + 92, y - 8, (w - 160) * clampv(frac, 0, 1), 6, 3); circle(x + 92 + (w - 160) * clampv(frac, 0, 1), y - 5, on ? 18 : 12); say(valText, x + w, y, on ? INK : DIMC, 14, RIGHT);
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
// ---- 触れたときの温度。材料 = [名前, 熱伝導率 k, 密度 ρ, 比熱 c, 色]（室温あたりの、おおよその値）
const SKINM = ['皮ふ', 0.37, 1100, 3400, [214, 150, 122]];
const MATS = [['アルミ', 237, 2700, 900, [176, 186, 194]], ['ステンレス', 16, 7900, 500, [140, 150, 160]], ['陶器', 1.5, 2300, 800, [132, 176, 190]], ['木', 0.15, 600, 1700, [186, 138, 86]], ['フェルト', 0.05, 200, 1400, [178, 98, 72]], ['発泡スチロール', 0.035, 30, 1300, [236, 234, 228]]];
function effus(m) { return Math.sqrt(m[1] * m[2] * m[3]); }              // 熱浸透率 e = √(kρc)
function diffus(m) { return m[1] / (m[2] * m[3]); }                      // 温度伝導率 α = k/(ρc) [m²/s]
function contactT(ea, Ta, eb, Tb) { return (ea * Ta + eb * Tb) / (ea + eb); }   // 触れた瞬間の境目の温度（どちらも厚いとき）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
