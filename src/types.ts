export interface Listing {
  id: string;
  user_id: string;
  title: string;
  price: number | null;
  city: string;
  category: string;
  sub: string;
  photos: string[];
  condition: string | null;
  lat: number | null;
  lng: number | null;
  created_at: string;
}

export interface Message {
  id: string;
  listing_id: string;
  buyer_id: string;
  sender_id: string;
  text: string;
  read: boolean;
  created_at: string;
}
