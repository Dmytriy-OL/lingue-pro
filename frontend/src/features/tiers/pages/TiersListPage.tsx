import { useState } from "react";
import { ArrowRight, CheckCircle2, CreditCard, Crown, Loader2, ShieldCheck, Sparkles, X } from "lucide-react";

import { useCurrentUser } from "@/features/auth/api/me";
import { useCancelTierSubscription, useMyTierSubscription, usePurchaseTier, useTiers } from "@/features/tiers/api";
import type { Tier } from "@/features/tiers/types";

type TierView = {
  name: string;
  label: string;
  subtitle: string;
  price: string;
  period: string;
  badge: string;
  highlighted?: boolean;
  features: string[];
};

const FREE_TIER_CONTENT: TierView = {
  name: "free",
  label: "Free",
  subtitle: "Стартовий доступ, який користувач отримує автоматично після реєстрації.",
  price: "$0",
  period: "назавжди",
  badge: "Default plan",
  features: [
    "Безкоштовні курси з каталогу",
    "Базовий навчальний маршрут",
    "XP за виконані вправи",
    "Особистий dashboard прогресу",
  ],
};

const PRO_TIER_CONTENT: TierView = {
  name: "pro",
  label: "Pro",
  subtitle: "Повний доступ до premium-курсів і розширеного навчання Lingue Pro.",
  price: "$19",
  period: "на місяць",
  badge: "Best choice",
  highlighted: true,
  features: [
    "Усі Free-можливості",
    "Premium-курси без обмежень",
    "Розширені практичні матеріали",
    "Пріоритетний доступ до нових курсів",
  ],
};

