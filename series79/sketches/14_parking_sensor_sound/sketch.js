// ============================================
// 14 駐車センサの音 🔊 ─ 後ろのバンパーに 4 つの超音波センサ。いちばん近い物までの距離が短いほど「ピッ ピッ」の間隔が短くなり、
// 30 cm より近いと鳴りっぱなし。矢印キーで車を動かして、白い線の枠（2 台の車のあいだ）にバックで入れよう
// センサの距離 = 扇形の中の 5 本の光線と、壁・車の四角の辺との交わり（式で計算）。車の動きは 00 の自転車モデル（その場では回れない）
// ↑ 前へ / ↓ バック / ← → ハンドル（押している間）/ スペース 音 オン ⇔ オフ / R 最初から　（音量は小さめ。最初にクリックかキーで音が出る）
// ============================================

const SENS_RANGE = 2.5, SENS_HALF = 0.26;   // ★ センサが届く距離（m）と、扇形の半分の角度（rad）
const BEEP_FAR = 1.5, BEEP_NEAR = 0.3;  // ★ これより遠いと鳴らない・これより近いと鳴りっぱなし（m）
const BEEP_HZ = 1100, BEEP_VOL = 0.35;  // ★ 音の高さと大きさ（全体の音量 MASTER も掛かる）
const DRIVE_V = 1.6, STEER_W = 0.9;     // ★ 動く速さ（m/s）とハンドルを切る速さ（rad/s）
let ego14 = null, obst14 = [], bay14 = null, dl14 = 0, sound14 = true, nextBeep = 0, sens14 = [], crash14 = 0, parked14 = false, flash14 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  buildLot(); reset14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rectObj(cx, cy, w, h, ang) { return { cx, cy, w, h, ang: ang || 0 }; }   // 中心・幅（向きの方向）・高さ・向き
function rectCorners(r) { let c = Math.cos(r.ang), s = Math.sin(r.ang), out = []; for (let [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) out.push([r.cx + c * a * r.w / 2 - s * b * r.h / 2, r.cy + s * a * r.w / 2 + c * b * r.h / 2]); return out; }
function buildLot() {                   // 駐車場：奥の壁、左右に止まっている車、白い線の枠（車の後ろが壁の方）
  obst14 = [rectObj(0, -6.3, 24, 0.6), rectObj(-2.9, -3.2, 4.5, 1.8, Math.PI / 2), rectObj(2.9, -3.2, 4.5, 1.8, Math.PI / 2), rectObj(-12.3, 0, 0.6, 13), rectObj(12.3, 0, 0.6, 13)];
  bay14 = rectObj(0, -3.4, 2.6, 5.2);
}
function reset14() { ego14 = vehNew(-6, 3, 0, 0); dl14 = 0; crash14 = 0; parked14 = false; }
function egoRect(c) { let cx = c.x + Math.cos(c.th) * (VEH_LEN / 2 - VEH_REAR), cy = c.y + Math.sin(c.th) * (VEH_LEN / 2 - VEH_REAR); return rectObj(cx, cy, VEH_LEN, VEH_WID, c.th); }
// ---- 光線と四角の交わり：辺 4 本の線分との交わりのうち、いちばん近いもの
function raySeg(ox, oy, dx, dy, ax, ay, bx, by) {
  let ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) return Infinity;
  let t = ((ax - ox) * ey - (ay - oy) * ex) / den, u = ((ax - ox) * dy - (ay - oy) * dx) / den;
  return t >= 0 && u >= 0 && u <= 1 ? t : Infinity;
}
function rayRects(ox, oy, a, rects) { let dx = Math.cos(a), dy = Math.sin(a), best = Infinity; for (let r of rects) { let p = rectCorners(r); for (let i = 0; i < 4; i++) best = Math.min(best, raySeg(ox, oy, dx, dy, p[i][0], p[i][1], p[(i + 1) % 4][0], p[(i + 1) % 4][1])); } return best; }
function sensors(c, rects) {           // 後ろのバンパーの 4 つのセンサ：位置と向き、扇形の中の 5 本でいちばん近い距離
  let bx = c.x - Math.cos(c.th) * VEH_REAR, by = c.y - Math.sin(c.th) * VEH_REAR, back = c.th + Math.PI, out = [];
  for (let [off, tilt] of [[-0.8, -0.5], [-0.3, -0.1], [0.3, 0.1], [0.8, 0.5]]) {
    let sx = bx - Math.sin(c.th) * off, sy = by + Math.cos(c.th) * off, d = SENS_RANGE;
    for (let k = -2; k <= 2; k++) d = Math.min(d, rayRects(sx, sy, back - tilt + k * SENS_HALF / 2, rects));
    out.push({ x: sx, y: sy, a: back - tilt, d });
  }
  return out;
}
function beepInterval(d) { if (d >= BEEP_FAR) return Infinity; if (d <= BEEP_NEAR) return 0; return 0.08 + 0.7 * (d - BEEP_NEAR) / (BEEP_FAR - BEEP_NEAR); }   // 秒。0 = 鳴りっぱなし
function overlap(A, B) {               // 2 つの四角が重なるか（分離軸の定理：4 本の軸のどれかで影が離れていれば重ならない）
  let pa = rectCorners(A), pb = rectCorners(B);
  for (let r of [A, B]) for (let ax of [[Math.cos(r.ang), Math.sin(r.ang)], [-Math.sin(r.ang), Math.cos(r.ang)]]) {
    let pr = (ps) => ps.map((p) => p[0] * ax[0] + p[1] * ax[1]), a = pr(pa), b = pr(pb);
    if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a)) return false;
  }
  return true;
}

