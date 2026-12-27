import {
  trackEvent,
  getClientAttribution,
  generateEventId,
} from '@/components/TrackingScripts';

/**
 * URLs oficiais de Checkout na Hotmart
 * - HOTMART_ACADEMY_167_URL: Oferta Principal (Formação Completa + Planilha 12 Abas + Kit Proposta + 30 Dias VIP SmartBid Hub — R$ 167,00 / 12x R$ 17,27)
 * - HOTMART_PLANILHA_67_URL: Oferta de Remarketing Downsell (Somente Planilha-Sistema FPV 12 Abas + Manual PDF — R$ 67,00)
 */
export const HOTMART_ACADEMY_167_URL = 'https://pay.hotmart.com/J108724171M';

export const CRISTIANO_LINKEDIN_URL =
  process.env.NEXT_PUBLIC_CRISTIANO_LINKEDIN_URL ||
  'https://www.linkedin.com/in/cristiano-silva-87856a73';

export const HOTMART_PLANILHA_67_URL =
  process.env.NEXT_PUBLIC_HOTMART_PLANILHA_67_URL || '';

export const HOTMART_PLANILHA_47_URL =
  process.env.NEXT_PUBLIC_HOTMART_PLANILHA_47_URL ||
  'https://pay.hotmart.com/D109181879W';

export const HOTMART_KIT_PROPOSTA_1990_URL =
  process.env.NEXT_PUBLIC_HOTMART_KIT_PROPOSTA_1990_URL ||
  'https://pay.hotmart.com/U109181956P';

/**
 * Monta a URL final da Hotmart preservando 100% das UTMs, Click IDs (fbclid, gclid, ttclid)
 * e preenchendo automaticamente os parâmetros nativos de atribuição da Hotmart:
 * - `src`: origem da campanha / anúncio (ex: `meta_ads|campanha_fpv`)
 * - `sck`: posição exata do botão clicado na LP (ex: `academy_hero`, `academy_stack`, `planilha_hero`)
 */
export function buildHotmartCheckoutUrl(baseUrl: string, ctaId: string): string {
  if (!baseUrl) return '#oferta';
  if (typeof window === 'undefined') return baseUrl;

  try {
    const url = new URL(baseUrl);
    const sp = new URLSearchParams(window.location.search || '');
    const attr = getClientAttribution();

    const utmSource = sp.get('utm_source') || attr.utmSource || '';
    const utmMedium = sp.get('utm_medium') || attr.utmMedium || '';
    const utmCampaign = sp.get('utm_campaign') || attr.utmCampaign || '';
    const utmContent = sp.get('utm_content') || attr.utmContent || '';
    const utmTerm = sp.get('utm_term') || attr.utmTerm || '';
    const fbclid = sp.get('fbclid') || attr.fbclid || '';
    const gclid = sp.get('gclid') || attr.gclid || '';
    const ttclid = sp.get('ttclid') || attr.ttclid || '';

    if (utmSource && !url.searchParams.has('utm_source')) url.searchParams.set('utm_source', utmSource);
    if (utmMedium && !url.searchParams.has('utm_medium')) url.searchParams.set('utm_medium', utmMedium);
    if (utmCampaign && !url.searchParams.has('utm_campaign')) url.searchParams.set('utm_campaign', utmCampaign);
    if (utmContent && !url.searchParams.has('utm_content')) url.searchParams.set('utm_content', utmContent);
    if (utmTerm && !url.searchParams.has('utm_term')) url.searchParams.set('utm_term', utmTerm);
    if (fbclid && !url.searchParams.has('fbclid')) url.searchParams.set('fbclid', fbclid);
    if (gclid && !url.searchParams.has('gclid')) url.searchParams.set('gclid', gclid);
    if (ttclid && !url.searchParams.has('ttclid')) url.searchParams.set('ttclid', ttclid);

    // Hotmart native `src` (origem da venda) e `sck` (botão exato na LP)
    const explicitSrc = sp.get('src');
    const computedSrc =
      explicitSrc ||
      [utmSource || (fbclid ? 'meta' : gclid ? 'google' : 'direto'), utmCampaign, utmContent]
        .filter(Boolean)
        .join('|')
        .slice(0, 120);

    if (computedSrc && !url.searchParams.has('src')) {
      url.searchParams.set('src', computedSrc);
    }
    if (ctaId && !url.searchParams.has('sck')) {
      url.searchParams.set('sck', ctaId.slice(0, 60));
    }

    // Exibe checkout limpo em tela cheia na Hotmart
    if (!url.searchParams.has('checkoutMode')) {
      url.searchParams.set('checkoutMode', '10');
    }

    return url.toString();
  } catch {
    return baseUrl;
  }
}

export interface TrackCheckoutClickOptions {
  ctaId: string;
  productId:
    | 'smartbid_academy_167'
    | 'planilha_fpv_67'
    | 'planilha_fpv_47'
    | 'simulador_escalas_47'
    | 'simulador_escalas_67';
  productName: string;
  value: number;
}

/**
 * Dispara `InitiateCheckout` no Meta Pixel (com eventID desduplicado), Google Ads/GA4,
 * GTM dataLayer e Analytics interno do SmartBid Hub (`CTA_CLICK`).
 * Assim, o Meta Ads cria automaticamente o Público Personalizado de quem iniciou checkout
 * em `smartbid_academy_167` e não comprou — alimentando a campanha de Remarketing de R$ 67 (`/planilha`).
 */
export function trackHotmartCheckoutClick({
  ctaId,
  productId,
  productName,
  value,
}: TrackCheckoutClickOptions) {
  const eventId = generateEventId('ic_hotmart');
  trackEvent(
    'InitiateCheckout',
    {
      content_name: productName,
      content_ids: [productId],
      content_type: 'product',
      value,
      currency: 'BRL',
      cta_location: ctaId,
    },
    { eventId }
  );
}
