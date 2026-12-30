// ============================================
// 15 ふるまいで描く ─ カーソルの速さ・ためらい・ねらいの跡を、絵の具にする。ブロックのまとめの自由制作。
// 速く動く = 細い水色の線　ゆっくり = 太い墨　立ち止まる = 朱の輪が広がる　ねらいに着く = 花火の線
// はじめは合成の利用者が、なめらかな動き（躍度最小）と小さな直しで、花の形の点を順に指す。マウスを動かすと、あなたの動きで描く。
// 動きは 1/120 秒ごとの点に直してから使うので、画面のコマの速さによらない。
// 記録はこの画面の中だけで使い、保存も送信もしない。手の動きから、気持ちや性格を読みとることもしない。
// マウス 描く　← → 対称の数　↑↓ 絵の具の量　Z 色　C 消す　N 別の利用者　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const TICK15 = 1 / 120;                    // 動きを区切る時間 [秒]
const SLOW15 = 90, STILL15 = 0.16;         // ★ この速さ [点/秒] より遅いと「ためらい」、この時間 [秒] 続くと輪が出る
const INKS15 = [[[34, 116, 146], [46, 51, 59], [217, 72, 41]], [[198, 150, 58], [96, 60, 110], [217, 72, 41]], [[120, 190, 205], [30, 118, 88], [198, 150, 58]]];   // ★ [速い, ゆっくり, ためらい]
let sheet15, fold15, rich15, ink15, seed15, feel15, auto15, clock15, left15, lastM15, log15, count15;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); clear15(); }
function restart15() { fold15 = 6; rich15 = 1; ink15 = 0; seed15 = 1; clear15(); }
function clear15() { if (sheet15) sheet15.remove(); sheet15 = createGraphics(width, height); sheet15.pixelDensity(1); newHand15(); }
function newHand15() { feel15 = feelNew15(); auto15 = autoNew15(seed15, 260); clock15 = 0; left15 = 0; lastM15 = null; log15 = []; count15 = { rest: 0, hit: 0, len: 0 }; }
// ---- 合成の利用者：点から点へ、1 回目は少しずれて着き、小さく直す。ときどき、手前でためらう
function autoNew15(seed, n) {
  rngPush(1215 + seed * 37); let r0 = 0.5 + 0.35 * rnd(), k = 2 + rndInt(4), seg = [], x = 0, y = 0, t = 0, go = (tx, ty, d, kind) => { seg.push({ t0: t, t1: t + d, x0: x, y0: y, x1: tx, y1: ty, b: kind === 'move' ? 0.32 * (rnd() < 0.8 ? 1 : -1) * rnd() : 0 }); t += d; x = tx; y = ty; };
  for (let i = 0; i < n; i++) { let a = i * 2.399963, r = (0.25 + 0.85 * ((i % 24) / 24)) * (1 - 0.35 * r0 * Math.pow(Math.cos(k * a), 2)), tx = r * Math.cos(a), ty = r * Math.sin(a), d = Math.hypot(tx - x, ty - y), w = 0.05 + 0.05 * rnd(), T = 0.12 + 0.17 * Math.log2(d / w + 1), miss = 0.08 * d; if (rnd() < 0.3) { let u = 0.55 + 0.25 * rnd(); go(x + (tx - x) * u, y + (ty - y) * u, T * 0.8, 'move'); go(x, y, 0.3 + 0.5 * rnd(), 'rest'); } go(tx + miss * randn(), ty + miss * randn(), T, 'move'); go(tx, ty, 0.18, 'fix'); seg[seg.length - 1].hit = true; go(x, y, 0.06, 'rest'); } rngPop(); return { seg, end: t };
}
function autoAt15(A, t) { t = clampv(t, 0, A.end); let a = 0, b = A.seg.length - 1; while (a < b) { let m = (a + b) >> 1; if (A.seg[m].t1 < t) a = m + 1; else b = m; } let s = A.seg[a], u = minJerk((t - s.t0) / (s.t1 - s.t0)); let q = s.b * 4 * u * (1 - u); return [s.x0 + (s.x1 - s.x0) * u - (s.y1 - s.y0) * q, s.y0 + (s.y1 - s.y0) * u + (s.x1 - s.x0) * q, a]; }
// ---- 動きを、速さ・ためらい・長さに直す（1 点ずつ受けとる）
function feelNew15() { return { x: null, y: 0, v: 0, still: 0, len: 0, rests: 0 }; }
function feelStep15(F, x, y) {             // → { v: ならした速さ, rest: いま、ためらいが始まったか }
  if (F.x === null) { F.x = x; F.y = y; return { v: 0, rest: false }; } let d = Math.hypot(x - F.x, y - F.y), raw = d / TICK15, k = 1 - Math.exp(-TICK15 / 0.03); F.v += k * (raw - F.v); F.x = x; F.y = y; F.len += d; let was = F.still; F.still = F.v < SLOW15 ? F.still + TICK15 : 0; let rest = was < STILL15 && F.still >= STILL15; if (rest) F.rests++; return { v: F.v, rest };
}
function wide15(v) { return 0.5 + 5.5 / (1 + Math.pow(v / 300, 1.3)); }           // 速さ → 線の太さ（速いほど細い。模型）
function mid15() { return [width * 0.5, height * 0.54, Math.min(width * 0.62, height) * 0.405]; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000, [cx, cy, R] = mid15(), moved = lastM15 && (mouseX !== lastM15[0] || mouseY !== lastM15[1]); if (moved && frameCount > 3 && (movedX !== 0 || movedY !== 0) && mouseY > 80) { if (autoOn) { autoOn = false; feel15 = feelNew15(); } } let from = lastM15 || [mouseX, mouseY], n = 0; left15 += dt; let steps = Math.min(14, Math.floor(left15 / TICK15)); left15 -= steps * TICK15; if (left15 > 0.1) left15 = 0;
  for (let i = 1; i <= steps; i++) { let x, y, hit = false; if (autoOn) { let a0 = autoAt15(auto15, clock15); clock15 += TICK15 * 1.5; let a = autoAt15(auto15, clock15); x = cx + a[0] * R; y = cy + a[1] * R; hit = a[2] !== a0[2] && auto15.seg[a0[2]].hit; } else { x = from[0] + ((mouseX - from[0]) * i) / steps; y = from[1] + ((mouseY - from[1]) * i) / steps; } mark15(x, y, hit); n++; } if (steps) lastM15 = [mouseX, mouseY]; if (autoOn && clock15 > 75) { seed15++; fold15 = [6, 1, 8, 4][seed15 % 4]; ink15 = seed15 % 3; clear15(); }
  kamiBg(); image(sheet15, 0, 0); stroke(120, 190, 208, 90); strokeWeight(1); noFill(); ellipse(cx, cy, R * 2.02, R * 2.02); for (let i = 0; i < 72; i++) { let a = (i * Math.PI) / 36, r1 = R * 1.01, r2 = r1 + (i % 6 ? 6 : 13); line(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a), cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)); }
  if (feel15.x !== null) { if (feel15.still > 0.05) { noFill(); stroke(...INKS15[ink15][2], 200); strokeWeight(2); ellipse(feel15.x, feel15.y, 20 + 60 * Math.min(1, feel15.still), 20 + 60 * Math.min(1, feel15.still)); } if (autoOn) cursorIcon(feel15.x, feel15.y, 22, INK); }
  hudTitle('ふるまいで描く', 'マウス 描く　← → 対称の数　↑↓ 絵の具の量　Z 色　C 消す　N 別の利用者　A 自動　R はじめから　S 画像を保存'); panel15(); autoBadge(); drawSelfTest();
}
function mark15(x, y, hit) {               // 1 点ぶんの絵の具をのせる
  let px = feel15.x, py = feel15.y, q = feelStep15(feel15, x, y), [cx, cy, R] = mid15(), I = INKS15[ink15], g = sheet15; if (q.rest) count15.rest++; if (hit) count15.hit++; count15.len = feel15.len; if (px === null) return; let t = clampv(q.v / 1100, 0, 1), c = mixCol(I[1], I[0], Math.sqrt(t)), w = wide15(q.v) * rich15; if (log15.length > 239) log15.shift(); log15.push(q.v);
  for (let k = 0; k < fold15; k++) { let a = (k * 2 * Math.PI) / fold15, co = Math.cos(a), si = Math.sin(a), T = (u, v) => [cx + (u - cx) * co - (v - cy) * si, cy + (u - cx) * si + (v - cy) * co], A = T(px, py), B = T(x, y);
    if (px !== x || py !== y) { g.strokeCap(q.v < 250 ? ROUND : SQUARE); g.stroke(c[0], c[1], c[2], 70 + 60 * (1 - t)); g.strokeWeight(w); g.line(A[0], A[1], B[0], B[1]); } if (q.rest) { g.noFill(); for (let j = 1; j <= 4; j++) { g.stroke(I[2][0], I[2][1], I[2][2], 150 - 30 * j); g.strokeWeight(1.6); g.ellipse(B[0], B[1], 9 * j * rich15 + 4, 9 * j * rich15 + 4); } }
    if (hit) for (let j = 0; j < 12; j++) { let b = (j * Math.PI) / 6 + a, r1 = 5, r2 = 9 + (j % 3) * 5 * rich15; g.stroke(I[2][0], I[2][1], I[2][2], 170); g.strokeWeight(1.3); g.line(B[0] + r1 * Math.cos(b), B[1] + r1 * Math.sin(b), B[0] + r2 * Math.cos(b), B[1] + r2 * Math.sin(b)); } }
}
function panel15() {                       // 左下：速さの記録と、数
  let w = 272, h = 176, x = 24, y = height - h - 40, I = INKS15[ink15], c = drawingContext; c.save(); c.globalAlpha = 0.93; panelBox(x, y, w, h); c.restore(); say(autoOn ? '合成の利用者の動き' : 'いまの、あなたの動き', x + 14, y + 22, INK, 14); let g = { x: x + 14, y: y + 34, w: w - 28, h: 58, x0: 0, x1: 239, y0: 0, y1: 2200 }; noStroke(); fill(240, 246, 248); rect(g.x, g.y, g.w, g.h, 4); stroke(...I[2]); strokeWeight(1); dashed([3, 4]); line(g.x, gY(g, SLOW15), g.x + g.w, gY(g, SLOW15)); dashed(); stroke(...I[0]); strokeWeight(2); polyline(log15.map((v, i) => [gX(g, i), gY(g, Math.min(2200, v))])); say('速さ（2 秒ぶん）。点線より下 = ためらい', x + 14, y + 108, DIMC, 12); say('ためらい ' + count15.rest + ' 回　着いた ' + count15.hit + ' 回', x + 14, y + 132, INK, 13); say('対称 ' + fold15 + '　量 ' + fmtN(rich15, 1) + '　動いた長さ ' + fmtN(count15.len / 1000, 1) + ' 千点', x + 14, y + 156, INK, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('attentive_canvas', restart15)) { if (key === 'a' || key === 'A') { feel15 = feelNew15(); lastM15 = null; } return false; }
  if (key === LEFT_ARROW) fold15 = Math.max(1, fold15 - 1); else if (key === RIGHT_ARROW) fold15 = Math.min(12, fold15 + 1); else if (key === UP_ARROW) rich15 = Math.min(3, +(rich15 + 0.2).toFixed(1)); else if (key === DOWN_ARROW) rich15 = Math.max(0.2, +(rich15 - 0.2).toFixed(1)); else if (key === 'z' || key === 'Z') ink15 = (ink15 + 1) % 3; else if (key === 'c' || key === 'C') clear15(); else if (key === 'n' || key === 'N') { seed15++; clear15(); } return false;
}

