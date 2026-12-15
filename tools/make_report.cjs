/* 《数据结构》课程设计报告生成器（按 2026 新模板）
 * 用法: node make_report.cjs          → 交付版（SimSun/SimHei/隶书，Windows Word）
 *       REPORT_FONT_SET=mac node …   → 本机预览版（替换为 macOS 字体）
 * 封面个人信息读 ../student.env（不入仓库）；截图读 report_private/shots/（不入仓库）
 */
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, PageNumber, NumberFormat, AlignmentType, HeadingLevel,
  WidthType, BorderStyle, ShadingType, SectionType, TableOfContents,
  ImageRun, HeightRule,
} = require("docx");
const fs = require("fs");
const path = require("path");

// ─────────────────────────── 个人信息与配置 ───────────────────────────
function parseEnv(p) {
  const info = {};
  try {
    for (const raw of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const t = raw.trim();
      if (!t || t.startsWith("#")) continue;
      const eq = t.indexOf("=");
      if (eq < 0) continue;
      info[t.slice(0, eq).trim()] = t.slice(eq + 1).trim();
    }
  } catch (e) { /* 不存在时走默认值 */ }
  return info;
}
const ENV = parseEnv(path.join(__dirname, "..", "student.env"));

const STU = {
  class_name: ENV.CLASS || "【班级】",
  student_id: ENV.STUDENT_ID || "【学号】",
  name: ENV.NAME || "【姓名】",
  // 专业缺省由班级名去掉末尾"N班"得到；年级缺省由学号第 3-4 位推得
  major: ENV.MAJOR || (ENV.CLASS ? ENV.CLASS.replace(/[0-9０-９]+班$/, "") : "【专业】"),
  grade_class: ENV.GRADE_CLASS || (() => {
    const m = /^\d{2}(\d{2})/.exec(ENV.STUDENT_ID || "");
    const grade = m ? `20${m[1]}级` : "";
    return grade + (ENV.CLASS || "【年级班别】");
  })(),
  advisor: ENV.TEACHER || ENV.ADVISOR || "杨劲涛",
  difficulty: ENV.DIFFICULTY || "【待填】",
};
const DATE_STR = "2026 年 11 月 20 日";

// ─────────────────────────── 常量与助手 ───────────────────────────
const BLACK = "000000";
const NB = { style: BorderStyle.NONE, size: 0, color: "auto" };
const MAC = process.env.REPORT_FONT_SET === "mac";
const F_SONG = { ascii: "Times New Roman", eastAsia: MAC ? "Songti SC" : "SimSun" };
const F_HEI = { ascii: "Times New Roman", eastAsia: MAC ? "Heiti SC" : "黑体" };
const F_LI = { ascii: "Times New Roman", eastAsia: MAC ? "Songti SC" : "隶书" };
const F_CODE = { ascii: "Courier New", eastAsia: MAC ? "Songti SC" : "SimSun" };
const ASSETS = path.join(__dirname, "assets");
const SHOTS = path.join(__dirname, "report_private", "shots");

function pngSize(p) {
  const b = fs.readFileSync(p);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.LEFT,
    spacing: { before: 360, after: 200, line: 360 },
    children: [new TextRun({ text, bold: true, size: 32, color: BLACK, font: F_HEI })],
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 260, after: 140, line: 360 },
    children: [new TextRun({ text, bold: true, size: 30, color: BLACK, font: F_HEI })],
  });
}
function body(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 480 },
    spacing: { line: 360 },
    children: [new TextRun({ text, size: 24, color: BLACK, font: F_SONG })],
  });
}
function li(text, mark) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: 720, hanging: 360 },
    spacing: { line: 360 },
    children: [
      new TextRun({ text: mark + " ", size: 24, color: BLACK, font: F_SONG }),
      new TextRun({ text, size: 24, color: BLACK, font: F_SONG }),
    ],
  });
}
function caption(text, keepNext = false) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    keepNext,
    spacing: { before: 100, after: 180, line: 312 },
    children: [new TextRun({ text, bold: true, size: 21, color: BLACK, font: F_SONG })],
  });
}
function codeBlock(lines) {
  return lines.map((line, i) => new Paragraph({
    alignment: AlignmentType.LEFT,
    shading: { type: ShadingType.CLEAR, fill: "F5F7FA" },
    indent: { left: 200 },
    spacing: { line: 252, before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 120 : 0 },
    children: [new TextRun({ text: line.length ? line : " ", size: 17, color: BLACK, font: F_CODE })],
  }));
}
function table3(headers, rows, widths) {
  const mkCell = (text, isHead, w) => new TableCell({
    width: w ? { size: w, type: WidthType.PERCENTAGE } : undefined,
    shading: isHead ? { type: ShadingType.CLEAR, fill: "F1F5F9" } : undefined,
    margins: { top: 50, bottom: 50, left: 110, right: 110 },
    borders: {
      top: isHead ? { style: BorderStyle.SINGLE, size: 6, color: BLACK } : NB,
      bottom: { style: BorderStyle.SINGLE, size: 4, color: BLACK },
      left: NB, right: NB,
    },
    children: [new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { line: 264 },
      children: [new TextRun({ text, bold: !!isHead, size: 20, color: BLACK, font: F_SONG })],
    })],
  });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 8, color: BLACK },
      bottom: { style: BorderStyle.SINGLE, size: 8, color: BLACK },
      left: NB, right: NB, insideVertical: NB,
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: "C8D0D8" },
    },
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((t, i) => mkCell(t, true, widths ? widths[i] : undefined)) }),
      ...rows.map(r => new TableRow({ cantSplit: true, children: r.map((t, i) => mkCell(t, false, widths ? widths[i] : undefined)) })),
    ],
  });
}
function imgPara(file, widthPx) {
  const { w, h } = pngSize(file);
  const heightPx = Math.round((widthPx * h) / w);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 80, after: 0, line: heightPx + 60, lineRule: "atLeast" },
    children: [new ImageRun({
      data: fs.readFileSync(file),
      transformation: { width: widthPx, height: heightPx },
      type: "png",
    })],
  });
}

