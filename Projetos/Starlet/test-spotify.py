import os, subprocess,tempfile,hashlib,base64,urllib.parse as url
from playwright.sync_api import sync_playwright
p=subprocess.Popen(['/tmp/star-test'],stdout=subprocess.PIPE,env={**os.environ,'XDG_CONFIG_HOME':tempfile.mkdtemp()})
try:
 u=p.stdout.readline().decode().strip()
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  t=browser.new_page();t.set_default_timeout(6000)
  t.on('pageerror',lambda e:print('error',e))
  t.on('console',lambda m:print(m.text[:200]) if m.type=='error' else None)
  params={}
  def login(r):
   params.update(url.parse_qs(url.urlsplit(r.request.url).query))
   assert params['scope']==['user-top-read']
   r.fulfill(status=200,body='authorize',content_type='text/plain')
  def token(r):
   v=url.parse_qs(r.request.post_data)['code_verifier'][0]
   assert base64.urlsafe_b64encode(hashlib.sha256(v.encode()).digest()).decode().rstrip('=')==params['code_challenge'][0]
   r.fulfill(json={'access_token':'test-only'},headers={'Access-Control-Allow-Origin':'*'})
  t.route('https://accounts.spotify.com/authorize*',login)
  t.route('https://accounts.spotify.com/api/token',token)
  t.route('https://api.spotify.com/v1/me/top/**',lambda r:r.fulfill(json={'items':[{'name':'Teste '+str(i)} for i in range(5)]},headers={'Access-Control-Allow-Origin':'*'}))
  t.goto(u);t.wait_for_selector('.row')
  import itertools
  t.set_viewport_size({'width':360,'height':780})
  assert t.locator('#client').count()==0
  t.click('#importar');t.wait_for_url('https://accounts.spotify.com/**')
  assert params['client_id']==['7563548093cf4b9fb76ab52e284d9db4'] and params['redirect_uri']==[u]
  t.goto(u+'?code=mock&state='+params['state'][0])
  t.wait_for_selector('#use')
  for kind,(key,label) in itertools.product(['artists','tracks'],[('short_term','últimas 4 semanas'),('medium_term','últimos 6 meses'),('long_term','último ano')]):
   if not t.locator('#spotify').is_visible():t.click('#importar')
   t.wait_for_selector('#use')
   t.select_option('#topKind',kind)
   t.wait_for_selector('#use')
   with t.expect_request('https://api.spotify.com/v1/me/top/**') as api:
    t.select_option('#topRange',key)
   assert api.value.url.endswith('/'+kind+'?time_range='+key+'&limit=5')
   t.wait_for_selector('#use');assert t.locator('#result p').count()==5
   t.click('#use');assert t.input_value('#date')=='Spotify · '+label
   assert t.input_value('.row input:first-of-type >> nth=0')=='Teste 0'
   assert not t.is_checked('#counts')
   t.wait_for_timeout(550)

   assert t.input_value('#date')=='Spotify · '+label
   assert t.evaluate('periodText()')=='Spotify · '+label
   print(kind,key,'OK')
  t.click('#importar');t.wait_for_selector('#use');t.click('#disconnect')
  assert t.inner_text('#importar')=='Entrar com Spotify'
  t.goto(u+'?code=mock&state=invalid');t.wait_for_selector('#notice')
  assert 'inválida' in t.inner_text('#notice')
  print('PKCE, both rankings, review, invalid state OK (mock)')
  t.add_init_script("""window.Starlet={authorize:url=>window.requested=url,takeSpotify:()=>window.callback||''}""")
  t.goto(u)
  t.click('#importar')
  t.wait_for_function('!!window.requested')
  params.update(url.parse_qs(url.urlsplit(t.evaluate('requested')).query))
  assert params['redirect_uri']==['studio.starlet.recap://callback']
  t.evaluate("state=>{window.callback='studio.starlet.recap://callback?code=mock&state='+state;return window.spotifyReturn()}",params['state'][0])
  t.wait_for_selector('#use')
  assert t.locator('#result p').count()==5
  assert 'test-only' not in t.evaluate('JSON.stringify(localStorage)')
  print('Android bridge OK (mock)')
finally:p.terminate()
