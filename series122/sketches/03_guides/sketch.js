// ============================================
// 03 見えない定規 ─ 糸のこを、人とロボットが一緒に持つ。線から外れると、ロボットが線のほうへやさしく押しもどす。
// でも、人が線を外れたいときもある（板のふしをよけるとき）。定規の力は、線から離れると強くなり、さらに離れると弱くなって消える。だから逃げ出せる。
// 力は、線からの距離だけで決まる坂（位置エネルギー）から作る。だから、逃げ出すのにいる仕事には上限がある。手は、この教材で決めた模型。
// 動き：m v' = 手の力 + 定規の力 − c v。半陰的オイラー法、きざみ 1/600 秒。
// 1 定規なし　2 逃げられる　3 逃げられない　← → 強さ　ドラッグ 自分で引く　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const WAY03 = ['定規なし', '逃げられる', '逃げられない'], NEAR03 = 0.022, FAR03 = 0.06;   // ★ いちばん強い距離と、力が消える距離（m）
const M03 = 1.2, C03 = 18, HK03 = 130, DT03 = 1 / 600, SPEED03 = 0.13;   // ★ のこの重さ、ねばり、手のばね、手の速さ（m/秒）
const KNOT03 = [0.62, 0.325, 0.048];      // 板のふし：[x, y, 半径]（m）
let way03 = 0, firm03 = 320, saw03 = null, at03 = 0, clock03 = 0, left03 = 0, cut03 = [], held03 = false, seed03 = 3, view03 = null, force03 = [0, 0], done03 = [], shake03 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { way03 = 0; firm03 = 320; seed03 = 3; clock03 = 0; done03 = []; fresh03(); }
function fresh03() { at03 = 0.06; saw03 = { x: at03, y: rule03(at03), vx: 0, vy: 0 }; cut03 = []; left03 = 0; held03 = false; shake03 = tremor03(seed03); }

// ---- 引きたい線と、いちばん近い点
function rule03(x) { return 0.3 + 0.075 * Math.sin(5.2 * x) + 0.03 * Math.sin(11 * x + 1); }
const LINE03 = Array.from({ length: 481 }, (_, i) => [i / 400, 0.3 + 0.075 * Math.sin(5.2 * (i / 400)) + 0.03 * Math.sin(11 * (i / 400) + 1)]);
function nearest03(px, py) {             // 折れ線の上の、いちばん近い点 [x, y, 距離]
  let b = 1e9, q = null, i0 = clampv(Math.round(px * 400) - 40, 0, 479), i1 = clampv(i0 + 80, 1, 480); for (let i = i0; i < i1; i++) { let a = LINE03[i], c = LINE03[i + 1], dx = c[0] - a[0], dy = c[1] - a[1], u = clampv(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), x = a[0] + u * dx, y = a[1] + u * dy, d = (px - x) * (px - x) + (py - y) * (py - y); if (d < b) { b = d; q = [x, y]; } } return [q[0], q[1], Math.sqrt(b)];
}
// ---- 定規の強さ：距離 d のときの押しもどす力と、その坂の高さ
function push03(d, way, k) { return way === 0 ? 0 : d < NEAR03 || way === 2 ? k * d : d < FAR03 ? (k * NEAR03 * (FAR03 - d)) / (FAR03 - NEAR03) : 0; }
function hill03(d, way, k) { if (way === 0) return 0; if (way === 2 || d < NEAR03) return (k * d * d) / 2; let q = Math.min(d, FAR03), a = (k * NEAR03 * NEAR03) / 2, r = FAR03 - NEAR03; return a + (k * NEAR03 * (r * r - (FAR03 - q) * (FAR03 - q))) / (2 * r); }
function guide03(px, py, way, k) { let n = nearest03(px, py), f = push03(n[2], way, k); return n[2] < 1e-9 ? [0, 0] : [(f * (n[0] - px)) / n[2], (f * (n[1] - py)) / n[2]]; }
// ---- 合成の人：線をねらうが、手がずれる。ふしの近くでは、上へよけようとする
function tremor03(s) { rngPush(s); let a = rangeN(5).map(() => [rndRange(-1, 1), rndRange(4, 26), rndRange(0, 6.28)]); rngPop(); return a; }
function aim03(x, tr) { let y = rule03(x) + 0.018 * tr.reduce((s, q) => s + q[0] * Math.sin(q[1] * x + q[2]), 0), u = (x - KNOT03[0]) / 0.1; return y - 0.16 * Math.exp(-u * u * 1.6); }
function step03(s, tx, ty, way, k) { let g = guide03(s.x, s.y, way, k), fx = HK03 * (tx - s.x) + g[0] - C03 * s.vx, fy = HK03 * (ty - s.y) + g[1] - C03 * s.vy; s.vx += (fx / M03) * DT03; s.vy += (fy / M03) * DT03; s.x = clampv(s.x + s.vx * DT03, 0, 1.2); s.y = clampv(s.y + s.vy * DT03, 0.02, 0.62); return g; }
function hit03(cut) { return cut.some((p) => Math.hypot(p[0] - KNOT03[0], p[1] - KNOT03[1]) < KNOT03[2]); }
function rough03(cut) { let a = cut.filter((p) => Math.abs(p[0] - KNOT03[0]) > 0.24).map((p) => nearest03(p[0], p[1])[2]); return meanOf(a) * 1000; }   // ふしから離れた所での、線とのずれの平均（mm）

