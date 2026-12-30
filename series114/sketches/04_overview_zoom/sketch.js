// ============================================
// 04 全体から細部へ ─ 5000 冊の合成の本が、夜の街のように散らばる地図。遠くからは「かたまりの数」、近づくと 1 冊ずつ、もっと近づくと題名が出る。
// 拡大は、マウスの下の点を動かさない。見えている本は、ます目の索引ですばやく数える（全部を調べた答えと同じになる）。
// ホイール 拡大　ドラッグ 動かす　1〜5 種類でしぼる（もう一度で全部）　← → ↑↓ 動かす　Z / X 寄る・引く　クリック 詳しく　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const N04 = 5000, MW04 = 100, MH04 = 64;  // 本の数と、地図の大きさ
const KIND04 = ['物語', '図鑑', '詩', '地図', '料理'];
const COL04 = [[232, 116, 96], [136, 196, 116], [122, 170, 226], [236, 190, 92], [196, 150, 214]];
const HEADS04 = ['夜の', '小さな', '遠い', '青い', '古い', '静かな', '冬の', '光る'], TAILS04 = ['庭', '港', '時計', '山道', '台所', '星図', '手紙', '森'];
const CELL04 = 2, AGG04 = 8;              // 索引のます目と、かたまりのます目の大きさ
let book04 = [], idx04 = [], agg04 = [], view04 = { x: 50, y: 32, k: 7 }, win04 = [30, 84, 800, 600], kind04 = -1, pick04 = -1, clock04 = 0, trip04 = null, spots04 = [];

function setup() { createCanvas(windowWidth, windowHeight); make04(1); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function fitK04() { return Math.min(win04[2] / MW04, win04[3] / MH04); }
function restart04() { place04(); view04 = { x: MW04 / 2, y: MH04 / 2, k: fitK04() }; kind04 = -1; pick04 = -1; clock04 = 0; trip04 = null; }
function place04() { win04 = [30, 84, width * 0.72, height - 130]; }
function make04(s) {                     // 12 のかたまり + うすい散らばり
  seedRng(4000 + s); spots04 = rangeN(12).map((i) => [rndRange(10, 90), rndRange(8, 56), rndRange(2, 5.5), i % 5]); book04 = []; idx04 = rangeN((MW04 / CELL04) * (MH04 / CELL04)).map(() => []); agg04 = rangeN(Math.ceil(MW04 / AGG04) * (MH04 / AGG04)).map(() => ({ x: 0, y: 0, c: [0, 0, 0, 0, 0] }));
  for (let i = 0; i < N04; i++) {
    let c = spots04[rndInt(12)], far = rnd() < 0.18, x = far ? rnd() * MW04 : c[0] + c[2] * randn(), y = far ? rnd() * MH04 : c[1] + c[2] * 0.8 * randn(), k = rnd() < 0.7 ? c[3] : rndInt(5); x = clampv(x, 0.01, MW04 - 0.01); y = clampv(y, 0.01, MH04 - 0.01);
    book04.push([x, y, k, HEADS04[rndInt(8)] + TAILS04[rndInt(8)], 60 + rndInt(400)]); idx04[Math.floor(y / CELL04) * (MW04 / CELL04) + Math.floor(x / CELL04)].push(i); let g = agg04[Math.floor(y / AGG04) * Math.ceil(MW04 / AGG04) + Math.floor(x / AGG04)]; g.c[k]++; g.x += x; g.y += y;
  }
  for (let g of agg04) { let n = sumOf(g.c); if (n) { g.x /= n; g.y /= n; } }
}
function eachIn04(x0, y0, x1, y1, f) {   // 四角の中の本を、索引で順に取り出す
  let c = MW04 / CELL04, r = MH04 / CELL04, a = clampv(Math.floor(x0 / CELL04), 0, c - 1), b = clampv(Math.floor(x1 / CELL04), 0, c - 1), d = clampv(Math.floor(y0 / CELL04), 0, r - 1), e = clampv(Math.floor(y1 / CELL04), 0, r - 1);
  for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) for (let q of idx04[j * c + i]) { let p = book04[q]; if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) f(p, q); }
}
function viewRect04(v, b) { let p = toMap(v, b, b[0], b[1]), q = toMap(v, b, b[0] + b[2], b[1] + b[3]); return [p[0], p[1], q[0], q[1]]; }
function count04(r, kind) { let n = 0; eachIn04(r[0], r[1], r[2], r[3], (p) => { if (kind < 0 || p[2] === kind) n++; }); return n; }
function stage04(v) { let u = v.k / fitK04(); return { u, agg: 1 - smooth01((u - 1.5) / 0.9), pts: smooth01((u - 1.4) / 0.9), names: smooth01((u - 8) / 3) }; }   // 拡大率 → 3 つの見せ方の濃さ
function moveTo04(x, y, k) { let w = win04[2], p = zoomPath(w / view04.k, w / k, Math.hypot(x - view04.x, y - view04.y), 1.4); trip04 = { p, s: 0, x0: view04.x, y0: view04.y, x1: x, y1: y }; }

