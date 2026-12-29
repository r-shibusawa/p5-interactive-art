// ============================================
// 01 金属・ゴム・布・陶器 ─ 形も、あかりも同じ壺。ちがうのは、光の返し方の 4 つの数だけ。
//   明るさ = 拡散 × (面と光の向きの合い方) + 鏡面 × (鏡の向きの合い方)^鋭さ + ふち × (横を向いた度合い)³
// 4 つの数の組に「金属」「布」と名前をつけたのは、この教材で決めた模型。本物の材料は、もっと複雑に光を返す。
// 1〜4 材料をえらぶ　↑↓ つまみをえらぶ　← → つまみを動かす　B かたち　マウスを押す：あかりの場所　A 自動　R はじめから　S 画像を保存
// （光の計算のつづきは series85）
// ============================================

const NAME01 = ['金属', 'ゴム', '布', '陶器'];
const PRE01 = [[0.16, 1.3, 0.36, 0.5], [0.42, 0.22, 0.12, 0.05], [0.68, 0, 0.05, 0.85], [0.66, 0.85, 0.86, 0.12]];   // ★ [拡散, 鏡面, 鋭さ（0〜1）, ふち]
const COL01 = [[0.66, 0.6, 0.5], [0.13, 0.15, 0.18], [0.56, 0.2, 0.13], [0.3, 0.52, 0.6]], TINT01 = [1, 0, 0, 0];      // 地の色と、ハイライトに地の色がつくか（金属だけ）
const KNOB01 = ['拡散', '鏡面', '鋭さ', 'ふち'], KMAX01 = [1, 1.5, 1, 1.2];
const WB01 = 240, HB01 = 290, WS01 = 95, HS01 = 115;
let sel01 = 0, knob01 = 1, form01 = 0, cur01 = PRE01[0].slice(), curC01 = COL01[0].slice(), curT01 = 1, az01 = -2.2, el01 = 0.8, clock01 = 0, big01, small01 = [], nb01, ns01;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); big01 = makeBuf(WB01, HB01); for (let i = 0; i < 4; i++) small01.push(makeBuf(WS01, HS01)); restart01();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { sel01 = 0; knob01 = 1; form01 = 0; cur01 = PRE01[0].slice(); curC01 = COL01[0].slice(); curT01 = 1; az01 = -2.2; el01 = 0.8; clock01 = 0; shapes01(); }
function shapes01() { nb01 = potNormals01(WB01, HB01, form01); ns01 = potNormals01(WS01, HS01, form01); }
function profile01(u, f) { if (f === 1) return rawPro01(u, f); let s = 0; for (let k = -3; k <= 3; k++) s += rawPro01(clampv(u + k * 0.012, 0, 1), f); return s / 7; }   // 折れ目を少しなめらかに
function rawPro01(u, f) {               // 壺の半径（u = 0 上 → 1 下）
  if (f === 1) return Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * 0.98;                                             // 球
  if (f === 2) return 0.44 + 0.3 * Math.sin(3 * Math.PI * u + 0.4) * (0.5 + 0.5 * u) + 0.12 * u;                        // くびれた壺
  return u < 0.17 ? 0.36 + 0.9 * (0.17 - u) ** 1.5 * 2.2 : 0.36 + 0.58 * Math.sin(Math.PI * clampv((u - 0.17) / 0.98, 0, 1)) ** 1.15 + 0.12 * Math.max(0, u - 0.8);   // 花びん
}
function potNormals01(W, H, f) {         // 横から見た壺：画素ごとの法線（外は nz < 0。すぐ外は、色をまぜる割合を −nz に入れておく）
  let N = new Float32Array(3 * W * H), half = W / 2, R = half * 0.98, hh = f === 1 ? 2 * R * 0.98 : H * 0.92, y0 = (H - hh) / 2;
  for (let j = 0; j < H; j++) {
    let u = (j + 0.5 - y0) / hh, r = u > 0 && u < 1 ? R * profile01(u, f) : 0, e = 0.004, dr = r > 0 ? (R * (profile01(Math.min(0.999, u + e), f) - profile01(Math.max(0.001, u - e), f))) / (2 * e * hh) : 0;
    for (let i = 0; i < W; i++) { let o = 3 * (j * W + i), x = i + 0.5 - half; if (r <= 1 || Math.abs(x) >= r) { N[o + 2] = -1; if (r <= 1 || Math.abs(x) >= r + 1) continue; N[o] = x > 0 ? 1 : -1; N[o + 2] = -Math.max(1e-6, r + 1 - Math.abs(x)); continue; } let s = x / r, c = Math.sqrt(1 - s * s), q = 1 / Math.sqrt(1 + dr * dr); N[o] = s * q; N[o + 1] = -dr * q; N[o + 2] = c * q; }
  } return N;
}
function sharpP01(k) { return Math.pow(2, 1 + 7.2 * k); }                // 鋭さ 0〜1 → べき乗の数 2〜約 300
function three01(nx, ny, nz, L, m) { let Hv = halfVec(L); return [0.9 * m[0] * diffPart(nx, ny, nz, L), m[1] * specPart(nx, ny, nz, Hv, sharpP01(m[2])), 0.7 * m[3] * rimPart(nz)]; }   // 拡散・鏡面・ふち
function total01(nx, ny, nz, L, m) { let t = three01(nx, ny, nz, L, m); return t[0] + t[1] + t[2]; }
function halfAngle01(k) { return Math.acos(Math.pow(0.5, 1 / sharpP01(k))); }   // ハイライトの明るさが半分になる角度
function paint01(b, N, m, col, tint, L, L2) {
  let Ha = halfVec(L), Hb = halfVec(L2), p = sharpP01(m[2]), lin = [0.81, 0.75, 0.65];
  for (let o = 0; o < b.w * b.h; o++) {
    let x = N[3 * o], y = N[3 * o + 1], z = N[3 * o + 2], cov = 1; if (z < 0) { if (x === 0) { setPix(b, o, lin[0], lin[1], lin[2]); continue; } cov = -z; z = 0; }
    let d = 0.9 * m[0] * (diffPart(x, y, z, L) + 0.25 * diffPart(x, y, z, L2)) + 0.05, s = m[1] * (specPart(x, y, z, Ha, p) + 0.35 * specPart(x, y, z, Hb, p)), r = 0.7 * m[3] * rimPart(z);
    for (let c = 0, q = 4 * o, dd = b.im.data; c < 3; c++) dd[q + c] = toByte((col[c] * (d + r) * 1.15 + s * (tint ? mixv(1, col[c] * 1.35, tint) : 1) + 0.12 * r) * cov + lin[c] * (1 - cov));
  }
}

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000);
  if (autoOn) { clock01 += dt; az01 += dt * 0.5; el01 = 0.8; let k = Math.floor(clock01 / 4) % 4; if (k !== sel01) sel01 = k; } let ease = 1 - Math.exp(-dt * 5);
  if (autoOn) cur01 = cur01.map((v, i) => mixv(v, PRE01[sel01][i], ease)); curC01 = curC01.map((v, i) => mixv(v, COL01[sel01][i], ease)); curT01 = mixv(curT01, TINT01[sel01], ease);
  if (mouseIsPressed) { az01 = Math.atan2(mouseY - height * 0.45, mouseX - width * 0.24); el01 = clampv(1.35 - Math.hypot(mouseX - width * 0.24, mouseY - height * 0.45) / (height * 0.55), 0.25, 1.35); }
  let L = lightAt(az01, el01), L2 = lightAt(az01 + 2.5, 0.35); hudTitle('金属・ゴム・布・陶器：ちがうのは 4 つの数だけ', '1〜4 材料をえらぶ　↑↓ つまみをえらぶ　← → つまみを動かす　B かたち　マウスを押す：あかりの場所　A 自動　R はじめから　S 画像を保存');
  let h = Math.min(height - 170, (width * 0.44 * HB01) / WB01), w = (h * WB01) / HB01, x0 = 40, y0 = 100; noStroke(); fill(...INK, 26); ellipse(x0 + w / 2, y0 + h * 0.965, w * 0.62, h * 0.05); drawingContext.save(); drawingContext.globalCompositeOperation = 'multiply'; drawingContext.restore();
  panelBox(x0 - 1, y0 - 1, w + 2, h + 2, 14); paint01(big01, nb01, cur01, curC01, curT01, L, L2); showBuf(big01, x0, y0, w, h, false, 14); say(NAME01[sel01] + (autoOn || PRE01[sel01].every((v, i) => Math.abs(v - cur01[i]) < 0.02) ? '' : ' から、つまみを動かした面'), x0 + 18, y0 + 34, INK, 22);
  let ly = y0 + h * 0.52, sx = x0 + w / 2; stroke(...DEEPG, 160); strokeWeight(1.5); drawingContext.setLineDash([5, 6]); line(x0, ly, x0 + w, ly); drawingContext.setLineDash([]);   // この横線にそって明るさをはかる
  // ---- 右上：4 つの材料
  let rx = x0 + w + 44, rw = width - rx - 36, cw = (rw - 48) / 4, ch = Math.min((cw * HS01) / WS01, height * 0.24); cw = (ch * WS01) / HS01; let gap = (rw - 4 * cw) / 3;
  for (let k = 0; k < 4; k++) { let x = rx + k * (cw + gap); paint01(small01[k], ns01, PRE01[k], COL01[k], TINT01[k], L, L2); showBuf(small01[k], x, y0, cw, ch, false, 8); noFill(); stroke(...(k === sel01 ? DEEPG : LINEC)); strokeWeight(k === sel01 ? 4 : 1); rect(x, y0, cw, ch, 8); say(k + 1 + ' ' + NAME01[k], x + cw / 2, y0 + ch + 21, k === sel01 ? INK : DIMC, 15, CENTER); }
  // ---- 右中：4 つのつまみ
  let y2 = y0 + ch + 58; KNOB01.forEach((n, i) => knobRow(rx, y2 + i * 32, rw, (i === knob01 ? '▶ ' : '　 ') + n, cur01[i] / KMAX01[i], i === 2 ? fmtN(cur01[2], 2) : fmtN(cur01[i], 2), i === knob01));
  say('ハイライトの広がり（明るさが半分になる角度）　' + fmtN((halfAngle01(cur01[2]) * 180) / Math.PI, 1) + '°', rx, y2 + 4 * 32 + 4, DIMC, 14);
  // ---- 右下：横線にそった明るさ
  let gy = y2 + 4 * 32 + 46, g = { x: rx + 14, y: gy, w: rw - 14, h: height - gy - 72, x0: -1, x1: 1, y0: 0, y1: 1.6 }; if (g.h > 60) {
    plotAxes(g, '壺の左はし → 右はし', '点線にそった明るさ：3 つの部品の足し算', [], [0, 0.5, 1, 1.5]); let row = Math.round(HB01 * 0.52), sums = [], xs = [], bot = new Array(WB01).fill(0), cs = [SLATE, TERRA, GLAZE]; for (let i = 0; i < WB01; i++) if (nb01[3 * (row * WB01 + i) + 2] > 0) xs.push(i);
    let tot = xs.map((i) => { let o = 3 * (row * WB01 + i); return three01(nb01[o], nb01[o + 1], nb01[o + 2], L, cur01); }), X = (i) => gX(g, (2 * (i - xs[0])) / (xs[xs.length - 1] - xs[0]) - 1), acc = xs.map(() => 0);
    for (let c = 0; c < 3; c++) { let nx = acc.map((v, i) => v + tot[i][c]); noStroke(); fill(...cs[c], 190); beginShape(); xs.forEach((i, k) => vertex(X(i), gY(g, nx[k]))); for (let k = xs.length - 1; k >= 0; k--) vertex(X(xs[k]), gY(g, acc[k])); endShape(CLOSE); acc = nx; }
    legend(g.x + 12, g.y + 14, [[SLATE, '拡散'], [TERRA, '鏡面'], [GLAZE, 'ふち']]);
  }
  autoBadge(); drawSelfTest();
}
function mousePressed() { autoOn = false; return false; }
function keyPressed() {
  if (commonKey('material_shading', restart01)) return false;
  if (key >= '1' && key <= '4') { sel01 = +key - 1; cur01 = PRE01[sel01].slice(); } else if (key === UP_ARROW) knob01 = (knob01 + 3) % 4; else if (key === DOWN_ARROW) knob01 = (knob01 + 1) % 4;
  else if (key === LEFT_ARROW) cur01[knob01] = Math.max(0, cur01[knob01] - KMAX01[knob01] / 20); else if (key === RIGHT_ARROW) cur01[knob01] = Math.min(KMAX01[knob01], cur01[knob01] + KMAX01[knob01] / 20);
  else if (key === 'b' || key === 'B') { form01 = (form01 + 1) % 3; shapes01(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 の金属から、つまみを動かして 4 の陶器に見えるようにしてみよう。いちばん効いたつまみは？
// 2. 3 の布は「ふち」が明るい。ふちを 0 にすると、何に見える？
// 3. マウスを押して、あかりを動かそう。動かしたほうが、材料がよくわかるのはなぜ？
// 4. B で球にすると、材料らしさは変わる？　★ PRE01 に 5 つ目の材料（ろう・木・プラスチック）を足してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let N = potNormals01(WS01, HS01, 0), L = lightAt(-2.2, 0.8), ids = []; for (let o = 0; o < WS01 * HS01; o += 7) if (N[3 * o + 2] > 0) ids.push(3 * o);
  let avg = (m) => meanOf(ids.map((o) => total01(N[o], N[o + 1], N[o + 2], L, m))), m0 = [0.4, 0.4, 0.5, 0.3];
  check('法線の長さは 1（壺の中の画素が 500 個以上）', ids.length > 500 && ids.every((o) => near(Math.hypot(N[o], N[o + 1], N[o + 2]), 1, 1e-5)));
  check('明るさは、どの材料でも、どの画素でも 0 以上', PRE01.every((m) => ids.every((o) => three01(N[o], N[o + 1], N[o + 2], L, m).every((v) => v >= 0))));
  let up = [0, 1, 3].every((k) => { let v = [0.1, 0.4, 0.7, 1].map((q) => { let m = m0.slice(); m[k] = q; return avg(m); }); return v[0] < v[1] && v[1] < v[2] && v[2] < v[3]; }); check('拡散・鏡面・ふちのつまみを上げるほど、全体が明るい', up);
  let sh = [0.1, 0.4, 0.7, 1].map((q) => avg([0, 1, q, 0])); check('鋭さを上げるほど、ハイライトは小さくなる（鏡面の平均がへる）', sh[0] > sh[1] && sh[1] > sh[2] && sh[2] > sh[3] && sh[3] > 0);
  let ok = [0.1, 0.5, 0.9].every((k) => { let a = halfAngle01(k); return near(specPart(Math.sin(a), 0, Math.cos(a), [0, 0, 1], sharpP01(k)), 0.5, 1e-9); }); check('半分の角度の式どおりに、ハイライトが半分の明るさになる', ok);
  let A = avg([0.3, 0, 0.5, 0]), B = avg([0, 0.6, 0.5, 0]), C = avg([0, 0, 0.5, 0.4]); check('3 つの部品を別々に計算して足しても同じ', near(A + B + C, avg([0.3, 0.6, 0.5, 0.4]), 1e-9) && A > 0 && B > 0 && C > 0);
  check('つまみを全部 0 にすると、まっ暗', avg([0, 0, 0.5, 0]) === 0);
  reportSelfTest();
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
