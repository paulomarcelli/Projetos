import subprocess,os
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
p=subprocess.Popen(['/tmp/star-test'],stdout=subprocess.PIPE,env={**os.environ,'XDG_CONFIG_HOME':'/tmp/teststar02-'+str(os.getpid())})
try:
 u=p.stdout.readline().decode().strip()
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  t=b.new_page(viewport={'width':1260,'height':920})
  t.on('pageerror',lambda err:print('error',err))
  t.on('console',lambda msg:print(msg.text[:140]) if msg.type=='error' else None)
  t.goto(u);t.wait_for_selector('.row');t.wait_for_timeout(400)
  t.screenshot(path='../shared/Starlet-02-Estudio.png')
  for i,style in enumerate(['Disco','Limão','Fita','Original']):
   t.locator('#channels button').nth(i).click()
   t.locator('#types button').nth(i).click()
   with t.expect_download() as dl:t.click('#save')
   dl.value.save_as('../shared/Story-'+str(i)+'.png')
   assert Image.open(dl.value.path()).size==(1080,1920)
  t.locator('#channels button').first.click()
  for label in ['CD','Walkman','Cassete','Vinil']:t.get_by_text(label,exact=True).click()
  t.click('#month')
  with t.expect_download() as download:t.click('#save')
  assert Image.open(download.value.path()).size==(1080,1920)
  t.set_viewport_size({'width':360,'height':780})
  assert t.evaluate('document.body.scrollWidth')==360
  t.wait_for_timeout(450)
  t.screenshot(path='../shared/Starlet-02-Celular.png',full_page=True)
  im=Image.new('RGB',(640,600),'#203030');d=ImageDraw.Draw(im);font=ImageFont.truetype('DejaVuSans.ttf',32)
  for i,title in enumerate(['Stitches','Somewhere I Belong','Una Noche Más','Accidentally in Love','Más linda']):
   d.text((20,10+i*115),str(i+1)+' '+title,font=font);d.text((48,55+i*115),str(8-i)+' reproduções',font=font)
  im.save('/tmp/ocr.png')
  t.set_input_files('#file','/tmp/ocr.png');t.wait_for_timeout(4000);print(t.locator('#info').inner_text(),t.locator('#text').input_value())
  assert t.locator("#text").input_value().splitlines()==["Stitches | 8","Somewhere I Belong | 7","Una Noche Más | 6","Accidentally in Love | 5","Más linda | 4"]
  t.click("#apply");assert t.locator(".row input").first.input_value()=="Stitches"
finally:p.terminate()
