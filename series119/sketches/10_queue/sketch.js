// ============================================
// 10 列に並ぶ ─ 屋台の前に、曲がった列がある。最後尾はどこ？ 店からいちばん遠い人とはかぎらない。
// 1 では、1 人ずつ「この人の前にいるのはだれ？」を、向きと距離から決めて、店から順にたどる。だれの前にもいない人が、最後尾。
// 2 は「店からいちばん遠い人のうしろ」、3 は「いちばん近いすき間」。どこで失敗するかを見くらべよう。人と人の間は、壁だと思って通らない。
// 前の人の決め方のしきい値は、この教材で決めた模型。
// 1 つながりをたどる　2 いちばん遠い人　3 いちばん近いすき間　← → 人数　↑↓ 曲がり　N 別の列　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const NX10 = 56, NY10 = 32, CELL10 = 0.25, SHOP10 = [12.6, 1.4];   // 14 m × 8 m の広場と、店の窓口
const PITCH10 = 0.85;                    // 前の人との間（m）
const WAY10 = ['つながりをたどる', 'いちばん遠い人', 'いちばん近いすき間'];
let way10 = 0, many10 = 10, bend10 = 2, seed10 = 1, line10 = null, read10 = null, bot10 = null, clock10 = 0, view10 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { way10 = 0; many10 = 10; bend10 = 2; seed10 = 1; clock10 = 0; fresh10(); }
function fresh10() { line10 = makeLine10(seed10, many10, bend10); read10 = follow10(line10.a); bot10 = { x: 1, y: 7, th: 0 }; go10(); }

