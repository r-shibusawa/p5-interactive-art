// ============================================
// 15 情報の庭 ─ 720 冊の合成の本が、720 本の花になった庭。拡大・しぼりこみ・つながる図を 1 つにまとめた作品。
// 花だんの広さ = 分野の冊数（07）。だんの中では、右ほど古い本、上ほどよく借りられる本。花の大きさ = ページ数（面積で）。
// 遠くでは色のかたまり、近づくと花びら、もっと近づくと題名（04）。移動は、一度引いて寄る道（06）。右の図でなでた本は、庭で灯る（09）。
// クリック 花だんへ・もう一度で全体　ホイール・Z・X 拡大　← → 貸出でしぼる　↑↓ 古さでしぼる　右の図をドラッグ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const N15 = 720, GW15 = 120, GH15 = 78;   // 花の数と、庭の大きさ
const FIELD15 = ['物語', '自然', '歴史', 'くらし', '芸術', '地図'], SHARE15 = [0.29, 0.2, 0.17, 0.14, 0.12, 0.08];   // ★ 分野ごとの本の割合
const HUE15 = [[236, 112, 100], [150, 204, 110], [120, 172, 234], [240, 194, 90], [204, 150, 222], [98, 196, 190]];
const HEAD15 = ['夜の', '小さな', '遠い', '青い', '古い', '静かな', '冬の', '光る'], TAIL15 = ['庭', '港', '時計', '山道', '台所', '星図', '手紙', '森'];
const TOPS15 = [80, 600, 200];            // 古さ・ページ数・貸出の、めもりの上
let leaf15 = [], bed15 = [], view15 = { x: 60, y: 39, k: 6 }, win15 = [30, 84, 800, 600], minL15 = 0, maxA15 = 80, brush15 = null, trip15 = null, clock15 = 0, bloom15 = [], glow15 = [], pick15 = -1, drag15 = 0, step15 = -1, mini15 = null, down15 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); place15(); }
function place15() { win15 = [30, 84, width * 0.7, height - 130]; }
function fit15() { return Math.min(win15[2] / GW15, win15[3] / GH15) * 0.98; }
function home15() { return { x: GW15 / 2, y: GH15 / 2, k: fit15() }; }
function restart15() { place15(); [leaf15, bed15] = plant15(1); view15 = home15(); minL15 = 0; maxA15 = 80; brush15 = null; trip15 = null; clock15 = 0; step15 = -1; pick15 = -1; bloom15 = leaf15.map(() => 1); glow15 = leaf15.map(() => 0); }

