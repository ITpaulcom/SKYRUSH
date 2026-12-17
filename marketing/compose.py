# Werbe-Videos zusammensetzen: echte Spielszenen + animierte Texte + Abspann, Schnitte im Takt der Musik (128 BPM).
# python3 compose.py <fmt v|f|l> <lang de|en> <dur 15|30>
import sys, os, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
FMT, LANG, DUR = sys.argv[1], sys.argv[2], int(sys.argv[3])
FPS = 30; BEAT = 60 / 128 * FPS                     # 14,0625 Bilder je Schlag
bf = lambda b: int(round(b * BEAT))
APPSTORE = os.environ.get('APPSTORE') == '1'          # App-Store-Vorschau: 886×1920, nur echte Spielszenen + Texte, kein Abspann, keine Preise/Stores
RAW = f'/home/claude/mkt/raw/' + (f'a-{LANG}' if APPSTORE else f'{FMT}-{LANG}')
OUT = '/home/claude/mkt/out'; os.makedirs(OUT, exist_ok=True)
TMP = f'/home/claude/mkt/tmp/{FMT}-{LANG}-{DUR}' + ('-clean' if os.environ.get('CLEAN') == '1' else '') + ('-appstore' if APPSTORE else ''); os.makedirs(TMP, exist_ok=True)
W, H = (886, 1920) if APPSTORE else {'v': (1080, 1920), 'f': (1080, 1350), 'l': (1920, 1080)}[FMT]
TY = {'v': .66, 'f': .70, 'l': .76}[FMT] * H          # Mitte der Texte (unter der Figur, über den Bedienelementen der Apps)
TS = {'v': 112, 'f': 100, 'l': 88}[FMT]               # Schriftgröße
F7 = '/home/claude/mkt/fonts/space-grotesk-latin-700-normal.ttf'
WHITE, YEL, INK = (255, 255, 255), (255, 200, 61), (27, 18, 64)
T = {
  'de': dict(hook=[('4 Spieler.', WHITE), ('90 Sekunden.', YEL)], win=[('Wer am höchsten', WHITE), ('kommt, gewinnt.', YEL)], finger=[('Ein Finger', WHITE), ('reicht.', YEL)],
             friends=[('Freunde per Code', WHITE), ('herausfordern', YEL)], worlds=[('26 Welten', YEL)], gate=[('bis zum', WHITE), ('Himmelstor', YEL)],
             rush=[('Rush-Modus!', YEL)], last=[('Letzte Sekunden …', WHITE)], first=[('Platz 1!', YEL)], play='Kostenlos spielen', stores='App Store · Google Play'),
  'en': dict(hook=[('4 players.', WHITE), ('90 seconds.', YEL)], win=[('Highest climber', WHITE), ('wins.', YEL)], finger=[('One thumb', WHITE), ('is all you need.', YEL)],
             friends=[('Challenge friends', WHITE), ('with a room code', YEL)], worlds=[('26 worlds', YEL)], gate=[('all the way to', WHITE), ('the golden gate', YEL)],
             rush=[('Rush mode!', YEL)], last=[('Final seconds …', WHITE)], first=[('1st place!', YEL)], play='Play free', stores='App Store · Google Play'),
}[LANG]
# Schnittliste in Schlägen: (Szene, von, bis, erstes Bild der Szene) – und Texte (Schlüssel, von, bis)
if DUR == 30:
    SEG = [('duel', 0, 14, 0), ('lobby', 14, 20, 0), ('worlds', 20, 28, 0), ('candy', 28, 35, 0), ('gate', 35, 43, 0), ('rush', 43, 51, 0), ('finish', 51, 56, 0), ('END', 56, 64, 0)]
    TXT = [('hook', 1.1, 4), ('win', 4, 8), ('finger', 8, 14), ('friends', 14.4, 20), ('worlds', 20.4, 35), ('gate', 35.4, 43), ('rush', 43.4, 51), ('last', 51, 54.4), ('first', 54.4, 56)]
