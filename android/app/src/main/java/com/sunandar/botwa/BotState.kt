package com.sunandar.botwa

import android.os.Handler
import android.os.Looper
import java.util.concurrent.CopyOnWriteArraySet

object BotState {
    interface Listener {
        fun onStateChanged()
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private val listeners = CopyOnWriteArraySet<Listener>()

    @Volatile var isRunning: Boolean = false
        private set
    @Volatile var status: String = "Berhenti"
        private set
    @Volatile var pairingCode: String = ""
        private set
    @Volatile var qrData: String = ""
        private set

    private val logLines = ArrayDeque<String>(250)

    fun addListener(listener: Listener) {
        listeners.add(listener)
    }

    fun removeListener(listener: Listener) {
        listeners.remove(listener)
    }

    fun setRunning(running: Boolean) {
        isRunning = running
        if (!running) {
            status = "Berhenti"
            pairingCode = ""
            qrData = ""
        }
        notifyListeners()
    }

    fun setStatus(newStatus: String) {
        status = newStatus
        if (newStatus == "Terhubung") {
            pairingCode = ""
            qrData = ""
        }
        notifyListeners()
    }

    fun setPairingCode(code: String) {
        pairingCode = code
        qrData = ""
        status = "Menunggu Input Kode Pairing"
        notifyListeners()
    }

    fun setQr(qr: String) {
        qrData = qr
        pairingCode = ""
        status = "Scan QR Code"
        notifyListeners()
    }

    @Synchronized
    fun appendLog(line: String) {
        if (logLines.size >= 200) {
            logLines.removeFirst()
        }
        logLines.addLast(line)
        notifyListeners()
    }

    @Synchronized
    fun getLogsText(): String = logLines.joinToString("\n")

    @Synchronized
    fun clearLogs() {
        logLines.clear()
        notifyListeners()
    }

    private fun notifyListeners() {
        mainHandler.post {
            for (l in listeners) {
                l.onStateChanged()
            }
        }
    }
}