// ---- 庭を作る
function beds15(ws, b) {                 // 正方形に近い花だんに分ける（07 の方法）
  let tot = sumOf(ws), rest = ws.map((w, i) => ({ w, i })).sort((p, q) => q.w - p.w || p.i - q.i), out = [], [x, y, w, h] = b, k = (w * h) / tot; while (rest.length) { let side = Math.min(w, h), n = 1, s = rest[0].w * k, bad = (m, u) => Math.max((side * side * rest[0].w * k) / (u * u), (u * u) / (side * side * rest[m - 1].w * k)); while (n < rest.length && bad(n + 1, s + rest[n].w * k) <= bad(n, s)) s += rest[n++].w * k; let th = s / side, p = 0; for (let q of rest.splice(0, n)) { let L = (q.w * k) / th; out[q.i] = w >= h ? [x, y + p, th, L] : [x + p, y, L, th]; p += L; } if (w >= h) { x += th; w -= th; } else { y += th; h -= th; } } return out;
}
function plant15(s) {                    // 花 = { f: 分野, a: 古さ, p: ページ数, l: 貸出, x, y: 庭の場所 }
  seedRng(1500 + s); let cum = 0, cut = SHARE15.map((v) => (cum += v)), fl = rangeN(N15).map(() => { let u = rnd(), f = Math.max(0, cut.findIndex((c) => u < c)), a = 80 * Math.pow(rnd(), 1.4), p = clampv([280, 170, 260, 150, 120, 90][f] * Math.exp(0.4 * randn()), 24, 599), l = clampv(80 * Math.exp(-a / 45 + 0.55 * randn()), 0.5, 199); return { f, a: Math.min(79.9, a), p, l, s: HEAD15[rndInt(8)] + TAIL15[rndInt(8)] }; }), b = beds15(FIELD15.map((_, f) => fl.filter((q) => q.f === f).length), [0, 0, GW15, GH15]);
  for (let f = 0; f < 6; f++) { let own = fl.filter((q) => q.f === f), r = b[f], n = own.length; own.slice().sort((p, q) => p.a - q.a).forEach((q, i) => (q.x = r[0] + 1.6 + ((r[2] - 3.2) * (i + 0.5)) / n)); own.slice().sort((p, q) => p.l - q.l).forEach((q, i) => (q.y = r[1] + r[3] - 1.8 - ((r[3] - 5.4) * (i + 0.5)) / n)); } return [fl, b];   // 順番で置くので、重なりにくい
}
function radius15(p) { return 1.5 * Math.sqrt(p / 600); }   // 花の半径。面積がページ数に比例
function live15(q) { return q.l >= minL15 && q.a <= maxA15; }   // しぼりこみに残る？
function lit15(q) { return !!brush15 && q.a >= brush15[0] && q.a <= brush15[1] && q.p >= brush15[2] && q.p <= brush15[3]; }   // 右の図でなでた？
function lod15(k) { let u = k / fit15(); return { petal: smooth01((u - 1.2) / 0.9), names: smooth01((u - 4.2) / 1.6) }; }
function go15(v) { let w = win15[2]; trip15 = { p: zoomPath(w / view15.k, w / v.k, Math.hypot(v.x - view15.x, v.y - view15.y), 1.4), a: view15, b: v, s: 0 }; }
function bedView15(f) { let b = bed15[f]; return { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, k: Math.min(win15[2] / b[2], win15[3] / b[3]) * 0.92 }; }

