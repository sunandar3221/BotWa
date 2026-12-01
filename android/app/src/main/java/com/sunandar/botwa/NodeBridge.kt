package com.sunandar.botwa

import org.json.JSONObject

object NodeBridge {
    init {
        System.loadLibrary("c++_shared")
        System.loadLibrary("node")
        System.loadLibrary("native-lib")
    }

    external fun startNodeWithArguments(arguments: Array<String>): Int

    @JvmStatic
    fun onNativeLogBytes(bytes: ByteArray) {
        val line = String(bytes, Charsets.UTF_8)
        onNativeLog(line)
    }

    @JvmStatic
    fun onNativeLog(line: String) {
        if (line.startsWith("[BOTWA_EVENT]")) {
            val rawJson = line.removePrefix("[BOTWA_EVENT]").trim()
            try {
                val obj = JSONObject(rawJson)
                when (obj.optString("type")) {
                    "pairing_code" -> BotState.setPairingCode(obj.optString("code"))
                    "qr" -> BotState.setQr(obj.optString("qr"))
                    "status" -> BotState.setStatus(obj.optString("status"))
                    "log" -> BotState.appendLog(obj.optString("message"))
                }
                return
            } catch (_: Exception) {
            }
        }
        BotState.appendLog(line)
    }
}
