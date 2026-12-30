// ============================================
// 09 うなずき・あいづち 🔊 ─ 話を聞いているあいだの、小さな「うん」。いつ入れる？ 声が低くなった所や、短い間。入れすぎると、せかしているように聞こえる。
// 聞き手の規則：話が 1 秒以上つづいたあとで、声の高さが下のほうに 0.12 秒とどまるか、黙って 0.25 秒たったら、「うん」。ただし、前の「うん」から決めた秒は休む。自分が話す番には、入れない。
// 話す人の声は合成（句ごとに下がり、終わりで低くなる）。せかされると話が短くなるのは、この教材で決めた模型。音は短い合成音で、Q かクリックで鳴る。
// ← → 休む秒　↑↓ 声の低さのしきい値　スペース：自分で「うん」　M でたらめに入れる　N 別の話　Q 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const DT09 = 0.02, WARM09 = 1, LOWFOR09 = 0.12, QUIET09 = 0.25, DELAY09 = 0.15, OWN09 = 3;   // ★ 1 歩の秒、話しはじめて待つ秒、低い声が続く秒、黙る秒、「うん」までの遅れ、聞き手の番の秒
const BASE09 = 180;                      // 話す人の声のまん中（Hz）
let rest09, low09, seed09, chaos09, tale09, run09, clock09, nod09, mine09, stats09, shown09;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { rest09 = 1.6; low09 = 0.25; seed09 = 1; chaos09 = false; if (audioCtx) hushAll(); fresh09(); }
function fresh09() { tale09 = story09(seed09); run09 = listen09(tale09, rest09, low09, chaos09 ? seed09 : 0); clock09 = 0; nod09 = -9; mine09 = []; shown09 = 0; stats09 = null; }

// ---- 合成の話：句（1〜2.4 秒）と間。句の終わりの前 0.3 秒は低い声。12 句のあと、聞き手の番、そしてもう少し話す
function story09(seed) {
  rngPush(seed * 41 + 9); let f = [], good = [], say1 = (n) => { for (let k = 0; k < n; k++) { let L = rndRange(1, 2.4), m = Math.round(L / DT09), w = rndRange(0, 6), dip = rnd() < 0.8; for (let i = 0; i < m; i++) { let t = i * DT09, left = L - t, u = 0.72 - 0.34 * (t / L) + 0.1 * Math.sin(t * 7 + w) + 0.02 * randn(); if (dip && left < 0.32) u = 0.1 + 0.02 * randn(); f.push({ who: 0, u: clampv(u, 0, 1) }); } good.push(f.length * DT09 - 0.05); let p = Math.round(rndRange(0.12, 0.6) / DT09); for (let i = 0; i < p; i++) f.push({ who: 0, u: -1 }); } };
  say1(9); let own = [f.length * DT09, f.length * DT09 + OWN09]; for (let i = 0; i < OWN09 / DT09; i++) f.push({ who: 1, u: 0.5 + 0.2 * Math.sin(i * 0.12) }); say1(4); rngPop(); return { f, good, own, T: f.length * DT09 };   // u = 声の高さ（0 低い〜1 高い）、−1 = 黙っている
}
function listen09(tale, rest, low, chaos) {   // 規則で「うん」の時刻を決める（chaos > 0 なら、同じくらいの数をでたらめに）
  let out = [], why = [], talk = 0, lowT = 0, quiet = 0, last = -99; tale.f.forEach((v, i) => { let t = i * DT09; if (v.who) { talk = lowT = quiet = 0; return; } if (v.u >= 0) { talk += DT09; quiet = 0; lowT = v.u < low ? lowT + DT09 : 0; } else { quiet += DT09; lowT = 0; } let a = lowT >= LOWFOR09 - 1e-9, b = quiet >= QUIET09 - 1e-9; if (talk >= WARM09 && (a || b) && t + DELAY09 - last >= rest) { last = t + DELAY09; out.push(last); why.push(a ? 0 : 1); talk = Math.min(talk, WARM09); lowT = quiet = 0; } });
  let free = (t) => t < tale.T && !(t >= tale.own[0] && t < tale.own[1]); let keep = rangeN(out.length).filter((i) => free(out[i])); out = keep.map((i) => out[i]); why = keep.map((i) => why[i]); if (chaos) { rngPush(chaos * 7 + 1); out = out.map(() => { let t; do t = rnd() * tale.T; while (!free(t)); return t; }).sort((a, b) => a - b); why = out.map(() => 2); rngPop(); } return { at: out, why };
}
function judge09(tale, at) {             // よい所（句の終わり）の 0.6 秒以内に入った割合と、1 分あたりの数
  let hit = at.filter((t) => tale.good.some((g) => t - g > -0.2 && t - g < 0.6)).length, open = tale.T - (tale.own[1] - tale.own[0]); return { good: at.length ? hit / at.length : 0, per: (60 * at.length) / open, n: at.length };
}
function rush09(per) { return 1 / (1 + Math.exp(-(per - 32) / 5)); }   // せかされている感じ（模型：1 分に 32 回をこえると、急にふえる）
function hum09() { playContour([230, 250, 215, 200], 0.22, 0.55, 'triangle'); }