function draw() {
  let dt = frameSec(); if (autoOn) { clock15 += dt; let q = Math.floor(clock15 / 4.6) % 8; if (q !== step15) { step15 = q; brush15 = null; if (q === 0) { minL15 = 0; maxA15 = 80; go15(home15()); } if (q === 1) go15(bedView15(1)); if (q === 2) go15(((c) => ({ x: c.x - 4, y: c.y - 3, k: c.k * 2.6 }))(bedView15(1))); if (q === 3) go15(bedView15(3)); if (q === 4) go15(home15()); } let u = clampv((clock15 % 4.6) / 3.4, 0, 1); if (q === 5) minL15 = Math.round(70 * u); if (q === 6) { minL15 = Math.round(70 * (1 - u)); maxA15 = 80; } if (q === 7) brush15 = [60 * u, 60 * u + 16, 60, 420]; }
  if (trip15) { let t = trip15; t.s = Math.min(t.p.len, t.s + dt * 1.5); let e = t.p.at(t.s), d = Math.hypot(t.b.x - t.a.x, t.b.y - t.a.y), u = d > 1e-9 ? e[0] / d : 1; view15 = t.s >= t.p.len ? { ...t.b } : { x: t.a.x + (t.b.x - t.a.x) * u, y: t.a.y + (t.b.y - t.a.y) * u, k: win15[2] / e[1] }; if (t.s >= t.p.len) trip15 = null; }
  let e = 1 - Math.exp(-dt / 0.14); leaf15.forEach((q, i) => { bloom15[i] += ((live15(q) ? 1 : 0) - bloom15[i]) * e; glow15[i] += ((lit15(q) && live15(q) ? 1 : 0) - glow15[i]) * e; });
  yoruBg(); hudTitle('情報の庭', 'クリック 花だんへ・もう一度で全体　ホイール・Z・X 拡大　← → 貸出　↑↓ 古さ　右の図をドラッグ　A 自動　R はじめから　S 画像を保存'); clipBox(...win15, 8, garden15); side15();
  let m = pick15 >= 0 ? leaf15[pick15] : null; say(m ? '『' + m.s + '』　' + FIELD15[m.f] + '　' + fmtN(m.a, 0) + ' 年前　' + fmtN(m.p, 0) + ' ページ　貸出 ' + fmtN(m.l, 0) + ' 回' : '1 輪 = 1 冊（合成）。つぼみ = しぼりこみで外れた本', 30, height - 14, m ? HOSHI : DIMY, 13); autoBadge(); drawSelfTest();
}
function garden15() {
  let b = win15, c = drawingContext, L = lod15(view15.k), k = view15.k, T = frameCount * 0.02; gradBox(...b, [16, 26, 48], [22, 42, 44]); let far = 0; pick15 = -1; let near9 = 14, inn = inBox(mouseX, mouseY, b);
  bed15.forEach((r, f) => { let p = toScr(view15, b, r[0] + 0.5, r[1] + 0.5), w = (r[2] - 1) * k, h = (r[3] - 1) * k; c.fillStyle = css(mixCol([26, 44, 46], HUE15[f], 0.1)); c.beginPath(); c.roundRect(p[0], p[1], w, h, Math.min(16, k * 1.4)); c.fill(); c.strokeStyle = css(mixCol(BRASS, YORU, 0.45)); c.lineWidth = 1.5; c.stroke(); });
  leaf15.forEach((q, i) => {
    let p = toScr(view15, b, q.x, q.y), r = radius15(q.p) * k; if (p[0] < b[0] - 30 || p[0] > b[0] + b[2] + 30 || p[1] < b[1] - 30 || p[1] > b[1] + b[3] + 40) return; far++; let o = bloom15[i], g = glow15[i], col = HUE15[q.f], sway = Math.sin(T + q.x) * r * 0.12 * L.petal, X = p[0] + sway, Y = p[1], R = r * (0.3 + 0.7 * o) * (1 + 0.25 * g);
    if (inn) { let d = Math.hypot(X - mouseX, Y - mouseY); if (d < near9 && live15(q)) { near9 = d; pick15 = i; } }
    if (g > 0.05) softDot(X, Y, R * 3 + 8, [255, 232, 160], 0.5 * g); if (L.petal > 0.05) { c.strokeStyle = css([96, 146, 96], 0.75 * L.petal); c.lineWidth = Math.max(1, k * 0.1); c.beginPath(); c.moveTo(p[0], Y + r * 1.9); c.quadraticCurveTo(p[0], Y + r, X, Y); c.stroke(); }
    let main = o > 0.35 ? mixCol(col, [255, 246, 214], 0.35 * g) : mixCol([84, 116, 88], col, o); if (L.petal < 0.95 || o < 0.35) { c.fillStyle = css(main, (0.3 + 0.62 * o) * (o < 0.35 ? 1 : 1 - 0.9 * L.petal)); c.beginPath(); c.arc(X, Y, Math.max(1.3, R * 0.95), 0, 7); c.fill(); }
    if (L.petal > 0.05 && o >= 0.35) { let n = 5 + (i % 3), a0 = i * 2.4; c.fillStyle = css(main, 0.9 * L.petal); c.beginPath(); for (let m = 0; m < n; m++) { let a = a0 + (m * 2 * Math.PI) / n, px = X + Math.cos(a) * R * 0.52, py = Y + Math.sin(a) * R * 0.52; c.moveTo(px + R * 0.44, py); c.arc(px, py, R * 0.44, 0, 7); } c.lineWidth = 2; c.strokeStyle = css(mixCol(main, YORU, 0.55), 0.8 * L.petal); c.stroke(); c.fill(); c.fillStyle = css([252, 232, 170], L.petal); c.beginPath(); c.arc(X, Y, R * 0.27, 0, 7); c.fill(); }
  });
  if (L.names > 0.02) { textAlign(CENTER, BASELINE); textSize(13); noStroke(); let put = []; leaf15.forEach((q, i) => { if (bloom15[i] < 0.5) return; let p = toScr(view15, b, q.x, q.y), Y = p[1] + radius15(q.p) * k + 16; if (p[0] < b[0] || p[0] > b[0] + b[2] || Y < b[1] || Y > b[1] + b[3]) return; if (put.every((u) => Math.abs(u[0] - p[0]) > 66 || Math.abs(u[1] - Y) > 22)) { put.push([p[0], Y]); fill(...HOSHI, 235 * L.names); text(q.s, p[0], Y); } }); textAlign(LEFT, BASELINE); }
  bed15.forEach((r, f) => { let p = toScr(view15, b, r[0], r[1]), n = leaf15.filter((q) => q.f === f && live15(q)).length, X = clampv(p[0] + 14, b[0] + 10, b[0] + b[2] - 130), Y = clampv(p[1] + 12, b[1] + 10, b[1] + b[3] - 40); if (p[0] + r[2] * k < b[0] + 60 || p[0] > b[0] + b[2] - 60 || p[1] + r[3] * k < b[1] + 40 || p[1] > b[1] + b[3] - 30) return; noStroke(); fill(12, 20, 36, 215); rect(X, Y, 112, 25, 6); say(FIELD15[f] + '　' + n + ' 冊', X + 10, Y + 18, HUE15[f], 14); });
  if (pick15 >= 0) { let q = leaf15[pick15], p = toScr(view15, b, q.x, q.y); noFill(); stroke(...HOSHI); strokeWeight(2); ellipse(p[0], p[1], 2.6 * radius15(q.p) * k + 10, 2.6 * radius15(q.p) * k + 10); }
}
function side15() {                      // 右：しぼりこみのつまみと、つながる図
  let x = win15[0] + win15[2] + 20, y = 84, w = width - x - 30, h = height - 130, n = leaf15.filter(live15).length, g2 = leaf15.filter((q) => live15(q) && lit15(q)).length; sheet(x, y, w, h); say('咲いている花　' + n, x + 16, y + 34, ENJI, 22); knobBox = {}; drawKnob('loan', x + 18, y + 84, w - 36, minL15, 0, 120, '貸出がこれ以上', fmtN(minL15, 0) + ' 回'); drawKnob('age', x + 18, y + 138, w - 36, maxA15, 1, 80, '古さがこれまで', fmtN(maxA15, 0) + ' 年前');
  let s = Math.min(w - 66, h * 0.36); mini15 = { x: x + 48, y: y + 200, w: w - 66, h: s, x0: 0, x1: 80, y0: 0, y1: 600 }; let g = mini15, c = drawingContext; plotAxes(g, '古さ（年前）', 'ページ数（ドラッグでなでる）', [0, 20, 40, 60, 80], [0, 200, 400, 600]); leaf15.forEach((q, i) => { let f = glow15[i], o = bloom15[i]; c.fillStyle = css(o > 0.5 ? mixCol(HUE15[q.f], INK, 0.15) : LINEC, brush15 && o > 0.5 ? 0.25 + 0.75 * f : 0.75); c.beginPath(); c.arc(gX(g, q.a), gY(g, q.p), 2.2 + 1.8 * f, 0, 7); c.fill(); }); if (pick15 >= 0) { noFill(); stroke(...INK); strokeWeight(2); ellipse(gX(g, leaf15[pick15].a), gY(g, leaf15[pick15].p), 13, 13); }
  if (brush15) { fill(...BRASS, 50); stroke(...BRASS); strokeWeight(2); rect(gX(g, brush15[0]), gY(g, brush15[3]), gX(g, brush15[1]) - gX(g, brush15[0]), gY(g, brush15[2]) - gY(g, brush15[3])); } let yy = g.y + g.h + 58; say(brush15 ? '灯っている花　' + g2 : '図をなでると、庭の花が灯る', x + 16, yy, brush15 ? [150, 100, 20] : DIMC, 14);
  FIELD15.forEach((t, f) => { let Y = yy + 26 + f * 20, a = leaf15.filter((q) => q.f === f), v = a.filter((q) => live15(q) && (!brush15 || lit15(q))).length; if (Y > y + h - 8) return; say(t, x + 62, Y, INK, 13, RIGHT); hbar(x + 70, Y - 10, w - 122, 11, v / 230, mixCol(HUE15[f], INK, 0.12)); say(v, x + w - 14, Y, INK, 13, RIGHT); });
}
function hand15() { autoOn = false; trip15 = null; step15 = -1; }
function lim15(v) { return { x: clampv(v.x, 0, GW15), y: clampv(v.y, 0, GH15), k: v.k }; }
function pull15() { if (knobHeld === 'loan') minL15 = Math.round(knobValue('loan')); if (knobHeld === 'age') maxA15 = Math.round(knobValue('age')); }
function plotAt15() { let g = mini15; return [clampv(((mouseX - g.x) / g.w) * 80, 0, 80), clampv((1 - (mouseY - g.y) / g.h) * 600, 0, 600)]; }
function mouseWheel(e) { if (inBox(mouseX, mouseY, win15)) { hand15(); view15 = lim15(zoomAt(view15, win15, mouseX, mouseY, Math.exp(-clampv(e.delta, -100, 100) * 0.0022), fit15() * 0.8, fit15() * 16)); } return false; }
function mousePressed() { drag15 = 0; down15 = null; if (knobGrab()) { hand15(); pull15(); } else if (inBox(mouseX, mouseY, win15)) down15 = 'garden'; else if (mini15 && inBox(mouseX, mouseY, [mini15.x, mini15.y, mini15.w, mini15.h])) { hand15(); down15 = plotAt15(); brush15 = null; } return false; }
function mouseDragged() { drag15 += Math.abs(mouseX - pmouseX) + Math.abs(mouseY - pmouseY); if (knobHeld) pull15(); else if (down15 === 'garden') { hand15(); view15 = lim15({ x: view15.x - (mouseX - pmouseX) / view15.k, y: view15.y - (mouseY - pmouseY) / view15.k, k: view15.k }); } else if (down15) { let p = plotAt15(), q = down15; brush15 = [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])]; } return false; }
function mouseReleased() { if (down15 === 'garden' && drag15 < 6) { hand15(); let p = toMap(view15, win15, mouseX, mouseY), f = bed15.findIndex((r) => inBox(p[0], p[1], r)); go15(f >= 0 && view15.k < fit15() * 1.3 ? bedView15(f) : home15()); } knobHeld = null; down15 = null; return false; }
function keyPressed() {
  if (commonKey('data-garden', restart15)) { step15 = -1; return false; } let b = win15, z = (f) => lim15(zoomAt(view15, b, b[0] + b[2] / 2, b[1] + b[3] / 2, f, fit15() * 0.8, fit15() * 16));
  if (key === 'z' || key === 'Z') { hand15(); view15 = z(1.4); } else if (key === 'x' || key === 'X') { hand15(); view15 = z(1 / 1.4); } else if (key === RIGHT_ARROW) minL15 = Math.min(120, minL15 + 5); else if (key === LEFT_ARROW) minL15 = Math.max(0, minL15 - 5); else if (key === UP_ARROW) maxA15 = Math.min(80, maxA15 + 5); else if (key === DOWN_ARROW) maxA15 = Math.max(5, maxA15 - 5); else return false; autoOn = false; return false;
}

