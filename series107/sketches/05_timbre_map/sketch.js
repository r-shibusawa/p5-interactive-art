// ============================================
// 05 音色の地図 ─ 「どれくらい似ていないか」だけを聞いて、10 個の合成楽器の地図を作る（多次元尺度構成法 MDS）。
// 合成の評価者は、立ち上がり（対数）と明るさ（重心、バーク）の 2 つで音を聞きわける、と決めてある（植えつけた答え）。
// 評価者には方向や軸を聞いていないのに、似ていない度合いの表だけから、2 本の軸の地図がもどってくるかを見る。
// ← → 評価者の人数　↑↓ 答えのばらつき　N 評価者を入れかえる　P 向きをそろえる／MDS そのまま　クリック 鳴らす　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const FS05 = 11025, LEN05 = 8192;
const INS05 = [                          // ★ 合成楽器の設計図：[名前, 立ち上がり 秒, 倍音の弱まり方, 消える速さ 秒（0 = のびる音）]
  ['ふえ風', 0.22, 0.2, 0], ['オルガン風', 0.03, 0.55, 0], ['すり弦風', 0.2, 0.68, 0], ['ラッパ風', 0.07, 0.84, 0], ['はじき弦風', 0.005, 0.66, 0.3],
  ['木の打音風', 0.005, 0.15, 0.15], ['ハープ風', 0.016, 0.5, 0.45], ['金属弦風', 0.006, 0.9, 0.4], ['声の「う」風', 0.08, 0.32, 0], ['あらい弦風', 0.16, 0.92, 0],
];
const RATERS05 = [1, 2, 4, 8, 16, 32, 60];
let snd05 = [], desc05 = [], nr05 = 1, noi05 = 0.6, seed05 = 1, fit05 = null, pos05 = [], alig05 = true, pick05 = 0, mate05 = 1, t05 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); restart05();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { nr05 = 1; noi05 = 0.6; seed05 = 1; alig05 = true; pick05 = 0; pos05 = []; t05 = nowS() + 2.5; renew05(); }
function wave05(p) { let x = new Float64Array(LEN05), am = [], n = 12; for (let k = 0; k < n; k++) am.push(Math.pow(p[2], k)); let tot = sumOf(am); for (let i = 0; i < LEN05; i++) { let t = i / FS05, e = t < p[1] ? t / p[1] : p[3] ? Math.exp(-(t - p[1]) / p[3]) : 1, v = 0; for (let k = 0; k < n; k++) v += am[k] * Math.sin(2 * Math.PI * 330 * (k + 1) * t); x[i] = (0.6 * e * v) / tot; } return x; }
function build05() {                     // 波を作り、波そのものから 2 つの数をはかって、平均 0・標準偏差 1 にそろえる
  snd05 = INS05.map(wave05); let raw = snd05.map((x) => [-Math.log10(Math.max(0.002, attackOf(envRms(x, FS05, 0.002, 0.006), 0.002))), barkOf(centroidOf(powerSpec(x, FS05)))]);
  let z = (k) => { let c = raw.map((r) => r[k]), m = meanOf(c), s = Math.sqrt(varOf(c)); return c.map((v) => (v - m) / s); }, a = z(0), b = z(1); desc05 = a.map((v, i) => [v, b[i]]);
}
function panel05(nr, noi, seed) {        // nr 人の評価者の、似ていない度合いの表の平均。人によって 2 つの軸の重みが少しちがう
  let n = desc05.length, m = desc05.map(() => new Array(n).fill(0)); rngPush(5000 + seed);
  for (let r = 0; r < nr; r++) { let w1 = 1 + 0.2 * randn(), w2 = 1 + 0.2 * randn(); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let d = Math.max(0, Math.hypot(w1 * (desc05[i][0] - desc05[j][0]), w2 * (desc05[i][1] - desc05[j][1])) + noi * randn()); m[i][j] += d / nr; m[j][i] = m[i][j]; } }
  rngPop(); return m;
}
function renew05() { let dm = panel05(nr05, noi05, seed05), q = mdsMap(dm); fit05 = { dm, raw: q.pts, vals: q.vals, al: procrustes(q.pts, desc05) }; }
function shape05(i, x, y, r, on) {       // 音色の形：明るい音ほどとがり、立ち上がりがゆっくりなほど、ふちがぼける
  let [sh, br] = desc05[i], col = mixCol(MIST, ROSE, 0.5 + br * 0.33), soft = clampv(0.5 - sh * 0.5, 0, 1), c = drawingContext, k = 7 + (i % 4); c.save(); c.shadowColor = `rgb(${col.map(Math.round)})`; c.shadowBlur = 6 + 34 * soft;
  c.fillStyle = `rgba(${col.map(Math.round)},${on ? 1 : 0.82})`; c.beginPath(); for (let q = 0; q <= 120; q++) { let a = (2 * Math.PI * q) / 120, s = r * (1 + (0.06 + 0.2 * clampv(0.5 + br * 0.4, 0, 1)) * (Math.pow(Math.abs(Math.cos((k * a) / 2)), 3) * 2 - 0.8)); q ? c.lineTo(x + s * Math.cos(a), y + s * Math.sin(a)) : c.moveTo(x + s, y); } c.closePath(); c.fill(); c.restore();
  if (on) { noFill(); stroke(...INK); strokeWeight(1.5); ellipse(x, y, r * 3, r * 3); }
}
function spot05(i, g) { let p = pos05[i]; return [gX(g, p[0]), gY(g, p[1])]; }
function area05() { return { x: 60, y: 104, w: width * 0.58, h: height - 190, x0: -2.6, x1: 2.6, y0: -2.4, y1: 2.4 }; }

