// Chapter scripts. Every target is a position in that chapter's own world.
const use=(x,z,objective,action,reply,flags={})=>({x,z,objective,action,reply,...flags})
const hold=(seconds,objective,gate,reply,flags={})=>({seconds,objective,gate,reply,...flags})
const leave=(x,z,objective,radius=1.8)=>({x,z,objective,leave:true,radius})
export const chapters=[
 {
 name:'Karanlık Liman',time:'01.47',tag:'Batı rıhtımı',subtitle:'Kayıp bir ses',
 synopsis:'Elektriği geri getir ve son kurtarma teknesine yetiş.',
 intro:[
 ['NÖBETÇİ','Batı rıhtımını boşaltın. Son tekne kalkıyor. Tekrar ediyorum, son tekne.',[1,5,5],[-.6,3.1,-.5],[0,3,-23]],
 ['DERYA','Ece, beni duyuyorsan… Hastanenin altında on iki kişiyle kaldım. Su yükseliyor.',[1.4,2.1,-80.8],[3,1.7,-81.9],[4,1.5,-85]],
 ['ECE','Deniz, bu kardeşim. Onu almadan gitmem. Şu tekneyle karşı kıyıya geçebiliriz.',[-2.5,2.2,-8.4],[.1,1.65,-7.1],[1.4,2,-23]]
 ],
 calls:{
 1:[[6,'ECE   /   Derya’nın sesi kesildi. Son konumu Kıyı Hastanesi.'],[14,'BORA   /   O bina su alırsa tek çıkış eski servis tüneli.']],
 3:[[8,'KAPTAN   /   Denizde enkaz var. Vardiya feribotu kayalıklara oturmuş.'],[18,'ECE   /   Gemiden kurtarılanları Derya’nın nöbetine getirmişlerdi.']]
 },
 start:'BORA   /   O sarı jeneratör kapının elektriğini besliyor.',
 goals:[
 use(-3.6,-34,'Jeneratörü çalıştır','JENERATÖRÜ ÇALIŞTIR','BORA   /   Motorun sesini duydular. Arkana bak!'),
 hold(24,'Kapı açılana kadar dayan',0,'ECE   /   Yol açık. Teknenin kaptanını telsizden ara.'),
 use(4,-85,'Kaptana telsizle ulaş','KAPTANI ÇAĞIR','KAPTAN   /   Karşıya bir sefer daha yaparım. İskeleyi temiz tutun!'),
 hold(28,'İskeleyi savun',1,'KAPTAN   /   Rampa indi. Hepiniz gemiye!'),
 leave(0,-109,'Tekneye bin',1.6)
 ]},
 {
 name:'Son Sefer',time:'02.26',tag:'Rıhtım İstasyonu',subtitle:'Karanlık hat',
 synopsis:'Kapalı metro hattından hastaneye bir geçit aç.',
 intro:[
 ['KAPTAN','Buraya kadar. Hastane yolu çöktü. Rıhtım İstasyonu’ndan geçin.',[.4,2.85,6],[-.7,2.21,2],[0,2,-18]],
 ['BORA','Bu hatta yirmi yıl çalıştım. Sinyal dolabı sağlam ama sigortayı sökmüşler.',[-.8,1.26,-29],[-2.1,1.68,-31],[-3.35,1.3,-34.5]],
 ['ECE','Derya eskiden bu peronda beni beklerdi. Şimdi sıra bende.',[1.2,1.45,-7],[2.9,1.85,-9.5],[5.3,1.2,-13.5]]
 ],
 calls:{5:[[7,'DERYA   /   Sizi duyduk. Hepimiz yukarı çıktık.'],[15,'DERYA   /   Kaptan sayıklıyordu. “Kaydı ışığa götürün” diyordu.']]},
 start:'BORA   /   Yedek sigorta perondaki bakım kutusunda.',
 goals:[
 use(5.3,-13.5,'Yedek sigortayı al','SİGORTAYI AL','BORA   /   Tam uyacak. Sinyal dolabı sol tarafta.'),
 use(-3.35,-34.5,'Sinyal panosuna güç ver','SİGORTAYI TAK','BORA   /   Kapı açıldı. İki makası da elle çevireceğiz.',{gate:0}),
 use(4.45,-54,'İlk makası çevir','1. MAKASI ÇEVİR','ECE   /   Rayların öbür tarafında bir kol daha var.'),
 use(-3.8,-72,'İkinci makası çevir','2. MAKASI ÇEVİR','DERYA   /   İstasyonun hoparlörlerini duyuyoruz. Bize ses verin!'),
 use(2.9,-90.5,'İstasyondan anons yap','ANONS YAP','ECE   /   Derya, grubu sığınağın üst katına çıkar. Yanınıza geliyoruz.'),
 hold(27,'Anons sürerken hattı koru',1,'DERYA   /   Tahliye odasındaki turuncu kutuyu alın. İçinde koyun kaydı var!'),
 leave(0,-107,'Hastane çıkışına ulaş',2.3)
 ]},
 {
 name:'Kıyı Hastanesi',time:'03.14',tag:'Acil servis',subtitle:'Kayıp koordinatlar',
 synopsis:'Feribotun son kaydını bul ve mahsur kalanların izini sür.',
 intro:[
 ['ECE','Derya? Kapının arkasındayız. Açabiliyor musun?',[.6,2.17,6],[-.8,1.53,2],[0,1.85,-15]],
 ['DERYA','Tünel su doldu. Kayalıklardaki servis çıkışına gidiyoruz. Buraya inmeyin.',[.8,1.52,-29],[2.5,1.58,-31],[3.9,1.45,-34]],
 ['BORA','Fırtınada o koya girebilen tek gemi Vardiya’ydı. Kara kutusunu buraya getirmişler.',[-1.9,1.93,-3.75],[-3.1,1.5,-5.3],[-5,1.12,-8]]
 ],
 calls:{4:[[7,'BORA   /   Vardiya’nın rotası… Şu kayaların arasında bir geçit varmış.'],[14,'DERYA   /   Tünelin ucunda denizi görüyorum! Ama burası çıkmaz.'],[22,'ECE   /   Birlikte kalın. Biz yukarıdan size yol göstereceğiz.']]},
 start:'ECE   /   Danışmada bir personel kartı olmalı.',
 goals:[
 use(-5,-8,'Personel kartını al','PERSONEL KARTINI AL','BORA   /   Kart okuyucu kanadın sonunda.'),
 use(3.9,-34,'Güvenlik kapısını aç','KARTI OKUT','ECE   /   Tahliye odası sağda. Turuncu kayıt cihazını ara.',{gate:0}),
 use(6,-60,'Vardiya’nın kara kutusunu al','KARA KUTUYU AL','KAYIT   /   Kuzey kayalıklarında dar bir geçit var. Feneri görmeden yaklaşmayın.'),
 use(-5.6,-88,'Yedek gücü devreye al','YEDEK GÜCÜ AÇ','BORA   /   Manyetik kilit çözülüyor. Ameliyathaneyi tutun.'),
 hold(31,'Çıkışı açık tut',1,'ECE   /   Geçidin rotası elimizde. Sahil güvenliğe iletmeliyiz.'),
 leave(0,-107,'Fener yoluna çık',2.25)
 ]},
 {
 name:'Gün Işığı',time:'05.39',tag:'Kuzey burnu',subtitle:'Son nöbet',
 synopsis:'Kaydı sahil güvenliğe gönder ve fenerde son kararını ver.',
 intro:[
 ['SAHİL GÜVENLİK','Helikopter sizi alacak. Koydaki gruba ancak denizden ulaşabiliriz.',[.25,2.7,6],[-1.72,1.71,.15],[0,3,-25]],
 ['DERYA','Telefonumun ışığını yakıyorum. Görüyor musunuz? Biz fenerin hemen altındayız.',[.3,2.4,-65],[3.1,1.72,-67],[6.6,1.46,-71.6]],
 ['ECE','Gördüm, Derya. Kapat şimdi, pilin bitmesin. Biz buradayız.',[1.67,1.55,-3],[-1.4,1.7,-4.7],[-5,1.2,-8.55]]
 ],
 calls:{5:[[7,'SAHİL GÜVENLİK   /   Işığı gördük. Kayalıkları geçiyoruz.'],[16,'DERYA   /   Bir halat attılar. Önce hastaları bindiriyoruz.'],[26,'ECE   /   Derya, saydın mı? Kimseyi geride bırakma.'],[35,'DERYA   /   Son sedyeyi de aldılar. Şimdi sıra bende!']]},
 start:'BORA   /   Deniz, yakıtı bul. Jeneratöre kadar seni koruruz.',
 goals:[
 use(-5,-8.55,'Yakıt bidonunu al','BİDONU AL','BORA   /   Jeneratör sağdaki kulübenin yanında.'),
 use(4.8,-28.7,'Jeneratöre yakıt koy','YAKIT KOY','ECE   /   Kapının ardında bir şey var. Hücum ederken yana kaç!',{gate:0}),
 {boss:true,x:0,z:-45,objective:'Dalgakıran’ı durdur',reply:'BORA   /   Geçit temiz. Kaydı antene bağla.'},
 use(-5.6,-50,'Koyun rotasını ilet','KAYDI GÖNDER','SAHİL GÜVENLİK   /   Rotayı aldık. Koya girebilmek için ışığa ihtiyacımız var.'),
 use(6.6,-71.6,'Fenerde kararını ver','FENERİ YAK','ECE   /   Kardeşim bizi görüyor. Işığı açık tutun!',{choice:true}),
 hold(42,'Kurtarma botunu koru',1,'DERYA   /   Ece! On iki kişi de güvertede. Ben de bindim. Seni limanda bekliyorum.'),
 leave(0,-104.35,'Helikoptere bin',2.47)
 ]}
]
export function ending(rescued){
 return [
 ['PİLOT','Kalkıyoruz. Kuzey burnunu arkamızda bırakıyoruz.',[1.3,2.56,-92.2],[5.4,3.57,-93.4],[0,2.8,-106]],
 rescued?['DERYA','Abla, sana bir kahve borçluyum. Bu defa peronda sen beklersin.',[-4,4.3,-92],[1.6,6.7,-91],[0,6.7,-107]]:['ECE','Bir ışık daha vardı. Fenerin altında, küçücük. Şimdi göremiyorum.',[-4,4.3,-92],[1.6,6.7,-91],[0,6.7,-107]],
 ['NÖBET DEFTERİ',rescued?'06.08  /  Kurtarma botu limana yanaştı. Derya ve on iki hasta kıyıya çıktı.':'06.08  /  Fener karanlık kaldı. Kurtarma botu geri döndü. Koydan bir daha ses gelmedi.',[0,8,-91],[4,11,-88],[0,11,-111]]
 ]
}
export const chapterTitle=i=>chapters[i].name.toLocaleUpperCase('tr-TR')
export const totalKeys=['t','kills','teamKills','heads','shots']
export const totals=s=>Object.fromEntries(totalKeys.map(k=>[k,s[k]||0]))
export const addTotals=(s,a)=>Object.fromEntries(totalKeys.map(k=>[k,(s?.[k]||0)+(a?.[k]||0)]))
