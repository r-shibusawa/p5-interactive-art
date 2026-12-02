// ============================================
// 09 候補の道から選ぶ ─ 道に沿った座標（フレネ座標：道に沿った距離 s と、横のずれ d）で、たくさんの候補の動きを作り、点数で 1 本選ぶ
// 横：今の d・速さ・加速度から、T 秒後に目標の d（車線のまん中）でぴったり止まる 5 次多項式。前後：目標の速さになる 4 次多項式
// 点数 = なめらかさ（加加速度 = ジャークの 2 乗の積分）+ 速さが目標から遠い + 追い越し車線にいる + 時間がかかる。ぶつかる候補（赤）は選ばない
// 0.2 秒ごとに選び直して、前の遅い車を追い越す（マス目の地図の上で道を探す A*・RRT はシリーズ 21 の 07・08）
// ↑↓ 目標の速さ / ← → なめらかさの重み / スペース 前に遅い車を出す / R 最初から
// ============================================

const LANE_D = [1.75, -1.75];           // ★ 車線のまん中（d は道の左が +。左 = 走行車線、右 = 追い越し車線。左側通行）
const T_LIST = [2, 3, 4, 5];            // ★ 横に動き終わるまでの時間の候補（s）
const DV_LIST = [-6, -3, 0];            // ★ 目標の速さからの差の候補（m/s）
const HOR9 = 5, DT9 = 0.1;              // 候補を調べる長さ（s）と刻み
const KJ_LIST = [0.02, 0.1, 0.5];       // ★ なめらかさの重み
const KV = 1, KD = 0.6, KT = 0.5;       // ★ 速さ・追い越し車線にいる・時間の重み
let tr9 = null, ego9 = null, others9 = [], cands9 = [], best9 = null, vDes = 15, kjSel = 1, tPlan = 0, t9 = 0, passed9 = 0, hit9 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  tr9 = trkMake(19, 8, 150, 100, 0.12, 3.5);
  reset9();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset9() {
  ego9 = { s: 0, sv: 12, sa: 0, d: LANE_D[0], dv: 0, da: 0 }; t9 = 0; passed9 = 0; hit9 = 0;
  others9 = [{ s: 45, v: 7, d: LANE_D[0] }, { s: 5, v: 13, d: LANE_D[1] }, { s: 160, v: 9, d: LANE_D[0] }];
  plan9();
}
// ---- 多項式
function quintic(x0, v0, a0, x1, v1, a1, T) {   // 5 次：両はしの 位置・速さ・加速度 をぴったり合わせる
  let c = mSolve([[T ** 3, T ** 4, T ** 5], [3 * T ** 2, 4 * T ** 3, 5 * T ** 4], [6 * T, 12 * T ** 2, 20 * T ** 3]],
    [x1 - (x0 + v0 * T + a0 / 2 * T * T), v1 - (v0 + a0 * T), a1 - a0]) || [0, 0, 0];
  return [x0, v0, a0 / 2, c[0], c[1], c[2]];
}
function quartic(x0, v0, a0, v1, a1, T) {       // 4 次：はじめの 位置・速さ・加速度 と、終わりの 速さ・加速度
  let c = mSolve([[3 * T ** 2, 4 * T ** 3], [6 * T, 12 * T ** 2]], [v1 - (v0 + a0 * T), a1 - a0]) || [0, 0];
  return [x0, v0, a0 / 2, c[0], c[1], 0];
}
function polyAt(c, t, der) {            // der = 0 位置、1 速さ、2 加速度、3 ジャーク
  let s = 0; for (let k = der; k < 6; k++) { let f = 1; for (let q = 0; q < der; q++) f *= k - q; s += f * c[k] * Math.pow(t, k - der); } return s;
}
function evalPoly(c, t, T) {            // T より後は、T のときの速さでまっすぐ（加速度 0）
  if (t <= T) return [polyAt(c, t, 0), polyAt(c, t, 1), polyAt(c, t, 2), polyAt(c, t, 3)];
  let x = polyAt(c, T, 0), v = polyAt(c, T, 1); return [x + v * (t - T), v, 0, 0];
}
// ---- 候補を作って点数をつける
function makeCands(e, obs, vd, kj) {
  let out = [];
  for (let dT of LANE_D) for (let T of T_LIST) for (let dv of DV_LIST) {
    let vT = Math.max(0, vd + dv), cd = quintic(e.d, e.dv, e.da, dT, 0, 0, T), cs = quartic(e.s, e.sv, e.sa, vT, 0, T), pts = [], jerk = 0, ok = true, hit = false;
    for (let t = 0; t <= HOR9 + 1e-9; t += DT9) {
      let D = evalPoly(cd, t, T), S = evalPoly(cs, t, T);
      jerk += (D[3] ** 2 + S[3] ** 2) * DT9;
      if (Math.abs(S[2]) > 5 || S[1] < -0.1 || Math.abs(D[0]) > 3) ok = false;          // 加速・減速が強すぎる、バック、道の外
      if (t > 0 && collides(S[0], D[0], obs, t)) hit = true;
      pts.push([t, S[0], D[0], S[1]]);
    }
    let cost = kj * jerk + KV * (vd - vT) ** 2 + KD * (dT - LANE_D[0]) ** 2 + KT * T;
    out.push({ dT, T, vT, pts, cost, ok, hit, jerk });
  }
  return out;
}
function collides(s, d, obs, t) {       // 相手を等速で予測し、車の四角（長さ 4.5 m、幅 1.8 m）+ 余裕 が重なるか
  for (let o of obs) if (Math.abs(s - (o.s + o.v * t)) < 6 && Math.abs(d - o.d) < 2.2) return true;
  return false;
}
function pickBest(cs) { let b = null; for (let c of cs) if (c.ok && !c.hit && (!b || c.cost < b.cost)) b = c; return b; }
function plan9() {
  let obs = others9.map((o) => ({ s: unwrapS(o.s, ego9.s), v: o.v, d: o.d }));
  cands9 = makeCands(ego9, obs, vDes, KJ_LIST[kjSel]); best9 = pickBest(cands9); tPlan = 0;
  if (!best9) {                          // 全部ぶつかる → いちばん強いブレーキで車線を保つ
    let cs = quartic(ego9.s, ego9.sv, ego9.sa, 0, 0, Math.max(0.5, ego9.sv / 5)), cd = quintic(ego9.d, ego9.dv, ego9.da, ego9.d, 0, 0, 2);
    best9 = { dT: ego9.d, T: 2, vT: 0, pts: [], cost: Infinity, cd, cs, emergency: true }; best9.cs = cs;
  } else { best9.cd = quintic(ego9.d, ego9.dv, ego9.da, best9.dT, 0, 0, best9.T); best9.cs = quartic(ego9.s, ego9.sv, ego9.sa, best9.vT, 0, best9.T); }
}
function unwrapS(s, ref) { let L = tr9 ? tr9.len : 1e9; return ref + ((((s - ref) % L) + 1.5 * L) % L) - 0.5 * L; }   // 自分の近くに見えるように道のりを直す
function step9(dt) {
  tPlan += dt; t9 += dt;
  let rel0 = others9.map((o) => unwrapS(o.s, ego9.s) - ego9.s);
  let D = evalPoly(best9.cd, tPlan, best9.emergency ? 2 : best9.T), S = evalPoly(best9.cs, tPlan, best9.emergency ? Math.max(0.5, ego9.sv / 5) : best9.T);
  ego9 = { s: S[0], sv: Math.max(0, S[1]), sa: S[2], d: clampv(D[0], -3, 3), dv: D[1], da: D[2] };
  others9.forEach((o, i) => { o.s += o.v * dt; let after = unwrapS(o.s, ego9.s) - ego9.s; if (rel0[i] > 0 && after <= 0 && rel0[i] < 20) passed9++; });   // 前にいた車が後ろへ = 追い越した
  for (let o of others9) { let ds = unwrapS(o.s, ego9.s) - ego9.s; if (Math.abs(ds) < 4.5 && Math.abs(ego9.d - o.d) < 1.8) hit9++; }
  if (tPlan >= 0.2 - 1e-9) plan9();
}
function frenetToXY(s, d) { let p = trkAt(tr9, s); return [p[0] - Math.sin(p[2]) * d, p[1] + Math.cos(p[2]) * d, p[2]]; }

