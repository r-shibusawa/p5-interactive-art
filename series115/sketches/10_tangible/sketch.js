// ============================================
// 10 手で持てる情報 ─ 机の上の 3 つの駒が、そのままつまみになる。駒を置いた所と向きが、映し出された庭の太陽・水・風を決める。
// 駒：太陽（回すと時刻）、じょうろ（回すと水の量、置いた所のまわりが育つ）、風車（向いているほうへ風がふく）。じょうろを風の通り道に置くと、水が流される。
// 角度のセンサーは 0〜360 度しか返さない。359 → 1 度は「−358 度」ではなく「+2 度」。いちばん近い回り方を選んで足していくと、何周回したかも分かる。
// 1 回のはかりの間に半周以上回すと、逆回りとまちがえる。机も駒の動きも合成（自動で動く）。つなぎ方は、この教材で決めた。
// 1〜3 駒を選ぶ　← → 回す　ドラッグ 動かす　U つなぎ方（足す／そのまま）　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const NAMES10 = ['太陽', 'じょうろ', '風車'], COLS10 = [[250, 206, 128], [126, 178, 200], [164, 142, 214]];
const READ10 = 1 / 15;                    // ★ 駒の向きをはかる間隔 [秒]
let pk10 = [], sel10 = 0, sum10 = true, drag10 = -1, tm10 = 0, acc10 = 0, clock10 = 0, bed10 = [], drops10 = [], log10x = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { pk10 = [{ x: 0.2, y: 0.24, a: 0.8 }, { x: 0.56, y: 0.55, a: 1.5 }, { x: 0.24, y: 0.76, a: -0.3 }].map((p) => ({ ...p, seen: mod10(p.a), tot: mod10(p.a) })); sel10 = 0; sum10 = true; drag10 = -1; tm10 = 0; acc10 = 0; clock10 = 0; drops10 = []; log10x = []; seedRng(1010); bed10 = []; for (let i = 0; i < 26; i++) { let x, y, n = 0; do { x = 0.07 + 0.86 * rnd(); y = 0.14 + 0.78 * rnd(); } while (n++ < 40 && bed10.some((b) => Math.hypot(b.x - x, (b.y - y) * 0.7) < 0.13)); bed10.push({ x, y, g: 0.35 + 0.3 * rnd(), k: rndInt(3) }); } }
function mod10(a) { return a - 2 * Math.PI * Math.floor(a / (2 * Math.PI)); }                              // 0〜360 度の範囲に（センサーの読み）
function unwrap10(tot, seen, now) { return tot + wrapPi(now - seen); }                                     // 前の読み seen と今の読み now から、近いほうの回り方で足す
function hour10(tot) { return mod10(tot) / (2 * Math.PI) * 24; }                                           // 太陽の駒：1 周で 24 時間
function sunUp10(h) { return clampv(Math.sin(((h - 6) / 12) * Math.PI), 0, 1); }                          // 日の高さ（6 時〜18 時だけ）
function water10(tot) { return clampv(tot / (4 * Math.PI), 0, 1); }                                        // じょうろの駒：2 周で満タン（足していく角度を使う）
function wet10(b, can, wind, amount) { let sx = can.x + 0.22 * wind[0], sy = can.y + 0.22 * wind[1], d = Math.hypot(b.x - sx, (b.y - sy) * 0.7); return amount * Math.exp((-d * d) / (2 * 0.16 * 0.16)); }   // 花だん b にとどく水。風で中心がずれる
function windAt10(mill, can) { let dx = can.x - mill.x, dy = (can.y - mill.y) * 0.7, d = Math.hypot(dx, dy), c = d > 1e-6 ? (dx * Math.cos(mill.a) + dy * Math.sin(mill.a)) / d : 1, s = Math.pow(Math.max(0, c), 4) * Math.exp(-d / 0.8); return [Math.cos(mill.a) * s, Math.sin(mill.a) * s]; }   // じょうろの所の風：風車が向いているほうで、近いほど強い

