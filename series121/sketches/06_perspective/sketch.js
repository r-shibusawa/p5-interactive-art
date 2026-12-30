// ============================================
// 06 相手から見えるもの ─ 棚の向こうは、相手には見えない。「左の湯のみ」は、だれから見た左？ ロボットが相手の場所と向きに立って考え直すと、頼まれた品がわかる。
// 見えるかどうか：目と品を結ぶ線が、棚に当たらなければ見える。左右：向いている方向の右手がわへ、どれだけ離れているかで並べる。
// 聞き方 3 つ：1 自分から見て　2 相手から見て　3 相手から見て、しかも相手に見えている品だけから。話す人は、自分に見える品だけから選ぶ（模型）。
// 1〜3 聞き方　← → 言い方（左の・右の・手前の・奥の）　ドラッグ 人・ロボット・湯のみ　N 別の部屋　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const HOW06 = ['自分から見て', '相手から見て', '相手から見えるものだけ'], SAY06 = ['左の', '右の', '手前の', '奥の'];
const ROOM06 = [9, 6.4], SHELF06 = [[2.9, 1.7, 0.3, 1.2], [5.0, 3.9, 1.6, 0.3], [6.4, 1.6, 0.3, 1.3]];   // ★ 棚 [x, y, 幅, 奥行]（m）
const CUP06 = [[3.7, 2.2], [4.7, 2.5], [5.6, 2.1], [4.3, 3.4], [5.4, 3.35]];                       // 湯のみの場所
let how06 = 2, say06 = 0, me06 = null, you06 = null, cups06 = [], seed06 = 1, grab06 = null, clock06 = 0, shelf06 = SHELF06;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { how06 = 2; say06 = 0; seed06 = 1; clock06 = 0; place06(); }
function place06() {                     // 部屋の用意。seed 1 はきまった部屋、ほかは湯のみをまき直す
  you06 = { x: 1.2, y: 2.4 }; me06 = { x: 7.9, y: 3.4 }; cups06 = CUP06.map((c) => c.slice()); if (seed06 > 1) { rngPush(60 + seed06); cups06 = cups06.map(() => { for (;;) { let c = [rndRange(2.4, 7.2), rndRange(1, 5.4)]; if (!shelf06.some((s) => c[0] > s[0] - 0.35 && c[0] < s[0] + s[2] + 0.35 && c[1] > s[1] - 0.35 && c[1] < s[1] + s[3] + 0.35)) return c; } }); rngPop(); } aim06();
}
function aim06() { for (let p of [you06, me06]) p.th = Math.atan2(2.8 - p.y, 4.7 - p.x); }   // どちらも、机のまん中を向く

// ---- 見えるか・どちら側か
function hitSeg06(a, b, c, d) { let r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], k = r[0] * s[1] - r[1] * s[0]; if (Math.abs(k) < 1e-12) return Infinity; let q = [c[0] - a[0], c[1] - a[1]], t = (q[0] * s[1] - q[1] * s[0]) / k, u = (q[0] * r[1] - q[1] * r[0]) / k; return t >= 0 && u >= -1e-9 && u <= 1 + 1e-9 ? t : Infinity; }   // a から b への線が、線分 cd に当たる所（a = 0、b = 1）
function sides06(s) { let [x, y, w, h] = s; return [[[x, y], [x + w, y]], [[x + w, y], [x + w, y + h]], [[x + w, y + h], [x, y + h]], [[x, y + h], [x, y]]]; }
function sees06(p, c) { return !shelf06.some((s) => sides06(s).some(([a, b]) => hitSeg06([p.x, p.y], c, a, b) < 1)); }
function zone06(p) {                     // 見える範囲の多角形：棚の角と部屋の角へ、少しずらした光線も出す
  let S = shelf06.flatMap(sides06).concat(sides06([0, 0, ...ROOM06])), A = []; for (let [a] of S) { let t = Math.atan2(a[1] - p.y, a[0] - p.x); A.push(t - 1e-4, t, t + 1e-4); } A.sort((a, b) => a - b); return A.map((t) => { let d = [Math.cos(t), Math.sin(t)], m = Infinity; for (let [a, b] of S) m = Math.min(m, hitSeg06([p.x, p.y], [p.x + d[0], p.y + d[1]], a, b)); return [p.x + d[0] * m, p.y + d[1] * m]; });
}
function rightOf06(p, c) { return -(c[0] - p.x) * Math.sin(p.th) + (c[1] - p.y) * Math.cos(p.th); }   // p の右手がわへ何 m（マイナスなら左）
function pickCup06(p, word, list) { if (!list.length) return -1; let v = list.map((i) => { let c = cups06[i]; return word === 0 ? rightOf06(p, c) : word === 1 ? -rightOf06(p, c) : (word === 2 ? 1 : -1) * Math.hypot(c[0] - p.x, c[1] - p.y); }), b = 0; for (let i = 1; i < v.length; i++) if (v[i] < v[b]) b = i; return list[b]; }
function meant06(word) { return pickCup06(you06, word, cups06.map((_, i) => i).filter((i) => sees06(you06, cups06[i]))); }   // 話す人が言いたい品
function heard06(how, word) { let all = cups06.map((_, i) => i).filter((i) => sees06(me06, cups06[i])), both = all.filter((i) => sees06(you06, cups06[i])); return how === 0 ? pickCup06(me06, word, all) : how === 1 ? pickCup06(you06, word, all) : pickCup06(you06, word, both); }   // ロボットが取る品（自分に見える品から）

