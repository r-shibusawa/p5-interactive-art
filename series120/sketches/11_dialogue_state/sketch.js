// ============================================
// 11 分からないまま話を進める ─ 飲み物の屋台。ロボットは、ときどき聞きちがえる。だから「注文はこれ」と決めつけず、16 通りの注文の全部に、確率（信念）を持っておく。
// 聞こえるたびに、ベイズの式で確率を直す。聞き返すか、作り始めるか？ いちばんありそうな注文の確率が θ をこえたら作り始め、こえなければ、いちばんわからない所をたずねる。
// お客さんは合成。聞こえ方のまちがいの割合は、この教材で決めた模型で、ロボットもそれを知っていることにする。どの質問がよいかの計算は 118/08。
// ← → 作り始める境目 θ　↑↓ さわがしさ　1〜3 自分でたずねる　M 作り始める　N 次のお客さん　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const SLOT11 = [['飲み物', ['お茶', 'ココア', 'レモン水', 'ミルク']], ['大きさ', ['小', '大']], ['温度', ['冷たい', '温かい']]];   // 注文の 3 つの項目
const CUP11 = [[150, 180, 104], [150, 98, 74], [244, 222, 110], [250, 246, 236]], PART11 = 0.55;   // ★ はじめの注文で、それぞれの項目を言う割合（言わない項目がある）
let theta11, din11, seed11, call11, clock11, many11, score11;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { theta11 = 0.8; din11 = 0.15; seed11 = 1; score11 = [0, 0, 0]; many11 = null; fresh11(); }
function fresh11() { call11 = newCall11(seed11); clock11 = 0; }

// ---- 信念の計算
function goals11() { let a = []; for (let d = 0; d < 4; d++) for (let s = 0; s < 2; s++) for (let t = 0; t < 2; t++) a.push([d, s, t]); return a; }
const GOAL11 = goals11();
function hear11(slot, v, din) { let n = SLOT11[slot][1].length; return rnd() < din ? (v + 1 + rndInt(n - 1)) % n : v; }   // 正しく聞こえるのは 1 − din、あとは別の値に均等に散る
function chance11(slot, want, got, din) { let n = SLOT11[slot][1].length; return got === want ? 1 - din : din / (n - 1); }
function learn11(b, slot, got, din) { let p = b.map((v, i) => v * chance11(slot, GOAL11[i][slot], got, din)), t = sumOf(p); return t > 0 ? p.map((v) => v / t) : b.slice(); }   // ベイズの更新
function slotOf11(b, slot) { let p = SLOT11[slot][1].map(() => 0); b.forEach((v, i) => (p[GOAL11[i][slot]] += v)); return p; }   // 項目ごとの確率（ほかの項目について足す）
function bits11(p) { return p.reduce((s, v) => (v > 0 ? s - v * Math.log2(v) : s), 0); }
function vague11(b) { return argMax(SLOT11.map((_, k) => bits11(slotOf11(b, k)))); }   // いちばんわからない項目
function newCall11(seed) {
  rngPush(seed * 59 + 11); let want = GOAL11[rndInt(16)], c = { want, b: GOAL11.map(() => 1 / 16), log: [], done: -1, asks: 0 }; let first = []; for (let k = 0; k < 3; k++) if (rnd() < PART11 || (k === 2 && !first.length)) first.push(k); c.log.push({ who: 1, text: '「' + first.map((k) => SLOT11[k][1][want[k]]).join('、') + 'で」' }); let got = first.map((k) => { let g = hear11(k, want[k], din11); c.b = learn11(c.b, k, g, Math.max(0.001, din11)); return g; }); c.log.push({ who: 0, text: '（聞こえた：' + first.map((k, i) => SLOT11[k][1][got[i]]).join('、') + '）' }); c.rng = rngState; rngPop(); return c;
}
function ask11(c, slot) { rngPush(c.rng); let g = hear11(slot, c.want[slot], din11); c.b = learn11(c.b, slot, g, Math.max(0.001, din11)); c.asks++; c.log.push({ who: 0, text: SLOT11[slot][0] + 'は？' }, { who: 1, text: '「' + SLOT11[slot][1][c.want[slot]] + '」' }, { who: 0, text: '（聞こえた：' + SLOT11[slot][1][g] + '）' }); c.rng = rngState; rngPop(); }
function serve11(c) { c.done = argMax(c.b); c.ok = GOAL11[c.done].every((v, i) => v === c.want[i]); c.sure = c.b[c.done]; c.log.push({ who: 0, text: 'お待たせしました！' }); }
function auto11(c, theta) { if (c.done >= 0) return; if (Math.max(...c.b) > theta || c.asks >= 25) serve11(c); else ask11(c, vague11(c.b)); }
function survey11(theta, n) { let ok = 0, asks = 0, sure = 0; for (let s = 1; s <= n; s++) { let c = newCall11(s + 5000); while (c.done < 0) auto11(c, theta); ok += c.ok ? 1 : 0; asks += c.asks; sure += c.sure; } return [theta, ok / n, asks / n, sure / n]; }