// ─────────────────────────── 封面（按学校模板） ───────────────────────────
function buildCover() {
  const logo = fs.readFileSync(path.join(ASSETS, "tpl_image1.jpeg"));
  const school = fs.readFileSync(path.join(ASSETS, "tpl_image2.jpeg"));

  const field = (label, value) => new Paragraph({
    spacing: { line: 360 },
    indent: { firstLine: 2160 },
    children: [
      new TextRun({ text: label + " ", bold: true, size: 32, color: BLACK, font: F_HEI }),
      new TextRun({ text: "  " + value + "  ", bold: true, size: 32, color: BLACK, font: F_HEI, underline: { type: "single" } }),
    ],
  });

  const headers = ["答辩", "程序运行", "报告撰写", "完成程度", "难度系数", "总成绩"];
  const widths = [1207, 1440, 1520, 1493, 1654, 1497];
  const border = { style: BorderStyle.SINGLE, size: 4, color: BLACK };
  const cellBorders = { top: border, bottom: border, left: border, right: border };
  const mkCell = (text, w) => new TableCell({
    width: { size: w, type: WidthType.DXA },
    borders: cellBorders,
    margins: { top: 40, bottom: 40, left: 60, right: 60 },
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { line: 400, lineRule: "exact" },
      children: [new TextRun({ text, size: 28, color: BLACK, font: F_LI })],
    })],
  });

  const scoreTable = new Table({
    width: { size: 8811, type: WidthType.DXA },
    alignment: AlignmentType.CENTER,
    borders: {
      top: border, bottom: border, left: border, right: border,
      insideHorizontal: border, insideVertical: border,
    },
    rows: [
      new TableRow({
        height: { value: 567, rule: HeightRule.ATLEAST },
        cantSplit: true,
        children: headers.map((t, i) => mkCell(t, widths[i])),
      }),
      new TableRow({
        height: { value: 650, rule: HeightRule.ATLEAST },
        cantSplit: true,
        children: headers.map((_, i) => mkCell(i === 4 ? STU.difficulty : "", widths[i])),
      }),
    ],
  });

  return [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 0, after: 0, line: 300 },
      children: [new ImageRun({ data: logo, transformation: { width: 84, height: 85 }, type: "jpg" })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 0, line: 260 },
      children: [new ImageRun({ data: school, transformation: { width: 398, height: 112 }, type: "jpg" })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 420, after: 760 },
      children: [new TextRun({ text: "《数据结构》课程设计", bold: true, size: 52, color: BLACK, font: F_HEI })],
    }),
    field("题　　目", "航空客运订票系统"),
    field("学　　院", "计算机学院"),
    field("专　　业", STU.major),
    field("年级班别", STU.grade_class),
    field("学　　号", STU.student_id),
    field("学生姓名", STU.name),
    field("指导教师", STU.advisor),
    new Paragraph({ spacing: { after: 360 }, children: [] }),
    scoreTable,
    new Paragraph({ spacing: { after: 520 }, children: [] }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { line: 360 },
      children: [new TextRun({ text: DATE_STR, bold: true, size: 32, color: BLACK, font: F_HEI })],
    }),
  ];
}

// ─────────────────────────── 目录节 ───────────────────────────
function buildToc() {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 360, after: 300 },
      children: [new TextRun({ text: "目　　录", bold: true, size: 32, color: BLACK, font: F_HEI })],
    }),
    new TableOfContents("目录", { hyperlink: true, headingStyleRange: "1-3" }),
    new Paragraph({
      spacing: { before: 200 },
      children: [new TextRun({
        text: "注：本目录由域代码生成。若编辑后页码变化，请在目录上点击右键并选择\u201c更新域\u201d以刷新页码。",
        italics: true, size: 18, color: "888888", font: F_SONG,
      })],
    }),
  ];
}

// ─────────────────────────── 一、课程设计任务要求 ───────────────────────────
function sec1() {
  return [
    h1("一、课程设计任务要求"),
    body("本课程设计题目为\u201c航空客运订票系统\u201d。航空客运订票的业务活动包括查询航线、客票预订和办理退票等，要求设计并实现一套完整的订票系统，具体任务要求如下。"),
    li("每条航线所涉及的信息有：起点站名、终点站名、航班号、飞机号、飞行周日（星期几）、乘员定额、余票量和价格（分头等舱、商务舱、经济舱），以及已订票的客户名单（姓名、身份证号、订票量、舱位等）和等候替补的客户名单（姓名、身份证号、所需票量）；", "1."),
    li("在程序一开始运行时，至少已建立好 15 条航线；", "2."),
    li("乘客角色功能：①查询航线——根据旅客提出的起点站名或终点站名，输出航班号、飞机号、星期几飞行、最近一天航班的日期和分舱位余票额；②承办订票业务——根据客户提出的航班号、订票数额查询票额情况，尚有余票则办理订票手续并输出座位号，若满员或余票额不足则重新询问客户要求，若需要可登记排队候补；③承办退票业务——根据客户提供的日期、航班办理退票手续，然后查询该航班是否有人排队候补，先询问队首客户，若所退票额能满足该客户要求则为其办理订票，否则依次询问其他候补客户；", "3."),
    li("管理员角色功能：①新建航线；②修改航线（注意数据合法性：例如某航线某天已售出 40 张票，则经济舱的定额不得修改为小于 40）；③查看并打印所有订票记录。", "4."),
    body("扩展要求："),
    li("当客户订票要求不能满足时，系统可向客户推荐到达同一目的地的其他航线情况；", "(1)"),
    li("允许出现机票超卖行为，超卖阈值自行设定；设立模拟登机环节，当客户登机数量大于实际座位数时，经济舱超卖客户调整至商务舱、商务舱超卖客户调整至头等舱；若仍不能满足所有人登机，则强行将部分客户退票，退票原则为\u201c最后订票的客户最先被退票\u201d，并打印被调整的客户名单与被强行退票的客户名单；", "(2)"),
    li("图形化显示一架飞机，可视化呈现当前订票情况（为便于演示可设置较小的余票量），允许用户在订票的同时选择座位（也可不选座位）。", "(3)"),
    body("其他要求：采用类 C / C++ 语言实现，编程环境为 VS 2022 等；程序运行界面突出显示设计者的班级、学号和姓名；提交课程设计报告、源程序及可执行程序。"),
  ];
}

