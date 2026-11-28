const $ = (id) => document.getElementById(id);
const clone = (value) => JSON.parse(JSON.stringify(value));
const VARIANT_KEY = "jianxu.open.resume.variants.v1";
const ACTIVE_VARIANT_KEY = "jianxu.open.resume.activeVariant.v1";

const DEFAULT_ACCENT = "#1f3d5c";

/* 21 套 = 原有 6 套 + V2 确认稿新增 15 套；顺序即宫格顺序 */
const TEMPLATE_OPTIONS = [
  ["modern", "现代双栏", "清晰稳重"],
  ["ats", "ATS 单栏", "投递友好"],
  ["research", "研究生型", "成果优先"],
  ["executive", "商务强调", "运营管理"],
  ["classic", "经典简约", "正式耐看"],
  ["compact", "高密度型", "内容较多"],
  ["timeline", "时序轴", "仅实习与项目有轴"],
  ["editorial", "杂志志", "刊头双栏 · 品牌"],
  ["cardintro", "卡片导语", "导语卡片 · 通用"],
  ["marginal", "编号尺", "章节标尺 · 咨询"],
  ["horizon", "横向切", "姓名带 · 管理层"],
  ["hairline", "细线框", "细框留白 · 金融"],
  ["academic", "学术衬线", "衬线题头 · 科研"],
  ["figures", "数字摘要", "业绩摘要条 · 销售"],
  ["colorblock", "撞色块", "撞色斜切 · 市场"],
  ["warm", "柔雾暖调", "米杏暖调 · 教育"],
  ["freshgrad", "应届生", "教育前置 · 校招"],
  ["developer", "技术栈", "技术标签 · 研发"],
  ["emblem", "圆形像章", "圆形像章 · 行政"],
  ["indexbar", "索引条", "目录索引 · 多段经历"],
  ["govstyle", "国企规范", "表格信息栏 · 国企"],
  ["ledger","履历账册","日期在左，单位在右"],
  ["folio","项目案例册","项目题头与案例说明"],
  ["marginnotes","页边栏目","栏目名在左，经历在右"],
  ["briefing","管理简报","结论栏与分段简报"],
  ["schoolbook","学业档案","学历与课程分区"],
  ["fieldnotes","田野手记","经历题头与叙述并排"],
  ["competency","能力矩阵","技能分列，能力分组"],
  ["bibliography","成果目录","成果编号与悬挂排版"],
  ["dispatch","业务交付单","职责清单与单位抬头"],
  ["profilecard","名片履历","横向个人名片与履历"],
];

const TEMPLATE_GROUPS = [
  { title: "信息编排", note: "按内容选结构", keys: ["ledger", "folio", "marginnotes", "briefing", "schoolbook", "fieldnotes", "competency", "bibliography", "dispatch", "profilecard"] },
  { title: "经典版式", note: "通用履历", keys: ["modern", "ats", "research", "executive", "classic", "compact"] },
  { title: "A / 结构创新", note: "换信息架构", keys: ["timeline", "editorial", "cardintro", "marginal", "horizon"] },
  { title: "B / 视觉语言", note: "换视觉气质", keys: ["hairline", "academic", "figures", "colorblock", "warm"] },
  { title: "C / 场景专用", note: "换信息优先级", keys: ["freshgrad", "developer", "emblem", "indexbar", "govstyle"] },
];

/* ATS 友好：纯文本单栏、无彩色块，机器筛选最稳 */
const ATS_FRIENDLY = new Set(["ats", "cardintro", "hairline", "academic", "freshgrad", "emblem", "govstyle"]);
/* 视觉优先：色块 / 斜切 / 双栏较多，投递前需提醒客户 */
const VISUAL_FIRST = new Set(["editorial", "colorblock", "warm", "horizon"]);

/* 按模板重排章节优先级（只影响顺序，不删内容） */
const TEMPLATE_SECTION_PRIORITY = {
  research: ["summary", "education", "research"],
  freshgrad: ["education", "projects", "campus", "experience"],
  academic: ["summary", "education", "research"],
  govstyle: ["education", "experience", "projects"],
  developer: ["projects", "experience", "skills"],
  cardintro: ["summary"],
  figures: ["summary"],
};

const FONT_OPTIONS = [
  ["song", "宋体正文 / 微软雅黑标题"],
  ["yahei", "微软雅黑正文 / 微软雅黑标题"],
  ["dengxian", "等线正文 / 微软雅黑标题"],
  ["heiti", "黑体正文 / 微软雅黑标题"],
  ["fangsong", "仿宋正文 / 黑体标题"],
  ["kaiti", "楷体正文 / 黑体标题"],
  ["notoSans", "思源黑体 / Noto Sans SC"],
  ["notoSerif", "思源宋体 / Noto Serif SC"],
];

/* 主题配色：同时驱动简历强调色与工作台 UI，一套色贯穿到底 */
const COLOR_PRESETS = [
  ["#1f3d5c", "商务藏青", "默认 · 最稳妥的通用商务色"],
  ["#184f72", "深海蓝", "原版主色 · 偏科技与制造"],
  ["#1f2937", "石墨黑", "极简正式 · 咨询 / 法务"],
  ["#315b4c", "松柏绿", "克制沉稳 · 国企 / 教育"],
  ["#334e9b", "沉稳靛", "专业可信 · 金融 / 外企"],
  ["#7a3e35", "陶土棕", "温润稳重 · 文旅 / 人力"],
  ["#2f6b6d", "青灰绿", "清爽理性 · 医疗 / 研究"],
  ["#5b477a", "深紫灰", "雅致内敛 · 设计 / 品牌"],
];

function mixWithWhite(hex, ratio) {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!match) return "#f1f4f7";
  const value = parseInt(match[1], 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255]
    .map((part) => Math.round(part * ratio + 255 * (1 - ratio)).toString(16).padStart(2, "0"));
  return `#${channels.join("")}`;
}

/* 把当前主题色写到根变量，工作台按钮 / 选中态 / 缩略图一起跟着变 */
function applyUiTheme(hex) {
  const color = /^#[0-9a-f]{6}$/i.test(String(hex || "")) ? hex : DEFAULT_ACCENT;
  const root = document.documentElement;
  root.style.setProperty("--brand", color);
  root.style.setProperty("--brand-soft", mixWithWhite(color, 0.09));
  root.style.setProperty("--brand-line", mixWithWhite(color, 0.24));
}

const SECTION_FONT_OPTIONS = [
  ["summary", "自我评价"], ["education", "教育经历"], ["experience", "实习经历"], ["campus", "校园经历"],
  ["research", "研究成果"], ["projects", "项目经历"], ["skills", "专业技能"], ["extras", "其他信息"],
];

const SECTION_META = {
  basics: { label: "基本信息", hint: "姓名、联系方式、求职方向", fixed: true },
  summary: { label: "自我评价", hint: "优势与岗位匹配" },
  experience: { label: "实习经历", hint: "公司、岗位和成果" },
  campus: { label: "校园与组织经历", hint: "职务、活动和贡献" },
  research: { label: "研究成果", hint: "论文、课题和报告" },
  projects: { label: "项目经历", hint: "项目、职责和产出" },
  education: { label: "教育经历", hint: "学校、专业和学历" },
  skills: { label: "专业技能", hint: "工具、能力和语言" },
  extras: { label: "其他信息", hint: "证书、荣誉和兴趣" },
};

