package com.tashicreation.jobcard;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.ContentResolver;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.database.Cursor;
import android.util.Base64;
import android.os.PowerManager;
import android.provider.DocumentsContract;
import android.provider.MediaStore;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.content.FileProvider;

import com.google.firebase.messaging.FirebaseMessaging;

import java.io.File;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Scanner;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.lang.ref.WeakReference;

// The job card page in a full-screen web view, with the phone's camera and microphone, and the
// ringing calls. The page asks window.TashiApp.token() for this phone's address for calls.
public class MainActivity extends Activity {
    private static final int FILES = 1;
    private static final int PERMS = 2;
    private static final int PENDRIVE = 3;
    private static WeakReference<MainActivity> current = new WeakReference<>(null);

    private WebView web;
    private ValueCallback<Uri[]> filesBack;
    private Uri photoUri;
    private PermissionRequest micAsk;
    // A design waiting to be written to the pendrive while the worker picks it.
    private byte[] pendBytes;
    private String pendName;

    static void sendToken(String token) {
        MainActivity a = current.get();
        if (a != null) a.runOnUiThread(() -> a.giveToken(token));
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        current = new WeakReference<>(this);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        web.addJavascriptInterface(new Bridge(), "TashiApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, android.webkit.WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("gauravpadhi-90.github.io".equals(u.getHost())) return false;
                // Anything else (a phone number, another site) opens outside the app.
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception e) {
                    // nothing can open it
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                String t = token();
                if (!t.isEmpty()) giveToken(t);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> back, FileChooserParams p) {
                if (filesBack != null) filesBack.onReceiveValue(null);
                filesBack = back;
                boolean video = false;
                if (p != null && p.getAcceptTypes() != null)
                    for (String t : p.getAcceptTypes()) if (t != null && t.startsWith("video")) video = true;
                if (video) pickVideo(p.isCaptureEnabled());
                else pickPhoto(p != null && p.isCaptureEnabled());
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest r) {
                runOnUiThread(() -> {
                    boolean wantsMic = false;
                    for (String res : r.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) wantsMic = true;
                    if (!wantsMic) {
                        r.deny();
                        return;
                    }
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                    } else {
                        micAsk = r;
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, PERMS);
                    }
                });
            }
        });
        web.loadUrl(BuildConfig.APP_URL + hashFor(getIntent()));
        askOnce();
        checkUpdate();
        if (BuildConfig.HAS_FIREBASE) {
            try {
                FirebaseMessaging.getInstance().getToken().addOnSuccessListener(t -> {
                    getSharedPreferences(RingService.PREFS, MODE_PRIVATE).edit().putString("token", t).apply();
                    giveToken(t);
                });
            } catch (Exception e) {
                // Firebase is not set up in this build
            }
        }
    }

    // A newer version on GitHub: offer it (the same file the Telegram group gets).
    private static final String RELEASES = "https://api.github.com/repos/gauravpadhi-90/cashbook/releases/latest";
    private static final String APK = "https://github.com/gauravpadhi-90/cashbook/releases/latest/download/tashi-jobcard.apk";

    private void checkUpdate() {
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(RELEASES).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                c.setRequestProperty("Accept", "application/vnd.github+json");
                if (c.getResponseCode() != 200) return;
                String body;
                try (InputStream in = c.getInputStream(); Scanner sc = new Scanner(in, "UTF-8").useDelimiter("\\A")) {
                    body = sc.hasNext() ? sc.next() : "";
                }
                Matcher m = Pattern.compile("\"tag_name\"\\s*:\\s*\"jobcard-(\\d+)\"").matcher(body);
                if (!m.find()) return;
                int latest = Integer.parseInt(m.group(1));
                if (latest <= BuildConfig.VERSION_CODE) return;
                runOnUiThread(() -> {
                    if (isFinishing()) return;
                    new AlertDialog.Builder(this)
                            .setTitle("📲 New version 1." + latest)
                            .setMessage("A new version of the app is ready.\nनया वर्शन तैयार है।\nନୂଆ ଭର୍ସନ୍ ପ୍ରସ୍ତୁତ।")
                            .setPositiveButton("Update", (dlg, w) -> {
                                try {
                                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(APK)));
                                } catch (Exception e) {
                                    // no browser
                                }
                            })
                            .setNegativeButton("Later", null)
                            .show();
                });
            } catch (Exception e) {
                // no internet: try next time
            }
        }).start();
    }

    private static String hashFor(Intent i) {
        String page = i == null ? null : i.getStringExtra("page");
        if ("repairs".equals(page)) return "#repairs";
        if ("designs".equals(page)) return "#designs";
        return "";
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        String page = i.getStringExtra("page");
        if ("repairs".equals(page) || "designs".equals(page)) {
            web.evaluateJavascript("location.hash='" + page + "';var e=document.getElementById('" + page + "');if(e)e.scrollIntoView();", null);
        }
    }

    @Override
    public void onUserInteraction() {
        super.onUserInteraction();
        // A touch on the app answers the call: the ringing stops (it comes again if still not done).
        // Not on opening alone, as a locked phone opens the app by itself when a call comes.
        ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancelAll();
    }

    @Override
    protected void onDestroy() {
        if (current.get() == this) current = new WeakReference<>(null);
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    private String token() {
        String t = getSharedPreferences(RingService.PREFS, MODE_PRIVATE).getString("token", "");
        return t == null ? "" : t;
    }

    private void giveToken(String t) {
        if (web == null || t == null || !t.matches("[A-Za-z0-9:_\\-]+")) return;
        web.evaluateJavascript("window.dispatchEvent(new CustomEvent('tashitoken',{detail:'" + t + "'}))", null);
    }

    // The first time: allow notifications (Android 13+), and let the app run when the phone sleeps.
    private void askOnce() {
        SharedPreferences p = getSharedPreferences(RingService.PREFS, MODE_PRIVATE);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, PERMS + 1);
        }
        if (!p.getBoolean("askedBattery", false)) {
            p.edit().putBoolean("askedBattery", true).apply();
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (!pm.isIgnoringBatteryOptimizations(getPackageName())) {
                try {
                    @SuppressLint("BatteryLife")
                    Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                } catch (Exception e) {
                    // not offered on this phone
                }
            }
        }
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (!nm.canUseFullScreenIntent() && !p.getBoolean("askedFull", false)) {
                p.edit().putBoolean("askedFull", true).apply();
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getPackageName())));
                } catch (Exception e) {
                    // not offered on this phone
                }
            }
        }
    }

    // A photo from the camera, or one already on the phone.
    // camera: the page's Take a photo button opens the camera straight away; otherwise a chooser.
    private void pickPhoto(boolean camera0) {
        Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
        try {
            File dir = new File(getCacheDir(), "photos");
            dir.mkdirs();
            File f = File.createTempFile("photo", ".jpg", dir);
            photoUri = FileProvider.getUriForFile(this, "com.tashicreation.jobcard.files", f);
            camera.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
            camera.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception e) {
            photoUri = null;
        }
        if (camera0 && photoUri != null) {
            try {
                startActivityForResult(camera, FILES);
                return;
            } catch (Exception e) {
                // no camera app: fall back to the chooser
            }
        }
        Intent gallery = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
        Intent chooser = Intent.createChooser(gallery, "Photo");
        if (photoUri != null) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
        try {
            startActivityForResult(chooser, FILES);
        } catch (Exception e) {
            filesBack.onReceiveValue(null);
            filesBack = null;
        }
    }

    // A short breakdown video (23 Dec 2026): the camera records at most 20 seconds at low quality, so
    // it stays small on the factory signal; or a video already on the phone.
    private void pickVideo(boolean camera0) {
        Intent camera = new Intent(MediaStore.ACTION_VIDEO_CAPTURE);
        camera.putExtra(MediaStore.EXTRA_DURATION_LIMIT, 20);
        camera.putExtra(MediaStore.EXTRA_VIDEO_QUALITY, 0);
        camera.putExtra(MediaStore.EXTRA_SIZE_LIMIT, 12L * 1024 * 1024);
        try {
            File dir = new File(getCacheDir(), "photos");
            dir.mkdirs();
            File f = File.createTempFile("video", ".mp4", dir);
            photoUri = FileProvider.getUriForFile(this, "com.tashicreation.jobcard.files", f);
            camera.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
            camera.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception e) {
            photoUri = null;
        }
        if (camera0) {
            try {
                startActivityForResult(camera, FILES);
                return;
            } catch (Exception e) {
                // no camera app: fall back to the chooser
            }
        }
        Intent gallery = new Intent(Intent.ACTION_GET_CONTENT).setType("video/*").addCategory(Intent.CATEGORY_OPENABLE);
        Intent chooser = Intent.createChooser(gallery, "Video");
        chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
        try {
            startActivityForResult(chooser, FILES);
        } catch (Exception e) {
            filesBack.onReceiveValue(null);
            filesBack = null;
        }
    }

    // ---- The design file to the pendrive (USB OTG) ----
    // The first time the worker picks the pendrive (Android's own file picker); the app keeps that
    // choice, so later designs go straight on it. A file with the same name is written over.

    private void toPendrive(String name, byte[] bytes) {
        pendName = name;
        pendBytes = bytes;
        String tree = getSharedPreferences(RingService.PREFS, MODE_PRIVATE).getString("pendrive", "");
        if (tree != null && !tree.isEmpty()) {
            Uri t = Uri.parse(tree);
            new Thread(() -> {
                String err = writeTo(t, name, bytes);
                runOnUiThread(() -> {
                    if (err == null) pendDone(true, "");
                    else askPendrive(); // the pendrive is not there, or another one: pick it again
                });
            }).start();
        } else {
            askPendrive();
        }
    }

    private void askPendrive() {
        try {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            startActivityForResult(i, PENDRIVE);
        } catch (Exception e) {
            pendDone(false, "no-picker");
        }
    }

    private void pendPicked(int res, Intent data) {
        Uri tree = res == RESULT_OK && data != null ? data.getData() : null;
        if (tree == null) {
            pendDone(false, "cancelled");
            return;
        }
        String id;
        try {
            id = DocumentsContract.getTreeDocumentId(tree);
        } catch (Exception e) {
            pendDone(false, "write");
            return;
        }
        // The phone's own memory is called primary: the design must go on the pendrive.
        if (id == null || id.startsWith("primary") || !"com.android.externalstorage.documents".equals(tree.getAuthority())) {
            pendDone(false, "phone");
            return;
        }
        try {
            getContentResolver().takePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception e) {
            // kept for this time only
        }
        getSharedPreferences(RingService.PREFS, MODE_PRIVATE).edit().putString("pendrive", tree.toString()).apply();
        String name = pendName;
        byte[] bytes = pendBytes;
        new Thread(() -> {
            String err = writeTo(tree, name, bytes);
            runOnUiThread(() -> pendDone(err == null, err == null ? "" : err));
        }).start();
    }

    // null when written; else why not.
    private String writeTo(Uri tree, String name, byte[] bytes) {
        if (name == null || bytes == null) return "write";
        ContentResolver cr = getContentResolver();
        try {
            String rootId = DocumentsContract.getTreeDocumentId(tree);
            Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, rootId);
            Uri file = null;
            Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree, rootId);
            try (Cursor c = cr.query(kids, new String[]{DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
                while (c != null && c.moveToNext()) {
                    if (name.equalsIgnoreCase(c.getString(1))) {
                        file = DocumentsContract.buildDocumentUriUsingTree(tree, c.getString(0));
                        break;
                    }
                }
            }
            if (file == null) file = DocumentsContract.createDocument(cr, parent, "application/octet-stream", name);
            if (file == null) return "write";
            try (OutputStream out = cr.openOutputStream(file, "wt")) {
                if (out == null) return "write";
                out.write(bytes);
                out.flush();
            }
            return null;
        } catch (Exception e) {
            return "write";
        }
    }

    private void pendDone(boolean ok, String error) {
        String name = pendName == null ? "" : pendName.replaceAll("[^A-Za-z0-9._ ]", "");
        pendName = null;
        pendBytes = null;
        if (web == null) return;
        web.evaluateJavascript("window.dispatchEvent(new CustomEvent('tashipendrive',{detail:{ok:" + ok + ",name:'" + name + "',error:'" + error.replaceAll("[^a-z\\-]", "") + "'}}))", null);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == PENDRIVE) {
            pendPicked(res, data);
            return;
        }
        if (req != FILES || filesBack == null) return;
        Uri[] out = null;
        if (res == RESULT_OK) {
            if (data != null && data.getData() != null) out = new Uri[]{data.getData()};
            else if (photoUri != null) out = new Uri[]{photoUri};
        }
        filesBack.onReceiveValue(out);
        filesBack = null;
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        if (req == PERMS && micAsk != null) {
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
                micAsk.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            } else {
                micAsk.deny();
            }
            micAsk = null;
        }
    }

    private class Bridge {
        @JavascriptInterface
        public String token() {
            return MainActivity.this.token();
        }

        @JavascriptInterface
        public void stop(String id) {
            ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancel(id, 1);
        }

        @JavascriptInterface
        public String version() {
            return BuildConfig.VERSION_NAME;
        }

        // A design for the loom: name like D1024.EP, data in base64. The answer comes back as the
        // page's tashipendrive event.
        @JavascriptInterface
        public void pendrive(String name, String data) {
            String n = name == null ? "" : name.trim();
            if (!n.matches("[A-Za-z0-9_\\-]{1,8}\\.(EP|ep|BMP|bmp)")) {
                runOnUiThread(() -> { pendName = n; pendBytes = null; pendDone(false, "bad-name"); });
                return;
            }
            byte[] bytes;
            try {
                bytes = Base64.decode(data == null ? "" : data, Base64.DEFAULT);
            } catch (Exception e) {
                bytes = new byte[0];
            }
            if (bytes.length == 0) {
                runOnUiThread(() -> { pendName = n; pendBytes = null; pendDone(false, "write"); });
                return;
            }
            byte[] b = bytes;
            runOnUiThread(() -> toPendrive(n, b));
        }
    }
}
