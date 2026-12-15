# MekuriFlow — 模組化 Web / PWA 漫畫閱讀器

參考 [Mekuri](https://github.com/hidekingerz/mekuri) 極簡無干擾設計與團隊規劃書打造的純前端漫畫閱讀器。主程式與資料爬蟲完全解耦，內建示範漫畫庫與本機 `.cbz` / `.zip` / 資料夾匯入功能。

## 啟動方式

```bash
npm install
npm run dev
```

建置與測試：

```bash
npm test
npm run build
```

## 如何對接你們自己的網頁爬蟲？

只需實作 `src/types/plugin.ts` 中的 `ComicSourcePlugin` 介面，並在 `src/App.tsx` 透過 `pluginManager.register(...)` 註冊，或直接在網頁介面的「**外掛與設定 → 爬蟲外掛與優先級**」貼上腳本即可熱插拔使用！

```typescript
import type { ComicSourcePlugin } from './src/types/plugin';

export class MyWebCrawler implements ComicSourcePlugin {
  readonly id = 'my-crawler';
  readonly name = '自製漫畫爬蟲';
  readonly version = '1.0.0';
  readonly kind = 'external-script';
  enabled = true;
  priority = 95;

  async getPopular(page = 1) { /* 回傳 ComicSummary[] */ return []; }
  async search(query: string, page = 1) { /* 回傳 ComicSummary[] */ return []; }
  async getComicDetail(comicId: string) { /* 回傳 ComicDetail */ throw new Error('TODO'); }
  async getChapterPages(comicId: string, chapterId: string) { /* 回傳 PageAsset[] */ return []; }
}
```

## 快捷鍵一覽

- `Esc`：一秒切換「媽媽來了模式」（假 Wikipedia / 假 VS Code）
- `/`：聚焦書庫搜尋欄
- `←` / `→` / `A` / `D` / `空白鍵`：翻頁（自動配合 RTL 日漫右翻左 / LTR 左翻右）
- `M`：切換閱讀模式（條漫縱向 / 單頁 / 雙頁跨頁）
- `H`：隱藏／顯示閱讀器工具列
- `F`：全螢幕切換
