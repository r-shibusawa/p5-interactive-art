// ============================================
// 11 睡眠段階の模型 ─ 眠っているあいだ、脳波は 30 秒の区間ごとに「段階」に分けて読まれる：
// 覚醒（α が多い）・N1（うとうと：θ、目がゆっくり動く）・N2（紡錘波 = 12〜15 Hz の短いかたまり）・N3（深い睡眠：大きな δ）・REM。
// REM の脳波は N1 に似ていて脳波だけでは見分けにくいので、眼の動き（EOG：すばやい動き）と、あごの筋電（EMG：いちばん小さい）も使う。
// ここでは「一晩の模型」（約 90 分の周期をくり返す 8 時間 = 960 区間）を種から作り、区間ごとに 3 つの信号を合成して、
// 5 つの特徴と簡単な「もし〜なら」の規則で段階を付け、一晩の図（ヒプノグラム）にする。モデルの段階と規則の判定を見くらべる
// これは合成データの模型で、本物の睡眠の記録や判定法ではない。前後の区間のつながりを使う方法（HMM）はシリーズ 70
// クリック 区間を選ぶ（下の図）　← → 前後の区間　N 区間ごとのばらつき（0〜3）　R 別の夜（種を変える）　S 画像を保存
// ============================================

const EPOCH_SEC11 = 30, NEP11 = 960;     // 1 区間 30 秒、一晩 960 区間（8 時間）
const NS11 = 7500;                     // 1 区間の点の数（30 秒 × 標本化 250 Hz）
const STAGE_NAMES11 = ['覚醒', 'REM', 'N1', 'N2', 'N3'];
const STAGE_COL11 = [[255, 160, 88], [255, 118, 160], [104, 204, 222], [178, 160, 255], [122, 150, 255]];
// ★ 段階ごとの信号の作り方：脳波の δ θ α β と背景 [µV]、あごの筋電 [µV]、眼の動き（0 なし・1 ゆっくり・2 すばやい）、紡錘波（0／1）
const RECIPE11 = [[4, 4, 25, 6, 5, 12, 0, 0], [4, 10, 3, 4, 5, 1.2, 2, 0], [5, 12, 5, 4, 5, 7, 1, 0], [7, 10, 2, 3, 5, 5, 0, 1], [45, 6, 2, 2, 5, 4, 0, 0]];
// ★ 規則のしきい値：δ の割合、筋電 [µV]、眼のすばやい動き [µV]、α の割合、紡錘波の数
const THR11 = { dr: 0.55, emg: 3, eog: 6, ar: 0.35, sp: 2, spUv: 7 };
let nightSeed11 = 1, vary11 = 0, plan11 = [], scored11 = [], nDone11 = 0, selEp11 = 200, selData11 = null, selKey11 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  startNight();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function startNight() { plan11 = nightPlan11(nightSeed11); scored11 = new Array(NEP11).fill(-1); nDone11 = 0; }

