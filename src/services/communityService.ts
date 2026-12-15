import type { CommentItem, DanmakuItem, RatingRecord } from '../types/comic';

const KEYS = {
  COMMENTS: 'mekuri_comments_v1',
  DANMAKU: 'mekuri_danmaku_v1',
  RATINGS: 'mekuri_ratings_v1',
};

const SEED_COMMENTS: CommentItem[] = [
  {
    id: 'cmt-1',
    comicId: 'demo-cyber-alley',
    chapterId: 'ch-1',
    author: 'Mekuri 愛好者',
    content: '雙頁跨頁配 RTL 閱讀方向超順！深夜模式加上暖黃濾鏡完全不刺眼。',
    createdAt: Date.now() - 3600_000 * 5,
    likes: 18,
    lang: 'zh-TW',
    replies: [
      {
        id: 'rep-1',
        author: '社團前端組',
        content: '還可以試試按 Esc 觸發媽媽來了模式喔 XD',
        createdAt: Date.now() - 3600_000 * 2,
      },
    ],
  },
  {
    id: 'cmt-2',
    comicId: 'demo-cyber-alley',
    chapterId: 'ch-1',
    author: 'SakuraReader',
    content: 'This layout feels super clean just like desktop manga readers!',
    createdAt: Date.now() - 3600_000 * 8,
    likes: 9,
    lang: 'en',
  },
  {
    id: 'cmt-3',
    comicId: 'demo-tower-scroll',
    chapterId: 'ch-1',
    author: '條漫狂熱粉',
    content: '開啟自動捲動配彈幕吐槽很有動畫彈幕網站的感覺～',
    createdAt: Date.now() - 3600_000 * 3,
    likes: 12,
    lang: 'zh-TW',
  },
];

const SEED_DANMAKU: DanmakuItem[] = [
  {
    id: 'dm-1',
    chapterId: 'ch-1',
    pageIndex: 0,
    text: '前方高能預警！！',
    color: '#fbbf24',
    createdAt: Date.now() - 60000,
    author: '路人甲',
  },
  {
    id: 'dm-2',
    chapterId: 'ch-1',
    pageIndex: 0,
    text: '這個分鏡轉場好帥啊',
    color: '#ffffff',
    createdAt: Date.now() - 40000,
    author: '夜貓子',
  },
  {
    id: 'dm-3',
    chapterId: 'ch-1',
    pageIndex: 1,
    text: '護眼模式開起來舒服多了',
    color: '#38bdf8',
    createdAt: Date.now() - 25000,
    author: '社團小夥伴',
  },
];

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore
  }
}

export const communityService = {
  getComments(comicId: string, chapterId?: string): CommentItem[] {
    const all = readStore<CommentItem[]>(KEYS.COMMENTS, SEED_COMMENTS);
    return all
      .filter((c) => c.comicId === comicId && (!chapterId || c.chapterId === chapterId))
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  addComment(comicId: string, chapterId: string, author: string, content: string): CommentItem {
    const all = readStore<CommentItem[]>(KEYS.COMMENTS, SEED_COMMENTS);
    const item: CommentItem = {
      id: `cmt-${Date.now()}`,
      comicId,
      chapterId,
      author: author.trim() || '匿名讀者',
      content: content.trim(),
      createdAt: Date.now(),
      likes: 0,
      lang: /[\u4e00-\u9fff]/.test(content) ? 'zh-TW' : 'en',
      replies: [],
    };
    all.unshift(item);
    writeStore(KEYS.COMMENTS, all);
    return item;
  },

  likeComment(commentId: string): CommentItem[] {
    const all = readStore<CommentItem[]>(KEYS.COMMENTS, SEED_COMMENTS);
    const updated = all.map((c) => (c.id === commentId ? { ...c, likes: c.likes + 1 } : c));
    writeStore(KEYS.COMMENTS, updated);
    return updated;
  },

  /**
   * 評論多語系翻譯（預留 DeepL / Google Translate API Key 呼叫點，並提供離線 Demo 翻譯）
   */
  async translateComment(
    text: string,
    targetLang: 'zh-TW' | 'en' | 'ja'
  ): Promise<{ translated: string; provider: string }> {
    const presets: Record<string, Record<'zh-TW' | 'en' | 'ja', string>> = {
      'This layout feels super clean just like desktop manga readers!': {
        'zh-TW': '這個版面非常乾淨俐落，跟桌面版漫畫閱讀器一樣好用！',
        en: 'This layout feels super clean just like desktop manga readers!',
        ja: 'このレイアウトはデスクトップ版漫画リーダーのようにとても見やすいです！',
      },
    };

    if (presets[text]?.[targetLang]) {
      return { translated: presets[text][targetLang], provider: '翻譯引擎 (Demo / DeepL 預留)' };
    }

    const prefix =
      targetLang === 'zh-TW' ? '[繁中翻譯] ' : targetLang === 'ja' ? '[日本語訳] ' : '[EN] ';
    return {
      translated: `${prefix}${text}`,
      provider: '翻譯介面預留 (待填入 DeepL / Google Translate Key)',
    };
  },

  getDanmaku(chapterId: string): DanmakuItem[] {
    const all = readStore<DanmakuItem[]>(KEYS.DANMAKU, SEED_DANMAKU);
    return all.filter((d) => d.chapterId === chapterId);
  },

  addDanmaku(
    chapterId: string,
    pageIndex: number,
    text: string,
    author = '我',
    color = '#ffffff'
  ): DanmakuItem {
    const all = readStore<DanmakuItem[]>(KEYS.DANMAKU, SEED_DANMAKU);
    const item: DanmakuItem = {
      id: `dm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      chapterId,
      pageIndex,
      text: text.trim(),
      color,
      createdAt: Date.now(),
      author,
    };
    all.push(item);
    writeStore(KEYS.DANMAKU, all);
    return item;
  },

  getUserRatings(): Record<string, number> {
    const records = readStore<Record<string, RatingRecord>>(KEYS.RATINGS, {});
    const map: Record<string, number> = {};
    for (const [k, v] of Object.entries(records)) {
      map[k] = v.score;
    }
    return map;
  },

  setRating(comicId: string, score: number, chapterId?: string): number {
    const records = readStore<Record<string, RatingRecord>>(KEYS.RATINGS, {});
    const key = chapterId ? `${comicId}::${chapterId}` : comicId;
    records[key] = {
      comicId,
      chapterId,
      score: Math.max(1, Math.min(5, score)),
      updatedAt: Date.now(),
    };
    writeStore(KEYS.RATINGS, records);
    return records[key].score;
  },

  getRating(comicId: string, chapterId?: string): number | undefined {
    const records = readStore<Record<string, RatingRecord>>(KEYS.RATINGS, {});
    const key = chapterId ? `${comicId}::${chapterId}` : comicId;
    return records[key]?.score;
  },
};
