// ============================================
// 12 よい例の選び方 ─ 先生は「花びん用」と「皿用」の粘土の境目を知っている。生徒ロボットに、例を見せて教えたい。でたらめに 30 個見せる？ それとも、よく選んだ 2 個？
// 生徒は「いちばん近い例と同じ」と考える（最近傍法）。だから境目をはさんで、鏡に映したような 2 個を見せると、2 個のまん中の線が、ぴったり境目になる。
// ただし、よい例は生徒の考え方で変わる。「花びん用の例にかなり近くないと、花びん用と思わない」用心深い生徒に、同じ 2 個を見せると、境目はずれる。
// 1 先生が選んだ 2 個　2 でたらめな例　V 生徒の考え方　K 先生は生徒を知っている？　N 別の粘土と境目　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const BALLS12 = 70, GRID12 = 30, SHOWN12 = 30;   // ★ 粘土の数、確かめるます目、でたらめに見せる数
const WAY12 = ['先生が選んだ 2 個', 'でたらめな例'], PUPIL12 = ['まん中に線を引く生徒', '用心深い生徒'], RATIO12 = [1, 0.5];
let way12 = 0, pupil12 = 0, knows12 = true, seed12 = 1, set12 = null, shown12 = [], clock12 = 0, turn12 = 0, best12 = null, rand12 = null, look12 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { way12 = 0; pupil12 = 0; knows12 = true; seed12 = 1; turn12 = 0; begin12(); }
function begin12() { set12 = makeSet12(seed12); best12 = teach12(set12, knows12 ? RATIO12[pupil12] : 1); rand12 = { n: 0, sum: new Array(SHOWN12 + 1).fill(0) }; deal12(); }
function deal12() { rngPush(seed12 * 41 + turn12); let p = shuffled12(BALLS12); rngPop(); shown12 = way12 === 0 ? best12.pick.slice() : p.slice(0, SHOWN12); clock12 = 0; look12 = null; }
function shuffled12(n) { let p = rangeN(n); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1), t = p[i]; p[i] = p[j]; p[j] = t; } return p; }

// ---- 粘土（大きさ x、かたさ y。0〜1）と、植えた境目の線
function makeSet12(seed) { rngPush(seed * 519 + 2); let a = (0.15 + 0.7 * rnd()) * Math.PI * (rnd() < 0.5 ? 1 : -1), nx = Math.cos(a), ny = Math.sin(a), c = 0.5 * nx + 0.5 * ny + 0.12 * (rnd() - 0.5), P = []; for (let i = 0; i < BALLS12; i++) { let q = [0.04 + 0.92 * rnd(), 0.04 + 0.92 * rnd()]; P.push({ x: q[0], y: q[1], good: q[0] * nx + q[1] * ny > c }); } rngPop(); return { nx, ny, c, P }; }
function truth12(s, x, y) { return x * s.nx + y * s.ny > s.c; }
// ---- 生徒：いちばん近い「花びん用」の例までの距離が、いちばん近い「皿用」までの ratio 倍より小さいときだけ「花びん用」
function guess12(P, shown, ratio, x, y) { let a = 1e9, b = 1e9; for (let i of shown) { let q = P[i], d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y); if (q.good) { if (d < a) a = d; } else if (d < b) b = d; } return a < ratio * ratio * b; }
function wrong12(s, shown, ratio) { let n = 0; for (let j = 0; j < GRID12; j++) for (let i = 0; i < GRID12; i++) { let x = (i + 0.5) / GRID12, y = (j + 0.5) / GRID12; if (guess12(s.P, shown, ratio, x, y) !== truth12(s, x, y)) n++; } return n / (GRID12 * GRID12); }   // まちがえる広さの割合
// ---- 先生：全部の組（花びん用 × 皿用）をためして、まちがいの広さがいちばん小さい 2 個を選ぶ
function teach12(s, ratio) {              // 粘土からます目までの距離を、先に 1 度だけ計算しておく
  let N = GRID12 * GRID12, C = rangeN(N).map((k) => [((k % GRID12) + 0.5) / GRID12, (Math.floor(k / GRID12) + 0.5) / GRID12]), T = Uint8Array.from(C, (c) => (truth12(s, c[0], c[1]) ? 1 : 0)), D = s.P.map((p) => Float64Array.from(C, (c) => (p.x - c[0]) * (p.x - c[0]) + (p.y - c[1]) * (p.y - c[1]))), b = { bad: 2, pick: null, tried: 0 }, r2 = ratio * ratio;
  for (let i = 0; i < s.P.length; i++) if (s.P[i].good) for (let j = 0; j < s.P.length; j++) if (!s.P[j].good) { let A = D[i], B = D[j], n = 0; for (let k = 0; k < N; k++) n += (A[k] < r2 * B[k] ? 1 : 0) ^ T[k]; b.tried++; if (n / N < b.bad - 1e-12) { b.bad = n / N; b.pick = [i, j]; } }
  return b;
}
function lesson12() { rngPush(7000 + rand12.n * 13 + seed12); let p = shuffled12(BALLS12); rngPop(); for (let k = 1; k <= SHOWN12; k++) if (k < 9 || k % 3 === 0) rand12.sum[k] += wrong12(set12, p.slice(0, k), RATIO12[pupil12]); rand12.n++; }
// ---- 1 列だけのとき（しきい値）：境目 θ、例は xs の中から
function mid12(xs, good, ratio) { let lo = -Infinity, hi = Infinity; xs.forEach((x, i) => { if (good[i]) hi = Math.min(hi, x); else lo = Math.max(lo, x); }); return lo === -Infinity ? -Infinity : hi === Infinity ? Infinity : hi - ((hi - lo) * ratio) / (1 + ratio); }   // 生徒が引く境目（大きいほうが花びん用）

