// Настройки сайта: контакты поддержки и рекламные места

export const SUPPORT_EMAIL = 'sergejpoleev964@gmail.com';

export interface Ad {
  id: string;
  title: string;
  text: string;
  url: string; // куда ведёт реклама
  image?: string; // необязательная картинка (ссылка)
}

// Чтобы добавить рекламу, впишите сюда объекты, например:
// { id: 'a1', title: 'Автосервис «Мотор»', text: 'Диагностика бесплатно', url: 'https://example.com' }
// Реклама будет чередоваться в баннере и в ленте объявлений.
export const ADS: Ad[] = [];

// Пока рекламы нет, показывать место с надписью «Разместить рекламу»
export const SHOW_AD_PLACEHOLDER = true;

// Как часто вставлять рекламу в ленту (после каждых N объявлений)
export const AD_EVERY = 6;

export function adMailto(): string {
  const subject = encodeURIComponent('Реклама на Миасс Маркет');
  const body = encodeURIComponent('Здравствуйте! Хочу разместить рекламу.\n\nО чём реклама:\nСсылка:\nСрок размещения:');
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
}
