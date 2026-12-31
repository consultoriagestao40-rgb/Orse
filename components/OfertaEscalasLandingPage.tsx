'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Lock,
  Moon,
  Pause,
  Play,
  ShieldCheck,
  Smartphone,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  buildHotmartCheckoutUrl,
  trackHotmartCheckoutClick,
} from '@/lib/academyCheckout';
import '@/components/academy/academy.css';

/**
 * URL oficial do Checkout da Hotmart para o Simulador de Escalas 5x2 (R$ 67,00 — Acesso 12 Meses).
 */
const HOTMART_SIMULADOR_ESCALAS_67_URL =
  process.env.NEXT_PUBLIC_HOTMART_ESCALAS_67_URL || 'https://pay.hotmart.com/L109232101I';

/**
 * Vídeo real de demonstração do Simulador (16:9).
 */
const DEMO_VIDEO_URL =
  process.env.NEXT_PUBLIC_ESCALAS_DEMO_VIDEO_URL || '/videos/demo-simulador-escalas.mp4?v=unidade2';
const DEMO_VIDEO_POSTER = '/images/poster-simulador-escalas.jpg';

const TARGET_SECTORS = [
  '🏭 Indústrias',
  '🛒 Supermercados',
  '🏪 Varejo',
  '🚚 Logística',
  '🏥 Clínicas',
  '🍽️ Restaurantes',
  '🏢 Serviços',
  '👥 RH / DP',
];

const SIMULATOR_PREVIEWS = [
  {
    id: 'noturno',
    badge: 'SLIDE 01 · HORA NOTURNA REDUZIDA',
    label: '22:00 → 06:21',
    title: 'Close no cálculo da Hora Noturna Reduzida pós-05h (22:00 → 06:21 · -1h03 not.)',
    caption:
      'Informe entrada, intervalo e jornada 5x2 (42h · EC 141/2026) — o motor CLT calcula automaticamente a saída exata às 06:21 (+1d) evitando hora extra oculta e passivo trabalhista.',
    img: '/escalas/zoom-noturno.jpg',
    fullImg: '/escalas/preview-noturno.jpg',
  },
  {
    id: 'grade',
    badge: 'SLIDE 02 · GRADE MENSAL 5x2 (42H)',
    label: 'Domingos & [FA]/[AT]',
    title: 'Close na Grade Mensal 5x2 (42h): folgas alternadas, "Todos c/ Dom OK", [FA] e [AT]',
    caption:
      'Múltiplos turnos na mesma unidade ou setor, rodízio automático de domingos e botões de 1 clique para Trocar Folga, Lançar Falta [FA] e Lançar Atestado [AT].',
    img: '/escalas/zoom-grade.jpg',
    fullImg: '/escalas/preview-grade.jpg',
  },
  {
    id: 'export',
    badge: 'SLIDE 03 · EXPORTAÇÃO EXCEL & PDF',
    label: 'Excel & PDF Prontos',
    title: 'Exportação em Excel (.xlsx) e PDF (.pdf) com o nome da sua empresa',
    caption:
      'Personalize "Sua Empresa" e "Unidade / Setor" e baixe em 1 clique o PDF limpo e a planilha Excel prontos para imprimir ou mandar no WhatsApp da equipe.',
    img: '/escalas/zoom-export.jpg',
    fullImg: '/escalas/preview-export.jpg',
  },
] as const;

