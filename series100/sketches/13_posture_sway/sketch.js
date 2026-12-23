// ============================================
// 13 立っているときのゆれ ─ まっすぐ立っているつもりでも、体はいつも数ミリゆれている。体を、足首で支える「倒立振子」とみなす。
// 式：J·θ'' = m·g·h·θ − Tq、足首のトルク Tq = Ka·θ（筋と腱の硬さ）+ b·θ' + Kp·(θ(t − D) + 雑音) + Kd·θ'(t − D)。D = 神経の遅れ
// 足圧中心 COP = Tq/(m·g)（足のうらの、力の中心）。重心 COM = h·θ。COP は COM を追いかけ、行きすぎて押しもどすので、COM より大きく動く。
// 「目を閉じる」＝ 感覚の雑音を 2 倍にする模型。前後と左右を別々の振子として解く（RK4、dt = 5 ms、30 秒ぶん）
// 立つ・歩くロボットのつり合い（ZMP）はシリーズ 78。ここは人のゆれの「はかり方」の話
// E 目を開く／閉じる　← → 雑音の大きさ　↑ ↓ 神経の遅れ D　N 種を変える　スペース 止める／動かす　S 画像を保存
// ============================================

const MB13 = 70, HB13 = 0.95, JB13 = 1.05 * MB13 * HB13 * HB13, MGH13 = MB13 * 9.81 * HB13;   // ★ 体重 [kg]、重心の高さ [m]、慣性モーメント [kg·m²]、m·g·h [N·m/rad]
const KA13 = 0.6 * MGH13, BA13 = 10, KP13 = 0.8 * MGH13, KD13 = 250;   // ★ 足首の硬さ（m·g·h より小さい = それだけでは倒れる）、ねばり、遅れのある制御のゲイン
const NTAU13 = 1.0, DT13 = 0.005, DUR13 = 30, WARM13 = 10;             // 雑音のゆっくりさ [s]、きざみ [s]、記録 [s]、捨てる始め [s]
const CLOSED13 = 2;                      // ★ 目を閉じたときの雑音の倍率（模型の約束）
let noise13 = 0.003, delay13 = 0.10, closed13 = false, seed13 = 3, recs13 = null, tNow13 = 6, paused13 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function swayAxis(sig, D, seed) {        // 1 方向のゆれ → { com, cop }（mm、5 ms ごと）と、倒れた時刻
  let Dn = Math.round(D / DT13), y = [0, 0], buf = [], nz = 0, al = Math.exp(-DT13 / NTAU13), com = [], cop = [], fell = null, nW = Math.round(WARM13 / DT13), n = nW + Math.round(DUR13 / DT13);
  rngPush(seed); for (let i = 0; i <= Dn; i++) buf.push([0, 0]);
  for (let k = 0; k < n; k++) {
    buf.push(y); let i = buf.length - 1 - Dn, p = buf[i], q = buf[i + 1] || y; nz = nz * al + sig * Math.sqrt(1 - al * al) * randn();
    let f = (t, s) => { let u = t / DT13, tq = KA13 * s[0] + BA13 * s[1] + KP13 * (p[0] + (q[0] - p[0]) * u + nz) + KD13 * (p[1] + (q[1] - p[1]) * u); return [s[1], (MGH13 * s[0] - tq) / JB13]; };
    if (k >= nW) { com.push(HB13 * y[0] * 1000); cop.push((HB13 * y[0] - JB13 * f(0, y)[1] / (MB13 * 9.81)) * 1000); }   // COP = Tq/(m·g)
    y = rk4Step(f, 0, y, DT13); if (Math.abs(y[0]) > 0.12) { fell = k * DT13; break; }
  }
  rngPop(); return { com, cop, fell };
}
function trial13(sig, D, seed) { let a = swayAxis(sig, D, seed * 10 + 1), b = swayAxis(sig * 0.6, D, seed * 10 + 2); return { ap: a, ml: b, fell: a.fell !== null || b.fell !== null }; }   // 前後（ap）と左右（ml、雑音は 0.6 倍）
function swayStats(x, y) {               // 95 % の点が入る楕円（正規分布とみなす）の面積 [mm²]、道のり [mm/s]、楕円の軸
  let mx = meanOf(x), my = meanOf(y), a = 0, b = 0, c = 0, len = 0, n = x.length; if (n < 3) return null;
  for (let i = 0; i < n; i++) { a += (x[i] - mx) ** 2 / n; b += (y[i] - my) ** 2 / n; c += (x[i] - mx) * (y[i] - my) / n; if (i) len += Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]); }
  let tr = (a + b) / 2, de = Math.sqrt(Math.max(0, (a - b) ** 2 / 4 + c * c)), k = 5.991; return { mx, my, area: Math.PI * k * Math.sqrt(Math.max(0, a * b - c * c)), len: len / (n * DT13), r1: Math.sqrt(k * (tr + de)), r2: Math.sqrt(k * Math.max(0, tr - de)), ang: 0.5 * Math.atan2(2 * c, a - b), sx: Math.sqrt(a), sy: Math.sqrt(b) };
}
function rebuild13() {
  recs13 = [1, CLOSED13].map((m) => { let r = trial13(noise13 * m, delay13, seed13); r.st = r.fell ? null : swayStats(r.ml.cop, r.ap.cop); r.sm = r.fell ? null : swayStats(r.ml.com, r.ap.com); return r; });
}

