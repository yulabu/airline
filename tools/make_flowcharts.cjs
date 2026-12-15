/* 生成三张算法流程图的 HTML(SVG)，配合浏览器截图使用
 * 用法: node make_flowcharts.cjs  → 输出到 /tmp/flow/flow{1,2,3}.html
 */
const fs = require("fs");
const path = require("path");

const OUT = "/tmp/flow";
fs.mkdirSync(OUT, { recursive: true });

const C = {
  procFill: "#ffffff", procStroke: "#1e293b",
  decFill: "#fff7ed", decStroke: "#9a3412",
  endFill: "#e0f2fe", endStroke: "#075985",
  errFill: "#fef2f2", errStroke: "#b91c1c",
  text: "#0f172a", errText: "#991b1b",
  line: "#334155",
};

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function nodeSvg(n) {
  const { x, y, w, h, shape, lines } = n;
  let shapeEl;
  if (shape === "decision") {
    const c = 16;
    const pts = [
      [x + c, y], [x + w - c, y], [x + w, y + h / 2],
      [x + w - c, y + h], [x + c, y + h], [x, y + h / 2],
    ].map(p => p.join(",")).join(" ");
    shapeEl = `<polygon points="${pts}" fill="${C.decFill}" stroke="${C.decStroke}" stroke-width="1.5"/>`;
  } else {
    const rx = (shape === "end") ? h / 2 : 7;
    const fill = shape === "end" ? C.endFill : (shape === "err" ? C.errFill : C.procFill);
    const stroke = shape === "end" ? C.endStroke : (shape === "err" ? C.errStroke : C.procStroke);
    shapeEl = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
  }
  const color = shape === "err" ? C.errText : C.text;
  const fs0 = 14;
  const lineH = 19;
  const startY = y + h / 2 - ((lines.length - 1) * lineH) / 2;
  const texts = lines.map((ln, i) =>
    `<text x="${x + w / 2}" y="${startY + i * lineH + 5}" text-anchor="middle" font-size="${fs0}" fill="${color}">${esc(ln)}</text>`
  ).join("");
  return shapeEl + texts;
}

function anchor(n, side) {
  if (side === "top") return [n.x + n.w / 2, n.y];
  if (side === "bottom") return [n.x + n.w / 2, n.y + n.h];
  if (side === "left") return [n.x, n.y + n.h / 2];
  if (side === "right") return [n.x + n.w, n.y + n.h / 2];
  return [n.x + n.w / 2, n.y + n.h / 2];
}

// 正交布线
function route(from, to, outSide, inSide, lane) {
  const [x1, y1] = anchor(from, outSide);
  const [x2, y2] = anchor(to, inSide);
  if (outSide === "bottom" && inSide === "top") {
    if (Math.abs(x1 - x2) < 1) return `M ${x1} ${y1} L ${x2} ${y2}`;
    const my = Math.min(y1, y2) + Math.abs(y2 - y1) / 2;
    return `M ${x1} ${y1} L ${x1} ${my} L ${x2} ${my} L ${x2} ${y2}`;
  }
  if (outSide === "right" && inSide === "left") {
    if (Math.abs(y1 - y2) < 1) return `M ${x1} ${y1} L ${x2} ${y2}`;
    const mx = (x1 + x2) / 2;
    return `M ${x1} ${y1} L ${mx} ${y1} L ${mx} ${y2} L ${x2} ${y2}`;
  }
  if (outSide === "left" && inSide === "left") {
    const lx = Math.min(x1, x2) - (lane || 50);
    return `M ${x1} ${y1} L ${lx} ${y1} L ${lx} ${y2} L ${x2} ${y2}`;
  }
  if (outSide === "right" && inSide === "right") {
    const rx = Math.max(x1, x2) + (lane || 50);
    return `M ${x1} ${y1} L ${rx} ${y1} L ${rx} ${y2} L ${x2} ${y2}`;
  }
  return `M ${x1} ${y1} L ${x2} ${y2}`;
}

function makeSvg(W, H, nodes, edges, extra) {
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  const parts = [];
  // 背景白底
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`);
  // 连线（先画在盒子下面）
  for (const e of edges) {
    const d = route(byId[e.from], byId[e.to], e.out || "bottom", e.in || "top", e.lane);
    parts.push(`<path d="${d}" fill="none" stroke="${C.line}" stroke-width="1.6" marker-end="url(#arr)"/>`);
  }
  // 标签
  for (const e of edges) {
    if (!e.label) continue;
    const [px, py] = e.labelAt || [];
    if (px === undefined) continue;
    const w = Math.max(28, e.label.length * 13 + 12);
    parts.push(`<rect x="${px - w / 2}" y="${py - 11}" width="${w}" height="18" fill="#ffffff"/>`);
    parts.push(`<text x="${px}" y="${py + 3}" text-anchor="middle" font-size="13" fill="#475569">${esc(e.label)}</text>`);
  }
  if (extra) parts.push(extra);
  for (const n of nodes) parts.push(nodeSvg(n));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="'PingFang SC','Heiti SC','Microsoft YaHei',sans-serif">
<defs><marker id="arr" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0,0 L9,4 L0,8 z" fill="${C.line}"/></marker></defs>
${parts.join("\n")}
</svg>`;
}

