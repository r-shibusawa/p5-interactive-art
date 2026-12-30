// ============================================
// 11 遅れの中で遊ぶ ─ 広場で旗を集める遊び。本当の位置を決めるのはサーバーで、キーの合図も、返事も、遅れてとどく。
// 返事を待つと、押してから動くまでが遅い。先に自分の画面だけ動かし（予測）、返事が来たら、その時点まで巻き戻して、
// まだ返事のない合図をやり直す（巻き戻しと、やり直し）。風のような、自分の画面が知らないできごとがあったときだけ、位置が直る。
// 1〜3 自分の動かし方　B 相手をなめらかに補う　← → 遅れ　↑↓ ゆれ　W 風　I J K L か札を押す 自分で歩く　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const WAY11 = ['返事を待つ', '予測だけ（直さない）', '予測 + 巻き戻し'], DT11 = 1 / 60, FAST11 = 170, W11 = 760, H11 = 480;   // 刻み 1/60 秒、歩く速さ、広場の大きさ
const HEDGE11 = [[230, 130, 60, 200], [500, 60, 60, 190], [430, 330, 190, 50]];   // 植えこみ（通れない）
let way11 = 0, late11 = 0.2, shake11 = 0.04, blend11 = true, sim11 = null, acc11 = 0, clock11 = 0, hold11 = {}, errs11 = [], windy11 = true, view11 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { way11 = 0; late11 = 0.2; shake11 = 0.04; blend11 = true; windy11 = true; clock11 = 0; hold11 = {}; renew11(); }
function renew11() { sim11 = make11(late11, shake11, 1100); acc11 = 0; errs11 = []; view11 = null; }

