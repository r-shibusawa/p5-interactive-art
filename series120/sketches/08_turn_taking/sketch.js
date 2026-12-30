// ============================================
// 08 話す番 ─ 相手の話が切れた。もう終わり？ それとも、息つぎ？ 沈黙を長く待てばかぶらないが、返事が遅い。早く入ると、話の途中をさえぎってしまう。
// 切れ目の 35 % が終わり、65 % が息つぎ（長さは 0.1 秒 + 平均 0.25 秒の指数分布）。切れ目の前には「終わりそう」な手がかり（声の下がり方、文の形など）が 1 つの数 s で聞こえる。どれもこの教材で決めた模型。
// 沈黙だけ：黙って τ 秒たったら話し始める。予測：s と、いままでの沈黙の長さから「終わり」の確率をベイズの式で出し、θ をこえたら話す。どちらも、動き出すのに 0.2 秒かかる。先に準備できるのは、予測だけ。
// ← → かぶってよい割合　↑↓ 手がかりの強さ　N 別の会話　T 速さ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const END08 = 0.35, REST08 = 0.25, MIN08 = 0.1, REACT08 = 0.2, SOON08 = 0.05;   // ★ 終わりの割合、息つぎの平均（最短をこえた分）と最短、動き出しの秒、準備ができていたときの間
let rate08, cue08, seed08, fast08, set08, now08, clock08, curve08, tally08;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { rate08 = 0.08; cue08 = 2; seed08 = 1; fast08 = false; fresh08(); }
function fresh08() { set08 = tune08(rate08, cue08); curve08 = []; tally08 = [0, 1].map(() => ({ cut: 0, rest: 0, gap: 0, end: 0 })); seedRng(seed08 * 19 + 128); talk08(); }

// ---- 2 つの決め方
function survive08(t) { return t <= MIN08 ? 1 : Math.exp(-(t - MIN08) / REST08); }   // 息つぎが t 秒より長い確率
function chance08(s, t, d) { let odds = (END08 / (1 - END08)) * Math.exp(d * s - (d * d) / 2) / survive08(t); return odds / (1 + odds); }   // 手がかり s、沈黙 t 秒のとき、「終わり」の確率（終わりなら s 〜 N(d, 1)、息つぎなら N(0, 1)）
function trigger08(s, theta, d) {        // 予測が θ をこえる沈黙の秒（0 なら、切れ目の前から準備できる）
  let need = ((END08 / (1 - END08)) * Math.exp(d * s - (d * d) / 2) * (1 - theta)) / theta; return need >= 1 ? 0 : MIN08 - REST08 * Math.log(need);   // P(終わり) ≥ θ ⇔ survive ≤ need
}
function enter08(way, s, set, d) { if (way === 0) return set.tau + REACT08; let t = trigger08(s, set.theta, d); return t <= 0 ? SOON08 : t + REACT08; }   // 切れ目から何秒で話し始めるか
function events08(d, n, seed) { rngPush(seed); let a = []; for (let i = 0; i < n; i++) { let end = rnd() < END08, z = randn(), u = rnd(); a.push({ end, s: (end ? d : 0) + z, len: end ? Infinity : MIN08 - REST08 * Math.log(1 - u) }); } rngPop(); return a; }
function score08(way, set, ev, d) { let cut = 0, rest = 0, gap = 0, end = 0; for (let e of ev) { let t = enter08(way, e.s, set, d); if (e.end) { gap += t; end++; } else { rest++; if (t < e.len) cut++; } } return { cut: cut / rest, gap: gap / end }; }
function tune08(rate, d, ev) {           // 「息つぎでかぶる割合」が同じ rate になるように、τ と θ を 2 分探索で決める
  ev = ev || events08(d, 4000, 808); let tau = Math.max(0, MIN08 - REST08 * Math.log(rate) - REACT08), lo = 0, hi = 1; for (let i = 0; i < 26; i++) { let m = (lo + hi) / 2; if (score08(1, { theta: m }, ev, d).cut > rate) lo = m; else hi = m; } return { tau, theta: hi };
}
function talk08() {                      // 1 つの切れ目を演じる
  let list = [], t = 0; for (let k = 0; k < 6; k++) { let end = rnd() < END08 || k === 5, len = rndRange(0.7, 1.5), z = randn(), rest = MIN08 - REST08 * Math.log(1 - rnd()); list.push({ from: t, to: t + len, end, s: (end ? cue08 : 0) + z, len: end ? Infinity : rest }); t += len + (end ? 0 : rest); if (end) break; }
  now08 = { list, done: [0, 1].map((w) => { let i = 0, cut = -1; for (; i < list.length; i++) { let q = enter08(w, list[i].s, set08, cue08); if (list[i].end) return { at: list[i].to + q, cut: false, gap: q, k: i }; if (q < list[i].len) return { at: list[i].to + q, cut: true, gap: q, k: i }; } return { at: t, cut: false, gap: 0, k: 0 }; }), end: t };
  clock08 = -0.3; now08.done.forEach((d, w) => { let T = tally08[w]; list.forEach((e, i) => { if (i > d.k) return; if (e.end) { T.end++; T.gap += d.gap; } else { T.rest++; if (i === d.k && d.cut) T.cut++; } }); });
}

