import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import AdSlot from './components/AdSlot';
import AuthModal from './components/AuthModal';
import ChatModal from './components/ChatModal';
import ListingCard from './components/ListingCard';
import ListingForm from './components/ListingForm';
import SupportModal from './components/SupportModal';
import { CATS } from './lib/categories';
import { AD_EVERY, SUPPORT_EMAIL } from './lib/config';
import { isConfigured, supabase } from './lib/supabase';
import { btnCls } from './lib/ui';
import type { Listing, Message } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [category, setCategory] = useState('Все');
  const [subcategory, setSubcategory] = useState('Все');
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');

  const [showAuth, setShowAuth] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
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
    return listings.filter(
      (x) =>
        (category === 'Все' || x.category === category) &&
        (subcategory === 'Все' || x.sub === subcategory) &&
        (x.title.toLowerCase().includes(q) || x.city.
