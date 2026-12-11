import type { Hedef, KuralTipi, Program, SetBlogu, Slot } from '../core/types';

// 5 günlük split (kullanıcının görseldeki programı) + motor ayarları
// (12 haftada bir deload, deload kilosu %70, ısınma setleri).
// Dinlenme süreleri görselde yazmıyor ("dinlenme prensipleri geçerli"); aşağıdakiler varsayımdır:
// ağır bileşik 150 sn, diğer bileşik 120 sn, izolasyon 75 sn. Leg extension görselde 60 sn.

const RIR12: Hedef = { tip: 'rir', min: 1, max: 2 };
const RIR1: Hedef = { tip: 'rir', min: 1, max: 1 };
const TUK: Hedef = { tip: 'tukenis' };

const b = (setSayisi: number, min: number, max: number, hedef: Hedef, ek: Partial<SetBlogu> = {}): SetBlogu =>
  ({ setSayisi, tekrar: { min, max }, hedef, tur: 'normal', ...ek });

const amrap = (setSayisi: number): SetBlogu => ({ setSayisi, tekrar: null, hedef: { tip: 'amrap' }, tur: 'normal' });

const sure = (dakika: number): SetBlogu => ({ setSayisi: 1, tekrar: null, hedef: { tip: 'sure', dakika }, tur: 'normal' });

const s = (id: string, hareketId: string, kural: KuralTipi, bloklar: SetBlogu[], ek: Partial<Slot> = {}): Slot =>
  ({ id, hareketId, kural, bloklar, ...ek });

