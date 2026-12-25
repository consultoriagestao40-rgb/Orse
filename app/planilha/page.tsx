import type { Metadata } from 'next';
import { Sora } from 'next/font/google';
import PlanilhaLandingPage from '@/components/PlanilhaLandingPage';

export const dynamic = 'force-static';

const sora = Sora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

const officialLogoUrl = 'https://www.smartbidhub.com.br/og-image.jpg?v=logo2027';

export const metadata: Metadata = {
  title:
    'Planilha FPV Completa 12 Abas (Excel) + Reforma Tributária IBS/CBS • SmartBid',
  description:
    'Planilha profissional em Excel (.xlsx) 100% desbloqueada com 12 abas interligadas para formação de preço de venda (FPV) de limpeza, portaria, vigilância e facilities. Calcula encargos CLT (Grupos A–F), CCT, Reforma Tributária (IBS & CBS) e D.R.E. completa + Manual em PDF.',
  alternates: {
    canonical: 'https://www.smartbidhub.com.br/planilha',
  },
  openGraph: {
    title: 'Planilha FPV Completa 12 Abas + Manual de Operação • SmartBid (R$ 47)',
    description:
      'Preencha só as células amarelas e tenha o preço exato por posto, encargos CLT, IBS/CBS e D.R.E. executiva do contrato em 3 minutos. Acesso vitalício.',
    url: 'https://www.smartbidhub.com.br/planilha',
    siteName: 'SmartBid Hub',
    images: [
      {
        url: officialLogoUrl,
        width: 1024,
        height: 1024,
        alt: 'Planilha FPV Completa 12 Abas • SmartBid',
      },
    ],
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Planilha FPV 12 Abas em Excel + Reforma Tributária (IBS & CBS)',
    description:
      '100% desbloqueada, sem macros travadas, com 6 grupos de encargos CLT e D.R.E. executiva pronta.',
    images: [officialLogoUrl],
  },
};

export default function PlanilhaPage() {
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Planilha FPV Completa 12 Abas (Excel) + Manual de Operação — SmartBid',
    description:
      'Planilha-sistema em Excel (.xlsx) 100% desbloqueada com 12 abas interligadas para formação de preço de venda de serviços terceirizados (limpeza, portaria, vigilância e facilities), atualizada para a Reforma Tributária (LC 214/2025 — IBS & CBS).',
    brand: {
      '@type': 'Brand',
      name: 'SmartBid Hub',
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BRL',
      price: '47.00',
      url: 'https://www.smartbidhub.com.br/planilha',
      availability: 'https://schema.org/InStock',
    },
  };

  return (
    <div className={sora.className}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <PlanilhaLandingPage />
    </div>
  );
}
