#!/bin/bash
# Fabrique dist/Keskidi.apk sans Gradle, avec les outils du SDK Android.
# NUMERO : numéro de version Android, toujours plus grand que le précédent.
# CLE_ANDROID / CLE_ANDROID_MDP : fichier .p12 (alias « tablee ») et fichier du mot de passe. Sans eux, une clé d'essai est créée.
set -euo pipefail
cd "$(dirname "$0")/.."
VN=$(cat VERSION); NUMERO=${NUMERO:-$(bash outils/numero.sh)}
if [ -z "${ANDROID_JAR:-}" ]; then
  : "${ANDROID_HOME:?Installe le SDK Android, ou définis ANDROID_HOME}"
  BT=$(ls -d "$ANDROID_HOME"/build-tools/3[4-9]* | sort -V | tail -1)
  ANDROID_JAR=$(ls -d "$ANDROID_HOME"/platforms/android-3[4-9]*/android.jar | sort -V | head -1)
  AAPT2=$BT/aapt2; D8=$BT/lib/d8.jar; APKSIG=$BT/lib/apksigner.jar
fi
O=dist/apk; rm -rf $O; mkdir -p $O/cls $O/dex $O/gen dist/cle
CLE=${CLE_ANDROID:-dist/cle/essai.p12}; MDP=${CLE_ANDROID_MDP:-dist/cle/essai.txt}
if [ ! -f "$CLE" ]; then
  [ -z "${CLE_ANDROID:-}" ] || { echo "Clé introuvable : $CLE" >&2; exit 1; }
  openssl rand -hex 16 > "$MDP"
  keytool -genkeypair -storetype PKCS12 -keystore "$CLE" -alias tablee -keyalg RSA -keysize 3072 -validity 12000 -dname CN=Keskidi -storepass "$(cat "$MDP")" 2>/dev/null
fi
openssl pkcs12 -in "$CLE" -passin "file:$MDP" -nokeys 2>/dev/null | openssl x509 -pubkey -noout | grep -v -- ---- | tr -d '\n' > dist/android/assets/cle.txt
SITE=$(python3 -c "import sys;sys.path.insert(0,'outils');import construire;print(construire.reglages()['site'])")
cp -r android/java $O/java
sed "s#@SITE@#$SITE#g" android/java/fr/tablee/app/MainActivity.java > $O/java/fr/tablee/app/MainActivity.java  # sans « -i », différent sur Mac
"$AAPT2" compile --dir android/res -o $O/res.zip
"$AAPT2" link $O/res.zip -I "$ANDROID_JAR" --manifest android/AndroidManifest.xml -A dist/android/assets --java $O/gen \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "$NUMERO" --version-name "$VN" -o $O/u.apk
javac -nowarn -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d $O/cls $(find $O/java $O/gen -name '*.java') 2> $O/javac.txt || { cat $O/javac.txt; exit 1; }
if [ -n "${RETIRER_PARAMETRES:-}" ]; then javac -cp "$D8" -d $O android/Strip.java; java -cp "$O:$D8" Strip $(find $O/cls -name '*.class'); fi
java -cp "$D8" com.android.tools.r8.D8 --release --lib "$ANDROID_JAR" --min-api 26 --output $O/dex $(find $O/cls -name '*.class')
(cd $O/dex && zip -q ../u.apk classes.dex)
javac -cp "$APKSIG" -d $O android/Sign.java
java -cp "$O:$APKSIG" Sign $O/u.apk dist/Keskidi.apk "$CLE" "$(cat "$MDP")"
python3 outils/paquet.py "$NUMERO" "$CLE" "$MDP"