else:
    SEG = [('duel', 0, 12, 0), ('worlds', 12, 15, 0), ('gate', 15, 18, 10), ('lobby', 18, 22, 0), ('finish', 22, 26, 19), ('END', 26, 32, 0)]
    TXT = [('hook', 1.1, 4), ('win', 4, 8), ('finger', 8, 12), ('worlds', 12.3, 18), ('friends', 18.3, 22), ('last', 22, 24.5), ('first', 24.5, 26)]
if APPSTORE and DUR == 30: SEG[-1] = ('home', 56, 63, 0)   # statt Abspann: echter Startbildschirm, 29,5 s (Apple: höchstens 30 s)
FLASH = [4]                                            # weißer Blitz beim Einsatz des Beats
CLEAN = os.environ.get('CLEAN') == '1'                 # reines Gameplay ohne Texte (Abspann bleibt)
if CLEAN: TXT = []

def text_img(lines, size):
    font = ImageFont.truetype(F7, size); st = max(6, size // 8); lh = int(size * 1.12)
    ws = [font.getbbox(t, stroke_width=st)[2] for t, _ in lines]; w = max(ws) + 2 * st + 20; h = lh * len(lines) + 2 * st + int(size * .25)
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0)); sh = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d, ds = ImageDraw.Draw(img), ImageDraw.Draw(sh)
    for k, (t, col) in enumerate(lines):
        x = (w - ws[k]) // 2 + st; y = st + k * lh
        ds.text((x, y + int(size * .09)), t, font=font, fill=(12, 6, 36, 200), stroke_width=st, stroke_fill=(12, 6, 36, 200))
        d.text((x, y), t, font=font, fill=col, stroke_width=st, stroke_fill=INK)
    sh = sh.filter(ImageFilter.GaussianBlur(size * .06)); sh.alpha_composite(img); return sh
def fit(img, maxw):
    if img.width <= maxw: return img
    r = maxw / img.width; return img.resize((maxw, int(img.height * r)), Image.LANCZOS)
MAXW = W - 120
TEXT = {k: fit(text_img(v, TS), MAXW) for k, v in T.items() if isinstance(v, list)}
def pop(t):   # Skalierung beim Erscheinen (Bilder seit Start)
    if t < 7: e = 1 - (1 - t / 7) ** 3; return .6 + .48 * e
    if t < 12: return 1.08 - .08 * (t - 7) / 5
    return 1.0
def paste_center(base, im, cx, cy, scale=1.0, alpha=1.0):
    if scale != 1.0: im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.BILINEAR)
    if alpha < 1: a = im.getchannel('A').point(lambda v: int(v * alpha)); im = im.copy(); im.putalpha(a)
    base.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))
