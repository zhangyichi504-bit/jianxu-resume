(() => {
  const shell=document.getElementById('appShell'),workspace=shell?.querySelector('.workspace');
  if(!workspace)return;
  const key='jianxu.editor.widths.v1';
  let sizes={left:280,right:300},frame=0,prior=null;
  try {const saved=JSON.parse(localStorage.getItem(key)||'null');for(const side of ['left','right'])if(Number.isFinite(saved?.[side]))sizes[side]=Math.max(260,Math.min(520,saved[side]));}catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(sizes));}catch{document.getElementById('resetEditorLayout').title='浏览器未允许保存，下次打开会使用默认宽度';}};
  function apply(){
    if(innerWidth<=900&&!shell.classList.contains('left-collapsed')&&!shell.classList.contains('right-collapsed'))shell.classList.add('right-collapsed');
    const top=shell.querySelector('.topbar').getBoundingClientRect().bottom;
    shell.style.setProperty('--editor-panel-top',shell.querySelector('.canvas-toolbar').getBoundingClientRect().bottom+'px');
    shell.style.setProperty('--editor-top',top+'px');shell.style.setProperty('--editor-height',Math.max(160,innerHeight-top)+'px');
    let left=shell.classList.contains('left-collapsed')?0:sizes.left,right=shell.classList.contains('right-collapsed')?0:sizes.right;
    const budget=Math.max(520,workspace.clientWidth-336);
    const excess=Math.max(0,left+right-budget),capacity=Math.max(0,left-260)+Math.max(0,right-260);
    if(excess&&capacity){left-=excess*Math.max(0,left-260)/capacity;right-=excess*Math.max(0,right-260)/capacity;}
    shell.style.setProperty('--editor-left',left+'px');shell.style.setProperty('--editor-right',right+'px');
    shell.style.setProperty('--editor-left-grip',left?'8px':'0px');shell.style.setProperty('--editor-right-grip',right?'8px':'0px');
    for(const side of ['left','right']){const grip=workspace.querySelector(`[data-side=${side}]`);grip.setAttribute('aria-valuenow',Math.round(side==='left'?left:right));grip.tabIndex=shell.classList.contains(side+'-collapsed')?-1:0;}
    cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(document.getElementById('fitBtn')?.classList.contains('active')&&typeof fitZoom==='function')fitZoom();});
  }
  for(const side of ['left','right']){
    const grip=document.createElement('div');grip.className='editor-divider';grip.dataset.side=side;grip.tabIndex=0;
    grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','vertical');grip.setAttribute('aria-label',side==='left'?'调整内容栏宽度':'调整设置栏宽度');grip.setAttribute('aria-valuemin','260');grip.setAttribute('aria-valuemax','520');
    grip.title='拖动调整宽度；双击恢复默认；方向键微调';workspace.append(grip);
    let drag=null;
    const finish=()=>{if(!drag)return;drag=null;grip.classList.remove('dragging');document.body.classList.remove('editor-resizing');save();};
    grip.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drag={x:e.clientX,width:workspace.querySelector('.'+side+'-panel').getBoundingClientRect().width};grip.setPointerCapture(e.pointerId);grip.classList.add('dragging');document.body.classList.add('editor-resizing');});
    grip.addEventListener('pointermove',e=>{if(!drag)return;const delta=(e.clientX-drag.x)*(side==='left'?1:-1);sizes[side]=Math.max(260,Math.min(520,drag.width+delta));apply();});
    grip.addEventListener('pointerup',finish);grip.addEventListener('pointercancel',finish);grip.addEventListener('lostpointercapture',finish);window.addEventListener('blur',finish);
    grip.addEventListener('dblclick',()=>{sizes[side]=side==='left'?280:300;save();apply();});
    grip.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();sizes[side]=e.key==='Home'?260:e.key==='End'?520:Math.max(260,Math.min(520,sizes[side]+(e.key==='ArrowRight'?1:-1)*(side==='left'?1:-1)*(e.shiftKey?40:10)));save();apply();});
  }
  const group=document.getElementById('fitBtn').parentElement;
  const focus=document.createElement('button');focus.className='toolbar-button';focus.textContent='专注预览';focus.title='暂时收起左右编辑栏';focus.setAttribute('aria-pressed','false');
  focus.onclick=()=>{if(!prior){prior=[shell.classList.contains('left-collapsed'),shell.classList.contains('right-collapsed')];shell.classList.add('left-collapsed','right-collapsed');focus.textContent='返回编辑';focus.setAttribute('aria-pressed','true');}else{shell.classList.toggle('left-collapsed',prior[0]);shell.classList.toggle('right-collapsed',prior[1]);prior=null;focus.textContent='专注预览';focus.setAttribute('aria-pressed','false');}apply();};group.append(focus);
  const reset=document.createElement('button');reset.id='resetEditorLayout';reset.className='toolbar-button';reset.textContent='重置栏宽';reset.onclick=()=>{sizes={left:280,right:300};save();apply();};group.append(reset);
  const outline=document.getElementById('outlineSwitch'), list=document.getElementById('sectionList');
  outline.onclick=()=>{list.hidden=!list.hidden;outline.setAttribute('aria-expanded',String(!list.hidden));};
  document.getElementById('propertyModes').onclick=e=>{
    const button=e.target.closest('[data-mode]');
    if(button){showPropertyMode(button.dataset.mode);document.getElementById('rightContent').scrollTop=0;}
  };
  list.addEventListener('click',e=>{if(e.target.closest('[data-select-section]')&&!e.target.closest('[data-section-action]'))document.getElementById('editorPane').scrollTop=0;});
  for(const id of ['toggleLeftBtn','toggleRightBtn'])document.getElementById(id).addEventListener('click',()=>{if(innerWidth<=900){const side=id==='toggleLeftBtn'?'left':'right';if(!shell.classList.contains(side+'-collapsed'))shell.classList.add((side==='left'?'right':'left')+'-collapsed');}apply();});
  new MutationObserver(apply).observe(shell,{attributes:true,attributeFilter:['class']});
  new ResizeObserver(apply).observe(shell.querySelector('.topbar'));
  new ResizeObserver(apply).observe(shell.querySelector('.canvas-toolbar'));
  window.addEventListener('resize',apply);apply();
})();
