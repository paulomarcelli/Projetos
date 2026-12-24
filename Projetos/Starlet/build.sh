set -eu
T=${TOOLS:-/tmp/stools}
B=$T/android-14
J=$T/android-34/android.jar
out=$(mktemp -d)
mkdir "$out/classes"
java -jar "$T/ecj.jar" -8 -proc:none -bootclasspath "$J:$B/core-lambda-stubs.jar" -d "$out/classes" Main.java
"$B/d8" --lib "$J" --min-api 29 --output "$out" "$out"/classes/studio/starlet/recap/*.class
"$B/aapt" package -f -M AndroidManifest.xml -S res -A web -I "$J" -F "$out/raw.apk"
(cd "$out"; python -m zipfile -c dex.zip classes.dex; python -c 'import zipfile;zipfile.ZipFile("raw.apk","a").write("classes.dex")')
"$B/zipalign" -f 4 "$out/raw.apk" "$out/aligned.apk"
if [ ! -f "$T/beta.jks" ]; then keytool -genkeypair -keystore "$T/beta.jks" -alias beta -keyalg RSA -keysize 2048 -validity 3650 -dname CN=StarletBeta -storepass:env STOREPASS; fi
"$B/apksigner" sign --ks "$T/beta.jks" --ks-pass env:STOREPASS --out ../shared/Starlet-08.apk "$out/aligned.apk"
"$B/apksigner" verify --verbose ../shared/Starlet-08.apk
