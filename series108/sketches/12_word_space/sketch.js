// ============================================
// 12 感性のことばの地図 ─ いっしょに出てくることばは、近くに置く。文の集まりだけから、ことばの地図を作る。
//   1. 合成の文（いっしょに使うことばの組）を集めて、2 つのことばが同じ文に出た回数を数える
//   2. PPMI = max(0, log₂( P(両方) ÷ (P(片方) × P(もう片方)) ))：たまたまより、どれだけよくいっしょに出るか
//   3. PPMI の列が似ていることばほど近い（距離 = 1 − コサイン類似度）→ 多次元尺度構成法で 2 次元へ
// 文の集まりは、この教材で作った合成のもの。集めかたを変えると、同じことばの置き場所が変わる。
// 1 2 文の集まり　← → 文の数　N 別の文　H 仲間の色　A 自動　R はじめから　S 画像を保存
// （ことばの並びの確率は series65、地図の作り方は series105）
// ============================================

const WORDS12 = ['石', '金属', '重い', 'かたい', 'つめたい', 'つやつや', '毛布', '羊毛', '軽い', 'ふわふわ', 'やわらかい', 'あたたかい', '水', '雨', '流れる', 'しっとり', 'すべすべ', 'とろとろ', '砂', '木の皮', '粗い', 'ざらざら', 'かわいた', 'ごつごつ'];
const CORP12 = [                         // ★ 文の集まり：どのことばが同じ場面に出やすいか（仲間の番号 0〜3 を、ことばの順に）
  { n: 'ものの手ざわりの文', g: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3] },
  { n: '季節と天気の文', g: [3, 0, 2, 0, 0, 0, 1, 1, 3, 1, 2, 1, 2, 2, 2, 2, 1, 1, 3, 3, 0, 0, 3, 3] }];