function draw() {
  boardBg();
  if (!paused13) { tNow13 += Math.min(deltaTime, 50) / 1000 * 2; if (tNow13 > DUR13) tNow13 = 0.5; }
  let r = recs13[closed13 ? 1 : 0], n = Math.min(r.ap.cop.length, r.ml.cop.length), i = Math.min(n - 1, Math.floor(tNow13 / DT13));
  hudTitle('立っているときのゆれ：重心（COM）を、足圧中心（COP）が追いかけて押しもどす', 'E ' + (closed13 ? '目を閉じる（雑音 ' + CLOSED13 + ' 倍の模型）' : '目を開く') + '　← → 感覚の雑音 ' + fmtN(noise13 * 1000, 1) + ' mrad　↑↓ 神経の遅れ D = ' + fmtN(delay13 * 1000, 0) + ' ms　N 種 ' + seed13 + '　スペース 止める／動かす　S 保存　（2 倍速）');
  if (n < 3) { note('この遅れと雑音では、記録を始める前に倒れた。↓ で遅れを短くする', 80, 200, REDC, 18); drawBody13(0.35, 0); toyNote(); drawSelfTest(); return; }
  drawBody13(r.ap.com[i] / 1000 / HB13, r.ap.cop[i]);
  // ---- まん中：足のうらの上の軌跡
  let all = recs13.filter((q) => !q.fell).map((q) => q.st.r1), rg = Math.max(12, Math.ceil(Math.max(12, ...all) * 1.25 / 5) * 5), g = { x: 440, y: 150, w: 380, h: 380, x0: -rg, x1: rg, y0: -rg, y1: rg }, tk = [-rg, 0, rg];
  plotAxes(g, '左右 [mm]', '足のうらの面の動き：上 = 前 [mm]（オレンジ = COP、空色 = COM）', tk, tk); let k0 = Math.max(0, i - 3000), tr = (q, c, w) => { let p = []; for (let k = k0; k <= i; k += 4) p.push([gX(g, q.ml[k]), gY(g, q.ap[k])]); stroke(...c); strokeWeight(w); polyline(p); };
  tr({ ml: r.ml.cop, ap: r.ap.cop }, [ORGC[0], ORGC[1], ORGC[2], 200], 1.3); tr({ ml: r.ml.com, ap: r.ap.com }, SKYC, 2);
  if (r.st) { push(); translate(gX(g, r.st.mx), gY(g, r.st.my)); rotate(-r.st.ang); noFill(); stroke(...YELC); strokeWeight(2); ellipse(0, 0, 2 * r.st.r1 / (2 * rg) * g.w, 2 * r.st.r2 / (2 * rg) * g.h); pop(); }
  noStroke(); fill(...ORGC); circle(gX(g, r.ml.cop[i]), gY(g, r.ap.cop[i]), 11); fill(...SKYC); circle(gX(g, r.ml.com[i]), gY(g, r.ap.com[i]), 11);
  // ---- 右：前後の時間変化と数値
  let g2 = { x: 900, y: 150, w: 330, h: 190, x0: tNow13 - 10, x1: tNow13, y0: -rg, y1: rg }, xt = []; for (let v = Math.ceil((tNow13 - 10) / 2) * 2; v <= tNow13; v += 2) if (v >= 0) xt.push(v);
  plotAxes(g2, '時間 [s]', '前後のゆれ [mm]', xt, tk); let pa = [], pb = []; for (let k = Math.max(0, i - 2000); k <= i; k += 6) { pa.push([gX(g2, k * DT13), gY(g2, r.ap.cop[k])]); pb.push([gX(g2, k * DT13), gY(g2, r.ap.com[k])]); } stroke(...ORGC); strokeWeight(1.5); polyline(pa); stroke(...SKYC); strokeWeight(2.5); polyline(pb);
  let x = 900, row = (y, nm, f, c) => { note(nm, x, y, DIMC, 13); recs13.forEach((q, k) => note(q.fell ? '倒れた' : f(q), x + 150 + k * 95, y, k === (closed13 ? 1 : 0) ? c : DIMC, 15)); };
  note('目を開く', x + 150, 412, closed13 ? DIMC : YELC, 13); note('閉じる（模型）', x + 245, 412, closed13 ? YELC : DIMC, 13);
  row(438, 'COP の面積 [mm²]', (q) => fmtN(q.st.area, 0), ORGC); row(464, 'COP の道のり [mm/s]', (q) => fmtN(q.st.len, 0), ORGC); row(490, '前後のゆれ COP [mm]', (q) => fmtN(q.st.sy, 1), ORGC); row(516, '前後のゆれ COM [mm]', (q) => fmtN(q.sm.sy, 1), SKYC);
  note('面積 = 95 % の点が入る楕円（黄色）。ゆれ = 標準偏差', x, 544, DIMC, 12);
  note('COP はいつも COM より大きく動く：COM を中へ押しもどすには、COP が COM の外側まで行く必要がある', 440, 610, INK, 14);
  note('COP − COM は重心の加速度に比例する：COP = COM − (J/(m·g·h)) × 重心の加速度', 440, 636, DIMC, 13);
  note('足首の硬さは m·g·h の 60 %。それだけでは倒れるので、遅れのある制御が毎瞬ささえている（シリーズ 20 の倒立振子）', 440, 660, DIMC, 13);
  if (r.fell) note('倒れた！ 遅れが長すぎて、制御がまにあわない', 440, 690, REDC, 16);
  toyNote(); drawSelfTest();
}
function drawBody13(th, cop) {           // 横から見た体。傾きは 15 倍に大げさに
  let bx = 210, by = 640, a = clampv(th * 15, -0.6, 0.6), P = (r, d) => [bx + r * Math.sin(a) + d * Math.cos(a), by - r * Math.cos(a) + d * Math.sin(a)], h = P(400, 0), c = P(250, 0), t = P(340, 0);
  stroke(...DIMC); strokeWeight(3); line(70, by + 12, 370, by + 12); stroke(...INK); strokeWeight(12); line(bx - 22, by + 4, bx + 70, by + 4); strokeWeight(24); line(bx, by, t[0], t[1]); noStroke(); fill(...INK); circle(h[0], h[1], 62);
  fill(...SKYC); circle(c[0], c[1], 20); note('重心 COM', c[0] + 22, c[1] + 5, SKYC, 14); fill(...ORGC); circle(bx + 20 + clampv(cop * 2.2, -44, 48), by + 12, 15);
  stroke(...ORGC); strokeWeight(4); let q = bx + 20 + clampv(cop * 2.2, -44, 48); arrowLine(q, by + 12, q, by - 60, 11); note('COP（床が押す点）', 230, by + 40, ORGC, 14); note('傾きは 15 倍に大げさに描いている', 70, 150, DIMC, 12); note(closed13 ? '目を閉じている（模型）' : '目を開いている', 70, 174, YELC, 15);
  stroke(...INK); strokeWeight(3); if (closed13) line(h[0] + 10, h[1] - 3, h[0] + 24, h[1] - 3); else { noStroke(); fill(...BGC); circle(h[0] + 16, h[1] - 4, 9); }
}