// ---- 一晩の模型：段階の並び（長さ 960）。約 90 分の周期で、前半は N3 が長く、後半は REM が長い
function nightPlan11(seed) {
  rngPush(7000 + seed); let p = [], add = (st, n) => { for (let i = 0; i < n && p.length < NEP11; i++) p.push(st); };
  add(0, 12 + rndInt(10));
  for (let c = 0; p.length < NEP11; c++) {
    add(2, 6 + rndInt(5)); add(3, 50 + rndInt(20));
    if (c < 4) add(4, [70, 50, 30, 10][c] + rndInt(12) - 6);
    add(3, 20 + rndInt(12)); add(1, [20, 35, 45, 55, 60][Math.min(c, 4)] + rndInt(10) - 5);
    if (rnd() < 0.5) add(0, 1 + rndInt(3));
  }
  rngPop(); return p;
}
// ---- 1 区間の 3 つの信号を合成する（種 + 区間の番号から、いつでも同じものを作り直せる）
function makeEpoch11(seed, ep, st, vary) {
  rngPush(seed * 100000 + ep + 1);
  let rc = RECIPE11[st].slice(), eeg = new Float64Array(NS11), eog = new Float64Array(NS11), emg = new Float64Array(NS11);
  if (vary > 0) for (let k = 0; k < 6; k++) rc[k] *= Math.exp(0.3 * vary * randn());   // 区間ごとのばらつき（本物はお手本どおりではない）
  let gens = [0, 1, 2, 3].map(bandRhythm), pk = pinkNew(), pe = pinkNew(), hp = bqMake('hp', 20, 0.707), hg = 1 / bqNoiseGain(hp);
  for (let i = 0; i < NS11; i++) {
    let v = rc[4] * pinkStep(pk); for (let b = 0; b < 4; b++) v += rc[b] * rhythmStep(gens[b]);
    eeg[i] = v; eog[i] = 3 * pinkStep(pe); emg[i] = rc[5] * hg * bqStep(hp, randn());
  }
  if (rc[7]) {                           // 紡錘波：13.5 Hz、0.6〜1.2 秒、山の高さ 25 µV を 4〜6 個
    let ns = 4 + rndInt(3);
    for (let q = 0; q < ns; q++) { let len = Math.round(FS * rndRange(0.6, 1.2)), i0 = rndInt(NS11 - len), ph = rndRange(0, 2 * Math.PI); for (let k = 0; k < len; k++) eeg[i0 + k] += 25 * 0.5 * (1 - Math.cos((2 * Math.PI * k) / len)) * Math.sin((2 * Math.PI * 13.5 * k) / FS + ph); }
  }
  if (rc[6] === 1) { let ph = rndRange(0, 2 * Math.PI); for (let i = 0; i < NS11; i++) eog[i] += 40 * Math.sin((2 * Math.PI * 0.25 * i) / FS + ph); }   // ゆっくりした眼の動き
  if (rc[6] === 2) {                     // すばやい眼の動き：40 ms で動いて、0.2〜0.5 秒とどまり、40 ms でもどる を 10〜16 回
    let nm = 10 + rndInt(7);
    for (let q = 0; q < nm; q++) { let hold = Math.round(FS * rndRange(0.2, 0.5)), i0 = rndInt(NS11 - hold - 20), a = (rnd() < 0.5 ? -1 : 1) * rndRange(40, 90); for (let k = 0; k < hold + 20; k++) eog[i0 + k] += a * Math.min(1, k / 10, (hold + 20 - k) / 10); }
  }
  rngPop(); return { eeg, eog, emg };
}
// ---- 特徴を 5 つ計算する
function features11(d) {
  let psd = welchPsd(d.eeg, 512), tot = psdBand(psd, 512, 0.5, 30);
  let bp = bqMake('bp', 13.5, 6), sp = 0, win = FS / 2;   // 紡錘波：12〜15 Hz のあたりだけ通し、0.5 秒ごとの RMS がしきい値をこえた回数
  for (let i = 0, s = 0; i < NS11; i++) { let v = bqStep(bp, d.eeg[i]); s += v * v; if ((i + 1) % win === 0) { if (Math.sqrt(s / win) > THR11.spUv) sp++; s = 0; } }
  let e = 0; for (let i = 10; i < NS11; i++) e += (d.eog[i] - d.eog[i - 10]) ** 2;   // 眼のすばやい動き：40 ms はなれた 2 点の差の RMS
  return { dr: psdBand(psd, 512, 0.5, 4) / tot, ar: psdBand(psd, 512, 8, 12) / tot, sp, eog: Math.sqrt(e / (NS11 - 10)), emg: rmsOf(d.emg) };
}
// ---- 規則（上から順にためす）
function ruleStage11(f) {
  if (f.dr > THR11.dr) return 4;                           // δ が半分以上 → N3
  if (f.emg < THR11.emg && f.eog > THR11.eog) return 1;    // 筋電がとても小さく、眼がすばやく動く → REM
  if (f.ar > THR11.ar) return 0;                           // α が多い → 覚醒
  if (f.sp >= THR11.sp) return 3;                          // 紡錘波が 2 回以上 → N2
  return 2;                                                // どれでもない → N1
}
function scoreEpoch11(seed, ep, st, vary) { return ruleStage11(features11(makeEpoch11(seed, ep, st, vary))); }
function clockOf11(ep) { let m = Math.floor((ep * EPOCH_SEC11) / 60); return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2); }

