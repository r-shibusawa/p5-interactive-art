// ============================================
// 10 動きの性格 ─ 仕事は同じ「湯のみを左の台から右の台へ」。速さ・大きさ・ためらいを変えると、ちがう性格に見えてくる。
// 1〜3 は、通る道がまったく同じで、時間の使い方だけがちがう。4 は、はじめとおわりだけが同じで、道も大きい。
// 印象のことばと動きの関係は、この教材で決めた模型。合成の評価者 24 人の点から、植えつけた重みを最小二乗法で取りもどす。
// 1〜4 性格　← → 速さ　↑↓ 大きさ　H ためらい　N 評価をやり直す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const CHAR10 = [['きびきび', 1.6, 0.4, 0], ['おだやか', 0.7, 0.4, 0], ['おっかなびっくり', 0.9, 0.4, 1], ['おおらか', 1, 1, 0]];   // ★ [名前, 速さ, 大きさ, ためらい]
const FEEL10 = [['頼もしい', [0.5, 0.2, -1.2]], ['かわいらしい', [-0.2, 0.3, 0.9]], ['落ち着いた', [-1.3, -0.4, -0.5]]];   // ★ 植えつけた重み（速さ・大きさ・ためらいが 1 増えたときの、−3〜3 の点の変化）
const COL10 = [KAKI, AIIRO, KUWA, TATAMI], BASE10 = 1.7;                                      // 速さ 1 のときにかかる時間 [秒]
let par10 = [1.6, 0.4, 0], sel10 = 0, seed10 = 1, clock10 = 0, ph10 = 0, tm10 = 0, fit10 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { sel10 = 0; par10 = CHAR10[0].slice(1); seed10 = 1; clock10 = 0; ph10 = 0; tm10 = 0; fit10 = survey10(1); }
function jerk10(u) { u = clampv(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); }     // なめらかな動き出しと止まり方（→ 06）
function total10(p) { return BASE10 / p[0] + 1.3 * p[2]; }                                     // 全部の時間：動く時間 + ためらう時間
function along10(p, t) {                 // 道のりのどこにいるか（0〜1）。ためらいがあると、0.55 でとまり、少しもどってから、また進む
  let m = BASE10 / p[0], q = 1.3 * p[2]; if (q <= 0) return jerk10(t / m); let a = m * 0.55; if (t < a) return 0.55 * jerk10(t / a); if (t < a + q) return 0.55 - 0.09 * p[2] * Math.pow(Math.sin((Math.PI * (t - a)) / q), 2); return 0.55 + 0.45 * jerk10((t - a - q) / (m - a));
}
function spot10(p, s) { return [-1 + 2 * s, (0.35 + 1.05 * p[1]) * 4 * s * (1 - s)]; }        // 道の上の点（横 −1〜1、高さ）。形は「大きさ」だけで決まる
function feel10(w, p) { return w[0] * (p[0] - 1) + w[1] * (p[1] - 0.5) + w[2] * (p[2] - 0.35); }
function survey10(seed) {                // 合成の評価者 24 人 × 20 の動き → 重みのあてはめ
  rngPush(1000 + seed); let ms = [], xs = [], ys = FEEL10.map(() => []); for (let i = 0; i < 20; i++) ms.push([0.6 + 1.1 * rnd(), rnd(), rnd()]); for (let r = 0; r < 24; r++) { let me = 0.4 * randn(); for (let m of ms) { xs.push([1, m[0] - 1, m[1] - 0.5, m[2] - 0.35]); FEEL10.forEach((f, k) => ys[k].push(clampv(feel10(f[1], m) + me + 0.5 * randn(), -4, 4))); } } rngPop(); return ys.map((y) => fitLsq(xs, y));
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm10 += dt; ph10 += dt; let T = total10(par10); if (ph10 > 2 * T + 1.6) { ph10 = 0; if (autoOn) { sel10 = (sel10 + 1) % 4; par10 = CHAR10[sel10].slice(1); T = total10(par10); } } let back = ph10 > T + 0.8, t = back ? ph10 - T - 0.8 : ph10, s = along10(par10, Math.min(t, T)); if (back) s = 1 - s;
  yukaBg(); hudTitle('動きの性格', '1〜4 性格　← → 速さ　↑↓ 大きさ　H ためらい　N 評価をやり直す　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 90, w = width * 0.58, h = height * 0.64, cx = x + w / 2, gy = y + h * 0.82, U = Math.min(w * 0.33, h * 0.37), hY = gy - h * 0.17, col = sel10 < 4 ? COL10[sel10] : KIGI, P = (q) => [cx + q[0] * U, hY - q[1] * U * 0.8];
  clipBox(x, y, w, h, 16, () => {
    gradBox(x, y, w, h * 0.8, [246, 234, 208], [234, 216, 180]); hills(x + w * 0.06, y + h * 0.08, w * 0.24, h * 0.3, 1); noFill(); stroke(...KIGI); strokeWeight(6); rect(x + w * 0.06, y + h * 0.08, w * 0.24, h * 0.3); gradBox(x, y + h * 0.78, w, h * 0.22, mixCol(TATAMI, [240, 236, 190], 0.4), TATAMI);
    for (let k of [-1, 1]) { noStroke(); fill(60, 50, 50, 40); ellipse(cx + k * U, gy + 14, 150, 18); fill(...mixCol(KIGI, INK, 0.12)); rect(cx + k * U - 62, hY + 24, 124, 14, 5); rect(cx + k * U - 50, hY + 36, 10, gy - hY - 26); rect(cx + k * U + 40, hY + 36, 10, gy - hY - 26); }
    let pts = []; for (let k = 0; k <= 60; k++) pts.push(P(spot10(par10, k / 60))); stroke(...col, 90); strokeWeight(2); polyline(pts); for (let k = 0; k * 0.09 <= T; k++) { let q = P(spot10(par10, along10(par10, k * 0.09))); noStroke(); fill(...col, 150); ellipse(q[0], q[1], 9, 9); }
    let q = P(spot10(par10, s)), nerv = par10[2] > 0 && t > (BASE10 / par10[0]) * 0.55 && t < (BASE10 / par10[0]) * 0.55 + 1.3 * par10[2] ? par10[2] : 0; q = [q[0] + nerv * 1.6 * Math.sin(tm10 * 40), q[1]]; arm10(cx, gy + 4, q[0], q[1] - 24, U, col, nerv); noStroke(); fill(...AIIRO); rect(q[0] - 15, q[1] - 6, 30, 30, 4, 4, 11, 11); fill(...mixCol(AIIRO, [255, 255, 255], 0.55)); rect(q[0] - 15, q[1] + 2, 30, 4);
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
  let by = y + h + 16, bw = (w - 36) / 4, bh = height - by - 44; CHAR10.forEach((c, i) => { let bx = x + i * (bw + 12), on = i === sel10; panelBox(bx, by, bw, bh, 10); if (on) { noFill(); stroke(...COL10[i]); strokeWeight(3); rect(bx, by, bw, bh, 10); } say((i + 1) + ' ' + c[0], bx + 12, by + 24, on ? COL10[i] : INK, 15); let p = c.slice(1), TT = total10(p), g = { x: bx + 12, y: by + 40, w: bw - 24, h: bh - 66, x0: 0, x1: 3.3, y0: -0.6, y1: 2.2 }; stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); let v = [], xs = []; for (let k = 0; k <= 90; k++) { let a = (3.3 * k) / 90; xs.push(a); v.push(a > TT ? 0 : (along10(p, a + 0.01) - along10(p, Math.max(0, a - 0.01))) / 0.02); } drawCurve(g, v, COL10[i], 2.5, xs); say('速さの変化　' + fmtN(TT, 1) + ' 秒', bx + 12, by + bh - 10, DIMC, 12); });
  // ---- 右：いまの動きと、印象
  let rx = x + w + 40, rw = width - rx - 36; panelBox(rx, y, rw, 148); [['速さ', par10[0] / 2, fmtN(par10[0], 1)], ['大きさ', par10[1], fmtN(par10[1], 1)], ['ためらい', par10[2], fmtN(par10[2], 1)]].forEach((q, i) => { let a = y + 34 + i * 30; say(q[0], rx + 18, a, INK, 15); hbar(rx + 100, a - 11, rw - 170, 12, q[1], col); say(q[2], rx + rw - 18, a, INK, 15, RIGHT); }); say('かかる時間 ' + fmtN(T, 1) + ' 秒' + (sel10 < 3 ? '　（1〜3 は同じ道）' : ''), rx + 18, y + 130, DIMC, 13);
  let fy = y + 172; say('印象（この教材で決めた模型）', rx, fy + 8, INK, 15); FEEL10.forEach((f, i) => { let v = feel10(f[1], par10), a = fy + 42 + i * 42, m = rx + 110 + (rw - 160) / 2, L = (clampv(v, -2, 2) / 2) * ((rw - 160) / 2); say(f[0], rx, a + 5, INK, 14); noStroke(); fill(...LINEC); rect(rx + 110, a - 6, rw - 160, 12, 6); fill(...(v > 0 ? KAKI : AIIRO)); rect(Math.min(m, m + L), a - 6, Math.max(2, Math.abs(L)), 12, 4); stroke(...INK); strokeWeight(1.5); line(m, a - 10, m, a + 10); say((v > 0 ? '+' : '') + fmtN(v, 1), rx + rw, a + 5, INK, 14, RIGHT); });
  let ty = fy + 184; say('合成の 24 人 × 20 の動きから、重みを取りもどす', rx, ty, INK, 14); say('植えた重み → 評価からの重み', rx, ty + 20, DIMC, 12); ['速さ', '大きさ', 'ためらい'].forEach((s, k) => say(s, rx + rw * (0.42 + 0.24 * k), ty + 44, DIMC, 13, CENTER)); FEEL10.forEach((f, i) => { let a = ty + 70 + i * 26; say(f[0], rx, a, INK, 13); f[1].forEach((v, k) => say(fmtN(v, 1) + ' → ' + fmtN(fit10[i].b[k + 1], 1), rx + rw * (0.42 + 0.24 * k), a, near(v, fit10[i].b[k + 1], 0.25) ? OKC : BADC, 13, CENTER)); }); if (ty + 186 < height - 30) sayBox('ロボットに気持ちがあるわけではない。見る人が、動きから性格を読みとってしまう。', rx, ty + 166, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function arm10(bx, by, tx, ty, U, col, nerv) {   // 2 つの関節の腕。先を (tx, ty) に置く角度を、余弦定理で決める
  let sy = by - U * 0.42, L = U * 0.95, dx = tx - bx, dy = ty - sy, d = Math.min(1.98 * L, Math.hypot(dx, dy)), a = Math.atan2(dy, dx), b = Math.acos(clampv(d / (2 * L), -1, 1)), sg = dx < 0 ? 1 : -1, ex = bx + L * Math.cos(a + sg * b), ey = sy + L * Math.sin(a + sg * b); if (Math.abs(dx) < U * 0.35) { let k = (dx / (U * 0.35) + 1) / 2, e1 = [bx + L * Math.cos(a + b), sy + L * Math.sin(a + b)], e2 = [bx + L * Math.cos(a - b), sy + L * Math.sin(a - b)]; k = smooth01(k); ex = e1[0] + (e2[0] - e1[0]) * k; ey = e1[1] + (e2[1] - e1[1]) * k; }
  noStroke(); fill(60, 50, 50, 46); ellipse(bx, by + 8, U * 0.8, 20); fill(...mixCol(col, [255, 250, 236], 0.35)); rect(bx - U * 0.25, by - U * 0.3, U * 0.5, U * 0.32, U * 0.1); rect(bx - U * 0.09, sy, U * 0.18, U * 0.2, 6); stroke(...mixCol(col, [255, 250, 236], 0.2)); strokeWeight(U * 0.13); line(bx, sy, ex, ey); strokeWeight(U * 0.1); line(ex, ey, tx, ty); noStroke(); fill(...mixCol(col, INK, 0.35)); ellipse(bx, sy, U * 0.17, U * 0.17); ellipse(ex, ey, U * 0.15, U * 0.15); fill(...mixCol(col, [255, 250, 236], 0.45)); ellipse(tx, ty - U * 0.04, U * 0.3, U * 0.24); let e = nerv ? 0.6 : 1; fill(...INK); ellipse(tx - U * 0.06, ty - U * 0.05, U * 0.042, U * 0.055 * e); ellipse(tx + U * 0.06, ty - U * 0.05, U * 0.042, U * 0.055 * e); stroke(...mixCol(col, INK, 0.35)); strokeWeight(4); line(tx - 18, ty + U * 0.07, tx - 18, ty + 34); line(tx + 18, ty + U * 0.07, tx + 18, ty + 34);
}
function mousePressed() { let i = Math.floor((mouseX - 40) / ((width * 0.58 + 12) / 4)); if (mouseY > 106 + height * 0.64 && i >= 0 && i < 4) { sel10 = i; par10 = CHAR10[i].slice(1); ph10 = 0; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('robot_character', restart10)) return false; let p = par10.slice();
  if (key >= '1' && key <= '4') { sel10 = +key - 1; par10 = CHAR10[sel10].slice(1); } else if (key === 'n' || key === 'N') { seed10++; fit10 = survey10(seed10); autoOn = false; return false; } else if (key === LEFT_ARROW) p[0] = Math.max(0.5, p[0] - 0.1); else if (key === RIGHT_ARROW) p[0] = Math.min(2, p[0] + 0.1); else if (key === UP_ARROW) p[1] = Math.min(1, p[1] + 0.1); else if (key === DOWN_ARROW) p[1] = Math.max(0, p[1] - 0.1); else if (key === 'h' || key === 'H') p[2] = p[2] >= 1 ? 0 : p[2] + 0.5; else return false;
  if (!(key >= '1' && key <= '4')) { par10 = p.map((v) => Math.round(v * 10) / 10); sel10 = 4; } ph10 = 0; autoOn = false; return false;
}

// やってみよう
// 1. 1 と 2 は同じ道。点の間隔（0.09 秒ごと）をくらべて、印象のちがいをことばにしよう
// 2. H でためらいを入れると、何を考えているように見える？ 本当は、何も考えていない
// 3. ★ CHAR10 に「ねむい」性格を足すなら、3 つの数はいくつ？ となりの人に、性格を当ててもらおう
// 4. 病院で薬を運ぶロボットと、店で客を迎えるロボット。同じ性格でよいだろうか

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ps = CHAR10.map((c) => c.slice(1)); check('4 つの性格とも、はじめとおわりの場所は同じ', ps.every((p) => { let a = spot10(p, along10(p, 0)), b = spot10(p, along10(p, total10(p))); return near(a[0], -1) && near(a[1], 0) && near(b[0], 1, 1e-9) && near(b[1], 0, 1e-9); }));
  let d = (a, b) => { let m = 0; for (let k = 0; k <= 50; k++) { let u = spot10(a, k / 50), v = spot10(b, k / 50); m = Math.max(m, Math.hypot(u[0] - v[0], u[1] - v[1])); } return m; }; check('1〜3 は通る道がまったく同じ。4 は道の高さがちがう', d(ps[0], ps[1]) === 0 && d(ps[0], ps[2]) === 0 && d(ps[0], ps[3]) > 0.5);
  let ts = ps.map(total10); check('同じ道でも、かかる時間はちがう（いちばん短いものの 2 倍以上）', ts[1] > 2 * ts[0] && ts[2] > 2 * ts[0]);
  let bk = ps.map((p) => { let m = 0, last = 0, T = total10(p); for (let k = 0; k <= 600; k++) { let s = along10(p, (T * k) / 600); m = Math.max(m, last - s); last = s; if (!(s >= -1e-9 && s <= 1 + 1e-9)) m = 9; } return m; }); check('後もどりするのは、ためらいのある 3 だけ', bk[2] > 1e-4 && bk[2] < 1 && [0, 1, 3].every((i) => bk[i] < 1e-12));
  let jump = ps.every((p) => { let T = total10(p), ok = true; for (let k = 0; k < 2000; k++) if (Math.abs(along10(p, (T * (k + 1)) / 2000) - along10(p, (T * k) / 2000)) > 0.004) ok = false; return ok; }); check('動きに飛びはない（つなぎ目でも連続）', jump); let ok = [1, 2, 3, 4, 5, 6].every((s) => survey10(s).every((f, i) => FEEL10[i][1].every((v, k) => near(v, f.b[k + 1], 0.25)))); check('合成の評価から、植えつけた 9 つの重みを取りもどす（6 回とも ±0.25）', ok); reportSelfTest();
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