// ─────────────────────────── 二、已完成的项目及完成程度 ───────────────────────────
function sec2() {
  return [
    h1("二、已完成的项目及完成程度"),
    body("本项目已完成题目全部基本要求与三项扩展要求。系统采用 C++17 按分层架构实现：顺序表、链队列、哈希索引等课程要求的数据结构全部自行实现，核心算法库不依赖任何第三方库；HTTP 与 JSON 仅在外层承担传输与序列化，可整体替换。交互界面为本地 Web 页面（零构建静态前端），Windows 与 macOS 均可构建运行，Windows 下双击可执行文件即可启动。"),
    body("功能完成情况见下表。程序运行界面（页头与启动横幅）已通过配置文件显示设计者的班级、学号与姓名。"),
    caption("表 2-1　任务完成情况", true),
    table3(
      ["序号", "任务项", "完成情况", "实现说明"],
      [
        ["1", "航线数据模型与初始化", "已完成", "内置 18 条种子航线（≥15），覆盖 4 种机型、每日/隔日班次、同目的地多航线"],
        ["2", "查询航线", "已完成", "按起点或终点（可叠加星期过滤）检索，输出航班号、机型、飞行日、最近班次日期、分舱余票"],
        ["3", "承办订票", "已完成", "校验通过后分配座位号；支持指定座位/自动分配；余票不足返回 NO_SEAT 并给出候补与推荐入口"],
        ["4", "承办退票", "已完成", "支持整单退与按张部分退；退票后按舱位撮合候补（首个能满足者优先，不足者跳过）"],
        ["5", "管理员新建/修改航线", "已完成", "航班号唯一性、舱位定额 ≤ 物理座位、新定额 ≥ 该舱位已售最大值等校验"],
        ["6", "查看订票记录", "已完成", "按航班号、日期、身份证过滤，显示订单号、舱位、张数、座位、票价、时间与状态"],
        ["7", "扩展一：航线推荐", "已完成", "订票失败后推荐未来三天内有票的同目的地其他航线"],
        ["8", "扩展二：超卖与登机调整", "已完成", "舱位级超卖阈值；登机时经济→商务→头等升舱，仍无座者按最后订票先退强制退票并输出报告"],
        ["9", "扩展三：座位图与选座", "已完成", "图形化座位图（3-3 布局、走道、已售/可选/已选三色），支持选座或不选"],
      ],
      [6, 22, 12, 60],
    ),
    body("系统内部按\u201cbase（错误码与日期）→ ds（自研数据结构）→ domain（实体与纯策略）→ repo（状态聚合与索引）→ service（用例编排）→ api（HTTP 适配）→ web（页面）\u201d分层，依赖严格自上而下。状态通过 state.json 原子落盘，重启后可完整恢复；核心层与用例层共 1432 项断言测试全部通过。"),
  ];
}

// ─────────────────────────── 三、理论依据 ───────────────────────────
function sec3() {
  return [
    h1("三、理论依据"),
    body("系统围绕线性表、队列、散列查找、位图与排序等基础数据结构展开。以下分别说明所用数据结构、实现要点及在本系统中的具体应用举例。"),
    h2("1. 顺序表（SeqList）"),
    body("顺序表是线性表的顺序存储结构：元素在连续存储空间中按逻辑顺序依次存放，按位访问 O(1)。本系统自行实现模板类 SeqList，采用倍增扩容策略（初始容量 8，满时容量翻倍），提供尾部追加 push_back、按位插入 insert_at、按位删除 remove_at 与查找 find_index 等基本操作，并支持拷贝与移动语义。"),
    body("应用举例：①航线表——系统全部航线按录入顺序存放于顺序表，查询时顺序扫描并组装视图；航线增删极少而查询频繁，适合顺序存储。②航班实例的订单表——订单按订票先后追加在顺序表尾部，订票序号天然有序，遍历展示与按身份证查重直观高效。"),
    body("复杂度：按下标访问 O(1)；尾部追加均摊 O(1)（扩容时搬移 O(n)，均摊后为常数）；中间插入与删除需搬移元素，O(n)。"),
    h2("2. 链队列（LinkQueue）"),
    body("队列是限定只能在队尾入队、队首出队的线性结构，具有先进先出特性。本系统自行实现链队列（单链表加头尾指针），提供 enqueue、dequeue、front、size 等基本操作，并额外提供只读遍历 for_each 与按位删除 remove_at。"),
    body("应用举例：候补队列。每个航班实例按舱位各设一条链队列（头等舱、商务舱、经济舱各一条），登记候补时入队尾，登记位次即队列长度。退票撮合并非严格先进先出：依据题目\u201c若所退票额能满足该客户的要求则办理，否则依次询问其他候补客户\u201d，从队首起扫描，跳过所需票量大于本次退票量的登记，取走第一个满足者；remove_at 正是为\u201c跳过队首取第 k 个\u201d而设。"),
    body("复杂度：入队、出队、取队首均为 O(1)；按位删除需从头遍历 k 步，O(k)。候补撮合整体 O(k)。"),
    h2("3. 哈希索引（HashIndex）"),
    body("散列查找通过哈希函数把关键字直接映射到桶下标，冲突时以拉链法在同桶链表中顺序比较，装填因子受控时平均查找 O(1)。本系统自行实现模板类 HashIndex：字符串键采用 FNV-1a 散列，整数键采用乘法散列；每个桶挂接单链表，装填因子超过 3/4 时桶数组翻倍并重散列；键类型可为复合键 (航班号, 日期)。"),
    body("应用举例：系统维护两级索引——\u201c航班号 → 航线\u201d与\u201c(航班号, 日期) → 航班实例\u201d。索引中保存的是顺序表下标而非对象指针：顺序表扩容搬移数据后指针会失效，下标不受影响。按航班号定位航线、按航班号加日期定位班次均为 O(1) 均摊。"),
    h2("4. 座位占用位图"),
    body("座位布局由机型决定（如 B737-800：头等舱 1~2 排 A C D F、商务舱 3~6 排 A C D F、经济舱 7~32 排 A~F，共 180 座）。每个航班实例以三维数组 unsigned char occupied[舱位][排][字母] 标记实体座位是否占用，判定、置位、清位均为直接寻址 O(1)。位图不随状态文件保存：加载时按\u201c占用位 = 持票订单座位号并集\u201d的不变量由订单重建。"),
    h2("5. 排序（插入排序）"),
    body("登机调整前需把各舱位\u201c超卖待定\u201d的订单按订票序号倒序排列，使\u201c最后订票者\u201d排在候选序列最前，从而支持\u201c最后订票先退票\u201d。由于订单本身按订票序号追加，序列接近有序，采用插入排序在近有序情形下为 O(n)；该排序同时也是\u201c最后订票优先\u201d规则的唯一依据。"),
    h2("6. 数据结构选型与复杂度汇总"),
    caption("表 3-1　数据结构选型与复杂度", true),
    table3(
      ["数据结构", "应用位置", "选型理由", "关键复杂度"],
      [
        ["顺序表 SeqList", "航线表、订单表", "随机访问 O(1)、存储紧凑；查询多、中间增删少", "访问 O(1)，插入/删除 O(n)"],
        ["链队列 LinkQueue", "候补队列（每舱位一条）", "队首出队 O(1)、长度不定；remove_at 支持跳过队首撮合", "入队/出队 O(1)，按位删 O(k)"],
        ["哈希索引 HashIndex", "航班号→航线、(航班号,日期)→实例", "把线性查找降为平均 O(1)；存下标避免扩容指针失效", "查找 O(1) 均摊"],
        ["座位占用位图", "实体座位占用", "布局定长，直接寻址，置位/判位 O(1)", "O(1)"],
        ["插入排序", "登机候选排序", "订单近有序，线性完成；确定性保证\u201c最后订票优先\u201d", "近 O(n)"],
      ],
      [16, 24, 34, 26],
    ),
  ];
}

