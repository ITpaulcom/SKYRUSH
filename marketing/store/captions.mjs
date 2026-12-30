// Bildtexte der Store-Bilder: [Titel mit <em>Hervorhebung</em>, Unterzeile]
export const LOC = { 'de-DE': 'de', 'en-US': 'en', 'es-ES': 'es', 'fr-FR': 'fr', it: 'it', 'pt-BR': 'pt', tr: 'tr', pl: 'pl', id: 'id', ja: 'ja', ko: 'ko' };
const L = Object.values(LOC), T = s => Object.fromEntries(s.trim().split('\n').map((z, i) => [L[i], z.replace(/\*(.+?)\*/g, '<em>$1</em>').split(' / ')]));
export const CAP = {
duel: T(`
*Live-Duelle* zu viert / 90 Sekunden – wer am höchsten ist, gewinnt
*Live duels* for four / 90 seconds – highest jumper wins
*Duelos en vivo* de 4 / 90 segundos: gana el que llegue más alto
*Duels en direct* à 4 / 90 secondes – le plus haut gagne
*Duelli live* a 4 / 90 secondi – vince chi sale più in alto
*Duelos ao vivo* para 4 / 90 segundos – vence quem for mais alto
4 kişilik *canlı düello* / 90 saniye – en yükseğe çıkan kazanır
*Pojedynki na żywo* we czwórkę / 90 sekund – wygrywa najwyższy
*Duel langsung* 4 pemain / 90 detik – yang tertinggi menang
4人で*リアルタイム対戦* / 90秒 – 一番高い人が勝ち
4인 *실시간 결투* / 90초 – 가장 높이 오른 사람이 승리`),
lobby: T(`
Spiel mit *Freunden* / Raum erstellen, Code teilen, losrennen
Play with *friends* / Create a room, share the code, race
Juega con *amigos* / Crea una sala, comparte el código y compite
Joue avec tes *amis* / Crée un salon, partage le code, c’est parti
Gioca con gli *amici* / Crea una stanza, condividi il codice, via!
Jogue com *amigos* / Crie uma sala, compartilhe o código e corra
*Arkadaşlarınla* oyna / Oda kur, kodu paylaş, yarış
Graj ze *znajomymi* / Utwórz pokój, udostępnij kod, ścigaj się
Main bareng *teman* / Buat ruangan, bagikan kode, balapan
*友だち*と対戦 / ルームを作ってコードを共有
*친구*와 함께 / 방을 만들고 코드를 공유하세요`),
lanes: T(`
Ein Tipp = *eine Bahn* / Links, rechts, Doppelsprung, durchfallen
One tap = *one lane* / Left, right, double jump, drop through
Un toque = *un carril* / Izquierda, derecha, doble salto, atravesar
Un toucher = *un couloir* / Gauche, droite, double saut, traverser
Un tocco = *una corsia* / Sinistra, destra, doppio salto, attraversa
Um toque = *uma pista* / Esquerda, direita, pulo duplo, atravessar
Bir dokunuş = *bir şerit* / Sol, sağ, çift zıplama, aşağı geçiş
Jedno dotknięcie = *jeden tor* / W lewo, w prawo, podwójny skok, w dół
Satu ketuk = *satu lajur* / Kiri, kanan, lompat ganda, turun
1タップで*1レーン* / 左、右、2段ジャンプ、すり抜け
한 번 터치 = *한 레인* / 왼쪽, 오른쪽, 더블 점프, 통과`),
worlds: T(`
*40 Welten* auf einer Reise / Von der Stadt bis in den Hyperraum
*40 worlds*, one journey / From the city all the way to hyperspace
*40 mundos*, un solo viaje / De la ciudad hasta el hiperespacio
*40 mondes*, un seul voyage / De la ville jusqu’à l’hyperespace
*40 mondi*, un solo viaggio / Dalla città fino all’iperspazio
*40 mundos*, uma só jornada / Da cidade até o hiperespaço
*40 dünya*, tek yolculuk / Şehirden hiperuzaya kadar
*40 światów*, jedna podróż / Od miasta aż po nadprzestrzeń
*40 dunia*, satu perjalanan / Dari kota hingga ruang hiper
*40の世界*をめぐる旅 / 街からハイパースペースまで
*40개의 세계*, 하나의 여정 / 도시에서 초공간까지`),
heaven: T(`
Erreiche das *Himmelstor* / Alle 10.000 m – mit seltenen Figuren
Reach the *Sky Gate* / Every 10,000 m – with rare characters
Llega a la *Puerta celestial* / Cada 10.000 m, con personajes únicos
Atteins la *Porte céleste* / Tous les 10 000 m – avec des personnages rares
Raggiungi la *Porta celeste* / Ogni 10.000 m – con personaggi rari
Alcance o *Portal celeste* / A cada 10.000 m – com personagens raros
*Gök Kapısı*’na ulaş / Her 10.000 m’de – nadir karakterlerle
Dotrzyj do *Bramy Niebios* / Co 10 000 m – z rzadkimi postaciami
Capai *Gerbang Langit* / Setiap 10.000 m – dengan karakter langka
*天空門*を目指せ / 10,000 mごとにレアキャラ
*하늘문*에 도달하라 / 10,000 m마다 희귀 캐릭터`),
worlds2: T(`
Die Reise *endet nie* / Pilzwald, Korallenriff, Raumstation …
The journey *never ends* / Mushroom forest, coral reef, space station …
El viaje *nunca termina* / Bosque de setas, arrecife, estación espacial…
Le voyage *ne finit jamais* / Forêt de champignons, récif, station spatiale…
Il viaggio *non finisce mai* / Foresta di funghi, barriera corallina, stazione spaziale…
A jornada *nunca termina* / Floresta de cogumelos, recife, estação espacial…
Yolculuk *hiç bitmez* / Mantar ormanı, mercan resifi, uzay istasyonu…
Podróż *nigdy się nie kończy* / Grzybowy las, rafa, stacja kosmiczna…
Perjalanan *tak pernah usai* / Hutan jamur, terumbu karang, stasiun luar angkasa…
旅は*終わらない* / キノコの森、サンゴ礁、宇宙ステーション…
여정은 *끝나지 않는다* / 버섯 숲, 산호초, 우주 정거장…`),
rush: T(`
Zünde den *RUSH* / Supersprünge, Magnet und doppelte Münzen
Trigger the *RUSH* / Super jumps, magnet and double coins
Activa el *RUSH* / Supersaltos, imán y monedas dobles
Déclenche le *RUSH* / Super-sauts, aimant et pièces doublées
Attiva il *RUSH* / Supersalti, calamita e monete doppie
Ative o *RUSH* / Superpulos, ímã e moedas em dobro
*RUSH*’ı ateşle / Süper zıplamalar, mıknatıs, iki kat jeton
Odpal *RUSH* / Superskoki, magnes i podwójne monety
Picu *RUSH* / Lompatan super, magnet, dan koin ganda
*RUSH*を発動! / スーパージャンプ、マグネット、コイン2倍
*RUSH* 발동! / 슈퍼 점프, 자석, 코인 2배`),
chest: T(`
Öffne *3D-Truhen* / Von Bronze bis Legendär – Chancen offen einsehbar
Open *3D chests* / Bronze to Legendary – odds shown openly
Abre *cofres 3D* / De bronce a legendario, con probabilidades visibles
Ouvre des *coffres 3D* / Du bronze au légendaire – chances affichées
Apri *forzieri 3D* / Da bronzo a leggendario – probabilità visibili
Abra *baús 3D* / Do bronze ao lendário – chances visíveis
*3D sandıklar* aç / Bronzdan efsaneviye – şanslar açıkça görünür
Otwieraj *skrzynie 3D* / Od brązowej po legendarną – jawne szanse
Buka *peti 3D* / Dari perunggu hingga legendaris – peluang terbuka
*3D宝箱*を開けよう / ブロンズからレジェンドまで・確率も公開
*3D 상자*를 열어라 / 브론즈부터 전설까지 – 확률 공개`),
home: T(`
Spring *höher* als alle anderen / Ein Daumen. Endlos Spaß.
Jump *higher* than anyone / One thumb. Endless fun.
Salta *más alto* que nadie / Un pulgar. Diversión sin fin.
Saute *plus haut* que tous / Un pouce. Un plaisir sans fin.
Salta *più in alto* di tutti / Un pollice. Divertimento infinito.
Pule *mais alto* que todos / Um polegar. Diversão sem fim.
Herkesten *yükseğe* zıpla / Tek başparmak. Sonsuz eğlence.
Skacz *wyżej* niż wszyscy / Jeden kciuk. Nieskończona zabawa.
Lompat *lebih tinggi* dari siapa pun / Satu jempol. Keseruan tanpa akhir.
誰よりも*高く*跳べ / 親指ひとつで、無限に楽しい。
누구보다 *높이* 점프 / 엄지 하나로 끝없는 재미.`),
style: T(`
Über *55 Looks* / Jetpacks, Sneaker, Hüte, Gesichter …
*55+ looks* / Jetpacks, sneakers, hats, faces …
Más de *55 looks* / Jetpacks, zapatillas, sombreros, caras…
Plus de *55 looks* / Jetpacks, baskets, chapeaux, visages…
Oltre *55 look* / Jetpack, sneaker, cappelli, facce…
Mais de *55 visuais* / Jetpacks, tênis, chapéus, rostos…
*55’ten fazla* görünüm / Jetpackler, ayakkabılar, şapkalar, yüzler…
Ponad *55 stylów* / Plecaki, buty, czapki, twarze…
Lebih dari *55 gaya* / Jetpack, sepatu, topi, wajah…
*55種以上*のスタイル / ジェットパック、靴、帽子、顔…
*55가지 이상*의 스타일 / 제트팩, 신발, 모자, 얼굴…`),
shop: T(`
*14 Figuren* zum Sammeln / Inklusive Aurum, Platina und Kristallo
*14 characters* to collect / Including Aurum, Platina and Kristallo
*14 personajes* para coleccionar / Incluidos Aurum, Platina y Kristallo
*14 personnages* à collectionner / Dont Aurum, Platina et Kristallo
*14 personaggi* da collezionare / Inclusi Aurum, Platina e Kristallo
*14 personagens* para colecionar / Incluindo Aurum, Platina e Kristallo
Toplanacak *14 karakter* / Aurum, Platina ve Kristallo dahil
*14 postaci* do zebrania / W tym Aurum, Platina i Kristallo
*14 karakter* untuk dikoleksi / Termasuk Aurum, Platina, dan Kristallo
集めよう*14キャラ* / アウルム、プラティナ、クリスタロも
수집할 *14 캐릭터* / 아우룸, 플라티나, 크리스탈로 포함`),
};
for (const k in CAP) for (const l of L) if (CAP[k][l]?.length !== 2) throw Error(k + ' ' + l);