const SCENE12 = [['石・金属', '布', '水', '砂・木'], ['冬の朝', 'こたつ', '梅雨', 'かわいた秋']], NW12 = 24;
let ci12 = 0, ns12 = 200, seed12 = 8, hue12 = true, clock12 = 0, an12 = null, pos12 = null, say12 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { ci12 = 0; ns12 = 200; seed12 = 8; hue12 = true; clock12 = 0; an12 = null; pos12 = null; renew12(); }
function groupCol12(k) { return [SLATE, TERRA, DEEPG, OCHRE][k]; }
function texts12(c, n, seed) {           // 合成の文：場面を 1 つえらび、その仲間から 3〜4 語。半分の文は、となりの場面（0→1→2→3→0）にもまたがり、1 割の語は何でもよい
  rngPush(seed); let out = [], G = [0, 1, 2, 3].map((g) => WORDS12.map((w, i) => i).filter((i) => CORP12[c].g[i] === g)); for (let k = 0; k < n; k++) { let g = rndInt(4), two = rnd() < 0.5, m = 3 + rndInt(2), s = [], tries = 0; while (s.length < m && tries++ < 60) { let i = rnd() < 0.1 ? rndInt(NW12) : G[two && rnd() < 0.5 ? (g + 1) % 4 : g][rndInt(6)]; if (!s.includes(i)) s.push(i); } out.push(s); } rngPop(); return out;
}
function counts12(T) { let C = new Float64Array(NW12 * NW12); for (let s of T) for (let a of s) for (let b of s) if (a !== b) C[a * NW12 + b]++; return C; }
function ppmi12(C) { let n = NW12, tot = sumOf(C) || 1, r = new Float64Array(n), P = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) r[i] += C[i * n + j]; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let c = C[i * n + j]; if (c > 0) P[i * n + j] = Math.max(0, Math.log2((c * tot) / (r[i] * r[j]))); } return P; }   // 1 回もいっしょに出ない組は 0 とする
function far12(P) { let n = NW12, L = []; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < n; k++) s += P[i * n + k] ** 2; L.push(Math.sqrt(s)); } let D = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) { let s = 0; for (let k = 0; k < n; k++) s += P[i * n + k] * P[j * n + k]; D[i * n + j] = L[i] > 0 && L[j] > 0 ? Math.max(0, 1 - s / (L[i] * L[j])) : 1; } return D; }
function jacobi12(A, n) {                // 対称な行列の固有値と固有ベクトル（ヤコビ法）
  let a = Float64Array.from(A), V = new Float64Array(n * n); for (let i = 0; i < n; i++) V[i * n + i] = 1; for (let sw = 0; sw < 60; sw++) { let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p * n + q] ** 2; if (off < 1e-20) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { let x = a[p * n + q]; if (Math.abs(x) < 1e-15) continue; let th = (a[q * n + q] - a[p * n + p]) / (2 * x), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c; for (let k = 0; k < n; k++) { let u = a[k * n + p], v = a[k * n + q]; a[k * n + p] = c * u - s * v; a[k * n + q] = s * u + c * v; } for (let k = 0; k < n; k++) { let u = a[p * n + k], v = a[q * n + k]; a[p * n + k] = c * u - s * v; a[q * n + k] = s * u + c * v; } for (let k = 0; k < n; k++) { let u = V[k * n + p], v = V[k * n + q]; V[k * n + p] = c * u - s * v; V[k * n + q] = s * u + c * v; } } }
  let id = Array.from({ length: n }, (v, i) => i).sort((p, q) => a[q * n + q] - a[p * n + p]); return { val: id.map((i) => a[i * n + i]), vec: id.map((i) => Array.from({ length: n }, (v, k) => V[k * n + i])) };
}
function mds12(D) {                      // 古典的な多次元尺度構成法。負の固有値は使わない。符号は、いちばん大きい成分を ＋ にそろえる
  let n = NW12, S = Array.from(D, (v) => v * v), r = [], m = meanOf(S), B = new Float64Array(n * n); for (let i = 0; i < n; i++) r.push(meanOf(S.slice(i * n, i * n + n))); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) B[i * n + j] = -0.5 * (S[i * n + j] - r[i] - r[j] + m);
  let e = jacobi12(B, n), ax = [0, 1].map((k) => { let v = e.vec[k], b = 0; v.forEach((q, i) => { if (Math.abs(q) > Math.abs(v[b]) + 1e-9) b = i; }); let s = (v[b] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, e.val[k])); return v.map((q) => q * s); }); return { X: ax[0].map((v, i) => [v, ax[1][i]]), val: e.val };
}
function fitTo12(X, Y) {                 // X を回転・裏返しして Y に重ねる（2 次元のプロクラステス法）。地図が急に回って見えないように
  let best = null; for (let f of [1, -1]) { let a = 0, b = 0; X.forEach((p, i) => { a += p[0] * Y[i][0] + f * p[1] * Y[i][1]; b += p[0] * Y[i][1] - f * p[1] * Y[i][0]; }); let r = Math.hypot(a, b); if (!best || r > best.r) best = { r, t: Math.atan2(b, a), f }; } let c = Math.cos(best.t), s = Math.sin(best.t); return X.map((p) => [c * p[0] - s * best.f * p[1], s * p[0] + c * best.f * p[1]]);
}
function gaps12(D, g) { let a = [], b = []; for (let i = 0; i < NW12; i++) for (let j = 0; j < i; j++) (g[i] === g[j] ? a : b).push(D[i * NW12 + j]); return [meanOf(a), meanOf(b)]; }   // 仲間どうしの距離と、仲間でない組の距離
function renew12() { let T = texts12(ci12, ns12, seed12), C = counts12(T), P = ppmi12(C), D = far12(P), M = mds12(D), X = an12 ? fitTo12(M.X, an12.X) : M.X; an12 = { T, C, P, D, X, gap: gaps12(D, CORP12[ci12].g) }; if (!pos12) pos12 = X.map((p) => p.slice()); }

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); if (autoOn) { clock12 += dt; let k = Math.floor(clock12 / 4) % 6, w = [[0, 200], [0, 400], [1, 400], [1, 200], [0, 30], [0, 100]][k]; if (w[0] !== ci12 || w[1] !== ns12) { ci12 = w[0]; ns12 = w[1]; renew12(); } } pos12 = pos12.map((p, i) => p.map((v, k) => mixv(v, an12.X[i][k], 1 - Math.exp(-dt * 3))));
  hudTitle('感性のことばの地図', '1 2 文の集まり（' + CORP12[ci12].n + '）　← → 文の数 ' + ns12 + '　N 別の文　H 仲間の色 ' + (hue12 ? '入' : '切') + '　A 自動　R はじめから　S 画像を保存');
  let g = CORP12[ci12].g, x0 = 30, y0 = 98, w = width * 0.6, h = height - y0 - 88, big = 0.2; for (let p of an12.X) big = Math.max(big, Math.abs(p[0]) / (w / h), Math.abs(p[1])); let sc = (h * 0.4) / big, X = (p) => x0 + w / 2 + p[0] * sc, Y = (p) => y0 + h / 2 + p[1] * sc; panelBox(x0, y0, w, h, 14);
  push(); let c = drawingContext; c.beginPath(); c.roundRect(x0, y0, w, h, 14); c.clip(); if (hue12) for (let k = 0; k < 4; k++) { noStroke(); g.forEach((q, i) => { if (q === k) for (let r = 3; r > 0; r--) { fill(...groupCol12(k), 13); circle(X(pos12[i]), Y(pos12[i]), 46 * r); } }); }
  let top = Math.max(...an12.P); for (let i = 0; i < NW12; i++) for (let j = 0; j < i; j++) { let v = an12.P[i * NW12 + j] / top; if (v > 0.45) { stroke(...DIMC, 130 * (v - 0.35)); strokeWeight(3 * v); line(X(pos12[i]), Y(pos12[i]), X(pos12[j]), Y(pos12[j])); } }
  textSize(19); let put = an12.X.map((p, i) => [X(p), Y(p), textWidth(WORDS12[i]), i]); for (let n = 0; n < 60; n++) for (let a of put) { for (let b of put) if (a[3] < b[3]) { let dx = b[0] - a[0], dy = b[1] - a[1], ox = (a[2] + b[2]) / 2 + 8 - Math.abs(dx), oy = 25 - Math.abs(dy); if (ox > 0 && oy > 0) { if (ox < oy * 1.6) { let q = (dx < 0 ? -1 : 1) * ox * 0.26; a[0] -= q; b[0] += q; } else { let q = (dy < 0 ? -1 : 1) * oy * 0.26; a[1] -= q; b[1] += q; } } } a[0] = clampv(a[0], x0 + a[2] / 2 + 8, x0 + w - a[2] / 2 - 8); a[1] = clampv(a[1], y0 + 18, y0 + h - 22); }     // 重なる字は、少しずつ押しのける
  for (let [px, py, tw, i] of put) { let ox = X(pos12[i]) - X(an12.X[i]), oy = Y(pos12[i]) - Y(an12.X[i]); say(WORDS12[i], px + ox, py + oy + 7, hue12 ? mixCol(groupCol12(g[i]), INK, 0.25) : INK, 19, CENTER); } pop();
  say('線 = よくいっしょに出る組（PPMI が大きい）。軸の向きに意味はなく、近さだけを読む', x0, y0 + h + 24, DIMC, 13);
  // ---- 右上：合成の文
  let rx = x0 + w + 36, rw = width - rx - 36; say('合成の文（同じ文に出たことば）', rx, y0 + 8, INK, 15); say12 += dt * 1.4; let nl = 6, st = Math.floor(say12); for (let k = 0; k < nl; k++) { let s = an12.T[(st + k) % an12.T.length], x = rx; for (let i of s) { textSize(14); let tw = textWidth(WORDS12[i]) + 14; if (x + tw > rx + rw) break; noStroke(); fill(...mixCol(groupCol12(g[i]), PANEL, hue12 ? 0.7 : 1)); rect(x, y0 + 22 + k * 28, tw, 22, 6); say(WORDS12[i], x + 7, y0 + 38 + k * 28, INK, 14); x += tw + 6; } }
  // ---- 右下：PPMI の表
  let y2 = y0 + 22 + nl * 28 + 32, ms = Math.min(rw, height - y2 - 170), u = ms / NW12, ord = g.map((q, i) => i).sort((a, b) => g[a] - g[b] || a - b); say('PPMI の表（仲間の順に並べた）', rx, y2 - 8, INK, 15); noStroke(); ord.forEach((i, r) => ord.forEach((j, q) => { let v = an12.P[i * NW12 + j] / top; fill(...mixCol(PANEL, hue12 && g[i] === g[j] ? groupCol12(g[i]) : INK, v)); rect(rx + q * u, y2 + r * u, u - 0.7, u - 0.7); }));
  if (rw - ms > 90) SCENE12[ci12].forEach((s, k) => { noStroke(); fill(...groupCol12(k)); circle(rx + ms + 18, y2 + 14 + k * 24, 10); say(s, rx + ms + 28, y2 + 19 + k * 24, DIMC, 13); });
  let y3 = y2 + ms + 28; say('仲間どうしの距離 ' + fmtN(an12.gap[0], 2) + '　仲間でない組 ' + fmtN(an12.gap[1], 2), rx, y3, INK, 15); sayBox('文が 30 くらいだと、地図はまだ落ち着かない。集まりを変えると「やわらかい」や「重い」の置き場所が変わる', rx, y3 + 26, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { autoOn = false; ci12 = 1 - ci12; renew12(); return false; }
function keyPressed() {
  if (commonKey('word_space', restart12)) return false; if (key === '1' || key === '2') ci12 = +key - 1; else if (key === LEFT_ARROW) ns12 = Math.max(20, ns12 - (ns12 > 100 ? 50 : 10)); else if (key === RIGHT_ARROW) ns12 = Math.min(500, ns12 + (ns12 >= 100 ? 50 : 10)); else if (key === 'n' || key === 'N') seed12 = (seed12 % 99) + 1; else if (key === 'h' || key === 'H') hue12 = !hue12; else return false; autoOn = false; renew12(); return false;
}

// やってみよう
// 1. H で色を消して、地図だけから仲間を見つけよう。色をつけて答え合わせ
// 2. 1 と 2 で「やわらかい」「重い」「つめたい」の引っこしを追いかけよう。ことばの意味が変わったの？
// 3. ← で文を 20 まで減らし、N を何度か押そう。地図はどれくらい変わる？
// 4. ★ CORP12 に「料理の文」を足してみよう。「かたい」と「とろとろ」は、どの仲間に入る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ok = true, sym = true, near2 = true; for (let c of [0, 1]) for (let s of [1, 2, 3]) { let P = ppmi12(counts12(texts12(c, 200, s))), D = far12(P), q = gaps12(D, CORP12[c].g); for (let i = 0; i < NW12; i++) for (let j = 0; j < NW12; j++) { if (!(P[i * NW12 + j] >= 0)) ok = false; if (!near(P[i * NW12 + j], P[j * NW12 + i], 1e-9) || !near(D[i * NW12 + j], D[j * NW12 + i], 1e-9)) sym = false; } if (!(q[0] < 0.7 * q[1])) near2 = false; }
  check('PPMI は 0 以上で、たてと横を入れかえても同じ', ok && sym); check('植えた仲間どうしは、仲間でない組より近い（2 つの集まり × 3 つの種）', near2);
  let C = new Float64Array(NW12 * NW12), put = (i, j, v) => { C[i * NW12 + j] = C[j * NW12 + i] = v; }; put(0, 1, 4); put(2, 3, 4); put(0, 2, 1); let P = ppmi12(C); check('手で計算した PPMI と合う：log₂(4·18 / (5·5))、めずらしい組は 0', near(P[1 * NW12], Math.log2((4 * 18) / (4 * 5)), 1e-9) && P[2] === 0 && P[5] === 0);
  let pt = WORDS12.map((w, i) => [Math.cos(i * 1.7) * (1 + (i % 5)), 0.7 * Math.sin(i * 2.3) * (1 + (i % 4))]), D = new Float64Array(NW12 * NW12); pt.forEach((p, i) => pt.forEach((q, j) => (D[i * NW12 + j] = Math.hypot(p[0] - q[0], p[1] - q[1])))); let M = mds12(D), e = 0; M.X.forEach((p, i) => M.X.forEach((q, j) => (e = Math.max(e, Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - D[i * NW12 + j]))))); check('地図の作り方：平面の点の距離だけから、もとの距離を全部もどせる', e < 1e-6);
  let t = 0.9, Y = M.X.map((p) => [Math.cos(t) * p[0] + Math.sin(t) * p[1], Math.sin(t) * p[0] - Math.cos(t) * p[1]]), Z = fitTo12(M.X, Y); check('回して裏返した地図も、重ね合わせられる', Z.every((p, i) => near(p[0], Y[i][0], 1e-6) && near(p[1], Y[i][1], 1e-6))); let a = far12(ppmi12(counts12(texts12(0, 400, 4)))), b = far12(ppmi12(counts12(texts12(1, 400, 4)))), iy = WORDS12.indexOf('やわらかい'), im = WORDS12.indexOf('毛布'), iu = WORDS12.indexOf('雨'); check('集まりを変えると「やわらかい」は、毛布の近くから、雨の近くへ動く', a[iy * NW12 + im] < a[iy * NW12 + iu] - 0.2 && b[iy * NW12 + iu] < b[iy * NW12 + im] - 0.2);
  check('同じ種なら、同じ文の集まり', intHash(texts12(0, 50, 5)) === intHash(texts12(0, 50, 5)) && intHash(texts12(0, 50, 5)) !== intHash(texts12(0, 50, 6)) && texts12(0, 50, 5).every((s) => s.length >= 3)); reportSelfTest();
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
