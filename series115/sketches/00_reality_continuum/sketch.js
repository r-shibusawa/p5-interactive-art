// ============================================
// 00 現実から仮想まで ─ つまみ 1 本で、現実の温室 → 現実に足す → 仮想に現実を残す → ぜんぶ仮想、と行き来する。
// 何を「重ね」、何を「置きかえる」か。足すだけなら部屋は見えたまま。置きかえるほど、本物の机や段が見えなくなる。
// 重ね方は 2 つ：映像を置きかえる（黒も出せる）、光を足す（すき通ったガラスに映す。黒や影は出せない）。
// 部品の順番と面積の割合は、この教材で決めた模型。
// ← → つまみ　O 重ね方　B 境界の線　クリック つまみを動かす　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const LAYERS00 = [                       // ★ [名前, つまみのどこで変わるか, 画面に占める割合, 足す・置きかえる]
  ['花の名札', 0.12, 0.04, '足す'], ['光る蝶', 0.24, 0.04, '足す'], ['鉢植え → 水晶の木', 0.42, 0.18, '置きかえる'], ['空と森 → 星の海', 0.56, 0.38, '置きかえる'],
  ['床と机 → 水面', 0.7, 0.24, '置きかえる'], ['骨組み → なし', 0.8, 0.06, '置きかえる'], ['自分の手 → 光る手', 0.9, 0.06, '置きかえる'],
];
const ZONES00 = [['現実', 0], ['現実に足す', 0.08], ['仮想に現実を残す', 0.49], ['ぜんぶ仮想', 0.94]];
const NEAR00 = 1.2;                      // ★ 本物の机にこの距離 [m] まで近づいたら、境界の線を出す
let mixU00 = 0, addLight00 = false, border00 = true, clock00 = 0, tm00 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { mixU00 = 0; addLight00 = false; border00 = true; clock00 = 4; tm00 = 0; }
function amount00(i, u) { return u <= 0 ? 0 : u >= 1 ? 1 : smooth01((u - LAYERS00[i][1]) / 0.1 + 0.5); }   // 部品 i が仮想になった割合
function share00(u) { return sumOf(LAYERS00.map((l, i) => l[2] * amount00(i, u))); }                      // 画面のうち、仮想の割合
function zone00(u) { let z = 0; ZONES00.forEach((q, i) => { if (u >= q[1]) z = i; }); return z; }
function blend00(real, virt, a, add) { return real.map((r, i) => (add ? Math.min(255, r + a * virt[i]) : r * (1 - a) + a * virt[i])); }   // 光を足す／置きかえる
function warn00(d) { return smooth01((NEAR00 - d) / 0.6); }                                                // 境界の線の濃さ。遠ければ 0
function deskDist00(t) { return 1.15 - 0.85 * Math.sin(t * 0.7); }                                      // 本物の机までの距離（自動の利用者）

