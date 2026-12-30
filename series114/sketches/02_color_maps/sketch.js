// ============================================
// 02 色で量を見せる ─ なめらかな丘の高さを、5 つの色の並びでぬる。丘に段はないのに、虹色だと、ない所に境目が見える。
// 色を CIELAB（明るさ L* と、色みの a*・b*）に直し、となりどうしの色の差 ΔE（いちばん簡単な式：3 つの差の 2 乗和の平方根）を調べる。差が急に大きい所が「偽の境目」。
// 1〜5 色の並び　E 偽の境目の印　G 明るさだけで見る　N 新しい丘　マウス：その場所の値　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const MAPS02 = ['明るさが一方向', '灰色', '虹色', 'まん中から二方向', '段を植えた並び'];
const STOPS02 = [[22, 28, 66], [38, 88, 116], [96, 152, 104], [226, 190, 104], [253, 246, 220]];   // ★ 1 の並びの、とちゅうの色
const PLANT02 = [0.3, 0.7];              // 5 に植えた、色が急にとぶ所
const EDGE02 = 1.2;                      // ★ ふだんの差（中央値）の何倍で「偽の境目」と呼ぶか（この教材で決めた数）
let tab02 = [], sel02 = 0, marks02 = true, gray02 = false, seed02 = 1, clock02 = 0, hill02 = null, img02 = [], dirty02 = true;
const NX02 = 240, NY02 = 150;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); tab02 = tab02.length ? tab02 : rangeN(5).map(table02); img02 = rangeN(5).map(() => createImage(NX02, NY02)); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { seed02 = 1; sel02 = 0; marks02 = true; gray02 = false; clock02 = 0; hill02 = makeHill02(seed02); dirty02 = true; }

// ---- 画面の色（sRGB）→ CIELAB（D65 の白）と、その逆
function toLab02(c) {
  let l = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }), f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  let x = f((0.4124564 * l[0] + 0.3575761 * l[1] + 0.1804375 * l[2]) / 0.95047), y = f(0.2126729 * l[0] + 0.7151522 * l[1] + 0.072175 * l[2]), z = f((0.0193339 * l[0] + 0.119192 * l[1] + 0.9503041 * l[2]) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function fromLab02(q) {
  let fy = (q[0] + 16) / 116, g = (t) => (t * t * t > 216 / 24389 ? t * t * t : (116 * t - 16) / (24389 / 27)), X = 0.95047 * g(fy + q[1] / 500), Y = g(fy), Z = 1.08883 * g(fy - q[2] / 200);
  return [3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z, -0.969266 * X + 1.8760108 * Y + 0.041556 * Z, 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z].map((v) => { v = clampv(v, 0, 1); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); });
}
function dE02(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }

// ---- 色の並び：256 色の CIELAB の表
function evenPath02(stops) {             // とちゅうの色を CIELAB で結び、となりとの差がどこも同じになるように並べ直す
  let P = stops.map(toLab02), cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dE02(P[i], P[i - 1])); let tot = cum[cum.length - 1];
  return (t) => { let s = clampv(t, 0, 1) * tot, i = 1; while (i < P.length - 1 && cum[i] < s) i++; return mixCol(P[i - 1], P[i], (s - cum[i - 1]) / (cum[i] - cum[i - 1])); };
}
function hueRgb02(h) { return [0, 2, 4].map((k) => { let q = (h / 60 + 6 - k) % 6; q = Math.min(q, 6 - q); return 255 * clampv(2 - q, 0, 1); }); }   // 色相 h 度の、いちばんあざやかな色
function table02(k) {
  let one = evenPath02(STOPS02), f = one; if (k === 1) f = (t) => [100 * t, 0, 0]; if (k === 2) f = (t) => toLab02(hueRgb02(240 * (1 - t)));
  if (k === 3) { let a = evenPath02([[36, 80, 148], [246, 240, 224]]), b = evenPath02([[246, 240, 224], [168, 52, 44]]); f = (t) => (t < 0.5 ? a(2 * t) : b(2 * t - 1)); }
  if (k === 4) f = (t) => one(0.8 * t + sumOf(PLANT02.map((p) => (t > p ? 0.1 : 0))));   // なめらかな並びに、2 か所だけ段をつける
  return rangeN(256).map((i) => f(i / 255));
}
function steps02(tab) { return rangeN(255).map((i) => dE02(tab[i], tab[i + 1])); }
function edges02(tab) {                  // 偽の境目：差が中央値の EDGE02 倍をこえる山の、位置（0〜1）
  let d = steps02(tab), m = d.slice().sort((a, b) => a - b)[127], out = []; for (let i = 0; i < 255; i++) { if (d[i] <= EDGE02 * m) continue; let j = i, b = i; while (j < 255 && d[j] > EDGE02 * m) { if (d[j] > d[b]) b = j; j++; } out.push((b + 0.5) / 255); i = j; } return out;
}
function monoL02(tab) { return tab.every((q, i) => !i || q[0] > tab[i - 1][0]); }

