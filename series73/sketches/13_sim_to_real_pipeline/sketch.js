// ============================================
// 13 シミュレータから現実へ ─ ① 同定（現実の記録からシミュレータを合わせる）→ ② ランダム化しながら調整 → ③「現実」に一発で移して評価
// 課題は 06 と同じ「箱を押して 1 m 先で止める」。同定は、決まった力で押した記録から質量・摩擦・遅れを最小二乗で求める（05 と同じ考え方）
// 同定あり・なし × ランダム化あり・なし の 4 通りを全部ためし、「現実」での成功率の表を作る
// 「現実」= 隠れた本当の値を持つ別のシミュレーション（毎回少しずつちがう）
// 1 同定 オン・オフ / 2 ランダム化 オン・オフ（下の動きに使う組み合わせ）/ スペース 動きをもう一度 / H 隠れた値 / R 別の「現実」
// ============================================

const NOMINAL = { m: 1, mu: 0.2, delay: 0, noise: 0.002 };   // ★ 同定する前のシミュレータの値
const DR_WIDTH = 0.25, N_WORLDS = 32, N_REAL = 40;            // ★ ランダム化の幅、調整に使う世界の数、「現実」でためす回数
const REC_N = 200;                                           // ★ 同定に使う記録の長さ（2 秒）
let hidden, rec = null, ident = null, combos = [], pick = [true, true], showHidden = false, animT = 0, realSeed = 73;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newReal(73);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newReal(sd) {
  realSeed = sd; seedRng(sd);
  hidden = { m: rndRange(1.3, 1.7), mu: rndRange(0.22, 0.3), delay: Math.round(rndRange(3, 6)), seed: sd };
  rec = recordPush(hidden); ident = identify(rec);
  combos = [[false, false], [true, false], [false, true], [true, true]].map(([id, dr], i) => { seedRng(900 + i); return { id, dr, tn: makeTuner(trainWorlds(id, dr, N_WORLDS)), succ: null }; });
  animT = 0;
}
function pushForce(n) { return 8 + 4 * Math.sin(2 * Math.PI * 1.5 * n * PUSH_DT); }   // ★ 同定のときに押す力 [N]（わかっている）
function recordPush(p) {                  // 「現実」を決まった力で押して、位置 x を記録する
  let x = 0, v = 0, xs = [0], fr = p.mu * p.m * PUSH_G;
  for (let n = 0; n < REC_N; n++) {
    let Fa = n >= p.delay ? pushForce(n - p.delay) : 0;
    if (Math.abs(v) < 1e-9 && Math.abs(Fa) <= fr) v = 0; else { let vn = v + (PUSH_DT * (Fa - fr * (v !== 0 ? Math.sign(v) : Math.sign(Fa)))) / p.m; if (v !== 0 && Math.sign(vn) !== Math.sign(v)) vn = 0; v = vn; }
    x += PUSH_DT * v; xs.push(x);
  }
  return xs;
}
function identify(xs) {                  // ★ 同定：遅れ d を 0〜10 でためし、それぞれ a = F(n − d)/m − μg を最小二乗。残差がいちばん小さい d をえらぶ
  let best = null;
  for (let d = 0; d <= 10; d++) {
    let s11 = 0, s12 = 0, s22 = 0, t1 = 0, t2 = 0, rows = [];
    for (let n = 1; n + 1 < xs.length; n++) {
      let v0 = (xs[n] - xs[n - 1]) / PUSH_DT, v1 = (xs[n + 1] - xs[n]) / PUSH_DT;
      if (!(v0 > 1e-6 && v1 > 1e-6)) continue;                       // 動いている（前向きにすべっている）ところだけ
      let a = (v1 - v0) / PUSH_DT, f1 = n >= d ? pushForce(n - d) : 0, f2 = -PUSH_G;   // a = (1/m)·F + μ·(−g)
      s11 += f1 * f1; s12 += f1 * f2; s22 += f2 * f2; t1 += f1 * a; t2 += f2 * a; rows.push([f1, f2, a]);
    }
    let det = s11 * s22 - s12 * s12; if (rows.length < 3 || Math.abs(det) < 1e-12) continue;
    let im = (t1 * s22 - t2 * s12) / det, mu = (s11 * t2 - s12 * t1) / det, res = 0;
    for (let [f1, f2, a] of rows) res += (a - im * f1 - mu * f2) ** 2;
    if (im > 0 && (!best || res < best.res - 1e-12)) best = { m: 1 / im, mu: Math.max(0.01, mu), delay: d, noise: 0.002, res };
  }
  return best || Object.assign({}, NOMINAL);
}
function trainWorlds(id, dr, n) { let c = id ? ident : NOMINAL; return randomWorlds(c, dr ? DR_WIDTH : 0, n); }   // 中心 = 同定した値か名目値
function work(ms) {
  let t0 = performance.now();
  for (let c of combos) { while (!c.tn.done && performance.now() - t0 < ms) tunerWork(c.tn, 1); if (c.tn.done && c.succ === null) { let g = tunerGains(c.tn); c.succ = realSuccess(hidden, g[0], g[1], N_REAL); } if (performance.now() - t0 >= ms) break; }
}