function draw() {
  let dt = frameDt(); tm00 += dt; if (autoOn) { clock00 += dt; mixU00 = 0.5 - 0.5 * Math.cos((2 * Math.PI * clock00) / 30); addLight00 = Math.floor(clock00 / 30) % 2 === 1; }
  houseBg(); hudTitle('現実から仮想まで', '← → つまみ　O 重ね方　B 境界の線　クリック つまみを動かす　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 88, w = width * 0.6, h = height - 214, d = deskDist00(tm00); clipBox(x, y, w, h, 16, () => room00(x, y, w, h, d)); frameBox(x, y, w, h);
  // ---- つまみ
  let sy = y + h + 42, z = zone00(mixU00); ZONES00.forEach((q, i) => { let a = x + w * q[1], b = x + w * (i < 3 ? ZONES00[i + 1][1] : 1); noStroke(); fill(...mixCol(MOSS, DUSK, i / 3), i === z ? 255 : 90); rect(a + 1, sy, b - a - 2, 14, 4); if (i === z) say(i === 3 && addLight00 ? 'すき通ったガラスでは「ぜんぶ仮想」にならない' : q[0], clampv((a + b) / 2, x + 60, x + w - (addLight00 ? 190 : 60)), sy - 9, INK, 16, CENTER); });
  fill(...GLASS); noStroke(); circle(x + w * mixU00, sy + 7, 26); fill(...NIGHT); circle(x + w * mixU00, sy + 7, 10); say('本物だけ', x, sy + 34, DIMC, 13); say('仮想だけ', x + w, sy + 34, DIMC, 13, RIGHT);
  // ---- 右：部品の表
  let rx = x + w + 36, rw = width - rx - 36, yy = 104; say((addLight00 ? '仮想の光を重ねた割合  ' : '画面のうち仮想の割合  ') + fmtN(share00(mixU00) * 100, 0) + ' %', rx, yy + 4, INK, 18); hbar(rx, yy + 14, rw, 10, share00(mixU00), DUSK); yy += 52;
  LAYERS00.forEach((l, i) => { let a = amount00(i, mixU00); say(l[0], rx, yy, a > 0.5 ? DUSK : INK, 14); say(l[3], rx + rw, yy, i < 2 ? MOSS : TERRA, 12, RIGHT); hbar(rx, yy + 7, rw, 6, a, i < 2 ? MOSS : TERRA); yy += 34; });
  yy += 10; say('重ね方：' + (addLight00 ? '光を足す（すき通ったガラス）' : '映像を置きかえる（カメラごし・画面）'), rx, yy, GLASS, 14); yy += 14;
  let real = [226, 150, 110], sw = Math.min(58, rw / 7); [['白い花', [235, 235, 235]], ['黒い石', [18, 16, 22]]].forEach((q, k) => { let yb = yy + k * (sw * 0.62 + 24), res = blend00(real, q[1], 1, addLight00), cell = (n, c) => { noStroke(); fill(...c); rect(rx + n * sw * 1.55, yb, sw, sw * 0.62, 6); stroke(...LINEC); strokeWeight(1); noFill(); rect(rx + n * sw * 1.55, yb, sw, sw * 0.62, 6); }; cell(0, real); cell(1, q[1]); cell(2, res); say(addLight00 ? '＋' : '◁', rx + sw * 1.27, yb + sw * 0.4, INK, 16, CENTER); say('＝', rx + sw * 2.82, yb + sw * 0.4, INK, 16, CENTER); say(q[0], rx + sw * 4.25, yb + sw * 0.4, DIMC, 13); });
  yy += 2 * (sw * 0.62 + 24) + 4; if (yy < height - 74) sayBox(addLight00 ? '光を足すだけでは、暗くできない。黒い石は消えて見える。' : '置きかえれば黒も出せるが、カメラの映像ごしの現実になる。', rx, yy + 4, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function room00(x, y, w, h, d) {
  let c = drawingContext, fl = 0.6, gy = y + h * fl, a = LAYERS00.map((_, i) => amount00(i, mixU00)), put = (al, f) => { if (al < 0.01) return; push(); c.globalAlpha = addLight00 ? al * 0.42 : al; if (addLight00) c.globalCompositeOperation = 'lighter'; f(); pop(); }, pots = [[0.14, 0.8, 0.44, 0], [0.33, 0.73, 0.32, 1], [0.86, 0.8, 0.46, 2]];
  glassHouse(x, y, w, h, fl); let dx = x + w * 0.6, ds = 0.75 + 0.45 * clampv(1.6 - d, 0, 1.4), dy = y + h * (0.8 + 0.1 * (ds - 0.75)), dw = w * 0.17 * ds, desk = (fc, lc) => { stroke(...lc); strokeWeight(3); fill(...fc); poly([[dx - dw, dy - 60 * ds], [dx + dw, dy - 60 * ds], [dx + dw * 1.12, dy - 38 * ds], [dx - dw * 1.12, dy - 38 * ds]]); line(dx - dw * 1.05, dy - 38 * ds, dx - dw * 1.05, dy + 46 * ds); line(dx + dw * 1.05, dy - 38 * ds, dx + dw * 1.05, dy + 46 * ds); }; desk([150, 104, 78], [92, 62, 60]);
  pots.forEach((p, i) => { if (a[2] < 0.99 || addLight00) { push(); if (!addLight00) c.globalAlpha = 1 - a[2]; potPlant(x + w * p[0], y + h * p[1], h * p[2], p[3], 0.03 * Math.sin(tm00 + i)); pop(); } });
  put(a[3], () => { gradBox(x, y, w, gy - y, [18, 22, 62], [64, 66, 138]); rngPush(7); noStroke(); for (let i = 0; i < 90; i++) { let sx = x + w * rnd(), sy = y + (gy - y) * rnd(), r = 1 + 2.4 * rnd() * rnd(); fill(230, 236, 255, 150 + 100 * Math.sin(tm00 * 0.8 + i)); circle(sx, sy, r); } rngPop(); softDot(x + w * 0.3, y + h * 0.2, h * 0.2, [190, 180, 255], 0.7); fill(236, 230, 255); circle(x + w * 0.3, y + h * 0.2, h * 0.1); for (let q = 0; q < 2; q++) { fill(...[[70, 74, 150], [48, 54, 118]][q]); beginShape(); vertex(x, gy); for (let i = 0; i <= 30; i++) vertex(x + (w * i) / 30, gy - h * (0.13 - 0.06 * q + 0.05 * Math.abs(Math.sin(i * (0.7 + 0.4 * q) + q)))); vertex(x + w, gy); endShape(CLOSE); } });
  if (a[5] < 0.99) { push(); c.globalAlpha = a[3] * (1 - a[5]); stroke(66, 54, 74); strokeWeight(4); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6, y, x + (w * i) / 6, gy); line(x, y + h * fl * 0.42, x + w, y + h * fl * 0.42); pop(); }
  put(a[4], () => { gradBox(x, gy, w, y + h - gy, [74, 92, 170], [24, 30, 78]); noFill(); for (let i = 0; i < 26; i++) { let u = i / 26, yy = gy + (y + h - gy) * u * u; stroke(170, 200, 255, 40 + 70 * u); strokeWeight(1 + 2 * u); let cx = x + w * (0.5 + 0.42 * Math.sin(i * 2.4 + tm00 * 0.15)); line(cx - w * 0.12 * (0.4 + u), yy, cx + w * 0.12 * (0.4 + u), yy); } });
  if (a[2] > 0.01) pots.forEach((p, i) => put(a[2], () => { let px = x + w * p[0], py = y + h * p[1], s = h * p[2]; softDot(px, py - s * 0.5, s * 0.7, [150, 180, 255], 0.5); for (let k = 0; k < 7; k++) { let an = (k - 3) * 0.3, L = s * (0.95 - 0.12 * Math.abs(k - 3)), tx = px + Math.sin(an) * L, ty = py - Math.cos(an) * L, nx = Math.cos(an) * s * 0.05, ny = Math.sin(an) * s * 0.05; stroke(230, 240, 255, 200); strokeWeight(1); fill(...mixCol([120, 150, 240], [220, 180, 255], (k + i) / 9), 190); poly([[px, py], [px + Math.sin(an) * L * 0.7 - nx, py - Math.cos(an) * L * 0.7 - ny], [tx, ty], [px + Math.sin(an) * L * 0.7 + nx, py - Math.cos(an) * L * 0.7 + ny]]); } }));
  put(a[1], () => { for (let i = 0; i < 5; i++) { let t = tm00 * 0.35 + i * 1.7, bx = x + w * (0.5 + 0.4 * Math.sin(t * 0.8 + i)), by = y + h * (0.36 + 0.16 * Math.sin(t * 1.3 + 2 * i)), f = 0.35 + 0.65 * Math.abs(Math.sin(tm00 * 5 + i)); softDot(bx, by, 34, GLASS, 0.6); noStroke(); fill(...(i % 2 ? GLASS : [170, 220, 255])); for (let s of [-1, 1]) { ellipse(bx + s * 9 * f, by - 4, 17 * f, 18); ellipse(bx + s * 7 * f, by + 8, 12 * f, 12); } } });
  put(a[0], () => pots.forEach((p, i) => { let px = clampv(x + w * p[0], x + 80, x + w - 80), py = y + h * (p[1] - p[2]) - 26; stroke(...GLASS); strokeWeight(1.5); line(px, py + 12, px, py + 32); fill(...(addLight00 ? [30, 24, 40] : NIGHT), 220); rect(px - 68, py - 14, 136, 27, 8); say(['広葉の木 水 2 日ごと', '細葉の草 日かげ', '花の木 つぼみ 3'][i], px, py + 4, INK, 12, CENTER); }));
  // ---- 境界の線：本物の机が見えなくなっているのに近づいたら
  let k = border00 && !addLight00 ? a[4] * warn00(d) : 0; if (k > 0.02) { push(); c.globalAlpha = k; desk([255, 130, 108, 60], BADC); stroke(...BADC); strokeWeight(1); for (let i = -4; i <= 4; i++) line(dx + (dw * i) / 4, dy - 38 * ds, dx + (dw * i) / 4, dy + 46 * ds); say('本物の机まで ' + fmtN(d, 1) + ' m', dx, dy - 72 * ds, INK, 15, CENTER); pop(); }
  let hx = x + w * 0.44, hy = y + h * 0.98 + 6 * Math.sin(tm00); handIcon(hx, hy, h * 0.19, -0.25, mixCol([226, 176, 146], [150, 220, 255], addLight00 ? 0 : a[6]), 0.1); if (a[6] > 0.01) put(a[6], () => { softDot(hx, hy, h * 0.2, [130, 210, 255], 0.7); });
  noStroke(); fill(...NIGHT, 205); rect(x + 14, y + 14, 322, 30, 9); say(addLight00 ? '光を足すだけなので、本物の机はいつも見える' : a[4] > 0.5 ? (border00 ? '本物の机は見えない。近づくと線が出る' : '本物の机は見えない。線も出ない！') : '本物の机が見えている', x + 26, y + 34, a[4] > 0.5 && !border00 && !addLight00 ? BADC : INK, 14);
}
function mousePressed() { if (mouseY > height - 124 && mouseX > 30 && mouseX < 50 + width * 0.6) { autoOn = false; mixU00 = clampv((mouseX - 40) / (width * 0.6), 0, 1); } return false; }
function mouseDragged() { return mousePressed(); }
function keyPressed() {
  if (commonKey('reality_continuum', restart00)) return false;
  if (key === LEFT_ARROW) mixU00 = Math.max(0, mixU00 - 0.05); else if (key === RIGHT_ARROW) mixU00 = Math.min(1, mixU00 + 0.05); else if (key === 'o' || key === 'O') addLight00 = !addLight00; else if (key === 'b' || key === 'B') border00 = !border00; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. つまみを右へ動かし、「現実に足す」が「仮想に現実を残す」に変わる所をさがそう。何が置きかわった？
// 2. O で重ね方をかえよう。「光を足す」とき、水晶の木はなぜうすく見える？ 黒い石はどうなる？
// 3. B で境界の線を消そう。どんな場所で使うと、あぶない？
// 4. ★ LAYERS00 の順番を入れかえて、「手だけ本物、あとは仮想」の部屋を作ろう。どんなときに役立つ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let us = []; for (let i = 0; i <= 200; i++) us.push(i / 200); let real = [226, 150, 110], virt = [40, 90, 200], blk = [0, 0, 0];
  check('部品の面積の割合を足すと 1', near(sumOf(LAYERS00.map((l) => l[2])), 1, 1e-9)); check('つまみ 0 で仮想 0 %、つまみ 1 で 100 %', share00(0) === 0 && near(share00(1), 1, 1e-9));
  check('つまみを右へ動かすと、仮想の割合は減らない', us.every((u, i) => !i || share00(u) >= share00(us[i - 1]) - 1e-12) && share00(0.5) > 0.1 && share00(0.5) < 0.9);
  check('置きかえる：濃さ 0 なら現実のまま、1 なら仮想だけ。黒も出せる', blend00(real, virt, 0, false).every((v, i) => near(v, real[i])) && blend00(real, virt, 1, false).every((v, i) => near(v, virt[i])) && sumOf(blend00(real, blk, 1, false)) === 0);
  check('光を足す：どんな色を足しても暗くならない。黒を足しても変わらない', [0, 0.3, 1].every((a) => [virt, blk, [255, 0, 9]].every((q) => blend00(real, q, a, true).every((v, i) => v >= real[i] && v <= 255))) && blend00(real, blk, 1, true).every((v, i) => near(v, real[i])));
  let zs = us.map(zone00); check('区分は 現実 → 足す → 残す → 仮想 の順に 1 つずつ進む', zs[0] === 0 && zs[200] === 3 && zs.every((z, i) => !i || z - zs[i - 1] === 0 || z - zs[i - 1] === 1));
  check('境界の線：' + NEAR00 + ' m より遠いと 0、近づくほど濃い', warn00(NEAR00) === 0 && warn00(3) === 0 && warn00(0.9) > 0 && warn00(0.7) > warn00(0.9) && warn00(0.3) === 1); reportSelfTest();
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
