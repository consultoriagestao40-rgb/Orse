'use client';

import React, { useEffect } from 'react';
import Script from 'next/script';
import { Check, Clock, Lock, ShieldCheck, Sparkles, Video } from 'lucide-react';

declare global {
  interface Window {
    checkoutElements?: {
      init: (mode: string) => { mount: (selector: string) => void };
    };
  }
}

export default function UpsellAcademyPage() {
  const mountHotmartFunnel = () => {
    try {
      const container = document.getElementById('hotmart-sales-funnel');
      if (container && window.checkoutElements) {
        container.innerHTML = '';
        window.checkoutElements.init('salesFunnel').mount('#hotmart-sales-funnel');
      }
    } catch {
      // Widget gerenciado pelo script oficial da Hotmart
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && window.checkoutElements) {
      mountHotmartFunnel();
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#02040D] text-white selection:bg-[#16C469]/30 selection:text-white">
      <Script
        src="https://checkout.hotmart.com/lib/hotmart-checkout-elements.js"
        strategy="afterInteractive"
        onLoad={mountHotmartFunnel}
      />

      {/* Barra de Progresso Pós-Compra */}
      <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-3 text-center">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-amber-300">
          <Clock className="h-4 w-4 shrink-0" />
          <span>
            ESPERE! SUA PLANILHA FPV JÁ ESTÁ GARANTIDA — NÃO FECHE ESTA PÁGINA (OFERTA ÚNICA)
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Confirmação + Gancho do Desconto de R$ 47 */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#16C469]/40 bg-[#16C469]/12 px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#16C469]">
            <Sparkles className="h-3.5 w-3.5" />
            Desconto Exclusivo de 100% do Valor que Você Acabou de Pagar
          </div>

          <h1 className="mt-5 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
            Você acabou de investir <span className="text-[#F0CE99]">R$ 47 na Planilha</span>.
            <br />
            Abatemos esses R$ 47 para você destravar o{' '}
            <span className="text-[#16C469]">SmartBid Academy Completo</span> agora!
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Em vez de aprender sozinho ou preencher tudo manualmente no Excel, libere agora as{' '}
            <strong className="text-white">23 aulas práticas passo a passo</strong> +{' '}
            <strong className="text-[#16C469]">30 dias de acesso VIP ao Software SmartBid Hub</strong>{' '}
            (com CCTs, escalas e propostas em PDF automáticas) com apenas 1 clique — sem digitar seu
            cartão novamente.
          </p>
        </div>

        {/* Card Principal da Oferta + Widget Oficial Hotmart */}
        <div className="mt-8 overflow-hidden rounded-3xl border-2 border-[#16C469]/60 bg-gradient-to-b from-[#0A1812] to-[#060A15] p-6 shadow-[0_24px_80px_rgba(22,196,105,0.18)] sm:p-9">
          <div className="grid gap-6 md:grid-cols-2 md:items-center">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#D8AC69]">
                O QUE VOCÊ DESBLOQUEIA AGORA
              </div>
              <ul className="mt-4 space-y-3 text-sm text-slate-200">
                {[
                  'Formação SmartBid Academy completa (23 aulas gravadas em HD)',
                  'Domínio prático de CCT, Encargos (Grupos A–F), Escalas e Reforma Tributária (IBS/CBS)',
                  '6 Apostilas Técnicas Gabaritadas em PDF',
                  'Módulo Bônus: Máquina Comercial B2B para fechar novos contratos',
                  '30 Dias VIP no Software SmartBid Hub (orçamentos e propostas automáticas em nuvem)',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16C469]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/15 bg-black/50 p-6 text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-amber-300">
                <Video className="h-3.5 w-3.5" />
                Válido somente nesta tela
              </div>

              <div className="mt-4 text-xs text-slate-400">
                Valor normal do SmartBid Academy:{' '}
                <span className="font-bold line-through">R$ 167,00</span>
              </div>
              <div className="mt-1 text-xs font-bold text-[#16C469]">
                (-) Seu crédito da Planilha FPV: - R$ 47,00
              </div>

              <div className="mt-3 flex items-baseline justify-center gap-1">
                <span className="text-lg font-bold text-[#16C469]">R$</span>
                <span className="text-5xl font-black tracking-tight text-white">120</span>
                <span className="text-xl font-extrabold text-slate-300">,00</span>
              </div>
              <div className="mt-1 text-xs font-semibold text-[#F0CE99]">
                Upgrade imediato em 1 clique · Acesso vitalício às aulas
              </div>
            </div>
          </div>

          {/* Widget Oficial do Funil de Vendas da Hotmart (Aceitar / Recusar em 1 Clique) */}
          <div className="mt-8 rounded-2xl border border-white/10 bg-white p-4 text-slate-900">
            <div id="hotmart-sales-funnel" className="min-h-[120px]" />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#16C469]" /> Processamento oficial Hotmart 1-Clique
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16C469]" /> Mesma garantia incondicional de
              7 dias
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
