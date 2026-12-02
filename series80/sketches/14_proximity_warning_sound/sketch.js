// ============================================
// 14 近づくと音で知らせる 🔊 ─ 人（マウス）がロボットの腕に近づくと、やさしい「ポッ」という音で知らせる。
// 近いほど音が高く、間隔が短い。音は人のいる側（左右）から聞こえる。いちばん内側（止まる区域）に入るとロボットは止まり、
// 下がる 2 音で 1 回だけ知らせて、あとは 2.5 秒ごとに小さく思い出させるだけ（鳴りっぱなしにしない）。出ると上がる 2 音で動き出す
// 人のそばで鳴らす音なので、全体の音量 MASTER は小さめ。区域の考え方は 03、車の駐車センサの音はシリーズ 79 の 14 へ
// マウス 人の位置（最初は自動で歩く）/ A 自動 ⇔ マウス / M 音 オン ⇔ オフ / ↑↓ 区域の広さ / R 最初から　（まずクリックかキーで音が出るようになる）
// ============================================

const ZONES14 = [[0.3, 0.7, 1.2], [0.4, 0.8, 1.4], [0.5, 1.0, 1.7]];   // ★ 区域の広さの候補：[止まる, 減速, 注意]（m、腕からの距離）
const F_LO = 440, F_HI = 880;            // ★ 音の高さ（遠い → 近い、Hz）
const I_LONG = 1.0, I_SHORT = 0.22;      // ★ 音の間隔（遠い → 近い、秒）
const VOL14 = 0.35;                      // ★ 1 つの音の大きさ（全体の MASTER がさらに小さくする）
const BASE14 = [0, 0], LA = 0.6, LB = 0.5, PXM14 = 140;
let zI = 1, mute14 = false, auto14 = true, ang14 = 0, sp14 = 1, pos14 = [1.6, 0.3], next14 = 0, inStop = false, remind14 = 0, events14 = [], t14 = 0, lastMouse14 = [-1, -1];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function zoneOf(d, z) { return d < z[0] ? 3 : d < z[1] ? 2 : d < z[2] ? 1 : 0; }   // 0 なし、1 注意、2 減速、3 止まる
function beepInterval(d, z) { return I_SHORT + (I_LONG - I_SHORT) * clampv((d - z[0]) / (z[2] - z[0]), 0, 1); }   // 近いほど短い
function beepFreq(d, z) { return F_HI - (F_HI - F_LO) * clampv((d - z[0]) / (z[2] - z[0]), 0, 1); }        // 近いほど高い
function speedScale(d, z) { return d < z[0] ? 0 : d < z[1] ? (d - z[0]) / (z[1] - z[0]) : 1; }             // 止まる区域で 0、減速の区域で 0〜1
function armPts14(a) { let tip = [0.95 * Math.cos(a), 0.95 * Math.sin(a)], q = ik2(tip[0], tip[1], LA, LB, 1), j = fk2(q, LA, LB); return [BASE14, j[0], j[1]]; }
function segD(p, a, b) { let dx = b[0] - a[0], dy = b[1] - a[1], t = clampv(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function armDist14(p, a) { let q = armPts14(a); return Math.min(segD(p, q[0], q[1]), segD(p, q[1], q[2])); }
function walker14(t) { let c = (t % 16) / 16, r = c < 0.5 ? 2.2 - 3.6 * c : 0.4 + 3.6 * (c - 0.5); return [r * Math.cos(0.3 + 0.4 * Math.sin(t * 0.3)), r * Math.sin(0.3 + 0.4 * Math.sin(t * 0.3))]; }   // 近づいて、離れる
function soundTick(t, d, z, out) {       // 音の予定（音を鳴らす関数の代わりに out に記録できる → 自己テスト）
  let zn = zoneOf(d, z);
  if (zn === 3) { if (!inStop) { out.push([t, 660, 'stop']); out.push([t + 0.18, 440, 'stop']); remind14 = t + 2.5; } else if (t >= remind14) { out.push([t, 330, 'remind']); remind14 = t + 2.5; } inStop = true; return; }
  if (inStop) { out.push([t, 440, 'go']); out.push([t + 0.18, 660, 'go']); inStop = false; next14 = t + 0.6; return; }
  if (zn === 0) { next14 = t; return; }
  if (t >= next14) { out.push([t, beepFreq(d, z), 'beep']); next14 = t + beepInterval(d, z); }
}
function blip(freq, vol, dur, pan, delay) {   // 左右の位置つきの、やわらかい短い音
  if (!audioCtx || audioCtx.state !== 'running' || mute14) return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), o = audioCtx.createOscillator(), out = masterOut;
  if (audioCtx.createStereoPanner) { let pn = audioCtx.createStereoPanner(); pn.pan.value = clampv(pan, -1, 1); pn.connect(masterOut); out = pn; }
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(clampv(vol, 0.001, 1), now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(out);
  o.type = 'sine'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now); o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}

function draw() {
  navyBoard();
  hudTitle('近づくと音で知らせる 🔊：距離で音の高さと間隔が変わり、止まる区域ではロボットが止まる', 'マウス 人の位置（最初は自動で歩く）　A 自動 ⇔ マウス　M 音 オン ⇔ オフ　↑↓ 区域の広さ　R 最初から　（まずクリックかキーで音が出る。音量は小さめ）');
  let z = ZONES14[zI], cx = 380, cy = 450, sx = (x) => cx + x * PXM14, sy = (y) => cy - y * PXM14;
  t14 += 1 / 60;
  let mv = mouseX !== lastMouse14[0] || mouseY !== lastMouse14[1]; lastMouse14 = [mouseX, mouseY];
  if (auto14 && mv && frameCount > 30 && mouseX > 40 && mouseX < 700 && mouseY > 110 && mouseY < 780) auto14 = false;
  pos14 = auto14 ? walker14(t14) : [clampv((mouseX - cx) / PXM14, -2.5, 2.5), clampv((cy - mouseY) / PXM14, -2.4, 2.4)];
  let d = armDist14(pos14, ang14), sc = speedScale(d, z);
  sp14 = sc; ang14 += 0.9 * sc / 60 * (Math.sin(t14 * 0.5) >= 0 ? 1 : -1);
  let ev = []; soundTick(t14, d, z, ev);
  for (let e of ev) { events14.push([e[0], e[1], e[2]]); blip(e[1], e[2] === 'remind' ? VOL14 * 0.4 : VOL14, e[2] === 'beep' ? 0.12 : 0.22, (pos14[0] - BASE14[0]) / 1.5, Math.max(0, e[0] - t14)); }
  while (events14.length && events14[0][0] < t14 - 8) events14.shift();
  // ---- 区域と腕と人
  let zc = [[30, 60, 100], [60, 70, 40], [90, 72, 20]];
  for (let k = 0; k < 3; k++) { noStroke(); fill(...zc[k]); let q = armPts14(ang14); for (let s = 0; s <= 20; s++) { let u = s / 20, p = [q[1][0] * u, q[1][1] * u], p2 = [q[1][0] + (q[2][0] - q[1][0]) * u, q[1][1] + (q[2][1] - q[1][1]) * u]; circle(sx(p[0]), sy(p[1]), 2 * z[2 - k] * PXM14); circle(sx(p2[0]), sy(p2[1]), 2 * z[2 - k] * PXM14); } }
  let q = armPts14(ang14); stroke(...INK); strokeWeight(14); line(sx(q[0][0]), sy(q[0][1]), sx(q[1][0]), sy(q[1][1])); strokeWeight(10); line(sx(q[1][0]), sy(q[1][1]), sx(q[2][0]), sy(q[2][1]));
  noStroke(); fill(...DIMC); rect(sx(0) - 20, sy(0) - 20, 40, 40, 6);
  let zn = zoneOf(d, z), last = events14.length ? events14[events14.length - 1] : null, pulse = last ? clampv(1 - (t14 - last[0]) / 0.4, 0, 1) : 0;
  noFill(); stroke(...AMB, 255 * pulse); strokeWeight(2); circle(sx(pos14[0]), sy(pos14[1]), 30 + 50 * (1 - pulse));
  noStroke(); fill(...LILAC); circle(sx(pos14[0]), sy(pos14[1]), 26); fill(...BG); textSize(11); textAlign(CENTER, CENTER); text('人', sx(pos14[0]), sy(pos14[1]));
  note('内側から：止まる（' + z[0] + ' m）・減速（' + z[1] + ' m）・注意（' + z[2] + ' m）の区域', 40, 770, DIMC, 13);
  // ---- 右：状態と、音の記録（音を消していても見える）
  let rx = 760, names = ['区域の外：音なし', '注意：ゆっくりポッ', '減速：速くポッ', '止まる：2 音のあと静かに'];
  panelBox(rx, 120, 480, 180);
  note('腕までの距離 d = ' + fmtN(d, 2) + ' m', rx + 16, 152, INK, 17);
  note(names[zn], rx + 16, 182, zn === 3 ? AMB : zn ? INK : DIMC, 16);
  note('ロボットの速さ ' + Math.round(sc * 100) + '%', rx + 16, 210, sc === 0 ? AMB : GRN, 15);
  if (zn === 1 || zn === 2) note('音の高さ ' + Math.round(beepFreq(d, z)) + ' Hz、間隔 ' + fmtN(beepInterval(d, z), 2) + ' 秒', rx + 16, 238, INK, 14);
  note('音：' + (mute14 ? 'オフ' : audioCtx && audioCtx.state === 'running' ? 'オン（小さめ）' : 'クリックかキーで開始') + '　' + (auto14 ? '自動で歩く人' : 'マウスが人'), rx + 16, 268, DIMC, 13);
  let g = { x: rx + 30, y: 360, w: 450, h: 200, x0: t14 - 8, x1: t14, y0: 250, y1: 950 };
  plotAxes(g, '最後の 8 秒', '鳴った音（縦 = 高さ Hz）', [], [300, 440, 660, 880]);
  for (let e of events14) {
    let x = gX(g, e[0]), y = gY(g, e[1]);
    if (e[2] === 'beep') { noStroke(); fill(...SKY); circle(x, y, 8); }
    else if (e[2] === 'stop') { stroke(...AMB); strokeWeight(3); line(x - 5, y, x + 5, y); }
    else if (e[2] === 'go') { stroke(...GRN); strokeWeight(3); line(x - 5, y, x + 5, y); }
    else { noStroke(); fill(...AMB, 120); circle(x, y, 6); }
  }
  legend(rx + 30, 610, [[SKY, 'ポッ（近いほど高く、間隔が短い）'], [AMB, '止まる：下がる 2 音、そのあと 2.5 秒ごとに小さく'], [GRN, '動き出す：上がる 2 音']]);
  note('音は人のいる側から（左右）。鳴りっぱなしにはしない', rx + 30, 690, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === 'a' || key === 'A') auto14 = !auto14;
  if (key === 'm' || key === 'M') mute14 = !mute14;
  if (key === UP_ARROW) zI = Math.min(ZONES14.length - 1, zI + 1);
  if (key === DOWN_ARROW) zI = Math.max(0, zI - 1);
  if (key === 'r' || key === 'R') { t14 = 0; ang14 = 0; events14 = []; inStop = false; next14 = 0; auto14 = true; }
  return false;
}

// やってみよう
// 1. 目を閉じて、音だけで腕にどれだけ近いかわかるか試そう（だれかにマウスを動かしてもらう）
// 2. 止まる区域で音が鳴りっぱなしだと、どう感じる？ 2.5 秒ごとの小さな音とくらべよう
// 3. ★ F_LO・F_HI を変えて、耳にやさしい高さをさがそう（高すぎる音は不安にさせる）
// 4. 音のほかに、光や振動で知らせるなら、どんな組み合わせがよいだろう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let z = ZONES14[1], ds = []; for (let i = 0; i <= 100; i++) ds.push(i * 0.02);
  check('近いほど音の間隔が短い（距離について単調）、遠いほど低い音', ds.every((d, i) => i === 0 || (beepInterval(d, z) >= beepInterval(ds[i - 1], z) && beepFreq(d, z) <= beepFreq(ds[i - 1], z))));
  check('ロボットの速さ：止まる区域でちょうど 0、減速の区域で 0〜1、外で 1', ds.every((d) => { let s = speedScale(d, z); return d < z[0] ? s === 0 : d < z[1] ? s >= 0 && s <= 1 : s === 1; }));
  let save = [inStop, next14, remind14]; inStop = false; next14 = 0; remind14 = 0;
  let out = []; for (let k = 0; k < 600; k++) soundTick(k / 60, 0.9, z, out);
  let n = out.length, want = Math.floor(10 / beepInterval(0.9, z));
  check('一定の距離 0.9 m に 10 秒：ポッの回数 = 10 秒 ÷ 間隔（±1）', Math.abs(n - want) <= 1 && out.every((e) => e[2] === 'beep'));
  out = []; inStop = false; next14 = 0; for (let k = 0; k < 600; k++) soundTick(k / 60, 2.0, z, out);
  check('区域の外では音は鳴らない（10 秒で 0 回）', out.length === 0);
  out = []; inStop = false; for (let k = 0; k < 600; k++) soundTick(k / 60, 0.2, z, out);
  check('止まる区域に 10 秒：2 音のあとは 2.5 秒ごとの小さな音だけ（鳴りっぱなしにしない、2 + 3 回）', out.length === 5 && out.filter((e) => e[2] === 'stop').length === 2);
  inStop = save[0]; next14 = save[1]; remind14 = save[2];
  check('全体の音量は小さめ（MASTER ≤ 0.1、1 つの音 ≤ 0.5）', MASTER <= 0.1 && VOL14 <= 0.5);
  reportSelfTest();
}

