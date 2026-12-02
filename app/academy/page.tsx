import type { Metadata } from 'next';
import { headers } from 'next/headers';
import AcademyLandingPage from '@/components/AcademyLandingPage';
import { buildVisitorHash, detectCrawlerBot, recordPublicPageEvent } from '@/lib/seo-analytics';

const officialLogoUrl = 'https://www.smartbidhub.com.br/og-image.jpg?v=logo2027';

export const metadata: Metadata = {
  title:
    'SmartBid Academy • Formação em Precificação de Serviços Terceirizados (FPV) + Planilha 12 Abas + Reforma Tributária',
  description:
    'Domine a Formação de Preço de Venda (FPV — IN 05/2017) para Limpeza, Portaria e Facilities: 22 aulas práticas, Planilha-Sistema de 12 Abas Interligadas, Reforma Tributária (CBS/IBS Por Fora), Kit Proposta Blindada e 30 dias VIP no Software SmartBid Hub.',
  alternates: {
    canonical: 'https://www.smartbidhub.com.br/academy',
  },
  openGraph: {
    title: 'SmartBid Academy • Formação Prática em Precificação B2B (FPV) + Planilha 12 Abas + 30 Dias VIP',
    description:
      'Pare de perder margem em planilhas cegas. Receba 22 aulas práticas + Planilha-Sistema FPV de 12 Abas + 6 Apostilas + Kit Proposta Blindada + 30 dias VIP no SmartBid Hub.',
    url: 'https://www.smartbidhub.com.br/academy',
    siteName: 'SmartBid Academy',
    images: [
      {
        url: officialLogoUrl,
        width: 1024,
        height: 1024,
        alt: 'SmartBid Academy • Engenharia de Custos e Precificação para Terceirização e Facilities',
      },
    ],
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SmartBid Academy • Formação FPV + Planilha 12 Abas + 30 Dias VIP SmartBid Hub',
    description:
      'Domine encargos CLT (Grupos A–F), escalas 12x36, 4 regimes tributários e Reforma Tributária (LC 214/2025) na terceirização de serviços.',
    images: [officialLogoUrl],
  },
};

export default async function AcademyPage() {
  try {
    const hdrs = await headers();
    const ua = hdrs.get('user-agent') || '';
    const botName = detectCrawlerBot(ua);
    if (botName) {
      const ip = hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() || '0.0.0.0';
      recordPublicPageEvent({
        eventType: 'PAGE_VIEW',
        path: '/academy',
        visitorHash: buildVisitorHash(undefined, ip, ua),
        source: botName,
        userAgent: ua,
        forceBotName: botName,
      }).catch(() => {});
    }
  } catch {}

  const courseJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: 'SmartBid Academy — Engenharia de Custos e Formação de Preço de Venda (FPV) para Terceirização e Facilities',
    description:
      'Formação prática completa com 22 aulas, Planilha-Sistema FPV de 12 Abas Interligadas, 6 apostilas gabaritadas, Kit Proposta Comercial Blindada e 30 dias VIP no Software SmartBid Hub.',
    provider: {
      '@type': 'Organization',
      name: 'SmartBid Hub • Silva Consultoria Empresarial LTDA',
      sameAs: 'https://www.smartbidhub.com.br',
    },
    offers: {
      '@type': 'Offer',
      category: 'Paid',
      priceCurrency: 'BRL',
      price: '167.00',
      url: 'https://www.smartbidhub.com.br/academy',
      availability: 'https://schema.org/InStock',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd) }}
      />
      <AcademyLandingPage />
    </>
  );
}
