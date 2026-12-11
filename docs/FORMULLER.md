# İlerleme ve program formülleri (özgün tasarım)

Tarih: 11 Aralık 2026. Amaç: açık kaynak spor takip uygulamasının ilerleme motoru için kaynaklı, kendi kural kümemiz.
Telif notu: Bu belge hiçbir ticari programın metnini, tablosunu ya da hareket sıralamasını kopyalamaz. Yalnız yayımlanmış genel matematiksel yöntemler (Epley gibi) ve bizim ürettiğimiz kurallar vardır.

Etiketler: **[K]** kaynakla desteklenir, **[V]** varsayım (kaynakta sayı yok, uygulama kararı), **[T]** kendi türetmemiz (kaynaktaki sayıdan hesap).

---

## 1. Çıkış noktası

Tasarım, piyasadaki hazır 12 haftalık kilo-takip programlarında yaygın olan kuralların (Epley benzeri 1RM, hedef tutunca sabit kg artışı, tek eksik sette %10 düşüş, boş veri = düşüş) literatürle karşılaştırılmasından çıktı. Hazır programların metni, tablosu ve hareket sıralaması bu depoda yoktur. Aşağıdaki §3 yalnız karşılaştırmanın sonucunu genel biçimde özetler.

---

## 2. Literatür taraması

PubMed kayıtları bu oturumda NCBI E-utilities (`esearch`/`esummary`/`efetch`) ile kimlikten açılıp başlık, dergi, yıl ve (varsa) özet okunarak doğrulandı. Aksi yazılmadıkça "özet okundu" demektir; tam metin okunmadı.

