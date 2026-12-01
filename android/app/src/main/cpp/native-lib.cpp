#include <jni.h>
#include <string>
#include <vector>
#include <thread>
#include <cstring>
#include <cstdio>
#include <unistd.h>
#include <android/log.h>
#include "node.h"

#define LOG_TAG "BotWaNode"

static JavaVM *g_jvm = nullptr;
static jclass g_bridge_cls = nullptr;
static jmethodID g_on_log_bytes_method = nullptr;

static void forward_pipe_to_java(int fd) {
    FILE *stream = fdopen(fd, "r");
    if (!stream) return;

    char buf[4096];
    while (fgets(buf, sizeof(buf), stream) != nullptr) {
        size_t len = strlen(buf);
        while (len > 0 && (buf[len - 1] == '\n' || buf[len - 1] == '\r')) {
            buf[--len] = '\0';
        }
        if (len == 0) continue;

        __android_log_print(ANDROID_LOG_INFO, LOG_TAG, "%s", buf);

        if (g_jvm && g_bridge_cls && g_on_log_bytes_method) {
            JNIEnv *env = nullptr;
            bool attached = false;
            if (g_jvm->GetEnv(reinterpret_cast<void **>(&env), JNI_VERSION_1_6) != JNI_OK) {
                if (g_jvm->AttachCurrentThread(&env, nullptr) == JNI_OK) {
                    attached = true;
                }
            }
            if (env) {
                // Pass raw UTF-8 bytes so 4-byte emojis never trigger JNI NewStringUTF Modified-UTF8 abort
                jbyteArray arr = env->NewByteArray(static_cast<jsize>(len));
                if (arr) {
                    env->SetByteArrayRegion(arr, 0, static_cast<jsize>(len), reinterpret_cast<const jbyte *>(buf));
                    env->CallStaticVoidMethod(g_bridge_cls, g_on_log_bytes_method, arr);
                    env->DeleteLocalRef(arr);
                }
            }
            if (attached) {
                g_jvm->DetachCurrentThread();
            }
        }
    }
    fclose(stream);
}

static void start_stdio_redirect() {
    static bool started = false;
    if (started) return;
    started = true;

    setvbuf(stdout, nullptr, _IONBF, 0);
    setvbuf(stderr, nullptr, _IONBF, 0);

    int out_pipe[2];
    int err_pipe[2];
    if (pipe(out_pipe) == 0) {
        dup2(out_pipe[1], STDOUT_FILENO);
        close(out_pipe[1]);
        std::thread(forward_pipe_to_java, out_pipe[0]).detach();
    }
    if (pipe(err_pipe) == 0) {
        dup2(err_pipe[1], STDERR_FILENO);
        close(err_pipe[1]);
        std::thread(forward_pipe_to_java, err_pipe[0]).detach();
    }
}

extern "C" JNIEXPORT jint JNICALL
Java_com_sunandar_botwa_NodeBridge_startNodeWithArguments(
    JNIEnv *env,
    jobject /* this */,
    jobjectArray arguments
) {
    if (!g_jvm) {
        env->GetJavaVM(&g_jvm);
    }
    if (!g_bridge_cls) {
        jclass localCls = env->FindClass("com/sunandar/botwa/NodeBridge");
        g_bridge_cls = reinterpret_cast<jclass>(env->NewGlobalRef(localCls));
        g_on_log_bytes_method = env->GetStaticMethodID(g_bridge_cls, "onNativeLogBytes", "([B)V");
    }

    start_stdio_redirect();

    jsize argc = env->GetArrayLength(arguments);
    std::vector<std::string> args_storage;
    std::vector<char *> argv;
    args_storage.reserve(argc);
    argv.reserve(argc);

    for (jsize i = 0; i < argc; ++i) {
        auto jstr = reinterpret_cast<jstring>(env->GetObjectArrayElement(arguments, i));
        const char *cstr = env->GetStringUTFChars(jstr, nullptr);
        args_storage.emplace_back(cstr ? cstr : "");
        env->ReleaseStringUTFChars(jstr, cstr);
        env->DeleteLocalRef(jstr);
    }

    for (auto &s : args_storage) {
        argv.push_back(const_cast<char *>(s.c_str()));
    }

    return node::Start(argc, argv.data());
}