function draw() {
  background(...BG);
  hudTitle('候補の道から選ぶ：フレネ座標の 5 次多項式でたくさん作り、点数で 1 本', '↑↓ 目標の速さ（いま ' + vDes + ' m/s）　← → なめらかさの重み（いま ' + KJ_LIST[kjSel] + '）　スペース 前に遅い車を出す　R 最初から');
  step9(1 / 60);
  let sc = 7, aw = width - 480, p0 = frenetToXY(ego9.s + 25, 0), vw = { cx: 20 + aw / 2 - p0[0] * sc, cy: 100 + (height - 110) / 2 + p0[1] * sc, sc };
  noStroke(); fill(...GROUNDC); rect(20, 96, aw, height - 106);
  insetDraw(20, 96, aw, height - 106, () => {
    let q = trkNear(tr9, frenetToXY(ego9.s, 0)[0], frenetToXY(ego9.s, 0)[1], -1); drawTrkLocal(tr9, vw, q.i + 50, 170);
    for (let c of cands9) { let pts = c.pts.map((p) => frenetToXY(p[1], p[2])); wPath(vw, pts, c.hit || !c.ok ? TAILR : HEADC, 1, c.hit || !c.ok ? 70 : 110); }
    if (best9 && best9.pts.length) wPath(vw, best9.pts.map((p) => frenetToXY(p[1], p[2])), MINT, 4);
    for (let o of others9) { let p = frenetToXY(o.s, o.d); drawVeh(vw, { x: p[0] - Math.cos(p[2]) * 1.35, y: p[1] - Math.sin(p[2]) * 1.35, th: p[2], dl: 0, L: WBASE }, [150, 156, 170]); let w = frenetToXY(o.s + o.v * 2, o.d); stroke(...DIMC); strokeWeight(1); line(wX(vw, p[0]), wY(vw, p[1]), wX(vw, w[0]), wY(vw, w[1])); }
    let e = frenetToXY(ego9.s, ego9.d), ang = e[2] + Math.atan2(ego9.dv, Math.max(1, ego9.sv));
    drawVeh(vw, { x: e[0] - Math.cos(ang) * 1.35, y: e[1] - Math.sin(ang) * 1.35, th: ang, dl: 0, L: WBASE }, MINT);
  });
  note('水色 = 候補（' + cands9.length + ' 本）、赤 = ぶつかる・無理な候補、緑 = 選んだ 1 本。灰の線 = 相手の 2 秒後（等速の予測）', 30, height - 16, INK, 13);
  // ---- 右：選んだ候補の中身
  let x = width - 445, g = { x: x + 40, y: 130, w: 380, h: 140, x0: 0, x1: HOR9, y0: -3, y1: 3 };
  plotAxes(g, '時間（s）', '横のずれ d（m、左が +）：選んだ候補', [0, 1, 2, 3, 4, 5], [-1.75, 0, 1.75]);
  for (let c of cands9) if (c.ok && !c.hit) { stroke(...HEADC, 60); strokeWeight(1); polyline(c.pts.map((p) => [gX(g, p[0]), gY(g, p[2])])); }
  if (best9 && best9.pts.length) { stroke(...MINT); strokeWeight(3); polyline(best9.pts.map((p) => [gX(g, p[0]), gY(g, p[2])])); }
  let g2 = { x: x + 40, y: 330, w: 380, h: 120, x0: 0, x1: HOR9, y0: 0, y1: 25 };
  plotAxes(g2, '時間（s）', '速さ（m/s）：選んだ候補', [0, 5], [0, 10, 20]);
  if (best9 && best9.pts.length) { stroke(...MINT); strokeWeight(3); polyline(best9.pts.map((p) => [gX(g2, p[0]), gY(g2, p[3])])); }
  stroke(...LANEY); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(g2.x, gY(g2, vDes), g2.x + g2.w, gY(g2, vDes)); drawingContext.setLineDash([]);
  let ty = 510;
  if (best9 && !best9.emergency) {
    note('選んだ：' + (best9.dT === LANE_D[1] ? '追い越し車線' : '走行車線') + 'へ ' + best9.T + ' 秒で、速さ ' + best9.vT + ' m/s', x, ty, MINT, 15);
    note('点数 = なめらかさ ' + fmtN(KJ_LIST[kjSel] * best9.jerk, 1) + ' + 速さ ' + fmtN(KV * (vDes - best9.vT) ** 2, 1) + ' + 車線 ' + fmtN(KD * (best9.dT - LANE_D[0]) ** 2, 1) + ' + 時間 ' + fmtN(KT * best9.T, 1), x, ty + 24, INK, 13);
  } else note('ぶつからない候補がない → 車線を保ってブレーキ', x, ty, TAILR, 15);
  let nHit = cands9.filter((c) => c.hit).length, nBad = cands9.filter((c) => !c.ok).length;
  note('ぶつかる候補 ' + nHit + ' 本、無理な候補 ' + nBad + ' 本（強すぎる加減速・道の外）', x, ty + 50, DIMC, 13);
  note('いまの速さ ' + fmtN(ego9.sv, 1) + ' m/s　追い越した台数 ' + passed9 + '　接触 ' + hit9 + ' コマ', x, ty + 74, INK, 14);
  note('5 次多項式：はじめと終わりの 位置・速さ・加速度', x, ty + 104, DIMC, 12); note('（6 つの条件）で 6 つの係数が決まる', x, ty + 122, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) vDes = Math.min(25, vDes + 1);
  if (key === DOWN_ARROW) vDes = Math.max(5, vDes - 1);
  if (key === RIGHT_ARROW) kjSel = Math.min(KJ_LIST.length - 1, kjSel + 1);
  if (key === LEFT_ARROW) kjSel = Math.max(0, kjSel - 1);
  if (key === ' ') { let o = others9[2]; o.s = ego9.s + 40; o.d = LANE_D[0]; o.v = 6; plan9(); }
  if (key === 'r' || key === 'R') reset9();
  return false;
}