const REPEATERS = {
  experience: {
    itemLabel: "实习经历",
    fields: [
      ["company", "公司 / 团队", "text"], ["role", "岗位 / 部门", "text"],
      ["startDate", "开始时间", "text"], ["endDate", "结束时间", "text"],
      ["location", "城市", "text"], ["highlights", "工作亮点（每行一条）", "textarea"],
    ],
    empty: { company: "", role: "", startDate: "", endDate: "", location: "", highlights: "" },
  },
  campus: {
    itemLabel: "校园经历",
    fields: [
      ["organization", "组织 / 学院", "text"], ["role", "职务", "text"],
      ["startDate", "开始时间", "text"], ["endDate", "结束时间", "text"],
      ["location", "城市", "text"], ["highlights", "工作亮点（每行一条）", "textarea"],
    ],
    empty: { organization: "", role: "", startDate: "", endDate: "", location: "", highlights: "" },
  },
  education: {
    itemLabel: "教育经历",
    fields: [
      ["school", "学校", "text"], ["degree", "专业 / 学历 / 学院", "text"],
      ["startDate", "开始时间", "text"], ["endDate", "结束时间", "text"],
      ["courses", "专业课程（选填，用顿号分隔）", "textarea"],
      ["details", "原有课程、成绩排名或其他说明（选填）", "textarea"],
      ["recommendedAdmission", "网申专用：是否保送（是 / 否 / 留空）", "text"],
      ["nationalScholarship", "网申专用：是否获国家奖学金（是 / 否 / 留空）", "text"],
      ["exchangeStudent", "网申专用：是否交换生（是 / 否 / 留空）", "text"],
      ["gpa", "网申专用：GPA（留空则不自动填写）", "text"],
      ["supervisor", "网申专用：导师（留空则不自动填写）", "text"],
    ],
    empty: { school: "", degree: "", startDate: "", endDate: "", courses: "", details: "" },
  },
  research: {
    itemLabel: "研究成果",
    fields: [
      ["title", "成果名称", "text"], ["type", "类型（论文 / 课题 / 报告）", "text"],
      ["date", "时间", "text"], ["status", "状态 / 角色", "text"],
      ["description", "成果说明", "textarea"],
    ],
    empty: { title: "", type: "论文", date: "", status: "", description: "" },
  },
  projects: {
    itemLabel: "项目经历",
    fields: [
      ["name", "项目名称", "text"], ["role", "角色", "text"], ["tech", "工具 / 方法", "text"],
      ["startDate", "开始时间", "text"], ["endDate", "结束时间", "text"],
      ["link", "链接", "text"], ["description", "项目简介", "textarea"], ["responsibilities", "个人职责", "textarea"], ["highlights", "项目亮点（每行一条）", "textarea"],
    ],
    empty: { name: "", role: "", tech: "", startDate:"", endDate:"", link: "", description: "", responsibilities:"", highlights: "" },
  },
};

let state = null;
let activeSection = "basics";
let activeRightTab = "design";
let zoom = 0.86;
let historyStack = [];
let saveTimer = null;
let toastTimer = null;
let exportInProgress = false;
let variants = [];
let activeVariantId = "main";
let activeStyleSection = "experience";
let workspaceRevision = 0;
let workspaceConflict = false;
let saveQueue = Promise.resolve(true);
let saveSequence = 0;
let hasUnsavedChanges = false;

function escapeHtml(value = "") {
  return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
}

