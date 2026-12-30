// ============================================
// 15 ロボットに踊りを教える ─ 手直し・比べる・ほめるを混ぜて、自分好みの踊りに育てる。踊りは 5 つの数字（うで・ゆれ・はずみ・速さ・ひねり）で決まり、関節の限界はかならず守る。
// ロボットは「先生の好みは、この辺り」という 900 個の候補の点を持ち、教わるたびに、つじつまの合う点を重くする。いまの踊りは、その平均。質問は、まだ分からない数字を選んで作る。
// はじめは自動の先生（合成。好みの点を 1 つ決めてある）。手の跡は、踊りの絵になる。教え方のよしあしを決めるものではない。好みの式は、この教材で決めた模型。
// 1〜5 その数字を大きく（Z で小さく）　← → A か B　↑ いいね ↓ もどして　N 別の先生　Q・クリック 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const PART15 = ['うで', 'ゆれ', 'はずみ', '速さ', 'ひねり'], TINT15 = [[250, 172, 140], [160, 198, 252], [252, 222, 120], [172, 226, 160], [222, 170, 226]];
const LIMIT15 = { arm: [0.1, 1.9], tilt: 0.3, hop: 0.2, turn: 0.9 };   // ★ 関節の限界（うで 0 = 下、1 = 横、2 = 上。かたむきはラジアン。はずみは背の高さの割合）
const NP15 = 900, SURE15 = 4;          // ★ 候補の点の数、答えのはっきりさ
const SCALE15 = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25];   // 音の高さ（Hz）
let seed15 = 1, love15 = [], pts15 = [], wts15 = [], now15 = [], prev15 = null, ask15 = null, own15 = false, less15 = false, step15 = 0, clock15 = 0, beat15 = 0, said15 = '', log15 = [], ribbon15 = null, kinds15 = [0, 0, 0], show15 = [], last15 = -1, joy15 = 0, cards15 = 0;

