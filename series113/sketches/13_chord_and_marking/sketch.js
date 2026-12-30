// ============================================
// 13 印を描くメニュー ─ 8 方向のメニュー。はじめは、押して少し待つと出るメニューを見ながら、方向へ動かす。おぼえたら、待たずに同じ向きへ一息に描く。
// 初心者のときの動きが、そのまま熟練者の動きの練習になる。段を重ねると、選べる数は 8 の「段の数」乗にふえる。
// 1 段の誤りを e とすると、d 段では 1 − (1 − e)^d（どの段の誤りも、たがいに関係ないとき）。一筆で同じ向きが続くと、角がないので、3 段では見分けられない組が出る。
// 1 見ながら　2 一息に　← → 手のぶれ　↑ ↓ 段の数　M 方向の数　Z 一筆／1 段ごとに離す　板をなぞる　N 次　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const LEV13 = [['線', '丸', '四角', '三角', '花', '星', '波', '文字', '点', '矢', '雲', '山'], ['赤', '橙', '黄', '緑', '青', '紫', '白', '黒', '桃', '茶', '銀', '金'], ['小', '中', '大', '細', '太', '影', '光', '点線', '薄', '濃', '二重', '波線']];
const WAIT13 = 0.35, READ13 = 0.45, SEG13 = 0.16;   // ★ メニューが出るまで・1 段を読んで動かす・見ないで 1 段を描く 時間（秒）。この教材で決めた数
const LEARN13 = 12;                      // ★ 見ないで描けるようになる早さ（この回数で 63 %）。この教材で決めた模型
let expert13 = false, sd13 = 9, deep13 = 2, dirs13 = 8, lift13 = false, code13 = [], ph13 = 0, n13 = 0, path13 = null, drag13 = false, own13 = null, still13 = 0, got13 = null, log13 = [], view13 = null, ownCode13 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { expert13 = false; sd13 = 9; deep13 = 2; dirs13 = 8; lift13 = false; n13 = 0; log13 = []; own13 = null; ownCode13 = []; next13(); }
// ---- 向き → 番号。0 = 上、右まわり。境目ちょうどは、右まわりの先の番号に入れる（どの角度も、ちょうど 1 つに入る）
function dirOf13(dx, dy, n) { let a = Math.atan2(dx, -dy) / (2 * Math.PI); return ((Math.floor(a * n + 0.5 + 1e-9) % n) + n) % n; }
function vec13(k, n) { let a = (k / n) * 2 * Math.PI; return [Math.sin(a), -Math.cos(a)]; }
function mark13(code, n, sd) { let p = [[0, 0]], a = []; for (let k of code) { let g = (k / n) * 2 * Math.PI + (sd * Math.PI * randn()) / 180, q = p[p.length - 1], L = 1 + 0.12 * randn() * (sd > 0 ? 1 : 0); a.push(g); p.push([q[0] + L * Math.sin(g), q[1] - L * Math.cos(g)]); } return p; }   // 段ごとに、ぶれた向きへ 1 本ずつ
function cut13(p, d) {                   // 一筆の線を d 本のまっすぐな部分に分ける（「同じ速さで進む直線」からのずれが最小の切れ目を、全部ためす）→ それぞれの向き
  let q = resampleN(p, 40), n = 40, cost = (a, b) => { let s = 0; for (let i = a + 1; i < b; i++) { let u = (i - a) / (b - a); s += (q[i][0] - q[a][0] - (q[b][0] - q[a][0]) * u) ** 2 + (q[i][1] - q[a][1] - (q[b][1] - q[a][1]) * u) ** 2; } return s; };
  let best = 1e18, at = []; if (d === 1) at = [0, n - 1]; else if (d === 2) for (let i = 6; i < n - 6; i++) { let c = cost(0, i) + cost(i, n - 1); if (c < best - 1e-9) { best = c; at = [0, i, n - 1]; } } if (d === 3) for (let i = 5; i < n - 10; i++) { let a = cost(0, i); for (let j = i + 5; j < n - 5; j++) { let c = a + cost(i, j) + cost(j, n - 1); if (c < best - 1e-9) { best = c; at = [0, i, j, n - 1]; } } } return at.slice(1).map((b, i) => [q[b][0] - q[at[i]][0], q[b][1] - q[at[i]][1]]);
}
function read13(p, d, n) { return cut13(p, d).map((v) => dirOf13(v[0], v[1], n)); }
function err13(sd, n) { let z = 180 / n / Math.max(1e-6, sd), t = 1 / (1 + 0.2316419 * z), q = 0.3989422804 * Math.exp((-z * z) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return Math.min(1 - 1 / n, 2 * q); }   // 向きのぶれが正規分布のとき、1 段で外れる割合
function shapes13(n, d) { let seen = new Set(), tot = Math.pow(n, d); for (let i = 0; i < tot; i++) { let c = [], v = i; for (let k = 0; k < d; k++) { c.push(v % n); v = Math.floor(v / n); } seen.add(c.filter((q, k) => !k || q !== c[k - 1]).join()); } return seen.size; }   // 一筆で描いたときの、ちがう形の数（長さは見ない）
function next13() { rngPush(13000 + n13 * 7 + deep13); code13 = []; for (let i = 0; i < deep13; i++) code13.push(rndInt(dirs13)); path13 = mark13(code13, dirs13, sd13); rngPop(); ph13 = 0; got13 = null; }
function pace13(ex, d) { return ex ? d * SEG13 : WAIT13 + d * READ13; }
function mean13(n, d) { let p = 1 - Math.exp(-n / LEARN13); return p * pace13(true, d) + (1 - p) * pace13(false, d); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; ph13 += dt; let T = pace13(expert13, deep13) * 1.6;   // 見やすいように 1.6 倍ゆっくり
  if (autoOn || !own13) { if (ph13 > T + 0.2 && !got13) { got13 = lift13 ? path13.slice(1).map((q, i) => dirOf13(q[0] - path13[i][0], q[1] - path13[i][1], dirs13)) : read13(path13, deep13, dirs13); log13.push(got13.join() === code13.join()); if (log13.length > 40) log13.shift(); } if (autoOn && ph13 > T + 2) { n13++; expert13 = n13 % 4 >= 2; next13(); } }
  let x = 40, y = 90, w = width * 0.6, h = height - 138, u = Math.min(w * 0.2, h * 0.2), C0 = [x + w * 0.44, y + h * 0.5]; view13 = { u, C0, x, y, w, h }; let mine = !autoOn && own13, pts, lev = 0;
  if (mine) pts = own13.p; else { let s = expert13 ? clampv(ph13 / T, 0, 1) * deep13 : clampv((ph13 / 1.6 - WAIT13) / (deep13 * READ13), 0, 1) * deep13; lev = Math.min(deep13 - 1, Math.floor(s)); let f = s >= deep13 ? 1 : smooth01(expert13 ? s - lev : ((s - lev) - 0.45) / 0.55); pts = path13.slice(0, lev + 1).concat([[path13[lev][0] + (path13[lev + 1][0] - path13[lev][0]) * f, path13[lev][1] + (path13[lev + 1][1] - path13[lev][1]) * f]]); }
  let xs = mine ? [0] : path13.map((q) => q[0]), ys = mine ? [0] : path13.map((q) => q[1]), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2, P = (q) => [C0[0] + (q[0] - cx) * u, C0[1] + (q[1] - cy) * u];
  milkBg(); hudTitle('印を描くメニュー', '1 見ながら　2 一息に　← → 手のぶれ　↑ ↓ 段の数　M 方向の数　Z 一筆／1 段ごとに離す　板をなぞる　N 次　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    let show = mine ? drag13 && still13 > WAIT13 : !expert13 && ph13 / 1.6 > WAIT13 && ph13 < T + 1.4, base = mine ? own13.base || [0, 0] : path13[lev], L = mine ? Math.min(deep13 - 1, own13.lev || 0) : lev;
    if (show) { let o = P(base), c = drawingContext; for (let k = 0; k < dirs13; k++) { let v = vec13(k, dirs13), a0 = ((k - 0.5) / dirs13) * 2 * Math.PI - Math.PI / 2, a1 = ((k + 0.5) / dirs13) * 2 * Math.PI - Math.PI / 2, on = mine ? own13.now === k : k === code13[lev]; c.beginPath(); c.moveTo(o[0], o[1]); c.arc(o[0], o[1], u * 1.28, a0, a1); c.closePath(); c.fillStyle = on ? css(LEMON, 0.5) : 'rgba(206,228,224,0.2)'; c.fill(); c.strokeStyle = 'rgba(230,246,242,0.5)'; c.lineWidth = 1.5; c.stroke(); glassKey(o[0] + v[0] * u * 1.0 - 21, o[1] + v[1] * u * 1.0 - 15, 42, 30, on ? 1 : 0, 9); say(LEV13[L][k], o[0] + v[0] * u * 1.0, o[1] + v[1] * u * 1.0 + 5, INK, LEV13[L][k].length > 1 ? 13 : 16, CENTER); } }
    strokeJoin(ROUND); if (pts.length > 1) { let q = pts.map(P); if (lift13 && !mine) { for (let i = 1; i < q.length; i++) { stroke(...LEMON); strokeWeight(8); let a = q[i - 1], b = q[i]; line(a[0] + (b[0] - a[0]) * 0.1, a[1] + (b[1] - a[1]) * 0.1, a[0] + (b[0] - a[0]) * 0.9, a[1] + (b[1] - a[1]) * 0.9); } } else { stroke(...LEMON, 60); strokeWeight(20); polyline(q); stroke(...LEMON); strokeWeight(7); polyline(q); } noStroke(); fill(...COPPER); ellipse(q[0][0], q[0][1], 16, 16); let e = q[q.length - 1]; if (mine ? drag13 : ph13 < T + 0.3) fingerAt(e[0], e[1], true, 1.2); }
    say(mine ? '自分の印' : (expert13 ? '一息に（メニューは出ない）' : 'メニューを見ながら'), x + 24, y + 38, LEMON, 19); if (!mine) say('したいこと：' + code13.map((k, i) => LEV13[i][k]).join('・'), x + 24, y + 66, PALE, 15); if (got13) { let ok = mine || got13.join() === code13.join(); say('答え：' + got13.map((k, i) => LEV13[i][k]).join('・'), x + 24, y + 94, ok ? LEMON : [250, 150, 100], 17); } say(mine ? (lift13 ? '1 段ずつ、離しながら ' + deep13 + ' 回' : '一筆で ' + deep13 + ' 段。止まるとメニューが出る') : '1.6 倍ゆっくり見せています', x + 24, y + h - 20, PALE, 13);
    // ---- 印の一覧（右はし）
    let gx = x + w - 92; say('印の形（例）', gx + 34, y + 34, PALE, 13, CENTER); for (let i = 0; i < 7; i++) { let c = [(i * 3 + 1) % dirs13, (i * 5 + 2) % dirs13, (i * 2 + 4) % dirs13].slice(0, deep13), q = [[0, 0]]; for (let k of c) { let v = vec13(k, dirs13), z = q[q.length - 1]; q.push([z[0] + v[0], z[1] + v[1]]); } let mx = (Math.max(...q.map((v) => v[0])) + Math.min(...q.map((v) => v[0]))) / 2, my = (Math.max(...q.map((v) => v[1])) + Math.min(...q.map((v) => v[1]))) / 2, oy = y + 72 + i * Math.min(80, (h - 90) / 7), sc = 38 / deep13; stroke(244, 160, 108); strokeWeight(3); polyline(q.map((v) => [gx + 34 + (v[0] - mx) * sc, oy + (v[1] - my) * sc])); noStroke(); fill(244, 160, 108); ellipse(gx + 34 + (q[0][0] - mx) * sc, oy + (q[0][1] - my) * sc, 7, 7); say(c.map((k, j) => LEV13[j][k]).join(''), gx + 34, oy + 38, PALE, 12, CENTER); }
  });
  let rx = x + w + 46, rw = width - rx - 40, e = err13(sd13, dirs13), tot = Math.pow(dirs13, deep13); say(dirs13 + ' 方向 × ' + deep13 + ' 段 = ' + tot + ' 通り', rx, 114, COPPER, 20); let sn = deep13 < 3 || dirs13 < 9 ? shapes13(dirs13, deep13) : (dirs13 * (Math.pow(dirs13 - 1, deep13) - 1)) / (dirs13 - 2); say(lift13 ? '1 段ごとに離すので、全部を区別できる' : '一筆で描くと、ちがう形は ' + sn + ' 通り' + (sn < tot ? '（同じ向きが続く組が重なる）' : ''), rx, 140, DIMC, 13); say('（5 本の指で押す「和音キー」なら 2⁵ − 1 = 31 通り）', rx, 160, DIMC, 13);
  say('手のぶれ ' + sd13 + '°　→　1 段の誤り ' + fmtN(e * 100, 1) + ' %', rx, 196, INK, 14.5); say(deep13 + ' 段の誤り 1 − (1 − e)^' + deep13 + ' = ' + fmtN((1 - Math.pow(1 - e, deep13)) * 100, 1) + ' %', rx, 220, INK, 14.5); hbar(rx, 230, rw, 10, 1 - Math.pow(1 - e, deep13), BADC);
  let g = { x: rx + 34, y: 284, w: rw - 40, h: Math.max(80, height * 0.18), x0: 0, x1: 30, y0: 0, y1: 1 }, sx = []; for (let i = 0; i <= 30; i++) sx.push(Math.max(0.5, i)); plotAxes(g, '手のぶれ（標準偏差）［度］', deep13 + ' 段の誤りの割合', [0, 10, 20, 30], [0, 0.5, 1]); [[4, SKYB], [8, COPPER], [12, PLUM]].forEach(([n, c], i) => { drawCurve(g, sx.map((s) => 1 - Math.pow(1 - err13(s, n), deep13)), c, n === dirs13 ? 4 : 2, sx); say(n + ' 方向', g.x + 10 + i * 66, g.y + 18, c, 13); }); stroke(...TEAL); strokeWeight(2); line(gX(g, sd13), g.y, gX(g, sd13), g.y + g.h);
  let q = { x: g.x, y: g.y + g.h + 72, w: g.w, h: g.h, x0: 0, x1: 60, y0: 0, y1: Math.ceil(pace13(false, deep13) * 1.1) }, nx = [], a = []; for (let i = 0; i <= 60; i++) { nx.push(i); a.push(mean13(i, deep13)); } plotAxes(q, '同じものを選んだ回数', '1 回の時間［秒］（この教材で決めた模型）', [0, 20, 40, 60], [0, q.y1 / 2, q.y1]); drawCurve(q, nx.map(() => pace13(false, deep13)), SKYB, 2.5, nx); drawCurve(q, nx.map(() => pace13(true, deep13)), OKC, 2.5, nx); drawCurve(q, a, COPPER, 4, nx); say('見ながら', q.x + q.w - 8, gY(q, pace13(false, deep13)) + 17, SKYB, 13, RIGHT); say('一息に', q.x + q.w - 8, gY(q, pace13(true, deep13)) + 17, OKC, 13, RIGHT);
  if (q.y + q.h + 62 < height - 20) say('最近の合成の ' + log13.length + ' 回：当たり ' + log13.filter((v) => v).length, rx, q.y + q.h + 58, DIMC, 13.5); autoBadge(); drawSelfTest();
}
function mousePressed() { let v = view13; if (!v || !inBox(mouseX, mouseY, v.x, v.y, v.w, v.h)) return false; if (autoOn) { autoOn = false; ownCode13 = []; } drag13 = true; own13 = { p: [[0, 0]], o: [mouseX, mouseY], lev: lift13 ? ownCode13.length : 0, base: [0, 0] }; view13.C0 = [mouseX, mouseY]; still13 = 0; got13 = null; own13.t = millis(); return false; }
function ownPt13() { return [(mouseX - own13.o[0]) / view13.u, (mouseY - own13.o[1]) / view13.u]; }
function mouseDragged() { if (drag13) { let q = ownPt13(), e = own13.p[own13.p.length - 1]; if (Math.hypot(q[0] - e[0], q[1] - e[1]) > 0.03) own13.p.push(q); own13.now = Math.hypot(q[0], q[1]) > 0.15 ? dirOf13(q[0] - own13.base[0], q[1] - own13.base[1], dirs13) : -1; } still13 = drag13 ? (millis() - own13.t) / 1000 : 0; return false; }
function mouseReleased() { if (!drag13) return false; drag13 = false; if (pathLen(own13.p) < 0.25) { own13 = null; next13(); return false; } if (lift13) { let p = own13.p, e = p[p.length - 1]; ownCode13.push(dirOf13(e[0], e[1], dirs13)); got13 = ownCode13.slice(); if (ownCode13.length >= deep13) ownCode13 = []; } else got13 = read13(own13.p, deep13, dirs13); return false; }
function keyPressed() {
  if (commonKey('marking-menu', restart13)) { if (autoOn) { own13 = null; next13(); } return false; }
  if (key === '1' || key === '2') expert13 = key === '2'; else if (key === LEFT_ARROW) sd13 = Math.max(1, sd13 - 1); else if (key === RIGHT_ARROW) sd13 = Math.min(30, sd13 + 1); else if (key === UP_ARROW) deep13 = Math.min(3, deep13 + 1); else if (key === DOWN_ARROW) deep13 = Math.max(1, deep13 - 1); else if (key === 'm' || key === 'M') dirs13 = dirs13 === 4 ? 8 : dirs13 === 8 ? 12 : 4; else if (key === 'z' || key === 'Z') lift13 = !lift13; else if (key === 'n' || key === 'N') n13++; else return false;
  autoOn = false; own13 = null; ownCode13 = []; log13 = []; next13(); return false;
}

