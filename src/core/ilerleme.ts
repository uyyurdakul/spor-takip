import type { Hareket, Oneri, Program, Seans, SetBlogu, SetKaydi, Slot } from './types';
import { artisOrani, deloadPlani, dususOnerisi, e1rm, isinmaSetleri, kiloAdimi, seansKarari, tekrarIcinKg } from './hesap';

// İlerleme motoru: saf fonksiyon. Arayüzden bağımsız; aynı girdi her zaman aynı öneriyi verir.
// Kurallar: docs/FORMULLER.md (K6 seans sonu karar, K7 artış, K8 düşüş önerisi, K9 deload, K11 ısınma).

export interface OneriGirdisi {
  slot: Slot;
  hareket: Hareket;             // yapılacak hareket (alternatif seçildiyse o)
  program: Program;
  gecmis: Seans[];              // tüm seanslar; motor ilgili olanları süzer
  deload?: boolean;
}

function calismaSetleri(seans: Seans, slotId: string, hareketId: string): SetKaydi[] {
  return seans.setler
    .filter(s => s.slotId === slotId && s.hareketId === hareketId && s.tur === 'normal')
    .sort((a, b) => a.sira - b.sira);
}

function ilkNormalBlok(slot: Slot): SetBlogu | undefined {
  return slot.bloklar.find(b => b.tur === 'normal' && b.tekrar);
}

/** Son seanslar (yeniden eskiye), deload seansları hariç, yalnız bu slotta bu hareketin çalışma setleri olanlar. */
function ilgiliSeanslar(g: OneriGirdisi): SetKaydi[][] {
  return [...g.gecmis]
    .filter(s => !s.deload)
    .sort((a, b) => b.tarih.localeCompare(a.tarih))
    .map(s => calismaSetleri(s, g.slot.id, g.hareket.id))
    .filter(setler => setler.length > 0);
}

/** Bu hareketin herhangi bir slottaki en son (deload olmayan) seansındaki çalışma setleri. */
function hareketGecmisi(g: OneriGirdisi): SetKaydi[] | undefined {
  return [...g.gecmis]
    .filter(s => !s.deload)
    .sort((a, b) => b.tarih.localeCompare(a.tarih))
    .map(s => s.setler.filter(x => x.hareketId === g.hareket.id && x.tur === 'normal' && x.kg > 0 && x.tekrar > 0))
    .find(setler => setler.length > 0);
}

