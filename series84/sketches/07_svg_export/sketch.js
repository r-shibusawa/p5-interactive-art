// ============================================
// 07 ベクターで書き出す ─ 描いた線を「点の列」のまま、SVG（ベクター形式の画像）の文字列として自分で組み立てて保存する。
// 線 1 本 = <polyline points="x,y x,y …"/> 1 つ。PNG（ラスター = 画素の並び）は拡大するとギザギザになるが、SVG は何倍にしてもなめらか。
// 右下の拡大で、同じ場所を PNG と SVG でくらべる（ペンで紙に描く機械＝プロッタはシリーズ 81 の 01 へ）
// マウス 拡大する場所 / ↑↓ 線の数 / ← → 線の太さ / N 新しい絵 / V SVG を保存 / S PNG を保存
// ============================================

const COUNTS7 = [40, 80, 140, 220];       // ★ 線の数の候補
const WEIGHTS7 = [0.8, 1.5, 2.5];         // ★ 線の太さの候補
const INKS7 = ['#1b1a1f', '#117878', '#ab3276'];   // ★ ペンの色（墨・青緑・赤紫）
const AW7 = 720, AH7 = 520, ZOOM7 = 6;
let cntI = 1, wI = 1, seed7 = 11, lines7 = [], svg7 = '', art7 = null, png7 = null, zx7 = 300, zy7 = 260;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  art7 = createGraphics(AW7, AH7); art7.pixelDensity(1);
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function flowLines(sd, count, w) {        // なめらかなノイズの向きにそって流れる線（点の列）を count 本
  seedRng(sd); let out = [];
  for (let k = 0; k < count; k++) {
    let x = rndRange(20, AW7 - 20), y = rndRange(20, AH7 - 20), pts = [[x, y]], steps = 30 + rndInt(90), col = INKS7[rnd() < 0.6 ? 0 : 1 + rndInt(2)];
    for (let s = 0; s < steps; s++) {
      let a = 4 * Math.PI * vnoise2(x / 190, y / 190, sd);
      x += 4 * Math.cos(a); y += 4 * Math.sin(a);
      if (x < 10 || x > AW7 - 10 || y < 10 || y > AH7 - 10) break;
      pts.push([x, y]);
    }
    if (pts.length >= 2) out.push({ pts, col, w });
  }
  return out;
}
function lenOf(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
function rebuild() {
  lines7 = flowLines(seed7, COUNTS7[cntI], WEIGHTS7[wI]);
  svg7 = svgOf(lines7, AW7, AH7, '#f9f5ec');
  art7.background(249, 245, 236); art7.noFill();
  for (let ln of lines7) { art7.stroke(ln.col); art7.strokeWeight(ln.w); art7.beginShape(); for (let p of ln.pts) art7.vertex(p[0], p[1]); art7.endShape(); }
  let lg = lines7.reduce((a, b) => (b.pts.length > a.pts.length ? b : a)), mid = lg.pts[Math.floor(lg.pts.length / 2)]; zx7 = mid[0]; zy7 = mid[1];   // 拡大の場所：いちばん長い線のまん中
  png7 = null; art7.elt.toBlob((b) => { png7 = b ? b.size : -1; }, 'image/png');   // PNG の大きさ（あとで届く）
}

function draw() {
  paperBoard();
  hudTitle('ベクターで書き出す：線を SVG の文字列として組み立てて保存', 'マウス 拡大する場所　↑↓ 線の数　← → 線の太さ　N 新しい絵　V SVG を保存　S PNG を保存');
  let ax = 30, ay = 110;
  image(art7, ax, ay); stroke(...LINEC); noFill(); rect(ax, ay, AW7, AH7);
  if (mouseX > ax && mouseX < ax + AW7 && mouseY > ay && mouseY < ay + AH7) { zx7 = mouseX - ax; zy7 = mouseY - ay; }
  let zw = 230 / ZOOM7, zh = 150 / ZOOM7, sx = clampv(zx7 - zw / 2, 0, AW7 - zw), sy = clampv(zy7 - zh / 2, 0, AH7 - zh);
  stroke(...MAG); strokeWeight(1.5); rect(ax + sx, ay + sy, zw, zh);
  // ---- 右上：数字と、SVG の中身（はじめの数行）
  let rx = 780, bytes = new Blob([svg7]).size, total = sumOf(lines7.map((l) => lenOf(l.pts)));
  panelBox(rx, ay, 470, 150);
  note('線の数 ' + lines7.length + ' 本（<polyline> ' + countOf(svg7, '<polyline') + ' 個）', rx + 16, ay + 30, INK, 16);
  note('総延長 ' + Math.round(total) + ' px（1 px = 0.25 mm なら ' + (total * 0.25 / 1000).toFixed(1) + ' m のペンの線）', rx + 16, ay + 58, INK, 14);
  note('SVG の大きさ ' + (bytes / 1024).toFixed(1) + ' KB（文字 ' + svg7.length + ' 字）', rx + 16, ay + 88, TEAL, 16);
  note('PNG の大きさ ' + (png7 === null ? '計算中…' : png7 < 0 ? '?' : (png7 / 1024).toFixed(1) + ' KB') + '（' + AW7 + ' × ' + AH7 + ' 画素、圧縮あり）', rx + 16, ay + 116, RUST, 16);
  note('SVG は線が増えるほど大きく、PNG は画素の数でほぼ決まる', rx + 16, ay + 140, DIMC, 12);
  panelBox(rx, ay + 165, 470, 205);
  textFont('monospace'); let rows = svg7.split('\n').slice(0, 6).concat(['…', '</svg>']);
  noStroke(); fill(...INK); textSize(11); textAlign(LEFT, BASELINE);
  rows.forEach((r, i) => text(r.length > 74 ? r.slice(0, 72) + '…' : r, rx + 12, ay + 188 + i * 24));
  textFont('sans-serif');
  // ---- 右下：拡大のくらべっこ（左 = PNG を拡大、右 = SVG を拡大して描き直す）
  let zy = 500, zbw = 230, zbh = 150;
  let crop = art7.get(Math.floor(sx), Math.floor(sy), Math.ceil(zw), Math.ceil(zh));
  noSmooth(); image(crop, rx, zy, zbw, zbh); smooth();
  stroke(...LINEC); noFill(); rect(rx, zy, zbw, zbh);
  let ctx = drawingContext; ctx.save(); ctx.beginPath(); ctx.rect(rx + 240, zy, zbw, zbh); ctx.clip();
  noStroke(); fill(...PAPER); rect(rx + 240, zy, zbw, zbh);
  push(); translate(rx + 240 - sx * ZOOM7, zy - sy * ZOOM7); scale(ZOOM7); noFill();
  for (let ln of lines7) { stroke(ln.col); strokeWeight(ln.w); polyline(ln.pts); }
  pop(); ctx.restore(); stroke(...LINEC); noFill(); rect(rx + 240, zy, zbw, zbh);
  note('PNG（ラスター）を ' + ZOOM7 + ' 倍', rx, zy + zbh + 20, RUST, 14); note('SVG（ベクター）を ' + ZOOM7 + ' 倍', rx + 240, zy + zbh + 20, TEAL, 14);
  note('ベクターは「線の形」を覚えているので、拡大しても描き直せる', rx, zy + zbh + 44, DIMC, 13);
  note('種 ' + seed7 + '　V で SVG を保存すると、ブラウザやイラストのソフトで開ける', ax, ay + AH7 + 30, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { cntI = Math.min(COUNTS7.length - 1, cntI + 1); rebuild(); }
  if (key === DOWN_ARROW) { cntI = Math.max(0, cntI - 1); rebuild(); }
  if (key === RIGHT_ARROW) { wI = Math.min(WEIGHTS7.length - 1, wI + 1); rebuild(); }
  if (key === LEFT_ARROW) { wI = Math.max(0, wI - 1); rebuild(); }
  if (key === 'n' || key === 'N') { seed7 = (seed7 * 5 + 3) % 9973; rebuild(); }
  if (key === 'v' || key === 'V') downloadText(svg7, 'flow_lines_' + seed7 + '.svg', 'image/svg+xml');
  if (key === 's' || key === 'S') saveCanvas(art7.elt, 'flow_lines_' + seed7, 'png');
  return false;
}

// やってみよう
// 1. V で保存した SVG をテキストエディタで開こう。上に出ている文字と同じものが入っている
// 2. 線の数を増やすと、SVG と PNG の大きさはそれぞれどう変わる？
// 3. SVG の stroke="#117878" を書きかえて、ブラウザで開き直すと？
// 4. 拡大のくらべっこで、細い線（← で太さ 0.8）はどちらがきれい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ls = flowLines(5, 60, 1.5), s = svgOf(ls, AW7, AH7, '#ffffff');
  check('SVG の文字列には線 1 本につき <polyline> がちょうど 1 つ（' + ls.length + ' 本）', ls.length >= 50 && countOf(s, '<polyline') === ls.length);
  check('SVG の文字列は <svg で始まり </svg> で終わり、<svg は 1 回だけ', s.startsWith('<svg') && s.endsWith('</svg>') && countOf(s, '<svg') === 1 && countOf(s, '</svg>') === 1);
  let e = svgOf([], 100, 80);
  check('線が 0 本でも正しい形（<polyline> 0 個、<svg … </svg>）', countOf(e, '<polyline') === 0 && e.startsWith('<svg') && e.endsWith('</svg>'));
  let back = [], re = /points="([^"]*)"/g, m; while ((m = re.exec(s))) back.push(m[1].split(' ').map((q) => q.split(',').map(Number)));
  let maxErr = 0; ls.forEach((l, i) => l.pts.forEach((p, j) => { maxErr = Math.max(maxErr, Math.abs(p[0] - back[i][j][0]), Math.abs(p[1] - back[i][j][1])); }));
  check('SVG から読み戻した点は元の点と 0.005 px 以内（小数 2 けたに丸めた）', back.length === ls.length && maxErr <= 0.005 + 1e-9);
  check('同じ種なら同じ SVG、ちがう種ならちがう SVG', svgOf(flowLines(5, 60, 1.5), AW7, AH7) === svgOf(flowLines(5, 60, 1.5), AW7, AH7) && svgOf(flowLines(5, 60, 1.5), AW7, AH7) !== svgOf(flowLines(6, 60, 1.5), AW7, AH7));
  check('どの線も画面の中（10 px の余白の内側）', ls.every((l) => l.pts.every((p) => p[0] >= 10 && p[0] <= AW7 - 10 && p[1] >= 10 && p[1] <= AH7 - 10)));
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
// ---- 自作のなめらかなノイズ（値ノイズ）。格子点ごとに種つきの値を決め、あいだを 3t² − 2t³ でなめらかにつなぐ。値は 0〜1
function hash01(i, s) {                // 整数 i と種 s → 0〜1（同じ入力なら必ず同じ値）
  let t = (Math.imul(i | 0, 0x9e3779b1) ^ Math.imul((s | 0) + 0x632be5ab, 0x85ebca6b)) >>> 0;
  t = Math.imul(t ^ (t >>> 16), 0x7feb352d); t = Math.imul(t ^ (t >>> 15), 0x846ca68b);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}