const CORE_PILLARS = [
  {
    icon: CalendarClock,
    badge: 'GANCHO 01 · EC 141/2026',
    title: 'Nova Escala 5x2 (42h) + Rodízio Automático de Folgas e Domingos',
    description:
      'Simule instantaneamente a adaptação para a Nova Escala 5x2 (42h/sem, 40h ou 36h) e 12x36 com o fim da 6x1. O motor distribui automaticamente as folgas nos dias permitidos (ex.: Sex/Sáb/Dom) garantindo folga no domingo e limite máximo de dias seguidos.',
    bullets: [
      'Presets prontos: Nova 5x2 (42h · EC 141/2026), 5x2 (40h / 36h) e 12x36',
      'Garantia automática de folga dominical (aviso visual "Todos c/ Dom OK")',
      'Com ou sem folguista automático conforme a necessidade da unidade',
    ],
  },
  {
    icon: Moon,
    badge: 'GANCHO 02 · ZERO PASSIVO CLT',
    title: 'Hora Noturna Reduzida (52m30s) + Prorrogação Pós-05h Automática',
    description:
      'Chega de errar o horário de saída no turno da madrugada e gerar horas extras ocultas na folha. Você digita a entrada e o intervalo — o simulador calcula a hora exata que o colaborador precisa sair com base na CLT e Súmula 60 do TST.',
    bullets: [
      'Exemplo real: 5x2 (42h) entrando às 22:00 c/ 1h int. → saída exata às 06:21 (+1d)',
      'Mostra o tempo real de relógio vs. ganho da hora reduzida noturna (-1h03 not.)',
      'Evita passivo trabalhista e estouro de orçamento no fechamento da folha',
    ],
  },
  {
    icon: FileSpreadsheet,
    badge: 'GANCHO 03 · OPERAÇÃO EM 1 CLIQUE',
    title: 'Grade Mensal Pronta, Falta [FA] / Atestado [AT] e Exportação Excel/PDF',
    description:
      'Gere o calendário completo do mês para quantos turnos, unidades ou setores precisar. Clique em qualquer dia da grade para lançar Falta [FA], Atestado [AT] ou ajuste manual, personalize com o nome da sua empresa e exporte na hora.',
    bullets: [
      'Lançamento em 1 clique: Trabalho [T], Folga [F], Falta [FA] e Atestado [AT]',
      'Múltiplos turnos, unidades e setores salvos no seu navegador (celular ou PC)',
      'Exportação profissional em Excel (.xlsx) e PDF (.pdf) com o nome da sua empresa',
    ],
  },
];

const FAQS = [
  {
    q: 'Como recebo acesso ao Simulador Web após a compra?',
    a: 'A liberação é 100% automática. No instante em que o Pix ou cartão é aprovado na Hotmart, seu e-mail já é liberado no sistema. Basta acessar smartbidhub.com.br/escalas com o mesmo e-mail da compra, criar sua senha pessoal em 10 segundos e começar a usar.',
  },
  {
    q: 'Funciona no celular e no computador? Preciso instalar algum programa?',
    a: 'Não precisa instalar nada. O simulador roda 100% na web (celular, tablet ou computador) e gera arquivos Excel (.xlsx) e PDF (.pdf) prontos para enviar no WhatsApp da equipe ou compartilhar com o RH e a diretoria.',
  },
  {
    q: 'O acesso de R$ 67,00 é mensalidade ou pagamento único?',
    a: 'Pagamento único de R$ 67,00 (equivale a R$ 5,58/mês) que garante 12 meses completos de acesso ilimitado, sem cobrança mensal recorrente, com garantia incondicional de 7 dias pela Hotmart.',
  },
  {
    q: 'Posso cadastrar várias unidades, lojas ou setores e colocar o nome da minha empresa?',
    a: 'Sim! Você pode criar quantas unidades, filiais, lojas ou setores quiser, com múltiplos turnos cada, e digitar o nome da sua empresa no campo "Sua Empresa" para personalizar o cabeçalho do Excel e do PDF.',
  },
  {
    q: 'Para quais tipos de empresa o Simulador funciona?',
    a: 'Para qualquer negócio que opere em turnos ou precise se adaptar ao fim da 6x1 (EC 141/2026): Indústrias, Supermercados, Varejo, Logística, Clínicas, Restaurantes, Serviços e equipes de RH/DP.',
  },
];

function PrimaryCtaButton({
  href,
  onClick,
  label,
  fullWidth = false,
  compactMobile = false,
}: {
  href: string;
  onClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  label: string;
  fullWidth?: boolean;
  compactMobile?: boolean;
}) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`group inline-flex items-center justify-center gap-2 bg-[#16C469] hover:bg-[#22D678] text-[#03140A] font-extrabold uppercase tracking-[0.06em] rounded-lg shadow-[0_0_32px_rgba(22,196,105,0.3)] hover:shadow-[0_0_44px_rgba(22,196,105,0.48)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 ${
        compactMobile ? 'px-5 py-3.5 text-xs sm:px-8 sm:py-4 sm:text-sm' : 'px-8 py-4 text-xs sm:text-sm'
      } ${fullWidth ? 'w-full' : ''}`}
    >
      <span>{label}</span>
      <ArrowRight className="w-4 h-4 stroke-[2.5] shrink-0 group-hover:translate-x-0.5 transition-transform duration-300" />
    </a>
  );
}

