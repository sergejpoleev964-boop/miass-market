import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import AdSlot from './components/AdSlot';
import AuthModal from './components/AuthModal';
import ChatModal from './components/ChatModal';
import InboxModal from './components/InboxModal';
import InstallPrompt from './components/InstallPrompt';
import ListingCard from './components/ListingCard';
import ListingForm from './components/ListingForm';
import SupportModal from './components/SupportModal';
import { CATS } from './lib/categories';
import { AD_EVERY, SUPPORT_EMAIL } from './lib/config';
import { removePhotos } from './lib/photos';
import { isConfigured, supabase } from './lib/supabase';
import type { Listing, Message } from './types';

type Sort = 'new' | 'cheap' | 'expensive';

const pill = 'cursor-pointer rounded-full border border-[#e3e6f0] bg-white px-3 py-[7px] text-sm text-[#202938]';
const field =
  'w-full rounded-[12px] border border-white/60 bg-white/70 px-4 py-3 text-base outline-none focus:border-brand';
const lbl = 'mb-1 mt-4 block text-base text-[#5a6b82]';

function declension(n: number): string {
  const a = n % 100;
  const b = n % 10;
  if (a >= 11 && a <= 14) return 'объявлений';
  if (b === 1) return 'объявление';
  if (b >= 2 && b <= 4) return 'объявления';
  return 'объявлений';
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [category, setCategory] = useState('Все');
  const [subcategory, setSubcategory] = useState('Все');
  const [search, setSearch] = useState('');
  const [priceFrom, setPriceFrom] = useState('');
  const [priceTo, setPriceTo] = useState('');
  const [sort, setSort] = useState<Sort>('new');
  const [showFavs, setShowFavs] = useState(false);
  const [favs, setFavs] = useState<string[]>([]);

  const [showAuth, setShowAuth] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [showInbox, setShowInbox] = useState(false);
  const [chatBuyerId, setChatBuyerId] = useState<string | null>(null);
  const [chatListing, setChatListing] = useState<Listing | null>(null);

  const userId = user?.id ?? null;
  const favKey = `miass_favs_${userId ?? 'guest'}`;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    try {
      setFavs(JSON.parse(localStorage.getItem(favKey) ?? '[]') as string[]);
    } catch {
      setFavs([]);
    }
  }, [favKey]);

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    let active = true;
    supabase
      .from('listings')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setLoadError(error.message);
        else setListings((data ?? []) as Listing[]);
        setLoading(false);
      });

    const channel = supabase
      .channel('public:listings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const row = payload.new as Listing;
          setListings((prev) => (prev.some((x) => x.id === row.id) ? prev : [row, ...prev]));
        } else if (payload.eventType === 'UPDATE') {
          const row = payload.new as Listing;
          setListings((prev) => prev.map((x) => (x.id === row.id ? row : x)));
        } else if (payload.eventType === 'DELETE') {
          const id = (payload.old as { id?: string }).id;
          if (id) setListings((prev) => prev.filter((x) => x.id !== id));
        }
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const upsertMessages = useCallback((rows: Message[]) => {
    setMessages((prev) => {
      const next = prev.slice();
      for (const row of rows) {
        const i = next.findIndex((m) => m.id === row.id);
        if (i === -1) next.push(row);
        else next[i] = row;
      }
      next.sort((a, b) => a.created_at.localeCompare(b.created_at));
      return next;
    });
  }, []);

  useEffect(() => {
    if (!userId) {
      setMessages([]);
      return;
    }
    let active = true;
    supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (active && data) upsertMessages(data as Message[]);
      });

    const channel = supabase
      .channel(`messages:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          const id = (payload.old as { id?: string }).id;
          if (id) setMessages((prev) => prev.filter((m) => m.id !== id));
        } else {
          upsertMessages([payload.new as Message]);
        }
      })
      .subscribe();

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: true })
        .then(({ data }) => {
          if (active && data) upsertMessages(data as Message[]);
        });
    }, 8000);

    return () => {
      active = false;
      window.clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [userId, upsertMessages]);

  const unreadByListing = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of messages) {
      if (m.sender_id !== userId && !m.read) map[m.listing_id] = (map[m.listing_id] ?? 0) + 1;
    }
    return map;
  }, [messages, userId]);

  const totalUnread = Object.values(unreadByListing).reduce((a, b) => a + b, 0);
  const favCount = useMemo(() => listings.filter((l) => favs.includes(l.id)).length, [listings, favs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const from = priceFrom.trim() === '' ? null : Number(priceFrom);
    const to = priceTo.trim() === '' ? null : Number(priceTo);
    const list = listings.filter((x) => {
      if (showFavs && !favs.includes(x.id)) return false;
      if (category !== 'Все' && x.category !== category) return false;
      if (subcategory !== 'Все' && x.sub !== subcategory) return false;
      if (q && !(x.title.toLowerCase().includes(q) || x.city.toLowerCase().includes(q))) return false;
      if (from !== null || to !== null) {
        if (x.price === null) return false;
        if (from !== null && x.price < from) return false;
        if (to !== null && x.price > to) return false;
      }
      return true;
    });
    if (sort !== 'new') {
      const k = sort === 'cheap' ? 1 : -1;
      list.sort((a, b) => {
        if (a.price === null && b.price === null) return 0;
        if (a.price === null) return 1;
        if (b.price === null) return -1;
        return (a.price - b.price) * k;
      });
    }
    return list;
  }, [listings, favs, showFavs, category, subcategory, search, priceFrom, priceTo, sort]);

  function toggleFav(listing: Listing) {
    setFavs((prev) => {
      const next = prev.includes(listing.id) ? prev.filter((x) => x !== listing.id) : [...prev, listing.id];
      try {
        localStorage.setItem(favKey, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  function selectCategory(name: string) {
    setCategory(name);
    setSubcategory('Все');
  }

  function resetFilters() {
    setCategory('Все');
    setSubcategory('Все');
    setSearch('');
    setPriceFrom('');
    setPriceTo('');
    setSort('new');
    setShowFavs(false);
  }

  function openForm() {
    if (!user) setShowAuth(true);
    else setShowForm(true);
  }

  function openChat(listing: Listing) {
    if (!user) {
      setShowAuth(true);
      return;
    }
    setChatListing(listing);
  }

  async function deleteListing(listing: Listing) {
    if (!window.confirm('Удалить объявление?')) return;
    const { error } = await supabase.from('listings').delete().eq('id', listing.id);
    if (error) {
      window.alert(`Не удалось удалить: ${error.message}`);
      return;
    }
    void removePhotos(listing.photos ?? []);
    setListings((prev) => prev.filter((x) => x.id !== listing.id));
  }

  async function signOut() {
    await supabase.auth.signOut();
    setChatListing(null);
  }

  const subs = category !== 'Все' ? CATS[category]?.subs ?? [] : [];
  const chip = (active: boolean) =>
    `cursor-pointer rounded-full border border-[#e3e6f0] px-4 py-2 text-base ${
      active ? 'border-brand bg-brand text-white' : 'bg-white text-[#202938]'
    }`;
  const subChip = (active: boolean) =>
    `cursor-pointer rounded-full border-0 px-3 py-[6px] text-sm ${
      active ? 'bg-brand text-white' : 'bg-white/70 text-[#3b4a5f]'
    }`;

  return (
    <>
      <div className="mx-auto max-w-[640px] px-3 pb-4 pt-3">
        <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
          <button type="button" className={pill} onClick={() => setShowSupport(true)}>
            Поддержка
          </button>
          {user && (
            <button type="button" className={`${pill} relative`} onClick={() => setShowInbox(true)}>
              ✉️ Сообщения
              {totalUnread > 0 && (
                <span className="absolute -right-[6px] -top-[6px] rounded-[10px] bg-[#e74c3c] px-[6px] py-px text-xs text-white">
                  {totalUnread}
                </span>
              )}
            </button>
          )}
          {user ? (
            <>
              <span className="max-w-[40vw] truncate text-sm text-[#3b4a5f]">{user.email}</span>
              <button type="button" className={pill} onClick={signOut}>
                Выйти
              </button>
            </>
          ) : (
            <button type="button" className={pill} onClick={() => setShowAuth(true)}>
              Войти
            </button>
          )}
        </div>

        {!isConfigured && (
          <p className="mb-3 rounded-[12px] bg-[#fff4d6] p-3 text-sm text-[#7a5b00]">
            Supabase не настроен: добавьте переменные VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.
          </p>
        )}

        <section className="panel-top rounded-[28px] p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[16px]">
              <img src="/logo.png" alt="Логотип" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0">
              <h1 className="m-0 text-[28px] font-bold leading-tight">Миасс Маркет</h1>
              <p className="m-0 text-base text-[#5a6b82]">Покупай и продавай рядом</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowFavs((v) => !v)}
              className={`cursor-pointer rounded-full border-0 px-4 py-[10px] text-base ${
                showFavs ? 'bg-[#ffd9e0] text-[#b3173a]' : 'bg-white text-[#202938]'
              }`}
            >
              {showFavs ? '❤️' : '🤍'} Избранное {favCount}
            </button>
            <button
              type="button"
              onClick={openForm}
              className="cursor-pointer rounded-full border-0 bg-brand px-4 py-[10px] text-base text-white hover:brightness-[1.08]"
            >
              ＋ Подать
            </button>
          </div>

          <label className={lbl}>Поиск по объявлениям</label>
          <input
            className={field}
            placeholder="Синтезатор, велосипед, район..."
            autoComplete="off"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <label className={lbl}>Категория</label>
          <select className={field} value={category} onChange={(e) => selectCategory(e.target.value)}>
            <option value="Все">Все категории</option>
            {Object.keys(CATS).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Цена от, ₽</label>
              <input
                className={field}
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="0"
                value={priceFrom}
                onChange={(e) => setPriceFrom(e.target.value)}
              />
            </div>
            <div>
              <label className={lbl}>Цена до, ₽</label>
              <input
                className={field}
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="0"
                value={priceTo}
                onChange={(e) => setPriceTo(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={chip(category === 'Все')} onClick={() => selectCategory('Все')}>
              Все категории
            </button>
            {Object.keys(CATS).map((n) => (
              <button key={n} type="button" className={chip(category === n)} onClick={() => selectCategory(n)}>
                {n}
              </button>
            ))}
          </div>

          {subs.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {['Все', ...subs].map((s) => (
                <button key={s} type="button" className={subChip(subcategory === s)} onClick={() => setSubcategory(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 cursor-pointer rounded-full border-0 bg-white/70 px-4 py-2 text-sm text-[#3b4a5f]"
          >
            Сбросить фильтры
          </button>
        </section>

        <section className="panel-list mt-4 rounded-[28px] p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-lg font-bold">
              {filtered.length} {declension(filtered.length)} из {listings.length}
            </span>
            <select
              className="rounded-[12px] border-0 bg-white px-3 py-2 text-sm outline-none"
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
            >
              <option value="new">Сначала свежие</option>
              <option value="cheap">Сначала дешёвые</option>
              <option value="expensive">Сначала дорогие</option>
            </select>
          </div>

          <div className="mt-3">
            <AdSlot index={0} />
          </div>

          {loadError && <p className="mt-3 text-sm text-[#c0392b]">Ошибка загрузки: {loadError}</p>}

          {loading ? (
            <p className="py-5 text-[#202938]">Загружаем объявления...</p>
          ) : filtered.length === 0 ? (
            <p className="py-5 text-[#202938]">
              {listings.length === 0
                ? 'Пока нет объявлений. Разместите первое!'
                : 'По выбранным фильтрам ничего не найдено.'}
            </p>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              {filtered.map((l, i) => (
                <Fragment key={l.id}>
                  <ListingCard
                    listing={l}
                    isOwn={l.user_id === userId}
                    unread={unreadByListing[l.id] ?? 0}
                    isFav={favs.includes(l.id)}
                    onToggleFav={toggleFav}
                    onDelete={deleteListing}
                    onChat={openChat}
                  />
                  {(i + 1) % AD_EVERY === 0 && <AdSlot index={Math.floor((i + 1) / AD_EVERY)} />}
                </Fragment>
              ))}
            </div>
          )}
        </section>

        <footer className="p-6 text-center text-sm text-[#5a6b82]">
          <div>Миасс Маркет © 2026</div>
          <div className="mt-2">
            <button
              type="button"
              className="cursor-pointer border-0 bg-transparent p-0 text-sm text-brand"
              onClick={() => setShowSupport(true)}
            >
              Поддержка
            </button>
            {' · '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-brand">
              {SUPPORT_EMAIL}
            </a>
          </div>
        </footer>
      </div>

      <InstallPrompt user={user} />
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
      {showSupport && <SupportModal user={user} onClose={() => setShowSupport(false)} />}
      {showInbox && user && (
        <InboxModal
          user={user}
          listings={listings}
          messages={messages}
          onOpen={(l, buyerId) => {
            setShowInbox(false);
            setChatBuyerId(buyerId);
            setChatListing(l);
          }}
          onClose={() => setShowInbox(false)}
        />
      )}
      {showForm && user && (
        <ListingForm
          user={user}
          onClose={() => setShowForm(false)}
          onCreated={(l) => {
            setListings((prev) => (prev.some((x) => x.id === l.id) ? prev : [l, ...prev]));
            resetFilters();
          }}
        />
      )}
      {chatListing && user && (
        <ChatModal
          listing={chatListing}
          user={user}
          messages={messages}
          onUpsert={upsertMessages}
          initialBuyerId={chatBuyerId}
          onClose={() => {
            setChatListing(null);
            setChatBuyerId(null);
          }}
        />
      )}
    </>
  );
}
