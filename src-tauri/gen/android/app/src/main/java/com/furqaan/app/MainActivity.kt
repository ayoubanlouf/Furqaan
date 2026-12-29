package com.furqaan.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat

class MainActivity : TauriActivity() {
  private var webViewRef: WebView? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    WindowCompat.setDecorFitsSystemWindows(window, true)
    window.statusBarColor = Color.parseColor("#090c10")
    window.navigationBarColor = Color.parseColor("#090c10")

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
        != PackageManager.PERMISSION_GRANTED
      ) {
        ActivityCompat.requestPermissions(
          this,
          arrayOf(Manifest.permission.POST_NOTIFICATIONS),
          100
        )
      }
    }

    FurqaanMediaService.onMediaAction = { action ->
      runOnUiThread {
        webViewRef?.evaluateJavascript(
          "window.dispatchEvent(new CustomEvent('furqaan:media-action', { detail: '$action' }));",
          null
        )
      }
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webViewRef = webView
    webView.addJavascriptInterface(FurqaanAndroidBridge(), "FurqaanAndroid")
  }

  inner class FurqaanAndroidBridge {
    @JavascriptInterface
    fun updateMediaState(title: String, artist: String, isPlaying: Boolean) {
      val intent = Intent(this@MainActivity, FurqaanMediaService::class.java).apply {
        action = FurqaanMediaService.ACTION_UPDATE
        putExtra("title", title)
        putExtra("artist", artist)
        putExtra("playing", isPlaying)
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        startForegroundService(intent)
      } else {
        startService(intent)
      }
    }

    @JavascriptInterface
    fun stopMediaService() {
      val intent = Intent(this@MainActivity, FurqaanMediaService::class.java).apply {
        action = FurqaanMediaService.ACTION_STOP
      }
      startService(intent)
    }
  }
}
