# Tablet-Bilder für Google Play (9:16, 1440x2560) aus den iPad-Aufnahmen. Aufruf: python3 scripts/play-tablet.py
# Danach: NODE_PATH=$(npm root -g) node scripts/play-tablet.cjs
from PIL import Image
import numpy as np, json, os
SRC='store/appstore/ipad/de-DE/'; TMP='/tmp/m/tab/'
os.makedirs(TMP,exist_ok=True)
T={'01-duel':['*Live-Duelle*','zu viert','90 Sekunden – wer am höchsten ist, gewinnt'],
'08-home':['Spring *höher*','als alle anderen','Ein Daumen. Endlos Spaß.'],
'02-lobby':['Spiel mit','*Freunden*','Raum erstellen, Code teilen, losrennen'],
'03-lanes':['Ein Tipp =','*eine Bahn*','Links, rechts, Doppelsprung, durchfallen'],
'04-worlds':['*26 Welten*','auf einer Reise','Von der Stadt bis in den Hyperraum'],
'06-worlds2':['Die Reise','*endet nie*','Pilzwald, Korallenriff, Raumstation …'],
'09-style':['Über','*55 Looks*','Jetpacks, Sneaker, Hüte, Gesichter …'],
'10-shop':['*14 Figuren*','zum Sammeln','Inklusive Aurum, Platina und Kristallo']}
jobs=[]
for i,(k,t) in enumerate(T.items(),1):
    im=Image.open(SRC+k+'.jpg').convert('RGB'); a=np.asarray(im).astype(int); H,W,_=a.shape
    L,top,R,bot=184,388,1880,2663   # Bildschirmfläche, in allen iPad-Bildern gleich
    im.crop((L,top,R,bot)).save(TMP+k+'.png')
    hx=lambda p:'#%02x%02x%02x'%tuple(int(v) for v in p)
    jobs.append(dict(k=k,n=i,t=t,w=R-L,h=bot-top,c1=hx(a[5,5]),c2=hx(a[H-6,W-6])))
    print(k,L,top,R,bot,round((R-L)/(bot-top),3))
json.dump(jobs,open(TMP+'jobs.json','w'))