// ---- 動きの規則：サーバーも、自分の画面も、まったく同じ関数を使う（ここが大事）
function walk11(p, u) { let n = Math.hypot(u[0], u[1]) || 1, v = (FAST11 * DT11) / n; return slide11(p, u[0] * v, u[1] * v); }   // 合図 u = [横, 縦]（−1〜1）を、1 きざみぶん
function slide11(p, dx, dy) {            // 横、縦の順に動かす。植えこみと、広場のはしにはぶつかる
  let q = { x: clampv(p.x + dx, 12, W11 - 12), y: p.y }; if (HEDGE11.some((b) => q.x > b[0] - 12 && q.x < b[0] + b[2] + 12 && q.y > b[1] - 12 && q.y < b[1] + b[3] + 12)) q.x = p.x;
  q.y = clampv(p.y + dy, 12, H11 - 12); if (HEDGE11.some((b) => q.x > b[0] - 12 && q.x < b[0] + b[2] + 12 && q.y > b[1] - 12 && q.y < b[1] + b[3] + 12)) q.y = p.y; return q;
}
function other11(t) { let a = t * 1.1; return { x: 380 + 300 * Math.cos(a), y: 285 + 178 * Math.sin(a) + 14 * Math.sin(5 * a) }; }   // 相手の動き（サーバーの中の、本当の位置）
function make11(late, shake, seed) { let p = { x: 90, y: 400 }; return { late, shake, rs: seed, k: 0, seq: 0, srv: { ...p }, ack: 0, box: {}, up: [], down: [], wait: [], pred: { ...p }, raw: { ...p }, snaps: [], last: -1, fix: 0, fixes: 0, push: [0, 0, 0], flag: 0, got: 0, sent: 0 }; }
function lag11(s) { return s.late + s.shake * rnd(); }   // 片道の遅れ = 決まった遅れ + ゆれ（0〜shake）
function tick11(s, u) {                  // 1 きざみ。① 合図を出し、自分の画面で先に動かす ② サーバー ③ 返事を受けて直す
  rngPush(s.rs); let t = s.k * DT11; s.seq++; let m = { n: s.seq, u: u.slice() }; s.pred = walk11(s.pred, m.u); s.wait.push(m); s.up.push({ ...m, at: t + lag11(s) });
  s.up = s.up.filter((q) => { if (q.at <= t + 1e-9) { s.box[q.n] = q.u; return false; } return true; }); while (s.box[s.ack + 1]) { s.ack++; s.srv = walk11(s.srv, s.box[s.ack]); delete s.box[s.ack]; }   // 順番が入れかわってとどいても、番号の順に使う
  if (s.push[2] > 0) { s.push[2]--; s.srv = slide11(s.srv, s.push[0], s.push[1]); }                                            // 風（自分の画面は知らない）
  if (s.k % 6 === 0) { s.sent++; s.down.push({ no: s.sent, ack: s.ack, me: { ...s.srv }, foe: other11(t), t, at: t + lag11(s) }); }
  s.fix *= 0.9; for (let q of s.down.filter((d) => d.at <= t + 1e-9).sort((a, b) => a.no - b.no)) { s.snaps.push(q); s.snaps.sort((a, b) => a.t - b.t); if (s.snaps.length > 40) s.snaps.shift(); if (q.no <= s.last) continue; s.last = q.no; s.raw = { ...q.me }; if (s.keep) continue; s.wait = s.wait.filter((w) => w.n > q.ack); let p = { ...q.me }; for (let w of s.wait) p = walk11(p, w.u); let d = Math.hypot(p.x - s.pred.x, p.y - s.pred.y); if (d > 1e-9) { s.fixes++; s.fix = Math.max(s.fix, d); } s.pred = p; }   // 巻き戻して、やり直す
  s.down = s.down.filter((d) => d.at > t + 1e-9); s.k++; s.rs = rngState; rngPop();
}
function foe11(s, smooth) {              // 相手を画面に出す所。補うときは、少し昔の時刻を選んで、2 つの返事のあいだをつなぐ
  let S = s.snaps; if (!S.length) return other11(0); if (!smooth) return S[S.length - 1].foe; let t = s.k * DT11 - (s.late + s.shake + 0.12), i = S.findIndex((q) => q.t > t); if (i < 0) return S[S.length - 1].foe; if (i === 0) return S[0].foe; let a = S[i - 1], b = S[i], u = (t - a.t) / (b.t - a.t); return { x: a.foe.x + (b.foe.x - a.foe.x) * u, y: a.foe.y + (b.foe.y - a.foe.y) * u };
}
function gust11(s) { rngPush(s.rs); let a = 2 * Math.PI * rnd(); s.push = [5 * Math.cos(a), 5 * Math.sin(a), 9]; s.rs = rngState; rngPop(); }

const FLAG11 = [[150, 80], [380, 210], [660, 90], [690, 420], [370, 430], [120, 250]], STOP11 = [[90, 100], [380, 60], [370, 280], [650, 280], [650, 420], [370, 430], [180, 400], [150, 80]];
function bot11(s, p) {                   // 自動の歩き手：植えこみをよける道の点を順に
  let g = STOP11[s.flag % STOP11.length], d = Math.hypot(g[0] - p.x, g[1] - p.y); if (d < 9) { s.flag++; g = STOP11[s.flag % STOP11.length]; d = Math.hypot(g[0] - p.x, g[1] - p.y); } return s.k % 240 > 200 ? [0, 0] : [(g[0] - p.x) / d, (g[1] - p.y) / d];
}
function shown11(s) { return way11 === 0 ? s.raw : s.pred; }

