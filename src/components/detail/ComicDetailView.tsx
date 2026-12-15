import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  BookOpen,
  Heart,
  Languages,
  MessageSquare,
  Send,
  Share2,
  ShieldAlert,
  Star,
  Tag,
  ThumbsUp,
} from 'lucide-react';
import type {
  ChapterSummary,
  ComicDetail,
  CommentItem,
  LibraryEntry,
  ReadingProgress,
  ShelfCategory,
} from '../../types/comic';
import { communityService } from '../../services/communityService';

interface ComicDetailViewProps {
  comic: ComicDetail;
  progress?: ReadingProgress;
  libraryEntry?: LibraryEntry;
  translateTargetLang: 'zh-TW' | 'en' | 'ja';
  onBack: () => void;
  onStartRead: (chapter: ChapterSummary, pageIndex?: number) => void;
  onUpdateShelf: (category: Exclude<ShelfCategory, 'all'>, customTags: string[]) => void;
  onRemoveFromShelf: () => void;
  onRatingChange: (score: number) => void;
}

export const ComicDetailView: React.FC<ComicDetailViewProps> = ({
  comic,
  progress,
  libraryEntry,
  translateTargetLang,
  onBack,
  onStartRead,
  onUpdateShelf,
  onRemoveFromShelf,
  onRatingChange,
}) => {
  const [sortDesc, setSortDesc] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Exclude<ShelfCategory, 'all'>>(
    libraryEntry?.category ?? 'reading'
  );
  const [customTagInput, setCustomTagInput] = useState('');
  const [userRating, setUserRating] = useState<number>(
    () => communityService.getRating(comic.id) ?? 0
  );
  const [hoverStar, setHoverStar] = useState(0);
  const [selectedCommentChapter, setSelectedCommentChapter] = useState<string>(
    comic.chapters[0]?.id ?? 'ch-1'
  );
  const [comments, setComments] = useState<CommentItem[]>(() =>
    communityService.getComments(comic.id)
  );
  const [commentInput, setCommentInput] = useState('');
  const [authorInput, setAuthorInput] = useState('社團讀者');
  const [translations, setTranslations] = useState<
    Record<string, { text: string; provider: string }>
  >({});
  const [shareTip, setShareTip] = useState<string | null>(null);

  const orderedChapters = useMemo(() => {
    const arr = [...comic.chapters];
    return sortDesc ? arr.reverse() : arr;
  }, [comic.chapters, sortDesc]);

  const effectiveRating = useMemo(() => {
    const baseAvg = comic.ratingAvg ?? 4.5;
    const baseCnt = comic.ratingCount ?? 10;
    if (!userRating) return { avg: baseAvg, count: baseCnt };
    const newAvg = (baseAvg * baseCnt + userRating) / (baseCnt + 1);
    return { avg: newAvg, count: baseCnt + 1 };
  }, [comic.ratingAvg, comic.ratingCount, userRating]);

  const handleShare = async () => {
    const targetChapter = progress?.chapterId ?? comic.chapters[0]?.id ?? 'ch-1';
    const targetPage = (progress?.pageIndex ?? 0) + 1;
    const url = `${window.location.origin}${window.location.pathname}?comic=${encodeURIComponent(
      comic.id
    )}&src=${encodeURIComponent(comic.sourceId)}&ch=${encodeURIComponent(
      targetChapter
    )}&page=${targetPage}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: `${comic.title} - 第 ${targetPage} 頁`,
          text: `來看看《${comic.title}》的這一頁！`,
          url,
        });
        setShareTip('已透過系統分享！');
      } else {
        await navigator.clipboard.writeText(url);
        setShareTip(`已複製深層連結（定位至第 ${targetPage} 頁）`);
      }
    } catch {
      setShareTip(`分享連結：${url}`);
    }
    setTimeout(() => setShareTip(null), 3500);
  };

  const handleRate = (score: number) => {
    communityService.setRating(comic.id, score);
    setUserRating(score);
    onRatingChange(score);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    communityService.addComment(comic.id, selectedCommentChapter, authorInput, commentInput);
    setComments(communityService.getComments(comic.id));
    setCommentInput('');
  };

  const handleTranslate = async (comment: CommentItem) => {
    const res = await communityService.translateComment(comment.content, translateTargetLang);
    setTranslations((prev) => ({
      ...prev,
      [comment.id]: { text: res.translated, provider: res.provider },
    }));
  };

  const handleAddCustomTag = () => {
    const t = customTagInput.trim();
    if (!t) return;
    const nextTags = Array.from(new Set([...(libraryEntry?.customTags ?? []), t]));
    onUpdateShelf(selectedCategory, nextTags);
    setCustomTagInput('');
  };

  const resumeChapter =
    comic.chapters.find((c) => c.id === progress?.chapterId) ?? comic.chapters[0];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-sm font-medium transition hover:border-amber-400/50"
      >
        <ArrowLeft className="h-4 w-4" />
        返回書庫
      </button>

      {/* 作品資訊主卡片 */}
      <div className="flex flex-col gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 md:flex-row">
        <div className="mx-auto w-52 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-zinc-900 shadow-lg md:mx-0">
          <img src={comic.coverUrl} alt={comic.title} className="aspect-[3/4.2] w-full object-cover" />
        </div>

        <div className="flex flex-1 flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {comic.isNsfw && (
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  18+ 成人分級
                </span>
              )}
              <span className="rounded-md bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]">
                來源：{comic.sourceId}
              </span>
              <span className="rounded-md bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]">
                {comic.status === 'completed' ? '已完結' : '連載中'}
              </span>
            </div>

            <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{comic.title}</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              作者：{comic.author} ・ 最近更新：{comic.updatedAt}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {comic.description}
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {comic.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs"
                >
                  #{tag}
                </span>
              ))}
              {libraryEntry?.customTags.map((tag) => (
                <span
                  key={`custom-${tag}`}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs text-amber-300"
                >
                  <Tag className="h-3 w-3" />
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* 評分系統 (1~5 星) + 書庫分類與操作 */}
          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverStar || userRating || Math.round(effectiveRating.avg)) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverStar(star)}
                        onMouseLeave={() => setHoverStar(0)}
                        onClick={() => handleRate(star)}
                        className="p-0.5 transition hover:scale-110"
                        title={`給予 ${star} 星評價`}
                      >
                        <Star
                          className={`h-5 w-5 ${
                            active ? 'fill-amber-400 text-amber-400' : 'text-zinc-500'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-sm font-semibold">
                  {effectiveRating.avg.toFixed(1)} 分
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  ({effectiveRating.count} 人評價{userRating ? `・你給 ${userRating}★` : ''})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    const cat = e.target.value as Exclude<ShelfCategory, 'all'>;
                    setSelectedCategory(cat);
                    onUpdateShelf(cat, libraryEntry?.customTags ?? []);
                  }}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium outline-none"
                >
                  <option value="reading">書庫：正在追更</option>
                  <option value="want">書庫：想看清單</option>
                  <option value="completed">書庫：已讀完</option>
                  <option value="favorite">書庫：最愛收藏</option>
                </select>

                {libraryEntry ? (
                  <button
                    type="button"
                    onClick={onRemoveFromShelf}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/25"
                  >
                    <Heart className="h-3.5 w-3.5 fill-current" />
                    已收藏
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUpdateShelf(selectedCategory, [])}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold transition hover:border-rose-400/50 hover:text-rose-400"
                  >
                    <Heart className="h-3.5 w-3.5" />
                    加入書庫
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {resumeChapter && (
                <button
                  type="button"
                  onClick={() => onStartRead(resumeChapter, progress?.pageIndex ?? 0)}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-amber-400"
                >
                  <BookOpen className="h-4 w-4" />
                  {progress
                    ? `繼續閱讀：${progress.chapterTitle} (P.${progress.pageIndex + 1})`
                    : `開始閱讀：${resumeChapter.title}`}
                </button>
              )}

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium transition hover:border-amber-400/50"
              >
                <Share2 className="h-4 w-4 text-amber-400" />
                特定頁面分享
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                <input
                  type="text"
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  placeholder="自訂書庫標籤..."
                  className="w-32 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium hover:text-amber-400"
                >
                  +標籤
                </button>
              </div>
            </div>

            {shareTip && (
              <p className="rounded-lg bg-amber-500/15 px-3 py-1.5 text-xs text-amber-300">
                {shareTip}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 章節列表 */}
      <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">章節目錄 ({comic.chapters.length})</h2>
          <button
            type="button"
            onClick={() => setSortDesc((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortDesc ? '最新章節優先' : '從第 1 話排序'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {orderedChapters.map((ch) => {
            const isCurrent = progress?.chapterId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onStartRead(ch, isCurrent ? progress?.pageIndex ?? 0 : 0)}
                className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                  isCurrent
                    ? 'border-amber-400/60 bg-amber-500/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-amber-400/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{ch.title}</div>
                  <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {ch.pageCount} 頁 ・ {ch.updatedAt}
                  </div>
                </div>
                {isCurrent && (
                  <span className="ml-2 shrink-0 rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-zinc-950">
                    上次看到
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 網友吐槽 / 章節評論與多語系翻譯 */}
      <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-amber-400" />
            <h2 className="text-lg font-bold">章節評論與多語系翻譯 ({comments.length})</h2>
          </div>
          <select
            value={selectedCommentChapter}
            onChange={(e) => setSelectedCommentChapter(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs outline-none"
          >
            {comic.chapters.map((c) => (
              <option key={c.id} value={c.id}>
                評論對應：{c.title}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleAddComment} className="mb-5 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={authorInput}
            onChange={(e) => setAuthorInput(e.target.value)}
            placeholder="暱稱"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm outline-none focus:border-amber-400 sm:w-36"
          />
          <input
            type="text"
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            placeholder="寫下章節吐槽或心得..."
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
          >
            <Send className="h-4 w-4" />
            發表評論
          </button>
        </form>

        <div className="space-y-3">
          {comments.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
              還沒有人留言，來搶頭香吧！
            </p>
          ) : (
            comments.map((cmt) => {
              const translated = translations[cmt.id];
              return (
                <div
                  key={cmt.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                >
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-primary)]">{cmt.author}</span>
                    <span>{new Date(cmt.createdAt).toLocaleString('zh-TW')}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed">{cmt.content}</p>

                  {translated && (
                    <div className="mt-2 rounded-lg border border-sky-500/30 bg-sky-500/10 p-2 text-xs text-sky-200">
                      <div className="font-medium">{translated.text}</div>
                      <div className="mt-0.5 text-[10px] opacity-75">{translated.provider}</div>
                    </div>
                  )}

                  <div className="mt-2.5 flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                    <button
                      type="button"
                      onClick={() => {
                        communityService.likeComment(cmt.id);
                        setComments(communityService.getComments(comic.id));
                      }}
                      className="inline-flex items-center gap-1 hover:text-amber-400"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      讚 ({cmt.likes})
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleTranslate(cmt)}
                      className="inline-flex items-center gap-1 hover:text-sky-400"
                    >
                      <Languages className="h-3.5 w-3.5" />
                      翻譯為 {translateTargetLang}
                    </button>
                  </div>

                  {cmt.replies && cmt.replies.length > 0 && (
                    <div className="mt-2.5 space-y-1.5 border-l-2 border-amber-500/40 pl-3">
                      {cmt.replies.map((r) => (
                        <div key={r.id} className="text-xs">
                          <span className="font-semibold text-amber-300">{r.author}：</span>
                          <span className="text-[var(--text-secondary)]">{r.content}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
