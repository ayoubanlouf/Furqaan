package com.furqaan.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import android.util.LruCache
import androidx.core.app.NotificationCompat
import androidx.media.app.NotificationCompat.MediaStyle
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class FurqaanMediaService : Service() {
    companion object {
        const val CHANNEL_ID = "furqaan_playback"
        const val NOTIFICATION_ID = 1001
        const val ACTION_UPDATE = "com.furqaan.app.ACTION_UPDATE"
        const val ACTION_POSITION = "com.furqaan.app.ACTION_POSITION"
        const val ACTION_STOP = "com.furqaan.app.ACTION_STOP"
        const val ACTION_PLAY = "com.furqaan.app.ACTION_PLAY"
        const val ACTION_PAUSE = "com.furqaan.app.ACTION_PAUSE"
        const val ACTION_NEXT = "com.furqaan.app.ACTION_NEXT"
        const val ACTION_PREV = "com.furqaan.app.ACTION_PREV"

        @Volatile
        var onMediaAction: ((String) -> Unit)? = null

        private val sharedArtworkCache = LruCache<String, Bitmap>(12)

        fun cacheArtwork(key: String, bitmap: Bitmap) {
            sharedArtworkCache.put(key, bitmap)
        }

        fun getCachedArtwork(key: String): Bitmap? = sharedArtworkCache.get(key)
    }

    private lateinit var mediaSession: MediaSessionCompat
    private val mainHandler = Handler(Looper.getMainLooper())
    private val artworkExecutor = Executors.newSingleThreadExecutor()

    private var currentTitle: String = "Furqaan"
    private var currentArtist: String = "Quran Audio"
    private var currentPlaying: Boolean = false
    private var currentArtworkUrl: String = ""
    private var currentArtworkBitmap: Bitmap? = null
    private var currentDurationMs: Long = 0L
    private var currentPositionMs: Long = 0L
    private var currentSpeed: Float = 1f

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        mediaSession = MediaSessionCompat(this, "FurqaanMediaSession").apply {
            setCallback(object : MediaSessionCompat.Callback() {
                override fun onPlay() {
                    onMediaAction?.invoke("play")
                }

                override fun onPause() {
                    onMediaAction?.invoke("pause")
                }

                override fun onSkipToNext() {
                    onMediaAction?.invoke("next")
                }

                override fun onSkipToPrevious() {
                    onMediaAction?.invoke("prev")
                }

                override fun onSeekTo(pos: Long) {
                    onMediaAction?.invoke("seek:${pos / 1000.0}")
                }
            })
            isActive = true
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                cleanupAndStop()
                return START_NOT_STICKY
            }
            ACTION_PLAY -> onMediaAction?.invoke("play")
            ACTION_PAUSE -> onMediaAction?.invoke("pause")
            ACTION_NEXT -> onMediaAction?.invoke("next")
            ACTION_PREV -> onMediaAction?.invoke("prev")
            ACTION_POSITION -> {
                val pos = intent.getLongExtra("positionMs", currentPositionMs)
                val dur = intent.getLongExtra("durationMs", currentDurationMs)
                val playing = intent.getBooleanExtra("playing", currentPlaying)
                val speed = intent.getFloatExtra("speed", currentSpeed)
                val durationChanged = dur != currentDurationMs && dur > 0L
                currentPositionMs = pos.coerceAtLeast(0L)
                if (dur > 0L) currentDurationMs = dur
                currentPlaying = playing
                currentSpeed = if (speed > 0f) speed else 1f
                updatePlaybackState()
                if (durationChanged) {
                    updateMetadata()
                }
            }
            ACTION_UPDATE -> {
                currentTitle = intent.getStringExtra("title") ?: currentTitle
                currentArtist = intent.getStringExtra("artist") ?: currentArtist
                currentPlaying = intent.getBooleanExtra("playing", currentPlaying)
                val dur = intent.getLongExtra("durationMs", -1L)
                if (dur >= 0L) currentDurationMs = dur
                val pos = intent.getLongExtra("positionMs", -1L)
                if (pos >= 0L) currentPositionMs = pos
                val speed = intent.getFloatExtra("speed", currentSpeed)
                if (speed > 0f) currentSpeed = speed

                val newArtworkUrl = intent.getStringExtra("artworkUrl") ?: ""
                if (newArtworkUrl != currentArtworkUrl || (newArtworkUrl.isNotBlank() && currentArtworkBitmap == null)) {
                    currentArtworkUrl = newArtworkUrl
                    currentArtworkBitmap = if (newArtworkUrl.isNotBlank()) {
                        getCachedArtwork(newArtworkUrl)
                    } else {
                        null
                    }
                    if (newArtworkUrl.startsWith("http") && currentArtworkBitmap == null) {
                        fetchArtworkAsync(newArtworkUrl)
                    }
                }
                updateSessionAndNotification()
            }
        }
        return START_NOT_STICKY
    }

    private fun fetchArtworkAsync(urlStr: String) {
        artworkExecutor.execute {
            try {
                val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 5000
                    readTimeout = 5000
                    instanceFollowRedirects = true
                }
                conn.inputStream.use { stream ->
                    val bmp = BitmapFactory.decodeStream(stream)
                    if (bmp != null) {
                        cacheArtwork(urlStr, bmp)
                        mainHandler.post {
                            if (currentArtworkUrl == urlStr) {
                                currentArtworkBitmap = bmp
                                updateSessionAndNotification()
                            }
                        }
                    }
                }
                conn.disconnect()
            } catch (_: Exception) {
                // Keep text-only metadata if reciter image cannot be fetched offline
            }
        }
    }

    private fun updatePlaybackState() {
        val state = if (currentPlaying) {
            PlaybackStateCompat.STATE_PLAYING
        } else {
            PlaybackStateCompat.STATE_PAUSED
        }
        val effectiveSpeed = if (currentPlaying) currentSpeed else 0f
        mediaSession.setPlaybackState(
            PlaybackStateCompat.Builder()
                .setActions(
                    PlaybackStateCompat.ACTION_PLAY or
                        PlaybackStateCompat.ACTION_PAUSE or
                        PlaybackStateCompat.ACTION_PLAY_PAUSE or
                        PlaybackStateCompat.ACTION_SKIP_TO_NEXT or
                        PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS or
                        PlaybackStateCompat.ACTION_SEEK_TO
                )
                .setState(state, currentPositionMs.coerceAtLeast(0L), effectiveSpeed)
                .build()
        )
    }

    private fun updateMetadata() {
        val builder = MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, currentTitle)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, currentArtist)
        if (currentDurationMs > 0L) {
            builder.putLong(MediaMetadataCompat.METADATA_KEY_DURATION, currentDurationMs)
        }
        currentArtworkBitmap?.let { bmp ->
            builder.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, bmp)
            builder.putBitmap(MediaMetadataCompat.METADATA_KEY_ART, bmp)
            builder.putBitmap(MediaMetadataCompat.METADATA_KEY_DISPLAY_ICON, bmp)
        }
        mediaSession.setMetadata(builder.build())
    }

    private fun updateSessionAndNotification() {
        updatePlaybackState()
        updateMetadata()
        startForeground(NOTIFICATION_ID, buildNotification())
    }

    private fun buildNotification(): Notification {
        val launchIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val contentPending = PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val prevPending = serviceActionIntent(ACTION_PREV, 1)
        val playPauseAction = if (currentPlaying) ACTION_PAUSE else ACTION_PLAY
        val playPausePending = serviceActionIntent(playPauseAction, 2)
        val nextPending = serviceActionIntent(ACTION_NEXT, 3)

        val playPauseIcon = if (currentPlaying) {
            android.R.drawable.ic_media_pause
        } else {
            android.R.drawable.ic_media_play
        }
        val playPauseLabel = if (currentPlaying) "Pause" else "Play"

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(currentTitle)
            .setContentText(currentArtist)
            .setSmallIcon(R.drawable.ic_stat_furqaan)
            .setColor(Color.parseColor("#10B981"))
            .setContentIntent(contentPending)
            .setOnlyAlertOnce(true)
            .setOngoing(currentPlaying)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .addAction(android.R.drawable.ic_media_previous, "Previous", prevPending)
            .addAction(playPauseIcon, playPauseLabel, playPausePending)
            .addAction(android.R.drawable.ic_media_next, "Next", nextPending)
            .setStyle(
                MediaStyle()
                    .setMediaSession(mediaSession.sessionToken)
                    .setShowActionsInCompactView(0, 1, 2)
            )
        currentArtworkBitmap?.let { bmp ->
            builder.setLargeIcon(bmp)
        }
        return builder.build()
    }

    private fun serviceActionIntent(action: String, reqCode: Int): PendingIntent {
        val intent = Intent(this, FurqaanMediaService::class.java).setAction(action)
        return PendingIntent.getService(
            this,
            reqCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Quran Playback",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Lock-screen and notification playback controls"
                setShowBadge(false)
            }
            val nm = getSystemService(NotificationManager::class.java)
            nm?.createNotificationChannel(channel)
        }
    }

    private fun cleanupAndStop() {
        if (::mediaSession.isInitialized) {
            mediaSession.isActive = false
            mediaSession.release()
        }
        stopForeground(STOP_FOREGROUND_REMOVE)
        val nm = getSystemService(NotificationManager::class.java)
        nm?.cancel(NOTIFICATION_ID)
        stopSelf()
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        super.onTaskRemoved(rootIntent)
        cleanupAndStop()
    }

    override fun onDestroy() {
        artworkExecutor.shutdownNow()
        if (::mediaSession.isInitialized) {
            mediaSession.isActive = false
            mediaSession.release()
        }
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
