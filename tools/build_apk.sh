#!/bin/bash
# Builds dist/Keskidi.apk without Gradle, with the Android SDK tools.
# BUILD_NUMBER: Android version code, always higher than the previous one.
# ANDROID_KEY / ANDROID_KEY_PASSWORD: .p12 file (alias "tablee") and password file. Without them, a test key is created.
set -euo pipefail
cd "$(dirname "$0")/.."
VN=$(cat VERSION); BUILD_NUMBER=${BUILD_NUMBER:-$(bash tools/build_number.sh)}
if [ -z "${ANDROID_JAR:-}" ]; then
  : "${ANDROID_HOME:?Install the Android SDK, or set ANDROID_HOME}"
  BT=$(ls -d "$ANDROID_HOME"/build-tools/3[4-9]* | sort -V | tail -1)
  ANDROID_JAR=$(ls -d "$ANDROID_HOME"/platforms/android-3[4-9]*/android.jar | sort -V | head -1)
  AAPT2=$BT/aapt2; D8=$BT/lib/d8.jar; APKSIG=$BT/lib/apksigner.jar
fi
O=dist/apk; rm -rf $O; mkdir -p $O/cls $O/dex $O/gen dist/key
KEY=${ANDROID_KEY:-dist/key/test.p12}; PASS=${ANDROID_KEY_PASSWORD:-dist/key/test.txt}
if [ ! -f "$KEY" ]; then
  [ -z "${ANDROID_KEY:-}" ] || { echo "Key not found: $KEY" >&2; exit 1; }
  openssl rand -hex 16 > "$PASS"
  keytool -genkeypair -storetype PKCS12 -keystore "$KEY" -alias tablee -keyalg RSA -keysize 3072 -validity 12000 -dname CN=Keskidi -storepass "$(cat "$PASS")" 2>/dev/null
fi
openssl pkcs12 -in "$KEY" -passin "file:$PASS" -nokeys 2>/dev/null | openssl x509 -pubkey -noout | grep -v -- ---- | tr -d '\n' > dist/android/assets/cle.txt
SITE=$(python3 -c "import sys;sys.path.insert(0,'tools');import build;print(build.settings()['site'])")
cp -r android/java $O/java
sed "s#@SITE@#$SITE#g" android/java/fr/tablee/app/MainActivity.java > $O/java/fr/tablee/app/MainActivity.java  # no "-i": it differs on macOS
"$AAPT2" compile --dir android/res -o $O/res.zip
"$AAPT2" link $O/res.zip -I "$ANDROID_JAR" --manifest android/AndroidManifest.xml -A dist/android/assets --java $O/gen \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "$BUILD_NUMBER" --version-name "$VN" -o $O/u.apk
javac -nowarn -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d $O/cls $(find $O/java $O/gen -name '*.java') 2> $O/javac.txt || { cat $O/javac.txt; exit 1; }
if [ -n "${STRIP_PARAMETERS:-}" ]; then javac -cp "$D8" -d $O android/Strip.java; java -cp "$O:$D8" Strip $(find $O/cls -name '*.class'); fi
java -cp "$D8" com.android.tools.r8.D8 --release --lib "$ANDROID_JAR" --min-api 26 --output $O/dex $(find $O/cls -name '*.class')
(cd $O/dex && zip -q ../u.apk classes.dex)
javac -cp "$APKSIG" -d $O android/Sign.java
java -cp "$O:$APKSIG" Sign $O/u.apk dist/Keskidi.apk "$KEY" "$(cat "$PASS")"
python3 tools/make_update.py "$BUILD_NUMBER" "$KEY" "$PASS"
