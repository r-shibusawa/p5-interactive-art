// ============================================
// 11 息が合う 🔊 ─ 2 ひきが太鼓をたたく。相手とのずれを見て、次の拍を少し早めたり遅らせたりする（位相の補正の模型）。
// ずれ e は 1 拍ごとに e → (1 − a)·e + d になる（a = 2 ひきの直す強さの合計、d = もともとの拍の長さの差）。
// 0 < a < 1 なら、じわじわ近づく。a = 1 なら 1 回でそろう。1 < a < 2 なら、行きすぎながら近づく。a > 2 なら、どんどん離れる。
// 1 ひきだけなら 1.1 直しても収まるのに、2 ひきとも 1.1 直すと、合計 2.2 で離れてしまう。拍の長さも直す（P）と、残ったずれも消える。
// 1〜5 組み合わせ　← → 左の直す強さ　↑↓ 右の直す強さ　P 拍の長さも直す　Z ゆらぎ　Q 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const PER11 = [0.6, 0.64];               // ★ もともとの拍の長さ [秒]（左、右）
const NOISE11 = 0.006;                   // ★ たたく時刻のゆらぎ [秒]
const SET11 = [['直さない', 0, 0], ['少しずつ直す', 0.2, 0.25], ['ぴったり直す', 0.5, 0.5], ['直しすぎ', 0.85, 0.9], ['2 ひきとも、もっと', 1.1, 1.1]];
const LOST11 = 0.24;                     // ずれがこれをこえたら「はぐれた」：息を入れてやり直す
let gain11 = [0.2, 0.25], per11 = false, wob11 = true, sel11 = 1, clock11 = 0, pair11 = null, hits11 = [], errs11 = [], lost11 = 0, lostAt11 = -9, queue11 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { sel11 = 1; gain11 = SET11[1].slice(1); per11 = false; wob11 = true; clock11 = nowS(); begin11(); }
function begin11() { let t = nowS() + 0.35; pair11 = { t: [t, t + 0.12], p: PER11.slice() }; hits11 = []; errs11 = []; queue11 = []; lost11 = 0; lostAt11 = -9; seedRng(1111); }
function next11(s, ga, gb, ba, bb, na, nb) {     // 次の 1 拍。e = 左の時刻 − 右の時刻。左は ga·e だけ早め、右は gb·e だけ遅らせる。ba, bb は拍の長さの補正
  let e = s.t[0] - s.t[1]; return { t: [s.t[0] + s.p[0] - ga * e + na, s.t[1] + s.p[1] + gb * e + nb], p: [s.p[0] - ba * e, s.p[1] + bb * e] };
}
function run11(ga, gb, b, n, e0, same) { let s = { t: [e0, 0], p: same ? [0.6, 0.6] : PER11.slice() }, o = [e0]; for (let i = 0; i < n; i++) { s = next11(s, ga, gb, b / 2, b / 2, 0, 0); let e = s.t[0] - s.t[1]; o.push(e); if (Math.abs(e) > 1e6) break; } return o; }   // ゆらぎなしのずれの列
function stable11(a, b) { return b === 0 ? a > 0 && a < 2 : b > 0 && b < a && b > 2 * a - 4; }   // 収まる条件（b = 拍の長さの補正の合計）。λ² − (2 − a)λ + (1 − a + b) = 0 の 2 つの解が、どちらも大きさ 1 未満

