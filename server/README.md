# The Kur'an — Yapay Zekâ Ara Sunucusu

Uygulamadaki **Rüya Tabiri**, **Hâlime Göre Ayetler**, **Zikir Önerisi** ve
**Ayet Nüzul & Açıklama** özellikleri Claude Opus 5.5 (`claude-opus-5-5`) ile
çalışır. API anahtarı uygulamanın içine gömülmemeli; bu küçük sunucu anahtarı
saklar, girdileri doğrular, IP başına hız sınırı uygular ve isteği Anthropic
API'sine iletir.

Talimatlar (sistem istemleri) ve çıktı şemaları uygulamayla **ortak** olan
[`assets/ai/prompts.json`](../assets/ai/prompts.json) dosyasından okunur. Bu
dosyayı düzenlediğinizde hem sunucu hem de "Kendi anahtarım" modu aynı
talimatları kullanır.

## Çalıştırma

```bash
cd server
npm ci
cp .env.example .env        # ANTHROPIC_API_KEY değerini girin
npm run build
set -a && . ./.env && set +a && npm start
```

Docker ile (depo kök dizininden):

```bash
docker build -f server/Dockerfile -t the-kuran-ai .
docker run -p 8787:8787 -e ANTHROPIC_API_KEY=sk-ant-... -e ALLOWED_ORIGINS=https://alanadiniz the-kuran-ai
```

Uygulamada **Ayarlar › Yapay Zekâ › Sunucu** seçilip adres girilir
(ör. `https://ai.alanadiniz.com`). Derleme sırasında varsayılan adres de
verilebilir:

```bash
flutter build apk --dart-define=AI_SERVER_URL=https://ai.alanadiniz.com
```

## Uç noktalar

| Yöntem | Yol | Gövde | Yanıt |
|---|---|---|---|
| GET | `/health` | — | `{"ok":true,"model":"claude-opus-5-5"}` |
| POST | `/api/ruya` | `{"ruya": "...", "baglam": "..."}` | SSE akışı |
| POST | `/api/ayet` | `{"sure": 2, "ayet": 255, "sure_adi": "Bakara", "arapca": "...", "meal": "..."}` | SSE akışı |
| POST | `/api/hal` | `{"metin": "..."}` | `{"result": {...}}` |
| POST | `/api/zikir` | `{"niyet": "..."}` | `{"result": {...}}` |

SSE olayları: `data: {"text":"..."}` (metin parçası), `data: {"error":"..."}`
(Türkçe hata), `data: [DONE]` (bitiş). JSON uç noktalarında hata durumunda
`{"error":"..."}` döner.

## Güvenlik ve maliyet

- Anahtar yalnızca sunucuda, ortam değişkeninde tutulur.
- Her uç nokta için alan uzunlukları sınırlıdır (ör. rüya en fazla 4000 karakter).
- İstek gövdesi 32 KB ile sınırlıdır.
- IP başına dakikada `RATE_LIMIT_PER_MINUTE` (varsayılan 12) istek kabul edilir.
  Ters vekil arkasında `TRUST_PROXY=1` yapın.
- Web sürümü için `ALLOWED_ORIGINS` ile yalnızca kendi alan adınıza izin verin.
- İstemci bağlantıyı kapatırsa Claude isteği de iptal edilir.
- Güvenlik sınıflandırıcısı bir isteği reddederse, Anthropic'in sunucu tarafı
  yedek modeli (`fallbacks: "default"`) aynı çağrı içinde devreye girer.

## Test

```bash
npm test
```

Testler gerçek API'yi çağırmaz; sahte bir ağ geçidiyle doğrulama, SSE biçimi,
CORS, hız sınırı ve hata yollarını sınar.
