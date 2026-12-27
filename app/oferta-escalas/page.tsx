import type { Metadata } from 'next';
import { Sora } from 'next/font/google';
import OfertaEscalasLandingPage from '@/components/OfertaEscalasLandingPage';

export const dynamic = 'force-static';

const sora = Sora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

const officialLogoUrl = 'https://www.smartbidhub.com.br/og-image.jpg?v=logo2027';

export const metadata: Metadata = {
  title:
    'Simulador Web de Carga Horária & Escala 5x2 (EC 141/2026) • Acesso 12 Meses • SmartBid Hub',
  description:
    'Monte escalas 5x2 (42h · EC 141/2026), 6x1 e 12x36 em 1 clique. Cálculo automático de Hora Noturna Reduzida (52m30s) + prorrogação pós-05h (ex.: 22:00 → 06:21), grade mensal com Falta [FA] e Atestado [AT] e exportação Excel (.xlsx) e PDF (.pdf) por R$ 47.',
  alternates: {
    canonical: 'https://www.smartbidhub.com.br/oferta-escalas',
  },
  openGraph: {
    title: 'Simulador Web de Carga Horária & Escala 5x2 (EC 141/2026) • R$ 47 (12 Meses)',
    description:
      'Adeus escalas quebradas e erros de hora noturna. Programe folgas, domingos, faltas e atestados e exporte Excel e PDF direto do celular ou computador.',
    url: 'https://www.smartbidhub.com.br/oferta-escalas',
    siteName: 'SmartBid Hub',
    images: [
      {
        url: officialLogoUrl,
        width: 1024,
        height: 1024,
        alt: 'Simulador Web de Carga Horária & Escala 5x2 (EC 141/2026) • SmartBid Hub',
      },
    ],
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Simulador Web de Carga Horária & Escala 5x2 (EC 141/2026) • SmartBid',
    description:
      'Hora noturna reduzida + pós-05h automática, grade mensal em 1 clique e exportação Excel/PDF. Acesso 12 meses por R$ 47.',
    images: [officialLogoUrl],
  },
};

export default function OfertaEscalasPage() {
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Simulador Web de Carga Horária & Escala 5x2 (EC 141/2026) — Acesso 12 Meses',
    description:
      'Simulador web profissional para empresas de serviços, limpeza, portaria, vigilância, comércio e operações em turnos. Calcula automaticamente a Nova Escala 5x2 (42h · EC 141/2026), Hora Noturna Reduzida (52m30s) com prorrogação pós-05h, rodízio de domingos, lançamento de Falta [FA] e Atestado [AT] e exportação em Excel (.xlsx) e PDF (.pdf).',
    brand: {
      '@type': 'Brand',
      name: 'SmartBid Hub',
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BRL',
      price: '47.00',
      url: 'https://www.smartbidhub.com.br/oferta-escalas',
      availability: 'https://schema.org/InStock',
    },
  };

  return (
    <div className={sora.className}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <OfertaEscalasLandingPage />
    </div>
  );
}
