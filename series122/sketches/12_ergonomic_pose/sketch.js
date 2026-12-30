// ============================================
// 12 楽な姿勢で渡す ─ 木の箱を渡す場所を少し変えるだけで、受けとる人の腰と腕の曲がり方が変わる。
// 場所ごとに、いちばん楽な受けとり方をさがし、「負担の点」を地図にする。青いほど楽、赤いほど無理な姿勢。ロボットは、点の低い所へ、高さと向きを合わせて出す。
// 点は、腰の曲げ・腕の上げ・ひじ・手首・横へのひねりを 2 乗して足した、この教材で決めた模型。からだの安全や痛みを判断する道具ではない。
// 体の大きさ、使う手、その日の調子は、人によってちがう。点より先に、本人に聞く。
// 1 ロボットが楽な所　2 人が楽な所　ドラッグ 自分で決める　← → 体の大きさ　H 使う手　T 箱の向き　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const HIP12 = 0.92, BACK12 = 0.5, ARM12 = 0.31, WIDE12 = 0.2;   // ★ 腰の高さ、腰から肩、腕の 1 本ぶん、肩の横の位置（m、大きさ 1 のとき）
const LOAD12 = { back: [32, 1.3], lift: [48, 1], elbow: [45, 0.35], wrist: [40, 0.6], turn: [38, 0.8] };   // ★ [点が 1 になる角度（度）, 重み]
const EASY12 = [0.62, 1.48, 0.3];        // ロボットが楽な所（腕をあまり動かさない所）：[前, 高さ, 横]
let size12 = 1, side12x = 1, way12 = 0, box12 = [0.62, 1.48, 0.3], tilt12 = 0, fit12 = true, clock12 = 0, turn12 = 0, map12 = null, best12 = null, frame12 = null, held12 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { size12 = 1; side12x = 1; way12 = 0; fit12 = true; box12 = EASY12.slice(); tilt12 = 0; clock12 = 0; turn12 = 0; held12 = 0; remap12(); }
function remap12() { best12 = find12(size12, side12x); map12 = { side: [], top: [] }; for (let j = 0; j < 36; j++) for (let i = 0; i < 30; i++) map12.side.push(pose12(0.1 + (i + 0.5) * 0.03, 0.3 + (j + 0.5) * 0.045, best12[2], size12, side12x, null).cost); for (let j = 0; j < 24; j++) for (let i = 0; i < 30; i++) map12.top.push(pose12(0.1 + (i + 0.5) * 0.03, best12[1], -0.6 + (j + 0.5) * 0.05, size12, side12x, null).cost); }

// ---- 模型：場所 (前 x, 高さ y, 横 z) で受けとるとき、腰の曲げを 0〜80 度でためして、点がいちばん低い姿勢を返す。hand = +1 右手、−1 左手
function sq12(key, deg) { let q = LOAD12[key]; return q[1] * (deg / q[0]) * (deg / q[0]); }
function pose12(x, y, z, s, hand, tilt) {   // tilt = 箱の持ち手の向き（度）。null なら、手首がまっすぐになる向き
  let best = { cost: 1e9 }, D = 180 / Math.PI; for (let k = 0; k <= 32; k++) { let f = (k * 2.5) / D, sx = s * BACK12 * Math.sin(f), sy = s * (HIP12 + BACK12 * Math.cos(f)), sz = hand * s * WIDE12, dx = x - sx, dz = z - sz, fw = Math.hypot(dx, dz), r = Math.hypot(fw, y - sy), full = 2 * s * ARM12, far = Math.max(0, r - full * 0.995); if (dx < -0.05) continue; r = clampv(r, full * 0.15, full * 0.995);
    let bend = 180 - 2 * Math.asin(r / full) * D, down = Math.atan2(fw, sy - y) * D, up = Math.abs(down - bend / 2), fore = down + bend / 2 - 90, az = Math.atan2(dz, Math.max(0.05, dx)) * D, inn = -az * hand;   // bend = ひじの曲がり、up = 上腕の上がり、fore = 前腕の向き（0 = 水平）
    let c = sq12('back', k * 2.5) + sq12('lift', up) + sq12('elbow', bend - 90) + sq12('turn', Math.abs(az) * (inn > 0 ? 1.4 : 1)) + (tilt === null ? 0 : sq12('wrist', clampv(tilt - fore, -90, 90))) + far * far * 4000; if (c < best.cost) best = { cost: c, f, bend, up, fore, az, sx, sy, sz, far, wrist: tilt === null ? 0 : tilt - fore, parts: [sq12('back', k * 2.5), sq12('lift', up), sq12('elbow', bend - 90), tilt === null ? 0 : sq12('wrist', clampv(tilt - fore, -90, 90)), sq12('turn', Math.abs(az) * (inn > 0 ? 1.4 : 1))] }; } return best;
}
function find12(s, hand) {               // 点がいちばん低い場所：あらい格子でさがしてから、きざみを半分ずつにしてつめる
  let b = null, c = 1e9; for (let x = 0.15; x < 0.95; x += 0.1) for (let y = 0.5; y < 1.8; y += 0.1) for (let z = -0.4; z <= 0.41; z += 0.1) { let v = pose12(x, y, z, s, hand, null).cost; if (v < c) { c = v; b = [x, y, z]; } }
  for (let d = 0.05; d > 0.002; d /= 2) for (let go = true; go; ) { go = false; for (let a = 0; a < 3; a++) for (let e of [-d, d]) { let q = b.slice(); q[a] += e; let v = pose12(q[0], q[1], q[2], s, hand, null).cost; if (v < c - 1e-12) { c = v; b = q; go = true; } } } return b;
}