function splitLines(value = "") {
  return String(value).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function splitTags(value = "") {
  return String(value).split(/[，,|/\n]+/).map((item) => item.trim()).filter(Boolean);
}

function period(item) {
  return [item.startDate, item.endDate].filter(Boolean).join(" - ");
}

function pushHistory() {
  if (!state) return;
  historyStack.push(clone(state));
  if (historyStack.length > 30) historyStack.shift();
  $("undoBtn").disabled = historyStack.length === 0;
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function setSaveStatus(mode, text) {
  const node = $("saveStatus");
  node.className = `save-status ${mode || ""}`;
  node.innerHTML = `<i></i>${escapeHtml(text)}`;
}

function ensureStateShape(incoming) {
  const next = clone(incoming || {});
  next.basics ||= {};
  next.skills ||= { core: "", tools: "", languages: "" };
  ["experience", "campus", "research", "projects", "education"].forEach((key) => { if (!Array.isArray(next[key])) next[key] = []; });
  next.extras ||= { certifications: "", achievements: "", interests: "" };
  next.service = {clientName:"",stage:"intake",jobDescription:"",notes:"",checks:{},...(next.service || {})};
  next.layout ||= {};
  next.layout.template ||= "modern";
  next.layout.accent ||= DEFAULT_ACCENT;
  next.layout.fontFamily ||= "song";
  if (next.layout.fontFamily === "serif") next.layout.fontFamily = "notoSerif";
  next.layout.fontSize = Number(next.layout.fontSize || 10.5);
  next.layout.lineHeight = Number(next.layout.lineHeight || 1.3);
  next.layout.margin = Number(next.layout.margin || 18);
  next.layout.nameSize = Number(next.layout.nameSize || 27);
  next.layout.sectionTitleSize = Number(next.layout.sectionTitleSize || 15);
  next.layout.entryTitleSize = Number(next.layout.entryTitleSize || 11.5);
  next.layout.roleSize = Number(next.layout.roleSize || 10.5);
  next.layout.dateSize = Number(next.layout.dateSize || 10.5);
  next.layout.contactSize = Number(next.layout.contactSize || 9.5);
  next.layout.sectionGap = Number(next.layout.sectionGap || 10);
  next.layout.entryGap = Number(next.layout.entryGap || 8);
  const sectionSizes = next.layout.sectionFontSizes && typeof next.layout.sectionFontSizes === "object" ? next.layout.sectionFontSizes : {};
  next.layout.sectionFontSizes = Object.fromEntries(SECTION_FONT_OPTIONS.map(([key]) => [key, Number(sectionSizes[key] || next.layout.fontSize)]));
  next.layout.sidebarWidth = Number(next.layout.sidebarWidth || 29);
  next.layout.photoScale = Math.max(60, Math.min(160, Number(next.layout.photoScale || 100)));
  next.layout.showPhoto = next.layout.showPhoto !== false;
  next.layout.onePage = next.layout.onePage !== false;
  const allowed = ["summary", "experience", "campus", "research", "projects", "education", "skills", "extras"];
  const order = Array.isArray(next.layout.sectionOrder) ? next.layout.sectionOrder.filter((x) => allowed.includes(x)) : [];
  next.layout.sectionOrder = [...order, ...allowed.filter((x) => !order.includes(x))];
  next.layout.hiddenSections = Array.isArray(next.layout.hiddenSections) ? next.layout.hiddenSections.filter((x) => allowed.includes(x)) : [];
  return next;
}

function loadVariants() {
  try { variants = JSON.parse(localStorage.getItem(VARIANT_KEY) || "[]"); } catch { variants = []; }
  if (!Array.isArray(variants)) variants = [];
  activeVariantId = localStorage.getItem(ACTIVE_VARIANT_KEY) || "main";
}

function persistVariants() {
  const existing = variants.find((item) => item.id === activeVariantId);
  if (existing) existing.data = clone(state);
  try {
    localStorage.setItem(VARIANT_KEY, JSON.stringify(variants));
    localStorage.setItem(ACTIVE_VARIANT_KEY, activeVariantId);
  } catch { /* Full-size photos may exceed browser cache; disk save remains authoritative. */ }
  renderVariantSelect();
}

function renderVariantSelect() {
  const select = $("variantSelect");
  select.innerHTML = variants.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === activeVariantId ? "selected" : ""}>${escapeHtml(item.name)}</option>`).join("");
  const active = variants.find((item) => item.id === activeVariantId) || variants[0];
  $("variantTriggerLabel").textContent = active?.name || "主简历";
  $("variantMenu").innerHTML = variants.map((item) => `<button type="button" class="variant-option ${item.id === activeVariantId ? "active" : ""}" data-variant-id="${escapeHtml(item.id)}" role="option" aria-selected="${item.id === activeVariantId}"><span><b>${escapeHtml(item.name)}</b><small>${item.id === "main" ? "完整资料母版" : "岗位定制版本"}</small></span><i>${item.id === activeVariantId ? "✓" : ""}</i></button>`).join("");
}

function countSection(section) {
  if (section === "summary") return `${splitLines(state.basics.summary).length} 条优势陈述`;
  if (["experience", "campus", "research", "projects", "education"].includes(section)) return `${state[section].length} 条内容`;
  if (section === "skills") return `${splitTags(state.skills.core).length + splitTags(state.skills.tools).length} 项能力`;
  const extraCount = splitLines(state.extras.certifications).length + splitLines(state.extras.achievements).length + splitLines(state.extras.interests).length;
  return extraCount ? `${extraCount} 条内容` : "尚未填写";
}

function renderSectionList() {
  const hidden = new Set(state.layout.hiddenSections);
  const order = ["basics", ...state.layout.sectionOrder];
  $("sectionList").innerHTML = order.map((key, index) => {
    const meta = SECTION_META[key];
    const hiddenClass = hidden.has(key) ? "is-hidden" : "";
    const fixed = key === "basics";
    const controls = fixed ? `<span class="section-actions"><button data-select-section="${key}">›</button></span>` : `
      <span class="section-actions">
        <button data-section-action="up" data-section="${key}" title="上移" ${index <= 1 ? "disabled" : ""}>↑</button>
        <button data-section-action="down" data-section="${key}" title="下移" ${index === order.length - 1 ? "disabled" : ""}>↓</button>
        <button data-section-action="toggle" data-section="${key}" title="显示或隐藏">${hidden.has(key) ? "○" : "●"}</button>
      </span>`;
    return `<div class="section-row ${activeSection === key ? "active" : ""} ${hiddenClass}" data-select-section="${key}" role="button" tabindex="0">
      <span class="drag" aria-hidden="true">${String(index+1).padStart(2,"0")}</span><span><b>${meta.label}</b><small>${key === "basics" ? meta.hint : countSection(key)}</small></span>${controls}
    </div>`;
  }).join("");
}

function field(label, path, value, type = "text", placeholder = "") {
  const control = type === "textarea"
    ? `<textarea data-path="${path}" placeholder="${escapeHtml(placeholder)}">${escapeHtml(value || "")}</textarea>`
    : `<input type="${type}" data-path="${path}" value="${escapeHtml(value || "")}" placeholder="${escapeHtml(placeholder)}" />`;
  return `<label class="field">${label}${control}</label>`;
}

function repeaterField(label, list, index, key, value, type) {
  const attrs = `data-list="${list}" data-index="${index}" data-field="${key}"`;
  const control = type === "textarea" ? `<textarea ${attrs}>${escapeHtml(value || "")}</textarea>` : `<input ${attrs} value="${escapeHtml(value || "")}" />`;
  return `<label class="field">${label}${control}</label>`;
}

function renderRepeaterEditor(section) {
  const config = REPEATERS[section];
  const items = state[section];
  const cards = items.map((item, index) => {
    const fields = config.fields.filter(([,label])=>!label.startsWith("网申专用")).map(([key, label, type]) => repeaterField(label, section, index, key, item[key], type)).join("");
    return `<div class="editor-card">
      <div class="editor-card-head"><b>${config.itemLabel} ${index + 1}</b><span class="item-buttons">
        <button data-item-action="up" data-list="${section}" data-index="${index}" title="上移">↑</button>
        <button data-item-action="down" data-list="${section}" data-index="${index}" title="下移">↓</button>
        <button class="danger" data-item-action="delete" data-list="${section}" data-index="${index}" title="删除">删除</button>
        <button data-duplicate-item="${section}" data-index="${index}" title="复制这段经历">复制</button>
      </span></div>${fields}</div>`;
  }).join("");
  return `<div class="entry-tools"><button type="button" class="mini-button" data-sort-items="${section}">按时间从近到远排序</button><small>支持复制条目，误操作可撤销</small></div>${cards}<button class="add-item" data-add-item="${section}">＋ 添加${config.itemLabel}</button>`;
}

function renderEditor() {
  const pane = $("editorPane");
  const meta = SECTION_META[activeSection];
  let body = "";
  if (activeSection === "basics") {
    const photo = state.basics.photo ? `<img src="${escapeHtml(state.basics.photo)}" alt="当前照片" />` : `<span class="photo-empty">照片</span>`;
    body = `<div class="photo-editor">${photo}<div class="photo-actions"><label>更换照片<input type="file" id="photoInput" accept="image/jpeg,image/png,image/webp" /></label><button id="removePhotoBtn">移除照片</button></div></div>
      ${field("姓名", "basics.fullName", state.basics.fullName)}${field("求职方向", "basics.targetRole", state.basics.targetRole)}
      <div class="field-grid">${field("电话", "basics.phone", state.basics.phone)}${field("邮箱", "basics.email", state.basics.email)}</div>
      <div class="field-grid">${field("现居城市", "basics.location", state.basics.location)}${field("户籍", "basics.household", state.basics.household)}</div>
      <div class="field-grid">${field("性别", "basics.gender", state.basics.gender)}${field("年龄", "basics.age", state.basics.age)}</div>
      <div class="field-grid">${field("籍贯", "basics.nativePlace", state.basics.nativePlace)}${field("政治面貌", "basics.politicalStatus", state.basics.politicalStatus)}</div>
      <div class="inline-note">只填写你希望展示的信息；留空的基本信息不会出现在简历中。</div>`;
  } else if (activeSection === "summary") {
    body = `${field("自我评价（每行一条）", "basics.summary", state.basics.summary, "textarea", "用动作、能力和证据描述自己")}
      <div class="inline-note">建议保留 2-3 条。相比“性格开朗、认真负责”，具体能力与使用场景更有说服力。</div>`;
  } else if (REPEATERS[activeSection]) {
    body = renderRepeaterEditor(activeSection);
  } else if (activeSection === "skills") {
    body = `${field("核心能力（逗号分隔）", "skills.core", state.skills.core, "textarea")}${field("工具与软件", "skills.tools", state.skills.tools, "textarea")}${field("语言与证书", "skills.languages", state.skills.languages, "textarea")}`;
  } else if (activeSection === "extras") {
    body = `${field("证书", "extras.certifications", state.extras.certifications, "textarea")}${field("荣誉 / 奖项", "extras.achievements", state.extras.achievements, "textarea")}${field("兴趣 / 其他", "extras.interests", state.extras.interests, "textarea")}`;
  }
  pane.innerHTML = `<div class="editor-header"><div><h3>${meta.label}</h3><p>${meta.hint}</p></div><button data-hide-current>${state.layout.hiddenSections.includes(activeSection) ? "显示模块" : activeSection === "basics" ? "" : "隐藏模块"}</button></div>${body}`;
  bindEditorSpecialEvents();
}

function bindEditorSpecialEvents() {
  const photoInput = $("photoInput");
  if (photoInput) photoInput.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return showToast("照片请控制在 5MB 以内");
    pushHistory();
    const reader = new FileReader();
    reader.onload = () => { state.basics.photo = reader.result; commitChange(true); };
    reader.readAsDataURL(file);
  });
  const removePhoto = $("removePhotoBtn");
  if (removePhoto) removePhoto.addEventListener("click", () => { pushHistory(); state.basics.photo = ""; commitChange(true); });
}

function summarySection() {
  const lines = splitLines(state.basics.summary);
  if (!lines.length) return "";
  return `<section class="resume-section" data-resume-section="summary"><h2 class="section-title">自我评价</h2><ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul></section>`;
}

function listSection(section, title, items, kind) {
  items = items.filter(item=>ResumeQuality.hasContent(item,section));
  if (!items.length) return "";
  const entries = items.map((item) => {
    const name = kind === "campus" ? item.organization : item.company;
    return `<div class="entry"><div class="entry-head"><div class="entry-primary"><b>${escapeHtml(name || "未填写名称")}</b>${item.role ? `<strong class="entry-role">${escapeHtml(item.role)}</strong>` : ""}</div>
      <div class="entry-side"><time>${escapeHtml(period(item))}</time>${item.location ? `<span class="entry-meta">${escapeHtml(item.location)}</span>` : ""}</div></div>
      ${splitLines(item.highlights).length ? `<ul>${splitLines(item.highlights).map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}</div>`;
  }).join("");
  return `<section class="resume-section" data-resume-section="${section}"><h2 class="section-title">${title}</h2>${entries}</section>`;
}

function educationCourses(item) {
  const courses = splitLines(item.courses).join('、');
  return courses ? `<p class="education-courses"><span class="course-label">专业课程：</span><span class="course-value">${escapeHtml(courses)}</span></p>` : '';
}
function educationSection() {
  if (!state.education.length) return "";
  const entries = ResumeQuality.contentItems(state,'education').map((item) => `<div class="entry"><div class="entry-head"><b>${escapeHtml(item.school)}</b><time>${escapeHtml(period(item))}</time></div><strong class="entry-role">${escapeHtml(item.degree)}</strong>${educationCourses(item)}${splitLines(item.details).length ? `<ul>${splitLines(item.details).map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}</div>`).join("");
  return `<section class="resume-section" data-resume-section="education"><h2 class="section-title">教育经历</h2>${entries}</section>`;
}

function researchSection() {
  if (!state.research.length) return "";
  const entries = ResumeQuality.contentItems(state,'research').map((item) => `<div class="entry research-entry"><div class="entry-head"><b>${escapeHtml(item.title)}</b><time>${escapeHtml(item.date)}</time></div><strong class="entry-role">${escapeHtml([item.type, item.status].filter(Boolean).join("｜"))}</strong>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}</div>`).join("");
  return `<section class="resume-section" data-resume-section="research"><h2 class="section-title">研究成果</h2>${entries}</section>`;
}

function projectsSection() {
  const items=ResumeQuality.contentItems(state,'projects');
  if (!items.length) return "";
  const entries = items.map((item) => `<div class="entry"><div class="entry-head"><div class="entry-primary"><b>${escapeHtml(item.name)}</b>${item.role||item.tech ? `<strong class="entry-role">${escapeHtml([item.tech,item.role].filter(Boolean).join('｜'))}</strong>`:''}</div><time>${escapeHtml(period(item))}</time></div>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}${item.responsibilities ? `<p><b>个人职责：</b>${escapeHtml(item.responsibilities)}</p>`:''}${item.link ? `<p class="project-link">${escapeHtml(item.link)}</p>`:''}${splitLines(item.highlights).length ? `<ul>${splitLines(item.highlights).map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}</div>`).join("");
  return `<section class="resume-section" data-resume-section="projects"><h2 class="section-title">项目经历</h2>${entries}</section>`;
}

