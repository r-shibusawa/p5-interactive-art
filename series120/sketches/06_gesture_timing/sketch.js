// ============================================
// 06 身ぶりとことばの時間 ─ 強く言う語と、手を「打つ」瞬間をそろえたい。手は急に動けないので、語より前に準備を始める。いつ始めればよい？ 語から逆算する。
// 身ぶり 1 つ = 準備（手を構えの場所へ）→ 待ち → 打つ（いちばん強い瞬間）→ もどる。準備の秒 = 0.15 + 0.55 × 遠さ（この教材で決めた模型）。動きはなめらかな 5 次式（出だしと終わりの速さが 0）。
// 3 つのやり方：① 予定どおり（話す速さが変わると、ずれる）② 構えて待つ（少し早く構え、語が来たら打つ）③ 語を待たせる（準備が間に合わないとき、ことばのほうが少し待つ）。
// 1〜3 やり方　← → 強く言う語　↑↓ 手の遠さ　J 話す速さのゆれ　N もう 1 回　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const MORA06 = 0.16, STROKE06 = 0.12, SLACK06 = 0.25, OK06 = 0.08;   // ★ 1 拍（かな 1 つ）の秒、打ちおろす秒、早めに構えておく秒、「合った」とみなすずれ
const TALK06 = [['きのう', '小さな', '箱を', 'ここに', '置いた'], ['まず', 'この', '赤い', 'ボタンを', '押して'], ['あの', '山の', 'むこうに', '海が', '見える']];
const KANA06 = [[3, 4, 3, 3, 3], [2, 2, 3, 4, 3], [2, 3, 4, 3, 3]], WAY06 = ['予定どおり', '構えて待つ', '語を待たせる'];
let way06, word06, reach06, wob06, seed06, play06, clock06, line06, off06;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { way06 = 1; word06 = 3; reach06 = 0.7; wob06 = 0.25; seed06 = 1; line06 = 0; fresh06(); }
function fresh06() { play06 = plan06(way06, line06, word06, reach06, wob06, seed06); clock06 = -0.4; off06 = null; }

// ---- 時間の計算
function prep06(reach) { return 0.15 + 0.55 * reach; }   // 準備にかかる秒
function smooth5(u) { u = clampv(u, 0, 1); return u * u * u * (10 + u * (6 * u - 15)); }   // 5 次式：出だしと終わりで、速さも加速も 0
function speech06(line, wob, seed) {     // ことばの時刻。wob = 話す速さのゆれ（1 拍ごとに変わる）。返すのは、語ごとの始まりと、打つべき瞬間（語の 2 拍めの始まり）
  rngPush(seed * 37 + line); let t = 0, z = randn(), out = KANA06[line].map((n) => { let w = { start: t, n, beats: [] }; for (let i = 0; i < n; i++) { w.beats.push(t); z = 0.8 * z + 0.6 * randn(); t += MORA06 * Math.exp(wob * z); } w.end = t; return w; }); rngPop(); return out;
}
function plan06(way, line, k, reach, wob, seed) {   // 強い語 k に合わせた、身ぶりの時刻
  let real = speech06(line, wob, seed), ideal = speech06(line, 0, seed), P = prep06(reach), hold = 0, w = real[k], start, ready, hit, due;
  if (way === 0) { due = ideal[k].beats[1]; start = Math.max(0, due - STROKE06 - P); ready = start + P; hit = Math.max(due, ready + STROKE06); }   // 予定表の時刻に打つ
  else {
    start = Math.max(0, ideal[k].beats[1] - STROKE06 - P - SLACK06); ready = start + P;
    if (way === 2 && ready + STROKE06 > w.beats[1]) { hold = ready + STROKE06 - w.beats[1]; }   // 間に合わない分だけ、語の前で待つ
    if (hold) real = real.map((v, i) => (i < k ? v : { ...v, start: v.start + hold, end: v.end + hold, beats: v.beats.map((b) => b + hold) })); hit = Math.max(real[k].beats[1], ready + STROKE06);   // 語の始まりを聞いてから、2 拍めに合わせて打つ
  }
  return { way, real, k, start, ready, stroke: hit - STROKE06, hit, back: hit + 0.25, home: hit + 0.25 + P, hold, miss: hit - real[k].beats[1], P, end: Math.max(real[real.length - 1].end, hit + 0.25 + P) };
}
function hand06(p, t) {                  // 手の高さと前への出かた。0 = 下げたまま、1 = 構え、2 = 打ったあと
  if (t < p.ready) return smooth5((t - p.start) / p.P); if (t < p.stroke) return 1; if (t < p.hit) return 1 + ((t - p.stroke) / STROKE06) ** 2; if (t < p.back) return 2; return 2 * (1 - smooth5((t - p.back) / p.P));
}
function many06(way, reach, wob, n) { let a = []; for (let s = 1; s <= n; s++) for (let l = 0; l < 3; l++) a.push(plan06(way, l, 1 + (s % 4), reach, wob, s + 500).miss); return a; }