export function TiersListPage() {
  const [checkoutTier, setCheckoutTier] = useState<{ tier?: Tier; fallbackName: string } | null>(null);
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const { data: tiersData, isLoading, error } = useTiers();
  const { data: user } = useCurrentUser();
  const { data: subscription } = useMyTierSubscription();
  const purchaseTier = usePurchaseTier();
  const cancelSubscription = useCancelTierSubscription();

  const tiers = tiersData?.data ?? [];
  const freeTier = findTier(tiers, "free");
  const proTier = findTier(tiers, "pro") ?? findTier(tiers, "premium");
  const currentTierName = tiers.find((tier) => tier.id === user?.tier_id)?.name.toLowerCase();
  const activeSubscription = subscription?.status === "active" ? subscription : null;
  const cards = [
    { view: FREE_TIER_CONTENT, tier: freeTier },
    { view: PRO_TIER_CONTENT, tier: proTier },
  ];

  const isPaymentFormValid =
    cardNumber.replace(/\s/g, "").length === 16 &&
    cardHolder.trim().length >= 3 &&
    /^\d{2}\/\d{2}$/.test(cardExpiry) &&
    cardCvv.length === 3;

  const handleOpenCheckout = (tier: Tier | undefined, fallbackName: string) => {
    setCheckoutTier({ tier, fallbackName });
  };

  const handleCloseCheckout = () => {
    if (purchaseTier.isPending) return;
    setCheckoutTier(null);
  };

  const handleSubmitPayment = async () => {
    if (!checkoutTier || !isPaymentFormValid) return;
    await purchaseTier.mutateAsync(checkoutTier.tier?.name ?? checkoutTier.fallbackName);
    setCheckoutTier(null);
    setCardNumber("");
    setCardHolder("");
    setCardExpiry("");
    setCardCvv("");
  };

  return (
    <section className="relative -m-4 flex flex-col gap-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-background via-primary/5 to-indigo-500/10 p-4 md:-m-6 md:p-6">
      <div className="pointer-events-none absolute -right-28 top-12 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-28 top-96 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

      <div className="relative overflow-hidden rounded-[2rem] border border-white/40 bg-card/85 shadow-2xl shadow-primary/10 backdrop-blur">
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-primary to-indigo-600 p-7 text-primary-foreground md:p-10">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/15 blur-sm" />
          <div className="absolute -bottom-24 left-16 h-72 w-72 rounded-full bg-cyan-300/15 blur-sm" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_360px] lg:items-end">
            <div className="flex flex-col gap-5">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                Lingue Pro tiers
              </span>
              <div>
                <h1 className="max-w-4xl text-4xl font-black tracking-tight md:text-6xl">
                  Обери свій тариф
                </h1>
                <p className="mt-5 max-w-3xl text-base leading-8 text-white/85 md:text-lg">
                  Free видається автоматично при реєстрації, а Pro відкриває premium-курси та повний навчальний досвід.
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-white/25 bg-white/15 p-5 shadow-2xl shadow-black/10 backdrop-blur-xl">
              <p className="text-sm text-white/75">Поточний тариф</p>
              <p className="mt-1 text-3xl font-black capitalize">
                {currentTierName ?? "free"}
              </p>
              <p className="mt-3 text-sm leading-6 text-white/80">
                {activeSubscription
                  ? `Pro активний до ${formatDate(activeSubscription.expires_at)}.`
                  : "Можеш залишатися на Free або перейти на Pro у будь-який момент."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-96 animate-pulse rounded-[2rem] border bg-muted/40" />
          <div className="h-96 animate-pulse rounded-[2rem] border bg-muted/40" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-dashed bg-card p-8 text-center">
          <h2 className="text-xl font-bold">Не вдалося завантажити тарифи</h2>
          <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {cards.map(({ view, tier }) => {
            const isCurrent = tier ? user?.tier_id === tier.id : currentTierName === view.name;
            const isPro = view.name === "pro";
            const canBuy = isPro && !isCurrent;

            return (
              <article
                key={view.name}
                className={`group relative flex min-h-[420px] flex-col overflow-hidden rounded-[2rem] border bg-card shadow-xl transition-all hover:-translate-y-1 hover:shadow-2xl ${view.highlighted ? "border-primary/40 shadow-primary/10" : "border-border/70"}`}
              >
                <div className={`relative overflow-hidden p-6 text-primary-foreground ${view.highlighted ? "bg-gradient-to-br from-primary via-blue-500 to-indigo-600" : "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700"}`}>
                  <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/15" />
                  <div className="absolute -bottom-16 left-10 h-32 w-32 rounded-full bg-white/10" />
                  <div className="relative flex items-start justify-between gap-4">
                    <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
                      {view.highlighted ? <Crown className="h-7 w-7" /> : <ShieldCheck className="h-7 w-7" />}
                    </div>
                    <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
                      {view.badge}
                    </span>
                  </div>
                  <div className="relative mt-7">
                    <h2 className="text-3xl font-black">{view.label}</h2>
                    <p className="mt-3 min-h-12 text-sm leading-6 text-white/80">{view.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-6 p-6">
                  <div>
                    <span className="text-5xl font-black tracking-tight">{view.price}</span>
                    <span className="ml-2 text-sm font-medium text-muted-foreground">{view.period}</span>
                  </div>

                  <div className="grid gap-3">
                    {view.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-3 rounded-2xl bg-muted/60 px-4 py-3 text-sm">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span className="font-medium">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenCheckout(tier, view.name)}
                    disabled={!canBuy || purchaseTier.isPending}
                    className={`mt-auto inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-80 ${view.highlighted ? "bg-primary text-primary-foreground shadow-primary/20 hover:bg-primary/90" : "border border-border bg-background text-foreground hover:bg-muted"}`}
                  >
                    {purchaseTier.isPending && canBuy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {isCurrent ? "Ваш поточний тариф" : canBuy ? "Купити Pro" : "Free активний при реєстрації"}
                    {canBuy && !purchaseTier.isPending ? <ArrowRight className="h-4 w-4" /> : null}
                  </button>
                  {isPro && activeSubscription ? (
                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm flex flex-col gap-3">
                      <div>
                        <p className="font-bold text-emerald-600">Pro активний</p>
                        <p className="mt-1 text-muted-foreground">
                          Ваш преміум-доступ діє до {formatDate(activeSubscription.expires_at)}.
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">Після завершення підписки тариф автоматично повернеться на Free.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm("Ви впевнені, що хочете скасувати Pro підписку?")) {
                            cancelSubscription.mutate();
                          }
                        }}
                        disabled={cancelSubscription.isPending}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 text-xs font-bold transition hover:bg-destructive hover:text-white disabled:opacity-60"
                      >
                        {cancelSubscription.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        Скасувати підписку
                      </button>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {purchaseTier.data ? (
        <div className="relative rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-600">
          {purchaseTier.data.message}. Pro активний до {formatDate(purchaseTier.data.subscription.expires_at)}.
        </div>
      ) : null}
      {purchaseTier.error ? (
        <div className="relative rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
          {purchaseTier.error.message}
        </div>
      ) : null}
      {cancelSubscription.error ? (
        <div className="relative rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
          {cancelSubscription.error.message}
        </div>
      ) : null}

      {checkoutTier ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-[2rem] border border-border bg-card shadow-2xl">
            <div className="bg-gradient-to-br from-slate-950 via-primary to-indigo-600 p-6 text-primary-foreground">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
                    <CreditCard className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm text-white/70">Mock checkout</p>
                    <h2 className="text-2xl font-black">Оплата Pro</h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseCheckout}
                  className="rounded-full bg-white/15 p-2 transition hover:bg-white/25"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-5 text-sm leading-6 text-white/80">
                Це фейкова оплата для демонстрації. Дані картки не відправляються в платіжну систему.
              </p>
            </div>

            <div className="grid gap-4 p-6">
              <label className="grid gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Номер картки</span>
                <input
                  value={cardNumber}
                  onChange={(event) => setCardNumber(formatCardNumber(event.target.value))}
                  placeholder="4242 4242 4242 4242"
                  inputMode="numeric"
                  className="h-12 rounded-2xl border border-input bg-background px-4 text-sm font-semibold outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </label>

              <label className="grid gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Імʼя власника</span>
                <input
                  value={cardHolder}
                  onChange={(event) => setCardHolder(event.target.value.toUpperCase())}
                  placeholder="DIMA IVANOV"
                  className="h-12 rounded-2xl border border-input bg-background px-4 text-sm font-semibold outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Термін</span>
                  <input
                    value={cardExpiry}
                    onChange={(event) => setCardExpiry(formatExpiry(event.target.value))}
                    placeholder="12/29"
                    inputMode="numeric"
                    className="h-12 rounded-2xl border border-input bg-background px-4 text-sm font-semibold outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </label>

                <label className="grid gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">CVV</span>
                  <input
                    value={cardCvv}
                    onChange={(event) => setCardCvv(event.target.value.replace(/\D/g, "").slice(0, 3))}
                    placeholder="123"
                    inputMode="numeric"
                    className="h-12 rounded-2xl border border-input bg-background px-4 text-sm font-semibold outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </label>
              </div>

              <div className="rounded-2xl bg-muted/60 p-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">До сплати</span>
                  <span className="text-xl font-black">$19</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Pro на 30 днів</p>
              </div>

              <button
                type="button"
                onClick={handleSubmitPayment}
                disabled={!isPaymentFormValid || purchaseTier.isPending}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {purchaseTier.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                {purchaseTier.isPending ? "Оплата проходить..." : "Оплатити $19"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function findTier(tiers: Tier[], name: string) {
  return tiers.find((tier) => tier.name.toLowerCase() === name);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("uk-UA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function formatCardNumber(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
