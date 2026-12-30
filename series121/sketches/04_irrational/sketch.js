// ============================================
// 04 合理的とは限らない ─ 団子屋へ行くか、茶屋へ行くか。近さと好みをくらべて選ぶ、と決めつけて好みを読むと、別のわけで選んだ人の好みを取り違える。
// ふつうの読み方：団子屋を選ぶ確率 = σ(好み θ − 遠さの差 d)。θ は「団子のためなら、何分よけいに歩くか」。遠さ 1 分の重みを 1 と決めたので、θ が数で決まる。
// 4 人の合成の人：2 は団子屋を見落とすことがある、3 は前と同じ店へ行きやすい、4 は散歩が好き。どの人の θ も同じ。人に合う模型で読めば、植えた θ がもどる。
// 1〜4 人を選ぶ　← → 植えた好み θ　↑↓ くせの強さ　F 早送り　N 別の日々　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const LIKE04 = 0.8, KIND04 = ['近さと好みで選ぶ人', '見落としのある人', 'いつもの店の人', '散歩が好きな人'];   // ★ 植えた好み θ（分）
const HABIT04 = [[0], [0, 0.8, 0.4, '団子屋を見落とす割合'], [0, 2.4, 1.6, '前と同じ店へ行く強さ'], [0.1, 1, 0.2, '遠さ 1 分の重み（ふつうは 1）']];   // 種類ごとの [最小, 最大, はじめの値, 名前]
const MAXD04 = 400;
let like04 = LIKE04, kind04 = 0, twist04 = 0, seed04 = 1, days04 = [], est04 = [], day04 = null, clock04 = 0, demo04 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { like04 = LIKE04; seed04 = 1; demo04 = 0; who04(0); }
function who04(k) { kind04 = k; twist04 = HABIT04[k][2] || 0; again04(); }
function again04() { seedRng(1200 + seed04); days04 = []; est04 = []; clock04 = 0; for (let i = 0; i < 40; i++) live04(); day04 = days04[days04.length - 1]; }

// ---- 選び方の模型と、好みの読み取り
function sig04(z) { return 1 / (1 + Math.exp(-z)); }
function pTrue04(kind, th, tw, d, prev) { return kind === 1 ? (1 - tw) * sig04(th - d) : kind === 2 ? sig04(th - d + tw * prev) : kind === 3 ? sig04(th - tw * d) : sig04(th - d); }   // 団子屋を選ぶ本当の確率。prev = 前の日（団子 1、茶 −1、はじめ 0）
function live04() { let last = days04[days04.length - 1], prev = last ? (last.a ? 1 : -1) : 0, d = rndRange(-0.6, 2.6), miss = kind04 === 1 && rnd() < twist04, a = !miss && rnd() < (kind04 === 1 ? sig04(like04 - d) : pTrue04(kind04, like04, twist04, d, prev)); days04.push({ d, prev, a, miss }); if (days04.length % 4 === 0) est04.push([days04.length, fit04(days04, 0, 0), fit04(days04, kind04, twist04)]); }
function fit04(list, kind, tw) {         // いちばんもっともらしい θ（3 分探索。対数の尤度は、この範囲で山が 1 つ）
  let lo = -5, hi = 7, L = (t) => { let s = 0; for (let q of list) { let p = pTrue04(kind, t, tw, q.d, q.prev); s += Math.log(Math.max(1e-12, q.a ? p : 1 - p)); } return s - 0.002 * t * t; }; for (let i = 0; i < 34; i++) { let a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (L(a) < L(b)) lo = a; else hi = b; } return (lo + hi) / 2;
}