function draw() {
  clock11 += frameSec(); if (autoOn && clock11 > 1.7) { clock11 = 0; if (call11.done >= 0) { seed11++; if (seed11 % 4 === 0) { theta11 = [0.8, 0.95, 0.5][(seed11 / 4) % 3]; } call11 = newCall11(seed11); } else { auto11(call11, theta11); if (call11.done >= 0) mark11(); } }
  if (!many11) many11 = { list: [], din: din11 }; if (many11.list.length < 8) many11.list.push(survey11([0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 0.95, 0.98][many11.list.length], 500));
  printBg(); hudTitle('分からないまま話を進める', '← → 作り始める境目 θ　↑↓ さわがしさ　1〜3 自分でたずねる　M 作り始める　N 次のお客さん　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.5), H = height - 124; stage11(30, 84, W, H); belief11(W + 46, 84, width - W - 76, H * 0.56); graph11(W + 46, 84 + H * 0.56 + 14, width - W - 76, H * 0.44 - 14); autoBadge(); drawSelfTest();
}
function mark11() { score11[0]++; score11[1] += call11.ok ? 1 : 0; score11[2] += call11.asks; }
function cup11(x, y, r, g, a) { let k = g[1] ? 1 : 0.72, hh = r * 2 * k, ww = r * 1.25 * k; stroke(...INK, a); strokeWeight(1.5); fill(...CUP11[g[0]], a); quad(x - ww * 0.62, y - hh, x + ww * 0.62, y - hh, x + ww * 0.45, y, x - ww * 0.45, y); if (g[2]) { noFill(); stroke(...ROSE, a); strokeWeight(2); for (let i of [-1, 1]) bezier(x + i * ww * 0.22, y - hh - 4, x + i * ww * 0.22 - 5, y - hh - 9, x + i * ww * 0.22 + 5, y - hh - 13, x + i * ww * 0.22, y - hh - 18); } else { fill(230, 246, 255, a); stroke(...SORA, a); strokeWeight(1); for (let i of [-1, 1]) rect(x + i * ww * 0.2 - r * 0.13, y - hh * 0.8, r * 0.26, r * 0.26, 2); } }   // 飲み物の絵：色 = 種類、湯気 = 温かい、氷 = 冷たい
function stage11(x, y, w, h) {
  theater(x, y, w, h); let s = h * 0.46, fy = y + h * 0.97, c = call11, t = clock11, last = c.log[c.log.length - 1], end = c.done >= 0, px = x + w * 0.25, rx = x + w * 0.74; for (let i = 0; i < 12; i++) { noStroke(); fill(...(i % 2 ? [252, 240, 220] : [214, 96, 100])); let a = x + w * 0.52 + (i * w * 0.4) / 12; quad(a, y + h * 0.36, a + (w * 0.4) / 12, y + h * 0.36, a + (w * 0.4) / 12, y + h * 0.42, a, y + h * 0.42); arc(a + (w * 0.2) / 12, y + h * 0.42, (w * 0.4) / 12, 18, 0, PI); }
  puppet(rx, fy - h * 0.06, s, { bot: true, look: [end ? -0.4 : -0.8, end ? 0.7 : 0], turn: -0.4, talk: t < 0.6 ? Math.abs(Math.sin(t * 15)) : 0, lamp: Math.max(...c.b), lampCol: MINT }); noStroke(); fill(112, 66, 60); rect(x + w * 0.52, fy - h * 0.14, w * 0.4, h * 0.14, 6); fill(140, 88, 72); rect(x + w * 0.5, fy - h * 0.16, w * 0.44, h * 0.03, 5); puppet(px, fy, s, { look: [0.8, end ? 0.3 : 0], turn: end && !c.ok ? 0.6 * Math.sin(t * 9) : 0.4, talk: t > 0.6 && t < 1.2 && !end ? Math.abs(Math.sin(t * 15)) : 0, nod: end && c.ok ? Math.max(0, Math.sin(t * 7)) : 0 });
  let list = c.log.slice(-8), lh = Math.min(30, (h * 0.3 - 8) / 8); list.forEach((q, i) => { textSize(14); let W = Math.min(w * 0.5, textWidth(q.text) + 38), Y = y + 44 + i * lh, note = q.text[0] === '（'; noStroke(); if (!note) { fill(...(q.who ? [255, 246, 222] : [214, 240, 228])); rect(q.who ? x + 56 : x + w - 56 - W, Y, W, lh - 4, 10); } say(q.text, q.who ? x + 67 : x + w - 67, Y + lh * 0.62, note ? [214, 236, 226] : INK, 14, q.who ? LEFT : RIGHT); });
  noStroke(); fill(255, 252, 243, 235); ellipse(px, fy - s * 1.24, 92, 80); ellipse(px + 6, fy - s * 1.05, 14, 12); cup11(px, fy - s * 1.24 + 26, 22, c.want, 255); say('ほんとうの注文', px, fy - s * 1.24 - 48, KAMI, 13, CENTER); if (end) { cup11(x + w * 0.56, fy - h * 0.165, 24, GOAL11[c.done], 255); say(c.ok ? '注文どおり' : 'ちがう飲み物', x + w * 0.5, fy - h * 0.3, c.ok ? SPOT : [255, 170, 170], 18, CENTER); }
}
function belief11(x, y, w, h) {
  let c = call11, X = x + 16; sheet(x, y, w, h, '16 通りの注文の確率'); say('いちばん高い ' + Math.round(Math.max(...c.b) * 100) + ' %　境目 θ = ' + Math.round(theta11 * 100) + ' %', x + w - 16, y + 25, INK, 14, RIGHT); let gw = (w - 32) / 16, gh = h * 0.4, gy = y + 44; noStroke(); fill(248, 240, 228); rect(X, gy, w - 32, gh, 5); stroke(...ROSE); strokeWeight(1.5); drawingContext.setLineDash([5, 5]); line(X, gy + gh * (1 - theta11), X + w - 32, gy + gh * (1 - theta11)); drawingContext.setLineDash([]);
  c.b.forEach((v, i) => { let same = GOAL11[i].every((q, k) => q === c.want[k]); noStroke(); fill(...(same ? SPOT : MINT)); rect(X + i * gw + 2, gy + gh * (1 - v), gw - 4, Math.max(1.5, gh * v), 2); cup11(X + (i + 0.5) * gw, gy + gh + 44, Math.min(12, gw * 0.42), GOAL11[i], 255); }); let y1 = gy + gh + 70, k0 = vague11(c.b);
  SLOT11.forEach(([n, vals], k) => { let Y = y1 + k * ((y + h - 12 - y1) / 3), rh = (y + h - 12 - y1) / 3 - 6, p = slotOf11(c.b, k), cw = (w - 130) / vals.length; if (k === k0 && c.done < 0) { noStroke(); fill(255, 240, 206); rect(X - 6, Y - 2, w - 20, rh + 4, 6); } say(k + 1 + ' ' + n, X, Y + rh * 0.68, INK, 14); vals.forEach((v, j) => { noStroke(); fill(...mixCol([240, 230, 218], MINT, p[j])); rect(X + 84 + j * cw, Y, cw - 4, rh, 5); sayFit(v + ' ' + Math.round(p[j] * 100), X + 84 + j * cw + cw / 2 - 2, Y + rh * 0.66, cw - 8, INK, 14, CENTER); }); });
}
function graph11(x, y, w, h) {
  sheet(x, y, w, h); let X = x + 16, g = { x: X + 34, y: y + 34, w: w * 0.52, h: h - 84, x0: 0, x1: 1, y0: 0, y1: 1 }, L = many11.list, xs = L.map((r) => r[0]); plotAxes(g, '作り始める境目 θ', '注文どおりの割合（500 人ずつ）', [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1]); drawCurve(g, [0, 1], LINEC, 2, [0, 1]); drawCurve(g, L.map((r) => r[1]), MINTD, 3, xs); let most = Math.max(4, ...L.map((r) => r[2])); drawCurve(g, L.map((r) => r[2] / most), ROSE, 3, xs); stroke(...SPOTD); strokeWeight(1.5); line(gX(g, theta11), g.y, gX(g, theta11), g.y + g.h);
  let R = g.x + g.w + 20; legend(R, y + 34, [[MINTD, '注文どおり'], [ROSE, '聞き返し（' + fmtN(most, 0) + ' 回を 1 に）']]); let near1 = L.length ? L.reduce((a, b) => (Math.abs(b[0] - theta11) < Math.abs(a[0] - theta11) ? b : a)) : [0, 0, 0, 0]; say('θ ≈ ' + Math.round(near1[0] * 100) + ' %：', R, y + 86, INK, 14); say(Math.round(near1[1] * 100) + ' % 注文どおり', R, y + 108, MINTD, 14); say('聞き返し ' + fmtN(near1[2], 1) + ' 回', R, y + 130, ROSED, 14); if (h > 210) sayBox('さわがしさ ' + fmtN(din11) + '。確率が正直なら、「80 % で作る」と、8 割より多く当たる。', R, y + 156, x + w - 14 - R, DIMC, 13);
}
function keyPressed() {
  if (commonKey('dialogue-state', restart11)) return false;
  if (key >= '1' && key <= '3') { if (call11.done < 0) ask11(call11, +key - 1); clock11 = 0; } else if (key === 'm' || key === 'M') { if (call11.done < 0) { serve11(call11); mark11(); clock11 = 0; } } else if (key === 'n' || key === 'N') { seed11++; fresh11(); } else if (key === RIGHT_ARROW || key === LEFT_ARROW) theta11 = clampv(Math.round((theta11 + (key === RIGHT_ARROW ? 0.05 : -0.05)) * 100) / 100, 0.1, 0.95); else if (key === UP_ARROW || key === DOWN_ARROW) { din11 = clampv(Math.round((din11 + (key === UP_ARROW ? 0.05 : -0.05)) * 100) / 100, 0, 0.5); many11 = null; fresh11(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 手動にして、同じ項目を 2 回たずねよう。ちがう答えが聞こえたら、確率はどうなる？
// 2. さわがしさを 0.5 にすると、「大きさ」をたずねても何もわからない。なぜ？（2 つから選ぶとき、半分まちがう）
// 3. θ を 95 % にすると、聞き返しは何回になる？　お客さんは待てる？
// 4. ★ PART11 を 1 にすると（はじめに全部言うお客さん）、聞き返しはどれだけ減る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let keep = [din11, theta11]; din11 = 0.25; rngPush(71); let one = true, same = true, order = true, mar = true;
  for (let i = 0; i < 200; i++) {
    let n = 1 + rndInt(5), ev = rangeN(n).map(() => { let k = rndInt(3); return [k, rndInt(SLOT11[k][1].length)]; }), b = GOAL11.map(() => 1 / 16); for (let e of ev) b = learn11(b, e[0], e[1], 0.25); if (!near(sumOf(b), 1, 1e-9)) one = false; let raw = GOAL11.map((g) => ev.reduce((p, e) => p * chance11(e[0], g[e[0]], e[1], 0.25), 1)), t = sumOf(raw); if (b.some((v, j) => !near(v, raw[j] / t, 1e-9))) same = false;
    let c = GOAL11.map(() => 1 / 16); for (let e of ev.slice().reverse()) c = learn11(c, e[0], e[1], 0.25); if (b.some((v, j) => !near(v, c[j], 1e-9))) order = false; let k = rndInt(3), avg = b.map(() => 0); SLOT11[k][1].forEach((_, g) => { let p = b.reduce((s, v, j) => s + v * chance11(k, GOAL11[j][k], g, 0.25), 0), q = learn11(b, k, g, 0.25); q.forEach((v, j) => (avg[j] += p * v)); }); if (avg.some((v, j) => !near(v, b[j], 1e-9))) mar = false;
  }
  check('信念の合計は、いつも 1', one); check('1 つずつ直した信念 = 全部まとめてベイズの式に入れた答え', same); check('別々の手がかりなら、聞いた順番を変えても同じ', order); check('聞く前の信念 = 聞いたあとの信念の、平均', mar);
  let A = survey11(0.5, 600), B = survey11(0.8, 600), C = survey11(0.95, 600); check('境目を上げると、注文どおりも、聞き返しもふえる', C[1] > A[1] + 0.05 && A[2] < B[2] && B[2] < C[2]); check('作り始めたときの確率の平均は、注文どおりの割合と合う（±5 %）', near(B[1], B[3], 0.05) && near(A[1], A[3], 0.06) && B[1] > 0.8);
  din11 = 0; let Z = survey11(0.9, 100); check('聞きちがえが 0 なら、かならず注文どおりで、聞き返しは 2 回まで', Z[1] === 1 && Z[2] <= 2); let b = learn11(GOAL11.map(() => 1 / 16), 1, 1, 0.5); check('2 つから選ぶ項目で半分まちがうなら、聞いても何も変わらない', b.every((v) => near(v, 1 / 16, 1e-12))); rngPop(); din11 = keep[0]; theta11 = keep[1]; reportSelfTest();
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