// ==================================================
// ここから下は「安全の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（安全標識：濃い紺の地に白い文字、黄色 = 注意、緑 = 安全。色だけでなく形や線でも区別する）
const BG = [11, 22, 40];                 // 背景（濃い紺）
const INK = [236, 240, 246];             // 文字（白）
const AMB = [255, 194, 51], GRN = [60, 203, 138], SKY = [120, 186, 250], CORAL = [255, 120, 100], LILAC = [190, 160, 250];
const DIMC = [140, 154, 176], PANEL = [20, 35, 60], LINEC = [58, 78, 110], GRIDC = [17, 31, 53];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function navyBoard() {                  // 紺の地にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hazardRect(x, y, w, h, col, gap, round) {   // 黄色と紺のしま模様（立ち入り禁止の印）。しまは長方形（round なら円）の中だけ
  if (!(w > 1 && h > 1)) return;
  push(); let ctx = drawingContext; ctx.save(); ctx.beginPath();
  if (round) ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI); else ctx.rect(x, y, w, h);
  ctx.clip();
  noStroke(); fill(...BG); rect(x, y, w, h);
  stroke(...(col || AMB)); strokeWeight((gap || 16) * 0.45);
  for (let s = -h; s < w + h; s += gap || 16) line(x + s, y + h, x + s + h, y);
  ctx.restore(); pop();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 2 関節の腕（根元が原点）。順運動学と逆運動学（届かない点は届くいちばん近い点にする）
function fk2(q, l1, l2) { let x1 = l1 * Math.cos(q[0]), y1 = l1 * Math.sin(q[0]); return [[x1, y1], [x1 + l2 * Math.cos(q[0] + q[1]), y1 + l2 * Math.sin(q[0] + q[1])]]; }
function ik2(x, y, l1, l2, elbow) {
  let r = Math.hypot(x, y), lo = Math.abs(l1 - l2) + 1e-6, hi = l1 + l2 - 1e-6, rr = clampv(r, lo, hi);
  if (r < 1e-9) { x = rr; y = 0; } else { x *= rr / r; y *= rr / r; }
  let c2 = clampv((rr * rr - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1), q2 = (elbow || 1) * Math.acos(c2);
  return [Math.atan2(y, x) - Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2)), q2];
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）。人のそばで鳴らす「お知らせ」の音
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, delay) {   // 1 つの短い音：やわらかく立ち上がって消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'sine'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