| Konu | Kaynak | Ne söylüyor | Durum |
|---|---|---|---|
| Yük artış oranı | ACSM 2009 konum bildirisi, Med Sci Sports Exerc, PMID [19204579](https://pubmed.ncbi.nlm.nih.gov/19204579/), doi 10.1249/MSS.0b013e3181915670 | Belirli RM yükünde, birey hedef sayının 1-2 tekrar üstünü yapabiliyorsa yük %2-10 artırılır. Yeni başlayana 8-12 RM; hipertrofi için 6-12 RM, set arası 1-2 dk, hacim yüksek tercih | özet okundu |
| Güncel ACSM | ACSM 2026 konum bildirisi, Med Sci Sports Exerc, PMID [41843416](https://pubmed.ncbi.nlm.nih.gov/41843416/), doi 10.1249/MSS.0000000000003897 | 137 sistematik derleme özeti. Hipertrofi için ≥10 set/hafta; güç için ≥%80 1RM, ≥2 seans/hafta; tükenişe gitme ve periyotlama sonuçları tutarlı biçimde etkilemiyor | özet okundu. Not: 27.11 notunda "PubMed'de yok" yazıyordu; şimdi kayıtlı, tam metin okunmadı |
| 1RM / tekrar ilişkisi | Nuzzo ve ark. 2024, Sports Med, PMID [37792272](https://pubmed.ncbi.nlm.nih.gov/37792272/), doi 10.1007/s40279-023-01937-7, PMC10933212 | 269 çalışma, 7289 kişi. Cinsiyet, yaş, antrenman düzeyi ilişkiyi pek değiştirmiyor; leg press'te aynı %1RM'de daha çok tekrar var. Tam metinde (Europe PMC) yazan değerler: bench %80'de 8,8 ve %70'te 14,1 tekrar; leg press %80'de 13,1 ve %70'te 19,0; bireyler arası SS %80'de 2,51, %60'ta 4,36 tekrar | özet + tam metin cümleleri okundu; ana tablo okunmadı |
| 1RM tahmini hata payı | Reynolds ve ark. 2006, JSCR, PMID [16937972](https://pubmed.ncbi.nlm.nih.gov/16937972/), doi 10.1519/R-15304.1 | Yük, tekrarla doğrusal değil doğrusal dışı düşüyor; doğrusal denklemlerde en çok 10 tekrar kullanılmalı; 5RM verisi en isabetli | özet okundu |
| 1RM tahmini | Mayhew ve ark. 2008, JSCR, PMID [18714230](https://pubmed.ncbi.nlm.nih.gov/18714230/), doi 10.1519/JSC.0b013e31817b02ad | Tahmin denklemleri 10'dan az tekrarda daha isabetli (kadınlarda bench) | özet okundu |
| 1RM tahmini | García-Ramos ve ark. 2019, J Sports Sci, PMID [31164044](https://pubmed.ncbi.nlm.nih.gov/31164044/), doi 10.1080/02640414.2019.1626071 | Lombardi ve O'Connor denklemleri 1RM'yi %3,4-4,1 fazla tahmin etti, güvenirlik CV %3,4 (kürek çekme hareketinde) | özet okundu; tek hareket |
| Tekrar sayısı / egzersiz | Shimano ve ark. 2006, JSCR, PMID [17194239](https://pubmed.ncbi.nlm.nih.gov/17194239/), doi 10.1519/R-18195.1 | Aynı %1RM'de squat'ta bench ve curl'den çok tekrar; antrenmanlı/antrenmansız fark az | özet okundu |
| RIR ölçeği | Zourdos ve ark. 2016, JSCR, PMID [26049792](https://pubmed.ncbi.nlm.nih.gov/26049792/), doi 10.1519/JSC.0000000000001049 | RIR tabanlı RPE ile bar hızı ters ilişkili; günlük yük ayarı için pratik | özet okundu |
| RIR uygulaması | Helms ve ark. 2016, Strength Cond J, PMID [27531969](https://pubmed.ncbi.nlm.nih.gov/27531969/), doi 10.1519/SSC.0000000000000218 | RIR ölçeğinin yük ayarında kullanımı | yalnız özet (kısa) |
| RIR doğruluğu | Halperin ve ark. 2022, Sports Med, PMID [34542869](https://pubmed.ncbi.nlm.nih.gov/34542869/), doi 10.1007/s40279-021-01559-x | Katılımcılar tükenişe kalan tekrarı ortalama 0,95 az tahmin ediyor; çok değişken (I²=%97,9); tükenişe yaklaştıkça ve tekrar azaldıkça daha isabetli | özet okundu |
| RIR doğruluğu | Hackett ve ark. 2017, JSCR, PMID [27787474](https://pubmed.ncbi.nlm.nih.gov/27787474/), doi 10.1519/JSC.0000000000001683 | Tükenişe 0-5 tekrar kala hata ~1 tekrar; 7-10 kala hata >2 tekrar | özet okundu |
| RIR doğruluğu | Zourdos ve ark. 2021, JSCR, PMID [30747900](https://pubmed.ncbi.nlm.nih.gov/30747900/), doi 10.1519/JSC.0000000000002995 | RIR 1'de sapma ~2,05, RIR 3'te ~3,65, RIR 5'te ~5,15 tekrar; uzaklaştıkça yanlış | özet okundu |
| RIR ile otoregülasyon | Graham ve Cleather 2021, JSCR, PMID [31009432](https://pubmed.ncbi.nlm.nih.gov/31009432/), doi 10.1519/JSC.0000000000003164 | Başlığa göre RIR tabanlı otoregülasyon 12 haftada sabit yüklemeden daha çok güç artışı verdi | yalnız başlık doğrulandı, özet PubMed'de yok |
| Tükenişe yakınlık | Refalo ve ark. 2023, Sports Med, PMID [36334240](https://pubmed.ncbi.nlm.nih.gov/36334240/) | Tükenişe yakınlığın hipertrofiye ek yararı küçük | önceki oturumda doğrulanmıştı (27.11), başlık bugün yeniden açıldı |
| Tükenişe yakınlık | Robinson ve ark. 2024, Sports Med, PMID [38970765](https://pubmed.ncbi.nlm.nih.gov/38970765/), doi 10.1007/s40279-024-02069-2 | Güçte RIR'ın payı önemsiz; hipertrofide tükenişe yaklaştıkça (RIR azaldıkça) kazanç artıyor | özet okundu |
| Tükeniş gerekli mi | Grgic ve ark. 2022, J Sport Health Sci, PMID [33497853](https://pubmed.ncbi.nlm.nih.gov/33497853/), doi 10.1016/j.jshs.2021.01.007 | Güç ve boyut için tükeniş şart değil; zararı da görülmedi | özet okundu |
| Tekrar aralığı | Schoenfeld ve ark. 2017, JSCR, PMID [28834797](https://pubmed.ncbi.nlm.nih.gov/28834797/), doi 10.1519/JSC.0000000000002200 | Maksimal güç ağır yükle daha çok artar; hipertrofi yük bandından bağımsız benzer (tükenişe kadar yapılınca) | özet okundu |
| Tekrar aralığı | Schoenfeld ve ark. 2021, Sports, PMID [33671664](https://pubmed.ncbi.nlm.nih.gov/33671664/), doi 10.3390/sports9020032 | Kas gelişimi geniş yük bandında elde edilebilir | özet okundu |
| Doz-yanıt (güç) | Rhea ve ark. 2003, Med Sci Sports Exerc, PMID [12618576](https://pubmed.ncbi.nlm.nih.gov/12618576/), doi 10.1249/01.MSS.0000053727.63505.D4 | Antrenmansızda ortalama %60 1RM, haftada 3 gün/kas, kas başına 4 set en çok kazanç | özet okundu |
| Hacim doz-yanıt | Schoenfeld ve ark. 2017, J Sports Sci, PMID [27433992](https://pubmed.ncbi.nlm.nih.gov/27433992/) | Haftalık set sayısı arttıkça kas kütlesi artıyor | önceki doğrulama (27.11) + bugün başlık |
| Hacim bandı | Baz-Valle ve ark. 2022, J Hum Kinet, PMID [35291645](https://pubmed.ncbi.nlm.nih.gov/35291645/) | Antrenmanlılarda 12-20 set/hafta | bugün başlık, içerik önceki doğrulama |
| Hacim + frekans | Pelland ve ark. 2026, Sports Med, PMID [41343037](https://pubmed.ncbi.nlm.nih.gov/41343037/) | Haftalık hacimde azalan getiri; dolaylı setler için kesirli sayım | bugün başlık, içerik önceki doğrulama |
| Frekans | Schoenfeld ve ark. 2016, Sports Med, PMID [27102172](https://pubmed.ncbi.nlm.nih.gov/27102172/); Schoenfeld ve ark. 2019, J Sports Sci, PMID [30558493](https://pubmed.ncbi.nlm.nih.gov/30558493/); Grgic ve ark. 2019, J Sci Med Sport, PMID [30236847](https://pubmed.ncbi.nlm.nih.gov/30236847/) | Haftada ≥2 kez, 1 kezden iyi; hacim eşitken frekansın ek etkisi yok | bugün başlıklar, içerik önceki doğrulama |
| Set arası dinlenme | Grgic ve ark. 2018, Sports Med, PMID [28933024](https://pubmed.ncbi.nlm.nih.gov/28933024/); Singer ve ark. 2024, Front Sports Act Living, PMID [39205815](https://pubmed.ncbi.nlm.nih.gov/39205815/), doi 10.3389/fspor.2024.1429789 | Güç için ≥2 dk (Grgic, yalnız başlık); hipertrofide >60 sn küçük yarar olabilir, belirgin ayrım saptanmadı (Singer, özet okundu) | karma |
| Deload | Bell ve ark. 2023, Sports Med Open, PMC10511399 (Delphi uzlaşısı) | Deload genelde 4-6 haftada bir, ~1 hafta; hacim/yük azaltılır | önceki doğrulama; bugün açılmadı |
| Deload (kanıt) | Coleman ve ark. 2024, PeerJ, PMID [38274324](https://pubmed.ncbi.nlm.nih.gov/38274324/), doi 10.7717/peerj.16777 | 9 haftalık programın ortasına konan 1 haftalık tam ara, boyutu değiştirmedi; alt vücut gücünü düşürdü | özet okundu |

**Epley, Brzycki, Lombardi.** Bunlar PubMed'de yok, kaynakları kitap ya da dergi yazısı:
- Epley: 1RM = kg × (1 + tekrar/30). Epley 1985, "Poundage chart", Boyd Epley Workout (Nebraska Üniv.). Birincil kaynağa erişemedim; formül 0,0333 katsayılı sürümle aynı (0,0333 yerine 1/30 kullanmanın farkı %0,1).
- Brzycki: 1RM = kg × 36 / (37 − tekrar). Brzycki 1993, J Phys Educ Recreat Dance 64(1):88-90 (künyeyi web araması doğruladı; formülü ikincil kaynaklardan aldım, dergi metnini görmedim).
- Lombardi: 1RM = kg × tekrar^0,10. Lombardi 1989, "Beginning Weight Training". Birincil kaynağa erişemedim; denklemin varlığı García-Ramos 2019 özetinde teyit edildi.

Aynı tekrarda üç denklemin çarpanı (hesapla doğrulandı): 5 tekrar: Epley 1,167, Brzycki 1,125, Lombardi 1,175; 10 tekrar: 1,333 / 1,333 / 1,259; 15 tekrar: 1,500 / 1,636 / 1,311. Yani 10 tekrarda Epley ve Brzycki eşit, 10'dan sonra ayrışıyor.

**Hata payı (kendi türetmem [T]).** Nuzzo 2024'ün tam metin değerlerine Epley'i uyguladım: bench %80'de 8,8 tekrar → gerçek çarpan 1,25, Epley 1,293, yani %3,5 fazla; %70'te 14,1 tekrar → Epley %2,9 fazla. Leg press %80'de 13,1 tekrar → Epley %14,9 fazla, %70'te 19,0 → %14,3 fazla. Leg press için gerçek çarpan/Epley çarpanı 0,870-0,875. Bireysel sapma: tekrar SS'si 2,51 (%80) ve 4,36 (%60); 1RM'ye çevirince yaklaşık ±%6,5 (8-9 tekrar) ve ±%8,7 (20 tekrar), 1 SS. Bu sayıları kaynakta bulamadım, kendi hesabımdır.

**Doğrulanamayanlar (kaynak yok ya da erişilemedi):**
- "Double progression" (çift ilerleme) adıyla hakemli bir çalışma bulamadım; terim uygulayıcı dilidir. Dayanağı ACSM 2009'daki "hedefin 1-2 tekrar üstü yapılınca %2-10 artır" kuralıdır.
- Mayhew 1992 ve LeSuer 1997 (klasik denklem karşılaştırmaları) PubMed aramasında çıkmadı; kullanılmadı.
- Isınma yüzdeleri (%50-%85) için hakemli bir kaynak bulamadım.
- ×0,9 düşüş oranı ve dinlenme haftasında %70 için sayısal kaynak bulamadım.

---

## 3. Yaygın hazır-program kuralları ile literatür

| Yaygın kural | Değerlendirme |
|---|---|
| Epley benzeri 1RM (kg x tekrar / 30 + kg) | **Destekli.** Bench için sapma ~%3, 10 tekrar altında kullanılabilir; leg press'te ~%15 fazla; 10+ tekrarda güvenilirlik düşer (Reynolds, Mayhew, Nuzzo [T]) |
| Başlangıç = 1RM x ~0,85 x (0,6-0,8) | **Varsayım, makul.** Kaynak yok; ACSM 2009'un 8-12 RM'siyle uyumlu ama aşırı temkinli olabilir |
| Isınma %60/%70/%85 | **Varsayım.** Hakemli dayanak bulunamadı |
| Hedef tutunca sabit +2,5/5 kg | **Kısmen destekli.** ACSM 2009 %2-10 diyor. Sabit kg hafif yükte orantısız büyük, ağır alt vücutta küçük; % ile bağlı olmalı |
| Tek eksik sette x0,9 | **Dayanaksız/riskli.** Tek seansın tekrar sayısı gürültülüdür (Hackett, Halperin). Önerilen: art arda iki seans bekle |
| Tam eşitlik testi (`=10`) | **Hatalı.** Hedefi aşan tekrar "başarısız" sayılır; `>=` olmalı |
| Yalnız son set ya da set toplamı | **Zayıf.** 1. set kalitesini yok sayar, bozuk dağılımı geçirir |
| RPE/RIR'in hesaba girmemesi | **Eksik.** RIR ile otoregülasyon destekli (Graham & Cleather; Zourdos; Helms), tükenişten uzakta doğruluk zayıf (Zourdos 2021) |
| Boş veri = otomatik düşüş | **Hatalı.** Eksik veri = karar yok olmalı |
| 12 hafta sonra 1 hafta %70 | **Varsayım.** Bell 2023'ün 4-6 hafta bandından uzun; Coleman 2024 rutin ara için yarar göstermedi |
| Haftalık sabit artış rampası | **Varsayım.** Yeni başlayanda hızlı güç artışı doğru (Rhea 2003), 12 hafta doğrusal sürdürülemez |

---

## 4. Net kural kümesi

Kısaltmalar: `w` kg, `r` yapılan tekrar, `g` kalan tekrar (RIR), `[a,b]` hareketin hedef tekrar aralığı, `s` kg adımı, `n` set sayısı.
**yuvarla(x, s)** = x/s en yakın tam sayıya (tam yarıda yukarı) × s. Kayan nokta için `floor(x/s + 0,5 + 1e-9)`.

### K1. 1RM tahmini
- `r_eff = min(12, r + min(g, 3))`; `g` girilmediyse 0 (temkinli).
- `E = w × (1 + r_eff/30)` (Epley). Yuvarlama gösterimde 0,01.
- Alt vücut makine (leg press) için `E × 0,88` düzeltmesi. [T] (Nuzzo 2024, yalnız leg press'te veri var; diğer hareketlerde 1,00.)
- Gerekçe: Epley yaygın ve en basit; 10+ tekrar güvenilmez (Reynolds, Mayhew), bu yüzden 12'de kesilir (tavanı [V] seçtim); RIR kredisini 3'te kesmemin nedeni uzaktan tahminin 2-5 tekrar sapması (Zourdos 2021).
- Belirsizlik: tek set tahmini bench'te ~%3 fazla, bireysel 1 SS ~%6-9 (bkz. §2). Güven: `r_eff ≤ 10` yüksek, 11-12 orta. E, ilerleme kararını değil yalnız başlangıç kilosunu ve grafikleri besler.

### K2. Kilo adımı
- Varsayılan `s = 2,5` kg (1,25 kg plaka çiftli); dambıl için kullanıcının seçtiği (1 veya 2) kg; kullanıcı ayarlayabilir.
- Gerekçe: ACSM'nin %2-10'unu uygulanabilir yapmak; 2,5 kg adımı yaygın plaka düzenidir.

### K3. Başlangıç kilosu (geçmiş kayıt varsa)
`W0 = yuvarla( E / (1 + (a + 2)/30), s )`: alt sınır `a` tekrarı 2 tekrar cepte yapacağın kilo.
- Gerekçe: ACSM 2009 8-12 RM (yeni başlayan), tükenişe gitmeme (Grgic 2022, ACSM 2026). Hedef RIR 2 [V]; ilk haftalarda temkinli olmak amaçlı.
- Belirsizlik: ±%6-9 (E'nin hatası), sonraki seans düzeltir.

### K4. İlk kilo bulma akışı (kayıt yok)
Kullanıcı kilo girmez; sistem 3 deneme setine kadar kendisi bulur.
1. Kullanıcı kendine "kolay" gelen bir `w1` seçer (uygulama bir mutlak değer önermez; "ağırlığı elle dene, rahat 12-15 tekrar yapabileceğin yük" yazar). [V]
2. Set: `b` tekrara kadar git, RIR 1'e inersen dur. `r` ve `g` kaydedilir (seçenekler: 0, 1, 2, 3, "4 ve üstü").
3. **Bölgede:** `a ≤ r ≤ b` ve `g ∈ {1,2,3}` ise bulundu: çalışma kilosu = o set kilosu.
4. **Çok kolay** (`g ≥ 4`): `w2 = yuvarla(1,2 × w1, s)`.
5. **Diğer:** `E` (K1) hesapla; `w2 = yuvarla( E / (1 + (b + 2)/30), s )`.
6. En çok 3 deneme; bulunamazsa son `w2` çalışma kilosu olur, ilk seansın verisi K6'ya girer.
- Gerekçe: ACSM'de olduğu gibi hafif başla; Epley ile bir sonraki kilo hesaplanır; "çok kolay" durumunda RIR bilinmiyor (≥4) ve formül artış üretmeyeceği için sabit %20 sıçrama [V]. RIR'ın tükenişten uzakta güvenilmez olması (Zourdos 2021) nedeniyle 3 deneme sınırı ve "bölgede" kontrolü kullanıldı.
- Belirsizlik: %20 sıçrama ve "hedef b+2" varsayımdır; `g=4+` tek başına kaba bir sinyal.

### K5. Seans içi düzeltme (1. setten sonra)
Aşağıdakilerden biri olursa 2. setin kilosu yeniden hesaplanır:
- `r1 < a − 2` (çok ağır): `w' = yuvarla( E / (1 + (a + 2)/30), s )`.
- `g1 ≥ 4` ve `r1 ≥ b` (çok hafif): `w' = yuvarla(1,2 × w, s)`.
Aksi halde kilo sabit. [V] (eşikler tasarım kararı)

### K6. Seans sonu karar (çift ilerleme)
Hareketin `n` setinin `r_i` ve `g_i` değerleri alınır; eksik set varsa karar verilmez (eksik veriyi düşüş sayan yaygın hatanın tersi).
- **ARTIR:** her sette `r_i ≥ b` **ve** (son set için) `g ≥ 1` (tükeniş izinli harekette RIR şartı yok).
- **AZALT:** bu aşama aşağıda K8.
- **AYNI:** diğer durumlar (en az bir set `a`'nın altında olsa bile ilk kez "aynı" + uyarı).
- Gerekçe: ACSM 2009 (hedefin üstünü yapınca artır); tüm setlerde tutturma yalnız set toplamına bakan kuraldan sağlamdır.
- Belirsizlik: "tüm setler" kuralı yavaş kalabilir; deneyselde ≥2 seans üst üste kuralı da düşünülebilir (K7 hız seçeneği).

### K7. Artış miktarı
`Δ0 = max(s, yuvarla(p × w, s))`, `p = 0,025` (üst vücut ve izole), `p = 0,05` (alt vücut bileşik).
Hedefin 2 ya da daha çok tekrar üstü yapıldıysa (`min r_i ≥ b + 2`): `Δ = min(2 × Δ0, tabana yuvarla(0,10 × w, s))`, ama `Δ0`'dan az olamaz. Yeni kilo = `w + Δ`.
- Gerekçe: ACSM 2009 %2-10 (üst sınır %10 buradan); hafif yükte mutlak artışın orantısız olmaması; alt vücutta büyük adım (Rhea 2003'ün yeni başlayanda hızlı ilerleme bulgusuyla uyumlu, `p` değerleri [V]).

### K8. Düşüş önerisi
Aynı kiloda **art arda 2 seansta**, setlerin yarısından fazlası `r_i < a` ise: `w' = yuvarla(0,9 × w, s)`. Otomatik değil, kullanıcıya öneri ("istersen aynı kiloda kal").
- Gerekçe: tek seans gürültülü (Hackett 2017, Halperin 2022). %10 oranı yaygın uygulamadan alındı, [V].

### K9. Dinlenme haftası (deload)
- **Tetik A (zamanlı, öneri):** çalışma haftası sayısı = `N` (hafif 12, orta 6, yoğun 5 [V]; Bell 2023'ün 4-6 haftası ile orta/yoğun uyumlu). Kullanıcı atlayabilir; Coleman 2024 rutin ara için yarar göstermediği için zorunlu değil.
- **Tetik B (performans):** izlenen hareketlerin (≥3 seans geçmişi olan, en az 3 hareket) **%50 veya fazlası** "durgun" ya da "düşüş önerisi" durumunda. Durgun = son 3 seansta aynı kilo ve hiçbirinde ARTIR yok. [V]
- Uygulama: yük `yuvarla(0,7 × w, s)`, set sayısı yarıya, tekrar `a`'nın altında kalmaz, tükenişten uzak (RIR ≥4). Süre 1 hafta. Sonrasında 3 hafta yeni tetik yok. [V]
- Gerekçe: Bell 2023 (yön, süre). Oran %70 yaygın uygulamadır, sayısal dayanak yok.

### K10. Hacim hedefi
- Kas başına haftalık hedef set: hafif 6, orta 10, yoğun 15. Ön omuz hedefi bunun yarısı (itiş hareketlerinden dolaylı yük alır).
- Sayım: ana kas 1 set, yardımcı kas 0,5 set.
- Uyarı: haftalık set `< 0,7 × hedef` ise "eksik"; `> 1,2 × hedef` ise doğrudan setler `ceil(fazla)` kadar azaltılır (alt sınır 2 set/hareket).
- Seans üst sınırı: hafif 15, orta 20, yoğun 26 set [V].
- Gerekçe: ACSM 2026 (≥10 set/hafta hipertrofi), Schoenfeld 2017, Baz-Valle 2022 (12-20), Pelland 2026 (kesirli sayım, azalan getiri), Rhea 2003 (4 set/kas ve 3 gün antrenmansızlarda). "Hafif 6" ACSM'nin ≥10'unun altındadır: yalnız zaman kısıtlı kullanıcı için kabul edilmiş bir uzlaşıdır [V]. Seans üst sınırı için kaynak yok.

### K11. Isınma
Hedef çalışma `w` olan ilk bileşik harekette 2 ısınma seti: `yuvarla(0,50 × w, s)` kg × 8 tekrar, `yuvarla(0,75 × w, s)` kg × 3 tekrar. Diğer hareketlerde yok.
- Gerekçe/kaynak: yok [V] (özgün seçim; hakemli dayanak bulunamadı).

### K12. Dinlenme süresi
Bileşik 120-150 sn, izole 75-90 sn. Gerekçe: ACSM 2009 (1-2 dk hipertrofi), Grgic 2018 (güçte ≥2 dk), Singer 2024 (>60 sn küçük yarar).

---

## 5. Test vektörleri

Hepsi elle hesaplanabilir. Yuvarlama `s = 2,5`, tam yarıda yukarı. "Üst" = üst vücut, "alt" = alt vücut bileşik.

| # | Girdi | Hesap | Beklenen çıktı |
|---|---|---|---|
| V1 | K1: w=60, r=10, g=0 | 60 × (1+10/30) | E = 80,00 |
| V2 | K1: w=40, r=8, g=2 | r_eff=10; 40 × 4/3 | E = 53,33 |
| V3 | K1: w=30, r=12, g=5 | r_eff=min(12, 12+3)=12; 30 × 1,4 | E = 42,00 |
| V4 | K1 leg press: w=100, r=12, g=0 | 100 × 1,4 = 140; ×0,88 | E = 123,2 |
| V5 | 0,0333 katsayısı ile fark: w=25, r=12 | 25×12×0,0333+25; Epley 25×1,4 | 34,99 ve 35,00 (fark %0,03) |
| V6 | K3: E=80, aralık [8,12] | 80/(1+10/30)=60,0 | W0 = 60,0 |
| V7 | K3: E=53,33, aralık [10,15] | 53,33/(1+12/30)=38,095 → 15,24 adım → 15 | W0 = 37,5 |
| V8 | K4: w1=20, r=12, g=4+, [8,12] | çok kolay: 1,2×20=24 → 9,6 adım → 10 | w2 = 25,0 |
| V9 | K4: w1=40, r=5, g=0, [8,12] | E=40×(1+5/30)=46,67; 46,67/(1+14/30)=31,82 → 12,73 adım → 13 | w2 = 32,5 |
| V10 | K4: w1=30, r=10, g=2, [8,12] | a≤r≤b ve g∈{1,2,3} | bulundu, çalışma = 30,0 |
| V11 | K4: w1=30, r=10, g=0, [8,12] | E=40; 40/(14/30+1)=27,27 → 10,9 adım → 11 | w2 = 27,5 (g=0 bölge dışı) |
| V12 | K5: w=60, r1=4, g1=0, a=8 | 4<8−2; E=60×(1+4/30)=68; 68/(1+10/30)=51,0 → 20,4 adım → 20 | 2. set = 50,0 |
| V13 | K6+K7: üst, w=50, 12/12/12, son set g=1, [8,12] | 0,025×50=1,25 → yuvarla=2,5; max(2,5; 2,5)=2,5; min r=12 <14 | 52,5 (ARTIR) |
| V14 | K6: aynısı ama son set g=0, tükeniş izinli değil | RIR şartı yok sayılırsa artar; şart var | 50,0 (AYNI) |
| V15 | K7: üst, w=80, 14/14/14, [8,12], g=1 | Δ0=max(2,5; yuvarla(2,0)=2,5)=2,5; min r=14 ≥ 14 → 2Δ0=5; tavan = taban(8,0/2,5)×2,5=7,5; Δ=5 | 85,0 |
| V16 | K7: alt, w=100, 12/12/12, [8,12], g=1 | Δ0=max(2,5; yuvarla(5,0)=5)=5 | 105,0 |
| V17 | K6: w=50, 12/10/9, [8,12] | hepsi ≥a ama hepsi b değil | 50,0 (AYNI) |
| V18 | K8: w=50, seans1 6/5/5, seans2 6/6/5, a=8 | 2 ardışık seansta setlerin yarısından fazlası <8 → 0,9×50=45,0 | öneri 45,0 |
| V19 | K8: w=50, yalnız seans1 6/5/5 | 1 seans | 50,0 + uyarı |
| V20 | K8 yuvarlama: w=62,5, 2 ardışık takılma | 0,9×62,5=56,25 → 22,5 adım → tam yarıda yukarı 23 | 57,5 |
| V21 | K11: çalışma w=80 | 0,50×80=40,0; 0,75×80=60,0 | ısınma 40 kg×8, 60 kg×3 |
| V22 | K11: çalışma w=47,5 | 0,5×47,5=23,75 → 9,5 adım → 10; 0,75×47,5=35,625 → 14,25 adım → 14 | 25,0 ve 35,0 |
| V23 | K9: son kilo 82,5, 4 set | 0,7×82,5=57,75 → 23,1 adım → 23 | 57,5 kg, 2 set |
| V24 | K9 Tetik B: 6 hareket izleniyor, 3'ü durgun | 3/6=%50 ≥ %50 | deload önerilir |
| V25 | K9 Tetik B: 5 hareket, 2'si durgun | 2/5=%40 | öneri yok |
| V26 | K9 Tetik B: 2 hareket izleniyor, ikisi durgun | en az 3 hareket şartı | öneri yok |
| V27 | K10: orta (hedef 10), göğüs haftalık = bir bileşikte 4 + diğerinde 2 | 6 < 0,7×10=7 | "eksik" uyarısı |
| V28 | K10: orta, göğüs haftalık = 7 | 7 < 7 değil | uyarı yok |
| V29 | K10: orta, ön omuz: doğrudan itiş 4 set; göğüs hareketleri toplam 7 set (her biri ön omuza 0,5) | 4 + 3,5 = 7,5; hedef 0,5×10=5; 1,2×5=6; fazla=1,5 | doğrudan setler ceil(1,5)=2 azalır (4→2) |

Not: V1-V5 Epley kimliği, V6-V12 başlangıç ve ilk kilo bulma, V13-V20 seans sonu kararı, V21-V29 ısınma/deload/hacim. V20 kayan nokta tuzağını yoklar (56,25/2,5 tam 22,5 çıkar).

---

## 6. Doğrulanamayan noktalar

1. Epley (1985) ve Lombardi (1989) birincil kaynakları açılamadı; Brzycki (1993) künyesi web aramasıyla, formülü ikincil kaynaklarla teyit edildi.
2. Mayhew 1992 ve LeSuer 1997 PubMed'de bulunamadı.
3. Graham ve Cleather 2021 için yalnız başlık doğrulandı, özet PubMed'de yok; "daha çok güç artışı" ifadesi başlıktan.
4. Iversen 2021 (PMC8449772) ve Bell 2023 (PMC10511399) bu oturumda yeniden açılmadı; 27.11 doğrulamasına dayanıyor. Pelland, Baz-Valle, Refalo, Schoenfeld frekans/hacim yazılarında yalnız başlıklar bugün teyit edildi.
5. Nuzzo 2024: tam metindeki cümle değerleri okundu, ana tablo (15-95% adımlı) okunmadı. `E × 0,88` düzeltmesi yalnız leg press'in 70-80% değerlerinden türetildi.
6. ACSM 2026: yalnız özet okundu, tam metin okunmadı.
7. Isınma yüzdeleri, ×0,9, deload %70, `N` değerleri, seans set tavanı, %20 sıçrama, `p` yüzdeleri: kaynak yok, varsayım.
8. Yaygın hazır programlarda boş veride düşüş çıkması formül yapısından çıkarımdır; çalıştırılarak denenmedi.
9. Mevcut kodda `hesap.ts` 0,0333 kullanıyor, bu belge 1/30 öneriyor (fark %0,1; mevcut testler etkilenmez ama sabit değerli vektörler birkaç yerde 0,01 oynar). Kod bu görevde değiştirilmedi.
