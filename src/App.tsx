import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';
import AdSlot from './components/AdSlot';
import AuthModal from './components/AuthModal';
import ChatModal from './components/ChatModal';
import InboxModal from './components/InboxModal';
import InstallPrompt from './components/InstallPrompt';
import ListingCard from './components/ListingCard';
import ListingForm from './components/ListingForm';
import SupportModal from './components/SupportModal';
import type { Listing, Message } from './types';

const CATS = {
  'Недвижимость': { emoji: '🏠', subs: ['Квартиры', 'Дома', 'Комнаты', 'Гаражи', 'Участки'] },
  'Транспорт': { emoji: '🚗', subs: ['Автомобили', 'Мотоциклы', 'Велосипеды', 'Запчасти'] },
  'Электроника': { emoji: '📱', subs: ['Телефоны', 'Ноутбуки', 'ТВ и аудио', 'Игры и приставки'] },
  'Бытовая техника': { emoji: '🧺', subs: ['Холодильники', 'Стиральные машины', 'Плиты', 'Пылесосы', 'Климат'] },
  'Дом и сад': { emoji: '🛋️', subs: ['Мебель', 'Инструменты', 'Растения', 'Декор'] },
  'Одежда': { emoji: '👕', subs: ['Мужское', 'Женское', 'Детское', 'Обувь', 'Аксессуары'] },
  'Работа': { emoji: '💼', subs: ['Вакансии', 'Резюме', 'Подработка'] },
  'Услуги': { emoji: '🛠️', subs: ['Ремонт', 'Красота', 'Обучение', 'Грузоперевозки'] },
  'Животные': { emoji: '🐾', subs: ['Кошки', 'Собаки', 'Птицы', 'Аквариум'] },
  'Прочее': { emoji: '📦', subs: ['Разное'] }
};

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const isConfigured = Boolean(url && key);
const supabase = createClient(
  url ?? 'https://placeholder.supabase.co',
  key ?? 'placeholder-key',
  { auth: { persistSession: true, autoRefreshToken: true } },
);

