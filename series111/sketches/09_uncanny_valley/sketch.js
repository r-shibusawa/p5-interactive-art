// ============================================
// 09 不気味の谷 ─ ロボットの見かけが人に近づくと親しみは増えるが、「かなり近い」所でいったん落ちこむ、という森政弘（1970）の仮説。
// この教材で決めた模型：親しみ = 人らしさ h − K × h³ × くいちがい。くいちがい = 部分（表面・目・動き）の人らしさの差。
// 表面だけが先に人に近づき、目と動きが遅れると、谷ができる。そろっていれば、谷はできない。実験の結果は、研究によって分かれている。
// 顔はすべて計算で描いた絵。だれかの顔を調べることも、使うこともない。
// ← → 表面の人らしさ　↑↓ 目と動きの遅れ　M 動きを止める　N 合成の研究をやり直す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const K09 = 14;                          // ★ くいちがいの効く強さ（この教材で決めた数）
let hum09 = 0.3, late09 = 0.8, move09 = true, seed09 = 1, clock09 = 0, tm09 = 0, study09 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { hum09 = 0.3; late09 = 0.8; move09 = true; seed09 = 1; clock09 = 0; tm09 = 0; study09 = studies09(1); }
function inner09(h, d) { return h * (1 - d * (1 - h)); }                                    // 表面が h のときの、目と動きの人らしさ（d = 遅れ 0〜1。両はしでは追いつく）
function clash09(h, d, mv) { let q = h - inner09(h, d); return mv ? q : q / 2; }            // くいちがい：止まっていれば、動きのぶんは見えない
function fond09(h, d, mv) { return h - K09 * h * h * h * clash09(h, d, mv); }               // 親しみ（模型）
function valley09(d, mv) { let pk = null; for (let i = 1; i < 1000; i++) { let a = fond09((i - 1) / 1000, d, mv), b = fond09(i / 1000, d, mv), c = fond09((i + 1) / 1000, d, mv); if (b > a && b >= c && !pk) pk = [i / 1000, b]; if (b < a && b <= c) return { at: i / 1000, v: b, pk }; } return null; }   // 谷（山のあとの、いちばん低い所）
const EDGE09 = 1 / (K09 * 0.216);        // 谷ができはじめる遅れ（動きあり）。h⁴(1 − h) の傾きの最大は h = 0.6 で 0.216
function studies09(seed) {               // 合成の 12 の研究：研究ごとに、選んだロボットの「遅れ」がちがう。8 体 × 20 人の点から、谷があるかを決める
  rngPush(900 + seed); let o = []; for (let s = 0; s < 12; s++) { let d = rnd(), pts = []; for (let i = 0; i < 8; i++) { let h = 0.16 + 0.115 * i, v = 0; for (let r = 0; r < 20; r++) v += fond09(h, d, true) + 0.5 * randn(); pts.push([h, v / 20]); } let top = Math.max(...pts.slice(0, 5).map((p) => p[1])), low = Math.min(...pts.slice(4, 8).map((p) => p[1])); o.push({ d, pts, found: top - low > 0.2 }); } rngPop(); return o;
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm09 += dt; if (autoOn) { clock09 += dt; let u = (clock09 / 14) % 1; hum09 = 0.5 - 0.5 * Math.cos(2 * Math.PI * u); late09 = Math.floor(clock09 / 14) % 2 ? 0 : 0.8; move09 = true; }
  yukaBg(); hudTitle('不気味の谷', '← → 表面の人らしさ　↑↓ 目と動きの遅れ　M 動きを止める　N 合成の研究をやり直す　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 90, w = width * 0.36, h = height * 0.6, q = inner09(hum09, late09), f = fond09(hum09, late09, move09); clipBox(x, y, w, h, 16, () => { gradBox(x, y, w, h, [232, 226, 210], [206, 196, 170]); softDot(x + w / 2, y + h * 0.42, h * 0.6, [255, 246, 222], 0.9); head09(x + w / 2, y + h * 0.47, h * 0.62, hum09, q, move09 ? q : -1, tm09); }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
  let yy = y + h + 30; [['表面', hum09, KAKI], ['目', q, AIIRO], ['動き', move09 ? q : 0, TATAMI]].forEach((p, i) => { let a = yy + i * 28; say(p[0] + 'の人らしさ', x, a, INK, 14); if (i < 2 || move09) { hbar(x + 118, a - 11, w - 170, 12, p[1], p[2]); say(fmtN(p[1]), x + w, a, INK, 14, RIGHT); } else say('（止まっているので見えない）', x + 118, a, DIMC, 13); }); say('くいちがい ' + fmtN(clash09(hum09, late09, move09)) + '　親しみ（模型） ' + fmtN(f), x, yy + 92, KAKI, 17);
  // ---- 右上：親しみの曲線
  let rx = x + w + 70, rw = width - rx - 40, g = { x: rx, y: 122, w: rw, h: height * 0.43, x0: 0, x1: 1, y0: -0.65, y1: 1.12 }, xs = [], c0 = [], c1 = [], c2 = []; for (let i = 0; i <= 120; i++) { let v = i / 120; xs.push(v); c0.push(fond09(v, 0, true)); c1.push(fond09(v, late09, move09)); c2.push(fond09(v, late09, false)); } plotAxes(g, '表面の人らしさ h', '親しみ（この教材で決めた模型）', [0, 0.2, 0.4, 0.6, 0.8, 1], []); stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); say('0', g.x - 6, gY(g, 0) + 5, DIMC, 12, RIGHT);
  let va = valley09(late09, move09); if (va) { noStroke(); fill(...KUWA, 34); let xa = gX(g, va.pk[0]); let xb = gX(g, Math.min(1, va.at + (va.at - va.pk[0]))); rect(xa, g.y, xb - xa, g.h); say('谷', (xa + xb) / 2, g.y + g.h - 12, KUWA, 18, CENTER); }
  drawingContext.setLineDash([6, 6]); drawCurve(g, c0, TATAMI, 2, xs); drawingContext.setLineDash([]); if (move09 && late09 > 0) drawCurve(g, c2, AIIRO, 2, xs); drawCurve(g, c1, KAKI, 4, xs); [0.08, 0.3, 0.52, 0.8, 0.98].forEach((v) => { let ax = gX(g, v), ay = gY(g, fond09(v, late09, move09)); head09(ax, ay - 34, 40, v, inner09(v, late09), -1, 0.5); }); stroke(255); strokeWeight(3); fill(...INK); ellipse(gX(g, hum09), gY(g, f), 18, 18); legend(g.x + 16, g.y + 18, [[KAKI, '遅れ ' + fmtN(late09) + (move09 ? '（動く）' : '（止まっている）')], [AIIRO, '同じものが止まっているとき'], [TATAMI, 'どの部分もそろっているとき']]);
  // ---- 右下：合成の 12 の研究
  let sy = g.y + g.h + 72, n = study09.filter((s) => s.found).length; say('合成の 12 の研究：谷が見つかったのは ' + n + ' つ', rx, sy - 12, INK, 15); let cw = (rw - 55) / 12, ch = Math.min(86, height - sy - 100); study09.forEach((s, i) => { let bx = rx + i * (cw + 5); panelBox(bx, sy, cw, ch, 6); let m = { x: bx + 4, y: sy + 6, w: cw - 8, h: ch - 26, x0: 0.1, x1: 1, y0: -0.7, y1: 1.1 }; stroke(...(s.found ? KUWA : TATAMI)); strokeWeight(2); polyline(s.pts.map((p) => [gX(m, p[0]), gY(m, p[1])])); say(fmtN(s.d, 1), bx + cw / 2, sy + ch - 6, s.found ? KUWA : TATAMI, 12, CENTER); });
  sayBox('数字は、その研究がえらんだロボットの「遅れ」。同じ人たちの答え方でも、どんなロボットを見せたかで、谷は出たり出なかったりする。谷ができはじめる遅れは ' + fmtN(EDGE09) + '（この模型の計算）。', rx, sy + ch + 22, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function head09(x, y, s, sf, ey, mv, t) { // 顔の絵。sf 表面、ey 目、mv 動き（−1 なら止まった絵）の人らしさ 0〜1
  let hum = (a, b) => a + (b - a) * sf, skin = mixCol([168, 186, 200], [236, 190, 152], sf), hair = [84, 62, 56], stepT = Math.floor(t * 1.6), gz = mv < 0 ? 0 : (1 - mv) * (((stepT * 7) % 5) / 2 - 1) + mv * Math.sin(t * 0.9) * 0.8, tilt = mv < 0 ? 0 : 0.05 * ((1 - mv) * (((stepT * 3) % 3) - 1) + mv * Math.sin(t * 0.7)), bl = mv > 0.25 && t % 3.3 < 0.16 ? Math.sin((Math.PI * (t % 3.3)) / 0.16) : 0, c = drawingContext; push(); translate(x, y); rotate(tilt); noStroke();
  fill(...mixCol(skin, INK, 0.16)); rect(-s * 0.12, s * 0.34, s * 0.24, s * 0.26, 6); fill(...mixCol([120, 140, 156], AIIRO, sf)); rect(-s * hum(0.34, 0.42), s * 0.52, s * hum(0.68, 0.84), s * 0.4, s * hum(0.03, 0.18)); if (sf > 0.35) { fill(...hair, 255 * clampv((sf - 0.35) * 3, 0, 1)); ellipse(0, -s * 0.12, s * 0.86, s * 0.94); }
  let g = c.createLinearGradient(-s * 0.3, -s * 0.5, s * 0.3, s * 0.5); g.addColorStop(0, css(mixCol(skin, [255, 255, 250], 0.4))); g.addColorStop(1, css(mixCol(skin, INK, 0.08))); c.fillStyle = g; c.beginPath(); c.roundRect(-s * 0.36, -s * 0.44, s * 0.72, s * 0.86, [s * hum(0.07, 0.34), s * hum(0.07, 0.34), s * hum(0.07, 0.33), s * hum(0.07, 0.33)]); c.fill(); let ear = clampv(sf * 2 - 0.6, 0, 1); fill(...mixCol([130, 148, 162], skin, ear)); ellipse(-s * 0.37, s * 0.02, s * 0.09, s * hum(0.2, 0.17)); ellipse(s * 0.37, s * 0.02, s * 0.09, s * hum(0.2, 0.17));
  let sm = 1 - clampv(sf * 1.25, 0, 1); if (sm > 0) { stroke(90, 108, 124, 190 * sm); strokeWeight(Math.max(1, s * 0.008)); line(-s * 0.36, s * 0.16, s * 0.36, s * 0.16); line(0, -s * 0.44, 0, -s * 0.2); noStroke(); fill(90, 108, 124, 220 * sm); for (let k of [-1, 1]) { ellipse(k * s * 0.29, -s * 0.37, s * 0.04, s * 0.04); ellipse(k * s * 0.29, s * 0.34, s * 0.04, s * 0.04); } stroke(...DIMC, 255 * sm); strokeWeight(s * 0.02); line(0, -s * 0.44, 0, -s * 0.58); noStroke(); fill(...KAKI, 255 * sm); ellipse(0, -s * 0.6, s * 0.07, s * 0.07); }
  if (sf > 0.35) { fill(...hair, 255 * clampv((sf - 0.35) * 3, 0, 1)); c.beginPath(); c.moveTo(-s * 0.37, -s * 0.06); c.bezierCurveTo(-s * 0.42, -s * 0.62, s * 0.42, -s * 0.62, s * 0.37, -s * 0.06); c.bezierCurveTo(s * 0.32, -s * 0.24, s * 0.16, -s * 0.3, -s * 0.02, -s * 0.28); c.bezierCurveTo(-s * 0.2, -s * 0.26, -s * 0.32, -s * 0.2, -s * 0.37, -s * 0.06); c.fill(); }
  for (let k of [-1, 1]) { let ex = k * s * 0.16, eY = -s * 0.03, open = 1 - 0.95 * bl; if (ey < 0.98) { noStroke(); let a = 255 * (1 - smooth01(ey * 1.15)); fill(40, 52, 72, a); ellipse(ex, eY, s * 0.17, s * 0.17 * (1 - ey * 0.3)); fill(120, 214, 226, a); ellipse(ex + gz * s * 0.02, eY, s * 0.085, s * 0.085); } if (ey > 0.02) { let a = 255 * smooth01(ey * 1.15), ew = s * 0.165, eh = s * (0.13 - 0.045 * ey) * open; noStroke(); fill(255, 253, 248, a); ellipse(ex, eY, ew, eh); fill(92, 64, 48, a); let ir = s * (0.055 + 0.022 * ey); if (open > 0.3) { ellipse(ex + gz * s * 0.03, eY, ir, Math.min(ir, eh)); fill(24, 20, 24, a); ellipse(ex + gz * s * 0.03, eY, ir * 0.5, Math.min(ir * 0.5, eh)); fill(255, 255, 255, a * ey); ellipse(ex + gz * s * 0.03 + s * 0.012, eY - s * 0.014, s * 0.016, s * 0.016); } noFill(); stroke(70, 48, 44, a * 0.9); strokeWeight(s * 0.012); arc(ex, eY, ew, Math.max(1, eh), Math.PI * 1.02, Math.PI * 1.98); stroke(...hair, a * sf); strokeWeight(s * 0.02); arc(ex, eY - s * 0.05, ew * 1.2, s * 0.1, Math.PI * 1.2, Math.PI * 1.8); } }
  noFill(); stroke(...mixCol(skin, INK, 0.3), 255 * sf); strokeWeight(s * 0.012); arc(0, s * 0.1, s * 0.07, s * 0.05, 0.2, Math.PI - 0.2); let mo = mixCol([70, 88, 104], [186, 92, 84], sf); stroke(...mo); strokeWeight(s * hum(0.03, 0.022)); if (sf < 0.3) { line(-s * 0.13, s * 0.25, s * 0.13, s * 0.25); for (let k = -2; k <= 2; k++) line(k * s * 0.05, s * 0.235, k * s * 0.05, s * 0.265); } else arc(0, s * 0.215, s * 0.19, s * 0.07 * sf, 0.25, Math.PI - 0.25); pop();
}
function mousePressed() { let rx = 40 + width * 0.36 + 70, u = (mouseX - rx) / (width - rx - 40); if (u >= 0 && u <= 1 && mouseY > 122 && mouseY < 122 + height * 0.43) { hum09 = u; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('uncanny_valley', restart09)) return false;
  if (key === LEFT_ARROW) hum09 = Math.max(0, hum09 - 0.04); else if (key === RIGHT_ARROW) hum09 = Math.min(1, hum09 + 0.04); else if (key === UP_ARROW) late09 = Math.min(1, Math.round((late09 + 0.1) * 10) / 10); else if (key === DOWN_ARROW) late09 = Math.max(0, Math.round((late09 - 0.1) * 10) / 10); else if (key === 'm' || key === 'M') move09 = !move09; else if (key === 'n' || key === 'N') { seed09++; study09 = studies09(seed09); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 遅れを 0 にすると、谷は消える？ 谷ができはじめる遅れを、↑↓ でさがそう
// 2. M で動きを止めると、谷の深さはどう変わる？ 森の仮説でも、動くと谷が深くなるとされた
// 3. N を何度か押そう。12 の研究のうち、谷が見つかる数はどれくらい変わる？
// 4. 人にそっくりにするのと、はっきり機械らしくするのと、話し相手のロボットはどちらがよいだろう。なぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let v = valley09(0.8, true); check('遅れ 0.8 では谷がある：山のあとに、山より 0.3 以上低い所', v && v.pk[1] - v.v > 0.3 && v.at > v.pk[0]); check('遅れ 0 では谷がない：親しみは人らしさとともに増えるだけ', valley09(0, true) === null && [1, 2, 3, 4, 5, 6, 7, 8, 9].every((i) => fond09(i / 9, 0, true) > fond09((i - 1) / 9, 0, true)));
  check('谷ができはじめる遅れは、計算どおり 1/(0.216·K)（' + fmtN(EDGE09, 3) + '）：0.02 下ではなし、0.02 上ではあり', valley09(EDGE09 - 0.02, true) === null && valley09(EDGE09 + 0.02, true) !== null); let st = valley09(0.8, false); check('止まっていると、谷は浅い（この模型）', st && st.v > v.v + 0.2);
  check('両はしでは、部分がそろう：h = 0 と 1 で、くいちがいは 0、親しみは 0 と 1', [0, 0.5, 1].every((d) => near(clash09(0, d, true), 0) && near(clash09(1, d, true), 0) && near(fond09(1, d, true), 1) && near(fond09(0, d, true), 0)));
  let all = [], a = 0; for (let s = 1; s <= 20; s++) all = all.concat(studies09(s)); let hi = all.filter((s) => s.d > 0.75), lo = all.filter((s) => s.d < 0.25); a = all.filter((s) => s.found).length / all.length; check('合成の 240 の研究：遅れの大きいロボットでは 9 割以上で谷が見つかり、小さいと 1 割以下。全体では分かれる', hi.length > 30 && lo.length > 30 && hi.filter((s) => s.found).length / hi.length > 0.9 && lo.filter((s) => s.found).length / lo.length < 0.1 && a > 0.3 && a < 0.8); reportSelfTest();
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