// ---- 列：窓口から左へのび、U の字に折り返す。まわりに、並んでいない人が 4 人
function spine10(bend) { let r = 1.15, L = 3.6, pts = [[SHOP10[0] - 0.9, SHOP10[1]]], x = SHOP10[0] - 0.9, y = SHOP10[1], d = -1; for (let k = 0; k < 4; k++) { x += d * L; pts.push([x, y]); if (k < bend) { for (let i = 1; i <= 8; i++) { let t = (i / 8) * Math.PI; pts.push([x + d * r * Math.sin(t), y + r * (1 - Math.cos(t))]); } y += 2 * r; d = -d; } } return pts; }   // bend = 折り返しの回数（0〜2）
function makeLine10(seed, n, bend) {
  rngPush(seed * 71 + n); let sp = spine10(bend), a = [], s = 0; for (let i = 0; i < n; i++) { let p = alongPts(sp, s); a.push({ x: p[0] + 0.05 * randn(), y: p[1] + 0.05 * randn(), th: p[2] + Math.PI + 0.12 * randn(), pos: i, col: rndInt(8) }); s += PITCH10 + 0.12 * (rnd() - 0.5); } let end = alongPts(sp, s);
  let side = []; for (let k = 0; side.length < 4 && k < 400; k++) { let q = { x: 0.8 + rnd() * 12.4, y: 0.7 + rnd() * 6.8, th: rnd() * 6.2832, pos: -1, col: rndInt(8) }; if (a.concat(side).every((p) => Math.hypot(p.x - q.x, p.y - q.y) > 1.9) && Math.hypot(q.x - SHOP10[0], q.y - SHOP10[1]) > 2 && Math.hypot(q.x - 1, q.y - 7) > 1.5 && Math.hypot(q.x - end[0], q.y - end[1]) > 1.2) side.push(q); } let all = a.concat(side), mixd = all.map((p) => [rnd(), p]).sort((p, q) => p[0] - q[0]).map((p) => p[1]); rngPop(); return { a: mixd, n, end: [end[0], end[1], end[2] + Math.PI], sp };
}
function aheadOf10(a, i) {               // i の前にいる人（いなければ −1）：向いている先の左右 50°、1.3 m 以内で、まっすぐ前に近い人
  let p = a[i], best = -1, low = Infinity; a.forEach((q, j) => { if (j === i) return; let d = Math.hypot(q.x - p.x, q.y - p.y), e = Math.abs(angDiff(Math.atan2(q.y - p.y, q.x - p.x), p.th)); if (d > 1.3 || e > 0.87) return; let c = d + 0.6 * e; if (c < low) { low = c; best = j; } }); return best;
}
function follow10(a) {                   // 店にいちばん近い、店を向いた人から、「その人を前に持つ人」を順にたどる
  let front = a.map((_, i) => aheadOf10(a, i)), head = -1, low = 1.8; a.forEach((p, i) => { let d = Math.hypot(p.x - SHOP10[0], p.y - SHOP10[1]); if (d < low) { low = d; head = i; } }); let out = [], now = head, seen = new Set(); while (now >= 0 && !seen.has(now)) { out.push(now); seen.add(now); let nxt = -1, lo = Infinity; front.forEach((f, i) => { if (f === now && !seen.has(i)) { let d = Math.hypot(a[i].x - a[now].x, a[i].y - a[now].y); if (d < lo) { lo = d; nxt = i; } } }); now = nxt; } return out;
}
function farthest10(a, list) { let b = -1, hi = -1; for (let i of list) { let d = Math.hypot(a[i].x - SHOP10[0], a[i].y - SHOP10[1]); if (d > hi) { hi = d; b = i; } } return b; }
function spot10(a, list, way, from) {    // 立つ場所 [x, y, 向き, うしろに付く人]
  if (!list.length) return [from[0], from[1], 0, -1]; if (way === 2) { let best = null, low = Infinity; for (let k = 1; k < list.length; k++) { let p = a[list[k - 1]], q = a[list[k]], m = [(p.x + q.x) / 2, (p.y + q.y) / 2], d = Math.hypot(m[0] - from[0], m[1] - from[1]); if (d < low) { low = d; best = [m[0], m[1], Math.atan2(p.y - m[1], p.x - m[0]), list[k - 1]]; } } if (best) return best; }
  let t = way === 1 ? farthest10(a, list) : list[list.length - 1], p = a[t], g = list.indexOf(t) > 0 ? a[list[list.indexOf(t) - 1]] : { x: SHOP10[0], y: SHOP10[1] }, L = Math.hypot(p.x - g.x, p.y - g.y), ux = (p.x - g.x) / L, uy = (p.y - g.y) / L, th = p.th + Math.PI, bx = ux + Math.cos(th), by = uy + Math.sin(th), M = Math.hypot(bx, by) || 1; return [p.x + (bx / M) * PITCH10, p.y + (by / M) * PITCH10, Math.atan2(-by, -bx), t];   // 前の人からの向きと、その人の背中の向きの、まん中
}
function road10(a, list, from, to, wallOn) {     // 人と、列の人どうしの間（すき間）を壁にした A*
  let n = NX10 * NY10, ex = new Float64Array(n), shut = new Uint8Array(n); for (let j = 0; j < NY10; j++) for (let i = 0; i < NX10; i++) { let x = (i + 0.5) * CELL10, y = (j + 0.5) * CELL10, q = j * NX10 + i; for (let p of a) { let d = Math.hypot(p.x - x, p.y - y); if (d < 0.5) shut[q] = 1; ex[q] += 1.5 * Math.exp((-d * d) / 0.5); } if (wallOn) for (let k = 1; k < list.length; k++) if (segGap10(x, y, a[list[k - 1]], a[list[k]]) < 0.42) shut[q] = 1; if (x > 11.9 && y < 2.2) shut[q] = 1; }
  let id = (p) => clampv(Math.floor(p[1] / CELL10), 0, NY10 - 1) * NX10 + clampv(Math.floor(p[0] / CELL10), 0, NX10 - 1), s = id(from), g = id(to); shut[s] = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { let q = g + dy * NX10 + dx; if (q >= 0 && q < n) shut[q] = shut[q] && !(dx === 0 && dy === 0) && Math.hypot(to[0] - ((q % NX10) + 0.5) * CELL10, to[1] - (Math.floor(q / NX10) + 0.5) * CELL10) > 0.2 ? 1 : dx === 0 && dy === 0 ? 0 : shut[q]; } let r = gridPath(NX10, NY10, CELL10, ex, shut, s, g, true); return r ? r.p.map((c) => [((c % NX10) + 0.5) * CELL10, (Math.floor(c / NX10) + 0.5) * CELL10]).slice(0, -1).concat([[to[0], to[1]]]) : null;
}
function segGap10(x, y, p, q) { let dx = q.x - p.x, dy = q.y - p.y, u = clampv(((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - p.x - u * dx, y - p.y - u * dy); }
function go10() { let b = bot10, a = line10.a; b.to = spot10(a, read10, way10, [b.x, b.y]); b.pts = road10(a, read10, [b.x, b.y], b.to, true) || road10(a, read10, [b.x, b.y], b.to, false) || [[b.x, b.y]]; b.s = 0; b.len = lenPts(b.pts); b.rest = 0; }
function verdict10() { let b = bot10, t = line10.a[b.to[3]]; if (way10 === 2) return '割りこみ'; return t && t.pos === line10.n - 1 ? '最後尾' : '列のとちゅう'; }

function draw() {
  let dt = frameSec(), b = bot10; clock10 += dt; b.s = Math.min(b.len, b.s + 1.5 * dt); let p = alongPts(b.pts, b.s), q = alongPts(b.pts, Math.min(b.len, b.s + 0.4)); b.x = p[0]; b.y = p[1]; let done = b.s >= b.len, want = done ? b.to[2] : Math.atan2(q[1] - p[1], q[0] - p[0]); if (!done || b.rest < 9) b.th += clampv(angDiff(want, b.th), -4 * dt, 4 * dt);
  if (done) { b.rest += dt; if (b.rest > 2.8) { if (autoOn) { way10 = (way10 + 1) % 3; if (way10 === 0) { seed10++; many10 = 7 + ((seed10 * 3) % 7); bend10 = 1 + (seed10 % 2); } } fresh10(); } }
  asaBg(); hudTitle('列に並ぶ', '1〜3 さがし方　← → 人数　↑↓ 曲がり　N 別の列　A 自動　R はじめから　S 画像を保存'); drawChips(WAY10, way10, 30, 80); let h = height - 166, w1 = Math.min((width - 60) * 0.72, (h * 14) / 8), bx = [30, 120, w1, h], k = Math.min(w1 / 14, h / 8); view10 = { k, x: 30 + (w1 - 14 * k) / 2, y: 120 + (h - 8 * k) / 2 }; clipBox(...bx, 10, () => square10(bx, view10)); side10(30 + w1 + 16, 120, width - 76 - w1, h);
  say('並んでいる人・いない人も合成。前の人の決め方は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function square10(bx, v) {
  let a = line10.a, b = bot10; floorTiles(bx, v); noStroke(); fill(52, 76, 108, 40); rect(mX(v, 12) + 8, mY(v, 0.2) + 7, 1.9 * v.k, 1.75 * v.k, 8); fill(...PANEL); rect(mX(v, 12), mY(v, 0.2), 1.9 * v.k, 1.75 * v.k, 8); for (let i = 0; i < 7; i++) { fill(...(i % 2 ? ORNG : PANEL)); rect(mX(v, 12) + (i * 1.9 * v.k) / 7, mY(v, 1.35), (1.9 * v.k) / 7, 0.6 * v.k); } say('パン', mX(v, 12.95), mY(v, 0.92), ORND, 18, CENTER); treeTop(v, 0.7, 0.9, 0.8); treeTop(v, 13.3, 7.3, 0.8);
  if (way10 !== 2) { stroke(...LEAF, 150); strokeWeight(0.34 * v.k); polyline(read10.map((i) => [mX(v, a[i].x), mY(v, a[i].y)])); } stroke(...ORNG, 130); strokeWeight(4); polyline(b.pts.map((p) => [mX(v, p[0]), mY(v, p[1])])); a.forEach((p) => personTop(v, p.x, p.y, p.th, FUKU[p.col]));
  read10.forEach((i, n) => { let p = a[i]; noStroke(); fill(...PANEL, 235); ellipse(mX(v, p.x), mY(v, p.y), 21, 21); say(n + 1, mX(v, p.x), mY(v, p.y) + 5, n === read10.length - 1 ? OKC : INK, 13, CENTER); }); robotTop(v, b.x, b.y, b.th); if (b.s >= b.len) { let t = verdict10(); sayTag(t === '最後尾' ? '最後尾に並んだ' : t === '割りこみ' ? '割りこんでしまった' : 'ここは、列のとちゅう', mX(v, b.x), mY(v, b.y) - 0.38 * v.k, t === '最後尾' ? OKC : BADC); }
}
function side10(x, y, w, h) {
  sheet(x, y, w, h, '200 通りの列でためすと'); let T = tally10(); say('最後尾を当てた割合', x + 16, y + 48, DIMC, 13); WAY10.slice(0, 2).forEach((s, i) => { let Y = y + 76 + i * 46; say(s, x + 16, Y, i === way10 ? ORND : INK, 14); say(Math.round(T[i] * 100) + ' %', x + w - 16, Y, INK, 15, RIGHT); hbar(x + 16, Y + 8, w - 32, 11, T[i], i ? UME : LEAF); }); say('3 は、かならず割りこみになる', x + 16, y + 168, way10 === 2 ? ORND : DIMC, 13);
  let Y = y + 204; say('いまの列', x + 16, Y, INK, 15); say('並んでいる人', x + 16, Y + 26, DIMC, 13); say(line10.n + ' 人', x + w - 16, Y + 26, INK, 14, RIGHT); say('たどれた人', x + 16, Y + 50, DIMC, 13); say(read10.length + ' 人', x + w - 16, Y + 50, read10.length === line10.n ? OKC : BADC, 14, RIGHT); say('折り返し', x + 16, Y + 74, DIMC, 13); say(bend10 + ' 回', x + w - 16, Y + 74, INK, 14, RIGHT); sayBox('番号 = 店から数えた順。みどりの帯は、列の人どうしのつながり。ロボットは、この帯を横切らない。', x + 16, Y + 88, w - 32, DIMC, 13); if (h > 480) sayBox('折り返した列では、いちばん遠い人は、とちゅうの曲がり角にいることが多い。', x + 16, Y + 176, w - 32, DIMC, 13);
}
let cache10 = {};
function tally10() { let id = many10 + '|' + bend10; if (!cache10[id]) { let c = [0, 0]; for (let s = 1; s <= 200; s++) { let L = makeLine10(s + 500, many10, bend10), r = follow10(L.a), f = farthest10(L.a, r); if (r.length && L.a[r[r.length - 1]].pos === L.n - 1) c[0]++; if (f >= 0 && L.a[f].pos === L.n - 1) c[1]++; } cache10[id] = c.map((v) => v / 200); } return cache10[id]; }
function mousePressed() { let c = chipHit(); if (c >= 0) { way10 = c; autoOn = false; fresh10(); } return false; }
function keyPressed() {
  if (commonKey('queue', restart10)) return false; if (key >= '1' && key <= '3') way10 = +key - 1; else if (key === RIGHT_ARROW) many10 = Math.min(14, many10 + 1); else if (key === LEFT_ARROW) many10 = Math.max(3, many10 - 1); else if (key === UP_ARROW) bend10 = Math.min(2, bend10 + 1); else if (key === DOWN_ARROW) bend10 = Math.max(0, bend10 - 1); else if (key === 'n' || key === 'N') seed10++; else return false; autoOn = false; fresh10(); return false;
}

// やってみよう
// 1. 2 が失敗するのは、どんな列？ ↓ で折り返しをなくすと？
// 2. 列のそばに立っているだけの人を、並んでいる人とまちがえないのはなぜ？
// 3. 人数を 14 人に。列どうしが近づくと、たどり方はまちがえる？
// 4. 最後尾がわからないとき、ロボットは何と言って聞けばよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let S = []; for (let b = 0; b < 3; b++) for (let s = 1; s <= 40; s++) S.push({ b, L: makeLine10(s, 6 + (s % 8), b) }); let R = S.map((q) => follow10(q.L.a)), good = (q, i) => R[i].length === q.L.n && R[i].every((j, k) => q.L.a[j].pos === k); check('植えた順番が、120 の列の 95 % より多くで、ぴったりもどる', S.filter(good).length > 114); check('並んでいない人を、列に入れない', R.every((r, i) => r.every((j) => S[i].L.a[j].pos >= 0)));
  let far = (b) => { let k = S.map((q, i) => i).filter((i) => S[i].b === b && good(S[i], i)); return k.filter((i) => S[i].L.a[farthest10(S[i].L.a, R[i])].pos === S[i].L.n - 1).length / k.length; }; check('まっすぐな列では「いちばん遠い人」でも当たり、折り返すと外れることが多い', far(0) > 0.95 && far(1) < 0.7);
  let ok = true, cross = 0, cnt = 0; S.slice(0, 120).forEach((q, i) => { if (i % 6 || !good(q, i)) return; let to = spot10(q.L.a, R[i], 0, [1, 7]), P = road10(q.L.a, R[i], [1, 7], to, true); if (!P) { ok = false; return; } cnt++; for (let k = 0; k < P.length - 2; k++) for (let j = 1; j < R[i].length; j++) if (segGap10(P[k][0], P[k][1], q.L.a[R[i][j - 1]], q.L.a[R[i][j]]) < 0.4 && Math.hypot(P[k][0] - to[0], P[k][1] - to[1]) > 0.5) cross++; }); check('最後尾への道は、いつも見つかり、列のすき間を通らない', ok && cnt > 15 && cross === 0);
  check('立つ場所は、最後の人から 1 人ぶん（0.85 m）うしろ', S.every((q, i) => { if (!good(q, i)) return true; let t = spot10(q.L.a, R[i], 0, [1, 7]), e = q.L.a[R[i][q.L.n - 1]]; return near(Math.hypot(t[0] - e.x, t[1] - e.y), PITCH10, 1e-9) && Math.hypot(t[0] - q.L.end[0], t[1] - q.L.end[1]) < 0.7; })); let z = S[45], w = spot10(z.L.a, R[45], 2, [1, 7]); check('「近いすき間」は、2 人の間に立ってしまう', R[45].filter((i) => Math.hypot(z.L.a[i].x - w[0], z.L.a[i].y - w[1]) < 0.6).length === 2); let u = makeLine10(9, 8, 2), v = makeLine10(9, 8, 2); check('同じ種なら同じ列', intHash([u.a.map((p) => p.x)]) === intHash([v.a.map((p) => p.x)])); reportSelfTest();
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
function asaBg() {                       // 朝の広場：左上から空の色がうすくかかる
  background(...CONC); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.5, height * 0.8); g.addColorStop(0, css(SKYW, 1)); g.addColorStop(1, css(SKYW, 0)); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出し（駅の案内板のように）と、操作の説明
  noStroke(); fill(...ORNG); ellipse(38, 32, 18, 18); fill(...PANEL); ellipse(38, 32, 8, 8); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 56, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(60, 80, 100, 34); rect(x + 3, y + 4, w, h, 10); fill(...PANEL); rect(x, y, w, h, 10);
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(244, 246, 244); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...SORA); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ORNG : SORA)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 広場を上から見る：v = { x, y, k }。(x, y) = 広場の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 広場（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function floorTiles(b, v, col) {         // 1 m ごとの敷石
  noStroke(); fill(...(col || [238, 238, 232])); rect(b[0], b[1], b[2], b[3]); let c = drawingContext; c.save(); c.strokeStyle = 'rgba(120,130,135,0.16)'; c.lineWidth = 1; c.beginPath();
  for (let i = Math.ceil(unX(v, b[0])); mX(v, i) < b[0] + b[2]; i++) { c.moveTo(mX(v, i), b[1]); c.lineTo(mX(v, i), b[1] + b[3]); }
  for (let j = Math.ceil(unY(v, b[1])); mY(v, j) < b[1] + b[3]; j++) { c.moveTo(b[0], mY(v, j)); c.lineTo(b[0] + b[2], mY(v, j)); } c.stroke(); c.restore();
}
// ---- 絵の道具：人・ロボット・木（上から見た形）。th = 向き（ラジアン）
const FUKU = [[92, 126, 160], [150, 120, 160], [196, 150, 96], [108, 150, 134], [172, 108, 104], [120, 128, 140], [206, 180, 110], [88, 110, 118]];   // 服の色（色に意味はない）
function dropShade(v, x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = 'rgba(52,76,108,0.17)'; c.lineCap = 'round'; c.lineWidth = r * 1.7 * v.k; c.beginPath(); c.moveTo(mX(v, x), mY(v, y)); c.lineTo(mX(v, x) + r * 2.6 * v.k, mY(v, y) + r * 1.7 * v.k); c.stroke(); c.restore(); }   // 朝の長い影
function personTop(v, x, y, th, col, gait, sz) {   // 人：足・肩・頭。明るい三角が前
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.17 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke();
  if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(70, 76, 86); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || FUKU[0])); ellipse(0, 0, 0.27 * k, 0.5 * k); fill(74, 62, 58); ellipse(0.01 * k, 0, 0.23 * k, 0.22 * k); fill(255, 240, 214); triangle(0.2 * k, 0, 0.09 * k, -0.06 * k, 0.09 * k, 0.06 * k); pop();
}
function robotTop(v, x, y, th, lit, sz) { // ロボット：まるい体と、前の 2 つの灯り。lit = 灯りの明るさ 0〜1
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.24 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke(); fill(60, 66, 76); rect(-0.14 * k, -0.31 * k, 0.28 * k, 0.62 * k, 0.05 * k);
  fill(...ORNG); ellipse(0, 0, 0.56 * k, 0.56 * k); fill(255, 246, 232); ellipse(-0.03 * k, 0, 0.36 * k, 0.36 * k); fill(...INK); rect(0.06 * k, -0.15 * k, 0.12 * k, 0.3 * k, 0.05 * k); fill(...mixCol([120, 160, 170], [150, 240, 255], lit === undefined ? 1 : lit)); ellipse(0.12 * k, -0.075 * k, 0.07 * k, 0.07 * k); ellipse(0.12 * k, 0.075 * k, 0.07 * k, 0.07 * k); pop();
}
function treeTop(v, x, y, r) {            // 街路樹
  let k = v.k; dropShade(v, x, y, r * 0.6); noStroke(); for (let i = 0; i < 9; i++) { let a = i * 2.4 + x * 3, q = r * (0.25 + 0.5 * ((i * 0.37 + y) % 1)); fill(...mixCol(LEAF, i % 2 ? [150, 188, 110] : LEAFD, 0.35), 225); ellipse(mX(v, x + q * Math.cos(a)), mY(v, y + q * Math.sin(a)), r * 1.05 * k, r * 1.0 * k); }
}
function benchTop(v, x, y, w, h) { noStroke(); fill(52, 76, 108, 40); rect(mX(v, x) + 5, mY(v, y) + 4, w * v.k, h * v.k, 4); fill(188, 152, 108); rect(mX(v, x), mY(v, y), w * v.k, h * v.k, 4); stroke(150, 116, 78); strokeWeight(1); if (w > h) line(mX(v, x), mY(v, y + h / 2), mX(v, x + w), mY(v, y + h / 2)); else line(mX(v, x + w / 2), mY(v, y), mX(v, x + w / 2), mY(v, y + h)); noStroke(); }
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 格子の上の、費用がいちばん小さい道（A*。h = 0 ならダイクストラ法と同じ）
function heapPush(h, it) { h.push(it); let i = h.length - 1; while (i > 0) { let p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; let t = h[p]; h[p] = h[i]; h[i] = t; i = p; } }
function heapPop(h) { let r = h[0], e = h.pop(); if (h.length) { h[0] = e; let i = 0; for (;;) { let a = 2 * i + 1, b = a + 1, m = i; if (a < h.length && h[a][0] < h[m][0]) m = a; if (b < h.length && h[b][0] < h[m][0]) m = b; if (m === i) break; let t = h[m]; h[m] = h[i]; h[i] = t; i = m; } } return r; }
function gridPath(nx, ny, cell, extra, shut, si, gi, useH) {   // cell = ます目の幅（m）、extra[i] = そのますの 1 m あたりの上のせ費用、shut[i] = 通れない
  let n = nx * ny, gs = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n), h = [], gx = gi % nx, gy = Math.floor(gi / nx), seen = 0;
  let est = (i) => { if (!useH) return 0; let a = Math.abs((i % nx) - gx), b = Math.abs(Math.floor(i / nx) - gy); return cell * (Math.max(a, b) + (Math.SQRT2 - 1) * Math.min(a, b)); };   // 8 方向の格子での、まっすぐな長さ（多く見積もらない）
  gs[si] = 0; heapPush(h, [est(si), si]);
  while (h.length) { let i = heapPop(h)[1]; if (done[i]) continue; done[i] = 1; seen++; if (i === gi) break; let x = i % nx, y = (i - x) / nx;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; let X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= nx || Y >= ny) continue; let j = Y * nx + X; if (shut[j] || done[j] || (dx && dy && (shut[y * nx + X] || shut[Y * nx + x]))) continue;
      let L = cell * (dx && dy ? Math.SQRT2 : 1), c = gs[i] + L * (1 + (extra[i] + extra[j]) / 2); if (c < gs[j]) { gs[j] = c; from[j] = i; heapPush(h, [c + est(j), j]); } } }
  if (gs[gi] === Infinity) return null; let p = []; for (let i = gi; i >= 0; i = from[i]) p.push(i); p.reverse(); let len = 0, sum = 0;
  for (let k = 1; k < p.length; k++) { let a = p[k - 1], b = p[k], L = cell * (a % nx !== b % nx && Math.floor(a / nx) !== Math.floor(b / nx) ? Math.SQRT2 : 1); len += L; sum += (L * (extra[a] + extra[b])) / 2; }
  return { p, cost: gs[gi], len, sum, seen };   // len = 長さ、sum = 上のせ費用の合計
}
function alongPts(pts, s) {              // 折れ線にそって s 進んだ所 [x, y, 向き]
  for (let i = 1; i < pts.length; i++) { let a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L || i === pts.length - 1) { let u = L > 0 ? clampv(s / L, 0, 1) : 1; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])]; } s -= L; } return [pts[0][0], pts[0][1], 0];
}
function lenPts(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ORND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
