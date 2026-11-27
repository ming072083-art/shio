# SHIO ARCHIVE

潮汐首頁 → 米白極簡角色入口 → 角色世界（角色 / 故事 / 圖庫 / 音樂）。純靜態網站，不需要建置步驟。

## 專案結構

```
public/               ← 網站本體（只有這個資料夾會被部署）
  index.html
  style.css
  script.js
  data/content.js     ← 所有角色文字、章節、圖庫、世界觀都在這裡
  assets/             ← 圖片與音訊
tools/                ← 編輯工具（不會被部署）
  SHIO_ARCHIVE_文字編輯頁.html
  SHIO_ARCHIVE_獨立角色文字.json
  sync_content.py     ← 編輯頁 JSON 與網站內容互轉
docs/                 ← 圖片替換清單、舊版開發紀錄
netlify.toml
```

## 預覽

雙擊 `public/index.html` 即可（內容以 `<script>` 載入，不需要伺服器）。
推薦用 VS Code + Live Server。

## 修改內容

打開 `public/data/content.js`，每位角色一個區塊，依序是：

| 欄位 | 用途 |
| --- | --- |
| `profile` | 角色簡介、生日、性格、設計（空字串的項目不會顯示）、設定圖路徑 |
| `story.chapters` | 章節編號、標題、示意圖、**`url`（章節連結，留空則點擊時顯示「尚未設定」）** |
| `gallery.items` | 4 張作品的標題、說明、圖片路徑 |
| `music` | 唱片標籤、曲名、副標 |

角色卡上的名稱（主世界 / ORIGINAL 等）仍在 `index.html` 的 `.character-card` 的 `data-name`、`data-english`。

### 與文字編輯頁同步

```bash
# 在編輯頁填好文字後「匯出 JSON」，再寫入網站：
python3 tools/sync_content.py json2js 匯出的檔案.json

# 反向：把目前網站內容輸出成可匯入編輯頁的 JSON：
python3 tools/sync_content.py js2json 輸出.json
```

`json2js` 只覆蓋文字；圖片路徑與章節網址會保留。

## 網址（可分享、可使用瀏覽器上一頁）

- `#/` 角色入口
- `#/c/2` 第 2 位角色
- `#/c/2/story` 第 2 位角色的故事頁（`profile` `story` `gallery` `music`）

## 換圖

見 `docs/圖片替換清單.md`。同檔名覆蓋即可；部署後圖片快取 1 小時，強制更新用 `Ctrl + F5`。

## 加入音樂

把檔案命名為 `theme.mp3` 放到 `public/assets/audio/`。

## 上線前檢查清單

- [ ] `index.html` 內把兩處 `YOUR-DOMAIN` 換成實際網址（社群分享預覽需要）
- [ ] `public/data/content.js` 補上各章節的 `url`
- [ ] 替換 `index.html` 內 X / Pixiv / Instagram 的連結（目前是各站首頁）
- [ ] 放入 `assets/audio/theme.mp3`
- [ ] 替換所有佔位圖片

## 部署（Netlify）

把整個專案資料夾拖到 Netlify，或連結 Git 倉庫。`netlify.toml` 已設定只發佈 `public/`、安全標頭與快取規則。