function html(svg) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#fff}svg{display:block}</style></head><body>${svg}</body></html>`;
}

// ─────────────── 图 1：订票算法 ───────────────
{
  const W = 980, H = 930;
  const mainX = 170, mainW = 380;
  const errX = 620, errW = 330;
  const nodes = [
    { id: "S", x: mainX + 110, y: 14, w: 160, h: 38, shape: "end", lines: ["开始"] },
    { id: "A", x: mainX, y: 80, w: mainW, h: 42, shape: "proc", lines: ["参数格式校验：姓名 / 证件 / 舱位 / 张数"] },
    { id: "B", x: mainX, y: 152, w: mainW, h: 54, shape: "proc", lines: ["按航班号查找航线；确定日期", "（缺省取最近班次）"] },
    { id: "C", x: mainX, y: 236, w: mainW, h: 42, shape: "proc", lines: ["获取或创建航班实例（惰性创建）"] },
    { id: "D", x: mainX, y: 308, w: mainW, h: 52, shape: "decision", lines: ["航班已锁定？"] },
    { id: "E", x: mainX, y: 390, w: mainW, h: 52, shape: "decision", lines: ["同一身份证已有有效订单？"] },
    { id: "F", x: mainX, y: 472, w: mainW, h: 54, shape: "decision", lines: ["可售余量 ≥ 订票张数？"] },
    { id: "G", x: mainX, y: 556, w: mainW, h: 56, shape: "proc", lines: ["分配座位：指定座位校验或顺序扫描", "（全有或全无：不足则整单待定）"] },
    { id: "H", x: mainX, y: 644, w: mainW, h: 42, shape: "proc", lines: ["建单：票价快照 · 订票序号 · 订票时间"] },
    { id: "I", x: mainX, y: 718, w: mainW, h: 42, shape: "proc", lines: ["更新座位占用位图；该舱位已售 += 张数"] },
    { id: "J", x: mainX, y: 792, w: mainW, h: 42, shape: "proc", lines: ["原子落盘 state.json（先写临时文件再 rename）"] },
    { id: "K", x: mainX + 60, y: 866, w: 260, h: 38, shape: "end", lines: ["结束：返回订单号与座位号"] },
    // 错误出口
    { id: "E1", x: errX, y: 80, w: errW, h: 42, shape: "err", lines: ["返回 INVALID_ARG"] },
    { id: "E2", x: errX, y: 152, w: errW, h: 42, shape: "err", lines: ["返回 NOT_FOUND"] },
    { id: "E3", x: errX, y: 308, w: errW, h: 42, shape: "err", lines: ["返回 FLIGHT_LOCKED"] },
    { id: "E4", x: errX, y: 390, w: errW, h: 51, shape: "err", lines: ["返回 DUPLICATE_ORDER"] },
    { id: "E5", x: errX, y: 462, w: errW, h: 72, shape: "err", lines: ["返回 NO_SEAT（附剩余可售量、", "候补人数）→ 前端转候补 / 推荐"] },
    { id: "E6", x: errX, y: 556, w: errW, h: 56, shape: "err", lines: ["SEAT_TAKEN / CABIN_MISMATCH", "（指定座位已被占用）"] },
  ];
  const edges = [
    { from: "S", to: "A" }, { from: "A", to: "B" }, { from: "B", to: "C" }, { from: "C", to: "D" },
    { from: "A", to: "E1", out: "right", in: "left" },
    { from: "B", to: "E2", out: "right", in: "left" },
    { from: "D", to: "E", label: "否", labelAt: [mainX + mainW / 2 + 18, 380] },
    { from: "D", to: "E3", out: "right", in: "left", label: "是", labelAt: [mainX + mainW + 30, 328] },
    { from: "E", to: "F", label: "否", labelAt: [mainX + mainW / 2 + 18, 462] },
    { from: "E", to: "E4", out: "right", in: "left", label: "是", labelAt: [mainX + mainW + 30, 410] },
    { from: "F", to: "G", label: "是", labelAt: [mainX + mainW / 2 + 18, 546] },
    { from: "F", to: "E5", out: "right", in: "left", label: "否", labelAt: [mainX + mainW + 30, 494] },
    { from: "G", to: "H" },
    { from: "G", to: "E6", out: "right", in: "left", label: "被占", labelAt: [mainX + mainW + 30, 578] },
    { from: "H", to: "I" }, { from: "I", to: "J" }, { from: "J", to: "K" },
  ];
  fs.writeFileSync(path.join(OUT, "flow1.html"), html(makeSvg(W, H, nodes, edges)));
}

