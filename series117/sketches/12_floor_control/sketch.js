// ============================================
// 12 だれの番？ ─ 5 人の話し合い。話したくなる回数、1 回の長さ、口をひらく速さは、人によってちがう（この教材で決めた模型）。
// 早い者勝ちだと、速い人ばかりが話しやすい。順番に回す、手をあげた順、話した時間が少ない人から、と決め方を変えてくらべる。
// 話した時間の片寄りは、ジニ係数ではかる。全員同じなら 0、1 人だけが話すと (n − 1) ÷ n。5 人なら 0.8。
// 1〜4 決め方　↑↓ 1 回の長さの上限　← → 時間の速さ　SPACE 自分が手をあげる・話し終える　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const WAY12 = ['早い者勝ち', '順番に回す', '手をあげた順', '少ない人から'], NAME12 = ['はな', 'そら', 'うみ', 'もり', 'つき'], COL12 = [CORAL, SORA, MORI, HIMA, KURI];
const FOLK12 = { rate: [0.10, 0.07, 0.05, 0.035, 0.02], long: [22, 17, 13, 10, 8], fast: [6, 3, 2, 1, 0.6] };   // ★ 話したくなる割合（1 秒あたり）、1 回の長さの平均（秒）、口をひらく速さ
const SAME12 = { rate: Array(5).fill(0.05), long: Array(5).fill(14), fast: Array(5).fill(1) }, DT12 = 0.1, CAP12 = [0, 30, 15, 8];   // 5 人が同じ場合、刻み（秒）、上限（0 = なし）
let way12 = 0, cap12 = 0, speed12 = 12, sim12 = null, acc12 = 0, clock12 = 0, bar12 = null, barKey12 = '', mine12 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { way12 = 0; cap12 = 0; speed12 = 12; clock12 = 0; mine12 = false; renew12(); }
function renew12() { sim12 = make12(way12, CAP12[cap12], FOLK12, 1200); acc12 = 0; }

// ---- 合成の話し合い（刻み 0.1 秒）
function make12(way, cap, who, seed) { return { way, cap, who, rs: seed, t: 0, on: -1, left: 0, gap: 0, turn: 0, want: Array(5).fill(-1), talk: Array(5).fill(0), times: Array(5).fill(0), waits: [], quiet: 0, log: [] }; }
function choose12(s) {                   // 次の人。だれも話したくなければ −1
  let c = rangeN(5).filter((i) => s.want[i] >= 0); if (s.way === 1) { let i = s.turn; s.turn = (s.turn + 1) % 5; return s.want[i] >= 0 ? i : -2; } if (!c.length) return -1;
  if (s.way === 0) { let u = rnd() * sumOf(c.map((i) => s.who.fast[i])); for (let i of c) { u -= s.who.fast[i]; if (u < 0) return i; } return c[c.length - 1]; } return c.reduce((a, b) => (s.way === 2 ? s.want[b] < s.want[a] : s.talk[b] < s.talk[a]) ? b : a);
}
function tick12(s) {
  rngPush(s.rs); s.t += DT12; for (let i = 0; i < 5; i++) if (rnd() < s.who.rate[i] * DT12 && s.want[i] < 0 && s.on !== i) s.want[i] = s.t;
  if (s.on >= 0) { s.talk[s.on] += DT12; s.log[s.log.length - 1][2] = s.t; s.left -= DT12; if (s.left <= 1e-9) { s.on = -1; s.gap = 0.6; } }
  else { s.quiet += DT12; s.gap -= DT12; if (s.gap <= 1e-9) { let i = choose12(s); if (i === -2) s.gap = 1; else if (i >= 0) { s.on = i; s.waits.push([i, s.t - s.want[i]]); s.want[i] = -1; s.times[i]++; let len = s.who.long[i] * (0.4 + 1.2 * rnd()); s.left = s.cap ? Math.min(s.cap, len) : len; s.log.push([i, s.t, s.t]); if (s.log.length > 60) s.log.shift(); } } }
  s.rs = rngState; rngPop();
}
function gini12(v) { let n = v.length, m = sumOf(v), d = 0; if (m <= 0) return 0; for (let a of v) for (let b of v) d += Math.abs(a - b); return d / (2 * n * m); }   // 全部の 2 人組の差の平均 ÷ (2 × 平均)
function lorenz12(v) { let a = v.slice().sort((p, q) => p - q), t = sumOf(a) || 1, o = [0], c = 0; for (let x of a) o.push((c += x) / t); return o; }   // 話した時間の少ない人から足していった割合
function batch12(way, cap, who, seeds, mins) { let g = 0, q = 0, w = 0, sh = Array(5).fill(0); for (let k = 0; k < seeds; k++) { let s = make12(way, cap, who, 31 + k * 17); for (let i = 0; i < (mins * 60) / DT12; i++) tick12(s); g += gini12(s.talk) / seeds; q += s.quiet / s.t / seeds; w += meanOf(s.waits.map((v) => v[1])) / seeds; let t = sumOf(s.talk); s.talk.forEach((v, i) => (sh[i] += v / t / seeds)); } return { g, q, w, sh }; }

