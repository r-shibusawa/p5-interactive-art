// ============================================
// 02 押して直す ─ お茶を運ぶロボットの道すじを、人がひょいと押す。「じゃま」として受け流して元の道にもどる？ それとも「望みを教えてくれた」と受けとる？
// 道 = いちばん安い道（まっすぐでなめらかなほど安く、いやな物の近くほど高い）。押されて動いた道と、もとの道の特徴の差のぶんだけ、「近づきたくなさ」の重みを変えると、次の部屋からも道が変わる。
// 押したずれは、となりへ、遠いほど小さく広がる（はじめと行き先は動かない）。望みは合成の先生が決めたもの。見積もりの式と数は、この教材で決めた小さな模型。
// 1 望みを学ぶ　2 その場だけ　V 1 つの望みだけ直す　← → 学ぶ速さ　ドラッグ ロボットを押す　N 次の部屋　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const WIDE02 = 8, DEEP02 = 5, NP02 = 40, REACH02 = 0.75;   // 部屋（m）、道の点の数、★ 「近い」の広さ（m）
const LEARN02 = 9, PUSHK02 = 0.08, STIFF02 = 16;           // ★ 学ぶ速さ、押す強さ、道のかたさ
const WAY02 = ['望みを学ぶ', 'その場だけ'], THING02 = ['ねこ', '日だまり'];
let way02 = 0, single02 = false, rate02 = LEARN02, room02 = 1, sc02 = null, want02 = [0, 0], log02 = [], hist02 = [], view02 = null, drag02 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { way02 = 0; single02 = false; rate02 = LEARN02; log02 = [[], []]; begin02(); }
function begin02() { room02 = 1; want02 = [0, 0]; log02[way02] = []; hist02 = [[0, 0]]; enter02(); }
function enter02() { let q = makeRoom02(room02); q.path = plan02(q.a, q.b, want02, q.things, NP02); q.first = q.path; Object.assign(q, { at: 0, t: 0, pushes: 0, flash: 0, end: 0, trail: [] }); sc02 = q; }

// ---- 部屋と、いちばん安い道
function makeRoom02(n) { rngPush(n * 733); let s = rnd() < 0.5 ? 1 : -1, a = [0.5, 2.5 + 0.7 * (rnd() - 0.5)], b = [7.5, 2.5 + 0.7 * (rnd() - 0.5)], cx = 3 + 0.5 * rnd(), vx = 5.2 + 0.5 * rnd(), on = (x) => a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]), things = [[cx, on(cx) + s * (0.2 + 0.15 * rnd())], [vx, on(vx) - s * (0.45 + 0.25 * rnd())]]; rngPop(); return { a, b, things, s }; }
function closeness02(p, o) { let dx = p[0] - o[0], dy = p[1] - o[1]; return Math.exp(-(dx * dx + dy * dy) / (2 * REACH02 * REACH02)); }
function feats02(path, things) { return things.map((o) => meanOf(path.map((p) => closeness02(p, o)))); }   // 特徴 = 道ぜんたいの「近さ」の平均（ねこ、日だまり）
function spread02(U) {                   // となりとつながる行列（2, −1, −1）を解く：1 点を押すと、まわりもついてくる。両はしは動かない
  let n = U.length, c = new Array(n), d = new Array(n); for (let i = 0; i < n; i++) { let m = 2 + (i ? c[i - 1] : 0); c[i] = -1 / m; d[i] = (U[i] + (i ? d[i - 1] : 0)) / m; } for (let i = n - 2; i >= 0; i--) d[i] -= c[i] * d[i + 1]; return d;
}
function bend02(path, F) { let n = path.length, dx = spread02(F.slice(1, n - 1).map((f) => f[0])), dy = spread02(F.slice(1, n - 1).map((f) => f[1])); return path.map((p, i) => (i === 0 || i === n - 1 ? p.slice() : [p[0] + dx[i - 1], p[1] + dy[i - 1]])); }
function costOf02(path, w, things) { let s = 0, n = path.length - 1; for (let i = 1; i <= n; i++) s += (path[i][0] - path[i - 1][0]) ** 2 + (path[i][1] - path[i - 1][1]) ** 2; let f = feats02(path, things); return (STIFF02 * n * s) / 1600 + w[0] * f[0] + w[1] * f[1]; }   // 道の値段
function plan02(a, b, w, things, n) {    // 値段の坂をくだる（1 歩ごとに、その行列でならす）
  let path = rangeN(n + 1).map((i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]), K = (STIFF02 * n) / 800; if (w[0] + w[1] < 1e-9) return path;
  for (let it = 0; it < 120; it++) { let F = path.map((p, i) => { let g = [0, 0]; if (i && i < n) { things.forEach((o, j) => { let c = (w[j] * closeness02(p, o)) / (REACH02 * REACH02 * (n + 1)); g[0] += c * (p[0] - o[0]); g[1] += c * (p[1] - o[1]); }); for (let d of [0, 1]) g[d] += K * (path[i - 1][d] + path[i + 1][d] - 2 * p[d]); } return [(0.3 * g[0]) / K, (0.3 * g[1]) / K]; }); path = bend02(path, F); } return path;
}
function shove02(path, i, f) { let F = path.map(() => [0, 0]); F[i] = f; return bend02(path, F); }   // 道の i 番目の点を、f の向きに押す
function learn02(w, before, after, things, rate, single) {   // 近さがへったぶんだけ、「近づきたくなさ」をふやす（ふえたら、へらす）
  let p = feats02(before, things), q = feats02(after, things), d = p.map((v, j) => v - q[j]); if (single) { let k = Math.abs(d[0]) >= Math.abs(d[1]) ? 0 : 1; d = d.map((v, j) => (j === k ? v : 0)); } return w.map((v, j) => clampv(v + rate * d[j], 0, 3));
}
function closest02(path, o) { let b = 0, m = 1e9; path.forEach((p, i) => { let d = Math.hypot(p[0] - o[0], p[1] - o[1]); if (d < m) { m = d; b = i; } }); return [b, m]; }   // いちばん近い点の番号と、距離

