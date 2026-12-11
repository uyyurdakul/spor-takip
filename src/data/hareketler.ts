import type { Hareket } from '../core/types';

// Hareket kataloğu. Görseller ve İngilizce anlatım free-exercise-db'den (Unlicense):
// https://github.com/yuhonas/free-exercise-db  ->  exercises/<fedbId>/0.jpg, 1.jpg
// İpuçları split programının notlarından alındı.

export const HAREKETLER: Hareket[] = [
  // ---- Göğüs ----
  {
    id: 'bench_press', ad: 'Bench Press', digerAdlar: ['düz bench', 'barbell bench press', 'göğüs pres'],
    kaslar: { ana: ['gogus'], yardimci: ['on_omuz', 'arka_kol'] }, ekipman: 'barbell', bilesik: true, yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Barbell_Bench_Press_-_Medium_Grip' }, video: { dosya: 'bench_press.mp4' },
    ipuclari: ['Boş barla başla, en az 2 ısınma seti yap.', 'Kilo 4 sette sabit; son sette cepte 1-2 tekrar kalsın.'],
  },
  {
    id: 'incline_db_press', ad: 'İncline Dumbbell Press', digerAdlar: ['eğik dumbbell press', 'incline dumbell'],
    kaslar: { ana: ['gogus'], yardimci: ['on_omuz', 'arka_kol'] }, ekipman: 'dumbbell', bilesik: true, yuk: 'tek_el', artis: 2.5,
    gorsel: { fedbId: 'Incline_Dumbbell_Press' }, video: { dosya: 'incline_db_press.mp4' },
    ipuclari: ['Sehpa 45 derece.', 'Dumbbell üst göğüs hattına, boyun hizasına doğru insin.', 'Her tekrar kontrollü.'],
  },
  {
    id: 'cable_cross', ad: 'Cable Cross', digerAdlar: ['kablo çapraz', 'cable crossover', 'kablo fly'],
    kaslar: { ana: ['gogus'], yardimci: ['on_omuz'] }, ekipman: 'kablo', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Cable_Crossover' }, video: { dosya: 'cable_cross.mp4' },
    ipuclari: ['Tamamen sıkıştır, tamamen esnet.'],
  },
  {
    id: 'butterfly', ad: 'Butterfly (Pec Deck)', digerAdlar: ['kelebek', 'göğüs makinesi', 'pec deck', 'chest fly machine'],
    kaslar: { ana: ['gogus'], yardimci: ['on_omuz'] }, ekipman: 'makine', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Butterfly' }, video: { dosya: 'butterfly.mp4' },
    ipuclari: ['Kollar hafif bükük sabit; hareketi göğüsle kapat.', 'Önde 1 sn sık, yavaş aç.'],
  },

  // ---- Omuz ----
  {
    id: 'smith_shoulder_press', ad: 'Smith Machine Shoulder Press', digerAdlar: ['smith omuz pres', 'overhead press smith'],
    kaslar: { ana: ['on_omuz'], yardimci: ['yan_omuz', 'arka_kol'] }, ekipman: 'smith', bilesik: true, yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Smith_Machine_Overhead_Shoulder_Press' }, video: { dosya: 'smith_shoulder_press.mp4' },
    ipuclari: ['Mümkünse oturarak.', 'Bar çeneye kadar insin, daha aşağı değil.'],
  },
  {
    id: 'db_shoulder_press', ad: 'Dumbbell Shoulder Press', digerAdlar: ['dumbbell omuz pres', 'omuz pres'],
    kaslar: { ana: ['on_omuz'], yardimci: ['yan_omuz', 'arka_kol'] }, ekipman: 'dumbbell', bilesik: true, yuk: 'tek_el', artis: 2.5,
    gorsel: { fedbId: 'Dumbbell_Shoulder_Press' }, video: { dosya: 'db_shoulder_press.mp4' },
    ipuclari: ['Smith doluysa yerine yapılır.', 'Dumbbell kulak hizasına kadar insin.'],
  },
  {
    id: 'machine_shoulder_press', ad: 'Shoulder Press Makinesi', digerAdlar: ['omuz makinesi', 'omuz pres makine', 'leverage shoulder press'],
    kaslar: { ana: ['on_omuz'], yardimci: ['yan_omuz', 'arka_kol'] }, ekipman: 'makine', bilesik: true, yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Leverage_Shoulder_Press' }, video: { dosya: 'machine_shoulder_press.mp4' },
    ipuclari: ['Koltuğu tutacaklar omuz hizasında kalacak şekilde ayarla.', 'Sırt minderde, karın sıkı.', 'Dirsekleri kilitlemeden it; tepede omuzları kulağa kaldırma.', 'Yavaş indir, belini minderden ayırma.'],
  },
  {
    id: 'lateral_raise', ad: 'Lateral Raise', digerAdlar: ['yana açış', 'yan omuz', 'side lateral raise'],
    kaslar: { ana: ['yan_omuz'], yardimci: ['trapez'] }, ekipman: 'dumbbell', yuk: 'tek_el', artis: 1,
    gorsel: { fedbId: 'Side_Lateral_Raise' }, video: { dosya: 'lateral_raise.mp4' },
    ipuclari: ['Dirsek hafif bükük, omuz hizasına kadar kaldır.', 'Trapezle değil yan omuzla kaldır.'],
  },
  {
    id: 'rear_delt_machine', ad: 'Rear Delt Machine', digerAdlar: ['arka omuz makinesi', 'reverse pec deck', 'reverse fly'],
    kaslar: { ana: ['arka_omuz'], yardimci: ['trapez'] }, ekipman: 'makine', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Reverse_Machine_Flyes' }, video: { dosya: 'rear_delt_machine.mp4' },
    ipuclari: ['Full ROM, arka omzu hisset, zirvede kas.', 'Tekrarlar kontrollü.'],
  },

  // ---- Arka kol ----
  {
    id: 'triceps_pushdown', ad: 'Triceps Pushdown', digerAdlar: ['triceps kablo', 'pushdown', 'arka kol itme'],
    kaslar: { ana: ['arka_kol'], yardimci: [] }, ekipman: 'kablo', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Triceps_Pushdown' }, video: { dosya: 'triceps_pushdown.mp4' },
    ipuclari: ['Tükenişe git; kilo hissiyata göre değişebilir.', '12 tekrar az geliyorsa tekrarı değil kiloyu artır.', 'Zirvede 1 sn sık, bırakırken tamamen esnet.'],
  },
  {
    id: 'rope_pushdown', ad: 'Rope Pushdown', digerAdlar: ['halat triceps', 'ip ile pushdown'],
    kaslar: { ana: ['arka_kol'], yardimci: [] }, ekipman: 'kablo', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Triceps_Pushdown_-_Rope_Attachment' }, video: { dosya: 'rope_pushdown.mp4' },
    ipuclari: ['Altta halatı iki yana aç.', 'Zirvede 1 sn sık.'],
  },
  {
    id: 'reverse_pushdown', ad: 'Ters Tutuş Triceps Pushdown', digerAdlar: ['reverse grip pushdown', 'ters tutuş triceps'],
    kaslar: { ana: ['arka_kol'], yardimci: ['onkol'] }, ekipman: 'kablo', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Reverse_Grip_Triceps_Pushdown' }, video: { dosya: 'reverse_pushdown.mp4' },
    ipuclari: ['Avuç içi yukarı bakar, dirsek gövdeye sabit.'],
  },

  // ---- Sırt ----
  {
    id: 'barfiks', ad: 'Barfiks', digerAdlar: ['pull up', 'pullup', 'çekme'],
    kaslar: { ana: ['kanat'], yardimci: ['on_kol', 'arka_omuz'] }, ekipman: 'vucut', yuk: 'vucut', artis: 2.5,
    gorsel: { fedbId: 'Pullups' }, video: { dosya: 'barfiks.mp4' },
    ipuclari: ['Omuz genişliğinde, avuç içleri karşıya.', 'Altta tamamen bırak, katı formla maksimum tekrar.'],
  },
  {
    id: 'lat_pulldown', ad: 'Lat Pulldown', digerAdlar: ['göğse çekiş', 'pull down', 'kanat çekiş', 'sırt makinesi göğse'],
    kaslar: { ana: ['kanat'], yardimci: ['on_kol', 'arka_omuz'] }, ekipman: 'kablo', bilesik: true, yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Wide-Grip_Lat_Pulldown' }, video: { dosya: 'lat_pulldown.mp4' },
    ipuclari: ['2 ısınma setinden sonra 4 çalışma seti.', 'Çene altına kadar çek, yukarıda tamamen bırak.'],
  },
  {
    id: 'close_grip_pulldown', ad: 'Close Grip Pulldown', digerAdlar: ['dar tutuş pulldown', 'v bar pulldown'],
    kaslar: { ana: ['kanat'], yardimci: ['on_kol'] }, ekipman: 'kablo', bilesik: true, yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Close-Grip_Front_Lat_Pulldown' }, video: { dosya: 'close_grip_pulldown.mp4' },
    ipuclari: ['2 ısınma setinden sonra 4 çalışma seti.', 'Çene altına kadar çek, tamamen bırak.'],
  },
  {
    id: 'barbell_row', ad: 'Barbell Row', digerAdlar: ['eğilerek bar çekiş', 'bent over row'],
    kaslar: { ana: ['kanat', 'sirt'], yardimci: ['arka_omuz', 'on_kol', 'bel'] }, ekipman: 'barbell', bilesik: true, yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Bent_Over_Barbell_Row' }, video: { dosya: 'barbell_row.mp4' },
    ipuclari: ['Dar tutuş, 45 derece eğik dur.', 'Barı göbeğe doğru çek; trapez değil kanat çalışsın.'],
  },
  {
    id: 'cable_row', ad: 'Cable Row', digerAdlar: ['oturarak kablo çekiş', 'karna çekiş', 'seated row'],
    kaslar: { ana: ['sirt', 'kanat'], yardimci: ['on_kol', 'arka_omuz'] }, ekipman: 'kablo', bilesik: true, yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Seated_Cable_Rows' }, video: { dosya: 'cable_row.mp4' },
    ipuclari: ['Karna doğru çek, sıkıştır, tamamen esnet.'],
  },
  {
    id: 'rope_pullover', ad: 'Rope Cable Pullover', digerAdlar: ['halat pullover', 'straight arm pulldown'],
    kaslar: { ana: ['kanat'], yardimci: ['arka_kol'] }, ekipman: 'kablo', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Rope_Straight-Arm_Pulldown' }, video: { dosya: 'rope_pullover.mp4' },
    ipuclari: ['Full ROM, kanadı hisset.', 'Tricepsi devreden çıkarmaya çalış.'],
  },

  // ---- Ön kol ----
  {
    id: 'db_curl', ad: 'Dumbbell Curl', digerAdlar: ['biceps dumbbell', 'pazı'],
    kaslar: { ana: ['on_kol'], yardimci: ['onkol'] }, ekipman: 'dumbbell', yuk: 'tek_el', artis: 1,
    gorsel: { fedbId: 'Dumbbell_Bicep_Curl' },
    ipuclari: ['Full ROM, zirvede 1 sn sık.'],
  },
  {
    id: 'hammer_curl', ad: 'Hammer Curl', digerAdlar: ['çekiç curl'],
    kaslar: { ana: ['on_kol', 'onkol'], yardimci: [] }, ekipman: 'dumbbell', yuk: 'tek_el', artis: 1,
    gorsel: { fedbId: 'Hammer_Curls' }, video: { dosya: 'hammer_curl.mp4' },
    ipuclari: ['Avuç içleri birbirine bakar.'],
  },
  {
    id: 'reverse_ez_curl', ad: 'Ters Tutuş EZ Bar Curl', digerAdlar: ['reverse curl', 'ters curl'],
    kaslar: { ana: ['onkol'], yardimci: ['on_kol'] }, ekipman: 'barbell', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Reverse_Barbell_Curl' },
    ipuclari: ['Hammer curl ile süperset.'],
  },
  {
    id: 'barbell_curl', ad: 'Barbell Curl', digerAdlar: ['bar curl', 'biceps bar'],
    kaslar: { ana: ['on_kol'], yardimci: ['onkol'] }, ekipman: 'barbell', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Barbell_Curl' },
    ipuclari: ['Full ROM.'],
  },
  {
    id: 'alt_db_curl', ad: 'Dumbbell Alternate Curl', digerAdlar: ['sırayla curl', 'alternatif curl'],
    kaslar: { ana: ['on_kol'], yardimci: ['onkol'] }, ekipman: 'dumbbell', yuk: 'tek_el', artis: 1,
    gorsel: { fedbId: 'Dumbbell_Alternate_Bicep_Curl' },
    ipuclari: ['15-20 tekrar aralığında zorla.'],
  },

  {
    id: 'cable_curl', ad: 'Kablo Curl', digerAdlar: ['biceps kablo', 'kablo biceps', 'cable curl', 'ön kol kablo'],
    kaslar: { ana: ['on_kol'], yardimci: ['onkol'] }, ekipman: 'kablo', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Standing_Biceps_Cable_Curl' },
    ipuclari: ['Dirsekler gövdeye sabit, sallanma yok.', 'Zirvede 1 sn sık, aşağıda tamamen aç.'],
  },

  // ---- Bacak ----
  {
    id: 'leg_extension', ad: 'Leg Extension', digerAdlar: ['ön bacak makinesi', 'bacak açma'],
    kaslar: { ana: ['on_bacak'], yardimci: [] }, ekipman: 'makine', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Leg_Extensions' },
    ipuclari: ['Ağırlığı abartma, kontrollü yap, tepede kas.', 'Setler arası 1 dk.'],
  },
  {
    id: 'deadlift', ad: 'Deadlift', digerAdlar: ['ölü kaldırış', 'klasik deadlift'],
    kaslar: { ana: ['bel', 'kalca', 'arka_bacak'], yardimci: ['sirt', 'trapez', 'on_bacak'] }, ekipman: 'barbell', bilesik: true, yuk: 'toplam', artis: 5,
    gorsel: { fedbId: 'Barbell_Deadlift' },
    ipuclari: ['Klasik deadlift; sırt düz, bar bacağa yakın.'],
  },
  {
    id: 'leg_press', ad: 'Leg Press', digerAdlar: ['bacak itme', 'bacak push', 'bacak pres'],
    kaslar: { ana: ['on_bacak', 'kalca'], yardimci: ['arka_bacak'] }, ekipman: 'makine', bilesik: true, altMakine: true, yuk: 'toplam', artis: 5,
    gorsel: { fedbId: 'Leg_Press' },
    ipuclari: ['Ayaklar omuz genişliğinden dar.'],
  },
  {
    id: 'leg_curl', ad: 'Leg Curl', digerAdlar: ['arka bacak makinesi', 'hamstring curl'],
    kaslar: { ana: ['arka_bacak'], yardimci: ['baldir'] }, ekipman: 'makine', yuk: 'toplam', artis: 2.5,
    gorsel: { fedbId: 'Lying_Leg_Curls' },
    ipuclari: ['Kontrollü tekrar, kası sık.'],
  },
  {
    id: 'calf_raise', ad: 'Calf Raise', digerAdlar: ['baldır', 'kalf'],
    kaslar: { ana: ['baldir'], yardimci: [] }, ekipman: 'makine', yuk: 'toplam', artis: 5,
    gorsel: { fedbId: 'Standing_Calf_Raises' },
    ipuclari: ['Yavaş ve kontrollü, yukarıda sıkıştır.'],
  },

  // ---- Kardiyo / ısınma ----
  {
    id: 'bisiklet', ad: 'Bisiklet (ısınma)', digerAdlar: ['kondisyon bisikleti'],
    kaslar: { ana: ['kardiyo'], yardimci: ['on_bacak'] }, ekipman: 'kardiyo', yuk: 'sure', artis: 0,
    gorsel: { fedbId: 'Bicycling_Stationary' },
    ipuclari: ['Orta tempo; bacak ve dizleri ısıt.', 'Ardından vücut ağırlığı squat ve esneme.'],
  },
  {
    id: 'egimli_yuruyus', ad: 'Eğimli Yürüyüş', digerAdlar: ['koşu bandı', 'incline walk'],
    kaslar: { ana: ['kardiyo'], yardimci: ['baldir', 'kalca'] }, ekipman: 'kardiyo', yuk: 'sure', artis: 0,
    gorsel: { fedbId: 'Walking_Treadmill' },
    ipuclari: ['Maksimum eğim, hız 4,5-5,5.'],
  },
];

export const HAREKET_HARITASI: Record<string, Hareket> = Object.fromEntries(HAREKETLER.map(h => [h.id, h]));

// Görseller sayfanın yanında yayınlanır (artifact CSP dış görsel yüklemez): public/g/<fedbId>_<0|1>.jpg
export function gorselAdresleri(h: Hareket): string[] {
  return h.gorsel ? [0, 1].map(i => `g/${h.gorsel!.fedbId}_${i}.jpg`) : [];
}

/** Hazır video adresi (yoksa null). Kullanıcının kendi yüklediği video bundan önce gelir. */
export function videoAdresi(h: Hareket): string | null {
  return h.video ? `g/v/${h.video.dosya}` : null;
}

/** Türkçe karakter ve büyük-küçük harf duyarsız arama: "kelebek" -> Butterfly */
export function hareketAra(sorgu: string): Hareket[] {
  const sade = (s: string) =>
    s.toLocaleLowerCase('tr').replace(/[ıi̇]/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
      .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');
  const q = sade(sorgu.trim());
  if (!q) return [];
  return HAREKETLER.filter(h => [h.ad, ...h.digerAdlar].some(ad => sade(ad).includes(q)));
}