function draw() {
  if (autoOn) { clock12 += frameSec(); let k = Math.floor(clock12 / 8) % 4; if (k !== way12) { way12 = k; renew12(); } }
  acc12 += frameSec() * speed12; let n = 0; while (acc12 >= DT12 && n++ < 400) { acc12 -= DT12; tick12(sim12); } let kk = CAP12[cap12]; if (kk !== barKey12) { barKey12 = kk; bar12 = rangeN(4).map((k) => batch12(k, kk, FOLK12, 2, 15)); }
  boardBg(); hudTitle('だれの番？', '1〜4 決め方　↑↓ 1 回の長さの上限　← → 時間の速さ　SPACE 自分（はな）が手をあげる・話し終える　A 自動　R はじめから　S 画像を保存'); drawChips(WAY12, way12, 30, 84); let y = 126, w = width * 0.56, h = height - 172; drawTable12(30, y, w, h); drawFair12(w + 50, y, width - w - 80, h);
  say('5 人は合成。同じ長さで話すことが、いつもよいとはかぎらない。何のための集まりかで決める', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawTable12(x, y, w, h) {       // 部屋と、丸い机
  let s = sim12, h1 = h * 0.72, cx = x + w / 2, cy = y + h1 * 0.62; sheet(x, y, w, h, '話し合い　' + Math.floor(s.t / 60) + ' 分 ' + Math.floor(s.t % 60) + ' 秒（' + speed12 + ' 倍の速さ）', MORI);
  clipBox(x + 12, y + 40, w - 24, h1 - 40, 6, () => {
    noStroke(); fill(238, 228, 208); rect(x, y, w, h1); fill(222, 206, 178); rect(x, y + h1 * 0.5, w, h1); fill(214, 226, 232); rect(cx - 120, y + 60, 240, 84, 5); fill(...KAMI); rect(cx - 3, y + 60, 6, 84); rect(cx - 120, y + 100, 240, 5); let P = rangeN(5).map((i) => { let a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [cx + w * 0.34 * Math.cos(a), cy + h1 * 0.2 * Math.sin(a) + 34]; }), S = h1 * 0.36;
    let who = (i) => { let [px, py] = P[i], talk = s.on === i, want = s.want[i] >= 0; folk(px, py + 12, S, COL12[i], i, 0); if (want && !talk) { stroke(236, 208, 178); strokeWeight(S * 0.07); line(px + S * 0.16, py - S * 0.5, px + S * 0.27, py - S * 0.95); noStroke(); fill(236, 208, 178); ellipse(px + S * 0.27, py - S * 0.98, S * 0.12, S * 0.12); } if (talk) { let bx = px + (i === 1 || i === 2 ? -104 : 18), by = py - S - 26; balloon(bx, by, 88, 36, KAMI, px, py - S * 0.86); for (let k = 0; k < 5; k++) { let a = 5 + 10 * Math.abs(Math.sin(frameCount * 0.13 + k * 1.2)); fill(...COL12[i]); rect(bx + 17 + k * 12, by + 18 - a / 2, 6, a, 3); } } };
    [0, 1, 4].forEach(who); noStroke(); fill(60, 46, 30, 50); ellipse(cx, cy + 42, w * 0.5, h1 * 0.27); fill(...mixCol(KURI, KAMI, 0.2)); ellipse(cx, cy + 32, w * 0.5, h1 * 0.26); fill(...mixCol(KURI, KAMI, 0.36)); ellipse(cx, cy + 28, w * 0.46, h1 * 0.23); if (s.way === 1) { let a = -Math.PI / 2 + (((s.on >= 0 ? s.on : s.turn) + 0) * 2 * Math.PI) / 5; markShape(3, cx + w * 0.17 * Math.cos(a), cy + 28 + h1 * 0.08 * Math.sin(a), 13, HIMA, INK); } [2, 3].forEach(who); P.forEach(([px, py], i) => { fill(...KAMI); rect(px - 32, py + 16, 64, 22, 5); say(NAME12[i], px, py + 32, INK, 14, CENTER, s.on === i); });
  });
  let ty = y + h1 + 34, tw = w - 90, T0 = Math.max(0, s.t - 240); say('だれが話したか（この 4 分）', x + 18, ty - 10, INK, 14, LEFT, true); rangeN(5).forEach((i) => { let yy = ty + 4 + i * ((h - h1 - 62) / 5), hh = (h - h1 - 62) / 5 - 3; say(NAME12[i], x + 18, yy + hh - 1, DIMC, 12); noStroke(); fill(240, 234, 222); rect(x + 62, yy, tw, hh, 2); for (let [who, a, b] of s.log) if (who === i && b > T0) { let u = Math.max(0, (a - T0) / 240), v = (b - T0) / 240; patBox([0, 1, 3, 4, 2][i], x + 62 + u * tw, yy, Math.max(1.5, (v - u) * tw), hh, COL12[i]); } });
}
function drawFair12(x, y, w, h) {
  let s = sim12, h1 = h * 0.47, h2 = h - h1 - 16, t = sumOf(s.talk) || 1; sheet(x, y, w, h1, '話した時間の割合', CORAL); s.talk.forEach((v, i) => { let yy = y + 44 + i * 27; markShape(i, x + 26, yy + 9, 7, COL12[i]); say(NAME12[i], x + 40, yy + 14, INK, 13); patBox([0, 1, 3, 4, 2][i], x + 80, yy, Math.max(2, ((w * 0.52 - 96) * v) / t / 0.7), 18, COL12[i]); say(fmtN((100 * v) / t, 0) + ' %', x + 88 + ((w * 0.52 - 96) * v) / t / 0.7, yy + 14, INK, 13); });
  let g = { x: x + w * 0.66, y: y + 50, w: w * 0.3, h: Math.min(w * 0.3, h1 * 0.42), x0: 0, x1: 1, y0: 0, y1: 1 }, L = lorenz12(s.talk), xs = rangeN(6).map((i) => i / 5); noStroke(); fill(250, 246, 237); rect(g.x, g.y, g.w, g.h, 4); fill(...CORAL, 90); beginShape(); xs.forEach((u, i) => vertex(gX(g, u), gY(g, L[i]))); endShape(CLOSE); stroke(...INK); strokeWeight(1.5); line(gX(g, 0), gY(g, 0), gX(g, 1), gY(g, 1)); drawCurve(g, L, AKA, 3, xs); say('人（少ない順）→', g.x + g.w, g.y + g.h + 18, DIMC, 12, RIGHT); say('たまった割合', g.x, g.y - 7, DIMC, 12);
  say('ジニ係数', x + 18, y + h1 - 78, DIMC, 14); say(fmtN(gini12(s.talk)), x + 18, y + h1 - 40, AKA, 34, LEFT, true); sayBox('0 = 全員同じ。0.8 = 1 人だけ。右の図の、まっすぐな線とのすきまの広さで決まる。', x + 112, y + h1 - 72, w - 130, DIMC, 13);
  let yy = y + h1 + 16; sheet(x, yy, w, h2, '決め方をくらべる（15 分 × 2 回の平均。上限 ' + (CAP12[cap12] ? CAP12[cap12] + ' 秒' : 'なし') + '）', HIMA); let cw = (w - 130) / 3; ['片寄り（ジニ）', 'だれも話さない', '話すまで待つ'].forEach((q, i) => say(q, x + 122 + (i + 0.5) * cw, yy + 52, DIMC, 12, CENTER)); bar12.forEach((b, k) => { let y0 = yy + 64 + k * 42; if (k === way12) { noStroke(); fill(...HIMA, 110); rect(x + 10, y0, w - 20, 38, 5); } say(WAY12[k], x + 18, y0 + 24, INK, 13, LEFT, k === way12); [[b.g / 0.5, fmtN(b.g)], [b.q / 0.4, fmtN(b.q * 100, 0) + ' %'], [b.w / 90, fmtN(b.w, 0) + ' 秒']].forEach(([v, q], i) => { let bx = x + 126 + i * cw; patBox([1, 2, 3][i], bx, y0 + 21, Math.max(2, (cw - 14) * clampv(v, 0, 1)), 10, [CORAL, KURI, SORA][i]); say(q, bx, y0 + 16, INK, 13); }); });
  sayBox(['速い人が、先に口をひらく。待つ人は、いつまでも待つ。', '全員に回る。話したくない番でも、声をかけるあいだの間がある。', '早く手をあげた人から。たくさん手をあげる人は、たくさん話す。', '話した時間が少ない人を先に。その代わり、よく話す人は長く待つ。'][way12], x + 18, yy + 254, w - 34, INK, 14);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way12 = c; autoOn = false; renew12(); } return false; }
function keyPressed() {
  if (commonKey('floor-control', restart12)) return false; if (key >= '1' && key <= '4') { way12 = +key - 1; renew12(); } else if (key === UP_ARROW) { cap12 = Math.min(3, cap12 + 1); renew12(); } else if (key === DOWN_ARROW) { cap12 = Math.max(0, cap12 - 1); renew12(); } else if (key === RIGHT_ARROW) speed12 = Math.min(48, speed12 * 2); else if (key === LEFT_ARROW) speed12 = Math.max(3, speed12 / 2); else if (key === ' ') { if (sim12.on === 0) sim12.left = 0; else if (sim12.want[0] < 0) sim12.want[0] = sim12.t; else sim12.want[0] = -1; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 上限を 8 秒にすると、早い者勝ちの片寄りはどう変わる？
// 2. 「少ない人から」で、いちばん困るのはだれ？
// 3. 片寄りが 0 に近い話し合いは、よい話し合い？ 手をあげない人の声は、どう拾う？
// 4. ★ FOLK12 の fast を全部 1 にすると、早い者勝ちは、手をあげた順と同じになる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; check('全員同じならジニ係数は 0、1 人だけなら (n − 1) ÷ n', near(gini12([3, 3, 3, 3, 3]), 0, 1e-12) && [2, 3, 5, 9].every((n) => near(gini12(rangeN(n).map((i) => (i ? 0 : 7))), (n - 1) / n, 1e-12))); seedRng(12); let ok = true; for (let k = 0; k < 40; k++) { let v = rangeN(5).map(() => rnd() * 10), g = gini12(v), L = lorenz12(v), a = 0; for (let i = 0; i < 5; i++) a += (L[i] + L[i + 1]) / 10; if (!near(g, 1 - 2 * a, 1e-9) || !near(gini12(v.map((q) => q * 3)), g, 1e-9) || !near(gini12(v.slice().reverse()), g, 1e-9)) ok = false; } check('ジニ係数 = 1 − 2 × (曲線の下の広さ)。人を入れかえても、全部を 3 倍しても同じ', ok);
  let B = rangeN(4).map((k) => batch12(k, 0, FOLK12, 4, 20)), S = rangeN(4).map((k) => batch12(k, 0, SAME12, 4, 20)); check('早い者勝ちが、いちばん片寄る。「少ない人から」が、いちばん片寄らない', [1, 2, 3].every((k) => B[0].g > B[k].g) && [0, 1, 2].every((k) => B[3].g < B[k].g)); check('5 人が同じなら、どの決め方でも片寄りは小さい', S.every((b) => b.g < 0.15) && S[0].g < B[0].g / 2); check('順番に回すと、だれも話さない時間が、ほかの決め方より長い', [0, 2, 3].every((k) => B[1].q > B[k].q));
  let s = make12(0, 15, FOLK12, 5), one = true; for (let i = 0; i < 9000; i++) { let a = sumOf(s.talk); tick12(s); if (sumOf(s.talk) - a > DT12 + 1e-9) one = false; } check('同時に話すのは 1 人だけ。話した時間 + 静かな時間 = 全体', one && near(sumOf(s.talk) + s.quiet, s.t, 1e-6)); check('1 回の長さは、上限をこえない', s.log.every(([, a, b]) => b - a <= 15 + 2 * DT12) && s.log.some(([, a, b]) => b - a > 14)); let c = batch12(0, 8, FOLK12, 4, 20); check('上限を 8 秒にすると、早い者勝ちの片寄りは小さくなる', c.g < B[0].g); reportSelfTest();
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
let boardTile = null;
function boardBg() {                     // 掲示板の地：うすい丸・三角・四角の模様
  background(...BOARD); let c = drawingContext;
  if (!boardTile) { let t = document.createElement('canvas'); t.width = 120; t.height = 80; let g = t.getContext('2d'); g.fillStyle = 'rgba(120,100,76,0.10)'; g.beginPath(); g.arc(20, 20, 5, 0, 7); g.fill(); g.fillRect(56, 56, 9, 9); g.beginPath(); g.moveTo(100, 14); g.lineTo(106, 25); g.lineTo(94, 25); g.fill(); g.beginPath(); g.moveTo(20, 54); g.lineTo(26, 60); g.lineTo(20, 66); g.lineTo(14, 60); g.fill(); boardTile = t; }
  c.save(); c.fillStyle = c.createPattern(boardTile, 'repeat'); c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...CORAL); rect(0, 18, 12, 28); textWrap(CHAR); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 30, 41); textStyle(NORMAL);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl, pin) {   // 1 枚の張り紙（ttl = 見出し、pin = 画びょうの色）
  noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6); fill(...KAMI); rect(x, y, w, h, 6);
  fill(60, 46, 30, 60); ellipse(x + w - 16, y + 17, 12, 12); fill(...(pin || CORAL)); ellipse(x + w - 18, y + 14, 12, 12); fill(255, 255, 255, 150); ellipse(x + w - 20, y + 12, 4, 4);
  if (ttl) say(ttl, x + 16, y + 26, INK, 15, LEFT, true);
}
function say(s, x, y, col, sz, al, bold) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); if (bold) textStyle(BOLD); text(s, x, y); textAlign(LEFT, BASELINE); if (bold) textStyle(NORMAL); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...MORI); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MORI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CORAL : MORI)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 形と模様（色だけに頼らないしるし）
function markShape(k, x, y, r, col, edge) {   // k = 0 丸　1 四角　2 三角　3 ひし形　4 星　5 十字
  if (edge) { stroke(...edge); strokeWeight(Math.max(1, r * 0.16)); } else noStroke(); fill(...col); k = k % 6;
  if (k === 0) ellipse(x, y, 2 * r, 2 * r); else if (k === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.15);
  else { let p = k === 2 ? [[0, -1.1], [1.06, 0.8], [-1.06, 0.8]] : k === 3 ? [[0, -1.2], [1.05, 0], [0, 1.2], [-1.05, 0]] : k === 4 ? rangeN(10).map((i) => { let q = i % 2 ? 0.52 : 1.2, a = (i * Math.PI) / 5; return [q * Math.sin(a), -q * Math.cos(a)]; }) : [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]]; beginShape(); for (let q of p) vertex(x + q[0] * r, y + q[1] * r); endShape(CLOSE); }
  noStroke();
}
function patBox(k, x, y, w, h, col, ground) {   // 模様つきの四角。k = 0 無地　1 ななめ線　2 点　3 横線　4 格子　5 逆のななめ線
  if (w <= 0 || h <= 0) return; let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(ground || mixCol(col, KAMI, 0.62)); c.fillRect(x, y, w, h); c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 3; k = k % 6; if (k === 0) c.fillRect(x, y, w, h);
  c.beginPath(); if (k === 1 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } if (k === 5 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } if (k === 3) for (let j = 4; j < h; j += 8) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke();
  if (k === 2) for (let j = 5, r = 0; j < h + 4; j += 8, r++) for (let i = r % 2 ? 9 : 4; i < w + 4; i += 10) { c.beginPath(); c.arc(x + i, y + j, 2.4, 0, 7); c.fill(); } c.restore();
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(250, 246, 237); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：人・ふきだし・矢印のしるし
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function folk(x, y, s, col, k, look) {   // 合成の人（顔はかかない）。(x, y) = 足もと、s = 背の高さ、k = 胸のしるしの形、look = 向き（−1〜1）
  noStroke(); fill(60, 46, 30, 40); ellipse(x, y, s * 0.42, s * 0.09); fill(...mixCol(col, INK, 0.45)); rect(x - s * 0.11, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03); rect(x + s * 0.025, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03);
  fill(...col); rect(x - s * 0.17, y - s * 0.68, s * 0.34, s * 0.44, s * 0.1); fill(236, 208, 178); ellipse(x + (look || 0) * s * 0.02, y - s * 0.82, s * 0.27, s * 0.29); fill(...mixCol(KURI, INK, 0.5)); arc(x + (look || 0) * s * 0.02, y - s * 0.85, s * 0.3, s * 0.28, Math.PI, 2 * Math.PI); if (k !== undefined && k !== null) markShape(k, x, y - s * 0.48, s * 0.075, KAMI);
}
function balloon(x, y, w, h, col, tx, ty) { noStroke(); fill(...col); triangle(x + w * 0.36, y + h - 2, x + w * 0.5, y + h - 2, tx, ty); rect(x, y, w, h, 12); }   // ふきだし。(tx, ty) = しっぽの先
function handMark(x, y, s, col) {        // 矢印のしるし
  push(); translate(x, y); fill(...col); stroke(...KAMI); strokeWeight(1.5); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function arrowTo(x1, y1, x2, y2, col, sw) { let d = Math.hypot(x2 - x1, y2 - y1) || 1, u = (x2 - x1) / d, v = (y2 - y1) / d, s = 5 + (sw || 2) * 2; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - u * s, y2 - v * s); noStroke(); fill(...col); triangle(x2, y2, x2 - u * s - v * s * 0.6, y2 - v * s + u * s * 0.6, x2 - u * s + v * s * 0.6, y2 - v * s - u * s * 0.6); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
