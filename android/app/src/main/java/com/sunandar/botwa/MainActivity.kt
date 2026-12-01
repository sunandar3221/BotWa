package com.sunandar.botwa

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color as AndroidColor
import android.os.Build
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.google.zxing.BarcodeFormat
import com.google.zxing.qrcode.QRCodeWriter
import java.io.File

class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestNotificationPermissionIfNeeded()

        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    primary = Color(0xFF22C55E),
                    secondary = Color(0xFF38BDF8),
                    background = Color(0xFF0F1115),
                    surface = Color(0xFF181B22)
                )
            ) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    BotWaScreen()
                }
            }
        }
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

@Composable
fun BotWaScreen() {
    val context = LocalContext.current

    var isRunning by remember { mutableStateOf(BotState.isRunning) }
    var status by remember { mutableStateOf(BotState.status) }
    var pairingCode by remember { mutableStateOf(BotState.pairingCode) }
    var qrData by remember { mutableStateOf(BotState.qrData) }
    var logsText by remember { mutableStateOf(BotState.getLogsText()) }

    var selectedMode by remember { mutableStateOf("pairing") }
    var phoneInput by remember { mutableStateOf("") }

    DisposableEffect(Unit) {
        val listener = object : BotState.Listener {
            override fun onStateChanged() {
                isRunning = BotState.isRunning
                status = BotState.status
                pairingCode = BotState.pairingCode
                qrData = BotState.qrData
                logsText = BotState.getLogsText()
            }
        }
        BotState.addListener(listener)
        listener.onStateChanged()
        onDispose { BotState.removeListener(listener) }
    }

    val logScrollState = rememberScrollState()
    LaunchedEffect(logsText) {
        logScrollState.animateScrollTo(logScrollState.maxValue)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Text(
            text = "BotWa Android Host",
            color = Color.White,
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = "Status: $status",
            color = if (status == "Terhubung") Color(0xFF4ADE80) else Color(0xFF38BDF8),
            fontSize = 14.sp,
            modifier = Modifier.padding(top = 4.dp)
        )

        Spacer(modifier = Modifier.height(12.dp))

        Card(
            colors = CardDefaults.cardColors(containerColor = Color(0xFF181B22)),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.clickable { selectedMode = "pairing" }
                    ) {
                        RadioButton(
                            selected = selectedMode == "pairing",
                            onClick = { selectedMode = "pairing" }
                        )
                        Text("Pairing Code", color = Color.White, fontSize = 14.sp)
                    }
                    Spacer(modifier = Modifier.width(16.dp))
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.clickable { selectedMode = "qr" }
                    ) {
                        RadioButton(
                            selected = selectedMode == "qr",
                            onClick = { selectedMode = "qr" }
                        )
                        Text("QR Code", color = Color.White, fontSize = 14.sp)
                    }
                }

                if (selectedMode == "pairing") {
                    OutlinedTextField(
                        value = phoneInput,
                        onValueChange = { phoneInput = it },
                        label = { Text("Nomor WA Bot (contoh: 6281234567890)") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 8.dp)
                    )
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 10.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = {
                            val cleanPhone = phoneInput.trim()
                            if (selectedMode == "pairing" && cleanPhone.length < 9) {
                                Toast.makeText(context, "Masukkan nomor WA bot (contoh: 6281234567890)", Toast.LENGTH_SHORT).show()
                                return@Button
                            }
                            val intent = Intent(context, BotForegroundService::class.java).apply {
                                action = BotForegroundService.ACTION_START
                                putExtra(BotForegroundService.EXTRA_MODE, selectedMode)
                                putExtra(BotForegroundService.EXTRA_PHONE, cleanPhone)
                            }
                            ContextCompat.startForegroundService(context, intent)
                        },
                        enabled = !isRunning,
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF16A34A)),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Jalankan", color = Color.White)
                    }

                    Button(
                        onClick = {
                            val intent = Intent(context, BotForegroundService::class.java).apply {
                                action = BotForegroundService.ACTION_STOP
                            }
                            context.startService(intent)
                        },
                        enabled = isRunning,
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626)),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Stop", color = Color.White)
                    }

                    OutlinedButton(
                        onClick = {
                            if (isRunning) {
                                Toast.makeText(context, "Stop bot dulu sebelum reset sesi", Toast.LENGTH_SHORT).show()
                                return@OutlinedButton
                            }
                            val authDir = File(context.filesDir, "auth_session")
                            if (authDir.exists()) authDir.deleteRecursively()
                            BotState.clearLogs()
                            BotState.appendLog("🗑️ Sesi WhatsApp dihapus. Tekan Jalankan untuk pairing ulang.")
                            Toast.makeText(context, "Sesi dihapus", Toast.LENGTH_SHORT).show()
                        }
                    ) {
                        Text("Reset", color = Color(0xFFE5E7EB))
                    }
                }
            }
        }

        if (pairingCode.isNotEmpty()) {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 12.dp)
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp)
                ) {
                    Text(
                        "Masukkan di WhatsApp → Perangkat Tertaut:",
                        color = Color(0xFFCBD5E1),
                        fontSize = 12.sp
                    )
                    Text(
                        text = pairingCode,
                        color = Color(0xFF38BDF8),
                        fontSize = 28.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 4.sp,
                        modifier = Modifier.padding(vertical = 6.dp)
                    )
                    Button(
                        onClick = {
                            val clean = pairingCode.replace("-", "")
                            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                            cm.setPrimaryClip(ClipData.newPlainText("Pairing Code", clean))
                            Toast.makeText(context, "Kode disalin: $clean", Toast.LENGTH_SHORT).show()
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF0284C7))
                    ) {
                        Text("Salin Kode", color = Color.White)
                    }
                }
            }
        }

        if (qrData.isNotEmpty()) {
            val qrBitmap = remember(qrData) { generateQrBitmap(qrData) }
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 12.dp)
            ) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(12.dp)
                ) {
                    Image(
                        bitmap = qrBitmap.asImageBitmap(),
                        contentDescription = "QR Code Login WhatsApp",
                        modifier = Modifier.size(210.dp)
                    )
                }
            }
        }

        Text(
            text = "Log Aktivitas Bot:",
            color = Color(0xFF9CA3AF),
            fontSize = 12.sp,
            modifier = Modifier.padding(top = 12.dp, bottom = 4.dp)
        )

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .background(Color(0xFF090B0E), RoundedCornerShape(10.dp))
                .padding(10.dp)
                .verticalScroll(logScrollState)
        ) {
            Text(
                text = if (logsText.isEmpty()) "Siap dijalankan..." else logsText,
                color = Color(0xFFD1D5DB),
                fontFamily = FontFamily.Monospace,
                fontSize = 11.sp
            )
        }

        Text(
            text = "BotWa by Sunandar — GNU AGPL-3.0",
            color = Color(0xFF6B7280),
            fontSize = 11.sp,
            modifier = Modifier
                .align(Alignment.CenterHorizontally)
                .padding(top = 8.dp)
        )
    }
}

private fun generateQrBitmap(data: String): Bitmap {
    val size = 512
    val bitMatrix = QRCodeWriter().encode(data, BarcodeFormat.QR_CODE, size, size)
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.RGB_565)
    for (x in 0 until size) {
        for (y in 0 until size) {
            bmp.setPixel(x, y, if (bitMatrix[x, y]) AndroidColor.BLACK else AndroidColor.WHITE)
        }
    }
    return bmp
}
