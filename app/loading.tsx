'use client';

import React, { useEffect, useState } from 'react';
import ContextualModuleTransition from '@/components/ContextualModuleTransition';

function checkShouldShowSystemLoader(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = window.location.pathname || '';
  const isPublicPage =
    pathname === '/lp' ||
    pathname.startsWith('/lp/') ||
    pathname === '/academy' ||
    pathname.startsWith('/academy/') ||
    pathname === '/cadastro' ||
    pathname === '/login' ||
    pathname === '/termos' ||
    pathname === '/privacidade' ||
    pathname === '/conteudos' ||
    pathname.startsWith('/conteudos/') ||
    pathname.startsWith('/proposta/') ||
    pathname.startsWith('/p/');

  if (isPublicPage) return false;

  if (pathname === '/') {
    return document.cookie.includes('sb_user=');
  }

  return true;
}

export default function RootLoading() {
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    setShouldShow(checkShouldShowSystemLoader());
  }, []);

  if (!shouldShow) {
    return null;
  }

  return <ContextualModuleTransition module="radar" variant="fullscreen" />;
}
