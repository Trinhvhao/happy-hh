import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:5174/');await page.waitForFunction(()=>document.querySelector('#scene').dataset.ready==='true',{},{timeout:60000});
 assert.equal(await page.locator('#scene').getAttribute('data-audience'),'84');assert.equal(await page.locator('#scene').getAttribute('data-led-panels'),'8');
 await page.screenshot({path:'/tmp/birthday-led-stage.png'});
 await page.locator('.more-tools summary').click();await page.click('#effects-button');const frozen=await page.locator('#scene').getAttribute('data-show-time');await page.waitForTimeout(400);assert.equal(await page.locator('#scene').getAttribute('data-show-time'),frozen,'Effects pause');
 await page.click('#effects-button');await page.waitForFunction(t=>Number(document.querySelector('#scene').dataset.showTime)>Number(t),frozen);
 await page.mouse.move(1000,450);await page.mouse.down();await page.mouse.move(372,420,{steps:12});await page.mouse.up();await page.waitForTimeout(1000);await page.screenshot({path:'/tmp/birthday-audience.png'});
 const calls=Number(await page.locator('#scene').getAttribute('data-draw-calls'));assert.ok(calls<110,'Audience is batched rather than hundreds of draw calls');
 await page.setViewportSize({width:320,height:740});await page.screenshot({path:'/tmp/birthday-show-mobile.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);console.log('PASS: 84 audience, 8 LED panels, pause/resume, 320px layout, no WebGL/browser errors. Draw calls:',calls);
}finally{await browser.close()}
