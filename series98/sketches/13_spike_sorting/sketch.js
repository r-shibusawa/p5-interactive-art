// ============================================
// 13 スパイクを仕分ける ─ 1 本の細い電極には、近くの 2〜3 個の細胞のスパイクがまざって入る（細胞の外で測るので、大きさは数十〜百数十 µV）。
// ① 検出：ノイズの大きさ σ を「絶対値の中央値 / 0.6745」で見積もり、−4.5σ より下がった所をスパイクとする
// ② 切り出し：谷の位置をそろえて、前 0.5 ms・後 1 ms（30 点）を切り出す
// ③ 特徴：30 点の波形を、ばらつきがいちばん大きい 2 つの向き（主成分 PC1・PC2）の 2 つの数にまとめる
// ④ まとまりに分ける：2 つの数の平面で、k 平均法で k 個のまとまりに分ける → 「どの細胞のスパイクか」
// 信号は全部ここで合成したもの（サンプリング 20 kHz、種つき）なので、正解とくらべて正答率が出せる。
// 主成分分析はシリーズ 60、k 平均法はシリーズ 61 でくわしく。ここでは最小限の実装。
// 2・3 細胞の数　↑↓ ノイズの大きさ　O スパイクの重なりを 許す／作らない　N 新しい種　スペース 流れを止める　S 画像を保存
// ============================================

const FS13 = 20000;                      // サンプリング周波数 [Hz]（1 点 = 0.05 ms）
const DUR13 = 6;                         // ★ 記録の長さ [s]
const UNITS13 = [                        // ★ 細胞ごとの波形：谷の深さ [µV]・谷の幅 [ms]、あとの山の高さ [µV]・おくれ [ms]・幅 [ms]、発火の速さ [Hz]
  { amp: -160, wid: 0.12, pos: 50, lag: 0.35, wid2: 0.20, hz: 7 },
  { amp: -95, wid: 0.25, pos: 30, lag: 0.60, wid2: 0.30, hz: 5 },
  { amp: -60, wid: 0.15, pos: 55, lag: 0.30, wid2: 0.15, hz: 8 },
];
const THRESH13 = 4.5;                    // ★ しきい値は σ の何倍か
const PRE13 = 10, SNIP13 = 30;           // 切り出し：谷の前 10 点（0.5 ms）、全部で 30 点（1.5 ms）
const GAP13 = 2.5;                       // 重なりを作らないとき、スパイクどうしを最低これだけ離す [ms]
let nUnits13 = 3, noise13 = 8, overlap13 = false, seed13 = 1, run13 = true, view13 = 0;
let rec13 = null, sorted13 = null, score13 = null;

