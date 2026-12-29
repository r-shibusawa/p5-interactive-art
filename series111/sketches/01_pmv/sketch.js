// ============================================
// 01 暑い・寒いを式で ─ ファンガーの PMV（予想平均温冷感申告）と PPD（予想不満足者率）。
// 体が作る熱と、逃げる熱のつり合いから、おおぜいの平均の答え（−3 寒い 〜 0 どちらでもない 〜 +3 暑い）を予想する。
// PPD は PMV = 0 でも 5 %：全員が満足する温度はない、という形の式。空調された室内で、長くじっとしている人たちの実験がもと。
// 1〜6 えらぶ　← → 値を変える　地図をクリック 気温と服　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

// ★ [名前, 単位, 小さい端, 大きい端, はじめの値, 目もり, 小数]
const VAR01 = [['気温', '°C', 10, 36, 22, 0.5, 1], ['まわりの面の温度', '°C', 10, 40, 22, 0.5, 1], ['風の速さ', 'm/s', 0.05, 1, 0.1, 0.05, 2], ['湿度', '%', 20, 80, 60, 5, 0], ['動き', 'met', 0.8, 3, 1.2, 0.1, 1], ['着るもの', 'clo', 0, 2, 0.5, 0.1, 1]];
const WORD01 = ['寒い', '涼しい', 'やや涼しい', 'どちらでもない', 'やや暖かい', '暖かい', '暑い'];
const GX01 = 27, GY01 = 16;
let val01 = [], sel01 = 0, clock01 = 0, t01 = 0, map01 = [], mapKey01 = '', res01 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { val01 = VAR01.map((v) => v[4]); sel01 = 0; clock01 = 0; t01 = 0; }
function fanger01(ta, tr, va, rh, met, clo) {   // → { pmv, ppd, tcl, res, parts: 逃げる熱の内わけ [W/m²], M }
  let pa = 10 * rh * Math.exp(16.6536 - 4030.183 / (ta + 235)), Icl = 0.155 * clo, M = 58.15 * met, fcl = Icl <= 0.078 ? 1 + 1.29 * Icl : 1.05 + 0.645 * Icl, skin = 35.7 - 0.028 * M, tcl = skin, r4 = Math.pow(tr + 273, 4), hc = 0, R = 0, C = 0, res = 1;
  for (let k = 0; k < 200 && res > 1e-7; k++) {  // 服の表面の温度 tcl をくり返しで求める（前の値 0.9 + 新しい値 0.1）
    hc = Math.max(12.1 * Math.sqrt(va), 2.38 * Math.pow(Math.abs(tcl - ta), 0.25)); R = 3.96e-8 * fcl * (Math.pow(tcl + 273, 4) - r4); C = fcl * hc * (tcl - ta);
    let nx = skin - Icl * (R + C); res = Math.abs(nx - tcl); tcl = 0.9 * tcl + 0.1 * nx;
  }
  hc = Math.max(12.1 * Math.sqrt(va), 2.38 * Math.pow(Math.abs(tcl - ta), 0.25)); R = 3.96e-8 * fcl * (Math.pow(tcl + 273, 4) - r4); C = fcl * hc * (tcl - ta);
  let parts = [R, C, 3.05e-3 * (5733 - 6.99 * M - pa), 0.42 * (M - 58.15), 1.7e-5 * M * (5867 - pa) + 0.0014 * M * (34 - ta)], pmv = (0.303 * Math.exp(-0.036 * M) + 0.028) * (M - sumOf(parts));
  return { pmv, ppd: ppd01(pmv), tcl, res, parts, M };
}
function ppd01(p) { return 100 - 95 * Math.exp(-0.03353 * Math.pow(p, 4) - 0.2179 * p * p); }
function col01(p) { return p < 0 ? mixCol([246, 240, 220], [70, 112, 176], -p / 3) : mixCol([246, 240, 220], [214, 84, 40], p / 3); }
function neutral01(v) { let a = 0, b = 45; for (let k = 0; k < 24; k++) { let m = (a + b) / 2; if (fanger01(m, m, v[2], v[3], v[4], v[5]).pmv < 0) a = m; else b = m; } return (a + b) / 2; }   // PMV = 0 になる気温（まわりの面も同じ温度）

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; t01 += dt; if (autoOn) { clock01 += dt; let u = (clock01 / 14) % 2; sel01 = u < 1 ? 0 : 5; val01[5] = u < 1 ? 0.5 : 0.5 + 1.1 * Math.sin(Math.PI * (u - 1)); val01[0] = val01[1] = u < 1 ? 22 + 8 * Math.sin(2 * Math.PI * u) : 22; }
  res01 = fanger01(...val01); yukaBg(); hudTitle('暑い・寒いを式で', '1〜6 えらぶ　← → 値を変える　地図をクリック 気温と服　A 自動　R はじめから　S 画像を保存');
  let p = res01.pmv, x = 40, y = 90, w = width * 0.36, h = height * 0.47, k = Math.round(clampv(p, -3, 3)) + 3; person01(x, y, w, h);
  let yy = y + h + 12, rh = (height - 40 - yy) / 6; VAR01.forEach((v, i) => { let q = yy + (i + 0.5) * rh, on = i === sel01; if (on) { noStroke(); fill(...KAKI, 36); rect(x, q - rh / 2 + 2, w, rh - 4, 8); } say((i + 1) + ' ' + v[0], x + 12, q + 5, on ? KAKI : INK, 14); hbar(x + 165, q - 4, w - 290, 9, (val01[i] - v[2]) / (v[3] - v[2]), on ? KAKI : AIIRO); say(fmtN(val01[i], v[6]) + ' ' + v[1], x + w - 12, q + 5, INK, 15, RIGHT); });
  // ---- 右上：PMV–PPD の曲線
  let rx = x + w + 74, rw = width - rx - 40, g = { x: rx, y: 160, w: rw, h: height * 0.24, x0: -3, x1: 3, y0: 0, y1: 100 }; say('PMV ' + (p > 0 ? '+' : '') + fmtN(p, 2), rx, 122, col01(p > 0 ? 3 : -3), 30); say('「' + WORD01[k] + '」のあたり', rx + 170, 120, INK, 17); say('PPD ' + fmtN(res01.ppd, 0) + ' %', rx + rw, 122, INK, 24, RIGHT);
  plotAxes(g, 'PMV', '満足しない人の割合 PPD [%]', [-3, -2, -1, 0, 1, 2, 3], [0, 50, 100]); for (let i = 0; i < 60; i++) { let a = -3 + i / 10; noStroke(); fill(...col01(a), 210); let t = gY(g, ppd01(a + 0.05)); rect(gX(g, a), t, rw / 60 + 0.7, g.y + g.h - t); }
  stroke(...KAKI); strokeWeight(1.5); line(g.x, gY(g, 5), g.x + rw, gY(g, 5)); say('いちばん低くても 5 %', g.x + rw / 2, gY(g, 5) - 8, KAKI, 13, CENTER); let X = gX(g, p), Y = gY(g, res01.ppd); stroke(255); strokeWeight(3); fill(...INK); ellipse(X, Y, 17, 17);
  // ---- 右下：気温 × 服 の地図
  let m = { x: rx, y: g.y + g.h + 64, w: rw, h: height - 90 - (g.y + g.h + 64), x0: 10, x1: 36, y0: 0, y1: 2 }, key01 = val01.slice(2, 5).map((v) => v.toFixed(3)).join(); if (key01 !== mapKey01) { mapKey01 = key01; map01 = []; for (let j = 0; j < GY01; j++) for (let i = 0; i < GX01; i++) { let ta = 10 + (26 * (i + 0.5)) / GX01; map01.push(fanger01(ta, ta, val01[2], val01[3], val01[4], (2 * (j + 0.5)) / GY01).pmv); } }
  plotAxes(m, '気温（まわりの面も同じ） [°C]', '服の量 [clo]：白い所が、PMV が −0.5〜0.5 のところ', [10, 15, 20, 25, 30, 35], [0, 0.5, 1, 1.5, 2]); noStroke(); for (let j = 0; j < GY01; j++) for (let i = 0; i < GX01; i++) { let v = map01[j * GX01 + i]; fill(...(Math.abs(v) < 0.5 ? [255, 254, 246] : col01(clampv(v, -3, 3)))); rect(m.x + (i * m.w) / GX01, m.y + m.h - ((j + 1) * m.h) / GY01, m.w / GX01 + 0.6, m.h / GY01 + 0.6); }
  stroke(255); strokeWeight(3); fill(...INK); ellipse(gX(m, val01[0]), gY(m, val01[5]), 17, 17); autoBadge(); drawSelfTest();
}
function person01(x, y, w, h) {          // 部屋の人と、体から逃げる熱
  let p = res01.pmv, clo = val01[5], cx = x + w * 0.3, by = y + h * 0.9, s = h * 0.56; clipBox(x, y, w, h, 16, () => {
    gradBox(x, y, w, h, mixCol([248, 238, 216], col01(p), 0.55), mixCol([226, 208, 170], col01(p), 0.35)); gradBox(x, y + h * 0.78, w, h * 0.22, mixCol(TATAMI, [240, 236, 190], 0.4), TATAMI);
    let sh = p < -1 ? Math.sin(t01 * 34) * Math.min(3, -p) : 0; for (let i = 0; i < 9 * val01[2] + 1; i++) { let u = (t01 * (0.1 + 0.6 * val01[2]) + i * 0.31) % 1; stroke(...AIIRO, 130 * Math.sin(Math.PI * u)); strokeWeight(2); line(x + w * 0.5 * u, y + h * (0.12 + 0.07 * i), x + w * 0.5 * u + 30 + 40 * val01[2], y + h * (0.12 + 0.07 * i)); }
    softDot(cx, by - s * 0.5, s, col01(clampv(p, -3, 3)), 0.5); critter(cx + sh, by, s, mixCol([226, 190, 146], col01(clampv(p, -3, 3)), 0.35), { blink: t01 % 3.7 < 0.13 ? 1 : 0, arm: val01[4] > 1.6 ? [Math.sin(t01 * 6), -Math.sin(t01 * 6)] : [0, 0] });
    if (clo > 0.15) { noStroke(); fill(...AIIRO, 235); let ch = s * (0.1 + 0.18 * clo); rect(cx + sh - s * 0.45, by - s * 0.5, s * 0.9, ch, 12); fill(...mixCol(AIIRO, [255, 255, 255], 0.35)); for (let i = 0; i < 5; i++) rect(cx + sh - s * 0.4 + i * s * 0.18, by - s * 0.5 + 5, 5, ch - 10, 2); }
    if (p > 1.2) for (let i = 0; i < 3; i++) { let u = (t01 * 0.6 + i / 3) % 1; noStroke(); fill(96, 150, 196, 220 * (1 - u)); ellipse(cx + (i - 1) * s * 0.34, by - s * (0.86 - 0.4 * u), 8, 12); }
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
  let nm = ['放射', '対流', '皮ふから', '汗', '呼吸'], bx = x + w * 0.6, bw = w * 0.36; say('作る熱 ' + fmtN(res01.M, 0) + ' W/m²', bx, y + 30, INK, 14); say('逃げる熱の内わけ', bx, y + 52, INK, 13);
  res01.parts.forEach((v, i) => { let q = y + 76 + i * (h - 130) / 5; say(nm[i], bx, q + 4, INK, 13); let L = clampv(v / 90, -0.4, 1) * (bw - 60); noStroke(); fill(...(v >= 0 ? AIIRO : KAKI)); rect(bx + 56 + Math.min(0, L), q - 6, Math.max(1, Math.abs(L)), 12, 4); say(fmtN(v, 0), bx + 56, q + 19, DIMC, 12); });
  let d = res01.M - sumOf(res01.parts); noStroke(); fill(...PANEL, 225); rect(bx - 10, y + h - 42, 128, 32, 8); say(d > 0 ? '余る熱 ' + fmtN(d, 0) : '足りない熱 ' + fmtN(-d, 0), bx, y + h - 20, d > 0 ? KAKI : AIIRO, 15);
}
function mousePressed() { let rx = 40 + width * 0.36 + 74, rw = width - rx - 40, my = 160 + height * 0.24 + 64, mh = height - 90 - my, u = (mouseX - rx) / rw, v = 1 - (mouseY - my) / mh; if (u >= 0 && u <= 1 && v >= 0 && v <= 1) { val01[0] = val01[1] = 10 + 26 * u; val01[5] = 2 * v; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('pmv', restart01)) return false; let v = VAR01[sel01];
  if (key >= '1' && key <= '6') sel01 = +key - 1; else if (key === LEFT_ARROW || key === RIGHT_ARROW) val01[sel01] = clampv(Math.round((val01[sel01] + (key === RIGHT_ARROW ? 1 : -1) * v[5]) * 1000) / 1000, v[2], v[3]); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 気温 28 °C で PMV を 0 に近づけよう。エアコンのほかに、何を変えられる？（風・服・動き）
// 2. 気温は同じ 22 °C のまま、まわりの面（窓や壁）を 12 °C にすると？ 冬の窓ぎわを思い出そう
// 3. PPD が 5 % より下がらないのは、なぜだろう。「全員にちょうどよい」はあるだろうか → 02
// 4. PMV は平均の予想。ひとりひとりの感じ方も、暑さになれた人の感じ方も、この式の外にある

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let a = fanger01(22, 22, 0.1, 60, 1.2, 0.5), b = fanger01(25, 25, 0.1, 50, 1.4, 0.5);
  check('確かめの値 1：22 °C・60 %・1.2 met・0.5 clo → PMV −0.75、PPD 17 %', near(a.pmv, -0.75, 0.02) && near(a.ppd, 17, 0.5));
  check('確かめの値 2：25 °C・50 %・1.4 met・0.5 clo → PMV 0.41、PPD 8.5 %', near(b.pmv, 0.41, 0.02) && near(b.ppd, 8.5, 0.5));
  let lo = 1e9, at = 9; for (let i = -300; i <= 300; i++) if (ppd01(i / 100) < lo) { lo = ppd01(i / 100); at = i / 100; } check('PPD はいつも 5 % 以上。最小は PMV = 0 のときの 5 %', near(lo, 5, 1e-9) && at === 0 && ppd01(2) > 70);
  let up = true, conv = true; for (let met of [0.8, 1.2, 3]) for (let clo of [0, 0.5, 2]) for (let va of [0.05, 0.1, 1]) for (let ta = 10; ta < 36; ta += 2) { let p = fanger01(ta, 22, va, 50, met, clo), q = fanger01(ta + 2, 22, va, 50, met, clo); if (!(q.pmv > p.pmv)) up = false; if (p.res > 1e-6) conv = false; }
  check('気温が上がると、PMV はいつも上がる（27 通りの条件）', up); check('服の表面の温度のくり返し計算は、どの条件でも落ち着く', conv);
  let c = fanger01(20, 20, 0.1, 50, 1.2, 1), d = fanger01(20, 20, 0.1, 50, 1.2, 0.5), e = fanger01(24, 24, 0.6, 50, 1.2, 0.5), f = fanger01(24, 24, 0.1, 50, 1.2, 0.5); check('20 °C で服を足すと PMV は上がり、24 °C で風を強くすると下がる', c.pmv > d.pmv + 0.3 && e.pmv < f.pmv - 0.3);
  let n = neutral01([0, 0, 0.1, 50, 1.2, 0.5]), n2 = neutral01([0, 0, 0.1, 50, 1.2, 1]); check('PMV = 0 の気温：服が多いほど低い（' + fmtN(n, 1) + ' → ' + fmtN(n2, 1) + ' °C）', Math.abs(fanger01(n, n, 0.1, 50, 1.2, 0.5).pmv) < 1e-3 && n2 < n - 1);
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
