(() => {
  const stack = document.getElementById("resumeStack");
  const sheet = document.createElement("div");
  sheet.className = "paper-intro";
  sheet.hidden = true;
  const picture = new Image();
  picture.alt = "虚构样稿：阿栗应聘社区书店迎宾员，含培训、实习与项目经历。";
  sheet.append(picture);
  stack.append(sheet);
  const tools = document.createElement("div");
  tools.className = "paper-intro-tools";
  tools.hidden = true;
  tools.innerHTML = '<span>样稿 · 阿栗</span><button type="button" class="toolbar-button">开始填写</button>';
  document.querySelector(".canvas-toolbar").append(tools);
  let dismissed = false;
  function sync() {
    const hasText = x => typeof x === "string" ? !!x.trim() :
      x && typeof x === "object" && Object.values(x).some(hasText);
    const {theme, ...basics} = state.basics;
    const show = !dismissed && !hasText(basics) && !hasText(state.skills) && !hasText(state.extras)
      && !["experience","education","research","projects","campus"].some(key => state[key]?.length)
      && !state.service?.notes && !state.service?.clientName && !state.service?.jobDescription;
    if(show && !picture.hasAttribute("src")) picture.src="./static/ali-resume.png";
    sheet.hidden = tools.hidden = !show;
    document.getElementById("appShell").classList.toggle("viewing-sample",show);
  }
  function dismiss(){dismissed = true;sync();}
  function start(){
    dismiss();
    const shell=document.getElementById("appShell");
    if(shell.classList.contains("left-collapsed"))document.getElementById("toggleLeftBtn").click();
    const list=document.getElementById("sectionList");
    if(list.hidden)document.getElementById("outlineSwitch").click();
    document.querySelector('.section-row[data-select-section="basics"]')?.click();
    document.querySelector('[data-path="basics.fullName"]')?.focus();
  }
  tools.querySelector("button").onclick=start;
  sheet.onclick=start;
  picture.onerror=dismiss;
  document.addEventListener("input",e=>{
    if(!sheet.hidden && e.target.closest("#editorPane,#rightContent"))dismiss();
  },true);
  document.addEventListener("click",e=>{
    if(!sheet.hidden && e.target.closest("[data-template],[data-add-item],#exportBtn,[data-accent],[data-layout-toggle]"))dismiss();
  },true);
  window.addEventListener("jianxu-ready",sync,{once:true});
  const original=renderPreview;
  renderPreview=function(...args){const result=original.apply(this,args);sync();return result;};
})();
