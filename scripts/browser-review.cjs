const {spawn}=require('node:child_process');
const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const chromiumBinary=require('@sparticuz/chromium').default;
(async()=>{let server,browser;try{
 server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'4109',DATA_DIR:'/tmp/atlas-browser-review'}});await new Promise(r=>server.stdout.once('data',()=>setTimeout(r,300)));
 browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),headless:true,args:chromiumBinary.args});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://localhost:4109');await page.fill('#j-name','Atlas review');await page.click('#j-create');await page.waitForTimeout(1000);
 await page.evaluate(()=>{document.querySelector('#sg-env').value='fabricas';document.querySelector('#sg-open').click()});await page.waitForTimeout(1000);
 await page.screenshot({path:'review/browser-desktop.png'});
 console.log('cards',await page.locator('.atlas-card').count(),'errors',errors);
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'review/browser-mobile.png'});
 console.log('mobile body',await page.evaluate(()=>({width:document.body.scrollWidth,viewport:innerWidth})));
 if(errors.length)process.exitCode=1;
 }finally{if(browser)await browser.close();if(server)server.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