// やってみよう
// 1. 遅い車に追いついたとき、どの候補が赤くなる？ 追い越し車線の車がいるときは、どう待つ？
// 2. ← → でなめらかさの重みを変えると、車線を変える時間 T はどう変わる？
// 3. ↑ で目標の速さを 25 m/s にすると、追い越しは早くなる？ 赤い候補は増える？
// 4. KD（追い越し車線にいる罰）を 0 にすると、追い越したあと走行車線に戻る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c = quintic(0.3, -0.4, 0.2, 1.75, 0.1, -0.05, 3.7), e0 = [0, 1, 2].map((k) => polyAt(c, 0, k)), e1 = [0, 1, 2].map((k) => polyAt(c, 3.7, k));
  check('5 次多項式：はじめ（0.3, −0.4, 0.2）と終わり（1.75, 0.1, −0.05）の 位置・速さ・加速度にぴったり（< 1e-9）', [0.3, -0.4, 0.2].every((v, k) => near(e0[k], v, 1e-9)) && [1.75, 0.1, -0.05].every((v, k) => near(e1[k], v, 1e-9)));
  let q = quartic(10, 12, 0.5, 15, 0, 3), q0 = [0, 1, 2].map((k) => polyAt(q, 0, k));
  check('4 次多項式：はじめの 位置・速さ・加速度 と、終わりの 速さ 15・加速度 0 にぴったり', near(q0[0], 10, 1e-9) && near(q0[1], 12, 1e-9) && near(q0[2], 0.5, 1e-9) && near(polyAt(q, 3, 1), 15, 1e-9) && near(polyAt(q, 3, 2), 0, 1e-9));
  let h = 1e-4, fdj = (polyAt(c, 1.2 + h, 2) - polyAt(c, 1.2 - h, 2)) / (2 * h);
  check('ジャーク（3 階の微分）の式 = 加速度の中心差分', near(polyAt(c, 1.2, 3), fdj, 1e-6));
  let t = trkMake(19, 8, 150, 100, 0.12, 3.5), keep = tr9; tr9 = t;
  let xy = frenetToXY(123.4, 1.2), back = trkNear(t, xy[0], xy[1], -1);
  check('フレネ座標 → 平面 → フレネ座標で元に戻る（s・d の差 < 5 cm）', Math.abs(back.s - 123.4) < 0.05 && Math.abs(back.ey - 1.2) < 0.05);
  check('ぶつかり判定：同じ車線の 3 m 前はぶつかる、隣の車線はぶつからない', collides(10, -1.75, [{ s: 13, v: 0, d: -1.75 }], 0) && !collides(10, -1.75, [{ s: 13, v: 0, d: 1.75 }], 0));
  let saveE = ego9, saveO = others9, saveC = cands9, saveB = best9;
  reset9(); let minGap = Infinity;
  for (let k = 0; k < 15 * 60; k++) { step9(1 / 60); for (let o of others9) { let ds = Math.abs(unwrapS(o.s, ego9.s) - ego9.s); if (Math.abs(ego9.d - o.d) < 1.8) minGap = Math.min(minGap, ds); } }
  check('決まった場面を 15 秒：ぶつからず（同じ車線の車間 > 4.5 m）、遅い車を 1 台以上追い越す', minGap > 4.5 && passed9 >= 1);
  tr9 = keep; ego9 = saveE; others9 = saveO; cands9 = saveC; best9 = saveB; t9 = 0; passed9 = 0; hit9 = 0;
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
// ---- 種つきの閉じたコース：まわりに置いた点をカトマル・ロム曲線（3 次の補間）でなめらかにつなぎ、0.5 m ごとの点に並べ直す
// tr = { n, ds, len, px, py, ang（向き）, kap（曲率 = 1/半径、左に曲がると +）, hw（道の半分の幅）}
function trkMake(seed, nCtrl, rx, ry, amp, hw) {
  rngPush(seed); let cp = [];
  for (let i = 0; i < nCtrl; i++) { let a = 2 * Math.PI * i / nCtrl, r = 1 + amp * (rnd() * 2 - 1); cp.push([rx * r * Math.cos(a), ry * r * Math.sin(a)]); }
  rngPop();
  return trkFromCtrl(cp, hw);
}
function trkFromCtrl(cp, hw) {
  let dense = [], m = cp.length, sub = 40;
  for (let i = 0; i < m; i++) {
    let p0 = cp[(i - 1 + m) % m], p1 = cp[i], p2 = cp[(i + 1) % m], p3 = cp[(i + 2) % m];
    for (let k = 0; k < sub; k++) {
      let t = k / sub, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  let cum = [0]; for (let i = 1; i <= dense.length; i++) { let a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  let total = cum[dense.length], n = Math.max(8, Math.round(total / 0.5)), ds = total / n, px = new Float64Array(n), py = new Float64Array(n), j = 0;
  for (let i = 0; i < n; i++) {
    let s = i * ds; while (j < dense.length - 1 && cum[j + 1] < s) j++;
    let a = dense[j], b = dense[(j + 1) % dense.length], u = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    px[i] = a[0] + (b[0] - a[0]) * u; py[i] = a[1] + (b[1] - a[1]) * u;
  }
  let ang = new Float64Array(n), kap = new Float64Array(n);
  for (let i = 0; i < n; i++) { let a = (i - 1 + n) % n, b = (i + 1) % n; ang[i] = Math.atan2(py[b] - py[a], px[b] - px[a]); }
  for (let i = 0; i < n; i++) { let a = (i - 1 + n) % n, b = (i + 1) % n; kap[i] = wrapAng(ang[b] - ang[a]) / (2 * ds); }
  let tr = { n, ds, len: total, px, py, ang, kap, hw: hw || 4, mask: null };
  trkBuildMask(tr); return tr;
}
function trkIdx(tr, i) { return ((Math.round(i) % tr.n) + tr.n) % tr.n; }
function trkNear(tr, x, y, hint) {     // いちばん近い中心線の点 i、左を + とした横ずれ ey、その点の向き。hint があればその近くだけさがす
  let best = 0, bd = Infinity, n = tr.n;
  if (hint >= 0 && hint < n) { for (let k = -60; k <= 60; k++) { let i = (hint + k + n) % n, d = (tr.px[i] - x) ** 2 + (tr.py[i] - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  if (!(hint >= 0 && hint < n) || bd > 36) { bd = Infinity; for (let i = 0; i < n; i++) { let d = (tr.px[i] - x) ** 2 + (tr.py[i] - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  let a = tr.ang[best], ey = -(x - tr.px[best]) * Math.sin(a) + (y - tr.py[best]) * Math.cos(a), along = (x - tr.px[best]) * Math.cos(a) + (y - tr.py[best]) * Math.sin(a);
  return { i: best, ey, s: best * tr.ds + along, ang: a, kap: tr.kap[best] };
}
function trkAt(tr, s) {                // 道に沿った距離 s の点（間を直線で補う）→ [x, y, 向き, 曲率]
  let L = tr.len; s = ((s % L) + L) % L; let f = s / tr.ds, i = Math.floor(f) % tr.n, j = (i + 1) % tr.n, u = f - Math.floor(f);
  return [tr.px[i] + (tr.px[j] - tr.px[i]) * u, tr.py[i] + (tr.py[j] - tr.py[i]) * u, tr.ang[i] + wrapAng(tr.ang[j] - tr.ang[i]) * u, tr.kap[i] + (tr.kap[j] - tr.kap[i]) * u];
}
function trkStart(tr, s0, ey) { let p = trkAt(tr, s0); return vehNew(p[0] - Math.sin(p[2]) * (ey || 0), p[1] + Math.cos(p[2]) * (ey || 0), p[2], 0); }
// ---- 道の地図（0.5 m の升目。道の上なら 1）。距離センサの光線はこの地図の上を進めて、道の外に出たところで止める
function trkBuildMask(tr) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tr.n; i++) { x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); y0 = Math.min(y0, tr.py[i]); y1 = Math.max(y1, tr.py[i]); }
  let res = 0.5, pad = tr.hw + 30, gx = Math.ceil((x1 - x0 + 2 * pad) / res), gy = Math.ceil((y1 - y0 + 2 * pad) / res), m = new Uint8Array(gx * gy), r = Math.ceil(tr.hw / res);
  for (let i = 0; i < tr.n; i++) {
    let cx = Math.round((tr.px[i] - x0 + pad) / res), cy = Math.round((tr.py[i] - y0 + pad) / res);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx * dx + dy * dy) * res * res <= tr.hw * tr.hw) { let X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < gx && Y < gy) m[Y * gx + X] = 1; }
  }
  tr.mask = { m, gx, gy, x0: x0 - pad, y0: y0 - pad, res };
}
function trkOnRoad(tr, x, y) { let k = tr.mask, X = Math.round((x - k.x0) / k.res), Y = Math.round((y - k.y0) / k.res); return X >= 0 && Y >= 0 && X < k.gx && Y < k.gy && k.m[Y * k.gx + X] === 1; }
function rayDist(tr, x, y, a, maxR, obs) {   // (x, y) から向き a へ、道の外か障害物（obs = [[x, y, 半径], …]）に当たるまでの距離（最大 maxR）
  let c = Math.cos(a), s = Math.sin(a);
  for (let d = 0.25; d <= maxR; d += 0.25) {
    let px = x + c * d, py = y + s * d;
    if (!trkOnRoad(tr, px, py)) return d;
    if (obs) for (let o of obs) if ((px - o[0]) ** 2 + (py - o[1]) ** 2 < o[2] * o[2]) return d;
  }
  return maxR;
}
let trkBuf = null, trkBufKey = '';
function drawTrk(tr, vw, w, h) {        // コースを描く（バッファに 1 回だけ描いて使い回す）
  let key = [tr.n, tr.len.toFixed(3), tr.hw, vw.cx, vw.cy, vw.sc, w, h].join(',');
  if (!trkBuf || trkBufKey !== key) {
    if (trkBuf) trkBuf.remove();
    trkBuf = createGraphics(w, h); trkBufKey = key; let g = trkBuf, sc = vw.sc;
    g.noFill(); g.strokeJoin(ROUND);
    let ring = (off, col, sw, dash) => {
      g.stroke(...col); g.strokeWeight(sw); g.drawingContext.setLineDash(dash || []); g.beginShape();
      for (let i = 0; i <= tr.n; i++) { let k = i % tr.n, a = tr.ang[k]; g.vertex(wX(vw, tr.px[k] - Math.sin(a) * off), wY(vw, tr.py[k] + Math.cos(a) * off)); }
      g.endShape(); g.drawingContext.setLineDash([]);
    };
    ring(0, ROADC, 2 * tr.hw * sc + 2);
    ring(tr.hw - 0.15, EDGEC, Math.max(1, 0.15 * sc)); ring(-tr.hw + 0.15, EDGEC, Math.max(1, 0.15 * sc));
    ring(0, LANEY, Math.max(1, 0.12 * sc), [3 * sc, 3 * sc]);
  }
  image(trkBuf, 0, 0);
}
function drawTrkLocal(tr, vw, i0, span) {   // コースの一部（点 i0 の前後 span 点）だけを直接描く（拡大図用）
  let seg = (off, col, sw, dash) => {
    stroke(...col); strokeWeight(sw); noFill(); drawingContext.setLineDash(dash || []); beginShape();
    for (let k = -span; k <= span; k++) { let i = trkIdx(tr, i0 + k), a = tr.ang[i]; vertex(wX(vw, tr.px[i] - Math.sin(a) * off), wY(vw, tr.py[i] + Math.cos(a) * off)); }
    endShape(); drawingContext.setLineDash([]);
  };
  seg(0, ROADC, 2 * tr.hw * vw.sc); seg(tr.hw - 0.15, EDGEC, 2); seg(-tr.hw + 0.15, EDGEC, 2); seg(0, LANEY, 2, [3 * vw.sc, 3 * vw.sc]);
}
function fitView(tr, x, y, w, h) {      // コース全体が (x, y, w, h) に入る vw
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tr.n; i++) { x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); y0 = Math.min(y0, tr.py[i]); y1 = Math.max(y1, tr.py[i]); }
  let m = tr.hw + 2, sc = Math.min(w / (x1 - x0 + 2 * m), h / (y1 - y0 + 2 * m));
  return { cx: Math.round(x + w / 2 - sc * (x0 + x1) / 2), cy: Math.round(y + h / 2 + sc * (y0 + y1) / 2), sc };
}
// ---- 小さな行列の道具（配列の配列）。カルマンフィルタと最小二乗で使う
function mZeros(n, m) { let A = []; for (let i = 0; i < n; i++) A.push(new Array(m).fill(0)); return A; }
function mEye(n) { let A = mZeros(n, n); for (let i = 0; i < n; i++) A[i][i] = 1; return A; }
function mMul(A, B) { let n = A.length, k = B.length, m = B[0].length, C = mZeros(n, m); for (let i = 0; i < n; i++) for (let t = 0; t < k; t++) { let a = A[i][t]; if (a) for (let j = 0; j < m; j++) C[i][j] += a * B[t][j]; } return C; }
function mT(A) { let C = mZeros(A[0].length, A.length); for (let i = 0; i < A.length; i++) for (let j = 0; j < A[0].length; j++) C[j][i] = A[i][j]; return C; }
function mAdd(A, B, s) { s = s === undefined ? 1 : s; return A.map((r, i) => r.map((v, j) => v + s * B[i][j])); }
function mVec(A, x) { return A.map((r) => r.reduce((a, v, j) => a + v * x[j], 0)); }
function mSolve(A, b) {                 // A x = b をガウスの消去法（行の入れかえつき）で解く。b は数の列または行列。解けなければ null
  let n = A.length, multi = Array.isArray(b[0]), M = A.map((r, i) => r.concat(multi ? b[i] : [b[i]])), w = M[0].length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { let f = M[r][c] / M[c][c]; if (f) for (let j = c; j < w; j++) M[r][j] -= f * M[c][j]; }
  }
  let X = M.map((r, i) => r.slice(n).map((v) => v / M[i][i]));
  return multi ? X : X.map((r) => r[0]);
}
function mInv(A) { return mSolve(A, mEye(A.length)); }
function mSym(A) { return A.map((r, i) => r.map((v, j) => 0.5 * (v + A[j][i]))); }   // 丸めの誤差で崩れた対称性を戻す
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : TAILR)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