function draw() {
  let now = nowS(); if (autoOn) { let k = Math.floor((now - clock11) / 9) % 6, want = [1, 2, 3, 4, 0, 1][k], pp = k === 5; if (want !== sel11 || pp !== per11) { sel11 = want; gain11 = SET11[want].slice(1); per11 = pp; begin11(); } }
  let b = per11 ? 0.12 : 0, guard = 0; while (Math.min(...pair11.t) < now + 0.06 && guard++ < 20) {   // 近づいた拍を音と絵の予定に入れ、次の拍を決める
    let e = pair11.t[0] - pair11.t[1]; pair11.t.forEach((t, i) => { queue11.push([t, i]); hits11.push([t, i]); playTone(i ? [[330, 1], [662, 0.35], [1190, 0.12]] : [[440, 1], [884, 0.35], [1590, 0.12]], t, 0.16, 0.004, 0.5); }); errs11.push(e); let z = wob11 ? NOISE11 : 0; pair11 = next11(pair11, gain11[0], gain11[1], b / 2, b / 2, z * randn(), z * randn()); if (Math.abs(pair11.t[0] - pair11.t[1]) > LOST11) { lost11++; lostAt11 = now; let t = Math.max(...pair11.t) + 0.7; pair11 = { t: [t, t + (sel11 === 4 ? 0.02 : 0.06)], p: PER11.slice() }; errs11.push(null); }
  } hits11 = hits11.filter((q) => now - q[0] < 6.5); if (errs11.length > 60) errs11.splice(0, errs11.length - 60);
  yukaBg(); hudTitle('息が合う 🔊', '1〜5 組み合わせ　← → 左の直す強さ　↑↓ 右の直す強さ　P 拍の長さも直す　Z ゆらぎ　Q 音　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 104, w = width * 0.58, h = height * 0.55, tot = gain11[0] + gain11[1], last = [0, 1].map((i) => { let t = -9; for (let q of hits11) if (q[1] === i && q[0] <= now) t = Math.max(t, q[0]); return now - t; });
  clipBox(x, y, w, h, 16, () => {
    hills(x, y, w, h * 0.75, 0.96); gradBox(x, y + h * 0.7, w, h * 0.3, [216, 178, 124], [180, 138, 88]); let c2 = [x + w * 0.29, x + w * 0.71], by = y + h * 0.9, s = h * 0.42;
    for (let q of hits11) { let a = now - q[0]; if (a < 0 || a > 1.3) continue; noFill(); stroke(...(q[1] ? AIIRO : KAKI), 210 * (1 - a / 1.3)); strokeWeight(5 * (1 - a / 1.3) + 1); let R = 60 + a * w * 0.55; ellipse(c2[q[1]] + (q[1] ? -1 : 1) * w * 0.1, y + h * 0.78, R, R * 0.8); }
    c2.forEach((cx, i) => { let a = last[i], up = clampv(a / 0.3, 0, 1), dx = cx + (i ? -1 : 1) * w * 0.1; critter(cx, by, s, i ? [160, 184, 206] : [236, 180, 128], { look: [i ? -0.9 : 0.9, 0.1], sq: 0.07 * Math.exp(-a * 9), arm: i ? [up * 0.9 - 0.2, 0] : [0, up * 0.9 - 0.2], open: a < 0.15 ? 0.5 : 0, blink: (now + i) % 4 < 0.12 ? 1 : 0 }); let hit = Math.exp(-a * 14); noStroke(); fill(...(i ? AIIRO : KAKI)); rect(dx - s * 0.21, by - s * 0.24, s * 0.42, s * 0.3, 8); fill(250, 240, 214); ellipse(dx, by - s * 0.24 + 5 * hit, s * 0.46, s * 0.15); fill(...KIGI); ellipse(dx, by - s * 0.24 + 5 * hit, s * 0.1 + 26 * hit, s * 0.035 + 7 * hit); });
    if (now - lostAt11 < 1.6) { noStroke(); fill(...PANEL, 235); rect(x + w / 2 - 170, y + h * 0.1, 340, 40, 20); say('はぐれた。息を入れて、もう一度', x + w / 2, y + h * 0.1 + 26, BADC, 17, CENTER); }
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
  // ---- 下：拍の帯
  let ty = y + h + 36, th = Math.max(56, height - ty - 74), X = (t) => x + w - 8 - ((now - t) / 6) * (w - 16); say('拍の帯（6 秒ぶん。上 = 左、下 = 右）', x, ty - 10, INK, 14); panelBox(x, ty, w, th, 10); for (let q of hits11) if (q[0] <= now && now - q[0] < 6) { noStroke(); fill(...(q[1] ? AIIRO : KAKI)); rect(X(q[0]) - 3, ty + (q[1] ? th * 0.53 : th * 0.12), 6, th * 0.35, 3); }
  say((sel11 < 5 ? SET11[sel11][0] : '自分で決めた強さ') + '：左 ' + fmtN(gain11[0]) + ' + 右 ' + fmtN(gain11[1]) + ' = 合計 ' + fmtN(tot), x, ty + th + 28, KAKI, 17);
  // ---- 右上：ずれの列
  let rx = x + w + 74, rw = width - rx - 36, g = { x: rx, y: 130, w: rw, h: height * 0.27, x0: 0, x1: 40, y0: -0.25, y1: 0.25 }; plotAxes(g, '拍の番号（右がいま）', 'ずれ e [秒]（左 − 右）', [], [-0.2, 0, 0.2]); stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); if (tot > 0 && tot < 2) { let e = per11 ? 0 : (PER11[0] - PER11[1]) / tot; stroke(...TATAMI); strokeWeight(2); drawingContext.setLineDash([6, 5]); line(g.x, gY(g, e), g.x + g.w, gY(g, e)); drawingContext.setLineDash([]); say('落ち着く所 ' + fmtN(e, 3), g.x + 10, gY(g, e) + 18, TATAMI, 13); } let es = errs11.slice(-40), off = 40 - es.length; for (let i = 1; i < es.length; i++) if (es[i] !== null && es[i - 1] !== null) { stroke(...KUWA); strokeWeight(2); line(gX(g, i - 1 + off), gY(g, es[i - 1]), gX(g, i + off), gY(g, es[i])); } es.forEach((e, i) => { if (e !== null) { noStroke(); fill(...INK); ellipse(gX(g, i + off), gY(g, e), 6, 6); } });
  // ---- 右下：直す強さの地図
  let m = Math.min(rw, height * 0.33), mg = { x: rx, y: g.y + g.h + 58, w: m, h: m, x0: 0, x1: 1.5, y0: 0, y1: 1.5 }; say('右の強さ ↑', mg.x, mg.y - 8, INK, 13); clipBox(mg.x, mg.y, m, m, 6, () => { noStroke(); fill(...mixCol(KUWA, PANEL, 0.55)); rect(mg.x, mg.y, m, m); fill(...mixCol(AIIRO, PANEL, 0.6)); triangle(mg.x, mg.y + m, gX(mg, 2), mg.y + m, mg.x, gY(mg, 2)); beginShape(); vertex(mg.x, mg.y + m); vertex(mg.x + m, mg.y + m); vertex(mg.x + m, gY(mg, 0.5)); vertex(gX(mg, 0.5), mg.y); vertex(mg.x, mg.y); endShape(CLOSE); fill(...mixCol(TATAMI, PANEL, 0.5)); triangle(mg.x, mg.y + m, gX(mg, 1), mg.y + m, mg.x, gY(mg, 1)); stroke(255); strokeWeight(2); line(gX(mg, 1), mg.y + m, mg.x, gY(mg, 1)); }); SET11.forEach((s, i) => { noStroke(); fill(...INK, 120); ellipse(gX(mg, s[1]), gY(mg, s[2]), 7, 7); say(i + 1, gX(mg, s[1]) + 8, gY(mg, s[2]) - 4, INK, 12); }); stroke(255); strokeWeight(3); fill(...KAKI); ellipse(gX(mg, gain11[0]), gY(mg, gain11[1]), 17, 17); say('左の強さ →', mg.x + m, mg.y + m + 18, INK, 13, RIGHT);
  let lx = rx + m + 16; if (lx + 90 < width) [['じわじわ', TATAMI, '合計 < 1'], ['行きすぎ', AIIRO, '1〜2'], ['離れる', KUWA, '2 より上']].forEach((q, i) => { let a = mg.y + 16 + i * 50; noStroke(); fill(...mixCol(q[1], PANEL, 0.5)); rect(lx, a - 11, 14, 14, 3); say(q[0], lx + 20, a, INK, 13); say(q[2], lx + 20, a + 17, DIMC, 12); }); say('拍の長さの補正：' + (per11 ? 'あり（P）' : 'なし（P）') + '　はぐれた回数 ' + lost11, rx, mg.y + m + 40, per11 ? KAKI : DIMC, 13); soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { firstClick(); return false; }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); return false; } if (commonKey('synchrony', restart11)) { if (key === 'a' || key === 'A') clock11 = nowS(); return false; } let r2 = (v) => Math.round(clampv(v, 0, 1.5) * 20) / 20;
  if (key >= '1' && key <= '5') { sel11 = +key - 1; gain11 = SET11[sel11].slice(1); begin11(); } else if (key === LEFT_ARROW || key === RIGHT_ARROW) { gain11 = [r2(gain11[0] + (key === RIGHT_ARROW ? 0.1 : -0.1)), gain11[1]]; sel11 = 5; } else if (key === UP_ARROW || key === DOWN_ARROW) { gain11 = [gain11[0], r2(gain11[1] + (key === UP_ARROW ? 0.1 : -0.1))]; sel11 = 5; } else if (key === 'p' || key === 'P') per11 = !per11; else if (key === 'z' || key === 'Z') wob11 = !wob11; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 2 と 3 と 4 で、ずれの点の並び方をくらべよう。ギザギザになるのはどれ？
// 2. 左だけ 1.1、右は 0 にすると収まる？ 両方 1.1 なら？ 「2 ひきとも一生けんめい」が裏目に出る理由は？
// 3. P を押すと、残っていたずれはどうなる？ 相手の速さそのものに合わせる、ということ
// 4. ★ PER11 を [0.6, 0.6] にすると、直さなくてもそろう？ ゆらぎ（Z）があるときは？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let L = (a) => Math.abs(a[a.length - 1]), g = run11(0.2, 0.25, 0, 12, 0.1, true), h = run11(0.85, 0.9, 0, 12, 0.1, true); check('合計 0.45：ずれは同じ向きのまま、毎回 0.55 倍になる', g.slice(1).every((v, i) => near(v / g[i], 0.55, 1e-6) && v > 0)); check('合計 1.75：ずれは左右に入れかわりながら、毎回 −0.75 倍になる', h.slice(1).every((v, i) => near(v / h[i], -0.75, 1e-6)));
  check('合計 1 なら 1 回でそろう', Math.abs(run11(0.5, 0.5, 0, 1, 0.1, true)[1]) < 1e-12); check('大事なのは合計：1 ひきだけ 1.1 は収まり、2 ひきとも 1.1 は離れる', L(run11(1.1, 0, 0, 80, 0.1, true)) < 1e-6 && L(run11(1.1, 1.1, 0, 80, 0.1, true)) > 100);
  check('拍の長さがちがうと、差 ÷ 合計 のずれが残る', [[0.2, 0.25], [0.5, 0.5], [0.85, 0.9]].every((q) => near(run11(q[0], q[1], 0, 200, 0.1)[200], (PER11[0] - PER11[1]) / (q[0] + q[1]), 1e-9))); check('拍の長さも直すと、残ったずれが消える', L(run11(0.2, 0.25, 0.12, 300, 0.1)) < 1e-9);
  let n = 0, bad = 0; for (let a = 0.1; a < 2.6; a += 0.17) for (let b = 0.05; b < 2.6; b += 0.17) { if (Math.abs(b - a) < 0.06 || Math.abs(b - 2 * a + 4) < 0.12) continue; n++; let s = L(run11(a / 2, a / 2, b, 700, 0.1, true)); if (stable11(a, b) !== (s < 0.1)) bad++; } check('収まる条件 0 < b < a、b > 2a − 4 は、実際に動かした結果と合う（' + n + ' 通り）', bad === 0 && n > 150); reportSelfTest();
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function nowS() { return performance.now() / 1000; }
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function whenAt(te) { return audioCtx.currentTime + Math.max(0, te - nowS()) + 0.03; }   // 画面の時刻 te [秒] → 音の時刻
function playTone(ps, te, dur, atk, vol) {   // ps = [[周波数, 強さ], …] を時刻 te から dur 秒。atk 秒で立ち上がり、最後は 0 へ
  if (!soundOn || !ps.length) return; let t = whenAt(te), g = audioCtx.createGain(), tot = 0; for (let p of ps) tot += p[1];
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + atk); g.gain.setTargetAtTime(Math.min(0.6, vol) * 0.5, t + atk, dur * 0.3); g.gain.setTargetAtTime(0, t + Math.max(atk, dur * 0.8), dur * 0.06 + 0.01); g.connect(masterOut.inlet);
  for (let p of ps) { if (p[0] > 9000) continue; let o = audioCtx.createOscillator(), a = audioCtx.createGain(); o.frequency.value = p[0]; a.gain.value = p[1] / tot; o.connect(a); a.connect(g); o.start(t); o.stop(t + dur * 1.4 + 0.1); }
}
function playBuf(x, fs, te, vol, looped) {   // 計算した波 x をそのまま鳴らす → 止めるための { src, g }
  if (!soundOn) return null; let b = audioCtx.createBuffer(1, x.length, fs), d = b.getChannelData(0), t = whenAt(te); for (let i = 0; i < x.length; i++) d[i] = x[i];
  let src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; src.loop = !!looped; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.8, vol), t + (looped ? 0.08 : 0.002)); src.connect(g); g.connect(masterOut.inlet); src.start(t); return { src, g };
}
function fadeOut(h) { if (!h) return; let t = audioCtx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.04); h.src.stop(t + 0.35); }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? KAKI : DIMC, 13); }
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
