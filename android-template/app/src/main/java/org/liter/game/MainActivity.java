package org.liter.game;
import android.app.Activity;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.ConsoleMessage;
import android.util.Log;
import android.webkit.WebResourceRequest;
public class MainActivity extends Activity {
 private WebView web;
 private static final boolean FULLSCREEN=@@FULLSCREEN@@;
 @Override public void onCreate(Bundle b) {
  super.onCreate(b);
  web=new WebView(this);
  web.setBackgroundColor(0xff181719);
  setContentView(web);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setUserAgentString(web.getSettings().getUserAgentString()+" LiterAndroid/1.0");
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);
  web.getSettings().setAllowContentAccess(false);
  web.getSettings().setMediaPlaybackRequiresUserGesture(true);
  web.getSettings().setBlockNetworkLoads(true);
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onConsoleMessage(ConsoleMessage m){if(m.messageLevel()==ConsoleMessage.MessageLevel.ERROR&&m.message().startsWith("Liter engine init"))Log.e("LiterGame",m.message().substring(0,Math.min(1000,m.message().length())));return super.onConsoleMessage(m);}
  });
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   @Override public void onPageFinished(WebView v,String url){super.onPageFinished(v,url);if(!hasWindowFocus())setGameBackground(true);}
  });
  configureInsets();
  immersive();
  web.loadUrl("file:///android_asset/game.html");
 }
 private void configureInsets() {
  if(Build.VERSION.SDK_INT>=30) {
   getWindow().setDecorFitsSystemWindows(false);
   web.setOnApplyWindowInsetsListener((view,insets)->{
    int types=FULLSCREEN?WindowInsets.Type.displayCutout():WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout();
    Insets padding=FULLSCREEN?insets.getInsetsIgnoringVisibility(types):insets.getInsets(types);
    view.setPadding(padding.left,padding.top,padding.right,padding.bottom);
    return insets;
   });
   web.requestApplyInsets();
  }
 }
 private void immersive() {
  if(!FULLSCREEN)return;
  if(Build.VERSION.SDK_INT>=30) {
   WindowInsetsController control=getWindow().getInsetsController();
   if(control!=null) {
    control.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    control.hide(WindowInsets.Type.systemBars());
   }
  } else {
   getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  }
 }
 private void setGameBackground(boolean background) {
  if(web==null)return;
  // A fixed call to our own local game's runtime, not a JavaScript interface or external bridge.
  web.evaluateJavascript("if(typeof gamePauseReason63==='function')gamePauseReason63('native:background',"+background+");",null);
 }
 @Override public void onWindowFocusChanged(boolean focus) {
  super.onWindowFocusChanged(focus);
  if(focus)immersive();
  setGameBackground(!focus);
 }
 @Override protected void onPause() {
  setGameBackground(true);
  if(web!=null){web.onPause();web.pauseTimers();}
  super.onPause();
 }
 @Override protected void onResume() {
  super.onResume();
  if(web!=null){web.onResume();web.resumeTimers();if(hasWindowFocus())setGameBackground(false);}
 }
 @Override protected void onDestroy() {
  if(web!=null){web.destroy();web=null;}
  super.onDestroy();
 }
}