function makeHill02(s) {                 // なめらかな丘：広い山の足し算（段は 1 つもない）
  seedRng(900 + s); let b = rangeN(12).map(() => [rnd(), rnd(), rndRange(0.1, 0.24), rndRange(0.4, 1) * (rnd() < 0.3 ? -0.6 : 1)]), h = new Float64Array(NX02 * NY02), lo = 1e9, hi = -1e9;
  for (let j = 0; j < NY02; j++) for (let i = 0; i < NX02; i++) { let v = 0; for (let q of b) { let dx = i / NX02 - q[0], dy = (j / NY02 - q[1]) * 0.7; v += q[3] * Math.exp(-(dx * dx + dy * dy) / (2 * q[2] * q[2])); } h[j * NX02 + i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let i = 0; i < h.length; i++) h[i] = (h[i] - lo) / (hi - lo); return h;
}
function paint02() {                     // 5 つの並びで丘をぬる（値や設定が変わったときだけ）
  tab02.forEach((tab, k) => { let rgb = tab.map((q) => fromLab02(gray02 ? [q[0], 0, 0] : q)), im = img02[k]; im.loadPixels(); for (let i = 0; i < hill02.length; i++) { let c = rgb[Math.round(hill02[i] * 255)], o = i * 4; im.pixels[o] = c[0]; im.pixels[o + 1] = c[1]; im.pixels[o + 2] = c[2]; im.pixels[o + 3] = 255; } im.updatePixels(); }); dirty02 = false;
}

function draw() {
  let dt = frameSec(); if (autoOn) { clock02 += dt; let k = [0, 2, 1, 3, 4][Math.floor(clock02 / 3.2) % 5], g = Math.floor(clock02 / 16) % 2 === 1; sel02 = k; if (g !== gray02) { gray02 = g; dirty02 = true; } } if (dirty02) paint02();
  yoruBg(); hudTitle('色で量を見せる', '1〜5 色の並び　E 偽の境目の印　G 明るさだけで見る　N 新しい丘　マウス その場所の値　A 自動　R はじめから　S 画像を保存'); drawChips(MAPS02, sel02, 30, 84);
  let x = 30, y = 120, th = 92, w = Math.min(width * 0.58, (height - 296) * 1.6), h = w / 1.6, tw = (w - 48) / 5, found = edges02(tab02[sel02]); sheet(x - 6, y - 6, w + 12, h + 12); image(img02[sel02], x, y, w, h);
  if (marks02 && found.length) { let c = drawingContext, sx = w / NX02, sy = h / NY02; c.fillStyle = css(gray02 ? ENJI : [20, 20, 20], 0.75); for (let j = 1; j < NY02; j++) for (let i = 1; i < NX02; i++) { let v = hill02[j * NX02 + i], a = hill02[j * NX02 + i - 1], b = hill02[(j - 1) * NX02 + i]; for (let e of found) if ((v - e) * (a - e) < 0 || (v - e) * (b - e) < 0) c.fillRect(x + i * sx, y + j * sy, 1.7, 1.7); } }
  let ry = y + h + 24, bw = w, n = 128; for (let i = 0; i < n; i++) { noStroke(); let q = tab02[sel02][Math.round((i * 255) / (n - 1))]; fill(...fromLab02(gray02 ? [q[0], 0, 0] : q)); rect(x + (bw * i) / n, ry, bw / n + 1, 20); }
  say('低い', x, ry + 37, DIMY, 13); say('高い', x + w, ry + 37, DIMY, 13, RIGHT); if (marks02) for (let e of found) say('▲', x + bw * e, ry + 36, [236, 196, 110], 14, CENTER);
  if (inBox(mouseX, mouseY, [x, y, w, h])) { let v = hill02[Math.min(NY02 - 1, Math.floor(((mouseY - y) / h) * NY02)) * NX02 + Math.min(NX02 - 1, Math.floor(((mouseX - x) / w) * NX02))]; stroke(...HOSHI); strokeWeight(2); line(x + bw * v, ry - 5, x + bw * v, ry + 25); say('高さ ' + fmtN(v), x + w / 2, ry + 37, HOSHI, 13, CENTER); }
  let ty = ry + 48; for (let k = 0; k < 5; k++) { let X = x + k * (tw + 12), H = Math.min(th, height - 40 - ty); image(img02[k], X, ty, tw, H, 0, 0, NX02, NY02); noFill(); stroke(...(k === sel02 ? BRASS : [70, 84, 116])); strokeWeight(k === sel02 ? 4 : 1); rect(X, ty, tw, H); say(k + 1, X + 8, ty + 18, HOSHI, 14); }
  let px = x + w + 30, pw = width - px - 30, ph = height - 166; sheet(px, y - 6, pw, ph, '明るさと、となりとの差'); let xs = rangeN(256).map((i) => i / 255), L = tab02[sel02].map((q) => q[0]), d = steps02(tab02[sel02]), gh = (ph - 290) / 2, top = Math.max(1.4, Math.min(3, Math.max(...d)) * 1.15);
  let g = { x: px + 46, y: y + 52, w: pw - 66, h: gh, x0: 0, x1: 1, y0: 0, y1: 100 }; plotAxes(g, '', '明るさ L*', [0, 0.5, 1], [0, 50, 100]); drawCurve(g, L, AIZOME, 3, xs);
  let g2 = { x: g.x, y: g.y + gh + 58, w: g.w, h: gh, x0: 0, x1: 1, y0: 0, y1: top }; plotAxes(g2, '値（低い → 高い）', 'となりの色との差 ΔE', [0, 0.5, 1], [0, 1, 2, 3].filter((v) => v <= top)); let med = d.slice().sort((a, b) => a - b)[127]; stroke(...DIMC); strokeWeight(1); line(g2.x, gY(g2, med * EDGE02), g2.x + g2.w, gY(g2, med * EDGE02)); drawCurve(g2, d, ENJI, 3, xs); for (let e of found) { noStroke(); fill(...BRASS); ellipse(gX(g2, e), gY(g2, Math.min(top, d[Math.round(e * 255 - 0.5)])), 11, 11); }
  let yy = g2.y + gh + 58; say('明るさは一方向？　' + (monoL02(tab02[sel02]) ? 'はい' : 'いいえ（行ったり来たり）'), px + 16, yy, monoL02(tab02[sel02]) ? LEAF : ENJI, 15); say('偽の境目　' + found.length + ' か所', px + 16, yy + 25, INK, 15);
  sayBox(['明るさがいつも増え、差もどこも同じ。白黒にしても順番がわかる。', '差は明るさだけ。順番はわかるが、細かい差は見分けにくいことがある。', '差が大きい所と小さい所がある。丘はなめらかなのに、帯の境目が見える。', '0 や平均など、まん中に意味があるときのための並び。まん中が明るい。', '1 の並びに、2 か所だけ段をつけた。計算で、その場所が見つかる。'][sel02], px + 16, yy + 50, pw - 32, DIMC, 13);
  say(gray02 ? '明るさだけの表示（G で色にもどす）' : 'ΔE は、いちばん簡単な式で計算。見え方のすべてではない', 30, height - 14, gray02 ? HOSHI : DIMY, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let c = chipHit(); if (c >= 0) { sel02 = c; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('color-maps', restart02)) return false;
  if (key >= '1' && key <= '5') sel02 = +key - 1; else if (key === 'e' || key === 'E') { marks02 = !marks02; return false; } else if (key === 'g' || key === 'G') { gray02 = !gray02; dirty02 = true; } else if (key === 'n' || key === 'N') { hill02 = makeHill02(++seed02); dirty02 = true; return false; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 3 で G を押そう。いちばん高い所は、白黒でもわかる？
// 2. E で印を消すと、境目はどこに見える？ 計算の場所と合っている？
// 3. ★ STOPS02 の色を、自分の好きな 5 色に。明るさは一方向のまま？
// 4. 気温の「0 度より上か下か」を見せたい。1 と 4 の、どちらがよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; tab02 = rangeN(5).map(table02); let cs = [[0, 0, 0], [255, 255, 255], [190, 138, 48], [18, 26, 46], [10, 200, 90]];
  check('色 → CIELAB → 色 で、元にもどる', cs.every((c) => fromLab02(toLab02(c)).every((v, i) => near(v, c[i], 0.05)))); let wt = toLab02([255, 255, 255]); check('白は L* = 100 で色みなし、黒は L* = 0', near(wt[0], 100, 0.01) && Math.hypot(wt[1], wt[2]) < 0.05 && near(toLab02([0, 0, 0])[0], 0, 1e-9));
  check('1 と 2 の明るさは一方向。虹色はちがう', monoL02(tab02[0]) && monoL02(tab02[1]) && !monoL02(tab02[2])); check('4 の明るさは、まん中までのぼり、そのあと下がる', tab02[3].every((q, i) => !i || (i <= 127 ? q[0] > tab02[3][i - 1][0] : i > 128 ? q[0] < tab02[3][i - 1][0] : true)));
  let cv = (k) => { let d = steps02(tab02[k]); return Math.sqrt(varOf(d)) / meanOf(d); }; check('1 の差はどこもほぼ同じで、偽の境目はない。虹色はばらばら', cv(0) < 0.05 && edges02(tab02[0]).length === 0 && edges02(tab02[1]).length === 0 && cv(2) > 0.3);
  let f = edges02(tab02[4]); check('段を植えた 2 か所が、計算でそのまま見つかる', f.length === 2 && f.every((v, i) => near(v, PLANT02[i], 0.006))); check('虹色には、偽の境目が 2 つ以上見つかる。4 にはない', edges02(tab02[2]).length >= 2 && edges02(tab02[3]).length === 0);
  let h = makeHill02(1), m = 0; for (let j = 0; j < NY02; j++) for (let i = 1; i < NX02; i++) m = Math.max(m, Math.abs(h[j * NX02 + i] - h[j * NX02 + i - 1])); check('丘そのものには段がない（となりの点との差は、いつも 0.05 より小さい）', m < 0.05); reportSelfTest();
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
function yoruBg() {                      // 夜の図書館：うすい本棚の影と、右上のランプの明かり
  background(...YORU); let c = drawingContext; c.save();
  for (let i = 0, x = 0; x < width; i++) { let w = 10 + ((i * 37) % 11), h = 46 + ((i * 53) % 34); c.fillStyle = 'rgba(255,240,210,' + (0.012 + ((i * 29) % 5) * 0.005) + ')'; for (let y = 100; y < height + 90; y += 100) c.fillRect(x, y - h, w - 2, h); x += w; }
  let g = c.createRadialGradient(width * 0.86, -40, 0, width * 0.86, -40, width * 0.6); g.addColorStop(0, 'rgba(250,206,120,0.20)'); g.addColorStop(1, 'rgba(250,206,120,0)'); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...BRASS); rect(0, 18, 12, 28); textWrap(CHAR); fill(...HOSHI); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMY); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(0, 0, 0, 60); rect(x + 4, y + 5, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BRASS); else fill(44, 56, 86); rect(x, y, w, 28, 14); fill(...(i === sel ? INK : HOSHI)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? DIMY : DIMC, 13); say(shown, x + w, y - 13, dark ? HOSHI : INK, 14, RIGHT);
  stroke(...(dark ? [80, 92, 122] : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...BRASS); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ENJI : BRASS)); ellipse(x + w * u, y, 16, 16);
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
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(252, 247, 234); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? [236, 196, 110] : DIMY, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
