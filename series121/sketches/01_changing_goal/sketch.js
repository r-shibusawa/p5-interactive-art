// ============================================
// 01 気が変わる ─ 歩いている途中で、行き先が変わる人。「行き先は 1 つのまま」と決めた推定と、「1 歩ごとに小さな確率 h で変わる」とした推定をくらべる。
// 固定の推定は、変わる前にためた証拠を全部くつがえすまで、まちがえつづける。切りかわりを入れると、古い証拠が少しずつ軽くなり、早く立ち直る。
// 切りかわりつきの推定：b ← (1 − h) b + h × ほかの行き先の平均、のあとに、見た 1 歩でベイズの更新（前向き計算）。
// 1〜5 か クリック 人の気を変える　← → 切りかわる確率 h　↑↓ はっきりさ β　スペース 今すぐ気が変わる　N 別の歩き　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const DOOR01 = [[0.8, 3.2, '庭'], [2.4, 0.8, '台所'], [5.0, 0.6, '書斎'], [7.6, 0.8, '玄関'], [9.2, 3.2, '縁側']];   // ★ 行き先 [x, y, 名前]
const HAZ01 = 0.05, BETA01 = 1.6;        // ★ 推定に入れる、1 歩ごとに気が変わる確率 h と、歩きのはっきりさ β
const STEP01 = 0.1, TICK01 = 0.16, DIRS01 = 16, ROOM01 = [10, 5.6], KEEP01 = 150;   // 1 歩の長さ（m）、1 歩の時間（秒）、向きの数、部屋、帯に残す歩数
let haz01 = HAZ01, beta01 = BETA01, seed01 = 1, manA = null, tick01 = 0, tape01 = [], rest01 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { haz01 = HAZ01; beta01 = BETA01; seed01 = 1; tape01 = []; begin01(); }
function flat01() { return DOOR01.map(() => 1 / DOOR01.length); }
function begin01() { seedRng(310 + seed01); let g = rndInt(5); manA = { x: 5, y: 4.7, px: 5, py: 4.7, th: -1.57, aim: g, fix: flat01(), sw: flat01(), n: 0, turnAt: 12 + rndInt(14), done: false, trail: [[5, 4.7]] }; tick01 = 0; rest01 = 0; }

// ---- 1 歩の模型と、2 つの推定
function dirProb01(x, y, g, beta) { let a = Math.atan2(DOOR01[g][1] - y, DOOR01[g][0] - x), w = rangeN(DIRS01).map((k) => Math.exp(beta * Math.cos((2 * Math.PI * k) / DIRS01 - a))), s = sumOf(w); return w.map((v) => v / s); }
function maybe01(b, h) { let n = b.length; return b.map((v) => (1 - h) * v + (h * (1 - v)) / (n - 1)); }   // 気が変わったかもしれない分だけ、ならす
function seen01(b, like) { let q = b.map((v, g) => v * like[g]), s = sumOf(q); return q.map((v) => v / s); }          // 見た 1 歩でベイズの更新
function like01(x, y, k, beta) { return DOOR01.map((_, g) => dirProb01(x, y, g, beta)[k]); }
function pick01(p) { let u = rnd(), k = 0; while (k < p.length - 1 && u >= p[k]) u -= p[k++]; return k; }
function stride01(m, h, beta) {
  let k = pick01(dirProb01(m.x, m.y, m.aim, beta)), a = (2 * Math.PI * k) / DIRS01, L = like01(m.x, m.y, k, beta); m.fix = seen01(m.fix, L); m.sw = seen01(maybe01(m.sw, h), L); m.px = m.x; m.py = m.y; m.x = clampv(m.x + STEP01 * Math.cos(a), 0.3, ROOM01[0] - 0.3); m.y = clampv(m.y + STEP01 * Math.sin(a), 0.3, ROOM01[1] - 0.3); m.th += clampv(angDiff(a, m.th), -0.45, 0.45); m.n++; m.trail.push([m.x, m.y]);
  let s = DOOR01[m.aim]; if (Math.hypot(s[0] - m.x, s[1] - m.y) < 0.6) m.done = true;
}
function turn01(g) { if (manA.done) begin01(); manA.aim = g; if (tape01.length) tape01[tape01.length - 1].mark = true; }