function draw() {
  let dt = frameSec(); clock12 += dt; if (autoOn) { let k = Math.floor(clock12 / 5) % 6; if (k !== turn12) { turn12 = k; way12 = k % 2; if (k % 2 === 0) { size12 = [1, 1.14, 0.86][k / 2]; side12x = k === 4 ? -1 : 1; remap12(); } } }
  let goal = way12 === 0 ? [EASY12[0], EASY12[1], EASY12[2] * side12x] : best12, u = Math.min(1, dt * 3); if (way12 < 2) for (let a = 0; a < 3; a++) box12[a] += (goal[a] - box12[a]) * u; let p0 = pose12(box12[0], box12[1], box12[2], size12, side12x, null), want = way12 === 0 || !fit12 ? 70 : p0.fore; tilt12 += (want - tilt12) * u; let p = pose12(box12[0], box12[1], box12[2], size12, side12x, tilt12);
  let h = height - 130, b = [30, 82, width * 0.63, h]; woodBg(); hudTitle('楽な姿勢で渡す', '1 ロボットが楽な所　2 人が楽な所　ドラッグ 自分で決める　← → 体の大きさ　H 使う手　T 箱の向き　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene12(b, p)); side12(b[0] + b[2] + 20, 82, width - b[2] - 80, h, p); say('負担の点は、この教材で決めた模型。からだの診断ではない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function heat12(v) { let u = clampv(v / 5, 0, 1); return u < 0.4 ? mixCol([150, 188, 214], [246, 234, 208], u / 0.4) : mixCol([246, 234, 208], [226, 130, 108], (u - 0.4) / 0.6); }
function scene12(b, p) {
  let [x, y, w, h] = b, k = h * 0.43, ox = x + w * 0.24, oy = y + h * 0.9, X = (m) => ox + m * k, Y = (m) => oy - m * k, s = size12; frame12 = { X, Y, ox, oy, k }; wallBg(b, oy); noStroke(); for (let j = 0, q = 0; j < 36; j++) for (let i = 0; i < 30; i++, q++) { let c = heat12(map12.side[q]); fill(c[0], c[1], c[2], map12.side[q] > 9 ? 60 : 215); rect(X(0.1 + i * 0.03), Y(0.3 + (j + 1) * 0.045), 0.03 * k + 0.6, 0.045 * k + 0.6); }
  let hip = [X(0), Y(HIP12 * s)], sh = [X(p.sx), Y(p.sy)], hx = X(box12[0]) - 0.03 * k, hy = Y(box12[1]), W = k * 0.13 * s; stroke(92, 78, 72); strokeWeight(W * 0.95); strokeCap(ROUND); line(hip[0], hip[1], X(-0.02), Y(0.04)); line(hip[0], hip[1], X(0.1), Y(0.04)); stroke(...AKA); strokeWeight(W * 1.7); line(hip[0], hip[1], sh[0], sh[1]); let nx = X(p.sx + 0.2 * s * Math.sin(p.f)), ny = Y(p.sy + 0.2 * s * Math.cos(p.f)); noStroke(); fill(236, 196, 160); ellipse(nx, ny, 0.2 * s * k, 0.22 * s * k); fill(86, 62, 50); arc(nx, ny - 2, 0.215 * s * k, 0.22 * s * k, Math.PI, 2 * Math.PI);
  let hc = Math.cos((p.az * Math.PI) / 180), a = Math.max(s * ARM12 * k, Math.hypot(hx - sh[0], hy - sh[1]) / 2 + 0.5); limb(sh[0], sh[1], hx, hy, a, 1, W * 0.8, AKAD); noStroke(); fill(236, 196, 160); ellipse(hx, hy, W * 0.95, W * 0.95);
  robotSide(X(1.42), oy, h * 0.6, X(box12[0]) + 0.19 * k, hy, -1, 1); push(); translate(X(box12[0]) + 0.05 * k, hy); rotate((-tilt12 * Math.PI) / 180 * 0.6); plank(-0.03 * k, -0.075 * k, 0.24 * k, 0.15 * k, [214, 170, 116]); noFill(); stroke(120, 84, 50); strokeWeight(4); arc(-0.03 * k, 0, 0.08 * k, 0.11 * k, Math.PI / 2, (3 * Math.PI) / 2); pop();
  let B = best12; noFill(); stroke(...TETSUD); strokeWeight(2.5); ellipse(X(B[0]), Y(B[1]), 24, 24); line(X(B[0]) - 17, Y(B[1]), X(B[0]) + 17, Y(B[1])); line(X(B[0]), Y(B[1]) - 17, X(B[0]), Y(B[1]) + 17); sayTag(p.far > 0.01 ? 'とどかない' : p.cost < 1 ? '楽に受けとれる' : p.cost < 2.5 ? '少し無理をしている' : '無理な姿勢', nx, ny - 0.14 * s * k, p.cost < 1 ? TETSUD : AKAD); say('横から見た図　青 = 楽、赤 = 無理　＋ = いちばん楽な所', x + 16, y + 26, INK, 13);
  let tx = x + w - 196, ty = y + 40, tw = 180, th = 144; noStroke(); fill(...CHALK); rect(tx - 6, ty - 6, tw + 12, th + 34, 8); for (let j = 0, q = 0; j < 24; j++) for (let i = 0; i < 30; i++, q++) { fill(...heat12(map12.top[q])); rect(tx + (i / 30) * tw, ty + (j / 24) * th, tw / 30 + 0.6, th / 24 + 0.6); } let U = (m) => tx + ((m - 0.1) / 0.9) * tw, V = (z) => ty + ((z + 0.6) / 1.2) * th; fill(...AKA); ellipse(tx + 2, V(0), 24, 74 * s); stroke(...AKAD); strokeWeight(9); line(tx + 3, V(p.sz), U(box12[0]), V(box12[2])); noStroke(); fill(214, 170, 116); rect(U(box12[0]) - 6, V(box12[2]) - 10, 26, 20, 3); say('上から見た図（' + (side12x > 0 ? '右手' : '左手') + '）', tx + tw / 2, ty + th + 20, INK, 13, CENTER); drawChips(['ロボットが楽な所', '人が楽な所'], way12, x + 14, y + h - 40); frame12.top = [tx, ty, tw, th];
}
function side12(x, y, w, h, p) {
  sheet(x, y, w, h, '負担の点（低いほど楽）'); say(fmtN(p.cost, 1), x + w - 18, y + 34, p.cost < 1 ? TETSUD : AKAD, 28, RIGHT); [['腰の曲げ', p.f * 57.3], ['腕の上がり', p.up], ['ひじの曲がり', p.bend], ['手首のずれ', Math.abs(clampv(p.wrist, -90, 90))], ['横へのひねり', Math.abs(p.az)]].forEach((r, i) => { let Y = y + 70 + i * 30; say(r[0], x + 16, Y, INK, 13); say(fmtN(r[1], 0) + '°', x + 152, Y, DIMC, 13, RIGHT); hbar(x + 164, Y - 12, w - 232, 13, p.parts[i] / 3, p.parts[i] > 0.6 ? AKA : TETSU); say(fmtN(p.parts[i], 1), x + w - 18, Y, INK, 13, RIGHT); });
  let g = { x: x + 40, y: y + 262, w: w - 60, h: h * 0.22, x0: 0.5, x1: 1.8, y0: 0, y1: 6 }, ys = rangeN(66).map((i) => 0.5 + i * 0.02); plotAxes(g, '渡す高さ（m）', '点', [0.6, 0.9, 1.2, 1.5, 1.8], [0, 2, 4, 6]); let key12 = size12.toFixed(2) + side12x + best12[0].toFixed(3); if (!map12.cut || map12.cut.k !== key12) map12.cut = { k: key12, v: ys.map((q) => Math.min(6.1, pose12(best12[0], q, best12[2], size12, side12x, null).cost)) }; drawCurve(g, map12.cut.v, TETSU, 3, ys); dashLine(gX(g, best12[1]), g.y, gX(g, best12[1]), g.y + g.h, OUDO, 2.5); say('いちばん楽 ' + fmtN(best12[1]) + ' m', Math.min(gX(g, best12[1]) + 6, g.x + g.w - 124), g.y + 18, OUDOD, 13); noStroke(); fill(...AKA); ellipse(gX(g, box12[1]), g.y + g.h - 6, 12, 12);
  let yy = g.y + g.h + 76; drawKnob('size', x + 20, yy, w - 40, size12, 0.8, 1.2, '体の大きさ', fmtN(size12) + ' 倍'); say('使う手（H）：' + (side12x > 0 ? '右' : '左') + '　　箱の向き（T）：' + (fit12 ? '手首に合わせる' : 'そのまま'), x + 16, yy + 34, INK, 13); sayBox('大きさの倍率は、模型の骨組みをのばすだけのもの。', x + 16, yy + 58, w - 32, DIMC, 13);
}
function setSize12(v) { size12 = clampv(Math.round(v * 50) / 50, 0.8, 1.2); remap12(); }
function mousePressed() { let c = chipHit(); if (c >= 0) { way12 = c; autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); return false; } if (frame12 && inBox(mouseX, mouseY, frame12.top)) held12 = 2; else if (frame12 && mouseX > 30 && mouseX < 30 + width * 0.63 && mouseY > 82 && mouseY < height - 100) held12 = 1; if (held12) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'size') setSize12(knobValue('size')); else if (held12 === 1) { way12 = 2; box12[0] = clampv((mouseX - frame12.ox) / frame12.k, 0.12, 1); box12[1] = clampv((frame12.oy - mouseY) / frame12.k, 0.3, 1.9); } else if (held12 === 2) { way12 = 2; let t = frame12.top; box12[0] = clampv(0.1 + ((mouseX - t[0]) / t[2]) * 0.9, 0.12, 1); box12[2] = clampv(-0.6 + ((mouseY - t[1]) / t[3]) * 1.2, -0.6, 0.6); } return false; }
function mouseReleased() { held12 = 0; knobHeld = null; }
function keyPressed() {
  if (commonKey('ergonomic-pose', restart12)) return false; if (key === '1' || key === '2') way12 = +key - 1; else if (key === 'h' || key === 'H') { side12x = -side12x; box12[2] = -box12[2]; remap12(); } else if (key === 't' || key === 'T') fit12 = !fit12; else if (key === RIGHT_ARROW) setSize12(size12 + 0.04); else if (key === LEFT_ARROW) setSize12(size12 - 0.04); else return false; autoOn = false; return false;
}

