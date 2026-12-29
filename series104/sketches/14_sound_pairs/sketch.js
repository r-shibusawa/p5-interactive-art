// ============================================
// 14 音の一対比較 🔊 ─ 短い音を 2 つ聞いて「どちらが澄んでいる？」。ことばで点をつけにくい音でも、くらべるだけなら答えやすい。
// 6 つの音は、倍音のずれと雑音をだんだん増やして合成したもの（どれも同じ高さ・同じ長さ・同じ実効値）。「ずれと雑音が少ないほど澄んで聞こえる」は、この教材で決めた模型
// 絵は、音の波を円に巻きつけたもの。くり返しがそろった音は 1 本の線に重なり、ずれや雑音があると、ほどけて広がる
// 図をクリック（または 1・2）音を聞く　スペース 2 つ続けて聞く　Q 音を止める　A 自分も答える（← → で選ぶ）　N 別の評価者　R 最初から　S 画像を保存
// ★ 音量は小さめから。音は、クリックかキーを押すまで鳴らない
// ============================================

const FS14 = 22050, PERIOD14 = 56, F014 = FS14 / PERIOD14;      // 標本化周波数、1 周期の点の数 → 高さ 393.75 Hz
const MUR14 = [0.35, 0, 0.8, 0.15, 1, 0.55];                    // ★ 音 い〜へ の「にごり」（0 = そろっている、1 = ずれと雑音が多い）
const SN14 = 'いろはにほへ', DUR14 = 0.9, ROUND14 = 20;         // 名前、長さ [秒]、合成の評価者の人数
let snd14 = null, ord14 = [], res14 = null, at14 = 0, clk14 = 0, me14 = false, mine14 = null, meAt14 = 0, seed14 = 14, flash14 = [0, 0], img14 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); snd14 = MUR14.map((u, i) => synth14(u, i)); img14 = snd14.map((s, i) => knot14(s, i)); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { stopAudio(); me14 = false; seed14 = 14; rebuild14(); }
function clear14(i) { return 1.8 - 3.6 * MUR14[i]; }           // 仕込んだ「澄み」（log の強さ）
function synth14(u, i) {                 // 倍音 6 本。u が大きいほど、倍音がばらばらにずれ、雑音がまざる
  rngPush(1400 + i); let n = Math.round(FS14 * DUR14), o = new Float64Array(n), lp = 0, det = [0, 1, 2, 3, 4, 5].map(() => (rnd() < 0.5 ? -1 : 1) * (0.5 + 0.5 * rnd()));
  for (let h = 1; h <= 6; h++) { let a = Math.pow(0.62, h - 1), f = h * F014 * (1 + (h > 1 ? 0.045 * u * det[h - 1] : 0)); for (let t = 0; t < n; t++) o[t] += a * Math.sin((2 * Math.PI * f * t) / FS14); }
  for (let t = 0; t < n; t++) { lp += 0.35 * (2 * rnd() - 1 - lp); o[t] += 1.1 * u * lp; }
  for (let t = 0; t < n; t++) { let s = t / FS14, e = Math.min(1, s / 0.03) * Math.min(1, (DUR14 - s) / 0.15) * Math.exp(-1.2 * s); o[t] *= Math.max(0, e); }
  rngPop(); let r = Math.sqrt(meanOf(o.map((v) => v * v))); return o.map((v) => (v * 0.16) / r);       // 実効値を 0.16 にそろえる
}
function pairList14(p) {                 // 15 組。奇数番めの人は左右を逆に、順番は人ごとに変える
  let o = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) o.push((i + j + p) % 2 ? [i, j] : [j, i]); return shuffled(o);
}
function rebuild14() {
  rngPush(seed14 * 141); ord14 = []; for (let p = 0; p < ROUND14; p++) for (let [a, b] of pairList14(p)) ord14.push([a, b, rnd() < logistic(clear14(a) - clear14(b)) ? 0 : 1]);
  mine14 = { list: pairList14(1), wn: winZero(6) }; rngPop(); res14 = winZero(6); at14 = 0; meAt14 = 0; clk14 = 0;
}
function scale14(wn) { let w = wn.map((r, i) => r.map((v, j) => (i === j ? 0 : v + 0.5))), p = new Array(6).fill(1); for (let k = 0; k < 40; k++) p = btStep(w, p); return p.map(Math.log); }   // ブラッドリー–テリー（どの組にも引き分け 1 回を足して、全勝でも有限に）
function knot14(s, i) {                  // 波を円に巻く：3 周期で 1 回り、40 回り分を重ねる
  let g = createGraphics(560, 560); g.pixelDensity(1); let c = g.drawingContext, col = mixCol(AIC, SHU, MUR14[i]); c.translate(280, 280); c.lineWidth = 1.6; c.lineJoin = 'round';
  for (let r = 0; r < 40; r++) { c.strokeStyle = 'rgba(' + col.map((v) => Math.round(v)).join(',') + ',0.22)'; c.beginPath(); let t0 = Math.round(0.05 * FS14 / PERIOD14) * PERIOD14 + r * 6 * PERIOD14, e = Math.exp((-1.2 * t0) / FS14); for (let k = 0; k <= 3 * PERIOD14; k++) { let a = (2 * Math.PI * k) / (3 * PERIOD14) - Math.PI / 2, R = 168 + 150 * clampv(s[t0 + k] / e, -0.72, 0.72); if (k) c.lineTo(R * Math.cos(a), R * Math.sin(a)); else c.moveTo(R * Math.cos(a), R * Math.sin(a)); } c.stroke(); }
  return g;
}
function now14() { return me14 ? (meAt14 < 15 ? mine14.list[meAt14] : null) : ord14[at14]; }
function geo14() { let s = Math.min(330, width * 0.26, height - 420); return { s, y: 116 + s / 2, xs: [40 + s / 2, 40 + s * 1.5 + 30] }; }

