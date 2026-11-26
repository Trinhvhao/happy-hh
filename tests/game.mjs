import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:640}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(process.env.GAME_URL||'http://127.0.0.1:5174/');await page.waitForFunction(()=>document.querySelector('#scene').dataset.ready==='true',{},{timeout:60000});
await page.screenshot({path:'/tmp/birthday-world.png'});
await page.locator('#scene').hover();await page.mouse.wheel(0,500);await page.waitForFunction(()=>Number(document.querySelector('#scene').dataset.zoom)>8);await page.locator('.more-tools summary').click();await page.click('#zoom-in');await page.click('#reset-camera');await page.locator('.more-tools summary').click();await page.waitForFunction(()=>Math.abs(Number(document.querySelector('#scene').dataset.zoom)-5.5)<.1);
console.log('Zoom wheel, buttons and reset: PASS; draw calls:',await page.locator('#scene').getAttribute('data-draw-calls'));
const pos=()=>page.locator('#scene').getAttribute('data-position').then(JSON.parse);
const start=await pos();await page.locator('#scene').focus();await page.keyboard.down('w');await page.waitForFunction(()=>JSON.parse(document.querySelector('#scene').dataset.position)[2]<2,{},{timeout:60000});assert.equal(await page.locator('#scene').getAttribute('data-animation'),'walk');await page.keyboard.up('w');const end=await pos();assert.ok(start[2]-end[2]>3,'Player moves beyond original small stage');
await page.keyboard.down('w');await page.keyboard.down('Shift');await page.waitForFunction(()=>document.querySelector('#scene').dataset.animation==='run');await page.keyboard.up('Shift');await page.waitForFunction(()=>document.querySelector('#scene').dataset.animation==='walk');await page.keyboard.up('w');
await page.keyboard.press('v');await page.waitForFunction(()=>document.querySelector('#scene').dataset.view==='first');assert.equal(await page.locator('#scene').getAttribute('data-view'),'first');await page.keyboard.press('v');
const count=await page.locator('#animation-select option').count();assert.equal(count,12);
for(const name of await page.locator('#animation-select option').evaluateAll(options=>options.map(o=>o.value))){await page.selectOption('#animation-select',name);await page.click('#play-animation');await page.waitForFunction(n=>document.querySelector('#scene').dataset.animation===n,name);assert.equal(await page.locator('#scene').getAttribute('data-animation'),name)}
await page.click('#stop-animation');await page.waitForFunction(()=>document.querySelector('#scene').dataset.animation==='agree');assert.equal(await page.locator('#scene').getAttribute('data-animation'),'agree');
await page.click('#wish-button');assert.ok(await page.locator('#wish-dialog').isVisible());await page.keyboard.press('Escape');assert.ok(!(await page.locator('#wish-dialog').isVisible()));
await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/birthday-world-mobile.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(errors,[]);console.log('PASS: GLB loaded, movement, both cameras, all 12 embedded animation options, animation playback, dialog, mobile overflow; no browser errors.');await browser.close();