export function oneriHesapla(g: OneriGirdisi): Oneri {
  const { slot, hareket, program } = g;
  const temel = { slotId: slot.id, hareketId: hareket.id };
  const adim = kiloAdimi(hareket);
  const isinma = (kg: number | null) => (slot.isinmaSetleri && kg ? isinmaSetleri(kg, adim).map(s => s.kg) : []);
  const blok = ilkNormalBlok(slot);
  const dKat = program.deloadKatsayi ?? 0.7;

  if (slot.kural === 'yok' || hareket.yuk === 'sure') {
    return { ...temel, kg: null, durum: 'serbest', gerekce: 'Kilo takibi yok; süre veya tekrar kaydedilir.', isinma: [] };
  }

  const seanslar = ilgiliSeanslar(g);
  const son = seanslar[0];

  if (!son) {
    // Program yeniden üretildiyse bu slot yeni olabilir: aynı hareketin başka slottaki en son
    // seansından 1RM tahmin edip bu slotun hedef tekrarına çevir.
    const baska = hareketGecmisi(g);
    if (baska && blok?.tekrar) {
      const E = (s: SetKaydi) => e1rm(s.kg, s.tekrar, s.rir ?? 0, hareket.altMakine);
      const enIyi = baska.reduce((a, b) => (E(b) > E(a) ? b : a));
      const hedefTekrar = blok.tekrar.max + (blok.hedef.tip === 'rir' ? blok.hedef.max : 0);
      const kg = tekrarIcinKg(E(enIyi), hedefTekrar, adim);
      if (kg > 0 && g.deload) {
        const d = deloadPlani(kg, blok.setSayisi, blok.tekrar.min, adim, dKat);
        return { ...temel, kg: d.kg, durum: 'deload', isinma: isinma(d.kg),
          gerekce: `Dinlenme haftası: son kaydından (${enIyi.kg} kg x ${enIyi.tekrar}) çıkan kilonun %${Math.round(dKat * 100)}'i, set sayısını yarıya indir.` };
      }
      if (kg > 0) {
        return { ...temel, kg, durum: 'kalibrasyon', isinma: isinma(kg),
          gerekce: `Son kaydın ${enIyi.kg} kg x ${enIyi.tekrar}. Bu slotun hedefi ${blok.tekrar.min}-${blok.tekrar.max} tekrar, bu yüzden ${kg} kg ile başla.` };
      }
    }
    // Kayıt yok: kullanıcı kolay bir kiloyla deneme setleri yapar, kilo ilkKiloBul (K4) ile bulunur.
    return { ...temel, kg: null, durum: 'kalibrasyon', isinma: [],
      gerekce: 'Kayıt yok. Hafif başla, en çok 3 deneme setiyle hedef tekrarı cepte 1-3 tekrar kalarak yapabildiğin kiloyu bul.' };
  }

  const sonKg = (setler: SetKaydi[]) => setler[setler.length - 1]!.kg;   // seans içi düzeltmeden sonra oturan kilo
  const kg0 = sonKg(son);

  if (g.deload) {
    const d = deloadPlani(kg0, blok?.setSayisi ?? 2, blok?.tekrar?.min ?? 0, adim, dKat);
    return { ...temel, kg: d.kg, durum: 'deload', isinma: isinma(d.kg),
      gerekce: `Dinlenme haftası: son kilonun %${Math.round(dKat * 100)}'i, set sayısını yarıya indir, tükenişten uzak kal.` };
  }

  if (slot.kural === 'his' || !blok?.tekrar) {
    return { ...temel, kg: kg0, durum: 'serbest', isinma: isinma(kg0),
      gerekce: `Geçen sefer ${kg0} kg. Kilo hissiyata göre; tükenişe git.` };
  }

  const tukenisIzinli = blok.hedef.tip === 'tukenis' || blok.hedef.tip === 'amrap';
  const karar = seansKarari({
    kg: kg0, setler: son.map(s => ({ tekrar: s.tekrar, rir: s.rir })), setSayisi: blok.setSayisi,
    aralik: blok.tekrar, adim, oran: artisOrani(hareket), tukenisIzinli,
  });

  if (karar.karar === 'artir') {
    return { ...temel, kg: karar.kg, durum: 'artir', isinma: isinma(karar.kg),
      gerekce: `Geçen sefer ${kg0} kg ile tüm setlerde ${blok.tekrar.max} tekrar yapıldı; ${karar.kg} kg dene.` };
  }
  if (karar.karar === 'eksik') {
    return { ...temel, kg: kg0, durum: 'koru', isinma: isinma(kg0),
      gerekce: `Geçen seans ${blok.setSayisi} setin hepsi kaydedilmemiş; karar verilmedi, aynı kilodan devam.` };
  }

  const dus = dususOnerisi({
    kg: kg0, altSinir: blok.tekrar.min, adim,
    seanslar: seanslar.slice(0, 2).map(st => ({ kg: sonKg(st), tekrarlar: st.map(s => s.tekrar) })),
  });
  if (dus.durum === 'oner') {
    return { ...temel, kg: dus.kg, durum: 'dusur_onerisi', isinma: isinma(dus.kg),
      gerekce: `${kg0} kg'da 2 seanstır setlerin çoğu ${blok.tekrar.min} tekrarın altında kaldı. %10 düşüp (${dus.kg} kg) yeniden tırmanmayı öneririm; istersen aynı kiloda kal.` };
  }
  return { ...temel, kg: kg0, durum: 'koru', isinma: isinma(kg0),
    gerekce: dus.durum === 'uyari'
      ? `Geçen sefer ${kg0} kg ile setlerin çoğu ${blok.tekrar.min} tekrarın altında kaldı; aynı kiloda kal. Bir sonraki seansta da olursa düşürmeyi öneririm.`
      : `Geçen sefer ${kg0} kg; tüm setlerde ${blok.tekrar.max} tekrara ulaşılmadı, aynı kiloda kal.` };
}
