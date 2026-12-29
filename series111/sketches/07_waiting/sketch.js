// ============================================
// 07 待ち時間の見せ方 ─ お茶が入るまでの、同じ待ち時間を、6 つの見せ方でくらべる。
// 点線 = 本当の進み具合、色の線 = 画面に見せた数。2 つの差のいちばん大きい所を「見せかけのずれ」とし、
// 0.15 をこえるか、終わる前に 100 % を見せたら「だます表示」とする（この教材で決めた線引き）。
// ★ 体感の長さと信頼も、この教材で決めた模型。本物の人の待ち時間の感じ方ではない。
// 1〜6 えらぶ　← → 本当にかかる時間　N 仕事の進み方を変える　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const PLAN07 = 8;                        // ★ 5 番の表示が思いこんでいる時間 [秒]
const LIMIT07 = 0.15;                    // ★ 見せかけのずれの、ゆるせる大きさ
const KIND07 = [['ぐるぐる', '数字を見せない'], ['正直なバー', '終わった仕事の割合'], ['正直なバー＋ことば', 'いま何をしているか'], ['終わったら 1 つずつ', '6 つの仕事に印をつける'], ['作りもののバー', '時計だけで進む'], ['すぐ 90 % のバー', '最後でずっと待たせる']];
const TASK07 = ['水をくむ', '湯をわかす', '茶葉を選ぶ', 'むらす', 'そそぐ', 'はこぶ'];
let real07 = 8, seed07 = 1, sel07 = 1, clock07 = 0, run07 = 0, job07 = null, sum07 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { real07 = 8; seed07 = 1; sel07 = 1; clock07 = 0; run07 = 0; renew07(); }
function renew07() { job07 = makeJob07(seed07); sum07 = KIND07.map((_, k) => measure07(k, job07, real07)); }
function makeJob07(seed) { rngPush(700 + seed); let d = []; for (let i = 0; i < 6; i++) d.push(i === 1 || i === 3 ? 2.2 + 1.6 * rnd() : 0.35 + 0.5 * rnd()); rngPop(); let s = sumOf(d), c = [0]; for (let v of d) c.push(c[c.length - 1] + v / s); c[6] = 1; return c; }   // 6 つの仕事の区切り（時間の割合）。湯をわかす・むらす、が長い
function truth07(c, u) { u = clampv(u, 0, 1); for (let i = 0; i < 6; i++) if (u <= c[i + 1]) return (i + (u - c[i]) / (c[i + 1] - c[i])) / 6; return 1; }   // 本当の進み具合：6 つの仕事のうち、いくつ終わったか
function shown07(k, c, t, T) {           // 見せ方 k が、始めてから t 秒に見せる割合（本当は T 秒かかる）。null = 数字なし
  let u = t / T, w = truth07(c, u); if (k === 0) return null; if (k === 1 || k === 2) return w; if (k === 3) return u >= 1 ? 1 : Math.floor(w * 6 + 1e-9) / 6; if (k === 4) return Math.min(1, t / PLAN07); return u >= 1 ? 1 : 0.9 * (1 - Math.exp(-t / 1.1));
}
function measure07(k, c, T) {            // → { gap: 見せかけのずれ, early: 終わる前に 100 % か, trick, felt, trust }。4 番は 1 つ分（1/6）までは丸めなので、下に外れる分は数えない
  let gap = 0, early = false; for (let i = 0; i < 800; i++) { let t = (T * i) / 800, s = shown07(k, c, t, T); if (s === null) break; let d = s - truth07(c, t / T); gap = Math.max(gap, k === 3 ? (d > 0 ? d : Math.max(0, -d - 1 / 6)) : Math.abs(d)); if (s >= 1) early = true; }
  let trick = gap > LIMIT07 || early, felt = T * [1.35, 1.1, 0.95, 1.0, 1.05, 1.15][k], trust = 0.5; for (let n = 0; n < 10; n++) trust += 0.3 * ((trick ? clampv(0.75 - 1.6 * gap, 0, 1) : k ? 0.95 : 0.6) - trust); return { gap, early, trick, felt, trust };
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; run07 += dt; if (run07 > real07 + 1.8) { run07 = 0; if (autoOn) { let k = Math.floor(clock07) % 3; clock07++; real07 = [12, 6, 8][k]; if (k === 2) seed07 = (seed07 % 5) + 1; renew07(); } } if (autoOn) sel07 = Math.floor((run07 / (real07 + 1.8)) * 5.999) % 6;
  yukaBg(); hudTitle('待ち時間の見せ方', '1〜6 えらぶ　← → 本当にかかる時間　N 仕事の進み方を変える　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 88, w = width * 0.66, h = height - 134, cw = (w - 28) / 3, ch = (h - 14) / 2, t = Math.min(run07, real07), u = t / real07, w0 = truth07(job07, u);
  KIND07.forEach((k, i) => card07(i, x + (i % 3) * (cw + 14), y + Math.floor(i / 3) * (ch + 14), cw, ch, t, u, w0));
  let rx = x + w + 26, rw = width - rx - 36, m = sum07[sel07]; panelBox(rx, y, rw, h); let q = y + 32; say('本当にかかる時間 ' + fmtN(real07, 0) + ' 秒', rx + 18, q, INK, 17); say('いま ' + fmtN(t, 1) + ' 秒・本当の進み具合 ' + fmtN(w0 * 100, 0) + ' %', rx + 18, q + 26, DIMC, 13);
  let bh = Math.min(30, (h - 330) / 6); say('見せかけのずれ（右の線 = ' + LIMIT07 + '）', rx + 18, q + 60, INK, 14); sum07.forEach((s, i) => { let yy = q + 74 + i * bh, bx = rx + 40, bw = rw - 118; say(i + 1, rx + 20, yy + 14, i === sel07 ? KAKI : DIMC, 14); hbar(bx, yy + 4, bw, 11, s.gap / 0.8, s.trick ? BADC : TATAMI); stroke(...INK); strokeWeight(1.5); line(bx + (bw * LIMIT07) / 0.8, yy + 1, bx + (bw * LIMIT07) / 0.8, yy + 18); say(i ? (s.trick ? 'だます' : '正直') : '数なし', rx + rw - 14, yy + 15, s.trick ? BADC : i ? OKC : DIMC, 13, RIGHT); });
  let q2 = q + 92 + 6 * bh; say((sel07 + 1) + ' ' + KIND07[sel07][0], rx + 18, q2, KAKI, 17); say('体感の長さ（模型）' + fmtN(m.felt, 1) + ' 秒', rx + 18, q2 + 28, INK, 14); hbar(rx + 18, q2 + 36, rw - 36, 9, m.felt / 18, AIIRO); say('10 回使ったあとの信頼（模型）' + fmtN(m.trust * 100, 0) + ' %', rx + 18, q2 + 68, INK, 14); hbar(rx + 18, q2 + 76, rw - 36, 9, m.trust, m.trick ? BADC : TATAMI);
  sayBox([`ぐるぐるは、うそではないが、あとどれくらいかがわからない。`, `仕事の進み方がでこぼこなら、バーもでこぼこに。それが正直。`, `何をしているかがわかると、止まって見えても待てる（模型）。`, `細かい途中は見せないが、見せた印は本当。`, m.early ? `終わっていないのに 100 % になった。思っていた時間より長くかかったから。` : m.gap > LIMIT07 ? `なめらかに進むが、仕事とは関係がない。` : `たまたま合っているだけ。`, `はじめは速く見えて、最後に長く止まる。くり返すと、だれも信じなくなる（模型）。`][sel07], rx + 18, q2 + 110, rw - 36, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function card07(i, x, y, w, h, t, u, w0) {
  let on = i === sel07, s = shown07(i, job07, t, real07), bad = sum07[i].trick, col = bad ? BADC : [KIGI, AIIRO, TATAMI, KUWA, KAKI, KAKI][i], done = u >= 1; panelBox(x, y, w, h); if (on) { noFill(); stroke(...KAKI); strokeWeight(3); rect(x, y, w, h, 12); } say((i + 1) + ' ' + KIND07[i][0], x + 16, y + 28, INK, 16); say(KIND07[i][1], x + 16, y + 48, DIMC, 12);
  let cx = x + w * 0.5, cy = y + h * 0.42, r = Math.min(w, h) * 0.17, lv = s === null ? 0.5 : s; softDot(cx, cy, r * 2.4, [255, 226, 160], 0.6); clipBox(cx - r, cy - r * 0.9, 2 * r, 1.9 * r, [6, 6, r * 0.8, r * 0.8], () => { noStroke(); fill(236, 228, 210); rect(cx - r, cy - r, 2 * r, 2 * r); if (s !== null) { let ly = cy + r - 1.8 * r * lv; fill(150, 166, 74); beginShape(); vertex(cx - r, cy + r); for (let k = 0; k <= 12; k++) vertex(cx - r + (2 * r * k) / 12, ly + 3 * Math.sin(k * 0.9 + run07 * 4)); vertex(cx + r, cy + r); endShape(CLOSE); } }); noFill(); stroke(...AIIRO); strokeWeight(4); rect(cx - r, cy - r * 0.9, 2 * r, 1.9 * r, 6, 6, r * 0.8, r * 0.8);
  if (i === 0) for (let k = 0; k < 9; k++) { let a = (k / 9) * 2 * Math.PI + (done ? 0 : run07 * 3); noStroke(); fill(...KIGI, done ? 60 : 40 + 24 * k); ellipse(cx + r * 0.55 * Math.cos(a), cy + r * 0.55 * Math.sin(a), 9, 9); }
  if (done) { stroke(...AIIRO, 130); strokeWeight(2.5); noFill(); for (let k = -1; k <= 1; k++) bezier(cx + k * r * 0.45, cy - r * 1.05, cx + k * r * 0.45 + 9, cy - r * 1.3, cx + k * r * 0.45 - 9, cy - r * 1.5, cx + k * r * 0.45, cy - r * 1.75); }
  let bx = x + 18, bw = w - 36, by = y + h * 0.62; if (i === 3) for (let k = 0; k < 6; k++) { let ok = s >= (k + 1) / 6 - 1e-9; noStroke(); fill(...(ok ? KUWA : LINEC)); ellipse(bx + (bw * (k + 0.5)) / 6, by + 6, 17, 17); if (ok) { stroke(255); strokeWeight(2); let c0 = bx + (bw * (k + 0.5)) / 6; line(c0 - 4, by + 6, c0 - 1, by + 9); line(c0 - 1, by + 9, c0 + 5, by + 2); } } else if (s !== null) hbar(bx, by, bw, 13, s, col);
  let nowT = Math.min(5, Math.floor(w0 * 6 + 1e-9)); say(done ? 'できました' : i === 0 ? 'お待ちください' : i === 2 ? TASK07[nowT] + '（' + (nowT + 1) + '/6）' : fmtN(s * 100, 0) + ' %', cx, by + 34, s !== null && s >= 1 && !done ? BADC : INK, 14, CENTER);
  let gy = y + h * 0.76, gh = h * 0.2, X = (v) => bx + v * bw, Y = (v) => gy + gh - v * gh; stroke(...LINEC); strokeWeight(1); line(bx, gy + gh, bx + bw, gy + gh); line(bx, gy, bx + bw, gy); drawingContext.setLineDash([4, 4]); stroke(...INK); strokeWeight(1.5); polyline(Array.from({ length: 41 }, (_, k) => [X(k / 40), Y(truth07(job07, k / 40))])); drawingContext.setLineDash([]); if (s !== null) { stroke(...col); strokeWeight(3); let pts = []; for (let k = 0; k <= 60; k++) { let a = (u * k) / 60; pts.push([X(a), Y(shown07(i, job07, a * real07 * (a >= 1 ? 1 : 0.99999), real07))]); } if (u > 0.01) polyline(pts); } stroke(...KAKI, 150); strokeWeight(1); line(X(u), gy, X(u), gy + gh);
}
function mousePressed() { let w = width * 0.66, h = height - 134, c = Math.floor((mouseX - 40) / ((w + 14) / 3)), r = Math.floor((mouseY - 88) / ((h + 14) / 2)); if (c >= 0 && c < 3 && r >= 0 && r < 2) { sel07 = r * 3 + c; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('waiting', restart07)) return false;
  if (key >= '1' && key <= '6') sel07 = +key - 1; else if (key === LEFT_ARROW) { real07 = Math.max(4, real07 - 1); run07 = 0; renew07(); } else if (key === RIGHT_ARROW) { real07 = Math.min(16, real07 + 1); run07 = 0; renew07(); } else if (key === 'n' || key === 'N') { seed07 = (seed07 % 9) + 1; run07 = 0; renew07(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 本当の時間を 14 秒にすると、5 番の「作りもののバー」はどうなる？
// 2. 6 つの中で、いちばん待ちたくないのは？ となりの人と理由をくらべよう
// 3. ★ LIMIT07 を 0.3 にゆるめると、どの表示が「正直」に変わる？ その線引きは、使う人にとって公平？
// 4. 「待っているあいだに楽しいものを見せる」のは、親切？ それとも、ごまかし？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let js = []; for (let s = 1; s <= 9; s++) js.push(makeJob07(s)); let mono = true, end = true, n = 0;
  for (let c of js) for (let T of [4, 8, 14]) for (let k of [1, 2, 3]) { let last = -1; for (let i = 0; i <= 400; i++) { let t = (T * i) / 400, s = shown07(k, c, t, T); if (s < last - 1e-12) mono = false; if (i < 400 && s >= 1) end = false; if (i === 400 && s !== 1) end = false; last = s; n++; } }
  check('正直な表示（2〜4）は、あともどりしない', mono && n > 30000); check('正直な表示は、終わった時にちょうど 100 %、その前には 100 % にならない', end);
  let M = (k, T) => js.map((c) => measure07(k, c, T)); check('正直な表示は、9 通りの仕事 × 3 つの時間で、どれも「だます」と判定されない', [1, 2, 3].every((k) => [4, 8, 14].every((T) => M(k, T).every((m) => !m.trick && m.gap < 1e-9))));
  check('すぐ 90 % のバーは、いつも「だます」（ずれは、ゆるせる大きさの 2 倍以上）', [4, 8, 14].every((T) => M(5, T).every((m) => m.trick && m.gap > 2 * LIMIT07))); check('作りもののバーは、思ったより長くかかると、終わる前に 100 %', M(4, 14).every((m) => m.early && m.trick) && M(4, 8).every((m) => !m.early)); check('本当の時間が同じでも、作りもののバーは仕事のでこぼこからずれる（9 通りとも 0.1 以上）', M(4, 8).every((m) => m.gap > 0.1));
  check('10 回使ったあとの信頼（模型）は、正直な表示が、だます表示より高い', M(1, 8)[0].trust > M(5, 8)[0].trust + 0.3 && KIND07.every((_, k) => M(k, 8).every((m) => m.trust >= 0 && m.trust <= 1))); reportSelfTest();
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