// やってみよう
// 1. 1 と 2 で、線の形をくらべよう。なぜ「見ながら」の練習が、そのまま「一息に」の練習になる？
// 2. M で 12 方向にすると、選べる数はふえる。誤りは？ 手のぶれが 15° の人には、何方向がよい？
// 3. ↑ で 3 段にして、一筆の「ちがう形」の数を見よう。どんな組が重なる？ Z で離しながら描くと？
// 4. ★ よく使うものは、どの向き・何段目に置くとよい？ 選びまちがえると困るもの（消す、など）は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ok = true; for (let n of [4, 8, 12]) for (let k = 0; k < n; k++) { let v = vec13(k, n); if (dirOf13(v[0], v[1], n) !== k) ok = false; let b = ((k + 0.5) / n) * 2 * Math.PI; if (dirOf13(Math.sin(b), -Math.cos(b), n) !== (k + 1) % n || dirOf13(Math.sin(b - 0.001), -Math.cos(b - 0.001), n) !== k) ok = false; } check('どの向きも正しい番号。境目ちょうどは、いつも右まわりの先に入る', ok);
  let every = true; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) if (read13(mark13([a, b], 8, 0), 2, 8).join() !== a + ',' + b) every = false; check('ぶれのない 2 段の印は、一筆でも 64 通り全部読める（まうしろへもどる組も）', every); check('一筆で区別できる形の数：1 段 8、2 段 64、3 段 456（8³ = 512 より少ない）', shapes13(8, 1) === 8 && shapes13(8, 2) === 64 && shapes13(8, 3) === 456 && shapes13(8, 3) === (8 * (7 ** 3 - 1)) / 6);
  rngPush(6); let bad = [0, 0, 0], N = 4000; for (let i = 0; i < N; i++) { let w = false; for (let d = 0; d < 3; d++) { let k = rndInt(8), p = mark13([k], 8, 12); if (dirOf13(p[1][0], p[1][1], 8) !== k) w = true; if (w) bad[d]++; } } rngPop(); let e = err13(12, 8); check('1 段の誤りは、正規分布の計算と合う（ぶれ 12°）', near(bad[0] / N, e, 0.015) && e > 0.03); check('2 段・3 段の誤りは 1 − (1 − e)^d と合う', near(bad[1] / N, 1 - (1 - e) ** 2, 0.02) && near(bad[2] / N, 1 - (1 - e) ** 3, 0.025));
  check('方向が多いほど、ぶれが大きいほど、誤りはふえる', err13(10, 4) < err13(10, 8) && err13(10, 8) < err13(10, 12) && err13(5, 8) < err13(10, 8) && err13(10, 8) < err13(20, 8)); check('練習するほど、1 回の時間は「見ながら」から「一息に」へ近づく', near(mean13(0, 2), pace13(false, 2), 1e-12) && mean13(200, 2) < pace13(true, 2) + 1e-3 && [1, 5, 20, 50].every((n) => mean13(n, 2) < mean13(n - 1, 2))); reportSelfTest();
}