function draw() {
  if (autoOn) { clock11 += frameSec(); let k = Math.floor(clock11 / 9) % 3; if (k !== way11) { way11 = k; renew11(); } blend11 = clock11 % 9 > 4.5; }
  acc11 += frameSec(); sim11.keep = way11 === 1; while (acc11 >= DT11) { acc11 -= DT11; let ax = (hold11.r ? 1 : 0) - (hold11.l ? 1 : 0), ay = (hold11.d ? 1 : 0) - (hold11.u ? 1 : 0); if (windy11 && sim11.k % 210 === 150) gust11(sim11); tick11(sim11, autoOn ? bot11(sim11, shown11(sim11)) : [ax, ay]); let v = shown11(sim11); errs11.push(Math.hypot(v.x - sim11.srv.x, v.y - sim11.srv.y)); if (errs11.length > 420) errs11.shift(); let f = FLAG11[sim11.got % FLAG11.length]; if (Math.hypot(sim11.srv.x - f[0], sim11.srv.y - f[1]) < 26) sim11.got++; }
  boardBg(); hudTitle('遅れの中で遊ぶ', '1〜3 自分の動かし方　B 相手をなめらかに補う　← → 遅れ　↑↓ ゆれ　W 風　I J K L か矢印の札を押す 自分で歩く　A 自動　R はじめから　S 画像を保存'); drawChips(WAY11, way11, 30, 84);
  let y = 126, w = width * 0.62, h = height - 172; drawPark11(30, y, w, h); drawSide11(w + 50, y, width - w - 80, h); say('遅れとゆれは、この教材で決めた模型。計算は 1/60 秒の固定の刻みで、画面の速さによらない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawPark11(x, y, w, h) {
  let k = Math.min((w - 20) / W11, (h - 118) / H11), ox = x + (w - W11 * k) / 2, oy = y + 40, X = (p) => [ox + p.x * k, oy + p.y * k], s = sim11; sheet(x, y, w, h, '自分の画面に見えている広場', MORI); let v = shown11(s); if (!view11) view11 = { ...v }; let e = way11 === 2 ? 0.45 : 1; view11 = { x: view11.x + (v.x - view11.x) * e, y: view11.y + (v.y - view11.y) * e };
  clipBox(ox, oy, W11 * k, H11 * k, 6, () => {
    noStroke(); fill(224, 214, 190); rect(ox, oy, W11 * k, H11 * k); fill(214, 202, 176); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) rect(ox + i * 85 * k, oy + j * 85 * k, 85 * k, 85 * k); for (let b of HEDGE11) { fill(...mixCol(MORI, INK, 0.25)); rect(ox + b[0] * k, oy + (b[1] + 6) * k, b[2] * k, b[3] * k, 9); fill(...mixCol(MORI, KAMI, 0.22)); rect(ox + b[0] * k, oy + b[1] * k, b[2] * k, b[3] * k, 9); for (let i = 0; i < 6; i++) markShape(0, ox + (b[0] + b[2] * (0.2 + 0.6 * ((i * 37) % 10) / 10)) * k, oy + (b[1] + b[3] * (i + 0.5) / 6) * k, 4, i % 2 ? CORAL : HIMA); }
    let f = X({ x: FLAG11[s.got % 6][0], y: FLAG11[s.got % 6][1] }); stroke(...INK); strokeWeight(3); line(f[0], f[1] + 14, f[0], f[1] - 22); noStroke(); fill(...HIMA); triangle(f[0], f[1] - 24, f[0] + 24, f[1] - 14, f[0], f[1] - 4);
    let of = X(foe11(s, blend11)), ot = X(other11((s.k - 1) * DT11)); noFill(); stroke(...SORA); strokeWeight(2); drawingContext.setLineDash([4, 4]); ellipse(ot[0], ot[1], 30, 30); drawingContext.setLineDash([]); folk(of[0], of[1] + 12, 54 * k + 8, SORA, 1, 1); say('相手', of[0], of[1] + 30, INK, 12, CENTER);
    let sv = X(s.srv), me = X(view11); if (s.push[2] > 0) { for (let i = -1; i < 2; i++) arrowTo(sv[0] - s.push[0] * 14 - s.push[1] * i * 4, sv[1] - s.push[1] * 14 + s.push[0] * i * 4, sv[0] - s.push[0] * 5 - s.push[1] * i * 4, sv[1] - s.push[1] * 5 + s.push[0] * i * 4, KURI, 3); } stroke(...AKA); strokeWeight(2); line(sv[0], sv[1], me[0], me[1]); noFill(); drawingContext.setLineDash([4, 4]); ellipse(sv[0], sv[1], 32, 32); drawingContext.setLineDash([]); folk(me[0], me[1] + 12, 54 * k + 8, CORAL, 4, 1); say('自分', me[0], me[1] + 30, INK, 12, CENTER);
  });
  let by = oy + H11 * k + 26; noFill(); stroke(...AKA); strokeWeight(2); drawingContext.setLineDash([4, 4]); ellipse(x + 28, by - 4, 16, 16); drawingContext.setLineDash([]); say('点線 = サーバーの中の、本当の位置　　集めた旗 ' + s.got, x + 44, by + 1, INK, 13);
  arrowKeys11 = [['←', 'l', 0], ['↑', 'u', 1], ['↓', 'd', 2], ['→', 'r', 3]].map(([c, id, i]) => { let b = [x + w - 196 + i * 45, by - 18, 40, Math.min(32, y + h - by + 10)]; noStroke(); fill(...(hold11[id] ? HIMA : [236, 230, 220])); rect(...b, 6); say(c, b[0] + 20, b[1] + b[3] / 2 + 6, INK, 16, CENTER); return [b, id]; });
}
let arrowKeys11 = [];
function drawSide11(x, y, w, h) {
  let s = sim11, h1 = h * 0.4; sheet(x, y, w, h1, '自分とサーバーのあいだの手紙', SORA); let ya = y + h1 * 0.38, yb = y + h1 * 0.66, xa = x + 66, xb = x + w - 78; markShape(4, x + 34, (ya + yb) / 2, 14, CORAL); say('自分', x + 34, (ya + yb) / 2 + 32, INK, 13, CENTER); noStroke(); fill(...KURI); rect(x + w - 58, ya - 16, 40, yb - ya + 32, 6); fill(...HIMA); for (let i = 0; i < 3; i++) ellipse(x + w - 38, ya + 2 + i * 22, 7, 7); say('サーバー', x + w - 38, yb + 34, INK, 13, CENTER); stroke(...LINEC); strokeWeight(3); line(xa, ya, xb, ya); line(xa, yb, xb, yb); let t = s.k * DT11, full = s.late + s.shake / 2 + 1e-6; for (let m of s.up) if (m.n % 4 === 0) { let u = clampv(1 - (m.at - t) / full, 0, 1); markShape(3, xa + (xb - xa) * u, ya, 5, CORAL); } for (let m of s.down) { let u = clampv(1 - (m.at - t) / full, 0, 1); markShape(1, xb - (xb - xa) * u, yb, 7, MORI); } say('合図 →', (xa + xb) / 2, ya - 14, INK, 13, CENTER); say('← 返事（1 秒に 10 回）', (xa + xb) / 2, yb + 26, INK, 13, CENTER);
  say('片道 ' + fmtN(late11 * 1000, 0) + ' + ゆれ 0〜' + fmtN(shake11 * 1000, 0) + ' ミリ秒', x + 18, y + h1 - 12, DIMC, 13); let y2 = y + h1 + 16, h2 = h - h1 - 16; sheet(x, y2, w, h2, '本当の位置とのずれ（この 7 秒）', CORAL); let g = { x: x + 48, y: y2 + 54, w: w - 66, h: h2 * 0.29, x0: 0, x1: 420, y0: 0, y1: 160 }; plotAxes(g, '時間 →', 'ずれ', [], [0, 80, 160]); drawCurve(g, errs11, AKA, 2.5);
  let yy = g.y + g.h + 56, wait = way11 === 0 ? 2 * late11 + shake11 + 0.05 : 0; [['押してから動くまで', way11 ? '0 ミリ秒（すぐ）' : 'およそ ' + fmtN(wait * 1000, 0) + ' ミリ秒', way11 > 0], ['返事で位置が直った回数', way11 === 2 ? s.fixes + ' 回' : way11 ? '直さない' : '—', way11 !== 1], ['相手の動き（B）', blend11 ? 'なめらか（少し昔）' : 'かくかく（最新）', blend11]].forEach(([a, b, ok], i) => { say(a, x + 18, yy + i * 27, DIMC, 13); say(b, x + w - 16, yy + i * 27, ok ? OKC : BADC, 14, RIGHT, true); });
  sayBox(['押しても、なかなか動かない。でも、本当の位置とずれたままにはならない。', 'すぐ動く。でも、風で押されたことを知らないので、ずれたままになる。', 'すぐ動き、風のあとも、返事が来れば合う。ずれは、返事がとどくまでのあいだだけ。'][way11], x + 18, yy + 92, w - 34, INK, 14);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way11 = c; autoOn = false; renew11(); return false; } let a = arrowKeys11.find(([b]) => inBox(mouseX, mouseY, b)); if (a) { autoOn = false; hold11 = {}; hold11[a[1]] = true; } return false; }
