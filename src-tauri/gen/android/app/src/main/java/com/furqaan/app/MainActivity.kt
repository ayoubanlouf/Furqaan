package com.furqaan.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.util.Base64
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

  override fun onDestroy() {
    if (isFinishing) {
      val intent = Intent(this, FurqaanMediaService::class.java).apply {
        action = FurqaanMediaService.ACTION_STOP
      }
      startService(intent)
    }
    super.onDestroy()
  }

  inner class FurqaanAndroidBridge {
    @JavascriptInterface
    fun updateMediaState(
      title: String,
      artist: String,
      isPlaying: Boolean,
      artworkUrl: String,
      durationMs: Long,
      positionMs: Long,
      speed: Float
    ) {
      val intent = Intent(this@MainActivity, FurqaanMediaService::class.java).apply {
        action = FurqaanMediaService.ACTION_UPDATE
        putExtra("title", title)
        putExtra("artist", artist)
        putExtra("playing", isPlaying)
        putExtra("artworkUrl", artworkUrl)
        putExtra("durationMs", durationMs)
        putExtra("positionMs", positionMs)
        putExtra("speed", speed)
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        startForegroundService(intent)
      } else {
        startService(intent)
      }
    }

    @JavascriptInterface
    fun updateMediaPosition(
      positionMs: Long,
      durationMs: Long,
      isPlaying: Boolean,
      speed: Float
    ) {
      val intent = Intent(this@MainActivity, FurqaanMediaService::class.java).apply {
        action = FurqaanMediaService.ACTION_POSITION
        putExtra("positionMs", positionMs)
        putExtra("durationMs", durationMs)
        putExtra("playing", isPlaying)
        putExtra("speed", speed)
      }
      startService(intent)
    }

    @JavascriptInterface
    fun setMediaArtwork(artworkKey: String, dataUrl: String) {
      if (artworkKey.isBlank() || dataUrl.isBlank()) return
      try {
        val base64Part = dataUrl.substringAfter("base64,", "")
        if (base64Part.isNotBlank()) {
          val bytes = Base64.decode(base64Part, Base64.DEFAULT)
          val bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
          if (bmp != null) {
            FurqaanMediaService.cacheArtwork(artworkKey, bmp)
            val intent = Intent(this@MainActivity, FurqaanMediaService::class.java).apply {
              action = FurqaanMediaService.ACTION_UPDATE
              putExtra("artworkUrl", artworkKey)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
              startForegroundService(intent)
            } else {
              startService(intent)
            }
          }
        }
      } catch (_: Exception) {
        // Ignore malformed image data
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
