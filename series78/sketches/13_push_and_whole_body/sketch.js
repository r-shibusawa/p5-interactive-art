// ============================================
// 13 押す・全身で動く ─ 1：机の上の箱を 1 点で押す。ゆっくり押すと（準静的）、箱の動き（並進と回転）は押す力の向きで決まる：
//   床との摩擦の「限界曲面」をだ円体で近似すると、動き V = (vx, vy, ω) ∝ (fx, fy, τ/c²)（c = 箱の大きさの目安）。押す点が中心からずれると回る
//   接触点で指と箱がくっついて動くか（押す力が摩擦円錐の中）、すべるか（円錐のふち）も計算する
// 2：人型が手を伸ばす。重心（全部の部品の質量の平均の位置）が足の上から出ると倒れる。腰を後ろへ引いて、重心を足の上に保つ（全身の動き）
// 1 押す 2 全身 / 押す：← → 押す点 ↑↓ 押す向き スペース 押す ⇔ 止める A 目標へ自動 クリック 目標 / 全身：マウス 手の目標 ↑↓ 手に持つ重さ B 腰で調整 ⇔ しない / R はじめから
// ============================================

const BOX_A = 0.6, BOX_B = 0.4, MU_P = 0.5;   // ★ 箱の半分の大きさ（横・縦）、指と箱の摩擦係数
const LINKS = [['脚', 15, [0, 0], [0, 0.9]], ['胴', 20, [0, 0.9], [0, 1.4]], ['頭', 4, [0, 1.4], [0, 1.6]]];   // ★ 人型ロボットの部品：名前、質量（kg）、はし 2 つ
const ARM1 = 0.36, ARM2 = 0.36, M_ARM1 = 2.5, M_ARM2 = 2, FOOT = [-0.06, 0.12];   // ★ 腕の長さと質量、足の裏の範囲（m）
let mode13 = 1, box13, pOff = 0.25, pAng = 0, pushing = false, auto13 = false, goal13 = [3.2, 1.6], cLS = 0, trail13 = [];
let reach = [0.55, 1.2], load13 = 2, balance = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { mode13 = 1; box13 = { x: 1, y: 1.6, th: 0 }; pOff = 0.25; pAng = 0; pushing = false; auto13 = false; goal13 = [3.2, 1.6]; trail13 = []; reach = [0.55, 1.2]; load13 = 2; balance = true; cLS = limitC(); }
function limitC() {                       // 限界曲面のだ円体の c：箱の中の点の、中心からの距離の平均（一様な圧力）
  let s = 0, n = 0; for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { s += Math.hypot(((i + 0.5) / 40 - 0.5) * 2 * BOX_A, ((j + 0.5) / 40 - 0.5) * 2 * BOX_B); n++; }
  return s / n;
}
// ★ 押す：箱の座標で、接触点 r・内向きの法線 n・指の速さ vp。戻り値 { V: [vx, vy, ω], f, stick }
function pushTwist(r, n, vp, c, mu) {
  let q = [-r[1], r[0]], M = [[1 + (q[0] * q[0]) / (c * c), (q[0] * q[1]) / (c * c)], [(q[0] * q[1]) / (c * c), 1 + (q[1] * q[1]) / (c * c)]];
  let Mv = (f) => [M[0][0] * f[0] + M[0][1] * f[1], M[1][0] * f[0] + M[1][1] * f[1]];
  if (vp[0] * n[0] + vp[1] * n[1] <= 0) return { V: [0, 0, 0], f: [0, 0], stick: false, free: true };   // 離れていく → 押していない
  let det = M[0][0] * M[1][1] - M[0][1] * M[1][0], f = [(M[1][1] * vp[0] - M[0][1] * vp[1]) / det, (-M[1][0] * vp[0] + M[0][0] * vp[1]) / det];   // くっつくなら M f = vp
  let fn = f[0] * n[0] + f[1] * n[1], ft = f[0] * -n[1] + f[1] * n[0], stick = fn > 0 && Math.abs(ft) <= mu * fn;
  if (!stick) {                           // すべる：力は円錐のふち。接触点の法線方向の速さは指と同じ
    let sg = ft >= 0 ? 1 : -1, e = [n[0] + sg * mu * -n[1], n[1] + sg * mu * n[0]], Me = Mv(e), lam = (vp[0] * n[0] + vp[1] * n[1]) / (Me[0] * n[0] + Me[1] * n[1]);
    f = [lam * e[0], lam * e[1]];
  }
  return { V: [f[0], f[1], (r[0] * f[1] - r[1] * f[0]) / (c * c)], f, stick };
}
function pushStep(b, off, ang, dt) {      // 箱の左の面（x = −a）の高さ off を、箱から見て角 ang の向きに押す（速さ 0.6/秒）
  let r = [-BOX_A, off], n = [1, 0], vp = [0.6 * Math.cos(ang), 0.6 * Math.sin(ang)], out = pushTwist(r, n, vp, cLS, MU_P);
  let c = Math.cos(b.th), s = Math.sin(b.th);
  b.x = clampv(b.x + (c * out.V[0] - s * out.V[1]) * dt, -1, 6); b.y = clampv(b.y + (s * out.V[0] + c * out.V[1]) * dt, -1, 4); b.th = wrapPi(b.th + out.V[2] * dt);
  return out;
}
// ★ 全身：手の目標 tgt に腕を伸ばし（2 関節の逆運動学）、腰を h だけ後ろへずらしたときの重心
function bodyPose(h, tgt, load) {
  let parts = [];                          // 脚は足首から腰へまっすぐ（腰が h ずれると傾く）
  let hip = [h, Math.sqrt(0.81 - h * h)], sh = [hip[0] + 0.3 * h, hip[1] + 0.46];   // 胴は腰からまっすぐ上（腰を引くと少し前へかがむ）
  let lean = Math.atan2(sh[0] - hip[0], sh[1] - hip[1]), head = [sh[0] + 0.2 * Math.sin(lean), sh[1] + 0.2 * Math.cos(lean)];
  parts.push([LINKS[0][1], [h / 2, 0.45]], [LINKS[1][1], [(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2]], [LINKS[2][1], [head[0], head[1] - 0.05]]);
  let dx = tgt[0] - sh[0], dy = tgt[1] - sh[1], d = clampv(Math.hypot(dx, dy), 0.05, ARM1 + ARM2 - 1e-6);
  let cq = clampv((d * d - ARM1 * ARM1 - ARM2 * ARM2) / (2 * ARM1 * ARM2), -1, 1), q2 = -Math.acos(cq), q1 = Math.atan2(dy, dx) - Math.atan2(ARM2 * Math.sin(q2), ARM1 + ARM2 * Math.cos(q2));
  let el = [sh[0] + ARM1 * Math.cos(q1), sh[1] + ARM1 * Math.sin(q1)], hd = [el[0] + ARM2 * Math.cos(q1 + q2), el[1] + ARM2 * Math.sin(q1 + q2)];
  parts.push([M_ARM1, [(sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2]], [M_ARM2, [(el[0] + hd[0]) / 2, (el[1] + hd[1]) / 2]], [load, hd]);
  let m = 0, cx = 0, cy = 0; for (let [mm, p] of parts) { m += mm; cx += mm * p[0]; cy += mm * p[1]; }
  return { hip, sh, head, el, hd, com: [cx / m, cy / m], reached: Math.hypot(hd[0] - tgt[0], hd[1] - tgt[1]) < 1e-6 };
}
function balanceShift(tgt, load) {        // 重心が足の裏のまん中に来る h を二分法で（−0.3〜0.15 m の範囲）
  let mid = (FOOT[0] + FOOT[1]) / 2, g = (h) => bodyPose(h, tgt, load).com[0] - mid, lo = -0.3, hi = 0.15;
  if (g(lo) > 0) return lo; if (g(hi) < 0) return hi;
  for (let k = 0; k < 60; k++) { let m = (lo + hi) / 2; if (g(m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

function draw() {
  gymFloor();
  if (mode13 === 1) drawPush(); else drawBody();
  drawSelfTest();
}
function drawPush() {
  hudTitle('押す：押す点と向きで、箱の回り方が変わる（限界曲面をだ円体で近似した準静的なモデル）', '1 押す 2 全身　← → 押す点　↑↓ 押す向き　スペース 押す ⇔ 止める　A 目標へ自動で押す　クリック 目標を置く　R はじめから');
  let sc = 150, ox = 60, oy = 700, X = (x) => ox + x * sc, Y = (y) => oy - y * sc;
  if (auto13 && pushing) {                 // 自動：目標の向きと箱の向きのずれで、押す点を上下にずらす（ずらすと回る）
    let want = Math.atan2(goal13[1] - box13.y, goal13[0] - box13.x), err = wrapPi(want - box13.th);
    pOff = clampv(-1.2 * err, -BOX_B * 0.9, BOX_B * 0.9); pAng = 0;
    if (Math.hypot(goal13[0] - box13.x, goal13[1] - box13.y) < 0.15) { pushing = false; auto13 = false; }
  }
  let out = pushing ? pushStep(box13, pOff, pAng, 1 / 60) : pushTwist([-BOX_A, pOff], [1, 0], [0.6 * Math.cos(pAng), 0.6 * Math.sin(pAng)], cLS, MU_P);
  if (pushing) { trail13.push([box13.x, box13.y]); if (trail13.length > 600) trail13.shift(); }
  // 予測：このまま 3 秒押したら
  let pr = { x: box13.x, y: box13.y, th: box13.th }, pts = [];
  for (let k = 0; k < 90; k++) { pushStep(pr, pOff, pAng, 1 / 30); pts.push([X(pr.x), Y(pr.y)]); }
  stroke(...LINEC); strokeWeight(1); noFill(); rect(X(-0.2), Y(4.0), 6.2 * sc, 4.0 * sc);
  stroke(...CBLUE, 120); strokeWeight(2); drawingContext.setLineDash([5, 5]); polyline(pts); drawingContext.setLineDash([]);
  stroke(...CORNG); strokeWeight(2); polyline(trail13.map((p) => [X(p[0]), Y(p[1])]));
  stroke(...CGREEN); strokeWeight(3); noFill(); circle(X(goal13[0]), Y(goal13[1]), 40); note('目標', X(goal13[0]) - 14, Y(goal13[1]) - 26, CGREEN, 13);
  let c = Math.cos(box13.th), s = Math.sin(box13.th), W = (u, v) => [X(box13.x + c * u - s * v), Y(box13.y + s * u + c * v)];
  stroke(...INK); strokeWeight(2); fill(222, 196, 156); beginShape(); for (let [u, v] of [[-BOX_A, -BOX_B], [BOX_A, -BOX_B], [BOX_A, BOX_B], [-BOX_A, BOX_B]]) { let p = W(u, v); vertex(p[0], p[1]); } endShape(CLOSE);
  let m0 = W(0, 0), m1 = W(BOX_A * 0.7, 0); stroke(...LRED); strokeWeight(2); line(m0[0], m0[1], m1[0], m1[1]); noStroke(); fill(...INK); circle(m0[0], m0[1], 6);
  let cp = W(-BOX_A, pOff), dir = [c * Math.cos(pAng) - s * Math.sin(pAng), s * Math.cos(pAng) + c * Math.sin(pAng)];
  stroke(...CBLUE); strokeWeight(10); line(cp[0] - dir[0] * 70, cp[1] + dir[1] * 70, cp[0] - dir[0] * 10, cp[1] + dir[1] * 10);
  noStroke(); fill(...CBLUE); circle(cp[0] - dir[0] * 8, cp[1] + dir[1] * 8, 16);
  drawCone(cp[0], cp[1], { nx: c, ny: s }, MU_P, 60, CGREEN);
  panelBox(860, 100, 390, 200);
  note('押す点：中心から ' + fmtN(pOff * 100, 0) + ' cm（' + (pOff > 0.01 ? '上' : pOff < -0.01 ? '下' : 'まん中') + '）', 876, 128, INK, 15);
  note('押す向き：箱に対して ' + fmtN((pAng * 180) / Math.PI, 0) + '°', 876, 152, INK, 15);
  note('箱の動き：前 ' + fmtN(out.V[0], 2) + '、横 ' + fmtN(out.V[1], 2) + '、回転 ' + fmtN(out.V[2], 2) + '（比だけ意味あり）', 876, 176, CBLUE, 12);
  note(out.free ? '指が離れていく（押していない）' : out.stick ? '指と箱はくっついて動く（力が摩擦円錐の中）' : '指が箱の上をすべる（力は円錐のふち）', 876, 202, out.stick ? CGREEN : CORNG, 13);
  note('回る向き：' + (Math.abs(out.V[2]) < 1e-6 ? '回らない' : out.V[2] > 0 ? '左回り' : '右回り'), 876, 226, INK, 15);
  note('点線 = このまま 3 秒押したときの予測', 876, 254, DIMC, 13); note('限界曲面の c = ' + fmtN(cLS, 3) + '（箱の中の点の平均の距離）', 876, 276, DIMC, 12);
  note(pushing ? (auto13 ? '自動で目標へ押している' : '押している') : 'スペースで押す（A で目標へ自動）', 876, 330, pushing ? CORNG : DIMC, 15);
}
function drawBody() {
  hudTitle('全身で動く：手を伸ばすと重心が前へ。腰を引いて、重心を足の裏の上に保つ', '1 押す 2 全身　マウス 手の目標　↑↓ 手に持つ重さ　B 腰で調整 ⇔ しない　R はじめから');
  let sc = 330, ox = 360, oy = 700, X = (x) => ox + x * sc, Y = (y) => oy - y * sc;
  if (mouseX > 40 && mouseX < 900 && mouseY > 100 && mouseY < 700) reach = [clampv((mouseX - ox) / sc, -0.3, 1.4), clampv((oy - mouseY) / sc, 0.2, 1.9)];
  let h = balance ? balanceShift(reach, load13) : 0, P = bodyPose(h, reach, load13), mid = (FOOT[0] + FOOT[1]) / 2;
  let inside = P.com[0] >= FOOT[0] && P.com[0] <= FOOT[1];
  stroke(...INK); strokeWeight(2); line(40, oy, 900, oy);
  noStroke(); fill(...(inside ? CBLUE : LRED), 70); rect(X(FOOT[0]), oy - 4, (FOOT[1] - FOOT[0]) * sc, 8);
  stroke(...INK); strokeWeight(16); line(X(0), Y(0), X(P.hip[0]), Y(P.hip[1])); strokeWeight(30); line(X(P.hip[0]), Y(P.hip[1]), X(P.sh[0]), Y(P.sh[1]));
  noStroke(); fill(...INK); circle(X(P.head[0]), Y(P.head[1]), 56);
  stroke(...CORNG); strokeWeight(8); line(X(P.sh[0]), Y(P.sh[1]), X(P.el[0]), Y(P.el[1])); line(X(P.el[0]), Y(P.el[1]), X(P.hd[0]), Y(P.hd[1]));
  noStroke(); fill(...CPURP); circle(X(P.hd[0]), Y(P.hd[1]), 10 + load13 * 3);
  stroke(...CGREEN); strokeWeight(2); noFill(); circle(X(reach[0]), Y(reach[1]), 24);
  noStroke(); fill(...(inside ? CBLUE : LRED)); circle(X(P.com[0]), Y(P.com[1]), 18); stroke(...(inside ? CBLUE : LRED)); strokeWeight(2); drawingContext.setLineDash([4, 4]); line(X(P.com[0]), Y(P.com[1]), X(P.com[0]), oy); drawingContext.setLineDash([]);
  note('重心', X(P.com[0]) + 12, Y(P.com[1]) + 5, inside ? CBLUE : LRED, 14);
  panelBox(900, 100, 350, 220);
  note('手に持つ重さ ' + load13 + ' kg', 916, 128, INK, 15);
  note('腰の調整 ' + (balance ? 'あり：腰を ' + fmtN(-h * 100, 1) + ' cm 後ろへ' : 'なし'), 916, 154, balance ? CGREEN : CORNG, 15);
  note('重心の前後 ' + fmtN(P.com[0] * 100, 1) + ' cm（足の裏 ' + FOOT[0] * 100 + '〜' + FOOT[1] * 100 + ' cm）', 916, 180, inside ? CBLUE : LRED, 14);
  note(inside ? '足の裏の上 → 立っていられる' : '足の裏の外 → 倒れる（止まっていても）', 916, 206, inside ? CGREEN : LRED, 15);
  note(P.reached ? '手は目標に届いている' : '目標に届かない（腕をいっぱいに伸ばす）', 916, 232, DIMC, 13);
  note('止まっているとき ZMP = 重心の真下（01）', 916, 258, DIMC, 13);
  note('腰を引ける量には限りがある（' + '−30〜+15 cm）', 916, 280, DIMC, 13);
}
function mousePressed() { if (mode13 === 1 && mouseY > 100) { let sc = 150; goal13 = [clampv((mouseX - 60) / sc, 0, 5.8), clampv((700 - mouseY) / sc, 0.2, 3.8)]; } }
function keyPressed() {
  if (key === '1') mode13 = 1;
  if (key === '2') mode13 = 2;
  if (mode13 === 1) {
    if (key === RIGHT_ARROW) pOff = Math.min(BOX_B * 0.95, pOff + 0.05);
    if (key === LEFT_ARROW) pOff = Math.max(-BOX_B * 0.95, pOff - 0.05);
    if (key === UP_ARROW) pAng = Math.min(1.2, pAng + 0.1);
    if (key === DOWN_ARROW) pAng = Math.max(-1.2, pAng - 0.1);
    if (key === ' ') { pushing = !pushing; auto13 = false; }
    if (key === 'a' || key === 'A') { auto13 = true; pushing = true; }
  } else {
    if (key === UP_ARROW) load13 = Math.min(12, load13 + 1);
    if (key === DOWN_ARROW) load13 = Math.max(0, load13 - 1);
    if (key === 'b' || key === 'B') balance = !balance;
  }
  if (key === 'r' || key === 'R') { let m = mode13; restart(); mode13 = m; }
  return false;
}

// やってみよう
// 1. 押す点をまん中にしてまっすぐ押すと、箱は回らずにまっすぐ進む。上をずらすと、どちらへ回る？
// 2. 押す向きを大きく傾けると、指がすべり始める（橙の表示）。どの角度から？ MU_P を変えると？
// 3. 2（全身）で B を切り、重いもの（↑）を持って前へ手を伸ばす。どこで倒れる？
// 4. 腰の調整があっても、遠くの重いものは持てない。腰の他に、どんな方法がある？（足を前に出す → 02・07）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; cLS = limitC();
  let r = [-BOX_A, 0.2], n = [1, 0], vp = [0.5, 0.05], o = pushTwist(r, n, vp, cLS, MU_P), V = o.V;
  let vc = [V[0] - V[2] * r[1], V[1] + V[2] * r[0]];
  check('くっついて押すとき：箱の接触点の速さ = 指の速さ（誤差 < 1e-12）', o.stick && near(vc[0], vp[0], 1e-12) && near(vc[1], vp[1], 1e-12));
  let z = pushTwist([-BOX_A, 0], n, [0.6, 0], cLS, MU_P);
  check('まん中をまっすぐ押すと、回らずにまっすぐ進む（ω = 0、横の速さ 0）', z.V[2] === 0 && z.V[1] === 0 && z.V[0] > 0);
  let up = pushTwist([-BOX_A, 0.3], n, [0.6, 0], cLS, MU_P), dn = pushTwist([-BOX_A, -0.3], n, [0.6, 0], cLS, MU_P);
  check('中心より上を押すと右回り、下を押すと左回り（同じ大きさ）', up.V[2] < 0 && dn.V[2] > 0 && near(up.V[2], -dn.V[2], 1e-12));
  let sl = pushTwist([-BOX_A, 0.1], n, [0.3, 0.6], cLS, MU_P), Vs = sl.V, vcs = [Vs[0] - Vs[2] * 0.1, Vs[1] + Vs[2] * -BOX_A];
  check('すべるとき：力は摩擦円錐のふち（|ft| = μ fn）、法線方向の速さは指と同じ（誤差 < 1e-12）', !sl.stick && near(Math.abs(sl.f[1]), MU_P * sl.f[0], 1e-12) && near(vcs[0], 0.3, 1e-12));
  let tg = [0.45, 1.2], hh = balanceShift(tg, 4), P = bodyPose(hh, tg, 4);
  check('全身：腰を引くと、重心が足の裏のまん中に来る（誤差 < 1e-6 m）、手は目標に届いたまま', near(P.com[0], (FOOT[0] + FOOT[1]) / 2, 1e-6) && P.reached);
  let P0 = bodyPose(0, [0.9, 1.3], 10);
  check('腰を引かずに 10 kg を前へ伸ばすと、重心が足の裏の外に出る', P0.com[0] > FOOT[1]);
  reportSelfTest();
}

// ==================================================
// ここから下は「歩く・つかむの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館：明るい木の床、こげ茶の文字、コートの青い線と赤い線）
const BG = [238, 218, 182];              // 背景（体育館の床）
const INK = [62, 40, 24];                // 文字（こげ茶）
const CBLUE = [28, 84, 170], LRED = [198, 42, 38], CGREEN = [36, 128, 68], CORNG = [214, 116, 16], CPURP = [118, 64, 160];
const DIMC = [118, 92, 66], PANEL = [250, 240, 220], LINEC = [196, 166, 124], PLANK = [228, 204, 162];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function wrapPi(a) { a = a % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; }   // −π〜π に
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let floorBuf = null;
function gymFloor() {                   // 体育館の床板（一度だけ描いて使い回す）
  if (!floorBuf || floorBuf.width !== width || floorBuf.height !== height) {
    floorBuf = createGraphics(width, height); floorBuf.background(...BG); floorBuf.noStroke();
    for (let r = 0; r * 36 < height; r++) {
      let off = (r * 157) % 420;
      for (let x = -off; x < width; x += 420) {
        let k = Math.sin(r * 12.9 + x * 0.037) * 0.5 + 0.5;    // 板ごとに少しだけ色をかえる（乱数は使わない）
        floorBuf.fill(BG[0] - 4 * k, BG[1] - 4 * k, BG[2] - 5 * k); floorBuf.rect(x, r * 36, 420, 36);
        floorBuf.fill(...PLANK); floorBuf.rect(x, r * 36, 2, 36);
      }
      floorBuf.fill(...PLANK); floorBuf.rect(0, r * 36, width, 1);
    }
  }
  image(floorBuf, 0, 0);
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
// ---- 2D の幾何：外積・凸包（モノトーンチェーン）・多角形の内外・多角形のふちの点と内向きの法線
function cross2(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
function convexHull(pts) {             // 反時計回りの凸包（同じ直線上の点は除く）
  let p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  let lo = [], up = [];
  for (let q of p) { while (lo.length >= 2 && cross2(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-12) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { let q = p[i]; while (up.length >= 2 && cross2(up[up.length - 2], up[up.length - 1], q) <= 1e-12) up.pop(); up.push(q); }
  lo.pop(); up.pop(); return lo.concat(up);
}
function polyArea(P) { let s = 0; for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function insideConvex(P, q) {           // 反時計回りの凸多角形の中か（ふちからの距離が正なら中）
  if (P.length < 3) return false;
  for (let i = 0; i < P.length; i++) if (cross2(P[i], P[(i + 1) % P.length], q) < 0) return false;
  return true;
}
function edgeDist(P, q) {               // 凸多角形のふちまでの符号つき距離（中なら +、外なら −）
  let best = Infinity;
  for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-12; best = Math.min(best, cross2(a, b, q) / L); }
  return best;
}
function polyPerim(P) { let s = 0; for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
function polyPoint(P, u) {              // 反時計回りの多角形のふちを 0〜1 でたどる。戻り値 { x, y, nx, ny }（n = 内向きの法線）
  u = ((u % 1) + 1) % 1; let s = u * polyPerim(P);
  for (let i = 0; i < P.length; i++) {
    let a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= L || i === P.length - 1) { let t = L > 0 ? clampv(s / L, 0, 1) : 0, tx = (b[0] - a[0]) / (L || 1), ty = (b[1] - a[1]) / (L || 1); return { x: a[0] + t * (b[0] - a[0]), y: a[1] + t * (b[1] - a[1]), nx: -ty, ny: tx }; }
    s -= L;
  }
  return { x: P[0][0], y: P[0][1], nx: 0, ny: 1 };
}
function nearestU(P, q) {              // 点 q にいちばん近いふちの位置（0〜1）
  let per = polyPerim(P), acc = 0, best = 0, bd = Infinity;
  for (let i = 0; i < P.length; i++) {
    let a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-12;
    let t = clampv(((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (L * L), 0, 1), d = Math.hypot(a[0] + t * (b[0] - a[0]) - q[0], a[1] + t * (b[1] - a[1]) - q[1]);
    if (d < bd) { bd = d; best = (acc + t * L) / per; }
    acc += L;
  }
  return best;
}
function regularPoly(n, r, rot) { let P = []; for (let i = 0; i < n; i++) { let a = rot + (2 * Math.PI * i) / n; P.push([r * Math.cos(a), r * Math.sin(a)]); } return P; }
// ---- つかみの解析（平面）。接触 c = { x, y, nx, ny }（n = 物の内側へ向く単位法線）。物の中心は原点
// 摩擦円錐のふちの 2 本の力 f = n ± μ t（垂直の成分を 1 にそろえる）→ レンチ w = (fx, fy, τ/ρ)（ρ = 物の大きさの目安）
function coneForces(c, mu) { let tx = -c.ny, ty = c.nx; return [[c.nx + mu * tx, c.ny + mu * ty], [c.nx - mu * tx, c.ny - mu * ty]]; }
function wrenchesOf(cs, mu, rho) {
  let W = [];
  for (let c of cs) for (let f of coneForces(c, mu)) W.push([f[0], f[1], (c.x * f[1] - c.y * f[0]) / rho]);
  return W;
}
function hullFacets(W) {               // 3 次元の点の凸包の「面」を総当たりで探す：3 点を通る平面で、全部の点が片側にあるもの
  let out = [], n = W.length, sc = 1e-9;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let a = W[i], u = [W[j][0] - a[0], W[j][1] - a[1], W[j][2] - a[2]], v = [W[k][0] - a[0], W[k][1] - a[1], W[k][2] - a[2]];
    let nv = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(nv[0], nv[1], nv[2]);
    if (L < 1e-10) continue;
    nv = nv.map((q) => q / L);
    let pos = false, neg = false;
    for (let m = 0; m < n; m++) { let s = nv[0] * (W[m][0] - a[0]) + nv[1] * (W[m][1] - a[1]) + nv[2] * (W[m][2] - a[2]); if (s > sc) pos = true; if (s < -sc) neg = true; }
    let d = nv[0] * a[0] + nv[1] * a[1] + nv[2] * a[2];
    if (!pos) out.push({ n: nv, d, ijk: [i, j, k] });                          // 外向きの法線 n、n·w ≤ d
    if (!neg) out.push({ n: nv.map((q) => -q), d: -d, ijk: [i, j, k] });
  }
  return out;
}
function closureOf(W) {                // フォースクロージャ：原点が凸包の内側にあるか。ε = 原点から凸包のいちばん近い面までの距離（つかみの質）
  let F = hullFacets(W), eps = Infinity, weak = null;
  for (let f of F) if (f.d < eps) { eps = f.d; weak = f; }
  if (!F.length || !(eps > 1e-9)) return { fc: false, eps: 0, weak, facets: F };
  return { fc: true, eps, weak, facets: F };
}
function graspQuality(cs, mu, rho) { return closureOf(wrenchesOf(cs, mu, rho)); }
function pairOK(c1, c2, mu) {           // 2 本指の条件：2 点を結ぶ線が、両方の摩擦円錐の中に入っている
  let dx = c2.x - c1.x, dy = c2.y - c1.y, L = Math.hypot(dx, dy); if (L < 1e-9) return false;
  let a1 = Math.acos(clampv((dx * c1.nx + dy * c1.ny) / L, -1, 1)), a2 = Math.acos(clampv((-dx * c2.nx - dy * c2.ny) / L, -1, 1));
  return Math.max(a1, a2) < Math.atan(mu);
}
function pairAngles(c1, c2) {           // 結ぶ線と法線の角（2 つのうち大きいほう、ラジアン）
  let dx = c2.x - c1.x, dy = c2.y - c1.y, L = Math.hypot(dx, dy) || 1e-9;
  return Math.max(Math.acos(clampv((dx * c1.nx + dy * c1.ny) / L, -1, 1)), Math.acos(clampv((-dx * c2.nx - dy * c2.ny) / L, -1, 1)));
}
function contactAt(P, u, ang, cx, cy) {  // 多角形 P（物の座標）を角 ang だけ回して (cx, cy) に置いたときの、ふち u の接触（世界の座標）
  let q = polyPoint(P, u), c = Math.cos(ang), s = Math.sin(ang);
  return { x: cx + c * q.x - s * q.y, y: cy + s * q.x + c * q.y, nx: c * q.nx - s * q.ny, ny: s * q.nx + c * q.ny };
}
function drawCone(sx, sy, c, mu, len, col) { // 画面の (sx, sy) に摩擦円錐（画面の y は下向きなので法線の y を反転）
  let a = Math.atan2(-c.ny, c.nx), h = Math.atan(mu);
  noStroke(); fill(...col, 60); triangle(sx, sy, sx + len * Math.cos(a - h), sy + len * Math.sin(a - h), sx + len * Math.cos(a + h), sy + len * Math.sin(a + h));
  stroke(...col); strokeWeight(1.5); line(sx, sy, sx + len * Math.cos(a - h), sy + len * Math.sin(a - h)); line(sx, sy, sx + len * Math.cos(a + h), sy + len * Math.sin(a + h));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? CGREEN : LRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
