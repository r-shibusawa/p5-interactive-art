// ============================================
// 09 オノマトペの印象 ─ 「さらさら」と「ざらざら」。濁点を 1 つつけただけで、手ざわりが変わる。
//   印象の点数 = 1 文字目（子音 + 濁音 + 母音）+ 0.6 × 2 文字目（子音 + 濁音 + 母音）+ 形（くり返し・っ…り・ん…り）
// ただの足し算（線形の模型）。点数の表は、この教材で決めたもので、日本語の辞書でも、調査の結果でもない。
// 合成の評価者に 200 のことばを評価してもらい、回帰で点数を取りもどせるかも見る。
// ← → なおす場所　↑↓ 音をかえる　D 濁点　1〜3 形　スペース 次の見本　A 自動　R はじめから　S 画像を保存
// （ことばの並びのつづきは series65）
// ============================================

const LIST09 = [['さ', 'ら', 0], ['ざ', 'ら', 0], ['つ', 'る', 0], ['ぬ', 'る', 0], ['ふ', 'わ', 0], ['ご', 'つ', 0], ['か', 'さ', 0], ['が', 'さ', 0], ['ぷ', 'る', 0], ['ど', 'ろ', 0], ['こ', 'ち', 0], ['ふ', 'わ', 2], ['ざ', 'く', 1], ['し', 'と', 1], ['ひ', 'や', 2], ['べ', 'た', 0]];   // ★ 見本のことば [1 文字目, 2 文字目, 形]
const ROWS09 = ['', 'k', 'g', 's', 'z', 't', 'd', 'n', 'h', 'b', 'p', 'm', 'y', 'r', 'w'];
let w09 = ['さ', 'ら', 0], pos09 = 0, li09 = 0, clock09 = 0, show09 = [0, 0, 0, 0, 0], big09, chips09 = [], fit09 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); big09 = makeBuf(200, 130); fit09 = recover09(200, 20, 11); LIST09.forEach((q, i) => { let b = makeBuf(60, 39); paintSwatch(b, lookOf(wordScore(q[0], q[1], q[2])), 3 + i); chips09.push(b); }); restart09();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { w09 = LIST09[0].slice(); pos09 = 0; li09 = 0; clock09 = 0; }
function parts09(w) { let k = (m, c) => m.map(([n, s]) => [n, s.map((v) => v * c)]); return [...k(moraParts(w[0]), 1).map((p) => ['「' + w[0] + '」' + p[0], p[1], 0]), ...k(moraParts(w[1]), SECOND).map((p) => ['「' + w[1] + '」' + p[0], p[1], 1]), ['形：' + FORMS[w[2]][0], FORMS[w[2]][1], 2]]; }
function partCol09(n, k) { let c = n.includes('濁音') ? TERRA : n.includes('母音') ? GLAZE : n.includes('形') ? OCHRE : SLATE; return k === 1 ? mixCol(c, PANEL, 0.42) : c; }
function rowOf09(a, b, f) {              // ことば → 0 と 1 の列（基準は「あああ…」：子音なし・母音 a・くり返し）
  let one = (m) => { let [c, v] = KANA[m], q = BASEOF[c], base = q ? q[0] : c; return [...['k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w'].map((x) => (x === base ? 1 : 0)), q && c !== 'p' ? 1 : 0, c === 'p' ? 1 : 0, ...['i', 'u', 'e', 'o'].map((x) => (x === v ? 1 : 0))]; }; return [1, ...one(a), ...one(b), f === 1 ? 1 : 0, f === 2 ? 1 : 0];
}
function truth09(ax) { let one = (c) => [...['k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w'].map((x) => CONS[x][ax] - CONS[''][ax]), VOICED[ax], HALFV[ax], ...['i', 'u', 'e', 'o'].map((x) => VOWS[x][ax] - VOWS.a[ax])].map((v) => v * c); return [...one(1), ...one(SECOND), FORMS[1][1][ax] - FORMS[0][1][ax], FORMS[2][1][ax] - FORMS[0][1][ax]]; }   // 基準との差にそろえた、植えた点数
function recover09(nw, raters, seed) {   // 合成の評価：植えた点数 + ばらつき（1 人ずつ標準偏差 0.6）を平均 → 最小二乗法
  rngPush(seed); let X = [], Y = AXN.map(() => []); for (let i = 0; i < nw; i++) { let a = MORAS[rndInt(MORAS.length)], b = MORAS[rndInt(MORAS.length)], f = rndInt(3), s = wordScore(a, b, f); X.push(rowOf09(a, b, f)); for (let k = 0; k < 5; k++) { let e = 0; for (let r = 0; r < raters; r++) e += 0.6 * randn(); Y[k].push(s[k] + e / raters); } } rngPop();
  let t = [], g = []; for (let k = 0; k < 5; k++) { t.push(...truth09(k)); g.push(...lsFit(X, Y[k]).slice(1)); } return { t, g, r: corrOf(t, g), worst: Math.max(...t.map((v, i) => Math.abs(v - g[i]))) };
}

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); if (autoOn) { clock09 += dt; if (clock09 > 3.4) { clock09 = 0; li09 = (li09 + 1) % LIST09.length; w09 = LIST09[li09].slice(); } } let sc = wordScore(...w09), P = parts09(w09), E = 1 - Math.exp(-dt * 7); show09 = show09.map((v, i) => mixv(v, sc[i], E));
  hudTitle('オノマトペの印象：音の点数を足す', '← → なおす場所　↑↓ 音をかえる　D 濁点　1〜3 形（' + FORMS[w09[2]][0] + '）　スペース 次の見本　A 自動　R はじめから　S 画像を保存');
  // ---- 左上：ことばと、質感の見本
  let y0 = 98, lw = width * 0.42, sh = height * 0.33, sw = Math.min(lw, sh * 1.54); paintSwatch(big09, lookOf(show09), 5); showBuf(big09, 30, y0, lw, sh, false, 14); let W = wordText(...w09), fs = Math.min(lw / 4.8, 104); drawingContext.save(); drawingContext.shadowColor = 'rgba(20,24,30,0.75)'; drawingContext.shadowBlur = 18; say(W, 30 + lw / 2, y0 + sh / 2 + fs * 0.36, [255, 252, 244], fs, CENTER); drawingContext.restore(); textSize(fs); fill(0, 0);
  let cw = fs, x1 = 30 + lw / 2 - 2 * fs + (pos09 === 0 ? 0 : w09[2] ? 2 : 1) * cw; if (!autoOn) { noFill(); stroke(255, 252, 244); strokeWeight(3); line(x1 + 10, y0 + sh / 2 + fs * 0.58, x1 + cw - 10, y0 + sh / 2 + fs * 0.58); }
  say('下地は、点数から描いた質感の見本（描き方も、この教材で決めた模型）', 30, y0 + sh + 22, DIMC, 13);
  // ---- 右上：5 つの印象と、その内訳
  let gx = 30 + lw + 40, gw = width - gx - 36, mid = gx + gw / 2, u = (gw / 2 - 70) / 2, rh = Math.min(58, (sh + 20) / 5.3); AXN.forEach((n, k) => {
    let y = y0 + 30 + k * rh, pl = 0, mi = 0; say(AXLO[k], gx, y + 5, DIMC, 14); say(AXHI[k], gx + gw, y + 5, DIMC, 14, RIGHT); noStroke(); fill(...LINEC); rect(mid - 2 * u, y - 1, 4 * u, 2); for (let [nm, s, w] of P) { let v = s[k] * u; if (!v) continue; fill(...partCol09(nm, w)); if (v > 0) { rect(mid + pl, y - 11, v, 22); pl += v; } else { rect(mid + mi + v, y - 11, -v, 22); mi += v; } } stroke(...DIMC); strokeWeight(1); line(mid, y - 17, mid, y + 17); noStroke(); fill(...INK); let px = mid + clampv(show09[k], -2, 2) * u; triangle(px - 7, y - 21, px + 7, y - 21, px, y - 10); say(fmtN(sc[k], 2), px, y + 26, INK, 12, CENTER);
  });
  let lx = gx, ly = y0 + 30 + 5 * rh + 8; for (let [n, c] of [['子音', SLATE], ['濁音・半濁音', TERRA], ['母音', GLAZE], ['形', OCHRE]]) { noStroke(); fill(...c); rect(lx, ly - 10, 13, 13, 3); say(n, lx + 18, ly + 1, DIMC, 13); textSize(13); lx += textWidth(n) + 36; } say('うすい色 = 2 文字目　▼ = 合計', gx + gw, ly + 1, DIMC, 13, RIGHT);
  // ---- 左下：見本のことば
  let y2 = y0 + sh + 62, n = 8, tw = (width * 0.64 - 30 - 7 * 10) / n, th = Math.min(tw * 0.65, (height - y2 - 110) / 2 - 24); LIST09.forEach((q, i) => { let x = 30 + (i % n) * (tw + 10), y = y2 + Math.floor(i / n) * (th + 34), on = q.join() === w09.join(); showBuf(chips09[i], x, y, tw, th, false, 7); if (on) { noFill(); stroke(...DEEPG); strokeWeight(4); rect(x - 2, y - 2, tw + 4, th + 4, 8); } say(wordText(...q), x + tw / 2, y + th + 19, on ? INK : DIMC, 15, CENTER); });
  sayBox('足し算の模型が外すことば：「しっとり」はかわいた側に、「ひんやり」はあたたかい側に出てしまう。ことば全体の意味は、音の足し算では決まらない', 30, y2 + 2 * (th + 34) + 18, width * 0.62 - 30, DIMC, 13);
  // ---- 右下：回帰で取りもどした点数
  let g = { x: width * 0.72, y: y2 + 8, w: width * 0.28 - 36, h: height - y2 - 112, x0: -1.1, x1: 1.1, y0: -1.1, y1: 1.1 }; plotAxes(g, '植えた点数（基準との差）', '合成の評価 → 回帰でもどした点数', [-1, 0, 1], [-1, 0, 1]); stroke(...LINEC); strokeWeight(2); line(gX(g, -1.1), gY(g, -1.1), gX(g, 1.1), gY(g, 1.1)); noStroke(); fill(...DEEPG, 150); fit09.t.forEach((t, i) => circle(gX(g, t), gY(g, fit09.g[i]), 7)); say('相関 ' + fmtN(fit09.r, 3) + '（200 語 × 20 人）', g.x + 10, g.y + 20, INK, 13);
  autoBadge(); drawSelfTest();
}
function turn09(m, d) { let i = MORAS.indexOf(m); return MORAS[(i + d + MORAS.length) % MORAS.length]; }
function dakuten09(m) { let [c, v] = KANA[m], to = { k: 'g', g: 'k', s: 'z', z: 's', t: 'd', d: 't', h: 'b', b: 'p', p: 'h' }[c]; if (!to) return m; return MORAS.find((q) => KANA[q][0] === to && KANA[q][1] === v) || m; }
function mousePressed() { autoOn = false; li09 = (li09 + 1) % LIST09.length; w09 = LIST09[li09].slice(); return false; }
function keyPressed() {
  if (commonKey('onomatopoeia_model', restart09)) return false;
  if (key === LEFT_ARROW) pos09 = 0; else if (key === RIGHT_ARROW) pos09 = 1; else if (key === UP_ARROW) w09[pos09] = turn09(w09[pos09], 1); else if (key === DOWN_ARROW) w09[pos09] = turn09(w09[pos09], -1); else if (key === 'd' || key === 'D') w09[pos09] = dakuten09(w09[pos09]); else if (key >= '1' && key <= '3') w09[2] = +key - 1; else if (key === ' ') { li09 = (li09 + 1) % LIST09.length; w09 = LIST09[li09].slice(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. D で濁点をつけたり消したりしよう。5 つのうち、大きく動くのはどれ？
// 2. 聞いたことのない「もぬもぬ」「げつげつ」を作って、点数を見る前に手ざわりを想像してみよう
// 3. あなたの感じ方と合わないことばは？　どの文字の点数を変えれば合う？（★ 下の CONS と VOWS）
// 4. ほかの言語を知っている人は、その言語で「ざらざら」に当たることばを思い出そう。音は似ている？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; check('点数は足し算：濁音のちがいは、どのことばでも同じ', ['らりる'].every(() => ['ら', 'く', 'つ', 'も'].every((b) => { let p = wordScore('ざ', b, 0), q = wordScore('さ', b, 0), r = wordScore('が', b, 0), s = wordScore('か', b, 0); return p.every((v, k) => near(v - q[k], VOICED[k], 1e-9) && near(r[k] - s[k], VOICED[k], 1e-9)); })));
  check('粗さの順：ざらざら > さらさら > つるつる（植えたとおり）', wordScore('ざ', 'ら', 0)[0] > wordScore('さ', 'ら', 0)[0] + 0.5 && wordScore('さ', 'ら', 0)[0] > wordScore('つ', 'る', 0)[0] + 0.3); check('ふわふわは、ごつごつより、やわらかく、軽く、なめらか', [0, 1, 3].every((k) => wordScore('ふ', 'わ', 0)[k] < wordScore('ご', 'つ', 0)[k] - 0.3));
  let ok = true; for (let q of LIST09) { let s = [0, 0, 0, 0, 0]; for (let p of parts09(q)) s = add5(s, p[1]); if (!s.every((v, k) => near(v, wordScore(...q)[k], 1e-9))) ok = false; } check('画面の内訳を全部足すと、合計の点数になる（16 語）', ok && LIST09.length === 16);
  let f = recover09(200, 20, 5); check('合成の評価から、植えた点数を回帰で取りもどせる（相関 0.97 以上、ずれ 0.3 以内）', f.t.length === 160 && f.r > 0.97 && f.worst < 0.3); check('評価者をふやすほど、ずれが小さい', recover09(200, 200, 5).worst < f.worst);
  check('かなの表：67 文字、濁点を 2 回つけるともとにもどる（か行）', MORAS.length === 67 && dakuten09(dakuten09('か')) === 'か' && dakuten09('さ') === 'ざ' && wordText('ふ', 'わ', 2) === 'ふんわり'); reportSelfTest();
}

// ==================================================
// ここから下は「質感の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（布と石：生成りの麻、石板のねずみ色、素焼きの赤茶、うす青の釉薬）
const LINEN = [233, 226, 212];           // 背景（生成りの麻）
const INK = [46, 54, 64];                // 文字（石板の濃いねずみ色）
const TERRA = [178, 88, 56], GLAZE = [132, 176, 190], DEEPG = [40, 108, 128], SLATE = [98, 112, 126], OCHRE = [192, 144, 70], OKC = [46, 112, 92], BADC = [186, 40, 40];
const DIMC = [104, 99, 92], PANEL = [248, 244, 236], LINEC = [208, 198, 181];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [mixv(a[0], b[0], t), mixv(a[1], b[1], t), mixv(a[2], b[2], t)]; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
let linenTile = null;
function linenBg() {                     // 織り目のうっすら見える麻の地
  if (!linenTile) {
    let c = document.createElement('canvas'); c.width = c.height = 8; let k = c.getContext('2d'); k.fillStyle = `rgb(${LINEN})`; k.fillRect(0, 0, 8, 8);
    k.fillStyle = 'rgba(255,252,244,0.45)'; k.fillRect(0, 0, 4, 1); k.fillRect(4, 4, 4, 1); k.fillStyle = 'rgba(120,100,70,0.07)'; k.fillRect(4, 0, 1, 4); k.fillRect(0, 4, 1, 4);
    linenTile = drawingContext.createPattern(c, 'repeat');
  }
  background(...LINEN); drawingContext.save(); drawingContext.fillStyle = linenTile; drawingContext.fillRect(0, 0, width, height); drawingContext.restore();
}
function hudTitle(t, sub) {              // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 10 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function knobRow(x, y, w, name, frac, valText, on, col) {   // つまみ 1 本：名前、棒、値
  say(name, x, y, on ? INK : DIMC, 15); let c = on ? col || TERRA : SLATE; noStroke(); fill(...LINEC); rect(x + 92, y - 8, w - 160, 6, 3); fill(...c); rect(x + 92, y - 8, (w - 160) * clampv(frac, 0, 1), 6, 3); circle(x + 92 + (w - 160) * clampv(frac, 0, 1), y - 5, on ? 18 : 12); say(valText, x + w, y, on ? INK : DIMC, 14, RIGHT);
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
function skewOf(a) { let m = meanOf(a), v = 0, t = 0; for (let i = 0; i < a.length; i++) { let d = a[i] - m; v += d * d; t += d * d * d; } v /= a.length; t /= a.length; return v > 1e-18 ? t / Math.pow(v, 1.5) : 0; }   // ゆがみ（歪度）：右に長いすそなら ＋
// ---- 小さな画素の板（w × h）。計算した色を入れて、画面には引きのばして描く
function makeBuf(w, h) { let c = document.createElement('canvas'); c.width = w; c.height = h; let k = c.getContext('2d'), im = k.createImageData(w, h); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; return { c, k, im, w, h }; }
function setPix(b, i, r, g, bl) { let d = b.im.data; i *= 4; d[i] = toByte(r); d[i + 1] = toByte(g); d[i + 2] = toByte(bl); }     // 光の量（0〜1）を画面の値へ
const GAMTAB = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) GAMTAB[i] = Math.round(255 * Math.pow(i / 4096, 1 / 2.2));
function toByte(v) { return GAMTAB[v <= 0 || v !== v ? 0 : v >= 1 ? 4096 : (v * 4096) | 0]; }
function showBuf(b, x, y, w, h, crisp, r) {
  b.k.putImageData(b.im, 0, 0); let c = drawingContext; c.save(); if (r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); } c.imageSmoothingEnabled = !crisp; c.imageSmoothingQuality = 'high'; c.drawImage(b.c, x, y, w, h); c.restore();
}
// ---- でこぼこの面と光。面の高さは、向きのちがう波の足し算（はしとはしがつながる）
function bumpWaves(seed, n, kLo, kHi, asp) {   // 波の [横の回数, たての回数, ずれ, 高さ]
  rngPush(seed); let w = []; while (w.length < n) { let a = 2 * Math.PI * rnd(), k = rndRange(kLo, kHi), kx = Math.round(k * Math.cos(a) * asp), ky = Math.round(k * Math.sin(a)), ph = 2 * Math.PI * rnd(); if (kx || ky) w.push([kx, ky, ph, 1 / Math.hypot(kx / asp, ky)]); } rngPop(); return w;
}
function bumpNormals(waves, W, H, amp, asp) {  // 面の傾き → 上向きの法線（長さ 1）を 3 つずつ。amp = 傾きの大きさ
  let N = new Float32Array(3 * W * H), gx = new Float64Array(W * H), gy = new Float64Array(W * H), sc = (amp * Math.SQRT2) / Math.sqrt(waves.length);
  for (let w of waves) {
    let cx = new Float64Array(W), sx = new Float64Array(W); for (let i = 0; i < W; i++) { let p = (2 * Math.PI * w[0] * i) / W; cx[i] = Math.cos(p); sx[i] = Math.sin(p); }
    let ax = (w[3] * w[0]) / asp, ay = w[3] * w[1];
    for (let j = 0; j < H; j++) { let q = (2 * Math.PI * w[1] * j) / H + w[2], c = Math.cos(q), s = Math.sin(q); for (let i = 0, o = j * W; i < W; i++, o++) { let v = cx[i] * c - sx[i] * s; gx[o] += ax * v; gy[o] += ay * v; } }
  }
  for (let o = 0; o < W * H; o++) { let a = -gx[o] * sc, b = -gy[o] * sc, n = 1 / Math.sqrt(a * a + b * b + 1); N[3 * o] = a * n; N[3 * o + 1] = b * n; N[3 * o + 2] = n; } return N;
}
function unit3(v) { let n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }
function halfVec(L) { return unit3([L[0], L[1], L[2] + 1]); }             // 光の向き L と目の向き (0, 0, 1) のまん中
function lightAt(az, el) { return [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)]; }   // 方位 az、高さ el [ラジアン]
function diffPart(nx, ny, nz, L) { let v = nx * L[0] + ny * L[1] + nz * L[2]; return v > 0 ? v : 0; }           // 拡散：どこから見ても同じ明るさ（ランバート）
function specPart(nx, ny, nz, Hv, p) { let v = nx * Hv[0] + ny * Hv[1] + nz * Hv[2]; return v > 0 ? Math.pow(v, p) : 0; }   // 鏡面：鏡の向きの近くだけ光る（p が大きいほど鋭い）
function rimPart(nz) { let v = 1 - Math.max(0, Math.min(1, nz)); return v * v * v; }                              // ふち：横を向いた面ほど明るい
// ---- 印象の数 → 質感の見本（この教材で決めた模型）。f = { rough, gloss, hard, cold }（どれも 0〜1）
function paintSwatch(b, f, seed, az) {
  let W = b.w, H = b.h, asp = W / H, key4 = [f.rough.toFixed(3), f.hard.toFixed(3), seed].join(), L = lightAt(az === undefined ? -2.2 : az, 0.85), Hv = halfVec(L);
  if (b.key4 !== key4) { b.key4 = key4; let k = mixv(2.5, 13, f.rough); b.N4 = bumpNormals(bumpWaves(seed, 16, k * 0.6, k * 1.2, asp), W, H, mixv(0.16, 0.85, f.rough) * mixv(0.75, 1.1, f.hard), asp); }
  let base = f.cold < 0.5 ? mixCol([0.68, 0.3, 0.15], [0.66, 0.57, 0.42], f.cold * 2) : mixCol([0.66, 0.57, 0.42], [0.2, 0.46, 0.56], f.cold * 2 - 1), wrap = mixv(0.45, 0.02, f.hard), ks = 0.95 * f.gloss * f.gloss, p = mixv(6, 90, f.gloss), N = b.N4;
  for (let o = 0; o < W * H; o++) { let nx = N[3 * o], ny = N[3 * o + 1], nz = N[3 * o + 2], d = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2] + wrap) / (1 + wrap)), s = ks * specPart(nx, ny, nz, Hv, p), e = 0.07 + 0.85 * d; setPix(b, o, base[0] * e + s, base[1] * e + s, base[2] * e + s); }
}
// ---- オノマトペの点数表（この教材で決めた模型）。5 つの印象：粗さ・重さ・しめり・かたさ・つめたさ
const AXN = ['粗さ', '重さ', 'しめり', 'かたさ', 'つめたさ'], AXLO = ['なめらか', '軽い', 'かわいた', 'やわらかい', 'あたたかい'], AXHI = ['ざらざら', '重い', 'しめった', 'かたい', 'つめたい'];
const CONS = { '': [-0.2, -0.1, 0, -0.2, 0], k: [0.2, -0.1, -0.5, 0.6, 0.1], s: [-0.2, -0.5, -0.5, -0.1, 0.2], t: [-0.4, 0.1, 0.1, 0.2, 0.2], n: [-0.3, 0.2, 0.7, -0.4, 0], h: [-0.1, -0.5, -0.2, -0.6, -0.2], m: [-0.2, 0.1, 0.3, -0.5, -0.3], y: [-0.3, -0.2, 0.1, -0.5, -0.1], r: [-0.4, -0.2, 0.1, -0.1, 0.1], w: [-0.1, 0, 0, -0.4, -0.3] };   // ★ 子音の点数
const VOICED = [0.9, 0.6, 0.1, 0.1, -0.1], HALFV = [-0.1, 0.1, 0.4, 0.3, 0.2];     // ★ 濁音「゛」と半濁音「゜」で足す点数
const VOWS = { a: [0.1, 0, -0.2, 0, -0.1], i: [-0.1, -0.3, 0, 0.3, 0.3], u: [-0.2, 0, 0.2, -0.1, 0.1], e: [0.1, 0.1, 0.3, 0, 0], o: [0.1, 0.4, 0, 0, -0.2] };   // ★ 母音の点数
const FORMS = [['くり返し', [0.1, 0, 0, 0, 0]], ['っ…り', [0, 0.1, 0.1, 0.2, 0]], ['ん…り', [-0.1, 0.3, 0.2, -0.2, -0.2]]], SECOND = 0.6;     // ★ 形の点数と、2 文字目の重み
const KANA = {}; [['', 'あいうえお'], ['k', 'かきくけこ'], ['s', 'さしすせそ'], ['t', 'たちつてと'], ['n', 'なにぬねの'], ['h', 'はひふへほ'], ['m', 'まみむめも'], ['y', 'や・ゆ・よ'], ['r', 'らりるれろ'], ['w', 'わ・・・・'], ['g', 'がぎぐげご'], ['z', 'ざじずぜぞ'], ['d', 'だ・・でど'], ['b', 'ばびぶべぼ'], ['p', 'ぱぴぷぺぽ']].forEach(([c, s]) => { for (let i = 0; i < 5; i++) if (s[i] !== '・') KANA[s[i]] = [c, 'aiueo'[i]]; });
const MORAS = Object.keys(KANA), BASEOF = { g: ['k', VOICED], z: ['s', VOICED], d: ['t', VOICED], b: ['h', VOICED], p: ['h', HALFV] };
function add5(a, b, w) { return a.map((v, i) => v + b[i] * (w === undefined ? 1 : w)); }
function moraParts(m) {                  // 1 文字 → [[部品の名前, 点数], …]
  let [c, v] = KANA[m], b = BASEOF[c], out = [[b ? b[0] + ' の子音' : c ? c + ' の子音' : '子音なし', CONS[b ? b[0] : c]]]; if (b) out.push([c === 'p' ? '半濁音 ゜' : '濁音 ゛', b[1]]); out.push(['母音 ' + v, VOWS[v]]); return out;
}
function moraScore(m) { return moraParts(m).reduce((s, p) => add5(s, p[1]), [0, 0, 0, 0, 0]); }
function wordScore(a, b, form) { return add5(add5(moraScore(a), moraScore(b), SECOND), FORMS[form || 0][1]); }   // 全部の部品の足し算
function wordText(a, b, form) { return form === 1 ? a + 'っ' + b + 'り' : form === 2 ? a + 'ん' + b + 'り' : a + b + a + b; }
function lookOf(s) { let q = (v) => clampv(0.5 + v / 2.6, 0, 1); return { rough: clampv(0.46 + s[0] / 2.2, 0, 1), gloss: clampv(0.42 + 0.35 * s[2] - 0.32 * s[0] + 0.12 * s[4], 0, 1), hard: q(s[3]), cold: q(s[4] * 1.4) }; }   // 印象の点数 → 見本のつまみ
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
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
