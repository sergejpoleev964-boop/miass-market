export function formatPrice(price: number | null): string {
  return price === null ? 'Договорная' : `${price.toLocaleString('ru-RU')} ₽`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}