function draw() {
  background(...BG);
  hudTitle('駐車センサの音：後ろの物までの距離で「ピッ ピッ」の間隔が変わる', '↑ 前へ　↓ バック　← → ハンドル（押している間）　スペース 音 ' + (sound14 ? 'オン' : 'オフ') + '　R 最初から　（最初にクリックかキーで音が出る。音量は小さめから）');
  let dt = 1 / 60, v = keyIsDown(UP_ARROW) ? DRIVE_V : keyIsDown(DOWN_ARROW) ? -DRIVE_V : 0;
  if (keyIsDown(LEFT_ARROW)) dl14 += STEER_W * dt; if (keyIsDown(RIGHT_ARROW)) dl14 -= STEER_W * dt; dl14 = clampv(dl14, -DMAX, DMAX);
  let prev = Object.assign({}, ego14); ego14.v = v; vehStep(ego14, dl14, 0, dt, -DRIVE_V, DRIVE_V);
  ego14.x = clampv(ego14.x, -11, 11); ego14.y = clampv(ego14.y, -6, 6);
  if (obst14.some((o) => overlap(egoRect(ego14), o))) { Object.assign(ego14, prev); ego14.v = 0; crash14 = 30; }
  sens14 = sensors(ego14, obst14);
  let dmin = Math.min(...sens14.map((s) => s.d)), iv = beepInterval(dmin), now = millis() / 1000;
  if (sound14 && isFinite(iv) && now >= nextBeep) { playTone(BEEP_HZ, BEEP_VOL, iv === 0 ? 0.12 : 0.07, 'sine'); nextBeep = now + (iv === 0 ? 0.1 : iv); flash14 = 6; }
  if (!isFinite(iv)) nextBeep = Math.min(nextBeep, now);
  let er = egoRect(ego14), inBay = rectCorners(er).every((p) => Math.abs(p[0] - bay14.cx) < bay14.w / 2 + 0.05 && Math.abs(p[1] - bay14.cy) < bay14.h / 2 + 0.05);
  parked14 = inBay && Math.abs(wrapAng(ego14.th - Math.PI / 2)) < 0.17;
  // ---- 描く
  let sc = Math.min((width - 480) / 25, (height - 130) / 13.5), vw = { cx: 20 + (width - 480) / 2, cy: 100 + (height - 120) / 2, sc };
  noStroke(); fill(...ROADC); rect(wX(vw, -12), wY(vw, 6.5), 24 * sc, 13 * sc, 6);
  stroke(...EDGEC); strokeWeight(2); noFill(); let bc = rectCorners(bay14); line(wX(vw, bc[1][0]), wY(vw, bc[1][1]), wX(vw, bc[2][0]), wY(vw, bc[2][1])); line(wX(vw, bc[0][0]), wY(vw, bc[0][1]), wX(vw, bc[3][0]), wY(vw, bc[3][1]));
  for (let o of obst14) { let p = rectCorners(o); fill(...(o.w > 4 && o.h < 2 && o.ang ? [120, 126, 140] : [90, 94, 104])); noStroke(); beginShape(); for (let q of p) vertex(wX(vw, q[0]), wY(vw, q[1])); endShape(CLOSE); }
  for (let s of sens14) {
    let col = s.d < BEEP_NEAR ? TAILR : s.d < BEEP_FAR ? LANEY : MINT; noStroke(); fill(...col, 60);
    arc(wX(vw, s.x), wY(vw, s.y), 2 * s.d * sc, 2 * s.d * sc, -(s.a + SENS_HALF), -(s.a - SENS_HALF), PIE);
    fill(...col); circle(wX(vw, s.x), wY(vw, s.y), 6);
  }
  drawVeh(vw, ego14, parked14 ? MINT : crash14 > 0 ? TAILR : [200, 206, 216]);
  if (crash14 > 0) { crash14--; note('ぶつかった！', wX(vw, ego14.x) - 30, wY(vw, ego14.y) - 30, TAILR, 18); }
  // ---- 右：数で見る
  let x = width - 440, y = 110;
  panelBox(x, y, 420, 420);
  note('いちばん近い物まで', x + 16, y + 30, INK, 15);
  note(dmin >= SENS_RANGE ? '2.5 m より遠い' : fmtN(dmin, 2) + ' m', x + 16, y + 74, dmin < BEEP_NEAR ? TAILR : dmin < BEEP_FAR ? LANEY : MINT, 40);
  note(isFinite(iv) ? (iv === 0 ? 'ピーーー（鳴りっぱなし）' : 'ピッ の間隔 ' + fmtN(iv, 2) + ' 秒') : '鳴らない', x + 16, y + 110, INK, 16);
  if (flash14 > 0) { flash14--; noStroke(); fill(...LANEY); circle(x + 380, y + 60, 26); }
  sens14.forEach((s, i) => { note('センサ ' + (i + 1), x + 16, y + 150 + i * 26, DIMC, 13); noStroke(); fill(...PANEL); rect(x + 90, y + 138 + i * 26, 260, 14, 3); fill(...(s.d < BEEP_NEAR ? TAILR : s.d < BEEP_FAR ? LANEY : MINT)); rect(x + 90, y + 138 + i * 26, 260 * clampv(s.d / SENS_RANGE, 0, 1), 14, 3); note(fmtN(s.d, 2) + ' m', x + 360, y + 150 + i * 26, INK, 13); });
  let g = { x: x + 50, y: y + 270, w: 340, h: 100, x0: 0, x1: 2.5, y0: 0, y1: 0.8 };
  plotAxes(g, '距離（m）', 'ピッ の間隔（秒）', [0, BEEP_NEAR, BEEP_FAR, 2.5], [0, 0.4, 0.8]);
  let pts = []; for (let d = BEEP_NEAR + 0.01; d < BEEP_FAR; d += 0.02) pts.push([gX(g, d), gY(g, beepInterval(d))]); stroke(...LANEY); strokeWeight(2); polyline(pts);
  if (dmin < BEEP_FAR && dmin > BEEP_NEAR) { noStroke(); fill(...TAILR); circle(gX(g, dmin), gY(g, iv), 9); }
  note(parked14 ? '駐車できた！' : '白い線の枠に、まっすぐバックで入れよう', x, y + 460, parked14 ? MINT : DIMC, parked14 ? 22 : 14);
  note('前輪だけで曲がるので、切り返すことも（00 の最小の円）', x, y + 486, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  startAudio();
  if (key === ' ') sound14 = !sound14;
  if (key === 'r' || key === 'R') reset14();
  return false;
}
function mousePressed() { startAudio(); }

// やってみよう
// 1. 目をつぶって、音だけで壁の近くまでバックしてみよう。30 cm で止められる？
// 2. BEEP_FAR を 2.5 にすると、どこから鳴り始める？ 間隔の式（グラフ）を自分で変えてみよう
// 3. センサの扇形が届かない場所（死角）はどこ？ SENS_HALF を小さくすると？
// 4. 前のバンパーにもセンサをつけて、音の高さを変えてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let rs = [rectObj(3, 1, 2, 1, 0.4), rectObj(-2, 4, 1, 3, -0.2)], ok = true;
  rngPush(1414);
  for (let k = 0; k < 20; k++) {
    let ox = rndRange(-1, 1), oy = rndRange(0, 2), a = rndRange(0, 2 * Math.PI), d = rayRects(ox, oy, a, rs), m = Infinity;
    for (let s = 0; s < 15; s += 0.002) { let px = ox + s * Math.cos(a), py = oy + s * Math.sin(a); if (rs.some((r) => { let c = Math.cos(r.ang), sn = Math.sin(r.ang), u = (px - r.cx) * c + (py - r.cy) * sn, v = -(px - r.cx) * sn + (py - r.cy) * c; return Math.abs(u) <= r.w / 2 && Math.abs(v) <= r.h / 2; })) { m = s; break; } }
    if (!(isFinite(d) === isFinite(m)) || (isFinite(d) && Math.abs(d - m) > 0.005)) ok = false;
  }
  rngPop();
  check('光線と四角の交わり（式）= 少しずつ進めて調べた距離（20 本、差 < 5 mm）', ok);
  let mono = true, prevI = -1; for (let d = BEEP_NEAR + 0.01; d < BEEP_FAR; d += 0.05) { let i = beepInterval(d); if (i <= prevI) mono = false; prevI = i; }
  check('ピッ の間隔は距離が近いほど短く、1.5 m より遠いと鳴らない、30 cm より近いと鳴りっぱなし', mono && beepInterval(2) === Infinity && beepInterval(0.2) === 0);
  check('重なり判定：重なる 2 つ・離れた 2 つ・回した四角', overlap(rectObj(0, 0, 2, 1), rectObj(1.5, 0.5, 2, 1)) && !overlap(rectObj(0, 0, 2, 1), rectObj(3, 0, 2, 1)) && !overlap(rectObj(0, 0, 4, 0.5, 0.7), rectObj(1.5, -1.6, 1, 1)));
  let c = vehNew(0, 0, 0, -1); c.dl = 0.3; vehStep(c, 0.3, 0, 0.5, -2, 2);
  check('バック（v < 0）でハンドルを左に切ると、向きは右回りに変わる（dθ/dt = v tan δ / L < 0）', c.th < 0 && c.x < 0);
  let wall = [rectObj(0, -10, 20, 1)], e = vehNew(0, -10 + 0.5 + 1.0 + VEH_REAR, Math.PI / 2, 0), sm = sensors(e, wall);
  check('壁から 1.0 m の所に後ろのバンパー：まん中の 2 つのセンサは 1.0 m（< 1 cm）', Math.abs(Math.min(sm[1].d, sm[2].d) - 1.0) < 0.01);
  reportSelfTest();
}