function skillsSection() {
  const groups = [["核心能力", state.skills.core], ["工具与软件", state.skills.tools], ["语言与证书", state.skills.languages]].filter(([, value]) => splitTags(value).length);
  if (!groups.length) return "";
  return `<section class="resume-section" data-resume-section="skills"><h2 class="section-title">专业技能</h2>${groups.map(([label, value]) => `<p><b>${label}：</b>${splitTags(value).map(escapeHtml).join("、")}</p>`).join("")}</section>`;
}

function extrasSection() {
  const groups = [["证书", state.extras.certifications], ["荣誉与奖项", state.extras.achievements], ["兴趣及其他", state.extras.interests]].filter(([, value]) => splitLines(value).length);
  if (!groups.length) return "";
  return `<section class="resume-section" data-resume-section="extras"><h2 class="section-title">其他信息</h2>${groups.map(([label, value]) => `<p><b>${label}：</b>${splitLines(value).map(escapeHtml).join("；")}</p>`).join("")}</section>`;
}

function sectionHtml(key) {
  if (['education','experience','campus','research','projects'].includes(key) && !ResumeQuality.contentItems(state,key).length) return '';
  const map = {
    summary: summarySection,
    experience: () => listSection("experience", "实习经历", state.experience, "experience"),
    campus: () => listSection("campus", "校园与组织经历", state.campus, "campus"),
    research: researchSection,
    projects: projectsSection,
    education: educationSection,
    skills: skillsSection,
    extras: extrasSection,
  };
  return map[key]?.() || "";
}

function contactText() {
  const b = state.basics;
  return [["电话", b.phone], ["邮箱", b.email], ["现居城市", b.location], ["户籍", b.household], ["籍贯", b.nativePlace], ["性别", b.gender], ["年龄", b.age ? `${b.age}岁` : ""], ["政治面貌", b.politicalStatus]]
    .filter(([, value]) => String(value || "").trim()).map(([label, value]) => `${label}：${String(value).trim()}`);
}

function modernSidebar() {
  const photo = state.layout.showPhoto ? (state.basics.photo ? `<img class="resume-photo" src="${escapeHtml(state.basics.photo)}" alt="个人照片" />` : `<div class="resume-photo-placeholder">照片</div>`) : "";
  const contact = `<div class="side-block personal-details"><h3>个人信息</h3>${contactText().map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</div>`;
  const education = state.layout.hiddenSections.includes("education") ? "" : `<div class="side-block"><h3>教育经历</h3>${state.education.map((item) => `<div class="side-entry"><b>${escapeHtml(item.school)}</b><p>${escapeHtml(item.degree)}</p><small>${escapeHtml(period(item))}</small>${educationCourses(item)}</div>`).join("")}</div>`;
  const skills = state.layout.hiddenSections.includes("skills") ? "" : `<div class="side-block"><h3>专业技能</h3>${[["核心", state.skills.core], ["工具", state.skills.tools], ["语言", state.skills.languages]].filter(([, value]) => splitTags(value).length).map(([label, value]) => `<div class="skill-line"><b>${label}</b><p>${splitTags(value).map(escapeHtml).join(" / ")}</p></div>`).join("")}</div>`;
  const sidebar = document.createElement('aside');
  sidebar.innerHTML = `${photo}${contact}${education}${skills}`;
  sidebar.querySelectorAll('.side-entry').forEach(entry=>{if(!entry.textContent.trim())entry.remove();});
  sidebar.querySelectorAll('.side-block').forEach(block=>{if(block.children.length===1)block.remove();});
  return `<aside class="resume-side">${sidebar.innerHTML}</aside>`;
}

function renderPreview() {
  const page = $("resumePage");
  const stack = $("resumeStack");
  stack.querySelectorAll(".resume-page:not(#resumePage)").forEach((node) => node.remove());
  page.style.height = "1123px";
  page.style.minHeight = "1123px";
  page.classList.remove("expanded-preview");
  delete page.dataset.oversized;
  const layout = state.layout;
  const fontMap = {
    song: ['"SimSun","Songti SC",serif', '"Microsoft YaHei","SimHei",sans-serif'],
    yahei: ['"Microsoft YaHei","PingFang SC",sans-serif', '"Microsoft YaHei","PingFang SC",sans-serif'],
    dengxian: ['"DengXian","Microsoft YaHei",sans-serif', '"Microsoft YaHei","DengXian",sans-serif'],
    heiti: ['"SimHei","Microsoft YaHei",sans-serif', '"Microsoft YaHei","SimHei",sans-serif'],
    fangsong: ['"FangSong","STFangsong","SimSun",serif', '"SimHei","Microsoft YaHei",sans-serif'],
    kaiti: ['"KaiTi","STKaiti","SimSun",serif', '"SimHei","Microsoft YaHei",sans-serif'],
    notoSans: ['"Source Han Sans CN","Noto Sans SC","Microsoft YaHei",sans-serif', '"Source Han Sans CN","Noto Sans SC","Microsoft YaHei",sans-serif'],
    notoSerif: ['"Source Han Serif CN","Noto Serif SC","SimSun",serif', '"Source Han Serif CN","Noto Serif SC","SimHei",serif'],
  };
  const fontPair = fontMap[layout.fontFamily] || fontMap.song;
  page.style.setProperty("--accent", layout.accent);
  applyUiTheme(layout.accent);
  page.style.setProperty("--resume-font", fontPair[0]);
  page.style.setProperty("--resume-heading-font", fontPair[1]);
  const typeSample=document.querySelector(".font-primary .font-preview");
  if(typeSample){typeSample.style.fontFamily=fontPair[0];typeSample.textContent=`正文样字 · 教育经历 · Aa 0123（${Number((layout.fontSize*.75).toFixed(2))} pt）`;typeSample.style.fontSize=layout.fontSize+"px";typeSample.style.lineHeight=String(layout.lineHeight);}
  page.style.setProperty("--resume-size", `${layout.fontSize}px`);
  page.style.setProperty("--resume-line", layout.lineHeight);
  page.style.setProperty("--resume-margin", `${layout.margin}mm`);
  page.style.setProperty("--side-width", `${layout.sidebarWidth}%`);
  page.style.setProperty("--photo-scale", layout.photoScale / 100);
  page.style.setProperty("--name-size", `${layout.nameSize}px`);
  page.style.setProperty("--section-title-size", `${layout.sectionTitleSize}px`);
  page.style.setProperty("--entry-title-size", `${layout.entryTitleSize}px`);
  page.style.setProperty("--role-size", `${layout.roleSize}px`);
  page.style.setProperty("--date-size", `${layout.dateSize}px`);
  page.style.setProperty("--contact-size", `${layout.contactSize}px`);
  page.style.setProperty("--section-gap", `${layout.sectionGap}px`);
  page.style.setProperty("--entry-gap", `${layout.entryGap}px`);
  SECTION_FONT_OPTIONS.forEach(([key]) => page.style.setProperty(`--section-${key}-size`, `${layout.sectionFontSizes[key]}px`));
  page.className = `resume-page template-${layout.template}`;
  page.dataset.template = layout.template;
  for (const key of ["headingInk","bodyInk","metaInk"]) {
    const valid=/^#[a-f0-9]{6}$/i.test(layout[key] || "");
    page.classList.toggle("has-"+key,valid);
    page.style.setProperty("--"+key,valid ? layout[key] : "inherit");
  }
  const hidden = new Set(layout.hiddenSections);
  const order = layout.sectionOrder.filter((key) => !hidden.has(key));
  const targetRole = String(state.basics.targetRole || "").trim();
  const targetHtml = targetRole ? `<p class="target-role">${escapeHtml(targetRole)}</p>` : "";
  if (layout.template === "modern") {
    const mainOrder = order.filter((key) => !["education", "skills"].includes(key));
    page.innerHTML = `${modernSidebar()}<div class="resume-main"><header class="modern-header"><div><h1>${escapeHtml(state.basics.fullName)}</h1>${targetHtml}</div></header>${mainOrder.map(sectionHtml).join("")}</div>`;
  } else {
    const headerPhoto = layout.showPhoto ? (state.basics.photo ? `<img class="resume-photo single-photo" src="${escapeHtml(state.basics.photo)}" alt="个人照片" />` : `<div class="resume-photo-placeholder single-photo">照片</div>`) : "";
    const header = `<header class="single-header ${headerPhoto ? "has-photo" : ""}"><div class="single-identity"><h1>${escapeHtml(state.basics.fullName)}</h1>${targetHtml}</div><div class="single-contact">${contactText().map(line => `<span>${escapeHtml(line)}</span>`).join("")}</div>${headerPhoto}</header>`;
    const priority = TEMPLATE_SECTION_PRIORITY[layout.template] || [];
    const effectiveOrder = priority.length
      ? [...priority.filter((key) => order.includes(key)), ...order.filter((key) => !priority.includes(key))]
      : order;
    page.innerHTML = `${header}${effectiveOrder.filter((key, index, arr) => arr.indexOf(key) === index).map(sectionHtml).join("")}`;
  }
  applyZoom();
  requestAnimationFrame(paginatePreview);
}