export default function OfertaEscalasLandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [playingDemo, setPlayingDemo] = useState(false);
  const [videoLoadError, setVideoLoadError] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHoveringCarousel, setIsHoveringCarousel] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const currentSlide = SIMULATOR_PREVIEWS[activeSlide] || SIMULATOR_PREVIEWS[0];
  const goPrevSlide = () =>
    setActiveSlide((prev) => (prev - 1 + SIMULATOR_PREVIEWS.length) % SIMULATOR_PREVIEWS.length);
  const goNextSlide = () =>
    setActiveSlide((prev) => (prev + 1) % SIMULATOR_PREVIEWS.length);

  useEffect(() => {
    if (!isAutoPlaying || isHoveringCarousel || lightboxOpen) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SIMULATOR_PREVIEWS.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [isAutoPlaying, isHoveringCarousel, lightboxOpen]);

  const isEmbedUrl =
    /youtube\.com|youtu\.be|vimeo\.com|pandavideo|vturb|heygen/i.test(DEMO_VIDEO_URL);

  const handleCheckoutClick =
    (ctaId: string) => () => {
      trackHotmartCheckoutClick({
        ctaId,
        productId: 'simulador_escalas_67',
        productName: 'Simulador Web de Carga Horária & Escala 5x2 (EC 141/2026) — Acesso 12 Meses',
        value: 67,
      });
    };

  const getCtaHref = (ctaId: string) =>
    buildHotmartCheckoutUrl(HOTMART_SIMULADOR_ESCALAS_67_URL, ctaId);

  return (
    <div className="min-h-screen bg-[#02040D] text-white selection:bg-[#16C469]/30 selection:text-white">
      {/* Topbar Compacta (otimizada para 390px) */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#02040D]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-3.5 py-2.5 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#16C469]/40 bg-[#16C469]/15 font-mono text-[11px] font-black text-[#16C469] sm:h-8 sm:w-8 sm:text-xs">
              SB
            </div>
            <div>
              <span className="text-xs font-extrabold tracking-tight text-white sm:text-sm">
                SmartBid
              </span>
              <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D8AC69] sm:text-[11px]">
                Escala 5x2
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/escalas"
              className="hidden text-xs font-semibold text-slate-300 hover:text-white sm:inline"
            >
              Já sou cliente
            </Link>
            <a
              href={getCtaHref('escalas_topbar')}
              onClick={handleCheckoutClick('escalas_topbar')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16C469] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#03140A] transition-colors hover:bg-[#22D678] sm:px-4 sm:py-2"
            >
              <span>Liberar · R$ 67</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* HERO — Primeira dobra mobile 390x844 (Headline + Vídeo + Botão Verde sem rolar) */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(22, 196, 105, 0.22), transparent 70%)',
          }}
        />
        <div className="relative mx-auto max-w-5xl px-3.5 pb-7 pt-3 text-center sm:px-6 sm:pb-16 sm:pt-12">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8AC69]/40 bg-[#D8AC69]/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F0CE99] sm:px-4 sm:py-1.5 sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16C469]" />
            Fim da 6x1 • Nova Escala 5x2 (EC 141/2026)
          </div>

          <h1 className="mx-auto mt-2.5 max-w-4xl text-[22px] font-extrabold leading-[1.14] tracking-tight text-white sm:mt-5 sm:text-5xl">
            Reorganize sua <span className="text-[#F0CE99]">Escala 5x2 (42h)</span> e a{' '}
            <span className="text-[#16C469]">saída noturna exata</span> em 1 clique
          </h1>

          <p className="mx-auto mt-2 max-w-2xl text-[12px] leading-snug text-slate-300 sm:mt-4 sm:text-base sm:leading-relaxed">
            Calcula <strong className="text-[#16C469]">Hora Noturna Reduzida + pós-05h</strong> (
            <span className="font-mono font-bold text-white">22:00 → 06:21</span>), gera a grade do
            mês com domingos, <strong className="text-white">Falta [FA]</strong>,{' '}
            <strong className="text-white">Atestado [AT]</strong> e exporta{' '}
            <strong className="text-white">Excel e PDF</strong>.
          </p>

          {/* Player de Vídeo Real 16:9 */}
          <div className="mx-auto mt-3 max-w-3xl sm:mt-6">
            <div className="overflow-hidden rounded-xl border-2 border-[#16C469]/60 bg-[#060A15] shadow-[0_18px_60px_rgba(22,196,105,0.2)] sm:rounded-2xl">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#080E1E] px-3 py-1.5 text-left sm:px-4 sm:py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#16C469]" />
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#F0CE99] sm:text-[11px]">
                    DEMO REAL DO SIMULADOR (1MIN30)
                  </span>
                </div>
                <span className="rounded border border-[#16C469]/40 bg-[#16C469]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#34d399] sm:px-2 sm:text-[10px]">
                  22:00 → 06:21 • Excel & PDF
                </span>
              </div>

              <div className="relative aspect-video w-full bg-[#02040D]">
                {playingDemo && !videoLoadError ? (
                  isEmbedUrl ? (
                    <iframe
                      src={DEMO_VIDEO_URL}
                      title="Demonstração Real — Simulador Web de Escala 5x2 (EC 141/2026)"
                      className="h-full w-full border-0"
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      src={DEMO_VIDEO_URL}
                      poster={DEMO_VIDEO_POSTER}
                      controls
                      autoPlay
                      playsInline
                      onError={() => setVideoLoadError(true)}
                      className="h-full w-full bg-black object-contain"
                    />
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setVideoLoadError(false);
                      setPlayingDemo(true);
                    }}
                    className="group relative flex h-full w-full flex-col items-center justify-center overflow-hidden text-center focus:outline-none"
                  >
                    <img
                      src={DEMO_VIDEO_POSTER}
                      alt="Prévia do Simulador Web de Carga Horária & Escala 5x2 (EC 141/2026)"
                      className="absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 45%, rgba(2,4,13,0.42) 0%, rgba(2,4,13,0.92) 85%)',
                      }}
                    />

                    <div className="relative z-10 flex flex-col items-center px-3">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#16C469] bg-[#16C469] text-[#03140A] shadow-[0_0_36px_rgba(22,196,105,0.6)] transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20">
                        <Play className="ml-1 h-7 w-7 fill-current sm:h-9 sm:w-9" />
                      </div>
                      <div className="mt-2.5 text-xs font-extrabold text-white sm:mt-4 sm:text-base">
                        {videoLoadError
                          ? 'Vídeo demonstrativo sendo atualizado — confira os prints abaixo'
                          : 'Assistir demonstração real do Simulador (1min30)'}
                      </div>
                      <div className="mt-1 hidden flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-slate-300 sm:flex">
                        <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[#34d399]">
                          22:00 → 06:21 (+1d)
                        </span>
                        <span className="rounded bg-white/10 px-2 py-0.5">
                          Grade Mensal 5x2 (EC 141)
                        </span>
                        <span className="rounded bg-white/10 px-2 py-0.5">
                          Exportação Excel & PDF
                        </span>
                      </div>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Botão Verde Principal — visível na primeira tela do celular 390x844 */}
          <div className="mt-3.5 flex flex-col items-center justify-center sm:mt-7">
            <PrimaryCtaButton
              href={getCtaHref('escalas_hero')}
              onClick={handleCheckoutClick('escalas_hero')}
              label="Liberar Simulador por 12 Meses · R$ 67"
              fullWidth
              compactMobile
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-slate-400 sm:mt-4 sm:gap-x-6 sm:text-xs">
            <span className="inline-flex items-center gap-1">
              <Check className="h-3.5 w-3.5 text-[#16C469]" /> Equivale a R$ 5,58/mês
            </span>
            <span className="inline-flex items-center gap-1">
              <Smartphone className="h-3.5 w-3.5 text-[#16C469]" /> Celular & PC
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16C469]" /> Garantia 7 dias Hotmart
            </span>
          </div>
        </div>
      </section>

      {/* FAIXA VISUAL — INDICADO PARA (TODOS OS SETORES) */}
      <section className="border-b border-white/10 bg-[#060A15] py-5 sm:py-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#D8AC69]">
              INDICADO PARA QUALQUER OPERAÇÃO COM TURNOS:
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {TARGET_SECTORS.map((sector) => (
                <span
                  key={sector}
                  className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-bold text-slate-100"
                >
                  {sector}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CARROSSEL INTERATIVO DE 3 PRINTS EM ZOOM (LOGO ABAIXO DA DOBRA PRINCIPAL) */}
      <section className="border-b border-white/10 py-12 sm:py-18">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D8AC69]">
              PRINTS AMPLIADOS • LEGÍVEL NO CELULAR
            </div>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Veja o Simulador de perto <span className="text-[#16C469]">em 3 telas reais</span>
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-xs text-slate-400 sm:text-sm">
              Deslize no celular ou toque nas abas para ver o close da hora noturna (`22:00 → 06:21`),
              a grade mensal 5x2 com `[FA]`/`[AT]` e a exportação em Excel e PDF.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
            {SIMULATOR_PREVIEWS.map((slide, idx) => {
              const active = idx === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => {
                    setActiveSlide(idx);
                    setIsAutoPlaying(false);
                  }}
                  className={`rounded-xl border px-2.5 py-2.5 text-left transition-all sm:px-4 sm:py-3 ${
                    active
                      ? 'border-[#16C469] bg-[#16C469]/12 shadow-[0_0_24px_rgba(22,196,105,0.18)]'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <div
                    className={`text-[9px] font-extrabold uppercase tracking-[0.14em] sm:text-[10px] ${
                      active ? 'text-[#16C469]' : 'text-[#D8AC69]'
                    }`}
                  >
                    SLIDE 0{idx + 1}
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-white sm:text-sm">
                    {slide.label}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className="mt-4 overflow-hidden rounded-2xl border border-white/15 bg-[#080D1B] shadow-2xl"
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
                if (diff > 0) goPrevSlide();
                else goNextSlide();
              }
              touchStartX.current = null;
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 px-4 py-3 sm:px-5 sm:py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#16C469]/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#16C469]">
                    {activeSlide + 1} / {SIMULATOR_PREVIEWS.length}
                  </span>
                  <span className="text-xs font-extrabold text-white sm:text-base">
                    {currentSlide.title}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">{currentSlide.caption}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((p) => !p)}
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
                  Tela cheia
                </button>
              </div>
            </div>

            <div className="relative bg-white p-1.5 sm:p-3">
              <button
                type="button"
                aria-label="Slide anterior"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsAutoPlaying(false);
                  goPrevSlide();
                }}
                className="absolute left-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#02040D]/85 text-white shadow-xl backdrop-blur transition-colors hover:bg-[#16C469] hover:text-[#03140A] sm:left-4 sm:h-11 sm:w-11"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                aria-label="Próximo slide"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsAutoPlaying(false);
                  goNextSlide();
                }}
                className="absolute right-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#02040D]/85 text-white shadow-xl backdrop-blur transition-colors hover:bg-[#16C469] hover:text-[#03140A] sm:right-4 sm:h-11 sm:w-11"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div className="cursor-zoom-in" onClick={() => setLightboxOpen(true)}>
                <img
                  key={currentSlide.id}
                  src={currentSlide.img}
                  alt={currentSlide.title}
                  className="mx-auto w-full rounded-lg border border-slate-200 object-contain"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 bg-[#060A15] px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => {
                  setIsAutoPlaying(false);
                  goPrevSlide();
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4 text-[#D8AC69]" />
                Anterior
              </button>

              <div className="flex items-center gap-2">
                {SIMULATOR_PREVIEWS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Ir para ${s.label}`}
                    onClick={() => {
                      setActiveSlide(idx);
                      setIsAutoPlaying(false);
                    }}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === activeSlide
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
                  goNextSlide();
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

      {/* OS 3 GANCHOS PRINCIPAIS */}
      <section className="border-b border-white/10 py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D8AC69]">
              POR QUE O SIMULADOR ECONOMIZA HORAS E EVITA PROCESSOS
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Tudo que sua operação precisa em <span className="text-[#16C469]">3 pilares</span>
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {CORE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.badge}
                  className="flex flex-col rounded-2xl border border-white/12 bg-white/[0.03] p-6 transition-colors hover:border-[#16C469]/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D8AC69]">
                      {pillar.badge}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#16C469]/35 bg-[#16C469]/12">
                      <Icon className="h-4 w-4 text-[#16C469]" />
                    </div>
                  </div>

                  <h3 className="mt-4 text-lg font-extrabold leading-snug text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {pillar.description}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs text-slate-200">
                    {pillar.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16C469]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* COMPARATIVO DIRETO */}
      <section className="border-b border-white/10 py-14 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-rose-500/35 bg-rose-950/15 p-6 sm:p-8">
              <div className="text-xs font-extrabold uppercase tracking-[0.16em] text-rose-400">
                ❌ Escala Manual no Excel / Papel
              </div>
              <ul className="mt-5 space-y-3 text-sm text-slate-300">
                {[
                  'Horas perdidas ajustando folgas de cada colaborador no calendário',
                  'Erro de cálculo na hora noturna reduzida (52m30s) e pós-05h gerando hora extra oculta',
                  'Esquece folga no domingo e estoura o limite de dias consecutivos trabalhados',
                  'Dificuldade para registrar Falta [FA] e Atestado [AT] sem bagunçar a escala',
                  'Relatório despadronizado na hora de enviar para o RH, diretoria ou gestores',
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
                ✅ Simulador Web SmartBid (EC 141/2026)
              </div>
              <ul className="mt-5 space-y-3 text-sm text-slate-200">
                {[
                  'Grade mensal completa montada automaticamente em 1 clique',
                  'Saída noturna exata calculada pelo motor CLT (ex.: 22:00 → 06:21)',
                  'Rodízio automático de domingos e controle de dias seguidos',
                  'Clique no dia para lançar [T], [F], [FA] Falta ou [AT] Atestado na hora',
                  'Exportação limpa em Excel (.xlsx) e PDF (.pdf) com o nome da sua empresa',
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

      {/* OFERTA — R$ 67,00 ACESSO 12 MESES + ANCORAGEM R$ 5,58/MÊS */}
      <section id="oferta" className="border-b border-white/10 py-14 sm:py-22">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border-2 border-[#16C469]/60 bg-gradient-to-b from-[#0A1812] to-[#050811] p-6 shadow-[0_24px_80px_rgba(22,196,105,0.18)] sm:p-10">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#16C469]/15 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#16C469]">
                Liberação Imediata por E-mail · 12 Meses de Acesso
              </div>

              <h2 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
                Simulador Web de Carga Horária & Escala 5x2 (EC 141/2026)
              </h2>

              <ul className="mt-6 space-y-2.5 text-left text-sm text-slate-200">
                {[
                  'Acesso completo por 12 meses (sem mensalidade)',
                  'Escalas adaptadas ao fim da 6x1: Nova 5x2 (42h · EC 141/2026), 40h, 36h e 12x36',
                  'Cálculo automático de Hora Noturna Reduzida (52m30s) + pós-05h',
                  'Grade mensal automática + lançamento de Falta [FA] e Atestado [AT]',
                  'Múltiplos turnos, unidades e setores com campo "Sua Empresa"',
                  'Exportação ilimitada em Excel (.xlsx) e PDF (.pdf) no celular ou PC',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16C469]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 rounded-2xl border border-[#16C469]/35 bg-black/50 p-5">
                <div className="text-xs font-semibold text-slate-400 line-through">
                  De R$ 197,00 por apenas
                </div>
                <div className="mt-1 flex items-baseline justify-center gap-1">
                  <span className="text-lg font-bold text-[#16C469]">R$</span>
                  <span className="text-5xl font-black tracking-tight text-white">67</span>
                  <span className="text-xl font-extrabold text-slate-300">,00</span>
                </div>
                <div className="mt-2 inline-block rounded-lg border border-[#16C469]/35 bg-[#16C469]/12 px-3 py-1.5 text-xs font-extrabold text-[#34d399]">
                  Equivale a R$ 5,58/mês (menos que 1 hora extra calculada errada)
                </div>
                <div className="mt-2 text-[11px] font-semibold text-[#F0CE99]">
                  Pagamento único · Acesso 12 meses · Pix ou Cartão
                </div>
              </div>

              <div className="mt-6">
                <PrimaryCtaButton
                  href={getCtaHref('escalas_offer_card')}
                  onClick={handleCheckoutClick('escalas_offer_card')}
                  label="Liberar Simulador por 12 Meses · R$ 67"
                  fullWidth
                />
              </div>

              {/* Selos de Confiança */}
              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-bold text-slate-200">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#16C469]" />
                  <span>Garantia 7 dias Hotmart</span>
                </div>
                <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-bold text-slate-200">
                  <Clock className="h-4 w-4 shrink-0 text-[#D8AC69]" />
                  <span>Acesso Imediato em /escalas</span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <Lock className="h-3.5 w-3.5 text-[#16C469]" />
                <span>Pagamento 100% seguro processado pela Hotmart</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D8AC69]">
              DÚVIDAS FREQUENTES
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
              Perguntas rápidas antes de liberar seu acesso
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

      {/* Lightbox de Zoom (abre a tela inteira em HD) */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-h-[92vh] max-w-6xl overflow-auto rounded-2xl border border-white/20 bg-[#080D1B] p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-2">
              <span className="text-xs font-extrabold text-white sm:text-sm">
                {currentSlide.title}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrevSlide}
                  className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNextSlide}
                  className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="rounded-lg bg-[#16C469] p-1.5 text-[#03140A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <img
              src={currentSlide.fullImg}
              alt={currentSlide.title}
              className="w-full rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
