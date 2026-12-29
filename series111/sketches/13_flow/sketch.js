// ============================================
// 13 難しさと腕前 ─ 落ちてくる柿を、かごで受ける。やさしすぎれば、ぜんぶ取れる。難しすぎれば、ほとんど取れない。
// 自動調整：取れたら少し難しく（+0.3 × 0.25）、落としたら少しやさしく（−0.7 × 0.25）。釣り合うのは、取れる割合がちょうど 0.7 の所。
// はじめは自動の遊び手。ねらいのばらつきは腕前とともに小さくなり、腕前は練習で上がっていく（この教材で決めた模型）。
// 取れる割合は計算できる：P = erf(かごの半分の幅 ÷ (√2 × ねらいのばらつき))。
// 1〜4 難しさの決め方　← → めざす割合　マウスを動かす 自分で遊ぶ　A 自動の遊び手　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const GAIN13 = 0.25;                     // ★ 自動調整の強さ
const HALF13 = 0.13, SIG13 = HALF13 / 1.0364;   // 難しさ 0 のかごの半分の幅と、腕前 0 のねらいのばらつき（難しさ = 腕前 のとき、割合は 0.7）
const WAY13 = [['自動調整', '取れたら難しく、落としたらやさしく'], ['ずっとやさしい', '難しさ 0'], ['ずっと難しい', '難しさ 4'], ['決めた階段', '1 回ごとに +0.08']];
const FALL13 = 1.0, WIN13 = 20;          // 落ちる時間 [秒]、割合を数える回数
let way13 = 0, goal13 = 0.7, st13 = null, clock13 = 0, tm13 = 0, basket13 = 0.5, aim13 = 0.5, fruit13 = null, bits13 = [], human13 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { way13 = 0; goal13 = 0.7; human13 = false; clock13 = 0; tm13 = 0; bits13 = []; seedRng(1313); begin13(); }
function begin13() { st13 = { n: 0, d: way13 === 2 ? 4 : 0, hist: [] }; if (!human13) for (let i = 0; i < 24; i++) turn13(st13, way13, goal13, null); drop13(); }
function skill13(n) { return 4 * (1 - Math.exp(-n / 45)); }                                   // 自動の遊び手の腕前：練習 n 回め
function half13(d) { return HALF13 * Math.pow(2, -d / 2); }
function sig13(s) { return SIG13 * Math.pow(2, -s / 2); }
function erf13(x) { let s = 0, n = 60, h = x / n; for (let i = 0; i <= n; i++) s += Math.exp(-(i * h) * (i * h)) * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); return (2 / Math.sqrt(Math.PI)) * (h / 3) * s; }   // シンプソンの公式
function chance13(s, d) { return erf13(half13(d) / (Math.SQRT2 * sig13(s))); }              // 取れる割合
function bend13(way, d, hit, goal) { return clampv(way === 0 ? d + GAIN13 * ((hit ? 1 : 0) - goal) : way === 1 ? 0 : way === 2 ? 4 : d + 0.08, -3, 7); }
function turn13(o, way, goal, hit) { let s = skill13(o.n); if (hit === null) hit = Math.abs(sig13(s) * randn()) < half13(o.d); o.hist.push({ s, d: o.d, hit }); if (o.hist.length > 160) o.hist.shift(); o.d = bend13(way, o.d, hit, goal); o.n++; return hit; }   // 1 回ぶん進める（hit = null なら自動の遊び手）
function drop13() { fruit13 = { x: 0.12 + 0.76 * rnd(), t: 0, spin: rnd() * 6 }; aim13 = clampv(fruit13.x + sig13(skill13(st13.n)) * randn(), 0, 1); fruit13.from = basket13; }
function rate13(h) { let a = h.slice(-WIN13); return a.length ? a.filter((q) => q.hit).length / a.length : 0; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm13 += dt; fruit13.t += dt; let x = 40, y = 90, w = width * 0.52, h = height - 138; if (autoOn) { clock13 += dt; let k = [0, 2, 1, 3][Math.floor(clock13 / 16) % 4]; if (k !== way13) { way13 = k; begin13(); } } if (human13) basket13 += (clampv((mouseX - x) / w, 0, 1) - basket13) * (1 - Math.exp(-dt / 0.05)); else basket13 = fruit13.from + (aim13 - fruit13.from) * smooth01(fruit13.t / (FALL13 * 0.85));
  if (fruit13.t >= FALL13) { let hit = Math.abs(basket13 - fruit13.x) < half13(st13.d), px = fruit13.x; turn13(st13, way13, goal13, hit); for (let i = 0; i < (hit ? 9 : 5); i++) bits13.push({ x: px, y: 0.86, vx: (rnd() - 0.5) * 0.35, vy: -0.25 - 0.35 * rnd(), t: 0, hit }); drop13(); } bits13.forEach((b) => { b.t += dt; }); bits13 = bits13.filter((b) => b.t < 0.8);
  yukaBg(); hudTitle('難しさと腕前', '1〜4 難しさの決め方　← → めざす割合　マウスを動かす 自分で遊ぶ　A 自動の遊び手　R はじめから　S 画像を保存'); let bw = half13(st13.d) * 2 * w, bx = x + basket13 * w, by = y + h * 0.86, u = clampv(fruit13.t / FALL13, 0, 1), fx = x + fruit13.x * w, fy = y + h * (0.13 + 0.71 * u * u);
  clipBox(x, y, w, h, 16, () => {
    hills(x, y, w, h * 0.85, 1); gradBox(x, y + h * 0.8, w, h * 0.2, mixCol(TATAMI, [220, 226, 150], 0.35), TATAMI); stroke(...mixCol(KIGI, INK, 0.4)); strokeWeight(15); line(x - 10, y + h * 0.05, x + w * 0.55, y + h * 0.1); strokeWeight(8); line(x + w * 0.5, y + h * 0.095, x + w + 10, y + h * 0.05); for (let i = 0; i < 26; i++) { noStroke(); fill(...mixCol(TATAMI, [200, 150, 60], (i % 5) / 6), 235); push(); translate(x + (w * (i + 0.5)) / 26, y + h * (0.05 + 0.045 * Math.sin(i * 1.7))); rotate(0.4 * Math.sin(tm13 + i)); ellipse(0, 0, 44, 20); pop(); }
    let shw = bw * 0.5; noStroke(); fill(40, 50, 40, 60); ellipse(fx, y + h * 0.9, 20 + 26 * u, 8); critter(clampv(bx, x + 40, x + w - 40), y + h * 0.985, h * 0.15, [232, 186, 134], { look: [clampv((fx - bx) / 100, -1, 1), -1], blink: tm13 % 4 < 0.1 ? 1 : 0, arm: [1, 1] }); fill(...mixCol(KIGI, INK, 0.1)); quad(bx - shw, by - 8, bx + shw, by - 8, bx + shw * 0.78, by + 24, bx - shw * 0.78, by + 24); stroke(...mixCol(KIGI, [255, 240, 210], 0.4)); strokeWeight(3); line(bx - shw, by - 8, bx + shw, by - 8);
    push(); translate(fx, fy); rotate(fruit13.spin + u * 2); noStroke(); fill(...KAKI); ellipse(0, 0, 32, 29); fill(255, 210, 150, 120); ellipse(-7, -6, 9, 7); fill(...mixCol(TATAMI, INK, 0.2)); for (let k = 0; k < 4; k++) { push(); rotate((k * Math.PI) / 2); ellipse(6, 0, 11, 5); pop(); } pop(); for (let b of bits13) { noStroke(); fill(...(b.hit ? [250, 190, 70] : DIMC), 255 * (1 - b.t / 0.8)); ellipse(x + (b.x + b.vx * b.t) * w, y + (b.y + b.vy * b.t + 0.6 * b.t * b.t) * h, 9, 9); }
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16); let H = st13.hist, r = rate13(H); noStroke(); fill(...PANEL, 230); rect(x + 14, y + h * 0.17, 262, 60, 10); say(human13 ? 'あなたの操作（マウス）' : '自動の遊び手', x + 28, y + h * 0.17 + 24, human13 ? KAKI : INK, 14); say('最近 ' + Math.min(WIN13, H.length) + ' 回で取れた割合 ' + fmtN(r * 100, 0) + ' %', x + 28, y + h * 0.17 + 47, INK, 15);
  // ---- 右上：難しさと腕前の地図
  let rx = x + w + 66, rw = width - rx - 40, g = { x: rx, y: 122, w: rw, h: height * 0.36, x0: 0, x1: 4.2, y0: -1, y1: 5.4 }; plotAxes(g, '腕前（模型。自動の遊び手）', '難しさ', [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5]); let gp = (p) => { let a = -6, b = 6; for (let k = 0; k < 30; k++) { let m = (a + b) / 2; if (chance13(0, m) > p) a = m; else b = m; } return a; }; if (!draw.band) draw.band = [gp(0.5), gp(0.85)]; let B = draw.band; clipBox(g.x, g.y, g.w, g.h, 6, () => { noStroke(); fill(...KUWA, 60); quad(g.x, g.y, g.x + g.w, g.y, g.x + g.w, gY(g, 4.2 + B[0]), g.x, gY(g, B[0])); fill(...TATAMI, 90); quad(g.x, gY(g, B[0]), g.x + g.w, gY(g, 4.2 + B[0]), g.x + g.w, gY(g, 4.2 + B[1]), g.x, gY(g, B[1])); fill(...AIIRO, 50); beginShape(); vertex(g.x, gY(g, B[1])); vertex(g.x + g.w, gY(g, 4.2 + B[1])); vertex(g.x + g.w, g.y + g.h); vertex(g.x, g.y + g.h); endShape(CLOSE); }); say('難しすぎる', g.x + 14, g.y + 26, KUWA, 15); say('やさしすぎる', g.x + g.w - 14, g.y + g.h - 14, AIIRO, 15, RIGHT); say('ほどよい（50〜85 % 取れる）', g.x + g.w * 0.97, gY(g, 4.05 + (B[0] + B[1]) / 2) + 40, mixCol(TATAMI, INK, 0.35), 13, RIGHT);
  if (!human13) { stroke(...KAKI); strokeWeight(3); polyline(H.map((q) => [gX(g, q.s), gY(g, q.d)])); let q = [gX(g, skill13(st13.n)), gY(g, st13.d)]; stroke(255); strokeWeight(3); fill(...KAKI); ellipse(q[0], q[1], 17, 17); } else { stroke(...KAKI); strokeWeight(3); line(g.x, gY(g, st13.d), g.x + g.w, gY(g, st13.d)); say('いまの難しさ', g.x + 12, gY(g, st13.d) - 8, KAKI, 13); }
  // ---- 右中：取れた割合の変化
  let g2 = { x: rx, y: g.y + g.h + 66, w: rw, h: height * 0.13, x0: 0, x1: 120, y0: 0, y1: 1 }; plotAxes(g2, '', '取れた割合（最近 20 回ずつ）と、めざす ' + fmtN(goal13 * 100, 0) + ' %', [], [0, 0.5, 1]); stroke(...TATAMI); strokeWeight(2); drawingContext.setLineDash([6, 5]); line(g2.x, gY(g2, goal13), g2.x + g2.w, gY(g2, goal13)); drawingContext.setLineDash([]); let hs = H.slice(-120 - WIN13), rs = []; for (let i = Math.min(WIN13, hs.length); i <= hs.length; i++) if (i > 0) rs.push(rate13(hs.slice(0, i))); drawCurve(g2, rs, KAKI, 3, rs.map((_, i) => 120 - rs.length + 1 + i));
  let q = g2.y + g2.h + 34; WAY13.forEach((s, i) => { let a = q + i * 21, on = i === way13; say((on ? '▶ ' : '　 ') + (i + 1) + ' ' + s[0], rx, a, on ? KAKI : INK, 14); say(s[1], rx + rw, a, DIMC, 12, RIGHT); }); say(human13 ? '難しさ ' + fmtN(st13.d, 1) : '難しさ ' + fmtN(st13.d, 1) + '・腕前 ' + fmtN(skill13(st13.n), 1) + ' → 計算した割合 ' + fmtN(chance13(skill13(st13.n), st13.d) * 100, 0) + ' %', rx, q + 90, INK, 14); autoBadge(); drawSelfTest();
}
function play13() { if (!human13) { human13 = true; autoOn = false; way13 = 0; begin13(); } }
function mouseMoved() { if (frameCount > 5 && mouseX > 40 && mouseX < 40 + width * 0.52 && mouseY > 90) play13(); }
function mouseDragged() { return false; }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('flow', restart13)) { if ((key === 'a' || key === 'A') && autoOn && human13) { human13 = false; begin13(); } return false; }
  if (key >= '1' && key <= '4') { way13 = +key - 1; begin13(); } else if (key === LEFT_ARROW) goal13 = Math.max(0.3, Math.round((goal13 - 0.05) * 20) / 20); else if (key === RIGHT_ARROW) goal13 = Math.min(0.95, Math.round((goal13 + 0.05) * 20) / 20); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. マウスで 1 分遊んで、難しさがどこで落ち着くかを見よう。めざす割合を 50 % と 90 % にすると？
