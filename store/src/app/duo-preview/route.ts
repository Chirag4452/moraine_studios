import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== "development" || process.env.MORAINE_LOCAL_DEV !== "1") {
    return new Response(null, { status: 404 });
  }
  const frame = new URL(request.url).searchParams.get("frame");
  if (frame === "rail") {
    const file = path.resolve(process.cwd(), "src/app/duo-preview/rail.png");
    return new Response(new Uint8Array(await readFile(file)), { headers: { "Content-Type": "image/png" } });
  }
  if (frame === "cover" || frame === "inner") {
    const pose = frame === "cover" ? "Outer Closed Portrait" : "Inner Open Landscape";
    const file = path.resolve(process.cwd(), "../Bezel-iPhone-Duo/PNG", "iPhone Duo - Night Sky - " + pose + ".png");
    return new Response(new Uint8Array(await readFile(file)), { headers: { "Content-Type": "image/png" } });
  }
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Moraine Studio · Duo</title>
<style>
body{margin:0;background:#e6e5e7;overflow:hidden;overscroll-behavior:none}
main{position:absolute;left:50%;top:50%;transform-origin:center}
img,section,iframe{position:absolute}
img{inset:0;width:100%;height:100%;pointer-events:none}
section{background:white;overflow:hidden}
iframe{left:0;top:0;border:0;transform-origin:0 0}
aside{position:absolute;inset:0 auto auto 0;width:466px;height:678px;transform:scale(3);transform-origin:top left;pointer-events:none;font:16px system-ui;color:#191919}
aside{background:url("?frame=rail") right top / 84px 678px no-repeat}
.address{display:flex;align-items:center;border:1px solid #ddd9;box-shadow:0 4px 18px #0001;background:#fafafaaf;border-radius:32px}
.address{position:absolute;bottom:32px;left:26px;width:328px;height:50px;justify-content:space-around;backdrop-filter:blur(14px)}
</style></head><body>
<main><section><iframe title="Moraine storefront"></iframe><aside aria-hidden="true">
<div class="address"><span>☰</span>localhost<span>↻</span></div>
</aside></section>
<img src="?frame=cover" alt=""><img src="?frame=inner" alt="" hidden></main>
<script>
const device=document.querySelector('main'), screenBox=document.querySelector('section');
const page=document.querySelector('iframe'), [cover,inner]=document.images;
let expanded=false;
function layout(){
  // Screen rectangles from the wallpaper renderer, in original bezel pixels.
  const [w,h,x,y,sw,sh]=expanded?[3093,2247,120,120,2853,2007]:[1574,2194,88,80,1398,2034];
  const fit=Math.min(innerWidth*.96/3093,innerHeight*.96/2247);
  device.style.cssText='width:'+w+'px;height:'+h+'px;transform:translate(-50%,-50%) scale('+fit+')';
  screenBox.style.cssText='left:'+x+'px;top:'+y+'px;width:'+sw+'px;height:'+sh+'px;border-radius:'+
    (expanded?'160px':'12px 180px 180px 12px');
  // Keep Safari's layout widths, leaving the cover rail to Safari.
  const width=expanded?951:382;
  const factor=3;
  document.querySelector("aside").hidden=expanded;
  page.style.width=width+'px';
  page.style.height=Math.ceil(sh/factor)+'px';
  page.style.transform='scale('+factor+')';
  cover.hidden=expanded;inner.hidden=!expanded;
}
function change(next){
  if(next!==expanded){expanded=next;layout()}
}
function wheel(e){
  if(e.ctrlKey || Math.abs(e.deltaY)<=Math.abs(e.deltaX)) return;
  if(e.deltaY<0 && (e.currentTarget===window || page.contentWindow.scrollY<=0)) change(true);
  else if(e.currentTarget===window) change(false);
}
function key(e){
  if(e.target.closest?.('input,textarea,select,[contenteditable]')) return;
  if(e.key==='ArrowUp') change(true);
  if(e.key==='Escape' && !e.defaultPrevented) change(false);
}
function listen(win){
  win.addEventListener('wheel',wheel,{passive:true});
  win.addEventListener('keydown',key);
}
listen(window);
let attached;
function attach(){
  const doc=page.contentDocument;
  if(!doc?.head || doc===attached || doc.URL==="about:blank") return;
  attached=doc;
  const style=doc.createElement('style');
  style.textContent='html, body { scrollbar-width:none } html::-webkit-scrollbar, body::-webkit-scrollbar { display:none }';
  style.textContent+='@media(max-width:500px){body{padding-bottom:96px}.product-actions{bottom:88px}}';
  doc.head.appendChild(style);
  const syncBar=()=>{document.querySelector('.address').style.visibility=
    page.contentWindow.scrollY>20 || doc.querySelector('input:focus, [role="dialog"]') ? 'hidden':'visible'};
  page.contentWindow.addEventListener('scroll',syncBar);
  doc.addEventListener('focusin',syncBar);
  doc.addEventListener('focusout',syncBar);
  syncBar();
  listen(page.contentWindow);
};
page.onload=attach;
// Bind before image downloads finish, so the first scroll works too.
const ready=setInterval(()=>{attach();if(attached) clearInterval(ready)},50);
window.onresize=layout;
layout();
page.src='/collections/wallpapers';
</script></body></html>`, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": "frame-ancestors 'none'; frame-src 'self'" },
  });
}
