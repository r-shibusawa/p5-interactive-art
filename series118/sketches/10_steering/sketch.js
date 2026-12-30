// ============================================
// 10 操れる生成 ─ 種つきの規則が、版画の町を作る。気に入らないとき、どう伝える？ 全部作り直し・つまみ・見本・部分だけ描き直し。
// ひとつひとつのますの乱数を「町の種・ますの番号・ますの描き直し回数」から直接作るので、ある所だけ描き直しても、ほかのますは 1 ビットも変わらない。つまみを動かしても、同じ乱数のまま、量だけがなめらかに変わる。
// 右の地図は、いまの操作で変わったます。「どの操作が、どこを変えるか」がわかると、作る人が舵を取れる。
// ドラッグ = 囲んだ所だけ描き直す　1〜3 つまみを選ぶ　← → 動かす　E 見本に合わせる　N 全部作り直し　Z 戻す　L 囲んだ所を守る　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const NX10 = 14, NY10 = 7, START10 = { tall: 0.45, tree: 0.35, lit: 0.4 };   // ★ 町の大きさと、つまみのはじめの値（0〜1）
const KNOB10 = [['tall', '建物の高さ'], ['tree', '木の多さ'], ['lit', '明かりのついた窓']], GOAL10 = { tall: 0.8, tree: 0.15, lit: 0.75, seed: 77 };   // ★ 見本の町（植えた答え）
let town10 = null, past10 = [], sel10 = 0, box10 = null, drag10 = null, clock10 = 0, beat10 = 0, what10 = '', diff10 = [], area10 = [0, 0, 1, 1], old10 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { town10 = { seed: 5, again: rangeN(NX10 * NY10).map(() => 0), lock: rangeN(NX10 * NY10).map(() => null), ...START10 }; past10 = []; sel10 = 0; box10 = [8, 1, 11, 4]; drag10 = null; clock10 = 0; beat10 = 0; what10 = 'はじめの町'; diff10 = rangeN(NX10 * NY10).map(() => 0); old10 = null; }

