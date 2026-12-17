# Dragonstaff Android TV app

A small full-screen WebView wrapper that opens https://jamesssf.github.io/AETHERIA/ so the
TV remote's D-pad, OK and Back buttons go straight to the game. Game updates pushed to the
site appear in the app automatically; the APK only needs rebuilding if this wrapper changes.

Install on a TV: install the Downloader app, allow it to install unknown apps, and enter
`jamesssf.github.io/AETHERIA/app.apk`.

Build (Android SDK build-tools 35, platform 34):

    BT=$ANDROID_SDK/build-tools/35.0.0; PJ=$ANDROID_SDK/platforms/android-34/android.jar
    $BT/aapt2 compile --dir res -o build/res/
    $BT/aapt2 link -o build/base.apk -I $PJ --manifest AndroidManifest.xml --java build/gen build/res/*.flat
    javac -source 8 -target 8 -cp $PJ -d build/classes $(find src build/gen -name '*.java')
    $BT/d8 --min-api 21 --lib $PJ --output build/dex $(find build/classes -name '*.class')
    cp build/base.apk build/unsigned.apk && (cd build/dex && zip ../unsigned.apk classes.dex)
    $BT/zipalign -f 4 build/unsigned.apk build/aligned.apk
    $BT/apksigner sign --ks release.jks --out app.apk build/aligned.apk

Keep `release.jks` private and backed up: updates must be signed with the same key.
