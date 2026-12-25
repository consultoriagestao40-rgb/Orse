'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  HOTMART_PLANILHA_47_URL,
  buildHotmartCheckoutUrl,
  trackHotmartCheckoutClick,
} from '@/lib/academyCheckout';
import '@/components/academy/academy.css';

const PREVIEW_TABS = [
  {
    id: 'tributos',
    badge: 'ABA 02',
    label: 'Tributos & Reforma 2027',
    title: 'Motor Tributário Completo (Simples, Presumido, Real + IBS & CBS)',
    caption:
      'Você só preenche as células amarelas. Escolhe o regime e ativa a Reforma Tributária (LC 214/2025) — o divisor por dentro e o IVA por fora calculam automaticamente.',
    img: '/academy/planilha-preview-tributos.webp',
  },
  {
    id: 'encargos',
    badge: 'ABA 03',
    label: 'Encargos CLT (A–F)',
    title: '6 Grupos de Encargos Sociais e Trabalhistas Auditáveis (78,25%)',
    caption:
      'INSS, FGTS, RAT×FAP, férias, 13º, cobertura de faltas, rescisão e incidência cumulativa do Grupo F — tudo aberto e editável para qualquer sindicato.',
    img: '/academy/planilha-preview-encargos.webp',
  },
  {
    id: 'extrato',
    badge: 'ABA 10',
    label: 'Extrato Oficial FPV',
    title: 'Extrato Detalhado por Montantes A, B, C e D + Impostos',
    caption:
      'Visão técnica completa no padrão IN 05/2017: mão de obra, uniformes, EPIs, materiais, máquinas depreciadas, benefícios da CCT, BDI, ISS e CBS/IBS.',
    img: '/academy/planilha-preview-extrato.webp',
  },
  {
    id: 'dre',
    badge: 'ABA 11',
    label: 'Proposta & D.R.E.',
    title: 'Resumo da Proposta + D.R.E. Executiva com Lucro Real no Bolso',
    caption:
      'Antes de enviar a proposta ao cliente, veja exatamente quanto entra no faturamento, quanto sai em custos/impostos e qual o seu lucro líquido mensal e anual.',
    img: '/academy/planilha-preview-dre.webp',
  },
] as const;

const TWELVE_TABS = [
  { num: '01', name: 'Cliente & Escopo', desc: 'Identificação do cliente, proposta, revisão e parâmetros gerais do contrato.' },
  { num: '02', name: 'Taxas & Tributos (IBS/CBS)', desc: 'Simples (Anexo III/IV), Presumido, Lucro Real e Reforma Tributária (LC 214/2025).' },
  { num: '02B', name: 'Parâmetros CCT (VA / VT)', desc: 'Benefícios sindicais, dias úteis da escala, cesta básica e descontos legais.' },
  { num: '03', name: 'Encargos Sociais CLT', desc: 'Grupos A, B, C, D, E e F com incidência cumulativa e fator RAT × FAP.' },
  { num: '04', name: 'Quadro de Equipe', desc: 'Cargos, pisos salariais, escalas (5x2, 6x1, 12x36), insalubridade e noturno.' },
  { num: '05', name: 'Uniformes & EPIs (NR-06)', desc: 'Enxoval por função com vida útil em meses e rateio mensal automático.' },
  { num: '06', name: 'Materiais de Limpeza', desc: 'Insumos, químicos concentrados, diluição e consumo mensal por contrato.' },
  { num: '07', name: 'Máquinas & Equipamentos', desc: 'Depreciação linear e provisão de manutenção preventiva mensal.' },
  { num: '08', name: 'Descartáveis', desc: 'Papel toalha, sabonete, sacos de lixo e itens de reposição.' },
  { num: '09', name: 'Composição Mão de Obra', desc: 'Custo unitário exato por colaborador e por posto de trabalho.' },
  { num: '10', name: 'Extrato Oficial de Custos', desc: 'Consolidação completa nos 4 Montantes (A, B, C e D) + Impostos.' },
  { num: '11', name: 'Resumo Comercial & D.R.E.', desc: 'Preço final de venda, margem líquida mensal/anual e D.R.E. executiva.' },
];