// ==================================================
// ここから下は「自動運転の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の高速道路：アスファルトの濃い灰色、白い文字、車線の黄色、テールランプの赤）
const BG = [34, 36, 40];                 // 背景（夜のアスファルト）
const INK = [236, 236, 230];             // 文字（白）
const LANEY = [246, 198, 56], TAILR = [238, 70, 64], HEADC = [120, 196, 246], MINT = [120, 216, 150], LILAC = [184, 160, 240], ORNG = [246, 146, 60];
const DIMC = [150, 152, 160], PANEL = [48, 51, 57], LINEC = [84, 88, 98], ROADC = [62, 65, 71], EDGEC = [214, 214, 206], GROUNDC = [26, 29, 32];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapAng(a) { if (!isFinite(a)) return 0; a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function toDeg(a) { return a * 180 / Math.PI; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function insetDraw(x, y, w, h, fn) {    // (x, y, w, h) の四角の中だけに描く（はみ出しを切る）
  push(); drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(x, y, w, h); drawingContext.clip(); fn(); drawingContext.restore(); pop();
}
// ---- 地面の座標（メートル、y は上が +）→ 画面。vw = { cx, cy, sc }（sc = 1 m あたりの画素）
function wX(vw, x) { return vw.cx + x * vw.sc; }
function wY(vw, y) { return vw.cy - y * vw.sc; }
function wPath(vw, pts, col, sw, al) {  // ワールド座標の点列を折れ線で（2 点以上のときだけ）
  if (pts.length < 2) return;
  stroke(col[0], col[1], col[2], al === undefined ? 255 : al); strokeWeight(sw || 2); noFill();
  beginShape(); for (let p of pts) vertex(wX(vw, p[0]), wY(vw, p[1])); endShape();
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
// ---- 運動学の自転車モデル：前の 2 輪を 1 輪、後ろの 2 輪を 1 輪にまとめた車。位置 (x, y) は後ろの車軸のまん中
//   dx/dt = v cos θ、dy/dt = v sin θ、dθ/dt = v tan δ / L（δ = 前輪の角度、L = ホイールベース = 前後の車軸の距離）
const WBASE = 2.7;                      // ★ ホイールベース L（m）
const DMAX = 0.6;                       // ★ 前輪の最大の角度（rad、約 34°）
const DRATE = 1.2;                      // ★ ハンドルを切る速さの上限（rad/s）
const VEH_LEN = 4.5, VEH_WID = 1.8, VEH_REAR = 0.9;   // 車体の長さ・幅・後ろの車軸から後ろの端まで（m）
function vehNew(x, y, th, v, L) { return { x, y, th, v: v || 0, dl: 0, L: L || WBASE, tau: 0, hint: -1 }; }
function bikeDeriv(L, s, dl) { return [s[3] * Math.cos(s[2]), s[3] * Math.sin(s[2]), s[3] * Math.tan(dl) / L]; }
function vehStep(c, dcmd, acc, dt, vmin, vmax) {  // 1 歩：ハンドルの指令 dcmd に、遅れ tau と速さの上限つきで近づけ、RK4 で進める
  let tgt = clampv(dcmd, -DMAX, DMAX), want = c.tau > 0 ? c.dl + (tgt - c.dl) * Math.min(1, dt / c.tau) : tgt;
  c.dl = clampv(c.dl + clampv(want - c.dl, -DRATE * dt, DRATE * dt), -DMAX, DMAX);
  let s = [c.x, c.y, c.th, c.v], add = (p, k, h) => [p[0] + k[0] * h, p[1] + k[1] * h, p[2] + k[2] * h, p[3]];
  let k1 = bikeDeriv(c.L, s, c.dl), k2 = bikeDeriv(c.L, add(s, k1, dt / 2), c.dl), k3 = bikeDeriv(c.L, add(s, k2, dt / 2), c.dl), k4 = bikeDeriv(c.L, add(s, k3, dt), c.dl);
  c.x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); c.y += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
  c.th = wrapAng(c.th + dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]));
  c.v = clampv(c.v + (acc || 0) * dt, vmin === undefined ? -5 : vmin, vmax === undefined ? 40 : vmax);
  if (!isFinite(c.x) || !isFinite(c.y)) { c.x = 0; c.y = 0; c.v = 0; }
}
function frontOf(c) { return [c.x + c.L * Math.cos(c.th), c.y + c.L * Math.sin(c.th)]; }   // 前の車軸のまん中
function turnRadius(L, dl) { return Math.abs(dl) < 1e-9 ? Infinity : L / Math.tan(Math.abs(dl)); }  // 後ろの車軸が描く円の半径
function drawVeh(vw, c, col, opt) {     // 上から見た車（ロゴなどは描かない、ただの箱）。opt.ghost なら半透明
  opt = opt || {}; let s = vw.sc, al = opt.ghost ? 110 : 255;
  push(); translate(wX(vw, c.x), wY(vw, c.y)); rotate(-c.th);
  let L = c.L || WBASE, len = Math.max(VEH_LEN, L + 1.6), r0 = -VEH_REAR, w = VEH_WID;
  noStroke(); fill(16, 16, 18, al);                                     // タイヤ
  for (let [px, ang] of [[0, 0], [L, -(c.dl || 0)]]) for (let sy of [-1, 1]) { push(); translate(px * s, sy * w * 0.42 * s); rotate(ang); rect(-0.36 * s, -0.12 * s, 0.72 * s, 0.24 * s, 2); pop(); }
  fill(col[0], col[1], col[2], al); stroke(0, 0, 0, al * 0.6); strokeWeight(1);
  rect(r0 * s, -w / 2 * s, len * s, w * s, 0.35 * s);
  noStroke(); fill(20, 26, 34, al * 0.7); rect((L - 0.2) * s, -w * 0.4 * s, 0.7 * s, w * 0.8 * s, 2);   // 前の窓
  fill(...TAILR, al); rect(r0 * s, -w * 0.45 * s, 0.18 * s, 0.4 * s); rect(r0 * s, w * 0.05 * s, 0.18 * s, 0.4 * s);   // テールランプ
  fill(250, 246, 220, al); rect((r0 + len - 0.16) * s, -w * 0.45 * s, 0.16 * s, 0.36 * s); rect((r0 + len - 0.16) * s, w * 0.09 * s, 0.16 * s, 0.36 * s);
  pop();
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
  if (g.y0 < 0 && g.y1 > 0) { stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); }
  noStroke(); textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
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
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function lossPlot(g, hist, col, lab) {  // 学習曲線（縦は対数）
  let lo = Infinity, hi = -Infinity; for (let v of hist) if (v > 0 && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!(hi > 0)) { lo = 0.01; hi = 1; }
  let L0 = Math.floor(Math.log10(lo)), L1 = Math.max(L0 + 1, Math.ceil(Math.log10(hi))), gg = Object.assign({}, g, { x0: 0, x1: Math.max(10, hist.length), y0: L0, y1: L1 });
  plotAxes(gg, '学習の回数', lab || '損失（対数）', [0, gg.x1], []);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let e = L0; e <= L1; e++) text('1e' + e, g.x - 4, gY(gg, e));
  drawCurve(gg, hist.map((v) => Math.log10(Math.max(v, 1e-12))), col, 2);
}
// ---- 音の道具（Web Audio）。全体の音量 MASTER は 0.2 以下
const MASTER = 0.12;                   // ★ 全体の音量（0.2 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.2, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, delay) {   // 1 つの音：すぐ立ち上がって指数的に消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.01); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'triangle'; o.frequency.setValueAtTime(clampv(freq, 30, 8000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : TAILR)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