function draw() {
  let dt = frameSec(); tick01 += dt; if (manA.done) { rest01 += dt; if (rest01 > 1.6) { seed01++; begin01(); } }
  while (tick01 >= TICK01) { tick01 -= TICK01; if (manA.done) { manA.px = manA.x; manA.py = manA.y; continue; } if (autoOn && manA.n === manA.turnAt) turn01((manA.aim + 1 + rndInt(4)) % 5); stride01(manA, haz01, beta01); tape01.push({ aim: manA.aim, fix: manA.fix, sw: manA.sw, start: manA.n === 1 }); if (tape01.length > KEEP01) tape01.shift(); }
  shojiBg(); hudTitle('気が変わる', '1〜5 か クリック 人の気を変える　← → 切りかわる確率 h　↑↓ はっきりさ β　スペース 今すぐ気が変わる　N 別の歩き　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.64, h = height - 124, th = h * 0.31; scene01(30, 84, lw, h - th - 16); side01(48 + lw, 84, W - lw - 18, h - th - 16); tapes01(30, 84 + h - th, W, th); autoBadge(); drawSelfTest();
}
let view01 = { x: 0, y: 0, k: 1 };
function scene01(x, y, w, h) {
  sheet(x, y, w, h); let v = (view01 = fitView([x + 10, y + 10, w - 20, h - 20], ...ROOM01)), u = clampv(tick01 / TICK01, 0, 1), m = manA, px = mX(v, m.px + (m.x - m.px) * u), py = mY(v, m.py + (m.y - m.py) * u);
  clipBox(mX(v, 0), mY(v, 0), ROOM01[0] * v.k, ROOM01[1] * v.k, 4, () => {
    tatami([x, y, w, h], v, ...ROOM01); lightGrid(v, ...ROOM01);
    DOOR01.forEach((d, i) => { let X = mX(v, d[0]), Y = mY(v, d[1]), r = 0.42 * v.k; noStroke(); fill(...KAGE, 60); ellipse(X, Y, 2 * r * (0.4 + 1.5 * Math.sqrt(m.sw[i])), 2 * r * (0.4 + 1.5 * Math.sqrt(m.sw[i]))); noFill(); stroke(...KAKID); strokeWeight(1 + 6 * m.fix[i]); if (m.fix[i] > 0.03) ellipse(X, Y, 2 * r * (0.4 + 1.5 * Math.sqrt(m.fix[i])), 2 * r * (0.4 + 1.5 * Math.sqrt(m.fix[i]))); noStroke(); fill(...FIVE[i]); rect(X - r * 0.8, Y - r * 0.55, r * 1.6, r * 1.1, 4); fill(...PANEL); textSize(14); say(d[2], X, Y + 5, PANEL, 14, CENTER); if (i === m.aim) { noFill(); stroke(...INK); strokeWeight(2.5); rect(X - r * 0.9, Y - r * 0.65, r * 1.8, r * 1.3, 5); } });
    stroke(...AOID, 150); strokeWeight(2); polyline(m.trail.slice(0, -1).map((p) => [mX(v, p[0]), mY(v, p[1])]).concat([[px, py]]));
  });
  personTop(px, py, m.th, v.k * 1.25, AOI, m.done ? null : (m.n + u) * 2.2); let rx = mX(v, 0.9), ry = mY(v, 4.9); robotTop(rx, ry, Math.atan2(py - ry, px - rx), v.k * 1.2, 0.8); say('見ているロボット', rx + 0.45 * v.k, ry + 5, INK, 13);
}
function side01(x, y, w, h) {
  sheet(x, y, w, h, '2 つの推定'); let nm = DOOR01.map((d) => d[2]), bh = Math.max(40, h * 0.17); say('変わらないと決めた推定（部屋の柿色の輪）', x + 18, y + 52, KAKID, 13); beliefBars(x + 18, y + 62, w - 36, bh, manA.fix, nm, FIVE, manA.aim); let y2 = y + 62 + bh + 46; say('変わるかもしれない推定（部屋の影）', x + 18, y2 - 10, INK, 13); beliefBars(x + 18, y2, w - 36, bh, manA.sw, nm, FIVE, manA.aim);
  let y3 = y2 + bh + 62; drawKnob('haz', x + 22, y3, w - 44, haz01, 0, 0.4, '1 歩ごとに気が変わる確率 h', fmtN(haz01, 2)); drawKnob('beta', x + 22, y3 + 44, w - 44, beta01, 0.2, 5, '歩きのはっきりさ β', fmtN(beta01, 1));
}
function tapes01(x, y, w, h) {           // 時間の帯：本当の行き先、固定の推定、切りかわりつきの推定
  sheet(x, y, w, h); let X0 = x + 172, ww = (w - 192) / KEEP01, r1 = h * 0.12, r2 = (h - 34 - r1 - 34) / 2, Y1 = y + 14, Y2 = Y1 + r1 + 10, Y3 = Y2 + r2 + 10; say('本当の行き先', x + 16, Y1 + r1 * 0.75, INK, 14); say('変わらない推定', x + 16, Y2 + r2 * 0.58, KAKID, 14); say('変わりうる推定', x + 16, Y3 + r2 * 0.58, INK, 14); noStroke(); fill(240, 238, 230); rect(X0, Y1, w - 192, r1); rect(X0, Y2, w - 192, r2); rect(X0, Y3, w - 192, r2);
  tape01.forEach((t, i) => { let X = X0 + i * ww; noStroke(); fill(...FIVE[t.aim]); rect(X, Y1, ww + 0.6, r1); [[t.fix, Y2], [t.sw, Y3]].forEach(([b, Y]) => { let a = 0; b.forEach((p, g) => { fill(...FIVE[g]); rect(X, Y + a * r2, ww + 0.6, p * r2 + 0.4); a += p; }); }); if (t.start) { fill(...PANEL); rect(X - 1.5, Y1, 3, Y3 + r2 - Y1); } });
  tape01.forEach((t, i) => { if (t.mark) { stroke(...INK); strokeWeight(1.5); line(X0 + (i + 1) * ww, Y1 - 4, X0 + (i + 1) * ww, Y3 + r2); } }); say('左から右へ時間。色 = 行き先、帯の太さ = 置いた確率。黒い線 = 気が変わった所、白い線 = 新しい歩き', X0, y + h - 7, DIMC, 12);
}
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; slide01(k); return false; } let mx = unX(view01, mouseX), my = unY(view01, mouseY), i = DOOR01.findIndex((s) => Math.hypot(s[0] - mx, s[1] - my) < 0.6); if (i >= 0) { autoOn = false; turn01(i); } return false; }
function mouseDragged() { if (knobHeld) slide01(knobHeld); return false; }
function mouseReleased() { knobHeld = null; }
function slide01(k) { if (k === 'haz') haz01 = knobValue(k); else beta01 = knobValue(k); }
function keyPressed() {
  if (commonKey('changing-goal', restart01)) return false;
  if (key >= '1' && key <= '5') turn01(+key - 1); else if (key === ' ') turn01((manA.aim + 1 + rndInt(4)) % 5); else if (key === RIGHT_ARROW) haz01 = Math.min(0.4, haz01 + 0.01); else if (key === LEFT_ARROW) haz01 = Math.max(0, haz01 - 0.01); else if (key === UP_ARROW) beta01 = Math.min(5, beta01 + 0.2); else if (key === DOWN_ARROW) beta01 = Math.max(0.2, beta01 - 0.2); else if (key === 'n' || key === 'N') { seed01++; begin01(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. ← で h を 0 にすると、2 つの帯はどうなる？
// 2. h を 0.4 にすると、立ち直りは早い。でも、ふつうに歩いているときの推定は？
// 3. 長く歩かせてから気を変えるのと、すぐに変えるのとで、固定の推定の立ち直りをくらべよう
// 4. 行き先を変えた人に、ロボットは「変わりましたか？」と聞くべき？ それとも、だまって合わせる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(12); let L = rangeN(5).map(() => like01(rndRange(2, 8), rndRange(1, 4), rndInt(16), 2)), b = flat01(), f = flat01(), sums = true; for (let l of L) { b = seen01(maybe01(b, 0), l); f = seen01(f, l); }
  check('h = 0 なら、固定の推定とぴったり同じ', b.every((v, i) => near(v, f[i], 1e-12)));
  let h = 0.13, tot = [0, 0, 0, 0, 0]; for (let c = 0; c < 3125; c++) { let s = rangeN(5).map((t) => Math.floor(c / Math.pow(5, t)) % 5), p = 1 / 5; for (let t = 0; t < 5; t++) { if (t) p *= s[t] === s[t - 1] ? 1 - h : h / 4; p *= L[t][s[t]]; } tot[s[4]] += p; } let z = sumOf(tot); b = flat01(); for (let l of L) { b = seen01(maybe01(b, h), l); if (!near(sumOf(b), 1, 1e-12)) sums = false; }
  check('前向き計算 = 5 歩の行き先の 3125 通りを全部足した答え', b.every((v, i) => near(v, tot[i] / z, 1e-12))); check('確率は、足すと 1 のまま', sums);
  let back = (h, pre) => { let s = 0; for (let r = 0; r < 70; r++) { let m = { x: 5, y: 4.6, aim: r % 2 ? 1 : 3, fix: flat01(), sw: flat01(), n: 0, th: 0, trail: [] }, k = 0; for (let i = 0; i < pre; i++) stride01(m, h, 2); m.aim = r % 2 ? 3 : 1; m.x = 5; m.y = 4.6; while (k < 90 && m.sw[m.aim] < 0.5) { stride01(m, h, 2); m.x = 5; m.y = 4.6; k++; } s += k; } return s / 70; };
  let f8 = back(0, 8), f20 = back(0, 20), s8 = back(0.05, 8), s20 = back(0.05, 20); check('気が変わったあと、切りかわりつきの推定のほうが早く立ち直る', s20 < f20 * 0.7); check('固定の推定は、長く見たあとほど立ち直りがおそい', f20 > f8 + 5); check('切りかわりつきは、長く見たあとでも立ち直りがあまり変わらない', Math.abs(s20 - s8) < 2.5);
  let u = maybe01([1, 0, 0, 0, 0], 0.2); check('気が変わる分は、ほかの 4 つに同じだけ配られる', near(u[0], 0.8) && u.slice(1).every((v) => near(v, 0.05)));
  let lost = (h) => { rngPush(5); let s = 0, m = null; for (let r = 0; r < 40; r++) { m = { x: 5, y: 3.5, aim: rndInt(5), sw: flat01(), fix: flat01(), n: 0, th: 0, trail: [] }; for (let t = 0; t < 40; t++) { if (rnd() < 0.05) m.aim = (m.aim + 1 + rndInt(4)) % 5; stride01(m, h, 2); m.x = 5; m.y = 3.5; s -= Math.log(Math.max(1e-300, m.sw[m.aim])); } } rngPop(); return s / 1600; }; check('本当の割合（0.05）を使うと、0 や 0.4 より推定がよい', lost(0.05) < lost(0) && lost(0.05) < lost(0.4)); rngPop(); reportSelfTest();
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