// ─────────────────────────── 四、主要算法流程图 ───────────────────────────
function sec4() {
  return [
    h1("四、主要算法流程图"),
    body("系统核心业务由三条算法链路构成：订票（含各类失败出口）、退票与候补撮合、登机超卖消解。流程图中圆角矩形表示处理步骤，六边形表示判定，红色框表示异常/失败出口。"),
    imgPara(path.join(ASSETS, "flow_book.png"), 560),
    caption("图 4-1　订票算法流程图"),
    imgPara(path.join(ASSETS, "flow_refund.png"), 560),
    caption("图 4-2　退票与候补撮合流程图"),
    imgPara(path.join(ASSETS, "flow_checkin.png"), 520),
    caption("图 4-3　登机调整（超卖消解）流程图"),
  ];
}

// ─────────────────────────── 五、主要代码 ───────────────────────────
function sec5() {
  return [
    h1("五、主要代码"),
    body("因篇幅所限，以下节选自研数据结构核心、服务层核心用例与业务策略函数三部分主要代码；完整带注释的源程序见随附仓库与光盘。"),
    h2("1. 数据结构核心实现"),
    body("（1）顺序表 SeqList：尾部追加、按位插入与按位删除。"),
    ...codeBlock([
      "template <class T>",
      "class SeqList {",
      "public:",
      "    // 尾部追加：容量不足时倍增扩容，均摊 O(1)",
      "    Status push_back(const T& v) {",
      "        if (size_ == cap_ && !grow(cap_ ? cap_ * 2 : kInitCap))",
      "            return Status::INTERNAL;",
      "        buf_[size_++] = v;",
      "        return Status::OK;",
      "    }",
      "    // 按位插入：i 及其后的元素整体后移，O(n)",
      "    Status insert_at(int i, const T& v) {",
      "        if (i < 0 || i > size_) return Status::INVALID_ARG;",
      "        if (size_ == cap_ && !grow(cap_ ? cap_ * 2 : kInitCap))",
      "            return Status::INTERNAL;",
      "        for (int k = size_; k > i; --k) buf_[k] = buf_[k - 1];",
      "        buf_[i] = v;  ++size_;",
      "        return Status::OK;",
      "    }",
      "    // 按位删除：i 之后的元素整体前移，O(n)",
      "    Status remove_at(int i) {",
      "        if (i < 0 || i >= size_) return Status::INVALID_ARG;",
      "        for (int k = i; k + 1 < size_; ++k) buf_[k] = buf_[k + 1];",
      "        --size_;",
      "        return Status::OK;",
      "    }",
    ]),
    body("（2）链队列 LinkQueue：入队、出队与按位删除（候补撮合\u201c跳过队首\u201d）。"),
    ...codeBlock([
      "template <class T>",
      "class LinkQueue {",
      "public:",
      "    // 入队：尾部追加，O(1)",
      "    Status enqueue(const T& v) {",
      "        Node* node = new (std::nothrow) Node{v, nullptr};",
      "        if (!node) return Status::INTERNAL;",
      "        if (tail_) tail_->next = node; else head_ = node;",
      "        tail_ = node;  ++size_;",
      "        return Status::OK;",
      "    }",
      "    // 出队：取走队首，O(1)",
      "    Status dequeue(T* out) {",
      "        if (empty()) return Status::WAITLIST_EMPTY;",
      "        Node* p = head_;",
      "        if (out) *out = p->data;",
      "        head_ = p->next;",
      "        if (!head_) tail_ = nullptr;",
      "        delete p;  --size_;",
      "        return Status::OK;",
      "    }",
      "    // 按位删除：候补撮合时跳过队首、取走第 index 个，O(k)",
      "    Status remove_at(int index, T* out) {",
      "        if (index < 0 || index >= size_) return Status::INVALID_ARG;",
      "        Node* prev = nullptr;  Node* cur = head_;",
      "        for (int i = 0; i < index; ++i) { prev = cur; cur = cur->next; }",
      "        if (out) *out = cur->data;",
      "        if (prev) prev->next = cur->next; else head_ = cur->next;",
      "        if (cur == tail_) tail_ = prev;",
      "        delete cur;  --size_;",
      "        return Status::OK;",
      "    }",
    ]),
    body("（3）哈希索引 HashIndex：拉链法插入与查找。"),
    ...codeBlock([
      "template <class K, class V, class H = DefaultHash<K>>",
      "class HashIndex {",
      "public:",
      "    // 插入/更新：拉链法处理冲突，装填因子 > 3/4 时扩容重散列",
      "    Status put(const K& key, const V& value) {",
      "        std::size_t idx = H{}(key) & static_cast<std::size_t>(bucket_count_ - 1);",
      "        for (Entry* p = buckets_[idx]; p; p = p->next)",
      "            if (p->key == key) { p->value = value; return Status::OK; }",
      "        buckets_[idx] = new Entry{key, value, buckets_[idx]};",
      "        ++count_;",
      "        if (count_ > bucket_count_ * 3 / 4) rehash(bucket_count_ * 2);",
      "        return Status::OK;",
      "    }",
      "    // 查找：平均 O(1)",
      "    V* get(const K& key) {",
      "        std::size_t idx = H{}(key) & static_cast<std::size_t>(bucket_count_ - 1);",
      "        for (Entry* p = buckets_[idx]; p; p = p->next)",
      "            if (p->key == key) return &p->value;",
      "        return nullptr;",
      "    }",
    ]),
    h2("2. 服务层核心用例"),
    body("（1）订票用例 book：\u201c校验段 → 变更段\u201d两段式，校验段集中全部可能失败的条件，变更段只做必然成功的内存修改。"),
    ...codeBlock([
      "Result<BookingOut> AirlineService::book(const BookCmd& cmd) {",
      "    std::lock_guard<std::mutex> lock(mu_);",
      "    /* ── 第一段：全部校验（只读，可失败） ────────────── */",
      "    Status st = parse_name_idcard(cmd.name, cmd.id_card);",
      "    if (st != Status::OK) return Result<BookingOut>::failure(st);",
      "    st = parse_cabin_qty(cmd.cabin, cmd.qty);",
      "    if (st != Status::OK) return Result<BookingOut>::failure(st);",
      "    Route* route = require_route(cmd.flight_no, &st);",
      "    if (!route) return Result<BookingOut>::failure(st);",
      "    Date d;",
      "    if (cmd.date.empty()) d = route->next_date(today_);",
      "    else if (!date_from_string(cmd.date, &d))",
      "        return Result<BookingOut>::failure(Status::INVALID_ARG);",
      "    FlightInstance* inst = repo_.get_or_create_instance(route->flight_no, d);",
      "    if (!inst) return Result<BookingOut>::failure(Status::INTERNAL);",
      "    if (inst->phase == FLIGHT_LOCKED)",
      "        return Result<BookingOut>::failure(Status::FLIGHT_LOCKED);",
      "    // 一人一航班一单",
      "    if (inst->find_order_by_idcard(cmd.id_card.c_str()) != nullptr)",
      "        return Result<BookingOut>::failure(Status::DUPLICATE_ORDER);",
      "    // 可售余量（含超卖额度）不足 → NO_SEAT，附上下文供前端转候补/推荐",
      "    if (avail_sellable(*route, *inst, cmd.cabin) < cmd.qty) {",
      "        BookingOut out;",
      "        out.remaining = avail_sellable(*route, *inst, cmd.cabin);",
      "        out.waitlist_size = inst->wait_lists[cmd.cabin].size();",
      "        return Result<BookingOut>::failure_with(Status::NO_SEAT, std::move(out));",
      "    }",
      "    // 分配座位（全有或全无：assigned==0 表示整单转超卖待定）",
      "    char seats[kMaxSeatsPerOrder][kSeatCodeLen];  int assigned = 0;",
      "    st = seat_alloc(layout, *inst, cmd.cabin, cmd.qty, cmd.seat.c_str(),",
      "                    seats, &assigned);",
      "    if (st != Status::OK) return Result<BookingOut>::failure(st);",
      "    /* ── 第二段：变更（不可能失败） ──────────────────── */",
      "    Order o;",
      "    long seq = repo_.next_order_seq();",
      "    repo_.make_order_id(seq, o.order_id, kOrderIdLen);",
      "    o.cabin = cmd.cabin;  o.qty = cmd.qty;",
      "    o.seat_count = assigned;  o.seat_pending = (assigned == 0);",
      "    o.price_at_booking = route->cabins[cmd.cabin].price;",
      "    o.book_seq = seq;  o.status = ORDER_ACTIVE;",
      "    for (int k = 0; k < assigned; ++k) {",
      "        int row = 0; char letter = 0;",
      "        seat_code_parse(seats[k], &row, &letter);",
      "        inst->set_occupied(cmd.cabin, row, letter, true);",
      "    }",
      "    inst->orders.push_back(o);  inst->sold[cmd.cabin] += cmd.qty;",
      "    /* 响应装配与原子落盘（略），见完整源程序 */",
      "    return Result<BookingOut>::success(out);",
      "}",
    ]),
    body("（2）退票后的候补撮合：同舱位队列按\u201c首个能满足者优先\u201d循环取人建单。"),
    ...codeBlock([
      "// 撮合前清理失效登记：已持有效订单者、同身份证重复登记",
      "PurgeStale(inst, queue);",
      "int remaining = n;                 // 本次释放的票额",
      "while (remaining > 0) {",
      "    int widx = -1;  WaitEntry e;",
      "    if (!waitlist_find(queue, remaining, &widx, &e)) break;",
      "    queue.remove_at(widx, &e);    // 取走首个满足者",
      "    char wseats[kMaxSeatsPerOrder][kSeatCodeLen];",
      "    int wassigned = 0;",
      "    seat_alloc(layout, *inst, e.cabin, e.qty, \"\", wseats, &wassigned);",
      "    Order w;",
      "    long seq = repo_.next_order_seq();",
      "    repo_.make_order_id(seq, w.order_id, kOrderIdLen);",
      "    w.cabin = e.cabin;  w.qty = e.qty;",
      "    w.seat_count = wassigned;  w.seat_pending = (wassigned == 0);",
      "    w.price_at_booking = route->cabins[e.cabin].price;",
      "    w.book_seq = seq;  w.status = ORDER_ACTIVE;",
      "    for (int k = 0; k < wassigned; ++k) { /* 置占用位图并记座位号 */ }",
      "    inst->orders.push_back(w);",
      "    inst->sold[e.cabin] += e.qty;",
      "    remaining -= e.qty;",
      "    // 追加到撮合名单 out.promoted（姓名、证件、张数、座位号）",
      "}",
    ]),
    h2("3. 业务策略函数"),
    body("（1）座位分配 seat_alloc：支持指定座位校验与环形顺序扫描；可用座位不足时整单待定。"),
    ...codeBlock([
      "Status seat_alloc(const SeatLayout& layout, const FlightInstance& inst,",
      "                  int cabin, int qty, const char* preferred,",
      "                  char out[][kSeatCodeLen], int* assigned) {",
      "    if (assigned) *assigned = 0;",
      "    if (cabin < 0 || cabin >= CABIN_COUNT) return Status::INVALID_ARG;",
      "    if (qty <= 0 || qty > kMaxSeatsPerOrder) return Status::INVALID_ARG;",
      "    const CabinLayout& cl = layout.cabin[cabin];",
      "    int start_row = cl.row_start, start_col = 0;   // 默认起点",
      "    if (preferred && preferred[0] != '\\0') {       // 指定座位",
      "        int row = 0;  char letter = 0;",
      "        if (!seat_code_parse(preferred, &row, &letter)) return Status::INVALID_ARG;",
      "        if (seat_cabin_of(layout, row, letter) != cabin) return Status::CABIN_MISMATCH;",
      "        if (!inst.is_free(cabin, row, letter)) return Status::SEAT_TAKEN;",
      "        start_row = row;",
      "        start_col = static_cast<int>(std::strchr(cl.letters, letter) - cl.letters);",
      "    }",
      "    // 全有或全无：可用座位不足 qty 时整单待定，避免半张订单有座",
      "    if (count_free(layout, inst, cabin) < qty) return Status::OK;",
      "    const int rows = cl.row_end - cl.row_start + 1;",
      "    const int total = rows * cl.seats_per_row;",
      "    const int start_idx = (start_row - cl.row_start) * cl.seats_per_row + start_col;",
      "    int n = 0;",
      "    for (int k = 0; k < total && n < qty; ++k) {",
      "        int idx = (start_idx + k) % total;        // 环形扫描",
      "        int row = cl.row_start + idx / cl.seats_per_row;",
      "        char letter = cl.letters[idx % cl.seats_per_row];",
      "        if (!inst.is_free(cabin, row, letter)) continue;",
      "        seat_code_make(row, letter, out[n]);",
      "        ++n;",
      "    }",
      "    if (assigned) *assigned = n;",
      "    return Status::OK;",
      "}",
    ]),
    body("（2）候补撮合查找 waitlist_find：返回队列中首个\u201c所需票量 ≤ 释放票额\u201d的登记位置。"),
    ...codeBlock([
      "bool waitlist_find(const LinkQueue<WaitEntry>& queue, int released_qty,",
      "                   int* index, WaitEntry* out) {",
      "    if (released_qty <= 0) return false;",
      "    bool found = false;",
      "    int i = 0;",
      "    queue.for_each([&](const WaitEntry& e) {",
      "        if (!found && e.qty <= released_qty) {   // 首个能满足者",
      "            found = true;",
      "            if (index) *index = i;",
      "            if (out) *out = e;",
      "        }",
      "        ++i;",
      "    });",
      "    return found;",
      "}",
    ]),
    body("（3）登机调整计划 plan_checkin：先商务升头等、再经济升商务，其余无座订单按最后订票优先强制退票。"),
    ...codeBlock([
      "Status plan_checkin(const Route& route, const FlightInstance& inst,",
      "                    CheckinPlan* out) {",
      "    // 1. 统计各舱登机人数；取各舱物理座位数",
      "    for (int i = 0; i < n; ++i)",
      "        if (inst.orders[i].holds_tickets())",
      "            out->boarded[inst.orders[i].cabin] += inst.orders[i].qty;",
      "    for (int c = 0; c < CABIN_COUNT; ++c)",
      "        out->physical[c] = layout.seats_of(c);",
      "    // 2. 收集无座订单，按订票序号倒序（最后订票者最前）",
      "    for (int i = 0; i < n; ++i)",
      "        if (inst.orders[i].seat_pending)",
      "            cands[inst.orders[i].cabin].push_back({inst.orders[i].book_seq, i});",
      "    for (int c = 0; c < CABIN_COUNT; ++c)",
      "        sort_desc(cands[c].data(), cands[c].size());   // 插入排序",
      "    // 3. 先清上方舱位：商务舱超卖 → 头等舱",
      "    int biz_excess = out->boarded[CABIN_BUSINESS] - out->physical[CABIN_BUSINESS];",
      "    if (biz_excess > 0) {",
      "        int room = out->physical[CABIN_FIRST] - out->boarded[CABIN_FIRST];",
      "        upgrade_from(CABIN_BUSINESS, CABIN_FIRST, Min(biz_excess, room));",
      "    }",
      "    // 4. 再接下方：经济舱超卖 → 商务舱",
      "    int eco_excess = out->boarded[CABIN_ECONOMY] - out->physical[CABIN_ECONOMY];",
      "    if (eco_excess > 0) {",
      "        int room = out->physical[CABIN_BUSINESS] - out->boarded[CABIN_BUSINESS];",
      "        upgrade_from(CABIN_ECONOMY, CABIN_BUSINESS, Min(eco_excess, room));",
      "    }",
      "    // 5. 仍无座订单 → 强制退票名单（已按最后订票优先）",
      "    for (int c = 0; c < CABIN_COUNT; ++c)",
      "        for (int k = 0; k < cands[c].size(); ++k) {",
      "            int idx = cands[c].at(k).index;",
      "            if (!upgraded.at(idx)) out->forfeits.push_back(idx);",
      "        }",
      "    return Status::OK;",
      "}",
    ]),
    body("注：以上节选为排版删减了少量变量声明与输出装配代码，逻辑与仓库中源程序一致。"),
  ];
}

