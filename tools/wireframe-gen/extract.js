const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844}});
 for(let i=1;i<=23;i++){const n=String(i).padStart(2,'0');
  await p.goto('file:///tmp/wf/screens/'+n+'.full.html'); await p.waitForTimeout(600);
  const tree=await p.evaluate(()=>{
   const root=document.querySelector('.sc-host').firstElementChild;
   function svgw(el){ if(el.nodeType===3){const t=el.textContent.trim();return t?{t}:null}
     if(el.nodeType!==1)return null; const o={tag:el.tagName,attrs:{},kids:[]};
     for(const a of el.attributes)o.attrs[a.name]=a.value;
     for(const c of el.childNodes){const w=svgw(c);if(w)o.kids.push(w)} return o;}
   function walk(el){
    if(el.nodeType===3){const t=el.textContent; return t.trim()?{t:t.replace(/\s+/g,' ')}:null;}
    if(el.nodeType!==1) return null;
    const tag=el.tagName.toLowerCase();
    if(tag==='style'||tag==='script')return null;
    const o={tag,style:{},attrs:{},kids:[]};
    for(const s of el.style) o.style[s]=el.style.getPropertyValue(s);
    for(const a of el.attributes){ if(a.name==='style'||a.name.startsWith('data-dc'))continue; o.attrs[a.name]=a.value;}
    const r=el.getBoundingClientRect(); o.bw=Math.round(r.width*10)/10; o.bh=Math.round(r.height*10)/10;
    if(tag==='svg'){o.svg=svgw(el);return o;}
    if(tag==='input'){o.ph=el.getAttribute('placeholder');o.val=el.value||'';o.checked=!!el.checked;}
    for(const c of el.childNodes){const w=walk(c); if(w)o.kids.push(w);}
    return o;}
   return walk(root);
  });
  fs.writeFileSync('/home/user/gen/trees/'+n+'.json',JSON.stringify(tree));
 }
 await b.close();})();