// ─────────────── 图 2：退票与候补撮合 ───────────────
{
  const W = 980, H = 760;
  const mainX = 190, mainW = 380;
  const errX = 640, errW = 300;
  const nodes = [
    { id: "S", x: mainX + 110, y: 14, w: 160, h: 38, shape: "end", lines: ["开始"] },
    { id: "A", x: mainX, y: 80, w: mainW, h: 54, shape: "proc", lines: ["定位航班实例与订单", "（航班号 + 日期 + 身份证）"] },
    { id: "E1", x: errX, y: 80, w: errW, h: 54, shape: "err", lines: ["ORDER_NOT_FOUND", "/ FLIGHT_LOCKED"] },
    { id: "B", x: mainX, y: 164, w: mainW, h: 56, shape: "proc", lines: ["确定退票张数 n（0 = 整单）；释放尾部 n 个座位", "收缩订单；该舱位已售 -= n"] },
    { id: "C", x: mainX, y: 250, w: mainW, h: 42, shape: "proc", lines: ["清理失效候补登记（持票者 / 重复登记）"] },
    { id: "D", x: mainX, y: 322, w: mainW, h: 54, shape: "decision", lines: ["候补队列中存在能满足者？", "（qty ≤ 剩余票额，按队列顺序）"] },
    { id: "E", x: mainX, y: 406, w: mainW, h: 56, shape: "proc", lines: ["取出该登记并为其建单（有座分配 / 无座待定）", "已售 += 张数；剩余票额 -= 张数"] },
    { id: "F", x: mainX, y: 492, w: mainW, h: 54, shape: "decision", lines: ["剩余票额 > 0", "且仍存在能满足者？"] },
    { id: "H", x: mainX, y: 588, w: mainW, h: 42, shape: "proc", lines: ["原子落盘；返回退票结果与撮合名单"] },
    { id: "I", x: mainX + 110, y: 660, w: 160, h: 38, shape: "end", lines: ["结束"] },
  ];
  const edges = [
    { from: "S", to: "A" },
    { from: "A", to: "E1", out: "right", in: "left" },
    { from: "A", to: "B" },
    { from: "B", to: "C" },
    { from: "C", to: "D" },
    { from: "D", to: "E", label: "是", labelAt: [mainX + mainW / 2 + 18, 398] },
    { from: "D", to: "H", out: "left", in: "left", lane: 70, label: "否", labelAt: [mainX - 82, 372] },
    { from: "E", to: "F" },
    { from: "F", to: "D", out: "left", in: "left", lane: 120, label: "是", labelAt: [mainX - 132, 528] },
    { from: "F", to: "H", label: "否", labelAt: [mainX + mainW / 2 + 18, 582] },
    { from: "H", to: "I" },
  ];
  fs.writeFileSync(path.join(OUT, "flow2.html"), html(makeSvg(W, H, nodes, edges)));
}

// ─────────────── 图 3：登机调整（超卖消解） ───────────────
{
  const W = 860, H = 620;
  const mainX = 190, mainW = 480;
  const nodes = [
    { id: "S", x: mainX + 160, y: 14, w: 160, h: 38, shape: "end", lines: ["开始"] },
    { id: "A", x: mainX, y: 80, w: mainW, h: 42, shape: "proc", lines: ["统计各舱登机人数 boarded[c]；取物理座位数 physical[c]"] },
    { id: "B", x: mainX, y: 150, w: mainW, h: 56, shape: "proc", lines: ["收集无座订单（seatPending）", "按订票序号倒序排序（最后订票者最前）"] },
    { id: "C", x: mainX, y: 234, w: mainW, h: 58, shape: "proc", lines: ["若商务舱超卖（boarded[商务] > physical[商务]）：", "头等舱有空位则整单升舱（待定订单 → 头等舱）"] },
    { id: "D", x: mainX, y: 318, w: mainW, h: 58, shape: "proc", lines: ["若经济舱超卖（boarded[经济] > physical[经济]）：", "商务舱有空位则整单升舱（待定订单 → 商务舱）"] },
    { id: "F", x: mainX, y: 402, w: mainW, h: 56, shape: "proc", lines: ["仍无座订单 → 强制退票名单", "（按订票序号倒序：最后订票者先退）"] },
    { id: "G", x: mainX, y: 484, w: mainW, h: 42, shape: "proc", lines: ["执行升舱与退票，锁定航班，原子落盘"] },
    { id: "H", x: mainX + 90, y: 556, w: 300, h: 38, shape: "end", lines: ["结束：返回登机调整报告"] },
  ];
  const edges = [
    { from: "S", to: "A" }, { from: "A", to: "B" }, { from: "B", to: "C" },
    { from: "C", to: "D" }, { from: "D", to: "F" }, { from: "F", to: "G" }, { from: "G", to: "H" },
  ];
  fs.writeFileSync(path.join(OUT, "flow3.html"), html(makeSvg(W, H, nodes, edges)));
}

console.log("flowcharts written to", OUT);
