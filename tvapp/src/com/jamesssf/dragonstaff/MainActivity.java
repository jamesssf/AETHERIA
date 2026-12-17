package com.jamesssf.dragonstaff;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Opens the Dragonstaff game full screen. The remote's D-pad and OK go straight to the game. */
public class MainActivity extends Activity {
  private static final String HOME = "https://jamesssf.github.io/AETHERIA/";
  private WebView web;
  private FrameLayout root;
  private View fullView;
  private WebChromeClient.CustomViewCallback fullCallback;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    root = new FrameLayout(this);
    root.setBackgroundColor(Color.BLACK);
    web = new WebView(this);
    web.setBackgroundColor(Color.BLACK);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setLoadWithOverviewMode(true);
    s.setUseWideViewPort(true);
    s.setUserAgentString(s.getUserAgentString() + " DragonstaffTV/1.0 Android TV");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        String u = r.getUrl().toString();
        return !(u.startsWith(HOME) || u.contains("youtube"));  // keep the game inside the app
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onShowCustomView(View view, CustomViewCallback cb) {
        fullView = view; fullCallback = cb;
        root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.setVisibility(View.GONE);
      }
      @Override public void onHideCustomView() { exitFullscreen(); }
    });
    root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    setContentView(root);
    hideBars();
    if (b != null) web.restoreState(b); else web.loadUrl(HOME);
    web.requestFocus();
  }

  private void exitFullscreen() {
    if (fullView == null) return;
    root.removeView(fullView); fullView = null;
    if (fullCallback != null) fullCallback.onCustomViewHidden();
    web.setVisibility(View.VISIBLE); web.requestFocus();
  }

  private void hideBars() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }

  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    if (e.getKeyCode() == KeyEvent.KEYCODE_BACK) {
      if (e.getAction() != KeyEvent.ACTION_UP) return true;
      if (fullView != null) { exitFullscreen(); return true; }
      // The game catches "back" itself to close windows and step back through the map.
      if (web.canGoBack()) { web.goBack(); return true; }
      finish(); return true;
    }
    return super.dispatchKeyEvent(e);
  }

  @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
  @Override protected void onResume() { super.onResume(); web.onResume(); hideBars(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
}
