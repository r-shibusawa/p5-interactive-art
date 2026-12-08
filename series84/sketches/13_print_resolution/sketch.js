// ============================================
// 13 印刷する大きさ ─ 画面の絵は「画素の数」でできている。印刷では 1 インチ（25.4 mm）に何画素ならべるか（dpi）で、紙の上の大きさが決まる。
// 画素の数 = 紙の長さ（mm）÷ 25.4 × dpi。同じ絵を 4 倍の大きさの createGraphics で描き直すと、拡大してもなめらか。
// そのとき線の太さも 4 倍にしないと、紙の上で線だけ細くなってしまう（W で切りかえてくらべる）
// ← → 紙の大きさ / ↑↓ dpi / W 線の太さを合わせる ⇔ そのまま / マウス 拡大する場所 / N 新しい絵 / S 4 倍の絵を保存
// ============================================

const AW13 = 400, AH13 = 300, K13 = 4;    // ★ 画面の絵の大きさと、描き直す倍率
const PAPERS13 = [['A6', 105, 148], ['A5', 148, 210], ['A4', 210, 297], ['A3', 297, 420]];   // ★ 紙（mm）
const DPIS13 = [72, 150, 300, 600];       // ★ dpi の候補
let papI = 2, dpiI = 2, match13 = true, seed13 = 13, small13 = null, large13 = null, zx13 = 0.5, zy13 = 0.5;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  small13 = createGraphics(AW13, AH13); small13.pixelDensity(1);
  large13 = createGraphics(AW13 * K13, AH13 * K13); large13.pixelDensity(1);   // 1600 × 1200 画素
  redraw13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function pxFor(mm, dpi) { return Math.round((mm / 25.4) * dpi); }   // 紙の長さ → 画素の数
function mmFor(px, dpi) { return (px / dpi) * 25.4; }               // 画素の数 → 紙の長さ
function paintArt(g, k, matchW) {         // 同じ絵を k 倍の大きさで。座標はすべて k 倍。線の太さは matchW なら k 倍
  seedRng(seed13); let sw = (w) => (matchW ? w * k : w);
  g.background(249, 245, 236); g.noFill();
  for (let i = 0; i < 9; i++) { g.stroke(17, 120, 120); g.strokeWeight(sw(1)); g.circle(k * 140, k * 150, k * (30 + i * 22)); }
  g.stroke(171, 50, 118); g.strokeWeight(sw(0.6));
  for (let i = 0; i < 40; i++) { let a = rnd() * Math.PI * 2, r = 60 + rnd() * 80; g.line(k * 290, k * 120, k * (290 + r * Math.cos(a)), k * (120 + r * Math.sin(a))); }
  g.stroke(27, 26, 31); g.strokeWeight(sw(2)); g.line(k * 20, k * 270, k * 380, k * 270);
  g.noStroke(); g.fill(27, 26, 31); g.textSize(k * 9); g.text('seed ' + seed13 + '  ' + AW13 * k + ' x ' + AH13 * k, k * 20, k * 290);
}
function redraw13() { paintArt(small13, 1, true); paintArt(large13, K13, match13); }

