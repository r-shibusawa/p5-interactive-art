// ============================================
// 12 視線の地図 ─ 目は、止まる（注視）と飛ぶ（サッカード）をくり返す。点の列から「止まっている所」を取り出し、熱の地図と、順番つきの道を描く。
// 取り出し方は、速さのしきい値：となりの点との動きが、しきい値より遅ければ注視。続いた点を 1 つにまとめ、短すぎるものは捨てる。
// 左と右は、同じ場所を同じ長さだけ見た、順番だけがちがう 2 つの読み方。熱の地図はまったく同じになり、順番は消える。
// 1〜3 見せ方　← → しきい値　↑↓ 熱のぼかし　N 別の記録　A 自動　R はじめから　S 画像を保存　（カメラは使わない。視線は計算で作った合成データ）
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const VIEW12 = ['生の点', '注視と順路', '熱の地図'], PW12 = 480, PH12 = 684, HZ12 = 60;   // 見ているページの大きさ、1 秒の点の数
const AREA12 = [['見出し', 40, 60, 400, 56], ['写真', 40, 146, 190, 230], ['値段', 262, 152, 178, 74], ['説明', 262, 250, 178, 126], ['日にち', 40, 410, 250, 180], ['ボタン', 320, 520, 120, 60]];
let view12 = 0, cut12 = 11, blur12 = 26, seed12 = 1, clock12 = 0, play12 = 0, reads12 = [], heat12 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { view12 = 0; cut12 = 11; blur12 = 26; seed12 = 1; clock12 = 0; fresh12(); }
function fresh12() {                     // 同じ注視の集まりを、2 つの順番で
  let fx = plan12(120 + seed12), ord = rangeN(fx.length).sort((a, b) => [3, 4, 2, 5, 1, 0].indexOf(fx[a].area) - [3, 4, 2, 5, 1, 0].indexOf(fx[b].area) || a - b), two = [fx, ord.map((i) => fx[i])]; reads12 = two.map((f, k) => ({ plan: f, pts: gaze12(f, 500 + seed12 + k) })); play12 = 0; find12();
}
function find12() { reads12.forEach((r) => { r.fix = fixOf12(r.pts, cut12); r.heat = heatOf12(r.fix, blur12); }); heat12.forEach((g) => g.remove()); let top = Math.max(...reads12.map((r) => Math.max(...r.heat))); heat12 = reads12.map((r) => paint12(r.heat, top)); }

