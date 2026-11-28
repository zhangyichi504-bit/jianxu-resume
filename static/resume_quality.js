(function(root){
  const contentFields={education:['school','degree','startDate','endDate','courses','details'],experience:['company','role','startDate','endDate','location','highlights'],campus:['organization','role','startDate','endDate','location','highlights','activityName'],research:['title','date','status','description'],projects:['name','role','tech','link','startDate','endDate','description','responsibilities','highlights']};
  function hasContent(item,section){return (contentFields[section]||[]).some(key=>String(item?.[key]||'').trim());}
  function contentItems(resume,section){return (resume[section]||[]).filter(item=>hasContent(item,section));}
  function fingerprint(resume){
    const content = {};
    for(const key of ['basics','education','experience','campus','research','projects','skills','extras','layout']) content[key] = resume[key];
    const text=JSON.stringify(content); let hash=2166136261;
    for(let i=0;i<text.length;i++) hash=Math.imul(hash^text.charCodeAt(i),16777619);
    return (hash>>>0).toString(16);
  }
  function inspect(resume,pages=1){
    const issues=[], b=resume.basics||{}, hidden=new Set(resume.layout?.hiddenSections||[]);
    const add=(level,section,title,detail)=>issues.push({level,section,title,detail});
    if(!String(b.fullName||'').trim()) add('error','basics','姓名尚未填写','交付前填写姓名，避免出现未命名简历。');
    if(!b.phone&&!b.email) add('error','basics','缺少联系方式','电话或邮箱至少填写一项，便于招聘方联系。');
    if(b.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) add('warning','basics','邮箱格式需要核对','检查邮箱中的 @、域名和空格。');
    if(pages>1) add('note','layout',`当前预览为 ${pages} 页`,'多页不一定有问题；检查是否有短尾页和被拆开的经历，不建议一味缩小字号。');
    const low=[resume.layout?.fontSize,...Object.entries(resume.layout?.sectionFontSizes||{}).filter(([key])=>!hidden.has(key)).map(([,value])=>value)].filter(x=>Number(x)>0&&Number(x)<10.5);
    if(low.length) add('warning','layout','部分正文字号偏小','低于 10.5 px；请在 100% 预览和打印文件中检查可读性。');
    const seen=new Set();
    for(const section of ['education','experience','campus','research','projects']){
      if(hidden.has(section)) continue;
      for(const [index,item] of (resume[section]||[]).entries()){
        if(!hasContent(item,section))continue;
        const title=item.company||item.organization||item.school||item.title||item.name;
        if(!title) add('warning',section,`第 ${index+1} 条缺少名称`,'补充公司、学校、组织或项目名称。');
        const month=value=>{const m=String(value||'').match(/^(\d{4})[.\/-](\d{1,2})$/);return m&&Number(m[2])>=1&&Number(m[2])<=12?Number(m[1])*12+Number(m[2]):null;};
        const start=month(item.startDate),end=month(item.endDate);
        if(start!==null&&end!==null&&start>end) add('error',section,`${title||'该条目'}：起止时间倒置`,'结束时间早于开始时间，请核对原始资料。');
        const text=[item.highlights,item.details,item.description].filter(Boolean).join('\n');
        for(const line of text.split(/\n/).map(x=>x.trim()).filter(Boolean)){
          if(line.length>140) add('warning',section,`${title||'该条目'}：段落偏长`,'超过140字，建议按任务、行动、真实结果拆为短条目，不虚构指标。');
          if(seen.has(line)&&line.length>18) add('note',section,'发现重复描述','确认是不是同一句内容出现在多个经历中。');
          seen.add(line);
        }
        if(['experience','campus'].includes(section)&&!text.trim()) add('warning',section,`${title||'该条目'}：缺少工作内容`,'补充实际承担的工作和能确认的成果。');
      }
    }
    return issues;
  }
  const api={fingerprint,inspect,hasContent,contentItems};
  if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.ResumeQuality=api;
})(typeof window==='undefined'?globalThis:window);