function draw() {
  clock06 += frameSec(); if (clock06 > play06.end + 0.7) { seed06++; if (autoOn) { if (seed06 % 3 === 0) { way06 = (way06 + 1) % 3; line06 = (line06 + 1) % 3; } word06 = 1 + (seed06 % 4); } fresh06(); }
  if (!off06) off06 = WAY06.map((_, i) => many06(i, reach06, wob06, 60));
  printBg(); hudTitle('身ぶりとことばの時間', '1〜3 やり方　← → 強く言う語　↑↓ 手の遠さ　J 話す速さのゆれ　N もう 1 回　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.5), H = height - 124, h1 = H * 0.6; stage06(30, 84, W, h1); board06(W + 46, 84, width - W - 76, h1); time06(30, 84 + h1 + 14, width - 60, H - h1 - 14); autoBadge(); drawSelfTest();
}
function stage06(x, y, w, h) {
  theater(x, y, w, h); let p = play06, s = h * 0.74, t = clock06, v = hand06(p, t), rx = x + w * 0.5, fy = y + h * 0.95, now = p.real.findIndex((q) => t >= q.start && t < q.end), rest = [0.94, 1.39], up = [0.35 - 0.5 * reach06, -1.0 - 0.3 * reach06], down = [0.45, 0.25], mixA = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], arm = t >= p.back ? mixA(rest, down, v / 2) : v <= 1 ? mixA(rest, up, v) : mixA(up, down, v - 1), hitting = Math.abs(t - p.hit) < 0.18;
  puppet(rx, fy, s, { bot: true, armR: arm, look: [0.5 * Math.min(1, v), 0.1], turn: 0.25 * Math.min(1, v), talk: now >= 0 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 19)) : 0, nod: hitting ? 0.7 : 0, lamp: now === p.k ? 1 : 0.15 });
  let hx = rx + s * 0.1 + s * 0.17 * (Math.cos(arm[0]) + Math.cos(arm[1])), hy = fy - s * 0.52 + s * 0.17 * (Math.sin(arm[0]) + Math.sin(arm[1])); if (hitting) { noFill(); stroke(...SPOT); strokeWeight(3); let q = 22 + 90 * Math.abs(t - p.hit); ellipse(hx, hy, q * 2, q * 2); }
  bubble(x + 62, y + 38, w - 124, 46, [255, 252, 243], 0); let words = TALK06[line06], tw = 0; textSize(19); words.forEach((s2) => (tw += textWidth(s2) + 10)); let X = x + w / 2 - tw / 2; words.forEach((s2, i) => { textSize(19); let cw = textWidth(s2); if (i === p.k) { noStroke(); fill(...SPOT); rect(X - 4, y + 44, cw + 8, 34, 6); } say(s2, X, y + 68, t >= p.real[i].start ? INK : [180, 160, 172], 19); X += cw + 10; });
  let st = t < p.start ? '休み' : t < p.ready ? '準備' : t < p.stroke ? '構えて待つ' : t < p.hit ? '打つ！' : t < p.back ? '止める' : t < p.home ? 'もどる' : '休み'; say(st, x + w * 0.78, y + h * 0.36, SPOT, 22, CENTER); say(p.hold > 0 && t > p.real[p.k].start - p.hold && t < p.real[p.k].start ? '（ことばが待っている）' : '', x + w * 0.78, y + h * 0.36 + 26, KAMI, 14, CENTER);
}
function board06(x, y, w, h) {
  sheet(x, y, w, h, 'やり方'); drawChips(WAY06, way06, x + 74, y + 8); let p = play06, X = x + 16, ms = (v) => fmtN(v * 1000, 0) + ' ミリ秒', ok = Math.abs(p.miss) <= OK06; say('打つ瞬間 − 語の強い所', X, y + 66, DIMC, 14); say((p.miss > 0.0005 ? '+' : '') + ms(p.miss), X + 190, y + 68, ok ? MINTD : ROSED, 20); say(ok ? '合った' : p.miss > 0 ? '手が遅い' : '手が早い', x + w - 16, y + 67, ok ? MINTD : ROSED, 15, RIGHT);
  say('準備 ' + fmtN(p.P) + ' 秒　手の遠さ ' + fmtN(reach06, 1) + '　速さのゆれ ' + fmtN(wob06) + (p.hold ? '　ことばの待ち ' + ms(p.hold) : ''), X, y + 92, INK, 14); say('同じ設定で 180 回：ずれの分布（ミリ秒）', X, y + 124, INK, 15);
  let rh = (h - 190) / 3, gx = X + 92, gw = w - 124, U = (v) => gx + (clampv(v, -0.5, 0.7) + 0.5) / 1.2 * gw; noStroke(); fill(224, 244, 234); rect(U(-OK06), y + 134, U(OK06) - U(-OK06), rh * 3 + 4);
  off06.forEach((a, k) => { let Y = y + 138 + k * rh, B = new Array(48).fill(0); for (let v of a) B[clampv(Math.floor((clampv(v, -0.5, 0.699) + 0.5) / 0.025), 0, 47)]++; let m = Math.max(...B); say(WAY06[k], X, Y + rh * 0.5, k === way06 ? INK : DIMC, 13); say('合う ' + Math.round((a.filter((v) => Math.abs(v) <= OK06).length / a.length) * 100) + ' %', X, Y + rh * 0.5 + 18, k === way06 ? MINTD : DIMC, 13); B.forEach((n, i) => { if (!n) return; noStroke(); fill(...(k === way06 ? MINTD : [178, 206, 194])); let bh = (rh - 14) * n / m; rect(gx + (i * gw) / 48, Y + rh - 6 - bh, gw / 48 - 1, bh); }); stroke(...LINEC); strokeWeight(1); line(gx, Y + rh - 6, gx + gw, Y + rh - 6); });
  for (let v of [-0.4, -0.2, 0, 0.2, 0.4, 0.6]) say(fmtN(v * 1000, 0), U(v), y + h - 28, DIMC, 12, CENTER); say('← 手が早い　　手が遅い →', gx + gw / 2, y + h - 10, DIMC, 12, CENTER);
}
function time06(x, y, w, h) {
  let p = play06; sheet(x, y, w, h); let X = x + 80, W = w - 100, T = Math.max(3.4, p.end + 0.1), U = (t) => X + (W * t) / T, y1 = y + 34, rh = Math.min(38, (h - 90) / 3); say('ことば', x + 16, y1 + rh * 0.62, DIMC, 13); say('手', x + 16, y1 + 62 + rh * 0.62, DIMC, 13); textSize(14);
  p.real.forEach((q, i) => { let on = i === p.k; noStroke(); fill(...(on ? SPOT : [240, 228, 214])); rect(U(q.start), y1, U(q.end) - U(q.start) - 3, rh, 5); say(TALK06[line06][i], (U(q.start) + U(q.end)) / 2, y1 + rh * 0.62, INK, 14, CENTER); q.beats.forEach((b) => { stroke(150, 120, 140); strokeWeight(1); line(U(b), y1 + rh - 6, U(b), y1 + rh); }); }); if (p.hold) { noStroke(); fill(...ROSE, 110); rect(U(p.real[p.k].start - p.hold), y1, U(p.real[p.k].start) - U(p.real[p.k].start - p.hold) - 2, rh, 5); }
  let gh = h - 62 - rh - 50, g = { x: X, y: y1 + rh + 20, w: W, h: gh, x0: 0, x1: T, y0: 0, y1: 2.15 }; noStroke(); [[p.start, p.ready, [214, 232, 224]], [p.ready, p.stroke, [246, 226, 178]], [p.stroke, p.hit, [240, 160, 150]], [p.back, p.home, [226, 218, 232]]].forEach(([a, b, c], i) => { fill(...c); noStroke(); rect(U(a), g.y, Math.max(0, U(b) - U(a)), gh); if (U(b) - U(a) > 36) say(['準備', '待ち', '', 'もどる'][i], (U(a) + U(b)) / 2, g.y + gh - 6, DIMC, 13, CENTER); });
  let xs = rangeN(301).map((i) => (i * T) / 300); drawCurve(g, xs.map((t) => hand06(p, t)), MINTD, 3, xs); let b = p.real[p.k].beats[1]; stroke(...SPOTD); strokeWeight(2); line(U(b), y1, U(b), g.y + gh); stroke(...ROSED); drawingContext.setLineDash([5, 5]); line(U(p.hit), g.y, U(p.hit), g.y + gh); drawingContext.setLineDash([]); say('語の強い所', U(b), y + 24, SPOTD, 13, CENTER); say('打った', U(p.hit) + 6, g.y + 15, ROSED, 13);
  if (clock06 > 0) { stroke(...INK); strokeWeight(1.5); line(U(Math.min(T, clock06)), y1 - 4, U(Math.min(T, clock06)), g.y + gh); } for (let t = 0; t <= T; t += 0.5) say(fmtN(t, 1), U(t), y + h - 10, DIMC, 12, CENTER); say('秒', x + w - 14, y + h - 10, DIMC, 12, RIGHT);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { way06 = i; autoOn = false; fresh06(); } return false; }