// ─────────────────────────── 六、实验截图 ───────────────────────────
function sec6() {
  const shot = (name) => path.join(SHOTS, name);
  return [
    h1("六、实验截图"),
    h2("1. 测试用例"),
    body("测试分三层：核心层单元测试（顺序表、链队列、哈希索引、日期运算、座位分配、候补撮合、登机调整计划及用例链路，共 1432 项断言全部通过）；接口端到端测试（逐条驱动全部接口验证正常流与错误流）；浏览器界面验收。下表为代表性测试用例及实际结果。"),
    caption("表 6-1　代表性测试用例与结果", true),
    table3(
      ["编号", "模块", "输入 / 前置操作", "预期结果", "实际结果"],
      [
        ["T01", "查询航线", "起点 = 广州", "返回广州出发的全部航线及分舱余票", "返回 CZ3101、CZ3401、CZ3501，一致"],
        ["T02", "订票", "CZ3101 经济舱 2 张，自动分配", "出票并返回连续座位号", "订单 O000001，座位 7A、7B"],
        ["T03", "订票", "指定座位 9C，订 1 张", "出票座位 9C", "一致"],
        ["T04", "订票", "同一身份证重复订票", "拒绝：DUPLICATE_ORDER", "一致"],
        ["T05", "订票", "经济舱订满（定额+超卖上限）后再订", "拒绝：NO_SEAT，附剩余可售 0 与候补人数", "一致"],
        ["T06", "候补登记", "NO_SEAT 后登记候补", "入队并返回排队位次", "孙八第 1 位"],
        ["T07", "候补登记", "尚有余票时登记候补 / 已持订单者登记", "拒绝：NOT_ELIGIBLE / DUPLICATE_ORDER", "一致"],
        ["T08", "退票撮合", "退 5 张；队首孙八要 1 张、其次甲要 2 张、乙要 5 张", "孙八、甲依次获票（座位 7D / 7E、7F），乙被跳过", "一致（见图 6-6）"],
        ["T09", "部分退票", "6 张订单退 1 张", "订单保留 5 张，状态为部分退票", "一致"],
        ["T10", "修改航线", "舱位已售 6 张，定额改 5", "拒绝：QUOTA_BELOW_SOLD", "一致"],
        ["T11", "修改航线", "有已售票时更换机型", "拒绝：NOT_ELIGIBLE", "一致"],
        ["T12", "登机调整", "商务舱超卖 2 张、经济舱超卖 6 张后执行登机", "商务 2 张升头等（1A、1C）；经济 6 张按最后订票先退强制退票", "一致（见图 6-8）"],
        ["T13", "登机锁定", "登机后再订票 / 退票", "拒绝：FLIGHT_LOCKED（HTTP 423）", "一致"],
        ["T14", "航线推荐", "订票失败后请求同目的地推荐", "列出未来三天内有票的其他航线", "去北京返回 MU5101、MU5203"],
        ["T15", "持久化", "重启程序", "从 state.json 恢复全部航线、订单、候补与序号", "重启后记录完整恢复"],
        ["T16", "核心结构", "顺序表 / 链队列 / 哈希索引等 1432 项断言", "全部通过", "1432 项 0 失败"],
      ],
      [6, 11, 27, 29, 27],
    ),
    h2("2. 程序截图"),
    body("以下截图为程序实际运行界面（浏览器访问本地服务），页头显示设计者的班级、学号与姓名。"),
    imgPara(shot("01_search.png"), 540),
    caption("图 6-1　查询航线界面：航线卡片展示航班号、机型、飞行日、最近班次与分舱余票"),
    imgPara(shot("02_booking_dialog.png"), 560),
    caption("图 6-2　订票对话框与图形化座位图：支持点选座位（绿色可选、灰色已售）"),
    imgPara(shot("03_book_success.png"), 560),
    caption("图 6-3　订票成功：返回订单号与座位号"),
    imgPara(shot("04_no_seat.png"), 560),
    caption("图 6-4　余票不足：给出剩余可售量与候补登记入口"),
    imgPara(shot("05_waitlist_ok.png"), 560),
    caption("图 6-5　候补登记成功：显示排队位次与撮合说明"),
    imgPara(shot("06_refund_match.png"), 560),
    caption("图 6-6　退票后候补撮合结果：孙八（1 张）与候补甲（2 张）获票，候补乙（5 张）因票额不足被跳过"),
    imgPara(shot("07_records.png"), 560),
    caption("图 6-7　管理员查看订票记录：可按航班、日期、身份证过滤，状态列标注部分退票、已升舱等"),
    imgPara(shot("08_checkin_report.png"), 560),
    caption("图 6-8　模拟登机调整报告：各舱登机对照、升舱名单（含新座位号）与强制退票名单"),
    h2("3. 实验结果分析"),
    body("（1）功能正确性。由表 6-1 与图 6-1 至图 6-8，题目六项基本要求与三项扩展要求全部验证通过：查询航线输出完整字段；订票返回订单号与座位号并支持指定座位；余票不足时转入候补或推荐；退票后按\u201c首个能满足者优先\u201d撮合，票额不足的候补者被正确跳过；管理员建改航线的合法性校验与记录查询正常；登机调整按\u201c经济→商务→头等\u201d升舱并按\u201c最后订票先退\u201d强制退票，报告输出清晰。"),
    body("（2）边界与异常处理。系统对重复订票、指定座位被占用、余票不足、定额低于已售、有票换机型、登机后继续操作等情况均给出明确错误码与中文提示；候补登记设有\u201c有余票拒绝、已持订单拒绝、同队列重复拒绝\u201d三条守卫，撮合前自动清理失效登记，保证同一身份证不会出现两张有效订单。"),
    body("（3）性能与复杂度印证。在 18 条航线、约 40 条订单的演示规模下各操作响应即时；订票、退票、登机调整的最坏路径（座位扫描 O(S)、候补扫描 O(k)、登机计划 O(n + ΣS)）与理论分析一致。核心层 1432 项断言全部通过，且该测试仅链接不含第三方依赖的核心库，说明数据结构与算法实现自包含、可独立验证。"),
    body("（4）健壮性。程序对状态采用\u201c写临时文件后 rename\u201d的原子落盘方式，重启后可完整恢复航线、订单、候补与序号；座位占用位图由订单重建，保证显示与实际出票一致。界面验收中发现并修复了接口失败响应未携带上下文的问题（NO_SEAT 须返回剩余可售量与候补人数供前端展示），修复后界面与接口行为一致。"),
  ];
}

