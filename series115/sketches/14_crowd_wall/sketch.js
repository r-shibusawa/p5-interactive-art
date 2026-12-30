// ============================================
// 14 みんなで使う壁 ─ 大きな画面の前に、背の高さも、立ち方・すわり方もちがう人たちが集まる。1 人に 1 つずつ、使いやすい所に窓を出したい。
// 決まり：手が届く・窓どうしが重ならない・ドアの前をふさがない。この中で、窓と人のずれの 2 乗の合計をいちばん小さくする。
// 窓の幅が同じなら、窓の順番は人の順番と同じでよい（入れかえると、ずれは必ず同じか増える）。だから左から順に決めていく動的計画法で、いちばんよい置き方が分かる。
// 置けないときは、窓を少しずつ小さくする。それでも無理なら、少し歩いてもらう。人の動きは合成。手の届く範囲の数字は、この教材で決めた模型。
// 1〜3 置き方　↑↓ 人数　K ドア　N 別の人たち　クリック 人を呼ぶ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const WALL14 = 8, CELL14 = 0.1;           // 壁の幅 [m]、窓を置く位置の刻み [m]
const REACH14 = 0.8, WIN14 = 1.3;         // ★ 横に手が届く範囲 [m]（この教材で決めた数）、窓の幅の上限 [m]
const DOOR14 = [3.5, 4.5];                // ドアの場所 [m]
const WAYS14 = ['その人の前に出す', '壁を等しく分ける', '決まりを守って近くに'];
let way14 = 0, count14 = 5, door14 = true, seed14 = 1, crowd14 = [], plan14 = null, tm14 = 0, clock14 = 0, wait14 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { way14 = 0; count14 = 5; door14 = true; seed14 = 1; tm14 = 0; clock14 = 0; gather14(); }
function gather14() { rngPush(1400 + seed14); crowd14 = []; for (let i = 0; i < 7; i++) crowd14.push({ x: 0.5 + 7 * rnd(), g: 0, t: rndRange(2.2, 3.2), high: rndRange(1.45, 1.85), seat: i === 2 || i === 5, c: i, win: null, ph: rnd() * 6 }); for (let p of crowd14) p.g = p.x; let base = rndRange(1.2, 5.4); for (let i = 0; i < 3; i++) crowd14[i].x = crowd14[i].g = clampv(base + i * 0.55, 0.4, 7.6); rngPop(); plan14 = null; wait14 = 0; }   // はじめの 3 人は、近くに集まっている
function band14(p) { return p.seat ? [0.75, 1.35] : [p.high * 0.55, p.high * 0.98]; }                     // 手と目が楽に届く高さの範囲 [m]（模型）
function fits14(x, wd, door) { return x - wd / 2 >= -1e-9 && x + wd / 2 <= WALL14 + 1e-9 && (!door || x + wd / 2 <= DOOR14[0] + 1e-9 || x - wd / 2 >= DOOR14[1] - 1e-9); }   // 壁の中で、ドアにかからない
function best14(px, wd, door, reach, cell) {   // 動的計画法。px = 人の位置（左から順）、返り値 = 窓の位置か null
  let n = px.length, G = Math.round(WALL14 / cell) + 1, need = Math.ceil(wd / cell - 1e-9), INF = 1e9, cost = [], from = []; for (let i = 0; i < n; i++) { cost.push(new Array(G).fill(INF)); from.push(new Array(G).fill(-1)); let bv = i ? INF : 0, bi = -1; for (let g = 0; g < G; g++) { if (i && g - need >= 0 && cost[i - 1][g - need] < bv) { bv = cost[i - 1][g - need]; bi = g - need; } let x = g * cell, d = x - px[i]; if (Math.abs(d) <= reach + 1e-9 && fits14(x, wd, door) && bv < INF) { cost[i][g] = bv + d * d; from[i][g] = bi; } } }
  let e = argMin(cost[n - 1]); if (cost[n - 1][e] >= INF) return null; let o = []; for (let i = n - 1, g = e; i >= 0; i--) { o.unshift(g * cell); g = from[i][g]; } return { xs: o, cost: cost[n - 1][e] };
}
function brute14(px, wd, door, reach, cell) { let G = Math.round(WALL14 / cell) + 1, best = 1e9, rec = (i, used, c) => { if (c >= best) return; if (i === px.length) { best = c; return; } for (let g = 0; g < G; g++) { let x = g * cell, d = x - px[i]; if (Math.abs(d) > reach + 1e-9 || !fits14(x, wd, door) || used.some((q) => Math.abs(q - x) < wd - 1e-9)) continue; rec(i + 1, used.concat(x), c + d * d); } }; rec(0, [], 0); return best; }   // 総当たり（人の順番も入れかえる）
function layout14(px, way, door) {        // 左から順の人の位置 → { xs, wd }
  let n = px.length; if (way === 0) return { xs: px.map((x) => clampv(x, WIN14 / 2, WALL14 - WIN14 / 2)), wd: WIN14 }; if (way === 1) return { xs: px.map((_, i) => ((i + 0.5) * WALL14) / n), wd: Math.min(WIN14, WALL14 / n) }; for (let wd = WIN14; wd > 0.25; wd -= 0.1) { let b = best14(px, wd, door, REACH14, CELL14); if (b) return { xs: b.xs, wd }; }
  for (let far = REACH14; far < WALL14; far += 0.1) { let b = best14(px, 0.6, door, far, CELL14); if (b) return { xs: b.xs, wd: 0.6 }; } return { xs: px.slice(), wd: 0.3 };   // どうしても無理なら、届く範囲のほうをゆるめる（少し歩いてもらう）
}
function count14bad(px, L, door) { let far = 0, over = 0, blk = 0; L.xs.forEach((x, i) => { if (Math.abs(x - px[i]) > REACH14 + 1e-6) far++; if (door && !fits14(x, L.wd, true) && fits14(x, L.wd, false)) blk++; for (let j = 0; j < i; j++) if (Math.abs(x - L.xs[j]) < L.wd - 1e-6) over++; }); return { far, over, blk, mean: meanOf(L.xs.map((x, i) => Math.abs(x - px[i]))) }; }