function draw() {
  if (autoOn) { clock06 += frameSec(); let t = clock06 % 36, a = 3.3 + 0.75 * Math.sin((2 * Math.PI * clock06) / 23); you06 = { x: clampv(4.7 + 4.1 * Math.cos(a), 0.6, 8.4), y: clampv(2.9 + 2.9 * Math.sin(a), 0.6, 5.8) }; how06 = Math.floor(t / 12); say06 = Math.floor(clock06 / 4) % 4; aim06(); }
  shojiBg(); hudTitle('相手から見えるもの', '1〜3 聞き方　← → 言い方（左の・右の・手前の・奥の）　ドラッグ 人・ロボット・湯のみ　N 別の部屋　A 自動　R はじめから　S 画像を保存'); drawChips(HOW06, how06, 30, 85);
  let W = width - 60, lw = W * 0.68, h = height - 162; room06(30, 122, lw, h); side06(48 + lw, 122, W - lw - 18, h); autoBadge(); drawSelfTest();
}
let view06 = { x: 0, y: 0, k: 1 };
function cupMark06(X, Y, r, i, dim) { noStroke(); fill(...KAGE, dim ? 24 : 50); ellipse(X + r * 0.3, Y + r * 0.35, r * 2.1, r * 2); fill(...(dim ? mixCol(FIVE[i], PANEL, 0.55) : FIVE[i])); ellipse(X, Y, r * 2, r * 2); fill(...(dim ? [226, 228, 210] : [206, 220, 160])); ellipse(X, Y, r * 1.4, r * 1.4); say('アイウエオ'[i], X, Y + 5, INK, 14, CENTER); }
function room06(x, y, w, h) {
  sheet(x, y, w, h); let v = (view06 = fitView([x + 10, y + 10, w - 20, h - 20], ...ROOM06)), k = v.k, want = meant06(say06), got = heard06(how06, say06);
  clipBox(mX(v, 0), mY(v, 0), ROOM06[0] * k, ROOM06[1] * k, 4, () => {
    noStroke(); fill(176, 160, 138); rect(mX(v, 0), mY(v, 0), ROOM06[0] * k, ROOM06[1] * k); fill(...KAGE, 70); rect(mX(v, 0), mY(v, 0), ROOM06[0] * k, ROOM06[1] * k); let poly = (p, col, a) => { fill(...col, a); beginShape(); for (let q of zone06(p)) vertex(mX(v, q[0]), mY(v, q[1])); endShape(CLOSE); }; poly(you06, [226, 232, 240], 190); poly(me06, [255, 214, 160], 92);
    let c = drawingContext; c.save(); c.strokeStyle = 'rgba(60,50,40,0.10)'; c.lineWidth = 1; for (let j = 0; j <= 12; j++) { c.beginPath(); c.moveTo(mX(v, 0), mY(v, j * 0.55)); c.lineTo(mX(v, 9), mY(v, j * 0.55)); c.stroke(); } c.restore();
    for (let s of shelf06) { noStroke(); fill(...KAGE, 90); rect(mX(v, s[0]) + 7, mY(v, s[1]) + 8, s[2] * k, s[3] * k, 3); fill(...mixCol(KIR, INK, 0.3)); rect(mX(v, s[0]), mY(v, s[1]), s[2] * k, s[3] * k, 3); let L = s[2] > s[3]; for (let q = 0; q < 6; q++) { fill(...FIVE[(q * 2) % 5], 200); let u = (q + 0.5) / 6; rect(mX(v, s[0] + (L ? u * s[2] - 0.09 : 0.07)), mY(v, s[1] + (L ? 0.07 : u * s[3] - 0.09)), (L ? 0.16 : 0.16) * k, 0.16 * k, 2); } }
  });
  cups06.forEach((c, i) => cupMark06(mX(v, c[0]), mY(v, c[1]), 0.2 * k, i, !sees06(you06, c))); let ring = (i, col, r) => { if (i < 0) return; noFill(); stroke(...col); strokeWeight(3.5); ellipse(mX(v, cups06[i][0]), mY(v, cups06[i][1]), r * k, r * k); }; ring(want, AOID, 0.62); ring(got, KAKID, 0.82);
  let hx = mX(v, you06.x), hy = mY(v, you06.y), rx = mX(v, me06.x), ry = mY(v, me06.y); if (want >= 0) dashLine(hx, hy, mX(v, cups06[want][0]), mY(v, cups06[want][1]), AOID, 1.5); if (got >= 0) dashLine(rx, ry, mX(v, cups06[got][0]), mY(v, cups06[got][1]), KAKID, 1.5); personTop(hx, hy, you06.th, k * 1.3, AOI); robotTop(rx, ry, me06.th, k * 1.25, 0.8);
  let p = how06 ? you06 : me06, px = mX(v, p.x), py = mY(v, p.y), nx = -Math.sin(p.th), ny = Math.cos(p.th); for (let s of [-1, 1]) { arrowTo(px + s * nx * 0.42 * k, py + s * ny * 0.42 * k, px + s * nx * 0.85 * k, py + s * ny * 0.85 * k, how06 ? AOID : KAKID, 2.5, 10); say(s < 0 ? '左' : '右', px + s * nx * 1.05 * k, py + s * ny * 1.05 * k + 5, how06 ? AOID : KAKID, 15, CENTER); }
  sayTag(want < 0 ? '（棚で見えない）' : '「' + SAY06[say06] + '湯のみをください」', hx, hy - 0.42 * k, AOID); sayTag(want < 0 ? 'その人には、どれも見えない' : got < 0 ? '見つかりません' : got === want ? '「' + 'アイウエオ'[got] + '」ですね' : '「' + 'アイウエオ'[got] + '」…ちがった', rx, ry - 0.42 * k, got === want ? OKC : BADC, PALK);
}
function side06(x, y, w, h) {
  sheet(x, y, w, h, 'だれに、どれが見える？'); let cw = (w - 110) / 5, Y = y + 58; cups06.forEach((c, i) => cupMark06(x + 90 + (i + 0.5) * cw, Y, 13, i)); [['人', you06, AOID], ['ロボット', me06, KAKID]].forEach(([n, p, col], r) => { let yy = Y + 40 + r * 30; say(n, x + 18, yy, col, 14); cups06.forEach((c, i) => { let s = sees06(p, c); say(s ? '見える' : '─', x + 90 + (i + 0.5) * cw, yy, s ? INK : DIMC, 12, CENTER); }); });
  let y2 = Y + 112; say('「' + SAY06[say06] + '」を、3 つの聞き方で', x + 18, y2, INK, 15); let want = meant06(say06); HOW06.forEach((n, i) => { let g = heard06(i, say06), yy = y2 + 16 + i * 46; noStroke(); fill(...(i === how06 ? PALK : [242, 240, 234])); rect(x + 14, yy, w - 28, 38, 4); say(i + 1 + ' ' + n, x + 26, yy + 24, INK, 14); if (g >= 0) cupMark06(x + w - 84, yy + 19, 12, g); say(want < 0 ? '─' : g === want ? '○' : '×', x + w - 36, yy + 26, want < 0 ? DIMC : g === want ? OKC : BADC, 20, CENTER); });
  let y3 = y2 + 178, n = 0, tot = [0, 0, 0]; for (let q = 0; q < 4; q++) { let t = meant06(q); if (t < 0) continue; n++; for (let i = 0; i < 3; i++) if (heard06(i, q) === t) tot[i]++; } say('4 つの言い方で、合った数', x + 18, y3, INK, 14); HOW06.forEach((s, i) => { hbar(x + 18, y3 + 16 + i * 26, w - 104, 11, n ? tot[i] / n : 0, i === how06 ? KAKI : AOI); say(i + 1 + '：' + tot[i] + ' / ' + n, x + w - 18, y3 + 27 + i * 26, INK, 13, RIGHT); });
  if (y3 + 190 < y + h) sayBox('明るい床 = 人に見える所、柿色がかった床 = ロボットに見える所。うすい湯のみは、人から見えない。3 でも「見つかりません」になるのは、人にだけ見える品のとき。そのときは、近づくか、聞く。', x + 18, y3 + 116, w - 36, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { autoOn = false; how06 = c; return false; } let mx = unX(view06, mouseX), my = unY(view06, mouseY), L = [you06, me06]; grab06 = null; for (let p of L) if (Math.hypot(p.x - mx, p.y - my) < 0.45) grab06 = p; if (!grab06) { let i = cups06.findIndex((c) => Math.hypot(c[0] - mx, c[1] - my) < 0.3); if (i >= 0) grab06 = cups06[i]; } if (grab06) autoOn = false; return false; }
function mouseDragged() { if (!grab06) return false; let x = clampv(unX(view06, mouseX), 0.4, ROOM06[0] - 0.4), y = clampv(unY(view06, mouseY), 0.4, ROOM06[1] - 0.4); if (shelf06.some((s) => x > s[0] - 0.2 && x < s[0] + s[2] + 0.2 && y > s[1] - 0.2 && y < s[1] + s[3] + 0.2)) return false; if (Array.isArray(grab06)) { grab06[0] = x; grab06[1] = y; } else { grab06.x = x; grab06.y = y; aim06(); } return false; }
function mouseReleased() { grab06 = null; }
function keyPressed() {
  if (commonKey('perspective', restart06)) return false;
  if (key >= '1' && key <= '3') how06 = +key - 1; else if (key === RIGHT_ARROW) say06 = (say06 + 1) % 4; else if (key === LEFT_ARROW) say06 = (say06 + 3) % 4; else if (key === 'n' || key === 'N') { seed06++; place06(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 人をロボットのすぐ横へドラッグ。1 と 2 の答えは、いつ同じになる？
// 2. 向かい合うと、左右は入れかわる。手前と奥は？
// 3. 人に見えない湯のみを、いちばん左へ置いてみよう。2 と 3 で、答えが分かれる
// 4. 友だちと向かい合って「左の」と言ってみよう。どちらから見た左で話す？ いつも同じ？ 「窓がわの」なら、まちがえない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(6); let keep = [you06, me06, cups06], same = true, vis = 0, hid = 0; for (let r = 0; r < 600; r++) { let p = { x: rndRange(0.3, 8.7), y: rndRange(0.3, 6.1) }, c = [rndRange(0.3, 8.7), rndRange(0.3, 6.1)], inside = (x, y, m) => shelf06.some((s) => x > s[0] + m && x < s[0] + s[2] - m && y > s[1] + m && y < s[1] + s[3] - m); if (inside(p.x, p.y, -0.02) || inside(c[0], c[1], -0.02)) continue; let deep = false, graze = false; for (let i = 0; i <= 1500; i++) { let u = i / 1500, x = p.x + (c[0] - p.x) * u, y = p.y + (c[1] - p.y) * u; if (inside(x, y, 0.01)) deep = true; if (inside(x, y, -0.01)) graze = true; } if (deep !== graze) continue; let s = sees06(p, c); if (s) vis++; else hid++; if (s !== !deep) same = false; }
  check('見える・見えないが、線の上を 1500 点調べた答えと同じ', same && vis > 100 && hid > 80); cups06 = CUP06; let zone = true, area = (P) => { let s = 0; P.forEach((a, i) => { let b = P[(i + 1) % P.length]; s += a[0] * b[1] - a[1] * b[0]; }); return Math.abs(s) / 2; };
  for (let r = 0; r < 12; r++) { let p = { x: rndRange(0.5, 2.5), y: rndRange(0.5, 6) }, n = 0; for (let i = 0; i < 3000; i++) { let c = [rndRange(0, 9), rndRange(0, 6.4)]; if (sees06(p, c)) n++; } if (!near((n / 3000) * 57.6, area(zone06(p)), 3)) zone = false; } check('見える範囲の多角形の広さが、点をまいて数えた広さと合う', zone);
  let flip = true, keepD = true; for (let r = 0; r < 100; r++) { let a = rndRange(-3, 3), p = { x: 4.5 - 3 * Math.cos(a), y: 3 - 3 * Math.sin(a), th: a }, q = { x: 4.5 + 3 * Math.cos(a), y: 3 + 3 * Math.sin(a), th: a + Math.PI }, c = [rndRange(3, 6), rndRange(2, 4)]; if (!near(rightOf06(p, c), -rightOf06(q, c), 1e-9)) flip = false; let s = { ...p, x: p.x + 0.7 * Math.cos(a), y: p.y + 0.7 * Math.sin(a) }; if (!near(rightOf06(p, c), rightOf06(s, c), 1e-9)) keepD = false; }
  check('向かい合うと、左右がちょうど逆になる', flip); check('まっすぐ前へ進んでも、左右は変わらない', keepD); let p = { x: 2, y: 3, th: 0 }; check('右を向いた人の右手がわは、画面の下', rightOf06(p, [4, 4]) > 0 && rightOf06(p, [4, 2]) < 0);
  let win = [0, 0, 0], n = 0; for (let r = 0; r < 300; r++) { you06 = { x: 0.8, y: rndRange(0.6, 5.8) }; me06 = { x: 8.2, y: rndRange(0.6, 5.8) }; aim06(); cups06 = rangeN(5).map(() => { for (;;) { let c = [rndRange(2, 7.4), rndRange(0.8, 5.6)]; if (!shelf06.some((s) => c[0] > s[0] - 0.3 && c[0] < s[0] + s[2] + 0.3 && c[1] > s[1] - 0.3 && c[1] < s[1] + s[3] + 0.3)) return c; } }); let w = rndInt(4), t = meant06(w); if (t < 0 || !sees06(me06, cups06[t])) continue; n++; for (let i = 0; i < 3; i++) if (heard06(i, w) === t) win[i]++; } check('頼まれた品がロボットにも見えていれば、3 の聞き方はいつも当たる', win[2] === n && n > 100); check('2 は 1 より当たり、3 には届かない', win[1] > win[0] && win[1] < n);
  [you06, me06, cups06] = keep; rngPop(); reportSelfTest();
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
let shojiPic = null;
function shojiBg() {                     // 障子ごしの光：紙、組子の影、枝の影（大きさが変わったときだけ描き直す）
  if (!shojiPic || shojiPic.width !== width || shojiPic.height !== height) {
    if (shojiPic) shojiPic.remove(); shojiPic = createGraphics(width, height); shojiPic.background(...WASHI); let c = shojiPic.drawingContext, W = width, H = height, g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,252,242,0.9)'); g.addColorStop(1, 'rgba(196,200,210,0.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(66,72,94,0.075)'; for (let x = W * 0.045; x < W; x += W / 11) c.fillRect(x, 0, 7, H); for (let y = 24; y < H; y += H / 5.6) c.fillRect(0, y, W, 6);
    let twig = (x, y, a, L, w) => { if (L < 24) return; let X = x + L * Math.cos(a), Y = y + L * Math.sin(a); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (L < 30) { c.beginPath(); c.ellipse(X, Y, 17, 6, a + 0.5, 0, 7); c.fill(); } twig(X, Y, a + 0.5, L * 0.66, w * 0.66); twig(X, Y, a - 0.32, L * 0.8, w * 0.66); };
    c.strokeStyle = c.fillStyle = 'rgba(66,72,94,0.055)'; c.lineCap = 'round'; twig(W + 10, H * 0.02, 2.75, W * 0.12, 13);
  }
  image(shojiPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな障子の印）と、操作の説明
  noStroke(); fill(...INK); rect(28, 20, 22, 26, 2); fill(...PANEL); for (let i = 0; i < 4; i++) rect(30.5 + (i % 2) * 9, 22.5 + (i >> 1) * 11, 8, 10); fill(...KAKI); rect(39.5, 33.5, 8, 10); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い紙と、やわらかい影（ttl = 見出し）
  noStroke(); fill(...KAGE, 22); rect(x + 7, y + 8, w, h, 4); fill(...KAGE, 26); rect(x + 3, y + 4, w, h, 4); fill(...PANEL); rect(x, y, w, h, 4);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 4); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...AOI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? KAKI : AOI)); ellipse(x + w * u, y, 16, 16);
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
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function tatami(b, v, wm, hm) {          // たたみの部屋（広さ wm × hm メートル、1 枚は 2 × 1 m）
  noStroke(); fill(214, 214, 186); rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); let c = drawingContext; c.save(); c.beginPath(); c.rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); c.clip();
  for (let j = 0; j < hm; j++) for (let i = -1; i < wm / 2 + 1; i++) { let x = i * 2 + (j % 2), X = mX(v, x), Y = mY(v, j); c.fillStyle = (i + j) % 2 ? 'rgba(255,255,240,0.16)' : 'rgba(120,128,90,0.05)'; c.fillRect(X, Y, 2 * v.k, v.k); c.fillStyle = 'rgba(70,84,84,0.42)'; c.fillRect(X, Y, 2 * v.k, 0.045 * v.k); c.fillRect(X, Y + 0.955 * v.k, 2 * v.k, 0.045 * v.k); } c.restore();
}
function lightGrid(v, wm, hm) { noStroke(); fill(255, 250, 232, 46); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) quad(mX(v, wm * (0.12 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j)), mX(v, wm * (0.12 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j))); }   // 床に落ちる、障子ごしの光
// ---- 絵の道具：人（青ねずみ）とロボット（あんどんの形）。Top = 上から、Side = 横から。th = 向き（ラジアン）
function castShade(x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = css(KAGE, 0.2); c.lineCap = 'round'; c.lineWidth = r * 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 2.6, y + r * 1.8); c.stroke(); c.restore(); }
function personTop(x, y, th, k, col, gait) {   // 上から見た人。(x, y) = 画面の場所、k = 1 m のピクセル数、gait = 足の動き
  castShade(x, y, 0.18 * k); push(); translate(x, y); rotate(th); noStroke(); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.14 * k; fill(...INK); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || AOI)); ellipse(0, 0, 0.29 * k, 0.54 * k); fill(56, 52, 56); ellipse(0.01 * k, 0, 0.25 * k, 0.24 * k); fill(...PANEL); triangle(0.22 * k, 0, 0.1 * k, -0.06 * k, 0.1 * k, 0.06 * k); pop();
}
function robotTop(x, y, th, k, lit) {    // 上から見たロボット：四角いあんどん。lit = 明かりの強さ 0〜1
  castShade(x, y, 0.25 * k); if (lit === undefined) lit = 0.7; let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y, 0.1 * k, x, y, 0.62 * k); g.addColorStop(0, 'rgba(255,190,110,' + 0.6 * lit + ')'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 0.62 * k, 0, 7); c.fill(); c.restore();
  push(); translate(x, y); rotate(th); noStroke(); fill(...INK); rect(-0.27 * k, -0.27 * k, 0.54 * k, 0.54 * k, 0.09 * k); fill(...mixCol(KAKI, [255, 214, 150], lit * 0.5)); rect(-0.22 * k, -0.22 * k, 0.44 * k, 0.44 * k, 0.05 * k); fill(...INK); rect(-0.22 * k, -0.02 * k, 0.3 * k, 0.04 * k); rect(0.08 * k, -0.22 * k, 0.05 * k, 0.44 * k); fill(255, 250, 230); ellipse(0.17 * k, -0.1 * k, 0.07 * k, 0.1 * k); ellipse(0.17 * k, 0.1 * k, 0.07 * k, 0.1 * k); pop();
}
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。(x, y) = 足もと、s = 高さ、dir = −1 左向き、1 右向き、0 正面、2 うしろ姿
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.11, back = dir === 2, d = back ? 0 : dir || 0; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.075); line(x - s * 0.03, y - s * 0.36, x - s * 0.05 - q, y - s * 0.03); line(x + s * 0.03, y - s * 0.36, x + s * 0.05 + q, y - s * 0.03); noStroke();
  fill(...(col || AOI)); beginShape(); vertex(x - s * 0.1, y - s * 0.76); vertex(x + s * 0.1, y - s * 0.76); vertex(x + s * 0.16, y - s * 0.28); vertex(x - s * 0.16, y - s * 0.28); endShape(CLOSE); stroke(...mixCol(col || AOI, INK, 0.25)); strokeWeight(s * 0.06); line(x + d * s * 0.02, y - s * 0.68, x + d * s * 0.09 + q * 0.6, y - s * 0.4); noStroke();
  fill(238, 208, 182); ellipse(x, y - s * 0.87, s * 0.2, s * 0.23); fill(56, 52, 56); if (back) ellipse(x, y - s * 0.88, s * 0.22, s * 0.23); arc(x - d * s * 0.012, y - s * 0.885, s * 0.22, s * 0.23, Math.PI, 2 * Math.PI); if (d) triangle(x - d * s * 0.108, y - s * 0.885, x - d * s * 0.108, y - s * 0.78, x - d * s * 0.01, y - s * 0.885);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：車のついた、あんどん
  let d = dir || 0, w = s * 0.46; if (lit === undefined) lit = 0.7; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.6, s * 0.08); let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y - s * 0.5, s * 0.1, x, y - s * 0.5, s * 0.75); g.addColorStop(0, 'rgba(255,186,104,' + 0.5 * lit + ')'); g.addColorStop(1, 'rgba(255,186,104,0)'); c.fillStyle = g; c.fillRect(x - s, y - s * 1.3, s * 2, s * 1.4); c.restore();
  fill(...INK); ellipse(x - w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); ellipse(x + w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); rect(x - w * 0.56, y - s * 0.16, w * 1.12, s * 0.08, 3); rect(x - w * 0.5, y - s * 0.86, w, s * 0.72, 4); rect(x - w * 0.6, y - s * 0.9, w * 1.2, s * 0.07, 3); fill(...mixCol(KAKI, [255, 216, 156], lit * 0.75)); rect(x - w * 0.42, y - s * 0.81, w * 0.84, s * 0.62, 2);
  stroke(...INK, 120); strokeWeight(1.2); line(x - w * 0.42, y - s * 0.4, x + w * 0.42, y - s * 0.4); line(x - w * 0.14, y - s * 0.4, x - w * 0.14, y - s * 0.19); line(x + w * 0.14, y - s * 0.4, x + w * 0.14, y - s * 0.19); noStroke(); fill(...INK); ellipse(x + d * w * 0.16 - w * 0.16, y - s * 0.6, s * 0.05, s * 0.1); ellipse(x + d * w * 0.16 + w * 0.16, y - s * 0.6, s * 0.05, s * 0.1);
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 4); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function beliefBars(x, y, w, h, b, names, cols, mark) {   // 推定（確率）を影の柱で。mark = 本当の番号
  let n = b.length, bw = w / n; for (let i = 0; i < n; i++) { noStroke(); fill(...KAGE, 20); rect(x + i * bw + 3, y, bw - 6, h, 2); fill(...cols[i % cols.length]); let hh = Math.max(2, h * b[i]); rect(x + i * bw + 3, y + h - hh, bw - 6, hh, 2); say(names[i], x + (i + 0.5) * bw, y + h + 16, i === mark ? INK : DIMC, 12, CENTER); if (i === mark) { noFill(); stroke(...INK); strokeWeight(1.6); rect(x + i * bw + 3, y, bw - 6, h, 2); } }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKID : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