function keyPressed() {
  let old = [noise13, delay13, seed13].join();
  if (key === 'e' || key === 'E') closed13 = !closed13;
  if (key === RIGHT_ARROW) noise13 = Math.min(0.008, +(noise13 + 0.001).toFixed(3));
  if (key === LEFT_ARROW) noise13 = Math.max(0.001, +(noise13 - 0.001).toFixed(3));
  if (key === UP_ARROW) delay13 = Math.min(0.40, +(delay13 + 0.02).toFixed(2));
  if (key === DOWN_ARROW) delay13 = Math.max(0.02, +(delay13 - 0.02).toFixed(2));
  if (key === 'n' || key === 'N') seed13 = seed13 % 9 + 1;
  if (old !== [noise13, delay13, seed13].join()) rebuild13();
  if (key === ' ') paused13 = !paused13;
  if (key === 's' || key === 'S') saveCanvas('posture_sway', 'png');
  return false;
}

// やってみよう
// 1. E で目を閉じると（雑音 2 倍）、ゆれは何倍？ 面積は何倍？（この模型は足し算の式なので、きれいな倍数になる）
// 2. ↑ で遅れを長くしていこう。ゆれはどう変わる？ 何 ms で倒れる？（10 の反射とくらべよう）
// 3. オレンジ（COP）と空色（COM）が離れているとき、体はどちらへ加速している？
// 4. ★ KP13 を 0.3 * MGH13 にすると、KA13 と足しても m·g·h より小さい。立っていられる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = swayAxis(0.003, 0.1, 31), b = swayAxis(0.006, 0.1, 31), sd = (v) => { let m = meanOf(v); return Math.sqrt(meanOf(v.map((q) => (q - m) ** 2))); }, rg = (v) => Math.max(...v) - Math.min(...v);
  check('はじめの設定では 40 秒間倒れず、ゆれは数 mm（COM ' + fmtN(sd(a.com), 1) + ' mm）', a.fell === null && a.com.length === 6000 && rg(a.com) < 60 && sd(a.com) > 0.5);
  check('COP のゆれは COM より大きい（標準偏差 ' + fmtN(sd(a.cop), 1) + ' > ' + fmtN(sd(a.com), 1) + ' mm、範囲 ' + fmtN(rg(a.cop), 0) + ' > ' + fmtN(rg(a.com), 0) + ' mm）', sd(a.cop) > 1.05 * sd(a.com) && rg(a.cop) > rg(a.com));
  let w = 0; for (let k = 0; k < 6000; k += 13) w = Math.max(w, Math.abs(b.com[k] - 2 * a.com[k])); check('同じ種で雑音を 2 倍にすると、ゆれはちょうど 2 倍（足し算の式だから。差 1e-9 mm 以内）', w < 1e-9);
  let e = 0, c = 0; for (let k = 1; k < 5999; k++) { let ac = (a.com[k + 1] - 2 * a.com[k] + a.com[k - 1]) / (DT13 * DT13), d = a.cop[k] - a.com[k] + JB13 / (MGH13) * ac; e += d * d; c += (a.cop[k] - a.com[k]) ** 2; } check('COP − COM = −(J/(m·g·h)) × 重心の加速度（数値微分と、10 % 以内）', Math.sqrt(e / c) < 0.1);
  let z = swayAxis(0.003, 0.1, 32), s = swayStats(z.cop, a.cop), s2 = swayStats(z.cop.map((v) => 2 * v), a.cop.map((v) => 2 * v)); check('大きさを 2 倍にすると、面積は 4 倍、道のりは 2 倍（はじめの面積 ' + fmtN(s.area, 0) + ' mm²）', s.area > 10 && near(s2.len / s.len, 2, 1e-9) && near(s2.area / s.area, 4, 1e-9));
  let q = []; for (let k = 0; k < 400; k++) q.push(k * 2 * Math.PI / 400); let el = swayStats(q.map((t) => 3 * Math.cos(t)), q.map((t) => 5 * Math.sin(t))); check('楕円の面積：半径 3 と 5 の輪 → π·5.991·(3·5/2)', near(el.area, Math.PI * 5.991 * 7.5, 1e-6));
  check('遅れが 0.4 秒だと、制御がまにあわずに倒れる', swayAxis(0.003, 0.40, 31).fell !== null);
  reportSelfTest();
}