function draw() {
  let dt = frameDt(); tm14 += dt; if (autoOn) { let a = Math.floor(clock14 / 5); clock14 += dt; let c = Math.floor(clock14 / 5); if (c !== a) { way14 = c % 3; if (way14 === 0) { seed14 = 1 + Math.floor(c / 3); count14 = [5, 6, 4][Math.floor(c / 3) % 3]; gather14(); } } }
  let us = crowd14.slice(0, count14); for (let p of us) { p.x += clampv(p.g + 0.12 * Math.sin(tm14 * 0.4 + p.ph) - p.x, -0.7 * dt, 0.7 * dt); } let ord = us.slice().sort((a, b) => a.x - b.x), px = ord.map((p) => p.x); wait14 -= dt; if (!plan14 || wait14 <= 0 || plan14.n !== count14 || plan14.way !== way14 || plan14.door !== door14) { plan14 = [0, 1, 2].map((k) => layout14(px, k, door14)); plan14.n = count14; plan14.way = way14; plan14.door = door14; plan14.bad = plan14.map((L) => count14bad(px, L, door14)); wait14 = 0.5; }
  let L = plan14[way14]; ord.forEach((p, i) => { let b = band14(p), gy = (b[0] + b[1]) / 2, gx = L.xs[i] === undefined ? p.x : L.xs[i]; if (!p.win) p.win = { x: gx, y: gy, w: L.wd }; let k = 1 - Math.exp(-dt / 0.25); p.win.x += (gx - p.win.x) * k; p.win.y += (gy - p.win.y) * k; p.win.w += (L.wd - p.win.w) * k; });
  houseBg(); hudTitle('みんなで使う壁', '1〜3 置き方　↑↓ 人数 ' + count14 + '　K ドア ' + (door14 ? 'あり' : 'なし') + '　N 別の人たち　クリック 近い人を呼ぶ　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 88, w = width - 80, h = (height - 130) * 0.74, m = w / WALL14, fy = y + h * 0.9, vs = Math.min(m, (h * 0.86) / 2.15), Y = (v) => fy - v * vs - h * 0.02, cols = [TERRA, SKYB, MOSS, GLASS, DUSK, [214, 150, 170], [150, 200, 190]]; clipBox(x, y, w, h, 16, () => {
    gradBox(x, y, w, h, [44, 38, 66], [62, 50, 76]); gradBox(x, Y(2.05), w, Y(0.45) - Y(2.05), [60, 74, 108], [82, 94, 104]); rngPush(14); noStroke(); for (let i = 0; i < 70; i++) { fill(190, 214, 180, 26 + 30 * rnd()); let lx = x + w * rnd(), ly = Y(0.5 + 1.5 * rnd()), s = 18 + 44 * rnd(); ellipse(lx, ly, s * 0.45, s); } rngPop(); stroke(...LINEC); strokeWeight(3); noFill(); rect(x + 2, Y(2.05), w - 4, Y(0.45) - Y(2.05), 6);
    if (door14) { gradBox(x + DOOR14[0] * m, Y(1.98), (DOOR14[1] - DOOR14[0]) * m, Y(0) - Y(1.98), [250, 196, 130], [170, 110, 96]); noFill(); stroke(...GLASS); strokeWeight(3); rect(x + DOOR14[0] * m, Y(1.98), (DOOR14[1] - DOOR14[0]) * m, Y(0) - Y(1.98)); say('ドア', x + ((DOOR14[0] + DOOR14[1]) / 2) * m, Y(1.98) + 22, NIGHT, 14, CENTER); } gradBox(x, Y(0) - 2, w, y + h - Y(0) + 4, [116, 80, 78], [84, 60, 74]);
    for (let p of ord) { let q = p.win, b = band14(p), hh = Math.min(0.62, b[1] - b[0] + 0.1) * vs, c = cols[p.c], bx = x + (q.x - q.w / 2) * m, clash = ord.some((o) => o !== p && Math.abs(o.win.x - q.x) < Math.min(q.w, o.win.w) - 0.03); noStroke(); fill(...mixCol(c, NIGHT, 0.55), 235); rect(bx + 2, Y(q.y) - hh / 2, q.w * m - 4, hh, 9); fill(...c); rect(bx + 2, Y(q.y) - hh / 2, q.w * m - 4, 14, 9, 9, 0, 0); for (let i = 0; i < 3; i++) { fill(...mixCol(c, INK, 0.35), 200); rect(bx + 14, Y(q.y) - hh / 2 + 26 + i * 15, (q.w * m - 28) * [0.9, 0.6, 0.75][i], 7, 3); } if (clash) { noFill(); stroke(...BADC); strokeWeight(3); rect(bx + 2, Y(q.y) - hh / 2, q.w * m - 4, hh, 9); } }
    for (let p of us) { let q = p.win, c = cols[p.c], sx = x + p.x * m, base = fy + h * 0.055, d = q.x - p.x, far = Math.abs(d) > REACH14 + 0.02, hx = sx + clampv(d, -REACH14, REACH14) * m * 0.9, hy = Y(q.y) + 14; stroke(...(far ? BADC : INK), far ? 230 : 130); strokeWeight(far ? 3 : 1.5); dashed(true); line(sx, Y(0.2), x + q.x * m, Y(q.y)); dashed(false); let s = p.seat ? 1.62 * vs : p.high * vs; stander(sx, base, s, c, { dir: d >= 0 ? 1 : -1, hand: far ? undefined : [sx + clampv(hx - sx, -s * 0.36, s * 0.36), Math.max(hy, base - s * 0.86)], seat: p.seat }); } }); frameBox(x, y, w, h); noStroke(); fill(...NIGHT, 215); rect(x + 14, y + 10, 420, 30, 9); say(WAYS14[way14] + '　窓の幅 ' + fmtN(L.wd, 1) + ' m（1 目もり = 1 m）', x + 26, y + 30, INK, 14); for (let i = 1; i < 8; i++) { stroke(...DIMC); strokeWeight(1.5); line(x + i * m, y + h - 10, x + i * m, y + h); }
  // ---- 下：3 つの置き方をくらべる
  let yy = y + h + 34, cw = w / 3; WAYS14.forEach((q, k) => { let cx = x + k * cw, on = k === way14, b = plan14.bad[k], hh = Math.min(124, height - yy - 22); noStroke(); fill(...(on ? [74, 62, 96] : PANEL)); rect(cx + 4, yy - 18, cw - 12, hh, 12); if (on) { noFill(); stroke(...GLASS); strokeWeight(2); rect(cx + 4, yy - 18, cw - 12, hh, 12); } say(k + 1 + ' ' + q, cx + 20, yy + 6, on ? GLASS : INK, 16); [['重なっている組', b.over, b.over === 0], ['手が届かない人', b.far, b.far === 0], ['ドアをふさぐ窓', b.blk, b.blk === 0]].forEach((z, i) => { say(z[0], cx + 20, yy + 32 + i * 23, DIMC, 14); say(z[1] + '', cx + cw * 0.52, yy + 32 + i * 23, z[2] ? OKC : BADC, 16, RIGHT); }); say('ずれの平均', cx + cw * 0.6, yy + 32, DIMC, 13); say(fmtN(b.mean * 100, 0) + ' cm', cx + cw * 0.6, yy + 56, INK, 16); say('窓 ' + fmtN(plan14[k].wd, 1) + ' m', cx + cw * 0.6, yy + 80, DIMC, 13); }); autoBadge(); drawSelfTest();
}
function mousePressed() { let y = 88, h = (height - 130) * 0.74; if (mouseY > y && mouseY < y + h && mouseX > 40 && mouseX < width - 40) { let v = ((mouseX - 40) / (width - 80)) * WALL14, us = crowd14.slice(0, count14), i = argMin(us.map((p) => Math.abs(p.x - v))); us[i].g = clampv(v, 0.3, 7.7); autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('crowd_wall', restart14)) return false;
  if (/^[1-3]$/.test(key)) way14 = +key - 1; else if (key === UP_ARROW) count14 = Math.min(7, count14 + 1); else if (key === DOWN_ARROW) count14 = Math.max(2, count14 - 1); else if (key === 'k' || key === 'K') door14 = !door14; else if (key === 'n' || key === 'N') { seed14++; gather14(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1〜3 をくらべよう。「等しく分ける」が、いちばん公平だろうか？ だれが遠くまで手をのばしている？
// 2. A で止めて、クリックで人を 1 か所に集めよう。3 の窓の幅はどうなる？
// 3. すわっている人の窓の高さは、どう決めている？（band14 を読む）
// 4. ★ REACH14 を 0.4 にすると、置き方が見つかりにくくなる。窓を小さくするほかに、どんな手がある？
// 5. 入ってきた人は、窓が動くとおどろくかもしれない。動かす前に、何を見せる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(141); let same = true, ok = true, n0 = 0, inf = 0; for (let t = 0; t < 24; t++) { let n = 2 + (t % 3), px = []; for (let i = 0; i < n; i++) px.push(rndRange(0.5, 7.5) * (t % 2 ? 1 : 0.5) + (t % 2 ? 0 : 1)); px.sort((a, b) => a - b); let b = best14(px, 1.2, t % 3 > 0, 1.2, 0.4), f = brute14(px, 1.2, t % 3 > 0, 1.2, 0.4); if (!b) { inf++; if (f < 1e8) same = false; } else { n0++; if (!near(b.cost, f, 1e-9)) same = false; } } check('動的計画法の答えは、順番の入れかえも入れた総当たりの最小と同じ（24 通り）', same && n0 > 8);
  let shr = false, lost = 0; for (let t = 0; t < 40; t++) { let n = 2 + (t % 6), px = []; for (let i = 0; i < n; i++) px.push(rndRange(0.4, 7.6) * (t % 3 ? 1 : 0.4)); px.sort((a, b) => a - b); let L = layout14(px, 2, true), b = count14bad(px, L, true); if (b.over || b.blk || L.wd < 0.25) ok = false; if (b.far) { lost++; if (best14(px, 0.3, true, REACH14, CELL14)) ok = false; } if (L.wd < WIN14 - 0.01) shr = true; } rngPop(); check('いつも、重ならない・ドアをふさがない。届かない人が出るのは、窓を 0.3 m まで小さくしても置けないときだけ（40 通り）', ok && shr && lost < 8);
  let c = [2, 2.3, 2.6], b0 = count14bad(c, layout14(c, 0, false), false); check('近くに集まった 3 人では、「その人の前」は重なり、「等しく分ける」は届かない人が出る', b0.over === 3 && b0.far === 0 && count14bad([0.5, 0.9, 1.3], layout14([0.5, 0.9, 1.3], 1, false), false).far > 0); let s = best14([1, 4, 7], 1.2, false, 0.8, 0.1); check('はなれていれば、どの窓も目の前（ずれ 0）', s && near(s.cost, 0, 1e-9)); let a = best14([2, 2.1], 1, false, 0.8, 0.1); check('2 人が近いときは、ずれを 2 人で分け合う', a && near(a.xs[1] - a.xs[0], 1, 1e-9) && near(a.xs[0] + a.xs[1], 4.1, 0.11));
  let l = best14([1, 1.4, 5], 1.2, false, 0.8, 0.1), r = best14([3, 6.6, 7], 1.2, false, 0.8, 0.1); check('左右を鏡で入れかえても、ずれの合計は同じ', l && r && near(l.cost, r.cost, 1e-9)); check('どうしても置けないときは、そうと分かる', best14([1, 1, 1, 1], 1.3, false, 0.8, 0.1) === null); reportSelfTest();
}

// ==================================================
// ここから下は「空間の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function houseBg() {                     // すみれ色の夕やみと、温室の骨組み
  background(...NIGHT); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); c.save(); g.addColorStop(0, 'rgba(84,66,104,0.55)'); g.addColorStop(0.5, 'rgba(46,38,62,0.1)'); g.addColorStop(1, 'rgba(120,74,70,0.4)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(250,206,128,0.05)'; c.lineWidth = 2; for (let x = -height; x < width; x += 150) { c.beginPath(); c.moveTo(x, height); c.lineTo(x + height * 0.6, 0); c.stroke(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...TERRA); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function frameDt() { return Math.min(deltaTime, 100) / 1000; }               // 1 コマの時間 [秒]（止まっていたあとでも 0.1 秒まで）
function wrapPi(a) { return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); }   // 角度を −π〜π に
function rk4(f, y, t, h) {              // ルンゲ–クッタ法（RK4）の 1 歩。y は数の配列、f(t, y) が傾き
  let ad = (a, b, k) => a.map((v, i) => v + b[i] * k), k1 = f(t, y), k2 = f(t + h / 2, ad(y, k1, h / 2)), k3 = f(t + h / 2, ad(y, k2, h / 2)), k4 = f(t + h, ad(y, k3, h));
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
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
// ---- 絵の道具：温室・鉢植え・人・手
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16); }
function poly(pts) { beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE); }
function glassHouse(x, y, w, h, fl) {    // 夕空、遠くの木、温室の骨組み、床（fl = 床の高さ 0〜1）
  let c = drawingContext, gy = y + h * fl; gradBox(x, y, w, gy - y, [104, 82, 138], [246, 172, 120]); softDot(x + w * 0.72, y + h * fl * 0.72, h * 0.5, [255, 220, 150], 0.75);
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css([[150, 112, 134], [104, 92, 104], [70, 82, 74]][q]); c.beginPath(); c.moveTo(x, gy); for (let i = 0; i <= 50; i++) { let u = i / 50; c.lineTo(x + w * u, gy - h * (0.2 - 0.055 * q + 0.05 * Math.sin(u * (6 + 5 * q) + q * 2) + 0.02 * Math.sin(u * 41 + q))); } c.lineTo(x + w, gy); c.fill(); c.restore(); }
  stroke(66, 54, 74); strokeWeight(4); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6, y, x + (w * i) / 6, gy); strokeWeight(3); line(x, y + h * fl * 0.42, x + w, y + h * fl * 0.42); stroke(255, 236, 190, 60); strokeWeight(1); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6 + 3, y, x + (w * i) / 6 + 3, gy);
  gradBox(x, gy, w, y + h - gy, [142, 92, 78], [82, 58, 72]); stroke(60, 44, 60, 90); strokeWeight(1.5); for (let i = 1; i < 6; i++) { let yy = gy + ((y + h - gy) * i * i) / 36; line(x, yy, x + w, yy); } for (let i = -8; i <= 8; i++) line(x + w / 2 + i * w * 0.07, gy, x + w / 2 + i * w * 0.2, y + h);
}
function potPlant(x, y, s, kind, sway) { // 鉢植え。(x, y) = 鉢の底のまん中、s = 高さ。kind 0 = 広い葉、1 = 細い葉、2 = 花
  let ph = s * 0.3, pw = s * 0.36, ty = y - ph; noStroke(); fill(20, 14, 30, 70); ellipse(x, y, pw * 1.3, s * 0.07); stroke(...mixCol(MOSS, [40, 60, 50], 0.35)); noFill();
  for (let i = 0; i < 7; i++) { let u = (i - 3) / 3, a = u * 0.95 + (sway || 0) * (1 - 0.4 * Math.abs(u)), L = s * (0.68 - 0.16 * Math.abs(u) + 0.05 * Math.sin(i * 2.7)), tx = x + Math.sin(a) * L, tt = ty - Math.cos(a) * L, mx = x + Math.sin(a * 0.4) * L * 0.55, my = ty - L * 0.55; noFill(); stroke(...mixCol(MOSS, [40, 60, 50], 0.4)); strokeWeight(Math.max(1.5, s * 0.014)); bezier(x, ty, x, ty - L * 0.3, mx, my, tx, tt);
    let col = mixCol(MOSS, i % 2 ? [92, 140, 96] : [196, 206, 116], 0.4); noStroke(); fill(...col); push(); translate(tx, tt); rotate(a); if (kind === 1) ellipse(0, s * 0.1, s * 0.055, s * 0.36); else ellipse(0, s * 0.05, s * 0.15, s * 0.25); pop();
    if (kind === 2) { fill(...(i % 2 ? GLASS : TERRA)); for (let k = 0; k < 5; k++) circle(tx + Math.cos(k * 1.257) * s * 0.04, tt + Math.sin(k * 1.257) * s * 0.04, s * 0.055); fill(255, 246, 214); circle(tx, tt, s * 0.04); } }
  noStroke(); fill(...TERRA); poly([[x - pw / 2, ty], [x + pw / 2, ty], [x + pw * 0.36, y], [x - pw * 0.36, y]]); fill(...mixCol(TERRA, [255, 220, 180], 0.25)); rect(x - pw * 0.56, ty - s * 0.03, pw * 1.12, s * 0.075, s * 0.015); fill(90, 40, 40, 60); poly([[x + pw * 0.1, ty + s * 0.045], [x + pw / 2, ty + s * 0.045], [x + pw * 0.36, y], [x + pw * 0.12, y]]);
}
function topWalker(x, y, a, s, col, gear) {   // 上から見た人。a = 向き（右が 0）、gear = 頭にかぶる表示
  push(); translate(x, y); rotate(a); noStroke(); fill(10, 8, 20, 70); ellipse(-s * 0.04, s * 0.06, s * 0.62, s * 1.05); fill(...mixCol(col, NIGHT, 0.25)); ellipse(0, 0, s * 0.46, s); fill(...mixCol(col, [255, 240, 210], 0.35)); circle(s * 0.03, 0, s * 0.5); if (gear) { fill(...INK); rect(s * 0.16, -s * 0.2, s * 0.16, s * 0.4, s * 0.06); } else { fill(...mixCol(col, NIGHT, 0.55)); arc(s * 0.0, 0, s * 0.5, s * 0.5, Math.PI / 2, (3 * Math.PI) / 2); } pop();
}
function stander(x, y, s, col, o) {      // 横や前から見た人（顔は描かない）。(x, y) = 足もと、s = 身長。o = { dir: 1 右 / −1 左 / 0 後ろ姿, gear, hand: [手の x, y], seat: 車いす }
  o = o || {}; let d = o.dir === undefined ? 1 : o.dir, dk = mixCol(col, NIGHT, 0.35), top = y - s, hr = s * 0.075; noStroke(); fill(10, 8, 20, 80); ellipse(x, y, s * 0.34, s * 0.05);
  if (o.seat) { noFill(); stroke(...DIMC); strokeWeight(s * 0.022); circle(x, y - s * 0.2, s * 0.4); line(x - s * 0.14, y - s * 0.42, x + s * 0.14, y - s * 0.42); stroke(...dk); strokeWeight(s * 0.09); line(x - s * 0.05, y - s * 0.42, x + s * 0.1, y - s * 0.38); } else { stroke(...dk); strokeWeight(s * 0.075); line(x - s * 0.04, y - s * 0.46, x - s * 0.05, y - s * 0.04); line(x + s * 0.04, y - s * 0.46, x + s * 0.05, y - s * 0.04); }
  noStroke(); fill(...col); rect(x - s * 0.1, top + s * 0.17, s * 0.2, s * 0.37, s * 0.08); if (o.hand) { stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.055); line(x + d * s * 0.05, top + s * 0.23, o.hand[0], o.hand[1]); noStroke(); fill(...mixCol(col, INK, 0.5)); circle(o.hand[0], o.hand[1], s * 0.07); }
  noStroke(); fill(...mixCol(col, INK, 0.45)); circle(x, top + hr, hr * 2); if (o.gear) { fill(...INK); rect(x + (d > 0 ? hr * 0.2 : -hr * 1.3), top + hr * 0.55, hr * 1.1, hr * 0.85, hr * 0.3); }
}
function handIcon(x, y, s, a, col, grab) {   // 手（指は上向き、a だけ回す）。grab = にぎり具合 0〜1
  push(); translate(x, y); rotate(a || 0); let L = 1 - 0.6 * (grab || 0); stroke(...mixCol(col, NIGHT, 0.35)); strokeWeight(s * 0.19); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12); stroke(...col); strokeWeight(s * 0.15); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12);
  noStroke(); fill(...col); rect(-s * 0.35, -s * 0.2, s * 0.7, s * 0.56, s * 0.2); pop();
}
function arrowTo(x1, y1, x2, y2, col, w) { let a = Math.atan2(y2 - y1, x2 - x1), k = 5 + 2 * w; stroke(...col); strokeWeight(w); line(x1, y1, x2, y2); noStroke(); fill(...col); poly([[x2 + Math.cos(a) * k, y2 + Math.sin(a) * k], [x2 + Math.cos(a + 2.3) * k, y2 + Math.sin(a + 2.3) * k], [x2 + Math.cos(a - 2.3) * k, y2 + Math.sin(a - 2.3) * k]]); }
function dashed(on) { drawingContext.setLineDash(on ? [6, 6] : []); }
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