export const SPLIT_PROGRAMI: Program = {
  id: 'split5',
  ad: '5 Günlük Split',
  deloadHer: 12,
  deloadKatsayi: 0.7,
  takilmaEsigi: 2,
  gunler: [
    {
      id: 'pzt', ad: 'Pazartesi · Göğüs-Omuz-Arka kol', haftaGunu: 1,
      slotlar: [
        s('pzt_bench', 'bench_press', 'rir_sabit', [b(4, 5, 6, RIR12)], { isinmaSetleri: true, dinlenmeSn: 150 }),
        s('pzt_incline', 'incline_db_press', 'rir_sabit', [b(3, 6, 8, RIR12)], { dinlenmeSn: 120 }),
        s('pzt_smith', 'smith_shoulder_press', 'rir_sabit', [b(4, 8, 10, RIR12)], { alternatifler: ['machine_shoulder_press', 'db_shoulder_press'], dinlenmeSn: 120 }),
        s('pzt_lateral', 'lateral_raise', 'his', [
          b(3, 20, 20, TUK, { not: 'Pump' }),
          b(3, 12, 12, TUK, { not: 'Kontrollü, tükenişe kadar' }),
          b(3, 8, 8, TUK, { tur: 'cheat', dropSayisi: 1, not: 'Ağır cheat; son setin peşine yarı kiloyla tükenişe drop' }),
        ], { dinlenmeSn: 60 }),
        s('pzt_reardelt', 'rear_delt_machine', 'rir_sabit', [b(4, 12, 15, RIR12)], { dinlenmeSn: 75 }),
        s('pzt_pushdown', 'triceps_pushdown', 'cift_ilerleme', [b(4, 10, 12, TUK)], { dinlenmeSn: 75 }),
        s('pzt_rope', 'rope_pushdown', 'cift_ilerleme', [b(4, 12, 15, TUK)], { dinlenmeSn: 75 }),
      ],
    },
    {
      id: 'sal', ad: 'Salı · Sırt-Ön kol', haftaGunu: 2,
      slotlar: [
        s('sal_barfiks', 'barfiks', 'yok', [amrap(3)], { dinlenmeSn: 150 }),
        s('sal_pulldown', 'lat_pulldown', 'rir_sabit', [b(4, 8, 10, RIR12)], { isinmaSetleri: true, dinlenmeSn: 120 }),
        s('sal_row', 'barbell_row', 'cift_ilerleme', [b(3, 8, 10, TUK)], { dinlenmeSn: 120 }),
        s('sal_cablerow', 'cable_row', 'cift_ilerleme', [b(3, 15, 20, TUK)], { dinlenmeSn: 90 }),
        s('sal_pullover', 'rope_pullover', 'cift_ilerleme', [b(3, 12, 15, TUK)], { dinlenmeSn: 75 }),
        s('sal_dbcurl', 'db_curl', 'cift_ilerleme', [b(4, 10, 12, TUK)], { alternatifler: ['cable_curl'], dinlenmeSn: 75 }),
        s('sal_hammer', 'hammer_curl', 'cift_ilerleme', [b(4, 10, 12, TUK)], { superset: 'sal_kol', dinlenmeSn: 0 }),
        s('sal_revcurl', 'reverse_ez_curl', 'cift_ilerleme', [b(4, 10, 12, TUK)], { superset: 'sal_kol', dinlenmeSn: 90 }),
      ],
    },
    {
      id: 'car', ad: 'Çarşamba · Bacak', haftaGunu: 3,
      slotlar: [
        s('car_isinma', 'bisiklet', 'yok', [sure(5)], { not: 'Ardından vücut ağırlığıyla squat ve esneme' }),
        s('car_legext', 'leg_extension', 'cift_ilerleme', [b(4, 15, 15, TUK)], { dinlenmeSn: 60 }),
        s('car_deadlift', 'deadlift', 'rir_sabit', [b(3, 6, 8, RIR1)], { isinmaSetleri: true, dinlenmeSn: 180 }),
        s('car_legpress', 'leg_press', 'rir_sabit', [b(4, 15, 20, RIR12)], { dinlenmeSn: 120 }),
        s('car_legcurl', 'leg_curl', 'cift_ilerleme', [b(3, 15, 15, TUK)], { dinlenmeSn: 75 }),
        s('car_calf', 'calf_raise', 'cift_ilerleme', [b(4, 20, 20, TUK)], { dinlenmeSn: 60 }),
        s('car_kardiyo', 'egimli_yuruyus', 'yok', [sure(15)]),
      ],
    },
    {
      id: 'cum', ad: 'Cuma · Göğüs-Omuz-Arka kol 2', haftaGunu: 5,
      slotlar: [
        s('cum_incline', 'incline_db_press', 'rir_sabit', [b(4, 6, 8, RIR12)], { isinmaSetleri: true, dinlenmeSn: 150, not: 'En az pazartesiki kilo; güçlü hissediyorsan +2,5' }),
        s('cum_cablecross', 'cable_cross', 'cift_ilerleme', [b(3, 10, 12, TUK)], { alternatifler: ['butterfly'], dinlenmeSn: 75 }),
        s('cum_smith', 'smith_shoulder_press', 'rir_sabit', [b(3, 8, 10, RIR12)], { alternatifler: ['machine_shoulder_press', 'db_shoulder_press'], dinlenmeSn: 120 }),
        s('cum_lateral', 'lateral_raise', 'his', [
          b(4, 8, 10, TUK, { not: 'Ağır' }),
          b(3, 4, 4, TUK, { tur: 'drop', dropSayisi: 3, not: 'Dinlenmeden 4 kilo basamağı, ör. 15-12-10-5; bu bir set, 3 kez' }),
        ], { dinlenmeSn: 75 }),
        s('cum_reardelt', 'rear_delt_machine', 'rir_sabit', [b(4, 10, 12, RIR12), { setSayisi: 1, tekrar: null, hedef: TUK, tur: 'drop', dropSayisi: 2, not: 'Son setin peşine tükenene kadar drop' }], { dinlenmeSn: 75 }),
        s('cum_pushdown', 'triceps_pushdown', 'cift_ilerleme', [b(4, 10, 12, TUK)], { dinlenmeSn: 75 }),
        s('cum_revpushdown', 'reverse_pushdown', 'cift_ilerleme', [b(4, 10, 12, TUK)], { dinlenmeSn: 75 }),
      ],
    },
    {
      id: 'cmt', ad: 'Cumartesi · Sırt-Ön kol-Baldır', haftaGunu: 6,
      slotlar: [
        s('cmt_barfiks', 'barfiks', 'yok', [amrap(3)], { dinlenmeSn: 150 }),
        s('cmt_cgpulldown', 'close_grip_pulldown', 'rir_sabit', [b(4, 8, 10, RIR1)], { isinmaSetleri: true, dinlenmeSn: 120 }),
        s('cmt_cablerow', 'cable_row', 'cift_ilerleme', [b(3, 8, 10, TUK)], { dinlenmeSn: 90 }),
        s('cmt_pullover', 'rope_pullover', 'cift_ilerleme', [b(3, 15, 15, TUK)], { dinlenmeSn: 75 }),
        s('cmt_bbcurl', 'barbell_curl', 'cift_ilerleme', [b(4, 8, 10, TUK)], { alternatifler: ['cable_curl'], dinlenmeSn: 75 }),
        s('cmt_altcurl', 'alt_db_curl', 'cift_ilerleme', [b(4, 15, 20, TUK)], { dinlenmeSn: 75 }),
        s('cmt_calf', 'calf_raise', 'cift_ilerleme', [b(4, 20, 20, TUK)], { dinlenmeSn: 60 }),
      ],
    },
  ],
};
