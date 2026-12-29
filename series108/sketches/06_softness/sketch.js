// ============================================
// 06 やわらかさ ─ 丸いもの（指のかわり）を押しつけたときの、力とへこみ。ヘルツの式をためす。
//   力 F = (4/3)·E*·√R·δ^1.5　　触れる円の半径 a：a² = R·δ　　（δ = へこみ、E* = かたさ、R = 丸みの半径）
// 同じ力でも、やわらかいものは深くへこみ、触れる面積が広がる。「やわらかい」は、この 2 つの広がり方からも感じられる。
// 式は、へこみが丸みよりずっと小さく、材料がばねのように戻る（弾性）ときの近似。
// 1〜3 えらぶ　← → かたさ　↑↓ 力　M かたさの見くらべ（同じ力 / 同じへこみ）　A 自動　R はじめから　S 画像を保存
// ============================================

const R06 = 0.012;                       // 丸みの半径 [m]（12 mm）
const FMAX06 = 0.8;                      // いちばん強い力 [N]（卵 1 個より少し重いくらい）
const MAT06 = [['やわらかいゲル', 60e3, [132, 176, 190]], ['ゴム', 250e3, [178, 88, 56]], ['消しゴムより硬い', 1200e3, [98, 112, 126]]];   // ★ 名前と E* [Pa]（この教材で決めた代表の値）
let sel06 = 0, e06 = MAT06.map((m) => m[1]), force06 = 0.4, same06 = false, clock06 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { sel06 = 0; e06 = MAT06.map((m) => m[1]); force06 = 0.4; same06 = false; clock06 = 0; }
function forceAt06(E, d) { return (4 / 3) * E * Math.sqrt(R06) * Math.pow(Math.max(0, d), 1.5); }
function depthAt06(E, F) { return Math.pow((3 * F) / (4 * E * Math.sqrt(R06)), 2 / 3); }                   // 逆に、力からへこみを求める
function touchR06(d) { return Math.sqrt(R06 * d); }                                                        // 触れる円の半径 a
function press06(E, a, r) { let p0 = (2 * E * a) / (Math.PI * R06); return r < a ? p0 * Math.sqrt(1 - (r * r) / (a * a)) : 0; }   // 圧力の分布（まん中がいちばん強い）
function sink06(d, r) { let a = touchR06(d); if (r <= a) return d - (r * r) / (2 * R06); let q = r / a; return ((a * a) / (Math.PI * R06)) * ((2 - q * q) * Math.asin(1 / q) + Math.sqrt(q * q - 1)); }   // まん中から r の所の面のへこみ（外側もいっしょに沈む）
function slopeOf06(E) { let x = [], y = []; for (let k = 1; k <= 12; k++) { let F = (FMAX06 * k) / 12; x.push([1, Math.log(depthAt06(E, F))]); y.push(Math.log(F)); } return lsFit(x, y)[1]; }

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); if (autoOn) { clock06 += dt; force06 = FMAX06 * (0.52 - 0.48 * Math.cos((2 * Math.PI * clock06) / 6)); sel06 = Math.floor(clock06 / 6) % 3; }
  let dSame = depthAt06(e06[0], force06), D = e06.map((E) => (same06 ? dSame : depthAt06(E, force06))), Fs = e06.map((E, i) => forceAt06(E, D[i]));
  hudTitle('やわらかさ：力と、へこみと、触れる広さ', '1〜3 えらぶ（' + MAT06[sel06][0] + '）　← → かたさ ' + fmtN(e06[sel06] / 1000, 0) + ' kPa　↑↓ 力 ' + fmtN(force06, 2) + ' N　M ' + (same06 ? '同じへこみ' : '同じ力') + 'でくらべる　A 自動　R はじめから　S 画像を保存');
  let bw = (width - 60 - 40) / 3, h = height * 0.4, y0 = 100, mm = Math.min(bw / 40, h / 24) / 0.001, top = y0 + h * 0.5;
  MAT06.forEach((m, i) => {              // ---- 上：3 つの材料に、同じ丸いものを押す
    let x0 = 30 + i * (bw + 20), cx = x0 + bw / 2, c = drawingContext, d = D[i], a = touchR06(d); panelBox(x0, y0, bw, h, 14); push(); c.beginPath(); c.roundRect(x0, y0, bw, h, 14); c.clip();
    noStroke(); fill(222, 166, 140); let by = top + (d - R06) * mm; rect(cx - R06 * mm, y0 - 40, 2 * R06 * mm, by - y0 + 40); circle(cx, by, 2 * R06 * mm); fill(240, 206, 188, 160); ellipse(cx - R06 * mm * 0.35, by - R06 * mm * 0.1, R06 * mm * 0.5, R06 * mm * 0.9);
    let surf = (off, k) => { beginShape(); vertex(x0, y0 + h + 5); for (let u = 0; u <= bw; u += 3) vertex(x0 + u, top + off + sink06(d, Math.abs(x0 + u - cx) / mm) * mm * k); vertex(x0 + bw, y0 + h + 5); endShape(CLOSE); }; fill(...m[2]); surf(0, 1); noFill(); for (let k = 1; k <= 7; k++) { let z = k * h * 0.065; stroke(255, 255, 255, 105 - k * 10); strokeWeight(1.5); let pts = []; for (let u = 0; u <= bw; u += 6) pts.push([x0 + u, top + z + sink06(d, Math.hypot(Math.abs(x0 + u - cx) / mm, (z / mm) * 0.8)) * mm * Math.exp(-k * 0.16)]); polyline(pts); }
    stroke(255); strokeWeight(3); line(cx - a * mm, y0 + h - 26, cx + a * mm, y0 + h - 26); for (let s of [-1, 1]) line(cx + s * a * mm, y0 + h - 33, cx + s * a * mm, y0 + h - 19); say('触れる幅 ' + fmtN(2000 * a, 1) + ' mm', cx, y0 + h - 40, [255, 255, 255], 15, CENTER); pop();
    say(i + 1 + ' ' + m[0], x0 + 4, y0 + h + 24, i === sel06 ? INK : DIMC, 16); say('力 ' + fmtN(Fs[i], 2) + ' N　へこみ ' + fmtN(1000 * d, 2) + ' mm', x0 + bw - 4, y0 + h + 24, TERRA, 14, RIGHT); if (i === sel06) { noFill(); stroke(...DEEPG); strokeWeight(4); rect(x0, y0, bw, h, 14); }
  });
  // ---- 左下：力とへこみの曲線　中下：両対数　右下：下から見た触れる円
  let y1 = y0 + h + 72, gh = height - y1 - 104, g1 = { x: 66, y: y1, w: width * 0.3, h: gh, x0: 0, x1: 2.5, y0: 0, y1: FMAX06 }, g2 = { x: 66 + width * 0.3 + 76, y: y1, w: width * 0.24, h: gh, x0: -2, x1: 0.6, y0: -2, y1: 0 };
  plotAxes(g1, 'へこみ [mm]', '力 [N]：曲線は、押すほど急になる', [0, 0.5, 1, 1.5, 2, 2.5], [0, 0.2, 0.4, 0.6, 0.8]); plotAxes(g2, 'へこみ [mm]（対数）', '力 [N]（対数）：どれもかたむき 1.5', [], []); for (let v of [-2, -1, 0]) say(['0.01', '0.1', '1'][v + 2], gX(g2, v), g2.y + g2.h + 17, DIMC, 12, CENTER); for (let v of [-2, -1, 0]) say(['0.01', '0.1', '1'][v + 2], g2.x - 5, gY(g2, v) + 4, DIMC, 12, RIGHT);
  e06.forEach((E, i) => { let col = MAT06[i][2], x = [], a = [], xl = [], al = []; for (let k = 1; k <= 60; k++) { let F = (FMAX06 * k) / 60, d = depthAt06(E, F) * 1000; if (d <= 2.5) { x.push(d); a.push(F); } if (F >= 0.012) { xl.push(Math.log10(d)); al.push(Math.log10(F)); } } drawCurve(g1, a, col, i === sel06 ? 4 : 2, x); drawCurve(g2, al, col, i === sel06 ? 4 : 2, xl); noStroke(); fill(...(i === sel06 ? DEEPG : col)); if (Fs[i] <= FMAX06 * 1.02) { circle(gX(g1, D[i] * 1000), gY(g1, Fs[i]), 12); if (Fs[i] > 0.01) circle(gX(g2, Math.log10(D[i] * 1000)), gY(g2, Math.log10(Fs[i])), 12); } });
  let cx = g2.x + g2.w + 50, cw = width - cx - 30, s = cw / 3.1; say('下から見た、触れる円と圧力（濃いほど強い）', cx, y1 - 8, INK, 13); e06.forEach((E, i) => { let a = touchR06(D[i]), px = Math.min((s * 0.46) / 0.0055, (gh * 0.4) / 0.0055), x = cx + s * (i + 0.5), y = y1 + gh * 0.42; noFill(); stroke(...LINEC); strokeWeight(1); circle(x, y, 2 * 0.0055 * px); noStroke(); for (let k = 10; k > 0; k--) { let r = (a * k) / 10; fill(...mixCol(PANEL, TERRA, clampv(press06(E, a, r * 0.95) / 90e3, 0.22, 1))); circle(x, y, 2 * r * px); } say(MAT06[i][0].slice(0, 8), x, y1 + gh * 0.42 + 0.0055 * px + 24, i === sel06 ? INK : DIMC, 12, CENTER); say('面積 ' + fmtN(Math.PI * a * a * 1e6, 0) + ' mm²', x, y1 + gh * 0.42 + 0.0055 * px + 43, TERRA, 13, CENTER); });
  say(D[sel06] / R06 > 0.12 ? '式の注意：へこみが丸みの ' + fmtN((100 * D[sel06]) / R06, 0) + ' % になり、近似が少しずつあやしくなる' : '力を 8 倍にすると、へこみは 4 倍（8 の 2/3 乗）、触れる面積も 4 倍', 30, height - 38, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function mousePressed() { autoOn = false; sel06 = (sel06 + 1) % 3; return false; }
function keyPressed() {
  if (commonKey('softness', restart06)) return false;
  if (key >= '1' && key <= '3') sel06 = +key - 1; else if (key === LEFT_ARROW) e06[sel06] = Math.max(40e3, e06[sel06] / 1.2); else if (key === RIGHT_ARROW) e06[sel06] = Math.min(3000e3, e06[sel06] * 1.2); else if (key === UP_ARROW) force06 = Math.min(FMAX06, force06 + 0.05); else if (key === DOWN_ARROW) force06 = Math.max(0.05, force06 - 0.05); else if (key === 'm' || key === 'M') same06 = !same06; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 力を 0.1 N から 0.8 N（8 倍）にしよう。へこみは何倍？　触れる面積は？
// 2. M で「同じへこみ」にすると、3 つのちがいは何に出る？　目をつぶって押すとき、手がかりは何だろう
// 3. ← → で、2 つの材料のちがいがわからなくなるまで近づけよう。かたさの比はいくつ？
// 4. ★ R06 を 0.006（細い指）にすると、同じ力でへこみはどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let E = 250e3, d = depthAt06(E, 0.5); check('力 → へこみ → 力 と計算して、もとにもどる', near(forceAt06(E, d), 0.5, 1e-9) && d > 1e-4);
  let ok = true; for (let q of [60e3, 250e3, 1200e3]) for (let F of [0.1, 0.8]) { let dd = depthAt06(q, F), a = touchR06(dd), n = 2000, I = 0, U = 0; for (let i = 0; i < n; i++) { let r = ((i + 0.5) / n) * a, p = press06(q, a, r); I += (p * 2 * Math.PI * r * a) / n; U += ((2 / q) * p * a) / n; } if (!near(I / F, 1, 1e-4) || !near(U / dd, 1, 1e-4)) ok = false; } check('圧力を触れる円の中で足すと力になり、まん中のへこみも圧力から求めた値と合う', ok);
  check('力とへこみの両対数グラフのかたむきは 1.5', [60e3, 250e3, 1200e3].every((q) => { let xs = [], ys = []; for (let k = 1; k <= 12; k++) { let dd = k * 1e-4, a = touchR06(dd), I = 0; for (let i = 0; i < 400; i++) { let r = ((i + 0.5) / 400) * a; I += (press06(q, a, r) * 2 * Math.PI * r * a) / 400; } xs.push([1, Math.log(dd)]); ys.push(Math.log(I)); } return near(lsFit(xs, ys)[1], 1.5, 1e-3) && near(slopeOf06(q), 1.5, 1e-6); }));
  let a = touchR06(d); check('触れる円のふちで、面は球の下がわにちょうど接し、へこみは半分。面はつながっている', near(sink06(d, a), d / 2, 1e-12) && near(sink06(d, a * 1.000001), d / 2, d * 1e-4)); check('触れる円の外でも面は沈み、遠いほど浅い', [1.2, 2, 4, 8].every((q, i, v) => sink06(d, a * q) > 0 && (i === 0 || sink06(d, a * q) < sink06(d, a * v[i - 1]))) && [1.05, 1.3, 2].every((q) => sink06(d, a * q) > d - (a * q) ** 2 / (2 * R06)));
  check('力を 8 倍にすると、へこみは 4 倍、触れる面積も 4 倍', near(depthAt06(E, 0.8) / depthAt06(E, 0.1), 4, 1e-9) && near((touchR06(depthAt06(E, 0.8)) / touchR06(depthAt06(E, 0.1))) ** 2, 4, 1e-9)); check('同じ力なら、やわらかいほど深く、触れる面積が広い', depthAt06(60e3, 0.5) > depthAt06(250e3, 0.5) && touchR06(depthAt06(60e3, 0.5)) > touchR06(depthAt06(250e3, 0.5)));
  reportSelfTest();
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
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
}
function skewOf(a) { let m = meanOf(a), v = 0, t = 0; for (let i = 0; i < a.length; i++) { let d = a[i] - m; v += d * d; t += d * d * d; } v /= a.length; t /= a.length; return v > 1e-18 ? t / Math.pow(v, 1.5) : 0; }   // ゆがみ（歪度）：右に長いすそなら ＋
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