function pageFits(page) {
  const rect = page.getBoundingClientRect();
  const scale = rect.height / page.offsetHeight || 1;
  const bottom = rect.bottom - parseFloat(getComputedStyle(page).paddingBottom) * scale;
  const contentBottom = Math.max(rect.top, ...[...page.children].map(node => node.getBoundingClientRect().bottom));
  return page.scrollHeight <= page.clientHeight + 1 && contentBottom <= bottom + 0.5;
}

function createContinuationPage(source, pageNumber) {
  const page = document.createElement("article");
  page.className = source.className;
  page.style.cssText = source.style.cssText;
  page.removeAttribute("id");
  page.setAttribute("aria-label", `简历实时预览 第 ${pageNumber} 页`);
  const header = document.createElement("div");
  header.className = "continuation-header";
  header.innerHTML = `<b>${escapeHtml(state.basics.fullName || "个人简历")}</b><span>续页 · ${pageNumber}</span>`;
  page.appendChild(header);
  $("resumeStack").appendChild(page);
  return page;
}

function sectionShell(section, continued = false) {
  const shell = document.createElement("section");
  shell.className = section.className;
  [...section.attributes].forEach((attr) => { if (!["class", "style"].includes(attr.name)) shell.setAttribute(attr.name, attr.value); });
  if (section.getAttribute("style")) shell.setAttribute("style", section.getAttribute("style"));
  const title = section.querySelector(":scope > .section-title");
  if (title) {
    const titleClone = title.cloneNode(true);
    if (continued) titleClone.textContent = `${titleClone.textContent}（续）`;
    shell.appendChild(titleClone);
  }
  return shell;
}

function splitSectionAcrossPages(section, current, source, pageNumber) {
  let shell = sectionShell(section);
  current.appendChild(shell);
  const pieces = [];
  [...section.children].filter((node) => !node.classList.contains("section-title")).forEach((node) => {
    if (node.tagName === "UL") [...node.children].forEach((item) => pieces.push({ kind: "li", node: item.cloneNode(true) }));
    else pieces.push({ kind: "node", node: node.cloneNode(true) });
  });

  const hasBody = () => [...shell.children].some((node) => !node.classList.contains("section-title") && (node.tagName !== "UL" || node.children.length));
  for (const piece of pieces) {
    let inserted;
    if (piece.kind === "li") {
      let list = shell.querySelector(":scope > ul:last-child");
      if (!list) { list = document.createElement("ul"); shell.appendChild(list); }
      inserted = piece.node;
      list.appendChild(inserted);
    } else {
      inserted = piece.node;
      shell.appendChild(inserted);
    }
    if (pageFits(current)) continue;
    inserted.remove();
    const emptyList = shell.querySelector(":scope > ul:empty");
    if (emptyList) emptyList.remove();
    if (!hasBody()) shell.remove();
    pageNumber += 1;
    current = createContinuationPage(source, pageNumber);
    shell = sectionShell(section, true);
    current.appendChild(shell);
    if (piece.kind === "li") {
      const list = document.createElement("ul"); list.appendChild(piece.node); shell.appendChild(list);
    } else shell.appendChild(piece.node);
  }
  return { current, pageNumber };
}

function paginateSingleColumn(page) {
  const sourceChildren = [...page.children].map((node) => node.cloneNode(true));
  page.innerHTML = "";
  let current = page;
  let pageNumber = 1;
  for (const child of sourceChildren) {
    current.appendChild(child);
    if (pageFits(current)) continue;
    child.remove();
    if (child.classList.contains("resume-section") && child.querySelectorAll(":scope > .entry").length > 1) {
      const result = splitSectionAcrossPages(child, current, page, pageNumber);
      current = result.current;
      pageNumber = result.pageNumber;
      continue;
    }
    pageNumber += 1;
    current = createContinuationPage(page, pageNumber);
    current.appendChild(child);
    if (pageFits(current) || !child.classList.contains("resume-section")) continue;
    child.remove();
    const result = splitSectionAcrossPages(child, current, page, pageNumber);
    current = result.current;
    pageNumber = result.pageNumber;
  }
  page.dataset.pageCount = String(pageNumber);
}

function paginatePreview() {
  const page = $("resumePage");
  if (state.layout.template === "modern") {
    const estimatedPages = Math.max(1, Math.ceil(page.scrollHeight / 1123));
    page.dataset.pageCount = String(estimatedPages);
    if (estimatedPages > 1) {
      page.classList.add("expanded-preview");
      page.style.height = "auto";
      page.style.minHeight = "1123px";
    }
  } else if (!pageFits(page)) {
    paginateSingleColumn(page);
  } else page.dataset.pageCount = "1";
  // A single entry can be taller than an A4 page. Never hide its tail or
  // claim a fixed-page preview passed when it has not.
  if(state.layout.template !== 'modern'){
    const oversized=[...$('resumeStack').querySelectorAll('.resume-page')].filter(p=>!pageFits(p));
    oversized.forEach(p=>{p.classList.add('expanded-preview');p.style.height='auto';p.style.minHeight='1123px';});
    if(oversized.length)page.dataset.oversized='true';
  }
  applyZoom();
  updatePageStatus();
  if(activeRightTab === "delivery") renderRightPanel();
}

function applyZoom() {
  const stack = $("resumeStack");
  stack.style.transform = "none";
  stack.style.zoom = String(zoom);
  stack.style.marginBottom = "0";
  $("zoomLabel").textContent = `${Math.round(zoom * 100)}%`;
}

function fitZoom() {
  const wrap = $("paperWrap");
  const widthScale = (wrap.clientWidth - 44) / 794;
  zoom = Math.max(0.25, Math.min(1, widthScale));
  applyZoom();
}

function updatePageStatus() {
  const page = $("resumePage");
  const status = $("pageStatus");
  const pages = Math.max(1, Number(page.dataset.pageCount || $("resumeStack").querySelectorAll(".resume-page").length));
  const overflow = pages > 1;
  if(page.dataset.oversized==='true'){
    status.classList.add('overflow');status.innerHTML='<span class="status-dot"></span><span>超长条目已完整展开 · 请拆分或精简后导出 PDF</span>';return;
  }
  status.classList.toggle("overflow", overflow);
  const emptyDrafts=['education','experience','campus','research','projects'].reduce((sum,key)=>sum+state[key].filter(item=>!ResumeQuality.hasContent(item,key)).length,0);
  status.innerHTML = `<span class="status-dot"></span><span>${overflow ? `${state.layout.template==='modern'?'预计 ':''}${pages} 页 · 可在导出检查中查看建议` : '1 页 · A4'}${emptyDrafts ? ` · ${emptyDrafts} 条空白草稿不参与排版` : ''}</span>`;
}

function layoutRange(label, key, min, max, step, suffix = "px") {
  const value = state.layout[key];
  return `<div class="setting-row"><label for="range-${key}">${label}</label><input id="range-${key}" aria-label="${label}" data-layout-range="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" /><div class="setting-value"><input aria-label="${label}数值" data-layout-number="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${value}" /><small>${suffix}</small></div></div>`;
}

