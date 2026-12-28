// Zweiter Schritt der Tablet-Bilder für Google Play, siehe play-tablet.py
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const TMP='/tmp/m/tab/',OUT='store/screenshots/play-tablet/de-DE/',b64=(p,m)=>`data:${m};base64,`+fs.readFileSync(p).toString('base64');
(async()=>{const jobs=JSON.parse(fs.readFileSync(TMP+'jobs.json'));fs.mkdirSync(OUT,{recursive:true});
const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),p=await b.newPage({viewport:{width:1440,height:2560}});
const F=w=>b64(`www/fonts/space-grotesk-latin-${w}-normal.woff2`,'font/woff2');
for(const j of jobs){const W=1290,H=Math.round(W*j.h/j.w),hl=s=>s.replace(/\*(.+?)\*/g,'<b>$1</b>');
await p.setContent(`<style>@font-face{font-family:G;font-weight:700;src:url(${F(700)})}@font-face{font-family:G;font-weight:500;src:url(${F(500)})}
*{margin:0;box-sizing:border-box}body{width:1440px;height:2560px;overflow:hidden;position:relative;font-family:G;color:#fff;text-align:center;background:linear-gradient(165deg,${j.c1},${j.c2})}
i{position:absolute;border-radius:50%;background:#ffffff1c}s{position:absolute;color:#ffd23f;opacity:.75;text-decoration:none;font-size:90px;line-height:1}
h1{position:absolute;left:40px;right:40px;top:92px;font-size:158px;line-height:1.02;letter-spacing:-5px;font-weight:700;text-shadow:0 9px 0 #1d1140}h1 b{color:#ffc93c}
p{position:absolute;left:40px;right:40px;top:450px;font-size:54px;font-weight:500;text-shadow:0 3px 0 #1d114066}
#t{position:absolute;left:${(1440-W)/2-24}px;top:${2560-H-24-24-74}px;width:${W+48}px;height:${H+48}px;background:#1d1140;border-radius:78px;padding:24px;box-shadow:0 0 0 12px #ffffff59,0 34px 0 6px #1d114059}
#t img{width:${W}px;height:${H}px;border-radius:54px;display:block}</style>
<i style="left:-190px;top:820px;width:460px;height:460px"></i><i style="right:-150px;top:240px;width:420px;height:420px"></i><i style="right:-120px;bottom:-120px;width:520px;height:520px"></i>
<s style="left:70px;top:90px;rotate:-12deg">★</s><s style="right:110px;top:570px;font-size:70px;rotate:14deg">★</s>
<h1>${hl(j.t[0])}<br>${hl(j.t[1])}</h1><p>${j.t[2]}</p><div id=t><img src="${b64(TMP+j.k+'.png','image/png')}"></div>`);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
await p.screenshot({path:`${OUT}tablet-${String(j.n).padStart(2,'0')}-${j.k.slice(3)}.jpg`,type:'jpeg',quality:92});}
await b.close()})();
