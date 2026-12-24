import os,subprocess,tempfile
from playwright.sync_api import sync_playwright
from PIL import Image
p=subprocess.Popen(['/tmp/star-test'],stdout=subprocess.PIPE,env={**os.environ,'XDG_CONFIG_HOME':tempfile.mkdtemp()})
try:
 u=p.stdout.readline().decode().strip()
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  t=b.new_page(viewport={'width':1320,'height':900})
  t.set_default_timeout(20000)
  errors=[]
  t.on('pageerror',lambda err:errors.append(str(err)))
  t.goto(u);t.wait_for_selector('.row')
  for i,title in enumerate(['Recibo','Ingresso','Radio','VHS']):
   t.locator('#types button').nth(4+i).click()
   t.locator('#channels button').nth([0,1,3,2][i]).click()
   t.wait_for_timeout(420)
   if not i:t.screenshot(path='../shared/Starlet-08-Editor.png',full_page=True)
   with t.expect_download() as dl:t.click('#save')
   path='../shared/Starlet-08-'+title+'.png'
   dl.value.save_as(path)
   assert Image.open(path).size==(1080,1920)
  for width in [820,360,320,390]:
   t.set_viewport_size({'width':width,'height':820})
   assert t.evaluate('document.body.scrollWidth')==width,width
  t.locator('#types button').nth(4).click()
  t.wait_for_timeout(500)
  t.reload();t.wait_for_selector('.row')
  assert t.locator('#types button[aria-pressed=true]').inner_text()=='Recibo'
  t.screenshot(path='../shared/Starlet-08-Mobile.png',full_page=True)
  t.uncheck('#counts')
  t.fill('.row input >> nth=0','Um exemplo de uma música com um nome muito longo para o ranking')
  t.evaluate('for(let i=0;i<8;i++)for(let j=0;j<4;j++){s.model=i;s.channel=j;draw()}')
  assert not errors,errors
  print('32 layouts, 4 downloads, mobile, draft OK')
finally:p.terminate()