function vnoise1(x, s) { let i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (1 - u) * hash01(i, s) + u * hash01(i + 1, s); }
function vnoise2(x, y, s) {
  let i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  let h = (a, b) => hash01(a ^ Math.imul(b, 0x27d4eb2d), s);
  return (1 - v) * ((1 - u) * h(i, j) + u * h(i + 1, j)) + v * ((1 - u) * h(i, j + 1) + u * h(i + 1, j + 1));
}
// ---- SVG（ベクター）の文字列を自分で組み立てる。線 1 本 = <polyline> 1 つ
function numS(v) { return (Math.round(v * 100) / 100).toString(); }
function svgOf(lines, w, h, bg) {       // lines = [{ pts: [[x, y], …], col: '#rrggbb', w: 太さ }]
  let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">\n';
  if (bg) s += '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="' + bg + '"/>\n';
  for (let ln of lines) s += '<polyline points="' + ln.pts.map((p) => numS(p[0]) + ',' + numS(p[1])).join(' ') + '" fill="none" stroke="' + ln.col + '" stroke-width="' + numS(ln.w) + '" stroke-linecap="round" stroke-linejoin="round"/>\n';
  return s + '</svg>';
}
function countOf(s, sub) { let n = 0, k = s.indexOf(sub); while (k >= 0) { n++; k = s.indexOf(sub, k + sub.length); } return n; }
function downloadText(s, name, mime) {  // 文字列をファイルとして保存（Blob とリンク）
  let a = document.createElement('a'), url = URL.createObjectURL(new Blob([s], { type: mime || 'text/plain' }));
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
