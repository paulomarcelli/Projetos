from playwright.sync_api import sync_playwright
import threading,os,functools
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def serve(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=d))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 return 'http://127.0.0.1:%d/'%s.server_port
w=sync_playwright().start()
b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
p=b.new_page(viewport={'width':1280,'height':720})
p.on('pageerror',lambda e:print(str(e)[:140]))
p.set_default_timeout(5000)
E=p.evaluate
