// ============================================
// 08 緊張と解決 ─ 和音の並びを、山の稜線のような「緊張の曲線」にする。V（ソシレ）から I（ドミソ）へ帰ると、ふっと下がる。
// 緊張 = 0.5·（中心からの遠さ）+ 0.25·（和音の濁り）+ 0.25·（導音シがあれば 1）。この教材で決めた模型で、公式の測定値ではない。
// 遠さ = 1 − 構成音の「落ち着き」の平均（ド 1、ソ 0.8、ミ 0.7、レ・ファ・ラ 0.3、シ 0.1、ほか 0）。濁りは 03 と同じぶつかりの合計。
// 1〜4 並び　N 並びを作る　← → 調を半音ずらす　↑↓ 速さ　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const CALM08 = [1, 0, 0.3, 0, 0.7, 0.3, 0, 0.8, 0, 0.3, 0, 0.1];     // ★ 中心から数えた 12 の音の「落ち着き」
const W08 = [0.5, 0.25, 0.25];           // ★ 遠さ・濁り・導音の重み
const CH08 = { I: [0, 4, 7], ii: [2, 5, 9], iii: [4, 7, 11], IV: [5, 9, 12], V: [7, 11, 14], V7: [7, 11, 14, 17], vi: [9, 12, 16], 'vii°': [11, 14, 17] };
const PROG08 = [['帰ってくる', ['I', 'IV', 'V', 'I', 'I', 'ii', 'V7', 'I']], ['まわりつづける', ['I', 'vi', 'ii', 'V7', 'I', 'vi', 'ii', 'V7']], ['肩すかし', ['I', 'IV', 'V', 'vi', 'I', 'ii', 'V7', 'vi']], ['終わらない', ['I', 'ii', 'IV', 'V', 'I', 'iii', 'IV', 'V7']]];
const PC08 = ['ド', 'ド♯', 'レ', 'ミ♭', 'ミ', 'ファ', 'ファ♯', 'ソ', 'ラ♭', 'ラ', 'シ♭', 'シ'];
let prog08 = 0, made08 = null, key08 = 0, beat08 = 1.25, pos08 = 0, last08 = -1, seed08 = 0, glide08 = 0, stars08 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); rngPush(88); for (let i = 0; i < 90; i++) stars08.push([rnd(), rnd(), 0.5 + 1.6 * rnd(), rnd() * 6.28]); rngPop(); restart08();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { prog08 = 0; made08 = null; key08 = 0; beat08 = 1.25; pos08 = 0; last08 = -1; seed08 = 0; glide08 = tension08(CH08.I, 0).all; }
function chords08() { return made08 && prog08 === 4 ? made08 : PROG08[prog08 % 4][1]; }
function mudOf08(ch, k) {                // 和音の濁り 0〜1：根音を 261.6 Hz に置いて（転回や音域の影響をよける）、倍音 6 本ずつのぶつかりを足す
  let ps = []; for (let m of ch) ps = ps.concat(partialsOf(261.6 * Math.pow(2, (m - ch[0]) / 12), 6, 2, 0.88)); return clampv(roughSum(ps) / 10, 0, 1);
}
function tension08(ch, tonic) {          // ch は鍵盤の番号の列、tonic は中心の音
  let pc = ch.map((m) => (((m - tonic) % 12) + 12) % 12), far = 1 - meanOf(pc.map((p) => CALM08[p])), mud = mudOf08(ch), lead = pc.includes(11) ? 1 : 0; return { far, mud, lead, all: W08[0] * far + W08[1] * mud + W08[2] * lead };
}
function makeProg08(seed) { let nx = { I: ['ii', 'IV', 'vi', 'V'], ii: ['V', 'V7', 'vii°'], iii: ['vi', 'IV'], IV: ['V', 'V7', 'ii', 'I'], V: ['I', 'I', 'vi'], V7: ['I', 'I', 'vi'], vi: ['ii', 'IV', 'iii'], 'vii°': ['I'] }, o = ['I']; rngPush(8000 + seed); for (let i = 1; i < 6; i++) { let c = nx[o[i - 1]]; o.push(c[rndInt(c.length)]); } rngPop(); return o.concat(['V7', 'I']); }
function ridge08(cs, q) { let v = (i) => tension08(CH08[cs[clampv(i, 0, 7)]], 0).all, i = Math.floor(q), f = q - i, s = f * f * f * (f * (f * 6 - 15) + 10); return v(i) + (v(i + 1) - v(i)) * s; }   // 和音のあいだを、なめらかにつなぐ

