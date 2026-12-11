import { chromium } from 'playwright';
export async function open(vp={width:1280,height:720}, extra={}) {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: vp, ...extra });
  const p = await ctx.newPage();
  p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')p.errs.push(m.text())});
  await p.goto('http://localhost:5602/'+(extra.q||''), { waitUntil:'domcontentloaded', timeout:90000 });
  await p.waitForTimeout(6000);
  return { b, p };
}
export const txt = p => p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | ').slice(0,900));