function draw() {
  blueprint(); work(7);
  hudTitle('シミュレータから現実へ：同定 → ランダム化しながら調整 → 一発で移す', '1 同定 オン・オフ　2 ランダム化 オン・オフ（下の動き）　スペース 動きをもう一度　H 隠れた値　R 別の「現実」');
  // ---- 流れの図
  let steps = [['現実を押して記録', true, CORAL], ['① 同定', pick[0], YEL], ['② ランダム化', pick[1], YEL], ['③ 調整（総当たり）', true, SKY], ['④ 現実へ一発で', true, CORAL]];
  let bw = Math.min(190, (width - 120) / 5 - 24);
  for (let i = 0; i < 5; i++) {
    let x = 40 + i * (bw + 26), y = 100; noStroke(); fill(...(steps[i][1] ? steps[i][2] : LINEC)); rect(x, y, bw, 44, 6);
    fill(...(steps[i][1] ? BG : DIMC)); textSize(14); textAlign(CENTER, CENTER); text(steps[i][0] + (steps[i][1] ? '' : '（オフ）'), x + bw / 2, y + 22);
    if (i < 4) { stroke(...DIMC); strokeWeight(2); fill(...DIMC); arrowLine(x + bw + 3, y + 22, x + bw + 22, y + 22, 7); }
  }
  // ---- 左：同定（記録と、名目値・同定した値でのシミュレーション）
  let nomRec = recordPush(NOMINAL), g = { x: 70, y: 200, w: Math.min(440, width * 0.36), h: 170, x0: 0, x1: 2, y0: 0, y1: Math.max(0.5, rec[rec.length - 1] * 1.1, nomRec[nomRec.length - 1] * 1.05) }, ts = rec.map((v, i) => i * PUSH_DT);
  plotAxes(g, '時刻 [秒]', '同定：決まった力で押したときの位置 [m]', [0, 1, 2], [0, Math.round(g.y1 / 2)]);
  drawCurve(g, nomRec, DIMC, 1.5, ts); drawCurve(g, rec, CORAL, 4, ts); drawCurve(g, recordPush(ident), YEL, 1.5, ts);
  legend(g.x + 10, g.y + g.h + 48, [[CORAL, '「現実」の記録'], [DIMC, '名目値のシミュレータ'], [YEL, '同定した値のシミュレータ']]);
  note('同定：m ' + fmtN(ident.m, 3) + '　μ ' + fmtN(ident.mu, 3) + '　遅れ ' + ident.delay + ' ステップ', g.x, g.y + g.h + 128, YEL, 14);
  if (showHidden) note('本当：m ' + fmtN(hidden.m, 3) + '　μ ' + fmtN(hidden.mu, 3) + '　遅れ ' + hidden.delay, g.x, g.y + g.h + 150, ORNG, 14);
  else note('H で「現実」の隠れた値', g.x, g.y + g.h + 150, DIMC, 12);
  // ---- 右：4 通りの表
  let tx = g.x + g.w + 90, ty = 210; panelBox(tx - 16, ty - 26, Math.min(560, width - tx - 20), 230);
  let cx = [0, 90, 200, 330, 430];
  for (let [s, k] of [['同定', 0], ['ランダム化', 1], ['えらんだ K', 2], ['現実の成功率', 3]]) note(s, tx + cx[k], ty, INK, 14);
  combos.forEach((c, i) => {
    let y = ty + 36 + i * 42, sel = c.id === pick[0] && c.dr === pick[1];
    if (sel) { noFill(); stroke(...YEL); strokeWeight(2); rect(tx - 8, y - 22, Math.min(540, width - tx - 36), 34, 6); }
    note(c.id ? 'あり' : 'なし', tx, y, c.id ? YEL : DIMC, 14); note(c.dr ? 'あり' : 'なし', tx + cx[1], y, c.dr ? YEL : DIMC, 14);
    note(c.tn.done ? 'kp ' + tunerGains(c.tn)[0] + ' / kd ' + tunerGains(c.tn)[1] : '調整中 ' + c.tn.i + '/' + c.tn.scores.length, tx + cx[2], y, INK, 13);
    if (c.succ !== null) { noStroke(); fill(...(c.succ > 0.7 ? MINT : c.succ > 0.3 ? ORNG : CORAL)); rect(tx + cx[3], y - 12, c.succ * 110, 14, 3); note(fmtN(c.succ * 100, 0) + '%', tx + cx[3] + 116, y, INK, 14); }
  });
  note('同定で中心を合わせ、ランダム化で残りのずれ（毎回の', tx, ty + 214, DIMC, 12); note('ちがい・測れなかったもの）に備える', tx, ty + 232, DIMC, 12);
  // ---- 下：えらんだ組み合わせの「現実」での動き
  let c = combos.find((q) => q.id === pick[0] && q.dr === pick[1]), lx = tx, ly = 500, lw = Math.min(500, width - lx - 60), sc = lw / 1.3;
  note('「現実」での 6 回（同定 ' + (pick[0] ? 'あり' : 'なし') + '・ランダム化 ' + (pick[1] ? 'あり' : 'なし') + '）', lx, ly - 18, INK, 14);
  if (c && c.tn.done) {
    let gg = tunerGains(c.tn); animT = Math.min(PUSH_N - 1, animT + 2);
    for (let k = 0; k < 6; k++) {
      let ep = realTrial(hidden, gg[0], gg[1], k, true), y = ly + k * 30;
      stroke(...LINEC); strokeWeight(1); line(lx, y + 14, lx + lw, y + 14); noStroke(); fill(MINT[0], MINT[1], MINT[2], 50); rect(lx + (PUSH_GOAL - 0.05) * sc, y, 0.1 * sc, 16);
      fill(...(ep.ok ? MINT : CORAL)); rect(lx + clampv(ep.xs[animT], -0.1, 1.3) * sc - 8, y, 16, 14, 2);
    }
  } else note('調整中…', lx, ly + 20, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1') { pick[0] = !pick[0]; animT = 0; }
  if (key === '2') { pick[1] = !pick[1]; animT = 0; }
  if (key === ' ') animT = 0;
  if (key === 'h' || key === 'H') showHidden = !showHidden;
  if (key === 'r' || key === 'R') newReal(realSeed + 1);
  return false;
}

// やってみよう
// 1. 4 通りのうち、どれがいちばん成功する？ R で別の「現実」でもためそう
// 2. 同定だけ（ランダム化なし）でも成功率が 100% にならないことがある。なぜ？（ヒント：現実は毎回少しちがう）
// 3. DR_WIDTH を 0.2 や 1.0 にすると、表はどう変わる？
// 4. pushForce() を小さく（2 N くらい）すると、箱が動かず同定に使えるデータが減る。どうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let hid = { m: 1.45, mu: 0.27, delay: 4, seed: 1 }, xs = recordPush(hid), est = identify(xs);
  check('同定：ノイズなしの記録から m・μ が本当の値に一致（相対 1e-6）', Math.abs(est.m / hid.m - 1) < 1e-6 && Math.abs(est.mu / hid.mu - 1) < 1e-6);
  check('同定：遅れ（0〜10 から）も本当の 4 ステップを当てる', est.delay === 4);
  check('同定した値でシミュレーションすると、記録とぴったり重なる', Math.max(...recordPush(est).map((v, i) => Math.abs(v - xs[i]))) < 1e-9);
  let keep = ident; ident = est; seedRng(1); let w0 = trainWorlds(true, false, 6); ident = keep;
  check('ランダム化なし：調整に使う世界は全部、中心（同定した値）と同じ', w0.every((p) => p.m === est.m && p.mu === est.mu && p.delay === est.delay));
  let run = () => { seedRng(2); let tn = makeTuner(randomWorlds(est, DR_WIDTH, 3)); tunerWork(tn, 1000); let g = tunerGains(tn); return [g[0], g[1], realSuccess(hid, g[0], g[1], 8)]; };
  let r1 = run(), r2 = run();
  check('流れ全体をもう一度やっても同じ結果（くり返せる）、成功率は 0〜1', r1.join() === r2.join() && r1[2] >= 0 && r1[2] <= 1);
  reportSelfTest();
}