function draw() {
  hallBg(); let cs = chords08();
  hudTitle('緊張と解決', '1〜4 並び　N 並びを作る　← → 調を半音ずらす　↑↓ 速さ　A 自動　R はじめから　Q 音　S 画像を保存');
  pos08 += Math.min(deltaTime, 100) / 1000 / beat08; if (pos08 >= 8.6) { pos08 = 0; last08 = -1; if (autoOn) prog08 = (prog08 + 1) % 4; cs = chords08(); }
  let k = Math.min(7, Math.floor(pos08)); if (k !== last08) { last08 = k; let ch = CH08[cs[k]].map((m) => 48 + m + key08), te = nowS(); ch.forEach((m, i) => { let f = 440 * Math.pow(2, (m - 69) / 12); playTone(partialsOf(f, 5, 2, 0.45), te + i * 0.018, beat08 * 1.05, 0.03, 0.26); }); playTone([[440 * Math.pow(2, (ch[0] - 12 - 69) / 12), 1]], te, beat08, 0.03, 0.25); }
  let ts = cs.map((c) => tension08(CH08[c], 0)), t = ts[k]; glide08 += (t.all - glide08) * (1 - Math.exp(-deltaTime / 180));
  // ---- 上：稜線（高さ = 緊張）。歩いている灯り
  let x0 = 0, w = width, y0 = 96, h = height * 0.5, X = (q) => 70 + (width - 160) * (q / 7.4), Y = (v) => y0 + h - 40 - v * (h - 60), c = drawingContext;
  for (let s of stars08) { noStroke(); fill(...INK, 60 + 60 * Math.sin(millis() / 1400 + s[3])); ellipse(s[0] * width, y0 + s[1] * h * 0.5, s[2], s[2]); }
  for (let L = 2; L >= 0; L--) {
    let col = [[170, 84, 120], [92, 52, 96], [54, 32, 64]][L], gr = c.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, `rgba(${L ? col : [236, 126, 152]},${L ? 0.5 : 0.9})`); gr.addColorStop(1, `rgba(${L ? col : [60, 34, 70]},${L ? 0.15 : 0.85})`); c.save(); c.fillStyle = gr; c.beginPath(); c.moveTo(0, y0 + h);
    for (let x = 0; x <= width; x += 6) { let q = clampv(((x - 70) / (width - 160)) * 7.4, 0, 7), v = ridge08(cs, clampv(q - L * 0.35, 0, 7)) + L * 0.05 + L * 0.03 * Math.sin(x / 70 + L * 2); c.lineTo(x, Y(v)); } c.lineTo(width, y0 + h); c.fill(); c.restore();
  }
  let pr = []; for (let q = 0; q <= 7; q += 0.05) pr.push([X(q), Y(ridge08(cs, q))]); stroke(...INK, 200); strokeWeight(2); polyline(pr);
  cs.forEach((nm, i) => { let px = X(i), py = Y(ts[i].all), on = i === k; stroke(...LINEC, 160); strokeWeight(1); line(px, py, px, y0 + h); say(nm, px, y0 + h - 14, on ? INK : DIMC, on ? 28 : 19, CENTER); if (i < k || on) glowDot(px, py, 4, BRASS, 30); });
  let wq = clampv(pos08 - 0.0, 0, 7), wx = X(k + Math.pow(clampv(wq - k, 0, 1), 3) * (k < 7 ? 1 : 0)), wy = Y(ridge08(cs, k + Math.pow(clampv(wq - k, 0, 1), 3) * (k < 7 ? 1 : 0))); glowDot(wx, wy - 10, 9, BRASS, 110);
  say('↑ 緊張', 24, y0 + 18, DIMC, 13); say(prog08 === 4 ? '作った並び' : PROG08[prog08][0], width - 40, y0 + 22, ROSE, 20, RIGHT);
  // ---- 左下：5 度でならべた 12 の音の円（となり = 5 度）。いまの和音を多角形で
  let cy = y0 + h + (height - y0 - h - 20) * 0.5, R = Math.min(105, (height - y0 - h - 90) * 0.5), cx = 70 + R + 20, at = (p) => { let i = (p * 7) % 12, a = (i / 12) * 2 * Math.PI - Math.PI / 2; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; }, pc = CH08[cs[k]].map((m) => m % 12);
  noFill(); stroke(...LINEC); strokeWeight(1); ellipse(cx, cy, 2 * R, 2 * R); fill(...ROSE, 90); stroke(...ROSE); strokeWeight(2); beginShape(); for (let p of pc.slice().sort((a, b) => ((a * 7) % 12) - ((b * 7) % 12))) vertex(...at(p)); endShape(CLOSE);
  for (let p = 0; p < 12; p++) { let q = at(p), on = pc.includes(p); if (on) glowDot(q[0], q[1], 13, p === 11 ? ROSE : BRASS, 40); else { noStroke(); fill(...PANEL); ellipse(q[0], q[1], 24, 24); } say(PC08[(p + key08 + 120) % 12], q[0], q[1] + 4, on ? HALL : DIMC, 11, CENTER); }
  // ---- 中下：いまの緊張の内わけ
  let bx = cx + R + 70, bw = width * 0.32, by = y0 + h + 44; say(cs[k], bx, by + 20, INK, 44); say('緊張 ' + fmtN(glide08, 2), bx + 110, by + 16, ROSE, 24);
  [['中心からの遠さ', t.far, W08[0], BRASS], ['和音の濁り', t.mud, W08[1], MIST], ['導音（シ）', t.lead, W08[2], ROSE]].forEach(([nm, v, wt, col], i) => { let y = by + 58 + i * 32; say(nm, bx, y, DIMC, 14); hbar(bx + 120, y - 11, bw - 230, 13, (v * wt) / 0.5, col); say(fmtN(v, 2) + ' × ' + wt, bx + bw, y, INK, 13, RIGHT); });
  // ---- 右下：和音の表（緊張の順）
  let tx = bx + bw + 60, tw = width - tx - 40, all = Object.keys(CH08).map((n) => [n, tension08(CH08[n], 0).all]).sort((a, b) => a[1] - b[1]); say('緊張の順（中心 = ' + PC08[(key08 + 120) % 12] + '）', tx, by, INK, 14);
  all.forEach(([n, v], i) => { let y = by + 24 + i * 20; say(n, tx, y, n === cs[k] ? ROSE : DIMC, 14); hbar(tx + 46, y - 9, tw - 90, 9, v / 0.85, n === cs[k] ? ROSE : PLUM); say(fmtN(v, 2), tx + tw, y, DIMC, 12, RIGHT); });
  soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { firstClick(); return false; }