// ==================================================
// ここから下は「筋肉と運動の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館と黒板：深い緑がかった石板の地、チョークの白、あたたかいオレンジ = 筋・力、空色 = 電気・はかった値）
const BGC = [20, 34, 32];                // 背景（黒板）
const INK = [240, 240, 230];             // 文字（チョークの白）
const ORGC = [255, 164, 84], SKYC = [122, 204, 246], GRNC = [150, 226, 150], REDC = [255, 116, 104], YELC = [250, 222, 120], VIOC = [200, 176, 250];
const OKC = [150, 226, 150], BADC = [255, 116, 104];
const DIMC = [156, 176, 168], PANEL = [27, 45, 42], LINEC = [72, 98, 92], FAINT = [42, 64, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function boardBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 古典的な 4 次のルンゲ–クッタ法（きざみ dt は固定）。f(t, y) は y と同じ長さの配列を返す
function rk4Step(f, t, y, dt) {
  let n = y.length, k1 = f(t, y), y2 = new Array(n), y3 = new Array(n), y4 = new Array(n), out = new Array(n);
  for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * dt * k1[i];
  let k2 = f(t + 0.5 * dt, y2);
  for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * dt * k2[i];
  let k3 = f(t + 0.5 * dt, y3);
  for (let i = 0; i < n; i++) y4[i] = y[i] + dt * k3[i];
  let k4 = f(t + dt, y4);
  for (let i = 0; i < n; i++) out[i] = y[i] + dt * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6;
  return out;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
