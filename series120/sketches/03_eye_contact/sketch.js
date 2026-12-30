// ============================================
// 03 目を合わせる・そらす ─ 話すとき、聞くとき、目はどこへ？ 見つめ続けず、そらし続けず。視線の割合と長さを決めると、目の動きが自然に出てくる模型。
// 目は「顔・手もとの物・遠く」の 3 つを行き来する。次に移る速さ（1 秒あたり）の表 Q を、ねらいの割合になるように作る。長い時間の割合 π は、πQ = 0 の連立方程式の答え。
// 割合も長さも、この教材で決めた数。ちょうどよい割合は、人・話・文化・場面でちがう。見つめるのがつらい人もいるので、つまみは 0 まで下げられる。
// 1〜3 場面　← → 顔を見る割合　↑↓ 1 回の長さ　X ロボットの役を変える　M 見つめる上限　N 別の種　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const PLACE03 = ['相手の顔', '手もとの物', '遠く'], CAP03 = 2.5;   // ★ 上限を入れたとき、見つめるのは最長 2.5 秒
const SCENE03 = [                        // ★ 場面ごとの割合 [顔, 物, 遠く] と、顔を 1 回見る平均の秒（模型）
  { name: 'おしゃべり', talk: [0.45, 0.15, 0.4], hear: [0.7, 0.15, 0.15], sec: 2.2 },
  { name: 'いっしょに作業', talk: [0.25, 0.65, 0.1], hear: [0.3, 0.62, 0.08], sec: 1.2 },
  { name: '考えながら話す', talk: [0.2, 0.2, 0.6], hear: [0.6, 0.2, 0.2], sec: 1.6 },
];
let scene03, share03, sec03, role03, cap03, seed03, two03, film03, clock03, time03;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { scene03 = 0; role03 = 0; cap03 = false; seed03 = 1; pick03(0); }
function pick03(k) { scene03 = k; share03 = SCENE03[k].hear[0]; sec03 = SCENE03[k].sec; fresh03(); }
function shares03(role) {                // その役の、ねらいの割合。つまみは「聞き手の顔の割合」。話し手も同じ比で変える
  let s = SCENE03[scene03], base = role ? s.talk : s.hear, f = clampv(role ? (share03 * base[0]) / s.hear[0] : share03, 0.02, 0.95), rest = base[1] + base[2]; return [f, ((1 - f) * base[1]) / rest, ((1 - f) * base[2]) / rest];
}
function rates03(pi, sec) {              // 割合 π と「顔を見る平均の秒」から、移る速さの表 Q を作る：Q[i][j] = c·π[j]（i ≠ j）なら、πQ = 0 になる
  let c = 1 / (sec * (1 - pi[0])); return pi.map((_, i) => { let r = pi.map((p, j) => (i === j ? 0 : c * p)); r[i] = -sumOf(r); return r; });
}
function solve03(Q) {                    // πQ = 0、合計 1 を解く（掃き出し法）
  let n = Q.length, A = rangeN(n).map((j) => rangeN(n).map((i) => (j === n - 1 ? 1 : Q[i][j])).concat(j === n - 1 ? 1 : 0)); for (let c = 0; c < n; c++) { let p = c; for (let r = c; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } } return A.map((r, i) => r[n] / r[i]);
}
function newEye03(pi, sec, cap) { return { Q: rates03(pi, sec), cap, at: 0, left: 0, spent: [0, 0, 0], turns: [0, 0, 0], longest: 0, run: 0 }; }
function jump03(e) {                     // 今の場所に、あと何秒いるかを引く（指数分布。顔だけは上限つきにできる）
  let u = rnd(), out = -e.Q[e.at][e.at]; e.left = -Math.log(1 - u) / out; if (e.cap && e.at === 0) e.left = Math.min(e.left, CAP03); e.turns[e.at]++; e.run = 0;
}
function move03(e, dt) {                 // dt 秒すすめる（移る時刻は、刻みによらず正確）
  while (dt > 0) { if (e.left <= 0) { if (e.turns[e.at]) { let r = e.Q[e.at].map((v, j) => (j === e.at ? 0 : v)), u = rnd() * sumOf(r), k = 0; while (k < 2 && (u -= r[k]) >= 0) k++; if (k === e.at) k = (k + 1) % 3; e.at = k; } jump03(e); } let q = Math.min(dt, e.left); e.left -= q; e.spent[e.at] += q; e.run += q; if (!e.at) e.longest = Math.max(e.longest, e.run); dt -= q; }
}
function capped03(pi, sec, cap) {        // 上限 cap を入れたあとの割合：顔の 1 回の平均が sec·(1 − e^(−cap/sec)) に縮む
  let w = [pi[0] * (1 - Math.exp(-cap / sec)), pi[1], pi[2]], t = sumOf(w); return w.map((v) => v / t);
}
function fresh03() { seedRng(seed03 * 17 + 3); two03 = [newEye03(shares03(role03), sec03, cap03), newEye03(shares03(1 - role03), sec03 * 0.9, false)]; film03 = []; clock03 = 0; time03 = { both: 0, all: 0 }; for (let i = 0; i < 80; i++) step03(0.1); }
function step03(dt) { clock03 += dt; for (let e of two03) move03(e, dt); time03.all += dt; if (!two03[0].at && !two03[1].at) time03.both += dt; film03.push([clock03, two03[0].at, two03[1].at]); while (film03.length && film03[0][0] < clock03 - 16) film03.shift(); }