function draw() {
  clock08 += frameSec() * (fast08 ? 3 : 1); if (clock08 > Math.max(now08.end, now08.done[0].at, now08.done[1].at) + 1.4) talk08(); if (curve08.length < 13) { let r = 0.01 * Math.pow(50, curve08.length / 12), ev = events08(cue08, 3000, 909), s = tune08(r, cue08, ev); curve08.push([r, score08(0, s, ev, cue08).gap, score08(1, s, ev, cue08).gap]); }
  printBg(); hudTitle('話す番', '← → かぶってよい割合　↑↓ 手がかりの強さ　N 別の会話　T 速さ　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.57), H = height - 124, h1 = H * 0.56; stage08(30, 84, W, h1); lanes08(30, 84 + h1 + 14, W, H - h1 - 14); board08(W + 46, 84, width - W - 76, H); autoBadge(); drawSelfTest();
}
function state08(w) { let d = now08.done[w], t = clock08; return t >= d.at ? (d.cut ? 'cut' : 'on') : 'hear'; }
function stage08(x, y, w, h) {
  theater(x, y, w, h); let s = h * 0.66, fy = y + h * 0.92, t = clock08, e = now08.list.find((q) => t >= q.from && t < q.to), X = [x + w * 0.22, x + w * 0.5, x + w * 0.78];
  [0, 1].forEach((k) => { let st = state08(k), d = now08.done[k], m = k ? 1 : -1, px = k ? X[2] : X[0]; let on = st !== 'hear' && t < d.at + 1.2; puppet(px, fy, s, { bot: true, col: k ? MINT : [196, 176, 214], look: [-0.8 * m, 0], turn: -0.4 * m, talk: on ? Math.abs(Math.sin(t * 15)) : 0, lamp: on ? 1 : 0.1, lampCol: st === 'cut' ? ROSE : SPOT, nod: on && st === 'cut' ? 0.5 : 0 }); say(k ? '予測で入る' : '沈黙を待つ', px, y + h - 9, KAMI, 14, CENTER); if (on) { bubble(px - 62, fy - s * 1.28, 124, 36, st === 'cut' ? [250, 214, 206] : [206, 238, 224], k ? 1 : -1); say(st === 'cut' ? 'かぶった' : fmtN(d.gap) + ' 秒で返事', px, fy - s * 1.28 + 24, INK, 15, CENTER); } });
  let cut = [0, 1].some((k) => state08(k) === 'cut'), lk = state08(1) !== 'hear' ? 0.8 : state08(0) !== 'hear' ? -0.8 : 0.3 * Math.sin(t); puppet(X[1], fy, s * 0.96, { look: [lk, cut ? 0 : 0.1], turn: lk * 0.5, talk: e ? Math.abs(Math.sin(t * 13)) : 0, armR: e ? [0.6, -0.4 + 0.25 * Math.sin(t * 4)] : undefined }); say('話す人（合成）', X[1], y + h - 9, KAMI, 14, CENTER);
}
function lanes08(x, y, w, h) {           // 時間の帯：話す人と、2 つのロボット
  sheet(x, y, w, h, 'だれが話しているか'); let X = x + 108, W = w - 128, T = Math.max(5, Math.max(now08.end, now08.done[0].at) + 1.4), U = (t) => X + (W * clampv(t, 0, T)) / T, rh = (h - 128) / 3, y0 = y + 40, c = clock08; noStroke(); for (let i = 0; i < 3; i++) { fill(242, 232, 220); rect(X, y0 + i * (rh + 4), W, rh, 4); }
  ['話す人', '沈黙を待つ', '予測で入る'].forEach((n, i) => say(n, x + 16, y0 + i * (rh + 4) + rh * 0.62, DIMC, 13)); now08.list.forEach((e, i) => { if (c < e.from) return; noStroke(); fill(...SPOT); rect(U(e.from), y0, U(Math.min(c, e.to)) - U(e.from), rh, 4); if (c > e.to) { fill(...(e.end ? ROSE : [196, 160, 120])); ellipse(U(e.to), y0 + rh / 2, 11, 11); } });
  now08.done.forEach((d, k) => { let Y = y0 + (k + 1) * (rh + 4); if (c > d.at) { noStroke(); fill(...(d.cut ? ROSE : k ? MINT : [186, 164, 206])); rect(U(d.at), Y, U(Math.min(c, d.at + 1.2)) - U(d.at), rh, 4); say(d.cut ? 'かぶり' : fmtN(d.gap) + ' 秒', U(d.at) + 6, Y + rh * 0.62, INK, 13); } });
  let gy = y0 + 3 * (rh + 4) + 8, gh = y + h - 26 - gy, cap = 1; stroke(...LINEC); strokeWeight(1); line(X, gy + gh, X + W, gy + gh); stroke(...MINTD); drawingContext.setLineDash([4, 4]); line(X, gy + gh * (1 - set08.theta), X + W, gy + gh * (1 - set08.theta)); drawingContext.setLineDash([]); say('終わりの確率', x + 16, gy + gh * 0.6, DIMC, 13);
  now08.list.forEach((e, i) => { let next = now08.list[i + 1], stop = e.end ? Math.max(e.to + 0.5, now08.done[1].at + 0.3) : e.to + e.len, pts = []; for (let k = 0; k <= 20; k++) { let t = e.to - 0.15 + ((stop - e.to + 0.15) * k) / 20; if (t <= c) pts.push([U(t), gy + gh * (1 - chance08(e.s, Math.max(0, t - e.to), cue08))]); } stroke(...MINTD); strokeWeight(2.5); polyline(pts); }); stroke(...INK); strokeWeight(1.5); line(U(c), y0, U(c), gy + gh);
  say('赤い点：話の終わり　茶の点：息つぎ　ミントの線が点線（θ = ' + fmtN(set08.theta) + '）をこえたら、話し始める', x + w - 16, y + h - 8, DIMC, 12, RIGHT);
}
function board08(x, y, w, h) {
  let ev08 = [0, 1].map((k) => score08(k, set08, bank08(), cue08)), X = x + 16; sheet(x, y, w, h, '同じ「かぶり」で、間をくらべる'); say('かぶってよい割合 ' + Math.round(rate08 * 100) + ' %　手がかりの強さ ' + fmtN(cue08, 1), X, y + 52, INK, 14);
  [['沈黙を待つ（' + fmtN(set08.tau) + ' 秒）', ev08[0], [160, 130, 184]], ['予測で入る', ev08[1], MINTD]].forEach(([n, r, c], i) => { let Y = y + 84 + i * 48; say(n, X, Y, INK, 14); hbar(X, Y + 8, w - 120, 11, r.gap / 1.2, c); say(fmtN(r.gap) + ' 秒', x + w - 16, Y + 18, INK, 15, RIGHT); });
  let g = { x: X + 34, y: y + 226, w: w - 70, h: h - 226 - 176, x0: 0, x1: 0.5, y0: 0, y1: 1.4 }; plotAxes(g, '息つぎで、かぶる割合', '終わったあとの間（秒）', [0, 0.1, 0.2, 0.3, 0.4, 0.5], [0, 0.5, 1]); let xs = curve08.map((r) => r[0]); drawCurve(g, curve08.map((r) => r[1]), [160, 130, 184], 3, xs); drawCurve(g, curve08.map((r) => r[2]), MINTD, 3, xs); stroke(...SPOTD); strokeWeight(1.5); line(gX(g, rate08), g.y, gX(g, rate08), g.y + g.h); ev08.forEach((r, i) => { noStroke(); fill(...(i ? MINTD : [160, 130, 184])); ellipse(gX(g, rate08), gY(g, r.gap), 10, 10); }); legend(g.x + g.w - 116, g.y + 16, [[[160, 130, 184], '沈黙を待つ'], [MINTD, '予測で入る']]);
  let y2 = g.y + g.h + 58, a = tally08; say('この会話：かぶり ' + a[0].cut + '・' + a[1].cut + ' 回　平均の間 ' + (a[0].end ? fmtN(a[0].gap / a[0].end) : '—') + '・' + (a[1].end ? fmtN(a[1].gap / a[1].end) : '—') + ' 秒', X, y2, INK, 14); sayBox('手がかりを 0 にすると、2 つの線は重なる。よくなるのは、待ち方ではなく、終わりを知らせる手がかりのおかげ。ちょうどよい間は、人や言語や場面でちがう。', X, y2 + 26, w - 32, DIMC, 13);
}
function bank08() { if (bank08.d !== cue08) { bank08.d = cue08; bank08.ev = events08(cue08, 4000, 808); } return bank08.ev; }   // 数えるための 4000 個の切れ目（手がかりの強さが変わったときだけ作り直す）
function keyPressed() {
  if (commonKey('turn-taking', restart08)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) rate08 = clampv(Math.round((rate08 + (key === RIGHT_ARROW ? 0.02 : -0.02)) * 100) / 100, 0.02, 0.5); else if (key === UP_ARROW || key === DOWN_ARROW) cue08 = clampv(Math.round((cue08 + (key === UP_ARROW ? 0.5 : -0.5)) * 2) / 2, 0, 4); else if (key === 'n' || key === 'N') seed08++; else if (key === 't' || key === 'T') { fast08 = !fast08; autoOn = false; return false; } else return false;
  autoOn = false; fresh08(); return false;
}

// やってみよう
// 1. ↓ で手がかりの強さを 0 にすると、2 本の線はどうなる？
// 2. ← で「かぶってよい割合」を 2 % にすると、沈黙を待つほうの間は何秒？　長いと感じる？
// 3. かぶってしまったあと、ロボットはどうするとよい？　すぐ黙る？　「どうぞ」と言う？
// 4. ★ REST08（息つぎの長さ）を 0.6 にして、ゆっくり考えながら話す人にしよう。間はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let same = true, prob = true, at = true, never = true; for (let d of [0, 1, 2, 3]) for (let i = 0; i < 60; i++) { let s = -2 + i * 0.1, th = 0.3 + 0.01 * i, t = trigger08(s, th, d); if (t > 0 && !near(chance08(s, t, d), th, 1e-9)) at = false; if (t <= 0 && chance08(s, 0, d) < th - 1e-9) at = false; if (chance08(s, 0.5, d) < chance08(s, 0.2, d) || chance08(s, 0.2, d) < 0 || chance08(s, 0.5, d) > 1) prob = false; }
  check('沈黙が長いほど「終わり」の確率は上がる（0〜1 の中）', prob); check('話し始める秒は、確率がちょうど θ になる秒', at);
  let R = [0.05, 0.1, 0.2], gaps = [0, 1, 2, 3].map((d) => { let ev = events08(d, 5000, 77); return R.map((r) => { let t = tune08(r, d, ev), b = score08(1, t, ev, d), tau = t.tau, a = score08(0, t, ev, d); if (Math.abs(b.cut - r) > 0.004 || Math.abs(a.cut - r) > 0.02) same = false; return [a.gap, b.gap]; }); });
  check('2 つのやり方の「かぶる割合」は、ねらいどおりにそろっている', same); check('同じかぶりなら、予測のほうが間が短い（手がかり 1・2・3）', gaps.slice(1).every((g) => g.every((v) => v[1] < v[0] - 0.05))); check('手がかりが強いほど、予測の間は短い', R.every((_, i) => gaps[3][i][1] < gaps[2][i][1] && gaps[2][i][1] < gaps[1][i][1])); check('手がかりが 0 なら、2 つの間は同じ（差 0.03 秒以内）', gaps[0].every((v) => near(v[0], v[1], 0.03)));
  let ev = events08(2, 20000, 5), r = ev.filter((e) => !e.end), long = r.filter((e) => e.len > 0.5).length / r.length; check('息つぎの長さの割合は、式と合う', near(long, survive08(0.5), 0.015)); let q = events08(2, 40000, 6).filter((e) => Math.abs(chance08(e.s, 0, 2) - 0.6) < 0.08); check('「60 % 終わり」と言った切れ目は、ほんとうに 6 割が終わり', near(q.filter((e) => e.end).length / q.length, 0.6, 0.06)); reportSelfTest();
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(255, 252, 243); rect(g.x, g.y, g.w, g.h, 6);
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