function renderDesignPanel() {
  const layout = state.layout;
  const moduleSize = layout.sectionFontSizes[activeStyleSection] || layout.fontSize;
  const themeName = (COLOR_PRESETS.find(([color]) => color.toLowerCase() === String(layout.accent).toLowerCase()) || [])[1] || "自定义";
  const groupHtml = TEMPLATE_GROUPS.map((group) => {
    const cards = group.keys.map((key) => {
      const option = TEMPLATE_OPTIONS.find((item) => item[0] === key);
      if (!option) return "";
      const [, label, hint] = option;
      const badge = ATS_FRIENDLY.has(key) ? '<i class="ats-badge">ATS</i>' : "";
      const note = VISUAL_FIRST.has(key) ? " · 视觉优先" : "";
      return `<button class="template-card ${layout.template === key ? "active" : ""}" aria-pressed="${layout.template === key}" data-template="${key}" title="${escapeHtml(label + " · " + hint + note)}"><img class="template-snapshot" src="./static/thumbs/${key}.png" width="240" height="340" alt="" loading="lazy" /><b>${label}${badge}</b><small>${hint}${note}</small></button>`;
    }).join("");
    return `<div class="template-group"><div class="template-group-label"><b>${group.title}</b><span>${group.note} · ${group.keys.length} 套</span></div><div class="template-grid">${cards}</div></div>`;
  }).join("");
  return `<section class="settings-section"><div class="settings-title"><b>简历模板</b><button type="button" id="enlargeTemplate">放大当前样张</button></div><p class="sample-note">31 套版式 · 缩略图为虚构样稿首页</p>${groupHtml}</section>
    <section class="settings-section theme-panel"><div class="settings-title"><b>主题配色</b><span>简历 + 界面同步</span></div>
    <div class="theme-current"><i class="theme-swatch"></i><div class="theme-meta"><b>${themeName}</b><small>${escapeHtml(String(layout.accent).toUpperCase())} · 点击色卡即换</small></div><button class="theme-reset" data-theme-reset>恢复默认</button></div>
    <div class="palette-grid">${COLOR_PRESETS.map(([color, label, desc]) => `<button class="palette ${String(layout.accent).toLowerCase() === color ? "active" : ""}" data-accent="${color}" title="${desc}" aria-label="主题配色 ${label}"><i style="--swatch:${color}"></i><span>${label}</span></button>`).join("")}</div>
    <label class="theme-custom"><input type="color" id="customColorInput" value="${escapeHtml(layout.accent)}" /><span class="theme-custom-label">自定义颜色 <code id="themeCustomCode">${escapeHtml(String(layout.accent).toUpperCase())}</code></span></label>
    </section>
    <section class="settings-section"><div class="settings-title"><b>文字颜色</b><button type="button" class="theme-reset" data-ink-reset>恢复随模板</button></div>
      <div class="ink-tools">${[["headingInk","栏目标题","#184f72"],["bodyInk","正文","#222222"],["metaInk","日期与地点","#526473"]].map(([key,label,fallback])=>`<label>${label}<input type="color" data-ink="${key}" value="${/^#[a-f0-9]{6}$/i.test(layout[key]||"")?layout[key]:fallback}"></label>`).join("")}</div></section>

    <section class="settings-section"><h3>页面与密度</h3>
      ${layoutRange("页边距", "margin", 10, 32, 1, "mm")}
      ${layoutRange("模块间距", "sectionGap", 4, 22, 1)}
      ${layoutRange("条目间距", "entryGap", 3, 16, 1)}
      ${layout.template === "modern" ? layoutRange("左栏宽度", "sidebarWidth", 22, 38, 1, "%") : ""}
      ${layoutRange("照片大小", "photoScale", 60, 160, 5, "%")}
      <div class="switch-row"><span>显示照片</span><button class="switch ${layout.showPhoto ? "on" : ""}" data-layout-toggle="showPhoto" aria-label="显示照片"><i></i></button></div>
      <div class="switch-row"><span>一页提示</span><button class="switch ${layout.onePage ? "on" : ""}" data-layout-toggle="onePage" aria-label="一页提示"><i></i></button></div>
    </section>
    <section class="settings-section typography-section"><details><summary>按文字角色微调</summary>
      ${layoutRange("姓名", "nameSize", 20, 38, 0.5)}
      ${layoutRange("模块标题", "sectionTitleSize", 12, 22, 0.5)}
      ${layoutRange("经历标题", "entryTitleSize", 9, 16, 0.5)}
      ${layoutRange("岗位信息", "roleSize", 8.5, 15, 0.5)}
      ${layoutRange("日期与城市", "dateSize", 8, 14, 0.5)}
      ${layoutRange("联系方式", "contactSize", 8, 14, 0.5)}
      </details><div class="module-font-control"><label for="sectionFontTarget">只改一个栏目的正文</label><select id="sectionFontTarget">${SECTION_FONT_OPTIONS.map(([key, label]) => `<option value="${key}" ${activeStyleSection === key ? "selected" : ""}>${label}</option>`).join("")}</select>
      <label class="setting-row"><span>当前模块</span><input id="sectionFontRange" type="range" min="8.5" max="14" step="0.5" value="${moduleSize}" /><output>${moduleSize} px</output></label></div>
    </section>
    <section class="settings-section"><div class="layout-hint"><b>配色与投递提示</b><br>主题色只影响标题、线条与强调元素，正文保持深色，打印输出不受影响。标注「视觉优先」的版式含色块或斜切，投递 ATS 系统前建议改用带「ATS」角标的版式；带角标的模板在 Word 导出中也会保持黑白标题。</div></section>
    <section class="settings-section font-primary"><div class="settings-title"><b>整份简历</b><span>字体与正文</span></div><label for="fontFamilySelect">字体组合</label><select id="fontFamilySelect">${FONT_OPTIONS.map(([key, label]) => `<option value="${key}" ${layout.fontFamily === key ? "selected" : ""}>${label}</option>`).join("")}</select><div class="font-preview">教育经历 · Experience 0123</div>
      ${layoutRange("默认正文", "fontSize", 8.5, 13, 0.5)}
      ${layoutRange("正文行距", "lineHeight", 1, 1.7, 0.05, "倍")}
      <small>已单独调整为其他字号的栏目不随默认正文变化。</small></section>
    <section class="settings-section"><div class="layout-hint"><b>分页与阅读提示</b><br>单栏按经历拆分 A4 页面；单条经历超过一页时完整展开并提示精简。双栏长内容显示预计页数。字号单位为网页 px，12 px 约等于 Word 的 9 磅；不要仅为压成一页而把文字缩得过小。</div></section>`;
}

let propertyMode = "templates";
function showPropertyMode(mode) {
  propertyMode = mode;
  $("propertyModes").hidden = activeRightTab !== "design";
  for (const button of $("propertyModes").children) button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  if (activeRightTab !== "design") return;
  for (const section of $("rightContent").children) {
    const group = section.querySelector(".template-group") ? "templates"
      : section.querySelector(".theme-current,.ink-tools,#sectionFontTarget,#fontFamilySelect") ? "type" : "page";
    section.hidden = group !== mode;
  }
}
function renderRightPanel() {
  if (!["design", "delivery"].includes(activeRightTab)) activeRightTab = "design";
  const content = activeRightTab === "design" ? renderDesignPanel() : ResumeService.renderDelivery();
  $("rightContent").innerHTML = content;
  if(activeRightTab==="design"){
    const pane=$("rightContent"), primary=pane.querySelector(".font-primary");
    pane.prepend(primary,pane.querySelector(".typography-section"));
    primary.querySelector(".font-preview").style.fontFamily=$("resumePage").style.getPropertyValue("--resume-font");
  }
  showPropertyMode(propertyMode);
  document.querySelectorAll("[data-right-tab]").forEach((button) => button.classList.toggle("active", button.dataset.rightTab === activeRightTab));
  bindRightPanelEvents();
  if (activeRightTab === "delivery") ResumeService.bindDelivery();
}

function commitChange(full = false) {
  persistVariants();
  renderSectionList();
  if (full) renderEditor();
  renderPreview();
  scheduleSave();
}

function scheduleSave() {
  clearTimeout(saveTimer);
  persistVariants();
  hasUnsavedChanges = true;
  try { localStorage.setItem("jianxu.open.workspace.unsaved.v2", "1"); } catch {}
  setSaveStatus("saving", "正在保存");
  saveTimer = setTimeout(saveToServer, 650);
}

