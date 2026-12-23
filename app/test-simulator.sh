#!/bin/bash
# Start de app in een iPhone-simulator en controleert de ZELFTEST-regel die js/native.js in een testversie schrijft.
# Gebruik (op een Mac): bash test-simulator.sh <pad naar App.app>
set -euo pipefail
APP="$1"; ID=be.steenhouwerijmanager.app
UDID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']
l=[x for k in sorted(d) if 'iOS' in k for x in d[k] if x['name'].startswith('iPhone')]
print(l[-1]['udid']); print(l[-1]['name'],file=sys.stderr)")
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b > /dev/null
xcrun simctl install "$UDID" "$APP"
start() { # $1 = naam van het logboek
  xcrun simctl launch --console-pty --terminate-running-process "$UDID" "$ID" > "$1.log" 2>&1 &
  # ruim wachten: de Macs van GitHub zijn soms heel traag
  for _ in $(seq 1 180); do grep -q "ZELFTEST" "$1.log" && return 0; sleep 2; done
  echo "::error::Geen ZELFTEST gekregen"; tail -60 "$1.log"; xcrun simctl io "$UDID" screenshot scherm-fout.png || true; return 1
}
start eerste; sleep 3; xcrun simctl io "$UDID" screenshot scherm1.png
xcrun simctl terminate "$UDID" "$ID"; sleep 2
start tweede; sleep 3; xcrun simctl io "$UDID" screenshot scherm2.png
python3 - <<'P'
import json,re,sys
def lees(f):
    t=open(f,errors='replace').read()
    m=re.search(r'ZELFTEST (\{.*\})',t.replace('\\"','"'))
    fout=[l for l in t.splitlines() if re.search(r'JS Eval error|\[error\]|Unhandled|TypeError|ReferenceError',l)]
    return json.loads(m.group(1)),fout
a,f1=lees('eerste.log');b,f2=lees('tweede.log')
print(json.dumps(a),json.dumps(b),*f1,*f2,sep='\n')
ok={'bewaard op het toestel':a['bewaard'] and b['bewaard'],'zelfde spel na herstarten':a['gid']==b['gid'],
    'trillen aangeroepen':a['trillen'],'meldingen antwoorden':a['meldingen'] is not None,'lettertype geladen':a['lettertype'],
    'knop Als app verborgen':a['app'],'geen fouten in het spel':not f1 and not f2}
for k,v in ok.items(): print('✓' if v else '✗',k)
sys.exit(0 if all(ok.values()) else 1)
P
# Kleine schermafdruk in het logboek, zodat je ze ook zonder download kunt bekijken
for n in 1 2; do sips -s format jpeg -s formatOptions 45 -Z 900 scherm$n.png --out scherm$n.jpg > /dev/null; echo "BEELD$n $(base64 -i scherm$n.jpg | tr -d '\n')"; done
