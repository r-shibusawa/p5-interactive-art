// ============================================
// 04 そよ風のゆらぎ ─ 一定・でたらめ（白）・1/f の 3 種類の風で、すだれと風鈴をゆらす。平均の強さと、ゆれの大きさは同じにそろえた。
// ちがうのは「ゆれの並び方」だけで、パワースペクトルの傾きが 0（白）と −1（1/f）になる。一定の風にはゆれがなく、傾きは決められない。
// 「1/f の風は快い」と言えるかは、評価を集めて調べる問題。合成の世界 1（差がない）と世界 2（差がある）を、対応のある t 検定で見分ける。
// すだれと風鈴は、風に押される振り子（RK4、刻み 1/120 秒）。
// 1〜3 風　↑↓ 風の強さ　Z 世界を変える　N 評価をやり直す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const N04 = 4096, FS04 = 8, DT04 = 1 / 120;       // 風の列の長さ、1 秒あたりの数、振り子の刻み [秒]
const SWING04 = 0.3;                     // ★ ゆれの大きさ（平均 1 に対する標準偏差）
const EFFECT04 = 0.9;                    // ★ 世界 2 で、1/f の風に植えつけた「好み」の上乗せ（−3〜3 の評価で）
const RATERS04 = 16, TCRIT04 = 2.131;    // 評価者の数と、t 検定の境目（自由度 15、両側 5 %）
const NAME04 = ['一定の風', 'でたらめな風（白）', '1/f の風'], COL04 = [KIGI, AIIRO, TATAMI], NB04 = 13;
let sel04 = 2, gust04 = 1, world04 = 0, seed04 = 1, clock04 = 0, tm04 = 0, acc04 = 0, winds04 = [], fits04 = [], st04 = [], rings04 = [], trace04 = [], pan04 = null, hist04 = null, wasHit04 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); winds04 = [0, 1, 2].map((k) => wind04(k, 5)); fits04 = winds04.map((w, i) => (i ? slope04(w) : null)); hist04 = [0, 1].map((w) => { let o = []; for (let s = 0; s < 400; s++) o.push(panel04(w, 5000 + s).t); return o; }); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { sel04 = 2; gust04 = 1; world04 = 0; seed04 = 1; clock04 = 0; tm04 = 0; acc04 = 0; st04 = []; for (let i = 0; i <= NB04; i++) st04.push([0.1, 0]); rings04 = []; trace04 = []; pan04 = panel04(0, 1); for (let i = 0; i < 1200; i++) advance04(1 / 60); }
function advance04(dt) {                 // すだれ（13 本）と風鈴の短冊を dt 秒進める
  acc04 += dt; while (acc04 >= DT04) { acc04 -= DT04; tm04 += DT04; st04 = st04.map((s, i) => { let v = windAt04(sel04, tm04 - i * 0.07) * gust04; return i < NB04 ? rk04(s, 3.2 * v * v, 9, 1.4, DT04) : rk04(s, 9 * v * v, 26, 1.1, DT04); }); let hit = Math.abs(st04[NB04][0] - 0.33 * gust04 * gust04) > 0.085; if (hit && !wasHit04) rings04.push(tm04); wasHit04 = hit; }
  rings04 = rings04.filter((r) => tm04 - r < 20); trace04.push([tm04, windAt04(sel04, tm04) * gust04]); while (trace04.length && tm04 - trace04[0][0] > 20) trace04.shift();
}
function wind04(kind, seed) {            // 平均 1 の風。kind 0 一定、1 白、2 1/f。周波数 f の成分に f^(−β/2) をかけて逆フーリエ変換
  if (!kind) return new Float64Array(N04).fill(1); let re = new Float64Array(N04), im = new Float64Array(N04), be = kind - 1; rngPush(400 + 10 * seed + kind);
  for (let k = 1; k < N04 / 2; k++) { let a = Math.pow(k, -be / 2), u = a * randn(), v = a * randn(); re[k] = re[N04 - k] = u; im[k] = v; im[N04 - k] = -v; } rngPop(); fftRun(re, im); let s = Math.sqrt(varOf(re)), m = meanOf(re); return re.map((v) => 1 + (SWING04 * (v - m)) / s);
}
function slope04(w) {                    // 両対数のパワースペクトルに直線をあてはめる → { pts, b: 傾き, c }
  let m = meanOf(w), re = w.map((v) => v - m), im = new Float64Array(N04), pts = []; fftRun(re, im);
  for (let a = 4; a < N04 / 4; ) { let e = Math.min(N04 / 4, Math.max(a + 1, Math.round(a * 1.4))), s = 0; for (let k = a; k < e; k++) s += re[k] * re[k] + im[k] * im[k]; pts.push([Math.log10((Math.sqrt(a * (e - 1)) * FS04) / N04), Math.log10(s / (e - a) / N04)]); a = e; }
  let f = fitLsq(pts.map((p) => [1, p[0]]), pts.map((p) => p[1])); return { pts, c: f.b[0], b: f.b[1] };
}
function windAt04(k, t) { let w = winds04[k], u = Math.max(0, t) * FS04, i = Math.floor(u), f = u - i; return Math.max(0, w[i % N04] * (1 - f) + w[(i + 1) % N04] * f); }
function rk04(s, push, w2, c, dt) {      // 振り子 1 つを 1 刻み進める：θ'' = −w2·sinθ − c·θ' + push·cosθ
  let f = (a, b) => [b, -w2 * Math.sin(a) - c * b + push * Math.cos(a)], k1 = f(s[0], s[1]), k2 = f(s[0] + (dt / 2) * k1[0], s[1] + (dt / 2) * k1[1]), k3 = f(s[0] + (dt / 2) * k2[0], s[1] + (dt / 2) * k2[1]), k4 = f(s[0] + dt * k3[0], s[1] + dt * k3[1]);
  return [s[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), s[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
}
function panel04(w, seed) {              // 合成の評価者 16 人が、白と 1/f の風に点をつける → { a, b, t }
  rngPush(40000 + 13 * seed + w); let a = [], b = []; for (let i = 0; i < RATERS04; i++) { let me = 0.8 * randn(); a.push(0.4 + me + 0.7 * randn()); b.push(0.4 + me + 0.7 * randn() + (w ? EFFECT04 : 0)); } rngPop();
  let d = b.map((v, i) => v - a[i]), m = meanOf(d), s = Math.sqrt((varOf(d) * RATERS04) / (RATERS04 - 1)); return { a, b, t: m / (s / Math.sqrt(RATERS04)), m };
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; if (autoOn) { clock04 += dt; sel04 = [2, 1, 0][Math.floor(clock04 / 8) % 3]; let w = Math.floor(clock04 / 12) % 2; if (w !== world04) { world04 = w; pan04 = panel04(w, seed04); } }
  advance04(dt);
  yukaBg(); hudTitle('そよ風のゆらぎ', '1〜3 風　↑↓ 風の強さ　Z 世界を変える　N 評価をやり直す　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 90, w = width * 0.54, h = height * 0.62; scene04(x, y, w, h);
  // ---- 下：風の強さの記録（20 秒）
  let ty = y + h + 34, th = height - ty - 48; say(NAME04[sel04] + '：いまから 20 秒前までの強さ', x, ty - 9, COL04[sel04], 15); panelBox(x, ty, w, th, 10); let pts = trace04.map((q) => [x + w - ((tm04 - q[0]) / 20) * w, ty + th - 8 - clampv(q[1] / 3.2, 0, 1) * (th - 16)]); stroke(...COL04[sel04]); strokeWeight(2.5); if (pts.length > 700) pts = pts.filter((_, i) => i % 2 === 0); polyline(pts); for (let r of rings04) { noStroke(); fill(...KAKI); ellipse(x + w - ((tm04 - r) / 20) * w, ty + 10, 7, 7); } say('● 風鈴が鳴った時（20 秒で ' + rings04.length + ' 回）', x + w - 12, ty + th - 10, KAKI, 13, RIGHT);
  // ---- 右上：スペクトルの傾き
  let rx = x + w + 60, rw = width - rx - 40, g = { x: rx, y: 122, w: rw, h: height * 0.25, x0: -2.3, x1: 0.4, y0: -4, y1: 1.4 }; plotAxes(g, '', 'ゆれの細かさ [回/秒] とパワー（両方とも対数めもり）', [], []);
  [1, 2].forEach((k) => { let on = k === sel04, f = fits04[k]; noStroke(); fill(...COL04[k], on ? 255 : 90); for (let p of f.pts) ellipse(gX(g, p[0]), gY(g, p[1]), on ? 8 : 5, on ? 8 : 5); stroke(...COL04[k], on ? 255 : 90); strokeWeight(on ? 3 : 1.5); line(gX(g, -2.1), gY(g, f.c + f.b * -2.1), gX(g, 0.3), gY(g, f.c + f.b * 0.3)); });
  say(sel04 ? 'はかった傾き ' + fmtN(fits04[sel04].b, 2) + '（設計は ' + (sel04 === 1 ? '0' : '−1') + '）' : '一定の風：ゆれがないので、傾きは決められない', rx, g.y + g.h + 26, COL04[sel04], 16);
  // ---- 右下：合成の評価と t 検定
  let q = g.y + g.h + 64, hh = height * 0.2, half = rw * 0.44; say('合成の世界 ' + (world04 + 1) + '：好みに' + (world04 ? '差がある' : '差がない'), rx, q, KAKI, 17); panelBox(rx, q + 14, half, hh, 10); let Y = (v) => q + 14 + hh - 28 - ((clampv(v, -2.5, 4) + 2.5) / 6.5) * (hh - 42);
  pan04.a.forEach((v, i) => { let d = pan04.b[i] > v; stroke(...(d ? TATAMI : KUWA), 170); strokeWeight(1.5); line(rx + half * 0.25, Y(v), rx + half * 0.75, Y(pan04.b[i])); noStroke(); fill(...AIIRO); ellipse(rx + half * 0.25, Y(v), 7, 7); fill(...TATAMI); ellipse(rx + half * 0.75, Y(pan04.b[i]), 7, 7); }); say('白', rx + half * 0.25, q + hh + 6, AIIRO, 13, CENTER); say('1/f', rx + half * 0.75, q + hh + 6, TATAMI, 13, CENTER);
  let hx = rx + half + 16, hw = rw - half - 16, bins = new Array(24).fill(0); panelBox(hx, q + 14, hw, hh, 10); for (let v of hist04[world04]) bins[clampv(Math.floor((v + 4) / 0.5), 0, 23)]++; let mx = Math.max(...bins); bins.forEach((b, i) => { let v = -4 + 0.5 * i + 0.25; noStroke(); fill(...(Math.abs(v) > TCRIT04 ? KAKI : LINEC)); let bh = (b / mx) * (hh - 46); rect(hx + 8 + (i * (hw - 16)) / 24, q + hh - 8 - bh, (hw - 16) / 24 - 1, bh); }); let tx = hx + 8 + (clampv((pan04.t + 4) / 12, 0, 1) * (hw - 16)); stroke(...INK); strokeWeight(2.5); line(tx, q + 24, tx, q + hh - 8); say('実験を 400 回したときの t', hx + 8, q + hh + 6, DIMC, 12);
  let rate = hist04[world04].filter((v) => Math.abs(v) > TCRIT04).length / 400; say('この 1 回：t = ' + fmtN(pan04.t, 2) + (Math.abs(pan04.t) > TCRIT04 ? '　差があると言う' : '　差があるとは言えない'), rx, q + hh + 40, INK, 15); sayBox(world04 ? '差がある世界：400 回のうち ' + fmtN(rate * 100, 0) + ' % で見つかる。見のがすこともある。' : '差がない世界でも、400 回のうち ' + fmtN(rate * 100, 0) + ' % は「差がある」と出る（決めた 5 % のまちがい）。1 回の結果だけで決めないこと。', rx, q + hh + 62, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene04(x, y, w, h) {           // 縁側・すだれ・風鈴・庭
  clipBox(x, y, w, h, 16, () => {
    hills(x, y, w, h * 0.78, 1); gradBox(x, y + h * 0.76, w, h * 0.24, [214, 176, 122], [184, 142, 92]); stroke(150, 112, 70, 120); strokeWeight(1.5); for (let i = 1; i < 5; i++) line(x, y + h * (0.76 + 0.05 * i), x + w, y + h * (0.76 + 0.05 * i));
    for (let i = 0; i < 26; i++) { let gx = x + (w * (i + 0.5)) / 26, a = st04[Math.floor((i * NB04) / 26)][0], gh = h * (0.1 + 0.05 * Math.sin(i * 2.4)); stroke(...mixCol(TATAMI, [70, 100, 50], (i % 3) / 3)); strokeWeight(3); noFill(); let x2 = gx + gh * Math.sin(a * 1.3), y2 = y + h * 0.77 - gh * Math.cos(a * 1.3); bezier(gx, y + h * 0.77, gx, y + h * 0.77 - gh * 0.5, x2, y2, x2, y2); }
    let top = y + h * 0.04, L = h * 0.64, bx = x + w * 0.06, bw = w * 0.56; noStroke(); for (let r = 0; r < 34; r++) { let u = r / 33; for (let i = 0; i < NB04 - 1; i++) { let a = st04[i][0], b = st04[i + 1][0], xa = bx + (bw * i) / (NB04 - 1), xb = bx + (bw * (i + 1)) / (NB04 - 1), k = L * u, sw = 0.35 + 0.65 * u; stroke(...mixCol([206, 178, 122], [150, 120, 70], (0.5 + 0.5 * Math.sin(r * 2.1)) * 0.5 + clampv(a - 0.3, 0, 0.4)), 205); strokeWeight(4.2); line(xa + k * Math.sin(a * sw) * 0.5, top + k * Math.cos(a * sw), xb + k * Math.sin(b * sw) * 0.5, top + k * Math.cos(b * sw)); } }
    noStroke(); fill(...mixCol(KIGI, INK, 0.3)); rect(x, y, w, h * 0.04); let cx = x + w * 0.8, cy = y + h * 0.27, a = st04[NB04][0], ring = rings04.length ? tm04 - rings04[rings04.length - 1] : 9; stroke(...INK); strokeWeight(1.5); line(cx, y + h * 0.04, cx, cy - 34); if (ring < 1.6) for (let k = 0; k < 3; k++) { let u = ring - k * 0.16; if (u > 0) { noFill(); stroke(...KAKI, 200 * (1 - u / 1.6)); strokeWeight(2.5); ellipse(cx, cy, 80 + u * 210, 80 + u * 210); } }
    fill(214, 236, 240, 200); stroke(120, 160, 176); strokeWeight(2); arc(cx, cy, 78, 78, Math.PI * 0.86, Math.PI * 2.14, CHORD); noStroke(); fill(222, 90, 60); ellipse(cx - 13, cy - 14, 17, 9); triangle(cx - 5, cy - 14, cx + 3, cy - 20, cx + 3, cy - 8); fill(222, 120, 60); ellipse(cx + 17, cy - 1, 12, 7); let q = [cx + 84 * Math.sin(a), cy + 84 * Math.cos(a)]; stroke(...INK); strokeWeight(1.5); line(cx, cy, q[0], q[1]); push(); translate(q[0], q[1]); rotate(-a); noStroke(); fill(252, 247, 236); rect(-15, 0, 30, 82, 3); fill(...COL04[sel04]); rect(-15, 60, 30, 12); pop();
    critter(x + w * 0.73, y + h * 0.965, h * 0.25, [226, 184, 134], { look: [0.4, -1], blink: tm04 % 4 < 0.12 ? 1 : 0 });
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('breeze', restart04)) return false;
  if (key >= '1' && key <= '3') sel04 = +key - 1; else if (key === UP_ARROW) gust04 = Math.min(1.4, gust04 + 0.1); else if (key === DOWN_ARROW) gust04 = Math.max(0.4, gust04 - 0.1); else if (key === 'z' || key === 'Z') { world04 = 1 - world04; pan04 = panel04(world04, seed04); } else if (key === 'n' || key === 'N') { seed04++; pan04 = panel04(world04, seed04); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1・2・3 で、すだれの動きをくらべよう。平均の強さは同じなのに、何がちがう？
// 2. 世界 1（差がない）で N を何度も押そう。「差がある」と出てしまう回は、何回に 1 回？
// 3. ★ EFFECT04 を 0.3 にすると、世界 2 の差はどれくらい見つかる？ ★ RATERS04 を増やすなら、TCRIT04 も表で調べて変えよう
// 4. 「1/f だから快い」という宣伝を見たら、どんなデータを見せてもらいたい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ws = [1, 2].map((k) => [1, 2, 3, 4].map((s) => wind04(k, s))), b = ws.map((a) => meanOf(a.map((w) => slope04(w).b)));
  check('白の傾きは 0、1/f の傾きは −1（それぞれ ±0.2。平均 ' + b.map((v) => fmtN(v)).join('、') + '）', near(b[0], 0, 0.2) && near(b[1], -1, 0.2)); check('3 つの風の平均は 1、白と 1/f のゆれの大きさは同じ', ws.every((a) => a.every((w) => near(meanOf(w), 1, 1e-9) && near(Math.sqrt(varOf(w)), SWING04, 1e-9))) && varOf(wind04(0, 1)) === 0);
  let fp = 0, tp = 0; for (let s = 0; s < 1000; s++) { if (Math.abs(panel04(0, s).t) > TCRIT04) fp++; if (Math.abs(panel04(1, s).t) > TCRIT04) tp++; }
  check('差がない世界：1000 回のうち「差がある」と出るのは 5 % ± 2.5 %（' + fmtN(fp / 10, 1) + ' %）', near(fp / 1000, 0.05, 0.025)); check('差がある世界：75 % 以上で差が見つかる（' + fmtN(tp / 10, 0) + ' %）', tp > 750);
  let s = [0.02, 0], e = 0, w2 = 9, c = 1.4, wd = Math.sqrt(w2 - (c * c) / 4); for (let i = 1; i <= 600; i++) { s = rk04(s, 0, w2, c, DT04); let t = i * DT04; e = Math.max(e, Math.abs(s[0] - 0.02 * Math.exp((-c * t) / 2) * (Math.cos(wd * t) + (c / 2 / wd) * Math.sin(wd * t)))); } check('小さなゆれの振り子は、式の答えと合う（RK4、5 秒）', e < 1e-5 && Math.abs(s[0]) > 0);
  s = [0, 0]; for (let i = 0; i < 4000; i++) s = rk04(s, 3.2, 9, 1.4, DT04); check('一定の風では、tan θ = 押す力 ÷ もどす力 の角度で止まる', near(Math.tan(s[0]), 3.2 / 9, 1e-6) && near(s[1], 0, 1e-6)); check('同じ種なら同じ風、ちがう種ならちがう風', near(wind04(2, 3)[77], wind04(2, 3)[77], 1e-12) && Math.abs(wind04(2, 3)[77] - wind04(2, 4)[77]) > 1e-6);
  reportSelfTest();
}

// ==================================================
// ここから下は「心地よさの道具」（中身は読まなくても OK。消さないでね）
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
function yukaBg() {                      // 縁側の床板と、斜めに入る日ざし
  background(...YUKA); let c = drawingContext; c.save();
  let g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,248,226,0.95)'); g.addColorStop(0.55, 'rgba(244,230,200,0.3)'); g.addColorStop(1, 'rgba(206,182,142,0.55)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(170,134,88,0.13)'; c.lineWidth = 1; for (let y = 46; y < height; y += 62) { c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...KAKI); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
// ---- 直線や曲線のあてはめ（最小二乗法）
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
function fitLsq(xs, y) {                 // 最小二乗法：y ≒ Σ b_k·x_k → { b: 係数, se: 係数の標準誤差, rss: 残りの 2 乗和 }
  let k = xs[0].length, a = [], v = []; for (let i = 0; i < k; i++) { a.push([]); v.push(0); for (let j = 0; j < k; j++) { let s = 0; for (let r of xs) s += r[i] * r[j]; a[i].push(s); } for (let r = 0; r < xs.length; r++) v[i] += xs[r][i] * y[r]; }
  let b = solveLin(a, v), rss = 0; xs.forEach((r, i) => { let p = 0; r.forEach((q, j) => (p += q * b[j])); rss += (y[i] - p) * (y[i] - p); });
  let s2 = rss / Math.max(1, xs.length - k), se = b.map((_, i) => Math.sqrt(Math.max(0, s2 * solveLin(a, b.map((_, j) => (i === j ? 1 : 0)))[i]))); return { b, se, rss };
}
// ---- 高速フーリエ変換（長さは 2 のべき乗）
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
// ---- 絵の道具：生きもの・庭・部屋
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function critter(x, y, s, col, o) {      // まるい生きもの。(x, y) = 足もと、s = 体の高さ。o = { look: 目の向き, blink: まばたき 0〜1, sq: つぶれ, open: 口, arm: [左, 右] の手の上がり }
  o = o || {}; let sq = o.sq || 0, w = s * 0.86 * (1 + sq * 0.5), h = s * (1 - sq), lx = clampv((o.look || [0, 0])[0], -1, 1), ly = clampv((o.look || [0, 0])[1], -1, 1), c = drawingContext, dk = mixCol(col, INK, 0.45), lt = mixCol(col, [255, 250, 236], 0.45);
  noStroke(); fill(60, 50, 60, 36); ellipse(x, y + s * 0.02, w * 1.15, s * 0.13);
  fill(...dk); ellipse(x - w * 0.24, y - s * 0.02, w * 0.26, s * 0.1); ellipse(x + w * 0.24, y - s * 0.02, w * 0.26, s * 0.1);
  for (let d of [-1, 1]) { let u = clampv((o.arm || [0, 0])[d < 0 ? 0 : 1], -1, 1.2); stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.1); line(x + d * w * 0.42, y - h * 0.42, x + d * w * (0.6 - 0.05 * u), y - h * (0.3 + 0.42 * u)); }
  let g = c.createLinearGradient(x - w * 0.3, y - h, x + w * 0.3, y); g.addColorStop(0, css(lt)); g.addColorStop(1, css(col)); c.save(); c.fillStyle = g; c.beginPath();
  c.moveTo(x - w * 0.5, y - h * 0.28); c.bezierCurveTo(x - w * 0.52, y - h * 0.82, x - w * 0.3, y - h, x, y - h); c.bezierCurveTo(x + w * 0.3, y - h, x + w * 0.52, y - h * 0.82, x + w * 0.5, y - h * 0.28); c.bezierCurveTo(x + w * 0.46, y + h * 0.03, x - w * 0.46, y + h * 0.03, x - w * 0.5, y - h * 0.28); c.fill(); c.restore();
  noStroke(); fill(255, 250, 238, 120); ellipse(x, y - h * 0.24, w * 0.56, h * 0.36);
  let ex = x + lx * w * 0.09, ey = y - h * (0.66 - ly * 0.05), b = 1 - clampv(o.blink || 0, 0, 0.92); fill(...INK); ellipse(ex - w * 0.16, ey, s * 0.075, s * 0.095 * b); ellipse(ex + w * 0.16, ey, s * 0.075, s * 0.095 * b);
  if (b > 0.5) { fill(255); ellipse(ex - w * 0.15, ey - s * 0.02, s * 0.024, s * 0.024); ellipse(ex + w * 0.17, ey - s * 0.02, s * 0.024, s * 0.024); }
  let m = clampv(o.open || 0, 0, 1); if (m > 0.05) { fill(...mixCol(KAKI, INK, 0.35)); ellipse(ex, ey + s * 0.13, s * (0.06 + 0.04 * m), s * 0.09 * m); } else { noFill(); stroke(...INK); strokeWeight(Math.max(1.2, s * 0.014)); line(ex - s * 0.022, ey + s * 0.125, ex + s * 0.022, ey + s * 0.125); }
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function hills(x, y, w, h, lit) {        // 庭のむこうの山と木（lit = 明るさ 0〜1）
  let k = (c) => mixCol([44, 52, 86], c, lit); gradBox(x, y, w, h, k([188, 214, 220]), k([246, 232, 200])); let c = drawingContext;
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css(k([[150, 178, 168], [126, 156, 112], [98, 128, 74]][q])); c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 40; i++) { let u = i / 40; c.lineTo(x + w * u, y + h * (0.52 + q * 0.15 - 0.1 * Math.sin(u * (5 + 3 * q) + q * 2.1) - 0.04 * Math.sin(u * 17 + q))); } c.lineTo(x + w, y + h); c.fill(); c.restore(); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKI : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