const GAP02 = 0.85;                      // ★ 先生（合成）の望み：ねこから 0.85 m より近い道は、押す。日だまりは気にしない
function push02(i, f) {
  let q = sc02, k = Math.floor(q.at), here = place02(q.path, q.at), rest = [here].concat(q.path.slice(k + 1)); if (rest.length < 6) return; i = clampv(i - k, 1, rest.length - 2); let after = shove02(rest, i, f); if (way02 === 0) want02 = learn02(want02, rest, after, q.things, rate02, single02);
  q.path = q.path.slice(0, k).concat(way02 === 0 && want02[0] + want02[1] > 0.02 ? plan02(here, q.b, want02, q.things, rest.length - 1) : after); q.at = k; q.pushes++; q.flash = 1; q.shoveAt = after[i]; q.dir = f; hist02.push(want02.slice()); if (hist02.length > 40) hist02.shift();
}
function place02(path, at) { let i = Math.min(path.length - 2, Math.floor(at)), u = at - i; return [path[i][0] + (path[i + 1][0] - path[i][0]) * u, path[i][1] + (path[i + 1][1] - path[i][1]) * u]; }
function tick02(dt) {
  let q = sc02; q.t += dt; q.flash = Math.max(0, q.flash - dt * 0.7); if (q.t < 0.6) return; if (q.at < NP02) {
    q.at = Math.min(NP02, q.at + dt * 7); q.trail.push(place02(q.path, q.at)); if (autoOn && q.flash < 0.5) { let c = closest02(q.path, q.things[0]); if (c[1] < GAP02 && c[0] > q.at + 1 && c[0] - q.at < 9) push02(c[0], [0, -q.s * PUSHK02]); } if (q.at >= NP02) { log02[way02].push(q.pushes); if (log02[way02].length > 8) log02[way02].shift(); }
  } else { q.end += dt; if (q.end > 0.9) { room02++; if (autoOn && room02 > 6) { way02 = 1 - way02; begin02(); } else enter02(); } }
}
function draw() {
  tick02(frameSec()); roomBg(); hudTitle('押して直す', '1 望みを学ぶ　2 その場だけ　V 1 つの望みだけ直す　← → 学ぶ速さ　ドラッグ ロボットを押す　N 次の部屋　A 自動　R はじめから　S 画像を保存'); drawChips(WAY02, way02, 30, 84); say('直しかた：' + (single02 ? 'いちばん変わった望み 1 つだけ' : '変わった望みを全部') + '（V）', 262, 103, CLAYD, 14);
  let w = width - 60, h = height - 164, wl = w * 0.62; floor02(30, 122, wl, h); side02(30 + wl + 16, 122, w - wl - 16, h); say('先生も部屋も合成。重みの変え方は、この教材で決めた小さな模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function floor02(x, y, w, h) {
  let k = Math.min(w / WIDE02, h / DEEP02), v = { k, x: x + (w - WIDE02 * k) / 2, y: y + (h - DEEP02 * k) / 2 }, P = (p) => [v.x + p[0] * k, v.y + p[1] * k], q = sc02, c = drawingContext; view02 = v; clipBox(x, y, w, h, 10, () => {
    let s = k * 0.5; noStroke(); for (let j = 0; j * s < h; j++) { fill(...(j % 2 ? [238, 217, 182] : [232, 209, 172])); rect(x, y + j * s, w, s + 1); fill(206, 178, 138); for (let i = 0; i < 5; i++) rect(x + (i * 1.9 + (j % 3) * 0.6) * k, y + j * s, 1.5, s); }
    for (let j of [0, 1]) if (want02[j] > 0.02) { let o = P(q.things[j]), g = c.createRadialGradient(o[0], o[1], 0, o[0], o[1], 1.8 * k), t = j ? COB : CLAY; g.addColorStop(0, css(t, 0.55 * Math.min(1, want02[j] / 2))); g.addColorStop(1, css(t, 0)); c.save(); c.fillStyle = g; c.fillRect(o[0] - 2 * k, o[1] - 2 * k, 4 * k, 4 * k); c.restore(); }
    let o = P(q.things[0]); noFill(); stroke(...CLAYD); strokeWeight(1.5); c.setLineDash([5, 6]); ellipse(o[0], o[1], 2 * GAP02 * k, 2 * GAP02 * k); c.setLineDash([]); sunny02(...P(q.things[1]), k * 0.8); cat02(o[0], o[1], k * 0.55); shelf02(x + 0.9 * k, y + 0.5 * k, 2.6 * k, 0.36 * k, 14); shelf02(x + 4.4 * k, y + h - 0.85 * k, 2 * k, 0.36 * k, 11); plant02(x + w - 0.6 * k, y + 0.7 * k, 0.6 * k); plant02(x + 0.6 * k, y + h - 1 * k, 0.6 * k); let b = P(q.b); deskTop(b[0] - 0.05 * k, b[1] - 0.6 * k, 0.9 * k, 1.2 * k);
    c.setLineDash([4, 7]); stroke(...ASH); strokeWeight(2.5); polyline(q.first.map(P)); c.setLineDash([]); stroke(...COB, 90); strokeWeight(9); polyline(q.trail.map(P)); stroke(...COB, 170); strokeWeight(4); polyline(q.path.slice(Math.floor(q.at)).map(P)); let r = P(place02(q.path, q.at)), m = P(place02(q.path, Math.min(NP02, q.at + 1))); botTop(r[0], r[1], q.at >= NP02 ? 0 : Math.atan2(m[1] - r[1], m[0] - r[0]), k * 0.62, 1); blob(r[0] - k * 0.06, r[1], k * 0.2, k * 0.2, MUST);
    if (q.flash > 0) { let e = P(q.shoveAt), d = Math.sign(q.dir[1]) || 1; manTop(e[0] - 0.2 * k, e[1] - d * k * (1.1 - 0.35 * (1 - q.flash)), (d * Math.PI) / 2, k * 0.62, NENDO[0]); arrowTo(e[0], e[1] - d * k * 0.45, e[0], e[1] + d * k * 0.3, CLAY, 7, 20); bubble(way02 === 0 ? 'はなれてほしいんだな' : '押された。今回だけ、よけよう', r[0], r[1] - k * 0.36, INK, PAPER, 15, r[0] < x + w * 0.35 ? 0.8 : 0); }
    if (drag02) arrowTo(drag02[0], drag02[1], mouseX, mouseY, CLAY, 7, 20); if (q.at >= NP02) bubble(q.pushes ? q.pushes + ' 回 押された' : '押されずに着いた', b[0] - 0.4 * k, b[1] - 0.4 * k, q.pushes ? INK : OKC, PAPER, 16, -0.4); say('部屋 ' + room02, x + 16, y + 28, INK, 18); say('灰色の点線 = この部屋に入ったときの計画', x + 16, y + h - 14, DIMC, 13);
  });
}
function cat02(x, y, s) { let c = [226, 166, 96]; noStroke(); fill(70, 44, 24, 40); ellipse(x + 3, y + 6, s * 1.25, s); blob(x, y, s * 1.15, s * 0.92, c); limb([[x + s * 0.5, y + s * 0.1], [x + s * 0.3, y + s * 0.42], [x - s * 0.15, y + s * 0.4]], s * 0.16, c); noStroke(); fill(196, 128, 66); triangle(x - s * 0.5, y - s * 0.12, x - s * 0.52, y - s * 0.5, x - s * 0.28, y - s * 0.34); triangle(x - s * 0.14, y - s * 0.34, x + s * 0.06, y - s * 0.5, x + s * 0.05, y - s * 0.1); blob(x - s * 0.22, y - s * 0.12, s * 0.62, s * 0.5, mixCol(c, [255, 250, 230], 0.25)); say('z z', x + s * 0.5, y - s * 0.42, DIMC, 14); }
function sunny02(x, y, s) { noStroke(); for (let i of [0, 1]) for (let j of [0, 1]) { let u = x + (i - 1) * s * 0.66, q = y + (j - 1) * s * 0.52 + 2; fill(255, 246, 190, 200); beginShape(); vertex(u + 3 + j * s * 0.16, q); vertex(u + s * 0.62 + j * s * 0.16, q); vertex(u + s * 0.62 + (j + 1) * s * 0.16, q + s * 0.48); vertex(u + 3 + (j + 1) * s * 0.16, q + s * 0.48); endShape(CLOSE); } }   // 窓からの日だまり
function shelf02(x, y, w, h, n) { noStroke(); fill(70, 44, 24, 40); rect(x + 4, y + 5, w, h, 5); fill(...WOOD); rect(x, y, w, h, 5); let hor = w > h; for (let i = 0; i < n; i++) { fill(...NENDO[(i * 5) % 6]); if (hor) rect(x + 6 + (i * (w - 12)) / n, y + 6, (w - 12) / n - 2, h - 12, 2); else rect(x + 6, y + 6 + (i * (h - 12)) / n, w - 12, (h - 12) / n - 2, 2); } }
function plant02(x, y, s) { noStroke(); fill(70, 44, 24, 40); ellipse(x + 4, y + 6, s * 1.3, s * 1.2); blob(x, y, s * 0.8, s * 0.8, CLAY); for (let i = 0; i < 9; i++) blob(x + s * 0.4 * Math.cos(i * 2.4), y + s * 0.4 * Math.sin(i * 2.4), s * 0.5, s * 0.36, i % 2 ? MOSS : [140, 178, 104]); }
function side02(x, y, w, h) {
  board(x, y, w, h, 'ロボットが思う「近づきたくなさ」'); for (let j of [0, 1]) { let Y = y + 66 + j * 44; say(THING02[j] + (j ? '（先生は気にしない）' : '（先生は、いやがる）'), x + 20, Y, j ? CHB : CHR, 14); say(fmtN(want02[j]), x + w - 20, Y, CHALK, 15, RIGHT); hbar(x + 20, Y + 9, w - 40, 9, want02[j] / 3, j ? CHB : CHR, BOARDL); }
  let g = { x: x + 48, y: y + 186, w: w - 74, h: h * 0.2, x0: 0, x1: Math.max(8, hist02.length - 1), y0: 0, y1: 3 }; plotAxes(g, '押された回数 →', '重みの変化', [0, g.x1], [0, 1, 2, 3]); drawCurve(g, hist02.map((v) => v[0]), CHR, 3.5); drawCurve(g, hist02.map((v) => v[1]), CHB, 3);
  let g2 = { x: g.x, y: g.y + g.h + 74, w: g.w, h: h * 0.18, x0: 0, x1: 8, y0: 0, y1: 4 }, bw = g2.w / 8; plotAxes(g2, '', 'その部屋で押された回数', [], [0, 2, 4]); for (let m of [0, 1]) log02[m].forEach((n, i) => { noStroke(); fill(...(m ? CHY : CHG)); let Y = gY(g2, Math.min(4, n)) - 3; rect(g2.x + (i + 0.08 + m * 0.42) * bw, Y, bw * 0.38, g2.y + g2.h - Y, 2); }); for (let i = 1; i < 9; i++) say(i, g2.x + (i - 0.5) * bw, g2.y + g2.h + 17, CHALKD, 12, CENTER); legend(x + 24, g2.y + g2.h + 40, [[CHG, '望みを学ぶ'], [CHY, 'その場だけ']]); say('学ぶ速さ ' + rate02, x + w - 20, g2.y + g2.h + 45, CHALK, 14, RIGHT); if (h > 600) sayBox('日だまりの側へ押されると、「日だまりは近くてもよい」とも学んでしまう（V でくらべる）。', x + 20, y + h - 50, w - 40, CHALKD, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way02 = c; autoOn = false; begin02(); } else if (inBox(mouseX, mouseY, [30, 122, (width - 60) * 0.62, height - 164])) { drag02 = [mouseX, mouseY]; autoOn = false; } return false; }
function mouseReleased() { if (drag02 && sc02.at < NP02) { let k = view02.k, d = [(mouseX - drag02[0]) / k, (mouseY - drag02[1]) / k], L = Math.hypot(d[0], d[1]), p = [(drag02[0] - view02.x) / k, (drag02[1] - view02.y) / k]; if (L > 0.05) { let s = Math.min(1, 1.2 / L) * PUSHK02; push02(Math.max(Math.floor(sc02.at) + 2, closest02(sc02.path, p)[0]), [d[0] * s, d[1] * s]); } } drag02 = null; return false; }
function keyPressed() {
  if (commonKey('physical-correction', restart02)) return false; if (key === '1' || key === '2') { way02 = +key - 1; begin02(); } else if (key === 'v' || key === 'V') { single02 = !single02; begin02(); } else if (key === RIGHT_ARROW) rate02 = Math.min(20, rate02 + 1); else if (key === LEFT_ARROW) rate02 = Math.max(0, rate02 - 1); else if (key === 'n' || key === 'N') { room02++; enter02(); } else return false; autoOn = false; return false;
}

// やってみよう
// 1. 自動デモで、緑（学ぶ）と黄（その場だけ）の棒をくらべよう。何部屋目から、押さなくてよくなる？
// 2. ← で学ぶ速さを 0 に、→ で 20 に。速すぎると、何が起こる？
// 3. 自分でドラッグして、日だまりからはなれることを教えよう
// 4. たまたまぶつかっただけの押しも、「望み」と思ってしまう。どう見分ける？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let R = rangeN(6).map((i) => makeRoom02(i + 1)), path = R.map((q) => plan02(q.a, q.b, [0, 0], q.things, NP02)), bent = R.map((q, i) => shove02(path[i], closest02(path[i], q.things[0])[0], [0, -q.s * PUSHK02])), same = (a, b) => a.every((p, i) => near(p[0], b[i][0], 1e-12) && near(p[1], b[i][1], 1e-12));
  check('押しても、道のはじめと行き先は動かない', bent.every((b, i) => same([b[0], b[NP02]], [path[i][0], path[i][NP02]]))); check('押した点がいちばん大きく、押した向きに動き、はしへ向かって小さくなる', bent.every((b, i) => { let c = closest02(path[i], R[i].things[0])[0], d = b.map((p, j) => (p[1] - path[i][j][1]) * -R[i].s); return argMax(d) === c && d[c] > 0.2 && d.every((v, j) => v >= -1e-12 && (j === 0 || (j <= c ? v >= d[j - 1] - 1e-12 : v <= d[j - 1] + 1e-12))); }));
  check('押す力 0 なら、道も望みも変わらない', R.every((q, i) => { let b = shove02(path[i], 15, [0, 0]), w = learn02([0.4, 0.2], path[i], b, q.things, 9, false); return same(b, path[i]) && near(w[0], 0.4, 1e-12) && near(w[1], 0.2, 1e-12); }));
  let w = R.map((q, i) => learn02([0.8, 0.8], path[i], bent[i], q.things, 9, false)); check('重みの変化は、特徴の変化とちょうど反対（ねこの近さがへったぶん、近づきたくなさがふえる）', w.every((v, i) => { let p = feats02(path[i], R[i].things), q = feats02(bent[i], R[i].things); return p[0] > q[0] && v[0] > 0.8 && near(v[0] - 0.8, 9 * (p[0] - q[0]), 1e-9); }));
  check('1 度押すと、まだ押されていない次の部屋でも、ねこからはなれる', R.every((_, i) => { let q = R[(i + 1) % 6], v = learn02([0, 0], path[i], bent[i], R[i].things, 9, false); return closest02(plan02(q.a, q.b, v, q.things, NP02), q.things[0])[1] > closest02(path[(i + 1) % 6], q.things[0])[1] + 0.1; }));
  check('重みをつけた計画は、まっすぐな道より安い', R.every((q, i) => costOf02(plan02(q.a, q.b, [2, 0.3], q.things, NP02), [2, 0.3], q.things) < costOf02(path[i], [2, 0.3], q.things) - 0.01));
  let one = learn02([0.8, 0.8], path[0], bent[0], R[0].things, 9, true); check('「1 つだけ」なら、日だまりの重みは変わらない。全部なら、ついでに変わる', one[1] === 0.8 && one[0] > 0.8 && Math.abs(w[0][1] - 0.8) > 0.005); check('学ぶ速さ 0 なら、押しても望みは同じ', learn02([0, 0], path[2], bent[2], R[2].things, 0, false).every((v) => v === 0)); reportSelfTest();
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
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
function roomBg() {                      // 教室：クリーム色の壁に、窓からの光
  background(...CREAM); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.7, height); g.addColorStop(0, 'rgba(255,252,240,0.9)'); g.addColorStop(1, 'rgba(228,206,170,0.55)'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと、操作の説明
  noStroke(); fill(...CLAY); ellipse(37, 33, 19, 17); fill(...COB); ellipse(43, 28, 9, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 58, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 白い画用紙（ttl = 見出し）
  noStroke(); fill(90, 66, 40, 34); rect(x + 3, y + 4, w, h, 10); fill(...PAPER); rect(x, y, w, h, 10); if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function board(x, y, w, h, ttl) {        // 黒板（木のわくつき）。上の文字はチョークの色で
  noStroke(); fill(90, 66, 40, 40); rect(x + 3, y + 4, w, h, 8); fill(...WOOD); rect(x, y, w, h, 8); fill(...BOARD); rect(x + 7, y + 7, w - 14, h - 14, 4);
  let c = drawingContext; c.save(); c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5; i++) { let q = y + 34 + ((h - 64) * i) / 4; c.moveTo(x + 30, q); c.lineTo(x + w - 36, q - 9); } c.stroke(); c.restore(); if (ttl) say(ttl, x + 20, y + 31, CHALK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) {   // 折り返す文字（行のはじめに 。や 、を置かない）
  let L = [''], z = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(z); textAlign(LEFT, BASELINE);
  for (let c of s) { let k = L.length - 1; if (c === '\n') L.push(''); else if (L[k] && textWidth(L[k] + c) > w && !'、。）」！？'.includes(c)) L.push(c); else L[k] += c; }
  L.forEach((t, i) => text(t, x, y + z * (0.9 + i * 1.5)));
}
function hbar(x, y, w, h, frac, col, back) { noStroke(); fill(...(back || LINEC)); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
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
// ---- 黒板のグラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  noStroke(); fill(255, 255, 255, 14); rect(g.x, g.y, g.w, g.h, 3); stroke(...CHALKD, 60); strokeWeight(1); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v)); stroke(...CHALKD); strokeWeight(1.5); line(g.x, g.y, g.x, g.y + g.h); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  noStroke(); fill(...CHALKD); textSize(12); textAlign(CENTER, TOP); for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 5); textAlign(RIGHT, CENTER); for (let v of yt) text(+v.toPrecision(4), g.x - 6, gY(g, v));
  say(xl, g.x + g.w, g.y + g.h + 33, CHALK, 13, RIGHT); say(yl, g.x, g.y - 9, CHALK, 13);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }   // 点が 2 つ以上あるときだけ折れ線を描く
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = []; for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items, ink) { textAlign(LEFT, CENTER); for (let [c, s] of items) { stroke(...c); strokeWeight(4); line(x, y, x + 18, y); noStroke(); fill(...(ink || CHALK)); textSize(13); text(s, x + 26, y); y += 20; } textAlign(LEFT, BASELINE); }   // items = [[色, 名前], …]
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { textSize(14); let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BOARD); else fill(...PAPER); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし。dark = 黒板の上
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? CHALKD : DIMC, 13); say(shown, x + w, y - 13, dark ? CHALK : INK, 14, RIGHT);
  stroke(...(dark ? BOARDL : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...(dark ? CHB : COB)); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CLAY : dark ? CHB : COB)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 粘土の絵：人とロボット（前から・上から）、ふきだし、机
const NENDO = [[204, 108, 70], [214, 150, 84], [150, 120, 96], [176, 126, 138], [130, 142, 104], [190, 170, 130]];   // 粘土の色（色に意味はない）
function blob(x, y, w, h, col, r) {       // 粘土のかたまり：影の側と、光の当たる側
  let c = drawingContext, g = c.createRadialGradient(x - w * 0.18, y - h * 0.24, Math.max(1, w * 0.05), x, y, Math.max(w, h) * 0.72), d = mixCol(col, [40, 24, 24], 0.28), l = mixCol(col, [255, 250, 235], 0.34); g.addColorStop(0, css(l)); g.addColorStop(0.55, css(col)); g.addColorStop(1, css(d)); c.save(); c.fillStyle = g; c.beginPath(); if (r === undefined) c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); else c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.restore();
}
function limb(pts, sw, col) { let c = drawingContext; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (let [q, k] of [[1, mixCol(col, [40, 24, 24], 0.25)], [0.62, mixCol(col, [255, 250, 235], 0.1)]]) { c.strokeStyle = css(k); c.lineWidth = sw * q; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.restore(); }   // 粘土のひも（うでなど）
function softShade(x, y, w, h) { noStroke(); fill(70, 44, 24, 26); ellipse(x, y, w * 1.15, h * 1.2); fill(70, 44, 24, 30); ellipse(x, y, w * 0.8, h * 0.8); }
function clayBot(x, y, s, o) {            // ロボット（前から）。(x, y) = 足もと、s = 高さ。o = { l, r（うで：0 = 下、1 = 横、2 = 上）, look（目の向き −1〜1）, lit, tilt }
  o = o || {}; let u = s / 100, L = o.l === undefined ? 0.35 : o.l, Q = o.r === undefined ? 0.35 : o.r, k = o.look || 0; softShade(x, y, 62 * u, 13 * u); push(); translate(x, y); rotate(o.tilt || 0);
  let arm = (d, v) => { let a = Math.PI / 2 - v * Math.PI / 2, ex = d * (22 + 14 * Math.cos(a)) * u, ey = (-48 + 14 * Math.sin(a)) * u; limb([[d * 20 * u, -48 * u], [ex, ey], [ex + d * 13 * Math.cos(a - 0.25) * u, ey + 13 * Math.sin(a - 0.25) * u]], 9 * u, COB); return [x + ex + d * 13 * Math.cos(a - 0.25) * u, y + ey + 13 * Math.sin(a - 0.25) * u]; };
  blob(0, -7 * u, 40 * u, 14 * u, [70, 66, 70], 7 * u); let hl = arm(-1, L), hr = arm(1, Q); blob(0, -34 * u, 44 * u, 46 * u, COB, 15 * u); blob(0, -73 * u, 50 * u, 32 * u, mixCol(COB, [255, 255, 255], 0.12), 13 * u); limb([[0, -88 * u], [0, -96 * u]], 3.5 * u, COB); blob(0, -98 * u, 8 * u, 8 * u, CLAY);
  noStroke(); fill(28, 34, 52); rect(-19 * u, -82 * u, 38 * u, 18 * u, 8 * u); fill(...mixCol([110, 130, 150], [255, 236, 160], o.lit === undefined ? 1 : o.lit)); ellipse((-8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); ellipse((8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); fill(...CREAM, 190); ellipse(0, -36 * u, 13 * u, 13 * u); pop(); return { hl, hr };   // 手の先の場所
}
function clayMan(x, y, s, col, o) {       // 粘土の人（前から。顔は描かない）。o は clayBot と同じ
  o = o || {}; col = col || NENDO[0]; let u = s / 100, h = {}; softShade(x, y, 52 * u, 12 * u); for (let [d, v, n] of [[-1, o.l === undefined ? 0.3 : o.l, 'hl'], [1, o.r === undefined ? 0.3 : o.r, 'hr']]) { let a = Math.PI / 2 - (v * Math.PI) / 2, ex = x + d * (15 + 15 * Math.cos(a)) * u, ey = y + (-54 + 15 * Math.sin(a)) * u, fx = ex + d * 12 * Math.cos(a - 0.2) * u, fy = ey + 12 * Math.sin(a - 0.2) * u; limb([[x + d * 13 * u, y - 54 * u], [ex, ey], [fx, fy]], 9 * u, mixCol(col, [40, 24, 24], 0.08)); h[n] = [fx, fy]; }
  noStroke(); blob(x, y - 32 * u, 38 * u, 62 * u, col, 18 * u); blob(x, y - 78 * u, 33 * u, 34 * u, mixCol(col, [255, 240, 220], 0.45)); return h;
}
function botTop(x, y, th, s, lit) {       // ロボット（上から）。s = 直径、三角の灯りが前
  noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s * 1.06, s); push(); translate(x, y); rotate(th); fill(60, 58, 64); rect(-s * 0.26, -s * 0.55, s * 0.52, s * 1.1, s * 0.1); pop(); blob(x, y, s, s, COB); push(); translate(x, y); rotate(th); noStroke(); fill(28, 34, 52); rect(s * 0.1, -s * 0.28, s * 0.22, s * 0.56, s * 0.1); fill(...mixCol([110, 130, 150], [255, 236, 160], lit === undefined ? 1 : lit)); ellipse(s * 0.21, -s * 0.13, s * 0.12, s * 0.12); ellipse(s * 0.21, s * 0.13, s * 0.12, s * 0.12); pop();
}
function manTop(x, y, th, s, col) { col = col || NENDO[0]; noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s, s); push(); translate(x, y); rotate(th); blob(0, 0, s * 0.56, s, col); blob(0, 0, s * 0.5, s * 0.5, mixCol(col, [255, 240, 220], 0.45)); noStroke(); fill(...mixCol(col, [40, 24, 24], 0.2)); triangle(s * 0.4, 0, s * 0.27, -s * 0.1, s * 0.27, s * 0.1); pop(); }   // 人（上から）
function bubble(s, x, y, col, bgc, sz, side) {   // ふきだし。(x, y) = 先。side = 1 なら右へ、−1 なら左へよせる
  sz = sz || 15; textSize(sz); let w = textWidth(s) + 24, h = sz + 18, bx = x - w / 2 + (side || 0) * (w / 2 - 18); noStroke(); fill(90, 66, 40, 30); rect(bx + 2, y - h - 7, w, h, 13); fill(...(bgc && bgc !== PAPER ? bgc : [255, 243, 212])); rect(bx, y - h - 9, w, h, 13); triangle(x - 6, y - 10, x + 6, y - 10, x, y); say(s, bx + 12, y - 9 - h / 2 + sz * 0.36, col || INK, sz);
}
function deskTop(x, y, w, h) { noStroke(); fill(90, 66, 40, 40); rect(x + 4, y + 6, w, h, 12); fill(...DESKD); rect(x, y, w, h, 12); fill(...DESK); rect(x, y, w, h - 7, 12); let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h - 7, 12); c.clip(); c.strokeStyle = 'rgba(150,110,66,0.17)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < h / 26; i++) { let q = y + 14 + i * 26; c.moveTo(x, q); c.bezierCurveTo(x + w * 0.3, q + 9, x + w * 0.6, q - 9, x + w, q + 4); } c.stroke(); c.restore(); }   // 木の机（上から）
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? CLAYD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
