// ============================================
// 01 のぞき窓 ─ 見る人の目の位置に合わせて絵を描き直すと、平らな画面が「窓」になる。頭を動かすと、奥のものと手前のものがずれて、奥行きが出る。
// 計算は 1 つだけ：目と物を結ぶ線が、画面の板をよぎる所に描く（軸のずれた透視投影）。画面の板の上にある点は、目が動いても動かない。
// T で追いかけを切ると、ふつうの絵にもどる。正しく見えるのは追いかけている 1 人だけで、となりの人にはゆがんで見える。
// 目の位置は自動かマウス。カメラは使わない。
// マウス 目の位置　↑↓ 目と画面の距離　T 追いかけ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const SW01 = 0.9, SH01 = 0.6, ROOM01 = 0.9;   // 画面の幅と高さ、窓のむこうの部屋の奥行き [m]（単位はすべて m。画面の板が z = 0、奥が z < 0）
const THINGS01 = [[-0.3, -0.3, -0.75, 0.42, 0], [0.32, -0.3, -0.6, 0.4, 2], [-0.02, -0.3, -0.4, 0.3, 1], [-0.27, -0.3, -0.14, 0.24, 2], [0.29, -0.3, -0.08, 0.2, 0]];   // ★ 鉢植え [x, 足もとの y, z, 高さ, 種類]
let eye01 = [0, 0, 0.8], track01 = true, dist01 = 0.8, tm01 = 0, clock01 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { eye01 = [0, 0, 0.8]; track01 = true; dist01 = 0.8; tm01 = 0; clock01 = 0; }
function project01(p, e) { let t = e[2] / (e[2] - p[2]); return [e[0] + (p[0] - e[0]) * t, e[1] + (p[1] - e[1]) * t, t]; }   // 目 e と点 p を結ぶ線が z = 0 をよぎる所と、縮み具合 t
function frustum01(e, n) { let k = n / e[2]; return { l: (-SW01 / 2 - e[0]) * k, r: (SW01 / 2 - e[0]) * k, b: (-SH01 / 2 - e[1]) * k, t: (SH01 / 2 - e[1]) * k, n }; }   // 同じことを、3D の描画で使う「見える四角すい」で書いたもの
function viaFrustum01(p, e) { let f = frustum01(e, 0.1), q = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], X = (2 * f.n * q[0]) / (f.r - f.l) + ((f.r + f.l) / (f.r - f.l)) * q[2], Y = (2 * f.n * q[1]) / (f.t - f.b) + ((f.t + f.b) / (f.t - f.b)) * q[2]; return [((X / -q[2]) * SW01) / 2, ((Y / -q[2]) * SH01) / 2]; }
function seenError01(p, drawnFor, real) { let a = project01(p, drawnFor), b = project01(p, real); return Math.hypot(a[0] - b[0], a[1] - b[1]); }   // drawnFor の目のために描いた絵を、real の目から見たときのずれ [m]

