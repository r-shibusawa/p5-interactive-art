// ============================================
// 08 裏で人が動かす実験 ─ まだ作れないロボットの力を、幕の裏の人が演じてためす（オズの魔法使い法）。参加者は、2 つのふるまい A・B のどちらかに出会う。
// 裏の人も、押しまちがえるし、おくれる。まちがいは効果をうすめ、おくれの差は、別の効果に見える。見えた差 = 植えた差 ×（1 − 2 × まちがい）− おくれの差の分。
// 操作の記録があれば、「本当に出したふるまい」と「おくれ」を使って、植えた差をとり戻せる。報告がなければ、読む人には何も分からない。点の決まり方は、この教材で決めた模型。
// ← → 押しまちがえる割合　↑↓ B だけのおくれ　O 幕の裏を見せる（報告する）　F 早送り　N 別の実験　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const REAL08 = 0.8, SLOW08 = 0.25, NOISE08 = 0.8, BASE08 = 0.9, SIZE08 = 160;                  // ★ 植えた差（B − A）、おくれ 1 秒で下がる点、点のばらつき、ふつうのおくれ（秒）、参加者の数
let slip08 = 0.2, late08 = 1.2, open08 = false, seed08 = 1, rows08 = [], cue08 = null, time08 = 0, fast08 = false, clock08 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { slip08 = 0.2; late08 = 1.2; open08 = false; seed08 = 1; fast08 = false; clock08 = 0; clear08(); }
function clear08() { seedRng(8800 + seed08); rows08 = []; cue08 = null; time08 = 0; }

// ---- 模型：1 人分。plan = 出すはずのふるまい（0 = A、1 = B）、done = 本当に出したふるまい、lag = おくれ、y = 点（1〜5 くらい）
function trial08(i, slip, late) { let plan = i % 2, done = rnd() < slip ? 1 - plan : plan, lag = Math.max(0.1, BASE08 + plan * late + 0.35 * randn()), y = 3 + REAL08 * done - SLOW08 * (lag - BASE08) + NOISE08 * randn(); return { plan, done, lag, y }; }   // むずかしい B は、選ぶのに時間がかかる
function naive08(R) { let a = R.filter((r) => !r.plan).map((r) => r.y), b = R.filter((r) => r.plan).map((r) => r.y); return a.length && b.length ? { d: meanOf(b) - meanOf(a), se: Math.sqrt(varOf(a) / a.length + varOf(b) / b.length) } : { d: 0, se: 9 }; }   // 記録なし：計画どおりだった、と思って引き算
function want08(slip, late) { return REAL08 * (1 - 2 * slip) - SLOW08 * late; }                   // そのとき見えるはずの差
function logged08(R) {                   // 記録あり：y = c + b·done + s·lag を、最小二乗で当てはめる
  let A = [[1e-9, 0, 0], [0, 1e-9, 0], [0, 0, 1e-9]], v = [0, 0, 0]; for (let r of R) { let x = [1, r.done, r.lag]; for (let i = 0; i < 3; i++) { v[i] += x[i] * r.y; for (let j = 0; j < 3; j++) A[i][j] += x[i] * x[j]; } } let b = solveLin(A, v), s = 0; for (let r of R) s += (r.y - b[0] - b[1] * r.done - b[2] * r.lag) ** 2; let inv = solveLin(A, [0, 1, 0]); return { d: b[1], slow: -b[2], se: Math.sqrt((s / Math.max(1, R.length - 3)) * Math.max(0, inv[1])) };
}
function study08(slip, late, n) { return rangeN(n).map((i) => trial08(i, slip, late)); }