// やってみよう
// 1. 箱をドラッグして、点が 1 より小さい所をさがそう。床の近くでは、どの数字が大きくなる？
// 2. 体の大きさを変えると、いちばん楽な高さは何 cm 動く？ 机の高さは、だれに合わせる？
// 3. T で箱の向きをそのままにすると、どの数字がふえる？
// 4. LOAD12 の重みを、自分が大事だと思うように変えよう。だれが、この重みを決めるべき？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let B = find12(1, 1), L = find12(1, -1), c0 = pose12(B[0], B[1], B[2], 1, 1, null).cost, lo = 1e9; for (let x = 0.12; x < 1; x += 0.05) for (let y = 0.4; y < 1.9; y += 0.06) for (let z = -0.5; z <= 0.5; z += 0.1) lo = Math.min(lo, pose12(x, y, z, 1, 1, null).cost);
  check('さがした場所は、細かい格子のどこよりも楽（ずれ 0.02 以内）', c0 <= lo + 0.02); check('右手と左手は、鏡うつし', near(B[0], L[0], 0.01) && near(B[1], L[1], 0.01) && near(B[2], -L[2], 0.01) && [[0.4, 1, 0.1], [0.6, 1.5, -0.3], [0.3, 0.6, 0.4]].every((q) => near(pose12(q[0], q[1], q[2], 1, 1, 20).cost, pose12(q[0], q[1], -q[2], 1, -1, 20).cost, 1e-9)));
  let G = []; for (let x = 0.25; x < 0.6; x += 0.1) for (let y = 0.8; y < 1.6; y += 0.1) G.push(pose12(x, y, 0.2, 1, 1, null)); check('とどく所では、肩から手までの長さが、2 本の腕の長さと合う', G.every((p) => p.far > 0 || (p.bend >= 0 && p.bend <= 180))); check('手首に合わせた向きが、いちばん楽', [[0.4, 1], [0.5, 1.4], [0.35, 0.7]].every((q) => { let p = pose12(q[0], q[1], 0.2, 1, 1, null), a = pose12(q[0], q[1], 0.2, 1, 1, p.fore).cost; return near(a, p.cost, 1e-9) && [-60, -20, 25, 70].every((d) => pose12(q[0], q[1], 0.2, 1, 1, p.fore + d).cost > a); }));
  check('床の近くでは、腰を曲げることになる', pose12(0.4, 0.3, 0.2, 1, 1, null).f > 0.6 && pose12(B[0], B[1], B[2], 1, 1, null).f < 0.1); check('体が大きいと、楽な高さも高い', find12(0.85, 1)[1] < B[1] - 0.08 && B[1] < find12(1.15, 1)[1] - 0.08); check('ロボットが楽な所より、点が低い', c0 < 0.4 * pose12(EASY12[0], EASY12[1], EASY12[2], 1, 1, 70).cost); reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