// ─────────────────────────── 七、小结 ───────────────────────────
function sec7() {
  return [
    h1("七、小结"),
    body("本课程设计完成了航空客运订票系统的设计与实现，覆盖题目全部基本要求与三项扩展要求。系统以 C++17 分层实现，顺序表、链队列、哈希索引、座位位图与插入排序等数据结构均自行实现并用于具体业务：顺序表存放航线与订单，链队列实现每舱位一条候补队列，两级哈希索引把航班与班次的定位降到平均 O(1)，位图直接寻址管理座位占用。核心算法库不依赖第三方库，通过 1432 项断言测试验证。"),
    body("设计过程中有三点体会较深：第一，题目留白处需要显式定义规则并保持全程一致，如库存按\u201c航班 × 日期\u201d建模、余票与可售余量分离、超卖按舱位独立设限、候补撮合\u201c首个能满足者优先\u201d，这些规则既是实现前提，也是可验证的约束；第二，用例统一采用\u201c校验段 → 变更段\u201d两段式，把全部可能失败的操作放在只读校验阶段，变更阶段只做必然成功的修改，从而在不引入回滚机制的情况下保证了操作原子性；第三，自动化测试与真实界面验收互相补充，本次调试中界面验收就发现了接口失败响应丢失上下文的隐患，并已修复。"),
    body("系统仍有可改进之处：当前以一把全局互斥锁保证并发安全，后续可按航班实例分段加锁；状态持久化为全量写入，数据规模扩大后可改为操作日志加周期快照；此外还可扩展多等级票价、改签、更多机型布局等功能，使系统更贴近真实业务。"),
  ];
}

