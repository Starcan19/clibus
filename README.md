# CLI BUS

Electron tabanlı çoklu terminal yöneticisi - Node, npm, pnpm, Vite, Vue CLI, NestJS, Angular, Expo, Git ve AI model CLI'larını tek pencerede çalıştırır. `node-pty` ile pseudo-terminal desteği sunar.

[![Electron](https://img.shields.io/badge/Electron-28+-blue.svg)](https://www.electronjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## İçindekiler

- [Özellikler](#özellikler)
- [Gereksinimler](#gereksinimler)
- [Kurulum](#kurulum)
- [Kullanım](#kullanım)
- [Kimi CLI Entegrasyonu](#kimi-cli-entegrasyonu)
- [Klavye Kısayolları](#klavye-kısayolları)
- [Derleme](#derleme)
- [Sorun Giderme](#sorun-giderme)
- [Proje Yapısı](#proje-yapısı)
- [Katkıda Bulunma](#katkıda-bulunma)
- [Lisans](#lisans)

## Özellikler

| Özellik | Açıklama |
|---------|----------|
| **Tek Pencere Terminal** | Kopyalama/yapıştırma bağlam menüsü ve çerçevesiz pencere tasarımı |
| **Otomatik Yükseltme** | Windows'ta Administrator olmadan çalıştırılırsa otomatik yükseltme |
| **Klasör Seçimi** | Sürükle-bırak veya bağlam menüsü ile başlangıç klasörü seçimi |
| **Komut Paleti** | Yaygın CLI araçları için önceden tanımlanmış komut listesi |
| **Sağ Tık Kısayolları** | Sık kullanılan komutlar için hızlı erişim |
| **Çoklu AI Desteği** | Claude, Gemini, ChatGPT placeholder'ları hazır |
| **Fallback Desteği** | `node-pty` yoksa graceful fallback |

## Gereksinimler

- **Node.js** 18+ (Electron 28)
- **npm** (Node.js ile birlikte gelir)
- **pnpm** (opsiyonel)
- **Windows** test edildi; Linux/macOS çalışmalı (auto-elevate sadece Windows'ta)

## Kurulum

```powershell
# Bağımlılıkları yükle
npm install

# Geliştirme modunda çalıştır
npm start

# veya --dev flag ile
npm run dev
```

## Kullanım

1. Uygulamayı başlatın
2. Terminal penceresi otomatik açılır
3. Başlangıç klasörünü seçin:
   - Klasörü doğrudan pencereye sürükleyin
   - Sağ tık > "Burada terminal aç" seçeneğini kullanın
4. Komut paletini açmak için `Ctrl+Shift+P` kullanın

## Kimi CLI Entegrasyonu

Kimi Code CLI kurulumu ve kullanımı:

### Kurulum

```powershell
# uv ile kurulum (Python 3.13)
uv tool install --python 3.13 kimi-cli

# Güncelleme
uv tool upgrade kimi-cli --no-cache
```

### PATH Ayarları

`uv` araçlarının PATH'e eklendiğinden emin olun:

```powershell
# PATH'e ekle
uv tool update-shell

# Elle eklemek için
$env:PATH = "$HOME\.local\bin;" + $env:PATH
```

### Doğrulama

```powershell
kimi --version
```

### Temel Komutlar

| Komut | Açıklama |
|-------|----------|
| `kimi login` | Oturum aç |
| `kimi logout` | Oturumu kapat |
| `kimi term` | Toad terminal UI'ı aç |
| `kimi web --open --port 8080` | Web arayüzünü aç |

### Etkileşimsiz Kullanım

```powershell
kimi --prompt "sorunuz" --print --output-format text
```

**Kullanışlı Seçenekler:**
- `--model` - Model seçimi
- `--work-dir` - Çalışma klasörü
- `--add-dir` - Klasör ekleme
- `--continue` / `-C` - Oturuma devam et
- `--session` / `-S` - Oturum yönetimi
- `--yolo` - Otomatik onay
- `--thinking` - Düşünme sürecini göster

## Klavye Kısayolları

| Kısayol | Eylem |
|---------|-------|
| `Ctrl+Shift+P` | Komut paletini aç |
| `Ctrl+C` | İptal/Kopyala |
| `Ctrl+V` | Yapıştır |
| `Ctrl+T` | Yeni sekme |
| `Ctrl+W` | Sekmeyi kapat |
| `Ctrl+L` | Temizle |

## Derleme

```powershell
# Exe dosyası oluştur
npx electron-builder

# veya package.json'daki script'i kullan
npm run build
```

## Sorun Gidermaid

### Garip Karakterler Görünüyorsa

Terminalde `5;41;47M...` gibi karakterler görünüyorsa, mouse reporting etkin kalmış demektir:

```powershell
echo "`e[?1000l`e[?1002l`e[?1003l`e[??1006l"
```

veya yeni bir sekme açın.

### Kimi Bulunamıyorsa

PATH'in doğru ayarlandığını kontrol edin:

```powershell
# PATH'i kontrol et
$env:PATH -split ";"

# .local\bin var mı kontrol et
echo $HOME\.local\bin
```

Gerekirse tekrar çalıştırın:
```powershell
uv tool update-shell
```

### node-pty Hatası

`node-pty` yüklenemezse, uygulama fallback modunda çalışır:

```powershell
# Native modülleri yeniden oluştur
npm rebuild node-pty
```

## Proje Yapısı

```
CLI-BUS/
├── main.js          # Electron ana süreç
├── preload.js       # Ön yükleme betiği (güvenli köprü)
├── renderer.js      # Renderer süreç mantığı
├── index.html       # UI şablonu
├── start.bat        # Başlatma betiği
├── package.json     # Bağımlılıklar ve scriptler
└── README.md        # Bu dosya
```

### package.json Scriptleri

| Script | Açıklama |
|--------|----------|
| `npm start` | Uygulamayı başlat |
| `npm run dev` | Geliştirme modunda çalıştır |
| `npm run build` | Exe dosyası oluştur |

## Katkıda Bulunma

1. Fork edin
2. Feature branch oluşturun (`git checkout -b feature/yeni-ozellik`)
3. Değişikliklerinizi commit edin (`git commit -am 'Yeni özellik eklendi'`)
4. Branch'i push edin (`git push origin feature/yeni-ozellik`)
5. Pull Request oluşturun

## Lisans

MIT License - Detaylar için [LICENSE](LICENSE) dosyasına bakın.