function keyPressed() {
  if (commonKey('harmonic_tension', restart08)) return false;
  if (key >= '1' && key <= '4') { prog08 = +key - 1; pos08 = 0; last08 = -1; } else if (key === 'n' || key === 'N') { made08 = makeProg08(++seed08); prog08 = 4; pos08 = 0; last08 = -1; }
  else if (key === LEFT_ARROW) key08 = Math.max(-6, key08 - 1); else if (key === RIGHT_ARROW) key08 = Math.min(6, key08 + 1); else if (key === UP_ARROW) beat08 = Math.max(0.5, beat08 * 0.85); else if (key === DOWN_ARROW) beat08 = Math.min(2.5, beat08 / 0.85); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1（帰ってくる）と 4（終わらない）の最後をくらべよう。曲線の終わりの高さは、聞いた感じと合う？
// 2. 3（肩すかし）では V7 のあとに vi へ行く。I へ行くときと、どれだけちがう？
// 3. ← → で調をずらすと、音は全部変わるのに、曲線が変わらないのはなぜ？
// 4. ★ W08 の重みを [0, 1, 0] にすると「濁りだけ」の曲線になる。それで V → I の「帰ってきた感じ」は説明できる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let T = (n) => tension08(CH08[n], 0).all;
  check('緊張は V > IV > I、V7 は V より高い（' + ['V7', 'V', 'IV', 'I'].map((n) => fmtN(T(n))).join(' > ') + '）', T('V7') > T('V') + 0.03 && T('V') > T('IV') + 0.1 && T('IV') > T('I') + 0.1);
  check('8 つの和音の中で、いちばん低いのは I', Object.keys(CH08).every((n) => n === 'I' || T(n) > T('I') + 0.05));
  let falls = 0, ok = true; for (let p of PROG08) for (let i = 1; i < 8; i++) if (p[1][i - 1][0] === 'V' && p[1][i] === 'I') { falls++; if (!(T(p[1][i]) < T(p[1][i - 1]) - 0.3)) ok = false; } check('終わりの形（V か V7 → I）では、いつも 0.3 より大きく下がる（' + falls + ' か所）', ok && falls >= 3);
  check('肩すかし（V7 → vi）でも下がるが、I ほどではない', T('vi') < T('V7') && T('vi') > T('I') + 0.05);
  let sh = true; for (let k = -6; k <= 6; k++) for (let n in CH08) if (!near(tension08(CH08[n].map((m) => m + k), k).all, T(n), 1e-9)) sh = false; check('調をずらしても（中心もいっしょに）、緊張は同じ', sh);
  check('濁り：4 つの音の V7 は、3 つの音の V より大きい。V と I は同じ形（長三和音）なので同じ', mudOf08(CH08.V7) > mudOf08(CH08.V) + 0.1 && near(mudOf08(CH08.V), mudOf08(CH08.I), 1e-9) && mudOf08(CH08.I) > 0.1);
  let cs = PROG08[0][1], th = true; for (let i = 0; i < 8; i++) if (!near(ridge08(cs, i), T(cs[i]), 1e-9)) th = false; check('稜線は、和音の所でその緊張の値を通る', th); check('作った並びは種で決まり、いつも V7 → I で終わる', makeProg08(3).join() === makeProg08(3).join() && [1, 2, 3, 4].every((s) => makeProg08(s).slice(6).join() === 'V7,I' && makeProg08(s).length === 8));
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
// ---- 2 つの純音のぶつかり（プロンプとレヴェルトのデータを、式で近似したもの）
function pairRough(f1, f2, a1, a2) { let x = (0.24 * Math.abs(f2 - f1)) / (0.0207 * Math.min(f1, f2) + 18.96); return Math.min(a1, a2) * 5 * (Math.exp(-3.51 * x) - Math.exp(-5.75 * x)); }
function partialsOf(f0, n, oct, roll) {  // 倍音 k = 1..n。oct = 2 なら k·f0（ふつうの倍音）、2.1 なら引きのばした倍音。強さは roll^(k−1)
  let o = []; for (let k = 1; k <= n; k++) o.push([f0 * Math.pow(oct, Math.log2(k)), Math.pow(roll, k - 1)]); return o;
}
function roughSum(ps) { let s = 0; for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) s += pairRough(ps[i][0], ps[j][0], ps[i][1], ps[j][1]); return s; }
function roughCurve(n, oct, roll, hi, stepC) {   // 音程 0〜hi セントの、ぶつかりの合計
  let c = [], a = partialsOf(261.6, n, oct, roll); for (let q = 0; q <= hi; q += stepC) c.push(roughSum(a.concat(partialsOf(261.6 * Math.pow(2, q / 1200), n, oct, roll)))); return c;
}
function valleysOf(c) { let m = []; for (let i = 1; i < c.length - 1; i++) if (c[i] < c[i - 1] && c[i] <= c[i + 1]) m.push(i); return m; }   // 谷（両どなりより低い所）の番号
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