// やってみよう
// 1. マウスを速く、ゆっくり、止めて。それぞれ、どんな跡になる？
// 2. ためらいの多い絵と、少ない絵を 1 枚ずつ作ろう。どちらが好き？
// 3. この記録から「迷いやすい人だ」と決めつけてはいけないのは、なぜ？
// 4. ★ wide15 を変えて、速いほど太い線にしてみよう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let run = (f, T) => { let F = feelNew15(), n = Math.round(T / TICK15), v = 0; for (let i = 0; i <= n; i++) v = feelStep15(F, ...f(i * TICK15)).v; return { F, v }; }, a = run((t) => [300 * t, 400 * t], 2); check('一定の速さ 500 で動くと、速さは 500、長さは 1000、ためらいは 0', near(a.v, 500, 1e-6) && near(a.F.len, 1000, 1e-6) && run((t) => [100 + 500 * t, 0], 2).F.rests <= 1); let b = run((t) => [7, 7], 1); check('止まっていると、長さは 0、ためらいは 1 回だけ数える', b.F.len === 0 && b.F.rests === 1);
  let c = run((t) => (t < 1 ? [600 * t, 0] : t < 1.6 ? [600, 0] : [600 + 600 * (t - 1.6), 0]), 2.6), d = run((t) => [600 * t, 0], 2.6); check('途中で 0.6 秒止まると、ためらいが 1 回ふえる', c.F.rests === d.F.rests + 1); let A = autoNew15(4, 60), mj = 0; for (let u = 0.01; u < 1; u += 0.01) mj = Math.max(mj, (minJerk(u + 1e-4) - minJerk(u - 1e-4)) / 2e-4); check('なめらかな動きの最高の速さは、平均の 1.875 倍', near(mj, 1.875, 1e-4));
  let gap = 0; for (let t = 0; t < A.end; t += TICK15) { let p = autoAt15(A, t), q = autoAt15(A, t + TICK15); gap = Math.max(gap, Math.hypot(p[0] - q[0], p[1] - q[1])); } check('合成の動きは、とぎれず、いつも円の中にいる', gap < 0.09 && A.seg.every((s) => Math.hypot(s.x1, s.y1) < 1.35)); check('同じ種なら同じ動き、別の種なら別の動き', intHash([A.seg.map((s) => s.x1)]) === intHash([autoNew15(4, 60).seg.map((s) => s.x1)]) && intHash([A.seg.map((s) => s.x1)]) !== intHash([autoNew15(5, 60).seg.map((s) => s.x1)])); check('速いほど、線は細い', [0, 100, 400, 1000, 3000].every((v, i, r) => !i || wide15(v) < wide15(r[i - 1])) && wide15(1e9) > 0.5);
  let turn = run((t) => [500 * Math.cos(3 * t), 500 * Math.sin(3 * t)], 1.5), base = run((t) => [500 * Math.sin(3 * t) + 40, 500 * Math.cos(3 * t) - 9], 1.5); check('向きや場所を変えても、長さと速さは同じ', near(turn.F.len, base.F.len, 1e-6) && near(turn.v, base.v, 1e-6)); reportSelfTest();
}