function draw() {
  let dt = frameDt(); tm10 += dt; if (autoOn) { clock10 += dt; let c = clock10; pk10[0].a = 0.8 + 0.42 * c; pk10[1].a = 2 * Math.PI * (1 + 0.95 * Math.sin(c * 0.35 - 1)); pk10[1].x = 0.56 + 0.2 * Math.sin(c * 0.23); pk10[1].y = 0.52 + 0.2 * Math.sin(c * 0.31 + 1); pk10[2].a = -0.3 + 0.8 * Math.sin(c * 0.27); sel10 = Math.floor(c / 6) % 3; }
  acc10 += dt; while (acc10 >= READ10) { acc10 -= READ10; for (let p of pk10) { let now = mod10(p.a); p.tot = sum10 ? unwrap10(p.tot, p.seen, now) : now; p.seen = now; } if (pk10[1].tot < 0) pk10[1].tot = Math.max(pk10[1].tot, -2 * Math.PI); log10x.push([pk10[1].seen, pk10[1].tot]); if (log10x.length > 180) log10x.shift(); }
  let hr = hour10(pk10[0].tot), sun = sunUp10(hr), am = water10(pk10[1].tot), wind = windAt10(pk10[2], pk10[1]); for (let b of bed10) { b.w = wet10(b, pk10[1], wind, am); let goal = clampv(0.25 + 0.5 * b.w * (0.3 + 0.7 * sun) + 0.25 * sun, 0.2, 1); b.g += (1 - Math.exp(-dt / 2.5)) * (goal - b.g); }
  houseBg(); hudTitle('手で持てる情報', '1〜3 駒を選ぶ　← → 回す　ドラッグ 動かす　U つなぎ方：' + (sum10 ? '足していく' : 'そのまま') + '　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 88, w = width * 0.66, h = height - 138, P = (p) => [x + p.x * w, y + p.y * h]; noStroke(); fill(96, 66, 66); rect(x - 8, y - 6, w + 16, h + 14, 20); clipBox(x, y, w, h, 14, () => {
    gradBox(x, y, w, h, mixCol([44, 50, 88], [150, 172, 104], 0.2 + 0.8 * sun), mixCol([34, 38, 70], [116, 146, 92], 0.2 + 0.8 * sun)); let c1 = P(pk10[1]); softDot(c1[0] + 0.22 * wind[0] * w, c1[1] + 0.22 * wind[1] * h, w * 0.27, SKYB, 0.55 * am); let s0 = P(pk10[0]); softDot(s0[0], s0[1], w * 0.3, GLASS, 0.6 * sun);
    let shx = Math.cos(((hr - 6) / 12) * Math.PI), ord = bed10.slice().sort((a, b) => a.y - b.y); for (let b of ord) { let q = P(b), s = h * (0.07 + 0.15 * b.g); noStroke(); fill(80, 56, 56, 160); ellipse(q[0], q[1], s * 0.9, s * 0.3); if (sun > 0.02) { fill(20, 20, 40, 60); ellipse(q[0] - shx * s * 0.4, q[1], s * 1.1, s * 0.22); } let sw = 0.5 * (windAt10(pk10[2], b)[0]) * (1 + 0.25 * Math.sin(tm10 * 4 + b.x * 9)); for (let i = 0; i < 3; i++) { let a = (i - 1) * 0.45 + sw, tx = q[0] + Math.sin(a) * s, ty = q[1] - Math.cos(a) * s; stroke(...mixCol(MOSS, [40, 60, 50], 0.4)); strokeWeight(2); line(q[0], q[1], tx, ty); noStroke(); let fc = [TERRA, GLASS, DUSK][b.k], o = b.g * sun; fill(...mixCol(mixCol(MOSS, fc, clampv((b.g - 0.35) * 3, 0, 1)), [70, 70, 110], 0.5 * (1 - sun))); for (let k = 0; k < 5; k++) circle(tx + Math.cos(k * 1.257) * s * 0.1 * (0.5 + o), ty + Math.sin(k * 1.257) * s * 0.1 * (0.5 + o), s * 0.16); fill(...GLASS); circle(tx, ty, s * 0.1); } }
    if (am > 0.03) for (let i = 0; i < 24; i++) { let u = (tm10 * 0.7 + i / 24) % 1, an = i * 2.4, r = 0.13 * Math.sqrt((i % 8) / 8) + 0.02; stroke(...SKYB, 220 * (1 - u) * am); strokeWeight(2.5); let dx = c1[0] + (r * Math.cos(an) * u + 0.22 * wind[0] * u) * w, dy = c1[1] + (r * Math.sin(an) * u + 0.22 * wind[1] * u) * h; line(dx, dy, dx + 5 * wind[0], dy + 7); }
    let ml = pk10[2]; stroke(...INK, 110); strokeWeight(2); for (let i = 0; i < 9; i++) { let u = (tm10 * 0.35 + i / 9) % 1, off = ((i % 5) - 2) * 0.03, bx = ml.x + Math.cos(ml.a) * (0.05 + 0.4 * u) - Math.sin(ml.a) * off, by = ml.y + (Math.sin(ml.a) * (0.05 + 0.4 * u) + Math.cos(ml.a) * off) / 0.7, q = P({ x: bx, y: by }); stroke(...INK, 170 * Math.sin(Math.PI * u)); line(q[0], q[1], q[0] - Math.cos(ml.a) * 26, q[1] - Math.sin(ml.a) * 26); }
    pk10.forEach((p, i) => puck10(P(p), p, i, h)); }); frameBox(x, y, w, h);
  // ---- 右：駒 → 数 → 庭
  let rx = x + w + 36, rw = width - rx - 34, yy = 108; say('駒の向きと、庭の数', rx, yy, INK, 16); [['時刻', fmtN(Math.floor(hr), 0) + ' 時', hr / 24], ['水の量', fmtN(am * 100, 0) + ' %', am], ['水が流される', fmtN(Math.hypot(...wind) * 100, 0) + ' %', Math.hypot(...wind)]].forEach((q, i) => { let r = yy + 32 + i * 58; noStroke(); fill(...COLS10[i]); circle(rx + 9, r - 5, 16); say(NAMES10[i] + ' → ' + q[0], rx + 26, r, i === sel10 ? INK : DIMC, 14); say(q[1], rx + rw, r, INK, 15, RIGHT); hbar(rx, r + 9, rw, 9, q[2], COLS10[i]); say('センサー ' + fmtN(pk10[i].seen * 57.2958, 0) + ' 度　足した角度 ' + fmtN(pk10[i].tot * 57.2958, 0) + ' 度', rx, r + 36, DIMC, 12); });
  let g = { x: rx + 34, y: yy + 238, w: rw - 34, h: Math.max(100, height - yy - 238 - 172), x0: 0, x1: 12, y0: -360, y1: 760 }; plotAxes(g, '時間 [秒]', 'じょうろの角度 [度]', [0, 6, 12], [0, 360, 720]); let xs = log10x.map((_, i) => i * READ10); drawCurve(g, log10x.map((q) => q[0] * 57.2958), DIMC, 1.5, xs); drawCurve(g, log10x.map((q) => q[1] * 57.2958), SKYB, 3.5, xs); let ly = g.y + g.h + 56; say('細い線：センサーの読み（0〜360 度）', rx, ly, DIMC, 13); say('太い線：' + (sum10 ? '近いほうの回り方で足した角度' : '足していない。0 度で急に空になる'), rx, ly + 22, SKYB, 13); if (ly + 90 < height - 26) sayBox('手を見なくても、向きが指で分かる。何人かで同時に動かせる。', rx, ly + 52, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function puck10(q, p, i, h) {            // 机の上の駒（向き p.a の印つき）
  let r = h * 0.062, c = COLS10[i]; noStroke(); fill(10, 8, 20, 100); circle(q[0] + 4, q[1] + 6, r * 2.1); if (i === sel10) { noFill(); stroke(...INK); strokeWeight(2.5); circle(q[0], q[1], r * 2.7); } noStroke(); fill(...mixCol(c, NIGHT, 0.4)); circle(q[0], q[1], r * 2.1); fill(...mixCol(c, [255, 250, 230], 0.25)); circle(q[0], q[1], r * 1.75); push(); translate(q[0], q[1]); rotate(p.a); fill(...NIGHT); poly([[r * 0.98, 0], [r * 0.66, -r * 0.18], [r * 0.66, r * 0.18]]);
  if (i === 0) { for (let k = 0; k < 8; k++) { push(); rotate((k * Math.PI) / 4); fill(...TERRA); ellipse(r * 0.45, 0, r * 0.22, r * 0.1); pop(); } fill(...TERRA); circle(0, 0, r * 0.55); } else if (i === 1) { fill(...mixCol(SKYB, NIGHT, 0.45)); rect(-r * 0.4, -r * 0.26, r * 0.6, r * 0.52, r * 0.1); stroke(...mixCol(SKYB, NIGHT, 0.45)); strokeWeight(r * 0.12); line(r * 0.18, 0, r * 0.52, -r * 0.12); } else { fill(...mixCol(DUSK, NIGHT, 0.4)); for (let k = 0; k < 4; k++) { push(); rotate((k * Math.PI) / 2 + tm10 * 1.5); poly([[0, 0], [r * 0.5, -r * 0.08], [r * 0.42, r * 0.22]]); pop(); } } pop(); noStroke(); fill(...NIGHT, 190); rect(q[0] - 34, q[1] + r * 1.32, 68, 20, 7); say(NAMES10[i], q[0], q[1] + r * 1.32 + 15, INK, 13, CENTER);
}
function mousePressed() { let w = width * 0.66, h = height - 138, d = pk10.map((p) => Math.hypot(40 + p.x * w - mouseX, 88 + p.y * h - mouseY)), i = argMin(d); if (d[i] < h * 0.09) { drag10 = i; sel10 = i; autoOn = false; } return false; }
function mouseDragged() { if (drag10 >= 0) { pk10[drag10].x = clampv((mouseX - 40) / (width * 0.66), 0.06, 0.94); pk10[drag10].y = clampv((mouseY - 88) / (height - 138), 0.08, 0.92); } return false; }
function mouseReleased() { drag10 = -1; return false; }
function keyPressed() {
  if (commonKey('tangible', restart10)) return false;
  if (/^[1-3]$/.test(key)) sel10 = +key - 1; else if (key === LEFT_ARROW) pk10[sel10].a -= 0.35; else if (key === RIGHT_ARROW) pk10[sel10].a += 0.35; else if (key === 'u' || key === 'U') { sum10 = !sum10; for (let p of pk10) p.tot = p.seen; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. A で止めて、2 を押し、→ でじょうろを 2 周回そう。水の量はどう変わる？ U で「そのまま」にすると、0 度をまたぐ所で何が起きる？
// 2. 風車をドラッグして、じょうろに向けよう。水はどこへ流れる？
// 3. ★ READ10 を 1 にして（1 秒に 1 回）、すばやく回そう。逆回りにまちがえるのはなぜ？
// 4. この庭を、画面の中の 3 つのスライダーで作ったら、何がちがう？ よくなる所、わるくなる所

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let turn = (rate, n) => { let a = 0.3, seen = mod10(a), tot = seen; for (let i = 0; i < n; i++) { a += rate; let now = mod10(a); tot = unwrap10(tot, seen, now); seen = now; } return [tot, a]; }; check('359 度 → 1 度は +2 度、1 度 → 359 度は −2 度と読む', near(unwrap10(0, (359 * Math.PI) / 180, Math.PI / 180), (2 * Math.PI) / 180, 1e-9) && near(unwrap10(0, Math.PI / 180, (359 * Math.PI) / 180), (-2 * Math.PI) / 180, 1e-9));
  check('1 回に半周より少なく回すなら、何周しても本当の角度と同じ（右回りも左回りも）', [0.1, 1.5, 3.1, -0.7, -3.1].every((r) => { let q = turn(r, 200); return near(q[0], q[1], 1e-7); })); check('1 回に半周をこえて回すと、逆回りとまちがえる', turn(3.3, 10)[0] < 0 && near(turn(3.3, 10)[0], 0.3 - 10 * (2 * Math.PI - 3.3), 1e-9)); rngPush(10); let ok = true; for (let i = 0; i < 200; i++) { let a = rndRange(-50, 50); if (!(mod10(a) >= 0 && mod10(a) < 2 * Math.PI + 1e-12) || !near(Math.cos(mod10(a)), Math.cos(a), 1e-9)) ok = false; } rngPop(); check('センサーの読みは、いつも 0〜360 度', ok);
  check('太陽は 6 時〜18 時だけ昇り、12 時がいちばん高い', sunUp10(12) === 1 && sunUp10(3) === 0 && sunUp10(22) === 0 && near(sunUp10(9), sunUp10(15), 1e-9)); let m = { x: 0.2, y: 0.5, a: 0 }, c = { x: 0.5, y: 0.5 }; check('風車が向いている先だけに風がふき、近いほど強い', windAt10(m, c)[0] > windAt10(m, { x: 0.9, y: 0.5 })[0] && windAt10(m, { x: 0.1, y: 0.5 })[0] === 0 && windAt10({ ...m, a: Math.PI }, c)[0] === 0 || false); let b0 = { x: 0.5, y: 0.5 }, b1 = { x: 0.7, y: 0.5 }; check('風がなければ、じょうろの真下がいちばんぬれる。風があると、風下へずれる', wet10(b0, c, [0, 0], 1) === 1 && wet10(b0, c, [0, 0], 1) > wet10(b1, c, [0, 0], 1) && wet10(b1, c, [1, 0], 1) > wet10(b0, c, [1, 0], 1)); reportSelfTest();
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
