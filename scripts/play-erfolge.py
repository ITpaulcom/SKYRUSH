# Import-ZIP der 36 Erfolge für die Play Console (Play Spiele-Dienste → Erfolge → Importieren): python3 scripts/play-erfolge.py <ziel.zip>
# Regeln von Google: keine Kopfzeile, keine Kommas in Texten, Symbole 512×512, Standardsprache (bei uns en-US) nicht in den Übersetzungen.
import json, sys, zipfile, io, re
from PIL import Image
A = json.load(open('store/appstore/gamecenter.json')); ASC2PLAY = {'it': 'it-IT', 'tr': 'tr-TR', 'pl': 'pl-PL', 'ja': 'ja-JP', 'ko': 'ko-KR'}
STD = 'en-US'
clean = lambda t: re.sub(r'(?<=\d),(?=\d)', '', t).replace(',', ' –')
meta, loc, ico, names, texts = [], [], [], set(), set()
z = zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_DEFLATED)
for i, a in enumerate(A, 1):
    n, t = a['loc'][STD]['title'], clean(a['loc'][STD]['text']); assert ',' not in n and n not in names and t not in texts; names.add(n); texts.add(t)
    img = a['id'].replace('sky.', '') + '.jpg'
    meta.append(f"{n},{t},True,100,Revealed,{a['points']},{i}"); ico.append(f'{n},{img}')
    for l, x in a['loc'].items():
        if l != STD: assert ',' not in x['title']; loc.append(f"{n},{x['title']},{clean(x['text'])},{ASC2PLAY.get(l, l)}")
    b = io.BytesIO(); Image.open('store/appstore/gamecenter/' + a['img']).resize((512, 512), Image.LANCZOS).save(b, 'JPEG', quality=90); z.writestr(img, b.getvalue())
for f, r in (('AchievementsMetadata.csv', meta), ('AchievementsLocalizations.csv', loc), ('AchievementsIconsMappings.csv', ico)): z.writestr(f, '\n'.join(r) + '\n')
z.close(); print(len(meta), 'Erfolge,', len(loc), 'Übersetzungen')