const SUPPORT_EMAIL = 'sergejpoleev964@gmail.com';
const btnCls = 'cursor-pointer rounded-[9px] border-0 bg-[#1769d2] p-[13px] text-base text-white';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [category, setCategory] = useState('All');
  const [subcategory, setSubcategory] = useState('All');
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [showAuth, setShowAuth] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [showInbox, setShowInbox] = useState(false);
  const [chatListing, setChatListing] = useState<Listing | null>(null);

  const userId = user?.id ?? null;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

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

    return () => {
      active = false;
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minPrice ? Number(minPrice) : 0;
    const max = maxPrice ? Number(maxPrice) : Infinity;

    return listings.filter((x) => {
      const price = x.price ?? 0;
      const matchCategory = category === 'All' || x.category === category;
      const matchSub = subcategory === 'All' || x.sub === subcategory;
      const matchQuery = x.title.toLowerCase().includes(q) || x.city.toLowerCase().includes(q);
      const matchPrice = price >= min && price <= max;

      return matchCategory && matchSub && matchQuery && matchPrice;
    });
  }, [listings, category, subcategory, query, minPrice, maxPrice]);

  function applySearch() {
    setQuery(searchText);
  }

  function selectCategory(name: string) {
    setCategory(name);
    setSubcategory('All');
  }

  function resetFilters() {
    setCategory('All');
    setSubcategory('All');
    setSearchText('');
    setQuery('');
    setMinPrice('');
    setMaxPrice('');
  }

  function openForm() {
    if (!user) setShowAuth(true);
    else setShowForm(true);
  }

  async function openChat(listing: Listing) {
    if (!user) {
      setShowAuth(true);
      return;
    }
    setChatListing(listing);

    const unreadMsgs = messages.filter(
      (m) => m.listing_id === listing.id && m.sender_id !== user.id && !m.read
    );

    if (unreadMsgs.length > 0) {
      await supabase
        .from('messages')
        .update({ read: true })
        .in('id', unreadMsgs.map((m) => m.id));

      setMessages((prev) =>
        prev.map((m) =>
          unreadMsgs.some((um) => um.id === m.id) ? { ...m, read: true } : m
        )
      );
    }
  }

  async function deleteListing(listing: Listing) {
    if (!window.confirm('Удалить объявление?')) return;
    const { error } = await supabase.from('listings').delete().eq('id', listing.id);
    if (error) {
      window.alert(`Не удалось удалить: ${error.message}`);
      return;
    }
    setListings((prev) => prev.filter((x) => x.id !== listing.id));
  }

  async function signOut() {
    await supabase.auth.signOut();
    setChatListing(null);
  }

  const subs = category !== 'All' ? CATS[category as keyof typeof CATS]?.subs ?? [] : [];

  const catBtn = (active: boolean) =>
    `cursor-pointer rounded-[9px] border p-[13px] text-base ${
      active ? 'border-[#1769d2] bg-[#1769d2] text-white' : 'border-[#d5e2f5] bg-white text-[#1769d2]'
    }`;
  const subBtn = (active: boolean) =>
    `cursor-pointer rounded-[9px] border-0 px-3 py-[9px] text-sm ${
      active ? 'bg-[#1769d2] text-white' : 'bg-[#eef2f7] text-[#3b4a5f]'
    }`;

  return (
    <>
      <header className="bg-[#1769d2] px-[7%] py-[25px] text-white">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="m-0 text-[30px] font-bold">🏙️ Миасс Маркет</h1>
          <div className="flex flex-wrap items-start gap-2">
            {user && (
              <button
                type="button"
                className="cursor-pointer rounded-lg border-0 bg-white/20 px-3 py-2 text-sm text-white"
                onClick={() => setShowInbox(true)}
              >
                Мои сообщения
              </button>
            )}
            <button
              type="button"
              className="cursor-pointer rounded-lg border-0 bg-white/20 px-3 py-2 text-sm text-white"
              onClick={() => setShowSupport(true)}
            >
              Поддержка
            </button>
            {user ? (
              <div className="flex flex-col items-end gap-1 text-sm">
                <span className="max-w-[40vw] truncate opacity-90">{user.email}</span>
                <button
                  type="button"
                  className="cursor-pointer rounded-lg border-0 bg-white/20 px-[10px] py-[6px] text-sm text-white"
                  onClick={signOut}
                >
                  Выйти
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="cursor-pointer rounded-lg border-0 bg-white/20 px-3 py-2 text-sm text-white"
                onClick={() => setShowAuth(true)}
              >
                Войти
              </button>
            )}
          </div>
        </div>
        <p className="my-4">Покупай, продавай, находи рядом!</p>
      </header>

      <main className="mx-auto my-[25px] max-w-[1000px] p-[15px]">
        {!isConfigured && (
          <p className="mb-5 rounded-[9px] bg-[#fff4d6] p-3 text-sm text-[#7a5b00]">
            Supabase не настроен.
          </p>
        )}

        <div className="mb-5 flex gap-[10px] max-[500px]:flex-col">
          <input
            className="min-w-0 flex-1 rounded-[9px] border border-[#ddd] p-[13px] text-base outline-none focus:border-[#1769d2]"
            placeholder="Что вы ищете?"
            autoComplete="off"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applySearch();
            }}
          />
          <button type="button" className={btnCls} onClick={applySearch}>
            Найти
          </button>
        </div>

        <div className="mb-5 flex flex-wrap items-center gap-[10px]">
          <span className="text-sm text-[#5a6b82]">Цена, ₽:</span>
          <input
            className="w-[120px] rounded-[9px] border border-[#ddd] p-[10px] text-sm outline-none focus:border-[#1769d2]"
            type="number"
            placeholder="от"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />
          <span className="text-[#8a97a8]">—</span>
          <input
            className="w-[120px] rounded-[9px] border border-[#ddd] p-[10px] text-sm outline-none focus:border-[#1769d2]"
            type="number"
            placeholder="до"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          <button type="button" className={catBtn(category === 'All')} onClick={() => selectCategory('All')}>
            Все
          </button>
          {Object.entries(CATS).map(([name, c]) => (
            <button key={name} type="button" className={catBtn(category === name)} onClick={() => selectCategory(name)}>
              {c.emoji} {name}
            </button>
          ))}
        </div>

        {subs.length > 0 && (
          <div className="mb-5 flex flex-wrap gap-2">
            {['All', ...subs].map((s) => (
              <button key={s} type="button" className={subBtn(subcategory === s)} onClick={() => setSubcategory(s)}>
                {s === 'All' ? 'Все' : s}
              </button>
            ))}
          </div>
        )}

        <div className="mb-2 flex flex-wrap items-center gap-[10px]">
          <button type="button" className={btnCls} onClick={openForm}>
            ＋ Разместить объявление
          </button>
          <button
            type="button"
            className="cursor-pointer rounded-[9px] border-0 bg-[#eef2f7] px-3 py-[9px] text-sm text-[#3b4a5f]"
            onClick={resetFilters}
          >
            Сбросить фильтры
          </button>
          <span className="text-sm text-[#5a6b82]">
            Найдено: {filtered.length} из {listings.length}
          </span>
        </div>

        <h2 className="my-[19.92px] text-2xl font-bold">Свежие объявления</h2>

        {loadError && <p className="text-sm text-[#c0392b]">Ошибка загрузки: {loadError}</p>}

        {loading ? (
          <p className="py-5 text-[#8a97a8]">Загружаем объявления...</p>
        ) : filtered.length === 0 ? (
          <p className="py-5 text-[#8a97a8]">
            {listings.length === 0
              ? 'Пока нет объявлений. Разместите первое!'
              : 'По выбранным фильтрам ничего не найдено.'}
          </p>
        ) : (
          <div className="mt-[15px] grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[15px]">
            {filtered.map((l) => (
              <Fragment key={l.id}>
                <ListingCard
                  listing={l}
                  isOwn={l.user_id === userId}
                  unread={unreadByListing[l.id] ?? 0}
                  onDelete={deleteListing}
                  onChat={openChat}
                />
              </Fragment>
            ))}
          </div>
        )}
      </main>

      <footer className="p-[25px] text-center text-[#777]">
        <div>Миасс Маркет © 2026</div>
        <div className="mt-2 text-sm">
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 text-sm text-[#1769d2]"
            onClick={() => setShowSupport(true)}
          >
            Поддержка
          </button>
          {' · '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#1769d2]">
            {SUPPORT_EMAIL}
          </a>
        </div>
      </footer>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
      {showSupport && <SupportModal user={user} onClose={() => setShowSupport(false)} />}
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
          onClose={() => setChatListing(null)}
        />
      )}
      {showInbox && user && (
        <InboxModal
          user={user}
          listings={listings}
          messages={messages}
          onOpen={(l) => {
            setShowInbox(false);
            setChatListing(l);
          }}
          onClose={() => setShowInbox(false)}
        />
      )}
      
      <InstallPrompt user={user} />
    </>
  );
}
