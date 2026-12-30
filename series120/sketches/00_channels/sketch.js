// ============================================
// 00 伝える道いろいろ ─ 目・首・手・光・音・ことば。ロボットが 8 つの用件を 6 つの道で同時に伝える。1 つ切ると、何が伝わりにくくなる？
// どの道も、用件ごとに決まった合図を出し、ときどき見まちがえ・聞きまちがえられる（割合は、この教材で決めた模型）。聞き手は合成で、確率でいちばんありそうな用件を選ぶ。
// 伝わった量 = 相互情報量（ビット）。8 つの用件が全部わかれば log2(8) = 3 ビット。合図の組み合わせ 2592 通りを全部足して、正確に計算する。
// 1〜6 道を切る・つなぐ（表をクリックでも）　← → さわがしさ　↑↓ 暗さ　M 次の用件　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const WANT00 = ['こんにちは', 'こっちへ', 'あれを見て', '待って', 'どうぞ', 'はい', 'いいえ', 'おしまい'];   // 用件
const ROAD00 = [                         // ★ 道ごとの合図。code[用件] = 合図の番号、err = 静かで明るいときのまちがいの割合、ear = 耳で受けとる道か
  { name: '目', sign: ['相手を見る', '物を見る', 'そらす'], code: [0, 0, 1, 0, 1, 0, 2, 2], err: 0.2 },
  { name: '首', sign: ['まっすぐ', 'うなずく', '横にふる'], code: [1, 0, 0, 0, 0, 1, 2, 1], err: 0.12 },
  { name: '手', sign: ['下げたまま', '手をふる', '指す', '手のひら'], code: [1, 1, 2, 3, 3, 0, 0, 1], err: 0.1 },
  { name: '光', sign: ['白', 'ミント', 'ばら色'], code: [0, 1, 0, 2, 1, 1, 2, 0], err: 0.08 },
  { name: '音', sign: ['なし', '上がる音', '下がる音'], code: [1, 1, 0, 2, 0, 1, 2, 2], err: 0.12, ear: true },
  { name: 'ことば', sign: WANT00, code: [0, 1, 2, 3, 4, 5, 6, 7], err: 0.06, ear: true },
];
let on00, din00, dark00, seed00, want00, heard00, belief00, clock00, tour00, sum00, rowBox00 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { on00 = ROAD00.map(() => true); din00 = 0.3; dark00 = 0; seed00 = 1; tour00 = 0; want00 = 7; seedRng(120); recount00(); say00(); }

// ---- 情報量の計算
function errOf00(r, din, dark) {         // その場のまちがいの割合。さわがしさ・暗さが 1 なら、合図はでたらめと同じになる
  let worst = (r.sign.length - 1) / r.sign.length; return worst - (worst - r.err) * (1 - (r.ear ? din : dark));
}
function chance00(r, e, want, sign) { return r.code[want] === sign ? 1 - e : e / (r.sign.length - 1); }   // P(受けとる合図 | 用件)
function measure00(on, din, dark) {      // つながっている道だけで、伝わるビット数と、用件ごとに当たる割合を、全部の合図の組について足す
  let use = ROAD00.filter((r, i) => on[i]), errs = use.map((r) => errOf00(r, din, dark)), K = WANT00.length, left = 0, hit = new Array(K).fill(0), all = 0;
  let walk = (i, joint) => {             // joint[w] = P(用件 w と、ここまでの合図)
    if (i === use.length) { let t = sumOf(joint); all += t; for (let v of joint) if (v > 0) left -= v * Math.log2(v / t); let b = argMax(joint); hit[b] += joint[b] * K; return; }
    for (let s = 0; s < use[i].sign.length; s++) walk(i + 1, joint.map((v, w) => v * chance00(use[i], errs[i], w, s)));
  };
  walk(0, new Array(K).fill(1 / K)); return { bits: Math.log2(K) - left, hit, all };
}
function capacity00(n, e) { return Math.log2(n) + (e > 0 ? e * Math.log2(e / (n - 1)) : 0) + (e < 1 ? (1 - e) * Math.log2(1 - e) : 0); }   // まちがいが均等に散る道の、通せる量の上限
function recount00() {
  sum00 = { all: measure00(on00, din00, dark00), solo: ROAD00.map((_, i) => measure00(ROAD00.map((_, j) => i === j), din00, dark00).bits), drop: [] };
  sum00.drop = ROAD00.map((_, i) => (on00[i] ? sum00.all.bits - measure00(on00.map((v, j) => v && i !== j), din00, dark00).bits : 0));
}
function say00() {                       // 用件を 1 つ伝える：道ごとに合図を引き、聞き手がベイズの式で見当をつける
  want00 = (want00 + 1) % WANT00.length; clock00 = 0; belief00 = WANT00.map(() => 1 / WANT00.length);
  heard00 = ROAD00.map((r, i) => {
    let e = errOf00(r, din00, dark00), u = rnd(), k = rndInt(r.sign.length - 1), s = u < e ? (k >= r.code[want00] ? k + 1 : k) : r.code[want00]; if (!on00[i]) return -1;
    belief00 = belief00.map((v, w) => v * chance00(r, e, w, s)); return s;
  });
  let t = sumOf(belief00); belief00 = belief00.map((v) => v / t);
}

