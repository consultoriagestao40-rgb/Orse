import type { Metadata } from 'next';
import { Sora } from 'next/font/google';
import UpsellAcademyPage from '@/components/UpsellAcademyPage';

export const dynamic = 'force-static';

const sora = Sora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Oferta Única Pós-Compra · SmartBid Academy + 30 Dias VIP SmartBid Hub',
  description:
    'Desbloqueie as 23 aulas práticas do SmartBid Academy + 30 dias VIP do Software SmartBid Hub com R$ 47 de desconto exclusivo (de R$ 167 por R$ 120 em 1 clique).',
  robots: {
    index: false,
    follow: false,
  },
};

export default function UpsellPage() {
  return (
    <div className={sora.className}>
      <UpsellAcademyPage />
    </div>
  );
}