// やってみよう
// 1. 貸出が多くて、しかも古い本をさがそう。どの花だんの、どのあたり？
// 2. 右の図で厚い本だけをなでると、灯るのはどの分野？
// 3. ★ 花びらの数（5 + i % 3）に、意味のある数を割り当てるなら何？ 読み取れる？
// 4. 自分の持ちもの 30 個で庭を作るなら、場所・大きさ・色に何を使う？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let keep = [minL15, maxA15, brush15]; [leaf15, bed15] = plant15(1); let A = GW15 * GH15, cnt = FIELD15.map((_, f) => leaf15.filter((q) => q.f === f).length);
  check('花は 720 本。花だんの広さは冊数に比例し、合計は庭の広さ', sumOf(cnt) === N15 && bed15.every((r, f) => near((r[2] * r[3]) / A, cnt[f] / N15, 1e-9))); check('どの花も、自分の分野の花だんの中', leaf15.every((q) => inBox(q.x, q.y, bed15[q.f])));
  check('花の面積はページ数に比例', near((radius15(400) / radius15(100)) ** 2, 4, 1e-9)); let ord = true; for (let f = 0; f < 6; f++) { let a = leaf15.filter((q) => q.f === f); a.slice().sort((p, q) => p.a - q.a).forEach((q, i, s) => { if (i && !(q.x > s[i - 1].x)) ord = false; }); a.slice().sort((p, q) => p.l - q.l).forEach((q, i, s) => { if (i && !(q.y < s[i - 1].y)) ord = false; }); } check('だんの中では、右ほど古く、上ほどよく借りられる', ord);
  minL15 = 0; maxA15 = 80; let last = N15 + 1, mono = leaf15.every(live15); for (let v = 0; v <= 120; v += 10) { minL15 = v; let n = leaf15.filter(live15).length; if (n > last) mono = false; last = n; } check('条件をきびしくすると、咲く花は減るだけ。もどせば 720', mono);
  minL15 = 20; brush15 = [10, 40, 100, 300]; let a = leaf15.filter((q) => live15(q) && lit15(q)).length, s = sumOf(FIELD15.map((_, f) => leaf15.filter((q) => q.f === f && q.l >= 20 && q.a >= 10 && q.a <= 40 && q.p >= 100 && q.p <= 300).length)); check('図でなでた本 = 庭で灯る花（分野ごとに数えて足した数と同じ）', a === s && a > 0); [minL15, maxA15, brush15] = keep;
  let b = [30, 84, 896, 670], v = { x: 40, y: 30, k: 9 }, p = toMap(v, b, 300, 500), u = zoomAt(v, b, 300, 500, 1.7, 1, 99), q = toMap(u, b, 300, 500), z = zoomPath(120, 30, 40, 1.4), e = z.at(z.len); check('拡大してもマウスの下は動かず、移動の道は行き先にぴったり着く', near(p[0], q[0], 1e-9) && near(p[1], q[1], 1e-9) && near(e[0], 40, 1e-9) && near(e[1], 30, 1e-9)); reportSelfTest();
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
function yoruBg() {                      // 夜の図書館：うすい本棚の影と、右上のランプの明かり
  background(...YORU); let c = drawingContext; c.save();
  for (let i = 0, x = 0; x < width; i++) { let w = 10 + ((i * 37) % 11), h = 46 + ((i * 53) % 34); c.fillStyle = 'rgba(255,240,210,' + (0.012 + ((i * 29) % 5) * 0.005) + ')'; for (let y = 100; y < height + 90; y += 100) c.fillRect(x, y - h, w - 2, h); x += w; }
  let g = c.createRadialGradient(width * 0.86, -40, 0, width * 0.86, -40, width * 0.6); g.addColorStop(0, 'rgba(250,206,120,0.20)'); g.addColorStop(1, 'rgba(250,206,120,0)'); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...BRASS); rect(0, 18, 12, 28); textWrap(CHAR); fill(...HOSHI); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMY); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(0, 0, 0, 60); rect(x + 4, y + 5, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BRASS); else fill(44, 56, 86); rect(x, y, w, 28, 14); fill(...(i === sel ? INK : HOSHI)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? DIMY : DIMC, 13); say(shown, x + w, y - 13, dark ? HOSHI : INK, 14, RIGHT);
  stroke(...(dark ? [80, 92, 122] : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...BRASS); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ENJI : BRASS)); ellipse(x + w * u, y, 16, 16);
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
  stroke(...LINEC); strokeWeight(1); fill(252, 247, 234); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 地図の見え方 v = { x, y, k }：画面のまん中に見える点 (x, y) と、拡大率 k（1 の長さが何ピクセルか）。b = 窓 [左, 上, 幅, 高さ]
