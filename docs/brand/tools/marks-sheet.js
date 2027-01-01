const { chromium } = require('playwright'); const fs=require('fs');
const D=process.argv[2]; const m=n=>`<img src="file://${D}marks/${n}" style="max-width:100%;height:auto">`;
const html=`<html><body style="margin:0;font:14px sans-serif;background:#ddd">
<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px">
<div style="background:#F5EFE4;padding:16px">${m('ags-lockup-horizontal.svg')}</div><div style="background:#141638;padding:16px">${m('ags-lockup-horizontal-dark.svg')}</div>
<div style="background:#F5EFE4;padding:16px">${m('ags-lockup-compact.svg')}</div><div style="background:#141638;padding:16px">${m('ags-lockup-compact-dark.svg')}</div>
<div style="background:#F5EFE4;padding:16px;width:60%">${m('ags-lockup-stacked.svg')}</div><div style="background:#141638;padding:16px;width:60%">${m('ags-lockup-stacked-dark.svg')}</div>
<div style="background:#F5EFE4;padding:16px;display:flex;gap:16px;align-items:center"><img src="file://${D}marks/ags-avatar-lime.svg" width="160"><img src="file://${D}marks/ags-avatar-lime.svg" width="96"><img src="file://${D}marks/ags-avatar-lime.svg" width="40"><img src="file://${D}marks/ags-avatar-ink.svg" width="160"><img src="file://${D}marks/ags-avatar-ink.svg" width="96"><img src="file://${D}marks/ags-avatar-ink.svg" width="40"></div>
<div style="background:#fff;padding:16px;display:flex;gap:16px;align-items:center"><span>40px on white:</span><img src="file://${D}marks/ags-avatar-lime.svg" width="40"><img src="file://${D}marks/ags-avatar-ink.svg" width="40"><span>32px:</span><img src="file://${D}marks/ags-avatar-lime.svg" width="32"><img src="file://${D}marks/ags-avatar-ink.svg" width="32"></div>
</div></body></html>`;
fs.writeFileSync(D+'tools/marks-sheet.html',html);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900},deviceScaleFactor:1});await p.goto('file://'+D+'tools/marks-sheet.html');await p.waitForTimeout(300);await p.screenshot({path:D+'tools/marks-sheet.png',fullPage:true});await b.close();})();
