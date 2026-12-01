# Keep NodeBridge JNI callback called from native C++
-keep class com.sunandar.botwa.NodeBridge {
    public static void onNativeLog(java.lang.String);
}