function toScr(v, b, x, y) { return [b[0] + b[2] / 2 + (x - v.x) * v.k, b[1] + b[3] / 2 + (y - v.y) * v.k]; }
function toMap(v, b, sx, sy) { return [v.x + (sx - b[0] - b[2] / 2) / v.k, v.y + (sy - b[1] - b[3] / 2) / v.k]; }
function zoomAt(v, b, sx, sy, f, lo, hi) {   // 画面の点 (sx, sy) の下にある所を動かさずに、f 倍に拡大
  let p = toMap(v, b, sx, sy), k = clampv(v.k * f, lo, hi); return { k, x: p[0] - (sx - b[0] - b[2] / 2) / k, y: p[1] - (sy - b[1] - b[3] / 2) / k };
}
// ---- 楽な移動の道：引きながら動き、寄りながら着く（ファンワイクとヌイの考え方）
// 見た目の動きの長さ ds² = (ρ²·du² + dw²/ρ²) / w²　（u = 横の位置、w = 見えている幅、ρ = 引き具合の好み）を最小にする道
function zoomPath(w0, w1, d, rho) {      // 幅 w0 で u = 0 → 幅 w1 で u = d。len = 道の長さ、at(s) = [u, w]
  let r2 = rho * rho; if (d < 1e-9 * Math.min(w0, w1)) { let g = w1 < w0 ? -1 : 1, len = Math.abs(Math.log(w1 / w0)) / rho; return { len, at: (s) => [d * (len > 0 ? s / len : 1), w0 * Math.exp(g * rho * s)] }; }   // 同じ場所なら、拡大だけ
  let b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d * d) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d * d) / (2 * w1 * r2 * d), r0 = -Math.asinh(b0), r1 = -Math.asinh(b1);
  return { len: (r1 - r0) / rho, at: (s) => [(w0 / r2) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0)), (w0 * Math.cosh(r0)) / Math.cosh(rho * s + r0)] };
}
// ---- 絵の道具：本・ランプ・しおり
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function bookSpine(x, y, w, h, col) {    // 本の背。(x, y) = 左下
  noStroke(); fill(...col); rect(x, y - h, w, h, 2); fill(255, 240, 200, 120); rect(x, y - h * 0.86, w, Math.max(1.5, h * 0.03)); rect(x, y - h * 0.2, w, Math.max(1.5, h * 0.03)); fill(0, 0, 0, 40); rect(x + w * 0.82, y - h, w * 0.18, h);
}
function lampShape(x, y, s, lit, col) {  // 机のランプ。(x, y) = 台の下、s = 高さ、lit = 明るさ 0〜1
  col = col || [255, 206, 120]; if (lit > 0) softDot(x, y - s * 0.66, s * 1.5, col, 0.55 * lit); stroke(...BRASS); strokeWeight(s * 0.05); line(x, y, x, y - s * 0.7); noStroke(); fill(...BRASS); ellipse(x, y, s * 0.5, s * 0.1);
  fill(...mixCol([40, 70, 58], col, 0.25 + 0.6 * lit)); beginShape(); vertex(x - s * 0.2, y - s); vertex(x + s * 0.2, y - s); vertex(x + s * 0.36, y - s * 0.62); vertex(x - s * 0.36, y - s * 0.62); endShape(CLOSE); fill(...col, 60 + 195 * lit); ellipse(x, y - s * 0.62, s * 0.7, s * 0.07);
}
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? [236, 196, 110] : DIMY, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