// ==================================================
// ここから下は「ふるまいの道具」（中身は読まなくても OK。消さないでね）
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
function kamiBg() {                      // 方眼の入った製図用紙
  background(...KAMI); let c = drawingContext; c.save();
  for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(120,190,208,0.26)' : 'rgba(120,190,208,0.11)'; c.lineWidth = 1; let d = k ? 100 : 20; c.beginPath(); for (let x = 0; x <= width; x += d) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, height); } for (let y = 0; y <= height; y += d) { c.moveTo(0, y + 0.5); c.lineTo(width, y + 0.5); } c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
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
// ---- 結果が毎回同じかを見る、数の列のハッシュ
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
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
// ---- 絵の道具：カーソル、窓、ボタン、矢印
function cursorIcon(x, y, s, col, down) {  // 矢印のカーソル。(x, y) = 先。down = 押している
  if (down) { noFill(); stroke(...SHU); strokeWeight(2.5); ellipse(x, y, s * 1.5, s * 1.5); }
  let p = [[0, 0], [0, 1], [0.24, 0.78], [0.42, 1.16], [0.58, 1.08], [0.41, 0.71], [0.72, 0.7]]; stroke(255); strokeWeight(1.6); fill(...(col || INK)); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function frameBox(x, y, w, h, title, col) {   // 画面の窓（上に題名の帯）
  noStroke(); fill(46, 51, 59, 22); rect(x + 3, y + 5, w, h, 10); stroke(...INK); strokeWeight(1.6); fill(...PANEL); rect(x, y, w, h, 10);
  noStroke(); fill(...(col || MIZU)); rect(x + 1, y + 1, w - 2, 25, 9, 9, 0, 0); for (let k = 0; k < 3; k++) { fill(255, 255, 255, 210); ellipse(x + 15 + 14 * k, y + 13.5, 8, 8); } say(title, x + 62, y + 18, INK, 13);
}
function btn(x, y, w, h, s, col, on, sz) {    // ボタン。on = 朱でぬる
  stroke(...(on ? SHU : col || AOI)); strokeWeight(on ? 2.4 : 1.6); fill(...(on ? [253, 226, 216] : PANEL)); rect(x, y, w, h, Math.min(8, h / 3)); say(s, x + w / 2, y + h / 2 + (sz || 14) * 0.36, on ? SHU : INK, sz || 14, CENTER);
}
function clipBox(x, y, w, h, f) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); }   // f の絵を、枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた点
function arrowTo(x1, y1, x2, y2, col, sw, s) { let d = Math.hypot(x2 - x1, y2 - y1); if (d < 1e-6) return; let ux = (x2 - x1) / d, uy = (y2 - y1) / d; s = s || 10; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function dashed(on) { drawingContext.setLineDash(on || []); }
function minJerk(u) { u = clampv(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); }   // なめらかな動き（躍度最小）
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SHU : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
