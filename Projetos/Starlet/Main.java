package studio.starlet.recap;
import android.app.*;
import android.os.*;
import android.webkit.*;
import android.widget.*;
import android.content.*;
import android.net.Uri;
import android.provider.MediaStore;
import java.io.*;
public class Main extends Activity{
 WebView w;
 ValueCallback<Uri[]> pending;
 public void onCreate(Bundle b){
  super.onCreate(b);w=new WebView(this);setContentView(w);
  WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);
  w.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest q){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest q){
    Uri u=q.getUrl();String n=u.getLastPathSegment();
    if("https".equals(u.getScheme()) && !q.isForMainFrame() &&
       (("accounts.spotify.com".equals(u.getHost()) && "/api/token".equals(u.getPath())) ||
        ("api.spotify.com".equals(u.getHost()) && u.getPath().startsWith("/v1/me/top/"))))return null;
    if("https".equals(u.getScheme())&&"starlet.invalid".equals(u.getHost())&&n!=null&&n.matches("[a-zA-Z0-9_.-]+")){
     try{
      String t=n.endsWith(".js")?"application/javascript":n.endsWith(".html")?"text/html":n.endsWith(".css")?"text/css":n.endsWith(".woff2")?"font/woff2":n.endsWith(".png")?"image/png":"application/octet-stream";
      return new WebResourceResponse(t,t.startsWith("text")||t.contains("javascript")?"UTF-8":null,getAssets().open(n));
     }catch(Exception e){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  w.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams opts){
    if(pending!=null)pending.onReceiveValue(null);pending=cb;
    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),12);return true;
   }
  });
  receive(getIntent());
  w.addJavascriptInterface(this,"Starlet");w.loadUrl("https://starlet.invalid/index.html");
 }
 private volatile String callback="";
 private void receive(Intent intent){
  Uri u=intent.getData();
  if(u!=null && "studio.starlet.recap".equals(u.getScheme()) && "callback".equals(u.getHost()))callback=u.toString();
 }
 @Override protected void onNewIntent(Intent intent){
  super.onNewIntent(intent);receive(intent);
  w.evaluateJavascript("window.spotifyReturn && window.spotifyReturn()",null);
 }
 @JavascriptInterface public synchronized String takeSpotify(){
  String value=callback;callback="";return value;
 }
 @JavascriptInterface public void authorize(String url){
  Uri u=Uri.parse(url);
  if("https://accounts.spotify.com/authorize".equals(u.buildUpon().clearQuery().fragment(null).build().toString()))
    runOnUiThread(()->startActivity(new Intent(Intent.ACTION_VIEW,u)));
 }
 protected void onActivityResult(int req,int result,Intent i){
  if(req==12&&pending!=null){pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,i));pending=null;}
 }
 @JavascriptInterface public void save(String str,boolean share){
  ContentResolver r=getContentResolver();Uri uri=null;
  try{
   byte[] data=android.util.Base64.decode(str,0);
   ContentValues v=new ContentValues();v.put("_display_name","Starlet-"+System.currentTimeMillis()+".png");v.put("mime_type","image/png");v.put("relative_path","Pictures/Starlet");v.put("is_pending",1);
   uri=r.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,v);
   try(OutputStream out=r.openOutputStream(uri)){out.write(data);}
   v.clear();v.put("is_pending",0);r.update(uri,v,null,null);
   final Uri image=uri;
   runOnUiThread(()->{
    Toast.makeText(this,"Imagem salva em Pictures/Starlet",Toast.LENGTH_LONG).show();
    if(share)startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM,image).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),"Compartilhar"));
   });
  }catch(Exception e){if(uri!=null)r.delete(uri,null,null);runOnUiThread(()->Toast.makeText(this,"Falha ao salvar",Toast.LENGTH_LONG).show());}
 }
}