function draw() {
  paperBoard();
  hudTitle('印刷する大きさ：画素の数 = 紙の長さ ÷ 25.4 × dpi', '← → 紙の大きさ　↑↓ dpi　W 線の太さを合わせる ⇔ そのまま　マウス 拡大する場所　N 新しい絵　S 4 倍の絵を保存');
  let ax = 30, ay = 110;
  image(small13, ax, ay); stroke(...LINEC); noFill(); rect(ax, ay, AW13, AH13);
  if (mouseX > ax && mouseX < ax + AW13 && mouseY > ay && mouseY < ay + AH13) { zx13 = (mouseX - ax) / AW13; zy13 = (mouseY - ay) / AH13; }
  let cw = 50, ch = 40, sx = clampv(zx13 * AW13 - cw / 2, 0, AW13 - cw), sy = clampv(zy13 * AH13 - ch / 2, 0, AH13 - ch);
  stroke(...MAG); strokeWeight(1.5); rect(ax + sx, ay + sy, cw, ch);
  note('画面の絵（' + AW13 + ' × ' + AH13 + ' 画素）', ax, ay + AH13 + 22, INK, 14);
  // ---- 拡大のくらべっこ：1 倍の絵を 6 倍に引きのばす ⇔ 4 倍で描き直した絵を 1.5 倍に
  let zy = ay + AH13 + 50, zw = 300, zh = 240;
  noSmooth(); image(small13, ax, zy, zw, zh, sx, sy, cw, ch); smooth();
  image(large13, ax + zw + 20, zy, zw, zh, sx * K13, sy * K13, cw * K13, ch * K13);
  stroke(...LINEC); noFill(); rect(ax, zy, zw, zh); rect(ax + zw + 20, zy, zw, zh);
  note('1 倍の絵を引きのばす（ギザギザ）', ax, zy + zh + 20, RUST, 13);
  note('4 倍で描き直す（' + (match13 ? '線も 4 倍の太さ' : '線の太さはそのまま → 細すぎる') + '）', ax + zw + 20, zy + zh + 20, match13 ? TEAL : RUST, 13);
  // ---- 右：紙と dpi の表
  let rx = 680, P = PAPERS13[papI], dpi = DPIS13[dpiI], W = pxFor(P[1], dpi), H = pxFor(P[2], dpi);
  panelBox(rx, ay, 560, 260);
  note(P[0] + '（' + P[1] + ' × ' + P[2] + ' mm）を ' + dpi + ' dpi で印刷するには', rx + 18, ay + 34, INK, 16);
  note(W + ' × ' + H + ' 画素', rx + 18, ay + 80, TEAL, 32);
  note('= ' + P[1] + ' ÷ 25.4 × ' + dpi + '　,　' + P[2] + ' ÷ 25.4 × ' + dpi + '（四捨五入）', rx + 18, ay + 108, DIMC, 13);
  note('画像のデータ量 ≈ ' + ((W * H * 4) / 1048576).toFixed(1) + ' MB（1 画素 = 赤緑青と透明度の 4 バイト）', rx + 18, ay + 138, INK, 14);
  note('画面の ' + AW13 + ' 画素をそのまま印刷すると、幅 ' + mmFor(AW13, dpi).toFixed(1) + ' mm にしかならない', rx + 18, ay + 168, INK, 14);
  note('4 倍（' + AW13 * K13 + ' 画素）なら幅 ' + mmFor(AW13 * K13, dpi).toFixed(1) + ' mm', rx + 18, ay + 194, INK, 14);
  note('写真やポスターは 300 dpi、遠くから見る大きなものは 150 dpi くらいがよく使われる', rx + 18, ay + 232, DIMC, 12);
  // 線の太さの図：1 画素の線は、紙の上で何 mm？
  let ly = ay + 300; panelBox(rx, ly, 560, 220);
  note('1 画素の線の、紙の上の太さ（mm）', rx + 18, ly + 30, INK, 15);
  DPIS13.forEach((d, k) => {
    let mm = mmFor(1, d), y = ly + 62 + k * 36; note(d + ' dpi', rx + 18, y + 5, k === dpiI ? INK : DIMC, 14);
    noStroke(); fill(...(k === dpiI ? MAG : DIMC)); rect(rx + 110, y - 8, (mm / 0.4) * 300, 14);
    note(mm.toFixed(3) + ' mm', rx + 120 + (mm / 0.4) * 300, y + 5, DIMC, 13);
  });
  note('dpi を上げると同じ線が細くなる → 画素を増やしたら、線の太さも同じ割合で増やす', rx + 18, ly + 206, DIMC, 12);
  note('S で ' + AW13 * K13 + ' × ' + AH13 * K13 + ' の絵を保存（300 dpi で幅 ' + mmFor(AW13 * K13, 300).toFixed(0) + ' mm）', rx, 760, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) papI = Math.min(PAPERS13.length - 1, papI + 1);
  if (key === LEFT_ARROW) papI = Math.max(0, papI - 1);
  if (key === UP_ARROW) dpiI = Math.min(DPIS13.length - 1, dpiI + 1);
  if (key === DOWN_ARROW) dpiI = Math.max(0, dpiI - 1);
  if (key === 'w' || key === 'W') { match13 = !match13; redraw13(); }
  if (key === 'n' || key === 'N') { seed13++; redraw13(); }
  if (key === 's' || key === 'S') saveCanvas(large13.elt, 'print_' + seed13, 'png');
  return false;
}

// やってみよう
// 1. A4 を 300 dpi で印刷するには何画素いる？ 自分の画面は何画素？
// 2. W で線の太さを「そのまま」にすると、右の拡大で線はどう見える？ 紙ではどうなる？
// 3. ★ K13 を 8 にすると、保存される絵の大きさは？ データ量は何倍？
// 4. 自分の作品を、ポスター（A3、150 dpi）で印刷するには、何倍で描き直せばよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('A4（210 × 297 mm）を 300 dpi → 2480 × 3508 画素', pxFor(210, 300) === 2480 && pxFor(297, 300) === 3508);
  check('1 インチ = 25.4 mm：300 dpi で 300 画素 = 25.4 mm、72 dpi で 1 画素 ≈ 0.3528 mm', near(mmFor(300, 300), 25.4, 1e-12) && near(mmFor(1, 72), 0.3527777777777778, 1e-12));
  let rt = true; for (let d of DPIS13) for (let mm = 10; mm <= 420; mm += 7) if (Math.abs(mmFor(pxFor(mm, d), d) - mm) > (25.4 / d) / 2 + 1e-9) rt = false;
  check('mm → 画素（四捨五入）→ mm の往復のずれは半画素ぶん以内', rt);
  let g = createGraphics(AW13 * 2, AH13 * 2); g.pixelDensity(1);
  check('2 倍の createGraphics は、幅も高さもちょうど 2 倍の画素（' + g.width + ' × ' + g.height + '）', g.width === 2 * AW13 && g.height === 2 * AH13);
  g.remove();
  let w1 = 2, k = 4;
  check('線の太さを k 倍にすると、紙の上の太さ（k 倍の dpi で印刷）は同じ', near(mmFor(w1, 75), mmFor(w1 * k, 75 * k), 1e-12) && !near(mmFor(w1, 75), mmFor(w1, 75 * k), 1e-6));
  let prop = true; for (let mm = 20; mm <= 420; mm += 10) for (let d of [72, 150, 300]) if (Math.abs(pxFor(mm, 2 * d) - 2 * pxFor(mm, d)) > 1) prop = false;
  check('画素の数は dpi に比例：dpi を 2 倍にすると、画素も 2 倍（四捨五入で ±1）', prop);
  reportSelfTest();
}

// ==================================================
// ここから下は「画材の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（画材店：生成りの紙に墨の文字。差し色は OKLCH で同じ明るさ L = 0.52 にそろえた青緑と赤紫）
const PAPER = [249, 245, 236];           // 背景（生成りの紙）
const INK = [27, 26, 31];                // 文字（墨）
const TEAL = [17, 120, 120], MAG = [171, 50, 118];        // 差し色（どちらも OKLab の L = 0.52）
const OCHRE = [227, 173, 75], RUST = [185, 72, 52], LEAF = [65, 134, 70];
const DIMC = [104, 97, 87], PANEL = [255, 252, 246], LINEC = [214, 206, 190];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function paperBoard() { background(...PAPER); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