function unitShape(u, tMs) { return u.amp * Math.exp(-0.5 * (tMs / u.wid) ** 2) + u.pos * Math.exp(-0.5 * ((tMs - u.lag) / u.wid2) ** 2); }   // 1 個のスパイクの波形 [µV]
function makeRecording(nU, noiseSd, seed, durS, allowOverlap) {   // 合成した記録。乱数の順番：細胞ごとの発火の時刻 → 全サンプルのノイズ
  rngPush(seed);
  let n = Math.round(durS * FS13), x = new Float32Array(n), ev = [];
  for (let u = 0; u < nU; u++) for (let t = rndExp(UNITS13[u].hz); t < durS - 0.01; t += 0.003 + rndExp(UNITS13[u].hz)) if (t > 0.01) ev.push({ i: Math.round(t * FS13), u });   // 不応期 3 ms
  ev.sort((a, b) => a.i - b.i || a.u - b.u);
  let truth = [];
  for (let e of ev) if (allowOverlap || !truth.length || e.i - truth[truth.length - 1].i >= (GAP13 / 1000) * FS13) truth.push(e);
  for (let e of truth) for (let k = -12; k <= 32; k++) x[e.i + k] += unitShape(UNITS13[e.u], (k * 1000) / FS13);
  for (let i = 0; i < n; i++) x[i] += noiseSd * randn();
  rngPop();
  return { x, truth, n };
}
function noiseSigma(x) {                 // 中央値からノイズの標準偏差を見積もる（スパイクにひっぱられにくい）。10 点に 1 点だけ使う
  let a = []; for (let i = 0; i < x.length; i += 10) a.push(Math.abs(x[i]));
  a.sort((p, q) => p - q); return a[a.length >> 1] / 0.6745;
}
function detectSpikes(x, thr) {          // しきい値より下がったら、そこから 1 ms の中のいちばん深い点を谷とする。谷から 1.5 ms は次を探さない
  let out = [];
  for (let i = PRE13; i < x.length - SNIP13; i++) if (x[i] < thr) {
    let m = i; for (let k = i + 1; k <= i + 20; k++) if (x[k] < x[m]) m = k;
    if (m + SNIP13 - PRE13 < x.length) out.push(m);
    i = m + SNIP13 - 1;
  }
  return out;
}
function topTwoPCs(snips) {              // 共分散行列を作り、べき乗法で大きい順に 2 つの固有ベクトルを求める
  let d = SNIP13, mu = new Float64Array(d), cov = new Float64Array(d * d), m = snips.length;
  for (let s of snips) for (let i = 0; i < d; i++) mu[i] += s[i] / m;
  for (let s of snips) for (let i = 0; i < d; i++) { let a = s[i] - mu[i]; for (let j = i; j < d; j++) cov[i * d + j] += (a * (s[j] - mu[j])) / m; }
  for (let i = 0; i < d; i++) for (let j = 0; j < i; j++) cov[i * d + j] = cov[j * d + i];
  let pcs = [], vars = [];
  for (let c = 0; c < 2; c++) {
    let v = new Float64Array(d), lam = 0; for (let i = 0; i < d; i++) v[i] = 1 + 0.37 * i * (c + 1) % 1.3;   // 決まった出発点
    for (let it = 0; it < 300; it++) {
      for (let p of pcs) { let dp = 0; for (let i = 0; i < d; i++) dp += v[i] * p[i]; for (let i = 0; i < d; i++) v[i] -= dp * p[i]; }   // 前の向きの成分を引く
      let w = new Float64Array(d); for (let i = 0; i < d; i++) { let s = 0; for (let j = 0; j < d; j++) s += cov[i * d + j] * v[j]; w[i] = s; }
      lam = Math.hypot(...w); if (!(lam > 1e-12)) break;
      for (let i = 0; i < d; i++) v[i] = w[i] / lam;
    }
    let big = 0; for (let i = 1; i < d; i++) if (Math.abs(v[i]) > Math.abs(v[big])) big = i;
    if (v[big] < 0) for (let i = 0; i < d; i++) v[i] = -v[i];   // 符号をそろえる（いちばん大きい成分を正に）
    pcs.push(v); vars.push(lam);
  }
  return { mu, pcs, vars };
}
function kMeans2d(pts, k) {              // 2 次元の k 平均法。出発点は乱数を使わず 3 通り（いちばん遠い点をつぎつぎ選ぶ／PC1 の順に等分／PC2 の順に等分）ためして、
  let best = null;                       // まとまりの中のばらつきの合計がいちばん小さい結果を使う
  for (let how = 0; how < 3; how++) {
    let cents = [];
    if (how === 0) {
      let first = 0; for (let i = 1; i < pts.length; i++) if (pts[i][0] < pts[first][0]) first = i;
      cents.push(pts[first].slice());
      while (cents.length < k) { let bi = 0, bd = -1; for (let i = 0; i < pts.length; i++) { let dm = Infinity; for (let c of cents) dm = Math.min(dm, (pts[i][0] - c[0]) ** 2 + (pts[i][1] - c[1]) ** 2); if (dm > bd) { bd = dm; bi = i; } } cents.push(pts[bi].slice()); }
    } else {
      let ord = pts.map((q, i) => i).sort((a, b) => pts[a][how - 1] - pts[b][how - 1] || a - b);
      for (let c = 0; c < k; c++) cents.push(pts[ord[Math.floor(((c + 0.5) * pts.length) / k)]].slice());
    }
    let labels = new Array(pts.length).fill(-1), cost = 0;
    for (let it = 0; it < 60; it++) {
      let moved = false; cost = 0;
      for (let i = 0; i < pts.length; i++) { let b = 0, bd = Infinity; for (let c = 0; c < k; c++) { let dd = (pts[i][0] - cents[c][0]) ** 2 + (pts[i][1] - cents[c][1]) ** 2; if (dd < bd) { bd = dd; b = c; } } cost += bd; if (labels[i] !== b) { labels[i] = b; moved = true; } }
      if (!moved) break;
      for (let c = 0; c < k; c++) { let sx = 0, sy = 0, m = 0; for (let i = 0; i < pts.length; i++) if (labels[i] === c) { sx += pts[i][0]; sy += pts[i][1]; m++; } if (m) cents[c] = [sx / m, sy / m]; }
    }
    if (!best || cost < best.cost * (1 - 1e-9)) best = { labels, cents, cost };
  }
  return best;
}
function sortSpikes(x, k) {              // ① 検出 → ② 切り出し → ③ 主成分 → ④ k 平均法
  let sigma = noiseSigma(x), thr = -THRESH13 * sigma, det = detectSpikes(x, thr);
  let snips = det.map((m) => Array.from(x.subarray(m - PRE13, m - PRE13 + SNIP13)));
  if (snips.length < k + 2) return { sigma, thr, det, snips, feats: [], labels: [], pca: null };
  let pca = topTwoPCs(snips);
  let feats = snips.map((s) => [0, 1].map((c) => { let v = 0; for (let i = 0; i < SNIP13; i++) v += (s[i] - pca.mu[i]) * pca.pcs[c][i]; return v; }));
  return { sigma, thr, det, snips, feats, labels: kMeans2d(feats, k).labels, pca };
}
function bestPermAccuracy(labels, units, k) {   // まとまりの番号と細胞の番号の対応を全部ためして、いちばん合う対応での正答率
  let perms = k === 2 ? [[0, 1], [1, 0]] : [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], best = -1, bp = perms[0], m = 0;
  for (let i = 0; i < labels.length; i++) if (units[i] >= 0) m++;
  for (let p of perms) { let ok = 0; for (let i = 0; i < labels.length; i++) if (units[i] >= 0 && p[labels[i]] === units[i]) ok++; if (ok > best) { best = ok; bp = p; } }
  return { acc: m ? best / m : 0, perm: bp, matched: m };
}
function scoreSorting(rec, so, k) {      // 検出した谷を、正解のスパイク（± 0.5 ms 以内）と対応させる
  let units = [], ti = 0, found = 0;
  for (let m of so.det) {
    while (ti < rec.truth.length && rec.truth[ti].i < m - 10) ti++;
    let hit = ti < rec.truth.length && Math.abs(rec.truth[ti].i - m) <= 10; units.push(hit ? rec.truth[ti].u : -1); if (hit) { found++; ti++; }
  }
  let bp = bestPermAccuracy(so.labels, units, k);
  return { units, found, falsePos: so.det.length - found, acc: bp.acc, perm: bp.perm };
}
function rebuild13() { rec13 = makeRecording(nUnits13, noise13, 1300 + seed13, DUR13, overlap13); sorted13 = sortSpikes(rec13.x, nUnits13); score13 = scoreSorting(rec13, sorted13, nUnits13); }

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  darkBg();
  hudTitle('スパイクを仕分ける：検出 → 切り出し → 主成分 → まとまり', '2・3 細胞の数　↑↓ ノイズ　O 重なりを 許す／作らない　N 新しい種　スペース 流れを止める／動かす　S 画像を保存');
  let cols = [YEL, CYA, MAG], so = sorted13, sc = score13, winN = 3000;   // 画面に出すのは 150 ms（3000 点）
  if (run13) view13 = (view13 + 40) % (rec13.n - winN);
  // ---- 上：電極の信号
  let g = { x: 70, y: 112, w: width - 110, h: height * 0.24, x0: view13, x1: view13 + winN, y0: -200, y1: 100 };
  plotAxes(g, '', '① 電極の電位 [µV]　' + fmtN(view13 / FS13, 2) + '〜' + fmtN((view13 + winN) / FS13, 2) + ' 秒（サンプリング ' + FS13 / 1000 + ' kHz）', [], [-200, -100, 0, 100]);
  stroke(...INK); strokeWeight(1); noFill(); beginShape(); for (let i = 0; i < winN; i += 2) vertex(g.x + (i / winN) * g.w, gY(g, rec13.x[view13 + i])); endShape();
  hLine(g, so.thr, BADC); note('しきい値 −' + THRESH13 + 'σ = ' + fmtN(so.thr, 0) + ' µV', g.x + g.w - 158, gY(g, so.thr) + 16, BADC, 12);   // 名前は線の下に（波形と重ならないように）
  for (let j = 0; j < so.det.length; j++) {
    let m = so.det[j]; if (m < view13 || m >= view13 + winN) continue;
    let px = g.x + ((m - view13) / winN) * g.w, c = cols[so.labels[j] === undefined ? 0 : so.labels[j]], u = sc.units[j];
    noStroke(); fill(...c); triangle(px - 6, g.y + 4, px + 6, g.y + 4, px, g.y + 15);
    fill(...(u >= 0 && sc.perm[so.labels[j]] === u ? DIMC : BADC)); textSize(11); textAlign(CENTER, BASELINE); text(u >= 0 ? '細胞' + 'ABC'[u] : '?', px, g.y + g.h - 5); textAlign(LEFT, BASELINE);
  }
  // ---- 下：切り出した波形、主成分の平面、結果
  let by = g.y + g.h + 56, bh = height - by - 70, bw = (width - 140) / 3;
  let gs = { x: 70, y: by, w: bw - 50, h: bh, x0: -0.5, x1: 1.0, y0: -220, y1: 110 };
  plotAxes(gs, '時間 [ms]（0 = 谷）', '② 切り出した波形 [µV]（色 = まとまり）', [-0.5, 0, 0.5, 1], [-200, -100, 0, 100]);
  let stride = Math.max(1, Math.ceil(so.snips.length / 90)); strokeWeight(1); noFill();
  for (let j = 0; j < so.labels.length; j += stride) { let c = cols[so.labels[j]]; stroke(c[0], c[1], c[2], 120); beginShape(); for (let i = 0; i < SNIP13; i++) vertex(gX(gs, ((i - PRE13) * 1000) / FS13), gY(gs, so.snips[j][i])); endShape(); }
  let fx = 1, fy = 1; for (let f of so.feats) { fx = Math.max(fx, Math.abs(f[0])); fy = Math.max(fy, Math.abs(f[1])); }
  let gp = { x: 70 + bw + 20, y: by, w: bw - 50, h: bh, x0: -fx * 1.1, x1: fx * 1.1, y0: -fy * 1.1, y1: fy * 1.1 };
  plotAxes(gp, 'PC1', '③④ 主成分の平面（1 点 = 1 個のスパイク）', [0], [0]);
  noStroke();
  for (let j = 0; j < so.feats.length; j++) {
    let c = cols[so.labels[j]], u = sc.units[j], good = u >= 0 && sc.perm[so.labels[j]] === u;
    fill(c[0], c[1], c[2], 200); circle(gX(gp, so.feats[j][0]), gY(gp, so.feats[j][1]), 6);
    if (!good) { noFill(); stroke(...BADC); strokeWeight(1.5); circle(gX(gp, so.feats[j][0]), gY(gp, so.feats[j][1]), 12); noStroke(); }
  }
  note('PC2', gp.x + 4, gp.y + 16, INK, 13);
  let tx = 70 + 2 * bw + 20, ty = by + 6, cnt = [0, 0, 0]; for (let l of so.labels) cnt[l]++;
  note('結果（正解とくらべる）', tx, ty, INK, 16);
  note('作ったスパイク ' + rec13.truth.length + ' 個　検出 ' + so.det.length + ' 個', tx, ty + 30, INK, 14);
  note('見つけた ' + sc.found + ' 個　見のがし ' + (rec13.truth.length - sc.found) + ' 個　まちがい検出 ' + sc.falsePos + ' 個', tx, ty + 52, DIMC, 13);
  note('仕分けの正答率', tx, ty + 86, DIMC, 13); note(so.labels.length ? fmtN(sc.acc * 100, 1) + ' %' : '—', tx, ty + 122, sc.acc > 0.95 ? OKC : YEL, 32);
  for (let c = 0; c < nUnits13; c++) { noStroke(); fill(...cols[c]); circle(tx + 6, ty + 150 + c * 22 - 4, 9); note('まとまり ' + (c + 1) + '：' + cnt[c] + ' 個 → 細胞 ' + 'ABC'[sc.perm[c]], tx + 20, ty + 150 + c * 22, INK, 13); }
  note('赤い輪・赤い字 = 正解とちがう仕分け', tx, ty + 226, BADC, 13);
  note('ノイズ σ：入れた値 ' + noise13 + ' µV、見積もり ' + fmtN(so.sigma, 1) + ' µV', tx, ty + 252, DIMC, 13);
  note('重なり：' + (overlap13 ? '許す（2 つの波形が足されて形がくずれる）' : '作らない（' + GAP13 + ' ms 以上離す）') + '　種 ' + seed13, tx, ty + 274, DIMC, 13);
  note('細胞の外で測るので、スパイクは下向きの谷。細胞ごとに、電極との位置や形で波形がちがう', 30, height - 14, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '2' || key === '3') nUnits13 = +key;
  if (key === UP_ARROW) noise13 = clampv(noise13 + 4, 4, 48);
  if (key === DOWN_ARROW) noise13 = clampv(noise13 - 4, 4, 48);
  if (key === 'o' || key === 'O') overlap13 = !overlap13;
  if (key === 'n' || key === 'N') seed13++;
  if (key === ' ') run13 = !run13;
  if (key === 's' || key === 'S') saveCanvas('spike_sorting', 'png');
  if (key !== ' ') rebuild13();
  return false;
}

