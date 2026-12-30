// ============================================
// 04 指さしはどこ？ ─ 横から見た舞台。指した先は「肩から指先の線」か、「目から指先の線」か。2 つの線は指先で交わり、棚が遠いほど、大きくはなれる。
// この教材で決めた模型：合成の人は、目と指先と物が 1 直線になるように指す。手のゆれは角度で正規分布。だから棚での外れは、指先からの遠さに比例して広がる（円すい）。
// 2 つの線の食いちがい = 遠さ ×（目の線の傾き − うでの線の傾き）。ことばを 1 つ足すと、円すいの中の候補がしぼれる。
// ← → 棚までの遠さ　↑↓ 手のゆれ　L 読む線（うで・目）　W ことばを足す　棚の物をクリック：指す物　N もう 1 回　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const EYE04 = [0.05, 1.5], SHOULDER04 = [0, 1.25], REACH04 = 0.62;   // ★ 目と肩の場所（m。x は前、y は高さ）、うでの長さ
const COLS04 = 6, ROWS04 = 5, GAP04 = 0.3, LOW04 = 0.35, WORDOK04 = 0.95;   // 棚：横 6 × たて 5、間 0.3 m、いちばん下の高さ、ことばが正しく伝わる割合
const KIND04 = ['丸いの', '四角いの', '三角の', '星の'];
let far04, shake04, way04, word04, aim04, seed04, item04, slip04, clock04, rec04, box04 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { far04 = 2.4; shake04 = 2; way04 = 1; word04 = false; aim04 = 14; seed04 = 4; rngPush(44); item04 = rangeN(COLS04 * ROWS04).map(() => ({ kind: rndInt(4), tint: rndInt(4) })); rngPop(); seedRng(124); clock04 = 0; rec04 = []; point04(); }

// ---- 線の計算
function finger04(tx, ty) {              // 目と的 (tx, ty) を結ぶ線の上で、肩から REACH04 だけはなれた点 = 指先
  let dx = tx - EYE04[0], dy = ty - EYE04[1], L = Math.hypot(dx, dy); dx /= L; dy /= L; let ox = EYE04[0] - SHOULDER04[0], oy = EYE04[1] - SHOULDER04[1], b = ox * dx + oy * dy, c = ox * ox + oy * oy - REACH04 * REACH04, t = -b + Math.sqrt(b * b - c); return [EYE04[0] + t * dx, EYE04[1] + t * dy];
}
function reachWall04(from, f, x) { return f[1] + ((x - f[0]) * (f[1] - from[1])) / (f[0] - from[0]); }   // from → 指先 の線を、x のかべまでのばした高さ
function parallax04(f, x) { return (x - f[0]) * ((f[1] - EYE04[1]) / (f[0] - EYE04[0]) - (f[1] - SHOULDER04[1]) / (f[0] - SHOULDER04[0])); }   // 2 つの線の食いちがい（遠さに比例）
function cone04(f, x, deg) { return (x - f[0]) * Math.tan((deg * Math.PI) / 180); }   // 円すいの半径
function spot04(i) { return [((i % COLS04) - (COLS04 - 1) / 2) * GAP04, LOW04 + Math.floor(i / COLS04) * GAP04]; }   // 物の場所（横、高さ）
function believe04(hit, sd, word) {      // 指した先 hit と円すいの広がり sd、ことば word（形の番号か −1）から、物ごとの確率
  let e = item04.map((o, i) => { let p = spot04(i); return Math.log(word < 0 ? 1 : o.kind === word ? WORDOK04 : (1 - WORDOK04) / 3) - ((p[0] - hit[0]) ** 2 + (p[1] - hit[1]) ** 2) / (2 * sd * sd); }), m = Math.max(...e), p = e.map((v) => Math.exp(v - m)), t = sumOf(p); return p.map((v) => v / t);
}
function point04() { slip04 = [shake04 * randn(), shake04 * randn()]; clock04 = 0; let r = read04(); rec04.push(argMax(r.p) === aim04 ? 1 : 0); if (rec04.length > 60) rec04.shift(); }
function read04(far, slip, way, word, aim) {   // 1 回の指さしを読む
  far = far || far04; slip = slip || slip04; way = way === undefined ? way04 : way; aim = aim === undefined ? aim04 : aim; word = word === undefined ? word04 : word;
  let x = SHOULDER04[0] + REACH04 + far, t = spot04(aim), f = finger04(x, t[1]), D = x - f[0], T = Math.tan(Math.PI / 180), h = reachWall04(way ? EYE04 : SHOULDER04, f, x), hit = [t[0] + D * slip[0] * T, h + D * slip[1] * T], sd = Math.max(0.02, cone04(f, x, Math.max(0.3, shake04)));
  return { x, f, hit, sd, p: believe04(hit, sd, word ? item04[aim].kind : -1), eyeY: reachWall04(EYE04, f, x), armY: reachWall04(SHOULDER04, f, x) };
}