function draw() {
  let dt = frameSec(); step03(dt); if (autoOn && clock03 > 24) { if (scene03 === 2) { role03 = 1 - role03; } pick03((scene03 + 1) % 3); }
  printBg(); hudTitle('目を合わせる・そらす', '1〜3 場面　← → 顔を見る割合　↑↓ 1 回の長さ　X ロボットの役を変える　M 見つめる上限　N 別の種　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.58), H = height - 124; stage03(30, 84, W, H * 0.72); strip03(30, 84 + H * 0.72 + 14, W, H * 0.28 - 14); board03(W + 46, 84, width - W - 76, H); autoBadge(); drawSelfTest();
}
let ease03 = [[0, 0], [0, 0]];
function stage03(x, y, w, h) {
  theater(x, y, w, h); let s = h * 0.7, fy = y + h * 0.92, X = [x + w * 0.26, x + w * 0.74], ez = 1 - Math.exp(-frameSec() * 12), both = !two03[0].at && !two03[1].at; two03.forEach((e, i) => { let d = i ? -1 : 1, g = [[0.95 * d, 0], [0.55 * d, 0.85], [-0.55 * d, -0.8]][e.at]; ease03[i][0] += (g[0] - ease03[i][0]) * ez; ease03[i][1] += (g[1] - ease03[i][1]) * ez; });
  if (both) { let hy = fy - s * 0.78; glow(x + w / 2, hy, 60, SPOT, 0.6); stroke(...SPOT); strokeWeight(3); line(X[0] + s * 0.27, hy, X[1] - s * 0.27, hy); }
  [0, 1].forEach((i) => { let talk = i === 0 ? role03 === 1 : role03 === 0; puppet(X[i], fy, s, { bot: !i, look: ease03[i], turn: ease03[i][0] * 0.55, nod: ease03[i][1] * 0.35 + (talk ? 0 : 0.25 * Math.max(0, Math.sin(clock03 * 1.7) - 0.8) * 5), talk: talk ? Math.abs(Math.sin(clock03 * 9)) * (Math.sin(clock03 * 1.3) > -0.7 ? 1 : 0) : 0, lamp: talk ? 0.8 : 0.1, lampCol: MINT, armL: i && talk ? [2.5, 3.6 + 0.2 * Math.sin(clock03 * 3)] : undefined, armR: !i && talk ? [0.6, -0.5 + 0.2 * Math.sin(clock03 * 3)] : undefined }); say((i ? '合成の人' : 'ロボット') + '（' + (talk ? '話し手' : '聞き手') + '）', X[i], y + h - 8, KAMI, 14, CENTER); });
  noStroke(); fill(96, 58, 56); rect(x + w * 0.44, y + h * 0.74, w * 0.12, h * 0.14, 5); toy(3, x + w * 0.5, y + h * 0.69, 15, ROSE); drawChips(SCENE03.map((v) => v.name), scene03, x + 60, y + 40);
}
function strip03(x, y, w, h) {
  sheet(x, y, w, h, 'この 16 秒の目の動き'); let cols = [SPOT, SORA, [206, 190, 206]], X = x + 92, W = w - 110, rh = (h - 52) / 3; textSize(12); let lx = x + w - 246; PLACE03.forEach((n, i) => { noStroke(); fill(...cols[i]); rect(lx + i * 80, y + 14, 12, 12, 3); say(n, lx + 16 + i * 80, y + 25, DIMC, 12); });
  ['ロボット', '合成の人', '目が合う'].forEach((n, r) => { let Y = y + 40 + r * rh; say(n, x + 16, Y + rh * 0.6, DIMC, 13); noStroke(); fill(240, 230, 218); rect(X, Y, W, rh - 6, 3); film03.forEach((f, i) => { let t1 = i + 1 < film03.length ? film03[i + 1][0] : clock03, x0 = X + (W * (f[0] - clock03 + 16)) / 16, x1 = X + (W * (t1 - clock03 + 16)) / 16; if (r === 2) { if (f[1] || f[2]) return; fill(...ROSE); } else fill(...cols[f[1 + r]]); rect(x0, Y, Math.max(0.8, x1 - x0 + 0.5), rh - 6); }); });
}
function board03(x, y, w, h) {
  let pi = shares03(role03), Q = two03[0].Q, sol = solve03(Q), pred = cap03 ? capped03(pi, sec03, CAP03) : pi, spent = two03[0].spent, T = Math.max(0.01, sumOf(spent)), X = x + 16; sheet(x, y, w, h, 'ロボットの目：割合'); say('ねらい', x + w - 170, y + 25, SPOTD, 13); say('この回', x + w - 60, y + 25, MINTD, 13);
  PLACE03.forEach((n, i) => { let Y = y + 48 + i * 42; say(n, X, Y + 14, INK, 14); hbar(X + 92, Y, w - 210, 9, pred[i], SPOT); hbar(X + 92, Y + 14, w - 210, 9, spent[i] / T, MINTD); say(Math.round(pred[i] * 100) + '', x + w - 70, Y + 14, SPOTD, 14, RIGHT); say(Math.round((spent[i] / T) * 100) + ' %', x + w - 16, Y + 14, MINTD, 14, RIGHT); });
  let y1 = y + 196; say('移る速さの表 Q（1 秒あたり）', X, y1, INK, 15); Q.forEach((r, i) => { say(PLACE03[i], X, y1 + 26 + i * 22, DIMC, 13); r.forEach((v, j) => say(fmtN(v), X + 150 + j * ((w - 190) / 3) + 30, y1 + 26 + i * 22, i === j ? [150, 130, 146] : INK, 14, RIGHT)); }); say('πQ = 0 の答え：' + sol.map((v) => fmtN(v)).join('　'), X, y1 + 98, MINTD, 14);
  let y2 = y1 + 130, m = time03.both / Math.max(0.01, time03.all), other = shares03(1 - role03)[0]; say('目が合う割合', X, y2, INK, 15); hbar(X, y2 + 12, w - 32, 10, m, ROSE); say('この回 ' + Math.round(m * 100) + ' %　べつべつに動くときの計算 ' + Math.round(pred[0] * other * 100) + ' %', X, y2 + 42, DIMC, 13);
  say('ロボットが続けて見つめた最長 ' + fmtN(two03[0].longest, 1) + ' 秒', X, y2 + 70, two03[0].longest > 4 ? ROSED : INK, 14); say('上限 ' + (cap03 ? CAP03 + ' 秒（M で外す）' : 'なし（M で入れる）') + '　1 回の平均 ' + fmtN(sec03, 1) + ' 秒', X, y2 + 94, DIMC, 13); sayBox('ときどき長く見つめてしまうのは、長さが指数分布だから。上限を入れると、最長はおさえられるが、割合も少し減る。', X, y2 + 120, w - 32, DIMC, 13);
  let g = { x: X + 10, y: y2 + 212, w: w - 54, h: y + h - 38 - (y2 + 212), x0: 0, x1: 8, y0: 0, y1: 1 }; if (g.h > 34) { plotAxes(g, '秒', '顔を見つづけている割合（見はじめてから）', [0, 2, 4, 6, 8], []); let a = rangeN(81).map((i) => (cap03 && i / 10 > CAP03 ? 0 : Math.exp(-i / 10 / sec03))); drawCurve(g, a, SPOTD, 3, a.map((_, i) => i / 10)); }
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; pick03(i); } return false; }
function keyPressed() {
  if (commonKey('eye-contact', restart03)) return false;
  if (key >= '1' && key <= '3') pick03(+key - 1); else if (key === RIGHT_ARROW || key === LEFT_ARROW) { share03 = clampv(Math.round((share03 + (key === RIGHT_ARROW ? 0.05 : -0.05)) * 100) / 100, 0, 0.95); fresh03(); } else if (key === UP_ARROW || key === DOWN_ARROW) { sec03 = clampv(Math.round((sec03 + (key === UP_ARROW ? 0.2 : -0.2)) * 10) / 10, 0.4, 6); fresh03(); }
  else if (key === 'x' || key === 'X') { role03 = 1 - role03; fresh03(); } else if (key === 'm' || key === 'M') { cap03 = !cap03; fresh03(); } else if (key === 'n' || key === 'N') { seed03++; fresh03(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. → で割合を 0.95 に、↑ で 6 秒に。どんな感じ？　では、割合 0.95 で 1 回 0.4 秒なら？
// 2. M で上限を入れると、最長と割合はどう変わる？
// 3. X で役を入れかえよう。話し手のほうが、よくそらす模型にしてある。逆にすると？
// 4. ★ SCENE03 に「おわかれのあいさつ」の場面を足そう。割合は、どう決める？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(77); let a = true, b = true, c = true;
  for (let i = 0; i < 200; i++) { let r = [rndRange(0.05, 1), rndRange(0.05, 1), rndRange(0.05, 1)], t = sumOf(r), pi = r.map((v) => v / t), sec = rndRange(0.4, 5), Q = rates03(pi, sec), s = solve03(Q); if (s.some((v, j) => !near(v, pi[j], 1e-9))) a = false; if (Q.some((q) => !near(sumOf(q), 0, 1e-9))) b = false; if (!near(-1 / Q[0][0], sec, 1e-9)) c = false; }
  check('植えた割合 = πQ = 0 の連立方程式の答え（200 通り）', a); check('Q のどの行も、合計は 0', b); check('顔を見る 1 回の平均は、決めた秒と同じ', c);
  let pi = [0.6, 0.15, 0.25], go = (cap, T, dt) => { let e = newEye03(pi, 2, cap); for (let t = 0; t < T; t += dt) move03(e, dt); return e; }, e = go(false, 40000, 7), s = e.spent.map((v) => v / sumOf(e.spent)); check('長く動かした割合は、ねらいに近づく（±2 %）', s.every((v, j) => near(v, pi[j], 0.02)));
  let jumps = e.turns.map((v) => v / sumOf(e.turns)); check('「移った回数」の割合は、「いた時間」の割合とはちがう', Math.abs(jumps[0] - pi[0]) > 0.08); let k = go(true, 40000, 7), q = capped03(pi, 2, CAP03), sk = k.spent.map((v) => v / sumOf(k.spent)); check('上限つきの割合も、計算と合い、最長は上限をこえない', sk.every((v, j) => near(v, q[j], 0.02)) && k.longest <= CAP03 + 1e-9 && e.longest > 6);
  let A = newEye03(pi, 1.5, false), B = newEye03([0.4, 0.3, 0.3], 1, false), m = 0; for (let i = 0; i < 60000; i++) { move03(A, 0.3); move03(B, 0.3); if (!A.at && !B.at) m++; } check('べつべつに動く 2 人の目が合う割合は、割合のかけ算', near(m / 60000, 0.24, 0.02)); rngPush(9); let u = go(false, 50, 0.01); rngPop(); rngPush(9); let v = go(false, 50, 0.5); rngPop(); check('刻みを変えても、同じ動きになる', u.spent.every((z, j) => near(z, v.spent[j], 0.6))); rngPop(); reportSelfTest();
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
function printBg() {                    // うしろの幕：たてのひだ（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); drapes(bgPrint.drawingContext, 0, 0, width, height, VELVD, [54, 26, 56], 46);
  }
  image(bgPrint, 0, 0);
}
function drapes(c, x, y, w, h, dark, lite, fold) {   // 幕のひだ：こい色とうすい色を、なめらかにくり返す
  let g = c.createLinearGradient(x, 0, x + w, 0), n = Math.max(2, Math.round(w / fold)); for (let i = 0; i <= n * 4; i++) g.addColorStop(i / (n * 4), css(mixCol(dark, lite, 0.5 + 0.5 * Math.sin((i * Math.PI) / 2 + 0.6))));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...SPOT); rect(0, 16, 14, 30, 0, 6, 6, 0); textWrap(CHAR); fill(...IVO); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(214, 194, 208); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(20, 6, 24, 110); rect(x + 3, y + 5, w, h, 10); fill(...KAMI); rect(x, y, w, h, 10);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(255, 252, 243); stroke(...LINEC); strokeWeight(1); rect(x, y, w, 28, 14); noStroke(); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MINTD); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : MINTD)); ellipse(x + w * u, y, 16, 16);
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
  stroke(...LINEC); strokeWeight(1); fill(255, 252, 243); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：舞台、人形（人とロボット）、ふきだし、上から見た頭
