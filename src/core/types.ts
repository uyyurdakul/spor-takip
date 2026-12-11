// Spor takip: çekirdek veri modeli.
// Program koda gömülmez; programlar, hareketler ve kayıtlar bu tiplerle veri olarak tutulur.

export type Kas =
  | 'gogus' | 'sirt' | 'kanat' | 'trapez' | 'bel'
  | 'on_omuz' | 'yan_omuz' | 'arka_omuz'
  | 'on_kol' | 'arka_kol' | 'onkol'
  | 'on_bacak' | 'arka_bacak' | 'kalca' | 'baldir'
  | 'karin' | 'kardiyo';

export type Ekipman = 'barbell' | 'dumbbell' | 'makine' | 'kablo' | 'smith' | 'vucut' | 'kardiyo';

/** Kilo nasıl yazılır: toplam yük mü, tek el dumbbell mı, vücut ağırlığı mı, süre mi. */
export type YukTipi = 'toplam' | 'tek_el' | 'vucut' | 'sure';

export interface Hareket {
  id: string;
  ad: string;                 // Türkçe görünen ad
  digerAdlar: string[];       // arama için: salondaki gündelik adlar, İngilizce adlar
  kaslar: { ana: Kas[]; yardimci: Kas[] };
  ekipman: Ekipman;
  yuk: YukTipi;
  /** Bu harekette bir sonraki kiloya geçiş adımı (kg). Yuvarlama da bu adıma göre yapılır. */
  artis: number;
  /** Bileşik (çok eklemli) hareket: K11 ısınma, K12 dinlenme, K7 artış oranı. */
  bilesik?: boolean;
  /** Alt vücut makine (leg press): K1'de 1RM tahmini x0,88 (Nuzzo 2024). */
  altMakine?: boolean;
  /** free-exercise-db kimliği (Unlicense). Görseller: <id>/0.jpg ve <id>/1.jpg */
  gorsel?: { fedbId: string };
  /** Hazır hareket videosu: public/g/v/<dosya> (sayfayla birlikte yayınlanır). */
  video?: { dosya: string };
  /** Programlardan gelen Türkçe uygulama ipuçları. */
  ipuclari: string[];
}

/** Set hedefi: kaç tekrar yedekte kalmalı ya da tükenişe mi gidilecek. */
export type Hedef =
  | { tip: 'rir'; min: number; max: number }   // cepte min-max tekrar kalsın
  | { tip: 'tukenis' }                          // failure
  | { tip: 'amrap' }                            // yapabildiğin kadar (barfiks gibi)
  | { tip: 'sure'; dakika: number };            // kardiyo, ısınma

export type SetTuru = 'normal' | 'drop' | 'cheat';

export interface SetBlogu {
  setSayisi: number;
  /** null = maksimum tekrar (amrap) */
  tekrar: { min: number; max: number } | null;
  hedef: Hedef;
  tur: SetTuru;
  /** Drop set: ana setten sonra kaç kez kilo düşülerek devam edilecek. */
  dropSayisi?: number;
  not?: string;
}

/**
 * İlerleme kuralı. Hazır programlardaki yöntemlerin ortak adları:
 * - rir_sabit:     split programı. Tüm setler hedef tekrarın altına inmeden tamamlandıysa +artis, değilse aynı kilo.
 * - amrap_son_set: 4x5+. Son set >= alt sınırsa +artis, değilse kilo x0.9 önerisi.
 * - cift_ilerleme: 3x10-14 ve split "12 az geliyorsa kiloyu artır". Toplam tekrar set*üst sınıra ulaşınca +artis.
 * - his:           kilo hissiyata göre; motor yalnız son kiloyu hatırlatır.
 * - yok:           kardiyo, ısınma, vücut ağırlığı hareketleri.
 */
export type KuralTipi = 'rir_sabit' | 'amrap_son_set' | 'cift_ilerleme' | 'his' | 'yok';

export interface Slot {
  id: string;
  hareketId: string;
  /** Salonda makine doluysa veya yoksa yerine yapılabilecekler. */
  alternatifler?: string[];
  bloklar: SetBlogu[];
  kural: KuralTipi;
  /** Çalışma kilosunun %60/%70/%85'i ile ısınma setleri. */
  isinmaSetleri?: boolean;
  dinlenmeSn?: number;
  /** Aynı süperset anahtarına sahip slotlar art arda dinlenmesiz yapılır. */
  superset?: string;
  not?: string;
}

export interface Gun {
  id: string;
  ad: string;
  /** 1 = Pazartesi ... 7 = Pazar */
  haftaGunu: number;
  slotlar: Slot[];
}

export interface Program {
  id: string;
  ad: string;
  gunler: Gun[];
  /** Kaç haftada bir dinlenme (deload) haftası. Varsayılan 12. */
  deloadHer?: number;
  /** Deload haftasında kilo katsayısı. Varsayılan 0.7. */
  deloadKatsayi?: number;
  /** Tükenme (stall) sayılması için art arda başarısız seans sayısı. */
  takilmaEsigi?: number;
}

export interface SetKaydi {
  slotId: string;
  hareketId: string;          // alternatif yapıldıysa yapılan hareket
  sira: number;
  kg: number;                 // tek_el ise tek dumbbell kilosu; vucut ise ek yük
  tekrar: number;
  rir?: number;               // kalan tekrar: 0,1,2,3,4 (4 = "4 ve üstü"); girilmezse bilinmiyor
  tur: SetTuru | 'isinma';
  dakika?: number;            // süreli hareketler
}

export interface Seans {
  id: string;
  tarih: string;              // ISO tarih
  programId: string;
  gunId: string;
  deload?: boolean;
  setler: SetKaydi[];
  /** Kullanıcı "Günü bitir" dedi: takvimde tikli görünür. */
  bitti?: boolean;
  vucutAgirligi?: number;
  not?: string;
}

/** @deprecated Motor artık kullanmıyor; ana oturum UI'dan kaldıracak (yerel-db.ts, main.ts). */
export interface BaslangicKaydi {
  hareketId: string;
  kg: number;
  tekrar?: number;
  tarih: string;
  not?: string;
}

export type OneriDurumu = 'artir' | 'koru' | 'dusur_onerisi' | 'kalibrasyon' | 'serbest' | 'deload';

export interface Oneri {
  slotId: string;
  hareketId: string;
  kg: number | null;          // null = kullanıcı belirleyecek
  durum: OneriDurumu;
  gerekce: string;
  isinma: number[];           // ısınma seti kiloları
}