function draw() {
  hallBg();
  hudTitle('音色の地図', '← → 評価者の人数　↑↓ ばらつき　N 入れかえる　P 向きをそろえる／そのまま　クリック 鳴らす　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn && nowS() > t05) { t05 = nowS() + 2; let k = RATERS05.indexOf(nr05); if (k < RATERS05.length - 1) { nr05 = RATERS05[k + 1]; renew05(); } else if (nowS() > 0 && (pick05 + 1) % 10 === 0) { nr05 = 1; seed05++; renew05(); } pick05 = (pick05 + 1) % 10; near05(); play05(); }
  let g = area05(), tg = alig05 ? fit05.al.pts : fit05.raw, k = 1 - Math.exp(-deltaTime / 260); if (!pos05.length) pos05 = tg.map((p) => p.slice()); pos05.forEach((p, i) => { p[0] += (tg[i][0] - p[0]) * k; p[1] += (tg[i][1] - p[1]) * k; });
  panelBox(g.x, g.y, g.w, g.h); stroke(...LINEC); strokeWeight(1); line(gX(g, 0), g.y, gX(g, 0), g.y + g.h); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  if (alig05) { say('立ち上がりが速い →', g.x + g.w - 14, gY(g, 0) - 8, DIMC, 13, RIGHT); say('↑ 明るい', gX(g, 0) + 8, g.y + 22, DIMC, 13); desc05.forEach((d, i) => { let a = [gX(g, d[0]), gY(g, d[1])], b = spot05(i, g); stroke(...BRASS, 150); strokeWeight(1); line(a[0], a[1], b[0], b[1]); noFill(); ellipse(a[0], a[1], 11, 11); }); }
  else say('MDS の答えには、決まった向きがない（回しても裏返しても、距離は同じ）', g.x + 16, g.y + 24, DIMC, 13);
  let A = spot05(pick05, g), B = spot05(mate05, g); stroke(...INK, 170); strokeWeight(2); drawingContext.setLineDash([4, 5]); line(...A, ...B); drawingContext.setLineDash([]);
  desc05.forEach((_, i) => { let p = spot05(i, g); shape05(i, p[0], p[1], 15, i === pick05); say(INS05[i][0], p[0], p[1] + 38, i === pick05 || i === mate05 ? INK : DIMC, 13, CENTER); });
  // ---- 右：似ていない度合いの表（明るいほど似ている）
  let rx = g.x + g.w + 40, rw = Math.min(width - rx - 34, height * 0.42), cs = rw / 10, ry = 128; say('似ていない度合いの表（合成の評価データ、' + nr05 + ' 人の平均）', rx, ry - 14, INK, 14);
  noStroke(); for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { let v = fit05.dm[i][j] / 4, c = i === j ? HALL : mixCol(BRASS, [58, 32, 74], Math.min(1, v * 1.1)); fill(...c); rect(rx + j * cs + 1, ry + i * cs + 1, cs - 2, cs - 2, 4); }
  noFill(); stroke(...INK); strokeWeight(2); rect(rx + mate05 * cs, ry + pick05 * cs, cs, cs, 5); rect(rx + pick05 * cs, ry + mate05 * cs, cs, cs, 5);
  let y = ry + rw + 30; say(INS05[pick05][0] + ' と ' + INS05[mate05][0] + '：' + fmtN(fit05.dm[pick05][mate05], 2) + '（いちばん似ている組）', rx, y, INK, 14);
  say('答えのばらつき ' + fmtN(noi05, 1) + '　評価者 ' + nr05 + ' 人', rx, y + 28, DIMC, 14); say('設計図とのずれ ' + fmtN(fit05.al.res, 3), rx, y + 58, BRASS, 18); say('0 = 形がぴったり同じ（回転・裏返し・拡大をのぞく）', rx, y + 78, DIMC, 12);
  let vs = fit05.vals.slice(0, 6), mx = Math.max(vs[0], 1e-9); say('固有値：大きいものが 2 つ = 地図は 2 次元', rx, y + 108, DIMC, 13); vs.forEach((v, i) => { noStroke(); fill(...(i < 2 ? ROSE : PLUM)); let hh = 54 * clampv(v / mx, 0, 1); rect(rx + i * 40, y + 176 - hh, 28, hh + 1, 3); });
  say('金色の輪 = 設計図の場所。形：とがる = 明るい、ぼける = ゆっくり立ち上がる', g.x + 16, g.y + g.h - 14, DIMC, 13); soundBadge(); autoBadge(); drawSelfTest();
}
function near05() { let r = fit05.dm[pick05].map((v, i) => (i === pick05 ? Infinity : v)); mate05 = argMax(r.map((v) => -v)); }
function play05() { let te = nowS(); playBuf(snd05[pick05], FS05, te, 0.6, false); playBuf(snd05[mate05], FS05, te + 0.95, 0.6, false); }
function mousePressed() {
  firstClick(); let g = area05(), b = -1, bd = 45; for (let i = 0; i < 10; i++) { let p = spot05(i, g), d = Math.hypot(mouseX - p[0], mouseY - p[1]); if (d < bd) { bd = d; b = i; } }
  if (b >= 0) { autoOn = false; pick05 = b; near05(); } play05(); return false;
}
function keyPressed() {
  if (commonKey('timbre_map', restart05)) return false;
  let k = RATERS05.indexOf(nr05);
  if (key === LEFT_ARROW) nr05 = RATERS05[Math.max(0, k - 1)]; else if (key === RIGHT_ARROW) nr05 = RATERS05[Math.min(RATERS05.length - 1, k + 1)];
  else if (key === UP_ARROW) noi05 = Math.min(2, noi05 + 0.2); else if (key === DOWN_ARROW) noi05 = Math.max(0, noi05 - 0.2);
  else if (key === 'n' || key === 'N') seed05++; else if (key === 'p' || key === 'P') alig05 = !alig05; else return false;
  autoOn = false; renew05(); near05(); return false;
}

// やってみよう
// 1. 評価者を 1 人から 60 人まで増やそう。地図と金色の輪は、どこから重なりはじめる？
// 2. P で「そのまま」にして N を何度か押そう。向きが変わっても、変わらないものは何？
// 3. ★ INS05 の「ふえ風」の立ち上がりを 0.004 にすると、地図のどこへ引っこす？
// 4. 立ち上がりと明るさのほかに、音色のちがいを決めているものは？（楽器の音色の地図は、グレイが 1977 年に報告している）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  build05(); let at = snd05.map((x) => attackOf(envRms(x, FS05, 0.002, 0.006), 0.002)); check('波からはかった立ち上がりは、設計図と 6 ms 以内で一致（10 個）', at.every((v, i) => Math.abs(v - INS05[i][1]) < 0.006));
  let dm = desc05.map((a) => desc05.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))), m = mdsMap(dm), e = 0; dm.forEach((r, i) => r.forEach((v, j) => (e = Math.max(e, Math.abs(v - Math.hypot(m.pts[i][0] - m.pts[j][0], m.pts[i][1] - m.pts[j][1]))))));
  check('ばらつきのない表なら、地図は距離をぴったり再現する', e < 1e-6 && Math.max(...dm.flat()) > 1);
  check('そのとき、0 でない固有値は 2 つだけ', m.vals[1] > 0.5 && Math.abs(m.vals[2]) < 1e-6 && Math.abs(m.vals[9]) < 1e-6);
  let f = (nr, s) => procrustes(mdsMap(panel05(nr, 0.8, s)).pts, desc05), many = f(60, 3), one = meanOf([1, 2, 3, 4, 5, 6].map((s) => f(1, s).res)); check('60 人の地図は設計図とほぼ同じ形（ずれ ' + fmtN(many.res, 3) + ' < 0.05）で、1 人の地図の平均（' + fmtN(one, 2) + '）よりよい', many.res < 0.05 && one > 2 * many.res);
  let c0 = corrOf(many.pts.map((p) => p[0]), desc05.map((p) => p[0])), c1 = corrOf(many.pts.map((p) => p[1]), desc05.map((p) => p[1])); check('そろえた地図の 2 本の軸は、立ち上がり・明るさと相関 0.95 以上', c0 > 0.95 && c1 > 0.95);
  let nn = (P, i) => P.map((p, j) => [i === j ? 1e9 : Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), j]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), ok = 0; for (let i = 0; i < 10; i++) if (nn(desc05, i).slice(0, 3).includes(nn(many.pts, i)[0])) ok++; check('10 個のうち 9 個以上で、地図のいちばん近い音は、設計図でも近い 3 つに入る（' + ok + ' 個）', ok >= 9);
  let rot = desc05.map((p) => [-(0.6 * p[0] - 0.8 * p[1]) * 2 + 3, (0.8 * p[0] + 0.6 * p[1]) * 2 - 1]); check('回転・裏返し・拡大・ずらしだけなら、ずれは 0', procrustes(rot, desc05).res < 1e-9 && procrustes(desc05.map((p, i) => desc05[(i + 3) % 10]), desc05).res > 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「音の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜のホール：なすび色の暗がり、真ちゅう、ばら色、うすい霧の色）
const HALL = [22, 13, 27];               // 背景（なすび色の暗がり）
const INK = [246, 237, 226];             // 文字（オフホワイト）
const BRASS = [224, 180, 100], ROSE = [236, 126, 152], MIST = [160, 194, 214], PLUM = [150, 104, 172], OKC = [150, 212, 172], BADC = [255, 96, 96];
const DIMC = [180, 164, 184], PANEL = [36, 23, 43], LINEC = [84, 62, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hallBg() {                      // 舞台のあかりのような、まるくやわらかい背景
  background(...HALL);
  let c = drawingContext, g = c.createRadialGradient(width * 0.5, height * 1.05, 40, width * 0.5, height * 1.05, Math.max(width, height) * 0.85);
  g.addColorStop(0, 'rgba(112,52,86,0.42)'); g.addColorStop(0.5, 'rgba(62,32,66,0.25)'); g.addColorStop(1, 'rgba(22,13,27,0)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(PANEL[0], PANEL[1], PANEL[2], 215); rect(x, y, w, h, r === undefined ? 14 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function glowDot(x, y, r, col, a) {      // ぼんやり光る点
  noStroke(); for (let k = 3; k >= 1; k--) { fill(col[0], col[1], col[2], (a === undefined ? 40 : a) / k); ellipse(x, y, r * (2 + k * 1.1), r * (2 + k * 1.1)); }
  fill(...col); ellipse(x, y, r * 2, r * 2);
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
// ---- 信号の道具：高速フーリエ変換（長さは 2 のべき乗）、スペクトル、包絡（音の大きさの輪かく）
const fftTab = {};                       // 回転の表（長さごとに 1 回だけ作る）
function fftRun(re, im) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  if (!fftTab[n]) { let c = new Float64Array(n / 2), d = new Float64Array(n / 2); for (let k = 0; k < n / 2; k++) { c[k] = Math.cos((2 * Math.PI * k) / n); d[k] = -Math.sin((2 * Math.PI * k) / n); } fftTab[n] = [c, d]; }
  let [wr, wi] = fftTab[n];
  for (let len = 2; len <= n; len <<= 1) {
    let h = len >> 1, sk = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0, q = 0; k < h; k++, q += sk) {
      let a = i + k, b = a + h, xr = re[b] * wr[q] - im[b] * wi[q], xi = re[b] * wi[q] + im[b] * wr[q];
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
function powTwo(n) { let m = 1; while (m < n) m <<= 1; return m; }
function powerSpec(x, fs) {              // ハン窓をかけたパワースペクトル → { f: 周波数, p: パワー }
  let n = powTwo(x.length), re = new Float64Array(n), im = new Float64Array(n), L = x.length;
  for (let i = 0; i < L; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / L));
  fftRun(re, im); let f = new Float64Array(n / 2), p = new Float64Array(n / 2);
  for (let i = 1; i < n / 2; i++) { f[i] = (i * fs) / n; p[i] = re[i] * re[i] + im[i] * im[i]; }
  return { f, p };
}
function centroidOf(sp) { let a = 0, b = 0; for (let i = 0; i < sp.f.length; i++) { a += sp.f[i] * sp.p[i]; b += sp.p[i]; } return b > 0 ? a / b : 0; }   // 重心 [Hz]（パワーで重みづけた平均の周波数）
function envRms(x, fs, hop, win) {       // hop 秒ごとの、長さ win 秒の窓の実効値
  let h = Math.round(hop * fs), w = Math.round(win * fs), out = [];
  for (let c = 0; c < x.length; c += h) { let s = 0, m = 0, e = Math.min(x.length, c + (w >> 1)); for (let i = Math.max(0, e - w); i < e; i++) { s += x[i] * x[i]; m++; } out.push(Math.sqrt(s / Math.max(1, m))); }
  return out;
}
function attackOf(env, hop) {            // 立ち上がり [秒]：最大の 10 % → 90 % の時間 ÷ 0.8（まっすぐな立ち上がりなら全体の時間）
  let mx = Math.max(...env), at = (q) => { for (let i = 0; i < env.length; i++) if (env[i] >= q * mx) { if (!i) return 0; return (i - 1 + (q * mx - env[i - 1]) / (env[i] - env[i - 1])) * hop; } return 0; };
  return mx > 0 ? (at(0.9) - at(0.1)) / 0.8 : 0;
}
function envHilbert(x) {                 // 包絡：負の周波数を消した信号の大きさ（長さは 2 のべき乗）
  let n = x.length, re = Float64Array.from(x), im = new Float64Array(n); fftRun(re, im);
  for (let i = 1; i < n / 2; i++) { re[i] *= 2; im[i] *= 2; } for (let i = n / 2 + 1; i < n; i++) re[i] = im[i] = 0;
  for (let i = 0; i < n; i++) im[i] = -im[i]; fftRun(re, im);
  return re.map((v, i) => Math.hypot(v, im[i]) / n);
}
function modSpec(env, fs) {              // 包絡のゆれ：ゆれの速さ f [回/秒] ごとの深さ m（1 = 完全に消えるまでゆれる）
  let n = env.length, a = meanOf(env), re = new Float64Array(n), im = new Float64Array(n); if (!(a > 0)) return { f: [0], m: [0] };
  for (let i = 0; i < n; i++) re[i] = (env[i] / a - 1) * (1 - Math.cos((2 * Math.PI * i) / n));
  fftRun(re, im); let k = Math.min(n / 2, Math.ceil((300 * n) / fs)), f = [], m = [];
  for (let i = 0; i < k; i++) { f.push((i * fs) / n); m.push(i < 2 ? 0 : (2 * Math.hypot(re[i], im[i])) / n); }
  return { f, m };
}
function hillAt(f, f0) { return f > 0 ? 2 / (f / f0 + f0 / f) : 0; }     // f = f0 で 1 になる山（この教材で決めた形）
function modFeel(ms, f0, fMax) { let s = 0; for (let i = 0; i < ms.f.length; i++) if (!fMax || ms.f[i] <= fMax) s += Math.pow(ms.m[i] * hillAt(ms.f[i], f0), 2) / 1.5; return Math.sqrt(s); }   // f0 = 4 → ゆらぎ、70 → ざらつき（1.5 はハン窓のぶん）
// ---- 耳の物差し（バーク）と、とても簡略化した大きさの模型（規格の測定器ではない）
function barkOf(f) { return 13 * Math.atan(0.00076 * f) + 3.5 * Math.atan(Math.pow(f / 7500, 2)); }   // 周波数 [Hz] → バーク（よく使われる近似式）
function sharpG(z) { return z <= 15.8 ? 1 : 0.15 * Math.exp(0.42 * (z - 15.8)) + 0.85; }              // 高い所にかける重み g(z)
function barkBands(fr, pw) {             // 成分（周波数、パワー）→ 1 バークごと 24 本の「感じる大きさ」N' = パワー^0.23
  let e = new Float64Array(24); for (let i = 0; i < fr.length; i++) { let z = Math.floor(barkOf(fr[i])); if (z >= 0 && z < 24) e[z] += pw[i]; }
  let mx = Math.max(...e); return Array.from(e, (v) => (v > mx * 1e-6 ? Math.pow(v, 0.23) : 0));       // いちばん強い帯より 60 dB 以上弱い帯は 0 とみなす
}
function sharpRaw(nb) { let a = 0, b = 0; for (let i = 0; i < 24; i++) { a += nb[i] * sharpG(i + 0.5) * (i + 0.5); b += nb[i]; } return b > 0 ? a / b : 0; }
const SHARP_K = 1 / 8.5;                 // 1 kHz の帯（920〜1080 Hz ≒ 8〜9 バーク）の雑音がちょうど 1 になる係数
function sharpnessOf(nb) { return SHARP_K * sharpRaw(nb); }
// ---- 行列の道具：ヤコビ法（対称行列の固有値・固有ベクトル）と、古典的な多次元尺度構成法
function jacobiEig(m0) {                 // → [{ val, vec }]（大きい順。向きは |成分| 最大のものが正）
  let n = m0.length, a = m0.map((r) => r.slice()), v = a.map((r, i) => r.map((_, j) => (i === j ? 1 : 0)));
  for (let sw = 0; sw < 60; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let o = a.map((_, i) => ({ val: a[i][i], vec: v.map((r) => r[i]) })); for (let e of o) { let k = argMax(e.vec.map(Math.abs)); if (e.vec[k] < 0) e.vec = e.vec.map((x) => -x); }
  return o.sort((x, y) => y.val - x.val);
}
function mdsMap(dm) {                    // 距離の表 → 2 次元の地図（二重中心化して固有ベクトルを取り出す）
  let n = dm.length, d2 = dm.map((r) => r.map((v) => v * v)), rm = d2.map(meanOf), gm = meanOf(rm), b = d2.map((r, i) => r.map((v, j) => -0.5 * (v - rm[i] - rm[j] + gm))), e = jacobiEig(b);
  return { pts: dm.map((_, i) => [0, 1].map((k) => e[k].vec[i] * Math.sqrt(Math.max(0, e[k].val)))), vals: e.map((q) => q.val) };
}
function procrustes(src, dst) {          // src を回転・裏返し・ずらし・拡大して dst に重ねる → { pts, res }（res は 0 = ぴったり）
  let c = (p) => [meanOf(p.map((q) => q[0])), meanOf(p.map((q) => q[1]))], cs = c(src), cd = c(dst), sa = src.map((p) => [p[0] - cs[0], p[1] - cs[1]]), da = dst.map((p) => [p[0] - cd[0], p[1] - cd[1]]);
  let best = null, ss = 0, dd = 0; sa.forEach((p) => (ss += p[0] * p[0] + p[1] * p[1])); da.forEach((p) => (dd += p[0] * p[0] + p[1] * p[1]));
  for (let fl of [1, -1]) {
    let a = 0, b = 0; sa.forEach((p, i) => { a += fl * p[0] * da[i][0] + p[1] * da[i][1]; b += fl * p[0] * da[i][1] - p[1] * da[i][0]; });
    let r = Math.hypot(a, b); if (!best || r > best.r) best = { r, fl, th: Math.atan2(b, a) };
  }
  let k = ss > 0 ? best.r / ss : 0, co = Math.cos(best.th), si = Math.sin(best.th);
  return { pts: sa.map((p) => { let x = best.fl * p[0]; return [cd[0] + k * (co * x - si * p[1]), cd[1] + k * (si * x + co * p[1])]; }), res: dd > 0 ? 1 - (best.r * best.r) / (ss * dd) : 1 };
}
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function nowS() { return performance.now() / 1000; }
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function whenAt(te) { return audioCtx.currentTime + Math.max(0, te - nowS()) + 0.03; }   // 画面の時刻 te [秒] → 音の時刻
function playTone(ps, te, dur, atk, vol) {   // ps = [[周波数, 強さ], …] を時刻 te から dur 秒。atk 秒で立ち上がり、最後は 0 へ
  if (!soundOn || !ps.length) return; let t = whenAt(te), g = audioCtx.createGain(), tot = 0; for (let p of ps) tot += p[1];
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + atk); g.gain.setTargetAtTime(Math.min(0.6, vol) * 0.5, t + atk, dur * 0.3); g.gain.setTargetAtTime(0, t + Math.max(atk, dur * 0.8), dur * 0.06 + 0.01); g.connect(masterOut.inlet);
  for (let p of ps) { if (p[0] > 9000) continue; let o = audioCtx.createOscillator(), a = audioCtx.createGain(); o.frequency.value = p[0]; a.gain.value = p[1] / tot; o.connect(a); a.connect(g); o.start(t); o.stop(t + dur * 1.4 + 0.1); }
}
function playBuf(x, fs, te, vol, looped) {   // 計算した波 x をそのまま鳴らす → 止めるための { src, g }
  if (!soundOn) return null; let b = audioCtx.createBuffer(1, x.length, fs), d = b.getChannelData(0), t = whenAt(te); for (let i = 0; i < x.length; i++) d[i] = x[i];
  let src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; src.loop = !!looped; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.8, vol), t + (looped ? 0.08 : 0.002)); src.connect(g); g.connect(masterOut.inlet); src.start(t); return { src, g };
}
function fadeOut(h) { if (!h) return; let t = audioCtx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.04); h.src.stop(t + 0.35); }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? BRASS : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　Q 音　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'q' || key === 'Q') { toggleSound(); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ROSE : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