function draw() {
  let old = clock09; clock09 += frameSec(); for (let t of run09.at) if (t > old && t <= clock09) { nod09 = clock09; hum09(); } if (clock09 > tale09.T + 1) { if (autoOn) { seed09++; rest09 = [1.6, 0.4, 3][seed09 % 3]; } fresh09(); }
  if (!stats09) stats09 = [0.2, 0.4, 0.8, 1.2, 1.6, 2, 2.5, 3, 4].map((r) => { let a = rangeN(10).map((k) => { let q = story09(k + 50); return judge09(q, listen09(q, r, low09, 0).at); }), c = rangeN(10).map((k) => { let q = story09(k + 50); return judge09(q, listen09(q, r, low09, k + 1).at).good; }); return [r, meanOf(a.map((v) => v.per)), meanOf(a.map((v) => v.good)), meanOf(c)]; });
  printBg(); hudTitle('うなずき・あいづち', '← → 休む秒　↑↓ 声の低さのしきい値　スペース：自分で「うん」　M でたらめに入れる　N 別の話　Q 音　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.6), H = height - 124, h1 = H * 0.58; stage09(30, 84, W, h1); track09(30, 84 + h1 + 14, W, H - h1 - 14); board09(W + 46, 84, width - W - 76, H); soundBadge(); autoBadge(); drawSelfTest();
}
function stage09(x, y, w, h) {
  theater(x, y, w, h); let s = h * 0.74, fy = y + h * 0.94, t = clock09, v = tale09.f[Math.min(tale09.f.length - 1, Math.floor(t / DT09))], since = t - nod09, nod = since < 0.5 ? Math.sin((Math.PI * since) / 0.5) : 0, rush = rush09(judge09(tale09, run09.at).per), own = v.who === 1;
  puppet(x + w * 0.28, fy, s, { look: [0.8, own ? 0 : -0.2 + 0.2 * Math.sin(t)], turn: 0.4, talk: !own && v.u >= 0 ? 0.3 + 0.7 * v.u * Math.abs(Math.sin(t * 16)) : 0, armR: !own && v.u >= 0 ? [0.7, -0.2 + 0.4 * v.u + 0.15 * Math.sin(t * (5 + 6 * rush))] : undefined }); puppet(x + w * 0.72, fy, s, { bot: true, look: [-0.8, nod * 0.6], turn: -0.4, nod, lamp: nod, lampCol: SPOT, talk: own ? Math.abs(Math.sin(t * 14)) : nod * 0.5 });
  if (since < 0.8) { let a = 1 - since / 0.8; push(); textSize(26); fill(...SPOT, 255 * a); noStroke(); text('うん', x + w * 0.86, y + h * 0.3 - 20 * since); pop(); } if (own) say('ロボットの話す番（あいづちは入れない）', x + w * 0.5, y + 58, SPOT, 15, CENTER); else if (v.u >= 0) for (let i = 0; i < 5; i++) { let q = (t * 1.6 + i / 5) % 1; noFill(); stroke(...SPOT, 160 * (1 - q)); strokeWeight(2.5); arc(x + w * 0.4, fy - s * 0.7, 40 + 110 * q, 40 + 110 * q, -0.5, 0.5); }
  say('話す人（合成）', x + w * 0.28, y + h - 8, KAMI, 13, CENTER); say('聞くロボット', x + w * 0.72, y + h - 8, KAMI, 13, CENTER);
}
function track09(x, y, w, h) {           // 声の高さの帯（いまの前後）
  sheet(x, y, w, h, '話す人の声の高さ'); let X = x + 16, W = w - 32, t0 = clock09 - 5.5, span = 8, g = { x: X, y: y + 40, w: W, h: h - 92, x0: 0, x1: span, y0: 0, y1: 1 }, U = (t) => X + (W * (t - t0)) / span; clipBox(X, g.y - 12, W, g.h + 44, 6, () => {
    noStroke(); fill(255, 252, 243); rect(X, g.y, W, g.h); fill(224, 244, 234); rect(X, gY(g, low09), W, g.y + g.h - gY(g, low09)); fill(236, 222, 236); rect(U(tale09.own[0]), g.y, U(tale09.own[1]) - U(tale09.own[0]), g.h); say('ロボットの番', U(tale09.own[0]) + 8, g.y + 20, PLUM, 13);
    for (let q of tale09.good) { noStroke(); fill(...SPOT, 110); rect(U(q - 0.2), g.y, (W * 0.8) / span, g.h); } let i0 = Math.max(0, Math.floor(t0 / DT09)), i1 = Math.min(tale09.f.length, Math.floor((t0 + span) / DT09)), pts = []; for (let i = i0; i <= i1; i++) { let v = tale09.f[i]; if (v && !v.who && v.u >= 0) pts.push([U(i * DT09), gY(g, v.u)]); else { stroke(...PLUM); strokeWeight(3); polyline(pts); pts = []; } } stroke(...PLUM); strokeWeight(3); polyline(pts);
    run09.at.forEach((t, i) => { if (t < t0 - 1 || t > t0 + span) return; noStroke(); fill(...[MINTD, SORA, ROSED][run09.why[i]]); triangle(U(t), g.y + g.h + 2, U(t) - 7, g.y + g.h + 15, U(t) + 7, g.y + g.h + 15); }); for (let t of mine09) { noStroke(); fill(...INK); ellipse(U(t), g.y + g.h + 23, 9, 9); }
  }); stroke(...INK); strokeWeight(1.5); line(U(clock09), g.y - 6, U(clock09), g.y + g.h + 4); say('黄色：句の終わり　▲ ミント：低い声で　青：間で　● あなたの「うん」', x + w - 16, y + 25, DIMC, 12, RIGHT); say('いま', U(clock09), y + h - 10, INK, 12, CENTER);
}
function board09(x, y, w, h) {
  let r = judge09(tale09, run09.at), X = x + 16, R = x + w - 16; sheet(x, y, w, h, chaos09 ? 'でたらめの「うん」（数は同じ）' : '規則の「うん」'); say('1 分あたりの数', X, y + 56, DIMC, 14); say(fmtN(r.per, 0) + ' 回', R, y + 57, INK, 17, RIGHT); say('句の終わりに合った割合', X, y + 84, DIMC, 14); say(Math.round(r.good * 100) + ' %', R, y + 85, MINTD, 17, RIGHT); hbar(X, y + 94, w - 32, 9, r.good, MINTD); say('せかされている感じ（模型）', X, y + 128, DIMC, 14); say(Math.round(rush09(r.per) * 100) + ' %', R, y + 129, ROSED, 17, RIGHT); hbar(X, y + 138, w - 32, 9, rush09(r.per), ROSE);
  say('休む秒 ' + fmtN(rest09, 1) + '　低さのしきい値 ' + fmtN(low09), X, y + 174, INK, 14); let gh = (h - 380) / 2, a = { x: X + 34, y: y + 206, w: w - 66, h: gh, x0: 0, x1: 4, y0: 0, y1: 60 }, b = { x: X + 34, y: y + 206 + gh + 66, w: w - 66, h: gh, x0: 0, x1: 4, y0: 0, y1: 1 }, xs = stats09.map((v) => v[0]); plotAxes(a, '休む秒', '1 分あたりの数（10 話の平均）', [0, 1, 2, 3, 4], [0, 30, 60]); noStroke(); fill(250, 220, 212); rect(a.x, a.y, a.w, gY(a, 32) - a.y); say('せかされる感じ', a.x + a.w - 8, a.y + 16, ROSED, 12, RIGHT); drawCurve(a, stats09.map((v) => v[1]), PLUM, 3, xs);
  plotAxes(b, '休む秒', '句の終わりに合った割合', [0, 1, 2, 3, 4], [0, 0.5, 1]); drawCurve(b, stats09.map((v) => v[2]), MINTD, 3, xs); drawCurve(b, stats09.map((v) => v[3]), ROSE, 3, xs); say('規則', b.x + 10, gY(b, stats09[0][2]) + 18, MINTD, 13); say('でたらめ', b.x + 10, b.y + b.h - 8, ROSED, 13); for (let g of [a, b]) { stroke(...SPOTD); strokeWeight(1.5); line(gX(g, rest09), g.y, gX(g, rest09), g.y + g.h); }
  let m = mine09.length ? judge09(tale09, mine09) : null, y2 = b.y + b.h + 52; say(m ? 'あなたの記録：' + m.n + ' 回、句の終わりに ' + Math.round(m.good * 100) + ' %' : 'スペースで、自分の「うん」も入れてみよう', X, y2, INK, 13); sayBox('あいづちの多さや場所は、人や言語や場面でちがう。', X, y2 + 22, w - 32, DIMC, 13);
}
function mousePressed() { if (!soundOn) { startAudio(); hum09(); } return false; }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); if (soundOn) hum09(); return false; } if (commonKey('backchannel', restart09)) return false;
  if (key === ' ') { mine09.push(clock09); if (mine09.length > 60) mine09.shift(); hum09(); nod09 = clock09; return false; } if (key === RIGHT_ARROW || key === LEFT_ARROW) rest09 = clampv(Math.round((rest09 + (key === RIGHT_ARROW ? 0.2 : -0.2)) * 10) / 10, 0.2, 4); else if (key === UP_ARROW || key === DOWN_ARROW) low09 = clampv(Math.round((low09 + (key === UP_ARROW ? 0.05 : -0.05)) * 100) / 100, 0, 0.9); else if (key === 'm' || key === 'M') chaos09 = !chaos09; else if (key === 'n' || key === 'N') { seed09++; } else return false;
  autoOn = false; if (key === 'n' || key === 'N') fresh09(); else { run09 = listen09(tale09, rest09, low09, chaos09 ? seed09 : 0); stats09 = null; } return false;
}

