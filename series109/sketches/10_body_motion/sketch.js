// ============================================
// 10 歩き方の気分 ─ 13 個の点だけの、歩く人。速さ・はずみ・前かがみ・うでのふりを変えると、印象が変わる。
// 足は地面をすべらない：足が地面についている間、足の点は世界の中で止まっている（そうなるように体を進める）。
// 1〜4 見本　← → 歩幅　↑↓ 歩数の速さ　Z X 前かがみ　B M はずみ　V 線でつなぐ　C 点の場所をまぜる　A 自動　R 最初から　S 保存
// （歩き方 → 印象 の対応は、この教材で決めた模型。本人がどんな気持ちで歩いているかは、歩き方からは分からない）
// ============================================

const DUTY10 = 0.62;                     // 1 周期のうち、足が地面についている割合
const PRE10 = [                          // ★ 見本：[ことば, 歩幅の半分, 1 秒の周期の数, はずみ, 前かがみ [rad], うでのふり]
  ['ふつうに', [0.25, 0.9, 0.5, 0.04, 0.5]], ['はずむように', [0.29, 1.05, 1, -0.05, 0.9]], ['とぼとぼと', [0.14, 0.6, 0.1, 0.34, 0.12]], ['せかせかと', [0.27, 1.45, 0.35, 0.16, 0.6]],
];
const LOOK10 = [                         // ★ 印象の模型：[左のことば, 右のことば, 切片, 歩幅, 速さ, はずみ, 前かがみ, うでのふり]
  ['しょんぼりに見える', '元気に見える', [-1.6, 2, 0.5, 0.8, -2.4, 0.6]], ['のんびりに見える', 'いそいで見える', [-2.4, 2, 1.9, -0.2, 0.9, 0.2]],
];
let cur10 = [], aim10 = [], pre10 = 0, ph10 = 0, way10 = 0, bone10 = true, mixUp10 = false, tm10 = 0, off10 = [], fit10 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); fit10 = panel10(40, 120, 3); seedRng(10); for (let i = 0; i < 13; i++) off10.push([rndRange(-0.55, 0.55), rndRange(-0.75, 0.75)]); reset10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset10() { pre10 = 0; aim10 = PRE10[0][1].slice(); cur10 = aim10.slice(); ph10 = 0; way10 = 0; bone10 = true; mixUp10 = false; tm10 = 0; }
function foot10(ph, half) {              // 足首の場所（腰から見て）。ついている間は一定の速さで後ろへ、あとは持ち上げて前へ
  let p = ph - Math.floor(ph); if (p < DUTY10) return [half * (1 - (2 * p) / DUTY10), 0];
  let u = (p - DUTY10) / (1 - DUTY10), s = 0.5 - 0.5 * Math.cos(Math.PI * u); return [half * (2 * s - 1), 0.32 * half * Math.sin(Math.PI * u) ** 2];
}
function strideOf10(half) { return (2 * half) / DUTY10; }   // 1 周期に進む長さ（足が止まって見えるための条件）
function pose10(ph, q) {                 // 13 個の点（足の長さを 1 とする。x 前、y 上）
  let [half, , bou, lean, arm] = q, h0 = Math.min(0.955 + 0.03 * bou * Math.cos(4 * Math.PI * (ph - DUTY10 / 2)), Math.sqrt(0.996 - half * half)), hip = [0, h0], o = [], tr = 0.62, up = (d) => [hip[0] + d * Math.sin(lean), hip[1] + d * Math.cos(lean)];
  o.push(up(tr + 0.3)); let sh = up(tr);
  for (let k = 0; k < 2; k++) {
    let a = arm * 0.75 * Math.cos(2 * Math.PI * (ph + 0.5 * k)) * -1 + lean * 0.4, e = a + 0.25 + 0.5 * arm * Math.max(0, Math.sin(a) + 0.4), el = [sh[0] + 0.32 * Math.sin(a), sh[1] - 0.32 * Math.cos(a)], wr = [el[0] + 0.3 * Math.sin(e), el[1] - 0.3 * Math.cos(e)];
    let f = foot10(ph + 0.5 * k, half), dx = f[0] - hip[0], dy = f[1] - hip[1], L = Math.min(0.9999, Math.hypot(dx, dy)), th = Math.acos(clampv(L, 0, 1)), b = Math.atan2(dx, -dy) + th, kn = [hip[0] + 0.5 * Math.sin(b), hip[1] - 0.5 * Math.cos(b)];   // ひざ：太ももとすねの長さ 0.5 ずつの三角形
    o.push(sh, el, wr, hip, kn, f);
  }
  return o;
}
const BONES10 = [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6], [7, 8], [8, 9], [10, 11], [11, 12]];
function look10(q, w) { return clampv(w[0] + w[1] * q[0] * 4 + w[2] * q[1] + w[3] * q[2] + w[4] * q[3] * 1.6 + w[5] * q[4], -3, 3); }
function panel10(n, m, seed) {           // 合成の評価者 n 人 × 歩き方 m 個 →「元気に見える」の重みを、回帰で取りもどす
  rngPush(seed); let X = [], y = [], w = LOOK10[0][2]; for (let i = 0; i < m; i++) { let q = [rndRange(0.12, 0.3), rndRange(0.5, 1.5), rnd(), rndRange(-0.05, 0.4), rnd()], s = 0, t = w[0] + w[1] * q[0] * 4 + w[2] * q[1] + w[3] * q[2] + w[4] * q[3] * 1.6 + w[5] * q[4]; for (let k = 0; k < n; k++) s += t + 0.9 * randn(); X.push([1, q[0] * 4, q[1], q[2], q[3] * 1.6, q[4]]); y.push(s / n); } rngPop(); return lsFit(X, y);
}

