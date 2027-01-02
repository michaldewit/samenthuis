#include <jni.h>
#include <stdlib.h>
#include <string.h>
#include "_cgo_export.h"

JNIEXPORT jbyteArray JNICALL Java_nl_samenthuis_localprobe_MainActivity_command(
    JNIEnv *env, jclass type, jstring path, jstring request) {
    (void)type;
    const char *db = (*env)->GetStringUTFChars(env, path, NULL);
    if (db == NULL) return NULL;
    const char *input = (*env)->GetStringUTFChars(env, request, NULL);
    if (input == NULL) {
        (*env)->ReleaseStringUTFChars(env, path, db);
        return NULL;
    }
    char *output = localCommand((char *)db, (char *)input);
    (*env)->ReleaseStringUTFChars(env, request, input);
    (*env)->ReleaseStringUTFChars(env, path, db);
    jsize length = (jsize)strlen(output);
    jbyteArray bytes = (*env)->NewByteArray(env, length);
    if (bytes != NULL) (*env)->SetByteArrayRegion(env, bytes, 0, length, (const jbyte *)output);
    free(output);
    return bytes;
}