// やってみよう
// 1. ← で休む秒を 0.2 にすると、1 分に何回？　話す人の手の動きは、どう変わる？
// 2. ↑ で「低さのしきい値」を 0.6 にすると、どんな所に「うん」が入る？
// 3. M ででたらめに入れると、数は同じなのに、何がちがって聞こえる？（Q で音を入れて）
// 4. ★ hum09 の高さの列を変えて、「へえ」や「ふうん」に聞こえる音を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let cap = true, own = true, space = true, sound = true, order = true, good = [], wild = [], per = [[], [], []];
  for (let k = 1; k <= 24; k++) { let q = story09(k), wide = tail09(q); [0.3, 1.5, 3].forEach((r, j) => { let a = listen09(q, r, 0.25, 0).at; if (a.length > Math.floor(q.T / r) + 1) cap = false; if (a.some((t) => t >= q.own[0] && t < q.own[1])) own = false; for (let i = 1; i < a.length; i++) { if (a[i] - a[i - 1] < r - 1e-9) space = false; } per[j].push(a.length); }); let a = listen09(q, 1.5, 0.25, 0).at, c = listen09(q, 1.5, 0.25, k).at; if (a.length !== c.length || c.some((t) => t >= q.own[0] && t < q.own[1])) order = false; good.push(judge09(q, a).good); wild.push(judge09(q, c).good); if (!wide) sound = false; }
  check('「うん」の数は、話の長さ ÷ 休む秒 + 1 をこえない', cap); check('ロボットの話す番には、1 度も入らない', own); check('前の「うん」から、休む秒より早くは入らない', space); check('でたらめの「うん」は、同じ数で、話す番にも入らない', order); check('規則のほうが、でたらめより、句の終わりに合う', meanOf(good) > meanOf(wild) + 0.25); check('休む秒を長くすると、数はふえない', meanOf(per[0]) >= meanOf(per[1]) && meanOf(per[1]) > meanOf(per[2])); check('作った話の声の高さは 0〜1、間は −1 だけ', sound);
  let flat = { f: rangeN(1000).map(() => ({ who: 0, u: 0.7 })), good: [], own: [90, 91], T: 20 }; check('声が下がらず、間もない話には、1 度も入らない', listen09(flat, 0.5, 0.25, 0).at.length === 0); reportSelfTest();
}
function tail09(q) { return q.f.every((v) => v.u === -1 || (v.u >= 0 && v.u <= 1)); }   // 声の高さが決めた範囲にあるか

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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、Q で切れる。全体の音量は小さく、上限つき
const MASTER = 0.09;                     // ★ 全体の音量（0.12 より大きくしても 0.12 で止まる）
let audioCtx = null, masterOut = null, soundOn = false;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.12, MASTER), audioCtx.currentTime, 0.04);
}
let liveNotes = [];                      // 鳴っている音（R や Q ですぐ止めるため）
function hushAll() { if (!audioCtx) return; for (let n of liveNotes) { try { n.g.gain.cancelScheduledValues(audioCtx.currentTime); n.g.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02); n.o.stop(audioCtx.currentTime + 0.12); } catch (e) {} } liveNotes = []; }
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; hushAll(); masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.03); } }
function playContour(hz, sec, vol, type) {   // 高さの列 hz を sec 秒で鳴らす（はじめと終わりはなめらかに）
  if (!soundOn || !audioCtx) return; let t = audioCtx.currentTime + 0.02, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = type || 'triangle'; vol = Math.min(0.8, vol === undefined ? 0.6 : vol); sec = Math.max(0.08, sec);
  hz.forEach((f, i) => { let q = clampv(f, 80, 2000), at = t + (sec * i) / Math.max(1, hz.length - 1); if (i) o.frequency.linearRampToValueAtTime(q, at); else o.frequency.setValueAtTime(q, at); });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, sec / 3)); g.gain.setValueAtTime(vol, t + sec * 0.7); g.gain.linearRampToValueAtTime(0, t + sec); o.connect(g); g.connect(masterOut.inlet); o.start(t); o.stop(t + sec + 0.05); let me = { o, g }; liveNotes.push(me); o.onended = () => { liveNotes = liveNotes.filter((v) => v !== me); };
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? OKC : [214, 194, 208], 13); }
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