// ==================================================
// ここから下は「シミュレータの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（設計図：濃い青の紙、白い線、工事の黄色とさんご色）
const BG = [14, 38, 72];                 // 背景（設計図の青）
const INK = [226, 240, 250];             // 文字（うすい水色がかった白）
const YEL = [255, 204, 40], CORAL = [240, 116, 96], SKY = [120, 196, 236], MINT = [130, 220, 170], LILAC = [184, 164, 240], ORNG = [250, 160, 70];
const DIMC = [140, 168, 200], PANEL = [22, 54, 96], LINEC = [56, 92, 140], GRIDC = [30, 62, 104];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
// 画面への変換：vw = { ox, oy, s }（画面の原点と 1 m あたりの画素数）。y は上向き
function scrX(vw, x) { return vw.ox + x * vw.s; }
function scrY(vw, y) { return vw.oy - y * vw.s; }
let paperBuf = null;
function blueprint() {                  // 設計図の方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...(x % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...(y % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndIn(st, i) {                // 配列 st の i 番目を種にした mulberry32（並列の世界ごとに別の乱数列）
  st[i] = (st[i] + 0x6d2b79f5) >>> 0;
  let t = st[i];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// ---- 箱を押して目標の位置に止める（1 次元のロボットの課題）。世界 p = { m（質量）, mu（摩擦）, delay（命令が届くまでのステップ数）, noise（位置センサのノイズ [m]） }
const PUSH_DT = 0.01, PUSH_N = 300, PUSH_GOAL = 1.0, PUSH_FMAX = 20, PUSH_G = 9.8;   // ★ 刻み・ステップ数（3 秒）・目標 [m]・最大の力 [N]
const KP_LIST = [10, 20, 40, 60, 80, 120, 160, 240], KD_LIST = [2, 4, 8, 12, 16, 24];   // ★ PD 制御のゲインの候補
const pushRing = new Float64Array(64);   // 遅れのための輪（リングバッファ）
function pushEpisode(p, kp, kd, seed, keep) {   // ★ 1 回ためす。成功 = 3 秒後に目標から 5 cm 以内で止まっていて、行き過ぎが 8 cm 未満
  let x = 0, v = 0, over = 0, reach = -1, st = [seed >>> 0 || 1], xs = keep ? [] : null, fr = p.mu * p.m * PUSH_G, d = clampv(p.delay, 0, 63);
  pushRing.fill(0);
  for (let n = 0; n < PUSH_N; n++) {
    let xm = x + (p.noise || 0) * (rndIn(st, 0) * 2 - 1);
    let F = clampv(kp * (PUSH_GOAL - xm) - kd * v, -PUSH_FMAX, PUSH_FMAX);   // PD 制御（速度は測れるとする）
    pushRing[n % 64] = F; let Fa = n >= d ? pushRing[(n - d) % 64] : 0;     // d ステップ遅れて届く力
    if (Math.abs(v) < 1e-9 && Math.abs(Fa) <= fr) v = 0;                    // 静止摩擦で動かない
    else { let sg = v !== 0 ? Math.sign(v) : Math.sign(Fa), vn = v + (PUSH_DT * (Fa - fr * sg)) / p.m; if (v !== 0 && Math.sign(vn) !== Math.sign(v)) vn = 0; v = vn; }
    x += PUSH_DT * v; x = clampv(x, -5, 5); v = clampv(v, -20, 20);
    over = Math.max(over, x - PUSH_GOAL); if (reach < 0 && Math.abs(x - PUSH_GOAL) < 0.05) reach = n * PUSH_DT;
    if (keep) xs.push(x);
  }
  let ok = Math.abs(x - PUSH_GOAL) < 0.05 && Math.abs(v) < 0.05 && over < 0.08;
  return { ok, score: ok ? 1 + 0.3 * (1 - reach / (PUSH_N * PUSH_DT)) : 0, xs };   // 成功を早くするほど少し高い点
}
function randomWorlds(c, w, n) {          // ★ ドメインランダム化：中心 c のまわりに、幅 w でばらばらな世界を n 個（w = 0 なら全部 c と同じ）
  let out = [];
  for (let i = 0; i < n; i++) out.push({ m: Math.max(0.3, c.m * (1 + (rnd() * 2 - 1) * 0.9 * w)), mu: Math.max(0.02, c.mu * (1 + (rnd() * 2 - 1) * 0.8 * w)), delay: Math.round(c.delay + rnd() * 10 * w), noise: 0.002 });
  return out;
}
function makeTuner(ws) { return { ws, i: 0, scores: new Float64Array(KP_LIST.length * KD_LIST.length), best: -1, done: false }; }
function tunerWork(tn, budget) {          // ゲインの組を budget 個だけためす（1 コマに少しずつ）。全部の世界の平均点がいちばん高い組を覚える
  while (!tn.done && budget-- > 0) {
    let kp = KP_LIST[Math.floor(tn.i / KD_LIST.length)], kd = KD_LIST[tn.i % KD_LIST.length], s = 0;
    for (let j = 0; j < tn.ws.length; j++) s += pushEpisode(tn.ws[j], kp, kd, j + 1, false).score;
    tn.scores[tn.i] = s / Math.max(1, tn.ws.length);
    if (tn.best < 0 || tn.scores[tn.i] > tn.scores[tn.best]) tn.best = tn.i;
    if (++tn.i >= tn.scores.length) tn.done = true;
  }
}
function tunerGains(tn) { let b = Math.max(0, tn.best); return [KP_LIST[Math.floor(b / KD_LIST.length)], KD_LIST[b % KD_LIST.length]]; }
function realTrial(hid, kp, kd, k, keep) { // 「現実」で k 回目：隠れた値のまわりで毎回少しちがう（摩擦 ±10%、遅れ ±1）
  let st = [(hid.seed + 7919 * k) >>> 0 || 1], p = { m: hid.m, mu: hid.mu * (0.9 + 0.2 * rndIn(st, 0)), delay: Math.max(0, hid.delay + Math.floor(rndIn(st, 0) * 3) - 1), noise: 0.002 };
  return pushEpisode(p, kp, kd, 1000 + k, keep);
}
function realSuccess(hid, kp, kd, n) { let s = 0; for (let k = 0; k < n; k++) if (realTrial(hid, kp, kd, k, false).ok) s++; return s / n; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