function setup() { createCanvas(windowWidth, windowHeight); ribbon15 = createGraphics(480, 480); ribbon15.pixelDensity(1); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { seed15 = 1; own15 = false; less15 = false; begin15(); }
function begin15() { seedRng(seed15 * 137 + 11); love15 = rangeN(5).map(() => 1.7 * rnd() - 0.85); fresh15(); step15 = 0; clock15 = 0; said15 = ''; log15 = [gap15(now15, love15)]; kinds15 = [0, 0, 0]; prev15 = null; ask15 = null; show15 = now15.slice(); joy15 = 0; if (ribbon15) ribbon15.clear(); }

// ---- 踊り：5 つの数字 x（−1〜1）と、拍 b → 関節の角度（限界の中）
function pose15(x, b) {
  let big = 0.15 + 0.4 * (x[0] + 1), sway = 0.14 * (x[1] + 1), hop = 0.1 * (x[2] + 1), late = (x[4] + 1) * 0.5 * Math.PI, w = Math.PI * b, L = LIMIT15; return { l: clampv(1 + big * Math.sin(w), ...L.arm), r: clampv(1 - big * Math.sin(w + late), ...L.arm), tilt: clampv(sway * Math.sin(w), -L.tilt, L.tilt), hop: clampv(hop * Math.abs(Math.sin(w)), 0, L.hop), turn: clampv(0.45 * (x[4] + 1) * Math.sin(w / 2), -L.turn, L.turn) };
}
function tempo15(x) { return 95 + 25 * x[3]; }                     // 1 分の拍（70〜120）
// ---- 好みの候補の点：教わるたびに、重みを直す
function fresh15() { pts15 = rangeN(NP15).map(() => rangeN(5).map(() => 2 * rnd() - 1)); wts15 = new Array(NP15).fill(1 / NP15); now15 = center15(); }
function gap15(a, b) { let s = 0; for (let d = 0; d < 5; d++) s += (a[d] - b[d]) * (a[d] - b[d]); return Math.sqrt(s); }
function like15(p, x) { let g = gap15(p, x); return -g * g; }      // 好みの点 p の人にとっての、踊り x の良さ
function center15() { return rangeN(5).map((d) => { let s = 0; for (let i = 0; i < NP15; i++) s += wts15[i] * pts15[i][d]; return s; }); }
function spread15() { let c = center15(); return rangeN(5).map((d) => { let s = 0; for (let i = 0; i < NP15; i++) s += wts15[i] * (pts15[i][d] - c[d]) ** 2; return Math.sqrt(s); }); }
function fixP15(p, x, d, s, ease) { let z = 0, me = 0; for (let k = 0; k < 5; k++) for (let t of [-1, 1]) { let e = Math.exp(ease * t * (p[k] - x[k])); z += e; if (k === d && t === s) me = e; } return me / z; }   // 手直し：いちばんずれた数字ほど、直されやすい（10 通りの中から）
function pickP15(p, a, b, ease) { return sigm(ease * (like15(p, a) - like15(p, b))); }   // 比べる・ほめる：良さの差のロジスティック
function hear15(f) {                     // 候補の点の重みに、答えの確率をかける。かたよりすぎたら、重い点のまわりにまき直す
  let s = 0; for (let i = 0; i < NP15; i++) { wts15[i] *= f(pts15[i]); s += wts15[i]; } if (!(s > 1e-300)) { wts15.fill(1 / NP15); s = 1; } let q = 0; for (let i = 0; i < NP15; i++) { wts15[i] /= s; q += wts15[i] * wts15[i]; }
  if (1 / q < NP15 * 0.4) { let sd = spread15(), P = [], u = rnd() / NP15, c = wts15[0], j = 0; for (let i = 0; i < NP15; i++) { let t = u + i / NP15; while (c < t && j < NP15 - 1) c += wts15[++j]; P.push(pts15[j].map((v, d) => clampv(v + 0.25 * sd[d] * randn(), -1, 1))); } pts15 = P; wts15 = new Array(NP15).fill(1 / NP15); }
  prev15 = now15; now15 = center15();
}
function question15() { let sd = spread15(), d = argMax(sd), c = now15.slice(), a = c.slice(), b = c.slice(); a[d] = clampv(c[d] - Math.max(0.35, sd[d]), -1, 1); b[d] = clampv(c[d] + Math.max(0.35, sd[d]), -1, 1); return { a, b, d }; }   // いちばん分かっていない数字だけがちがう、2 つの踊り
// ---- 自動の先生：手直し・比べる・ほめる を順番に
function lesson15(k, love) {
  if (k === 0) { let u = rnd(), d = 0, s = 1; for (let q = 0; q < 10; q++) { d = q >> 1; s = q & 1 ? 1 : -1; let p = fixP15(love, now15, d, s, SURE15); if (u < p) break; u -= p; } let x = now15.slice(); hear15((p) => fixP15(p, x, d, s, SURE15)); return PART15[d] + 'を、もう少し' + (s > 0 ? '大きく' : '小さく'); }
  if (k === 1) { let q = question15(), a = rnd() < pickP15(love, q.a, q.b, SURE15); hear15((p) => pickP15(p, a ? q.a : q.b, a ? q.b : q.a, SURE15)); return (a ? 'A' : 'B') + ' のほうが好き'; }
  let y = prev15 || now15, x = now15.slice(), ok = rnd() < pickP15(love, x, y, SURE15); if (prev15) { hear15((p) => pickP15(p, ok ? x : y, ok ? y : x, SURE15)); } return ok ? 'いいね！' : '前のほうがよかった';
}

function tick15(dt) {
  clock15 += dt; cards15 += dt; joy15 = Math.max(0, joy15 - dt); show15 = show15.map((v, i) => v + (now15[i] - v) * Math.min(1, dt * 2.2)); let old = Math.floor(beat15 * 2); beat15 += (dt * tempo15(show15)) / 60; if (Math.floor(beat15 * 2) !== old) note15(Math.floor(beat15 * 2)); if (own15) { if (!ask15) ask15 = question15(); return; }
  let k = step15 % 3; if (step15 < 27) { if (k === 1 && !ask15 && clock15 > 0.5) ask15 = question15(); if (clock15 > (k === 1 ? 2.1 : 1.3) && said15 === '') { said15 = lesson15(k, love15); kinds15[k]++; last15 = k; joy15 = 1.2; log15.push(gap15(now15, love15)); } if (clock15 > (k === 1 ? 3.4 : 2.6)) { said15 = ''; ask15 = null; clock15 = 0; step15++; } } else if (clock15 > 9 && autoOn) { seed15++; begin15(); }
}
function draw() {
  tick15(frameSec()); roomBg(); hudTitle('ロボットに踊りを教える', '1〜5 その数字を大きく（Z で小さく）　← → A か B　↑ いいね ↓ もどして　N 別の先生　Q・クリック 音　A 自動　R はじめから　S 画像を保存'); let w = width - 60, h = height - 124, wl = w * 0.6; hall15(30, 84, wl, h); board15(30 + wl + 16, 84, w - wl - 16, h); soundBadge(30, height - 14); autoBadge(); drawSelfTest();
}
function dancer15(x, y, s, d, b) { let p = pose15(d, b); return clayBot(x + p.turn * s * 0.08, y - p.hop * s, s, { l: p.l, r: p.r, tilt: p.tilt, look: p.turn }); }
function hall15(x, y, w, h) {
  let cx = x + w * 0.5, by = y + h * 0.8, s = Math.min(h * 0.52, w * 0.42), c = drawingContext; clipBox(x, y, w, h, 10, () => { let g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, 'rgb(70,52,60)'); g.addColorStop(1, 'rgb(120,78,62)'); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); noStroke(); for (let i = 0; i < 5; i++) { fill(255, 236, 190, 12); triangle(x + w * (0.1 + 0.2 * i), y, cx - w * 0.3 + i * 30, by + 30, cx + w * 0.12 + i * 34, by + 30); } fill(150, 104, 70); ellipse(cx, by + 14, w * 0.8, h * 0.2); fill(206, 160, 108); ellipse(cx, by + 4, w * 0.78, h * 0.18); fill(222, 182, 130); ellipse(cx, by, w * 0.6, h * 0.12);
    for (let i = 0; i < 9; i++) { let q = 0.5 + 0.5 * Math.sin(Math.PI * beat15 + i); blob(x + w * (0.06 + i * 0.11), y + 14 + 7 * Math.sin(i * 1.3), 12, 14, mixCol(TINT15[i % 5], [90, 70, 70], 0.35 * q)); } let G = ribbon15, gs = Math.min(w * 0.86, h * 0.94), ox = cx - gs / 2, oy = by - gs * 0.94; c.save(); c.globalAlpha = 0.95; image(G, ox, oy, gs, gs); c.restore(); let p = dancer15(cx, by, s, show15, beat15); if (frameCount % 8 === 0) { let e = G.drawingContext; e.save(); e.globalCompositeOperation = 'destination-out'; e.fillStyle = 'rgba(0,0,0,0.02)'; e.fillRect(0, 0, 480, 480); e.restore(); }
    for (let [k, q] of [[0, p.hl], [1, p.hr]]) { let o = pose15(show15, beat15), dx = q[0] - (cx + o.turn * s * 0.08), dy = q[1] - (by - o.hop * s), a = Math.cos(o.tilt), b = Math.sin(o.tilt), X = cx + o.turn * s * 0.08 + dx * a - dy * b, Y = by - o.hop * s + dx * b + dy * a, u = ((X - ox) / gs) * 480, v = ((Y - oy) / gs) * 480, e = ribbon15.last && ribbon15.last[k]; if (e && Math.hypot(e[0] - u, e[1] - v) < 60) { let col = mixCol(TINT15[(Math.floor(beat15 / 4) + k * 2) % 5], [255, 255, 255], 0.1); G.stroke(...col, 170); G.strokeWeight(5); G.line(e[0], e[1], u, v); } if (!ribbon15.last) ribbon15.last = []; ribbon15.last[k] = [u, v]; }
    if (ask15) for (let o of [0, 1]) { let X = x + w * (o ? 0.87 : 0.13), Y = y + h * 0.42, on = said15.startsWith(o ? 'B' : 'A'); noStroke(); fill(...(on ? [255, 232, 170] : [255, 251, 241]), 235); rect(X - 62, Y - 132, 124, 160, 14); let D = o ? ask15.b : ask15.a; dancer15(X, Y - 8, 92, D, (cards15 * tempo15(D)) / 60); say(o ? 'B' : 'A', X - 50, Y - 108, o ? COBD : CLAYD, 20); say(PART15[ask15.d] + (o ? ' 大' : ' 小'), X, Y + 20, DIMC, 13, CENTER); }
    let mx = x + w * 0.88, my = y + h * 0.97; clayMan(mx, my, h * 0.3, NENDO[1], { l: joy15 > 0 ? 1.4 : 0.4, r: joy15 > 0 && last15 === 2 ? 1.4 : 0.4 }); if (said15) bubble(said15, mx, my - h * 0.29, INK, PAPER, 16, -0.75); else if (own15) bubble('あなたが先生です', mx, my - h * 0.29, INK, PAPER, 15, -0.75); if (!own15 && step15 >= 27) bubble('この踊り、好きだな', mx, my - h * 0.29, OKC, PAPER, 17, -0.75); });
}
function board15(x, y, w, h) {
  board(x, y, w, h, own15 ? 'ロボットが思う、あなたの好み' : 'ロボットが思う、先生の好み'); let sd = spread15(), X = x + 82, W = w - 112; PART15.forEach((t, d) => { let Y = y + 66 + d * 46, px = (v) => X + ((v + 1) / 2) * W; say(d + 1 + ' ' + t, x + 20, Y + 5, TINT15[d], 14); stroke(...BOARDL); strokeWeight(8); line(X, Y, X + W, Y); stroke(...TINT15[d], 130); line(px(clampv(now15[d] - sd[d], -1, 1)), Y, px(clampv(now15[d] + sd[d], -1, 1)), Y); noStroke(); fill(...TINT15[d]); ellipse(px(now15[d]), Y, 15, 15); if (!own15) { fill(...CHY); starAt(px(love15[d]), Y - 14, 7); } }); say('太い帯 = まだ分からない幅' + (own15 ? '' : '　黄の星 = 植えた好み'), x + 20, y + 298, CHALKD, 13);
  let g = { x: x + 52, y: y + 338, w: w - 78, h: Math.max(h * 0.18, h - 474), x0: 0, x1: 27, y0: 0, y1: 1.6 }; if (!own15) { plotAxes(g, '教わった回数 →', '好みとのずれ', [0, 9, 18, 27], [0, 0.5, 1, 1.5]); drawCurve(g, log15, CHG, 3.5); } else sayBox('答えは、あなたの記録。保存も送信もしない。帯がせまくなった数字から、好みが決まっていく。', x + 20, y + 340, w - 40, CHALK, 14);
  let Y = g.y + g.h + 64, lx = x + 20; say('教え方', lx, Y, CHALK, 14); ['手直し', '比べる', 'ほめる'].forEach((t, k) => { let X2 = x + 84 + k * ((w - 100) / 3), on = said15 && last15 === k; noStroke(); fill(...(on ? CHY : BOARDL)); rect(X2, Y - 18, (w - 100) / 3 - 8, 26, 13); say(t + ' ' + kinds15[k], X2 + (w - 100) / 6 - 4, Y, on ? BOARD : CHALK, 13, CENTER); }); if (own15) say('1〜5 は「' + (less15 ? '小さく' : '大きく') + '」（Z で切りかえ）', x + 20, Y + 30, CHY, 14); else say('拍 1 分に ' + fmtN(tempo15(show15), 0) + ' 回。関節の限界は、いつも守る', x + 20, Y + 30, CHALKD, 13);
}
function note15(n) {                     // 半拍ごとの、小さな音。高さは手の高さ、低い音は拍の頭
  if (!audioCtx || !soundOn) return; let p = pose15(show15, beat15), i = clampv(Math.round((n % 2 ? p.l : p.r) * 3.6), 0, 7); pluck15(SCALE15[i], 0.34, 0.5); if (n % 4 === 0) pluck15(SCALE15[0] / 2, 0.5, 0.7);
}
function pluck15(hz, vol, sec) { let t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + sec); o.connect(g); g.connect(masterOut.inlet); o.start(t); o.stop(t + sec + 0.05); }
function mine15() { if (!own15) { own15 = true; fresh15(); show15 = now15.slice(); prev15 = null; kinds15 = [0, 0, 0]; said15 = ''; } autoOn = false; }
function mousePressed() { firstClick(); return false; }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); return false; } if (commonKey('teach-a-dance', restart15)) { if (autoOn && own15) restart15(); return false; } let done = (k, s) => { kinds15[k]++; last15 = k; said15 = s; joy15 = 1.2; ask15 = null; };
  if (key >= '1' && key <= '5') { mine15(); let d = +key - 1, s = less15 ? -1 : 1, x = now15.slice(); hear15((p) => fixP15(p, x, d, s, SURE15)); done(0, PART15[d] + 'を、もう少し' + (s > 0 ? '大きく' : '小さく')); } else if (key === LEFT_ARROW || key === RIGHT_ARROW) { let had = own15 && ask15; mine15(); let q = had || question15(), a = key === LEFT_ARROW; if (had) { hear15((p) => pickP15(p, a ? q.a : q.b, a ? q.b : q.a, SURE15)); done(1, (a ? 'A' : 'B') + ' のほうが好き'); } else ask15 = q; } else if (key === UP_ARROW || key === DOWN_ARROW) { mine15(); if (prev15) { let x = now15.slice(), y = prev15.slice(), ok = key === UP_ARROW; hear15((p) => pickP15(p, ok ? x : y, ok ? y : x, SURE15)); done(2, ok ? 'いいね！' : '前のほうがよかった'); } } else if (key === 'z' || key === 'Z') { less15 = !less15; autoOn = false; } else if (key === 'n' || key === 'N') { seed15++; own15 = false; begin15(); } else return false; return false;
}

