# Import-Ordner für den Microsoft Store bauen: python3 build_ms.py  -> /tmp/msout/Import-Ordner
import csv,json,os,shutil
from PIL import Image
import imagequant   # pip install imagequant – 256 Farben, ein Drittel der Größe
OLD=os.environ.get('MSCSV','/mnt/user-data/uploads/Projekte/sky-rush/MATERIAL/1 Store-Paket/Microsoft Store/Import-Ordner/listingData.csv')
R='/home/claude/skyrush/'; O='/tmp/msout/Import-Ordner/'
shutil.rmtree(O,ignore_errors=True); os.makedirs(O+'art'); os.makedirs(O+'screenshots')
rows=list(csv.reader(open(OLD,encoding='utf-8-sig'))); H=rows[0]
LOC={'de':'de-DE','en':'en-US','es':'es-ES','fr':'fr-FR','it':'it','pt-br':'pt-BR','tr':'tr','pl':'pl','id':'id','ja':'ja','ko':'ko'}
play=json.load(open(R+'store/play-texte.json')); neu=json.load(open(R+'store/neu-in-1.9.0.json'))
EX={'de-DE':'Sky Duell hieß früher „Sky Rush: Jump & Duell“ – es ist dasselbe Spiel, dein Spielstand bleibt.','en-US':'Sky Duell was previously called “Sky Rush: Jump & Duell” – it is the same game and your progress stays.','es-ES':'Sky Duell se llamaba antes «Sky Rush: Jump & Duell»: es el mismo juego y conservas tu progreso.','fr-FR':'Sky Duell s’appelait auparavant « Sky Rush: Jump & Duell » : c’est le même jeu et ta progression est conservée.','it':'Sky Duell si chiamava “Sky Rush: Jump & Duell”: è lo stesso gioco e i tuoi progressi restano.','pt-BR':'Sky Duell se chamava “Sky Rush: Jump & Duell”: é o mesmo jogo e seu progresso continua.','tr':'Sky Duell’in eski adı “Sky Rush: Jump & Duell” idi – aynı oyun, ilerlemen korunur.','pl':'Sky Duell nazywało się wcześniej „Sky Rush: Jump & Duell” – to ta sama gra, a twoje postępy zostają.','id':'Sky Duell sebelumnya bernama “Sky Rush: Jump & Duell” – gamenya sama dan progresmu tetap ada.','ja':'Sky Duellの旧名称は「Sky Rush: Jump & Duell」です。同じゲームで、進行状況はそのまま残ります。','ko':'Sky Duell의 이전 이름은 “Sky Rush: Jump & Duell”입니다. 같은 게임이며 진행 상황은 유지됩니다.'}   # Früherer Name, damit man das Spiel unter beiden Namen findet
SH=['home','duel','worlds','heaven','worlds2','rush','chest','lanes']   # Szenen aus marketing/store/capture.cjs pc (1920×1080)
for r in rows[1:]:
    for i,c in enumerate(H):
        if c not in LOC: continue
        l=LOC[c]; f=r[0]; k=c[:2]
        if f=='Title': r[i]='Sky Duell'
        elif f=='Description': r[i]=play[l]['fullDescription'].rstrip()+'\n\n'+EX[l]
        elif f=='ShortDescription': r[i]=play[l]['shortDescription']
        elif f=='ReleaseNotes': r[i]=neu[l].split('\n',1)[1]
        elif f.startswith('DesktopScreenshot') and f[17:].isdigit() and int(f[17:])<=8:
            n=SH[int(f[17:])-1]; rel=f'screenshots/{k}-{int(f[17:])}-{n}.png'; r[i]='Import-Ordner/'+rel   # Partner Center will den Ordnernamen im Pfad
            im=Image.open(f'/home/claude/raw/pc/{k}-{n}.png').convert('RGB'); assert im.size==(1920,1080); imagequant.quantize_pil_image(im.convert('RGBA'),dithering_level=1.0,max_colors=256).save(O+rel,optimize=True)
        elif f=='SearchTerm1': r[i]='sky duell'
        elif f=='SearchTerm2': r[i]='sky rush'
        elif r[i].startswith('art/'): r[i]='Import-Ordner/'+r[i]
        assert f in ('Description','SearchTerm2') or 'Sky Rush' not in r[i],(f,l)
w=csv.writer(open(O+'listingData.csv','w',encoding='utf-8-sig',newline='')); w.writerows(rows)
C=R+'store/portal-cover/SkyDuell-'
def fit(src,w,h,out):
    im=Image.open(src).convert('RGB'); s=max(w/im.width,h/im.height); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS); x=(im.width-w)//2; y=(im.height-h)//2
    im.crop((x,y,x+w,y+h)).save(O+'art/'+out)
fit(C+'portrait-800x1200.png',720,1080,'poster-720x1080.png'); fit(C+'square-800x800.png',1080,1080,'box-1080x1080.png'); fit(C+'icon-512.png',300,300,'logo-300x300.png'); fit(C+'landscape-1920x1080.png',1920,1080,'promo-1920x1080.png')
for l in LOC.values(): assert len(play[l]['fullDescription'])<=10000 and len(play[l]['shortDescription'])<=1000
print('ok',len(os.listdir(O+'screenshots')))
