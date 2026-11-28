// Browser edition only: an API-shaped adapter with no network fallback.
const webDB = new Promise((resolve,reject)=>{
  const req=indexedDB.open("jianxu-web-v1",1);
  req.onupgradeneeded=()=>{req.result.createObjectStore("docs");};
  req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
});
async function record(key,update){
  const db=await webDB;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("docs",update?"readwrite":"readonly");
    const store=tx.objectStore("docs");const read=store.get(key);let result,reason;
    read.onsuccess=()=>{try{result=read.result;if(update){result=update(result);store.put(result,key);}}
      catch(e){reason=e;tx.abort();}};
    tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(reason||tx.error);tx.onerror=()=>reject(tx.error);
  });
}
async function webWord(){
  const d=window.docx,children=[];
  const page=document.querySelector("#resumePage");
  const photo=page.querySelector("img");
  if(photo && photo.src.startsWith("data:image/")){
    await photo.decode();
    const c=document.createElement("canvas");c.width=128;c.height=160;
    const ctx=c.getContext("2d"),scale=Math.max(c.width/photo.naturalWidth,c.height/photo.naturalHeight);
    ctx.drawImage(photo,(128-photo.naturalWidth*scale)/2,(160-photo.naturalHeight*scale)/2,photo.naturalWidth*scale,photo.naturalHeight*scale);
    children.push(new d.Paragraph({alignment:d.AlignmentType.RIGHT,children:[new d.ImageRun({data:Uint8Array.from(atob(c.toDataURL().split(",")[1]),s=>s.charCodeAt(0)),type:"png",transformation:{width:64,height:80}})]}));
  }
  let runs=[];
  function flush(){if(runs.length){children.push(new d.Paragraph({children:runs,spacing:{after:55}}));runs=[];}}
  function walk(el){
    if(el.nodeType===3){const t=el.textContent;if(!t.trim())return;const s=getComputedStyle(el.parentElement);
      runs.push(new d.TextRun({text:t+" ",bold:Number(s.fontWeight)>=600,size:Math.max(13,Math.round(parseFloat(s.fontSize)*1.5)),font:s.fontFamily.split(",")[0].replace(/["']/g,"")}));return;}
    if(el.nodeType!==1||el.matches("button,img,[hidden]")||!el.getClientRects().length)return;
    const block=!["inline","inline-block"].includes(getComputedStyle(el).display);
    if(block||el.tagName==="BR")flush();
    if(el.tagName==="LI")runs.push(new d.TextRun("• "));
    for(const child of el.childNodes)walk(child);
    if(block)flush();
  }
  document.querySelectorAll("#resumeStack .resume-page").forEach(walk);flush();
  const margin=Math.round(state.layout.margin*56.69);
  return d.Packer.toBlob(new d.Document({sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:margin,right:margin,bottom:margin,left:margin}}},children}]}));
}
async function webRequest(path,options={}){
  const url=new URL(path,"https://local.invalid"),p=url.pathname;
  const body=options.body?JSON.parse(options.body):null;
  try{
    if(p==="/api/resume")return Response.json({});
    if(p==="/api/workspace"){
      const workspace=await record("workspace",body?old=>{
        if((old?.revision||0)!==body.revision)throw Error("版本冲突");
        return {...body,revision:body.revision+1};
      }:null);
      return Response.json({workspace:workspace||null,revision:workspace?.revision||0});
    }
    if(p==="/api/history"){
      const key="history:"+(body?.variantId||url.searchParams.get("variantId"));
      const history=await record(key,body?old=>{
        if(old?.length>=30)throw Error("已达 30 个恢复节点，请导出备份");
        return [{...body,id:crypto.randomUUID(),createdAt:new Date().toISOString()},...(old||[])];
      }:null)||[];
      const id=url.searchParams.get("id");return Response.json({history:id?history.find(x=>x.id===id):history});
    }
    if(p==="/api/validate-resume")return Response.json({resume:ensureStateShape(body)});
    if(p==="/api/export" && url.searchParams.get("format")==="docx")return new Response(await webWord());
    throw Error("不支持此操作");
  }catch(e){return Response.json({error:e.message||"浏览器存储不可用"},{status:e.message==="版本冲突"?409:400});}
}