// 2. 4 の「決めた階段」は、だれに合う？ 腕前の上がり方がちがう人には？
// 3. ★ GAIN13 を 1.5 にすると、難しさはどう動く？ 遊んでいて気づく？
// 4. ずっと「ほどよい」が続くと、やめどきがなくなる。区切りや終わりを、どこに作ろう → 14

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let far = (way, goal, n, seed, sk) => { rngPush(seed); let d = way === 2 ? 4 : 0, k = 0, dsum = 0, m = 0; for (let i = 0; i < n; i++) { let s = sk === undefined ? skill13(i) : sk, hit = Math.abs(sig13(s) * randn()) < half13(d); if (i >= 200) { m++; if (hit) k++; dsum += d - s; } d = bend13(way, d, hit, goal); } rngPop(); return { r: k / m, off: dsum / m }; };
  let g = [0.5, 0.7, 0.85].map((q, i) => far(0, q, 3000, 131 + i)); check('自動調整：取れる割合は、めざす 50・70・85 % から ±3 % 以内', g.every((v, i) => near(v.r, [0.5, 0.7, 0.85][i], 0.03))); check('めざす 70 % なら、難しさは腕前のすぐ近くに落ち着く（差の平均 ±0.35）', near(g[1].off, 0, 0.35)); check('難しさ = 腕前 のとき、計算した割合は 0.7。差が同じなら割合も同じ', near(chance13(0, 0), 0.7, 1e-3) && near(chance13(3, 1), chance13(2, 0), 1e-12));
  let ok = true; for (let q of [[1, 0], [2, 3], [0, 1.5]]) { rngPush(77); let k = 0; for (let i = 0; i < 6000; i++) if (Math.abs(sig13(q[0]) * randn()) < half13(q[1])) k++; rngPop(); if (!near(k / 6000, chance13(q[0], q[1]), 0.025)) ok = false; } check('計算した割合は、6000 回遊ばせた割合と合う（±2.5 %）', ok); let e = far(1, 0.7, 1200, 5), hd = far(2, 0.7, 1200, 6, 1); check('ずっとやさしいと、ほぼ全部取れる。腕前 1 に難しさ 4 では、半分も取れない', e.r > 0.97 && hd.r < 0.45 && hd.r > 0);
  check('難しいほど、取れる割合は下がる。腕前が上がると、上がる', [0, 1, 2, 3].every((d) => chance13(2, d + 1) < chance13(2, d) && chance13(d + 1, 2) > chance13(d, 2)) && near(erf13(1), 0.8427007929, 1e-7)); reportSelfTest();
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