// ==================================================
// ここから下は「入力の道具」（中身は読まなくても OK。消さないでね）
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
function milkBg() {                      // 乳白のガラスの机
  background(...MILK); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.5, 'rgba(232,242,239,0.2)'); g.addColorStop(1, 'rgba(176,204,200,0.55)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...COPPER); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
// ---- 絵の道具：基板・指・矢印
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function boardBox(x, y, w, h, f) {       // 基板（銅の配線と、はんだの点）。f = その上に描く絵
  let c = drawingContext; clipBox(x, y, w, h, 16, () => {
    let g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgb(16,76,82)'); g.addColorStop(1, 'rgb(6,40,48)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(206,132,82,0.17)'; c.lineWidth = 3; c.lineJoin = 'round'; let e = 26;
    for (let i = 0; i < 9; i++) { let a = x + w * ((i * 0.618 + 0.05) % 1), b = y + h * ((i * 0.382 + 0.12) % 1), d = i % 2 ? 1 : -1; c.beginPath(); c.moveTo(x - 5, b); c.lineTo(a, b); c.lineTo(a + e * 1.5, b + d * e * 1.5); c.lineTo(a + e * 1.5, d > 0 ? y + h + 5 : y - 5); c.stroke(); c.beginPath(); c.arc(a, b, 6, 0, 7); c.fillStyle = 'rgba(206,132,82,0.24)'; c.fill(); }
    if (f) f();
  });
  noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16);
}
function glassKey(x, y, w, h, on, r) {   // ガラスのボタン（on = 光り方 0〜1）
  if (on > 0.02) { let c = drawingContext; c.save(); c.shadowColor = css(LEMON, 0.9 * on); c.shadowBlur = 18 * on; noStroke(); fill(...LEMON, 255 * on); rect(x, y, w, h, r || 9); c.restore(); }
  noStroke(); fill(...mixCol([206, 228, 224], LEMON, on || 0), 236); rect(x, y, w, h, r || 9); fill(255, 255, 255, 110); rect(x + 3, y + 3, w - 6, Math.max(2, h * 0.3), (r || 9) - 2);
}
function fingerAt(x, y, down, s) {       // ガラスごしに見る指先（down = 押している）
  s = s || 1; if (down) { softDot(x, y, 46 * s, LEMON, 0.75); noFill(); stroke(...LEMON); strokeWeight(2.5); ellipse(x, y, 42 * s, 42 * s); }
  noStroke(); fill(0, 20, 24, 60); ellipse(x + 3, y + (down ? 2 : 8), 28 * s, 30 * s); fill(238, 196, 160, down ? 245 : 190); ellipse(x, y, 27 * s, 30 * s); fill(255, 236, 220, 170); ellipse(x, y - 5 * s, 15 * s, 13 * s);
}
function arrowCur(x, y, s, col) {        // 矢印のカーソル（先が (x, y)）
  let p = [[0, 0], [0, 17], [4, 13.4], [7, 19.6], [9.8, 18.3], [6.9, 12.3], [12.3, 12]]; stroke(...INK); strokeWeight(1.6); fill(...(col || [255, 255, 255])); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function inBox(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }
// ---- 線の道具：長さ・等しい間隔の点・重心
function pathLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function resampleN(p, n) {               // 折れ線を、道のりが等しい n 点に置きかえる（描いた速さは消える）
  let tot = pathLen(p), out = [p[0].slice(0, 2)], acc = 0, j = 1; if (tot <= 0) { while (out.length < n) out.push(p[0].slice(0, 2)); return out; }
  for (let i = 1; i < n - 1; i++) { let goal = (tot * i) / (n - 1), d; while (j < p.length - 1 && acc + (d = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1])) < goal) { acc += d; j++; } d = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); let u = d > 0 ? clampv((goal - acc) / d, 0, 1) : 0; out.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * u, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * u]); }
  out.push(p[p.length - 1].slice(0, 2)); return out;
}
function centerOf(p) { return [meanOf(p.map((q) => q[0])), meanOf(p.map((q) => q[1]))]; }
function turnPts(p, a, c) { let cs = Math.cos(a), sn = Math.sin(a); return p.map((q) => [c[0] + (q[0] - c[0]) * cs - (q[1] - c[1]) * sn, c[1] + (q[0] - c[0]) * sn + (q[1] - c[1]) * cs]); }   // 点 c のまわりに a だけ回す
function meanGap(p, q) { let s = 0; for (let i = 0; i < p.length; i++) s += Math.hypot(p[i][0] - q[i][0], p[i][1] - q[i][1]); return s / p.length; }   // 同じ番号の点どうしの、へだたりの平均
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 40, height - 14, autoOn ? COPPER : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? 30 : x, y === undefined ? height - 14 : y); }