// ─────────────────────────── 组装文档 ───────────────────────────
const pgSize = { width: 11906, height: 16838 };
const coverMargin = { top: 1701, bottom: 1418, left: 1701, right: 1134 };
const bodyMargin = { top: 1701, bottom: 1418, left: 1701, right: 1134, header: 850, footer: 850 };

function bodyHeader() {
  return new Header({ children: [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BLACK } },
      children: [new TextRun({ text: "《数据结构》课程设计报告", size: 18, color: "333333", font: F_SONG })],
    }),
  ] });
}
function pageFooter() {
  return new Footer({ children: [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: "- ", size: 21, font: F_SONG }),
        new TextRun({ children: [PageNumber.CURRENT], size: 21, font: { ascii: "Times New Roman" } }),
        new TextRun({ text: " -", size: 21, font: F_SONG }),
      ],
    }),
  ] });
}

const doc = new Document({
  creator: STU.name,
  title: "航空客运订票系统 - 数据结构课程设计报告",
  styles: {
    default: {
      document: {
        run: { font: F_SONG, size: 24, color: BLACK },
        paragraph: { spacing: { line: 360 } },
      },
      heading1: {
        run: { font: F_HEI, size: 32, bold: true, color: BLACK },
        paragraph: { spacing: { before: 360, after: 200, line: 360 }, outlineLevel: 0 },
      },
      heading2: {
        run: { font: F_HEI, size: 30, bold: true, color: BLACK },
        paragraph: { spacing: { before: 260, after: 140, line: 360 }, outlineLevel: 1 },
      },
    },
  },
  sections: [
    { // 第 1 节：封面（模板样式，无页眉页脚）
      properties: { page: { size: pgSize, margin: coverMargin } },
      children: buildCover(),
    },
    { // 第 2 节：目录
      properties: { type: SectionType.NEXT_PAGE, page: { size: pgSize, margin: bodyMargin } },
      children: buildToc(),
    },
    { // 第 3 节：正文（阿拉伯页码从 1 起）
      properties: {
        type: SectionType.NEXT_PAGE,
        page: { size: pgSize, margin: bodyMargin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
      },
      headers: { default: bodyHeader() },
      footers: { default: pageFooter() },
      children: [...sec1(), ...sec2(), ...sec3(), ...sec4(), ...sec5(), ...sec6(), ...sec7()],
    },
  ],
});

const SUFFIX = MAC ? "_预览版" : `_${STU.student_id}`;
const OUT = path.join(__dirname, "..", `课程设计报告_航空客运订票系统${SUFFIX}.docx`);
Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync(OUT, buf);
  console.log("生成完成: " + OUT);
});
