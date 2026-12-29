// ============================================
// 15 質感スタジオ ─ つや・粗さ・硬さ・冷たさの 4 つのつまみ。見た目・振動・へこみ・触れた温度・オノマトペが、いっしょに変わる。
// 00〜10 の計算を 1 つにつないだもの。つまみ → 物理の数の対応と、ことばの点数は、この教材で決めた模型。
//   粗さ → 溝の間隔と深さ → 振動の周波数 f = v ÷ λ　　硬さ → E* → へこみ（ヘルツの式）　　冷たさ → 熱浸透率 → 境目の温度
// 画面は手ざわりを出せない。だから、ここにあるのは「手ざわりの設計図」。
// 1〜6 見本　↑↓ つまみをえらぶ　← → 動かす　マウス：面をなでる　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const KN15 = ['つや', '粗さ', '硬さ', '冷たさ'], KE15 = ['gloss', 'rough', 'hard', 'cold'];
const PRE15 = [['川の石', [0.75, 0.12, 0.85, 0.62]], ['毛布', [0.05, 0.42, 0.08, 0.12]], ['やすり', [0.1, 1, 0.8, 0.55]], ['スプーン', [1, 0.02, 1, 1]], ['ゼリー', [0.9, 0.08, 0.02, 0.6]], ['木の皮', [0.08, 0.85, 0.6, 0.3]]];   // ★ 名前と [つや, 粗さ, 硬さ, 冷たさ]
let kn15 = [0, 0, 0, 0], to15 = [0, 0, 0, 0], sel15 = 0, pre15 = 0, clock15 = 0, tile15, word15 = [], az15 = -2.2, rub15 = [0.5, 0.5], v15 = 60, trail15 = [], ph15 = 0, mem15 = '';

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); tile15 = makeBuf(240, 160); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { sel15 = 0; pre15 = 0; kn15 = PRE15[0][1].slice(); to15 = kn15.slice(); clock15 = 0; az15 = -2.2; trail15 = []; mem15 = ''; }
function phys15(k) {                     // つまみ [つや, 粗さ, 硬さ, 冷たさ] → 物理の数
  let lam = mixv(0.4, 4, k[1]), E = Math.pow(10, 4.6 + 1.7 * k[2]), e = Math.pow(10, 1.6 + 2.75 * k[3]), F = 0.5, R = 0.012; return { lam, deep: Math.pow(k[1], 1.5), sharp: mixv(0.1, 0.7, k[2]), E, e, dent: Math.pow((3 * F) / (4 * E * Math.sqrt(R)), 2 / 3) * 1000, temp: contactT(effus(SKINM), 33, e, 23) };   // 間隔 [mm]、深さ、角ばり、E* [Pa]、e、へこみ [mm]、温度 [℃]
}
function goal15(k) { return [-0.95 + 2.2 * k[1], -0.5 + 0.5 * k[2] + 0.6 * k[1], -0.75 + 1.3 * k[0] - 0.3 * k[1], -1 + 1.9 * k[2], -0.5 + 1.1 * k[3]]; }   // つまみ → 5 つの印象の点数
function words15(k, n) {                 // 印象の点数にいちばん近い、2 文字のくり返し（全部しらべる）
  let t = goal15(k), S = MORAS.map(moraScore), L = []; for (let a = 0; a < 67; a++) for (let b = 0; b < 67; b++) { if (a === b || NOUSE.has(a * MORAS.length + b)) continue; let d = 0; for (let i = 0; i < 5; i++) { let q = S[a][i] + SECOND * S[b][i] + FORMS[0][1][i] - t[i]; d += q * q; } if (L.length < n || d < L[n - 1].d) { let p = L.length; while (p > 0 && L[p - 1].d > d) p--; L.splice(p, 0, { w: wordText(MORAS[a], MORAS[b], 0), d }); if (L.length > n) L.pop(); } } return L;
}
function vib15(p, v, fs, n) { let x = grooveVib(p.lam, v, p.sharp, fs, n); return x.map((q) => q * p.deep); }

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); clock15 += dt; if (autoOn) { let k = Math.floor(clock15 / 5) % PRE15.length; if (k !== pre15) pre15 = k; to15 = PRE15[pre15][1].slice(); } kn15 = kn15.map((v, i) => mixv(v, to15[i], 1 - Math.exp(-dt * 4))); az15 += dt * 0.3; let p = phys15(kn15), key15 = to15.map((v) => v.toFixed(2)).join(); if (key15 !== mem15) { mem15 = key15; word15 = words15(to15, 3); }
  hudTitle('質感スタジオ：4 つのつまみで、手ざわりの設計図をかく', '1〜6 見本（' + (pre15 >= 0 ? PRE15[pre15][0] : '自分の質感') + '）　↑↓ つまみをえらぶ　← → 動かす　マウス：面をなでる　A 自動　R はじめから　Q 音　S 画像を保存');
  // ---- 左上：面と、なでる指
  let x0 = 30, y0 = 98, w = width * 0.5, h = Math.min(w / 1.5, height * 0.5), look = { gloss: kn15[0], rough: kn15[1], hard: kn15[2], cold: kn15[3] }; paintSwatch(tile15, look, 12, az15); showBuf(tile15, x0, y0, w, h, false, 16);
  let inside = !autoOn && mouseX > x0 && mouseX < x0 + w && mouseY > y0 && mouseY < y0 + h, nx = inside ? (mouseX - x0) / w : 0.5 + 0.34 * Math.sin(clock15 * 1.3), ny = inside ? (mouseY - y0) / h : 0.55 + 0.2 * Math.sin(clock15 * 0.83), sp = dt > 0 ? (Math.hypot((nx - rub15[0]) * w, (ny - rub15[1]) * h) / dt) * (60 / w) * (inside ? 1 : 2.4) : 0; rub15 = [nx, ny]; v15 = clampv(mixv(v15, sp, 0.12), 0, 220); let f = v15 / p.lam; ph15 = (ph15 + (dt * f) / 10) % 1000;
  trail15.push([x0 + nx * w, y0 + ny * h]); if (trail15.length > 26) trail15.shift(); trail15.forEach((q, i) => { noStroke(); fill(255, 252, 244, 3.2 * i); circle(q[0], q[1], 14 + i * 0.7); }); noFill(); stroke(255, 252, 244); strokeWeight(3); circle(x0 + nx * w, y0 + ny * h, 40);
  if (soundOn) { let ps = []; for (let k = 1; k <= 5; k++) ps.push([Math.max(20, f * k), Math.pow(p.sharp, k - 1)]); setBank(ps, 0.5 * p.deep * clampv(v15 / 40, 0, 1)); } else if (toneBank) setBank([], 0);
  // ---- 右上：オノマトペと、つまみ
  let rx = x0 + w + 44, rw = width - rx - 36, fs = Math.min(rw / 4.6, 96); say(word15[0].w, rx + rw / 2, y0 + fs * 0.95, INK, fs, CENTER); say('ほかの候補：' + word15[1].w + '、' + word15[2].w, rx + rw / 2, y0 + fs * 0.95 + 36, DIMC, 16, CENTER); KN15.forEach((n, i) => knobRow(rx, y0 + fs + 88 + i * 38, rw, (i === sel15 ? '▶ ' : '　 ') + n, kn15[i], fmtN(kn15[i], 2), i === sel15)); say('ことば：' + AXN.map((n, i) => n + ' ' + fmtN(goal15(kn15)[i], 1)).join('　'), rx, y0 + fs + 88 + 4 * 38 + 4, DIMC, 13);
  // ---- 下：3 つの物理
  let y1 = y0 + h + 48, gh = height - y1 - 108, cw = (width - 60 - 2 * 44) / 3, g = { x: x0, y: y1, w: cw, h: gh, x0: 0, x1: 0.1, y0: -1.2, y1: 1.2 }; plotAxes(g, '時間 [秒]', '指先のゆれ（なでる速さ ' + fmtN(v15, 0) + ' mm/s）', [0, 0.05, 0.1], []); let a = [], xs = []; for (let i = 0; i <= 500; i++) { let t = i / 5000; xs.push(t); a.push(p.deep * grooveH(ph15 + f * t, p.sharp)); } drawCurve(g, a, TERRA, 2.5, xs); say('間隔 ' + fmtN(p.lam, 1) + ' mm　' + fmtN(f, 0) + ' Hz', g.x + g.w - 10, g.y + g.h - 10, TERRA, 15, RIGHT);
  let x2 = x0 + cw + 44, c = drawingContext, top = y1 + gh * 0.52, mm = Math.min(cw / 34, gh / 14), dep = p.dent, R = 12, ac = Math.sqrt(R * dep); say('0.5 N で押したときのへこみ', x2, y1 - 8, INK, 13); panelBox(x2, y1, cw, gh, 0); push(); c.beginPath(); c.rect(x2, y1, cw, gh); c.clip(); noStroke(); fill(222, 166, 140); circle(x2 + cw / 2, top + (dep - R) * mm, 2 * R * mm); fill(...mixCol(GLAZE, SLATE, kn15[2])); beginShape(); vertex(x2, y1 + gh + 2); for (let u = 0; u <= cw; u += 3) { let r = Math.abs(u - cw / 2) / mm, s; if (r <= ac) s = dep - (r * r) / (2 * R); else { let q = r / ac; s = ((ac * ac) / (Math.PI * R)) * ((2 - q * q) * Math.asin(1 / q) + Math.sqrt(q * q - 1)); } vertex(x2 + u, top + s * mm); } vertex(x2 + cw, y1 + gh + 2); endShape(CLOSE); pop(); say('へこみ ' + fmtN(dep, 2) + ' mm', x2 + cw - 10, y1 + gh - 10, [255, 255, 255], 15, RIGHT);
  let x3 = x2 + cw + 44, T = (v) => x3 + 12 + ((v - 21) / 14) * (cw - 24), ty = y1 + gh * 0.42; say('触れた瞬間の境目の温度（部屋 23 ℃、皮ふ 33 ℃）', x3, y1 - 8, INK, 13); noStroke(); for (let i = 0; i < 70; i++) { fill(...mixCol([46, 104, 140], [190, 66, 34], i / 69)); rect(x3 + 12 + ((cw - 24) * i) / 70, ty - 8, (cw - 24) / 70 + 1, 16); } for (let v of [23, 28, 33]) say(v + ' ℃', T(v), ty + 28, DIMC, 13, CENTER); MATS.forEach((m, i) => { let q = T(contactT(effus(SKINM), 33, effus(m), 23)); stroke(...DIMC); strokeWeight(1.5); line(q, ty - 14, q, ty - 8); if (i !== 4) say(m[0], q, ty - 18 - (i === 1 || i === 3 ? 15 : 0), DIMC, 11, i === 0 ? LEFT : i === 5 ? RIGHT : CENTER); }); noStroke(); fill(...INK); circle(T(p.temp), ty, 22); say(fmtN(p.temp, 1) + ' ℃', T(p.temp), ty + 56, INK, 22, p.temp < 24.5 ? LEFT : p.temp > 31.5 ? RIGHT : CENTER);
  say('4 つの感じ方がちぐはぐな組（つやつやなのに粗い、など）を作ると、何に見える？　本物にある？', x0, height - 40, DIMC, 13); soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { let was = soundOn; firstClick(); if (was || !autoOn) autoOn = false; return false; }
