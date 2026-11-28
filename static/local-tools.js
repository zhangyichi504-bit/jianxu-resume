/* Local editor helpers. No network services or external model calls. */
(() => {
  const originalDesign=renderDesignPanel;
  renderDesignPanel=function(){const search=`<div class="local-template-tools"><label for="templateSearch">查找模板</label><input id="templateSearch" type="search" placeholder="输入：单栏、科研、商务…" autocomplete="off"><p id="templateSearchStatus" role="status">保留全部 ${TEMPLATE_OPTIONS.length} 套模板</p></div>`;return originalDesign().replace('<div class="template-group">',search+'<div class="template-group">');};
  document.addEventListener('input',event=>{
    if(event.target.id!=='templateSearch')return;
    const query=event.target.value.trim().toLowerCase();let count=0;
    document.querySelectorAll('button[data-template]').forEach(card=>{const match=!query||(card.textContent+' '+card.title).toLowerCase().includes(query);card.hidden=!match;if(match)count++;});
    document.querySelectorAll('.template-group').forEach(group=>group.hidden=![...group.querySelectorAll('[data-template]')].some(card=>!card.hidden));
    $('templateSearchStatus').textContent=count?`${count} 套匹配模板；清空搜索可显示全部`:'没有匹配模板，请换个关键词';
  });
  document.addEventListener('click',event=>{
    const copy=event.target.closest('[data-duplicate-item]');
    if(copy){const key=copy.dataset.duplicateItem,index=Number(copy.dataset.index);if(!REPEATERS[key]||!state[key][index])return;if(state[key].length>=10)return showToast('每个模块最多10条，请先整理已有内容');pushHistory();state[key].splice(index+1,0,clone(state[key][index]));commitChange(true);showToast('已复制，可修改新条目；也可以撤销');return;}
    const sort=event.target.closest('[data-sort-items]');
    if(sort){const key=sort.dataset.sortItems;if(!REPEATERS[key])return;const entries=state[key];if(entries.length<2)return showToast('至少有两条经历才能排序');const stamp=item=>{const text=String(item.endDate||item.date||item.startDate||'').trim();if(/至今|现在|present/i.test(text))return Infinity;const m=text.match(/^(\d{4})(?:[.\-/年](\d{1,2}))?/);return m?Number(m[1])*12+Math.min(12,Math.max(1,Number(m[2]||1))):-Infinity;};const sorted=[...entries].sort((a,b)=>{const x=stamp(a),y=stamp(b);return x===y?0:y>x?1:-1;});if(sorted.every((item,i)=>item===entries[i]))return showToast('已经按时间从近到远排列');pushHistory();state[key]=sorted;commitChange(true);showToast('已按时间排序，无日期的条目放在末尾；可撤销');}
  });
  document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();$('saveBtn').click();}});
  // Preserve the existing startup and data migration flow.
  if(typeof state!=='undefined'&&state&&activeRightTab==='design')renderRightPanel();
})();