function draw() {
  paperBg();
  hudTitle('音の一対比較：どちらが澄んでいる？　🔊 音量は小さめから', '図をクリック（または 1・2）音を聞く　スペース 2 つ続けて聞く　Q 音を止める　A ' + (me14 ? '自分の答えをやめる' : '自分も答える（← → で選ぶ）') + '　N 別の評価者　R 最初から　S 画像を保存');
  let dt = Math.min(deltaTime, 100) / 1000; if (!me14 && at14 < ord14.length - 1) { clk14 += dt; let gap = at14 < 3 ? 1.1 : at14 < 45 ? 0.15 : 0.06; if (clk14 > gap) { clk14 = 0; let [a, b, w] = ord14[at14]; res14[w ? b : a][w ? a : b]++; at14++; } }
  // ---- 左上：いまの 2 つの音
  let { s, y, xs } = geo14(), p = now14();
  if (p) for (let k = 0; k < 2; k++) { flash14[k] = Math.max(0, flash14[k] - dt); let on = flash14[k] > 0, win = !me14 && (clk14 > 0.5 || at14 > 2) && p[2] === k; stroke(...(on ? KIN : win ? SHU : LINEC)); strokeWeight(on || win ? 6 : 1.5); fill(...PANEL); circle(xs[k], y, s); image(img14[p[k]], xs[k] - s / 2, y - s / 2, s, s); note('音 ' + SN14[p[k]], xs[k], y + 8, INK, 22, CENTER); note(on ? '再生中' : k ? '2：右の音' : '1：左の音', xs[k], y + s / 2 + 24, on ? KIN : DIMC, 14, CENTER); }
  else note('15 組おわりました。下の「あなたの回答」を見よう（A でもどる）', 40, y, INK, 17);
  let by = y + s / 2 + 56; if (me14) note(p ? '問い ' + (meAt14 + 1) + ' / 15：澄んでいると思うほうを ← →（音は 1・2 で何度でも）' : '', 40, by, KIN, 16); else note('合成の評価者 ' + (Math.floor(at14 / 15) + 1) + ' 人め：問い ' + ((at14 % 15) + 1) + ' / 15 → ' + (p[2] ? '右の ' + SN14[p[1]] : '左の ' + SN14[p[0]]), 40, by, INK, 16);
  if (!(audioCtx && audioCtx.state === 'running')) note('（まだ音は出ません。図をクリックすると、その音だけが鳴ります）', 40, by + 24, DIMC, 13);
  // ---- 右上：勝ち数の表
  let wn = me14 ? mine14.wn : res14, tx = xs[1] + s / 2 + 90, cw = Math.min(64, (width - tx - 40) / 6), ch = Math.min(44, (s + 10) / 7), ty = 152; note(me14 ? 'あなたの回答（行が列に勝った回数）' : '勝った回数（行が列に勝った）', tx - 36, 118, INK, 14);
  for (let i = 0; i < 6; i++) { note(SN14[i], tx + (i + 0.5) * cw, ty - 8, INK, 14, CENTER); note(SN14[i], tx - 18, ty + (i + 0.5) * ch + 5, INK, 15, CENTER); for (let j = 0; j < 6; j++) { let t = wn[i][j] + wn[j][i], r = t ? wn[i][j] / t : 0.5; stroke(...WASHI); strokeWeight(1); fill(...(i === j ? LINEC : mixCol(PANEL, r > 0.5 ? SHU : AIC, Math.abs(r - 0.5) * 1.6))); rect(tx + j * cw, ty + i * ch, cw, ch, 2); if (i !== j) note(wn[i][j] + '', tx + (j + 0.5) * cw, ty + (i + 0.5) * ch + 5, Math.abs(r - 0.5) > 0.3 ? PANEL : INK, 14, CENTER); } }
  // ---- 下：物差し
  let sc = scale14(wn), ly = height - 74, X = (q) => 90 + ((clampv(q, -4, 4) + 4) / 8) * (width - 180), cnt = sumOf(wn.map(sumOf)); note('澄みの物差し（08 のモデルで計算）' + (me14 ? '：図 = あなたの回答' : '') + '　黒い三角：仕込んだ値（この教材で決めた模型）', 40, ly - 104, INK, 14); stroke(...INK); strokeWeight(2); line(90, ly, width - 90, ly); note('にごっている', 90, ly + 24, DIMC, 13); note('澄んでいる', width - 90, ly + 24, DIMC, 13, RIGHT);
  for (let i = 0; i < 6; i++) { let q = clear14(i); noStroke(); fill(...INK); triangle(X(q), ly - 2, X(q) - 6, ly - 12, X(q) + 6, ly - 12); if (cnt) { image(img14[i], X(sc[i]) - 36, ly - 84, 72, 72); note(SN14[i], X(sc[i]), ly - 43, INK, 14, CENTER); } }
  if (!me14) note('仕込んだ値との相関 ' + fmtN(cnt > 14 ? corrOf(sc, MUR14.map((_, i) => clear14(i))) : NaN, 2), width / 2, ly + 28, MATSU, 14, CENTER); else note('模型と同じでなくてよい。聞こえ方は、人・耳・再生する機器でちがう', width / 2, ly + 28, DIMC, 13, CENTER);
  drawSelfTest();
}
function hear14(k, delay) { let p = now14(); if (!p) return; startAudio(); playArr(snd14[p[k]], FS14, delay || 0); if (!delay) flash14[k] = DUR14; }
function pick14(k) { let p = now14(); if (!me14 || !p) return; mine14.wn[p[k]][p[1 - k]]++; meAt14++; stopAudio(); flash14 = [0, 0]; }
function mousePressed() { let g = geo14(); for (let k = 0; k < 2; k++) if (Math.hypot(mouseX - g.xs[k], mouseY - g.y) < g.s / 2) { stopAudio(); hear14(k); } }
function keyPressed() {
  if (key === '1' || key === '2') { stopAudio(); hear14(+key - 1); }
  if (key === ' ') { stopAudio(); hear14(0); hear14(1, DUR14 + 0.35); }
  if (key === 'q' || key === 'Q') { stopAudio(); flash14 = [0, 0]; }
  if (key === LEFT_ARROW) pick14(0);
  if (key === RIGHT_ARROW) pick14(1);
  if (key === 'a' || key === 'A') { let was = me14; rebuild14(); me14 = !was; }
  if (key === 'n' || key === 'N') { seed14++; rebuild14(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('sound_pairs', 'png');
  return false;
}

// やってみよう
// 1. 図だけを見て、澄んでいそうな音を予想しよう。クリックして聞くと、予想どおり？
// 2. A で自分も 15 組に答えよう。どの組で、いちばん迷った？
// 3. 同じ組を、左右を逆にしてもう 1 度聞かれたら、同じ答えになる？ なぜ左右を入れかえて聞く？
// 4. ★ MUR14 の数を変えて、にごりのちがいを小さくすると、物差しはどうなる？

// ---- 自己テスト（計算した波形だけを調べる。音は出さない）
function selfTest() {
  selfTestResults = []; let w = MUR14.map((u, i) => synth14(u, i));
  check('6 つの音は、実効値がどれも 0.16、最大でも 1 未満（音割れしない）、始めと終わりは 0', w.every((s) => near(Math.sqrt(meanOf(s.map((v) => v * v))), 0.16, 1e-6) && Math.max(...s.map(Math.abs)) < 1 && Math.abs(s[0]) < 1e-3 && Math.abs(s[s.length - 1]) < 5e-3));
  let rep = (s) => { let a = [], b = []; for (let t = 4000; t < 9000; t++) { a.push(s[t]); b.push(s[t + 3 * PERIOD14]); } return corrOf(a, b); }, r = w.map(rep), od = MUR14.map((_, i) => i).sort((a, b) => MUR14[a] - MUR14[b]); check('にごり 0 の音は 3 周期ごとにぴったりくり返し（相関 1）、にごりが最大の音ではくずれる（' + fmtN(r[od[5]], 2) + '）', r[od[0]] > 0.9999 && r[od[5]] < 0.8 && r[od[5]] === Math.min(...r));
  rngPush(1414); let ok = true, left = new Array(6).fill(0); for (let p = 0; p < 2; p++) { let s = new Set(); for (let [a, b] of pairList14(p)) { s.add(Math.min(a, b) * 6 + Math.max(a, b)); left[a]++; } if (s.size !== 15) ok = false; } check('1 人に 15 組を 1 回ずつ。2 人合わせると、どの音も左に 5 回・右に 5 回', ok && left.every((v) => v === 5));
  let tr = MUR14.map((_, i) => clear14(i)), wn = winSim(tr, 400, logistic), sc = scale14(wn); check('どの組も 400 回なら、物差しは仕込んだ値と ±0.35、順番も同じ', sc.every((q, i) => near(q, tr[i] - meanOf(tr), 0.35)) && spearman(sc, tr) > 0.999);
  let one = winZero(6); for (let j = 1; j < 6; j++) one[0][j] = 1; let s1 = scale14(one); check('全勝の音があっても、物差しは有限（引き分け 1 回ぶんの補正）', s1.every((q) => isFinite(q)) && s1[0] === Math.max(...s1) && s1[0] < 6);
  check('同じ種なら同じ音（1e-6 に丸めたハッシュ）、にごりがちがえばちがう音', intHash([w[2]]) === intHash([synth14(MUR14[2], 2)]) && intHash([w[2]]) !== intHash([synth14(0.5, 2)]));
  rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「感性をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（和紙と墨と朱：あたたかい紙の色の地に、墨の文字、朱と藍のしるし）
const WASHI = [244, 237, 222];           // 背景（和紙）
const INK = [44, 39, 41];                // 文字（墨）
const SHU = [200, 62, 38], AIC = [38, 74, 122], KIN = [176, 124, 32], MATSU = [62, 108, 80], FUJI = [116, 88, 146], OKC = [42, 104, 66], BADC = [190, 30, 50];
const DIMC = [112, 101, 92], PANEL = [252, 248, 239], LINEC = [208, 195, 172];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }   // 2 つの色のあいだ
let paperImg = null;
function paperBg() {                     // 和紙の地：うすい繊維を 1 回だけ描いて使いまわす
  if (!paperImg || paperImg.width !== width || paperImg.height !== height) {
    if (paperImg) paperImg.remove();
    paperImg = createGraphics(width, height); paperImg.pixelDensity(1); paperImg.background(...WASHI);
    let c = paperImg.drawingContext; rngPush(104);
    for (let i = 0; i < 380; i++) { let x = rnd() * width, y = rnd() * height, a = rnd() * 6.283, L = 10 + 26 * rnd(), b = a + (rnd() - 0.5) * 1.6; c.strokeStyle = rnd() < 0.5 ? 'rgba(255,253,246,0.75)' : 'rgba(176,156,122,0.16)'; c.lineWidth = 0.6 + rnd() * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L * Math.cos(a), y + L * Math.sin(a), x + L * (Math.cos(a) + Math.cos(b)), y + L * (Math.sin(a) + Math.sin(b))); c.stroke(); }
    rngPop();
  }
  image(paperImg, 0, 0, width, height);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 18, 14, 26);
  textWrap(CHAR); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext; c.save(); c.fillStyle = c.strokeStyle; c.beginPath();
  c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  c.closePath(); c.fill(); c.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「合成の評価者」をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(a) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { let r = rndInt(k + 1), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }   // 分散（n で割る）
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function rankAvg(a) {                  // 小さい順の順位 1〜n（同じ値は、順位の平均）
  let o = a.map((_, i) => i).sort((i, j) => a[i] - a[j] || i - j), r = new Array(a.length);
  for (let s = 0; s < o.length;) { let e = s; while (e + 1 < o.length && a[o[e + 1]] === a[o[s]]) e++; for (let k = s; k <= e; k++) r[o[k]] = (s + e) / 2 + 1; s = e + 1; }
  return r;
}
function spearman(a, b) { return corrOf(rankAvg(a), rankAvg(b)); }     // 順位の相関
function centred(a) { let m = meanOf(a); return a.map((v) => v - m); } // 平均を 0 にそろえる
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 標準正規分布：密度 φ、累積 Φ、逆関数（z 得点）
function gaussPdf(x) { return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); }
function gaussCdf(x) {                 // Φ(x) = 1/2 + φ(x)·(x + x³/3 + x⁵/(3·5) + …)
  if (x > 7) return 1; if (x < -7) return 0;
  let t = x, s = x; for (let k = 3; k < 220; k += 2) { t *= (x * x) / k; s += t; if (Math.abs(t) < 1e-17 * Math.abs(s)) break; }
  return 0.5 + gaussPdf(x) * s;
}
function probit(p) {                   // Φ(z) = p になる z（二分法のあとニュートン法で仕上げ）
  if (!(p > 0)) return -Infinity; if (p >= 1) return Infinity;
  let a = -7, b = 7; for (let k = 0; k < 14; k++) { let m = (a + b) / 2; if (gaussCdf(m) < p) a = m; else b = m; }
  let z = (a + b) / 2; for (let k = 0; k < 4; k++) z = clampv(z - (gaussCdf(z) - p) / Math.max(1e-12, gaussPdf(z)), a, b);
  return z;
}
// ---- 一対比較の道具：wn[i][j] = i が j に勝った回数
function winZero(n) { let o = []; for (let i = 0; i < n; i++) o.push(new Array(n).fill(0)); return o; }
function winSim(v, m, pf) { let n = v.length, wn = winZero(n); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = 0; k < m; k++) if (rnd() < pf(v[i] - v[j])) wn[i][j]++; else wn[j][i]++; return wn; }   // どの組も m 回ずつ
function logistic(x) { return 1 / (1 + Math.exp(-x)); }
function thurstoneV(wn, fix) {         // サーストンの比較判断の法則（ケース V）：勝率 → z 得点 → 行の平均。単位は「差のばらつき」√2·σ = 1、平均 0
  let n = wn.length, zz = winZero(n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) { let t = wn[i][j] + wn[j][i], p = fix ? (wn[i][j] + 0.5) / (t + 1) : t ? wn[i][j] / t : 0.5; zz[i][j] = probit(p); }
  return { zz, sv: zz.map((r) => sumOf(r) / n) };
}
function btLogLik(wn, pw) { let s = 0; for (let i = 0; i < wn.length; i++) for (let j = 0; j < wn.length; j++) if (i !== j && wn[i][j]) s += wn[i][j] * Math.log(pw[i] / (pw[i] + pw[j])); return s; }
function btStep(wn, pw) {              // MM 法の 1 回：πi ← （i の勝ち数）÷ Σj（ij の対戦数）/(πi + πj)。そのあと幾何平均を 1 にそろえる
  let n = wn.length, o = new Array(n);
  for (let i = 0; i < n; i++) { let w = 0, d = 0; for (let j = 0; j < n; j++) if (j !== i) { w += wn[i][j]; d += (wn[i][j] + wn[j][i]) / (pw[i] + pw[j]); } o[i] = d > 0 ? Math.max(1e-12, w / d) : 1; }
  let g = Math.exp(meanOf(o.map(Math.log))); return o.map((v) => v / g);
}
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.12 以下）。最後にリミッタを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.12 以下にしておく）
let audioCtx = null, masterOut = null, playing4 = [];
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.12, MASTER); masterOut.connect(lim); lim.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playArr(arr, fs, delay) {      // 計算した波形（−1〜1）を鳴らす
  if (!audioCtx) return;
  let b = audioCtx.createBuffer(1, arr.length, fs); b.getChannelData(0).set(arr);
  let s = audioCtx.createBufferSource(), gn = audioCtx.createGain(), t0 = audioCtx.currentTime + (delay || 0); s.buffer = b;
  gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(1, t0 + 0.01); s.connect(gn); gn.connect(masterOut); s.start(t0);
  playing4.push([s, gn]); s.onended = () => { playing4 = playing4.filter((p) => p[0] !== s); };
}
function stopAudio() { if (!audioCtx) return; let t = audioCtx.currentTime; for (let [s, gn] of playing4) { gn.gain.cancelScheduledValues(t); gn.gain.setTargetAtTime(0, t, 0.015); s.stop(t + 0.1); } playing4 = []; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine() + '　合成の評価データ', width - 24, height - 12, selfTestResults.every((r) => r.ok) ? OKC : BADC, 13, RIGHT); }
