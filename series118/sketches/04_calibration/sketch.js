// ============================================
// 04 「80 % 自信」は本当か ─ 葉っぱの名前を当てるしくみ。「80 %」と言った葉を集めて、本当に 80 % 当たっていれば、その自信はちょうどよい。
// びん = 自信の大きさごとに集めた葉。青 = 当たり、だいだい = 外れ。黒い線（口にした自信の平均）と青の高さがそろえば合格。そのずれを葉の数で平均したものが、期待較正誤差（ECE）。
// 直し方：しくみの中の点数を温度 T で割ってから、確からしさに直す。1 番に選ぶ名前は変わらないので、当たる割合もそのまま。自信の大きさだけが変わる（このしくみは、点数を 2.2 倍におおげさにしてある）。
// ← → 温度 T（ドラッグでも）　F ちょうどよい T をさがす　1〜3 自信の見せ方　N 別の葉　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const LEAF04 = ['モミジ', 'イチョウ', 'サクラ', 'マツ'], BOAST04 = 2.2, MANY04 = 2000;   // ★ 葉の名前、おおげさの強さ（植えた答え）、葉の数
const OWN04 = 0.62, SHOW04 = ['数字で見せる', 'ことば 3 段階で', '見せない'];               // ★ 合成の人が自分で当てる割合（この教材で決めた模型）
let heat04 = 1, show04 = 0, seed04 = 1, clock04 = 0, pool04 = [], best04 = 1, now04 = null, face04 = 0, team04 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { heat04 = 1; show04 = 0; seed04 = 1; clock04 = 0; pick04(); }
function pick04() { seedRng(400 + seed04); pool04 = make04(MANY04, BOAST04); best04 = fit04(pool04); refresh04(); }
function refresh04() { now04 = judge04(pool04, heat04); team04 = { raw: rangeN(3).map((k) => team04of(judge04(pool04, 1), k)), fit: rangeN(3).map((k) => team04of(judge04(pool04, best04), k)) }; }

// ---- 合成のしくみ：4 つの名前の点数 z。答えは softmax(z) のくじなので、z のままなら自信はちょうどよい。口にするのは z × おおげさ
function soft04(z, T) { let m = Math.max(...z), e = z.map((v) => Math.exp((v - m) / T)), s = sumOf(e); return e.map((v) => v / s); }
function make04(n, boast) { return rangeN(n).map(() => { let z = LEAF04.map(() => 1.5 * randn()), p = soft04(z, 1), u = rnd(), k = 0; while (k < 3 && (u -= p[k]) > 0) k++; return { z: z.map((v) => v * boast), ans: k }; }); }
function nll04(pool, T) { let s = 0; for (let q of pool) s -= Math.log(Math.max(1e-300, soft04(q.z, T)[q.ans])); return s / pool.length; }   // 答えに付けた確からしさの、−log の平均（小さいほどよい）
function fit04(pool) { let a = 0.3, b = 6; for (let i = 0; i < 30; i++) { let m = a + (b - a) * 0.382, q = a + (b - a) * 0.618; if (nll04(pool, m) < nll04(pool, q)) b = q; else a = m; } return (a + b) / 2; }   // 谷を、両側からはさんでさがす
function judge04(pool, T) {              // 1 枚ずつの [自信, 当たり] と、10 本のびん
  let list = pool.map((q) => { let p = soft04(q.z, T), k = argMax(p); return { conf: p[k], hit: k === q.ans, k }; }), jar = rangeN(10).map(() => ({ n: 0, conf: 0, hit: 0 })); for (let r of list) { let j = jar[Math.min(9, Math.floor(r.conf * 10))]; j.n++; j.conf += r.conf; j.hit += r.hit; }
  return { list, jar, ece: sumOf(jar.map((j) => Math.abs(j.conf - j.hit))) / pool.length, acc: meanOf(list.map((r) => +r.hit)) };
}
// ---- 人の任せ方の模型：見えた自信が自分の腕前より高いほど、しくみに合わせる。合わせないときは、自分の答え（当たる割合 OWN04）
function word04(c) { return c < 0.55 ? 0 : c < 0.85 ? 1 : 2; }
function team04of(j, kind) { return meanOf(j.list.map((r) => { let c = kind === 0 ? r.conf : kind === 1 ? [0.42, 0.7, 0.93][word04(r.conf)] : 0.72, f = 1 / (1 + Math.exp(-(c - OWN04) * 25)); return f * r.hit + (1 - f) * OWN04; })); }