// やってみよう
// 1. 主成分の平面に、点のまとまりはいくつ見える？ 切り出した波形の色分けと見くらべよう
// 2. ↑ でノイズを大きくしていく。まとまりがくっつき始めるのは何 µV くらい？ 最初にまざるのはどの 2 つ？
// 3. O で重なりを許すと、赤い輪（まちがい）はどこに出る？ 電極の信号で、重なった所をさがそう
// 4. 2 を押して細胞を 2 個に。正答率は？
// 5. ★ THRESH13 を 3 にすると「まちがい検出」が、6 にすると「見のがし」が増える。なぜ？
// 6. ★ UNITS13 の 3 つ目の amp を −95 に近づけると（似た波形）、仕分けはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let rc = makeRecording(3, 8, 501, 4, false), so = sortSpikes(rc.x, 3), sc = scoreSorting(rc, so, 3);
  check('ノイズ σ の見積もり（絶対値の中央値 / 0.6745）は、入れた 8 µV と ± 10% で合う（' + fmtN(so.sigma, 2) + '）', Math.abs(so.sigma / 8 - 1) < 0.1);
  check('重なりのない記録で、検出の数 = 作った数（' + so.det.length + ' と ' + rc.truth.length + '、ずれ 5% 以内）で、99% 以上を見つける', rc.truth.length > 40 && Math.abs(so.det.length - rc.truth.length) <= 0.05 * rc.truth.length && sc.found >= 0.99 * rc.truth.length);
  let p = so.pca, d00 = 0, d11 = 0, d01 = 0; for (let i = 0; i < SNIP13; i++) { d00 += p.pcs[0][i] ** 2; d11 += p.pcs[1][i] ** 2; d01 += p.pcs[0][i] * p.pcs[1][i]; }
  let v1 = varOf(so.feats.map((f) => f[0])), v2 = varOf(so.feats.map((f) => f[1]));
  check('2 つの主成分は長さ 1 でたがいに直交し、PC1 のばらつき ≥ PC2 のばらつき > 0', near(d00, 1, 1e-9) && near(d11, 1, 1e-9) && Math.abs(d01) < 1e-6 && v1 >= v2 && v2 > 0);
  check('べき乗法の固有値 = その向きの点のばらつき（分散）と 0.1% で合う', Math.abs(p.vars[0] / v1 - 1) < 1e-3 && Math.abs(p.vars[1] / v2 - 1) < 1e-3);
  check('よく離れた 3 個の細胞の正答率は 95% より高い（' + fmtN(sc.acc * 100, 1) + '%）', sc.acc > 0.95 && so.labels.length > 40);
  let r2 = makeRecording(2, 8, 502, 4, false), s2 = sortSpikes(r2.x, 2), c2 = scoreSorting(r2, s2, 2);
  check('2 個の細胞でも 95% より高い（' + fmtN(c2.acc * 100, 1) + '%、' + s2.det.length + ' 個）', c2.acc > 0.95 && s2.labels.length > 25);
  check('番号の対応を入れかえても正答率は同じ（まとまりの番号に意味はない）', bestPermAccuracy([0, 0, 1, 1, 2], [2, 2, 0, 0, 1], 3).acc === 1 && near(bestPermAccuracy([0, 0, 1, 1, 2], [2, 2, 0, 1, 1], 3).acc, 0.8, 1e-12));
  let ra = makeRecording(3, 8, 77, 1, false), rb = makeRecording(3, 8, 77, 1, false), rd = makeRecording(3, 8, 78, 1, false);
  check('同じ種なら同じ記録・同じ仕分け、ちがう種ならちがう記録', intHash([ra.x]) === intHash([rb.x]) && intHash([ra.x]) !== intHash([rd.x]) && intHash([sortSpikes(ra.x, 3).labels]) === intHash([sortSpikes(rb.x, 3).labels]));
  reportSelfTest();
}

