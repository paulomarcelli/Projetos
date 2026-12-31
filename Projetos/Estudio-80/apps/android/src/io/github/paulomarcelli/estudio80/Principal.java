package io.github.paulomarcelli.estudio80;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/** Mostra a página que vem dentro do aplicativo, abre a galeria para escolher e salva o resultado nela. */
public class Principal extends Activity {
    // Endereço reservado pelo Android para arquivos locais; nada aqui passa pela rede.
    private static final String CASA = "appassets.androidplatform.net";
    private static final int ESCOLHER = 80;
    private static final int LADO = 4096; // maior lado da foto convertida pelo celular
    private static volatile Uri escolhida;
    private static long primeiraQueda;
    private static int quedas;
    private WebView web;
    private ValueCallback<Uri[]> esperando;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        web.setBackgroundColor(0xFF131218);
        WebSettings c = web.getSettings();
        c.setJavaScriptEnabled(true);
        c.setMediaPlaybackRequiresUserGesture(false);
        c.setAllowFileAccess(false);
        c.setTextZoom(100);
        web.addJavascriptInterface(new Ponte(), "Estudio80Android");
        web.setWebViewClient(new Local());
        web.setWebChromeClient(new Galeria());
        setContentView(web);
        web.loadUrl("https://" + CASA + "/index.html");
    }

    private class Local extends WebViewClient {
        /** O motor da página caiu (falta de memória, por exemplo): reabre a tela em vez de fechar o aplicativo. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v != web) return true;
            ((ViewGroup) v.getParent()).removeView(v);
            v.destroy();
            web = null;
            esperando = null;
            long agora = android.os.SystemClock.elapsedRealtime();
            if (agora - primeiraQueda > 60000) { primeiraQueda = agora; quedas = 0; }
            if (++quedas > 3) { // não fica reabrindo sem fim
                Toast.makeText(Principal.this, "O app não conseguiu abrir. Feche outros apps e tente de novo.", Toast.LENGTH_LONG).show();
                finish();
                return true;
            }
            Toast.makeText(Principal.this, "O app precisou recomeçar. Escolha o arquivo de novo.", Toast.LENGTH_LONG).show();
            recreate();
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!"https".equals(u.getScheme())) return null; // blob: e data: seguem normais
            try {
                String nome = u.getPath() == null ? "" : u.getPath().substring(1);
                if (!CASA.equals(u.getHost()) || nome.contains("..")) throw new IOException();
                if (nome.equals("foto-escolhida")) return new WebResourceResponse("image/jpeg", null, new ByteArrayInputStream(converter()));
                return new WebResourceResponse(tipo(nome), tipo(nome).matches("text/.*|image/svg.*") ? "utf-8" : null, getAssets().open(nome));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Nao encontrado", null, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !CASA.equals(r.getUrl().getHost());
        }
    }

    /** Abre a foto escolhida com o leitor do próprio celular, que entende HEIC, e devolve em JPG para a página. */
    private byte[] converter() throws IOException {
        Uri u = escolhida;
        if (u == null) throw new IOException();
        try {
            Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), u), new Reduzir());
            ByteArrayOutputStream s = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.JPEG, 97, s);
            b.recycle();
            return s.toByteArray();
        } catch (RuntimeException | OutOfMemoryError e) {
            throw new IOException(e);
        }
    }

    /** Diminui a foto enquanto abre, para não faltar memória. */
    private static class Reduzir implements ImageDecoder.OnHeaderDecodedListener {
        @Override
        public void onHeaderDecoded(ImageDecoder d, ImageDecoder.ImageInfo i, ImageDecoder.Source s) {
            int l = i.getSize().getWidth(), a = i.getSize().getHeight();
            float k = Math.min(1f, (float) LADO / Math.max(l, a));
            d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            if (k < 1f) d.setTargetSize(Math.max(1, Math.round(l * k)), Math.max(1, Math.round(a * k)));
        }
    }

    private static String tipo(String n) {
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".js")) return "text/javascript";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".woff2")) return "font/woff2";
        if (n.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }

    private class Galeria extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> volta, FileChooserParams p) {
            if (esperando != null) esperando.onReceiveValue(null);
            esperando = volta;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                    .putExtra(Intent.EXTRA_MIME_TYPES, new String[] {"image/*", "video/*"});
            try {
                startActivityForResult(i, ESCOLHER);
                return true;
            } catch (RuntimeException e) {
                esperando = null;
                return false;
            }
        }
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent dados) {
        super.onActivityResult(pedido, resultado, dados);
        if (pedido != ESCOLHER || esperando == null) return;
        Uri u = resultado == RESULT_OK && dados != null ? dados.getData() : null;
        if (u != null) escolhida = u;
        esperando.onReceiveValue(u == null ? null : new Uri[] {u});
        esperando = null;
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }

    /** O que a página pode pedir ao celular: criar um arquivo na galeria e manter a tela acesa. */
    private class Ponte {
        private final Map<Integer, Object[]> abertos = new HashMap<>();
        private int proximo = 1;

        @JavascriptInterface
        public synchronized int abrir(String nome, String mime) {
            boolean video = mime.startsWith("video/");
            if (!video && !mime.startsWith("image/")) return -1;
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, nome.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_"));
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime.split(";")[0]);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, (video ? "Movies" : "Pictures") + "/Estudio 80");
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri u = null;
            try {
                u = getContentResolver().insert(video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                OutputStream o = getContentResolver().openOutputStream(u);
                abertos.put(proximo, new Object[] {u, o});
                return proximo++;
            } catch (Exception e) {
                if (u != null) getContentResolver().delete(u, null, null);
                return -1;
            }
        }

        @JavascriptInterface
        public synchronized boolean parte(int id, String base64) {
            try {
                ((OutputStream) abertos.get(id)[1]).write(Base64.decode(base64, Base64.NO_WRAP));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public synchronized boolean fechar(int id, boolean completo) {
            Object[] a = abertos.remove(id);
            if (a == null) return false;
            try {
                ((OutputStream) a[1]).close();
            } catch (IOException e) {
                completo = false;
            }
            if (!completo) {
                getContentResolver().delete((Uri) a[0], null, null);
                return false;
            }
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.IS_PENDING, 0);
            return getContentResolver().update((Uri) a[0], v, null, null) > 0;
        }

        @JavascriptInterface
        public void tela(boolean acesa) {
            runOnUiThread(new Tela(Principal.this, acesa));
        }
    }

    private static class Tela implements Runnable {
        private final Activity app;
        private final boolean acesa;

        Tela(Activity app, boolean acesa) {
            this.app = app;
            this.acesa = acesa;
        }

        @Override
        public void run() {
            if (acesa) app.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else app.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    }
}