function draw() {
  duskBg(); let dt = frameDt(); if (autoOn) { tm10 += dt; if (tm10 > 5) { tm10 = 0; pre10 = (pre10 + 1) % 4; aim10 = PRE10[pre10][1].slice(); if (pre10 === 0) mixUp10 = !mixUp10; } }
  for (let i = 0; i < 5; i++) cur10[i] += (aim10[i] - cur10[i]) * Math.min(1, dt * 3); ph10 += dt * cur10[1]; way10 += dt * cur10[1] * strideOf10(cur10[0]);
  let nm = PRE10.find((p) => p[1].every((v, i) => Math.abs(v - aim10[i]) < 1e-9));
  hudTitle('歩き方の気分：13 個の点だけで', '1〜4 見本　← → 歩幅　↑↓ 速さ　Z X 前かがみ　B M はずみ　V 線でつなぐ　C 点の場所をまぜる　A 自動　R 最初から　S 保存');
  let w = width * 0.62, gy = height - 170, s = Math.min((height - 330) / 1.95, w * 0.3), cx = 40 + w * 0.48; drawingContext.save(); drawingContext.beginPath(); drawingContext.roundRect(40, 100, w, height - 190, 16); drawingContext.clip();
  noStroke(); fill(34, 26, 62); rect(40, 100, w, height - 190); glowAt(40 + w * 0.75, gy, s * 1.6, CORAL, 0.35); glowAt(40 + w * 0.2, gy, s * 1.2, LILAC, 0.25); fill(26, 20, 48); rect(40, gy + 8, w, 200);
  for (let i = -2; i < 7; i++) { let gap = 1.6, x = cx + (i * gap - (way10 % gap)) * s; stroke(80, 64, 110); strokeWeight(4); line(x, gy + 8, x, gy - 1.25 * s); let on = [AMBERC, CORAL][Math.abs(Math.floor(way10 / gap) + i) % 2]; glowAt(x, gy - 1.3 * s, 64, on, 0.55); noStroke(); fill(...on); ellipse(x, gy - 1.3 * s, 26, 34); }   // 道の灯り：進んだ分だけ後ろへ
  let p = pose10(ph10, cur10), at = (i) => { let o = mixUp10 ? off10[i] : [0, 0], q = p[i]; return [cx + (q[0] + o[0]) * s, gy - (q[1] + o[1]) * s * (mixUp10 ? 0.86 : 1)]; };
  if (bone10 && !mixUp10) { strokeWeight(3); for (let [a, b] of BONES10) { let u = at(a), v = at(b); stroke(...CREAM, a > 6 ? 50 : 90); line(u[0], u[1], v[0], v[1]); } }
  p.forEach((q, i) => { let a = at(i); glowAt(a[0], a[1], i ? 24 : 40, i > 6 ? SKYC : AMBERC, 0.7); noStroke(); fill(...(i > 6 ? [190, 214, 236] : [255, 236, 200])); circle(a[0], a[1], i ? 11 : 24); }); drawingContext.restore();
  note(mixUp10 ? '点の場所をまぜた：1 つ 1 つの動きは同じなのに、人に見えにくい' : nm ? '「' + nm[0] + '」' : '自分で決めた歩き方', 60, 132, CREAM, 20);
  // ---- 右
  let x0 = w + 80, rw = width - x0 - 40, rows = [['歩幅（1 歩の長さ ÷ 足の長さ）', strideOf10(cur10[0]) / 2, 0.55], ['1 秒の歩数', 2 * cur10[1], 3.4], ['はずみ', cur10[2], 1], ['前かがみ [度]', (cur10[3] * 180) / Math.PI, 28], ['うでのふり', cur10[4], 1]];
  rows.forEach((r, i) => { let y = 122 + i * 40; note(r[0], x0, y, DIMC, 14); noteR(fmtN(r[1], 2), x0 + rw, y, CREAM, 14); noStroke(); fill(...LINEC); rect(x0, y + 8, rw, 7, 4); fill(...AMBERC); rect(x0, y + 8, Math.max(2, rw * clampv(r[1] / r[2], 0, 1)), 7, 4); });
  note('印象（この教材で決めた模型）', x0, 346, CREAM, 15); LOOK10.forEach((l, k) => { let y = 396 + k * 60, v = look10(cur10, l[2]) / 3, px = x0 + rw * (0.5 + 0.5 * v); note(l[0], x0, y - 14, DIMC, 13); noteR(l[1], x0 + rw, y - 14, DIMC, 13); noStroke(); fill(...LINEC); rect(x0, y - 3, rw, 6, 3); glowAt(px, y, 28, CORAL, 0.6); fill(...CORAL); circle(px, y, 16); });
  let y3 = 508; note('「元気に見える」の重み：40 人の合成の評価から', x0, y3, CREAM, 14); ['歩幅', '速さ', 'はずみ', '前かがみ', 'うで'].forEach((n5, i) => { let y = y3 + 26 + i * 25, u = rw * 0.13, mid = x0 + rw * 0.52, a = LOOK10[0][2][i + 1], b = fit10[i + 1]; note(n5, x0, y, DIMC, 13); noStroke(); fill(...LILAC); rect(Math.min(mid, mid + b * u), y - 11, Math.abs(b * u), 11, 2); stroke(...CREAM); strokeWeight(2); line(mid + a * u, y - 14, mid + a * u, y + 3); });
  note('棒 = 取りもどした値　白い線 = 植えた値', x0, y3 + 156, DIMC, 12); note('見る人の印象であって、歩いている人の気持ちではない', x0, height - 100, AMBERC, 13); note('足のついている間、足の点は道の上で止まっている（すべらない）。奥の足とうでは空色', 44, height - 66, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { pre10 = (pre10 + 1) % 4; aim10 = PRE10[pre10][1].slice(); autoOn = false; }
function keyPressed() {
  if (commonKey('body_motion', reset10)) return false;
  let mv = (i, d, a, b) => { aim10[i] = clampv(aim10[i] + d, a, b); autoOn = false; };
  if (/^[1-4]$/.test(key)) { pre10 = +key - 1; aim10 = PRE10[pre10][1].slice(); autoOn = false; }
  if (key === LEFT_ARROW) mv(0, -0.02, 0.06, 0.31);
  if (key === RIGHT_ARROW) mv(0, 0.02, 0.06, 0.31);
  if (key === UP_ARROW) mv(1, 0.1, 0.3, 1.7);
  if (key === DOWN_ARROW) mv(1, -0.1, 0.3, 1.7);
  if (key === 'z' || key === 'Z') mv(3, -0.04, -0.15, 0.5);
  if (key === 'x' || key === 'X') mv(3, 0.04, -0.15, 0.5);
  if (key === 'b' || key === 'B') mv(2, -0.1, 0, 1);
  if (key === 'm' || key === 'M') mv(2, 0.1, 0, 1);
  if (key === 'v' || key === 'V') bone10 = !bone10;
  if (key === 'c' || key === 'C') { mixUp10 = !mixUp10; autoOn = false; }
  return false;
}

// やってみよう
// 1. V で線を消して、13 個の点だけにしよう。止まっているときと、動いているときで、見え方はどうちがう？
// 2. 「ふつうに」から、前かがみ（X）だけをかえよう。歩幅も速さも同じなのに、印象はどう動く？
// 3. C で点の場所をまぜると、1 つ 1 つの動きは同じなのに、人に見える？
// 4. つかれている人、荷物が重い人、足もとを見ている人。「しょんぼり」以外に、同じ歩き方になる理由は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let q = PRE10[0][1], a = pose10(0.13, q), b = pose10(1.13, q); check('1 周期たつと、13 個の点はすべて元の場所（体から見て）にもどる', a.length === 13 && a.every((p, i) => near(p[0], b[i][0], 1e-9) && near(p[1], b[i][1], 1e-9)));
  let jump = 0; for (let i = 0; i < 2000; i++) { let u = pose10(i / 2000, q), v = pose10((i + 1) / 2000, q); u.forEach((p, k) => (jump = Math.max(jump, Math.hypot(p[0] - v[k][0], p[1] - v[k][1])))); } check('動きはどこでもつながっている（1/2000 周期で 0.01 より大きく飛ばない）', jump < 0.01 && jump > 1e-4);
  let slip = (h) => { let w0 = null, m = 0; for (let i = 1; i < 60; i++) { let p = (i / 60) * DUTY10, x = foot10(p, h)[0] + p * strideOf10(h); if (w0 === null) w0 = x; m = Math.max(m, Math.abs(x - w0)); } return m; }; check('足が地面についている間、足は世界の中で動かない（すべらない）', slip(0.25) < 1e-12 && slip(0.14) < 1e-12);
  let stepLen = (pp) => { let land = (k) => { let ph = 1 - 0.5 * k; return pose10(ph, pp)[6 + 6 * k][0] + ph * strideOf10(pp[0]); }; return Math.abs(land(0) - land(1)); }, bent = q.slice(); bent[3] = 0.4; let long = q.slice(); long[0] = 0.3;
  check('前かがみだけをかえても、1 歩の長さは同じ。頭の場所は変わる', near(stepLen(bent), stepLen(q), 1e-9) && near(stepLen(q), strideOf10(q[0]) / 2, 1e-9) && Math.abs(pose10(0.1, bent)[0][0] - pose10(0.1, q)[0][0]) > 0.2 && stepLen(long) > stepLen(q) + 0.05);
  let ok = true; for (let e of PRE10) for (let i = 0; i < 100; i++) { let p = pose10(i / 100, e[1]); for (let [u, v, l] of [[4, 5, 0.5], [5, 6, 0.5], [1, 2, 0.32], [2, 3, 0.3], [11, 12, 0.5]]) if (!near(Math.hypot(p[u][0] - p[v][0], p[u][1] - p[v][1]), l, 2e-3)) ok = false; if (p[6][1] < -1e-9 || p[5][0] < -0.6) ok = false; } check('太もも・すね・うでの長さは、いつも変わらない', ok);
  let v0 = look10(PRE10[1][1], LOOK10[0][2]), v1 = look10(PRE10[2][1], LOOK10[0][2]); check('模型では「はずむように」が「とぼとぼと」より元気に見える', v0 > v1 + 2);
  let f = panel10(40, 120, 3), w = LOOK10[0][2]; check('合成の評価 40 人 × 120 の歩き方から、植えた重みがもどる', f.slice(1).every((v, i) => Math.abs(v - w[i + 1]) < 0.25) && Math.abs(w[4]) > 1); reportSelfTest();
}

// ==================================================
// ここから下は「感情の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夕暮れと灯り：すみれ色の空、こはく・さんご・うすい空色）
const NIGHT = [30, 24, 54], DUSK = [74, 48, 92];         // 背景の上と下
const CREAM = [250, 241, 228];           // 文字
const AMBERC = [255, 192, 96], CORAL = [255, 134, 116], SKYC = [150, 204, 242], LILAC = [190, 160, 232], OKC = [150, 224, 180], BADC = [255, 110, 110];
const DIMC = [196, 184, 210], PANEL = [44, 35, 72], LINEC = [100, 86, 130];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(p, q, t) { t = clampv(t, 0, 1); return [0, 1, 2].map((i) => mixv(p[i], q[i], t)); }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...CREAM); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(x, y, w, h, 10); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function duskBg() {                      // 夕暮れの空（たてのグラデーション）
  let c = drawingContext, g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, 'rgb(' + NIGHT + ')'); g.addColorStop(1, 'rgb(' + DUSK + ')'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function glowAt(x, y, r, col, a) {       // ぼんやり光る円（a は 0〜1）
  if (!(r > 0.5) || !(a > 0)) return; let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r), s = col.map((v) => Math.round(v)).join(',');
  g.addColorStop(0, 'rgba(' + s + ',' + clampv(a, 0, 1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + s + ',0)'); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();   // save / restore：p5 の塗りの設定をこわさない
}
function moodCol(v) { return v >= 0 ? mixCol([222, 210, 226], AMBERC, v) : mixCol([222, 210, 226], SKYC, -v); }   // −1（空色）〜 +1（こはく色）。色の意味は、この教材の決めごと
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
// ---- 統計の小さな道具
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
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
}
function eigSym(m) {                     // 対称行列の固有値と固有ベクトル（ヤコビ法）→ 大きい順の [{ val, vec }, …]
  let n = m.length, a = m.map((r) => r.slice()), v = a.map((r, i) => r.map((_, j) => (i === j ? 1 : 0)));
  for (let sw = 0; sw < 60; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-20) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  return a.map((r, i) => ({ val: r[i], vec: v.map((u) => u[i]) })).sort((p, q) => q.val - p.val);
}
function normCdf(z) {                    // 標準正規分布の累積確率（誤差 1.5e-7 以下の近似式）
  let t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp((-z * z) / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { note(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', 30, height - 14, autoOn ? AMBERC : DIMC, 13); }
function frameDt() { return Math.min(0.05, deltaTime / 1000); }                    // 1 コマの時間 [秒]
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
