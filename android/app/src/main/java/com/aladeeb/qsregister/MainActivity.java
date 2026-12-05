package com.aladeeb.qsregister;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * ADCC QS Register — receives files from the Android "Share" menu
 * (gallery photos, videos, PDFs, Excel, Word) and hands them to the app.
 */
public class MainActivity extends BridgeActivity {
    private String pending = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            WebView wv = getBridge().getWebView();
            wv.addJavascriptInterface(new ShareBridge(), "ADCCNative");
        } catch (Exception ignored) {}
        handleShare(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleShare(intent);
    }

    private class ShareBridge {
        @JavascriptInterface
        public synchronized String takeShared() {
            String p = pending;
            pending = null;
            return p == null ? "" : p;
        }
    }

    private void handleShare(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_SEND.equals(action) && !Intent.ACTION_SEND_MULTIPLE.equals(action)) return;
        final ArrayList<Uri> uris = new ArrayList<>();
        try {
            if (Intent.ACTION_SEND.equals(action)) {
                Uri u = intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u != null) uris.add(u);
            } else {
                ArrayList<Uri> list = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (list != null) uris.addAll(list);
            }
        } catch (Exception ignored) {}
        intent.setAction(null);
        if (uris.isEmpty()) return;
        new Thread(() -> {
            JSONArray arr = new JSONArray();
            File dir = new File(getCacheDir(), "shared");
            if (dir.exists() && !Intent.ACTION_SEND_MULTIPLE.equals(action)) {
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) f.delete();
            }
            dir.mkdirs();
            int i = 0;
            for (Uri u : uris) {
                try {
                    String name = displayName(u);
                    if (name == null || name.isEmpty()) name = "shared-" + i;
                    String safe = System.currentTimeMillis() + "-" + (i++) + "-" + name.replaceAll("[^A-Za-z0-9._-]", "_");
                    File out = new File(dir, safe);
                    try (InputStream in = getContentResolver().openInputStream(u); OutputStream os = new FileOutputStream(out)) {
                        if (in == null) continue;
                        byte[] buf = new byte[65536];
                        int n;
                        while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
                    }
                    JSONObject o = new JSONObject();
                    o.put("path", out.getAbsolutePath());
                    o.put("name", name);
                    String type = getContentResolver().getType(u);
                    o.put("type", type == null ? "" : type);
                    arr.put(o);
                } catch (Exception ignored) {}
            }
            synchronized (MainActivity.this) {
                pending = arr.toString();
            }
            runOnUiThread(() -> {
                try {
                    getBridge().getWebView().evaluateJavascript("window.dispatchEvent(new Event('adccshare'))", null);
                } catch (Exception ignored) {}
            });
        }).start();
    }

    private String displayName(Uri uri) {
        try (Cursor c = getContentResolver().query(uri, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) return c.getString(idx);
            }
        } catch (Exception ignored) {}
        String p = uri.getLastPathSegment();
        return p == null ? null : p.substring(p.lastIndexOf('/') + 1);
    }
}