function draw() {
  clock00 += frameSec();
  if (clock00 > 3.4) { if (autoOn) { tour00++; let k = Math.floor(tour00 / 2) % 7; on00 = ROAD00.map((_, i) => i !== 6 - k); recount00(); } say00(); }
  printBg(); hudTitle('伝える道いろいろ', '1〜6 道を切る・つなぐ（表をクリックでも）　← → さわがしさ　↑↓ 暗さ　M 次の用件　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(420, width * 0.5), H = height - 124; stage00(30, 84, W, H); board00(W + 46, 84, width - W - 76, H); autoBadge(); drawSelfTest();
}
function stage00(x, y, w, h) {           // 舞台：左にロボット、右に合成の聞き手
  theater(x, y, w, h); let s = Math.min(h * 0.56, w * 0.5), fy = y + h * 0.9, rx = x + w * 0.29, px = x + w * 0.73, t = clock00, go = smooth01(t / 0.4) * (1 - smooth01((t - 2.6) / 0.6)), sg = ROAD00.map((r, i) => (on00[i] ? r.code[want00] : -1));
  let look = sg[0] === 0 ? [0.9, 0] : sg[0] === 1 ? [-0.7, 0.9] : sg[0] === 2 ? [-0.6, -0.9] : [0, 0.2], nod = sg[1] === 1 ? Math.max(0, Math.sin(t * 6)) * go : 0, turn = sg[1] === 2 ? Math.sin(t * 7) * go : 0.35 * go;
  let arm = sg[2] === 1 ? [-0.25, -1.25 + 0.4 * Math.sin(t * 8)] : sg[2] === 2 ? [2.75, 2.6] : sg[2] === 3 ? [0.5, -0.5] : null, ease = (a, b) => [b[0] + (a[0] - b[0]) * go, b[1] + (a[1] - b[1]) * go], o = { bot: true, look: [look[0] * go, look[1] * go], nod, turn };
  if (arm && sg[2] === 2) { o.armL = ease(arm, [2.2, 1.75]); if (go > 0.5) o.finger = 'L'; } else if (arm) o.armR = ease(arm, [0.94, 1.39]);
  if (sg[3] >= 0) { o.lamp = 0.25 + 0.75 * go; o.lampCol = [[255, 255, 240], [90, 226, 180], [255, 110, 120]][sg[3]]; } if (sg[5] >= 0) o.talk = go * (0.5 + 0.5 * Math.sin(t * 17));
  noStroke(); fill(90, 56, 60); rect(x + w * 0.07, fy - s * 0.2, s * 0.24, s * 0.2, 4); toy(3, x + w * 0.07 + s * 0.12, fy - s * 0.27, s * 0.055, SPOT); puppet(rx, fy, s, o);
  let guess = argMax(belief00), sure = belief00[guess]; puppet(px, fy, s, { look: [-0.8, 0], turn: -0.4, nod: t > 1.6 && sure > 0.6 ? Math.max(0, Math.sin(t * 6)) * go : 0 });
  if (sg[4] > 0 && go > 0.05) { let up = sg[4] === 1; noFill(); stroke(...SPOT, 255 * go); strokeWeight(4); beginShape(); for (let i = 0; i <= 14; i++) vertex(rx + s * 0.27 + i * s * 0.013, fy - s * 0.92 + (up ? -1 : 1) * s * 0.1 * smooth01(i / 14)); endShape(); say('♪', rx + s * 0.47, fy - s * (up ? 1.0 : 0.8), SPOT, 24); }
  if (sg[5] >= 0) { bubble(rx - s * 0.36, y + 48, s * 0.78, 48, [255, 252, 243], -1); say(WANT00[want00], rx + s * 0.03, y + 79, INK, 19, CENTER); }
  if (t > 1) { let bw = Math.max(150, s * 0.66); bubble(px - bw / 2, y + 48, bw, 48, guess === want00 ? [206, 238, 224] : [250, 214, 206], 1); say(WANT00[guess] + '？ ' + Math.round(sure * 100) + ' %', px, y + 79, INK, 18, CENTER); }
  if (dark00 > 0) { noStroke(); clipBox(x, y, w, h, 12, () => { fill(20, 8, 26, 150 * dark00); rect(x, y, w, h); }); } if (din00 > 0) for (let i = 0; i < 26 * din00; i++) { let a = i * 2.4, r = (0.3 + 0.7 * ((i * 0.618) % 1)) * w * 0.34; stroke(255, 236, 200, 90); strokeWeight(2); let q = x + w * 0.51 + r * Math.cos(a), z = y + h * 0.42 + r * 0.5 * Math.sin(a) + 4 * Math.sin(t * 5 + i); line(q - 5, z + 4, q, z - 4); line(q, z - 4, q + 5, z + 4); }
  say('ロボット', rx, y + h - 12, KAMI, 14, CENTER); say('合成の聞き手', px, y + h - 12, KAMI, 14, CENTER);
}
function board00(x, y, w, h) {
  sheet(x, y, w, h, '伝わった量 ' + fmtN(sum00.all.bits) + ' ビット　/　上限 3 ビット'); hbar(x + 16, y + 38, w - 32, 14, sum00.all.bits / 3, MINTD); say('さわがしさ ' + fmtN(din00, 1) + '　暗さ ' + fmtN(dark00, 1), x + w - 16, y + 25, DIMC, 14, RIGHT);
  let rh = Math.min(38, (h - 330) / 6), X = x + 16, c1 = x + w * 0.42, c2 = x + w * 0.72, bw = w * 0.2, y0 = y + 92; say('道と、いま受けとった合図', X, y0 - 10, DIMC, 13); say('それだけのとき', c1, y0 - 10, SPOTD, 13); say('切ると減る量', c2, y0 - 10, ROSED, 13); rowBox00 = [];
  ROAD00.forEach((r, i) => {
    let Y = y0 + i * rh; noStroke(); fill(...(on00[i] ? [255, 253, 246] : [236, 224, 220])); rect(X - 6, Y, w - 20, rh - 4, 6); rowBox00.push([X - 6, Y, w - 20, rh - 4]);
    say(i + 1 + ' ' + r.name, X, Y + rh * 0.62, on00[i] ? INK : [150, 130, 140], 15); sayFit(on00[i] ? (clock00 > 0.8 ? r.sign[heard00[i]] : '…') : '切ってある', X + 74, Y + rh * 0.62, c1 - X - 82, on00[i] && heard00[i] !== r.code[want00] && clock00 > 0.8 ? ROSED : DIMC, 14);
    hbar(c1, Y + rh * 0.42, bw, 8, sum00.solo[i] / 3, SPOT); say(fmtN(sum00.solo[i]), c1 + bw + 5, Y + rh * 0.62, INK, 13); hbar(c2, Y + rh * 0.42, bw * 0.75, 8, sum00.drop[i] / 1.5, ROSE); say(on00[i] ? fmtN(sum00.drop[i]) : '—', c2 + bw * 0.75 + 5, Y + rh * 0.62, INK, 13);
  });
  let gy = y0 + 6 * rh + 34, gh = y + h - 92 - gy, gw = (w - 32) / 8; say('用件ごとの、正しく伝わる割合', X, gy - 12, INK, 15); say('細い線：でたらめに選んだとき', x + w - 16, gy - 12, DIMC, 12, RIGHT);
  WANT00.forEach((n, i) => { let v = sum00.all.hit[i], X2 = X + i * gw; noStroke(); fill(...LINEC); rect(X2 + 4, gy, gw - 10, gh, 5); fill(...(i === want00 ? MINTD : MINT)); rect(X2 + 4, gy + gh * (1 - v), gw - 10, gh * v, 5); say(Math.round(v * 100) + '', X2 + gw / 2 - 1, gy + gh - 8, v > 0.15 ? (i === want00 ? KAMI : INK) : INK, 13, CENTER); sayFit(n, X2 + gw / 2 - 1, gy + gh + 17, gw - 2, INK, 13, CENTER); });
  stroke(...ROSED); strokeWeight(1); line(X, gy + gh * 0.875, X + w - 32, gy + gh * 0.875);
  sayBox('同じことを伝える道どうしは重なっているので、「それだけのとき」を足しても、全体の量にはならない。重なりは、ほかの道がきかないときの支えになる。', X, y + h - 44, w - 32, DIMC, 13);
}
function flip00(i) { on00[i] = !on00[i]; autoOn = false; recount00(); want00 = (want00 + 7) % 8; say00(); }
function mousePressed() { let i = rowBox00.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) flip00(i); return false; }
function keyPressed() {
  if (commonKey('channels', restart00)) return false;
  if (key >= '1' && key <= '6') { flip00(+key - 1); return false; } if (key === 'm' || key === 'M') say00();
  else if (key === RIGHT_ARROW || key === LEFT_ARROW) { din00 = clampv(din00 + (key === RIGHT_ARROW ? 0.1 : -0.1), 0, 1); recount00(); } else if (key === UP_ARROW || key === DOWN_ARROW) { dark00 = clampv(dark00 + (key === UP_ARROW ? 0.1 : -0.1), 0, 1); recount00(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 6 でことばを切ると、どの用件がいちばん伝わらなくなる？　そのとき「切ると減る量」はどう変わる？
// 2. → でさわがしさを 1 にすると、手や光の「切ると減る量」はどうなる？
// 3. ことばなしで、いちばん少ない道の数で 2 ビットをこえる組をさがそう
// 4. ★ code を書きかえて、手だけで 4 つの用件が全部ちがう合図になるようにしてみよう（手のビットは？）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let plus = true, mono = true, one = true, cap = true, on = (b) => ROAD00.map((_, i) => !!((b >> i) & 1)), M = [];
  for (let b = 0; b < 64; b++) { M[b] = measure00(on(b), 0.3, 0.2); if (M[b].bits < -1e-9 || M[b].bits > 3 + 1e-9) plus = false; if (!near(M[b].all, 1, 1e-9)) one = false; }
  for (let b = 0; b < 64; b++) for (let i = 0; i < 6; i++) if ((b >> i) & 1 && M[b & ~(1 << i)].bits > M[b].bits + 1e-9) mono = false;
  ROAD00.forEach((r, i) => { if (M[1 << i].bits > capacity00(r.sign.length, errOf00(r, 0.3, 0.2)) + 1e-9) cap = false; });
  check('合図の確率の合計は 1（64 通りの切り方すべて）', one); check('伝わる量は 0 以上、3 ビット以下', plus); check('道を切って、伝わる量がふえることはない（64 通りすべて）', mono); check('1 つの道の量は、その道の上限（通信路容量）をこえない', cap);
  check('別々の量の合計は、全体の量より多い（道どうしの重なり）', sumOf(ROAD00.map((_, i) => M[1 << i].bits)) > M[63].bits + 1); check('さわがしさ 1 なら音とことばは 0 ビット、全部切れば 0 ビット', near(measure00(on(48), 1, 0).bits, 0, 1e-9) && near(M[0].bits, 0, 1e-9));
  let keep = ROAD00[5].err; ROAD00[5].err = 0; check('まちがいのないことばだけなら、ちょうど 3 ビットで全部伝わる', near(measure00(on(32), 0, 0).bits, 3, 1e-9) && measure00(on(32), 0, 0).hit.every((v) => near(v, 1, 1e-9))); ROAD00[5].err = keep;
  on00 = on(63); din00 = 0.3; dark00 = 0.2; want00 = 7; rngPush(5); let ok = 0, N = 6000; for (let i = 0; i < N; i++) { say00(); if (argMax(belief00) === want00) ok++; } rngPop(); check('くじで 6000 回伝えた当たりは、計算した割合と合う（±2.5 %）', near(ok / N, meanOf(M[63].hit), 0.025)); reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
let bgPrint = null;
function printBg() {                    // うしろの幕：たてのひだ（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); drapes(bgPrint.drawingContext, 0, 0, width, height, VELVD, [54, 26, 56], 46);
  }
  image(bgPrint, 0, 0);
}
function drapes(c, x, y, w, h, dark, lite, fold) {   // 幕のひだ：こい色とうすい色を、なめらかにくり返す
  let g = c.createLinearGradient(x, 0, x + w, 0), n = Math.max(2, Math.round(w / fold)); for (let i = 0; i <= n * 4; i++) g.addColorStop(i / (n * 4), css(mixCol(dark, lite, 0.5 + 0.5 * Math.sin((i * Math.PI) / 2 + 0.6))));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...SPOT); rect(0, 16, 14, 30, 0, 6, 6, 0); textWrap(CHAR); fill(...IVO); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(214, 194, 208); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(20, 6, 24, 110); rect(x + 3, y + 5, w, h, 10); fill(...KAMI); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
// ---- 絵の道具：舞台、人形（人とロボット）、ふきだし、上から見た頭
let theaterG = null;
function theater(x, y, w, h, floorAt) {  // 小さな舞台：うしろの壁、木の床、両わきの幕、上のかざり幕。floorAt = 床の線の高さ（0〜1）
  w = Math.round(w); h = Math.round(h); floorAt = floorAt || 0.74;
  if (!theaterG || theaterG.width !== w || theaterG.height !== h) {
    if (theaterG) theaterG.remove(); theaterG = createGraphics(w, h); let c = theaterG.drawingContext, f = h * floorAt;
    c.beginPath(); c.roundRect(0, 0, w, h, 12); c.clip(); let g = c.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, 'rgb(142,92,132)'); g.addColorStop(1, 'rgb(76,40,78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, f, 0, h); g.addColorStop(0, 'rgb(138,92,70)'); g.addColorStop(1, 'rgb(182,128,90)'); c.fillStyle = g; c.fillRect(0, f, w, h - f);
    c.strokeStyle = 'rgba(80,40,40,0.35)'; c.lineWidth = 1.5; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(w / 2 + (i * w) / 22, f); c.lineTo(w / 2 + (i * w) / 11, h); c.stroke(); }
    g = c.createRadialGradient(w / 2, f + (h - f) * 0.5, 10, w / 2, f + (h - f) * 0.5, w * 0.42); g.addColorStop(0, 'rgba(255,220,150,0.38)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let cw = Math.min(46, w * 0.07); drapes(c, 0, 0, cw, h, [96, 30, 62], [154, 58, 92], 18); drapes(c, w - cw, 0, cw, h, [96, 30, 62], [154, 58, 92], 18);
    let n = Math.round(w / 74), d = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgb(150,54,88)' : 'rgb(132,44,78)'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d, 0); c.quadraticCurveTo((i + 0.5) * d, 44, i * d, 0); c.fill(); c.strokeStyle = 'rgb(236,190,104)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * d, 1); c.quadraticCurveTo((i + 0.5) * d, 44, (i + 1) * d, 1); c.stroke(); }
  }
  image(theaterG, x, y);
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function glow(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.restore(); }   // やわらかい光
function limb(x, y, a1, a2, len, col, sw) {   // うで：肩 (x, y) から 2 本の棒。角度は画面の向き（0 = 右、π/2 = 下）。手の場所を返す
  let ex = x + len * Math.cos(a1), ey = y + len * Math.sin(a1), hx = ex + len * Math.cos(a2), hy = ey + len * Math.sin(a2); noFill(); stroke(...col); strokeWeight(sw); line(x, y, ex, ey); line(ex, ey, hx, hy); return [hx, hy];
}
function puppet(x, y, s, o) {            // 人形。(x, y) = 足もと、s = 高さ。o = { bot: ロボットか, look: 目 [−1〜1, −1〜1], turn: 首の左右 −1〜1, nod: 首の上下 −1〜1, armL, armR: [上うで, 前うで] の角度, talk: 口 0〜1, lamp: 光 0〜1, finger: 指を出す手 'L'・'R', col: 服の色, noArms: うでを描かない }
  o = o || {}; let bot = !!o.bot, look = o.look || [0, 0], turn = clampv(o.turn || 0, -1, 1), nod = clampv(o.nod || 0, -1, 1), col = o.col || (bot ? MINT : SPOT), skin = bot ? [234, 240, 232] : [250, 226, 178], dk = mixCol(col, INK, 0.45);
  let hw = s * 0.19, hy = y - s * 0.77 + nod * s * 0.02, hx = x + turn * s * 0.025, sy = y - s * 0.52, sw = s * 0.052;
  noStroke(); fill(30, 10, 30, 60); ellipse(x, y, s * 0.52, s * 0.07);
  let aL = o.armL || [2.2, 1.75], aR = o.armR || [0.94, 1.39], hands = [];
  let arm = (i) => { if (o.noArms) { hands[i] = [x, sy]; return; } let a = i ? aR : aL, h = limb(x + (i ? 1 : -1) * s * 0.1, sy, a[0], a[1], s * 0.17, dk, sw); hands[i] = h; noStroke(); fill(...skin); ellipse(h[0], h[1], s * 0.085, s * 0.085); if (o.finger === (i ? 'R' : 'L')) { stroke(...skin); strokeWeight(s * 0.026); line(h[0], h[1], h[0] + s * 0.085 * Math.cos(a[1]), h[1] + s * 0.085 * Math.sin(a[1])); } };
  let front = [aL, aR].map((a) => Math.sin(a[0]) + Math.sin(a[1]) < 0.9); front.forEach((f, i) => { if (!f) arm(i); });   // 上げた手は、体より手前に描く
  noStroke(); fill(...col); beginShape(); vertex(x - s * 0.1, y - s * 0.57); vertex(x + s * 0.1, y - s * 0.57); vertex(x + s * 0.21, y - s * 0.03); for (let i = 0; i <= 10; i++) vertex(x + s * (0.21 - 0.042 * i), y - s * (i % 2 ? 0 : 0.03)); vertex(x - s * 0.21, y - s * 0.03); endShape(CLOSE);
  fill(...mixCol(col, KAMI, 0.75)); for (let i = -2; i <= 2; i++) ellipse(x + i * s * 0.045, y - s * 0.555, s * 0.06, s * 0.06); fill(...dk); ellipse(x, y - s * 0.4, s * 0.026, s * 0.026); ellipse(x, y - s * 0.3, s * 0.026, s * 0.026);
  if (bot) { stroke(...dk); strokeWeight(s * 0.014); line(hx, hy - s * 0.15, hx, hy - s * 0.215); if (o.lamp) glow(hx, hy - s * 0.23, s * 0.16, o.lampCol || SPOT, 0.75 * o.lamp); noStroke(); fill(...mixCol([120, 96, 116], o.lampCol || SPOT, o.lamp || 0)); ellipse(hx, hy - s * 0.23, s * 0.055, s * 0.055); fill(...dk); rect(hx - hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); rect(hx + hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); fill(...skin); rect(hx - hw, hy - s * 0.155, hw * 2, s * 0.31, s * 0.09); }
  else { noStroke(); fill(...mixCol(col, INK, 0.62)); ellipse(hx, hy - s * 0.02, hw * 2.16, s * 0.37); fill(...skin); ellipse(hx + turn * s * 0.012, hy + s * 0.022, hw * 1.9, s * 0.305); }
  let fx = hx + turn * s * 0.075, fy = hy + nod * s * 0.045, eyes = [];
  for (let k of [-1, 1]) { let ex = fx + k * s * 0.075 * (1 - 0.18 * Math.abs(turn)), ey = fy - s * 0.012, er = s * 0.052; noStroke(); fill(255); stroke(...dk); strokeWeight(Math.max(1, s * 0.008)); ellipse(ex, ey, er * 2, er * 2.1); noStroke(); fill(...INK); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5, ey + clampv(look[1], -1, 1) * er * 0.5, er * 1.05, er * 1.05); fill(255); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5 - er * 0.18, ey + clampv(look[1], -1, 1) * er * 0.5 - er * 0.2, er * 0.3, er * 0.3); eyes.push([ex, ey]); }
  let t = clampv(o.talk || 0, 0, 1); noStroke(); if (bot) { for (let k = -2; k <= 2; k++) { fill(...mixCol([190, 196, 190], MINTD, t * (1 - Math.abs(k) * 0.2))); rect(fx + k * s * 0.024 - s * 0.008, fy + s * 0.082 - s * 0.012 - t * s * 0.014 * (2 - Math.abs(k)), s * 0.016, s * 0.024 + t * s * 0.028 * (2 - Math.abs(k)), 2); } }
  else { fill(...ROSED); ellipse(fx, fy + s * 0.092, s * 0.06, s * (0.014 + 0.05 * t)); fill(...ROSE, 90); ellipse(fx - s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); ellipse(fx + s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); }
  front.forEach((f, i) => { if (f) arm(i); });
  return { eye: [(eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]], handL: hands[0], handR: hands[1], head: [hx, hy] };
}
function headTop(x, y, r, headA, eyeA, col) {   // 上から見た頭：鼻の向き = 首、黒目の向き = 目（角度は画面の向き）
  push(); translate(x, y); noStroke(); fill(30, 10, 30, 60); ellipse(2, 4, r * 3.1, r * 2.2); push(); rotate(headA); fill(...mixCol(col, INK, 0.35)); rect(-r * 0.75, -r * 1.5, r * 1.2, r * 3, r * 0.6); fill(...col); ellipse(0, 0, r * 2, r * 2); triangle(r * 0.88, -r * 0.28, r * 0.88, r * 0.28, r * 1.32, 0); pop();
  for (let k of [-1, 1]) { let ex = r * 0.62 * Math.cos(headA) - k * r * 0.45 * Math.sin(headA), ey = r * 0.62 * Math.sin(headA) + k * r * 0.45 * Math.cos(headA); fill(255); ellipse(ex, ey, r * 0.62, r * 0.62); fill(...INK); ellipse(ex + r * 0.15 * Math.cos(eyeA), ey + r * 0.15 * Math.sin(eyeA), r * 0.32, r * 0.32); } pop();
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + w * 0.2, y + h - 2, x + w * 0.36, y + h - 2, x + w * 0.16, y + h + 13); if (side > 0) triangle(x + w * 0.64, y + h - 2, x + w * 0.8, y + h - 2, x + w * 0.84, y + h + 13); }   // ふきだし（side = しっぽ：−1 左下、1 右下）
function toy(kind, x, y, r, col) {       // 小さな物：0 丸　1 四角　2 三角　3 星
  stroke(...mixCol(col, INK, 0.5)); strokeWeight(Math.max(1, r * 0.1)); fill(...col); if (kind === 0) ellipse(x, y, r * 2, r * 2); else if (kind === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.16); else if (kind === 2) triangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); else { beginShape(); for (let i = 0; i < 10; i++) { let q = i % 2 ? r * 0.48 : r * 1.08; vertex(x + q * Math.sin((i * Math.PI) / 5), y - q * Math.cos((i * Math.PI) / 5)); } endShape(CLOSE); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SPOT : [214, 194, 208], 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
