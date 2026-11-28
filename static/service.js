window.ResumeService=(()=>{
  const MIGRATION='jianxu.open.workspace.migrated.v2';
  const stages={intake:'资料收集',draft:'初稿整理',review:'内容复核',delivered:'已定稿'};
  const checks={facts:'经历、时间和成果已核实',word:'已在 Word 中检查排版与可编辑性',pdf:'已检查 PDF 的分页与底部内容',approval:'已完成最终内容复核'};
  const serviceFingerprint=data=>{const s=ensureStateShape(data).service;return JSON.stringify([s.clientName||'',s.stage||'intake',s.jobDescription||'',s.notes||'',...Object.keys(checks).map(key=>s.checks?.[key]||'')]);};
  const id=()=>`case-${crypto.randomUUID()}`;
  const markMigrated=()=>{try{localStorage.setItem(MIGRATION,'1');localStorage.removeItem('jianxu.open.workspace.unsaved.v2');}catch{}};
  async function loadWorkspace(serverState){
    const response=await webRequest('/api/workspace');
    if(!response.ok) throw new Error('无法读取本机档案');
    const {workspace}=await response.json();
    let migrated=false,dirty=false;try{migrated=localStorage.getItem(MIGRATION)==='1';dirty=localStorage.getItem('jianxu.open.workspace.unsaved.v2')==='1';}catch{}
    if(!workspace){
      if(!variants.length) variants=[{id:'main',name:'主简历',data:clone(serverState)}];
      if(!variants.some(v=>v.id===activeVariantId)) activeVariantId=variants[0].id;
      workspaceRevision=0;return true;
    }
    const legacy=variants, legacyActive=activeVariantId;
    variants=workspace.variants.map(v=>({...v,data:ensureStateShape(v.data)}));
    activeVariantId=workspace.activeVariantId;workspaceRevision=workspace.revision;
    let changed=false;
    if(!migrated||dirty){
      for(const old of legacy){
        const existing=variants.find(v=>v.id===old.id);
        if(!existing || ResumeQuality.fingerprint(ensureStateShape(old.data))!==ResumeQuality.fingerprint(existing.data) || serviceFingerprint(old.data)!==serviceFingerprint(existing.data)){
          const recovered={...old,id:existing?id():old.id,name:existing?`${old.name} · 浏览器保留稿`:old.name,data:ensureStateShape(old.data)};
          variants.push(recovered);changed=true;
          if(old.id===legacyActive) activeVariantId=recovered.id;
        }
      }
      if(!changed) markMigrated();
    }
    return changed;
  }
  function selectSection(section){
    if(section==='layout'){activeRightTab='design';renderRightPanel();return;}
    activeSection=section;renderSectionList();renderEditor();
    $('editorPane').scrollIntoView({block:'start',behavior:'smooth'});
  }
  function renderDelivery(){
    const service=state.service, issues=ResumeQuality.inspect(state,Number($('resumePage').dataset.pageCount||1));
    const signature=ResumeQuality.fingerprint(state), complete=Object.keys(checks).filter(key=>service.checks?.[key]===signature).length;
    return `<div class="ai-hero"><h3>导出检查</h3><p>本机规则检查，不是招聘系统评分；不会自动改写、上传或替内容复核事实。</p></div>
      <section class="settings-section"><div class="service-summary"><b>${issues.filter(i=>i.level==='error').length} 项待修正</b><span>${issues.filter(i=>i.level!=='error').length} 项建议 · ${complete}/4 项人工确认</span></div><button class="copy-profile subtle" id="refreshReviewBtn">重新检查当前简历</button>
      <div class="review-issues">${issues.length?issues.map((issue,index)=>`<button class="review-issue ${issue.level}" data-review-index="${index}"><b>${escapeHtml(issue.title)}</b><span>${escapeHtml(issue.detail)}</span><small>定位检查 →</small></button>`).join(''):'<p class="inline-note">当前规则未发现明显问题，仍需人工核实内容及导出文件。</p>'}</div></section>
      <section class="settings-section"><h3>岗位与编辑备注</h3><label class="field">档案备注名<input data-service-field="clientName" value="${escapeHtml(service.clientName)}" placeholder="例如：李同学 · 校招" /></label>
      <label class="field">编辑进度<select data-service-field="stage">${Object.entries(stages).map(([key,label])=>`<option value="${key}" ${service.stage===key?'selected':''}>${label}</option>`).join('')}</select></label>
      <label class="field">目标岗位描述<textarea data-service-field="jobDescription" placeholder="粘贴目标岗位要求；这里只保存在本机">${escapeHtml(service.jobDescription)}</textarea></label>
      <label class="field">私人编辑备注（不进入 Word / PDF）<textarea data-service-field="notes" placeholder="沟通要点、待补资料、修改范围…">${escapeHtml(service.notes)}</textarea></label></section>
      <section class="settings-section"><h3>导出前确认</h3><p class="service-help">简历内容或版式变化后，旧确认自动失效，请对新稿重新检查。</p>${Object.entries(checks).map(([key,label])=>`<label class="delivery-check"><input type="checkbox" data-delivery-check="${key}" ${service.checks?.[key]===signature?'checked':''}/><span>${label}</span></label>`).join('')}
      <button class="copy-profile" id="deliveryReportBtn">下载导出检查单</button><button class="copy-profile subtle" id="deliveryCheckpointBtn">保存本次改稿节点</button><p class="service-help">检查单不会包含内部备注或完整岗位描述。标记“已定稿”是手动记录，不代表内容自动通过审核。</p></section>`;
  }
  function bindDelivery(){
    const issues=ResumeQuality.inspect(state,Number($('resumePage').dataset.pageCount||1));
    document.querySelectorAll('[data-review-index]').forEach(button=>button.onclick=()=>selectSection(issues[Number(button.dataset.reviewIndex)].section));
    document.querySelectorAll('[data-service-field]').forEach(input=>input.addEventListener('input',()=>{state.service[input.dataset.serviceField]=input.value;persistVariants();scheduleSave();}));
    document.querySelectorAll('[data-delivery-check]').forEach(input=>input.onchange=()=>{state.service.checks||={};const signature=ResumeQuality.fingerprint(state);state.service.checks[input.dataset.deliveryCheck]=input.checked?signature:'';persistVariants();scheduleSave();const complete=Object.keys(checks).filter(key=>state.service.checks[key]===signature).length;document.querySelector('.service-summary span').textContent=`${issues.filter(i=>i.level!=='error').length} 项建议 · ${complete}/4 项人工确认`;});
    $('refreshReviewBtn').onclick=()=>renderRightPanel();
    $('deliveryReportBtn').onclick=downloadReport;
    $('deliveryCheckpointBtn').onclick=createCheckpoint;
  }
  function downloadFile(content,name,type='text/plain;charset=utf-8'){
    const url=URL.createObjectURL(new Blob([content],{type}));const link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function downloadReport(){
    const sig=ResumeQuality.fingerprint(state),issues=ResumeQuality.inspect(state,Number($('resumePage').dataset.pageCount||1));
    const name=String(state.basics.fullName||'未命名').replace(/[<>:"/\\|?*]/g,'_');
    const text=[`# ${name} · 导出检查单`,`生成时间：${new Date().toLocaleString('zh-CN')}`,`版本：${variants.find(v=>v.id===activeVariantId)?.name||'当前版本'}`,`编辑进度：${stages[state.service.stage]||'资料收集'}`,'','## 规则检查（不等同于ATS评分）',...(issues.length?issues.map(i=>`- ${i.title}：${i.detail}`):['- 当前规则未发现明显问题，仍需人工检查。']),'','## 人工确认',...Object.entries(checks).map(([key,label])=>`- [${state.service.checks?.[key]===sig?'x':' '}] ${label}`),'','交付文件请另附Word/PDF。本清单不保证录用，不代替事实核实。'].join('\n');
    downloadFile(text,`${name}_导出检查单.md`,'text/markdown;charset=utf-8');
  }
  async function createCheckpoint(){
    const label=window.prompt('给这个改稿节点命名','初稿 / 投递前');if(label===null)return;
    const checkpoint={variantId:activeVariantId,label:label.trim()||'手动保存节点',resume:clone(state)};
    if(!await saveToServer())return showToast('档案未保存成功，请重试后再保存节点');
    try{const response=await webRequest('/api/history',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(checkpoint)});const data=await response.json();if(!response.ok)throw new Error(data.error);showToast('恢复节点已保存到本机');if(!$('libraryModal').hidden)await renderHistory();}catch(error){showToast(error.message||'节点保存失败');}
  }
  async function renderHistory(){
    const versionId=activeVariantId;$('historyList').textContent='正在读取恢复节点…';
    try{const response=await webRequest(`/api/history?variantId=${encodeURIComponent(versionId)}`);const data=await response.json();if(!response.ok)throw new Error(data.error);if(activeVariantId!==versionId)return;
      $('historyList').innerHTML=data.history.length?data.history.map(item=>`<div class="history-item"><span><b>${escapeHtml(item.label)}</b><small>${escapeHtml(new Date(item.createdAt).toLocaleString('zh-CN'))}</small></span><button class="mini-button" data-restore-id="${escapeHtml(item.id)}">恢复为新版本</button></div>`).join(''):'<p class="inline-note">尚未保存节点。建议在首次改稿前、投递前和定稿时保存；恢复会新建版本，不覆盖原稿。</p>';
      document.querySelectorAll('[data-restore-id]').forEach(button=>button.onclick=async()=>{try{const r=await webRequest(`/api/history?variantId=${encodeURIComponent(versionId)}&id=${encodeURIComponent(button.dataset.restoreId)}`);const payload=await r.json();if(!r.ok)throw new Error(payload.error);const restored=ensureStateShape(payload.history.resume);restored.service.checks={};restored.service.stage='draft';await addVariant(`恢复 · ${payload.history.label}`,restored);showToast('已恢复为新版本，原稿仍保留');}catch(error){showToast(error.message||'恢复失败');}});
    }catch(error){$('historyList').textContent=error.message||'无法读取节点';}
  }
  function renderLibrary(){
    $('libraryList').innerHTML=variants.map(v=>`<div class="library-item ${v.id===activeVariantId?'active':''}"><div><b>${escapeHtml(v.data.service?.clientName||v.data.basics?.fullName||'未命名简历')}</b><span>${escapeHtml(v.name)}</span><small>${stages[v.data.service?.stage]||'资料收集'}${v.id===activeVariantId?' · 当前档案':''}</small></div><div><button class="mini-button" data-open-case="${escapeHtml(v.id)}">打开</button><button class="mini-button" data-rename-case="${escapeHtml(v.id)}">重命名</button></div></div>`).join('');
    document.querySelectorAll('[data-open-case]').forEach(button=>button.onclick=async()=>{if(!await saveToServer())return;activeVariantId=button.dataset.openCase;state=ensureStateShape(variants.find(v=>v.id===activeVariantId).data);historyStack=[];activeSection='basics';renderAll();await saveToServer();renderLibrary();renderHistory();});
    document.querySelectorAll('[data-rename-case]').forEach(button=>button.onclick=async()=>{const v=variants.find(v=>v.id===button.dataset.renameCase);const name=window.prompt('版本名称',v.name);if(!name?.trim())return;v.name=name.trim().slice(0,80);persistVariants();await saveToServer();renderLibrary();});
  }
  async function addVariant(name,data){
    if(variants.length>=30)throw new Error('最多保留30份档案，请先导出备份');
    if(!await saveToServer())throw new Error('当前稿保存失败，新档案尚未创建');
    const entry={id:id(),name:name.slice(0,80),data:ensureStateShape(data)};variants.push(entry);activeVariantId=entry.id;state=entry.data;historyStack=[];activeSection='basics';persistVariants();renderAll();const saved=await saveToServer();renderLibrary();renderHistory();if(!saved)throw new Error('新档案尚未写入本机，请重试保存或导出备份');
  }
  async function importBackup(file){
    if(!file)return;
    try{
      if(file.size>10*1024*1024)throw new Error('文件超过10MB，请使用本工具导出的单份JSON备份');
      const data=JSON.parse(await file.text());
      if(!data||typeof data!=='object'||Array.isArray(data)||!data.basics||typeof data.basics!=='object'||Array.isArray(data.basics))throw new Error('请选择本工具导出的单份JSON备份，不支持直接导入Word或其他网站格式');
      const fields=['basics','education','experience','campus','research','projects','skills','extras','layout','service'];const clean={};for(const key of fields)if(Object.hasOwn(data,key))clean[key]=data[key];
      for(const key of ['education','experience','campus','research','projects'])if(clean[key]!==undefined&&!Array.isArray(clean[key]))throw new Error('备份内容格式不正确');
      if(clean.basics.photo&&!/^(data:image\/(png|jpeg|jpg|webp);base64,|\/static\/)/i.test(clean.basics.photo))clean.basics.photo='';
      const response=await webRequest('/api/validate-resume',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(clean)});const payload=await response.json();if(!response.ok)throw new Error(payload.error||'备份校验失败');
      const normalized=ensureStateShape(payload.resume);normalized.service.checks={};normalized.service.stage='intake';
      await addVariant(`导入 · ${normalized.basics.fullName||'未命名'}`,normalized);showToast('已导入为新档案，原有内容未覆盖');
    }catch(error){showToast(error.message||'导入失败，原档案未改变');}finally{$('resumeImportInput').value='';}
  }
  function setup(){
    $('libraryBtn').onclick=()=>{persistVariants();renderLibrary();renderHistory();$('libraryModal').hidden=false;$('closeLibraryBtn').focus();};
    const close=()=>{$('libraryModal').hidden=true;$('libraryBtn').focus();};
    $('closeLibraryBtn').onclick=close;$('libraryModal').onclick=event=>{if(event.target===$('libraryModal'))close();};
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('libraryModal').hidden)close();});
    $('checkpointBtn').onclick=createCheckpoint;$('importResumeBtn').onclick=()=>$('resumeImportInput').click();$('resumeImportInput').onchange=event=>importBackup(event.target.files[0]);
    $('blankResumeBtn').onclick=async()=>{const name=window.prompt('姓名（留空可稍后填写）','');if(name===null)return;try{await addVariant(`${name.trim()||'新简历'} · 主简历`,{basics:{fullName:name.trim(),photo:''},layout:clone(state.layout),service:{clientName:name.trim()}});showToast('空白简历已创建，不含上一份简历的内容');}catch(error){showToast(error.message);}};
    $('resumeStack').addEventListener('dblclick',event=>{if(event.target.closest('header'))return selectSection('basics');const section=event.target.closest('[data-resume-section]');if(section)selectSection(section.dataset.resumeSection);});
    $('resumeStack').title='双击姓名或简历模块，定位到对应编辑区';
  }
  return {setup,loadWorkspace,markMigrated,renderDelivery,bindDelivery};
})();
