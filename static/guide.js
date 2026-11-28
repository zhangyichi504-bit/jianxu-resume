(() => {
  const dialog = document.getElementById("guide");
  const $ = selector => document.querySelector(selector);
  const chapters = [
    ["填写内容", [
      ['.left-panel .panel-head',"从左侧开始","左边填内容，中间看成稿，右边调版式。先从下方列表选一个栏目，它的填写区就在列表下面。","basics"],
      ['[data-path="basics.fullName"]',"这里填写姓名","填你希望出现在简历页首的姓名。下面的「求职方向」填写岗位名称，例如「运营专员」。","basics"],
      ['[data-path="basics.email"]',"留下联系方式","电话和邮箱填你愿意公开、招聘方能联系到你的那一种。城市等其他资料按需填写，空白项不会印出来。","basics"],
      ['.photo-actions',"需要照片时再上传","点「更换照片」选一张不超过 5 MB 的 JPG、PNG 或 WebP 图片。不需要头像就留空，已添加的可点「移除照片」。","basics"],
      ['[data-add-item="education"]',"添加一段教育经历","点加号后填写学校、专业和就读时间。需要写第二所学校时，再点一次；每段经历可单独复制、删除或调整顺序。","education"],
      ['[data-add-item="experience"]',"把经历写成具体的事","点这里新增经历，填写单位、岗位和起止时间。描述里写清你做了什么、取得了什么结果。项目、校园和科研经历也在各自栏目添加。","experience"],
      ['[data-path="skills.core"]',"补上与岗位相关的技能","在这里用逗号分隔核心能力；工具软件和语言能力填在下面各自的框里。自我评价、证书或奖项可回左侧栏目单独填写。","skills"],
      ['.section-row:not([data-select-section="basics"]) .section-actions',"调整栏目顺序","上、下箭头改变这一栏在简历中的位置；圆点切换是否展示。隐藏不是删除，内容还能再显示。"],
      ['#addSectionBtn',"找回需要的模块","点这里查看可用模块，把需要的栏目加入简历，再到左栏编辑。"]
    ]],
    ["检查预览", [
      ['#paperWrap',"中间就是你的简历","白纸展示当前文字、照片和排版。点击可编辑的文字能就地修改；检查长句有没有换行、经历有没有跨页。"],
      ['#fitBtn',"看全页，或放大看细节","「适合窗口」随窗口调整显示大小；「100%」恢复原始比例。右侧减号、加号只缩放屏幕预览，不改变导出字号。"],
      ['#toggleLeftBtn',"给预览多一点空间","「内容栏」和另一侧的「设置栏」可分别收起或展开。专注预览可收起两边；重置栏宽恢复默认宽度。"],
      ['#pageStatus',"先看页数再调版式","这里显示排版后的页数或提示。需要缩短篇幅时，到右侧调整字号和间距，不必删掉自己的文字。"]
    ]],
    ["调整版式", [
      ['[data-right-tab="design"]',"右侧负责排版","属性检查器分为三组：「模板」选外观，「文字」调字体和配色，「页面」调边距与密度。切换属性组不会修改简历。","design"],
      ['#templateSearch',"先找合适的模板","输入「商务」或「单栏」筛选模板。清空搜索词即可看完整列表。","design"],
      ['#enlargeTemplate',"分清样张和自己的成稿","点一张模板卡片即可套用。「放大当前样张」看的是虚构示例的首页；自己的姓名、照片和实际分页以中间预览为准。","design"],
      ['.theme-current',"设置简历颜色","点下方色卡或自定义颜色。若只想改变标题、正文或日期文字，到下方「文字颜色」分别设置。","design"],
      ['[data-layout-toggle="onePage"]',"调整一页的疏密","这里开关一页提示。在「页面」调整页边距和模块间距，在「文字」调整字号和行距。只影响排版，不会改写你的经历。","design"],
      ['#sectionFontTarget',"只改某个栏目的字号","先选栏目，再拖下面的字号滑块。姓名和模块标题有各自的滑块，不必把整页一起缩小。","design"],
      ['[data-right-tab="delivery"]',"投递前最后检查","这个标签打开导出检查。核对联系方式、内容和分页，按实际情况逐项确认，必要时下载检查单。","delivery"]
    ]],
    ["保存与导出", [
      ['#saveBtn',"把当前修改保存在本机","点「保存」立即保存当前版本，也可以按 Ctrl+S。保存不是下载，投递文件要用最右侧的「导出」。"],
      ['#saveStatus',"确认是否保存成功","这里显示保存状态。关闭页面前，等到它提示已保存；重要版本建议另外导出备份。"],
      ['#undoBtn',"撤销误操作","刚改错时点「撤销」，回到上一步。它和恢复以前保存的版本不是同一件事。"],
      ['#variantTrigger',"先确认正在改哪份","这里是当前简历版本。点开后可切换；为不同岗位改稿前，先核对这里显示的名称。"],
      ['#newVariantBtn',"为另一个岗位留一份","点「新建岗位版」复制当前内容，给新版本起名，再针对岗位修改，不必覆盖原稿。"],
      ['#libraryBtn',"管理档案和恢复节点","从这里新建空白简历、导入本工具的备份，或在大改前保存恢复节点。恢复节点会生成新版本，原稿仍保留。"],
      ['#exportBtn',"下载可以投递的文件","点「导出」：投递选 PDF，在打印窗口选 A4 并关闭页眉页脚；还要编辑选 Word；只要文字选纯文本。换电脑请选「备份数据」。"],
      ['#guideBtn',"需要时再回来","这里随时可以重看教学，用章节菜单直达想了解的部分。点「开始填写」将带你回到姓名输入框。"]
    ]]
  ];
  const steps = chapters.flatMap(([chapter, rows]) => rows.map(row => ({chapter,row})));
  document.addEventListener("click", event => {
    if (!event.target.closest("#enlargeTemplate")) return;
    const card = document.querySelector(".template-card[aria-pressed=true]");
    if (!card) return;
    document.getElementById("sampleTitle").textContent = card.title;
    document.getElementById("sampleImage").src = card.querySelector("img").src;
    document.getElementById("sampleDialog").showModal();
  });
  const seen = "jianxu.open.guide.v2";
  let index = 0;
  const chapterMenu = $("#guideChapter"), spot = $("#guideSpot"), card = $("#guideCard");
  chapters.forEach(([name]) => chapterMenu.add(new Option(name, name)));
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  let frame = 0;
  function place() {
    const target = $(steps[index].row[0]);
    if (!dialog.open || !target) return;
    const box = target.getBoundingClientRect();
    const panel = target.closest(".panel-scroll")?.getBoundingClientRect();
    const W = dialog.clientWidth, H = dialog.clientHeight;
    const l = Math.max(2, box.left - 3, panel?.left ?? 0), t = Math.max(2, box.top - 3, panel?.top ?? 0);
    const r = Math.min(W-2, box.right + 3, panel?.right ?? W), b = Math.min(H-2, box.bottom + 3, panel?.bottom ?? H, target.id==="paperWrap" ? t+H*.4 : Infinity);
    const visible = r > l && b > t && box.width && box.height;
    spot.hidden = !visible;
    $("#guideLine").style.visibility = visible ? "visible" : "hidden";
    Object.assign(spot.style,{left:l+"px",top:t+"px",width:(r-l)+"px",height:(b-t)+"px"});
    const w = card.offsetWidth, h = card.offsetHeight, mx = (l+r)/2, my = (t+b)/2;
    const gap = 32;
    const choices = [[r+gap,my-h/2],[l-gap-w,my-h/2],[mx-w/2,b+gap],[mx-w/2,t-gap-h]];
    const ranked = choices.map(([a,d]) => {
      const x=clamp(a,8,W-w-8), y=clamp(d,8,H-h-8);
      const overlap=Math.max(0,Math.min(x+w,r)-Math.max(x,l))*Math.max(0,Math.min(y+h,b)-Math.max(y,t));
      return {x,y,score:overlap*1000+Math.abs(x-a)+Math.abs(y-d)};
    }).sort((a,b)=>a.score-b.score);
    const {x,y}=ranked[0];
    Object.assign(card.style,{left:x+"px",top:y+"px"});
    const sx=clamp(mx,x,x+w), sy=clamp(my,y,y+h);
    const line=$("#guideLine line");
    for(const [key,val] of Object.entries({x1:sx,y1:sy,x2:clamp(sx,l,r),y2:clamp(sy,t,b)}))line.setAttribute(key,val);
  }
  function schedule() { if(dialog.open){ cancelAnimationFrame(frame); frame=requestAnimationFrame(place); } }
  const shell = $("#appShell");
  function goToTarget() {
    const [selector,,,context] = steps[index].row;
    if($("#sectionList").hidden && steps[index].chapter===chapters[0][0]) $("#outlineSwitch").click();
    const side = steps[index].chapter === chapters[0][0] ? "left" : steps[index].chapter === chapters[2][0] ? "right" : "";
    if(side){
      if(innerWidth<=900) shell.classList.add((side==="left"?"right":"left")+"-collapsed");
      shell.classList.remove(side+"-collapsed");
    }else if(innerWidth<=900) shell.classList.add("right-collapsed","left-collapsed");
    if(context){
      const switcher = side==="left" ? $('.section-row[data-select-section="'+context+'"]') : $('[data-right-tab="'+context+'"]');
      if(!switcher?.classList.contains("active")) switcher?.click();
      if(context==="design") showPropertyMode(selector.includes("onePage")?"page":selector.includes("theme-current")||selector.includes("sectionFontTarget")?"type":"templates");
    }
    const current=index;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(index!==current || !dialog.open)return;
      $(selector)?.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"}); place();
    }));
  }
  function draw() {
    const {row, chapter}=steps[index];
    chapterMenu.value=chapter;
    $("#guideStep").textContent = `新手教学 · ${index + 1} / ${steps.length}`;
    $("#guideTitle").textContent = row[1];
    $("#guideText").textContent = row[2];
    document.getElementById("guideBack").disabled = index === 0;
    document.getElementById("guideNext").textContent = index === steps.length - 1 ? "开始填写" : "下一步";
    goToTarget();
  }
  function open() { if(dialog.open)return; index = 0; dialog.showModal(); draw(); }
  chapterMenu.onchange=()=>{index=steps.findIndex(s=>s.chapter===chapterMenu.value); draw();};
  $("#guideClose").onclick=()=>dialog.close();
  $("#guideTry").onclick=()=>{dialog.close(); $(steps[index].row[0])?.focus({preventScroll:true});};
  window.addEventListener("resize",schedule);
  document.addEventListener("scroll",schedule,true);
  new ResizeObserver(schedule).observe(card);
  document.getElementById("guideBtn").onclick = open;
  document.getElementById("guideBack").onclick = () => { index--; draw(); };
  document.getElementById("guideNext").onclick = () => {
    if (index < steps.length - 1) { index++; draw(); return; }
    dialog.close();
    document.getElementById("appShell").classList.remove("left-collapsed");
    if (innerWidth < 760) document.getElementById("appShell").classList.add("right-collapsed");
    document.querySelector('[data-select-section="basics"]')?.click();
    document.querySelector('[data-path="basics.fullName"]')?.focus();
  };
  dialog.addEventListener("close", () => { try { localStorage.setItem(seen, "1"); } catch {} });
  window.addEventListener("jianxu-ready", () => {
    try { if (localStorage.getItem(seen)) return; } catch {}
    // The web edition opens on the paper. The guide button remains available.
  }, {once: true});
})();
