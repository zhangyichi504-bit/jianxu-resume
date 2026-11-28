/* Shared by the local app and hosted site. Edits write to the resume, never just the DOM. */
(() => {
  const fields = [['phone','电话'],['email','邮箱'],['location','现居地'],['household','户籍地'],['nativePlace','籍贯'],['gender','性别'],['age','年龄'],['politicalStatus','政治面貌']];
  const editable = (path,value) => `<span data-edit-path="${path}" contenteditable="plaintext-only" role="textbox" aria-label="编辑${escapeHtml(path.split('.').at(-1))}" spellcheck="false">${escapeHtml(value||'')}</span>`;
  const value = path => path.split('.').reduce((o,k)=>o?.[k],state);
  const originalSidebar=modernSidebar;
  modernSidebar=function(){const all=state.education;state.education=ResumeQuality.contentItems(state,'education');try{return originalSidebar();}finally{state.education=all;}};
  const contactItem = ([key,label]) => `<span class="contact-item"><span class="contact-label">${label}：</span><span class="contact-value">${editable('basics.'+key,state.basics[key])}${key==='age'?'岁':''}</span></span>`;
  contactText = () => fields.filter(([k])=>String(state.basics[k]||'').trim()).map(([k,l])=>`${l}：${state.basics[k]}${k==='age'?'岁':''}`);
  function tag(node,path){if(!node)return;node.dataset.editPath=path;node.setAttribute('contenteditable','plaintext-only');node.setAttribute('role','textbox');node.setAttribute('aria-label','编辑 '+(REPEATERS[path.split('.')[0]]?.fields.find(f=>f[0]===path.split('.').at(-1))?.[1]||path.split('.').at(-1)));node.spellcheck=false;}
  function dates(node,path,item){if(node)node.innerHTML=`${editable(path+'.startDate',item.startDate)}${item.startDate&&item.endDate?' – ':''}${editable(path+'.endDate',item.endDate)}`;}
  function annotate(page){
    tag(page.querySelector('h1'),'basics.fullName');tag(page.querySelector('.target-role'),'basics.targetRole');
    const contact=page.querySelector('.single-contact');
    if(contact)contact.innerHTML=[[0,1],[2,3],[4,5,6,7]].filter(group=>group.some(i=>String(state.basics[fields[i][0]]||"").trim())).map(group=>`<div class="contact-row">${group.map(i=>fields[i]).filter(([k])=>String(state.basics[k]||'').trim()).map(contactItem).join('')}</div>`).join('');
    const side=page.querySelector('.personal-details');if(side)side.innerHTML='<h3>个人信息</h3>'+fields.filter(([k])=>String(state.basics[k]||'').trim()).map(contactItem).join('');
    page.querySelectorAll('[data-resume-section]').forEach(section=>{
      const key=section.dataset.resumeSection;
      if(key==='summary'){tag(section.querySelector('ul'),'basics.summary');return;}
      const items=Array.isArray(state[key])?ResumeQuality.contentItems(state,key):[];
      section.querySelectorAll(':scope > .entry').forEach((entry,i)=>{
        const item=items[i];if(!item)return;const index=state[key].indexOf(item),path=`${key}.${index}`;entry.dataset.recordIndex=i;
        tag(entry.querySelector('.entry-head b'),path+'.'+({experience:'company',campus:'organization',education:'school',projects:'name',research:'title'}[key]));
        tag(entry.querySelector('.course-value'),path+'.courses');
        const role=entry.querySelector('.entry-role');
        if(key==='projects'&&role)role.innerHTML=editable(path+'.tech',item.tech)+'｜'+editable(path+'.role',item.role);
        else if(key==='research'&&role)role.innerHTML=editable(path+'.type',item.type)+'｜'+editable(path+'.status',item.status);
        else tag(role,path+'.'+(key==='education'?'degree':'role'));
        if(key==='research')tag(entry.querySelector('time'),path+'.date');else dates(entry.querySelector('time'),path,item);
        tag(entry.querySelector('.entry-meta'),path+'.location');tag(entry.querySelector('ul'),path+'.'+(key==='education'?'details':'highlights'));
        if(['projects','research'].includes(key)){
          let p=0;for(const field of ['description','responsibilities','link'])if(item[field]){const node=entry.querySelectorAll(':scope > p')[p++];if(node){node.textContent=item[field];tag(node,path+'.'+field);}}
        }
      });
      const keys=key==='skills'?['core','tools','languages']:key==='extras'?['certifications','achievements','interests']:[];
      let n=0;for(const k of keys)if(String(state[key]?.[k]||'').trim()){const p=section.querySelectorAll(':scope > p')[n++];if(p){const label=p.querySelector('b')?.outerHTML||'';p.innerHTML=label+editable(`${key}.${k}`,state[key][k]);}}
    });
    page.querySelectorAll('.side-entry').forEach((e,i)=>{const item=ResumeQuality.contentItems(state,'education')[i],raw=state.education.indexOf(item);e.dataset.sideEducation=i;tag(e.querySelector('b'),`education.${raw}.school`);tag(e.querySelector('p'),`education.${raw}.degree`);dates(e.querySelector('small'),`education.${raw}`,item);});
    page.querySelectorAll('.side-entry').forEach((e,i)=>{const item=ResumeQuality.contentItems(state,'education')[i];tag(e.querySelector('.course-value'),`education.${state.education.indexOf(item)}.courses`);});
    page.querySelectorAll('.skill-line').forEach((e,i)=>{const k=['core','tools','languages'].filter(k=>String(state.skills[k]||'').trim())[i];tag(e.querySelector('p'),'skills.'+k);e.dataset.sideSkill=k;});
  }
  const originalRender=renderPreview;
  renderPreview=function(){originalRender();annotate($('resumePage'));};
  const originalPaginate=paginatePreview;
  paginatePreview=function(){
    if(state.layout.template!=='modern'){originalPaginate();return;}
    const source=$('resumePage'),side=source.querySelector('.resume-side'),main=source.querySelector('.resume-main');
    const mainNodes=[...main.children],sideNodes=[...side.children];main.replaceChildren();side.replaceChildren();
    const pages=[source];
    const getPage=n=>{if(!pages[n]){const p=document.createElement('article');p.className=source.className;p.style.cssText=source.style.cssText;p.setAttribute('aria-label',`简历实时预览 第 ${n+1} 页`);p.innerHTML='<aside class="resume-side"></aside><div class="resume-main"></div>';$('resumeStack').append(p);pages.push(p);}return pages[n];};
    for(const [selector,nodes] of [['.resume-main',mainNodes],['.resume-side',sideNodes]]){
      let number=0;
      for(const node of nodes){
        const isSection=node.matches('.resume-section'),isSide=node.matches('.side-block');
        const entries=isSection?[...node.querySelectorAll(':scope > .entry')]:isSide?[...node.children].filter(e=>!e.matches('h3')):[];
        if(!entries.length){let target=getPage(number).querySelector(selector);target.append(node);if(!columnFits(target)&&target.children.length>1){node.remove();target=getPage(++number).querySelector(selector);target.append(node);}continue;}
        let shell=null;
        for(const entry of entries){
          let target=getPage(number).querySelector(selector);
          const makeShell=()=>{const s=node.cloneNode(false);const h=node.querySelector(':scope > h2,:scope > h3');if(h)s.append(h.cloneNode(true));target.append(s);return s;};
          if(!shell)shell=makeShell();shell.append(entry);
          if(!columnFits(target)){
            entry.remove();if(shell.children.length===1)shell.remove();
            // Do not create an empty page when a single record exceeds A4.
            if(target.children.length){target=getPage(++number).querySelector(selector);shell=makeShell();}else if(!shell.isConnected)shell=makeShell();
            shell.append(entry);
          }
        }
      }
    }
    source.dataset.pageCount=String(pages.length);
    for(const p of pages)if([...p.children].some(c=>!columnFits(c))){source.dataset.oversized='true';p.classList.add('expanded-preview');p.style.height='auto';}
    applyZoom();updatePageStatus();
  };
  function columnFits(column){const page=column.closest('.resume-page'),scale=page.getBoundingClientRect().width/page.offsetWidth||1;const bottom=page.getBoundingClientRect().bottom-(parseFloat(getComputedStyle(page).paddingBottom)+parseFloat(getComputedStyle(column).paddingBottom))*scale;return [...column.children].every(n=>n.getBoundingClientRect().bottom<=bottom-2*scale);}
  const originalMeasure=measureWordLayout;
  measureWordLayout=function(){
    const result=originalMeasure();const page=$('resumePage'),contact=page.querySelector('.single-contact');
    if(contact){const scale=page.getBoundingClientRect().width/page.offsetWidth||1,origin=contact.getBoundingClientRect();result.header={contactRows:[...contact.querySelectorAll('.contact-row')].filter(r=>r.children.length).map(row=>[...row.children].map(e=>({text:e.textContent,x:(e.getBoundingClientRect().x-origin.x)/scale})))};}
    if(state.layout.template==='modern'&&page.dataset.oversized!=='true')result.modernPages=[...$('resumeStack').children].map(p=>({main:[...p.querySelectorAll('.resume-main > .resume-section')].map(s=>({key:s.dataset.resumeSection,indices:[...s.querySelectorAll(':scope > .entry')].map(e=>Number(e.dataset.recordIndex))})),side:{photo:!!p.querySelector('.resume-side > .resume-photo,.resume-side > .resume-photo-placeholder'),contact:[...p.querySelectorAll('.personal-details [data-edit-path]')].map(e=>e.dataset.editPath.split('.').at(-1)),education:[...p.querySelectorAll('[data-side-education]')].map(e=>Number(e.dataset.sideEducation)),skills:[...p.querySelectorAll('[data-side-skill]')].map(e=>e.dataset.sideSkill)}}));
    if(state.layout.template!=='modern'&&page.dataset.oversized!=='true')result.singlePages=[...$('resumeStack').children].map(p=>[...p.querySelectorAll(':scope > .resume-section')].map(s=>({key:s.dataset.resumeSection,indices:[...s.querySelectorAll(':scope > .entry')].map(e=>Number(e.dataset.recordIndex))})));
    return result;
  };
  let editing=null;
  document.addEventListener('focusin',event=>{const e=event.target.closest('[data-edit-path]');if(!e)return;editing={element:e,path:e.dataset.editPath,before:value(e.dataset.editPath),variant:activeVariantId};});
  document.addEventListener('input',event=>{
    const e=event.target.closest('[data-edit-path]');if(!e||!editing||editing.variant!==activeVariantId)return;
    if(!editing.changed){pushHistory();editing.changed=true;}
    const text=e.innerText??(e.tagName==='UL'&&e.children.length?[...e.children].map(n=>n.textContent).join('\n'):e.textContent);
    setPath(e.dataset.editPath,text.replace(/\u00a0/g,' '));scheduleSave();
    const input=$('editorPane').querySelector(`[data-path="${e.dataset.editPath}"]`);if(input)input.value=text;
  });
  document.addEventListener('focusout',event=>{if(event.target.matches('[data-edit-path]')){editing=null;renderPreview();renderEditor();}});
  document.addEventListener('keydown',event=>{const e=event.target.closest('[data-edit-path]');if(!e)return;if(event.key==='Escape'){event.preventDefault();if(editing){setPath(editing.path,editing.before);scheduleSave();}e.blur();}else if(event.key==='Enter'&&!event.shiftKey&&e.tagName!=='UL'){event.preventDefault();e.blur();}});
  document.addEventListener('paste',event=>{const e=event.target.closest('[data-edit-path]');if(!e)return;event.preventDefault();document.execCommand('insertText',false,event.clipboardData.getData('text/plain'));});
  const hint=document.createElement('span');hint.className='preview-edit-hint';hint.textContent='点击简历文字直接编辑';hint.title='修改自动保存；Enter 完成，Esc 取消本次修改；长段落可用 Shift+Enter 换行。';document.querySelector('.canvas-toolbar')?.append(hint);
})();