function keyPressed() {
  if (commonKey('gesture-timing', restart06)) return false;
  if (key >= '1' && key <= '3') way06 = +key - 1; else if (key === RIGHT_ARROW || key === LEFT_ARROW) word06 = clampv(word06 + (key === RIGHT_ARROW ? 1 : -1), 0, 4); else if (key === UP_ARROW || key === DOWN_ARROW) { reach06 = clampv(Math.round((reach06 + (key === UP_ARROW ? 0.1 : -0.1)) * 10) / 10, 0.1, 1.5); } else if (key === 'j' || key === 'J') wob06 = wob06 >= 0.45 ? 0 : wob06 + 0.25 > 0.45 ? 0.45 : wob06 + 0.25; else if (key === 'n' || key === 'N') { seed06++; line06 = (line06 + 1) % 3; } else return false;
  autoOn = false; fresh06(); return false;
}

// やってみよう
// 1. J でゆれを 0 にすると、3 つのやり方の差はどうなる？　0.45 では？
// 2. ← で 1 つめの語を強くすると、準備が間に合わない。3 の「語を待たせる」では何が起きる？
// 3. ↑ で手を遠くすると、間に合う語はどこから？　準備の秒と、語の時刻をくらべよう
// 4. ★ SLACK06（早めに構えておく秒）を 0 と 0.8 にして、「合う」割合と、待ちの長さをくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let land = true, late = true, wait = true, hold = true, order = true, n = [0, 0], still = true;
  for (let s = 1; s <= 30; s++) for (let k = 0; k < 5; k++) for (let r of [0.2, 0.6, 1, 1.5]) for (let j of [0, 0.3]) {
    let l = s % 3, a = plan06(0, l, k, r, j, s), b = plan06(1, l, k, r, j, s), c = plan06(2, l, k, r, j, s), due = b.real[k].beats[1], lack = b.ready + STROKE06 - due; if (lack <= 0) { n[0]++; if (!near(b.miss, 0, 1e-9) || c.hold !== 0) land = false; } else { n[1]++; if (!near(b.miss, lack, 1e-9)) late = false; if (!near(c.hold, lack, 1e-9)) hold = false; }
    if (!near(c.miss, 0, 1e-9)) wait = false; for (let p of [a, b, c]) if (!(p.start >= 0 && p.ready <= p.stroke + 1e-9 && p.stroke < p.hit && p.hit < p.back && p.back < p.home) || !near(hand06(p, p.start), 0, 1e-9) || !near(hand06(p, p.hit), 2, 1e-9) || !near(hand06(p, p.home), 0, 1e-9)) order = false; if (j === 0 && lack <= 0 && !near(a.miss, 0, 1e-9)) still = false;
  }
  check('構えて待つと、準備が間に合うときは、打つ瞬間がかならず語に合う', land && n[0] > 200); check('間に合わないときの遅れは、ちょうど足りない秒と同じ', late && n[1] > 50); check('語を待たせれば、いつも合う。待つ秒は、足りない分だけ', wait && hold); check('準備 → 待ち → 打つ → もどる の順番がくずれない', order); check('話す速さがゆれなければ、予定どおりでも合う（間に合うとき）', still);
  let ok = (a) => a.filter((v) => Math.abs(v) <= OK06).length / a.length, A = many06(0, 0.6, 0.35, 60), B = many06(1, 0.6, 0.35, 60); check('速さがゆれると、構えて待つほうがよく合う', ok(B) > ok(A) + 0.2); check('手が遠いほど準備が長く、間に合う割合がへる', prep06(1.5) > prep06(0.3) && ok(many06(1, 1.5, 0.2, 60)) < ok(many06(1, 0.3, 0.2, 60)));
  let v = (u) => (smooth5(u + 1e-4) - smooth5(u - 1e-4)) / 2e-4; check('手の動きは、出だしと終わりで速さが 0、まん中で最大', near(v(0.0002), 0, 1e-4) && near(v(0.9998), 0, 1e-4) && v(0.5) > v(0.3) && v(0.5) > v(0.7) && near(v(0.5), 1.875, 1e-3)); reportSelfTest();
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
let bgPrint = null;
function printBg() {                    // うしろの幕：たてのひだ（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); drapes(bgPrint.drawingContext, 0, 0, width, height, VELVD, [54, 26, 56], 46);
  }
  image(bgPrint, 0, 0);
}
function drapes(c, x, y, w, h, dark, lite, fold) {   // 幕のひだ：こい色とうすい色を、なめらかにくり返す
  let g = c.createLinearGradient(x, 0, x + w, 0), n = Math.max(2, Math.round(w / fold)); for (let i = 0; i <= n * 4; i++) g.addColorStop(i / (n * 4), css(mixCol(dark, lite, 0.5 + 0.5 * Math.sin((i * Math.PI) / 2 + 0.6))));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...SPOT); rect(0, 16, 14, 30, 0, 6, 6, 0); textWrap(CHAR); fill(...IVO); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(214, 194, 208); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(20, 6, 24, 110); rect(x + 3, y + 5, w, h, 10); fill(...KAMI); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(255, 252, 243); stroke(...LINEC); strokeWeight(1); rect(x, y, w, 28, 14); noStroke(); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MINTD); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : MINTD)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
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
  stroke(...LINEC); strokeWeight(1); fill(255, 252, 243); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：舞台、人形（人とロボット）、ふきだし、上から見た頭
