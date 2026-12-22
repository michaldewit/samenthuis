package nl.samenthuis.probe;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;

// Only for the disposable emulator. No external URL input or JavaScript bridge.
public class MainActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        WebView view = new WebView(this);
        view.getSettings().setJavaScriptEnabled(true);
        view.getSettings().setDomStorageEnabled(true);
        view.setWebViewClient(new WebViewClient());
        setContentView(view);
        String path = getIntent().getBooleanExtra("smoke", false) ? "__smoke" :
            getIntent().getBooleanExtra("restart", false) ? "?restart" : "";
        view.loadUrl("http://127.0.0.1:18081/" + path);
    }

    @Override protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }
}
