import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const R=process.cwd(); const { chromium } = createRequire(R+'/package.json')('playwright');
const [,, formato='em-pe', filtro='.', cpu='4'] = process.argv;
const s=spawn('node',['scripts/ops/sessao-teste.mjs'],{cwd:R}); await new Promise((r,j)=>{s.stdout.on('data',d=>/pronto/.test(d)&&r());setTimeout(()=>j('sem sessao'),30000)});
const j=await (await fetch('http://127.0.0.1:8767/')).json();
const nav=await chromium.launch({channel:'chrome',headless:!process.env.TELA,args:['--autoplay-policy=no-user-gesture-required']});
const p=await nav.newPage({viewport:{width:393,height:740},deviceScaleFactor:2});
await p.addInitScript(()=>{ const E=window.__E={on:false,s:{},n:0,gaps:[],c:{},last:0,sk:{}};
 const nome=v=>(v.currentSrc||v.src||'').split('/').pop().split('?')[0];
 const ver=v=>{ if(!v.__m){v.__m=-2; const f=(_,m)=>{v.__m=m.mediaTime;v.requestVideoFrameCallback(f)}; v.requestVideoFrameCallback(f);} if(!E.on)return;
  const k=nome(v),t=performance.now(),a=E.s[k]??={des:0,quadros:0,trava:0,t:0,d:0,m:null,ini:0}; a.des++; if(a.t&&t-a.t<400)a.d+=t-a.t; if(a.m!==v.__m||t-a.t>400){a.quadros++;a.m=v.__m;a.ini=t}else a.trava=Math.max(a.trava,t-a.ini); a.t=t;};
 const di=CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage=function(...a){ if(a[0] instanceof HTMLVideoElement&&!this.canvas.isConnected)ver(a[0]); if(E.on&&this.canvas.dataset?.testid==='previa-ao-vivo'&&a.length===3){const t=performance.now();if(E.last)E.gaps.push(t-E.last);E.last=t;E.n++} if(!E.on)return di.apply(this,a); const t0=performance.now(),o=di.apply(this,a),d=performance.now()-t0,i=a[0],w=i.videoWidth||i.naturalWidth||i.width,h=i.videoHeight||i.naturalHeight||i.height;
  const k=(i.tagName||i.constructor.name)[0]+' '+(i.currentSrc?String(i.currentSrc).split('/').pop().slice(0,28):'')+' '+w+'x'+h+' em '+this.canvas.width+(this.filter!=='none'&&this.filter?' F:'+this.filter.slice(0,30):'')+(this.shadowBlur?' S':'')+(w===270&&h===480?' @'+String(new Error().stack).split('\n').slice(2,4).map(x=>x.trim().split(' ')[1]+(x.match(/:\d+:\d+\)?$/)||[''])[0]).join('<'):'')+(this.globalCompositeOperation!=='source-over'?' '+this.globalCompositeOperation:''),c=E.c[k]??=[0,0];c[0]+=d;c[1]++; return o};
 for(const G of [WebGLRenderingContext,window.WebGL2RenderingContext]){if(!G)continue;const x=G.prototype.texImage2D;G.prototype.texImage2D=function(...a){const l=a.at(-1);if(l instanceof HTMLVideoElement)ver(l);return x.apply(this,a)}}
 const d=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');Object.defineProperty(HTMLMediaElement.prototype,'currentTime',{...d,set(v){if(E.on){const k=nome(this)+(this.paused?' p':' T');E.sk[k]=(E.sk[k]||0)+1}d.set.call(this,v)}});
});
await p.goto('http://localhost:5199/',{waitUntil:'domcontentloaded'}); await p.evaluate(j=>localStorage.setItem(j.key,JSON.stringify(j.session)),j);
const cdp=await p.context().newCDPSession(p);
const url='http://localhost:5199/studio/pasta/palco-de-ofertas?tamanho='+formato;
await p.goto(url,{waitUntil:'domcontentloaded'}); await p.waitForSelector('[data-testid=modelo-para-escolher]',{timeout:90000});
const nomes=(await p.$$eval('[data-testid=modelo-para-escolher]',l=>l.map(e=>e.innerText.split('\n')[0]))).filter(n=>new RegExp(filtro,'i').test(n));
for(const n of nomes){ try{
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
 await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(/rascunho/.test(k))localStorage.removeItem(k)});
 await p.goto(url,{waitUntil:'domcontentloaded'}); await p.waitForSelector('[data-testid=modelo-para-escolher]',{timeout:60000});
 await p.locator('[data-testid=modelo-para-escolher]').filter({hasText:n}).locator('[data-testid=modelo-escolher]').first().click();
 const t0=Date.now(); await p.waitForSelector('[data-testid=previa-ao-vivo]',{timeout:60000}); const abriu=await p.waitForFunction(()=>document.querySelector('[data-testid=previa-ao-vivo]')?.width!==300,null,{timeout:60000}).then(()=>((Date.now()-t0)/1000).toFixed(1)+'s',()=>'NUNCA'); await p.waitForTimeout(1500);
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:+cpu});
 if(process.env.PERFIL){await cdp.send('Profiler.enable');await cdp.send('Profiler.start')}
 const r=await p.evaluate(async()=>{const E=window.__E;E.on=true;let raf=0,vivo=true;const rf=()=>{raf++;vivo&&requestAnimationFrame(rf)};rf();const tocam=[...document.querySelectorAll('video')].filter(v=>!v.paused).length,anim=document.getAnimations().filter(a=>a.playState==='running').map(a=>(a.animationName||a.transitionProperty)+':'+(a.effect?.target?.className+'').slice(0,40)).slice(0,6);await new Promise(r=>setTimeout(r,16000));E.on=false;vivo=false;const g=E.gaps.sort((a,b)=>a-b);const c=document.querySelector('[data-testid=previa-ao-vivo]');
  return {raf:+(raf/16).toFixed(1),tocam,anim,q:new URLSearchParams(location.search).get('video'),tam:c.width+'x'+c.height,fps:+(E.n/16).toFixed(1),p95:Math.round(g[Math.floor(g.length*.95)]),max:Math.round(g.at(-1)),ef:Object.fromEntries(Object.entries(E.s).map(([k,a])=>[k,`${Math.round(a.d)}ms ${a.quadros}q/${a.des}d trava${Math.round(a.trava)}`])),seek:E.sk,custo:Object.entries(E.c).sort((a,b)=>b[1][0]-a[1][0]).slice(0,14).map(([k,v])=>Math.round(v[0])+'ms '+v[1]+'x '+k)}});
 if(process.env.CUSTO)console.log(r.custo.join('\n')); delete r.custo;
 if(process.env.PERFIL){const {profile:q}=await cdp.send('Profiler.stop');const dt=q.timeDeltas,h={};q.samples.forEach((id,i)=>h[id]=(h[id]||0)+dt[i]);const f={};q.nodes.forEach(n=>{const k=n.callFrame.functionName+'@'+n.callFrame.url.split('/').pop().split('?')[0]+':'+n.callFrame.lineNumber;f[k]=(f[k]||0)+(h[n.id]||0)});console.log(Object.entries(f).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>Math.round(v/1000)+'ms '+k).join('\n'))}
 console.log(n,'abriu',abriu,JSON.stringify(r)); if(process.env.FOTO)await p.screenshot({path:process.env.FOTO+'-'+n.replace(/\W/g,'_')+'.png'});
 }catch(e){console.log(n,'ERRO',String(e).slice(0,200))} }
await nav.close(); s.kill(); process.exit(0);