function draw() {
  let dt = frameSec(); face04 += dt * 0.5; if (autoOn) { clock04 += dt; let t = clock04 % 24, T = t < 4 ? 1 : t < 12 ? 1 + (best04 - 1) * smooth01((t - 4) / 5) : t < 19 ? best04 + (4 - best04) * smooth01((t - 12) / 4) : 4 - 3 * smooth01((t - 19) / 3); show04 = Math.floor(clock04 / 8) % 3; if (Math.abs(T - heat04) > 0.004) { heat04 = T; now04 = judge04(pool04, T); } }
  printBg(); hudTitle('「80 % 自信」は本当か', '← → 温度 T（ドラッグでも）　F ちょうどよい T をさがす　1〜3 自信の見せ方　N 別の葉　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124; guide04(30, 84, lw, h * 0.32); jars04(30, 84 + h * 0.32 + 14, lw, h * 0.68 - 14); side04(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function leaf04(k, x, y, s, col) {       // 葉の絵（名前ごとに 1 つの式）
  push(); translate(x, y); noStroke(); fill(...col); if (k === 3) { stroke(...col); strokeWeight(s * 0.045); for (let i = -5; i <= 5; i++) line(0, s * 0.5, s * 0.095 * i, -s * 0.45 + Math.abs(i) * s * 0.05); } else { beginShape(); for (let i = 0; i <= 80; i++) { let a = (i / 80) * 2 * Math.PI, r = k === 0 ? 0.15 + 0.38 * Math.pow(Math.abs((((5 * a) / (2 * Math.PI)) % 1) - 0.5) * 2, 1.7) : k === 2 ? 0.42 + 0.018 * Math.cos(26 * a) : 0; if (k === 0) vertex(s * r * Math.sin(a), -s * r * Math.cos(a)); else if (k === 2) vertex(s * r * 0.66 * Math.sin(a), -s * r * 1.12 * Math.cos(a) * (1 + 0.1 * Math.cos(a))); else { let u = i / 80, b = (u - 0.5) * 2.3; vertex(s * 0.62 * Math.sin(b), s * 0.25 - s * 0.66 * Math.cos(b) * (1 - 0.3 * Math.exp(-b * b * 60) + 0.03 * Math.cos(b * 20))); } } if (k === 1) vertex(0, s * 0.3); endShape(CLOSE); rect(-s * 0.018, s * 0.2, s * 0.036, s * 0.36); } pop();
}
function guide04(x, y, w, h) {           // 上：いま見ている葉と、しくみのことば
  sheet(x, y, w, h); let n = Math.floor(w / 118), first = Math.floor(face04), u = face04 - first; clipBox(x, y, w, h, 8, () => { for (let i = 0; i <= n; i++) { let q = pool04[(first + i) % pool04.length], r = now04.list[(first + i) % pool04.length], X = x + 62 + (i - u) * 118; leaf04(q.ans, X, y + h * 0.36, Math.min(82, h * 0.44), r.hit ? INKB : INKO); say(LEAF04[r.k] + '！', X, y + h * 0.75, INK, 14, CENTER); say(show04 === 0 ? fmtN(r.conf * 100, 0) + ' %' : show04 === 1 ? ['たぶん', 'おそらく', 'きっと'][word04(r.conf)] : '―', X, y + h * 0.75 + 20, DIMC, 14, CENTER); if (!r.hit) say('ほんとうは ' + LEAF04[q.ans], X, y + h * 0.75 + 38, BADC, 12, CENTER); } });
}
function jars04(x, y, w, h) {            // 下：自信ごとのびん（信頼度の図）
  sheet(x, y, w, h, '「○ % 自信」と言った葉のうち、当たった割合'); let x0 = x + 54, y0 = y + 48, bw = (w - 74) / 10, bh = h - 112; for (let v of [0, 0.5, 1]) { stroke(...LINEC); strokeWeight(1); line(x0, y0 + bh * (1 - v), x0 + bw * 10, y0 + bh * (1 - v)); say(v * 100 + ' %', x0 - 8, y0 + bh * (1 - v) + 5, DIMC, 12, RIGHT); }
  now04.jar.forEach((j, i) => { let X = x0 + i * bw + 5, w2 = bw - 10; say(i * 10 + '〜', X + w2 / 2, y0 + bh + 18, DIMC, 12, CENTER); if (!j.n) return; let a = j.hit / j.n, c = j.conf / j.n; noStroke(); fill(...PALO); rect(X, y0, w2, bh, 6); dotFill(X, y0, w2, bh * (1 - a), INKO, 1.8, 7); fill(...INKB); rect(X, y0 + bh * (1 - a), w2, bh * a, 0, 0, 6, 6); noFill(); stroke(...INK); strokeWeight(1.2); rect(X, y0, w2, bh, 6); strokeWeight(4); line(X - 4, y0 + bh * (1 - c), X + w2 + 4, y0 + bh * (1 - c)); say(j.n + ' 枚', X + w2 / 2, y0 + bh + 34, DIMC, 12, CENTER); });
  let y2 = y + h - 8; say('青 = 当たり', x + w - 352, y + 25, INKB, 13); say('だいだい = 外れ', x + w - 266, y + 25, TXO, 13); say('黒い線 = 口にした自信', x + w - 146, y + 25, INK, 13);
}
function side04(x, y, w, h) {
  sheet(x, y, w, h, '温度で直す'); drawKnob('heat', x + 24, y + 76, w - 48, heat04, 0.5, 5, '温度 T（1 = そのまま）', fmtN(heat04)); let bx = x + 24 + ((w - 48) * (best04 - 0.5)) / 4.5; noStroke(); fill(...INKO); triangle(bx - 6, y + 94, bx + 6, y + 94, bx, y + 85); say('ちょうどよい T = ' + fmtN(best04), clampv(bx, x + 84, x + w - 84), y + 110, TXO, 13, CENTER);
  let nl = nll04cache(), rows = [['当たる割合（変わらない）', fmtN(now04.acc * 100, 1) + ' %'], ['口にした自信の平均', fmtN(meanOf(now04.list.map((r) => r.conf)) * 100, 1) + ' %'], ['期待較正誤差 ECE', fmtN(now04.ece, 3)], ['外れた驚き（−log の平均）', fmtN(nl, 3)]]; rows.forEach(([a, b], i) => { say(a, x + 18, y + 146 + i * 27, DIMC, 14); say(b, x + w - 18, y + 146 + i * 27, i === 2 ? TXO : INK, 16, RIGHT); });
  sayBox('びんごとの枚数にはくじのぶれがあるので、自信がちょうどよくても ECE は 0 にならない（2000 枚で 0.02〜0.04 くらい）。', x + 18, y + 262, w - 36, DIMC, 13); stroke(...LINEC); strokeWeight(1); line(x + 18, y + 322, x + w - 18, y + 322);
  say('人と組んだときの当たる割合', x + 18, y + 350, INK, 15); say('（この教材で決めた模型）', x + 18, y + 370, DIMC, 13); SHOW04.forEach((s, i) => { let Y = y + 400 + i * 66; if (i === show04) { noStroke(); fill(...PALO); rect(x + 10, Y - 20, w - 20, 62, 8); } say(i + 1 + ' ' + s, x + 18, Y, INK, 14); [['おおげさ', team04.raw[i], INKM], ['直した', team04.fit[i], INKB]].forEach(([t, v, c], k) => { let yy = Y + 17 + k * 17, L = w - 160; say(t, x + 30, yy, DIMC, 12); noStroke(); fill(...LINEC); rect(x + 88, yy - 9, L, 9, 4); fill(...c); rect(x + 88, yy - 9, L * clampv((v - 0.5) / 0.3, 0, 1), 9, 4); say(fmtN(v * 100, 1) + ' %', x + w - 18, yy, INK, 13, RIGHT); }); });
  sayBox('自分だけなら ' + fmtN(OWN04 * 100, 0) + ' %。自信が正しければ、任せる葉と自分で見る葉を分けられる。', x + 18, y + 612, w - 36, DIMC, 13);
}
let nllAt04 = [-1, 0, null];
function nll04cache() { if (nllAt04[0] !== heat04 || nllAt04[2] !== pool04) nllAt04 = [heat04, nll04(pool04, heat04), pool04]; return nllAt04[1]; }
function turn04(T) { heat04 = clampv(T, 0.5, 5); now04 = judge04(pool04, heat04); }
function mousePressed() { if (knobGrab()) { autoOn = false; turn04(knobValue('heat')); } return false; }
function mouseDragged() { if (knobHeld) turn04(knobValue('heat')); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('calibration', restart04)) return false;
  if (key === RIGHT_ARROW) turn04(heat04 + 0.1); else if (key === LEFT_ARROW) turn04(heat04 - 0.1); else if (key === 'f' || key === 'F') turn04(best04); else if (key >= '1' && key <= '3') show04 = +key - 1; else if (key === 'n' || key === 'N') { seed04++; pick04(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. T = 1 では、「90〜100 %」のびんは本当に 9 割以上当たっている？
// 2. T を 5 まで上げると、黒い線と青はどちら向きにずれる？ 自信がなさすぎる、とはどういうこと？
// 3. 下の棒：自信を直すと、どの見せ方がいちばん得をする？
// 4. ★ BOAST04 を 1 にすると、ちょうどよい T はいくつになる？ 0.5 では？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(41); let a = make04(12000, 1), b = make04(6000, BOAST04), T = fit04(b), raw = judge04(b, 1), fix = judge04(b, T); check('点数のままのしくみは、ECE がほぼ 0（1.2 万枚で 0.02 より小さい）', judge04(a, 1).ece < 0.02); check('おおげさなしくみは、ECE が大きい', raw.ece > 0.1); check('植えたおおげさの強さ 2.2 が、T としてもどってくる', near(T, BOAST04, 0.2));
  check('温度は、1 番に選ぶ名前を変えない → 当たる割合も同じ', raw.list.every((r, i) => r.k === fix.list[i].k) && raw.acc === fix.acc); let c = make04(4000, BOAST04); check('直すと、合わせるのに使っていない葉でも、驚きも ECE も小さくなる', nll04(c, T) < nll04(c, 1) - 0.05 && judge04(c, T).ece < judge04(c, 1).ece / 2); check('T = 1 のまわりより、さがした T の驚きが小さい（谷）', nll04(b, T) <= nll04(b, T * 1.1) && nll04(b, T) <= nll04(b, T / 1.1));
  let ord = true, flip = 0; for (let i = 0; i < 400; i++) { let p = soft04(c[i].z, 1), q = soft04(c[i].z, T); for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) if ((p[j] - p[k]) * (q[j] - q[k]) < 0) ord = false; let d = c[i + 400], u = Math.max(...p) - Math.max(...soft04(d.z, 1)), v = Math.max(...q) - Math.max(...soft04(d.z, T)); if (u * v < 0) flip++; } check('1 枚の中の順番は変わらない。でも、葉どうしの自信の順番は変わることがある', ord && flip > 0);
  check('びんの枚数の合計 = 葉の数', sumOf(raw.jar.map((j) => j.n)) === 6000); check('自信を直すと、数字で見せたときの組の成績が上がる（この模型では）', team04of(fix, 0) > team04of(raw, 0) + 0.01); rngPop(); reportSelfTest();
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
function printBg() {                    // 刷りものの紙：左下に青、右上にだいだいの網点（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); bgPrint.background(...PAPER); let c = bgPrint.drawingContext, D = Math.hypot(width, height);
    for (let [col, ox, oy, ang] of [[INKB, 0, height, 0.26], [INKO, width, 0, 1.31]]) { c.fillStyle = css(col, 0.2); let ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(D / 11); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { let x = ox + (i * ca - j * sa) * 11, y = oy + (i * sa + j * ca) * 11, r = 4.4 * (1 - Math.hypot(x - ox, y - oy) / (D * 0.34)); if (r > 0.3 && x > -6 && y > -6 && x < width + 6 && y < height + 6) { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); } } }
  }
  image(bgPrint, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（2 色の版が少しずれて重なる）
  noStroke(); drawingContext.save(); drawingContext.globalCompositeOperation = 'multiply'; fill(130, 160, 216); rect(0, 15, 14, 30); fill(247, 172, 104); rect(5, 20, 14, 30); drawingContext.restore();
  textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(80, 60, 40, 46); rect(x + 3, y + 4, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...INKB); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : INKB)); ellipse(x + w * u, y, 16, 16);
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
// ---- 絵の道具：人・しくみ・ふきだし・網点
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function inkOver(f) { let c = drawingContext; c.save(); c.globalCompositeOperation = 'multiply'; f(); c.restore(); }   // 重なりがこくなる刷り方（かけ算）
function personMark(x, y, s, col) {      // 人（合成の利用者）。(x, y) = 足もと、s = 高さ
  noStroke(); fill(...(col || INKO)); ellipse(x, y - s * 0.79, s * 0.36, s * 0.36); beginShape(); for (let i = 0; i <= 12; i++) { let a = Math.PI + (Math.PI * i) / 12; vertex(x + s * 0.31 * Math.cos(a), y - s * 0.22 + s * 0.34 * Math.sin(a)); } vertex(x + s * 0.31, y); vertex(x - s * 0.31, y); endShape(CLOSE);
}
function machineMark(x, y, s, col) {     // しくみ（機械）。(x, y) = 下のまん中、s = 高さ
  col = col || INKB; stroke(...col); strokeWeight(Math.max(1.5, s * 0.05)); line(x, y - s * 0.7, x, y - s * 0.9); noStroke(); fill(...INKO); ellipse(x, y - s * 0.93, s * 0.13, s * 0.13); fill(...col); rect(x - s * 0.38, y - s * 0.72, s * 0.76, s * 0.72, s * 0.14); fill(...KAMI); rect(x - s * 0.26, y - s * 0.58, s * 0.52, s * 0.28, s * 0.06); fill(...col); rect(x - s * 0.16, y - s * 0.5, s * 0.08, s * 0.12); rect(x + s * 0.08, y - s * 0.5, s * 0.08, s * 0.12);
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + 2, y + h * 0.4, x + 2, y + h * 0.75, x - 11, y + h * 0.62); if (side > 0) triangle(x + w - 2, y + h * 0.4, x + w - 2, y + h * 0.75, x + w + 11, y + h * 0.62); }   // ふきだし（side = しっぽの向き −1 左、1 右）
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function dotFill(x, y, w, h, col, r, gap) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(col); c.beginPath(); for (let j = 0, Y = y; Y < y + h + gap; j++, Y += gap * 0.8) for (let X = x + (j % 2 ? gap / 2 : 0); X < x + w + gap; X += gap) { c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 2 * Math.PI); } c.fill(); c.restore(); }   // 網点でぬる
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TXO : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
