export type ReadingMode = 'webtoon' | 'single' | 'double';
export type ReadingDirection = 'rtl' | 'ltr';
export type ThemeMode = 'dark' | 'light' | 'sepia' | 'midnight';
export type DisguiseTheme = 'wikipedia' | 'vscode';
export type ShelfCategory = 'all' | 'reading' | 'want' | 'completed' | 'favorite';
export type SortField = 'lastRead' | 'updatedAt' | 'rating' | 'title';

export interface ChapterSummary {
  id: string;
  number: number;
  title: string;
  updatedAt: string;
  pageCount: number;
}

export interface ComicSummary {
  id: string;
  sourceId: string;
  title: string;
  author: string;
  coverUrl: string;
  tags: string[];
  status: 'ongoing' | 'completed';
  isNsfw?: boolean;
  defaultMode?: ReadingMode;
  defaultDirection?: ReadingDirection;
  updatedAt: string;
  description: string;
  ratingAvg?: number;
  ratingCount?: number;
}

export interface ComicDetail extends ComicSummary {
  chapters: ChapterSummary[];
}

export interface PageAsset {
  index: number;
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

export interface ReadingProgress {
  comicId: string;
  sourceId: string;
  chapterId: string;
  chapterTitle: string;
  pageIndex: number;
  totalPages: number;
  scrollPercent: number;
  updatedAt: number;
}

export interface LibraryEntry {
  comic: ComicSummary;
  category: Exclude<ShelfCategory, 'all'>;
  customTags: string[];
  addedAt: number;
}

export interface ReaderSettings {
  theme: ThemeMode;
  readingMode: ReadingMode;
  direction: ReadingDirection;
  pageAnimation3D: boolean;
  fitMode: 'width' | 'height' | 'original';
  webtoonGap: number;
  webtoonWidthPercent: number;
  brightness: number; // 50 - 130
  contrast: number; // 70 - 130
  warmth: number; // 0 - 80 (護眼暖黃濾鏡)
  autoScrollSpeed: number; // 0 (off) or 1 - 10
  autoFlipSeconds: number; // 0 (off) or 3 - 30
  danmakuEnabled: boolean;
  danmakuOpacity: number; // 0.2 - 1
  danmakuSpeed: number; // 6 - 16 seconds
  disguiseTheme: DisguiseTheme;
  antiAddictionMinutes: number; // 0 (off), 1 (test), 15, 30, 45, 60
  cacheLimitMB: number;
  eyeTrackingPoCEnabled: boolean; // 嚴禁預設常駐
  translateTargetLang: 'zh-TW' | 'en' | 'ja';
}

export interface CommentItem {
  id: string;
  comicId: string;
  chapterId: string;
  author: string;
  content: string;
  createdAt: number;
  likes: number;
  lang?: 'zh-TW' | 'en' | 'ja';
  replies?: Array<{
    id: string;
    author: string;
    content: string;
    createdAt: number;
  }>;
}

export interface DanmakuItem {
  id: string;
  chapterId: string;
  pageIndex: number;
  text: string;
  color: string;
  createdAt: number;
  author: string;
}

export interface RatingRecord {
  comicId: string;
  chapterId?: string;
  score: number; // 1 - 5
  updatedAt: number;
}

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  token: string;
  lastSyncAt?: number;
}
