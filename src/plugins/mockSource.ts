import type { ComicDetail, ComicSummary, PageAsset } from '../types/comic';
import type { ComicSourcePlugin } from '../types/plugin';

/**
 * 產生離線可用的精緻 SVG 漫畫分鏡頁面，讓開發與展示時完全不依賴外部圖床或爬蟲。
 */
function renderMangaPageDataUrl(options: {
  title: string;
  chapterTitle: string;
  pageNumber: number;
  totalPages: number;
  accent: string;
  bgTone: string;
  style: 'manga' | 'webtoon' | 'scifi';
  dialogue: string;
  sfx: string;
}): string {
  const { title, chapterTitle, pageNumber, totalPages, accent, bgTone, style, dialogue, sfx } =
    options;
  const width = style === 'webtoon' ? 760 : 840;
  const height = style === 'webtoon' ? 1260 : 1188;

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const panelGrid =
    style === 'webtoon'
      ? `
      <rect x="44" y="96" width="672" height="330" rx="16" fill="#ffffff" stroke="#18181b" stroke-width="5"/>
      <circle cx="220" cy="255" r="78" fill="${accent}" opacity="0.22"/>
      <path d="M120 385 Q220 265 320 385" fill="#18181b" opacity="0.85"/>
      <circle cx="220" cy="230" r="46" fill="#fef3c7" stroke="#18181b" stroke-width="4"/>
      <rect x="370" y="145" width="300" height="110" rx="48" fill="#ffffff" stroke="#18181b" stroke-width="3.5"/>
      <text x="520" y="195" text-anchor="middle" font-size="23" font-weight="700" fill="#18181b">${esc(dialogue)}</text>
      <text x="520" y="232" text-anchor="middle" font-size="16" fill="#52525b">第 ${pageNumber} 頁・條漫分鏡</text>

      <rect x="44" y="458" width="672" height="350" rx="16" fill="#18181b" stroke="#18181b" stroke-width="5"/>
      <line x1="64" y1="510" x2="690" y2="560" stroke="${accent}" stroke-width="3" opacity="0.6"/>
      <line x1="64" y1="740" x2="690" y2="690" stroke="${accent}" stroke-width="3" opacity="0.45"/>
      <text x="380" y="640" text-anchor="middle" font-size="68" font-weight="900" fill="${accent}" letter-spacing="8">${esc(sfx)}</text>

      <rect x="44" y="840" width="672" height="360" rx="16" fill="#ffffff" stroke="#18181b" stroke-width="5"/>
      <rect x="76" y="875" width="608" height="290" rx="10" fill="${bgTone}" opacity="0.6"/>
      <text x="380" y="1010" text-anchor="middle" font-size="26" font-weight="700" fill="#18181b">${esc(title)}</text>
      <text x="380" y="1055" text-anchor="middle" font-size="18" fill="#52525b">${esc(chapterTitle)} — P.${pageNumber}/${totalPages}</text>
    `
      : `
      <rect x="42" y="84" width="460" height="470" rx="8" fill="#ffffff" stroke="#18181b" stroke-width="5"/>
      <rect x="522" y="84" width="276" height="470" rx="8" fill="${bgTone}" stroke="#18181b" stroke-width="5"/>
      <circle cx="270" cy="310" r="118" fill="${accent}" opacity="0.18"/>
      <circle cx="270" cy="275" r="58" fill="#fffbeb" stroke="#18181b" stroke-width="4.5"/>
      <path d="M175 450 Q270 340 365 450" fill="#18181b"/>
      <ellipse cx="660" cy="220" rx="105" ry="72" fill="#ffffff" stroke="#18181b" stroke-width="4"/>
      <text x="660" y="215" text-anchor="middle" font-size="21" font-weight="700" fill="#18181b">${esc(dialogue)}</text>
      <text x="660" y="246" text-anchor="middle" font-size="14" fill="#52525b">P.${pageNumber} / ${totalPages}</text>

      <rect x="42" y="576" width="756" height="270" rx="8" fill="#18181b" stroke="#18181b" stroke-width="5"/>
      <text x="420" y="728" text-anchor="middle" font-size="74" font-weight="900" fill="${accent}" letter-spacing="10">${esc(sfx)}</text>

      <rect x="42" y="868" width="368" height="260" rx="8" fill="#ffffff" stroke="#18181b" stroke-width="5"/>
      <rect x="430" y="868" width="368" height="260" rx="8" fill="${bgTone}" stroke="#18181b" stroke-width="5"/>
      <text x="226" y="990" text-anchor="middle" font-size="22" font-weight="700" fill="#18181b">${esc(title)}</text>
      <text x="226" y="1028" text-anchor="middle" font-size="16" fill="#52525b">${esc(chapterTitle)}</text>
      <text x="614" y="1008" text-anchor="middle" font-size="28" font-weight="800" fill="#18181b">#${String(pageNumber).padStart(2, '0')}</text>
    `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="#f4f4f0"/>
    <text x="44" y="52" font-size="20" font-weight="700" fill="#3f3f46">${esc(title)} ・ ${esc(chapterTitle)}</text>
    <text x="${width - 44}" y="52" text-anchor="end" font-size="18" font-weight="600" fill="#71717a">${pageNumber} / ${totalPages}</text>
    ${panelGrid}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function renderCoverDataUrl(title: string, subtitle: string, accent: string, bg: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="680" viewBox="0 0 480 680">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#09090b"/>
      </linearGradient>
    </defs>
    <rect width="480" height="680" fill="url(#g)"/>
    <circle cx="340" cy="180" r="160" fill="${accent}" opacity="0.22"/>
    <circle cx="140" cy="480" r="190" fill="${accent}" opacity="0.12"/>
    <rect x="34" y="34" width="412" height="612" rx="18" fill="none" stroke="${accent}" stroke-width="3" opacity="0.65"/>
    <text x="58" y="110" font-size="20" font-weight="700" fill="${accent}" letter-spacing="4">MEKURIFLOW DEMO</text>
    <text x="58" y="420" font-size="40" font-weight="900" fill="#ffffff">${esc(title)}</text>
    <text x="58" y="470" font-size="20" fill="#d4d4d8">${esc(subtitle)}</text>
    <rect x="58" y="540" width="140" height="42" rx="21" fill="${accent}"/>
    <text x="128" y="567" text-anchor="middle" font-size="16" font-weight="800" fill="#111114">點擊閱讀</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEMO_COMICS: ComicDetail[] = [
  {
    id: 'demo-cyber-alley',
    sourceId: 'builtin-mock',
    title: '霓虹巷弄的書店主',
    author: '星野 ミナト',
    coverUrl: renderCoverDataUrl('霓虹巷弄的書店主', '日系頁漫・RTL 右翻左', '#f59e0b', '#272017'),
    tags: ['日常', '賽博龐克', '治癒', '雙頁跨頁'],
    status: 'ongoing',
    defaultMode: 'double',
    defaultDirection: 'rtl',
    updatedAt: '2026-12-14',
    description:
      '在雨夜不斷的近未來舊城區裡，一間只賣紙本漫畫的地下書店。支援日漫標準 RTL 右翻左與雙頁跨頁模式，適合測試 3D 翻頁動畫與護眼暖黃濾鏡。',
    ratingAvg: 4.8,
    ratingCount: 128,
    chapters: [
      { id: 'ch-1', number: 1, title: '第 1 話：雨夜與舊書香', updatedAt: '2026-12-01', pageCount: 8 },
      { id: 'ch-2', number: 2, title: '第 2 話：電子紙與墨水味', updatedAt: '2026-12-08', pageCount: 8 },
      { id: 'ch-3', number: 3, title: '第 3 話：停電時的燭光閱讀會', updatedAt: '2026-12-14', pageCount: 10 },
    ],
  },
  {
    id: 'demo-tower-scroll',
    sourceId: 'builtin-mock',
    title: '蒼穹之塔登頂紀錄',
    author: '林澈 / 社團原創組',
    coverUrl: renderCoverDataUrl('蒼穹之塔登頂紀錄', '縱向條漫・Webtoon', '#38bdf8', '#0f1c2e'),
    tags: ['奇幻', '熱血', '條漫', '自動捲動'],
    status: 'ongoing',
    defaultMode: 'webtoon',
    defaultDirection: 'ltr',
    updatedAt: '2026-12-15',
    description:
      '專為縱向條漫閱讀引擎設計的測試作品！建議開啟「條漫模式」搭配「平滑自動捲動」與頂部彈幕軌，體驗無縫閱讀管線。',
    ratingAvg: 4.6,
    ratingCount: 94,
    chapters: [
      { id: 'ch-1', number: 1, title: 'EP.01 第一層試煉', updatedAt: '2026-12-05', pageCount: 9 },
      { id: 'ch-2', number: 2, title: 'EP.02 雲海中的補給站', updatedAt: '2026-12-15', pageCount: 9 },
    ],
  },
  {
    id: 'demo-cat-cafe',
    sourceId: 'builtin-mock',
    title: '貓咪咖啡廳的深夜加班',
    author: '橘子三花',
    coverUrl: renderCoverDataUrl('貓咪咖啡廳的深夜加班', '單頁模式・LTR', '#fb7185', '#2a151d'),
    tags: ['搞笑', '貓咪', '社畜日常'],
    status: 'completed',
    defaultMode: 'single',
    defaultDirection: 'ltr',
    updatedAt: '2026-11-28',
    description:
      '當工程師半夜趕工遇到伺服器斷線時，店裡的橘貓竟然自己跳上鍵盤修好了 bug。輕鬆短篇，適合測試單頁閱讀與彈幕吐槽。',
    ratingAvg: 4.9,
    ratingCount: 215,
    chapters: [
      { id: 'ch-1', number: 1, title: '第 1 話：半夜三點的 502', updatedAt: '2026-11-20', pageCount: 6 },
      { id: 'ch-2', number: 2, title: '最終話：肉球部署上線', updatedAt: '2026-11-28', pageCount: 6 },
    ],
  },
  {
    id: 'demo-midnight-vault',
    sourceId: 'builtin-mock',
    title: '午夜禁書庫（18+ 驗證範例）',
    author: 'Kuro',
    coverUrl: renderCoverDataUrl('午夜禁書庫', '18+ 分級防護驗證作品', '#c084fc', '#1f122b'),
    tags: ['懸疑', '18+測試', '分級鎖定'],
    status: 'ongoing',
    isNsfw: true,
    defaultMode: 'single',
    defaultDirection: 'rtl',
    updatedAt: '2026-12-10',
    description:
      '此條目用於驗證「18+ 防護模式」成年年齡確認彈窗與 LocalStorage 同意狀態記憶，以及按下 Esc 鍵一秒切換「媽媽來了模式」偽裝頁面。',
    ratingAvg: 4.3,
    ratingCount: 41,
    chapters: [
      { id: 'ch-1', number: 1, title: '序章：封印的書架', updatedAt: '2026-12-10', pageCount: 6 },
    ],
  },
];

const DIALOGUES = [
  '這頁的分鏡節奏太神了吧！',
  '先按 Esc 測試看看媽媽模式...',
  '記得預載管線會先快取後面 3~5 頁喔',
  '深夜看漫記得打開復古護眼濾鏡！',
  '這個雙頁跨頁效果很像 Mekuri！',
  '等我們寫好爬蟲外掛就能直接接這套介面！',
];

const SFXS = ['BOOM!!', '沙沙—', '叮咚！', '轟隆——', '唰！！', '喵嗚～'];

export class MockMangaSource implements ComicSourcePlugin {
  readonly id = 'builtin-mock';
  readonly name = '內建示範漫畫庫 (Demo)';
  readonly version = '1.0.0';
  readonly kind = 'builtin' as const;
  readonly description = '純前端離線示範資料源，內含條漫、日漫 RTL 雙頁與 18+ 分級測試作品。';
  readonly supportsNsfw = true;
  enabled = true;
  priority = 90;

  async getPopular(): Promise<ComicSummary[]> {
    return DEMO_COMICS.map(({ chapters: _chapters, ...summary }) => summary);
  }

  async search(query: string): Promise<ComicSummary[]> {
    const q = query.trim().toLowerCase();
    if (!q) return this.getPopular();
    return DEMO_COMICS.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.author.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
    ).map(({ chapters: _chapters, ...summary }) => summary);
  }

  async getComicDetail(comicId: string): Promise<ComicDetail> {
    const found = DEMO_COMICS.find((c) => c.id === comicId);
    if (!found) throw new Error(`找不到作品：${comicId}`);
    return found;
  }

  async getChapterPages(comicId: string, chapterId: string): Promise<PageAsset[]> {
    const comic = await this.getComicDetail(comicId);
    const ch = comic.chapters.find((c) => c.id === chapterId) ?? comic.chapters[0];
    const isWebtoon = comic.defaultMode === 'webtoon';
    const accent = comic.id.includes('tower')
      ? '#38bdf8'
      : comic.id.includes('cat')
        ? '#fb7185'
        : comic.id.includes('midnight')
          ? '#c084fc'
          : '#f59e0b';
    const bgTone = comic.id.includes('tower')
      ? '#e0f2fe'
      : comic.id.includes('cat')
        ? '#ffe4e6'
        : comic.id.includes('midnight')
          ? '#f3e8ff'
          : '#fef3c7';

    return Array.from({ length: ch.pageCount }, (_, i) => ({
      index: i,
      url: renderMangaPageDataUrl({
        title: comic.title,
        chapterTitle: ch.title,
        pageNumber: i + 1,
        totalPages: ch.pageCount,
        accent,
        bgTone,
        style: isWebtoon ? 'webtoon' : 'manga',
        dialogue: DIALOGUES[(i + ch.number) % DIALOGUES.length],
        sfx: SFXS[(i + ch.number) % SFXS.length],
      }),
      width: isWebtoon ? 760 : 840,
      height: isWebtoon ? 1260 : 1188,
      alt: `${comic.title} ${ch.title} 第 ${i + 1} 頁`,
    }));
  }

  async healthCheck() {
    return { ok: true, latencyMs: 4, message: '內建本機示範源運作正常' };
  }
}
