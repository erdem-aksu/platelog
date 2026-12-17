# PlateLog

**English:** [README.en.md](README.en.md)

![PlateLog vitrin](https://github.com/user-attachments/assets/6c242475-983d-4d2a-b5c9-63f5392385b5)

**Antrenman, akıllı plaka matematiği, beslenme ve kilo takibini tek çatı altında birleştiren; gizlilik odaklı, kurulumsuz veya self-hosted çalışabilen web & PWA uygulaması.**

> *Plate* hem **ağırlık plakası** hem **yemek tabağı** anlamına gelir — PlateLog bu iki dünyayı reklamsız, hesapsız ve tamamen senin verinle birleştirir.

> [!TIP]
> ### Tarayıcıda Hemen Kullan (Kurulumsuz · Ücretsiz · Hesapsız)
> **[PlateLog Canlı Uygulamayı Aç →](https://erdem-aksu.github.io/platelog/)**
>
> - İlk açılışta dolu örnek rutin, antrenman geçmişi, kilo trendi ve öğün verileriyle hemen inceleyebilirsin.
> - Beğenirsen tek tıkla **"Temiz Başla"** diyerek sunucu kurmadan doğrudan kendi tarayıcında (IndexedDB) kullanmaya başlayabilir, telefonuna **tam ekran PWA** olarak yükleyebilirsin.
> - İstediğin zaman **JSON Yedek** indirip tek tıkla kendi Docker sunucuna taşıyabilirsin.

## 📸 Ekran Görüntüleri

| Rutinler | Isı Haritası | Antrenman | Plakalar |
|:---:|:---:|:---:|:---:|
| ![Rutinler](https://github.com/user-attachments/assets/f3b818a5-bd4a-42a7-9ca8-412a6fb4bba5) | ![Isı haritası](https://github.com/user-attachments/assets/c0a68434-f390-44be-b97a-802782c81f0c) | ![Aktif antrenman](https://github.com/user-attachments/assets/0adb5bb6-562a-4f91-92c8-b9f7e09ac173) | ![Plaka hesaplayıcı](https://github.com/user-attachments/assets/e186354f-4430-4b2c-b55b-c2f4f5a228ad) |
| **Beslenme** | **Kilo Takibi** | **Geçmiş** | **Profil** |
| ![Beslenme](https://github.com/user-attachments/assets/9092eedd-4ef3-4133-81fa-cc1dc6357511) | ![Kilo takibi](https://github.com/user-attachments/assets/537652e8-dc3b-4fe4-8818-22629aeb874c) | ![Geçmiş](https://github.com/user-attachments/assets/580a56cf-3c0c-4399-954e-085451325ff0) | ![Profil](https://github.com/user-attachments/assets/361b7bf2-f3f2-454a-8852-b30b505b5e99) |

## Öne Çıkan Özellikler

### Antrenman & Rutin Yönetimi
- **~450 Standart Egzersiz (Türkçe Talimatlı):** Kas grubu ve ekipmana göre filtreleme, kendi özel hareketlerini oluşturma ve tüm hareketlere görsel/video ekleme.
- **Rutin Sürüm Geçmişi:** Önceki sürümleri geri yükleme ve mevcut rutinle arasındaki egzersiz/set farklarını görüntüleme.
- **Akıcı Antrenman Ekranı:** Önceki antrenman setlerini anlık görme, süperset desteği, otomatik dinlenme sayacı, ekranı açık tutma (`WakeLock`) ve taslak kurtarma.
- **Vektörel Kas Isı Haritası:** Rutinler, tamamlanan antrenmanlar ve son 7/30 günlük hacim için ön/arka vücut SVG kas yoğunluğu görünümü.

### Zero-Setup Plaka Motoru & Sabit İstasyonlar
- **Profil Bazlı Ekipman Envanteri:** Elindeki plakaları (geniş/dar delik uyumuyla), barları ve 7/24 kurulu bekleyen **sabit istasyonları** tanımla.
- **Minimum Sök-Tak Algoritması:** Sınırlı dinamik programlama (bounded DP) ile önce mevcut sabit istasyonunu ve yalnızca **boştaki plakaları** kullanarak en az hamleyle hedef ağırlığı hesaplar.

### Progresif Yüklenme Denetimi & İstatistikler
- **Otomatik `KİLO ARTIR` Önerisi:** Hedef tekrar tavanına ulaşılan hareketleri tespit eder, elindeki gerçek plaka kombinasyonlarına göre ulaşılabilir bir sonraki ağırlığı önerir ve tek tıkla rutine uygular.
- **Egzersiz & Profil Grafikleri:** Tahmini 1RM (`e1RM`), seans hacmi, kişisel rekorlar (PR), haftalık seri ve antrenman takvimi.

### Beslenme, Tarif & Kilo Takibi
- **196 Yerleşik Türkçe Besin:** Sık tüketilen gıdalar, porsiyon birimleri ve hızlı arama.
- **Open Food Facts TR & Kamera ile Barkod Tarama:** Paketli ürünleri barkod okutarak veya aratarak anında yerel kütüphaneye kaydetme.
- **Tarif Oluşturucu & Su Takibi:** Çok malzemeli tariflerden otomatik 100 g / porsiyon makro hesabı, günlük hidrasyon takibi, önceki günden öğün kopyalama.
- **7 Günlük Hareketli Ortalama Kilo Trendi:** Günlük dalgalanmaları yumuşatan trend çizgisi, haftalık değişim hızı, hedef tarih tahmini ve haftalık kalori–kilo korelasyonu.
- **Kalori Harcama Tahmini:** Egzersiz dışı günlük hareket düzeyiyle BMR üzerine tahmin eklenir; 28 günde en az 21 beslenme günü ve 21 güne yayılan 4 tartım varsa kilo eğilimine göre kalibre edilir. Kaydedilen antrenman ve aktiviteler ayrıca hesaplanır.

### Yerleşik AI / MCP Sunucusu *(Self-Hosted)*
- Next.js içinde yerleşik **Streamable HTTP MCP** uç noktası (`/api/mcp`) ile AI asistanlar (Claude, Cursor, Antigravity vb.) rutin, antrenman geçmişi, egzersiz kütüphanesi, profil, salon/ekipman, kilo ve beslenme kayıtlarını **41 araç** üzerinden okuyup güncelleyebilir. MCP sunucusu yalnızca self-hosted modda çalışır; browser modu etkilenmez.

### Çoklu Profil, Tema & Veri Taşınabilirliği
- Sınırsız yerel profil (her profilin kendi rutinleri, ekipman envanteri, beslenme hedefleri ve açık/koyu teması).
- Tek tıkla tam **JSON Yedek İndir / Geri Yükle** (Tarayıcı Modu ↔ Self-Hosted arası %100 uyumlu).
- Self-hosted modda canlı `VACUUM INTO` ile otomatik günlük SQLite yedekleme (30 gün saklama).

---

## İki Çalışma Modu

| Özellik | Tarayıcı Modu (GitHub Pages) | Self-Hosted (Docker / Node) |
| :--- | :---: | :---: |
| Kurulum gerektirmez | Evet | Sunucu / PC gerekir |
| Veri saklama | Tarayıcı içi IndexedDB | Yerel SQLite (`data/gym.db`) |
| Mobil PWA & Kamera Barkod | Evet (HTTPS hazır) | HTTPS / Reverse Proxy ile |
| Open Food Facts TR Arama | Evet | Evet |
| JSON Yedek İndir / Geri Yükle | Evet | Evet |
| Çoklu cihaz senkronizasyonu | Manuel JSON ile | Evet |
| Yerleşik MCP Sunucusu (`/api/mcp`) | — | Evet |

---

## Hızlı Kurulum

### 1. Self-Hosted (Docker Compose — Önerilen)

```bash
git clone https://github.com/erdem-aksu/PlateLog.git
cd PlateLog
cp .env.example .env
mkdir -p data
docker compose up -d --build
```

Uygulama varsayılan olarak `http://localhost:3000` (veya `.env` içindeki alan adın) üzerinden açılır. Veritabanı ve yedekler `./data` klasöründe kalıcı olarak saklanır.

### 2. Lokal Çalıştırma (Node.js 22.5+ / 24)

Harici veritabanı sunucusu veya native derleme gerekmez — Node.js yerleşik `node:sqlite` modülünü kullanır:

```bash
npm install
npm run dev
```

Üretim derlemesi için:

```bash
npm run build
npm run start
```

### 3. Statik Export (Tarayıcı Modu / GitHub Pages)

Kendi GitHub Pages sitende barındırmak veya statik çıktı üretmek için:

```bash
npm run build:pages
```

Çıktı `out/` klasörüne üretilir. Depodaki `.github/workflows/pages.yml` iş akışı bir sürüm etiketi (`vX.Y.Z`) push edildiğinde otomatik olarak GitHub Pages'e yayınlar.

Tarayıcı modunu bilgisayarında denemek için (derler ve `out/` klasörünü `npx serve` ile http://localhost:4173 adresinde sunar):

```bash
npm run preview:pages
```

---

## Güvenlik & Kimlik Doğrulama

> [!WARNING]
> PlateLog varsayılan olarak **kimlik doğrulaması içermez**. Yedek alma/geri yükleme ve silme dahil tüm `/api/*` uç noktaları açıktır. Uygulamayı yalnızca güvendiğin yerel ağda çalıştır; **internete açacaksan mutlaka kimlik doğrulaması ekle.**

İki seçeneğin var:

1. **Reverse proxy ile Basic Auth (önerilen):** Traefik / Caddy / Nginx gibi bir proxy arkasına koy ve proxy üzerinde Basic Auth (veya SSO) etkinleştir. Proxy kullanıyorsan `docker-compose.yml` içindeki `ports` bölümünü kaldır veya `127.0.0.1:3000:3000` olarak sınırla.
2. **Uygulama içi Basic Auth (isteğe bağlı):** `.env` dosyasına şunları ekle; tanımlıysa tüm sayfalar ve API istekleri kullanıcı adı/parola ister:

   ```env
   PLATELOG_BASIC_AUTH_USER=kullanici
   PLATELOG_BASIC_AUTH_PASSWORD=guclu-bir-parola
   ```

   `/api/mcp`, `PLATELOG_MCP_TOKEN` tanımlıysa kendi Bearer token'ıyla korunur ve Basic Auth'tan muaf tutulur. Basic Auth'u HTTPS arkasında kullan, aksi halde parola düz metin gider.

Diğer korumalar: yüklenen görseller içerik (magic bytes) kontrolünden geçer ve toplam yükleme kotası vardır (`PLATELOG_UPLOADS_MAX_MB`, varsayılan 500). Production'da sunucu hataları istemciye ayrıntı vermeden döner.

---

## MCP Entegrasyonu (AI Asistanlar İçin)

Self-hosted modda çalışan sunucuyu MCP destekli herhangi bir AI istemcisine bağlayabilirsin:

```json
{
  "mcpServers": {
    "platelog": {
      "url": "http://localhost:3000/api/mcp",
      "headers": {
        "Authorization": "Bearer <PLATELOG_MCP_TOKEN>"
      }
    }
  }
}
```

> `PLATELOG_MCP_TOKEN` ortam değişkenini tanımladığında `/api/mcp` uç noktası Bearer token doğrulaması ister (boş bırakılırsa yerel ağda doğrudan erişilebilir).

**Sunulan MCP Araçları (41):**
- **Rutin & Antrenman Geçmişi:** `list_routines`, `get_routine`, `create_routine`, `update_routine`, `update_routine_exercise`, `delete_routine`, `reorder_routines`, `get_recent_workouts`, `audit_progression`
- **Egzersiz Kütüphanesi:** `search_exercises`, `create_exercise`, `update_exercise`, `update_exercise_instructions`, `delete_custom_exercise`
- **Profil & Salon/Ekipman:** `list_profiles`, `create_profile`, `update_profile`, `list_gyms`, `create_gym`, `update_gym`
- **Kilo & Beslenme:** `get_weight_history`, `log_weight`, `delete_body_measurement`, `search_foods`, `search_external_foods`, `import_external_food`, `create_custom_food`, `update_food`, `archive_or_delete_food`, `save_recipe`, `get_daily_nutrition`, `log_food_entry`, `update_food_entry`, `delete_food_entry`, `copy_nutrition_day`, `get_daily_activity_logs`, `log_hydration`, `delete_hydration_entry`, `log_calorie_burn`, `delete_calorie_burn_entry`, `get_nutrition_summary`

Yazma araçları profil seçimini açıkça (`profile_id`) ister; silme/arşivleme ve günlük kopyalama gibi işlemler ek `confirm: true` onayı gerektirir. `update_routine_exercise` yalnızca gönderilen egzersiz/set alanlarını değiştirir ve diğer alanları korur. MCP üzerinden egzersiz medyası için URL atanabilir; yerel dosya yüklemesi uygulama arayüzünden yapılır. AI antrenman geçmişini okuyabilir ancak antrenman kaydı oluşturamaz veya değiştiremez. `search_external_foods` sorguyu Open Food Facts'e gönderir.

### İsteğe bağlı OAuth 2.1

OAuth yalnızca self-hosted MCP sunucusunda etkinleştirilir; statik browser modu/GitHub Pages kullanmaz. `.env` içinde sabit, dışarıdan görünen HTTPS origin'i tanımlayıp yeniden başlat:

```env
PLATELOG_OAUTH_ISSUER=https://platelog.example.com
```

Issuer `Host` başlıklarından türetilmez. OAuth etkinleştirildiğinde `/api/mcp`, geçerli OAuth access token'ı veya ayarlanmışsa `PLATELOG_MCP_TOKEN` ister. İzin tüm MCP araçlarına erişim verir; araç bazlı OAuth kapsamı yoktur.

> **Önemli:** OAuth uçları (`/authorize`, `/register`, `/token`, `/revoke` ve `/.well-known/...`) uygulama içi Basic Auth'tan muaftır. Onay sayfası için uygulama hesabı/oturumu yoktur. İnternete açık kurulumda reverse proxy veya WAF üzerinde `/authorize` GET ve POST isteklerini yalnızca güvendiğin sabit IP adreslerine aç; diğer erişimleri engelle. OAuth akışının istemci kaydı için gereken uçları dışarı açmadan önce proxy/WAF kurallarını doğrula. `/register` dinamik istemci kaydı yapar; uygulama rate limit ve toplam kayıt sınırı uygular. HTTPS kullan.

---

## Teknoloji Yığını

- **Framework:** Next.js 16 (App Router) & React 19
- **Stil & İkonlar:** Tailwind CSS v4 & Lucide Icons
- **Veri Katmanı:** Node.js 24 `node:sqlite` (Self-Hosted) / IndexedDB (Tarayıcı Modu)
- **AI Entegrasyonu:** `@modelcontextprotocol/sdk` (Streamable HTTP) + Zod
- **Offline & Mobil:** PWA Manifest, Service Worker, `WakeLock`, Barkod Tarayıcı

---

## Proje Notu & Lisans

Bu proje kişisel ihtiyaç için geliştirilmiş ve ilgilenenlerin faydalanabilmesi için açık kaynak olarak paylaşılmıştır. **Aktif issue veya PR takibi yapılmamaktadır**; kendi ihtiyaçlarına göre fork'layıp özgürce özelleştirebilirsin.

[MIT Lisansı](LICENSE) altında lisanslanmıştır.
