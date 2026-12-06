// usage: (npm pack @fontsource/ibm-plex-sans-arabic @fontsource/montserrat, unpack into fonts/) node scripts/text-layers.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const ROOT=path.join(__dirname,'..');
const font=p=>'data:font/woff2;base64,'+fs.readFileSync(path.join(ROOT,'fonts',p)).toString('base64');
const css=`
@font-face{font-family:Plex;font-weight:600;src:url(${font('ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2')});unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F;}
@font-face{font-family:Plex;font-weight:600;src:url(${font('ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-600-normal.woff2')});unicode-range:U+0000-00FF;}
@font-face{font-family:Plex;font-weight:500;src:url(${font('ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-500-normal.woff2')});unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F;}
@font-face{font-family:Plex;font-weight:500;src:url(${font('ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-500-normal.woff2')});unicode-range:U+0000-00FF;}
@font-face{font-family:Mont;font-weight:500;src:url(${font('montserrat/files/montserrat-latin-500-normal.woff2')});}
@font-face{font-family:Mont;font-weight:600;src:url(${font('montserrat/files/montserrat-latin-600-normal.woff2')});}
html,body{margin:0;width:1080px;height:1920px;background:transparent;overflow:hidden}
.l{position:absolute;left:0;right:0;text-align:center;white-space:nowrap}
.ar{font-family:Plex;font-weight:600;font-size:64px;direction:rtl;
  background:linear-gradient(100deg,#D4A24C 0%,#F3D27A 50%,#D4A24C 100%);-webkit-background-clip:text;color:transparent;
  filter:drop-shadow(0 2px 10px rgba(0,0,0,.55))}
.en{font-family:Mont;font-weight:500;font-size:34px;letter-spacing:3px;color:#F5F1E8;text-shadow:0 2px 10px rgba(0,0,0,.6)}
.rule{position:absolute;left:470px;width:140px;height:2px;background:linear-gradient(90deg,transparent,#E9C36A,transparent)}
.wm-ar{font-family:Plex;font-weight:600;font-size:58px;direction:rtl;color:#F3D27A;text-shadow:0 2px 12px rgba(0,0,0,.5)}
.wm-en{font-family:Mont;font-weight:600;font-size:28px;letter-spacing:9px;color:#F5F1E8;text-shadow:0 2px 12px rgba(0,0,0,.5);padding-left:9px}
`;
const layers={
  ar:`<div class="l ar" style="top:1268px">ميران جولد في SVS مصر 2026</div>`,
  rule:`<div class="rule" style="top:1392px"></div>`,
  en:`<div class="l en" style="top:1418px">Miran Gold at SVS Egypt 2026</div>`,
  wm_ar:`<div class="l wm-ar" style="top:1110px">ميران جولد</div>`,
  wm_en:`<div class="l wm-en" style="top:1210px">MIRAN GOLD</div>`,
};
(async()=>{
  const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
  for(const [k,h] of Object.entries(layers)){
    await p.setContent(`<html><head><style>${css}</style></head><body>${h}</body></html>`);
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
    await p.screenshot({path:path.join(ROOT,'layers',`${k}.png`),omitBackground:true});
  }
  await b.close();
})();
