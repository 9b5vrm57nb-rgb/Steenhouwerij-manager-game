#!/bin/bash
# Start de app in een Android-emulator en controleert de ZELFTEST-regel die js/native.js in een testversie schrijft.
# Gebruik: bash test-emulator.sh <testversie.apk> <gewone versie.apk>
set -euo pipefail
DEBUG="$1"; RELEASE="$2"; ID=be.steenhouwerijmanager.app; API=${API:-35}
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
# avdmanager en emulator moeten dezelfde map gebruiken
export ANDROID_AVD_HOME="${ANDROID_AVD_HOME:-$HOME/.android/avd}"; mkdir -p "$ANDROID_AVD_HOME"
IMG="system-images;android-$API;google_apis;x86_64"
yes | sdkmanager --licenses > /dev/null 2>&1 || true
sdkmanager "emulator" "$IMG" > /dev/null
echo no | avdmanager create avd -f -n gsm -k "$IMG" -d pixel_6 > /dev/null
emulator -avd gsm -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect > emulator.log 2>&1 &
EMU=$!
klaar() { [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d "\r")" = 1 ]; }
for _ in $(seq 1 120); do
  klaar && break
  kill -0 $EMU 2>/dev/null || { echo "::error::De emulator is gestopt"; tail -30 emulator.log; exit 1; }
  sleep 3
done
klaar || { echo "::error::De emulator start niet op"; tail -40 emulator.log; adb devices; exit 1; }
adb shell settings put global window_animation_scale 0
foto() { adb exec-out screencap -p > "$1.png"; }
start() { # $1 = naam van het logboek
  adb logcat -c; adb shell am start -W -n "$ID/.MainActivity" > /dev/null
  for _ in $(seq 1 45); do adb logcat -d > "$1.log"; grep -q ZELFTEST "$1.log" && return 0; sleep 2; done
  echo "::error::Geen ZELFTEST gekregen"; grep -iE "capacitor|chromium|AndroidRuntime" "$1.log" | tail -50; foto fout; return 1
}
adb install -r "$DEBUG" > /dev/null
start eerste; sleep 3; foto scherm1
adb shell am force-stop "$ID"; sleep 1
start tweede; sleep 2
adb shell input keyevent KEYCODE_BACK; sleep 2; foto scherm2
adb logcat -d > derde.log
python3 - <<'P'
import json,re,sys
def lees(f):
    t=open(f,errors='replace').read();m=re.search(r'ZELFTEST (\{.*?\})',t)
    return json.loads(m.group(1)),[l for l in t.splitlines() if re.search(r'FATAL EXCEPTION|Capacitor/Console.*E/|Uncaught|TypeError|ReferenceError|is not implemented',l)]
a,f1=lees('eerste.log');b,f2=lees('tweede.log');_,f3=lees('derde.log')
print(json.dumps(a),json.dumps(b),*f1,*f3,sep='\n')
ok={'bewaard op het toestel':a['bewaard'] and b['bewaard'],'zelfde spel na herstarten':a['gid']==b['gid'],'trillen aangeroepen':a['trillen'],
    'meldingen antwoorden':a.get('meldingen') is not None,'lettertype geladen':a['lettertype'],'knop Als app verborgen':a['app'],'geen fouten in het spel':not f1 and not f3}
for k,v in ok.items(): print('✓' if v else '✗',k)
sys.exit(0 if all(ok.values()) else 1)
P
# De gewone versie moet ook starten (die heeft geen zelftest)
adb uninstall "$ID" > /dev/null; adb install "$RELEASE" > /dev/null; adb logcat -c
adb shell am start -W -n "$ID/.MainActivity" > /dev/null; sleep 12; foto scherm3
adb logcat -d | grep -E "FATAL EXCEPTION" && { echo "✗ gewone versie crasht"; exit 1; }
adb shell pidof "$ID" > /dev/null || { echo "✗ gewone versie draait niet"; exit 1; }
echo "✓ gewone versie start"
# Kleine schermafdrukken in het logboek, zodat je ze ook zonder download kunt bekijken
python3 -c "import PIL" 2>/dev/null || pip install -q pillow --break-system-packages
python3 - <<'P'
import base64,io
from PIL import Image
for n in (1,2,3):
    im=Image.open(f'scherm{n}.png').convert('RGB');im.thumbnail((420,940));b=io.BytesIO();im.save(b,'JPEG',quality=60);print(f'BEELD{n}',base64.b64encode(b.getvalue()).decode())
P
adb emu kill > /dev/null 2>&1 || true