// ---- 合成の視線
function plan12(s) {                     // 注視の計画：場所と長さ（はじめは上から順に、ときどきもどる）
  rngPush(s); let seq = [0, 0, 1, 1, 0, 2, 3, 3, 3, 4, 4, 2, 4, 4, 5, 3, 5, 1], out = []; for (let a of seq) { let q = AREA12[a], best = null, far = -1; for (let k = 0; k < 24; k++) { let x = q[1] + q[3] * (0.08 + 0.84 * rnd()), y = q[2] + q[4] * (0.1 + 0.8 * rnd()), d = Math.min(1e3, ...out.map((v) => Math.hypot(v.x - x, v.y - y))); if (d > far) { far = d; best = { area: a, x, y, ms: 0 }; } } best.ms = 200 + 330 * rnd(); out.push(best); }   // 前の注視から、なるべく離れた所
  rngPop(); return out;
}
function gaze12(fx, s) {                 // 計画 → 1 秒 60 点の列。注視中は小さくゆれ、あいだは 3 点で飛ぶ
  rngPush(s); let p = []; fx.forEach((f, i) => { if (i) { let g = fx[i - 1]; for (let k = 1; k <= 3; k++) { let u = smooth01(k / 4); p.push([g.x + (f.x - g.x) * u, g.y + (f.y - g.y) * u, -1]); } } let n = Math.round((f.ms / 1000) * HZ12); for (let k = 0; k < n; k++) p.push([f.x + 1.7 * randn(), f.y + 1.7 * randn(), i]); }); rngPop(); return p;
}
// ---- 注視の取り出し（速さのしきい値）と、熱の地図
function fixOf12(p, cut) {               // となりとの距離が cut 以下の続きを 1 つの注視に。4 点（約 0.07 秒）より短いものは捨てる
  let out = [], run = [0], end = () => { if (run.length >= 4) out.push({ x: meanOf(run.map((i) => p[i][0])), y: meanOf(run.map((i) => p[i][1])), ms: (run.length / HZ12) * 1000, a: run[0], b: run[run.length - 1] }); }; for (let i = 1; i < p.length; i++) { if (Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) <= cut) run.push(i); else { end(); run = [i]; } } end(); return out;
}
function heatOf12(fx, sd) {              // 注視の長さを重みにした、ガウスの山の足し算（12 px きざみ）
  let W = PW12 / 12, H = Math.ceil(PH12 / 12), m = new Float64Array(W * H); for (let f of fx) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let dx = i * 12 + 6 - f.x, dy = j * 12 + 6 - f.y, d = (dx * dx + dy * dy) / (2 * sd * sd); if (d < 14) m[j * W + i] += f.ms * Math.exp(-d); } return m;
}
function paint12(m, top) {               // 数 → 色（明るさが一方向に変わる：クリーム → 黄土 → 赤 → こい赤）
  let W = PW12 / 12, H = Math.ceil(PH12 / 12), g = createGraphics(W, H); g.pixelDensity(1); g.loadPixels(); for (let i = 0; i < W * H; i++) { let v = clampv(m[i] / top, 0, 1), c = v < 0.35 ? mixCol([250, 226, 150], [238, 160, 70], v / 0.35) : v < 0.75 ? mixCol([238, 160, 70], [208, 60, 50], (v - 0.35) / 0.4) : mixCol([208, 60, 50], [110, 20, 50], (v - 0.75) / 0.25); g.pixels[4 * i] = c[0]; g.pixels[4 * i + 1] = c[1]; g.pixels[4 * i + 2] = c[2]; g.pixels[4 * i + 3] = 225 * clampv(v * 5, 0, 1); } g.updatePixels(); return g;
}
function areaAt12(x, y) { let b = -1, d = 40; AREA12.forEach((a, k) => { let q = Math.hypot(Math.max(a[1] - x, 0, x - a[1] - a[3]), Math.max(a[2] - y, 0, y - a[2] - a[4])); if (q < d) { d = q; b = k; } }); return b; }
function route12(fx) { let r = []; for (let f of fx) { let a = areaAt12(f.x, f.y); if (a >= 0 && r[r.length - 1] !== a) r.push(a); } return r; }   // 見た区画の順番（同じ区画が続いたら 1 つに）

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock12 / 5); clock12 += dt; let r = Math.floor(clock12 / 5); view12 = r % 3; if (q !== r && r % 3 === 0) { seed12++; fresh12(); } else if (q !== r) play12 = 0; } let N = Math.max(...reads12.map((r) => r.pts.length)); play12 = Math.min(N, play12 + dt * N / 4);
  noteBg(); hudTitle('視線の地図', '1〜3 見せ方　← → しきい値　↑↓ 熱のぼかし　N 別の記録　A 自動　R はじめから　S 画像を保存　（カメラは使わない）'); drawChips(VIEW12, view12, 32, 80);
  let y = 122, H = height - y - 34, bw = (width - 62) * 0.7, w = (bw - 18) / 2, k = Math.min((w - 32) / PW12, (H - 86) / PH12); reads12.forEach((r, i) => { let x = 32 + i * (w + 18), px = x + (w - PW12 * k) / 2, py = y + 42; sheet(x, y, w, H, '読み方 ' + 'PQ'[i] + (i ? '：同じ所を、ちがう順番で' : '：上から順に')); push(); translate(px, py); scale(k); page12(); let n = Math.floor(play12), c = drawingContext;
    if (view12 === 0) { for (let q = 0; q < Math.min(n, r.pts.length); q++) { let p = r.pts[q]; c.fillStyle = p[2] < 0 ? css(KARA, 0.9) : css(AOI, 0.4); c.beginPath(); c.arc(p[0], p[1], p[2] < 0 ? 3 : 3.4, 0, 7); c.fill(); } if (n < r.pts.length) { let p = r.pts[n]; noFill(); stroke(...AKA); strokeWeight(4); ellipse(p[0], p[1], 40, 40); } }
    if (view12 === 1) { let f = r.fix.filter((v) => v.a <= n); stroke(...AKA, 190); strokeWeight(3); for (let q = 1; q < f.length; q++) line(f[q - 1].x, f[q - 1].y, f[q].x, f[q].y); f.forEach((v, q) => { let d = 2 * Math.sqrt(v.ms) * 0.78; stroke(255); strokeWeight(2); fill(...AOI, 215); ellipse(v.x, v.y, d + 8, d + 8); say(q + 1, v.x, v.y + 6, PANEL, 17, CENTER); }); }
    if (view12 === 2) { c.save(); c.globalAlpha = clampv(play12 / (N * 0.3), 0, 1) * 0.85; c.imageSmoothingEnabled = true; image(heat12[i], 0, 0, PW12, PH12); c.restore(); } pop(); say('見た順番：' + route12(r.fix).slice(0, 6).map((a) => AREA12[a][0]).join('→') + (route12(r.fix).length > 6 ? '…' : ''), x + 14, y + H - 14, INK, 12); });
  // ---- 右：しきい値と、熱の地図のちがい
  let sx = 32 + bw + 18, sw = width - sx - 30, h1 = H * 0.42, A = reads12[0], g = { x: sx + 48, y: y + 56, w: sw - 68, h: h1 - 142, x0: 0, x1: 60, y0: 0, y1: 45 }; sheet(sx, y, sw, h1, 'しきい値と、見つかる注視の数'); if (A.key !== seed12) { A.key = seed12; A.sweep = rangeN(31).map((i) => fixOf12(A.pts, i * 2).length); } plotAxes(g, '1 点ごとの動き（px）', '注視の数', [0, 20, 40, 60], [0, 18, 36]); stroke(...YUKA); strokeWeight(2); line(g.x, gY(g, 18), g.x + g.w, gY(g, 18)); drawCurve(g, A.sweep, AOI, 3, rangeN(31).map((i) => i * 2)); stroke(...AKA); strokeWeight(2.5); line(gX(g, cut12), g.y, gX(g, cut12), g.y + g.h); say('本当は 18 個。いま ' + A.fix.length + ' 個', sx + 16, y + h1 - 34, A.fix.length === 18 ? OKC : AKA, 15); say('小さすぎると切れ、大きすぎるとつながる', sx + 16, y + h1 - 11, DIMC, 13);
  let y2 = y + h1 + 16, h2 = H - h1 - 16, near6 = 1 - meanOf(rangeN(A.heat.length).map((i) => Math.abs(A.heat[i] - reads12[1].heat[i]))) / Math.max(1e-9, meanOf(rangeN(A.heat.length).map((i) => Math.max(A.heat[i], reads12[1].heat[i])))), s1 = pairs12(route12(A.fix)), s2 = pairs12(route12(reads12[1].fix)), both = [...s1].filter((v) => s2.has(v)).length / Math.max(1, new Set([...s1, ...s2]).size); sheet(sx, y2, sw, h2, 'P と Q は、どれくらい似ている？'); [['熱の地図', near6, AKA], ['次に見る所（順番）', both, AOI]].forEach(([s, v, c], q) => { let Y = y2 + 62 + q * 46; say(s, sx + 16, Y, INK, 14); say(fmtN(100 * v, 0) + ' %', sx + sw - 16, Y, c, 17, RIGHT); hbar(sx + 16, Y + 8, sw - 32, 12, v, c); });
  sayBox('熱の地図は「どこを、どれだけ」の合計。順番は入っていないので、道（2）も見せよう。', sx + 16, y2 + 166, sw - 30, INK, 14); sayBox('長く見た = 気に入った、とはかぎらない。読みにくくて止まっていたのかもしれない。', sx + 16, y2 + 240, sw - 30, DIMC, 13);
  say('視線は合成（カメラなし）。黄色の点 = 飛んでいるあいだ。円の面積 = 見ていた時間におよそ比例', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function pairs12(r) { return new Set(rangeN(Math.max(0, r.length - 1)).map((i) => r[i] + '>' + r[i + 1])); }
function page12() {                      // 見ているページ（作りものの「植物園のきっぷ」）
  noStroke(); fill(255); rect(0, 0, PW12, PH12, 8); stroke(...LINEC); strokeWeight(2); noFill(); rect(0, 0, PW12, PH12, 8); noStroke(); fill(...YUKA); rect(0, 0, PW12, 36, 8, 8, 0, 0); fill(255); rect(18, 14, 120, 8, 4); fill(...INK, 200); rect(40, 66, 330, 16, 4); fill(...INK, 110); rect(40, 92, 250, 10, 4); fill(...PALEG); rect(40, 146, 190, 230, 8); sprig(135, 360, 170, -0.3); sprig(135, 360, 185, 0.35); fill(...KARA); noStroke(); rect(262, 160, 120, 32, 5); fill(...DIMC, 120); rect(262, 206, 150, 9, 4); for (let k = 0; k < 6; k++) rect(262, 258 + k * 20, 178 - ((k * 37) % 60), 8, 4); for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { fill(...(r === 2 && c === 3 ? YUKA : (r + c) % 4 ? PALEB : [232, 230, 224])); rect(40 + c * 36, 410 + r * 45, 31, 38, 4); } fill(...AKA); rect(320, 520, 120, 60, 28); fill(255); rect(350, 545, 60, 10, 4); fill(...DIMC, 70); rect(40, 625, 300, 8, 4); rect(40, 645, 220, 8, 4);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { view12 = c; play12 = 0; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('gaze-heatmap', restart12)) return false;
  if (key >= '1' && key <= '3') { view12 = +key - 1; play12 = 0; } else if (key === RIGHT_ARROW || key === LEFT_ARROW) { cut12 = clampv(cut12 + (key === RIGHT_ARROW ? 2 : -2), 1, 59); find12(); } else if (key === UP_ARROW || key === DOWN_ARROW) { blur12 = clampv(blur12 + (key === UP_ARROW ? 6 : -6), 14, 62); find12(); } else if (key === 'n' || key === 'N') { seed12++; fresh12(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 3 の熱の地図だけを見て、どちらが P か当てられる？ 2 ならどう？
// 2. ← → で、注視が 18 個になる範囲をさがそう。どれくらい広い？
// 3. ↑ でぼかしを大きくすると、熱の地図の印象はどう変わる？ 正しいぼかしはある？
// 4. ★ AREA12 のボタンを左上に動かすと、2 つの読み方はどう変わる？（注視の計画は同じ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let fx = plan12(1), p = gaze12(fx, 2), f = fixOf12(p, 11); check('植えつけた 18 の注視が、18 個見つかる', f.length === 18); check('場所のずれは 3 px 以内、長さのずれは 0.05 秒以内', f.every((v, i) => Math.hypot(v.x - fx[i].x, v.y - fx[i].y) < 3 && Math.abs(v.ms - fx[i].ms) < 50)); check('しきい値を小さくしすぎると切れ、とても大きくすると全部が 1 つになる', fixOf12(p, 0.01).length < 18 && fixOf12(p, 1e4).length === 1 && fixOf12(p, 3.5).length > 18);
  let h = heatOf12(fx, 26), r = heatOf12(fx.slice().reverse(), 26); check('熱の地図は、見た順番を変えても同じ', h.every((v, i) => near(v, r[i], 1e-6)) && Math.max(...h) > 0); check('でも、順番（次に見る所）は変わる', route12(fx).join() !== route12(fx.slice().reverse()).join() && route12(fx).join() === route12(fx.slice().reverse()).reverse().join());
  let one = heatOf12([{ x: 246, y: 342, ms: 300 }], 26); check('1 つの注視の山の合計 = 長さ × 2πσ² ÷ ます目の面積', near(sumOf(one) / ((300 * 2 * Math.PI * 26 * 26) / 144), 1, 0.01)); let q = fixOf12(gaze12(fx.slice().reverse(), 9), 11); check('点の列から取り出しても、2 つの順番の熱の地図はほぼ同じ', corrOf(Array.from(heatOf12(f, 26)), Array.from(heatOf12(q, 26))) > 0.99); reportSelfTest();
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
function noteBg() {                      // 実験ノートのページ：方眼と、赤い線と、とじ穴
  background(...KAMI); let c = drawingContext; c.save(); c.lineWidth = 1; c.beginPath(); for (let x = 32.5; x < width; x += 24) { c.moveTo(x, 0); c.lineTo(x, height); } for (let y = 8.5; y < height; y += 24) { c.moveTo(0, y); c.lineTo(width, y); }
  c.strokeStyle = 'rgba(88,128,190,0.13)'; c.stroke(); c.beginPath(); c.moveTo(20.5, 0); c.lineTo(20.5, height); c.strokeStyle = 'rgba(206,66,62,0.35)'; c.stroke(); c.fillStyle = 'rgba(70,60,50,0.22)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(10, (height * (k + 0.5)) / 6, 5, 0, 7); c.fill(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 38); let w = textWidth(t); stroke(...AKA); strokeWeight(2.5); line(30, 45, 30 + w, 44); noStroke();
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 63, width - 60);
}
function sheet(x, y, w, h, ttl) {        // ノートにはった 1 枚の紙（ttl = 見出し）
  noStroke(); fill(70, 60, 40, 34); rect(x + 3, y + 4, w, h, 5); fill(...PANEL); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 5); noStroke(); fill(...YUKA, 90); rect(x + w - 70, y - 6, 46, 13, 1);
  if (ttl) say(ttl, x + 16, y + 26, INK, 16);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
let wrapBox = new Map();                 // 折り返した行を覚えておく（同じ文字なら、もう一度はからない）
function wrapText(s, w, sz) {            // 幅 w で折り返す。「。」や「）」を行の頭に置かず、数と単位を離さない
  let id = sz + '|' + Math.round(w) + '|' + s, L = wrapBox.get(id); if (L) return L; textSize(sz); L = ['']; for (let t of s.match(/[「（]*[0-9A-Za-zρστ.,+−]+(?: ?[%秒人回日点倍個])?[、。」）]*|[「（]*.[、。」）！？…]*/gu) || []) { if (L[L.length - 1] && textWidth(L[L.length - 1] + t.replace(/[、。]+$/, '')) > w) L.push(t.trimStart()); else L[L.length - 1] += t; }
  if (wrapBox.size > 400) wrapBox.clear(); wrapBox.set(id, L); return L;
}
function sayBox(s, x, y, w, col, sz) { sz = sz || 14; wrapText(s, w, sz).forEach((t, i) => say(t, x, y + 5 + i * sz * 1.45, col, sz)); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...AOI); else fill(...PALEB); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...AOI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : AOI)); ellipse(x + w * u, y, 16, 16);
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
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
function sdOf(a) { return a.length > 1 ? Math.sqrt((varOf(a) * a.length) / (a.length - 1)) : 0; }   // 標準偏差（n − 1 で割る）
function quantOf(a, q) { let s = Array.from(a).sort((x, y) => x - y), p = clampv(q, 0, 1) * (s.length - 1), i = Math.floor(p); return s.length ? s[i] + (p - i) * ((i + 1 < s.length ? s[i + 1] : s[i]) - s[i]) : NaN; }   // 分位点（0.5 なら中央値）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(252, 250, 241); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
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
// ---- 絵の道具：参加者と、ためす画面（「植物園のきっぷ」という、作りものの画面）
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function personPic(x, y, s, col, a) {    // 合成の参加者。(x, y) = 足もとのまん中、s = 高さ
  noStroke(); fill(...col, a === undefined ? 255 : a); ellipse(x, y - s * 0.8, s * 0.38, s * 0.38); beginShape(); for (let k = 0; k <= 12; k++) { let u = Math.PI + (Math.PI * k) / 12; vertex(x + Math.cos(u) * s * 0.33, y - s * 0.24 + Math.sin(u) * s * 0.32); } vertex(x + s * 0.33, y); vertex(x - s * 0.33, y); endShape(CLOSE);
}
function sprig(x, y, s, a, col) {        // ユーカリの小枝。(x, y) = 根もと、a = 向き
  push(); translate(x, y); rotate(a); noFill(); stroke(...(col || YUKA)); strokeWeight(Math.max(1, s * 0.02)); line(0, 0, 0, -s); noStroke(); for (let k = 1; k <= 5; k++) for (let q of [-1, 1]) { push(); translate(0, (-s * k) / 5.4); rotate(q * 0.95); fill(...mixCol(col || YUKA, PANEL, 0.1 + 0.07 * k)); ellipse(0, -s * 0.12, s * (0.17 - 0.014 * k), s * (0.25 - 0.018 * k)); pop(); } pop();
}
const SCR = ['入口', '日にち', '人数', '名前', '支払い', 'できた'];
function appPic(x, y, w, h, scr, tone, busy) {   // ためす画面 1 枚。scr = SCR の番号、tone = 色、busy = ごちゃごちゃさ 0〜1
  let u = w / 100, L = (a, b, c, d, r) => rect(x + a * u, y + b * u, c * u, d * u, (r === undefined ? 2 : r) * u), pale = mixCol(tone, PANEL, 0.78), mid = mixCol(tone, PANEL, 0.45), hh = h / u; noStroke(); fill(50, 54, 70); rect(x - 4, y - 4, w + 8, h + 8, 9); fill(255); rect(x, y, w, h, 6);
  clipBox(x, y, w, h, 6, () => {
    noStroke(); fill(...tone); L(0, 0, 100, 15, 0); fill(255); L(6, 6, 30, 3.4, 1.5); L(86, 4.5, 8, 1.6, 0.5); L(86, 7.5, 8, 1.6, 0.5); if (busy > 0) { fill(...KARA, 150); for (let k = 0; k < Math.round(busy * 4); k++) L(6 + k * 23, 17, 20, 7, 1); }
    let t = busy > 0 ? 28 : 22, go = () => { fill(...tone); L(18, hh - 19, 64, 11, 5); fill(255); L(38, hh - 15.2, 24, 3, 1); }; fill(...pale);
    if (scr === 0) { L(8, t, 84, 44, 4); push(); translate(x + 50 * u, y + (t + 42) * u); scale(u); sprig(0, 0, 36, -0.35, tone); sprig(0, 0, 38, 0.4, tone); pop(); fill(...mid); L(8, t + 50, 60, 4); L(8, t + 58, 74, 3); L(8, t + 64, 48, 3); go(); }
    if (scr === 1) { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { fill(...(r * 7 + c === 17 ? tone : (r * 5 + c * 3) % 7 < 2 ? [228, 226, 220] : pale)); L(8 + c * 12.2, t + 8 + r * 13, 10.4, 11); } fill(...mid); L(30, t, 40, 4); go(); }
    if (scr === 2) { for (let r = 0; r < 3; r++) { fill(...mid); L(8, t + 6 + r * 24, 30, 5); fill(...pale); ellipse(x + 54 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); ellipse(x + 86 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); fill(...tone); L(50.5, t + 7.2 + r * 24, 7, 1.7, 0); L(82.5, t + 7.2 + r * 24, 7, 1.7, 0); L(85.2, t + 4.5 + r * 24, 1.7, 7, 0); L(67, t + 3 + r * 24, 6, 10, 1); } go(); }
    if (scr === 3 || scr === 4) { let n = scr === 3 ? 4 : 3; if (scr === 4) { fill(...mid); L(14, t, 72, 32, 4); fill(...KARA); L(20, t + 8, 11, 8, 1); fill(255); L(20, t + 21, 46, 3); } let b = scr === 4 ? t + 38 : t; for (let r = 0; r < n; r++) { fill(...mid); L(8, b + r * 18, 26, 3); fill(...pale); L(8, b + 5 + r * 18, 84, 9); } go(); }
    if (scr === 5) { fill(...tone); ellipse(x + 50 * u, y + h * 0.42, 46 * u, 46 * u); noFill(); stroke(255); strokeWeight(5 * u); polyline([[x + 39 * u, y + h * 0.42], [x + 47 * u, y + h * 0.42 + 9 * u], [x + 62 * u, y + h * 0.42 - 9 * u]]); noStroke(); fill(...mid); L(20, hh * 0.42 + 32, 60, 5); L(30, hh * 0.42 + 42, 40, 3); }
  });
}
function handPic(x, y, s, col) { noStroke(); fill(...col, 70); ellipse(x, y, s * 1.7, s * 1.7); fill(...col); ellipse(x, y, s * 0.7, s * 0.7); }   // ゆびでさわっている所
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? YUKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
