export const SUPPORT_EMAIL = 'sergejpoleev964@gmail.com';

export interface Ad {
  id: string;
  title: string;
  text: string;
  url: string;
  image?: string;
}

export const ADS: Ad[] = [];

export const SHOW_AD_PLACEHOLDER = true;

export const AD_EVERY = 6;

export function adMailto(): string {
  const subject = encodeURIComponent('Реклама на Миасс Маркет');
  const body = encodeURIComponent('Здравствуйте! Хочу разместить рекламу.\n\nО чём реклама:\nСсылка:\nСрок размещения:');
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
}