function draw() {
  let dt = frameSec(); clock08 += dt; if (autoOn) { let c = Math.floor(clock08 / 14) % 4, S = [[0.2, 1.2, false], [0.2, 1.2, true], [0, 0, true], [0.4, 0, true]][c]; if (S[0] !== slip08 || S[1] !== late08) { slip08 = S[0]; late08 = S[1]; clear08(); } open08 = S[2]; }
  let lap = rows08.length < 4 ? 2.4 : 0.09; if (rows08.length < SIZE08) { if (!cue08) cue08 = trial08(rows08.length, slip08, late08); time08 += dt * (fast08 ? 5 : 1); while (cue08 && time08 > lap) { time08 -= lap; rows08.push(cue08); cue08 = rows08.length < SIZE08 ? trial08(rows08.length, slip08, late08) : null; } }
  townBg(); hudTitle('裏で人が動かす実験', '← → 押しまちがえる割合　↑↓ B だけのおくれ　O 幕の裏を見せる（報告する）　F 早送り　N 別の実験　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.57, h = height - 124; stage08(30, 84, lw, h); side08(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function stage08(x, y, w, h) {
  sheet(x, y, w, h); let hh = h * 0.64, r = cue08 || rows08[rows08.length - 1], long = rows08.length < 4 && cue08, u = long ? time08 / 2.4 : 1, mid = x + w * 0.6, fy = y + 12 + hh * 0.86; clipBox(x + 8, y + 8, w - 16, hh, 8, () => {
    noStroke(); fill(250, 230, 202); rect(x, y, w, h); fill(196, 152, 104); rect(x, fy - 14, w, h); for (let i = 0; i < 12; i++) { fill(182, 138, 92); rect(x + i * w * 0.09, fy - 14, 2, h); } fill(98, 74, 82); rect(mid, y, w, h); fill(78, 58, 68); rect(mid, fy - 14, w, h);
    fill(...REN); rect(x, y + 8, w, 26); for (let i = 0; i < 16; i++) arc(x + 8 + (i + 0.5) * ((w - 16) / 16), y + 34, (w - 16) / 16, 26, 0, Math.PI); for (let i = 0; i < 5; i++) { fill(...mixCol(REN, INK, i % 2 ? 0.1 : 0.28)); let open = open08 ? 0.35 : 1; rect(mid + i * w * 0.078 * open, y + 34, w * 0.079 * open + 1, fy - y - 40); }
  });
  let s = hh * 0.46, rx = x + w * 0.4, px = x + w * 0.16, act = r && u > 0.55; robotSide(rx, fy, s, -1, act ? 1 : 0.4); personSide(px, fy + 6, hh * 0.44, BIN, 1, null); if (long && u < 0.4) sayTag('「駅は、どっち？」', px + 20, fy - hh * 0.46); if (r && act) sayTag(r.done ? 'B：指さして「あちらです、5 分くらい」' : 'A：「あちらです」', rx - 6, fy - s - 6, r.done ? REND : BIND); if (r && act && r.done) { stroke(...mixCol(KARA, INK, 0.25)); strokeWeight(s * 0.06); line(rx - s * 0.26, fy - s * 0.38, rx - s * 0.56, fy - s * 0.56); noStroke(); }
  if (open08) { let wx = x + w * 0.86; personSide(wx, fy + 4, hh * 0.42, SUMI, -1, null); noStroke(); fill(...SUMI); triangle(wx - 24, fy - hh * 0.375, wx + 24, fy - hh * 0.375, wx + 6, fy - hh * 0.54); fill(...KARA); ellipse(wx + 2, fy - hh * 0.43, 7, 7); fill(...mixCol(KIBO08, INK, 0.2)); rect(wx - 104, fy - 66, 66, 60, 4); for (let i = 0; i < 2; i++) { let on = r && u > 0.45 && r.done === i; fill(...(i ? REN : BIN)); ellipse(wx - 87 + i * 32, fy - 72, on ? 22 : 26, on ? 9 : 16); say('AB'[i], wx - 87 + i * 32, fy - 48, PANEL, 13, CENTER); } if (r && u > 0.45) sayTag((r.done !== r.plan ? 'まちがえた！ ' : '') + '予定 ' + 'AB'[r.plan] + ' → ' + 'AB'[r.done] + '、' + fmtN(r.lag, 1) + ' 秒', wx - 24, fy - hh * 0.55, r.done !== r.plan ? BADC : INK); } else say('？', x + w * 0.79, y + hh * 0.55, PANEL, 60, CENTER);
  let y2 = y + hh + 34, cw = (w - 40) / 40, rh = Math.min((h - hh - 70) / 4, 34); say('参加者 ' + rows08.length + ' / ' + SIZE08 + ' 人（合成）　' + (open08 ? '緑 = A、れんが = B、黒い点 = 押しまちがい、下の線 = おくれ' : '緑 = A の予定、れんが = B の予定'), x + 18, y2, INK, 13); rows08.forEach((q, i) => { let X = x + 20 + (i % 40) * cw, Y = y2 + 10 + Math.floor(i / 40) * rh, c = (open08 ? q.done : q.plan) ? REN : BIN; noStroke(); fill(...mixCol(PANEL, c, 0.8)); rect(X, Y, cw - 2, rh - 9, 3); if (open08) { if (q.done !== q.plan) { fill(...INK); ellipse(X + cw / 2 - 1, Y + (rh - 9) / 2, 6, 6); } fill(...SUMI); rect(X, Y + rh - 8, (cw - 2) * clampv(q.lag / 3.2, 0, 1), 4); } });
}
const KIBO08 = [150, 116, 84];            // 操作台の木の色
function side08(x, y, w, h) {
  sheet(x, y, w, h, open08 ? '操作の記録を報告した論文' : '操作のことを、書いていない論文'); let R = rows08, a = naive08(R), b = R.length > 8 ? logged08(R) : { d: 0, se: 9, slow: 0 }, g0 = x + 30, gw = w - 60, S = (v) => g0 + ((clampv(v, -0.8, 1.6) + 0.8) / 2.4) * gw, y1 = y + 62; stroke(...LINEC); strokeWeight(1.5); line(g0, y1 + 124, g0 + gw, y1 + 124); for (let v of [-0.5, 0, 0.5, 1, 1.5]) say(fmtN(v, 1), S(v), y1 + 142, DIMC, 12, CENTER); line(S(0), y1, S(0), y1 + 124); if (open08) dashLine(S(REAL08), y1, S(REAL08), y1 + 124, KARAD, 2.5);
  let bar = (e, Y, c, s) => { say(s, g0, Y - 14, INK, 13); if (e.se > 5 || R.length < 8) { say('（まだ 8 人より少ない）', g0, Y + 5, DIMC, 13); return; } stroke(...c); strokeWeight(4); line(S(e.d - 1.96 * e.se), Y, S(e.d + 1.96 * e.se), Y); noStroke(); fill(...c); ellipse(S(e.d), Y, 14, 14); say(fmtN(e.d), g0 + gw, Y - 14, c, 15, RIGHT); }; bar(a, y1 + 32, REN, '予定どおりだったと思って、引き算（B − A）'); if (open08) { bar(b, y1 + 86, BIN, '記録を使った当てはめ（出したふるまい・おくれ）'); say('植えた差 ' + fmtN(REAL08), S(REAL08) + 6, y1 + 4, KARAD, 12); } else say('（記録がないので、直せない）', g0, y1 + 84, DIMC, 13);
  let g = { x: x + 50, y: y1 + 190, w: w - 70, h: h * 0.27, x0: 0, x1: 0.5, y0: -0.6, y1: 1 }, xs = rangeN(26).map((i) => i / 50); plotAxes(g, '押しまちがえる割合', '見えるはずの差（計算）', [0, 0.1, 0.2, 0.3, 0.4, 0.5], [-0.5, 0, 0.5, 1]); dashLine(g.x, gY(g, 0), g.x + g.w, gY(g, 0), DIMC, 1.2); drawCurve(g, xs.map((e) => want08(e, 0)), KARA, 3, xs); drawCurve(g, xs.map((e) => want08(e, late08)), REN, 3.5, xs); noStroke(); fill(...INK); ellipse(gX(g, slip08), gY(g, want08(slip08, late08)), 12, 12); legend(g.x + 10, g.y + g.h - 34, [[KARA, 'おくれの差なし'], [REN, 'おくれの差 ' + fmtN(late08, 1) + ' 秒']]);
  let y2 = g.y + g.h + 66; sayFit('計算では ' + fmtN(REAL08) + ' × (1 − 2 × ' + fmtN(slip08) + ') − ' + fmtN(SLOW08) + ' × ' + fmtN(late08, 1) + ' = ' + fmtN(want08(slip08, late08)), x + 18, y2, w - 36, INK, 14); sayBox(open08 ? 'まちがい ' + R.filter((r) => r.plan !== r.done).length + ' 回、おくれも書いてある。だから、読む人が確かめられる。' : 'まちがいの数も、おくれも、書いていない。差が小さいのは、ふるまいのせい？ 裏の人のせい？ 読む人には分からない。', x + 18, y2 + 28, w - 36, open08 ? OKC : BADC, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('wizard-of-oz', restart08)) return false;
  if (key === RIGHT_ARROW) { slip08 = Math.min(0.5, Math.round(slip08 * 20 + 1) / 20); clear08(); } else if (key === LEFT_ARROW) { slip08 = Math.max(0, Math.round(slip08 * 20 - 1) / 20); clear08(); } else if (key === UP_ARROW) { late08 = Math.min(3, Math.round(late08 * 5 + 1) / 5); clear08(); } else if (key === DOWN_ARROW) { late08 = Math.max(0, Math.round(late08 * 5 - 1) / 5); clear08(); } else if (key === 'o' || key === 'O') open08 = !open08; else if (key === 'f' || key === 'F') fast08 = !fast08; else if (key === 'n' || key === 'N') { seed08++; clear08(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. まちがい 0、おくれ 0 にすると、赤い点はどこへ来る？
// 2. まちがいが半分（0.5）だと、何人集めても差は見えない。どうして？
// 3. ↑ でおくれをふやすと、よいはずの B が、悪く見える。どこから逆になる？
// 4. 自分がこの実験をするなら、何を記録して、論文に何を書く？ 参加者には、いつ、何を話す？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(12); let ok = true, back = true, slow = true; for (let [e, l] of [[0, 0], [0.2, 1.2], [0.4, 0.6], [0.1, 2.4]]) { let R = study08(e, l, 24000), a = naive08(R), b = logged08(R); if (Math.abs(a.d - want08(e, l)) > 4 * a.se + 0.01) ok = false; if (Math.abs(b.d - REAL08) > 4 * b.se) back = false; if (!near(b.slow, SLOW08, 0.05)) slow = false; }
  check('見えた差が、式（うすまる分とおくれの分）に合う', ok); check('記録を使えば、植えた差がもどる', back); check('おくれ 1 秒の重さも、もどる', slow); check('まちがいもおくれもなければ、見える差 = 植えた差', near(want08(0, 0), REAL08, 1e-12)); check('まちがいが半分なら、差は消える', near(want08(0.5, 0), 0, 1e-12)); let m = true; for (let e = 0; e < 0.5; e += 0.05) if (want08(e + 0.05, 0) >= want08(e, 0)) m = false; check('まちがいがふえるほど、差はうすまる', m); check('おくれの差が大きいと、よいはずの B が悪く見える', want08(0.2, 2.4) < 0 && want08(0.2, 0) > 0); let c = 0; for (let i = 0; i < 400; i++) { let a = naive08(study08(0, 0, SIZE08)); if (Math.abs(a.d - REAL08) < 1.96 * a.se) c++; } check('区間は、約 95 % の実験で本当の差をふくむ', c / 400 > 0.91 && c / 400 < 0.985); rngPop(); reportSelfTest();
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
let townPic = null;
function townBg() {                      // 絵本の町のうしろ絵：空、丘、屋根の列（大きさが変わったときだけ描き直す）
  if (!townPic || townPic.width !== width || townPic.height !== height) {
    if (townPic) townPic.remove(); townPic = createGraphics(width, height); let g = townPic, c = g.drawingContext, W = width, H = height, sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, css([252, 246, 230])); sky.addColorStop(1, css([244, 226, 190])); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    g.noStroke(); g.fill(...KARA, 60); g.ellipse(W - 70, 34, 60, 60); for (let i = 0; i < 26; i++) { let x = W * 0.42 + i * W * 0.026, h = 14 + ((i * 7) % 5) * 5, w = W * 0.024; g.fill(...[REN, BIN, KARA, SORA][(i * 3) % 4], 24); g.rect(x, 60 - h, w, h); g.triangle(x - 3, 60 - h, x + w + 3, 60 - h, x + w / 2, 60 - h - 12); }
    g.fill(...BIN, 30); g.beginShape(); g.vertex(0, H); for (let x = 0; x <= W + 20; x += 20) g.vertex(x, H - 34 - 16 * Math.sin(x / 170) - 8 * Math.sin(x / 61)); g.vertex(W, H); g.endShape(CLOSE);
  }
  image(townPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな家の印）と、操作の説明
  noStroke(); fill(...KARA); rect(31, 31, 20, 15); fill(...REN); triangle(27, 32, 55, 32, 41, 18); fill(...BIN); rect(37, 37, 8, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 64, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 切り紙のような 1 枚の紙（ttl = 見出し）
  noStroke(); fill(...INK, 30); rect(x + 4, y + 5, w, h, 12); fill(...PANEL); rect(x, y, w, h, 12);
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
// ---- 統計の小さな道具（相関、ばらつき、正規分布、ハッシュ）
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
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
// ---- 連立方程式
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(250, 243, 228); rect(g.x, g.y, g.w, g.h, 4);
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
// ---- 絵の道具：町の人とロボット。Side = 横から（(x, y) = 足もと、s = 高さ）、Top = 上から（k = 1 m のピクセル数、th = 向き）
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。dir = −1 左向き、1 右向き、0 正面、gait = 足の動き
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.1, d = dir || 0; col = col || BIN; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.07); line(x - s * 0.045, y - s * 0.3, x - s * 0.055 - q, y - s * 0.03); line(x + s * 0.045, y - s * 0.3, x + s * 0.055 + q, y - s * 0.03);
  noStroke(); fill(...col); quad(x - s * 0.085, y - s * 0.7, x + s * 0.085, y - s * 0.7, x + s * 0.19, y - s * 0.24, x - s * 0.19, y - s * 0.24); fill(...mixCol(col, INK, 0.3)); rect(x - s * 0.1, y - s * 0.715, s * 0.2, s * 0.05, s * 0.02); stroke(...mixCol(col, INK, 0.3)); strokeWeight(s * 0.05); line(x + d * s * 0.03, y - s * 0.62, x + d * s * 0.1 + q * 0.5, y - s * 0.4); noStroke();
  fill(240, 210, 180); ellipse(x, y - s * 0.84, s * 0.25, s * 0.26); fill(84, 60, 50); arc(x - d * s * 0.015, y - s * 0.86, s * 0.28, s * 0.27, Math.PI, 2 * Math.PI); fill(...INK); ellipse(x + d * s * 0.05 - s * 0.035, y - s * 0.83, s * 0.022, s * 0.03); ellipse(x + d * s * 0.05 + s * 0.035, y - s * 0.83, s * 0.022, s * 0.03);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：からし色のポストのような形に、葉っぱのアンテナ。lit = むねの明かり 0〜1
  let d = dir || 0, w = s * 0.5; if (lit === undefined) lit = 0.6; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.62, s * 0.08); fill(...INK); ellipse(x - w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); ellipse(x + w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); stroke(...INK); strokeWeight(s * 0.022); line(x, y - s * 0.86, x, y - s * 0.96); noStroke(); fill(...BIN); push(); translate(x, y - s * 0.96); rotate(-0.5); ellipse(s * 0.05, 0, s * 0.12, s * 0.06); pop();
  fill(...KARA); rect(x - w / 2, y - s * 0.86, w, s * 0.76, w * 0.42, w * 0.42, s * 0.05, s * 0.05); fill(...mixCol(KARA, INK, 0.18)); rect(x - w / 2, y - s * 0.4, w, s * 0.035); fill(...PANEL); rect(x - w * 0.36 + d * w * 0.06, y - s * 0.74, w * 0.72, s * 0.27, s * 0.09); fill(...INK); ellipse(x + d * w * 0.14 - w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); ellipse(x + d * w * 0.14 + w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); fill(...mixCol(mixCol(KARA, INK, 0.45), [255, 246, 190], lit)); ellipse(x, y - s * 0.27, s * 0.1, s * 0.1); stroke(...mixCol(KARA, INK, 0.25)); strokeWeight(s * 0.05); line(x - w * 0.5, y - s * 0.36, x - w * 0.62, y - s * 0.22); line(x + w * 0.5, y - s * 0.36, x + w * 0.62, y - s * 0.22); noStroke();
}
function personTop(x, y, th, k, col, gait) {   // 上から見た人
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.5 * k, 0.5 * k); rotate(th); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(...INK); ellipse(q, -0.09 * k, 0.22 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.22 * k, 0.1 * k); } fill(...(col || BIN)); ellipse(0, 0, 0.3 * k, 0.52 * k); fill(84, 60, 50); ellipse(0, 0, 0.25 * k, 0.25 * k); fill(240, 210, 180); arc(0.02 * k, 0, 0.24 * k, 0.22 * k, -1.1, 1.1, CHORD); pop();
}
function robotTop(x, y, th, k) {         // 上から見たロボット
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.62 * k, 0.62 * k); rotate(th); fill(...INK); rect(-0.2 * k, -0.31 * k, 0.4 * k, 0.62 * k, 0.06 * k); fill(...KARA); rect(-0.26 * k, -0.25 * k, 0.52 * k, 0.5 * k, 0.16 * k); fill(...PANEL); rect(0.04 * k, -0.17 * k, 0.17 * k, 0.34 * k, 0.06 * k); fill(...INK); ellipse(0.14 * k, -0.08 * k, 0.05 * k, 0.07 * k); ellipse(0.14 * k, 0.08 * k, 0.05 * k, 0.07 * k); fill(...BIN); ellipse(-0.1 * k, 0, 0.14 * k, 0.08 * k); pop();
}
function sayTag(s, x, y, col, bgc) {      // ふきだし。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 20; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...INK, 26); rect(x - w / 2 + 2, y - 28, w, 24, 12); fill(...(bgc || [255, 255, 252])); rect(x - w / 2, y - 31, w, 25, 12); triangle(x - 6, y - 8, x + 6, y - 8, x, y); say(s, x, y - 14, col || INK, 13, CENTER);
}
// ---- 点線と矢印
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? REND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
