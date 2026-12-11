import http from 'http'; import fs from 'fs';
import { chromium } from 'playwright';
const [name,port,size,touch,q]=[process.argv[2],+process.argv[3],process.argv[4],process.argv[5]==='1',process.argv[6]||''];
const [w,h]=size.split('x').map(Number);
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport:{width:w,height:h}, hasTouch:touch, isMobile:touch&&w<500, locale:'pt-BR' });
const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
const t0=Date.now(); let n=0; fs.mkdirSync(name,{recursive:true});
await p.goto('http://localhost:5602/'+q,{waitUntil:'domcontentloaded',timeout:90000}); await p.waitForTimeout(6000);
const txt=()=>p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | ').slice(0,700));
async function act(a){
  if(a.c) touch? await p.touchscreen.tap(a.c[0],a.c[1]) : await p.mouse.click(a.c[0],a.c[1]);
  else if(a.hold){ await p.mouse.move(a.hold[0],a.hold[1]); await p.mouse.down(); await p.waitForTimeout(a.hold[2]); await p.mouse.up(); }
  else if(a.k) await p.keyboard.press(a.k);
  else if(a.btn) await p.click(`button[aria-label="${a.btn}"]`);
  else if(a.t) await p.getByText(a.t).first().click({timeout:3000});
  else if(a.drag) { await p.mouse.move(...a.drag[0]); await p.mouse.down(); await p.mouse.move(...a.drag[1],{steps:8}); await p.mouse.up(); }
  else if(a.js) return await p.evaluate(a.js);
  await p.waitForTimeout(a.w??1200);
}
http.createServer(async (req,res)=>{
  let body=''; for await (const c of req) body+=c; let out='';
  try{
    const acts=body?JSON.parse(body):[]; for(const a of acts){ const r=await act(a); if(r!==undefined) out+='js:'+JSON.stringify(r)+'\n'; }
    const f=`${name}/s${String(++n).padStart(3,'0')}.png`; await p.screenshot({path:f});
    const line=`[t+${Math.round((Date.now()-t0)/1000)}s] ${f} :: ${await txt()}`; fs.appendFileSync(`${name}/log.txt`,line+'\n'+JSON.stringify(acts)+'\n'); out+=line+(errs.length?'\nERRS '+errs.slice(-2):'');
  }catch(e){ out='ERR '+e.message.slice(0,200);} res.end(out);
}).listen(port); console.log('ready');