function keyPressed() {
  if (commonKey('material_studio', restart15)) return false; let k = key.length === 1 ? key.toLowerCase() : key; if (k === 'q') { toggleSound(); return false; }
  if (k >= '1' && k <= '6') { pre15 = +k - 1; to15 = PRE15[pre15][1].slice(); } else if (k === UP_ARROW) sel15 = (sel15 + 3) % 4; else if (k === DOWN_ARROW) sel15 = (sel15 + 1) % 4; else if (k === LEFT_ARROW || k === RIGHT_ARROW) { to15[sel15] = clampv(to15[sel15] + (k === LEFT_ARROW ? -0.05 : 0.05), 0, 1); pre15 = -1; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 何も言わずに質感を 1 つ作り、となりの人に「何の材料？」と聞いてみよう
// 2. 出てきたオノマトペは、あなたの感じ方と合う？　合わないとき、直すのはつまみ？　点数の表？
// 3. 「つやつやで、やわらかくて、冷たい」「粗くて、あたたかい」など、ことばから逆に作ってみよう
// 4. ★ PRE15 に自分の材料を足そう。★ goal15 の係数を、自分の感じ方に書きかえよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let b = [0.5, 0.5, 0.5, 0.5], sw = (i, f) => [0, 0.25, 0.5, 0.75, 1].map((v) => { let k = b.slice(); k[i] = v; return f(k); }), up = (a) => a.every((v, i) => i === 0 || v > a[i - 1]), dn = (a) => a.every((v, i) => i === 0 || v < a[i - 1]);
  check('粗さを上げると、溝の間隔が広がり、同じ速さでの周波数が下がり、ゆれは大きくなる', up(sw(1, (k) => phys15(k).lam)) && dn(sw(1, (k) => 80 / phys15(k).lam)) && up(sw(1, (k) => phys15(k).deep))); check('硬さを上げると、へこみが浅くなる', dn(sw(2, (k) => phys15(k).dent)) && phys15([0, 0, 0, 0]).dent < 6); check('冷たさを上げると、触れた温度が下がる（23 ℃ と 33 ℃ の間）', dn(sw(3, (k) => phys15(k).temp)) && sw(3, (k) => phys15(k).temp).every((t) => t > 23 && t < 33));
  let L = lightAt(-2.2, 0.85), Hv = halfVec(L); check('つやを上げると、ハイライトのまん中が明るくなる', up([0, 0.25, 0.5, 0.75, 1].map((g) => 0.95 * g * g * specPart(...Hv, Hv, mixv(6, 90, g))))); let p = phys15([0.2, 0.6, 0.7, 0.5]), x = vib15(p, 90, 4096, 4096), s = powerSpec(x, 4096); check('作った振動のいちばん強い周波数 = 速さ ÷ 間隔（±1 Hz）', near(s.f[argMax(s.p)], 90 / p.lam, 1));
  let ok = true, wd = []; for (let q of PRE15) { let r = words15(q[1], 3); wd.push(r[0].w); let t = goal15(q[1]), a = r[0].w[0], c = r[0].w[1], d = wordScore(a, c, 0).reduce((z, v, i) => z + (v - t[i]) ** 2, 0); if (!near(d, r[0].d, 1e-9) || r[0].d > r[1].d || r[1].d > r[2].d) ok = false; } check('ことばの差は 09 の点数表と合い、候補は近い順', ok && wd.length === 6); let ra = [0.05, 0.5, 1].map((v) => { let r = words15([0.3, v, 0.5, 0.5], 1)[0].w; return wordScore(r[0], r[1], 0)[0]; }); check('粗さを上げると、出てくることばの粗さの点数も上がる', up(ra)); reportSelfTest();
}

// ==================================================
// ここから下は「質感の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（布と石：生成りの麻、石板のねずみ色、素焼きの赤茶、うす青の釉薬）
const LINEN = [233, 226, 212];           // 背景（生成りの麻）
const INK = [46, 54, 64];                // 文字（石板の濃いねずみ色）
const TERRA = [178, 88, 56], GLAZE = [132, 176, 190], DEEPG = [40, 108, 128], SLATE = [98, 112, 126], OCHRE = [192, 144, 70], OKC = [46, 112, 92], BADC = [186, 40, 40];
const DIMC = [104, 99, 92], PANEL = [248, 244, 236], LINEC = [208, 198, 181];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [mixv(a[0], b[0], t), mixv(a[1], b[1], t), mixv(a[2], b[2], t)]; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
let linenTile = null;
function linenBg() {                     // 織り目のうっすら見える麻の地
  if (!linenTile) {
    let c = document.createElement('canvas'); c.width = c.height = 8; let k = c.getContext('2d'); k.fillStyle = `rgb(${LINEN})`; k.fillRect(0, 0, 8, 8);
    k.fillStyle = 'rgba(255,252,244,0.45)'; k.fillRect(0, 0, 4, 1); k.fillRect(4, 4, 4, 1); k.fillStyle = 'rgba(120,100,70,0.07)'; k.fillRect(4, 0, 1, 4); k.fillRect(0, 4, 1, 4);
    linenTile = drawingContext.createPattern(c, 'repeat');
  }
  background(...LINEN); drawingContext.save(); drawingContext.fillStyle = linenTile; drawingContext.fillRect(0, 0, width, height); drawingContext.restore();
}
function hudTitle(t, sub) {              // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 10 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function knobRow(x, y, w, name, frac, valText, on, col) {   // つまみ 1 本：名前、棒、値
  say(name, x, y, on ? INK : DIMC, 15); let c = on ? col || TERRA : SLATE; noStroke(); fill(...LINEC); rect(x + 92, y - 8, w - 160, 6, 3); fill(...c); rect(x + 92, y - 8, (w - 160) * clampv(frac, 0, 1), 6, 3); circle(x + 92 + (w - 160) * clampv(frac, 0, 1), y - 5, on ? 18 : 12); say(valText, x + w, y, on ? INK : DIMC, 14, RIGHT);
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
// ---- 信号の道具：高速フーリエ変換（長さは 2 のべき乗）、スペクトル、包絡（音の大きさの輪かく）
const fftTab = {};                       // 回転の表（長さごとに 1 回だけ作る）
function fftRun(re, im) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  if (!fftTab[n]) { let c = new Float64Array(n / 2), d = new Float64Array(n / 2); for (let k = 0; k < n / 2; k++) { c[k] = Math.cos((2 * Math.PI * k) / n); d[k] = -Math.sin((2 * Math.PI * k) / n); } fftTab[n] = [c, d]; }
  let [wr, wi] = fftTab[n];
  for (let len = 2; len <= n; len <<= 1) {
    let h = len >> 1, sk = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0, q = 0; k < h; k++, q += sk) {
      let a = i + k, b = a + h, xr = re[b] * wr[q] - im[b] * wi[q], xi = re[b] * wi[q] + im[b] * wr[q];
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
function powTwo(n) { let m = 1; while (m < n) m <<= 1; return m; }
function powerSpec(x, fs) {              // ハン窓をかけたパワースペクトル → { f: 周波数, p: パワー }
  let n = powTwo(x.length), re = new Float64Array(n), im = new Float64Array(n), L = x.length;
  for (let i = 0; i < L; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / L));
  fftRun(re, im); let f = new Float64Array(n / 2), p = new Float64Array(n / 2);
  for (let i = 1; i < n / 2; i++) { f[i] = (i * fs) / n; p[i] = re[i] * re[i] + im[i] * im[i]; }
  return { f, p };
}
function centroidOf(sp) { let a = 0, b = 0; for (let i = 0; i < sp.f.length; i++) { a += sp.f[i] * sp.p[i]; b += sp.p[i]; } return b > 0 ? a / b : 0; }   // 重心 [Hz]（パワーで重みづけた平均の周波数）
// ---- 小さな画素の板（w × h）。計算した色を入れて、画面には引きのばして描く
function makeBuf(w, h) { let c = document.createElement('canvas'); c.width = w; c.height = h; let k = c.getContext('2d'), im = k.createImageData(w, h); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; return { c, k, im, w, h }; }
function setPix(b, i, r, g, bl) { let d = b.im.data; i *= 4; d[i] = toByte(r); d[i + 1] = toByte(g); d[i + 2] = toByte(bl); }     // 光の量（0〜1）を画面の値へ
const GAMTAB = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) GAMTAB[i] = Math.round(255 * Math.pow(i / 4096, 1 / 2.2));
function toByte(v) { return GAMTAB[v <= 0 || v !== v ? 0 : v >= 1 ? 4096 : (v * 4096) | 0]; }
function showBuf(b, x, y, w, h, crisp, r) {
  b.k.putImageData(b.im, 0, 0); let c = drawingContext; c.save(); if (r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); } c.imageSmoothingEnabled = !crisp; c.imageSmoothingQuality = 'high'; c.drawImage(b.c, x, y, w, h); c.restore();
}
// ---- でこぼこの面と光。面の高さは、向きのちがう波の足し算（はしとはしがつながる）
function bumpWaves(seed, n, kLo, kHi, asp) {   // 波の [横の回数, たての回数, ずれ, 高さ]
  rngPush(seed); let w = []; while (w.length < n) { let a = 2 * Math.PI * rnd(), k = rndRange(kLo, kHi), kx = Math.round(k * Math.cos(a) * asp), ky = Math.round(k * Math.sin(a)), ph = 2 * Math.PI * rnd(); if (kx || ky) w.push([kx, ky, ph, 1 / Math.hypot(kx / asp, ky)]); } rngPop(); return w;
}
function bumpNormals(waves, W, H, amp, asp) {  // 面の傾き → 上向きの法線（長さ 1）を 3 つずつ。amp = 傾きの大きさ
  let N = new Float32Array(3 * W * H), gx = new Float64Array(W * H), gy = new Float64Array(W * H), sc = (amp * Math.SQRT2) / Math.sqrt(waves.length);
  for (let w of waves) {
    let cx = new Float64Array(W), sx = new Float64Array(W); for (let i = 0; i < W; i++) { let p = (2 * Math.PI * w[0] * i) / W; cx[i] = Math.cos(p); sx[i] = Math.sin(p); }
    let ax = (w[3] * w[0]) / asp, ay = w[3] * w[1];
    for (let j = 0; j < H; j++) { let q = (2 * Math.PI * w[1] * j) / H + w[2], c = Math.cos(q), s = Math.sin(q); for (let i = 0, o = j * W; i < W; i++, o++) { let v = cx[i] * c - sx[i] * s; gx[o] += ax * v; gy[o] += ay * v; } }
  }
  for (let o = 0; o < W * H; o++) { let a = -gx[o] * sc, b = -gy[o] * sc, n = 1 / Math.sqrt(a * a + b * b + 1); N[3 * o] = a * n; N[3 * o + 1] = b * n; N[3 * o + 2] = n; } return N;
}
function unit3(v) { let n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }
function halfVec(L) { return unit3([L[0], L[1], L[2] + 1]); }             // 光の向き L と目の向き (0, 0, 1) のまん中
function lightAt(az, el) { return [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)]; }   // 方位 az、高さ el [ラジアン]
function diffPart(nx, ny, nz, L) { let v = nx * L[0] + ny * L[1] + nz * L[2]; return v > 0 ? v : 0; }           // 拡散：どこから見ても同じ明るさ（ランバート）
function specPart(nx, ny, nz, Hv, p) { let v = nx * Hv[0] + ny * Hv[1] + nz * Hv[2]; return v > 0 ? Math.pow(v, p) : 0; }   // 鏡面：鏡の向きの近くだけ光る（p が大きいほど鋭い）
function rimPart(nz) { let v = 1 - Math.max(0, Math.min(1, nz)); return v * v * v; }                              // ふち：横を向いた面ほど明るい
// ---- 印象の数 → 質感の見本（この教材で決めた模型）。f = { rough, gloss, hard, cold }（どれも 0〜1）
function paintSwatch(b, f, seed, az) {
  let W = b.w, H = b.h, asp = W / H, key4 = [f.rough.toFixed(3), f.hard.toFixed(3), seed].join(), L = lightAt(az === undefined ? -2.2 : az, 0.85), Hv = halfVec(L);
  if (b.key4 !== key4) { b.key4 = key4; let k = mixv(2.5, 13, f.rough); b.N4 = bumpNormals(bumpWaves(seed, 16, k * 0.6, k * 1.2, asp), W, H, mixv(0.16, 0.85, f.rough) * mixv(0.75, 1.1, f.hard), asp); }
  let base = f.cold < 0.5 ? mixCol([0.68, 0.3, 0.15], [0.66, 0.57, 0.42], f.cold * 2) : mixCol([0.66, 0.57, 0.42], [0.2, 0.46, 0.56], f.cold * 2 - 1), wrap = mixv(0.45, 0.02, f.hard), ks = 0.95 * f.gloss * f.gloss, p = mixv(6, 90, f.gloss), N = b.N4;
  for (let o = 0; o < W * H; o++) { let nx = N[3 * o], ny = N[3 * o + 1], nz = N[3 * o + 2], d = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2] + wrap) / (1 + wrap)), s = ks * specPart(nx, ny, nz, Hv, p), e = 0.07 + 0.85 * d; setPix(b, o, base[0] * e + s, base[1] * e + s, base[2] * e + s); }
}
// ---- 触れたときの温度。材料 = [名前, 熱伝導率 k, 密度 ρ, 比熱 c, 色]（室温あたりの、おおよその値）
const SKINM = ['皮ふ', 0.37, 1100, 3400, [214, 150, 122]];
const MATS = [['アルミ', 237, 2700, 900, [176, 186, 194]], ['ステンレス', 16, 7900, 500, [140, 150, 160]], ['陶器', 1.5, 2300, 800, [132, 176, 190]], ['木', 0.15, 600, 1700, [186, 138, 86]], ['フェルト', 0.05, 200, 1400, [178, 98, 72]], ['発泡スチロール', 0.035, 30, 1300, [236, 234, 228]]];
function effus(m) { return Math.sqrt(m[1] * m[2] * m[3]); }              // 熱浸透率 e = √(kρc)
function diffus(m) { return m[1] / (m[2] * m[3]); }                      // 温度伝導率 α = k/(ρc) [m²/s]
function contactT(ea, Ta, eb, Tb) { return (ea * Ta + eb * Tb) / (ea + eb); }   // 触れた瞬間の境目の温度（どちらも厚いとき）
// ---- 溝の並んだ面を指でなでたときの振動。間隔 lam [mm]、速さ v [mm/s] → 周波数 v/lam [Hz]
function grooveH(u, sharp) { let s = 0, a = 1, n = 0; for (let k = 1; k <= 5; k++) { s += a * Math.cos(2 * Math.PI * k * u); n += a; a *= sharp; } return s / n; }   // 溝の形（1 周期 = 1、山が 1）
function grooveVib(lam, v, sharp, fs, n) { let x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = grooveH(((i / fs) * v) / lam, sharp); return x; }
// ---- オノマトペの点数表（この教材で決めた模型）。5 つの印象：粗さ・重さ・しめり・かたさ・つめたさ
const AXN = ['粗さ', '重さ', 'しめり', 'かたさ', 'つめたさ'], AXLO = ['なめらか', '軽い', 'かわいた', 'やわらかい', 'あたたかい'], AXHI = ['ざらざら', '重い', 'しめった', 'かたい', 'つめたい'];
const CONS = { '': [-0.2, -0.1, 0, -0.2, 0], k: [0.2, -0.1, -0.5, 0.6, 0.1], s: [-0.2, -0.5, -0.5, -0.1, 0.2], t: [-0.4, 0.1, 0.1, 0.2, 0.2], n: [-0.3, 0.2, 0.7, -0.4, 0], h: [-0.1, -0.5, -0.2, -0.6, -0.2], m: [-0.2, 0.1, 0.3, -0.5, -0.3], y: [-0.3, -0.2, 0.1, -0.5, -0.1], r: [-0.4, -0.2, 0.1, -0.1, 0.1], w: [-0.1, 0, 0, -0.4, -0.3] };   // ★ 子音の点数
const VOICED = [0.9, 0.6, 0.1, 0.1, -0.1], HALFV = [-0.1, 0.1, 0.4, 0.3, 0.2];     // ★ 濁音「゛」と半濁音「゜」で足す点数
const VOWS = { a: [0.1, 0, -0.2, 0, -0.1], i: [-0.1, -0.3, 0, 0.3, 0.3], u: [-0.2, 0, 0.2, -0.1, 0.1], e: [0.1, 0.1, 0.3, 0, 0], o: [0.1, 0.4, 0, 0, -0.2] };   // ★ 母音の点数
const FORMS = [['くり返し', [0.1, 0, 0, 0, 0]], ['っ…り', [0, 0.1, 0.1, 0.2, 0]], ['ん…り', [-0.1, 0.3, 0.2, -0.2, -0.2]]], SECOND = 0.6;     // ★ 形の点数と、2 文字目の重み
const KANA = {}; [['', 'あいうえお'], ['k', 'かきくけこ'], ['s', 'さしすせそ'], ['t', 'たちつてと'], ['n', 'なにぬねの'], ['h', 'はひふへほ'], ['m', 'まみむめも'], ['y', 'や・ゆ・よ'], ['r', 'らりるれろ'], ['w', 'わ・・・・'], ['g', 'がぎぐげご'], ['z', 'ざじずぜぞ'], ['d', 'だ・・でど'], ['b', 'ばびぶべぼ'], ['p', 'ぱぴぷぺぽ']].forEach(([c, s]) => { for (let i = 0; i < 5; i++) if (s[i] !== '・') KANA[s[i]] = [c, 'aiueo'[i]]; });
const MORAS = Object.keys(KANA), BASEOF = { g: ['k', VOICED], z: ['s', VOICED], d: ['t', VOICED], b: ['h', VOICED], p: ['h', HALFV] };
function add5(a, b, w) { return a.map((v, i) => v + b[i] * (w === undefined ? 1 : w)); }
function moraParts(m) {                  // 1 文字 → [[部品の名前, 点数], …]
  let [c, v] = KANA[m], b = BASEOF[c], out = [[b ? b[0] + ' の子音' : c ? c + ' の子音' : '子音なし', CONS[b ? b[0] : c]]]; if (b) out.push([c === 'p' ? '半濁音 ゜' : '濁音 ゛', b[1]]); out.push(['母音 ' + v, VOWS[v]]); return out;
}
function moraScore(m) { return moraParts(m).reduce((s, p) => add5(s, p[1]), [0, 0, 0, 0, 0]); }
function wordScore(a, b, form) { return add5(add5(moraScore(a), moraScore(b), SECOND), FORMS[form || 0][1]); }   // 全部の部品の足し算
function wordText(a, b, form) { return form === 1 ? a + 'っ' + b + 'り' : form === 2 ? a + 'ん' + b + 'り' : a + b + a + b; }
function lookOf(s) { let q = (v) => clampv(0.5 + v / 2.6, 0, 1); return { rough: clampv(0.46 + s[0] / 2.2, 0, 1), gloss: clampv(0.42 + 0.35 * s[2] - 0.32 * s[0] + 0.12 * s[4], 0, 1), hard: q(s[3]), cold: q(s[4] * 1.4) }; }   // 印象の点数 → 見本のつまみ
const NOUSE = new Set([29, 129, 183, 243, 347, 392, 424, 436, 479, 483, 520, 548, 553, 597, 614, 619, 633, 652, 665, 677, 729, 746, 758, 759, 760, 776, 809, 812, 826, 837, 863, 945, 1064, 1081, 1089, 1130, 1138, 1147, 1155, 1418, 1472, 1480, 1485, 1486, 1552, 1650, 1708, 1722, 1932, 1943, 1977, 2019, 2048, 2111, 2125, 2223, 2236, 2265, 2284, 2307, 2309, 2384, 2576, 2624, 2648, 2655, 2660, 2817, 2838, 2853, 3174, 3188, 3247, 3285, 3292, 3424, 3651, 3744, 3780, 3824, 3902, 3963, 3965, 3968, 4008, 4095, 4155, 4163, 4376, 4438]);   // 授業で使いにくい組は番号で外す（この教材で決めた）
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function nowS() { return performance.now() / 1000; }
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function whenAt(te) { return audioCtx.currentTime + Math.max(0, te - nowS()) + 0.03; }   // 画面の時刻 te [秒] → 音の時刻
function playTone(ps, te, dur, atk, vol) {   // ps = [[周波数, 強さ], …] を時刻 te から dur 秒。atk 秒で立ち上がり、最後は 0 へ
  if (!soundOn || !ps.length) return; let t = whenAt(te), g = audioCtx.createGain(), tot = 0; for (let p of ps) tot += p[1];
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + atk); g.gain.setTargetAtTime(Math.min(0.6, vol) * 0.5, t + atk, dur * 0.3); g.gain.setTargetAtTime(0, t + Math.max(atk, dur * 0.8), dur * 0.06 + 0.01); g.connect(masterOut.inlet);
  for (let p of ps) { if (p[0] > 9000) continue; let o = audioCtx.createOscillator(), a = audioCtx.createGain(); o.frequency.value = p[0]; a.gain.value = p[1] / tot; o.connect(a); a.connect(g); o.start(t); o.stop(t + dur * 1.4 + 0.1); }
}
function playBuf(x, fs, te, vol, looped) {   // 計算した波 x をそのまま鳴らす → 止めるための { src, g }
  if (!soundOn) return null; let b = audioCtx.createBuffer(1, x.length, fs), d = b.getChannelData(0), t = whenAt(te); for (let i = 0; i < x.length; i++) d[i] = x[i];
  let src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; src.loop = !!looped; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.8, vol), t + (looped ? 0.08 : 0.002)); src.connect(g); g.connect(masterOut.inlet); src.start(t); return { src, g };
}
function fadeOut(h) { if (!h) return; let t = audioCtx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.04); h.src.stop(t + 0.35); }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? DEEPG : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