// ==================================================
// ここから下は「神経の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（暗室のオシロスコープ：黄色の波形、水色の補助線、白っぽい文字）
const BGC = [17, 13, 27];                // 背景（暗室）
const INK = [238, 234, 224];             // 文字
const YEL = [255, 214, 64], CYA = [104, 218, 232], MAG = [244, 114, 168], OKC = [126, 224, 150], BADC = [255, 112, 92];
const DIMC = [158, 152, 182], PANEL = [27, 22, 41], LINEC = [66, 58, 92], VIO = [168, 140, 255];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function darkBg() { background(...BGC); }
function meanOf(a) { let s = 0; for (let v of a) s += v; return a.length ? s / a.length : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return a.length ? s / a.length : 0; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
function rndExp(lam) { return -Math.log(1 - rnd()) / lam; }   // 指数分布（平均 1/lam）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.01, 1.01) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.01, 1.01) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 110);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtTick(v), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(fmtTick(v), g.x - 5, gY(g, v));
  textAlign(RIGHT, TOP); fill(...INK); textSize(13); text(xl, g.x + g.w, g.y + g.h + 20);
  textAlign(LEFT, BASELINE); text(yl, g.x, g.y - 7);
}
function fmtTick(v) { return String(+v.toPrecision(4)).replace('-', '−'); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function hLine(g, v, col, txt) {       // 横の点線（しきい値など）と名前
  stroke(...col); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, v), g.x + g.w, gY(g, v)); drawingContext.setLineDash([]);
  if (txt) { noStroke(); fill(...col); textSize(12); textAlign(RIGHT, BOTTOM); text(txt, g.x + g.w - 4, gY(g, v) - 2); textAlign(LEFT, BASELINE); }
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