function draw() {
  let dt = frameSec(); clock03 += dt; left03 += dt; let n = 0; while (left03 >= DT03 && n++ < 80) { left03 -= DT03; if (at03 > 1.16) { if (!held03) finish03(); break; } let tx, ty; if (held03) { tx = clampv(unX(view03, mouseX), 0, 1.2); ty = clampv(unY(view03, mouseY), 0.02, 0.62); at03 = Math.max(at03, saw03.x); } else { at03 += SPEED03 * DT03; tx = at03; ty = aim03(at03, shake03); } force03 = step03(saw03, tx, ty, way03, firm03); if (n % 5 === 0) { let e = cut03[cut03.length - 1]; if (!e || Math.hypot(saw03.x - e[0], saw03.y - e[1]) > 0.003) cut03.push([saw03.x, saw03.y]); } }
  let h = height - 130, b = [30, 82, width * 0.63, h]; woodBg(); hudTitle('見えない定規', '1 定規なし　2 逃げられる　3 逃げられない　← → 強さ　ドラッグ 自分で引く　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene03(b)); side03(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('手のずれ方は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function finish03() { done03.push([way03, rough03(cut03), hit03(cut03)]); if (done03.length > 6) done03.shift(); if (autoOn) way03 = (way03 + 1) % 3; if (way03 === 0) seed03++; fresh03(); }
function scene03(b) {
  let v = (view03 = fitView([b[0] + 10, b[1] + 10, b[2] - 20, b[3] - 20], 1.2, 0.64)); noStroke(); fill(232, 214, 184); rect(...b); plank(mX(v, 0), mY(v, 0), 1.2 * v.k, 0.64 * v.k, [232, 206, 166]);
  if (way03 > 0) { drawingContext.lineCap = 'round'; for (let [r, a] of way03 === 1 ? [[FAR03, 34], [NEAR03, 60]] : [[0.12, 22], [FAR03, 34], [NEAR03, 60]]) { stroke(...TETSU, a); strokeWeight(2 * r * v.k); polyline(LINE03.filter((_, i) => i % 8 === 0).map((p) => [mX(v, p[0]), mY(v, p[1])])); } }
  let kx = mX(v, KNOT03[0]), ky = mY(v, KNOT03[1]); noStroke(); for (let i = 0; i < 5; i++) { fill(...mixCol([168, 116, 70], [92, 56, 32], i / 4)); ellipse(kx, ky, 2 * KNOT03[2] * v.k * (1 - i * 0.18), 2 * KNOT03[2] * v.k * (1 - i * 0.2)); } say('ふし（かたい）', kx, ky + KNOT03[2] * v.k + 20, INK, 13, CENTER);
  drawingContext.setLineDash([8, 7]); stroke(...INK, 150); strokeWeight(2); polyline(LINE03.filter((_, i) => i % 6 === 0).map((p) => [mX(v, p[0]), mY(v, p[1])])); drawingContext.setLineDash([]); drawingContext.lineCap = 'round'; stroke(84, 52, 28); strokeWeight(6); polyline(cut03.map((p) => [mX(v, p[0]), mY(v, p[1])]));
  let x = mX(v, saw03.x), y = mY(v, saw03.y), tx = held03 ? mouseX : mX(v, at03), ty = held03 ? mouseY : mY(v, aim03(at03, shake03)); limb(x + 0.16 * v.k, b[1] + b[3] + 40, x + 4, y + 22, 0.24 * v.k, -1, 30, AKA); limb(x + 0.3 * v.k, b[1] - 30, x + 8, y - 16, 0.2 * v.k, 1, 22, TETSU); noStroke(); fill(236, 196, 160); ellipse(x + 4, y + 18, 34, 30); fill(...TETSUD); rect(x - 9, y - 24, 32, 15, 5); fill(...BUNAD); rect(x - 8, y - 14, 18, 28, 6); fill(...CHALK); ellipse(x, y, 7, 7);
  noFill(); stroke(...AKA); strokeWeight(2); ellipse(tx, ty, 14, 14); if (Math.hypot(...force03) > 0.4) arrowTo(x, y, x + force03[0] * 7, y + force03[1] * 7, TETSUD, 5, 13); drawChips(WAY03, way03, b[0] + 14, b[1] + b[3] - 42); say('赤い輪 = 手が行きたい所　青い矢印 = 定規の力', b[0] + 14, b[1] + 26, INK, 13);
}
function side03(x, y, w, h) {
  sheet(x, y, w, h, '線からの距離と、もどす力'); let g = { x: x + 40, y: y + 56, w: w - 58, h: h * 0.25, x0: 0, x1: 100, y0: 0, y1: 20 }, ds = rangeN(101).map((i) => i / 1000), xs = rangeN(101); plotAxes(g, '線からの距離（mm）', '力（N）', [0, 25, 50, 75, 100], [0, 5, 10, 15, 20]); [1, 2].forEach((q) => drawCurve(g, ds.map((d) => push03(d, q, firm03)).filter((v) => v <= 20), q === way03 ? TETSU : LINEC, q === way03 ? 4 : 2, xs)); let d = nearest03(saw03.x, saw03.y)[2]; noStroke(); fill(...AKA); ellipse(gX(g, d * 1000), gY(g, push03(d, way03, firm03)), 12, 12);
  let yy = g.y + g.h + 58; say(way03 === 0 ? '定規の力はない' : way03 === 1 ? '逃げ出すのにいる仕事 ' + fmtN(hill03(1, 1, firm03), 2) + ' J（上限）' : '離れるほど強い。逃げ出せない', x + 16, yy, TETSUD, 14); yy += 42; drawKnob('firm', x + 20, yy, w - 40, firm03, 100, 900, '定規の強さ', fmtN(firm03, 0) + ' N/m'); yy += 44; say('引き終わった線', x + 16, yy, INK, 15); say('ずれ', x + w - 112, yy, DIMC, 13, RIGHT); say('ふし', x + w - 20, yy, DIMC, 13, RIGHT);
  if (!done03.length) say('1 本目を引いている…', x + 16, yy + 28, DIMC, 13); done03.slice(-Math.max(1, Math.floor((y + h - yy - 80) / 25))).forEach((q, i) => { let Y = yy + 28 + i * 25; say(WAY03[q[0]], x + 16, Y, INK, 13); say(fmtN(q[1], 1) + ' mm', x + w - 112, Y, INK, 13, RIGHT); say(q[2] ? '当たった' : 'よけた', x + w - 20, Y, q[2] ? AKAD : OKC, 13, RIGHT); }); sayBox('ずれ = ふしから離れた所の平均。強すぎる定規は、人の「よけたい」も消してしまう。', x + 16, y + h - 44, w - 32, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way03 = c; fresh03(); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); return false; } if (view03 && mouseX < 30 + width * 0.63 && mouseY > 82 && mouseY < height - 48) { autoOn = false; fresh03(); held03 = true; saw03.x = clampv(unX(view03, mouseX), 0, 1.2); saw03.y = clampv(unY(view03, mouseY), 0.02, 0.62); at03 = saw03.x; } return false; }
function mouseDragged() { if (knobHeld === 'firm') firm03 = knobValue('firm'); return false; }
function mouseReleased() { if (held03) { held03 = false; at03 = clampv(saw03.x, 0.02, 1.16); } knobHeld = null; }
function keyPressed() {
  if (commonKey('guides', restart03)) return false; if (key >= '1' && key <= '3') { way03 = +key - 1; fresh03(); autoOn = false; return false; }
  if (key === RIGHT_ARROW) firm03 = Math.min(900, firm03 + 40); else if (key === LEFT_ARROW) firm03 = Math.max(100, firm03 - 40); else return false; autoOn = false; return false;
}

// やってみよう
// 1. ドラッグで、線をなぞってみよう。1 と 2 で、手の感じは画面のどこに出る？
// 2. 2 で強さを上げていくと、いつから、ふしをよけられなくなる？
// 3. FAR03 を 0.12 にすると、「逃げられる」はどう変わる？
// 4. 手術、習字、自転車の補助輪。逃げ出せないほうがよい場面は、あるだろうか？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let K = 320, ds = rangeN(100).map((i) => i / 1000); check('線の上では、定規の力は 0', [0.1, 0.4, 0.7, 1].every((x) => { let q = LINE03[Math.round(x * 400)]; return [1, 2].every((w) => Math.hypot(...guide03(q[0], q[1], w, K)) < 1e-6); }));
  check('力はいつも、線へもどる向き', ds.slice(5, 55).every((d) => { let x = 0.3, y = rule03(x) - d, g = guide03(x, y, 1, K), n = nearest03(x, y); return g[0] * (n[0] - x) + g[1] * (n[1] - y) > 0; })); check('力 = 坂のかたむき（数値微分と同じ）', [1, 2].every((w) => ds.slice(1).every((d) => Math.abs(d - NEAR03) < 0.002 || Math.abs(d - FAR03) < 0.002 || near((hill03(d + 1e-6, w, K) - hill03(d - 1e-6, w, K)) / 2e-6, push03(d, w, K), 1e-4))));
  let walk = (p, q, w) => { let s = 0, N = 4000; for (let i = 0; i < N; i++) { let u = (i + 0.5) / N, x = p[0] + (q[0] - p[0]) * u + 0.03 * Math.sin(6 * Math.PI * u), y = p[1] + (q[1] - p[1]) * u, u0 = i / N, u1 = (i + 1) / N, dx = (q[0] - p[0]) / N + 0.03 * (Math.sin(6 * Math.PI * u1) - Math.sin(6 * Math.PI * u0)), dy = (q[1] - p[1]) / N, g = guide03(x, y, w, K); s -= g[0] * dx + g[1] * dy; } return s; };
  let a = LINE03[160], top = hill03(1, 1, K); check('逃げ出すのにいる仕事は、どの道でも坂の高さと同じ', [[0.4, 0.2], [0.55, 0.25], [0.3, 0.55]].every((q) => near(walk(a, q, 1), hill03(nearest03(q[0], q[1])[2], 1, K), 0.01 * top + 1e-3))); check('逃げられる定規の坂には上限があり、もう一方にはない', near(hill03(0.5, 1, K), top, 1e-12) && hill03(0.5, 2, K) > 20 * top);
  let run = (w, s) => { let q = { x: 0.06, y: rule03(0.06), vx: 0, vy: 0 }, tr = tremor03(s), cut = []; for (let t = 0.06; t < 1.16; t += SPEED03 * DT03) { step03(q, t, aim03(t, tr), w, K); if (!cut.length || q.x - cut[cut.length - 1][0] > 0.004) cut.push([q.x, q.y]); } return [rough03(cut), hit03(cut)]; }, S = [3, 4, 5].map((s) => [0, 1, 2].map((w) => run(w, s)));
  check('定規があると、線とのずれがへる', S.every((r) => r[1][0] < 0.6 * r[0][0])); check('逃げられる定規だけが、助けながら、ふしをよけられる', S.every((r) => !r[0][1] && !r[1][1] && r[2][1])); reportSelfTest();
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
// ---- 上から見る床：v = { x, y, k }。(x, y) = 床の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 床（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function personTop(x, y, th, s, col) {   // 人を上から：肩（エプロンの赤）と頭。明るい三角が前。s = 肩はば（画素）
  push(); translate(x, y); rotate(th); noStroke(); fill(90, 60, 30, 40); ellipse(4, 5, s * 0.62, s * 1.06); fill(...(col || AKA)); ellipse(0, 0, s * 0.56, s); fill(86, 62, 50); ellipse(0, 0, s * 0.46, s * 0.44); fill(255, 238, 212); triangle(s * 0.42, 0, s * 0.2, -s * 0.12, s * 0.2, s * 0.12); pop();
}
function robotTop(x, y, th, s, lit) {    // ロボットを上から：四角い台と、前の灯り
  push(); translate(x, y); rotate(th); noStroke(); fill(90, 60, 30, 40); rect(-s * 0.42, -s * 0.42, s, s, s * 0.16); fill(...TETSUD); rect(-s * 0.5, -s * 0.5, s, s, s * 0.16); fill(...TETSU); rect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8, s * 0.12); fill(...TETSUL); ellipse(0, 0, s * 0.42, s * 0.42); fill(...(lit === 0 ? [120, 130, 140] : OUDO)); rect(s * 0.28, -s * 0.2, s * 0.12, s * 0.4, 3); pop();
}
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
