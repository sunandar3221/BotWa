package com.sunandar.botwa

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BotStateTest {

    @Test
    fun utf8EmojiEventBytes_areDecodedSafely() {
        val raw = "[BOTWA_EVENT]{\"type\":\"log\",\"message\":\"🔑 Kode Pairing: ABCD-EFGH 🚀\"}"
        val bytes = raw.toByteArray(Charsets.UTF_8)
        val decoded = String(bytes, Charsets.UTF_8)

        assertTrue(decoded.startsWith("[BOTWA_EVENT]"))
        val json = JSONObject(decoded.removePrefix("[BOTWA_EVENT]"))
        assertEquals("log", json.getString("type"))
        assertTrue(json.getString("message").contains("🔑"))
        assertTrue(json.getString("message").contains("🚀"))
    }
}
