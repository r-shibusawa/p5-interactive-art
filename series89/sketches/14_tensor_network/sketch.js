// ============================================
// 14 テンソルネットワークを描く 【古典】
// 点 = テンソル、線 = 2 つのテンソルが共有する添字（その添字について掛けて足し合わせる = 縮約）、切れた線 = 外に残る添字。
// 鎖 A—B—C を縮約すると行列の積、三角形を縮約すると「A·B·C の対角成分の和」（06 の行列乗算の式）になる。
// 全部の添字を一度に回すより、2 つずつ順にまとめるほうが、掛け算の回数（手間）が少なくて済む。
// クリック（空いた場所） 点を足す　点から点へドラッグ 線をつなぐ / 外す　点をクリック 外に出る足 0 → 1 → 2 本
// 点を空いた場所へドラッグ 動かす　1 鎖　2 三角形　3 足つきの三角形　4 全部消す　↑ ↓ 添字の大きさ d　N 数を入れかえる
// ============================================

const MAXNODES14 = 6, MAXWORK14 = 200000; // ★ 点の数の上限、数を実際に計算する手間の上限
let nodes14 = [], edges14 = [], d14 = 2, seed14 = 14, from14 = -1, downAt14 = [0, 0], res14 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  preset14(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function preset14(q) {
  if (q === 1) { nodes14 = [{ x: 200, y: 400, open: 1 }, { x: 420, y: 400, open: 0 }, { x: 640, y: 400, open: 1 }]; edges14 = [[0, 1], [1, 2]]; }
  else if (q === 2 || q === 3) { let o = q === 3 ? 1 : 0; nodes14 = [{ x: 260, y: 540, open: o }, { x: 580, y: 540, open: o }, { x: 420, y: 270, open: o }]; edges14 = [[0, 1], [1, 2], [2, 0]]; }
  else { nodes14 = []; edges14 = []; }
  res14 = evalNetwork(nodes14, edges14, d14, seed14);
}
// ---- ネットワークの計算。添字には通し番号をつける：線 e は番号 e、点 p の外に出る足は線の数 + 通し番号
function networkTensors(nodes, edges, d, seed) {   // 各点のテンソル { ids: 添字の番号の列, d: 数の列 }。数は種から決める
  let E = edges.length, nextOpen = E, list = [];
  for (let p = 0; p < nodes.length; p++) {
    let ids = []; for (let e = 0; e < E; e++) if (edges[e][0] === p || edges[e][1] === p) ids.push(e);
    for (let q = 0; q < nodes[p].open; q++) ids.push(nextOpen++);
    rngPush(seed * 100 + p); let data = []; for (let k = 0; k < d ** ids.length; k++) data.push(rndSmall(2)); rngPop();
    list.push({ ids, d: data });
  }
  return { list, openIds: Array.from({ length: nextOpen - E }, (_, k) => E + k), total: nextOpen };
}
function posIn(ids, assign, d) { let k = 0; for (let id of ids) k = k * d + assign[id]; return k; }
function bruteContract(net, d) {         // 全部の添字を一度に回す：d^(添字の数) 通り
  let n = net.total, out = new Array(d ** net.openIds.length).fill(0), assign = new Array(n).fill(0);
  for (let c = 0; c < d ** n; c++) {
    let v = c; for (let a = n - 1; a >= 0; a--) { assign[a] = v % d; v = Math.floor(v / d); }
    let p = 1; for (let t of net.list) p *= t.d[posIn(t.ids, assign, d)];
    out[posIn(net.openIds, assign, d)] += p;
  }
  return { ids: net.openIds.slice(), d: out };
}
function contractPair(A, B, d) {         // 2 つをまとめる：両方にある添字は足し合わせて消える。手間 = d^(出てくる添字の種類)
  let uni = A.ids.concat(B.ids.filter((x) => A.ids.indexOf(x) < 0)), outIds = uni.filter((x) => !(A.ids.indexOf(x) >= 0 && B.ids.indexOf(x) >= 0));
  let out = new Array(d ** outIds.length).fill(0), assign = {}, n = uni.length;
  for (let c = 0; c < d ** n; c++) {
    let v = c; for (let a = n - 1; a >= 0; a--) { assign[uni[a]] = v % d; v = Math.floor(v / d); }
    out[posIn(outIds, assign, d)] += A.d[posIn(A.ids, assign, d)] * B.d[posIn(B.ids, assign, d)];
  }
  return { ids: outIds, d: out, work: d ** n };
}
function pairPlan(nodes, edges, d) {     // 線の順に 2 つずつまとめる計画：各段の手間（数は計算しない）。最後に、つながっていない部分どうしを掛ける
  let net = networkTensors(nodes, edges, 1, 0), own = nodes.map((_, p) => p), ids = net.list.map((t) => t.ids.slice()), names = nodes.map((_, p) => 'ABCDEF'[p]), steps = [];
  let merge = (a, b) => {
    let uni = ids[a].concat(ids[b].filter((x) => ids[a].indexOf(x) < 0)); steps.push({ a, b, na: names[a], nb: names[b], pw: uni.length, work: d ** uni.length });
    ids[a] = uni.filter((x) => !(ids[a].indexOf(x) >= 0 && ids[b].indexOf(x) >= 0)); names[a] = '(' + names[a] + names[b] + ')'; for (let p = 0; p < own.length; p++) if (own[p] === b) own[p] = a;
  };
  for (let e of edges) { let a = own[e[0]], b = own[e[1]]; if (a !== b) merge(a, b); }
  let roots = [...new Set(own)]; for (let q = 1; q < roots.length; q++) merge(roots[0], roots[q]);
  return steps;
}
function pairContract(nodes, edges, d, seed) {     // 計画どおりに、数を実際に計算する
  let net = networkTensors(nodes, edges, d, seed), cur = net.list.map((t) => ({ ids: t.ids, d: t.d })), work = 0;
  if (!cur.length) return { T: { ids: [], d: [1] }, work: 0 };
  let last = 0; for (let s of pairPlan(nodes, edges, d)) { let r = contractPair(cur[s.a], cur[s.b], d); cur[s.a] = r; work += r.work; last = s.a; }
  let T = cur[last], want = net.openIds, out = new Array(T.d.length).fill(0), assign = {};   // 添字の順番を、外に出る足の通し番号の順にそろえる
  for (let c = 0; c < T.d.length; c++) { let v = c; for (let a = T.ids.length - 1; a >= 0; a--) { assign[T.ids[a]] = v % d; v = Math.floor(v / d); } out[posIn(want, assign, d)] = T.d[c]; }
  return { T: { ids: want, d: out }, work };
}
function evalNetwork(nodes, edges, d, seed) {       // 画面に出す数をまとめて計算（手間が大きすぎるときは、大きさだけ）
  let net = networkTensors(nodes, edges, 1, 0), nIdx = net.total, nOpen = net.openIds.length, steps = pairPlan(nodes, edges, d);
  let bruteWork = nodes.length ? d ** nIdx * Math.max(1, nodes.length - 1) : 0, pairWork = steps.reduce((s, t) => s + t.work, 0);
  let r = { nIdx, nOpen, steps, bruteWork, pairWork, pair: null, brute: null, same: null };
  if (nodes.length && steps.every((t) => t.work <= MAXWORK14)) r.pair = pairContract(nodes, edges, d, seed).T;
  if (nodes.length && d ** nIdx <= MAXWORK14) r.brute = bruteContract(networkTensors(nodes, edges, d, seed), d);
  if (r.pair && r.brute) r.same = r.pair.d.length === r.brute.d.length && r.pair.d.every((v, k) => v === r.brute.d[k]);
  return r;
}
function nodeAt14(x, y) { for (let p = 0; p < nodes14.length; p++) if ((nodes14[p].x - x) ** 2 + (nodes14[p].y - y) ** 2 < 32 * 32) return p; return -1; }
function inField14(x, y) { return x > 50 && x < 790 && y > 170 && y < 720; }

function draw() {
  paperBg();
  hudTitle('テンソルネットワークを描く：線でつないだ添字を縮約する', 'クリック 点を足す　点→点ドラッグ 線をつなぐ / 外す　点をクリック 外の足 0→1→2 本　1 鎖　2 三角形　3 足つき三角形　4 全部消す　↑ ↓ 大きさ d　N 数を入れかえる');
  panelBox(30, 100, 780, 640);
  let nm = 'ABCDEF', inm = 'ijklmnpqrstu', R = res14;
  for (let e = 0; e < edges14.length; e++) {
    let a = nodes14[edges14[e][0]], b = nodes14[edges14[e][1]]; stroke(...TEAL); strokeWeight(4); line(a.x, a.y, b.x, b.y);
    noStroke(); fill(...PANEL); circle((a.x + b.x) / 2, (a.y + b.y) / 2, 24); noteC(inm[e % 12], (a.x + b.x) / 2, (a.y + b.y) / 2, TEAL, 15);
  }
  let oc = 0;
  for (let p = 0; p < nodes14.length; p++) {
    let nd = nodes14[p];
    for (let q = 0; q < nd.open; q++) { let ang = -Math.PI / 2 + (q ? 0.7 : nd.open > 1 ? -0.7 : 0), ex = nd.x + Math.cos(ang) * 70, ey = nd.y + Math.sin(ang) * 70; stroke(...VERM); strokeWeight(4); line(nd.x, nd.y, ex, ey); noteC(inm[(edges14.length + oc) % 12], ex + Math.cos(ang) * 14, ey + Math.sin(ang) * 14, VERM, 15); oc++; }
  }
  if (from14 >= 0 && mouseIsPressed) { stroke(...DIMC); strokeWeight(2); drawingContext.setLineDash([6, 6]); line(nodes14[from14].x, nodes14[from14].y, mouseX, mouseY); drawingContext.setLineDash([]); }
  for (let p = 0; p < nodes14.length; p++) { let nd = nodes14[p], deg = edges14.filter((e) => e[0] === p || e[1] === p).length + nd.open; stroke(...INK); strokeWeight(2.5); fill(...PANEL); circle(nd.x, nd.y, 56); noteC(nm[p], nd.x, nd.y - 4, INK, 20); noteC('足 ' + deg + ' 本', nd.x, nd.y + 15, DIMC, 10); }
  note('青緑の線 = 共有する添字（縮約で消える）　朱色の線 = 外に残る添字', 50, 130, DIMC, 13);
  note('点は ' + MAXNODES14 + ' 個まで。点を空いた場所へドラッグすると動かせる', 50, 150, DIMC, 13);
  if (!nodes14.length) note('空いた場所をクリックして、点を足そう', 300, 420, DIMC, 16);
  // 右：大きさと手間
  let px = 850; panelBox(px - 20, 100, 430, 640);
  note('添字の大きさ d = ' + d14 + '　　点 ' + nodes14.length + '・線 ' + edges14.length + '・外の足 ' + R.nOpen, px, 140, INK, 15);
  note('結果の大きさ：d^' + R.nOpen + ' = ' + d14 ** R.nOpen + ' 個の数' + (R.nOpen === 0 ? '（ただの数）' : R.nOpen === 1 ? '（ベクトル）' : R.nOpen === 2 ? '（行列）' : ''), px, 172, VERM, 15);
  note('一度に全部回す：d^' + R.nIdx + ' × ' + Math.max(1, nodes14.length - 1) + ' = ' + R.bruteWork + ' 回の掛け算', px, 214, INK, 14);
  note('2 つずつ順にまとめる：合計 ' + R.pairWork + ' 回', px, 240, TEAL, 14);
  let top = Math.max(R.bruteWork, R.pairWork, 1); noStroke(); fill(...DIMC); rect(px, 254, 380 * R.bruteWork / top, 10); fill(...TEAL); rect(px, 268, 380 * R.pairWork / top, 10);
  note('まとめる順番（線を引いた順）', px, 312, INK, 14);
  for (let s = 0; s < Math.min(R.steps.length, 6); s++) { let t = R.steps[s]; note((s + 1) + '. ' + t.na + ' と ' + t.nb + '：d^' + t.pw + ' = ' + t.work + ' 回', px, 338 + s * 24, DIMC, 13); }
  let ry = 500; note('結果の数', px, ry, INK, 14);
  if (!nodes14.length) note('（点がない）', px, ry + 28, DIMC, 13);
  else if (!R.pair) note('手間が大きすぎるので、数は計算しない（大きさと手間だけ）', px, ry + 28, DIMC, 13);
  else {
    let vals = R.pair.d, show = vals.slice(0, 16), per = R.nOpen >= 2 ? d14 : 8;
    for (let k = 0; k < show.length; k++) note(String(show[k]), px + (k % per) * (380 / per), ry + 30 + Math.floor(k / per) * 24, INK, 14);
    if (vals.length > 16) note('…（最初の 16 個）', px, ry + 30 + Math.ceil(16 / per) * 24, DIMC, 12);
    note(R.same === null ? '（一度に全部回す計算は、手間が大きいので省略）' : R.same ? '2 通りの計算の答えは、全部の数で一致' : '2 通りの答えがちがう？', px, 690, R.same === false ? BADC : OKC, 13);
  }
  note('種 ' + seed14 + '　点の中の数は −2〜2 の整数', px, 722, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {
  downAt14 = [mouseX, mouseY]; from14 = nodeAt14(mouseX, mouseY);
  if (from14 < 0 && inField14(mouseX, mouseY) && nodes14.length < MAXNODES14) { nodes14.push({ x: mouseX, y: mouseY, open: 0 }); res14 = evalNetwork(nodes14, edges14, d14, seed14); }
}
function mouseReleased() {
  if (from14 < 0 || from14 >= nodes14.length) { from14 = -1; return; }
  let to = nodeAt14(mouseX, mouseY), moved = Math.hypot(mouseX - downAt14[0], mouseY - downAt14[1]);
  if (to === from14 && moved < 6) nodes14[from14].open = (nodes14[from14].open + 1) % 3;
  else if (to >= 0 && to !== from14) { let k = edges14.findIndex((e) => (e[0] === from14 && e[1] === to) || (e[1] === from14 && e[0] === to)); if (k >= 0) edges14.splice(k, 1); else edges14.push([from14, to]); }
  else if (to < 0 && inField14(mouseX, mouseY)) { nodes14[from14].x = mouseX; nodes14[from14].y = mouseY; }
  from14 = -1; res14 = evalNetwork(nodes14, edges14, d14, seed14);
}
function keyPressed() {
  if (key >= '1' && key <= '4') { preset14(Number(key)); return false; }
  if (key === UP_ARROW) d14 = Math.min(4, d14 + 1); else if (key === DOWN_ARROW) d14 = Math.max(2, d14 - 1);
  else if (key === 'n' || key === 'N') seed14++;
  else return false;
  res14 = evalNetwork(nodes14, edges14, d14, seed14);
  return false;
}

// やってみよう
// 1. 鎖（1）で ↑ を押して d を大きくしよう。「一度に全部」は d⁴、「順にまとめる」は d³ のペースで増える
// 2. 三角形（2）は答えがただの数。A と B を先にまとめる（行列の積）と、あとは対角成分を足すだけ
// 3. 4 で全部消して、点を 4 つ置き、四角形につないでみよう。外の足を 1 本ずつ出すと、結果はいくつの数になる？
// 4. 線を引く順番を変えると、「順にまとめる」手間が変わることがある。いちばん少ない順番を探そう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true, okT = true;
  for (let d = 2; d <= 3; d++) for (let sd = 1; sd <= 5; sd++) {
    let two = [{ open: 1 }, { open: 1 }], net = networkTensors(two, [[0, 1]], d, sd), A = [], B = [];
    for (let e = 0; e < d; e++) { A.push(net.list[0].d.slice(e * d, e * d + d)); B.push(net.list[1].d.slice(e * d, e * d + d)); }
    let At = A[0].map((_, j) => A.map((r) => r[j])), P = matMul(At, B), got = pairContract(two, [[0, 1]], d, sd).T.d;
    if (got.join() !== P.flat().join()) ok = false;
    let tri = [{ open: 0 }, { open: 0 }, { open: 0 }], ed = [[0, 1], [1, 2], [2, 0]], n3 = networkTensors(tri, ed, d, sd), M = n3.list.map((t) => { let X = []; for (let a = 0; a < d; a++) X.push(t.d.slice(a * d, a * d + d)); return X; });
    let Mt = M[0][0].map((_, j) => M[0].map((r) => r[j])), Q = matMul(matMul(Mt, M[1]), M[2]), tr = 0; for (let a = 0; a < d; a++) tr += Q[a][a];
    if (pairContract(tri, ed, d, sd).T.d[0] !== tr || bruteContract(n3, d).d[0] !== tr) okT = false;
  }
  check('2 点の鎖の縮約 = 行列の積（d = 2, 3、種 5 通り、全成分が一致）', ok);
  check('三角形の縮約 = 行列の積 Aᵀ·B·C の対角成分の和（2 通りの計算とも、10 例）', okT);
  seedRng(1414); ok = true; let cases = 0;
  for (let t = 0; t < 12; t++) {
    let n = 2 + rndInt(3), nodes = [], edges = []; for (let p = 0; p < n; p++) nodes.push({ open: rndInt(2) });
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (rndInt(2)) edges.push([a, b]);
    let R = evalNetwork(nodes, edges, 2, 50 + t); if (R.same !== true) ok = false; cases++;
  }
  check('乱数で作ったネットワーク ' + cases + ' 個：「順にまとめる」と「一度に全部」の答えが全部の数で一致', ok && cases === 12);
  let chain = [{ open: 1 }, { open: 0 }, { open: 1 }], R2 = evalNetwork(chain, [[0, 1], [1, 2]], 2, 1), R3 = evalNetwork(chain, [[0, 1], [1, 2]], 3, 1);
  check('鎖の手間：d = 2 で 16 と 32、d = 3 で 54 と 162（2·d³ と 2·d⁴）', R2.pairWork === 16 && R2.bruteWork === 32 && R3.pairWork === 54 && R3.bruteWork === 162);
  let Rt = evalNetwork([{ open: 0 }, { open: 0 }, { open: 0 }], [[0, 1], [1, 2], [2, 0]], 3, 1);
  check('三角形の手間（d = 3）：順にまとめると d³ + d² = 36、一度に全部だと 2·d³ = 54。結果は数 1 個', Rt.pairWork === 36 && Rt.bruteWork === 54 && Rt.pair.d.length === 1);
  let Ra = evalNetwork(chain, [[0, 1], [1, 2]], 2, 7), Rb = evalNetwork(chain, [[0, 1], [1, 2]], 2, 7), Rc = evalNetwork(chain, [[0, 1], [1, 2]], 2, 8);
  check('同じ種なら同じ答え、種を変えると答えが変わる', Ra.pair.d.join() === Rb.pair.d.join() && Ra.pair.d.join() !== Rc.pair.d.join());
  reportSelfTest();
}

// ==================================================
// ここから下は「テンソルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙：紺のインク、朱色と青緑のしるし）
const PAPERC = [246, 244, 236];          // 背景（方眼紙）
const INK = [24, 40, 72];                // 文字（紺）
const VERM = [214, 69, 40], TEAL = [22, 130, 132], OKC = [30, 126, 88], BADC = [196, 52, 40];
const DIMC = [104, 114, 132], PANEL = [255, 254, 250], LINEC = [203, 212, 222], GOLD = [198, 148, 30], PLUM = [126, 74, 150];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function paperBg() {                     // 方眼紙の背景（20 px ごとの細い線、100 px ごとに少し濃く）
  background(...PAPERC); strokeWeight(1);
  for (let x = 0; x < width; x += 20) { stroke(203, 212, 222, x % 100 === 0 ? 150 : 70); line(x, 0, x, height); }
  for (let y = 0; y < height; y += 20) { stroke(203, 212, 222, y % 100 === 0 ? 150 : 70); line(0, y, width, y); }
}
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】など）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...TEAL); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function drawMat(M, x, y, cell, opt) {  // 行列を方眼に描く。opt = { col: 色, hi: (i, j) → 色か null, nums: 数字を書くか }
  opt = opt || {}; let R = M.length, C = R ? M[0].length : 0, col = opt.col || TEAL;
  let big = 1; for (let r of M) for (let v of r) big = Math.max(big, Math.abs(Number(v)));
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
    let v = Number(M[i][j]), h = opt.hi ? opt.hi(i, j) : null;
    stroke(...LINEC); strokeWeight(1);
    if (h) fill(...h); else if (v !== 0) fill(col[0], col[1], col[2], 40 + 150 * Math.min(1, Math.abs(v) / big)); else fill(...PANEL);
    rect(x + j * cell, y + i * cell, cell, cell);
    if (opt.nums !== false && cell >= 18) { noStroke(); fill(...INK); textSize(Math.min(15, cell * 0.5)); textAlign(CENTER, CENTER); text(String(M[i][j]), x + j * cell + cell / 2, y + i * cell + cell / 2 + 1); }
  }
  textAlign(LEFT, BASELINE);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ数の表をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function rndSmall(a) { return rndInt(2 * a + 1) - a; }          // −a 〜 a の整数
function rndMat(R, C, a) { let M = []; for (let i = 0; i < R; i++) { M.push([]); for (let j = 0; j < C; j++) M[i].push(rndSmall(a)); } return M; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 整数の行列の正確な計算（BigInt。分数を出さない消去法）
function toBig(M) { return M.map((r) => r.map((v) => BigInt(v))); }
function rankExact(M0) {               // ランク = 消去法で残る段の数。割り算は必ず割り切れるので、誤差はゼロ
  let M = toBig(M0), R = M.length, C = R ? M[0].length : 0, rk = 0, prev = 1n;
  for (let c = 0; c < C && rk < R; c++) {
    let p = -1; for (let i = rk; i < R; i++) if (M[i][c] !== 0n) { p = i; break; }
    if (p < 0) continue;
    let tmp = M[rk]; M[rk] = M[p]; M[p] = tmp;
    let piv = M[rk][c];
    for (let i = rk + 1; i < R; i++) { let f = M[i][c]; for (let j = c + 1; j < C; j++) M[i][j] = (M[i][j] * piv - f * M[rk][j]) / prev; M[i][c] = 0n; }
    prev = piv; rk++;
  }
  return rk;
}
function detBig(M0) {                  // 正方行列の行列式（BigInt）
  let M = toBig(M0), n = M.length, prev = 1n, sign = 1n;
  for (let c = 0; c < n; c++) {
    let p = -1; for (let i = c; i < n; i++) if (M[i][c] !== 0n) { p = i; break; }
    if (p < 0) return 0n;
    if (p !== c) { let tmp = M[c]; M[c] = M[p]; M[p] = tmp; sign = -sign; }
    let piv = M[c][c];
    for (let i = c + 1; i < n; i++) { let f = M[i][c]; for (let j = c + 1; j < n; j++) M[i][j] = (M[i][j] * piv - f * M[c][j]) / prev; M[i][c] = 0n; }
    prev = piv;
  }
  return sign * M[n - 1][n - 1];
}
function rankModP(M0, p) {             // p で割った余りの世界（有限体 F_p）でのランク。p は小さい素数
  let M = M0.map((r) => r.map((v) => ((Number(v) % p) + p) % p)), R = M.length, C = R ? M[0].length : 0, rk = 0;
  for (let c = 0; c < C && rk < R; c++) {
    let q = -1; for (let i = rk; i < R; i++) if (M[i][c] !== 0) { q = i; break; }
    if (q < 0) continue;
    let tmp = M[rk]; M[rk] = M[q]; M[q] = tmp;
    let inv = 1, b = M[rk][c], e = p - 2; while (e > 0) { if (e & 1) inv = (inv * b) % p; b = (b * b) % p; e >>= 1; }   // フェルマーの小定理で逆数
    for (let i = rk + 1; i < R; i++) { let f = (M[i][c] * inv) % p; if (f) for (let j = c; j < C; j++) M[i][j] = (((M[i][j] - f * M[rk][j]) % p) + p) % p; }
    rk++;
  }
  return rk;
}
function matMul(A, B) { let R = A.length, C = B[0].length, K = B.length, o = []; for (let i = 0; i < R; i++) { o.push([]); for (let j = 0; j < C; j++) { let s = 0; for (let k = 0; k < K; k++) s += A[i][k] * B[k][j]; o[i].push(s); } } return o; }
function matEq(A, B) { if (A.length !== B.length) return false; for (let i = 0; i < A.length; i++) { if (A[i].length !== B[i].length) return false; for (let j = 0; j < A[i].length; j++) if (A[i][j] !== B[i][j]) return false; } return true; }
function identMat(n) { let M = []; for (let i = 0; i < n; i++) { M.push([]); for (let j = 0; j < n; j++) M[i].push(i === j ? 1 : 0); } return M; }
function dirSumMat(A, B) {             // 直和 A ⊕ B：ななめに並べる
  let ra = A.length, ca = A[0].length, rb = B.length, cb = B[0].length, o = [];
  for (let i = 0; i < ra + rb; i++) { o.push([]); for (let j = 0; j < ca + cb; j++) o[i].push(i < ra && j < ca ? A[i][j] : i >= ra && j >= ca ? B[i - ra][j - ca] : 0); }
  return o;
}
function kronMat(A, B) {               // クロネッカー積 A ⊗ B：A の各成分を「その数 × B」のブロックに置きかえる
  let ra = A.length, ca = A[0].length, rb = B.length, cb = B[0].length, o = [];
  for (let i = 0; i < ra * rb; i++) { o.push([]); for (let j = 0; j < ca * cb; j++) o[i].push(A[Math.floor(i / rb)][Math.floor(j / cb)] * B[i % rb][j % cb]); }
  return o;
}
function matOfRank(R, C, r, a) {       // ランクがちょうど r の R × C 整数行列（乱数で作り、ランクを確かめて、ちがえば作り直す）
  for (let tries = 0; tries < 200; tries++) { let M = r === 0 ? rndMat(R, C, 0) : matMul(rndMat(R, r, a), rndMat(r, C, a)); if (rankExact(M) === r) return M; }
  let M = rndMat(R, C, 0); for (let i = 0; i < r; i++) M[i][i] = 1; return M;
}
function invertibleMat(n, a) {         // 行列式が 0 でない n × n 整数行列
  for (let tries = 0; tries < 200; tries++) { let M = rndMat(n, n, a); if (detBig(M) !== 0n) return M; }
  return identMat(n);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