async function saveToServer() {
  clearTimeout(saveTimer);
  persistVariants();
  const captured = {activeVariantId, variants:clone(variants)};
  hasUnsavedChanges = true;
  try { localStorage.setItem("jianxu.open.workspace.unsaved.v2", "1"); } catch {}
  const sequence = ++saveSequence;
  const operation = async () => {
    if (workspaceConflict) { setSaveStatus("error", "档案冲突，请先备份"); return false; }
    try {
      const response = await webRequest("/api/workspace", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...captured, revision:workspaceRevision})});
      const payload = await response.json();
      if (!response.ok) { if (response.status === 409) workspaceConflict = true; throw new Error(payload.error || "保存失败"); }
      workspaceRevision = payload.revision;
      if (sequence === saveSequence && captured.activeVariantId === activeVariantId && JSON.stringify(captured.variants) === JSON.stringify(variants)) {
        hasUnsavedChanges = false;
        try { localStorage.removeItem("jianxu.open.workspace.unsaved.v2"); } catch {}
        setSaveStatus("", "已在此浏览器保存");
      }
      return true;
    } catch(error) { setSaveStatus("error", workspaceConflict ? "档案冲突，请先备份" : "保存失败，请检查"); $('saveStatus').title=error.message; showToast(error.message); return false; }
  };
  saveQueue = saveQueue.then(operation, operation);
  return saveQueue;
}

function setPath(path, value) {
  const keys = path.split(".");
  let target = state;
  keys.slice(0, -1).forEach((key) => { target = target[key]; });
  target[keys.at(-1)] = value;
}

function moveSection(section, direction) {
  const order = state.layout.sectionOrder;
  const index = order.indexOf(section);
  const next = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || next < 0 || next >= order.length) return;
  pushHistory();
  [order[index], order[next]] = [order[next], order[index]];
  commitChange();
}

function toggleSection(section) {
  if (section === "basics") return;
  pushHistory();
  const hidden = state.layout.hiddenSections;
  if (hidden.includes(section)) state.layout.hiddenSections = hidden.filter((item) => item !== section);
  else hidden.push(section);
  commitChange();
}

function moveItem(list, index, direction) {
  const items = state[list];
  const next = direction === "up" ? index - 1 : index + 1;
  if (next < 0 || next >= items.length) return;
  pushHistory();
  [items[index], items[next]] = [items[next], items[index]];
  commitChange(true);
}

function bindRightPanelEvents() {
  document.querySelectorAll("button[data-template]").forEach((button) => button.addEventListener("click", () => { pushHistory(); state.layout.template = button.dataset.template; commitChange(); renderRightPanel(); }));
  document.querySelectorAll("[data-layout-range]").forEach((input) => input.addEventListener("input", () => {
    if (input.dataset.layoutRange === "fontSize") {
      const previousSize = state.layout.fontSize;
      SECTION_FONT_OPTIONS.forEach(([key]) => {
        if (state.layout.sectionFontSizes[key] === previousSize) state.layout.sectionFontSizes[key] = Number(input.value);
      });
      if ($("sectionFontRange")) {
        $("sectionFontRange").value = state.layout.sectionFontSizes[activeStyleSection];
        $("sectionFontRange").nextElementSibling.textContent = `${state.layout.sectionFontSizes[activeStyleSection]} px`;
      }
    }
    state.layout[input.dataset.layoutRange] = Number(input.value);
    const units = { margin: " mm", sidebarWidth: "%", photoScale: "%", lineHeight: "" };
    const number=input.nextElementSibling.querySelector('input');
    if(number)number.value=input.value;
    renderPreview(); scheduleSave();
  }));
  document.querySelectorAll('[data-layout-range],#sectionFontRange,#customColorInput').forEach(input=>{
    input.addEventListener('pointerdown',()=>pushHistory());
    input.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)&&!event.repeat)pushHistory();});
  });
  document.querySelectorAll('[data-layout-number]').forEach(input=>input.addEventListener('change',()=>{
    const value=Number(input.value);
    if(!input.value||!Number.isFinite(value)||value<Number(input.min)||value>Number(input.max)){input.value=state.layout[input.dataset.layoutNumber];return showToast(`请输入 ${input.min} 至 ${input.max} 之间的数值`);}
    pushHistory();const range=$(`range-${input.dataset.layoutNumber}`);range.value=String(value);range.dispatchEvent(new Event('input',{bubbles:true}));
  }));
  document.querySelectorAll("[data-layout-toggle]").forEach((button) => button.addEventListener("click", () => { pushHistory(); const key = button.dataset.layoutToggle; state.layout[key] = !state.layout[key]; commitChange(); renderRightPanel(); }));
  document.querySelectorAll("[data-accent]").forEach((button) => button.addEventListener("click", () => { pushHistory(); state.layout.accent = button.dataset.accent; applyUiTheme(button.dataset.accent); commitChange(); renderRightPanel(); }));
  document.querySelectorAll("[data-theme-reset]").forEach((button) => button.addEventListener("click", () => { pushHistory(); state.layout.accent = DEFAULT_ACCENT; applyUiTheme(DEFAULT_ACCENT); commitChange(); renderRightPanel(); showToast("已恢复默认商务藏青"); }));
  const customColorInput = $("customColorInput");
  document.querySelectorAll("[data-ink]").forEach(el=>el.onchange=()=>{pushHistory();state.layout[el.dataset.ink]=el.value;commitChange();});
  document.querySelector("[data-ink-reset]")?.addEventListener("click",()=>{pushHistory();for(const k of ["headingInk","bodyInk","metaInk"])delete state.layout[k];commitChange();renderRightPanel();});
  if (customColorInput) {
    customColorInput.addEventListener("input", () => {
      state.layout.accent = customColorInput.value;
      applyUiTheme(customColorInput.value);
      const code = $("themeCustomCode");
      if (code) code.textContent = customColorInput.value.toUpperCase();
      const swatch = document.querySelector(".theme-current .theme-swatch");
      if (swatch) swatch.style.background = customColorInput.value;
      renderPreview(); scheduleSave();
    });
    customColorInput.addEventListener("change", () => renderRightPanel());
  }
  const fontSelect = $("fontFamilySelect"); if (fontSelect) fontSelect.addEventListener("change", () => { pushHistory(); state.layout.fontFamily = fontSelect.value; commitChange(); renderRightPanel(); });
  const sectionFontTarget = $("sectionFontTarget");
  if (sectionFontTarget) sectionFontTarget.addEventListener("change", () => { activeStyleSection = sectionFontTarget.value; renderRightPanel(); });
  const sectionFontRange = $("sectionFontRange");
  if (sectionFontRange) sectionFontRange.addEventListener("input", () => {
    state.layout.sectionFontSizes[activeStyleSection] = Number(sectionFontRange.value);
    sectionFontRange.nextElementSibling.textContent = `${sectionFontRange.value} px`;
    renderPreview(); scheduleSave();
  });
}

function measureWordLayout() {
  const page = $("resumePage");
  const contact = page?.querySelector(".single-contact");
  if (!contact) return { version: 1 };
  // Normalize the preview zoom so export spacing is independent of fit-window.
  const scale = page.getBoundingClientRect().width / page.offsetWidth;
  const origin = contact.getBoundingClientRect();
  const rows = [];
  let rowY = -Infinity;
  for (const element of contact.children) {
    const rect = element.getBoundingClientRect();
    if (Math.abs(rect.y - rowY) > scale) { rows.push([]); rowY = rect.y; }
    rows.at(-1).push({ text: element.textContent, x: (rect.x - origin.x) / scale });
  }
  return { version: 1, header: { contactRows: rows } };
}