let bgWood = null;
function woodBg() {                      // 作業台：ブナの板を横に並べる（大きさが変わったときだけ描き直す）
  if (!bgWood || bgWood.width !== width || bgWood.height !== height) {
    if (bgWood) bgWood.remove(); bgWood = createGraphics(width, height); let c = bgWood.drawingContext, q = 7; const nx = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < height; y += 92) { c.fillStyle = css(mixCol([238, 222, 196], [230, 210, 180], nx())); c.fillRect(0, y, width, 92); c.strokeStyle = 'rgba(176,136,92,0.13)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { let h = y + 6 + nx() * 80, a = 2 + nx() * 5, p = nx() * 7; c.beginPath(); for (let x = 0; x <= width; x += 24) c.lineTo(x, h + a * Math.sin(x / 170 + p)); c.stroke(); } c.fillStyle = 'rgba(120,86,50,0.22)'; c.fillRect(0, y + 90.5, width, 1.5); }
  }
  image(bgWood, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（木のだぼ 2 本 = 人とロボット）と、操作の説明
  noStroke(); fill(...AKA); rect(28, 20, 10, 25, 4); fill(...TETSU); rect(40, 20, 10, 25, 4); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(90, 60, 30, 50); rect(x + 3, y + 4, w, h, 7); fill(...CHALK); rect(x, y, w, h, 7);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
  stroke(...LINEC); strokeWeight(1); fill(247, 242, 230); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...CHALK); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...TETSU); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : TETSU)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 絵の道具：人・ロボット・板・矢印
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function wallBg(b, floorY) {             // 工房の壁と床。b = 窓、floorY = 床の高さ
  noStroke(); fill(246, 238, 222); rect(b[0], b[1], b[2], b[3]); stroke(228, 214, 190); strokeWeight(1); for (let x = b[0] + 46; x < b[0] + b[2]; x += 46) line(x, b[1], x, floorY); noStroke(); fill(...BUNA); rect(b[0], floorY, b[2], b[1] + b[3] - floorY); fill(...BUNAD, 120); rect(b[0], floorY, b[2], 3);
}
function elbowOf(x0, y0, x1, y1, a, bend) {   // 同じ長さ a の 2 本の腕で (x0, y0) と (x1, y1) をつなぐ、ひじの位置（bend = 曲がる向き ±1）
  let dx = x1 - x0, dy = y1 - y0, d = Math.max(1e-6, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, a * a - (d * d) / 4)); return [(x0 + x1) / 2 - (dy / d) * h * bend, (y0 + y1) / 2 + (dx / d) * h * bend];
}
function limb(x0, y0, x1, y1, a, bend, sw, col) { let e = elbowOf(x0, y0, x1, y1, a, bend); noFill(); stroke(...col); strokeWeight(sw); strokeJoin(ROUND); strokeCap(ROUND); beginShape(); vertex(x0, y0); vertex(e[0], e[1]); vertex(x1, y1); endShape(); return e; }
function personSide(x, y, s, hx, hy, dir, lean) {   // 人を横から。(x, y) = 足もと、s = 背の高さ、(hx, hy) = 手、dir = 向き ±1、lean = 前かがみ（ラジアン）
  lean = (lean || 0) * dir; let px = x, py = y - s * 0.47, sx = px + Math.sin(lean) * s * 0.33, sy = py - Math.cos(lean) * s * 0.33, qx = px + Math.sin(lean) * s * 0.46, qy = py - Math.cos(lean) * s * 0.46;
  stroke(92, 78, 72); strokeWeight(s * 0.075); strokeCap(ROUND); line(px, py, x - s * 0.06, y - 4); line(px, py, x + s * 0.06, y - 4); stroke(...AKA); strokeWeight(s * 0.15); line(px, py, sx, sy); noStroke(); fill(236, 196, 160); ellipse(qx, qy, s * 0.14, s * 0.15); fill(86, 62, 50); arc(qx, qy - s * 0.015, s * 0.155, s * 0.15, Math.PI, 2 * Math.PI);
  limb(sx, sy, hx, hy, Math.max(s * 0.2, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.055, AKAD); noStroke(); fill(236, 196, 160); ellipse(hx, hy, s * 0.065, s * 0.065);
}
function robotSide(x, y, s, hx, hy, dir, lit) {     // ロボットを横から：台・柱・2 本の腕・灯り。(x, y) = 床の上のまん中、dir = 腕の曲がる向き
  noStroke(); fill(...TETSUD); rect(x - s * 0.17, y - s * 0.12, s * 0.34, s * 0.12, s * 0.03); fill(...TETSU); rect(x - s * 0.075, y - s * 0.62, s * 0.15, s * 0.52, s * 0.03); let sx = x, sy = y - s * 0.6, e = limb(sx, sy, hx, hy, Math.max(s * 0.34, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.07, TETSU);
  noStroke(); fill(...TETSUD); rect(x - s * 0.11, y - s * 0.76, s * 0.22, s * 0.17, s * 0.04); fill(...(lit === 0 ? [150, 160, 168] : OUDO)); ellipse(x + (hx > x ? 1 : -1) * s * 0.04, y - s * 0.675, s * 0.07, s * 0.07); fill(...TETSUL); for (let q of [[sx, sy], e]) ellipse(q[0], q[1], s * 0.05, s * 0.05); fill(...TETSUD); rect(hx - s * 0.045, hy - s * 0.03, s * 0.09, s * 0.06, 3);
}
function plank(x, y, w, h, col) {        // 1 枚の木の板（木目つき）
  noStroke(); fill(90, 60, 30, 40); rect(x + 2, y + 3, w, h, 3); fill(...(col || BUNA)); rect(x, y, w, h, 3); let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(140,98,56,0.32)'; c.lineWidth = 1; let v = w < h, L = v ? h : w, D = v ? w : h, n = Math.max(1, Math.round(D / 9)); for (let i = 0; i < n; i++) { let q = ((i + 0.5) / n) * D; c.beginPath(); for (let u = 0; u <= L; u += 10) { let a = q + 1.6 * Math.sin(u / 28 + i * 1.7); if (v) c.lineTo(x + a, y + u); else c.lineTo(x + u, y + a); } c.stroke(); } c.restore();
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || CHALK)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKAD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
