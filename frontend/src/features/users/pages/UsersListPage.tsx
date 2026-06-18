import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Search, Shield, Trophy, UserMinus, UserPlus, Users, X } from "lucide-react";

import { useAddFriend, useFriends, useFriendRequests, useRemoveFriend, useUsers } from "@/features/users";
import { useCurrentUser } from "@/features/auth/api/me";
import type { Friend, User } from "@/features/users/types";

function getLeagueInfo(xp: number) {
  if (xp >= 10000) return { name: "Diamond", color: "text-blue-600", bg: "bg-blue-50 border-blue-200" };
  if (xp >= 5000) return { name: "Platinum", color: "text-teal-600", bg: "bg-teal-50 border-teal-200" };
  if (xp >= 2000) return { name: "Gold", color: "text-yellow-600", bg: "bg-yellow-50 border-yellow-200" };
  if (xp >= 500) return { name: "Silver", color: "text-gray-500", bg: "bg-gray-50 border-gray-200" };
  return { name: "Bronze", color: "text-orange-500", bg: "bg-orange-50 border-orange-200" };
}

export function UsersListPage() {
  const [tab, setTab] = useState<"leaderboard" | "friends" | "requests">("leaderboard");
  const [search, setSearch] = useState("");
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [processingUserId, setProcessingUserId] = useState<number | null>(null);
  const { data: currentUser } = useCurrentUser();
  const { data, isLoading, error } = useUsers({ page: 1, items_per_page: 50, search: search.trim() || undefined });
  const { data: friends = [], isLoading: isFriendsLoading } = useFriends();
  const { data: requests = [], isLoading: isRequestsLoading } = useFriendRequests();
  const addFriend = useAddFriend();
  const removeFriend = useRemoveFriend();

  const users = data?.data ?? [];
  const friendIds = useMemo(() => new Set(friends.map((friend) => friend.id)), [friends]);
  const visibleUsers = users;

  const handleAddFriend = (user: User) => {
    if (processingUserId !== null) return;
    setProcessingUserId(user.id);
    addFriend.mutate(user.id, {
      onSuccess: () => {
        setNotification({
          type: "success",
          message: user.friendship_status === "incoming" 
            ? `Запит на дружбу від ${user.name ?? user.email} прийнято`
            : `Запит на дружбу для ${user.name ?? user.email} відправлено`,
        });
      },
      onError: () => {
        setNotification({
          type: "error",
          message: "Не вдалося обробити запит. Перевір підключення або спробуй ще раз.",
        });
      },
      onSettled: () => {
        setProcessingUserId(null);
      },
    });
  };

  return (
    <section className="flex flex-col gap-6">
      <div className="overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/15 via-card to-background p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Users className="h-3.5 w-3.5" />
              Community
            </span>
            <h1 className="mt-4 text-3xl font-black tracking-tight md:text-4xl">Користувачі та друзі</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Знайди користувача, додай його в друзі та слідкуй за навчальним прогресом.
            </p>
          </div>
          <div className="flex rounded-2xl border border-border bg-background p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setTab("leaderboard")}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${tab === "leaderboard" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={() => setTab("friends")}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${tab === "friends" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
            >
              Друзі ({friends.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("requests")}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${tab === "requests" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
            >
              Запити ({requests.length})
            </button>
          </div>
        </div>
      </div>

      {tab === "leaderboard" && (
        <div className="flex flex-col gap-4">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Знайти друга по імені або email..."
              className="h-12 w-full rounded-2xl border border-input bg-background pl-11 pr-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          {isLoading ? (
            <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">Завантаження користувачів...</div>
          ) : error ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-sm font-medium text-destructive">
              {error.message}
            </div>
          ) : visibleUsers.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
              Користувачів не знайдено.
            </div>
          ) : (
            <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              {visibleUsers.map((user, index) => (
                <UserCard
                  key={user.id}
                  user={user}
                  rank={index + 1}
                  isFriend={friendIds.has(user.id)}
                  isPending={processingUserId === user.id || removeFriend.isPending}
                  isSelf={user.id === currentUser?.id}
                  onAdd={() => handleAddFriend(user)}
                  onRemove={() => removeFriend.mutate(user.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "friends" && (
        <div className="flex flex-col gap-4">
          {isFriendsLoading ? (
            <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">Завантаження друзів...</div>
          ) : friends.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-card p-8 text-center">
              <h2 className="text-xl font-bold">Друзів ще немає</h2>
              <p className="mt-2 text-sm text-muted-foreground">Перейди у Leaderboard, знайди користувача і натисни “Додати”.</p>
            </div>
          ) : (
            <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              {friends.map((friend) => (
                <FriendCard
                  key={friend.friendship_id}
                  friend={friend}
                  isPending={removeFriend.isPending}
                  onRemove={() => removeFriend.mutate(friend.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "requests" && (
        <div className="flex flex-col gap-4">
          {isRequestsLoading ? (
            <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">Завантаження запитів...</div>
          ) : requests.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-card p-8 text-center">
              <h2 className="text-xl font-bold">Немає нових запитів</h2>
              <p className="mt-2 text-sm text-muted-foreground">Тут будуть з'являтися вхідні запити на дружбу від інших гравців.</p>
            </div>
          ) : (
            <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              {requests.map((req) => (
                <UserCard
                  key={req.friendship_id}
                  user={req}
                  rank={0}
                  isFriend={false}
                  isPending={processingUserId === req.id || removeFriend.isPending}
                  isSelf={req.id === currentUser?.id}
                  onAdd={() => handleAddFriend(req)}
                  onRemove={() => removeFriend.mutate(req.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {notification ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className={`w-full max-w-md rounded-[2rem] border bg-white p-6 text-center shadow-2xl ${notification.type === "success" ? "border-emerald-500/30 shadow-emerald-500/10" : "border-destructive/30 shadow-destructive/10"}`}>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="ml-auto flex rounded-full p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            <div className={`mx-auto mt-1 flex h-14 w-14 items-center justify-center rounded-full ${notification.type === "success" ? "bg-emerald-500/10 text-emerald-600" : "bg-destructive/10 text-destructive"}`}>
              {notification.type === "success" ? <CheckCircle2 className="h-7 w-7" /> : <AlertCircle className="h-7 w-7" />}
            </div>
            <h2 className="mt-4 text-xl font-black">
              {notification.type === "success" ? "Запит опрацьовано" : "Помилка відправлення"}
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
      ) : null}
    </section>
  );
}

function UserCard({
  user,
  rank,
  isFriend: _isFriend,
  isPending,
  isSelf = false,
  onAdd,
  onRemove,
}: {
  user: User;
  rank: number;
  isFriend: boolean;
  isPending: boolean;
  isSelf?: boolean;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const league = getLeagueInfo(user.total_xp);
  const status = user.friendship_status;

  let btnText = "Додати";
  let btnClass = "bg-primary text-primary-foreground hover:bg-primary/90";
  let btnIcon = <UserPlus className="h-4 w-4" />;
  let btnClick = onAdd;

  if (status === "accepted") {
    btnText = "Видалити";
    btnClass = "border border-border bg-background text-muted-foreground hover:bg-muted";
    btnIcon = <UserMinus className="h-4 w-4" />;
    btnClick = onRemove;
  } else if (status === "pending") {
    btnText = "Запит відправлено";
    btnClass = "border border-border bg-background/50 text-muted-foreground hover:bg-muted hover:text-foreground";
    btnIcon = <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
    btnClick = onRemove; // Clicing again allows canceling the sent request
  } else if (status === "incoming") {
    btnText = "Прийняти запит";
    btnClass = "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm";
    btnIcon = <UserPlus className="h-4 w-4" />;
    btnClick = onAdd;
  }

  return (
    <article className={`flex flex-col gap-4 border-b border-border/60 p-4 transition last:border-b-0 sm:flex-row sm:items-center sm:justify-between ${isSelf ? "bg-emerald-500/5 border border-emerald-500/25 shadow-sm shadow-emerald-500/5 hover:bg-emerald-500/10" : "bg-card hover:bg-muted/40"}`}>
      <div className="flex min-w-0 items-center gap-4">
        {rank > 0 ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-sm font-black text-primary">
            #{rank}
          </div>
        ) : null}
        <Avatar user={user} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold leading-tight">{user.name} {user.surname}</h3>
            {rank > 0 && rank <= 3 ? <Trophy className="h-4 w-4 fill-amber-400 text-amber-400" /> : null}
          </div>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${league.bg} ${league.color}`}>
            <Shield className="mr-1 h-3.5 w-3.5" />
            {league.name}
          </span>
          <span className="rounded-full bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-600">{user.total_xp} XP</span>
        </div>

        {!isSelf && (
          <button
            type="button"
            onClick={btnClick}
            disabled={isPending}
            className={`inline-flex h-10 min-w-40 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition disabled:opacity-60 ${btnClass}`}
          >
            {btnIcon}
            {btnText}
          </button>
        )}
      </div>
    </article>
  );
}

function FriendCard({ friend, isPending, onRemove }: { friend: Friend; isPending: boolean; onRemove: () => void }) {
  return (
    <UserCard
      user={friend}
      rank={0}
      isFriend
      isPending={isPending}
      onAdd={() => undefined}
      onRemove={onRemove}
    />
  );
}

function Avatar({ user }: { user: User }) {
  const mockAvatar = localStorage.getItem(`mock_avatar_${user.id}`);
  const imageUrl = mockAvatar || user.profile_image_url;
  const finalUrl = !imageUrl || imageUrl.includes("profileimageurl.com")
    ? `https://ui-avatars.com/api/?name=${encodeURIComponent((user.name || "U") + " " + (user.surname || ""))}&background=random`
    : imageUrl;

  return <img src={finalUrl} alt={user.name || "User"} className="h-12 w-12 shrink-0 rounded-full object-cover" />;
}
