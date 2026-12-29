// ============================================
// 00 つやはどこに見える ─ でこぼこの面に光をあて、画素の明るさの分布（ヒストグラム）を調べる。
//   明るさ = 地の明るさ（拡散）+ つやの強さ × ハイライト（鏡面）
// つやを強くすると、ごく明るい画素が少しだけふえて、分布が右へすそを引く（ゆがみ = 歪度がふえる）。
// でも「ゆがみ = つや」ではない。画素の場所をばらばらに並べ替えても、ゆがみは同じなのに、つやは消える。
// ← → つやの強さ　↑↓ ハイライトの鋭さ　1〜4 大きく見る絵　N 別の面　A 自動　R はじめから　S 画像を保存
// （光のあたり方の計算のつづきは series85、画像の特徴は series86）
// ============================================

const W00 = 240, H00 = 150, ASP00 = 1.6;  // 画素の数
const AMP00 = 0.45;                      // ★ でこぼこの傾き（大きいほど、ごつごつ）
const VIEW00 = ['つやなし', '今の面', '画素を並べ替え', 'ハイライトをずらす'];
let ks00 = 0.5, pw00 = 50, seed00 = 7, view00 = 1, az00 = -2.2, clock00 = 0, nrm00, perm00, dif00, spe00, big00, small00 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); big00 = makeBuf(W00, H00); for (let i = 0; i < 4; i++) small00.push(makeBuf(W00 / 2, H00 / 2)); restart00();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { ks00 = 0.5; pw00 = 50; seed00 = 7; view00 = 1; az00 = -2.2; clock00 = 0; remake00(); }
function remake00() { nrm00 = bumpNormals(bumpWaves(seed00, 16, 2.2, 6.5, ASP00), W00, H00, AMP00, ASP00); perm00 = shuffled00(W00 * H00, seed00 + 100); dif00 = new Float32Array(W00 * H00); spe00 = new Float32Array(W00 * H00); }
function shuffled00(n, seed) { rngPush(seed); let p = new Int32Array(n); for (let i = 0; i < n; i++) p[i] = i; for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1), t = p[i]; p[i] = p[j]; p[j] = t; } rngPop(); return p; }
function light00(N, L, p, D, S) {        // 拡散 D と鏡面 S を、別々に計算しておく
  let Hv = halfVec(L); for (let o = 0; o < D.length; o++) { let a = N[3 * o], b = N[3 * o + 1], c = N[3 * o + 2]; D[o] = 0.05 + 0.6 * diffPart(a, b, c, L); S[o] = specPart(a, b, c, Hv, p); }
}
function shiftIdx00(o) { let x = o % W00, y = (o - x) / W00; return ((y + 50) % H00) * W00 + ((x + 80) % W00); }   // 右下へずらした場所
function pixel00(o, v, k) { return v === 0 ? [dif00[o], 0] : v === 1 ? [dif00[o], k * spe00[o]] : v === 2 ? [dif00[perm00[o]], k * spe00[perm00[o]]] : [dif00[o], k * spe00[shiftIdx00(o)]]; }
function moms00(D, S) {                  // D と S の「平均からのずれ」の 2 乗と 3 乗の平均。これだけで、どの強さ k のゆがみもすぐ出せる
  let md = meanOf(D), ms = meanOf(S), n = D.length, m = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { let d = D[i] - md, s = S[i] - ms, dd = d * d, ss = s * s; m[0] += dd; m[1] += d * s; m[2] += ss; m[3] += dd * d; m[4] += dd * s; m[5] += d * ss; m[6] += ss * s; } return m.map((v) => v / n);
}
function skewAt00(m, k) { let v = m[0] + 2 * k * m[1] + k * k * m[2]; return v > 1e-15 ? (m[3] + 3 * k * m[4] + 3 * k * k * m[5] + k * k * k * m[6]) / Math.pow(v, 1.5) : 0; }
function lum00(D, S, k) { let a = new Float64Array(D.length); for (let i = 0; i < a.length; i++) a[i] = D[i] + k * S[i]; return a; }
function nextCorr00(a) { let x = [], y = []; for (let j = 0; j < H00; j += 3) for (let i = 0; i + 1 < W00; i += 2) { x.push(a[j * W00 + i]); y.push(a[j * W00 + i + 1]); } return corrOf(x, y); }   // となりの画素との相関

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); az00 += dt * 0.35;
  if (autoOn) { clock00 = (clock00 + dt) % 20; if (clock00 < 10) { view00 = 1; ks00 = 0.6 - 0.6 * Math.cos((2 * Math.PI * clock00) / 10); } else { ks00 = 0.9; view00 = clock00 < 14 ? 2 : clock00 < 17 ? 1 : 3; } }
  light00(nrm00, lightAt(az00, 0.72), pw00, dif00, spe00); let m = moms00(dif00, spe00), now = skewAt00(m, ks00);
  hudTitle('つやはどこに見える', '← → つやの強さ ' + fmtN(ks00, 2) + '　↑↓ ハイライトの鋭さ ' + pw00 + '　1〜4 大きく見る絵　N 別の面　A 自動　R はじめから　S 画像を保存');
  let base = [0.74, 0.34, 0.2], w = Math.min(width * 0.55, (height - 330) * 1.6), h = w / 1.6, x0 = 30, y0 = 98;
  for (let o = 0; o < W00 * H00; o++) { let q = pixel00(o, view00, ks00); setPix(big00, o, base[0] * q[0] * 1.05 + q[1], base[1] * q[0] * 1.05 + q[1], base[2] * q[0] * 1.05 + q[1]); }
  showBuf(big00, x0, y0, w, h, view00 === 2, 12);
  // ---- 下：4 つの絵を小さく並べる
  let tw = (w - 48) / 4, th = tw / 1.6, y1 = y0 + h + 40; for (let v = 0; v < 4; v++) {
    let b = small00[v], x = x0 + v * (tw + 16); for (let j = 0, o = 0; j < H00; j += 2) for (let i = 0; i < W00; i += 2, o++) { let q = pixel00(j * W00 + i, v, ks00); setPix(b, o, base[0] * q[0] * 1.05 + q[1], base[1] * q[0] * 1.05 + q[1], base[2] * q[0] * 1.05 + q[1]); }
    showBuf(b, x, y1, tw, th, v === 2, 6); if (v === view00) { noFill(); stroke(...DEEPG); strokeWeight(4); rect(x - 3, y1 - 3, tw + 6, th + 6, 8); }
    let sk = v === 0 ? skewAt00(m, 0) : v < 3 ? now : skewOf(lum00(dif00, spe00.map((q, o) => spe00[shiftIdx00(o)]), ks00)); say(v + 1 + ' ' + VIEW00[v], x, y1 + th + 22, v === view00 ? INK : DIMC, 14); say('ゆがみ ' + fmtN(sk, 2), x, y1 + th + 43, v === view00 ? TERRA : DIMC, 15);
  }
  say('大きい絵：' + VIEW00[view00], x0, y0 + h + 25, INK, 16);
  let note4 = ['つやを 0 にした面', 'ハイライトは、面のかたむきに合った場所にある', '画素の明るさは 1 つも変えていない。場所だけを変えた', 'ハイライトの数も強さも同じ。場所だけが、面の形と合わない'][view00]; say(note4, x0 + w, y0 + h + 25, DIMC, 13, RIGHT);
  // ---- 右上：明るさの分布
  let gx = x0 + w + 74, gw = width - gx - 36, g = { x: gx, y: 122, w: gw, h: (height - 420) * 0.62, x0: 0, x1: 1.6, y0: 0, y1: 1 }; plotAxes(g, '画素の明るさ', '画素の数（いちばん多い所を 1 とする）', [0, 0.5, 1, 1.5], []);
  let ha = hist00(lum00(dif00, spe00, 0)), hb = hist00(lum00(dif00, spe00, ks00)); noStroke(); fill(...TERRA, 170); for (let i = 0; i < 80; i++) rect(g.x + (i / 80) * g.w, gY(g, hb[i]), g.w / 80 + 0.5, g.y + g.h - gY(g, hb[i]));
  stroke(...SLATE); strokeWeight(2); polyline(ha.map((v, i) => [g.x + ((i + 0.5) / 80) * g.w, gY(g, v)])); legend(g.x + g.w - 122, g.y + 16, [[SLATE, 'つやなし'], [TERRA, '今の面']]); if (ks00 > 0.55) say('← 右へのびるすそ', g.x + g.w * 0.62, g.y + g.h * 0.62, TERRA, 13);
  // ---- 右下：つやの強さとゆがみ
  let g2 = { x: gx, y: g.y + g.h + 76, w: gw, h: (height - 420) * 0.5, x0: 0, x1: 1.5, y0: -1, y1: 3 }; plotAxes(g2, 'つやの強さ', 'ゆがみ（歪度）', [0, 0.5, 1, 1.5], [-1, 0, 1, 2, 3]); stroke(...LINEC); strokeWeight(1.5); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0));
  let c = [], xs = []; for (let k = 0; k <= 1.5; k += 0.03) { xs.push(k); c.push(skewAt00(m, k)); } drawCurve(g2, c, TERRA, 3, xs); noStroke(); fill(...DEEPG); circle(gX(g2, ks00), gY(g2, now), 14); say(fmtN(now, 2), gX(g2, ks00) + 12, gY(g2, now) + 18, DEEPG, 16);
  let y3 = g2.y + g2.h + 58, a = nextCorr00(lum00(dif00, spe00, ks00)); say('となりの画素との相関', gx, y3, INK, 14); say('今の面 ' + fmtN(a, 2), gx + 160, y3, TERRA, 15);
  let sh = new Float64Array(W00 * H00), l1 = lum00(dif00, spe00, ks00); for (let o = 0; o < sh.length; o++) sh[o] = l1[perm00[o]]; say('並べ替え ' + fmtN(nextCorr00(sh), 2), gx + 262, y3, SLATE, 15);
  sayBox('ゆがみは「どの明るさが何個あるか」だけの数。つやに見えるには、ハイライトが面の形に合った場所にあることも必要だ', gx, y3 + 28, gw, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function hist00(a) { let h = new Array(80).fill(0); for (let v of a) h[Math.min(79, Math.max(0, Math.floor(v * 50)))]++; let m = Math.max(...h); return h.map((v) => v / m); }
function mousePressed() { autoOn = false; view00 = (view00 + 1) % 4; return false; }
function keyPressed() {
  if (commonKey('gloss', restart00)) return false;
  if (key === LEFT_ARROW) ks00 = Math.max(0, ks00 - 0.1); else if (key === RIGHT_ARROW) ks00 = Math.min(1.5, ks00 + 0.1);
  else if (key === UP_ARROW) pw00 = Math.min(120, pw00 + 10); else if (key === DOWN_ARROW) pw00 = Math.max(10, pw00 - 10);
  else if (key >= '1' && key <= '4') view00 = +key - 1; else if (key === 'n' || key === 'N') { seed00 = (seed00 % 99) + 1; remake00(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. ← → でつやを 0 から上げていこう。「つやがある」と感じるのは、ゆがみがいくつくらいのとき？
// 2. 3（並べ替え）と 2 を行き来しよう。ヒストグラムは変わらない。なくなったのは何？
// 3. ↑↓ で鋭さを変えよう。にじんだハイライトと鋭いハイライトでは、どんな材料に見える？
// 4. ★ AMP00 を 0.15 や 0.9 にすると、同じつやの強さでも見え方は変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let n = W00 * H00, D = new Float32Array(n), S = new Float32Array(n), up = true, big = true, hit = 0, worst = 0;
  for (let sd of [7, 1, 23]) for (let p of [20, 60]) {
    light00(bumpNormals(bumpWaves(sd, 16, 2.2, 6.5, ASP00), W00, H00, AMP00, ASP00), lightAt(-2.2, 0.72), p, D, S); let m = moms00(D, S), v = [0, 0.1, 0.25, 0.5, 1, 1.5].map((k) => skewAt00(m, k));
    for (let i = 1; i < 6; i++) if (!(v[i] > v[i - 1])) up = false; if (!(v[4] - v[0] > 1)) big = false; hit++; worst = Math.max(worst, Math.abs(v[3] - skewOf(lum00(D, S, 0.5))));
  }
  check('同じ面で、つやの強さを上げるほど、ゆがみがふえる（3 つの面 × 2 つの鋭さ）', up && hit === 6);
  check('つや 0 → 1 で、ゆがみは 1 より大きくふえる', big);
  check('まとめて計算したゆがみ = 画素から直接計算したゆがみ', worst < 1e-4);
  let a = lum00(D, S, 0.8), p = shuffled00(n, 5), b = new Float64Array(n), seen = new Uint8Array(n); for (let i = 0; i < n; i++) { b[i] = a[p[i]]; seen[p[i]] = 1; }
  check('並べ替え：どの画素も 1 回ずつ使い、ゆがみは同じ', sumOf(seen) === n && near(skewOf(a), skewOf(b), 1e-7));
  check('並べ替えると、となりの画素との相関は、ほぼ 1 からほぼ 0 へ', nextCorr00(a) > 0.8 && Math.abs(nextCorr00(b)) < 0.05);
  let sy = new Float64Array(200); for (let i = 0; i < 200; i++) sy[i] = i % 2 ? 1 : 3; let e = []; for (let i = 0; i < 4000; i++) e.push(-Math.log(1 - (i + 0.5) / 4000)); check('ゆがみの計算：左右対称なら 0、指数分布なら約 2', near(skewOf(sy), 0, 1e-9) && near(skewOf(e), 2, 0.05));
  check('同じ種なら、同じ面', intHash([bumpWaves(7, 16, 2.2, 6.5, 1.6).flat()]) === intHash([bumpWaves(7, 16, 2.2, 6.5, 1.6).flat()]) && intHash([bumpWaves(7, 16, 2.2, 6.5, 1.6).flat()]) !== intHash([bumpWaves(8, 16, 2.2, 6.5, 1.6).flat()]));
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