function draw() {
  let dt = frameSec(); place04(); if (autoOn) { clock04 += dt; if (!trip04 && clock04 > 1.6) { clock04 = 0; let r = Math.floor(frameCount / 7) % 12, u = view04.k / fitK04(); if (u < 1.3) { let c = spots04[r]; moveTo04(c[0], c[1], fitK04() * 3.4); kind04 = -1; } else if (u < 5) { let c = spots04[r]; moveTo04(c[0], c[1], fitK04() * 13); } else { moveTo04(MW04 / 2, MH04 / 2, fitK04()); kind04 = r % 5; } } }
  if (trip04) { let t = trip04; t.s = Math.min(t.p.len, t.s + dt * 1.5); let e = t.p.at(t.s), d = Math.hypot(t.x1 - t.x0, t.y1 - t.y0), u = d > 1e-9 ? e[0] / d : 1; view04 = { x: t.x0 + (t.x1 - t.x0) * u, y: t.y0 + (t.y1 - t.y0) * u, k: win04[2] / e[1] }; if (t.s >= t.p.len) { trip04 = null; clock04 = 0; } }
  yoruBg(); hudTitle('全体から細部へ', 'ホイール・Z・X 拡大　ドラッグ・矢印 動かす　1〜5 種類でしぼる（もう一度で全部）　クリック 詳しく　A 自動　R はじめから　S 画像を保存');
  let b = win04, st = stage04(view04), r = viewRect04(view04, b), c = drawingContext, n = 0; noStroke(); fill(10, 15, 30); rect(b[0], b[1], b[2], b[3], 8);
  clipBox(b[0], b[1], b[2], b[3], 8, () => {
    let g = [8, 4, 2, 1].find((q) => q * view04.k < 90) || 1; c.strokeStyle = 'rgba(150,170,210,0.10)'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= MW04; x += g) { let p = toScr(view04, b, x, 0), q = toScr(view04, b, x, MH04); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } for (let y = 0; y <= MH04; y += g) { let p = toScr(view04, b, 0, y), q = toScr(view04, b, MW04, y); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.stroke();
    if (st.pts > 0) { let rr = clampv(view04.k * 0.045, 1.1, 9), byK = COL04.map(() => []); eachIn04(r[0], r[1], r[2], r[3], (p, i) => { if (kind04 < 0 || p[2] === kind04) byK[p[2]].push(i); }); byK.forEach((a, k) => { c.fillStyle = css(COL04[k], 0.9 * st.pts); for (let i of a) { let p = toScr(view04, b, book04[i][0], book04[i][1]); c.fillRect(p[0] - rr * 0.7, p[1] - rr, rr * 1.4, rr * 2); } });
      if (st.names > 0.02) { textAlign(CENTER, BASELINE); textSize(13); noStroke(); fill(...HOSHI, 230 * st.names); let put = []; for (let a of byK) for (let i of a) { let p = toScr(view04, b, book04[i][0], book04[i][1]), ty = p[1] + rr + 15; if (put.length < 220 && put.every((q) => Math.abs(q[0] - p[0]) > 68 || Math.abs(q[1] - ty) > 26)) { put.push([p[0], ty]); text(book04[i][3], p[0], ty); } } textAlign(LEFT, BASELINE); } }
    if (st.agg > 0) for (let q of agg04) { let m = kind04 < 0 ? sumOf(q.c) : q.c[kind04]; if (!m) continue; let p = toScr(view04, b, q.x, q.y), R = Math.sqrt(m) * fitK04() * 0.26, a = -Math.PI / 2; q.c.forEach((v, k) => { if (!v || (kind04 >= 0 && kind04 !== k)) return; let e = a + (2 * Math.PI * v) / m; c.fillStyle = css(COL04[k], 0.85 * st.agg); c.beginPath(); c.moveTo(p[0], p[1]); c.arc(p[0], p[1], R, a, e); c.fill(); a = e; }); c.fillStyle = css([14, 20, 38], 0.85 * st.agg); c.beginPath(); c.arc(p[0], p[1], R * 0.6, 0, 7); c.fill(); if (R > 13) say(m, p[0], p[1] + 5, [...HOSHI, 255 * st.agg], 12, CENTER); }
    if (pick04 >= 0) { let p = toScr(view04, b, book04[pick04][0], book04[pick04][1]); noFill(); stroke(...HOSHI); strokeWeight(2); ellipse(p[0], p[1], 26, 26); }
  }); n = count04(r, kind04);
  // ---- 右：いまの見せ方・小さな全体図・詳しく
  let x = b[0] + b[2] + 20, w = width - x - 30, mh = (w - 24) * (MH04 / MW04); sheet(x, b[1], w, b[3], 'いま、どこを見ている？'); let m = [x + 12, b[1] + 38, w - 24, mh]; noStroke(); fill(10, 15, 30); rect(...m, 4); c.fillStyle = 'rgba(240,220,170,0.5)'; for (let i = 0; i < N04; i += 4) c.fillRect(m[0] + (book04[i][0] / MW04) * m[2], m[1] + (book04[i][1] / MH04) * m[3], 1, 1);
  clipBox(...m, 4, () => { noFill(); stroke(...ENJI); strokeWeight(3); rect(m[0] + (r[0] / MW04) * m[2], m[1] + (r[1] / MH04) * m[3], ((r[2] - r[0]) / MW04) * m[2], ((r[3] - r[1]) / MH04) * m[3]); }); let y = m[1] + mh + 30; say('拡大　' + fmtN(st.u, 1) + ' 倍', x + 16, y, INK, 15); say('見えている本　' + n + ' 冊', x + 16, y + 24, INK, 15);
  [['かたまりと数', st.agg], ['1 冊ずつ', st.pts * (1 - 0.6 * st.names)], ['題名も', st.names]].forEach(([s, v], i) => { say(s, x + 16, y + 56 + i * 24, v > 0.5 ? ENJI : DIMC, 14); hbar(x + 116, y + 46 + i * 24, w - 132, 10, v, BRASS); });
  KIND04.forEach((s, k) => { let yy = y + 144 + k * 22, on = kind04 < 0 || kind04 === k; noStroke(); fill(...mixCol(KAMI, mixCol(COL04[k], INK, 0.2), on ? 1 : 0.25)); rect(x + 16, yy - 11, 14, 14, 3); say((k + 1) + ' ' + s, x + 38, yy + 1, on ? INK : [170, 164, 150], 14); });
  let yy = y + 270; if (yy < b[1] + b[3] - 60) { stroke(...LINEC); strokeWeight(1); line(x + 16, yy - 12, x + w - 16, yy - 12); if (pick04 >= 0) { let q = book04[pick04]; say('『' + q[3] + '』', x + 14, yy + 14, INK, 18); say(KIND04[q[2]] + '　' + q[4] + ' ページ', x + 16, yy + 40, DIMC, 14); } else sayBox('本をクリックすると、詳しく。まず全体、しぼりこみ、それから細部。', x + 16, yy + 12, w - 32, DIMC, 13); }
  say('5000 冊はすべて合成。夜の点 1 つが 1 冊。重なる題名は省いています', 30, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function hand04() { autoOn = false; trip04 = null; }
function keep04(v) { v.x = clampv(v.x, 0, MW04); v.y = clampv(v.y, 0, MH04); return v; }
function mouseWheel(e) { if (!inBox(mouseX, mouseY, win04)) return false; hand04(); view04 = zoomAt(view04, win04, mouseX, mouseY, Math.exp(-clampv(e.delta, -100, 100) * 0.0022), fitK04() * 0.8, fitK04() * 26); return false; }
function mouseDragged() { if (inBox(mouseX, mouseY, win04)) { hand04(); view04 = keep04({ x: view04.x - (mouseX - pmouseX) / view04.k, y: view04.y - (mouseY - pmouseY) / view04.k, k: view04.k }); } return false; }
function mousePressed() { if (!inBox(mouseX, mouseY, win04)) return false; hand04(); let best = 14, b = win04; pick04 = -1; if (stage04(view04).pts > 0.3) { let p = toMap(view04, b, mouseX, mouseY), q = 14 / view04.k; eachIn04(p[0] - q, p[1] - q, p[0] + q, p[1] + q, (a, i) => { let d = Math.hypot(a[0] - p[0], a[1] - p[1]) * view04.k; if (d < best && (kind04 < 0 || kind04 === a[2])) { best = d; pick04 = i; } }); } return false; }
function keyPressed() {
  if (commonKey('overview-zoom', restart04)) return false; let mv = 60 / view04.k, b = win04, z = (f) => zoomAt(view04, b, b[0] + b[2] / 2, b[1] + b[3] / 2, f, fitK04() * 0.8, fitK04() * 26);
  if (key >= '1' && key <= '5') kind04 = kind04 === +key - 1 ? -1 : +key - 1; else if (key === LEFT_ARROW) view04.x -= mv; else if (key === RIGHT_ARROW) view04.x += mv; else if (key === UP_ARROW) view04.y -= mv; else if (key === DOWN_ARROW) view04.y += mv; else if (key === 'z' || key === 'Z') view04 = z(1.4); else if (key === 'x' || key === 'X') view04 = z(1 / 1.4); else return false;
  keep04(view04); hand04(); return false;
}

// やってみよう
// 1. 円の中の数は、寄っていくと、いつ 1 冊ずつの点に変わる？
// 2. 見えている冊数が 100 くらいになる拡大率は、何倍？
// 3. ★ stage04 の 1.5 と 8 を変えて、切り替わりを早くしよう。読みやすくなる？
// 4. 題名を全部いつも出したら、何が起きる？（names をいつも 1 に）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; if (!book04.length) make04(1); let b = [30, 84, 900, 670], ok = true, inv = true; seedRng(11); let v = { x: 50, y: 32, k: 9 };
  for (let i = 0; i < 200; i++) { let sx = rndRange(b[0], b[0] + b[2]), sy = rndRange(b[1], b[1] + b[3]), p = toMap(v, b, sx, sy), q = toScr(v, b, p[0], p[1]); if (!near(q[0], sx, 1e-6) || !near(q[1], sy, 1e-6)) inv = false; let u = zoomAt(v, b, sx, sy, rndRange(0.5, 2), 4, 200), a = toMap(u, b, sx, sy); if (!near(a[0], p[0], 1e-7) || !near(a[1], p[1], 1e-7)) ok = false; v = u; }
  check('画面 → 地図 → 画面 で、元にもどる', inv); check('どこで拡大しても、マウスの下の点は動かない（200 回つづけても）', ok); let same = true, tot = true;
  for (let i = 0; i < 120; i++) { let x = rndRange(-5, 100), y = rndRange(-5, 64), r = [x, y, x + rndRange(0.5, 60), y + rndRange(0.5, 40)], k = rndInt(6) - 1, n = book04.filter((p) => p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3] && (k < 0 || p[2] === k)).length; if (n !== count04(r, k)) same = false; if (sumOf(rangeN(5).map((q) => count04(r, q))) !== count04(r, -1)) tot = false; }
  check('索引で数えた冊数は、5000 冊を全部調べた答えと同じ', same); check('種類ごとの冊数を足すと、全部の冊数', tot); check('かたまりの数の合計は 5000、索引の合計も 5000', sumOf(agg04.map((g) => sumOf(g.c))) === N04 && sumOf(idx04.map((a) => a.length)) === N04);
  let f = fitK04(), s = [1, 3, 14].map((u) => stage04({ k: f * u })); check('遠くではかたまりだけ、近くでは点、もっと近くで題名', s[0].agg === 1 && s[0].pts === 0 && s[1].agg === 0 && s[1].pts === 1 && s[1].names === 0 && s[2].names === 1);
  reportSelfTest();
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
