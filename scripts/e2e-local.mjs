import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const base=process.env.E2E_URL??'http://127.0.0.1:3000';
const out=path.resolve('.tmp/qa');
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--disable-background-networking','--disable-component-update']});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
const page=await context.newPage();
const errors=[];
page.on('console',message=>{if(message.type()==='error'&&!message.text().includes('/_next/hmr')&&!message.text().startsWith('Failed to load resource:'))errors.push(`console: ${message.text()}`)});
page.on('pageerror',error=>errors.push(`page: ${error.message}`));
page.on('response',response=>{if(response.status()>=400&&!response.url().includes('/_next/')&&!response.url().includes('favicon'))errors.push(`response ${response.status()}: ${response.url()}`)});

try {
  await page.goto(`${base}/login`,{waitUntil:'networkidle'});
  assert.match(await page.locator('body').innerText(),/Sign in to your workspace/i);
  await page.screenshot({path:path.join(out,'login.png'),fullPage:true});
  await page.getByLabel('Email').fill('demo@trading-journal.local');
  await page.getByLabel('Password').fill(process.env.SEED_PASSWORD??'Trading-Journal-Demo-42!');
  await Promise.all([page.waitForURL('**/dashboard'),page.getByRole('button',{name:'Sign in'}).click()]);
  await page.waitForLoadState('networkidle');
  await page.getByText('Performance pulse',{exact:true}).waitFor({state:'visible'});
  assert.match(await page.locator('body').innerText(),/Performance pulse/i);
  await page.locator('.chart-wrap svg').first().waitFor({state:'visible'});
  assert((await page.locator('.chart-wrap svg').count())>=2,'Dashboard charts should render as visible SVGs');
  await page.screenshot({path:path.join(out,'dashboard.png'),fullPage:true});

  const routes=[['/trades','Trades'],['/trades/new','Record a trade'],['/calendar','Trading calendar'],['/journal','Session journal'],['/analytics','Analytics'],['/playbook','Playbook'],['/accounts','Trading accounts'],['/import','Import trades'],['/settings','Workspace settings']];
  for(const[route,title]of routes){
    await page.goto(`${base}${route}`,{waitUntil:'networkidle'});
    const text=await page.locator('body').innerText();
    assert.match(text,new RegExp(title,'i'),`${route} should render ${title}`);
    assert.doesNotMatch(text,/Application error|Internal server error/i);
    await page.screenshot({path:path.join(out,`${route.slice(1).replaceAll('/','-')||'home'}.png`),fullPage:true});
  }

  const symbol=`E2E${Date.now().toString().slice(-6)}`;
  await page.goto(`${base}/trades/new`,{waitUntil:'networkidle'});
  await page.getByLabel('Symbol').fill(symbol);
  await page.getByLabel('Asset class').fill('Futures');
  await page.getByLabel('Status').selectOption('CLOSED');
  await page.locator('input[name="opened_at"]').evaluate(element=>{element.value='2026-09-17T09:30'});
  await page.locator('input[name="closed_at"]').evaluate(element=>{element.value='2026-09-17T10:30'});
  await page.getByLabel('Entry price').fill('100');
  await page.getByLabel('Exit price').fill('105');
  await page.getByLabel('Quantity').fill('2');
  await page.getByLabel('Fees').fill('1');
  await page.getByLabel('P&L before fees').fill('12.5');
  await page.getByLabel('RR / R multiple').fill('2.25');
  await page.getByLabel('Win / Loss / BE').selectOption('WIN');
  await page.getByLabel('Stop loss').fill('98');
  await page.getByLabel('Risk amount').fill('4');
  await Promise.all([page.waitForURL(/\/trades\/[0-9a-f-]+\?message=Trade/),page.getByRole('button',{name:'Create trade'}).click()]);
  await page.getByRole('heading',{name:new RegExp(symbol)}).waitFor({state:'visible'});
  await page.getByRole('heading',{name:'Executions',exact:true}).waitFor({state:'visible'});
  assert.equal(await page.locator('.trade-execution-table tbody tr').count(),2,'Trade form entry and exit should appear as recorded execution summary rows');
  assert.equal(await page.locator('.trade-form-panel').first().getByLabel(/confidence/i).count(),0,'Psychology should not duplicate the trade confidence score');
  assert.match(await page.locator('.trade-hero').innerText(),/\$11\.50/);
  assert.match(await page.locator('.trade-hero').innerText(),/2\.25R/);
  assert.match(await page.locator('.trade-hero').innerText(),/WIN/);
  await page.screenshot({path:path.join(out,'trade-detail.png'),fullPage:true});

  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
  await page.locator('summary').filter({hasText:'Add screenshot'}).click();
  await page.locator('#screenshot').setInputFiles({name:'e2e-chart.png',mimeType:'image/png',buffer:png});
  await page.getByLabel('Category').selectOption('POST_TRADE');
  await page.getByLabel('Timeframe').fill('5m');
  await page.getByLabel('Caption').fill('Disposable browser verification');
  await Promise.all([page.waitForURL(url=>url.searchParams.get('message')==='Screenshot uploaded'),page.getByRole('button',{name:'Upload'}).click()]);
  await page.waitForLoadState('networkidle');
  assert.match(await page.locator('body').innerText(),/Disposable browser verification/);
  await page.screenshot({path:path.join(out,'screenshot-workflow.png'),fullPage:true});
  const card=page.locator('.trade-screenshot',{hasText:'Disposable browser verification'});
  await Promise.all([page.waitForURL(url=>url.searchParams.get('message')==='Screenshot deleted'),card.getByRole('button',{name:'Delete screenshot'}).click()]);
  await page.locator('summary').filter({hasText:'Delete'}).click();
  await Promise.all([page.waitForURL(url=>url.pathname==='/trades'&&url.searchParams.get('message')==='Trade deleted'),page.getByRole('button',{name:'Confirm delete'}).click()]);
  assert.doesNotMatch(await page.locator('body').innerText(),new RegExp(symbol));

  await page.setViewportSize({width:390,height:844});
  await page.goto(`${base}/dashboard`,{waitUntil:'networkidle'});
  assert.match(await page.locator('body').innerText(),/Performance pulse/i);
  await page.waitForTimeout(500);
  const overflow=await page.evaluate(()=>({viewport:window.innerWidth,scrollWidth:document.documentElement.scrollWidth,wide:[...document.querySelectorAll('body *')].map(element=>{const rect=element.getBoundingClientRect();return{tag:element.tagName,classes:element.className,width:Math.round(rect.width),right:Math.round(rect.right)}}).filter(item=>item.right>window.innerWidth+1||item.width>window.innerWidth+1).slice(0,12)}));
  assert.equal(overflow.viewport,390,`Dashboard should retain the requested mobile layout viewport: ${JSON.stringify(overflow)}`);
  assert(overflow.scrollWidth<=overflow.viewport,`Dashboard must not overflow mobile viewport: ${JSON.stringify(overflow)}`);
  await page.screenshot({path:path.join(out,'dashboard-mobile.png'),fullPage:true});
  await page.goto(`${base}/trades`,{waitUntil:'networkidle'});
  await page.screenshot({path:path.join(out,'trades-mobile.png'),fullPage:true});
  assert.equal(errors.length,0,errors.join('\n'));
  process.stdout.write(`Browser E2E passed; ${routes.length+6} visual captures in ${out}\n`);
} finally {
  await browser.close();
}