function drawHypno(x, y, w, h, arr, n, title) {
  note(title, x, y - 10, INK, 13);
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h);
  for (let s = 0; s < 5; s++) { let yy = y + ((s + 0.5) * h) / 5; stroke(...LINEC); line(x, yy, x + w, yy); noStroke(); fill(...STAGE_COL11[s]); textSize(12); textAlign(RIGHT, CENTER); text(STAGE_NAMES11[s], x - 8, yy); }
  for (let hh = 0; hh <= 8; hh++) { noStroke(); fill(...DIMC); textSize(11); textAlign(CENTER, TOP); text(hh + ' 時間', x + (w * hh) / 8, y + h + 3); }
  let i = 0;
  while (i < n) {                        // 同じ段階が続くところを 1 本の太い線に
    let j = i; while (j + 1 < n && arr[j + 1] === arr[i]) j++;
    let yy = y + ((arr[i] + 0.5) * h) / 5, xa = x + (w * i) / NEP11, xb = x + (w * (j + 1)) / NEP11;
    stroke(...STAGE_COL11[arr[i]]); strokeWeight(4); line(xa, yy, Math.max(xb, xa + 1), yy);
    if (j + 1 < n) { stroke(...DIMC); strokeWeight(1); line(xb, yy, xb, y + ((arr[j + 1] + 0.5) * h) / 5); }
    i = j + 1;
  }
}

