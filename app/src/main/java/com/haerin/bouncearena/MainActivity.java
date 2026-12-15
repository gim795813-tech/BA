package com.haerin.bouncearena;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
public class MainActivity extends Activity {
 private WebView game;
 private void immersive() {
 getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
 }
 @Override public void onCreate(Bundle state) {
 super.onCreate(state); getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); immersive();
 game=new WebView(this); game.setBackgroundColor(0xff101827); game.setOverScrollMode(View.OVER_SCROLL_NEVER); game.setHorizontalScrollBarEnabled(false); game.setVerticalScrollBarEnabled(false); game.setHapticFeedbackEnabled(true);
 WebSettings s=game.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setSupportZoom(false); s.setBuiltInZoomControls(false); s.setDisplayZoomControls(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setBlockNetworkLoads(false);
 game.setWebViewClient(new WebViewClient(){
 @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
 @Override public boolean shouldOverrideUrlLoading(WebView v,String u){return true;}
 });
 game.setOnLongClickListener(v->true); setContentView(game); game.loadUrl("file:///android_asset/index.html");
 }
 @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)immersive();}
 @Override protected void onPause(){if(game!=null){game.evaluateJavascript("window.dispatchEvent(new Event('blur'))",null);game.onPause();game.pauseTimers();}super.onPause();}
 @Override protected void onResume(){super.onResume();if(game!=null){game.resumeTimers();game.onResume();}immersive();}
 @Override public void onBackPressed(){new AlertDialog.Builder(this).setMessage("게임을 종료할까요?").setNegativeButton("계속하기",(d,w)->immersive()).setPositiveButton("종료",(d,w)->finish()).show();}
 @Override protected void onDestroy(){if(game!=null){game.destroy();game=null;}super.onDestroy();}
}
