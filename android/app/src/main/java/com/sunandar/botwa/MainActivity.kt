package com.sunandar.botwa

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.google.zxing.BarcodeFormat
import com.google.zxing.qrcode.QRCodeWriter
import java.io.File

class MainActivity : AppCompatActivity(), BotState.Listener {

    private lateinit var tvStatus: TextView
    private lateinit var rgMode: RadioGroup
    private lateinit var rbPairing: RadioButton
    private lateinit var rbQr: RadioButton
    private lateinit var etPhone: EditText
    private lateinit var btnStart: Button
    private lateinit var btnStop: Button
    private lateinit var btnResetSession: Button
    private lateinit var cardPairing: LinearLayout
    private lateinit var tvPairingCode: TextView
    private lateinit var btnCopyCode: Button
    private lateinit var cardQr: LinearLayout
    private lateinit var ivQr: ImageView
    private lateinit var scrollLogs: ScrollView
    private lateinit var tvLogs: TextView

    private var lastQrRendered: String = ""

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        tvStatus = findViewById(R.id.tvStatus)
        rgMode = findViewById(R.id.rgMode)
        rbPairing = findViewById(R.id.rbPairing)
        rbQr = findViewById(R.id.rbQr)
        etPhone = findViewById(R.id.etPhone)
        btnStart = findViewById(R.id.btnStart)
        btnStop = findViewById(R.id.btnStop)
        btnResetSession = findViewById(R.id.btnResetSession)
        cardPairing = findViewById(R.id.cardPairing)
        tvPairingCode = findViewById(R.id.tvPairingCode)
        btnCopyCode = findViewById(R.id.btnCopyCode)
        cardQr = findViewById(R.id.cardQr)
        ivQr = findViewById(R.id.ivQr)
        scrollLogs = findViewById(R.id.scrollLogs)
        tvLogs = findViewById(R.id.tvLogs)

        requestNotificationPermissionIfNeeded()

        rgMode.setOnCheckedChangeListener { _, checkedId ->
            etPhone.visibility = if (checkedId == R.id.rbPairing) View.VISIBLE else View.GONE
        }

        btnStart.setOnClickListener {
            val mode = if (rbPairing.isChecked) "pairing" else "qr"
            val phone = etPhone.text.toString().trim()
            if (mode == "pairing" && phone.length < 9) {
                Toast.makeText(this, "Masukkan nomor WA bot (contoh: 6281234567890)", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }

            val intent = Intent(this, BotForegroundService::class.java).apply {
                action = BotForegroundService.ACTION_START
                putExtra(BotForegroundService.EXTRA_MODE, mode)
                putExtra(BotForegroundService.EXTRA_PHONE, phone)
            }
            ContextCompat.startForegroundService(this, intent)
        }

        btnStop.setOnClickListener {
            val intent = Intent(this, BotForegroundService::class.java).apply {
                action = BotForegroundService.ACTION_STOP
            }
            startService(intent)
        }

        btnResetSession.setOnClickListener {
            if (BotState.isRunning) {
                Toast.makeText(this, "Stop bot terlebih dahulu sebelum reset sesi", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            val authDir = File(filesDir, "auth_session")
            if (authDir.exists()) authDir.deleteRecursively()
            BotState.clearLogs()
            BotState.appendLog("🗑️ Sesi WhatsApp dihapus. Silakan Start Bot untuk pairing ulang.")
            Toast.makeText(this, "Sesi dihapus", Toast.LENGTH_SHORT).show()
        }

        btnCopyCode.setOnClickListener {
            val code = tvPairingCode.text.toString().replace("-", "")
            val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            clipboard.setPrimaryClip(ClipData.newPlainText("Pairing Code", code))
            Toast.makeText(this, "Kode disalin: $code", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onStart() {
        super.onStart()
        BotState.addListener(this)
        onStateChanged()
    }

    override fun onStop() {
        BotState.removeListener(this)
        super.onStop()
    }

    override fun onStateChanged() {
        tvStatus.text = "Status: ${BotState.status}"
        btnStart.isEnabled = !BotState.isRunning
        btnStop.isEnabled = BotState.isRunning

        if (BotState.pairingCode.isNotEmpty()) {
            cardPairing.visibility = View.VISIBLE
            tvPairingCode.text = BotState.pairingCode
        } else {
            cardPairing.visibility = View.GONE
        }

        if (BotState.qrData.isNotEmpty()) {
            cardQr.visibility = View.VISIBLE
            if (BotState.qrData != lastQrRendered) {
                lastQrRendered = BotState.qrData
                ivQr.setImageBitmap(generateQrBitmap(BotState.qrData))
            }
        } else {
            cardQr.visibility = View.GONE
            lastQrRendered = ""
        }

        tvLogs.text = BotState.getLogsText()
        scrollLogs.post { scrollLogs.fullScroll(View.FOCUS_DOWN) }
    }

    private fun generateQrBitmap(data: String): Bitmap {
        val size = 512
        val bitMatrix = QRCodeWriter().encode(data, BarcodeFormat.QR_CODE, size, size)
        val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.RGB_565)
        for (x in 0 until size) {
            for (y in 0 until size) {
                bmp.setPixel(x, y, if (bitMatrix[x, y]) Color.BLACK else Color.WHITE)
            }
        }
        return bmp
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 101)
            }
        }
    }
}