async function downloadFormat(format) {
  if(exportInProgress)return;
  exportInProgress=true;$('exportBtn').disabled=true;
  try{
  if(format==='txt'){ renderPreview(); await document.fonts.ready; const text=[...document.querySelectorAll("#resumeStack .resume-page")].map(p=>p.innerText).join("\n\n"); triggerDownload(new Blob([text],{type:"text/plain;charset=utf-8"}),`${downloadName()}_简历.txt`); showToast("纯文本已导出，不包含内部备注"); return; }
  if(format==='json'){
    const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json;charset=utf-8'});
    triggerDownload(blob,`${downloadName()}_简历数据.json`);showToast('完整备份已生成');return;
  }
  if (format === "print") {renderPreview();await document.fonts.ready;await new Promise(requestAnimationFrame);if($('resumePage').dataset.oversized==='true')throw new Error('有单条经历超过一页，请拆分或精简该条目，再导出 PDF；Word 可继续自动分页。');window.print();return;}
  showToast('正在生成可编辑 Word…');
  if (format === "docx") {
    renderPreview();
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
  }
  const payload = format === "docx" ? { ...state, _wordLayout: measureWordLayout() } : state;
  const response = await webRequest(`/api/export?format=${encodeURIComponent(format)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  if (!response.ok) {const error=await response.json().catch(()=>({}));throw new Error(error.error||'导出失败，请稍后重试');}
  const blob = await response.blob();
  triggerDownload(blob,`${downloadName()}_简历.docx`);
  showToast("文件已生成");
  }catch(error){showToast(error.message||'导出失败，请检查本地服务');}
  finally{exportInProgress=false;$('exportBtn').disabled=false;}
}

function downloadName(){return ([state.basics.fullName||'未命名',variants.find(v=>v.id===activeVariantId)?.name||'主简历'].join('_').trim()||'未命名').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_');}
function triggerDownload(blob,filename){
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

function renderModalOptions() {
  $("sectionOptions").innerHTML = Object.entries(SECTION_META).filter(([key]) => key !== "basics").map(([key, meta]) => `<button class="modal-option" data-modal-section="${key}"><b>${meta.label}</b><span>${meta.hint}</span></button>`).join("");
}

function openSectionModal() { renderModalOptions(); $("sectionModal").hidden = false; }
function closeSectionModal() { $("sectionModal").hidden = true; }

function setupEvents() {
  ResumeService.setup();
  $("sectionList").addEventListener("click", (event) => {
    const action = event.target.closest("[data-section-action]");
    if (action) { event.stopPropagation(); const { section, sectionAction } = action.dataset; if (sectionAction === "toggle") toggleSection(section); else moveSection(section, sectionAction); return; }
    const row = event.target.closest("[data-select-section]");
    if (row) { activeSection = row.dataset.selectSection; renderSectionList(); renderEditor(); }
  });
  $("editorPane").addEventListener("input", (event) => {
    const target = event.target;
    if (target.dataset.path) setPath(target.dataset.path, target.value);
    if (target.dataset.list) state[target.dataset.list][Number(target.dataset.index)][target.dataset.field] = target.value;
    persistVariants(); renderSectionList(); renderPreview(); scheduleSave();
  });
  $("editorPane").addEventListener("focusin", (event) => { if (event.target.matches("input,textarea,select")) pushHistory(); });
  $("editorPane").addEventListener("click", (event) => {
    const add = event.target.closest("[data-add-item]");
    if (add) { if(state[add.dataset.addItem].length>=10)return showToast("每个模块最多10条，请先整理已有内容"); pushHistory(); state[add.dataset.addItem].push(clone(REPEATERS[add.dataset.addItem].empty)); commitChange(true); return; }
    const action = event.target.closest("[data-item-action]");
    if (action) { const list = action.dataset.list; const index = Number(action.dataset.index); if (action.dataset.itemAction === "delete") { pushHistory(); state[list].splice(index, 1); commitChange(true); } else moveItem(list, index, action.dataset.itemAction); return; }
    if (event.target.closest("[data-hide-current]")) toggleSection(activeSection);
  });
  document.querySelectorAll("[data-right-tab]").forEach((button) => button.addEventListener("click", () => { activeRightTab = button.dataset.rightTab; renderRightPanel(); }));
  $("fitBtn").addEventListener("click", () => { fitZoom(); $("fitBtn").classList.add("active"); $("actualBtn").classList.remove("active"); });
  $("actualBtn").addEventListener("click", () => { zoom = 1; applyZoom(); $("actualBtn").classList.add("active"); $("fitBtn").classList.remove("active"); });
  $("zoomOutBtn").addEventListener("click", () => { zoom = Math.max(.25, zoom - .05); applyZoom(); });
  $("zoomInBtn").addEventListener("click", () => { zoom = Math.min(1.15, zoom + .05); applyZoom(); });
  $("toggleLeftBtn").addEventListener("click", () => { $("appShell").classList.toggle("left-collapsed");if(innerWidth<760&&!$('appShell').classList.contains('left-collapsed'))$('appShell').classList.add('right-collapsed');requestAnimationFrame(fitZoom); });
  $("toggleRightBtn").addEventListener("click", () => { $("appShell").classList.toggle("right-collapsed");if(innerWidth<760&&!$('appShell').classList.contains('right-collapsed'))$('appShell').classList.add('left-collapsed');requestAnimationFrame(fitZoom); });
  $("saveBtn").addEventListener("click", async () => { const saved = await saveToServer(); showToast(saved ? "已保存到本机" : "保存失败，请检查本地服务后重试"); });
  $("undoBtn").addEventListener("click", () => { const previous = historyStack.pop(); if (!previous) return; state = ensureStateShape(previous); commitChange(true); renderRightPanel(); $("undoBtn").disabled = historyStack.length === 0; });
  $("exportBtn").addEventListener("click", () => { $("exportMenu").hidden = !$("exportMenu").hidden; });
  $("exportMenu").addEventListener("click", (event) => { const button = event.target.closest("[data-export]"); if (button) { $("exportMenu").hidden = true; downloadFormat(button.dataset.export); } });
  document.addEventListener("click", (event) => { if (!event.target.closest(".export-menu-wrap")) $("exportMenu").hidden = true; });
  $("variantTrigger").addEventListener("click", () => {
    const menu = $("variantMenu");
    menu.hidden = !menu.hidden;
    $("variantTrigger").setAttribute("aria-expanded", String(!menu.hidden));
  });
  $("variantMenu").addEventListener("click", (event) => {
    const option = event.target.closest("[data-variant-id]");
    if (!option) return;
    persistVariants();
    activeVariantId = option.dataset.variantId;
    const selected = variants.find((item) => item.id === activeVariantId);
    if (selected) state = ensureStateShape(selected.data);
    historyStack = [];
    activeSection = "basics";
    $("variantMenu").hidden = true;
    $("variantTrigger").setAttribute("aria-expanded", "false");
    persistVariants(); renderAll(); scheduleSave();
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest("#variantPicker")) {
      $("variantMenu").hidden = true;
      $("variantTrigger").setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("variantMenu").hidden) {
      $("variantMenu").hidden = true;
      $("variantTrigger").setAttribute("aria-expanded", "false");
      $("variantTrigger").focus();
    }
  });
  $("newVariantBtn").addEventListener("click", () => { const name = window.prompt("为这个岗位版本命名", "新岗位版本"); if (!name?.trim()) return; if(variants.length>=30)return showToast("最多保留30份档案，请先导出备份"); persistVariants(); const id = `variant-${Date.now()}`; state=clone(state);state.service.checks={};state.service.stage="draft";variants.push({ id, name: name.trim().slice(0,80), data: clone(state) }); activeVariantId = id; persistVariants(); renderAll(); scheduleSave(); showToast("已复制为新的岗位版本"); });
  $("addSectionBtn").addEventListener("click", openSectionModal);
  $("sectionModal").addEventListener("click", (event) => { if (event.target === $("sectionModal") || event.target.closest("[data-close-modal]")) closeSectionModal(); const option = event.target.closest("[data-modal-section]"); if (option) { const section = option.dataset.modalSection; state.layout.hiddenSections = state.layout.hiddenSections.filter((item) => item !== section); activeSection = section; closeSectionModal(); commitChange(true); } });
  window.addEventListener("resize", () => { if ($("fitBtn").classList.contains("active")) fitZoom(); });
  window.addEventListener("beforeunload", (event) => { persistVariants(); if(hasUnsavedChanges){event.preventDefault();event.returnValue="";} });
}

function renderAll() {
  renderVariantSelect(); renderSectionList(); renderEditor(); renderRightPanel(); renderPreview();
  requestAnimationFrame(fitZoom);
}

async function boot() {
  if(innerWidth<1100)$('appShell').classList.add('left-collapsed');
  if(innerWidth<760)$('appShell').classList.add('right-collapsed');
  setupEvents(); loadVariants();
  try {
    const serverState = ensureStateShape(await webRequest("/api/resume").then((response) => response.json()));
    const needsSave = await ResumeService.loadWorkspace(serverState);
    const selected = variants.find((item) => item.id === activeVariantId);
    state = ensureStateShape(selected?.data || serverState);
    persistVariants(); renderAll(); setSaveStatus("", "已在此浏览器保存");
    window.dispatchEvent(new Event("jianxu-ready"));
    if (needsSave) { const saved = await saveToServer(); if(saved) ResumeService.markMigrated(); }
  } catch {
    $("editorPane").innerHTML = `<div class="inline-note">无法读取本地简历数据，请确认工具已经启动。</div>`;
    setSaveStatus("error", "连接失败");
  }
}

boot();