const FAQS = [
  {
    q: 'A planilha é desbloqueada? Posso editar fórmulas e colocar minha logo?',
    a: 'Sim, 100% desbloqueada e sem macros travadas. Todas as fórmulas são abertas em Excel nativo (.xlsx), permitindo personalizar sua logomarca, sindicatos (CCT), pisos salariais e alíquotas para quantos contratos quiser.',
  },
  {
    q: 'Ela já calcula a Reforma Tributária (IBS e CBS)?',
    a: 'Sim! Na Aba 02 você alterna com um clique entre o regime atual (PIS/COFINS + ISS), Transição da Reforma (CBS + ISS) e IVA Dual Pleno (CBS + IBS), seguindo a LC 214/2025 com cálculo por dentro e por fora.',
  },
  {
    q: 'Serve para quais segmentos de serviços?',
    a: 'Limpeza e conservação, portaria e controle de acesso, recepção, zeladoria, jardinagem, manutenção predial, copa, apoio administrativo e terceirização de mão de obra em geral (contratos privados e licitações).',
  },
  {
    q: 'Como recebo o arquivo após a compra?',
    a: 'A entrega é imediata e automática pela Hotmart. Assim que o Pix ou cartão é aprovado, você recebe no seu e-mail o link para baixar a Planilha FPV Completa (.xlsx) e o Manual de Operação e Expansão (PDF).',
  },
  {
    q: 'Preciso pagar mensalidade?',
    a: 'Não! Pagamento único de R$ 47,00 com acesso vitalício ao arquivo para usar em todos os seus orçamentos e contratos, sem limites. E você ainda conta com garantia incondicional de 7 dias.',
  },
];