function draw() {
  nightBg();
  hudTitle('睡眠段階の模型：特徴と規則で、一晩の図（ヒプノグラム）を作る', 'クリック 区間を選ぶ（下の図）　← → 前後の区間　N 区間ごとのばらつき（今 ' + vary11 + '）　R 別の夜（種 ' + nightSeed11 + '）　S 画像を保存');
  for (let t0 = millis(); nDone11 < NEP11 && millis() - t0 < 8; nDone11++) scored11[nDone11] = scoreEpoch11(nightSeed11, nDone11, plan11[nDone11], vary11);   // 1 フレームに 8 ミリ秒ぶんだけ判定を進める
  let key11 = nightSeed11 + '/' + selEp11 + '/' + vary11;
  if (key11 !== selKey11) { let d = makeEpoch11(nightSeed11, selEp11, plan11[selEp11], vary11), f = features11(d); selData11 = { d, f, st: ruleStage11(f) }; selKey11 = key11; }
  let st = plan11[selEp11], rs = selData11.st, f = selData11.f;
  // ---- 左上：選んだ区間の 3 つの信号
  let x0 = 110, w = Math.min(640, width - 620);
  note('区間 ' + selEp11 + '（寝てから ' + clockOf11(selEp11) + '）　模型', 30, 112, INK, 14);
  let rows = [['脳波 EEG', selData11.d.eeg, 3, LAV, 50], ['眼の動き EOG', selData11.d.eog, 3, TEAL, 50], ['あごの筋電 EMG', selData11.d.emg, 1.5, ORANGE, 20]];
  for (let r = 0; r < 3; r++) {
    let y = 178 + r * 90; stroke(...LINEC); strokeWeight(1); line(x0, y, x0 + w, y);
    noStroke(); fill(...rows[r][3]); textSize(12); textAlign(LEFT, CENTER); text(rows[r][0].split(' ')[0], 30, y - 8); text(rows[r][0].split(' ')[1], 30, y + 8);
    traceRow(rows[r][1], x0, y, w, rows[r][2], rows[r][3], 1, 0, NS11);
    stroke(...INK); strokeWeight(2); line(x0 + w + 10, y + 18, x0 + w + 10, y + 18 - rows[r][4] / rows[r][2]); note(rows[r][4] + ' µV', x0 + w + 16, y + 14, INK, 12);
  }
  note('横は 30 秒ぶん（1 区間）。標本化 ' + FS + ' Hz', x0, 412, DIMC, 12);
  // ---- 右上：特徴と規則
  let fx = x0 + w + 110, bw = Math.max(120, width - fx - 190);
  note('特徴（棒）としきい値（たての線）', fx, 112, INK, 14);
  let feats = [['δ の割合', f.dr, 1, THR11.dr, fmtN(f.dr, 2)], ['筋電の大きさ', f.emg, 16, THR11.emg, fmtN(f.emg, 1) + ' µV'], ['眼のすばやい動き', f.eog, 16, THR11.eog, fmtN(f.eog, 1) + ' µV'], ['α の割合', f.ar, 1, THR11.ar, fmtN(f.ar, 2)], ['紡錘波の数', f.sp, 12, THR11.sp, f.sp + ' 回']];
  for (let r = 0; r < 5; r++) {
    let y = 140 + r * 40; note(feats[r][0], fx, y + 4, DIMC, 12);
    noStroke(); fill(...LINEC); rect(fx, y + 10, bw, 10, 3); fill(...LAV); rect(fx, y + 10, bw * clampv(feats[r][1] / feats[r][2], 0, 1), 10, 3);
    stroke(...ORANGE); strokeWeight(2); line(fx + (bw * feats[r][3]) / feats[r][2], y + 5, fx + (bw * feats[r][3]) / feats[r][2], y + 25);
    note(feats[r][4], fx + bw + 10, y + 20, INK, 13);
  }
  note('モデルの段階：' + STAGE_NAMES11[st], fx, 362, STAGE_COL11[st], 15);
  note('規則の判定：' + STAGE_NAMES11[rs] + (rs === st ? '　✓ 一致' : '　✗ ちがう'), fx, 386, rs === st ? OKC : BADC, 15);
  note('規則：δ 多い → N3 ／ 筋電 小 かつ 眼 速い → REM ／ α 多い → 覚醒 ／ 紡錘波 2 回以上 → N2 ／ ほか → N1', 30, 440, DIMC, 13);
  // ---- 下：ヒプノグラム 2 つ
  let hx = 90, hw = width - hx - 40, hy1 = 484, hy2 = 618, hh = 84;
  drawHypno(hx, hy1, hw, hh, plan11, NEP11, '一晩の模型（種から作った「正解」の段階）');
  let agree = 0; for (let i = 0; i < nDone11; i++) if (scored11[i] === plan11[i]) agree++;
  drawHypno(hx, hy2, hw, hh, scored11, nDone11, '規則の判定（' + nDone11 + ' / ' + NEP11 + ' 区間）　モデルとの一致 ' + (nDone11 ? fmtN((100 * agree) / nDone11, 1) : '0') + ' %');
  for (let i = 0; i < nDone11; i++) if (scored11[i] !== plan11[i]) { stroke(...BADC); strokeWeight(1); line(hx + (hw * (i + 0.5)) / NEP11, hy2 - 5, hx + (hw * (i + 0.5)) / NEP11, hy2 - 1); }
  let sx = hx + (hw * (selEp11 + 0.5)) / NEP11; stroke(...INK); strokeWeight(1); line(sx, hy1 - 2, sx, hy2 + hh + 2);
  let cnt = [0, 0, 0, 0, 0]; for (let s of plan11) cnt[s]++;
  note('模型の内訳：' + STAGE_NAMES11.map((nm, s) => nm + ' ' + cnt[s] / 2 + ' 分').join('　') + '　　合成データの模型です（本物の睡眠の記録や判定ではありません）', hx, hy2 + hh + 40, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let hx = 90, hw = width - hx - 40;
  if (mouseY > 470 && mouseY < 720 && mouseX >= hx && mouseX <= hx + hw) selEp11 = clampv(Math.floor(((mouseX - hx) / hw) * NEP11), 0, NEP11 - 1);
}
function keyPressed() {
  if (key === LEFT_ARROW) selEp11 = Math.max(0, selEp11 - 1);
  if (key === RIGHT_ARROW) selEp11 = Math.min(NEP11 - 1, selEp11 + 1);
  if (key === 'n' || key === 'N') { vary11 = (vary11 + 1) % 4; startNight(); }
  if (key === 'r' || key === 'R') { nightSeed11++; startNight(); }
  if (key === 's' || key === 'S') saveCanvas('sleep_stages', 'png');
  return false;
}

// やってみよう
// 1. 下の図をクリックして、5 つの段階の区間を 1 つずつ見よう。波形のどこがちがう？ 棒はしきい値のどちら側？
// 2. REM と N1 の脳波だけを見くらべて、見分けられる？ 眼の動きと筋電を見ると？
// 3. N でばらつきを 1・2・3 にしよう。一致の割合はどう下がる？ どの段階とどの段階をまちがえやすい？
// 4. ★ THR11 の dr（δ の割合のしきい値）を 0.3 や 0.8 にすると、N3 の長さはどう変わる？

// ---- 自己テスト（合成した区間だけ。乱数は rngPush / rngPop で元にもどる）
function selfTest() {
  selfTestResults = [];
  let fs = [[], [], [], [], []], hit = 0, tot = 0, rmsE = [0, 0, 0, 0, 0];
  for (let st = 0; st < 5; st++) for (let q = 0; q < 3; q++) { let d = makeEpoch11(3, st * 10 + q, st, 0), f = features11(d); fs[st].push(f); rmsE[st] += rmsOf(d.eeg) / 3; tot++; if (ruleStage11(f) === st) hit++; }
  check('ばらつきなしの区間では、規則の判定が作った段階と一致する（5 段階 × 3 区間 = ' + hit + ' / ' + tot + '）', hit === tot && tot === 15);
  let av = (st, k) => meanOf(fs[st].map((f) => f[k])), others = (k, st) => [0, 1, 2, 3, 4].filter((s) => s !== st).map((s) => av(s, k));
  check('δ の割合は N3 がいちばん大きく（' + fmtN(av(4, 'dr'), 2) + '）、α の割合は覚醒がいちばん大きい（' + fmtN(av(0, 'ar'), 2) + '）。ほかの段階はしきい値より下', av(4, 'dr') > THR11.dr && Math.max(...others('dr', 4)) < THR11.dr && av(0, 'ar') > THR11.ar && Math.max(...others('ar', 0)) < THR11.ar);
  check('あごの筋電は REM がいちばん小さく（' + fmtN(av(1, 'emg'), 1) + ' µV）、眼のすばやい動きは REM がいちばん大きい（' + fmtN(av(1, 'eog'), 1) + ' µV、ほかは ' + fmtN(Math.max(...others('eog', 1)), 1) + ' 以下）', av(1, 'emg') < Math.min(...others('emg', 1)) && av(1, 'eog') > 1.5 * Math.max(...others('eog', 1)));
  check('紡錘波の数は N2 で ' + fmtN(av(3, 'sp'), 1) + ' 回（2 回以上）、N1 で ' + fmtN(av(2, 'sp'), 1) + ' 回（2 回未満）。脳波の大きさは N3（' + fmtN(rmsE[4], 0) + ' µV）が N1（' + fmtN(rmsE[2], 0) + ' µV）の 2 倍以上', fs[3].every((f) => f.sp >= 2) && fs[2].every((f) => f.sp < 2) && rmsE[4] > 2 * rmsE[2] && rmsE[4] < 100 && rmsE[2] > 5);
  let p = nightPlan11(1), cnt = [0, 0, 0, 0, 0], n3a = 0, n3b = 0, ra = 0, rb = 0;
  for (let i = 0; i < p.length; i++) { cnt[p[i]]++; if (p[i] === 4) i < NEP11 / 2 ? n3a++ : n3b++; if (p[i] === 1) i < NEP11 / 2 ? ra++ : rb++; }
  check('一晩の模型：5 つの段階の区間の合計が 960（8 時間）、覚醒から始まり、N3 は前半に多く（' + n3a + ' と ' + n3b + '）、REM は後半に多い（' + ra + ' と ' + rb + '）', p.length === NEP11 && sumOf(cnt) === NEP11 && cnt.every((c) => c > 0) && p[0] === 0 && n3a > n3b && rb > ra);
  let e1 = makeEpoch11(3, 77, 3, 0), e2 = makeEpoch11(3, 77, 3, 0), e3 = makeEpoch11(3, 78, 3, 0), before = rngState;
  check('同じ種・同じ区間なら同じ信号、別の区間ならちがう（1e-6 に丸めたハッシュ）。一晩の模型も種で決まる', intHash([e1.eeg, e1.eog, e1.emg]) === intHash([e2.eeg, e2.eog, e2.emg]) && intHash([e1.eeg]) !== intHash([e3.eeg]) && intHash([nightPlan11(1)]) === intHash([p]) && intHash([nightPlan11(2)]) !== intHash([p]) && rngState === before);
  let ok3 = 0, n3 = 0; for (let st = 0; st < 5; st++) for (let q = 0; q < 6; q++) { n3++; if (scoreEpoch11(5, st * 10 + q, st, 3) === st) ok3++; }
  check('ばらつき 3 では規則がまちがえはじめる（一致 ' + ok3 + ' / ' + n3 + '：全部は合わないが、半分以上は合う）', ok3 < n3 && ok3 > n3 / 2);
  reportSelfTest();
}

// ==================================================
// ここから下は「脳をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の記録室：藍色の部屋、ラベンダーの波形、オレンジの合図）
const NIGHT = [20, 22, 43];              // 背景（夜の藍色）
const INK = [236, 232, 224];             // 文字（オフホワイト）
const LAV = [178, 160, 255], ORANGE = [255, 160, 88], TEAL = [104, 204, 222], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [156, 159, 194], PANEL = [30, 33, 62], LINEC = [70, 74, 116];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function nightBg() { background(...NIGHT); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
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
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数 FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q) {         // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / FS, c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'lp') { b1 = 1 - c; b0 = b2 = (1 - c) / 2; }
  else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
  else { b0 = 1; b1 = -2 * c; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
function bqStep(f, x) {                // 1 点入れて 1 点出す：y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
  let y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y;
}
function bqReset(f) { f.x1 = f.x2 = f.y1 = f.y2 = 0; }
function bqRun(f, arr) { bqReset(f); let o = new Float64Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = bqStep(f, arr[i]); bqReset(f); return o; }
function bqGain(f, freq) {             // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / FS, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return Math.hypot(nr, ni) / Math.hypot(dr, di);
}
function bqNoiseGain(f) {              // 白色ノイズ（RMS 1）を通したときの出力の RMS = √(Σ h[n]²)（h はインパルス応答）
  let g = { b0: f.b0, b1: f.b1, b2: f.b2, a1: f.a1, a2: f.a2, x1: 0, x2: 0, y1: 0, y2: 0 }, s = 0;
  for (let n = 0; n < 6000; n++) { let h = bqStep(g, n === 0 ? 1 : 0); s += h * h; }
  return Math.sqrt(s);
}
// ---- 高速フーリエ変換（基数 2）と、パワースペクトル（ウェルチ法：ハン窓、半分ずつ重ねて平均）
function fftInPlace(re, im) {          // 長さは 2 のべき。その場で書きかえる
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        let a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function segPsd(x, start, nseg, useHann) {   // 1 区間の片側パワースペクトル密度 [単位²/Hz]。全部の周波数で足して df をかけると、区間の 2 乗平均（窓の重みつき）
  let re = new Float64Array(nseg), im = new Float64Array(nseg), ws = 0;
  for (let i = 0; i < nseg; i++) { let w = useHann ? 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / nseg) : 1; re[i] = x[start + i] * w; ws += w * w; }
  fftInPlace(re, im);
  let p = new Float64Array(nseg / 2 + 1);
  for (let k = 0; k <= nseg / 2; k++) p[k] = ((k === 0 || k === nseg / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k])) / (ws * FS);
  return p;
}
function welchPsd(x, nseg) {           // 長い記録を nseg 点の区間（半分ずつ重ねる）に分け、スペクトルを平均する。p[k] は周波数 k·FS/nseg
  let p = new Float64Array(nseg / 2 + 1), cnt = 0;
  for (let s = 0; s + nseg <= x.length; s += nseg / 2) { let q = segPsd(x, s, nseg, true); for (let k = 0; k < p.length; k++) p[k] += q[k]; cnt++; }
  if (cnt) for (let k = 0; k < p.length; k++) p[k] /= cnt;
  return p;
}
function psdBand(p, nseg, f1, f2) {    // f1 ≤ f < f2 の帯域のパワー [単位²]（密度 × 周波数の刻み df の和）
  let df = FS / nseg, s = 0;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f < f2) s += p[k] * df; }
  return s;
}
function psdPeak(p, nseg, f1, f2) {    // f1〜f2 でいちばん強い周波数 [Hz]
  let df = FS / nseg, bk = -1;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f <= f2 && (bk < 0 || p[k] > p[bk])) bk = k; }
  return bk * df;
}
// ---- 合成の脳波：リズム = 白色ノイズを共振するバイカッド（帯域通過）に通したもの。背景 = 1/f に近いノイズ
// （本物の記録は使わない。振幅の単位は µV）
const BAND_NAMES = ['δ', 'θ', 'α', 'β', 'γ'];
const BAND_LO = [0.5, 4, 8, 13, 30], BAND_HI = [4, 8, 13, 30, 45];   // 帯域の境目 [Hz]（教科書によって少しちがう）
const BAND_F0 = [2, 6, 10, 20, 38], BAND_Q = [1.5, 4, 6, 4, 6];      // 各リズムの中心の周波数と鋭さ Q
const BAND_COL = [[122, 150, 255], [104, 204, 222], [178, 160, 255], [255, 160, 88], [255, 118, 160]];
function rhythmNew(f0, q) { let f = bqMake('bp', f0, q); return { f, g: 1 / bqNoiseGain(f) }; }
function rhythmStep(r) { return bqStep(r.f, randn()) * r.g; }        // RMS がほぼ 1 のリズムを 1 点
function bandRhythm(b) { return rhythmNew(BAND_F0[b], BAND_Q[b]); }
function pinkNew() {                   // 1/f に近いノイズ（1 次の低域通過 3 つの和）+ 0.5 Hz の高域通過（アンプの時定数のかわり）
  let p = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 };
  let q = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 }, s = 0;
  for (let n = 0; n < 20000; n++) { let h = pinkRaw(q, n === 0 ? 1 : 0); s += h * h; }
  p.g = 1 / Math.sqrt(s); return p;
}
function pinkRaw(p, w) {
  p.s0 = 0.99765 * p.s0 + w * 0.099046; p.s1 = 0.963 * p.s1 + w * 0.2965164; p.s2 = 0.57 * p.s2 + w * 1.0526913;
  return bqStep(p.hp, p.s0 + p.s1 + p.s2 + w * 0.1848);
}
function pinkStep(p) { return pinkRaw(p, randn()) * p.g; }           // RMS がほぼ 1
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