function draw() {
  let dt = frameSec(); clock12 += dt; if (rand12.n < 30) lesson12(); let T = way12 === 0 ? 8 : SHOWN12 * 0.28 + 4; if (clock12 > T) { turn12++; if (autoOn) { way12 = turn12 % 2; let k = Math.floor(turn12 / 2) % 3; if (turn12 % 2 === 0) { seed12++; pupil12 = k === 0 ? 0 : 1; knows12 = k !== 1; begin12(); return; } } deal12(); }
  roomBg(); hudTitle('よい例の選び方', '1 先生が選んだ 2 個　2 でたらめな例　V 生徒の考え方　K 先生は生徒を知っている？　N 別の粘土と境目　A 自動　R はじめから　S 画像を保存'); drawChips(WAY12, way12, 30, 84); say('生徒：' + PUPIL12[pupil12] + '（V）　先生：' + (knows12 ? '生徒の考え方を知っている' : '「まん中に引く」と思いこんでいる') + '（K）', 320, 103, CLAYD, 14);
  let w = width - 60, h = height - 164, wl = w * 0.56; tray12(30, 122, wl, h); board12(30 + wl + 16, 122, w - wl - 16, h); say('生徒の学び方は、この教材で決めた模型（いちばん近い例をまねる）', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function count12() { return Math.min(shown12.length, way12 === 0 ? (clock12 < 0.8 ? 0 : clock12 < 1.8 ? 1 : 2) : 1 + Math.floor(clock12 / 0.28)); }
function tray12(x, y, w, h) {
  sheet(x, y, w, h); let s = Math.min(w - 150, h - 64), g = { x: x + 40, y: y + 22, w: s, h: s, x0: 0, x1: 1, y0: 0, y1: 1 }, n = count12(), now = shown12.slice(0, n), r = RATIO12[pupil12]; noStroke(); fill(...DESK); rect(g.x - 8, g.y - 8, s + 16, s + 16, 10); if (!look12 || look12.n !== n) look12 = { n, v: rangeN(3600).map((k) => (n < 1 ? 2 : guess12(set12.P, now, r, ((k % 60) + 0.5) / 60, 1 - (Math.floor(k / 60) + 0.5) / 60) ? 1 : 0)), bad: n ? wrong12(set12, now, r) : 0.5 }; heatMap('tray', [g.x, g.y, s, s], 60, 60, (i, j) => { let v = look12.v[j * 60 + i]; return v === 2 ? [240, 228, 204, 255] : v ? [244, 200, 172, 255] : [190, 206, 238, 255]; });
  let e = ends12(set12); if (e) { dashLine(gX(g, e[0][0]), gY(g, e[0][1]), gX(g, e[1][0]), gY(g, e[1][1]), INK, 3, [10, 7]); } for (let i = 0; i < BALLS12; i++) { let q = set12.P[i], on = now.includes(i), px = gX(g, q.x), py = gY(g, q.y), d = 11 + 13 * q.x; if (on) { noFill(); stroke(...INK); strokeWeight(3); ellipse(px, py, d + 13, d + 13); } drawingContext.save(); drawingContext.globalAlpha = on ? 1 : 0.42; blob(px, py, d, d * 0.92, q.good ? CLAY : COB); drawingContext.restore(); }
  if (n >= 2 && way12 === 0) { let a = set12.P[now[0]], b = set12.P[now[1]]; dashLine(gX(g, a.x), gY(g, a.y), gX(g, b.x), gY(g, b.y), CLAYD, 2, [3, 5]); } say('大きさ →', g.x + s, g.y + s + 26, DIMC, 13, RIGHT); push(); translate(g.x - 18, g.y + s / 2); rotate(-Math.PI / 2); say('かたさ →', 0, 0, DIMC, 13, CENTER); pop(); say('黒い点線 = 先生だけが知っている境目', g.x, g.y + s + 26, DIMC, 13); let bx = x + w - 48; clayMan(bx, g.y + s * 0.42, 118, NENDO[0], { l: 1.2 }); clayBot(bx, g.y + s * 0.98, 118, { l: 0.9, look: -1 }); say('先生', bx, g.y + s * 0.42 + 24, DIMC, 13, CENTER); say('生徒', bx, g.y + s * 0.98 + 22, DIMC, 13, CENTER); bubble(n < 1 ? 'これは…' : set12.P[now[n - 1]].good ? 'これは花びん用' : 'これは皿用', bx + 10, g.y + s * 0.42 - 122, INK, PAPER, 14, -0.8);
}
function ends12(s) { let L = []; for (let t of [0, 1]) { if (Math.abs(s.ny) > 1e-9) { let y = (s.c - t * s.nx) / s.ny; if (y >= 0 && y <= 1) L.push([t, y]); } if (Math.abs(s.nx) > 1e-9) { let x = (s.c - t * s.ny) / s.nx; if (x > 0 && x < 1) L.push([x, t]); } } return L.length >= 2 ? L : null; }   // 境目の線の両はし
function board12(x, y, w, h) {
  board(x, y, w, h, 'いくつ見せると、どれくらい分かる？'); let g = { x: x + 58, y: y + 70, w: w - 84, h: h * 0.33, x0: 0, x1: SHOWN12, y0: 0, y1: 0.5 }, ks = rangeN(SHOWN12 + 1).filter((k) => k > 0 && (k < 9 || k % 3 === 0)), ys = ks.map((k) => rand12.sum[k] / Math.max(1, rand12.n)), n = count12(), real = wrong12(set12, best12.pick, RATIO12[pupil12]); plotAxes(g, '見せた例の数 →', 'まちがえる広さの割合', [0, 2, 10, 20, 30], [0, 0.1, 0.2, 0.3, 0.4, 0.5]); drawCurve(g, ys, CHB, 3.5, ks); noStroke(); fill(...CHY); starAt(gX(g, 2), gY(g, real), 12); if (n && look12) { noStroke(); fill(...CHG); ellipse(gX(g, n), gY(g, Math.min(0.5, look12.bad)), 13, 13); } legend(g.x + g.w * 0.45, g.y + 18, [[CHB, 'でたらめ（' + rand12.n + ' 回の平均）'], [CHY, '先生が選んだ 2 個'], [CHG, 'いまの生徒']]);
  let need = ks.find((k, i) => ys[i] <= real + 1e-9), Y = g.y + g.h + 62; say('選んだ 2 個のまちがい ' + fmtN(real * 100, 1) + ' %', x + 22, Y, CHY, 15); sayBox((knows12 || !pupil12 ? '' : '先生は、生徒の考え方を取り違えている。') + (need ? 'でたらめだと、平均でここまで来るのに ' + need + ' 個くらい。' : 'でたらめだと、' + SHOWN12 + ' 個見せても、ここまで来ない。') + '先生は ' + best12.tried + ' 組を全部ためした。', x + 22, Y + 24, w - 44, CHALK, 14);
  let q = { x: x + 34, w: w - 68, x0: 0, x1: 1 }, y3 = Y + 118, th = 0.5, r = RATIO12[pupil12], xs = rangeN(10).map((i) => 0.05 + i * 0.1), rt = knows12 ? r : 1, pair = line12(xs, th, rt), m = mid12([xs[pair[0]], xs[pair[1]]], [false, true], r); say('1 列だけなら：境目は、2 個の間のどこ？', x + 22, y3, CHALK, 14); stroke(...CHALKD); strokeWeight(2); line(q.x, y3 + 48, q.x + q.w, y3 + 48); dashLine(gX(q, th), y3 + 18, gX(q, th), y3 + 74, CHY, 2.5); stroke(...CHG); strokeWeight(3); line(gX(q, m), y3 + 26, gX(q, m), y3 + 70);
  xs.forEach((v, i) => { let on = pair.includes(i); if (on) { noFill(); stroke(...CHALK); strokeWeight(2.5); ellipse(gX(q, v), y3 + 48, 32, 32); } blob(gX(q, v), y3 + 48, 12 + v * 12, 12 + v * 12, v > th ? [236, 146, 110] : [120, 156, 232]); }); say('黄 = 本当の境目　緑 = 生徒が引く境目　輪 = 見せた 2 個', x + 22, y3 + 100, CHALKD, 13);
}
function line12(xs, th, ratio) { let b = 1e9, p = [0, 0]; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (xs[i] < th && xs[j] > th) { let e = Math.abs(mid12([xs[i], xs[j]], [false, true], ratio) - th) + 1e-6 * (xs[j] - xs[i]); if (e < b - 1e-12) { b = e; p = [i, j]; } } return p; }   // 1 列の、いちばんよい 2 個（全部の組をためす。同じなら、近い 2 個）
function mousePressed() { let c = chipHit(); if (c >= 0) { way12 = c; autoOn = false; deal12(); } return false; }
function keyPressed() {
  if (commonKey('machine-teaching', restart12)) return false; if (key === '1' || key === '2') { way12 = +key - 1; autoOn = false; deal12(); return false; } if (key === 'v' || key === 'V') pupil12 = 1 - pupil12; else if (key === 'k' || key === 'K') knows12 = !knows12; else if (key === 'n' || key === 'N') seed12++; else return false; autoOn = false; begin12(); return false;
}

// やってみよう
// 1. 先生が選ぶ 2 個は、どんな場所にある？ 境目から近い？ 遠い？
// 2. V で用心深い生徒に、K で先生に「知らない」ままにさせる。境目はどちらへずれる？
// 3. 線ではなく曲がった境目だったら、いくつ例がいる？
// 4. 人に教えるとき、「典型的な例」と「境目ぎりぎりの例」、どちらから見せる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let xs = rangeN(10).map((i) => 0.05 + i * 0.1), ths = rangeN(9).map((i) => 0.1 + i * 0.1); check('1 列なら、全部の組から選んだ 2 個は境目の両どなりで、境目がぴったり', ths.every((t) => { let p = line12(xs, t, 1); return p[1] === p[0] + 1 && near(mid12([xs[p[0]], xs[p[1]]], [false, true], 1), t, 1e-9); })); check('はしの境目（全部が同じ種類）なら、例は 1 個でたりる', mid12([0.5], [true], 1) === -Infinity && mid12([0.5], [false], 1) === Infinity);
  check('用心深い生徒に同じ 2 個を見せると、境目は 2 個のはば ÷ 6 だけ、花びん用の側へずれる', near(mid12([0.4, 0.7], [false, true], 0.5) - mid12([0.4, 0.7], [false, true], 1), 0.3 / 6, 1e-9)); seedRng(12); let n = 20, s = 0; for (let k = 0; k < 6000; k++) { let L = 0, H = 1; for (let i = 0; i < n; i++) { let u = rnd(); if (u < 0.5) L = Math.max(L, u); else H = Math.min(H, u); } s += Math.abs((L + H) / 2 - 0.5); } check('でたらめな n 個だと、ずれの平均は 1 ÷ 2n くらい（n = 20）', near((s / 6000) * 2 * n, 1, 0.12));
  let S = [1, 2, 3].map(makeSet12), B = S.map((q) => teach12(q, 1)); check('2 個のまん中の線は、生徒の境目と同じ（最近傍法 = 垂直二等分線）', S.every((q, k) => { let [a, b] = B[k].pick.map((i) => q.P[i]); return rangeN(200).every((i) => { let x = ((i * 0.37) % 1), y = (i * 0.618) % 1, d = (x - (a.x + b.x) / 2) * (a.x - b.x) + (y - (a.y + b.y) / 2) * (a.y - b.y); return Math.abs(d) < 1e-9 || guess12(q.P, B[k].pick, 1, x, y) === d > 0; }); }));
  check('鏡に映した 2 個なら、まちがいは 0', S.every((q) => { let t = 0.2, a = { x: 0.5 + 0 * q.nx, y: 0.5 }, d = a.x * q.nx + a.y * q.ny - q.c, m = { x: a.x - d * q.nx, y: a.y - d * q.ny }, P = [{ x: m.x + t * q.nx, y: m.y + t * q.ny, good: true }, { x: m.x - t * q.nx, y: m.y - t * q.ny, good: false }]; return wrong12({ ...q, P }, [0, 1], 1) < 1e-9; })); let R = S.map((q, k) => { seedRng(k + 5); let e = 0; for (let i = 0; i < 25; i++) e += wrong12(q, shuffled12(BALLS12).slice(0, 10), 1); return e / 25; }); check('よく選んだ 2 個は、でたらめな 10 個の平均よりよい', R.every((v, k) => B[k].bad < v)); let w = teach12(S[0], 0.5); check('用心深い生徒には、その生徒に合わせて選んだ 2 個のほうがよい', w.bad < wrong12(S[0], B[0].pick, 0.5) - 0.01); reportSelfTest();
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
function roomBg() {                      // 教室：クリーム色の壁に、窓からの光
  background(...CREAM); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.7, height); g.addColorStop(0, 'rgba(255,252,240,0.9)'); g.addColorStop(1, 'rgba(228,206,170,0.55)'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと、操作の説明
  noStroke(); fill(...CLAY); ellipse(37, 33, 19, 17); fill(...COB); ellipse(43, 28, 9, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 58, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 白い画用紙（ttl = 見出し）
  noStroke(); fill(90, 66, 40, 34); rect(x + 3, y + 4, w, h, 10); fill(...PAPER); rect(x, y, w, h, 10); if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function board(x, y, w, h, ttl) {        // 黒板（木のわくつき）。上の文字はチョークの色で
  noStroke(); fill(90, 66, 40, 40); rect(x + 3, y + 4, w, h, 8); fill(...WOOD); rect(x, y, w, h, 8); fill(...BOARD); rect(x + 7, y + 7, w - 14, h - 14, 4);
  let c = drawingContext; c.save(); c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5; i++) { let q = y + 34 + ((h - 64) * i) / 4; c.moveTo(x + 30, q); c.lineTo(x + w - 36, q - 9); } c.stroke(); c.restore(); if (ttl) say(ttl, x + 20, y + 31, CHALK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) {   // 折り返す文字（行のはじめに 。や 、を置かない）
  let L = [''], z = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(z); textAlign(LEFT, BASELINE);
  for (let c of s) { let k = L.length - 1; if (c === '\n') L.push(''); else if (L[k] && textWidth(L[k] + c) > w && !'、。）」！？'.includes(c)) L.push(c); else L[k] += c; }
  L.forEach((t, i) => text(t, x, y + z * (0.9 + i * 1.5)));
}
function hbar(x, y, w, h, frac, col, back) { noStroke(); fill(...(back || LINEC)); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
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
// ---- 黒板のグラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  noStroke(); fill(255, 255, 255, 14); rect(g.x, g.y, g.w, g.h, 3); stroke(...CHALKD, 60); strokeWeight(1); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v)); stroke(...CHALKD); strokeWeight(1.5); line(g.x, g.y, g.x, g.y + g.h); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  noStroke(); fill(...CHALKD); textSize(12); textAlign(CENTER, TOP); for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 5); textAlign(RIGHT, CENTER); for (let v of yt) text(+v.toPrecision(4), g.x - 6, gY(g, v));
  say(xl, g.x + g.w, g.y + g.h + 33, CHALK, 13, RIGHT); say(yl, g.x, g.y - 9, CHALK, 13);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }   // 点が 2 つ以上あるときだけ折れ線を描く
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = []; for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items, ink) { textAlign(LEFT, CENTER); for (let [c, s] of items) { stroke(...c); strokeWeight(4); line(x, y, x + 18, y); noStroke(); fill(...(ink || CHALK)); textSize(13); text(s, x + 26, y); y += 20; } textAlign(LEFT, BASELINE); }   // items = [[色, 名前], …]
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { textSize(14); let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BOARD); else fill(...PAPER); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし。dark = 黒板の上
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? CHALKD : DIMC, 13); say(shown, x + w, y - 13, dark ? CHALK : INK, 14, RIGHT);
  stroke(...(dark ? BOARDL : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...(dark ? CHB : COB)); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CLAY : dark ? CHB : COB)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 粘土の絵：人とロボット（前から・上から）、ふきだし、机
const NENDO = [[204, 108, 70], [214, 150, 84], [150, 120, 96], [176, 126, 138], [130, 142, 104], [190, 170, 130]];   // 粘土の色（色に意味はない）
function blob(x, y, w, h, col, r) {       // 粘土のかたまり：影の側と、光の当たる側
  let c = drawingContext, g = c.createRadialGradient(x - w * 0.18, y - h * 0.24, Math.max(1, w * 0.05), x, y, Math.max(w, h) * 0.72), d = mixCol(col, [40, 24, 24], 0.28), l = mixCol(col, [255, 250, 235], 0.34); g.addColorStop(0, css(l)); g.addColorStop(0.55, css(col)); g.addColorStop(1, css(d)); c.save(); c.fillStyle = g; c.beginPath(); if (r === undefined) c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); else c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.restore();
}
function limb(pts, sw, col) { let c = drawingContext; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (let [q, k] of [[1, mixCol(col, [40, 24, 24], 0.25)], [0.62, mixCol(col, [255, 250, 235], 0.1)]]) { c.strokeStyle = css(k); c.lineWidth = sw * q; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.restore(); }   // 粘土のひも（うでなど）
function softShade(x, y, w, h) { noStroke(); fill(70, 44, 24, 26); ellipse(x, y, w * 1.15, h * 1.2); fill(70, 44, 24, 30); ellipse(x, y, w * 0.8, h * 0.8); }
function clayBot(x, y, s, o) {            // ロボット（前から）。(x, y) = 足もと、s = 高さ。o = { l, r（うで：0 = 下、1 = 横、2 = 上）, look（目の向き −1〜1）, lit, tilt }
  o = o || {}; let u = s / 100, L = o.l === undefined ? 0.35 : o.l, Q = o.r === undefined ? 0.35 : o.r, k = o.look || 0; softShade(x, y, 62 * u, 13 * u); push(); translate(x, y); rotate(o.tilt || 0);
  let arm = (d, v) => { let a = Math.PI / 2 - v * Math.PI / 2, ex = d * (22 + 14 * Math.cos(a)) * u, ey = (-48 + 14 * Math.sin(a)) * u; limb([[d * 20 * u, -48 * u], [ex, ey], [ex + d * 13 * Math.cos(a - 0.25) * u, ey + 13 * Math.sin(a - 0.25) * u]], 9 * u, COB); return [x + ex + d * 13 * Math.cos(a - 0.25) * u, y + ey + 13 * Math.sin(a - 0.25) * u]; };
  blob(0, -7 * u, 40 * u, 14 * u, [70, 66, 70], 7 * u); let hl = arm(-1, L), hr = arm(1, Q); blob(0, -34 * u, 44 * u, 46 * u, COB, 15 * u); blob(0, -73 * u, 50 * u, 32 * u, mixCol(COB, [255, 255, 255], 0.12), 13 * u); limb([[0, -88 * u], [0, -96 * u]], 3.5 * u, COB); blob(0, -98 * u, 8 * u, 8 * u, CLAY);
  noStroke(); fill(28, 34, 52); rect(-19 * u, -82 * u, 38 * u, 18 * u, 8 * u); fill(...mixCol([110, 130, 150], [255, 236, 160], o.lit === undefined ? 1 : o.lit)); ellipse((-8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); ellipse((8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); fill(...CREAM, 190); ellipse(0, -36 * u, 13 * u, 13 * u); pop(); return { hl, hr };   // 手の先の場所
}
function clayMan(x, y, s, col, o) {       // 粘土の人（前から。顔は描かない）。o は clayBot と同じ
  o = o || {}; col = col || NENDO[0]; let u = s / 100, h = {}; softShade(x, y, 52 * u, 12 * u); for (let [d, v, n] of [[-1, o.l === undefined ? 0.3 : o.l, 'hl'], [1, o.r === undefined ? 0.3 : o.r, 'hr']]) { let a = Math.PI / 2 - (v * Math.PI) / 2, ex = x + d * (15 + 15 * Math.cos(a)) * u, ey = y + (-54 + 15 * Math.sin(a)) * u, fx = ex + d * 12 * Math.cos(a - 0.2) * u, fy = ey + 12 * Math.sin(a - 0.2) * u; limb([[x + d * 13 * u, y - 54 * u], [ex, ey], [fx, fy]], 9 * u, mixCol(col, [40, 24, 24], 0.08)); h[n] = [fx, fy]; }
  noStroke(); blob(x, y - 32 * u, 38 * u, 62 * u, col, 18 * u); blob(x, y - 78 * u, 33 * u, 34 * u, mixCol(col, [255, 240, 220], 0.45)); return h;
}
function botTop(x, y, th, s, lit) {       // ロボット（上から）。s = 直径、三角の灯りが前
  noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s * 1.06, s); push(); translate(x, y); rotate(th); fill(60, 58, 64); rect(-s * 0.26, -s * 0.55, s * 0.52, s * 1.1, s * 0.1); pop(); blob(x, y, s, s, COB); push(); translate(x, y); rotate(th); noStroke(); fill(28, 34, 52); rect(s * 0.1, -s * 0.28, s * 0.22, s * 0.56, s * 0.1); fill(...mixCol([110, 130, 150], [255, 236, 160], lit === undefined ? 1 : lit)); ellipse(s * 0.21, -s * 0.13, s * 0.12, s * 0.12); ellipse(s * 0.21, s * 0.13, s * 0.12, s * 0.12); pop();
}
function manTop(x, y, th, s, col) { col = col || NENDO[0]; noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s, s); push(); translate(x, y); rotate(th); blob(0, 0, s * 0.56, s, col); blob(0, 0, s * 0.5, s * 0.5, mixCol(col, [255, 240, 220], 0.45)); noStroke(); fill(...mixCol(col, [40, 24, 24], 0.2)); triangle(s * 0.4, 0, s * 0.27, -s * 0.1, s * 0.27, s * 0.1); pop(); }   // 人（上から）
function bubble(s, x, y, col, bgc, sz, side) {   // ふきだし。(x, y) = 先。side = 1 なら右へ、−1 なら左へよせる
  sz = sz || 15; textSize(sz); let w = textWidth(s) + 24, h = sz + 18, bx = x - w / 2 + (side || 0) * (w / 2 - 18); noStroke(); fill(90, 66, 40, 30); rect(bx + 2, y - h - 7, w, h, 13); fill(...(bgc && bgc !== PAPER ? bgc : [255, 243, 212])); rect(bx, y - h - 9, w, h, 13); triangle(x - 6, y - 10, x + 6, y - 10, x, y); say(s, bx + 12, y - 9 - h / 2 + sz * 0.36, col || INK, sz);
}
function deskTop(x, y, w, h) { noStroke(); fill(90, 66, 40, 40); rect(x + 4, y + 6, w, h, 12); fill(...DESKD); rect(x, y, w, h, 12); fill(...DESK); rect(x, y, w, h - 7, 12); let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h - 7, 12); c.clip(); c.strokeStyle = 'rgba(150,110,66,0.17)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < h / 26; i++) { let q = y + 14 + i * 26; c.moveTo(x, q); c.bezierCurveTo(x + w * 0.3, q + 9, x + w * 0.6, q - 9, x + w, q + 4); } c.stroke(); c.restore(); }   // 木の机（上から）
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 地図の色ぬり：小さな画像に計算して、なめらかに引きのばす
let heatImgs = {};
function heatMap(id, b, nx, ny, colAt) {  // 窓 b を nx × ny に分け、colAt(i, j) = [赤, 緑, 青, こさ 0〜255] でぬる
  let im = heatImgs[id]; if (!im || im.width !== nx || im.height !== ny) im = heatImgs[id] = createImage(nx, ny); im.loadPixels(); let p = im.pixels;
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q += 4) { let c = colAt(i, j); p[q] = c[0]; p[q + 1] = c[1]; p[q + 2] = c[2]; p[q + 3] = c[3]; } im.updatePixels(); image(im, b[0], b[1], b[2], b[3]);
}
// ---- 望みの輪：望み = 2 つの重みの向き（長さは 1 に決める）。輪の上の RINGN 個の向きに、確からしさを置く
const RINGN = 120;
const RDIR = Array.from({ length: RINGN }, (_, i) => [Math.cos((2 * Math.PI * i) / RINGN), Math.sin((2 * Math.PI * i) / RINGN)]);   // 向き i の重み（横、たて）
function sigm(z) { return 1 / (1 + Math.exp(-clampv(z, -500, 500))); }   // ロジスティック関数
function flatRing() { return new Array(RINGN).fill(1 / RINGN); }           // 何も知らないとき
function bayes(p, like) { let q = p.map((v, i) => v * like[i]), s = sumOf(q); return s > 1e-300 ? q.map((v) => v / s) : p.slice(); }   // ベイズの式：かけて、合計を 1 に
function bitsOf(p) { let h = 0; for (let v of p) if (v > 0) h -= v * Math.log2(v); return h; }   // あいまいさ（エントロピー、ビット）
function ringMean(p) { let x = 0, y = 0; for (let i = 0; i < p.length; i++) { x += p[i] * RDIR[i][0]; y += p[i] * RDIR[i][1]; } return [x, y]; }   // 望みの平均（長さ ≤ 1。長いほど、はっきり）
function ringWay(p) { let m = ringMean(p); return Math.atan2(m[1], m[0]); }
function turnGap(a, b) { return Math.abs(angDiff(a, b)); }
function drawRing(cx, cy, r, p, col, truth, dark) {   // 輪の外へのびる棒 = 確からしさ。旗 = 植えた望み。矢印 = 見積もり
  let top = Math.max(...p), m = ringMean(p), c = drawingContext; noFill(); stroke(...(dark ? CHALKD : ASH)); strokeWeight(1.2); ellipse(cx, cy, 2 * r, 2 * r); c.save(); c.strokeStyle = css(col, 0.95); c.lineWidth = Math.max(1.5, (2 * Math.PI * r) / RINGN * 0.8); c.beginPath(); for (let i = 0; i < p.length; i++) { let h = r * 0.55 * Math.min(1, p[i] / Math.max(top, 0.02)), [a, b] = RDIR[i]; c.moveTo(cx + a * r, cy - b * r); c.lineTo(cx + a * (r + h), cy - b * (r + h)); } c.stroke(); c.restore();
  if (truth !== undefined && truth !== null) { let x = cx + Math.cos(truth) * r * 0.86, y = cy - Math.sin(truth) * r * 0.86; noStroke(); fill(...(dark ? CHY : MUSTD)); starAt(x, y, Math.max(6, r * 0.13)); } if (Math.hypot(...m) > 0.02) arrowTo(cx, cy, cx + m[0] * r * 0.74, cy - m[1] * r * 0.74, col, Math.max(2, r * 0.035), Math.max(8, r * 0.13));
}
function starAt(x, y, r) { beginShape(); for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; vertex(x + q * Math.cos(a), y + q * Math.sin(a)); } endShape(CLOSE); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? CLAYD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
