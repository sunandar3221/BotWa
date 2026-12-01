package com.sunandar.botwa

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.system.Os
import androidx.core.app.NotificationCompat
import java.io.File
import java.io.FileOutputStream

class BotForegroundService : Service() {

    companion object {
        const val ACTION_START = "com.sunandar.botwa.START"
        const val ACTION_STOP = "com.sunandar.botwa.STOP"
        const val EXTRA_MODE = "mode"
        const val EXTRA_PHONE = "phone"
        private const val CHANNEL_ID = "botwa_service_channel"
        private const val NOTIF_ID = 1001
    }

    private var wakeLock: PowerManager.WakeLock? = null
    private var nodeThread: Thread? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopBotAndService()
                return START_NOT_STICKY
            }
            ACTION_START -> {
                val mode = intent.getStringExtra(EXTRA_MODE) ?: "pairing"
                val phone = intent.getStringExtra(EXTRA_PHONE) ?: ""
                startForegroundWithNotif()
                startBotEngine(mode, phone)
            }
        }
        return START_STICKY
    }

    private fun startForegroundWithNotif() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "BotWa Hosting Service",
                NotificationManager.IMPORTANCE_LOW
            )
            manager.createNotificationChannel(channel)
        }

        val openIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE
        )

        val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("BotWa Aktif")
            .setContentText("Bot stiker WhatsApp sedang berjalan di latar belakang")
            .setSmallIcon(android.R.drawable.stat_sys_data_bluetooth)
            .setContentIntent(openIntent)
            .setOngoing(true)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        } else {
            startForeground(NOTIF_ID, notification)
        }

        if (wakeLock == null) {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "BotWa::HostLock")
            wakeLock?.acquire(24 * 60 * 60 * 1000L)
        }
    }

    private fun startBotEngine(mode: String, phone: String) {
        if (BotState.isRunning) return

        BotState.setRunning(true)
        BotState.setStatus("Menyiapkan runtime...")
        BotState.appendLog("⏳ Mengekstrak aset bot...")

        nodeThread = Thread {
            try {
                val botDir = File(filesDir, "bot")
                extractAssetsIfNeeded(botDir)

                val authDir = File(filesDir, "auth_session").apply { mkdirs() }
                val tmpDir = File(cacheDir, "bot_tmp").apply { mkdirs() }
                val ffmpegBin = File(applicationInfo.nativeLibraryDir, "libffmpeg.so")

                Os.setenv("BOT_MODE", mode, true)
                Os.setenv("BOT_PHONE", phone, true)
                Os.setenv("BOT_AUTH_DIR", authDir.absolutePath, true)
                Os.setenv("BOT_FFMPEG_PATH", ffmpegBin.absolutePath, true)
                Os.setenv("BOT_TMP_DIR", tmpDir.absolutePath, true)
                Os.setenv("HOME", filesDir.absolutePath, true)

                BotState.appendLog("🚀 Menjalankan Node.js BotWa...")
                val entryFile = File(botDir, "android-entry.js").absolutePath
                val exitCode = NodeBridge.startNodeWithArguments(arrayOf("node", entryFile))
                BotState.appendLog("ℹ️ Node.js berhenti (exit code: $exitCode)")
            } catch (e: Exception) {
                BotState.appendLog("❌ Error runtime: ${e.message}")
            } finally {
                BotState.setRunning(false)
            }
        }.apply {
            name = "BotWaNodeThread"
            start()
        }
    }

    private fun extractAssetsIfNeeded(targetDir: File) {
        val marker = File(targetDir, ".version_3")
        if (marker.exists()) return

        if (targetDir.exists()) {
            targetDir.deleteRecursively()
        }
        copyAssetDir("bot", targetDir)
        marker.createNewFile()
    }

    private fun copyAssetDir(assetPath: String, destDir: File) {
        val list = assets.list(assetPath) ?: return
        if (list.isEmpty()) {
            destDir.parentFile?.mkdirs()
            assets.open(assetPath).use { input ->
                FileOutputStream(destDir).use { output ->
                    input.copyTo(output)
                }
            }
        } else {
            destDir.mkdirs()
            for (child in list) {
                copyAssetDir("$assetPath/$child", File(destDir, child))
            }
        }
    }

    private fun stopBotAndService() {
        try {
            wakeLock?.let { if (it.isHeld) it.release() }
        } catch (_: Exception) {
        }
        BotState.setRunning(false)
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
        android.os.Process.killProcess(android.os.Process.myPid())
    }

    override fun onDestroy() {
        try {
            wakeLock?.let { if (it.isHeld) it.release() }
        } catch (_: Exception) {
        }
        super.onDestroy()
    }
}