function PrimaryCtaButton({
  href,
  onClick,
  label,
  fullWidth = false,
}: {
  href: string;
  onClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  label: string;
  fullWidth?: boolean;
}) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`group inline-flex items-center justify-center gap-2.5 bg-[#16C469] hover:bg-[#22D678] text-[#03140A] font-extrabold uppercase tracking-[0.07em] px-8 py-4 text-xs sm:text-sm rounded-lg shadow-[0_0_32px_rgba(22,196,105,0.28)] hover:shadow-[0_0_44px_rgba(22,196,105,0.46)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      <span>{label}</span>
      <ArrowRight className="w-4 h-4 stroke-[2.5] shrink-0 group-hover:translate-x-0.5 transition-transform duration-300" />
    </a>
  );
}

export default function PlanilhaLandingPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHoveringCarousel, setIsHoveringCarousel] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const touchStartX = useRef<number | null>(null);

  const currentPreview = PREVIEW_TABS[activeIndex] || PREVIEW_TABS[0];

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + PREVIEW_TABS.length) % PREVIEW_TABS.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % PREVIEW_TABS.length);
  };

  useEffect(() => {
    if (!isAutoPlaying || isHoveringCarousel || lightboxOpen) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PREVIEW_TABS.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [isAutoPlaying, isHoveringCarousel, lightboxOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const handleCheckoutClick = (ctaId: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackHotmartCheckoutClick({
      ctaId,
      productId: 'planilha_fpv_47',
      productName: 'Planilha FPV Completa 12 Abas + Manual de Operação (SmartBid)',
      value: 47,
    });

    if (!HOTMART_PLANILHA_47_URL) {
      // Enquanto o checkout da Hotmart não está vinculado, rola até a oferta ou abre WhatsApp de liberação
      if (ctaId !== 'planilha_offer_card') {
        e.preventDefault();
        document.getElementById('oferta')?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const getCtaHref = (ctaId: string) => {
    if (HOTMART_PLANILHA_47_URL) {
      return buildHotmartCheckoutUrl(HOTMART_PLANILHA_47_URL, ctaId);
    }
    return ctaId === 'planilha_offer_card'
      ? 'https://wa.me/5541996672753?text=Ol%C3%A1!%20Quero%20adquirir%20a%20Planilha%20FPV%20Completa%2012%20Abas%20(R%24%2047).'
      : '#oferta';
  };

  return (
    <div className="min-h-screen bg-[#02040D] text-white selection:bg-[#16C469]/30 selection:text-white">
      {/* Topbar Minimalista */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#02040D]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#16C469]/15 border border-[#16C469]/40">
              <FileSpreadsheet className="h-4 w-4 text-[#16C469]" />
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-tight text-white">SmartBid</span>
              <span className="ml-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D8AC69]">
                Planilha FPV
              </span>
            </div>
          </div>

          <a
            href={getCtaHref('planilha_topbar')}
            onClick={handleCheckoutClick('planilha_topbar')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16C469] hover:bg-[#22D678] px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#03140A] transition-colors"
          >
            <span>Baixar · R$ 47</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {/* HERO — Foco 100% na Planilha FPV 12 Abas */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(22, 196, 105, 0.22), transparent 70%)',
          }}
        />
        <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-12 text-center sm:px-6 sm:pt-18 sm:pb-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D8AC69]/40 bg-[#D8AC69]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#F0CE99]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16C469]" />
            Excel 100% Desbloqueado · Pronta para a Reforma Tributária (IBS & CBS)
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl">
            Precifique contratos de{' '}
            <span className="text-[#F0CE99]">limpeza, portaria e facilities</span> em 3 minutos —{' '}
            <span className="text-[#16C469]">sem perder margem</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Preencha apenas as <strong className="text-[#FACC15]">células amarelas</strong>. A{' '}
            <strong className="text-white">Planilha FPV Completa (12 Abas)</strong> calcula sozinha
            os 6 grupos de encargos CLT, benefícios da CCT, uniformes, insumos, impostos por dentro
            e <strong className="text-white">IBS/CBS por fora</strong>, entregando o preço exato por
            posto e a <strong className="text-[#16C469]">D.R.E. real do seu lucro</strong>.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <PrimaryCtaButton
              href={getCtaHref('planilha_hero')}
              onClick={handleCheckoutClick('planilha_hero')}
              label="Quero baixar a Planilha FPV agora · R$ 47"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#16C469]" /> Pagamento único (vitalícia)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#16C469]" /> Entrega imediata no e-mail
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#16C469]" /> Manual de Operação (PDF) incluso
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16C469]" /> Garantia de 7 dias
            </span>
          </div>
        </div>
      </section>

      {/* GALERIA INTERATIVA — VEJA A PLANILHA POR DENTRO */}
      <section className="border-b border-white/10 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D8AC69]">
              PROVA VISUAL · PRINTS REAIS DO EXCEL
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Veja a Planilha FPV 12 Abas <span className="text-[#16C469]">por dentro</span>
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400">
              Clique nas abas abaixo para inspecionar as telas reais que você vai receber ao baixar o
              arquivo `.xlsx`.
            </p>
          </div>

          {/* Seletor de Abas */}
          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {PREVIEW_TABS.map((tab, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setIsAutoPlaying(false);
                  }}
                  className={`rounded-xl border px-4 py-3 text-left transition-all ${
                    active
                      ? 'border-[#16C469] bg-[#16C469]/12 shadow-[0_0_24px_rgba(22,196,105,0.18)]'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <div
                    className={`text-[10px] font-extrabold uppercase tracking-[0.16em] ${
                      active ? 'text-[#16C469]' : 'text-[#D8AC69]'
                    }`}
                  >
                    {tab.badge}
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-white sm:text-sm">{tab.label}</div>
                </button>
              );
            })}
          </div>

          {/* Carrossel do Print */}
          <div
            className="mt-6 overflow-hidden rounded-2xl border border-white/15 bg-[#080D1B] shadow-2xl"
            onMouseEnter={() => setIsHoveringCarousel(true)}
            onMouseLeave={() => setIsHoveringCarousel(false)}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const diff = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
              if (Math.abs(diff) > 40) {
                setIsAutoPlaying(false);
                if (diff > 0) goPrev();
                else goNext();
              }
              touchStartX.current = null;
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#16C469]/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#16C469]">
                    {activeIndex + 1} / {PREVIEW_TABS.length}
                  </span>
                  <span className="text-sm font-extrabold text-white sm:text-base">
                    {currentPreview.title}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{currentPreview.caption}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((p) => !p)}
                  title={isAutoPlaying ? 'Pausar carrossel' : 'Retomar carrossel'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10"
                >
                  {isAutoPlaying ? (
                    <Pause className="h-3.5 w-3.5 text-[#D8AC69]" />
                  ) : (
                    <Play className="h-3.5 w-3.5 text-[#16C469]" />
                  )}
                  <span className="hidden sm:inline">{isAutoPlaying ? 'Pausar' : 'Auto'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  <ZoomIn className="h-3.5 w-3.5 text-[#16C469]" />
                  Ampliar tela
                </button>
              </div>
            </div>

            <div className="relative bg-white p-2 sm:p-4">
              {/* Seta Esquerda */}
              <button
                type="button"
                aria-label="Aba anterior"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsAutoPlaying(false);
                  goPrev();
                }}
                className="absolute left-3 top-1/2 z-10 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#02040D]/85 text-white shadow-xl backdrop-blur hover:bg-[#16C469] hover:text-[#03140A] transition-colors sm:left-5 sm:h-12 sm:w-12"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>

              {/* Seta Direita */}
              <button
                type="button"
                aria-label="Próxima aba"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsAutoPlaying(false);
                  goNext();
                }}
                className="absolute right-3 top-1/2 z-10 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#02040D]/85 text-white shadow-xl backdrop-blur hover:bg-[#16C469] hover:text-[#03140A] transition-colors sm:right-5 sm:h-12 sm:w-12"
              >
                <ChevronRight className="h-6 w-6" />
              </button>

              <div
                className="cursor-zoom-in"
                onClick={() => setLightboxOpen(true)}
              >
                <img
                  key={currentPreview.id}
                  src={currentPreview.img}
                  alt={currentPreview.title}
                  className="mx-auto w-full rounded-lg border border-slate-200 object-contain transition-opacity duration-300"
                />
              </div>
            </div>

            {/* Barra Inferior do Carrossel (Dots + Prev/Next) */}
            <div className="flex items-center justify-between border-t border-white/10 bg-[#060A15] px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  setIsAutoPlaying(false);
                  goPrev();
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4 text-[#D8AC69]" />
                Anterior
              </button>

              <div className="flex items-center gap-2">
                {PREVIEW_TABS.map((tab, idx) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-label={`Ir para ${tab.label}`}
                    onClick={() => {
                      setActiveIndex(idx);
                      setIsAutoPlaying(false);
                    }}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === activeIndex
                        ? 'w-8 bg-[#16C469]'
                        : 'w-2.5 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsAutoPlaying(false);
                  goNext();
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white"
              >
                Próxima
                <ChevronRight className="h-4 w-4 text-[#D8AC69]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* COMPARATIVO DIRETO */}
      <section className="border-b border-white/10 py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-rose-500/35 bg-rose-950/15 p-6 sm:p-8">
              <div className="text-xs font-extrabold uppercase tracking-[0.16em] text-rose-400">
                ❌ Planilha Remendada / Fator K Chutado
              </div>
              <ul className="mt-5 space-y-3 text-sm text-slate-300">
                {[
                  'Fórmulas quebradas (#REF!) quando muda a escala ou insalubridade',
                  'Esquece repositor de férias, cobertura de faltas e incidência do Grupo F',
                  'Não calcula IBS e CBS por fora (Reforma Tributária LC 214/2025)',
                  'Mistura Simples Anexo III com Anexo IV (erro de 20% de INSS Patronal)',
                  'Você só descobre que teve prejuízo meses depois, com o caixa negativo',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#16C469]/45 bg-[#16C469]/[0.06] p-6 sm:p-8">
              <div className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#16C469]">
                ✅ Planilha FPV Completa SmartBid (12 Abas)
              </div>
              <ul className="mt-5 space-y-3 text-sm text-slate-200">
                {[
                  'Você só preenche as células amarelas — o resto atualiza na hora',
                  '6 grupos de encargos CLT (A–F) no padrão oficial da IN 05/2017',
                  'Motor tributário pronto para Reforma 2027 (Simples, Presumido, Real + IBS/CBS)',
                  'Calcula uniformes, EPIs, materiais, máquinas depreciadas e descartáveis',
                  'D.R.E. executiva pronta mostrando seu lucro líquido real antes de enviar',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16C469]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* AS 12 ABAS INTERLIGADAS */}
      <section className="border-b border-white/10 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D8AC69]">
              ARQUITETURA COMPLETA
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              O que vem dentro das <span className="text-[#F0CE99]">12 Abas Conectadas</span>
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TWELVE_TABS.map((aba) => (
              <div
                key={aba.num}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-5 hover:border-[#D8AC69]/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="rounded-md bg-[#D8AC69]/15 px-2.5 py-1 text-[11px] font-extrabold text-[#F0CE99]">
                    ABA {aba.num}
                  </span>
                  <h3 className="text-sm font-extrabold text-white">{aba.name}</h3>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{aba.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* OFERTA — R$ 47,00 PAGAMENTO ÚNICO */}
      <section id="oferta" className="border-b border-white/10 py-16 sm:py-24">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border-2 border-[#16C469]/60 bg-gradient-to-b from-[#0A1812] to-[#050811] p-7 shadow-[0_24px_80px_rgba(22,196,105,0.18)] sm:p-10">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#16C469]/15 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#16C469]">
                Download Imediato · Acesso Vitalício
              </div>

              <h2 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
                Planilha FPV Completa 12 Abas + Manual
              </h2>

              <ul className="mt-6 space-y-2.5 text-left text-sm text-slate-200">
                {[
                  'Planilha-Sistema FPV Completa 12 Abas (.xlsx — 100% desbloqueada)',
                  'Motor Tributário completo: Simples (III/IV), Presumido, Real + IBS & CBS',
                  '6 Grupos de Encargos CLT (A–F) + Escalas 5x2, 6x1 e 12x36',
                  'Extrato Oficial FPV + D.R.E. Executiva automática',
                  'Manual de Operação e Expansão em PDF passo a passo',
                  'Uso ilimitado para quantos clientes e licitações quiser',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16C469]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 rounded-2xl border border-white/10 bg-black/40 p-5">
                <div className="text-xs font-semibold text-slate-400 line-through">
                  De R$ 147,00 por apenas
                </div>
                <div className="mt-1 flex items-baseline justify-center gap-1">
                  <span className="text-lg font-bold text-[#16C469]">R$</span>
                  <span className="text-5xl font-black tracking-tight text-white">47</span>
                  <span className="text-xl font-extrabold text-slate-300">,00</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-[#F0CE99]">
                  Pagamento único · Sem mensalidade · Pix ou Cartão
                </div>
              </div>

              <div className="mt-6">
                <PrimaryCtaButton
                  href={getCtaHref('planilha_offer_card')}
                  onClick={handleCheckoutClick('planilha_offer_card')}
                  label="Baixar Planilha FPV Agora"
                  fullWidth
                />
              </div>

              <div className="mt-4 flex items-center justify-center gap-4 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3.5 w-3.5 text-[#16C469]" /> Compra 100% Segura (Hotmart)
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#16C469]" /> 7 dias de garantia
                </span>
              </div>
            </div>
          </div>

          {/* Ponte discreta pro Academy */}
          <div className="mt-6 text-center text-xs text-slate-400">
            Quer também as 23 videoaulas completas + 30 dias VIP do Software SmartBid Hub?{' '}
            <Link href="/academy" className="font-bold text-[#F0CE99] underline underline-offset-4">
              Conheça o SmartBid Academy
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D8AC69]">
              DÚVIDAS FREQUENTES
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
              Perguntas rápidas antes de baixar
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#D8AC69] transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="border-t border-white/10 px-5 py-4 text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="border-t border-white/10 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-5xl px-4">
          <p>© {new Date().getFullYear()} SmartBid Hub · Silva Consultoria Empresarial LTDA</p>
          <div className="mt-2 flex items-center justify-center gap-4">
            <Link href="/privacidade" className="hover:text-slate-300">
              Privacidade
            </Link>
            <Link href="/termos" className="hover:text-slate-300">
              Termos de Uso
            </Link>
          </div>
        </div>
      </footer>

      {/* Lightbox de Zoom com Carrossel */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-h-[92vh] max-w-6xl overflow-auto rounded-2xl border border-white/20 bg-white p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-2">
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-extrabold text-emerald-800">
                  {activeIndex + 1} / {PREVIEW_TABS.length}
                </span>
                <span className="text-xs font-extrabold text-slate-900 sm:text-sm">
                  {currentPreview.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  className="rounded-lg bg-slate-100 p-1.5 text-slate-900 hover:bg-slate-200"
                  aria-label="Anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="rounded-lg bg-slate-100 p-1.5 text-slate-900 hover:bg-slate-200"
                  aria-label="Próxima"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="rounded-lg bg-slate-900 p-1.5 text-white hover:bg-slate-700"
                  aria-label="Fechar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <img src={currentPreview.img} alt={currentPreview.title} className="w-full rounded-lg" />
          </div>
        </div>
      )}
    </div>
  );
}