let theaterG = null;
function theater(x, y, w, h, floorAt) {  // 小さな舞台：うしろの壁、木の床、両わきの幕、上のかざり幕。floorAt = 床の線の高さ（0〜1）
  w = Math.round(w); h = Math.round(h); floorAt = floorAt || 0.74;
  if (!theaterG || theaterG.width !== w || theaterG.height !== h) {
    if (theaterG) theaterG.remove(); theaterG = createGraphics(w, h); let c = theaterG.drawingContext, f = h * floorAt;
    c.beginPath(); c.roundRect(0, 0, w, h, 12); c.clip(); let g = c.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, 'rgb(142,92,132)'); g.addColorStop(1, 'rgb(76,40,78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, f, 0, h); g.addColorStop(0, 'rgb(138,92,70)'); g.addColorStop(1, 'rgb(182,128,90)'); c.fillStyle = g; c.fillRect(0, f, w, h - f);
    c.strokeStyle = 'rgba(80,40,40,0.35)'; c.lineWidth = 1.5; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(w / 2 + (i * w) / 22, f); c.lineTo(w / 2 + (i * w) / 11, h); c.stroke(); }
    g = c.createRadialGradient(w / 2, f + (h - f) * 0.5, 10, w / 2, f + (h - f) * 0.5, w * 0.42); g.addColorStop(0, 'rgba(255,220,150,0.38)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let cw = Math.min(46, w * 0.07); drapes(c, 0, 0, cw, h, [96, 30, 62], [154, 58, 92], 18); drapes(c, w - cw, 0, cw, h, [96, 30, 62], [154, 58, 92], 18);
    let n = Math.round(w / 74), d = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgb(150,54,88)' : 'rgb(132,44,78)'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d, 0); c.quadraticCurveTo((i + 0.5) * d, 44, i * d, 0); c.fill(); c.strokeStyle = 'rgb(236,190,104)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * d, 1); c.quadraticCurveTo((i + 0.5) * d, 44, (i + 1) * d, 1); c.stroke(); }
  }
  image(theaterG, x, y);
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function glow(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.restore(); }   // やわらかい光
function limb(x, y, a1, a2, len, col, sw) {   // うで：肩 (x, y) から 2 本の棒。角度は画面の向き（0 = 右、π/2 = 下）。手の場所を返す
  let ex = x + len * Math.cos(a1), ey = y + len * Math.sin(a1), hx = ex + len * Math.cos(a2), hy = ey + len * Math.sin(a2); noFill(); stroke(...col); strokeWeight(sw); line(x, y, ex, ey); line(ex, ey, hx, hy); return [hx, hy];
}
function puppet(x, y, s, o) {            // 人形。(x, y) = 足もと、s = 高さ。o = { bot: ロボットか, look: 目 [−1〜1, −1〜1], turn: 首の左右 −1〜1, nod: 首の上下 −1〜1, armL, armR: [上うで, 前うで] の角度, talk: 口 0〜1, lamp: 光 0〜1, finger: 指を出す手 'L'・'R', col: 服の色, noArms: うでを描かない }
  o = o || {}; let bot = !!o.bot, look = o.look || [0, 0], turn = clampv(o.turn || 0, -1, 1), nod = clampv(o.nod || 0, -1, 1), col = o.col || (bot ? MINT : SPOT), skin = bot ? [234, 240, 232] : [250, 226, 178], dk = mixCol(col, INK, 0.45);
  let hw = s * 0.19, hy = y - s * 0.77 + nod * s * 0.02, hx = x + turn * s * 0.025, sy = y - s * 0.52, sw = s * 0.052;
  noStroke(); fill(30, 10, 30, 60); ellipse(x, y, s * 0.52, s * 0.07);
  let aL = o.armL || [2.2, 1.75], aR = o.armR || [0.94, 1.39], hands = [];
  let arm = (i) => { if (o.noArms) { hands[i] = [x, sy]; return; } let a = i ? aR : aL, h = limb(x + (i ? 1 : -1) * s * 0.1, sy, a[0], a[1], s * 0.17, dk, sw); hands[i] = h; noStroke(); fill(...skin); ellipse(h[0], h[1], s * 0.085, s * 0.085); if (o.finger === (i ? 'R' : 'L')) { stroke(...skin); strokeWeight(s * 0.026); line(h[0], h[1], h[0] + s * 0.085 * Math.cos(a[1]), h[1] + s * 0.085 * Math.sin(a[1])); } };
  let front = [aL, aR].map((a) => Math.sin(a[0]) + Math.sin(a[1]) < 0.9); front.forEach((f, i) => { if (!f) arm(i); });   // 上げた手は、体より手前に描く
  noStroke(); fill(...col); beginShape(); vertex(x - s * 0.1, y - s * 0.57); vertex(x + s * 0.1, y - s * 0.57); vertex(x + s * 0.21, y - s * 0.03); for (let i = 0; i <= 10; i++) vertex(x + s * (0.21 - 0.042 * i), y - s * (i % 2 ? 0 : 0.03)); vertex(x - s * 0.21, y - s * 0.03); endShape(CLOSE);
  fill(...mixCol(col, KAMI, 0.75)); for (let i = -2; i <= 2; i++) ellipse(x + i * s * 0.045, y - s * 0.555, s * 0.06, s * 0.06); fill(...dk); ellipse(x, y - s * 0.4, s * 0.026, s * 0.026); ellipse(x, y - s * 0.3, s * 0.026, s * 0.026);
  if (bot) { stroke(...dk); strokeWeight(s * 0.014); line(hx, hy - s * 0.15, hx, hy - s * 0.215); if (o.lamp) glow(hx, hy - s * 0.23, s * 0.16, o.lampCol || SPOT, 0.75 * o.lamp); noStroke(); fill(...mixCol([120, 96, 116], o.lampCol || SPOT, o.lamp || 0)); ellipse(hx, hy - s * 0.23, s * 0.055, s * 0.055); fill(...dk); rect(hx - hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); rect(hx + hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); fill(...skin); rect(hx - hw, hy - s * 0.155, hw * 2, s * 0.31, s * 0.09); }
  else { noStroke(); fill(...mixCol(col, INK, 0.62)); ellipse(hx, hy - s * 0.02, hw * 2.16, s * 0.37); fill(...skin); ellipse(hx + turn * s * 0.012, hy + s * 0.022, hw * 1.9, s * 0.305); }
  let fx = hx + turn * s * 0.075, fy = hy + nod * s * 0.045, eyes = [];
  for (let k of [-1, 1]) { let ex = fx + k * s * 0.075 * (1 - 0.18 * Math.abs(turn)), ey = fy - s * 0.012, er = s * 0.052; noStroke(); fill(255); stroke(...dk); strokeWeight(Math.max(1, s * 0.008)); ellipse(ex, ey, er * 2, er * 2.1); noStroke(); fill(...INK); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5, ey + clampv(look[1], -1, 1) * er * 0.5, er * 1.05, er * 1.05); fill(255); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5 - er * 0.18, ey + clampv(look[1], -1, 1) * er * 0.5 - er * 0.2, er * 0.3, er * 0.3); eyes.push([ex, ey]); }
  let t = clampv(o.talk || 0, 0, 1); noStroke(); if (bot) { for (let k = -2; k <= 2; k++) { fill(...mixCol([190, 196, 190], MINTD, t * (1 - Math.abs(k) * 0.2))); rect(fx + k * s * 0.024 - s * 0.008, fy + s * 0.082 - s * 0.012 - t * s * 0.014 * (2 - Math.abs(k)), s * 0.016, s * 0.024 + t * s * 0.028 * (2 - Math.abs(k)), 2); } }
  else { fill(...ROSED); ellipse(fx, fy + s * 0.092, s * 0.06, s * (0.014 + 0.05 * t)); fill(...ROSE, 90); ellipse(fx - s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); ellipse(fx + s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); }
  front.forEach((f, i) => { if (f) arm(i); });
  return { eye: [(eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]], handL: hands[0], handR: hands[1], head: [hx, hy] };
}
function headTop(x, y, r, headA, eyeA, col) {   // 上から見た頭：鼻の向き = 首、黒目の向き = 目（角度は画面の向き）
  push(); translate(x, y); noStroke(); fill(30, 10, 30, 60); ellipse(2, 4, r * 3.1, r * 2.2); push(); rotate(headA); fill(...mixCol(col, INK, 0.35)); rect(-r * 0.75, -r * 1.5, r * 1.2, r * 3, r * 0.6); fill(...col); ellipse(0, 0, r * 2, r * 2); triangle(r * 0.88, -r * 0.28, r * 0.88, r * 0.28, r * 1.32, 0); pop();
  for (let k of [-1, 1]) { let ex = r * 0.62 * Math.cos(headA) - k * r * 0.45 * Math.sin(headA), ey = r * 0.62 * Math.sin(headA) + k * r * 0.45 * Math.cos(headA); fill(255); ellipse(ex, ey, r * 0.62, r * 0.62); fill(...INK); ellipse(ex + r * 0.15 * Math.cos(eyeA), ey + r * 0.15 * Math.sin(eyeA), r * 0.32, r * 0.32); } pop();
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + w * 0.2, y + h - 2, x + w * 0.36, y + h - 2, x + w * 0.16, y + h + 13); if (side > 0) triangle(x + w * 0.64, y + h - 2, x + w * 0.8, y + h - 2, x + w * 0.84, y + h + 13); }   // ふきだし（side = しっぽ：−1 左下、1 右下）
function toy(kind, x, y, r, col) {       // 小さな物：0 丸　1 四角　2 三角　3 星
  stroke(...mixCol(col, INK, 0.5)); strokeWeight(Math.max(1, r * 0.1)); fill(...col); if (kind === 0) ellipse(x, y, r * 2, r * 2); else if (kind === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.16); else if (kind === 2) triangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); else { beginShape(); for (let i = 0; i < 10; i++) { let q = i % 2 ? r * 0.48 : r * 1.08; vertex(x + q * Math.sin((i * Math.PI) / 5), y - q * Math.cos((i * Math.PI) / 5)); } endShape(CLOSE); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SPOT : [214, 194, 208], 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