function mouseReleased() { hold11 = {}; return false; }
const GO11 = { i: 'u', k: 'd', l: 'r', j: 'l' };   // I 上　K 下　J 左　L 右
function keyReleased() { let q = GO11[key.toLowerCase()]; if (q) hold11[q] = false; return false; }
function keyPressed() {
  if (commonKey('network-lag', restart11)) return false; let k = key.toLowerCase(); if (GO11[k]) { autoOn = false; hold11[GO11[k]] = true; return false; } autoOn = false;
  if (key >= '1' && key <= '3') { way11 = +key - 1; renew11(); } else if (k === 'b') blend11 = !blend11; else if (k === 'w') windy11 = !windy11; else if (key === RIGHT_ARROW) { late11 = Math.min(0.5, late11 + 0.05); renew11(); } else if (key === LEFT_ARROW) { late11 = Math.max(0, late11 - 0.05); renew11(); } else if (key === UP_ARROW) { shake11 = Math.min(0.2, shake11 + 0.02); renew11(); } else if (key === DOWN_ARROW) { shake11 = Math.max(0, shake11 - 0.02); renew11(); } return false;
}

// やってみよう
// 1. 1 で遅れを 500 ミリ秒にして歩いてみよう。角を曲がれる？
// 2. W で風を止めると、2 と 3 はちがって見える？
// 3. 相手を最新の位置でかくと、かくかくする。なめらかにすると、何を失う？
// 4. ★ 返事の間隔（tick11 の % 6）を % 20 にすると、どの方法がいちばん困る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let path = (s, i) => bot11(s, s.pred), run = (late, shake, gust, n, keep) => { let s = make11(late, shake, 7); s.keep = keep; let big = 0; for (let i = 0; i < n; i++) { if (gust && i % 210 === 150) gust11(s); tick11(s, path(s, i)); big = Math.max(big, s.fix); } return s; }, rest = (s) => { for (let i = 0; i < 120; i++) tick11(s, [0, 0]); return s; }, same = (s) => Math.hypot(s.pred.x - s.srv.x, s.pred.y - s.srv.y);
  let calm = [[0, 0], [0.2, 0.04], [0.45, 0.2]].map(([a, b]) => run(a, b, false, 1200)); check('知らないできごとがなければ、返事で位置が直ることは 1 度もない（遅れやゆれがあっても）', calm.every((s) => s.fixes === 0 && s.ack > 1000)); check('止まって返事が全部とどくと、自分の画面 = サーバー', calm.map(rest).every((s) => same(s) < 1e-9 && s.wait.length <= (2 * (s.late + s.shake) + 0.1) / DT11 + 4));
  let g = run(0.2, 0.08, true, 1200); check('風があると位置が直り、そのあとはまた合う', g.fixes > 0 && same(rest(g)) < 1e-9); let kp = rest(run(0.2, 0.08, true, 1200, true)); check('直さない方法では、風のあと、ずれが残る', same(kp) > 5);
  let s = make11(0.3, 0.2, 9), order = true, log = []; for (let i = 0; i < 300; i++) { let a = s.ack; tick11(s, [Math.sin(i / 9), Math.cos(i / 7)]); if (s.ack < a) order = false; log.push(s.srv.x + s.srv.y); } let ref = { x: 90, y: 400 }; for (let i = 0; i < s.ack; i++) ref = walk11(ref, [Math.sin(i / 9), Math.cos(i / 7)]); check('ゆれで順番が入れかわっても、サーバーは番号の順に使う', order && s.ack > 200 && near(ref.x, s.srv.x, 1e-9) && near(ref.y, s.srv.y, 1e-9));
  let d = make11(0.25, 0, 3), first = -1; for (let i = 0; i < 120; i++) { tick11(d, [0, -1]); if (first < 0 && d.raw.y < 400 - 1e-9) first = i; } check('返事を待つ方法が動きだすまでは、行きと帰りの遅れの合計より長く、返事の間隔ぶんまで', first * DT11 >= 0.5 - 1e-9 && first * DT11 <= 0.5 + 0.1 + 4 * DT11);
  let v = make11(0.2, 0.04, 5), jr = 0, js = 0, pr = null, ps = null; for (let i = 0; i < 400; i++) { tick11(v, [0, 0]); let a = foe11(v, false), b = foe11(v, true); if (i > 80) { if (pr) { jr = Math.max(jr, Math.hypot(a.x - pr.x, a.y - pr.y)); js = Math.max(js, Math.hypot(b.x - ps.x, b.y - ps.y)); } pr = a; ps = b; } } check('補うと、1 きざみのとび方は、最新だけをかく方法の半分より小さい', js < jr / 2); check('歩き手は植えこみに入らない', calm.concat(g).every((q) => !HEDGE11.some((b) => q.srv.x > b[0] && q.srv.x < b[0] + b[2] && q.srv.y > b[1] && q.srv.y < b[1] + b[3]))); reportSelfTest();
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
let boardTile = null;
function boardBg() {                     // 掲示板の地：うすい丸・三角・四角の模様
  background(...BOARD); let c = drawingContext;
  if (!boardTile) { let t = document.createElement('canvas'); t.width = 120; t.height = 80; let g = t.getContext('2d'); g.fillStyle = 'rgba(120,100,76,0.10)'; g.beginPath(); g.arc(20, 20, 5, 0, 7); g.fill(); g.fillRect(56, 56, 9, 9); g.beginPath(); g.moveTo(100, 14); g.lineTo(106, 25); g.lineTo(94, 25); g.fill(); g.beginPath(); g.moveTo(20, 54); g.lineTo(26, 60); g.lineTo(20, 66); g.lineTo(14, 60); g.fill(); boardTile = t; }
  c.save(); c.fillStyle = c.createPattern(boardTile, 'repeat'); c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...CORAL); rect(0, 18, 12, 28); textWrap(CHAR); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 30, 41); textStyle(NORMAL);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl, pin) {   // 1 枚の張り紙（ttl = 見出し、pin = 画びょうの色）
  noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6); fill(...KAMI); rect(x, y, w, h, 6);
  fill(60, 46, 30, 60); ellipse(x + w - 16, y + 17, 12, 12); fill(...(pin || CORAL)); ellipse(x + w - 18, y + 14, 12, 12); fill(255, 255, 255, 150); ellipse(x + w - 20, y + 12, 4, 4);
  if (ttl) say(ttl, x + 16, y + 26, INK, 15, LEFT, true);
}
function say(s, x, y, col, sz, al, bold) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); if (bold) textStyle(BOLD); text(s, x, y); textAlign(LEFT, BASELINE); if (bold) textStyle(NORMAL); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...MORI); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MORI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CORAL : MORI)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 形と模様（色だけに頼らないしるし）
function markShape(k, x, y, r, col, edge) {   // k = 0 丸　1 四角　2 三角　3 ひし形　4 星　5 十字
  if (edge) { stroke(...edge); strokeWeight(Math.max(1, r * 0.16)); } else noStroke(); fill(...col); k = k % 6;
  if (k === 0) ellipse(x, y, 2 * r, 2 * r); else if (k === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.15);
  else { let p = k === 2 ? [[0, -1.1], [1.06, 0.8], [-1.06, 0.8]] : k === 3 ? [[0, -1.2], [1.05, 0], [0, 1.2], [-1.05, 0]] : k === 4 ? rangeN(10).map((i) => { let q = i % 2 ? 0.52 : 1.2, a = (i * Math.PI) / 5; return [q * Math.sin(a), -q * Math.cos(a)]; }) : [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]]; beginShape(); for (let q of p) vertex(x + q[0] * r, y + q[1] * r); endShape(CLOSE); }
  noStroke();
}
function patBox(k, x, y, w, h, col, ground) {   // 模様つきの四角。k = 0 無地　1 ななめ線　2 点　3 横線　4 格子　5 逆のななめ線
  if (w <= 0 || h <= 0) return; let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(ground || mixCol(col, KAMI, 0.62)); c.fillRect(x, y, w, h); c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 3; k = k % 6; if (k === 0) c.fillRect(x, y, w, h);
  c.beginPath(); if (k === 1 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } if (k === 5 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } if (k === 3) for (let j = 4; j < h; j += 8) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke();
  if (k === 2) for (let j = 5, r = 0; j < h + 4; j += 8, r++) for (let i = r % 2 ? 9 : 4; i < w + 4; i += 10) { c.beginPath(); c.arc(x + i, y + j, 2.4, 0, 7); c.fill(); } c.restore();
}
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
  stroke(...LINEC); strokeWeight(1); fill(250, 246, 237); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：人・ふきだし・矢印のしるし
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function folk(x, y, s, col, k, look) {   // 合成の人（顔はかかない）。(x, y) = 足もと、s = 背の高さ、k = 胸のしるしの形、look = 向き（−1〜1）
  noStroke(); fill(60, 46, 30, 40); ellipse(x, y, s * 0.42, s * 0.09); fill(...mixCol(col, INK, 0.45)); rect(x - s * 0.11, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03); rect(x + s * 0.025, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03);
  fill(...col); rect(x - s * 0.17, y - s * 0.68, s * 0.34, s * 0.44, s * 0.1); fill(236, 208, 178); ellipse(x + (look || 0) * s * 0.02, y - s * 0.82, s * 0.27, s * 0.29); fill(...mixCol(KURI, INK, 0.5)); arc(x + (look || 0) * s * 0.02, y - s * 0.85, s * 0.3, s * 0.28, Math.PI, 2 * Math.PI); if (k !== undefined && k !== null) markShape(k, x, y - s * 0.48, s * 0.075, KAMI);
}
function balloon(x, y, w, h, col, tx, ty) { noStroke(); fill(...col); triangle(x + w * 0.36, y + h - 2, x + w * 0.5, y + h - 2, tx, ty); rect(x, y, w, h, 12); }   // ふきだし。(tx, ty) = しっぽの先
function handMark(x, y, s, col) {        // 矢印のしるし
  push(); translate(x, y); fill(...col); stroke(...KAMI); strokeWeight(1.5); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function arrowTo(x1, y1, x2, y2, col, sw) { let d = Math.hypot(x2 - x1, y2 - y1) || 1, u = (x2 - x1) / d, v = (y2 - y1) / d, s = 5 + (sw || 2) * 2; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - u * s, y2 - v * s); noStroke(); fill(...col); triangle(x2, y2, x2 - u * s - v * s * 0.6, y2 - v * s + u * s * 0.6, x2 - u * s + v * s * 0.6, y2 - v * s - u * s * 0.6); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