// やってみよう
// 1. ← → だけ、1〜5 だけ、↑↓ だけ。どの教え方が、いちばん楽に好みへ近づく？
// 2. 音を入れて、速さを変えてみよう。同じ踊りが、ちがって見える？
// 3. LIMIT15 を小さくすると、踊りはどう変わる？ 本物の関節だったら？
// 4. となりの人の育てた踊りと、手の跡の絵をくらべよう（S で保存）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let L = LIMIT15, keep = [rngState], ok = true; seedRng(15); for (let k = 0; k < 400; k++) { let x = rangeN(5).map(() => (k < 200 ? (rnd() < 0.5 ? -1 : 1) : 3 * (2 * rnd() - 1))); for (let b = 0; b < 4; b += 0.13) { let p = pose15(x, b); if (!(p.l >= L.arm[0] && p.l <= L.arm[1] && p.r >= L.arm[0] && p.r <= L.arm[1] && Math.abs(p.tilt) <= L.tilt && p.hop >= 0 && p.hop <= L.hop && Math.abs(p.turn) <= L.turn)) ok = false; } } check('どんな数字でも、関節の限界をこえない', ok);
  let v = (p) => [p.l, p.r, p.tilt, p.hop, p.turn], x = [0.4, -0.2, 0.9, 0, 0.3]; check('踊りは 4 拍でひとまわり。速さは 1 分に 70〜120 拍', [0, 0.3, 1.7].every((b) => v(pose15(x, b)).every((q, i) => near(q, v(pose15(x, b + 4))[i], 1e-9))) && tempo15([0, 0, 0, -1, 0]) === 70 && tempo15([0, 0, 0, 1, 0]) === 120);
  let run = (s, ks) => { seedRng(s); let love = rangeN(5).map(() => 1.7 * rnd() - 0.85); fresh15(); prev15 = null; let a = gap15(now15, love); for (let i = 0; i < 27; i++) lesson15(ks[i % ks.length], love); return [a, gap15(now15, love)]; }, T = rangeN(8).map((s) => run(s + 20, [0, 1, 2])), m0 = meanOf(T.map((t) => t[0])), m1 = meanOf(T.map((t) => t[1])); check('27 回教わると、好みとのずれは平均で半分より小さい（合成の先生 8 人）', m1 < m0 * 0.5); check('重みの合計は 1、候補の点は −1〜1 の中', near(sumOf(wts15), 1, 1e-9) && pts15.every((p) => p.every((q) => q >= -1 && q <= 1)));
  seedRng(3); fresh15(); let c = now15.slice(); hear15((p) => fixP15(p, c, 0, 1, SURE15)); check('「うでを大きく」と言われると、うでの見積もりだけが大きく上がる', now15[0] > c[0] + 0.08 && [1, 2, 3, 4].every((d) => Math.abs(now15[d] - c[d]) < 0.08)); seedRng(3); fresh15(); let q = question15(), b4 = now15[q.d]; hear15((p) => pickP15(p, q.b, q.a, SURE15)); check('B が好きと答えると、その数字が B のほうへ動く', now15[q.d] > b4 + 0.08); seedRng(3); fresh15(); c = now15.slice(); hear15((p) => fixP15(p, c, 2, 1, 0) * pickP15(p, q.a, q.b, 0)); check('はっきりさ 0 の答えでは、見積もりは動かない', now15.every((u, d) => near(u, c[d], 1e-9)));
  let h = () => { run(7, [0, 1, 2]); return intHash([now15]); }; check('同じ種なら、同じ踊りに育つ', h() === h()); rngState = keep[0]; reportSelfTest();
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
function roomBg() {                      // 教室：クリーム色の壁に、窓からの光
  background(...CREAM); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.7, height); g.addColorStop(0, 'rgba(255,252,240,0.9)'); g.addColorStop(1, 'rgba(228,206,170,0.55)'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと、操作の説明
  noStroke(); fill(...CLAY); ellipse(37, 33, 19, 17); fill(...COB); ellipse(43, 28, 9, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 58, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 白い画用紙（ttl = 見出し）
  noStroke(); fill(90, 66, 40, 34); rect(x + 3, y + 4, w, h, 10); fill(...PAPER); rect(x, y, w, h, 10); if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function board(x, y, w, h, ttl) {        // 黒板（木のわくつき）。上の文字はチョークの色で
  noStroke(); fill(90, 66, 40, 40); rect(x + 3, y + 4, w, h, 8); fill(...WOOD); rect(x, y, w, h, 8); fill(...BOARD); rect(x + 7, y + 7, w - 14, h - 14, 4);
  let c = drawingContext; c.save(); c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5; i++) { let q = y + 34 + ((h - 64) * i) / 4; c.moveTo(x + 30, q); c.lineTo(x + w - 36, q - 9); } c.stroke(); c.restore(); if (ttl) say(ttl, x + 20, y + 31, CHALK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) {   // 折り返す文字（行のはじめに 。や 、を置かない）
  let L = [''], z = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(z); textAlign(LEFT, BASELINE);
  for (let c of s) { let k = L.length - 1; if (c === '\n') L.push(''); else if (L[k] && textWidth(L[k] + c) > w && !'、。）」！？'.includes(c)) L.push(c); else L[k] += c; }
  L.forEach((t, i) => text(t, x, y + z * (0.9 + i * 1.5)));
}
function hbar(x, y, w, h, frac, col, back) { noStroke(); fill(...(back || LINEC)); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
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
// ---- 黒板のグラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  noStroke(); fill(255, 255, 255, 14); rect(g.x, g.y, g.w, g.h, 3); stroke(...CHALKD, 60); strokeWeight(1); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v)); stroke(...CHALKD); strokeWeight(1.5); line(g.x, g.y, g.x, g.y + g.h); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  noStroke(); fill(...CHALKD); textSize(12); textAlign(CENTER, TOP); for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 5); textAlign(RIGHT, CENTER); for (let v of yt) text(+v.toPrecision(4), g.x - 6, gY(g, v));
  say(xl, g.x + g.w, g.y + g.h + 33, CHALK, 13, RIGHT); say(yl, g.x, g.y - 9, CHALK, 13);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }   // 点が 2 つ以上あるときだけ折れ線を描く
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = []; for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items, ink) { textAlign(LEFT, CENTER); for (let [c, s] of items) { stroke(...c); strokeWeight(4); line(x, y, x + 18, y); noStroke(); fill(...(ink || CHALK)); textSize(13); text(s, x + 26, y); y += 20; } textAlign(LEFT, BASELINE); }   // items = [[色, 名前], …]
// ---- 粘土の絵：人とロボット（前から・上から）、ふきだし、机
const NENDO = [[204, 108, 70], [214, 150, 84], [150, 120, 96], [176, 126, 138], [130, 142, 104], [190, 170, 130]];   // 粘土の色（色に意味はない）
function blob(x, y, w, h, col, r) {       // 粘土のかたまり：影の側と、光の当たる側
  let c = drawingContext, g = c.createRadialGradient(x - w * 0.18, y - h * 0.24, Math.max(1, w * 0.05), x, y, Math.max(w, h) * 0.72), d = mixCol(col, [40, 24, 24], 0.28), l = mixCol(col, [255, 250, 235], 0.34); g.addColorStop(0, css(l)); g.addColorStop(0.55, css(col)); g.addColorStop(1, css(d)); c.save(); c.fillStyle = g; c.beginPath(); if (r === undefined) c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); else c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.restore();
}
function limb(pts, sw, col) { let c = drawingContext; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (let [q, k] of [[1, mixCol(col, [40, 24, 24], 0.25)], [0.62, mixCol(col, [255, 250, 235], 0.1)]]) { c.strokeStyle = css(k); c.lineWidth = sw * q; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.restore(); }   // 粘土のひも（うでなど）
function softShade(x, y, w, h) { noStroke(); fill(70, 44, 24, 26); ellipse(x, y, w * 1.15, h * 1.2); fill(70, 44, 24, 30); ellipse(x, y, w * 0.8, h * 0.8); }
function clayBot(x, y, s, o) {            // ロボット（前から）。(x, y) = 足もと、s = 高さ。o = { l, r（うで：0 = 下、1 = 横、2 = 上）, look（目の向き −1〜1）, lit, tilt }
  o = o || {}; let u = s / 100, L = o.l === undefined ? 0.35 : o.l, Q = o.r === undefined ? 0.35 : o.r, k = o.look || 0; softShade(x, y, 62 * u, 13 * u); push(); translate(x, y); rotate(o.tilt || 0);
  let arm = (d, v) => { let a = Math.PI / 2 - v * Math.PI / 2, ex = d * (22 + 14 * Math.cos(a)) * u, ey = (-48 + 14 * Math.sin(a)) * u; limb([[d * 20 * u, -48 * u], [ex, ey], [ex + d * 13 * Math.cos(a - 0.25) * u, ey + 13 * Math.sin(a - 0.25) * u]], 9 * u, COB); return [x + ex + d * 13 * Math.cos(a - 0.25) * u, y + ey + 13 * Math.sin(a - 0.25) * u]; };
  blob(0, -7 * u, 40 * u, 14 * u, [70, 66, 70], 7 * u); let hl = arm(-1, L), hr = arm(1, Q); blob(0, -34 * u, 44 * u, 46 * u, COB, 15 * u); blob(0, -73 * u, 50 * u, 32 * u, mixCol(COB, [255, 255, 255], 0.12), 13 * u); limb([[0, -88 * u], [0, -96 * u]], 3.5 * u, COB); blob(0, -98 * u, 8 * u, 8 * u, CLAY);
  noStroke(); fill(28, 34, 52); rect(-19 * u, -82 * u, 38 * u, 18 * u, 8 * u); fill(...mixCol([110, 130, 150], [255, 236, 160], o.lit === undefined ? 1 : o.lit)); ellipse((-8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); ellipse((8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); fill(...CREAM, 190); ellipse(0, -36 * u, 13 * u, 13 * u); pop(); return { hl, hr };   // 手の先の場所
}
function clayMan(x, y, s, col, o) {       // 粘土の人（前から。顔は描かない）。o は clayBot と同じ
  o = o || {}; col = col || NENDO[0]; let u = s / 100, h = {}; softShade(x, y, 52 * u, 12 * u); for (let [d, v, n] of [[-1, o.l === undefined ? 0.3 : o.l, 'hl'], [1, o.r === undefined ? 0.3 : o.r, 'hr']]) { let a = Math.PI / 2 - (v * Math.PI) / 2, ex = x + d * (15 + 15 * Math.cos(a)) * u, ey = y + (-54 + 15 * Math.sin(a)) * u, fx = ex + d * 12 * Math.cos(a - 0.2) * u, fy = ey + 12 * Math.sin(a - 0.2) * u; limb([[x + d * 13 * u, y - 54 * u], [ex, ey], [fx, fy]], 9 * u, mixCol(col, [40, 24, 24], 0.08)); h[n] = [fx, fy]; }
  noStroke(); blob(x, y - 32 * u, 38 * u, 62 * u, col, 18 * u); blob(x, y - 78 * u, 33 * u, 34 * u, mixCol(col, [255, 240, 220], 0.45)); return h;
}
function botTop(x, y, th, s, lit) {       // ロボット（上から）。s = 直径、三角の灯りが前
  noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s * 1.06, s); push(); translate(x, y); rotate(th); fill(60, 58, 64); rect(-s * 0.26, -s * 0.55, s * 0.52, s * 1.1, s * 0.1); pop(); blob(x, y, s, s, COB); push(); translate(x, y); rotate(th); noStroke(); fill(28, 34, 52); rect(s * 0.1, -s * 0.28, s * 0.22, s * 0.56, s * 0.1); fill(...mixCol([110, 130, 150], [255, 236, 160], lit === undefined ? 1 : lit)); ellipse(s * 0.21, -s * 0.13, s * 0.12, s * 0.12); ellipse(s * 0.21, s * 0.13, s * 0.12, s * 0.12); pop();
}
function manTop(x, y, th, s, col) { col = col || NENDO[0]; noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s, s); push(); translate(x, y); rotate(th); blob(0, 0, s * 0.56, s, col); blob(0, 0, s * 0.5, s * 0.5, mixCol(col, [255, 240, 220], 0.45)); noStroke(); fill(...mixCol(col, [40, 24, 24], 0.2)); triangle(s * 0.4, 0, s * 0.27, -s * 0.1, s * 0.27, s * 0.1); pop(); }   // 人（上から）
function bubble(s, x, y, col, bgc, sz, side) {   // ふきだし。(x, y) = 先。side = 1 なら右へ、−1 なら左へよせる
  sz = sz || 15; textSize(sz); let w = textWidth(s) + 24, h = sz + 18, bx = x - w / 2 + (side || 0) * (w / 2 - 18); noStroke(); fill(90, 66, 40, 30); rect(bx + 2, y - h - 7, w, h, 13); fill(...(bgc && bgc !== PAPER ? bgc : [255, 243, 212])); rect(bx, y - h - 9, w, h, 13); triangle(x - 6, y - 10, x + 6, y - 10, x, y); say(s, bx + 12, y - 9 - h / 2 + sz * 0.36, col || INK, sz);
}
function deskTop(x, y, w, h) { noStroke(); fill(90, 66, 40, 40); rect(x + 4, y + 6, w, h, 12); fill(...DESKD); rect(x, y, w, h, 12); fill(...DESK); rect(x, y, w, h - 7, 12); let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h - 7, 12); c.clip(); c.strokeStyle = 'rgba(150,110,66,0.17)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < h / 26; i++) { let q = y + 14 + i * 26; c.moveTo(x, q); c.bezierCurveTo(x + w * 0.3, q + 9, x + w * 0.6, q - 9, x + w, q + 4); } c.stroke(); c.restore(); }   // 木の机（上から）
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 望みの輪：望み = 2 つの重みの向き（長さは 1 に決める）。輪の上の RINGN 個の向きに、確からしさを置く
const RINGN = 120;
const RDIR = Array.from({ length: RINGN }, (_, i) => [Math.cos((2 * Math.PI * i) / RINGN), Math.sin((2 * Math.PI * i) / RINGN)]);   // 向き i の重み（横、たて）
function sigm(z) { return 1 / (1 + Math.exp(-clampv(z, -500, 500))); }   // ロジスティック関数
function flatRing() { return new Array(RINGN).fill(1 / RINGN); }           // 何も知らないとき
function bayes(p, like) { let q = p.map((v, i) => v * like[i]), s = sumOf(q); return s > 1e-300 ? q.map((v) => v / s) : p.slice(); }   // ベイズの式：かけて、合計を 1 に
function bitsOf(p) { let h = 0; for (let v of p) if (v > 0) h -= v * Math.log2(v); return h; }   // あいまいさ（エントロピー、ビット）
function ringMean(p) { let x = 0, y = 0; for (let i = 0; i < p.length; i++) { x += p[i] * RDIR[i][0]; y += p[i] * RDIR[i][1]; } return [x, y]; }   // 望みの平均（長さ ≤ 1。長いほど、はっきり）
function ringWay(p) { let m = ringMean(p); return Math.atan2(m[1], m[0]); }
function turnGap(a, b) { return Math.abs(angDiff(a, b)); }
function drawRing(cx, cy, r, p, col, truth, dark) {   // 輪の外へのびる棒 = 確からしさ。旗 = 植えた望み。矢印 = 見積もり
  let top = Math.max(...p), m = ringMean(p), c = drawingContext; noFill(); stroke(...(dark ? CHALKD : ASH)); strokeWeight(1.2); ellipse(cx, cy, 2 * r, 2 * r); c.save(); c.strokeStyle = css(col, 0.95); c.lineWidth = Math.max(1.5, (2 * Math.PI * r) / RINGN * 0.8); c.beginPath(); for (let i = 0; i < p.length; i++) { let h = r * 0.55 * Math.min(1, p[i] / Math.max(top, 0.02)), [a, b] = RDIR[i]; c.moveTo(cx + a * r, cy - b * r); c.lineTo(cx + a * (r + h), cy - b * (r + h)); } c.stroke(); c.restore();
  if (truth !== undefined && truth !== null) { let x = cx + Math.cos(truth) * r * 0.86, y = cy - Math.sin(truth) * r * 0.86; noStroke(); fill(...(dark ? CHY : MUSTD)); starAt(x, y, Math.max(6, r * 0.13)); } if (Math.hypot(...m) > 0.02) arrowTo(cx, cy, cx + m[0] * r * 0.74, cy - m[1] * r * 0.74, col, Math.max(2, r * 0.035), Math.max(8, r * 0.13));
}
function starAt(x, y, r) { beginShape(); for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; vertex(x + q * Math.cos(a), y + q * Math.sin(a)); } endShape(CLOSE); }
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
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
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x, y, soundOn ? INK : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? CLAYD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