function draw() {
  let dt = frameSec(); clock04 += dt; if (autoOn) { demo04 += dt; let k = Math.floor(demo04 / 11) % 4; if (k !== kind04) who04(k); } let u = clock04 / 1.5; if (u >= 1) { clock04 = 0; for (let i = 0; i < (days04.length > 60 ? 4 : 2); i++) if (days04.length < MAXD04) live04(); if (days04.length < MAXD04) day04 = days04[days04.length - 1]; }
  shojiBg(); hudTitle('合理的とは限らない', '1〜4 人を選ぶ　← → 植えた好み θ　↑↓ くせの強さ　F 早送り　N 別の日々　A 自動　R はじめから　S 画像を保存'); drawChips(KIND04, kind04, 30, 85);
  let W = width - 60, lw = W * 0.6, h = height - 162; town04(30, 122, lw, h); side04(48 + lw, 122, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function shop04(x, y, s, i) {            // 0 団子屋、1 茶屋
  noStroke(); fill(...KAGE, 40); rect(x - s * 0.5 + 8, y - s * 0.62 + 10, s, s * 0.66, 3); fill(...KIR); rect(x - s * 0.5, y - s * 0.5, s, s * 0.5, 3); fill(...mixCol(INK, KAGE, 0.5)); quad(x - s * 0.62, y - s * 0.44, x + s * 0.62, y - s * 0.44, x + s * 0.44, y - s * 0.8, x - s * 0.44, y - s * 0.8); fill(...(i ? KOKE : KAKI)); for (let q = 0; q < 4; q++) rect(x - s * 0.4 + q * s * 0.205, y - s * 0.42, s * 0.185, s * 0.22, 1); say(i ? '茶屋' : '団子屋', x, y - s * 0.55, PANEL, Math.max(13, s * 0.16), CENTER); fill(...PANEL); if (i) { ellipse(x, y - s * 0.09, s * 0.16, s * 0.12); } else { stroke(...KIR); fill(...PANEL); noStroke(); for (let q = -1; q <= 1; q++) ellipse(x + q * s * 0.1, y - s * 0.09, s * 0.09, s * 0.09); }
}
function town04(x, y, w, h) {
  sheet(x, y, w, h); let m = 10, gx = (d) => x + w * (0.27 + (d + 0.6) * 0.155), Y0 = y + h * 0.86, Y1 = y + h * 0.36, A = [x + w * 0.15, Y1 - 8], B = [x + w * 0.85, Y1 - 8];
  clipBox(x + m, y + m, w - 2 * m, h - 2 * m, 4, () => {
    noStroke(); fill(206, 212, 188); rect(x, y, w, h); fill(228, 220, 200); rect(x, Y1 - 20, w, 46); fill(222, 214, 194); rect(x + w * 0.2, Y1 + 20, w * 0.62, Y0 - Y1 + 10, 40);
    if (days04.length) for (let q of days04.slice(-60)) { let X = gx(q.d), T = q.a ? A : B, wob = Math.sin(q.d * 37) * 9; noFill(); stroke(...(q.a ? KAKI : KOKE), 46); strokeWeight(3); beginShape(); vertex(X, Y0); vertex(X + wob, (Y0 + Y1) / 2); vertex(X, Y1 + wob * 0.6); vertex(T[0], Y1 + wob * 0.6); endShape(); }
    shop04(A[0], A[1], w * 0.2, 0); shop04(B[0], B[1], w * 0.2, 1);
    if (kind04 === 1) for (let i = 0; i < 7; i++) { noStroke(); fill(...mixCol(KOKE, i % 2 ? INK : PANEL, 0.18), 235); ellipse(x + w * (0.27 + 0.014 * (i % 3)), Y1 - 62 + i * 20, 46, 40); } if (kind04 === 3) for (let i = 0; i < 26; i++) { noStroke(); fill(...FIVE[(i * 3) % 5], 210); ellipse(x + w * (0.24 + ((i * 0.618) % 1) * 0.55), Y1 + 60 + ((i * 0.37) % 1) * (Y0 - Y1 - 110), 10, 10); }
    for (let i = 0; i < 6; i++) { let X = gx(-0.4 + i * 0.6), Y = Y0 + 12; noStroke(); fill(...mixCol(KIR, PANEL, 0.35)); rect(X - 17, Y, 34, 24, 2); fill(...KAGE); triangle(X - 23, Y, X + 23, Y, X, Y - 17); }
  });
  let q = day04; if (q) { let T = q.a ? A : B, X = gx(q.d), L1 = Y0 - Y1, L2 = Math.abs(T[0] - X), s = smooth01(clock04 / 1.25) * (L1 + L2), px = s < L1 ? X : X + Math.sign(T[0] - X) * (s - L1), py = s < L1 ? Y0 - s : Y1; personSide(px, py + 8, h * 0.15, AOI, s < L1 ? 2 : Math.sign(T[0] - X), s < L1 + L2 - 1 ? s * 0.12 : null); if (q.miss && clock04 > 0.5) sayTag('団子屋に気づかない', px, py - h * 0.15, AOID); else if (kind04 === 2 && clock04 > 0.5) sayTag('いつもの店へ', px, py - h * 0.15, AOID); else if (kind04 === 3 && clock04 > 0.5) sayTag('遠くても歩く', px, py - h * 0.15, AOID); say('団子屋まで、茶屋より ' + (q.d >= 0 ? fmtN(q.d, 1) + ' 分遠い' : fmtN(-q.d, 1) + ' 分近い'), x + w / 2, y + h - 22, INK, 14, CENTER); }
  let e = est04[est04.length - 1]; robotSide(x + w * 0.5, Y1 - 24, h * 0.17, 0, 0.8); if (e) sayTag(Math.abs(e[1]) < 0.25 ? '好みは、だいたい同じですね' : e[1] > 0 ? '団子が ' + fmtN(e[1], 1) + ' 分ぶん好きですね' : 'お茶が ' + fmtN(-e[1], 1) + ' 分ぶん好きですね', x + w * 0.5, Y1 - 30 - h * 0.16, INK, PALK);
}
function side04(x, y, w, h) {
  sheet(x, y, w, h, '選んだ割合と、読み取った好み'); let e = est04[est04.length - 1] || [0, 0, 0], g = { x: x + 46, y: y + 56, w: w - 66, h: h * 0.27, x0: -0.6, x1: 2.6, y0: 0, y1: 1 }, xs = rangeN(60).map((i) => -0.6 + (3.2 * i) / 59); plotAxes(g, '団子屋が何分遠いか d', '団子屋を選んだ割合', [0, 1, 2], [0, 0.5, 1]);
  drawCurve(g, xs.map((d) => sig04(like04 - d)), DIMC, 1.5, xs); drawCurve(g, xs.map((d) => sig04(e[1] - d)), KAKI, 3, xs); for (let i = 0; i < 8; i++) { let a = -0.6 + 0.4 * i, L = days04.filter((q) => q.d >= a && q.d < a + 0.4); if (!L.length) continue; noStroke(); fill(...AOI); ellipse(gX(g, a + 0.2), gY(g, meanOf(L.map((q) => +q.a))), 6 + Math.sqrt(L.length), 6 + Math.sqrt(L.length)); }
  legend(g.x + 4, g.y + g.h + 26, [[KAKI, 'ふつうの読み方で当てはめた線']]); legend(g.x + 4, g.y + g.h + 46, [[DIMC, '好みだけで決まるなら、この線']]);
  let g2 = { x: x + 46, y: g.y + g.h + 92, w: w - 66, h: h * 0.21, x0: 0, x1: Math.max(100, days04.length), y0: -2.5, y1: 3 }; plotAxes(g2, '', '読み取った好み θ（分）。横 = 見た日数', [0, 100, 200, 300, 400].filter((v) => v <= g2.x1), [-2, 0, 2]); dashLine(g2.x, gY(g2, like04), g2.x + g2.w, gY(g2, like04), INK, 1.5); say('植えた θ', g2.x + g2.w - 4, gY(g2, like04) - 5, INK, 12, RIGHT); drawCurve(g2, est04.map((v) => v[1]), KAKI, 3, est04.map((v) => v[0])); drawCurve(g2, est04.map((v) => v[2]), AOI, 3, est04.map((v) => v[0])); legend(g2.x + 4, g2.y + g2.h + 26, [[KAKI, 'ふつうの読み方 ' + fmtN(e[1])]]); legend(g2.x + 4 + w * 0.42, g2.y + g2.h + 26, [[AOI, 'この人に合う模型 ' + fmtN(e[2])]]);
  let y3 = g2.y + g2.h + 78; drawKnob('like', x + 22, y3, w - 44, like04, -2, 2, '植えた好み θ（プラス = 団子）', fmtN(like04, 1)); let H = HABIT04[kind04]; if (kind04) drawKnob('twist', x + 22, y3 + 44, w - 44, twist04, H[0], H[1], H[3], fmtN(twist04)); else { delete knobBox.twist; say('この人は、ふつうの読み方のとおりに選ぶ', x + 22, y3 + 40, DIMC, 13); }
}
function mousePressed() { let c = chipHit(); if (c >= 0) { autoOn = false; who04(c); return false; } let k = knobGrab(); if (k) { autoOn = false; slide04(k); } return false; }
function mouseDragged() { if (knobHeld) slide04(knobHeld); return false; }
function mouseReleased() { knobHeld = null; }
function slide04(k) { let v = knobValue(k); if (k === 'like') like04 = v; else twist04 = v; again04(); }
function keyPressed() {
  if (commonKey('not-rational', restart04)) return false; let H = HABIT04[kind04];
  if (key >= '1' && key <= '4') who04(+key - 1); else if (key === RIGHT_ARROW) { like04 = Math.min(2, like04 + 0.2); again04(); } else if (key === LEFT_ARROW) { like04 = Math.max(-2, like04 - 0.2); again04(); } else if (key === UP_ARROW && kind04) { twist04 = Math.min(H[1], twist04 + (H[1] - H[0]) / 10); again04(); } else if (key === DOWN_ARROW && kind04) { twist04 = Math.max(H[0], twist04 - (H[1] - H[0]) / 10); again04(); } else if (key === 'f' || key === 'F') { for (let i = 0; i < 60 && days04.length < MAXD04; i++) live04(); day04 = days04[days04.length - 1]; } else if (key === 'n' || key === 'N') { seed04++; again04(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 2 の人の θ を 0.8 にしたまま、見落としを 0.8 まで上げよう。ロボットは何と言い出す？
// 2. 4 の人は「遠いのに団子屋へ行った。よほど好きなのだ」と読まれる。本当のわけは？
// 3. F で日数を増やすと、柿色の線は正しい所へ近づく？ 日数が足りないのではなく、模型がちがう、とは？
// 4. ロボットが好みを決めつける前に、聞くとしたら、何と聞く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(4); let keep = [kind04, like04, twist04, days04, est04], gen = (kind, th, tw, n) => { let L = [], pr = 0; for (let i = 0; i < n; i++) { let d = rndRange(-0.6, 2.6), a = rnd() < pTrue04(kind, th, tw, d, pr); L.push({ d, prev: pr, a }); pr = a ? 1 : -1; } return L; }, both = (kind, th) => { let a = [], b = []; for (let r = 0; r < 6; r++) { let L = gen(kind, th, HABIT04[kind][2] || 0, 400); a.push(fit04(L, 0, 0)); b.push(fit04(L, kind, HABIT04[kind][2] || 0)); } return [meanOf(a), meanOf(b)]; };
  let r0 = both(0, 0.8), r1 = both(1, 0.8), r2 = both(2, -0.8), r3 = both(3, 0.8); check('近さと好みで選ぶ人なら、ふつうの読み方で θ がもどる', near(r0[0], 0.8, 0.2)); check('その人に合う模型で読むと、どの人でも θ がもどる', near(r1[1], 0.8, 0.25) && near(r2[1], -0.8, 0.35) && near(r3[1], 0.8, 0.25));
  check('見落としのある人は、団子ぎらいに読まれる', r1[0] < 0.8 - 0.5); check('いつもの店の人は、好みが強く読まれる（この θ と道のり）', r2[0] < -0.8 - 0.5); check('散歩が好きな人は、団子がとても好きに読まれる', r3[0] > 0.8 + 0.5);
  let few = Math.abs(fit04(gen(3, 0.8, 0.2, 300), 0, 0) - 0.8), many = Math.abs(fit04(gen(3, 0.8, 0.2, 6000), 0, 0) - 0.8); check('日数を 20 倍にしても、模型がちがうと、ずれは消えない', few > 0.4 && many > 0.6); check('くせを 0 にすると、ふつうの選び方と同じ式になる', near(pTrue04(1, 0.5, 0, 1, 1), sig04(-0.5)) && near(pTrue04(2, 0.5, 0, 1, 1), sig04(-0.5)) && near(pTrue04(3, 0.5, 1, 1, 1), sig04(-0.5)));
  let L = gen(0, 0.5, 0, 200), sc = (t, c) => sumOf(L.map((q) => Math.log(q.a ? sig04(c * (t - q.d)) : 1 - sig04(c * (t - q.d))))); check('θ と d に同じ数を足しても、選び方は変わらない（決まるのは差だけ）', near(sig04(0.8 - 1.1), sig04(5.8 - 6.1), 1e-12) && isFinite(sc(0.5, 1))); [kind04, like04, twist04, days04, est04] = keep; rngPop(); reportSelfTest();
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
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
let shojiPic = null;
function shojiBg() {                     // 障子ごしの光：紙、組子の影、枝の影（大きさが変わったときだけ描き直す）
  if (!shojiPic || shojiPic.width !== width || shojiPic.height !== height) {
    if (shojiPic) shojiPic.remove(); shojiPic = createGraphics(width, height); shojiPic.background(...WASHI); let c = shojiPic.drawingContext, W = width, H = height, g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,252,242,0.9)'); g.addColorStop(1, 'rgba(196,200,210,0.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(66,72,94,0.075)'; for (let x = W * 0.045; x < W; x += W / 11) c.fillRect(x, 0, 7, H); for (let y = 24; y < H; y += H / 5.6) c.fillRect(0, y, W, 6);
    let twig = (x, y, a, L, w) => { if (L < 24) return; let X = x + L * Math.cos(a), Y = y + L * Math.sin(a); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (L < 30) { c.beginPath(); c.ellipse(X, Y, 17, 6, a + 0.5, 0, 7); c.fill(); } twig(X, Y, a + 0.5, L * 0.66, w * 0.66); twig(X, Y, a - 0.32, L * 0.8, w * 0.66); };
    c.strokeStyle = c.fillStyle = 'rgba(66,72,94,0.055)'; c.lineCap = 'round'; twig(W + 10, H * 0.02, 2.75, W * 0.12, 13);
  }
  image(shojiPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな障子の印）と、操作の説明
  noStroke(); fill(...INK); rect(28, 20, 22, 26, 2); fill(...PANEL); for (let i = 0; i < 4; i++) rect(30.5 + (i % 2) * 9, 22.5 + (i >> 1) * 11, 8, 10); fill(...KAKI); rect(39.5, 33.5, 8, 10); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い紙と、やわらかい影（ttl = 見出し）
  noStroke(); fill(...KAGE, 22); rect(x + 7, y + 8, w, h, 4); fill(...KAGE, 26); rect(x + 3, y + 4, w, h, 4); fill(...PANEL); rect(x, y, w, h, 4);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 4); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...AOI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? KAKI : AOI)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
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
  stroke(...LINEC); strokeWeight(1); fill(246, 244, 237); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function tatami(b, v, wm, hm) {          // たたみの部屋（広さ wm × hm メートル、1 枚は 2 × 1 m）
  noStroke(); fill(214, 214, 186); rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); let c = drawingContext; c.save(); c.beginPath(); c.rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); c.clip();
  for (let j = 0; j < hm; j++) for (let i = -1; i < wm / 2 + 1; i++) { let x = i * 2 + (j % 2), X = mX(v, x), Y = mY(v, j); c.fillStyle = (i + j) % 2 ? 'rgba(255,255,240,0.16)' : 'rgba(120,128,90,0.05)'; c.fillRect(X, Y, 2 * v.k, v.k); c.fillStyle = 'rgba(70,84,84,0.42)'; c.fillRect(X, Y, 2 * v.k, 0.045 * v.k); c.fillRect(X, Y + 0.955 * v.k, 2 * v.k, 0.045 * v.k); } c.restore();
}
function lightGrid(v, wm, hm) { noStroke(); fill(255, 250, 232, 46); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) quad(mX(v, wm * (0.12 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j)), mX(v, wm * (0.12 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j))); }   // 床に落ちる、障子ごしの光
// ---- 絵の道具：人（青ねずみ）とロボット（あんどんの形）。Top = 上から、Side = 横から。th = 向き（ラジアン）
function castShade(x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = css(KAGE, 0.2); c.lineCap = 'round'; c.lineWidth = r * 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 2.6, y + r * 1.8); c.stroke(); c.restore(); }
function personTop(x, y, th, k, col, gait) {   // 上から見た人。(x, y) = 画面の場所、k = 1 m のピクセル数、gait = 足の動き
  castShade(x, y, 0.18 * k); push(); translate(x, y); rotate(th); noStroke(); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.14 * k; fill(...INK); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || AOI)); ellipse(0, 0, 0.29 * k, 0.54 * k); fill(56, 52, 56); ellipse(0.01 * k, 0, 0.25 * k, 0.24 * k); fill(...PANEL); triangle(0.22 * k, 0, 0.1 * k, -0.06 * k, 0.1 * k, 0.06 * k); pop();
}
function robotTop(x, y, th, k, lit) {    // 上から見たロボット：四角いあんどん。lit = 明かりの強さ 0〜1
  castShade(x, y, 0.25 * k); if (lit === undefined) lit = 0.7; let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y, 0.1 * k, x, y, 0.62 * k); g.addColorStop(0, 'rgba(255,190,110,' + 0.6 * lit + ')'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 0.62 * k, 0, 7); c.fill(); c.restore();
  push(); translate(x, y); rotate(th); noStroke(); fill(...INK); rect(-0.27 * k, -0.27 * k, 0.54 * k, 0.54 * k, 0.09 * k); fill(...mixCol(KAKI, [255, 214, 150], lit * 0.5)); rect(-0.22 * k, -0.22 * k, 0.44 * k, 0.44 * k, 0.05 * k); fill(...INK); rect(-0.22 * k, -0.02 * k, 0.3 * k, 0.04 * k); rect(0.08 * k, -0.22 * k, 0.05 * k, 0.44 * k); fill(255, 250, 230); ellipse(0.17 * k, -0.1 * k, 0.07 * k, 0.1 * k); ellipse(0.17 * k, 0.1 * k, 0.07 * k, 0.1 * k); pop();
}
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。(x, y) = 足もと、s = 高さ、dir = −1 左向き、1 右向き、0 正面、2 うしろ姿
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.11, back = dir === 2, d = back ? 0 : dir || 0; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.075); line(x - s * 0.03, y - s * 0.36, x - s * 0.05 - q, y - s * 0.03); line(x + s * 0.03, y - s * 0.36, x + s * 0.05 + q, y - s * 0.03); noStroke();
  fill(...(col || AOI)); beginShape(); vertex(x - s * 0.1, y - s * 0.76); vertex(x + s * 0.1, y - s * 0.76); vertex(x + s * 0.16, y - s * 0.28); vertex(x - s * 0.16, y - s * 0.28); endShape(CLOSE); stroke(...mixCol(col || AOI, INK, 0.25)); strokeWeight(s * 0.06); line(x + d * s * 0.02, y - s * 0.68, x + d * s * 0.09 + q * 0.6, y - s * 0.4); noStroke();
  fill(238, 208, 182); ellipse(x, y - s * 0.87, s * 0.2, s * 0.23); fill(56, 52, 56); if (back) ellipse(x, y - s * 0.88, s * 0.22, s * 0.23); arc(x - d * s * 0.012, y - s * 0.885, s * 0.22, s * 0.23, Math.PI, 2 * Math.PI); if (d) triangle(x - d * s * 0.108, y - s * 0.885, x - d * s * 0.108, y - s * 0.78, x - d * s * 0.01, y - s * 0.885);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：車のついた、あんどん
  let d = dir || 0, w = s * 0.46; if (lit === undefined) lit = 0.7; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.6, s * 0.08); let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y - s * 0.5, s * 0.1, x, y - s * 0.5, s * 0.75); g.addColorStop(0, 'rgba(255,186,104,' + 0.5 * lit + ')'); g.addColorStop(1, 'rgba(255,186,104,0)'); c.fillStyle = g; c.fillRect(x - s, y - s * 1.3, s * 2, s * 1.4); c.restore();
  fill(...INK); ellipse(x - w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); ellipse(x + w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); rect(x - w * 0.56, y - s * 0.16, w * 1.12, s * 0.08, 3); rect(x - w * 0.5, y - s * 0.86, w, s * 0.72, 4); rect(x - w * 0.6, y - s * 0.9, w * 1.2, s * 0.07, 3); fill(...mixCol(KAKI, [255, 216, 156], lit * 0.75)); rect(x - w * 0.42, y - s * 0.81, w * 0.84, s * 0.62, 2);
  stroke(...INK, 120); strokeWeight(1.2); line(x - w * 0.42, y - s * 0.4, x + w * 0.42, y - s * 0.4); line(x - w * 0.14, y - s * 0.4, x - w * 0.14, y - s * 0.19); line(x + w * 0.14, y - s * 0.4, x + w * 0.14, y - s * 0.19); noStroke(); fill(...INK); ellipse(x + d * w * 0.16 - w * 0.16, y - s * 0.6, s * 0.05, s * 0.1); ellipse(x + d * w * 0.16 + w * 0.16, y - s * 0.6, s * 0.05, s * 0.1);
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 4); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function beliefBars(x, y, w, h, b, names, cols, mark) {   // 推定（確率）を影の柱で。mark = 本当の番号
  let n = b.length, bw = w / n; for (let i = 0; i < n; i++) { noStroke(); fill(...KAGE, 20); rect(x + i * bw + 3, y, bw - 6, h, 2); fill(...cols[i % cols.length]); let hh = Math.max(2, h * b[i]); rect(x + i * bw + 3, y + h - hh, bw - 6, hh, 2); say(names[i], x + (i + 0.5) * bw, y + h + 16, i === mark ? INK : DIMC, 12, CENTER); if (i === mark) { noFill(); stroke(...INK); strokeWeight(1.6); rect(x + i * bw + 3, y, bw - 6, h, 2); } }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKID : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