let theaterG = null;
function theater(x, y, w, h, floorAt) {  // 小さな舞台：うしろの壁、木の床、両わきの幕、上のかざり幕。floorAt = 床の線の高さ（0〜1）
  w = Math.round(w); h = Math.round(h); floorAt = floorAt || 0.74;
  if (!theaterG || theaterG.width !== w || theaterG.height !== h) {
    if (theaterG) theaterG.remove(); theaterG = createGraphics(w, h); let c = theaterG.drawingContext, f = h * floorAt;
    c.beginPath(); c.roundRect(0, 0, w, h, 12); c.clip(); let g = c.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, 'rgb(142,92,132)'); g.addColorStop(1, 'rgb(76,40,78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, f, 0, h); g.addColorStop(0, 'rgb(138,92,70)'); g.addColorStop(1, 'rgb(182,128,90)'); c.fillStyle = g; c.fillRect(0, f, w, h - f);
    c.strokeStyle = 'rgba(80,40,40,0.35)'; c.lineWidth = 1.5; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(w / 2 + (i * w) / 22, f); c.lineTo(w / 2 + (i * w) / 11, h); c.stroke(); }
    g = c.createRadialGradient(w / 2, f + (h - f) * 0.5, 10, w / 2, f + (h - f) * 0.5, w * 0.42); g.addColorStop(0, 'rgba(255,220,150,0.38)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let cw = Math.min(46, w * 0.07); drapes(c, 0, 0, cw, h, [96, 30, 62], [154, 58, 92], 18); drapes(c, w - cw, 0, cw, h, [96, 30, 62], [154, 58, 92], 18);
    let n = Math.round(w / 74), d = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgb(150,54,88)' : 'rgb(132,44,78)'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d, 0); c.quadraticCurveTo((i + 0.5) * d, 44, i * d, 0); c.fill(); c.strokeStyle = 'rgb(236,190,104)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * d, 1); c.quadraticCurveTo((i + 0.5) * d, 44, (i + 1) * d, 1); c.stroke(); }
  }
  image(theaterG, x, y);
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function glow(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.restore(); }   // やわらかい光
function limb(x, y, a1, a2, len, col, sw) {   // うで：肩 (x, y) から 2 本の棒。角度は画面の向き（0 = 右、π/2 = 下）。手の場所を返す
  let ex = x + len * Math.cos(a1), ey = y + len * Math.sin(a1), hx = ex + len * Math.cos(a2), hy = ey + len * Math.sin(a2); noFill(); stroke(...col); strokeWeight(sw); line(x, y, ex, ey); line(ex, ey, hx, hy); return [hx, hy];
}
function puppet(x, y, s, o) {            // 人形。(x, y) = 足もと、s = 高さ。o = { bot: ロボットか, look: 目 [−1〜1, −1〜1], turn: 首の左右 −1〜1, nod: 首の上下 −1〜1, armL, armR: [上うで, 前うで] の角度, talk: 口 0〜1, lamp: 光 0〜1, finger: 指を出す手 'L'・'R', col: 服の色, noArms: うでを描かない }
  o = o || {}; let bot = !!o.bot, look = o.look || [0, 0], turn = clampv(o.turn || 0, -1, 1), nod = clampv(o.nod || 0, -1, 1), col = o.col || (bot ? MINT : SPOT), skin = bot ? [234, 240, 232] : [250, 226, 178], dk = mixCol(col, INK, 0.45);
  let hw = s * 0.19, hy = y - s * 0.77 + nod * s * 0.02, hx = x + turn * s * 0.025, sy = y - s * 0.52, sw = s * 0.052;
  noStroke(); fill(30, 10, 30, 60); ellipse(x, y, s * 0.52, s * 0.07);
  let aL = o.armL || [2.2, 1.75], aR = o.armR || [0.94, 1.39], hands = [];
  let arm = (i) => { if (o.noArms) { hands[i] = [x, sy]; return; } let a = i ? aR : aL, h = limb(x + (i ? 1 : -1) * s * 0.1, sy, a[0], a[1], s * 0.17, dk, sw); hands[i] = h; noStroke(); fill(...skin); ellipse(h[0], h[1], s * 0.085, s * 0.085); if (o.finger === (i ? 'R' : 'L')) { stroke(...skin); strokeWeight(s * 0.026); line(h[0], h[1], h[0] + s * 0.085 * Math.cos(a[1]), h[1] + s * 0.085 * Math.sin(a[1])); } };
  let front = [aL, aR].map((a) => Math.sin(a[0]) + Math.sin(a[1]) < 0.9); front.forEach((f, i) => { if (!f) arm(i); });   // 上げた手は、体より手前に描く
  noStroke(); fill(...col); beginShape(); vertex(x - s * 0.1, y - s * 0.57); vertex(x + s * 0.1, y - s * 0.57); vertex(x + s * 0.21, y - s * 0.03); for (let i = 0; i <= 10; i++) vertex(x + s * (0.21 - 0.042 * i), y - s * (i % 2 ? 0 : 0.03)); vertex(x - s * 0.21, y - s * 0.03); endShape(CLOSE);
  fill(...mixCol(col, KAMI, 0.75)); for (let i = -2; i <= 2; i++) ellipse(x + i * s * 0.045, y - s * 0.555, s * 0.06, s * 0.06); fill(...dk); ellipse(x, y - s * 0.4, s * 0.026, s * 0.026); ellipse(x, y - s * 0.3, s * 0.026, s * 0.026);
  if (bot) { stroke(...dk); strokeWeight(s * 0.014); line(hx, hy - s * 0.15, hx, hy - s * 0.215); if (o.lamp) glow(hx, hy - s * 0.23, s * 0.16, o.lampCol || SPOT, 0.75 * o.lamp); noStroke(); fill(...mixCol([120, 96, 116], o.lampCol || SPOT, o.lamp || 0)); ellipse(hx, hy - s * 0.23, s * 0.055, s * 0.055); fill(...dk); rect(hx - hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); rect(hx + hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); fill(...skin); rect(hx - hw, hy - s * 0.155, hw * 2, s * 0.31, s * 0.09); }
  else { noStroke(); fill(...mixCol(col, INK, 0.62)); ellipse(hx, hy - s * 0.02, hw * 2.16, s * 0.37); fill(...skin); ellipse(hx + turn * s * 0.012, hy + s * 0.022, hw * 1.9, s * 0.305); }
  let fx = hx + turn * s * 0.075, fy = hy + nod * s * 0.045, eyes = [];
  for (let k of [-1, 1]) { let ex = fx + k * s * 0.075 * (1 - 0.18 * Math.abs(turn)), ey = fy - s * 0.012, er = s * 0.052; noStroke(); fill(255); stroke(...dk); strokeWeight(Math.max(1, s * 0.008)); ellipse(ex, ey, er * 2, er * 2.1); noStroke(); fill(...INK); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5, ey + clampv(look[1], -1, 1) * er * 0.5, er * 1.05, er * 1.05); fill(255); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5 - er * 0.18, ey + clampv(look[1], -1, 1) * er * 0.5 - er * 0.2, er * 0.3, er * 0.3); eyes.push([ex, ey]); }
  let t = clampv(o.talk || 0, 0, 1); noStroke(); if (bot) { for (let k = -2; k <= 2; k++) { fill(...mixCol([190, 196, 190], MINTD, t * (1 - Math.abs(k) * 0.2))); rect(fx + k * s * 0.024 - s * 0.008, fy + s * 0.082 - s * 0.012 - t * s * 0.014 * (2 - Math.abs(k)), s * 0.016, s * 0.024 + t * s * 0.028 * (2 - Math.abs(k)), 2); } }
  else { fill(...ROSED); ellipse(fx, fy + s * 0.092, s * 0.06, s * (0.014 + 0.05 * t)); fill(...ROSE, 90); ellipse(fx - s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); ellipse(fx + s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); }
  front.forEach((f, i) => { if (f) arm(i); });
  return { eye: [(eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]], handL: hands[0], handR: hands[1], head: [hx, hy] };
}
function headTop(x, y, r, headA, eyeA, col) {   // 上から見た頭：鼻の向き = 首、黒目の向き = 目（角度は画面の向き）
  push(); translate(x, y); noStroke(); fill(30, 10, 30, 60); ellipse(2, 4, r * 3.1, r * 2.2); push(); rotate(headA); fill(...mixCol(col, INK, 0.35)); rect(-r * 0.75, -r * 1.5, r * 1.2, r * 3, r * 0.6); fill(...col); ellipse(0, 0, r * 2, r * 2); triangle(r * 0.88, -r * 0.28, r * 0.88, r * 0.28, r * 1.32, 0); pop();
  for (let k of [-1, 1]) { let ex = r * 0.62 * Math.cos(headA) - k * r * 0.45 * Math.sin(headA), ey = r * 0.62 * Math.sin(headA) + k * r * 0.45 * Math.cos(headA); fill(255); ellipse(ex, ey, r * 0.62, r * 0.62); fill(...INK); ellipse(ex + r * 0.15 * Math.cos(eyeA), ey + r * 0.15 * Math.sin(eyeA), r * 0.32, r * 0.32); } pop();
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + w * 0.2, y + h - 2, x + w * 0.36, y + h - 2, x + w * 0.16, y + h + 13); if (side > 0) triangle(x + w * 0.64, y + h - 2, x + w * 0.8, y + h - 2, x + w * 0.84, y + h + 13); }   // ふきだし（side = しっぽ：−1 左下、1 右下）
function toy(kind, x, y, r, col) {       // 小さな物：0 丸　1 四角　2 三角　3 星
  stroke(...mixCol(col, INK, 0.5)); strokeWeight(Math.max(1, r * 0.1)); fill(...col); if (kind === 0) ellipse(x, y, r * 2, r * 2); else if (kind === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.16); else if (kind === 2) triangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); else { beginShape(); for (let i = 0; i < 10; i++) { let q = i % 2 ? r * 0.48 : r * 1.08; vertex(x + q * Math.sin((i * Math.PI) / 5), y - q * Math.cos((i * Math.PI) / 5)); } endShape(CLOSE); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SPOT : [214, 194, 208], 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