function draw() {
  let dt = frameDt(); tm01 += dt; let sc = Math.min((width * 0.6) / SW01, (height - 210) / SH01), w = SW01 * sc, h = SH01 * sc, x = 40, y = 96;
  if (autoOn) { clock01 += dt; eye01 = [0.3 * Math.sin(clock01 * 0.7), 0.05 + 0.1 * Math.sin(clock01 * 0.43 + 1), dist01]; track01 = clock01 % 26 < 19; } else eye01 = [clampv((mouseX - x - w / 2) / sc, -0.5, 0.5), clampv(-(mouseY - y - h / 2) / sc, -0.32, 0.36), dist01];
  let e = track01 ? eye01 : [0, 0, dist01], P = (p) => { let q = project01(p, e); return [x + w / 2 + q[0] * sc, y + h / 2 - q[1] * sc, q[2]]; };
  houseBg(); hudTitle('のぞき窓', 'マウス 目の位置　↑↓ 目と画面の距離　T 追いかけ　A 自動　R はじめから　S 画像を保存');
  clipBox(x, y, w, h, 6, () => window01(P, x, y, w, h)); noFill(); stroke(116, 84, 78); strokeWeight(12); rect(x - 4, y - 4, w + 8, h + 8, 8); stroke(...GLASS, 120); strokeWeight(1.5); rect(x, y, w, h, 4);
  let cx = x + 14, cy = y + h + 42; noStroke(); fill(...(track01 ? MOSS : BADC)); circle(cx, cy - 5, 14); say(track01 ? '目を追いかけて描いている：平らな画面が、窓になる' : '追いかけていない：目が動いても絵は同じ。平らな絵に見える', cx + 18, cy, INK, 16);
  say('白い星 = 画面の板の上の点。目がどこにあっても、動かない', cx + 18, cy + 27, DIMC, 14);
  // ---- 右上：上から見た図
  let rx = x + w + 44, rw = width - rx - 34, g = { x: rx, y: 118, w: rw, h: Math.min(height * 0.46, rw * 1.12) }, k = Math.min(rw / 1.36, g.h / 2.1), ox = rx + rw / 2, oy = g.y + ROOM01 * k + 20, Q = (a, z) => [ox + a * k, oy + z * k]; say('上から見た図', rx, 108, INK, 15); panelBox(g.x, g.y, g.w, g.h);
  clipBox(g.x, g.y, g.w, g.h, 12, () => {
    let E = Q(eye01[0], eye01[2]), L = Q(-SW01 / 2, 0), R = Q(SW01 / 2, 0), far = (s) => { let u = (eye01[2] + ROOM01) / eye01[2]; return Q(eye01[0] + (s * SW01 / 2 - eye01[0]) * u, -ROOM01); }; noStroke(); fill(...MOSS, 40); poly([Q(-SW01 / 2, -ROOM01), Q(SW01 / 2, -ROOM01), R, L]); fill(...GLASS, 60); poly([E, far(-1), far(1)]);
    for (let t of THINGS01) { let q = Q(t[0], t[2]), s = project01([t[0], 0, t[2]], eye01), m = Q(s[0], 0); stroke(...TERRA, 170); strokeWeight(1.2); line(E[0], E[1], q[0], q[1]); noStroke(); fill(...MOSS); circle(q[0], q[1], 15); fill(...INK); circle(m[0], m[1], 5); } stroke(...INK); strokeWeight(4); line(L[0], L[1], R[0], R[1]); topWalker(E[0], E[1], -Math.PI / 2, 30, GLASS); let n = Q(0.28, 0.95); topWalker(n[0], n[1], -Math.PI / 2, 30, DUSK); say('となりの人', n[0], n[1] - 24, DIMC, 12, CENTER);
  }); say('画面', Q(-SW01 / 2, 0)[0] - 6, oy + 18, INK, 12);
  // ---- 右下：ずれの大きさ
  let yy = g.y + g.h + 32, nb = [0.28, 0.05, 0.95]; say('目が 10 cm 右へ動くと、絵は何 cm 動く？', rx, yy, INK, 15); [[-0.75, '奥の鉢（−75 cm）'], [-0.14, '手前の鉢（−14 cm）'], [0, '画面の板の上']].forEach((q, i) => { let a = project01([0, 0, q[0]], [0.1, 0, dist01])[0]; say(q[1], rx, yy + 25 + i * 32, DIMC, 13); say('右へ ' + fmtN(a * 100, 1) + ' cm', rx + rw, yy + 25 + i * 32, INK, 13, RIGHT); hbar(rx, yy + 31 + i * 32, rw, 6, a / 0.1, TERRA); });
  let er = meanOf(THINGS01.map((t) => seenError01([t[0], 0, t[2]], e, nb))), me = meanOf(THINGS01.map((t) => seenError01([t[0], 0, t[2]], e, eye01))); say('絵のずれ（鉢の平均）', rx, yy + 128, INK, 15); say('追いかけている人 ' + fmtN(me * 100, 1) + ' cm　となりの人 ' + fmtN(er * 100, 1) + ' cm', rx, yy + 150, DUSK, 14); autoBadge(); drawSelfTest();
}
function window01(P, x, y, w, h) {       // 窓のむこうの小さな温室
  let a = SW01 / 2, b = SH01 / 2, D = -ROOM01, q = (pts, col) => { noStroke(); fill(...col); poly(pts.map(P)); }; gradBox(x, y, w, h, [104, 82, 138], [246, 172, 120]);
  let F = [P([-a, -b, D]), P([a, b, D])], fw = F[1][0] - F[0][0], fh = F[0][1] - F[1][1]; clipBox(F[0][0], F[1][1], fw, fh, 0, () => { let far = P([0.1, 0.02, -3]); softDot(far[0], far[1], h * 0.42, [255, 224, 160], 0.9); noStroke(); for (let k = 0; k < 2; k++) { fill(...[[134, 104, 130], [84, 92, 88]][k]); beginShape(); vertex(F[0][0] - 9, F[0][1] + 9); for (let i = 0; i <= 24; i++) { let u = i / 24, p = P([(u - 0.5) * 5, -0.35 + 0.18 * Math.sin(i * (1.3 + k)) - 0.16 * k + 0.2, -3 + k]); vertex(p[0], p[1]); } vertex(F[1][0] + 9, F[0][1] + 9); endShape(CLOSE); } });
  q([[-a, -b, 0], [a, -b, 0], [a, -b, D], [-a, -b, D]], [140, 92, 80]); q([[-a, b, 0], [a, b, 0], [a, b, D], [-a, b, D]], [88, 70, 104]); q([[-a, -b, 0], [-a, b, 0], [-a, b, D], [-a, -b, D]], [104, 82, 112]); q([[a, -b, 0], [a, b, 0], [a, b, D], [a, -b, D]], [122, 88, 104]);
  let ln = (p0, p1) => { let u = P(p0), v = P(p1); line(u[0], u[1], v[0], v[1]); }; stroke(58, 42, 62, 170); strokeWeight(1.5); for (let i = 0; i <= 6; i++) { let z = (D * i) / 6, s = -a + (2 * a * i) / 6; ln([-a, -b, z], [a, -b, z]); ln([s, -b, 0], [s, -b, D]); stroke(240, 200, 150, 110); ln([-a, -b, z], [-a, b, z]); ln([a, -b, z], [a, b, z]); ln([-a, b, z], [a, b, z]); stroke(58, 42, 62, 170); } stroke(66, 54, 74); strokeWeight(4); for (let i = 0; i <= 4; i++) { let s = -a + (2 * a * i) / 4; ln([s, -b, D], [s, b, D]); } ln([-a, 0.06, D], [a, 0.06, D]);
  for (let t of THINGS01) { let p = P([t[0], t[1], t[2]]); potPlant(p[0], p[1], (t[3] * h * p[2]) / SH01, t[4], 0.03 * Math.sin(tm01 + t[0] * 9)); }
  noStroke(); fill(255); for (let s of [[-0.36, 0.22], [0.36, 0.22], [0, 0.25]]) { let p = P([s[0], s[1], 0]); beginShape(); for (let i = 0; i < 10; i++) { let r = i % 2 ? 4 : 10, an = (i * Math.PI) / 5 - Math.PI / 2; vertex(p[0] + r * Math.cos(an), p[1] + r * Math.sin(an)); } endShape(CLOSE); }
  let f = [0.12 * Math.sin(tm01 * 0.5), 0.02 + 0.05 * Math.sin(tm01 * 0.9), 0.22], p = P(f), s = (h * 0.075 * p[2]), fl = 0.4 + 0.6 * Math.abs(Math.sin(tm01 * 5)); softDot(p[0], p[1], s * 1.8, GLASS, 0.5); noStroke(); fill(...GLASS); for (let d of [-1, 1]) { ellipse(p[0] + d * s * 0.45 * fl, p[1] - s * 0.2, s * 0.85 * fl, s * 0.9); ellipse(p[0] + d * s * 0.36 * fl, p[1] + s * 0.4, s * 0.6 * fl, s * 0.6); } stroke(...NIGHT); strokeWeight(3); line(p[0], p[1] - s * 0.4, p[0], p[1] + s * 0.5);   // 画面より手前（z = 0.22）にいる蝶
}
function mouseMoved() { if (frameCount > 5) { autoOn = false; } }
function mouseDragged() { autoOn = false; return false; }
function mousePressed() { autoOn = false; return false; }
function keyPressed() {
  if (commonKey('head_tracking', restart01)) return false;
  if (key === UP_ARROW) dist01 = Math.min(1.1, dist01 + 0.05); else if (key === DOWN_ARROW) dist01 = Math.max(0.5, dist01 - 0.05); else if (key === 't' || key === 'T') track01 = !track01; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. マウスを左右に動かそう。奥の鉢と手前の鉢、大きくずれるのはどちら？ 画面より手前の蝶は、どちらへ動く？
// 2. T で追いかけを切ろう。同じ絵なのに、奥行きの感じはどう変わる？
// 3. ↑↓ で画面に近づこう。見える四角すいは広くなる？ せまくなる？
// 4. ★ THINGS01 に鉢を足そう。z を正の数（0.2 など）にすると、どう見える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(115); let es = [], ps = []; for (let i = 0; i < 40; i++) { es.push([rndRange(-0.5, 0.5), rndRange(-0.3, 0.3), rndRange(0.5, 1.2)]); ps.push([rndRange(-0.4, 0.4), rndRange(-0.3, 0.3), rndRange(-0.9, 0.3)]); } rngPop();
  check('画面の板の上の点は、目がどこにあっても動かない', es.every((e, i) => { let q = project01([ps[i][0], ps[i][1], 0], e); return near(q[0], ps[i][0], 1e-12) && near(q[1], ps[i][1], 1e-12); }));
  check('描く所は、目と物を結ぶ直線と画面の板の交点（3 点が一直線）', es.every((e, i) => { let p = ps[i], q = project01(p, e), u = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], v = [q[0] - e[0], q[1] - e[1], -e[2]]; return near(u[1] * v[2] - u[2] * v[1], 0, 1e-9) && near(u[2] * v[0] - u[0] * v[2], 0, 1e-9); }));
  check('見える四角すいで計算しても、同じ所になる', es.every((e, i) => { let a = project01(ps[i], e), b = viaFrustum01(ps[i], e); return near(a[0], b[0], 1e-9) && near(a[1], b[1], 1e-9); }));
  let f0 = frustum01([0, 0, 0.8], 0.1), f1 = frustum01([0.2, 0, 0.8], 0.1); check('目が正面なら四角すいは左右対称。右へ寄ると、左へ広がる', near(f0.l, -f0.r) && near(f0.b, -f0.t) && Math.abs(f1.l) > Math.abs(f1.r) && near(f1.r - f1.l, f0.r - f0.l));
  let mv = (z) => project01([0, 0, z], [0.1, 0, 0.8])[0]; check('目が右へ動くと、奥のものほど大きく右へ、画面より手前のものは左へずれて描かれる', mv(-0.8) > mv(-0.2) && mv(-0.2) > 0 && mv(0) === 0 && mv(0.2) < 0 && near(mv(-0.8), 0.05, 1e-12));
  check('追いかけている人の絵のずれは 0。となりの人には、画面の外の点だけがずれる', es.every((e, i) => seenError01(ps[i], e, e) === 0) && seenError01([0.1, 0, -0.7], es[0], es[1]) > 1e-3 && near(seenError01([0.1, 0, 0], es[0], es[1]), 0, 1e-12)); reportSelfTest();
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
