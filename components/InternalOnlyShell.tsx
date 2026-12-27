'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

const PushRegister = dynamic(() => import('@/components/PushRegister'), { ssr: false });
const ForcePasswordChangeModal = dynamic(() => import('@/components/ForcePasswordChangeModal'), {
  ssr: false,
});
const CompleteContactModal = dynamic(() => import('@/components/CompleteContactModal'), {
  ssr: false,
});

export function isPublicMarketingOrExternalPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === '/lp' ||
    pathname.startsWith('/lp/') ||
    pathname === '/academy' ||
    pathname.startsWith('/academy/') ||
    pathname === '/planilha' ||
    pathname.startsWith('/planilha/') ||
    pathname === '/upsell-academy' ||
    pathname.startsWith('/upsell-academy/') ||
    pathname === '/obrigado' ||
    pathname.startsWith('/obrigado/') ||
    pathname === '/simulador-escalas' ||
    pathname.startsWith('/simulador-escalas/') ||
    pathname === '/escalas' ||
    pathname.startsWith('/escalas/') ||
    pathname === '/oferta-escalas' ||
    pathname.startsWith('/oferta-escalas/') ||
    pathname === '/login' ||
    pathname === '/cadastro' ||
    pathname === '/termos' ||
    pathname === '/privacidade' ||
    pathname === '/conteudos' ||
    pathname.startsWith('/conteudos/') ||
    pathname.startsWith('/proposta/ver/') ||
    pathname.startsWith('/proposta/smartbid/') ||
    pathname.startsWith('/p/')
  );
}

export default function InternalOnlyShell() {
  const pathname = usePathname();
  if (isPublicMarketingOrExternalPath(pathname)) {
    return null;
  }
  return (
    <>
      <PushRegister />
      <ForcePasswordChangeModal />
      <CompleteContactModal />
    </>
  );
}
