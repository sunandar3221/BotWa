# Keep NodeBridge JNI callbacks called from native C++
-keep class com.sunandar.botwa.NodeBridge {
    public static void onNativeLog(java.lang.String);
    public static void onNativeLogBytes(byte[]);
}
