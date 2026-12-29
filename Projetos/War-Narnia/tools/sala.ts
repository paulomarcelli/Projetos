import { chromium } from '@playwright/test';
import { startServer } from '../packages/server/src/app';
import { tmpdir } from 'node:os';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';

async function testar() {
  const app = await startServer({config:{port:0,dataDir:mkdtempSync(join(tmpdir(),'mesa-teste-'))}});
  try {
    const browser = await chromium.launch({channel:'chrome'});
    try {
      const url='http://127.0.0.1:'+app.port;
      const p=await browser.newPage();
      const q=await browser.newPage({viewport:{width:390,height:844}});
      for(const page of [p,q]) page.setDefaultTimeout(10000);
      await p.goto(url);
      await p.getByText('Jogar online').click();
      await p.locator('#f-name').fill('Aurora');
      await p.locator('button[type=submit]').click();
      const code=await p.locator('.invite__code').textContent();
      assert(code);
      await q.goto(url+'/?sala='+code);
      await q.locator('#f-name').fill('Estrela');
      await q.locator('button[type=submit]').click();
      await p.getByText('Iniciar partida').click();
      for (const page of [p,q]){
        await page.locator('.medalha').first().waitFor();
        assert.equal(await page.locator('.medalha').count(),42);
      }
      console.log('SALA_OK');
    } finally {await browser.close()}
  } finally {await app.close()}
}
testar().catch(e=>{console.error(e); process.exitCode=1})
