"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Send, Bell, CheckCheck, MessageSquare, FileText, Store, Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card-badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { messagingApi, notificationsApi, rfqApi } from "@/lib/api/social";
import { useAuth } from "@/providers/auth-provider";
import { EmptyState, ErrorState, ListSkeleton, StatusBadge } from "@/components/shared/states";
import { cn, formatDateTime, intlLocale, truncateId } from "@/lib/utils";
import { subscribeBroadcast } from "@/lib/realtime";

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return `${parts[0]?.[0] ?? ""}${parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : ""}`.toUpperCase();
}

export function ConversationsList({ initialVendorId = "" }: { initialVendorId?: string }) {
  const t = useTranslations("social");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(Boolean(initialVendorId));
  const [selectedKey, setSelectedKey] = React.useState(initialVendorId ? `vendor:${initialVendorId}` : "");
  const [search, setSearch] = React.useState("");
  const [subject, setSubject] = React.useState("");

  const q = useQuery({ queryKey: ["conversations"], queryFn: () => messagingApi.listConversations() });
  const contacts = useQuery({
    queryKey: ["messaging", "contacts"],
    queryFn: () => messagingApi.contacts(),
    enabled: open,
    staleTime: 60_000,
    retry: false,
  });

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = contacts.data ?? [];
    if (!term) return list;
    return list.filter(
      (c) => c.name.toLowerCase().includes(term) || (c.subtitle ?? "").toLowerCase().includes(term),
    );
  }, [contacts.data, search]);

  const selected = (contacts.data ?? []).find((c) => c.key === selectedKey) ?? null;

  const create = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error(t("chooseContact"));
      const target = selected.vendorId
        ? { vendorId: selected.vendorId }
        : { userId: selected.userId ?? "" };
      return messagingApi.createConversation({
        type: "DIRECT",
        subject: subject.trim() || undefined,
        participants: [target],
      });
    },
    onSuccess: (c) => {
      toast.success(t("newConversation"));
      setOpen(false);
      setSelectedKey("");
      setSubject("");
      setSearch("");
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
      router.push(`/${locale}/messages/${c.id}`);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" onClick={() => setOpen(true)}><MessageSquare className="size-4" aria-hidden /> {t("newConversation")}</Button>
      </div>
      {q.isPending ? <ListSkeleton /> : q.isError ? <ErrorState onRetry={() => void q.refetch()} /> : !q.data?.length ? (
        <EmptyState title={t("noConversations")} />
      ) : (
        <ul className="space-y-3">
          {q.data.map((c) => {
            const title = c.counterpartName ?? c.subject ?? t("conversation");
            return (
              <li key={c.id}>
                <Link href={`/${locale}/messages/${c.id}`} className="flex items-center gap-3 rounded-xl border bg-card p-4 hover:shadow-md transition-shadow">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary" aria-hidden>
                    {c.counterpartKind === "vendor" ? <Store className="size-5" /> : initialsOf(title)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {c.counterpartKind === "vendor" ? `${t("contactVendor")} · ` : ""}
                      {formatDateTime(c.updatedAt ?? c.createdAt, intlLocale(locale))}
                    </span>
                  </span>
                  {(c.unreadCount ?? 0) > 0 ? <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{c.unreadCount} {t("unread")}</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch("");
        }}
      >
        <DialogContent closeLabel={tc("close")}>
          <DialogHeader>
            <DialogTitle>{t("newConversation")}</DialogTitle>
            <DialogDescription>{t("chooseContactSub")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="contact-search">{t("searchContacts")}</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="contact-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("searchContactsPlaceholder")}
                  className="ps-9"
                />
              </div>
            </div>
            <div role="radiogroup" aria-label={t("chooseContact")} className="max-h-64 space-y-2 overflow-y-auto pe-1">
              {contacts.isPending ? (
                <ListSkeleton rows={3} />
              ) : contacts.isError ? (
                <ErrorState onRetry={() => void contacts.refetch()} />
              ) : filtered.length === 0 ? (
                <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                  {t("contactsEmpty")}
                </p>
              ) : (
                filtered.map((c) => {
                  const active = c.key === selectedKey;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedKey(c.key)}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-start transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active && "border-primary bg-accent/60 ring-1 ring-primary",
                      )}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary" aria-hidden>
                        {c.kind === "vendor" ? <Store className="size-5" /> : initialsOf(c.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium">{c.name}</span>
                          <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                            {c.kind === "vendor" ? t("contactVendor") : t("contactCustomer")}
                          </span>
                        </span>
                        {c.subtitle ? (
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{c.subtitle}</span>
                        ) : null}
                      </span>
                      {active ? <Check className="size-4 shrink-0 text-primary" aria-hidden /> : null}
                    </button>
                  );
                })
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">{t("subjectOptional")}</Label>
              <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <Button type="button" className="w-full" loading={create.isPending} disabled={create.isPending || !selected} onClick={() => create.mutate()}>
              {t("newConversation")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ConversationDetail({ id }: { id: string }) {
  const t = useTranslations("social");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [body, setBody] = React.useState("");

  const messages = useQuery({
    queryKey: ["messages", id],
    queryFn: () => messagingApi.listMessages(id),
    refetchInterval: 15_000,
  });
  const meta = useQuery({ queryKey: ["conversation", id], queryFn: () => messagingApi.getConversation(id), retry: false });

  // Realtime broadcast published by the NestJS API on `conversation:<id>`;
  // polling above keeps the thread fresh if Realtime is unavailable.
  React.useEffect(() => {
    return subscribeBroadcast(`conversation:${id}`, "message.created", () => {
      void queryClient.invalidateQueries({ queryKey: ["messages", id] });
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
    });
  }, [id, queryClient]);

  const send = useMutation({
    mutationFn: () => messagingApi.sendMessage(id, body.trim()),
    onSuccess: () => { setBody(""); void queryClient.invalidateQueries({ queryKey: ["messages", id] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const markRead = useMutation({ mutationFn: () => messagingApi.markRead(id), onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["conversations"] }) });

  React.useEffect(() => { markRead.mutate(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (messages.isPending) return <ListSkeleton rows={3} />;
  if (messages.isError) return <ErrorState onRetry={() => void messages.refetch()} />;

  const conversation = meta.data?.conversation;
  const counterpartTitle = conversation?.counterpartName ?? conversation?.subject ?? t("conversation");
  const isVendor = conversation?.counterpartKind === "vendor";

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm"><Link href={`/${locale}/messages`}>← {t("conversations")}</Link></Button>
      <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary" aria-hidden>
          {isVendor ? <Store className="size-5" /> : initialsOf(counterpartTitle)}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold">{counterpartTitle}</h1>
          <p className="text-xs text-muted-foreground">
            {isVendor
              ? t("contactVendor")
              : conversation?.counterpartKind === "user"
                ? t("contactCustomer")
                : conversation?.type === "GROUP"
                  ? t("groupConversation")
                  : t("directConversation")}
          </p>
        </div>
      </div>
      <div className="space-y-3" aria-live="polite">
        {(messages.data?.messages ?? []).length === 0 ? (
          <EmptyState title={t("noConversations")} />
        ) : (
          (messages.data?.messages ?? []).map((m) => {
            const mine = user?.id === m.senderUserId;
            return (
              <div key={m.id} className={mine ? "flex justify-end" : "flex justify-start"}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${mine ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  <p className="whitespace-pre-wrap text-sm">{m.body ?? ""}</p>
                  <p className={`mt-1 text-[11px] ${mine ? "opacity-80" : "text-muted-foreground"}`}>{formatDateTime(m.createdAt, intlLocale(locale))}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); if (body.trim()) send.mutate(); }}
        className="sticky bottom-4 flex gap-2 rounded-xl border bg-card p-2 shadow-lg"
      >
        <label htmlFor="message-body" className="sr-only">{t("typeMessage")}</label>
        <Input id="message-body" value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("typeMessage")} className="border-0 shadow-none focus-visible:ring-0" />
        <Button type="submit" loading={send.isPending} disabled={send.isPending || !body.trim()} aria-label={t("send")}>
          <Send className="size-4" aria-hidden /> <span className="hidden sm:inline">{t("send")}</span>
        </Button>
      </form>
      <button type="button" className="hidden" onClick={() => router.refresh()} aria-hidden tabIndex={-1} />
    </div>
  );
}

export function NotificationsList() {
  const t = useTranslations("social");
  const tc = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsApi.list(),
    refetchInterval: 20_000,
  });
  const invalidate = () => { void queryClient.invalidateQueries({ queryKey: ["notifications"] }); void queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] }); };
  const markOne = useMutation({ mutationFn: (id: string) => notificationsApi.markRead(id), onSuccess: invalidate });
  const markAll = useMutation({ mutationFn: () => notificationsApi.markAllRead(), onSuccess: () => { toast.success(t("markAllRead")); invalidate(); }, onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")) });

  // Realtime broadcast published by the NestJS API on `user:<id>`.
  React.useEffect(() => {
    if (!user?.id) return;
    return subscribeBroadcast(`user:${user.id}`, "notification.created", invalidate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (q.isPending) return <ListSkeleton />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  if (!q.data?.length) return <EmptyState title={t("noNotifications")} />;
  return (
    <div className="space-y-3">
      <div className="flex justify-end"><Button type="button" variant="outline" size="sm" loading={markAll.isPending} onClick={() => markAll.mutate()}><CheckCheck className="size-4" aria-hidden /> {t("markAllRead")}</Button></div>
      <ul className="space-y-3">
        {q.data.map((n) => (
          <li key={n.id} className={`flex items-start gap-3 rounded-xl border bg-card p-4 ${!n.readAt ? "border-primary/40" : ""}`}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Bell className="size-5" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{n.title}</p>
              {n.body ? <p className="text-sm text-muted-foreground">{n.body}</p> : null}
              <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(n.createdAt, intlLocale(locale))} · {n.type}</p>
            </div>
            {!n.readAt ? (
              <Button type="button" variant="ghost" size="sm" loading={markOne.isPending} onClick={() => markOne.mutate(n.id)}>{t("markRead")}</Button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RfqClient() {
  const t = useTranslations("social");
  const tc = useTranslations("common");
  const tv = useTranslations("vendor");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const q = useQuery({ queryKey: ["rfq"], queryFn: () => rfqApi.list() });
  const [subject, setSubject] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [quoteRfq, setQuoteRfq] = React.useState<string | null>(null);
  const [vendorId, setVendorId] = React.useState("");
  const [price, setPrice] = React.useState("");
  const [message, setMessage] = React.useState("");

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["rfq"] });
  const create = useMutation({
    mutationFn: () => rfqApi.create({ subject, description: description || undefined }),
    onSuccess: () => { toast.success(t("rfqCreated")); setSubject(""); setDescription(""); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const quote = useMutation({
    mutationFn: () => rfqApi.submitQuote(quoteRfq!, { vendorId, price: Number(price), message: message || undefined }),
    onSuccess: () => { toast.success(t("quoteSent")); setQuoteRfq(null); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const accept = useMutation({
    mutationFn: (v: { rfqId: string; quoteId: string }) => rfqApi.acceptQuote(v.rfqId, v.quoteId),
    onSuccess: () => { toast.success(t("quoteAccepted")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const close = useMutation({
    mutationFn: (rfqId: string) => rfqApi.close(rfqId),
    onSuccess: () => { toast.success(t("rfqClosed")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="size-5" aria-hidden /> {t("newRfq")}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="rfq-subject">{t("rfqSubject")}</Label><Input id="rfq-subject" required value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="rfq-desc">{t("rfqDescription")} <span className="text-muted-foreground">({tc("optional")})</span></Label><Input id="rfq-desc" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            <div><Button type="submit" loading={create.isPending} disabled={create.isPending || !subject.trim()}>{create.isPending ? tc("loading") : t("newRfq")}</Button></div>
          </form>
        </CardContent>
      </Card>

      {q.isPending ? <ListSkeleton /> : q.isError ? <ErrorState onRetry={() => void q.refetch()} /> : !q.data?.length ? (
        <EmptyState title={t("myRfq")} />
      ) : (
        <ul className="space-y-3">
          {q.data.map((r) => (
            <li key={r.id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{r.subject}</span>
                <StatusBadge status={r.status} />
                <span className="ms-auto text-xs text-muted-foreground">{formatDateTime(r.createdAt, intlLocale(locale))}</span>
              </div>
              {r.description ? <p className="mt-1 text-sm text-muted-foreground">{r.description}</p> : null}
              {(r.quotes ?? []).length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {r.quotes!.map((quoteItem) => (
                    <li key={quoteItem.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-sm">
                      <span className="font-mono text-xs" dir="ltr">{truncateId(quoteItem.vendorId)}</span>
                      <span className="font-semibold">{quoteItem.price}</span>
                      {quoteItem.message ? <span className="text-muted-foreground">{quoteItem.message}</span> : null}
                      <Button type="button" variant="outline" size="sm" className="ms-auto" loading={accept.isPending} onClick={() => accept.mutate({ rfqId: r.id, quoteId: quoteItem.id })}>{t("acceptQuote")}</Button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setQuoteRfq(r.id)}>{t("submitQuote")}</Button>
                <Button type="button" variant="outline" size="sm" loading={close.isPending} onClick={() => close.mutate(r.id)}>{t("closeRfq")}</Button>
                <Button asChild variant="ghost" size="sm"><Link href={`/${locale}/rfq/${r.id}`}>{tc("details")}</Link></Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={quoteRfq !== null} onOpenChange={(v) => !v && setQuoteRfq(null)}>
        <DialogContent closeLabel={tc("close")}>
          <DialogHeader><DialogTitle>{t("submitQuote")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label htmlFor="quote-vendor">{tv("vendorId")}</Label><Input id="quote-vendor" dir="ltr" value={vendorId} onChange={(e) => setVendorId(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="quote-price">{t("quotePrice")}</Label><Input id="quote-price" type="number" min="0" step="0.01" dir="ltr" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="quote-msg">{tc("description")}</Label><Textarea id="quote-msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} /></div>
            <Button type="button" className="w-full" loading={quote.isPending} disabled={quote.isPending || !vendorId.trim() || !price} onClick={() => quote.mutate()}>{t("submitQuote")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function RfqDetailClient({ id }: { id: string }) {
  const t = useTranslations("social");
  const tc = useTranslations("common");
  const locale = useLocale();

  const q = useQuery({
    queryKey: ["rfq", id],
    queryFn: () => rfqApi.get(id),
    retry: false,
  });

  if (q.isPending) return <ListSkeleton rows={3} />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  if (!q.data) return <EmptyState title={t("myRfq")} sub={t("noNotifications")} />;

  const rfq = q.data as unknown as { id: string; subject: string; description?: string | null; status?: string; requesterId?: string; quotes?: Array<{ id: string; vendorId: string; price: string; message?: string | null; status?: string; createdAt?: string }>; createdAt: string; updatedAt?: string };

      const quotes = rfq.quotes ?? [];

      return (
        <div className="space-y-6">
          <Button asChild variant="ghost" size="sm"><Link href={`/${locale}/rfq`}>← {t("myRfq")}</Link></Button>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl">{rfq.subject}</CardTitle>
                <StatusBadge status={rfq.status ?? "OPEN"} />
              </div>
              <p className="text-muted-foreground text-sm">{rfq.description ?? tc("optional")}</p>
              <div className="flex flex-wrap items-center gap-4 pt-4 border-t">
                <span className="text-sm text-muted-foreground">{t("rfqCreated")}</span>
                <span className="text-sm font-medium">{formatDateTime(rfq.createdAt, intlLocale(locale))}</span>
                <span className="text-sm text-muted-foreground">{rfq.requesterId ? truncateId(rfq.requesterId) : "—"}</span>
              </div>
            </CardHeader>
          </Card>

          {quotes.length > 0 ? (
            <Card>
              <CardHeader><CardTitle>{t("quotesCount", { count: quotes.length })}</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {quotes.map((quote) => (
                    <li key={quote.id} className="rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <span className="font-medium text-muted-foreground">{t("vendorLabel")}</span>
                        <p className="font-mono text-sm" dir="ltr">{truncateId(quote.vendorId)}</p>
                      </div>
                      <div className="text-end sm:text-start">
                        <span className="text-sm text-muted-foreground">{t("priceLabel")}</span>
                        <p className="font-semibold">{quote.price}</p>
                      </div>
                      {quote.status && (
                        <div>
                          <span className="text-xs text-muted-foreground">{t("statusLabel")}</span>
                          <StatusBadge status={quote.status} />
                        </div>
                      )}
                      {quote.message && (
                        <p className="text-sm text-muted-foreground mt-2 sm:mt-0">{quote.message}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : (
            <EmptyState title={t("myRfq")} sub={t("noQuotes")} />
          )}
        </div>
      );
}

export function useMessagesPaged(conversationId: string) {
  return useInfiniteQuery({
    queryKey: ["messages", conversationId, "paged"],
    queryFn: async ({ pageParam }: { pageParam: string | undefined }) =>
      messagingApi.listMessages(conversationId, pageParam),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}