// ---- ますごとの乱数：番号から直接作る（前のますを何回引いたかに、よらない）
function cell10(seed, i, again) { rngPush((Math.imul(seed + 1, 73856093) ^ Math.imul(i + 1, 19349663) ^ Math.imul(again + 1, 83492791)) >>> 0); let r = rangeN(24).map(() => rnd()); rngPop(); return r; }
function make10(t, i) {                  // ます i の中身。同じ種・同じつまみなら、いつも同じ
  if (t.lock[i]) return t.lock[i]; let r = cell10(t.seed, i, t.again[i]), isTree = r[0] < t.tree; if (isTree) return { kind: 1, h: 0.45 + 0.4 * r[1], w: 0.5 + 0.35 * r[2], win: 0, all: 0, roof: 0, ink: Math.floor(r[3] * 3), wins: [] };
  let wins = rangeN(12).map((k) => (r[8 + k] < t.lit ? 1 : 0)); return { kind: 0, h: clampv(0.16 + 0.62 * t.tall + 0.3 * (r[1] - 0.5), 0.1, 1), w: 0.62 + 0.3 * r[2], roof: Math.floor(r[4] * 4), ink: Math.floor(r[3] * 3), win: sumOf(wins), all: 12, wins };
}
function all10(t) { return t.again.map((_, i) => make10(t, i)); }
function same10(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function change10(name, f) { old10 = all10(town10); past10.push(JSON.stringify(town10)); if (past10.length > 60) past10.shift(); f(town10); what10 = name; count10(); }
function count10() { let b = all10(town10); diff10 = b.map((c, i) => (old10 && !same10(c, old10[i]) ? 1 : 0)); }
function inside10(b) { return rangeN(NX10 * NY10).filter((i) => { let c = i % NX10, r = Math.floor(i / NX10); return c >= b[0] && c <= b[2] && r >= b[1] && r <= b[3]; }); }
function part10(b) { change10('囲んだ ' + inside10(b).length + ' ますだけ描き直した', (t) => { for (let i of inside10(b)) t.again[i]++; }); }
function lock10(b) { let c = all10(town10), I = inside10(b), on = I.some((i) => !town10.lock[i]); change10(on ? '囲んだ所を守った' : '守りをはずした', (t) => I.forEach((i) => (t.lock[i] = on ? c[i] : null))); }
function undo10() { if (!past10.length) return; old10 = all10(town10); town10 = JSON.parse(past10.pop()); what10 = '1 つ戻した'; count10(); }
// ---- 見本：できあがった町の絵だけから、つまみの値を読み取る（木の割合、平均の高さ、明かりの割合）
function read10(c) { let b = c.filter((q) => !q.kind); return { tree: 1 - b.length / c.length, tall: b.length ? clampv((meanOf(b.map((q) => q.h)) - 0.16) / 0.62, 0, 1) : 0.5, lit: b.length ? sumOf(b.map((q) => q.win)) / sumOf(b.map((q) => q.all)) : 0.5 }; }
function sample10() { let g = goal10(); return { cells: all10(g), g }; }
function goal10() { return { again: rangeN(NX10 * NY10).map(() => 0), lock: rangeN(NX10 * NY10).map(() => null), ...GOAL10 }; }
function match10() { let v = read10(sample10().cells); change10('見本から、つまみ 3 つを読み取った', (t) => Object.assign(t, v)); }
function move10(id, v) { change10(KNOB10.find((k) => k[0] === id)[1] + 'を動かした', (t) => (t[id] = Math.round(clampv(v, 0, 1) * 100) / 100)); }
function demo10() { let i = beat10++ % 8; if (i === 0) part10(box10); else if (i === 1) { box10 = [2, 3, 5, 6]; part10(box10); } else if (i === 2) { sel10 = 0; move10('tall', 0.7); } else if (i === 3) { sel10 = 2; move10('lit', 0.8); } else if (i === 4) { box10 = [9, 0, 13, 3]; lock10(box10); } else if (i === 5) change10('全部作り直した（守った所は残る）', (t) => t.seed++); else if (i === 6) match10(); else restart10part(); }
function restart10part() { let b = beat10; restart10(); beat10 = b; }

function draw() {
  if (autoOn) { clock10 += frameSec(); if (clock10 > 3.2) { clock10 = 0; demo10(); } } printBg(); hudTitle('操れる生成', 'ドラッグ = 囲んだ所だけ描き直す　1〜3 つまみ　← → 動かす　E 見本に合わせる　N 全部作り直し　Z 戻す　L 守る　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.68, h = height - 124; sheet(30, 84, lw, h); area10 = [46, 100, lw - 32, h - 74]; paint10(all10(town10), ...area10, true); say(what10 + '：変わったのは ' + sumOf(diff10) + ' ます ÷ ' + NX10 * NY10, 48, 84 + h - 24, INK, 16); let b = drag10 || box10; frame10(b, area10, INKO); side10(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function frame10(b, [x, y, w, h], col) { if (!b) return; let s = w / NX10, v = h / (NY10 + 0.4); noFill(); stroke(...col); strokeWeight(2.5); drawingContext.setLineDash([8, 6]); rect(x + b[0] * s, y + (b[1] + 0.2) * v, (b[2] - b[0] + 1) * s, (b[3] - b[1] + 1) * v, 6); drawingContext.setLineDash([]); }
function paint10(cells, x, y, w, h, big) {   // 二色刷りの町。奥の段から手前へ
  let s = w / NX10, v = h / (NY10 + 0.4), c = drawingContext, cols = [[118, 152, 212], [246, 164, 92], [178, 132, 104]]; clipBox(x, y, w, h, 6, () => { noStroke(); fill(248, 241, 224); rect(x, y, w, h); if (big) dotFill(x, y, w, h, [236, 214, 184], 1.5, 11); for (let r = 0; r < NY10; r++) { let g = y + (r + 1.2) * v; noStroke(); fill(...mixCol([226, 216, 196], [206, 190, 166], r / NY10)); rect(x, g - v * 0.07, w, v * 0.07);
    for (let k = 0; k < NX10; k++) { let i = r * NX10 + k, q = cells[i], X = x + (k + 0.5) * s, H = q.h * v * 1.02, B = q.w * s; if (big && town10.lock[i]) { fill(255, 255, 255, 150); rect(x + k * s + 2, g - v + 2, s - 4, v - 8, 4); } fill(...cols[q.ink]); if (q.kind) { fill(...mixCol(cols[0], INKB, 0.3 + 0.2 * q.ink)); rect(X - s * 0.04, g - H * 0.4, s * 0.08, H * 0.4); ellipse(X, g - H * 0.62, B * 0.75, H * 0.66); if (big) { fill(255, 255, 255, 60); ellipse(X - B * 0.12, g - H * 0.72, B * 0.25, H * 0.2); } continue; }
      rect(X - B / 2, g - H * 0.86, B, H * 0.86); if (q.roof === 0) triangle(X - B * 0.58, g - H * 0.86, X + B * 0.58, g - H * 0.86, X, g - H * 0.86 - B * 0.34); else if (q.roof === 1) rect(X - B * 0.56, g - H * 0.92, B * 1.12, v * 0.06); else if (q.roof === 2) ellipse(X, g - H * 0.86, B * 0.8, B * 0.42); else rect(X + B * 0.1, g - H * 0.86 - v * 0.14, B * 0.18, v * 0.15); let rows = Math.max(1, Math.min(4, Math.floor((H * 0.8) / (v * 0.15)))); for (let n = 0; n < rows * 3; n++) { fill(...(q.wins[n] ? [255, 246, 196] : [70, 84, 120, 150])); rect(X - B * 0.34 + (n % 3) * B * 0.25, g - H * 0.8 + Math.floor(n / 3) * v * 0.15, B * 0.16, v * 0.085); } } } });
}
function side10(x, y, w, h) {
  sheet(x, y, w, h, '変わったます'); let mw = w - 36, mh = (mw * NY10) / NX10; for (let i = 0; i < NX10 * NY10; i++) { let X = x + 18 + (i % NX10) * (mw / NX10), Y = y + 38 + Math.floor(i / NX10) * (mh / NY10); noStroke(); fill(...(town10.lock[i] ? [196, 190, 178] : diff10[i] ? INKO : [240, 235, 222])); rect(X + 1, Y + 1, mw / NX10 - 2, mh / NY10 - 2, 2); }
  let Y = y + 38 + mh + 20; say('だいだい = 変わった　灰 = 守っている', x + 18, Y, DIMC, 12); KNOB10.forEach(([id, nm], i) => { let yy = Y + 44 + i * 44; if (i === sel10) { noStroke(); fill(...PALO); rect(x + 10, yy - 30, w - 20, 40, 8); } drawKnob(id, x + 24, yy, w - 48, town10[id], 0, 1, i + 1 + ' ' + nm, fmtN(town10[id])); });
  let y2 = Y + 170; say('見本（E で合わせる）', x + 18, y2, INK, 14); let sm = sample10(), ph = Math.min(150, (mw * 0.62)); paint10(sm.cells, x + 18, y2 + 10, mw, ph, false); let v = read10(sm.cells), y3 = y2 + ph + 30; say('絵から読んだ値　高さ ' + fmtN(v.tall) + '　木 ' + fmtN(v.tree) + '　窓 ' + fmtN(v.lit), x + 18, y3, INK, 12); if (y3 + 60 < y + h) sayBox('見本は「感じ」を、囲みは「場所」を、つまみは「量」を伝える。全部作り直しは、どれも伝えない。', x + 18, y3 + 22, w - 36, DIMC, 13);
}
function at10() { let [x, y, w, h] = area10, s = w / NX10, v = h / (NY10 + 0.4); return [clampv(Math.floor((mouseX - x) / s), 0, NX10 - 1), clampv(Math.floor((mouseY - y) / v - 0.2), 0, NY10 - 1)]; }
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; sel10 = KNOB10.findIndex((q) => q[0] === k); move10(k, knobValue(k)); } else if (inBox(mouseX, mouseY, area10)) { let [c, r] = at10(); autoOn = false; drag10 = [c, r, c, r, c, r]; } return false; }
function mouseDragged() { if (knobHeld) { let v = Math.round(knobValue(knobHeld) * 100) / 100; if (v !== town10[knobHeld]) { town10[knobHeld] = v; count10(); } } else if (drag10) { let [c, r] = at10(), a = drag10[4], b = drag10[5]; drag10 = [Math.min(a, c), Math.min(b, r), Math.max(a, c), Math.max(b, r), a, b]; } return false; }
function mouseReleased() { if (drag10) { box10 = drag10.slice(0, 4); drag10 = null; part10(box10); } knobHeld = null; }
function keyPressed() {
  if (commonKey('steering', restart10)) return false; let id = KNOB10[sel10][0];
  if (key >= '1' && key <= '3') sel10 = +key - 1; else if (key === RIGHT_ARROW) move10(id, town10[id] + 0.05); else if (key === LEFT_ARROW) move10(id, town10[id] - 0.05); else if (key === 'e' || key === 'E') match10(); else if (key === 'n' || key === 'N') change10('全部作り直した', (t) => t.seed++); else if (key === 'z' || key === 'Z') undo10(); else if (key === 'l' || key === 'L') lock10(box10); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 ますだけを囲んで、気に入るまで描き直そう。まわりは変わった？
// 2. 木の多さを少しずつ上げると、木は「増える」だけで、場所は動かない。なぜ？（乱数の引き方を見よう）
// 3. L で守ってから N。どこまでが自分の作品で、どこからがしくみの作品？
// 4. ★ GOAL10（見本）を変えて E。値はぴったりもどる？ もどらないのはなぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(3); let keep = [town10, past10, sel10, box10, drag10, clock10, beat10, what10, diff10, old10]; restart10(); let N = NX10 * NY10, A = all10(town10), loc = true, some = 0;
  for (let t = 0; t < 30; t++) { let c = rndInt(NX10), r = rndInt(NY10), b = [c, r, Math.min(NX10 - 1, c + rndInt(4)), Math.min(NY10 - 1, r + rndInt(3))], B = all10(town10), I = inside10(b); part10(b); let C = all10(town10); for (let i = 0; i < N; i++) { if (!I.includes(i) && !same10(B[i], C[i])) loc = false; if (I.includes(i) && !same10(B[i], C[i])) some++; } } check('囲んだ所だけ描き直すと、外は 1 ビットも変わらない', loc && some > 60); while (past10.length) undo10(); check('全部戻すと、はじめの町と同じ', same10(all10(town10), A)); check('同じ種・同じつまみなら、同じ町', same10(all10(JSON.parse(JSON.stringify(town10))), A));
  let nest = true, last = null; for (let v = 0; v <= 1.0001; v += 0.1) { let t = { ...town10, tree: v, lit: v }, C = all10(t); if (last) for (let i = 0; i < N; i++) if ((last[i].kind && !C[i].kind) || (!last[i].kind && !C[i].kind && last[i].wins.some((q, k) => q && !C[i].wins[k]))) nest = false; last = C; } check('木と明かりを増やすと、増えるだけで、あったものは消えない', nest && last.every((q) => q.kind === 1)); let H = [0.2, 0.5, 0.8].map((v) => all10({ ...town10, tall: v, tree: 0 }).map((q) => q.h)); check('高さのつまみを上げると、どの建物も低くはならない', H[0].every((v, i) => v <= H[1][i] && H[1][i] <= H[2][i]) && meanOf(H[2]) > meanOf(H[0]) + 0.25);
  lock10([2, 2, 6, 5]); let I = inside10([2, 2, 6, 5]), B = all10(town10); town10.seed++; town10.tall = 0.9; let C = all10(town10); check('守った所は、全部作り直しても、つまみを動かしても残る', I.every((i) => same10(B[i], C[i])) && rangeN(N).filter((i) => !I.includes(i) && !same10(B[i], C[i])).length > 60);
  let far = [], g = goal10(); for (let s = 0; s < 12; s++) { let v = read10(all10({ ...g, seed: 100 + s })); far.push([v.tall, v.tree, v.lit]); } let m = [0, 1, 2].map((k) => meanOf(far.map((f) => f[k]))); check('見本の絵から読んだつまみの値が、植えた値にもどる（12 枚の平均）', near(m[0], g.tall, 0.05) && near(m[1], g.tree, 0.04) && near(m[2], g.lit, 0.04));
  [town10, past10, sel10, box10, drag10, clock10, beat10, what10, diff10, old10] = keep; rngPop(); reportSelfTest();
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
