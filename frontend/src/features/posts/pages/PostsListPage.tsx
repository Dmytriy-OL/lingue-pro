import { useState } from "react";
import { 
  AlertCircle, 
  BookOpen, 
  Calendar, 
  CheckCircle2, 
  Image as ImageIcon, 
  Newspaper, 
  Plus, 
  Trash2, 
  X,
  Heart,
  MessageSquare,
  Share2,
  Send,
  Hash,
  TrendingUp,
  Sparkles,
  Filter,
  Info
} from "lucide-react";

import { useCurrentUser } from "@/features/auth/api/me";
import { 
  useCreatePost, 
  useDeletePost, 
  usePosts, 
  useLikePost, 
  useCreateComment 
} from "@/features/posts/api";

function formatDate(dateStr: string) {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString("uk-UA", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

function formatRelativeTime(dateStr: string) {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "щойно";
    if (diffMins < 60) return `${diffMins} хв. тому`;
    if (diffHours < 24) return `${diffHours} год. тому`;
    if (diffDays < 7) return `${diffDays} дн. тому`;
    return date.toLocaleDateString("uk-UA", { day: "numeric", month: "short" });
  } catch {
    return dateStr;
  }
}

export function PostsListPage() {
  const { data: currentUser } = useCurrentUser();
  const { data: postsData, isLoading, error } = usePosts({ page: 1, items_per_page: 50 });
  const createPost = useCreatePost();
  const deletePost = useDeletePost();
  const likePost = useLikePost();
  const createComment = useCreateComment();

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Expanded post comment section states
  const [expandedComments, setExpandedComments] = useState<Record<number, boolean>>({});
  const [newCommentTexts, setNewCommentTexts] = useState<Record<number, string>>({});

  const posts = postsData?.data ?? [];

  // Check roles: only teachers and superusers/admins can post
  const isTeacher = (currentUser as any)?.account_type === "teacher";
  const isSuperuser = (currentUser as any)?.is_superuser === true;
  const canPublish = isTeacher || isSuperuser;

  // Filter posts based on selectedTag
  const filteredPosts = selectedTag 
    ? posts.filter(post => post.tags?.includes(selectedTag))
    : posts;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !text.trim()) {
      setNotification({
        type: "error",
        message: "Будь ласка, заповніть обов'язкові поля: заголовок та вміст.",
      });
      return;
    }

    const parsedTags = tagsInput
      .split(",")
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    createPost.mutate(
      {
        title: title.trim(),
        text: text.trim(),
        media_url: mediaUrl.trim() || undefined,
        tags: parsedTags,
      },
      {
        onSuccess: () => {
          setNotification({
            type: "success",
            message: "Вашу публікацію успішно опубліковано!",
          });
          setTitle("");
          setText("");
          setMediaUrl("");
          setTagsInput("");
          setIsEditorOpen(false);
        },
        onError: (err) => {
          setNotification({
            type: "error",
            message: err.message || "Не вдалося створити публікацію. Спробуйте ще раз.",
          });
        },
      }
    );
  };

  const handleDelete = (postId: number) => {
    if (!window.confirm("Ви впевнені, що хочете видалити цю публікацію?")) return;

    deletePost.mutate(postId, {
      onSuccess: () => {
        setNotification({
          type: "success",
          message: "Публікацію успішно видалено.",
        });
      },
      onError: (err) => {
        setNotification({
          type: "error",
          message: err.message || "Не вдалося видалити публікацію.",
        });
      },
    });
  };

  const handleLike = (postId: number) => {
    likePost.mutate(postId, {
      onError: (err) => {
        setNotification({
          type: "error",
          message: err.message || "Будь ласка, увійдіть, щоб поставити лайк.",
        });
      }
    });
  };

  const handleAddComment = (postId: number, e: React.FormEvent) => {
    e.preventDefault();
    const commentText = newCommentTexts[postId]?.trim();
    if (!commentText) return;

    createComment.mutate(
      { postId, text: commentText },
      {
        onSuccess: () => {
          setNewCommentTexts({ ...newCommentTexts, [postId]: "" });
        },
        onError: (err) => {
          setNotification({
            type: "error",
            message: err.message || "Не вдалося додати коментар.",
          });
        }
      }
    );
  };

  const toggleComments = (postId: number) => {
    setExpandedComments({
      ...expandedComments,
      [postId]: !expandedComments[postId]
    });
  };

  // Dynamically calculate tag list & count from backend posts
  const allTagsWithCounts = posts.reduce((acc, post) => {
    if (post.tags) {
      post.tags.forEach(tag => {
        acc[tag] = (acc[tag] || 0) + 1;
      });
    }
    return acc;
  }, {} as Record<string, number>);

  const trendingTags = Object.entries(allTagsWithCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const totalCommentsCount = posts.reduce((acc, post) => acc + (post.comments?.length || 0), 0);
  const totalLikesCount = posts.reduce((acc, post) => acc + (post.likes_count || 0), 0);

  return (
    <section className="flex flex-col gap-6 max-w-6xl mx-auto pb-12 px-4 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-indigo-500/10 via-card to-background p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-600">
              <Newspaper className="h-3.5 w-3.5" />
              Блог та оголошення
            </span>
            <h1 className="mt-4 text-3xl font-black tracking-tight md:text-4xl">Публікації та новини</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Слідкуйте за останніми новинами нашої платформи, граматичними правилами та порадами від викладачів.
            </p>
          </div>
          {canPublish && (
            <button
              type="button"
              onClick={() => setIsEditorOpen(!isEditorOpen)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 active:scale-[0.98] shrink-0"
            >
              {isEditorOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {isEditorOpen ? "Закрити" : "Написати допис"}
            </button>
          )}
        </div>
      </div>

      {/* Grid Layout Container */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start">
        
        {/* Left Column: Feed & Editor */}
        <div className="flex flex-col gap-6">
          {/* Modern Collapsible Editor */}
          {canPublish && isEditorOpen && (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-4 rounded-3xl border border-border bg-card/75 p-6 shadow-md backdrop-blur-md transition-all duration-300 ease-in-out animate-in fade-in slide-in-from-top-4"
            >
              <h2 className="text-xl font-bold flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                Створити новий допис
              </h2>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="title">
                  Заголовок допису *
                </label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Наприклад: 5 порад для швидкого вивчення англійських слів"
                  className="h-11 rounded-2xl border border-input bg-background/50 px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="text">
                  Вміст допису *
                </label>
                <textarea
                  id="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Поділіться правилами, порадами або новинами тут..."
                  rows={6}
                  className="rounded-2xl border border-input bg-background/50 p-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y min-h-[120px]"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="mediaUrl">
                  Посилання на зображення (опціонально)
                </label>
                <div className="relative">
                  <ImageIcon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="mediaUrl"
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://example.com/cover-image.jpg"
                    className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-11 pr-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="tagsInput">
                  Теги (через кому, наприклад: Grammar, Tips, Announcements)
                </label>
                <div className="relative">
                  <Hash className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="tagsInput"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Vocabulary, Tips, Announcements"
                    className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-11 pr-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={createPost.isPending}
                className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                {createPost.isPending ? "Публікується..." : "Опублікувати допис"}
              </button>
            </form>
          )}

          {/* Active Filter Bar */}
          {selectedTag && (
            <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-2xl p-4 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2 text-sm text-primary font-medium">
                <Filter className="h-4 w-4" />
                <span>Фільтр за тегом: <strong className="text-foreground">#{selectedTag}</strong></span>
              </div>
              <button
                onClick={() => setSelectedTag(null)}
                className="text-xs font-bold text-muted-foreground hover:text-primary transition"
              >
                Очистити
              </button>
            </div>
          )}

          {/* Main Feed Content */}
          <div className="flex flex-col gap-6">
            {isLoading ? (
              <div className="rounded-3xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                Завантаження публікацій...
              </div>
            ) : error ? (
              <div className="rounded-3xl border border-destructive/20 bg-destructive/5 p-8 text-center text-sm font-medium text-destructive">
                Не вдалося завантажити стрічку новин: {error.message}
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center flex flex-col items-center justify-center gap-4">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                  <Newspaper className="h-8 w-8" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Публікацій не знайдено</h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Спробуйте змінити фільтр або створити перший допис із цим тегом.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-6 animate-in fade-in duration-300">
                {filteredPosts.map((post) => {
                  const author = post.author;
                  const isOwner =
                    post.created_by_teacher_id === currentUser?.id ||
                    post.created_by_user_id === currentUser?.id;
                  const canDelete = isOwner || isSuperuser;

                  const authorName = author
                    ? `${author.name || ""} ${author.surname || ""}`.trim()
                    : "Користувач";
                  const authorMock = author ? localStorage.getItem(`mock_avatar_${(author as any).id}`) : null;
                  const authorAvatarUrl = authorMock || author?.profile_image_url;
                  const authorAvatar =
                    authorAvatarUrl && !authorAvatarUrl.includes("profileimageurl.com")
                      ? authorAvatarUrl
                      : `https://ui-avatars.com/api/?name=${encodeURIComponent(authorName)}&background=random`;

                  let badgeText = "Студент";
                  let badgeStyle = "bg-gray-500/10 text-gray-600 border-gray-200/50";

                  if (author?.account_type === "admin") {
                    badgeText = "Адміністратор";
                    badgeStyle = "bg-rose-500/10 text-rose-600 border-rose-200/50";
                  } else if (author?.account_type === "teacher") {
                    badgeText = "Вчитель";
                    badgeStyle = "bg-violet-500/10 text-violet-600 border-violet-200/50";
                  }

                  const postTags = post.tags || [];
                  const postLikes = post.likes_count || 0;
                  const isLiked = post.is_liked || false;
                  const postComments = post.comments || [];
                  const isCommentsOpen = expandedComments[post.id] || false;

                  return (
                    <article
                      key={post.id}
                      className="group flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm transition-all duration-300 hover:border-primary/20 hover:shadow-md"
                    >
                      {/* Tags & Actions */}
                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap gap-1.5">
                          {postTags.map((tag) => (
                            <button
                              key={tag}
                              onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold border transition ${
                                selectedTag === tag 
                                  ? "bg-primary/10 border-primary/30 text-primary" 
                                  : "bg-secondary border-border/40 hover:bg-primary/10 hover:text-primary text-muted-foreground"
                              }`}
                            >
                              <Hash className="h-3 w-3" />
                              {tag}
                            </button>
                          ))}
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(post.id)}
                            disabled={deletePost.isPending}
                            className="opacity-0 group-hover:opacity-100 transition rounded-xl p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive active:scale-95 disabled:opacity-50"
                            title="Видалити публікацію"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {/* Post Header */}
                      <div className="flex items-center gap-3">
                        <img
                          src={authorAvatar}
                          alt={authorName}
                          className="h-11 w-11 shrink-0 rounded-full object-cover border border-border/80"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-sm leading-tight text-foreground">
                              {authorName}
                            </h3>
                            <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${badgeStyle}`}>
                              {badgeText}
                            </span>
                          </div>
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {formatDate(post.created_at)}
                          </p>
                        </div>
                      </div>

                      {/* Post Content */}
                      <div className="flex flex-col gap-2 mt-1">
                        <h2 className="text-xl font-bold tracking-tight text-foreground group-hover:text-primary transition duration-300">
                          {post.title}
                        </h2>
                        <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                          {post.text}
                        </p>
                      </div>

                      {/* Post Media Cover */}
                      {post.media_url && (
                        <div className="overflow-hidden rounded-2xl border border-border/60 mt-2 aspect-video max-h-80 bg-muted/20">
                          <img
                            src={post.media_url}
                            alt={post.title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.01]"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        </div>
                      )}

                      {/* Line Separator */}
                      <div className="h-[1px] bg-border/60 my-2" />

                      {/* Action Bar */}
                      <div className="flex items-center justify-between text-muted-foreground">
                        <div className="flex items-center gap-4">
                          {/* Like button */}
                          <button
                            type="button"
                            onClick={() => handleLike(post.id)}
                            disabled={likePost.isPending}
                            className={`flex items-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-xl transition-all duration-200 active:scale-110 ${
                              isLiked 
                                ? "bg-rose-500/10 text-rose-500 hover:bg-rose-500/20" 
                                : "hover:bg-muted hover:text-foreground"
                            }`}
                          >
                            <Heart className={`h-4 w-4 transition-all duration-300 ${isLiked ? "fill-rose-500 stroke-rose-500" : ""}`} />
                            <span>{postLikes}</span>
                          </button>

                          {/* Comments button */}
                          <button
                            type="button"
                            onClick={() => toggleComments(post.id)}
                            className={`flex items-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-xl transition-all duration-200 ${
                              isCommentsOpen 
                                ? "bg-primary/10 text-primary hover:bg-primary/20" 
                                : "hover:bg-muted hover:text-foreground"
                            }`}
                          >
                            <MessageSquare className="h-4 w-4" />
                            <span>{postComments.length}</span>
                          </button>
                        </div>

                        {/* Copy link share button */}
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(`${window.location.origin}/posts#post-${post.id}`);
                            setNotification({ type: "success", message: "Посилання на публікацію скопійовано!" });
                          }}
                          className="flex items-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-xl hover:bg-muted hover:text-foreground transition"
                          title="Скопіювати посилання"
                        >
                          <Share2 className="h-4 w-4" />
                          <span>Поділитися</span>
                        </button>
                      </div>

                      {/* Expandable Comments list & form */}
                      {isCommentsOpen && (
                        <div className="flex flex-col gap-4 mt-3 bg-muted/20 border border-border/40 rounded-2xl p-4 animate-in fade-in slide-in-from-top-4 duration-300">
                          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" />
                            Коментарі ({postComments.length})
                          </h4>

                          {postComments.length === 0 ? (
                            <p className="text-xs text-muted-foreground italic text-center py-2">
                              Коментарів ще немає. Будьте першим, хто прокоментує!
                            </p>
                          ) : (
                            <div className="flex flex-col gap-3 max-h-[240px] overflow-y-auto pr-1">
                              {postComments.map((comment) => {
                                const cAuthorName = comment.author
                                  ? `${comment.author.name || ""} ${comment.author.surname || ""}`.trim()
                                  : "Користувач";
                                const commentMock = comment.author ? localStorage.getItem(`mock_avatar_${(comment.author as any).id}`) : null;
                                const commentAvatarUrl = commentMock || comment.author?.profile_image_url;
                                const cAuthorAvatar = commentAvatarUrl && !commentAvatarUrl.includes("profileimageurl.com")
                                  ? commentAvatarUrl
                                  : `https://ui-avatars.com/api/?name=${encodeURIComponent(cAuthorName)}&background=random`;

                                let cBadge = "Студент";
                                let cBadgeStyle = "bg-gray-500/10 text-gray-600 border-gray-200/50";
                                if (comment.author?.account_type === "admin") {
                                  cBadge = "Адмін";
                                  cBadgeStyle = "bg-rose-500/10 text-rose-600 border-rose-200/50";
                                } else if (comment.author?.account_type === "teacher") {
                                  cBadge = "Вчитель";
                                  cBadgeStyle = "bg-violet-500/10 text-violet-600 border-violet-200/50";
                                }

                                return (
                                  <div key={comment.id} className="flex gap-2.5 items-start bg-card/60 border border-border/40 rounded-xl p-2.5">
                                    <img
                                      src={cAuthorAvatar}
                                      alt={cAuthorName}
                                      className="h-8 w-8 rounded-full object-cover border border-border/80 mt-0.5 shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center flex-wrap gap-1.5 justify-between">
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-bold text-xs leading-none text-foreground">{cAuthorName}</span>
                                          <span className={`rounded px-1.5 py-0.5 text-[8px] font-bold tracking-wide border ${cBadgeStyle}`}>{cBadge}</span>
                                        </div>
                                        <span className="text-[9px] text-muted-foreground">{formatRelativeTime(comment.created_at)}</span>
                                      </div>
                                      <p className="mt-1 text-xs text-muted-foreground whitespace-pre-wrap">{comment.text}</p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Write Comment Form */}
                          <form onSubmit={(e) => handleAddComment(post.id, e)} className="flex items-center gap-2 mt-1">
                            <input
                              type="text"
                              value={newCommentTexts[post.id] ?? ""}
                              onChange={(e) => setNewCommentTexts({ ...newCommentTexts, [post.id]: e.target.value })}
                              placeholder="Напишіть коментар..."
                              className="flex-1 h-9 rounded-xl border border-input bg-background/50 px-3 text-xs outline-none transition focus:border-primary focus:ring-1 focus:ring-primary/20"
                              required
                            />
                            <button
                              type="submit"
                              disabled={createComment.isPending}
                              className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition shrink-0 active:scale-95 disabled:opacity-60"
                            >
                              <Send className="h-3.5 w-3.5" />
                            </button>
                          </form>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Widgets */}
        <aside className="sticky top-24 flex flex-col gap-6 hidden lg:flex">
          
          {/* Trending Topics Widget */}
          <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <h3 className="text-sm font-black flex items-center gap-2 mb-4 text-foreground">
              <TrendingUp className="h-4.5 w-4.5 text-primary" />
              Популярні теми
            </h3>
            {trendingTags.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">Тегів поки що немає</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {trendingTags.map((tag) => {
                  const isActive = selectedTag === tag.name;
                  return (
                    <button
                      key={tag.name}
                      onClick={() => setSelectedTag(isActive ? null : tag.name)}
                      className={`flex items-center justify-between w-full text-left rounded-xl p-2 px-3 text-xs font-semibold transition ${
                        isActive 
                          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20" 
                          : "hover:bg-secondary text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <Hash className="h-3.5 w-3.5" />
                        {tag.name}
                      </span>
                      <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${isActive ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"}`}>
                        {tag.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Top Authors Widget */}
          <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <h3 className="text-sm font-black flex items-center gap-2 mb-4 text-foreground">
              <Sparkles className="h-4.5 w-4.5 text-primary" />
              Кращі автори
            </h3>
            <div className="flex flex-col gap-3">
              {[
                { name: "Олександр Швець", role: "Вчитель англійської", badge: "Senior Tutor", avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=80&q=80" },
                { name: "Марія Коваль", role: "Методист курсів", badge: "English Expert", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80" },
                { name: "Lingue Pro Team", role: "Адміністрація", badge: "Official", avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=80&q=80" }
              ].map((author, index) => (
                <div key={index} className="flex gap-2.5 items-center">
                  <img
                    src={author.avatar}
                    alt={author.name}
                    className="h-9 w-9 rounded-full object-cover border border-border"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight text-foreground truncate">{author.name}</p>
                    <p className="text-[10px] text-muted-foreground leading-tight mt-0.5 truncate">{author.role}</p>
                    <span className="inline-block bg-primary/10 text-primary text-[8px] font-bold px-1 rounded-md mt-1">
                      {author.badge}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stats Widget */}
          <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <h3 className="text-sm font-black flex items-center gap-2 mb-3.5 text-foreground">
              <Info className="h-4.5 w-4.5 text-primary" />
              Статистика спільноти
            </h3>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-secondary/40 rounded-2xl p-2.5 border border-border/30">
                <p className="text-lg font-black text-foreground">{posts.length}</p>
                <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">Дописів</p>
              </div>
              <div className="bg-secondary/40 rounded-2xl p-2.5 border border-border/30">
                <p className="text-lg font-black text-foreground">{totalCommentsCount}</p>
                <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">Коментарів</p>
              </div>
              <div className="bg-secondary/40 rounded-2xl p-2.5 border border-border/30 col-span-2">
                <p className="text-lg font-black text-rose-500">{totalLikesCount}</p>
                <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">Всього лайків</p>
              </div>
            </div>
          </div>

        </aside>
      </div>

      {/* Notification Toast Modal */}
      {notification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div
            className={`w-full max-w-md rounded-[2rem] border bg-white p-6 text-center shadow-2xl ${
              notification.type === "success"
                ? "border-emerald-500/30 shadow-emerald-500/10"
                : "border-destructive/30 shadow-destructive/10"
            }`}
          >
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="ml-auto flex rounded-full p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            <div
              className={`mx-auto mt-1 flex h-14 w-14 items-center justify-center rounded-full ${
                notification.type === "success" ? "bg-emerald-500/10 text-emerald-600" : "bg-destructive/10 text-destructive"
              }`}
            >
              {notification.type === "success" ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : (
                <AlertCircle className="h-7 w-7" />
              )}
            </div>
            <h2 className="mt-4 text-xl font-black">
              {notification.type === "success" ? "Дію виконано" : "Помилка"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{notification.message}</p>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
            >
              Зрозуміло
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