# Abspann
ICON = Image.open('/home/claude/work/wt/icons/icon-512.png').convert('RGBA')
def rounded(im, r):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), r, fill=255); out = im.copy(); out.putalpha(m); return out
def logo(size):
    a = text_img([('SKY', WHITE)], size); b = text_img([('DUELL', YEL)], size)
    w = max(a.width, b.width); img = Image.new('RGBA', (w, a.height + b.height - int(size * .35)), (0, 0, 0, 0))
    img.alpha_composite(a, ((w - a.width) // 2, 0)); img.alpha_composite(b, ((w - b.width) // 2, a.height - int(size * .35))); return img
def button(text, size):
    font = ImageFont.truetype(F7, size); tw = font.getbbox(text)[2]; pw, ph = tw + size * 2, int(size * 2.0)
    img = Image.new('RGBA', (pw + 16, ph + 22), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.rounded_rectangle((8, 14, pw + 8, ph + 14), ph // 2, fill=(12, 6, 36, 255))          # Schatten
    d.rounded_rectangle((8, 6, pw + 8, ph + 6), ph // 2, fill=YEL + (255,), outline=INK + (255,), width=max(4, size // 10))
    d.text(((pw + 16 - tw) // 2, 6 + (ph - size) // 2 - size * .08), text, font=font, fill=INK); return img
def small(text, size):
    font = ImageFont.truetype(F7, size); st = max(3, size // 10); tw = font.getbbox(text, stroke_width=st)[2]
    img = Image.new('RGBA', (tw + 2 * st + 8, int(size * 1.4) + 2 * st), (0, 0, 0, 0)); ImageDraw.Draw(img).text((st + 4, st), text, font=font, fill=WHITE, stroke_width=st, stroke_fill=INK); return img
if FMT == 'l': K = dict(icon=230, logo=120, btn=54, sm=40, y=[.24, .52, .76, .90])
elif FMT == 'f': K = dict(icon=250, logo=130, btn=58, sm=42, y=[.20, .47, .72, .86])
else: K = dict(icon=330, logo=180, btn=66, sm=46, y=[.22, .45, .65, .75])
END_ICON = rounded(ICON.resize((K['icon'], K['icon']), Image.LANCZOS), int(K['icon'] * .22))
END_LOGO, END_BTN, END_SM = logo(K['logo']), button(T['play'], K['btn']), small(T['stores'], K['sm'])
bgsrc = Image.open(f'{RAW}/home/f00045.jpg').convert('RGB').resize((W, H))
END_BG = Image.blend(bgsrc.filter(ImageFilter.GaussianBlur(22)), Image.new('RGB', (W, H), (34, 20, 86)), .55).convert('RGBA')
def end_frame(t):
    f = END_BG.copy()
    for k, (im, ty) in enumerate([(END_ICON, K['y'][0]), (END_LOGO, K['y'][1]), (END_BTN, K['y'][2]), (END_SM, K['y'][3])]):
        tt = t - k * 4
        if tt < 0: continue
        sc = pop(tt) * (1 + (.035 * math.sin((t - 20) / 30 * 2 * math.pi * 1.07) if k == 2 and t > 20 else 0))
        paste_center(f, im, W / 2, ty * H, sc, min(1, tt / 4))
    return f
# Bilder je Szene zeichnen und als eigene Datei kodieren
ENC = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-g', '60']
if APPSTORE: ENC = ['-c:v', 'libx264', '-preset', 'veryfast', '-b:v', '11M', '-maxrate', '12M', '-bufsize', '22M', '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-g', '60']
files = []
PREVIEW = [int(x) for x in os.environ.get('PREVIEW', '').split(',') if x]
for si, (scene, b0, b1, f0) in enumerate(SEG):
    g0, g1 = bf(b0), bf(b1); n = g1 - g0
    tmp = f'{TMP}/s{si:02d}.tmp.mp4'; fin = f'{TMP}/s{si:02d}.mp4'
    if PREVIEW and not any(g0 <= x < g1 for x in PREVIEW): continue
    p = None if PREVIEW else subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', *ENC, tmp], stdin=subprocess.PIPE)
    for i in range(n):
        g = g0 + i
        if PREVIEW and g not in PREVIEW: continue
        if scene == 'END': fr = end_frame(i)
        else:
            src = Image.open(f'{RAW}/{scene}/f{min(f0 + i, len(os.listdir(f"{RAW}/{scene}")) - 1):05d}.jpg').convert('RGB')
            if src.size != (W, H): src = src.resize((W, H), Image.LANCZOS)
            if scene == 'lobby' and FMT in ('v', 'f') and not CLEAN and not APPSTORE:   # Warteraum als verkleinertes Bild, Text darüber frei lesbar
                bg = Image.blend(src.filter(ImageFilter.GaussianBlur(20)), Image.new('RGB', (W, H), (34, 20, 86)), .5)
                k = .74 if FMT == 'v' else .66; sw, sh = int(W * k), int(H * k); inset = rounded(src.resize((sw, sh), Image.LANCZOS).convert('RGBA'), 36)
                shadow = Image.new('RGBA', (sw + 80, sh + 80), (0, 0, 0, 0)); ImageDraw.Draw(shadow).rounded_rectangle((40, 50, sw + 40, sh + 50), 40, fill=(10, 5, 30, 170)); shadow = shadow.filter(ImageFilter.GaussianBlur(18))
                bg = bg.convert('RGBA'); y0 = H - sh - int(H * .045); bg.alpha_composite(shadow, ((W - sw) // 2 - 40, y0 - 40)); bg.alpha_composite(inset, ((W - sw) // 2, y0)); src = bg.convert('RGB')
            if i < 7:   # kleiner Zoom-Stoß bei jedem Schnitt
                z = 1 + .05 * (1 - i / 7) ** 2; cw, ch = int(W / z), int(H / z); src = src.crop(((W - cw) // 2, (H - ch) // 2, (W - cw) // 2 + cw, (H - ch) // 2 + ch)).resize((W, H), Image.BILINEAR)
            fr = src.convert('RGBA')
            for key, t0, t1 in TXT:
                a0, a1 = bf(t0), bf(t1)
                if a0 <= g < a1:
                    im = TEXT[key]
                    if key == 'hook':   # zwei Zeilen nacheinander
                        l1 = fit(text_img([T['hook'][0]], TS), MAXW); l2 = fit(text_img([T['hook'][1]], TS), MAXW)
                        paste_center(fr, l1, W / 2, TY - l1.height * .42, pop(g - a0), min(1, (g - a0) / 4))
                        if g - a0 >= 9: paste_center(fr, l2, W / 2, TY + l2.height * .42, pop(g - a0 - 9), min(1, (g - a0 - 9) / 4))
                    elif key == 'friends' and FMT == 'l': paste_center(fr, fit(im, int(W * .26)), W * .155, H * .5, pop(g - a0), min(1, (g - a0) / 4))   # quer: links neben dem Warteraum
                    else: paste_center(fr, im, W / 2, (H * (.11 if FMT == 'v' else .13)) if (key == 'friends' and FMT in ('v', 'f')) else TY, pop(g - a0), min(1, (g - a0) / 4))
        for fb in FLASH:
            d = g - bf(fb)
            if 0 <= d < 6: fr.alpha_composite(Image.new('RGBA', (W, H), (255, 255, 255, int(150 * (1 - d / 6)))))
        if PREVIEW: fr.convert('RGB').save(f'/home/claude/mkt/prev_{FMT}{LANG}{DUR}_{g:04d}.jpg', quality=88); continue
        p.stdin.write(fr.convert('RGB').tobytes())
    if PREVIEW: continue
    p.stdin.close(); p.wait()
    if p.returncode != 0: sys.exit(f'Fehler in Szene {si}')
    os.replace(tmp, fin); files.append(fin)
if PREVIEW: sys.exit(0)
lst = f'{TMP}/list.txt'; open(lst, 'w').write(''.join(f"file '{f}'\n" for f in files))
silent = f'{TMP}/video.mp4'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', silent], check=True)
name = {'v': '9x16', 'f': '4x5', 'l': '16x9'}[FMT]
final = f'{OUT}/SkyDuell-{LANG.upper()}-{name}-{DUR}s' + ('-Gameplay' if CLEAN else '') + '.mp4'
if APPSTORE: final = f'{OUT}/SkyDuell-{LANG.upper()}-AppStore-Vorschau-886x1920.mp4'
tmpf = final.replace('.mp4', '.tmp.mp4')
AF, AB = ('loudnorm=I=-14:TP=-1.5:LRA=7', '192k') if not APPSTORE else ('loudnorm=I=-14:TP=-1.5:LRA=7,afade=t=out:st=28.2:d=1.3', '256k')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', silent, '-i', f'/home/claude/mkt/track{DUR}.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                '-af', AF, '-c:a', 'aac', '-b:a', AB, '-ac', '2', '-ar', '48000', '-shortest', '-movflags', '+faststart', tmpf], check=True)
os.replace(tmpf, final)
print(final, round(os.path.getsize(final) / 1e6, 1), 'MB')