function draw() {
  clock04 += frameSec(); if (autoOn) { far04 = 2.6 + 1.6 * Math.sin(frameCount * 0.004); if (clock04 > 2.6) { aim04 = rndInt(item04.length); if (rndInt(2)) word04 = !word04; else way04 = 1 - way04; point04(); } }
  printBg(); hudTitle('指さしはどこ？', '← → 棚までの遠さ　↑↓ 手のゆれ　L 読む線（うで・目）　W ことばを足す　棚の物をクリック：指す物　N もう 1 回　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.57), H = height - 124, r = read04(); side04(30, 84, W, H * 0.62, r); graph04(30, 84 + H * 0.62 + 14, W, H * 0.38 - 14, r); shelf04(W + 46, 84, width - W - 76, H, r); autoBadge(); drawSelfTest();
}
function side04(x, y, w, h, r) {         // 横から見た図
  theater(x, y, w, h, 0.8); let k = Math.min((w - 215) / 5.6, (h * 0.8 - 60) / 1.75), ox = x + 150, oy = y + h * 0.88, P = (a, b) => [ox + a * k, oy - b * k], F = P(...r.f), E = P(...EYE04), S = P(...SHOULDER04), on = smooth01(clock04 / 0.5), wall = P(r.x, 0)[0];
  let c = drawingContext, top = P(r.x, r.hit[1] + 2 * r.sd), bot = P(r.x, r.hit[1] - 2 * r.sd); clipBox(x, y, w, h, 12, () => { noStroke(); fill(...MINT, 70 * on); triangle(F[0], F[1], top[0], top[1], bot[0], bot[1]); });
  noStroke(); fill(96, 58, 56); rect(wall, P(0, LOW04 + 4.6 * GAP04)[1], 14, 5.2 * GAP04 * k, 3); for (let j = 0; j < ROWS04; j++) { fill(...(Math.floor(aim04 / COLS04) === j ? SPOT : [190, 150, 120])); rect(wall - 8, P(0, LOW04 + j * GAP04)[1] - 5, 12, 10, 3); }
  noStroke(); fill(30, 10, 30, 60); ellipse(S[0], oy + 4, 92, 12); fill(...SPOT); beginShape(); vertex(S[0] - 14, S[1] - 6); vertex(S[0] + 14, S[1] - 6); vertex(S[0] + 34, oy); vertex(S[0] - 34, oy); endShape(CLOSE); fill(...mixCol(SPOT, INK, 0.62)); ellipse(E[0] - 13, E[1] - 3, 62, 62); fill(250, 226, 178); ellipse(E[0] - 7, E[1] + 2, 50, 50); fill(255); ellipse(E[0] + 4, E[1], 15, 17); fill(...INK); ellipse(E[0] + 7, E[1], 8, 8);
  let dash = (a, b, col, wd) => { c.setLineDash([8, 7]); stroke(...col); strokeWeight(wd); line(a[0], a[1], b[0], b[1]); c.setLineDash([]); }; dash(E, P(r.x, r.eyeY), [255, 236, 190], way04 ? 3 : 1.5); dash(S, P(r.x, r.armY), ROSE, way04 ? 1.5 : 3);
  let lp = limb(S[0], S[1], Math.atan2(F[1] - S[1], F[0] - S[0]), Math.atan2(F[1] - S[1], F[0] - S[0]), Math.hypot(F[0] - S[0], F[1] - S[1]) / 2, mixCol(SPOT, INK, 0.45), 9); noStroke(); fill(250, 226, 178); ellipse(lp[0], lp[1], 13, 13);
  let Y1 = P(0, r.eyeY)[1], Y2 = P(0, r.armY)[1]; stroke(...KAMI); strokeWeight(2); line(wall + 24, Y1, wall + 24, Y2); line(wall + 19, Y1, wall + 29, Y1); line(wall + 19, Y2, wall + 29, Y2); if (wall + 100 < x + w) say(fmtN(Math.abs(parallax04(r.f, r.x)), 2) + ' m', wall + 33, (Y1 + Y2) / 2 + 5, KAMI, 15);
  say('目 → 指先', E[0] - 40, E[1] - 42, [255, 236, 190], 13); say('肩 → 指先', S[0] - 92, S[1] + 52, [255, 170, 170], 13); say('指先から棚まで ' + fmtN(r.x - r.f[0], 1) + ' m', (F[0] + wall) / 2, y + h - 12, KAMI, 14, CENTER);
  if (word04) { bubble(x + 60, y + 40, 116, 34, [255, 252, 243], 0); say(KIND04[item04[aim04].kind] + '！', x + 118, y + 62, INK, 16, CENTER); }
}
function graph04(x, y, w, h, r) {
  sheet(x, y, w, h); let g = { x: x + 48, y: y + 34, w: w * 0.55, h: h - 78, x0: 0, x1: 5, y0: 0, y1: 2 }, xs = rangeN(26).map((i) => i / 5); plotAxes(g, '指先から棚までの遠さ（m）', '棚での外れ（m）', [0, 1, 2, 3, 4, 5], [0, 0.5, 1, 1.5, 2]);
  let f = r.f; drawCurve(g, xs.map((d) => cone04(f, f[0] + d, shake04)), MINTD, 3, xs); drawCurve(g, xs.map((d) => Math.abs(parallax04(f, f[0] + d))), ROSE, 3, xs); stroke(...LINEC); strokeWeight(2); drawCurve(g, xs.map(() => GAP04 / 2), [170, 150, 160], 1.5, xs); let D = r.x - f[0]; noStroke(); fill(...MINTD); ellipse(gX(g, D), gY(g, cone04(f, r.x, shake04)), 10, 10); fill(...ROSE); ellipse(gX(g, D), gY(g, Math.abs(parallax04(f, r.x))), 10, 10);
  let X = g.x + g.w + 26; legend(X, y + 40, [[MINTD, '手のゆれの広がり（68 %）'], [ROSE, '2 つの線の食いちがい'], [[170, 150, 160], '物の間の半分']]); sayBox('どちらも、遠さに比例する直線。線が灰色をこえると、となりの物とまちがえやすい。', X, y + 112, x + w - 20 - X, DIMC, 13); say('ゆれ ' + fmtN(shake04, 1) + ' 度', X, y + h - 14, INK, 14);
}
function shelf04(x, y, w, h, r) {        // 棚を正面から：確率と、指した先の円
  sheet(x, y, w, h, 'ロボットから見た棚'); say(way04 ? '目 → 指先 の線で読む' : '肩 → 指先 の線で読む', x + w - 16, y + 25, way04 ? SPOTD : ROSED, 14, RIGHT); let u = Math.min((w - 40) / (COLS04 * GAP04), (h - 210) / (ROWS04 * GAP04 + 0.1)), cx = x + w / 2, by = y + 48 + ROWS04 * GAP04 * u, P = (p) => [cx + p[0] * u, by - (p[1] - LOW04 + GAP04 / 2) * u], cols = [SPOT, ROSE, SORA, [240, 226, 190]]; box04 = [];
  noStroke(); fill(112, 70, 62); rect(cx - 3 * GAP04 * u - 6, y + 42, 6 * GAP04 * u + 12, ROWS04 * GAP04 * u + 12, 6); let b = argMax(r.p);
  item04.forEach((o, i) => { let q = P(spot04(i)), s = GAP04 * u, v = r.p[i]; noStroke(); fill(...mixCol([142, 96, 82], MINT, Math.sqrt(v))); rect(q[0] - s / 2 + 2, q[1] - s / 2 + 2, s - 4, s - 4, 4); toy(o.kind, q[0], q[1] - 3, s * 0.24, cols[o.tint]); if (v > 0.03) say(Math.round(v * 100) + '', q[0] + s / 2 - 6, q[1] + s / 2 - 6, v > 0.3 ? INK : KAMI, 12, RIGHT); if (i === aim04) { noFill(); stroke(...SPOT); strokeWeight(3); rect(q[0] - s / 2 + 2, q[1] - s / 2 + 2, s - 4, s - 4, 4); } if (i === b) { noFill(); stroke(...MINT); strokeWeight(3); drawingContext.setLineDash([5, 5]); rect(q[0] - s / 2 + 6, q[1] - s / 2 + 6, s - 12, s - 12, 3); drawingContext.setLineDash([]); } box04.push([q[0] - s / 2, q[1] - s / 2, s, s]); });
  let H = P(r.hit); clipBox(cx - 3 * GAP04 * u - 6, y + 42, 6 * GAP04 * u + 12, ROWS04 * GAP04 * u + 12, 6, () => { noFill(); stroke(255, 255, 255, 220); strokeWeight(2); ellipse(H[0], H[1], 2 * r.sd * u, 2 * r.sd * u); ellipse(H[0], H[1], 4 * r.sd * u, 4 * r.sd * u); line(H[0] - 7, H[1], H[0] + 7, H[1]); line(H[0], H[1] - 7, H[0], H[1] + 7); });
  let Y = by + 44, X = x + 16, ok = b === aim04; say('黄色：指した物　ミントの点線：ロボットの答え', X, Y, DIMC, 13); say(ok ? '当たり　' + Math.round(r.p[b] * 100) + ' %' : 'はずれ　本当の物は ' + Math.round(r.p[aim04] * 100) + ' %', X, Y + 28, ok ? MINTD : ROSED, 17); say('最近 ' + rec04.length + ' 回の当たり ' + Math.round(meanOf(rec04) * 100) + ' %', X, Y + 54, INK, 14);
  if (y + h - Y > 120) sayBox('肩の線で読むと、遠い棚では、いつも同じ向き（指した物より上）に外れる。ゆれではないので、何度くり返しても直らない。「' + KIND04[item04[aim04].kind] + '」と足すと、近くの別の形が消える。', X, Y + 82, w - 32, DIMC, 13);
}
function mousePressed() { let i = box04.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) { aim04 = i; autoOn = false; point04(); } return false; }
function keyPressed() {
  if (commonKey('pointing', restart04)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) far04 = clampv(far04 + (key === RIGHT_ARROW ? 0.3 : -0.3), 0.6, 4.4); else if (key === UP_ARROW || key === DOWN_ARROW) { shake04 = clampv(shake04 + (key === UP_ARROW ? 0.5 : -0.5), 0, 8); rec04 = []; point04(); }
  else if (key === 'l' || key === 'L') { way04 = 1 - way04; rec04 = []; } else if (key === 'w' || key === 'W') { word04 = !word04; rec04 = []; } else if (key === 'n' || key === 'N') point04(); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. ↓ でゆれを 0 にして、L で線を切りかえよう。遠さ何 m で、となりの段とまちがえる？
// 2. → でいちばん遠くへ。W でことばを足す前とあとで、候補はいくつになる？
// 3. 目と同じ高さの物を指すとき、2 つの線はどうなる？　低い物では？
// 4. ★ EYE04 と SHOULDER04 の高さを近づけると、食いちがいはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(9); item04 = rangeN(COLS04 * ROWS04).map(() => ({ kind: rndInt(4), tint: 0 })); shake04 = 2; let line3 = true, par = true, tip = true, one = true, prop = true;
  for (let i = 0; i < 200; i++) {
    let ty = rndRange(0.3, 1.9), x = rndRange(1.2, 5), f = finger04(x, ty), d = x - f[0]; if (!near(reachWall04(EYE04, f, x), ty, 1e-9)) line3 = false; if (!near(Math.hypot(f[0] - SHOULDER04[0], f[1] - SHOULDER04[1]), REACH04, 1e-9)) tip = false; if (!near(reachWall04(EYE04, f, x) - reachWall04(SHOULDER04, f, x), parallax04(f, x), 1e-9)) par = false;
    if (!near(cone04(f, f[0] + 2 * d, 3), 2 * cone04(f, f[0] + d, 3), 1e-9) || !near(parallax04(f, f[0] + 2 * d), 2 * parallax04(f, f[0] + d), 1e-9)) prop = false; let p = believe04([rndRange(-1, 1), rndRange(0, 2)], rndRange(0.05, 1), rndInt(5) - 1); if (!near(sumOf(p), 1, 1e-9)) one = false;
  }
  check('目・指先・物は 1 直線で、うでの長さはいつも同じ', line3 && tip); check('2 つの線の食いちがい = 遠さ × 傾きの差（式と、線をのばした答え）', par); check('同じ角度のまま遠さを 2 倍にすると、広がりも食いちがいも 2 倍', prop); check('物ごとの確率の合計は 1', one);
  let trial = (far, way, word) => { let ok = 0; rngPush(17); for (let i = 0; i < 400; i++) { let a = rndInt(item04.length), s = [2 * randn(), 2 * randn()]; if (argMax(read04(far, s, way, word, a).p) === a) ok++; } rngPop(); return ok / 400; }, E = [1, 2.4, 4.4].map((d) => trial(d, 1, false)), A = trial(3, 0, false), B = trial(3, 1, false);
  check('遠いほど、当たる割合は下がる', E[0] > E[1] && E[1] > E[2] + 0.05); check('目の線で指す人を、肩の線で読むと、当たりにくい', B > A + 0.2); check('ことばを足すと、当たる割合が上がる', trial(4.4, 1, true) > E[2] + 0.1);
  let v = []; for (let i = 0; i < 3000; i++) { let r = read04(3, [2 * randn(), 0], 1, false, 14); v.push(r.hit[0] - spot04(14)[0]); } let q = read04(3, [0, 0], 1, false, 14); check('くじで指した外れのばらつきは、円すいの広がりと合う（±6 %）', near(rmsOf(v), q.sd, 0.06 * q.sd)); rngPop(); reportSelfTest();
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
