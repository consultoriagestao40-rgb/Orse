'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  FileText,
  Lock,
  Moon,
  Play,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  buildHotmartCheckoutUrl,
  trackHotmartCheckoutClick,
} from '@/lib/academyCheckout';
import '@/components/academy/academy.css';

/**
 * URL oficial do Checkout da Hotmart para o Simulador de Escalas 5x2 (R$ 67,00 — Acesso 12 Meses).
 * Substitua pela URL `https://pay.hotmart.com/...` assim que cadastrar o produto na Hotmart
 * (ou configure via variável NEXT_PUBLIC_HOTMART_ESCALAS_67_URL na Vercel).
 */
const HOTMART_SIMULADOR_ESCALAS_67_URL =
  process.env.NEXT_PUBLIC_HOTMART_ESCALAS_67_URL || '';

/**
 * Caminho ou URL do vídeo real de demonstração do Simulador (16:9).
 * Suba o arquivo em `public/videos/demo-simulador-escalas.mp4` ou informe uma URL externa
 * em NEXT_PUBLIC_ESCALAS_DEMO_VIDEO_URL (ex.: Vimeo/YouTube/MP4 hospedado).
 */
const DEMO_VIDEO_URL =
  process.env.NEXT_PUBLIC_ESCALAS_DEMO_VIDEO_URL || '/videos/demo-simulador-escalas.mp4?v=unidade2';
const DEMO_VIDEO_POSTER = '/images/poster-simulador-escalas.jpg';

const CORE_PILLARS = [
  {
    icon: CalendarClock,
    badge: 'GANCHO 01 · EC 141/2026',
    title: 'Nova Escala 5x2 (42h) + Rodízio Automático de Folgas e Domingos',
    description:
      'Simule instantaneamente a transição da 6x1 para a Nova Escala 5x2 (42h/sem, 40h ou 36h), 6x1 tradicional ou 12x36. O motor distribui automaticamente as folgas nos dias permitidos (ex.: Sex/Sáb/Dom) garantindo folga no domingo e limite máximo de dias seguidos.',
    bullets: [
      'Presets prontos: Nova 5x2 (42h · EC 141/2026), 5x2 (40h / 36h) e 12x36',
      'Garantia automática de folga dominical (aviso visual "Domingos OK")',
      'Com ou sem folguista automático conforme a necessidade do posto',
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
      'Mostra o tempo real de relógio vs. ganho da hora reduzida noturna',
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
    a: 'Pagamento único de R$ 67,00 que garante 12 meses completos de acesso ilimitado (sem cobrança mensal recorrente), com garantia incondicional de 7 dias pela Hotmart.',
  },
  {
    q: 'Posso cadastrar várias unidades, lojas ou setores e colocar o nome da minha empresa?',
    a: 'Sim! Você pode criar quantas unidades, filiais, lojas ou setores quiser, com múltiplos turnos cada, e digitar o nome da sua empresa no campo "Sua Empresa" para personalizar o cabeçalho do Excel e do PDF.',
  },
  {
    q: 'Para quais tipos de empresa o Simulador funciona?',
    a: 'Para qualquer negócio que opere em turnos ou precise se adaptar ao fim da 6x1 (EC 141/2026): supermercados, varejo, indústrias, farmácias, clínicas, hospitais, logística, hotéis, restaurantes, condomínios e empresas de serviços.',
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

export default function OfertaEscalasLandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [playingDemo, setPlayingDemo] = useState(false);
  const [videoLoadError, setVideoLoadError] = useState(false);

  const isEmbedUrl =
    /youtube\.com|youtu\.be|vimeo\.com|pandavideo|vturb|heygen/i.test(DEMO_VIDEO_URL);

  const handleCheckoutClick =
    (ctaId: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
      // Dispara InitiateCheckout no Meta Pixel (1173511775363452) + Google Ads (AW-18569676536) + GTM
      trackHotmartCheckoutClick({
        ctaId,
        productId: 'simulador_escalas_67',
        productName: 'Simulador Web de Carga Horária & Escala 5x2 (EC 141/2026) — Acesso 12 Meses',
        value: 67,
      });

      if (!HOTMART_SIMULADOR_ESCALAS_67_URL && ctaId !== 'escalas_offer_card') {
        e.preventDefault();
        document.getElementById('oferta')?.scrollIntoView({ behavior: 'smooth' });
      }
    };

  const getCtaHref = (ctaId: string) => {
    if (HOTMART_SIMULADOR_ESCALAS_67_URL) {
      return buildHotmartCheckoutUrl(HOTMART_SIMULADOR_ESCALAS_67_URL, ctaId);
    }
    return ctaId === 'escalas_offer_card'
      ? 'https://wa.me/5541996672753?text=Ol%C3%A1!%20Quero%20liberar%20meu%20acesso%20de%2012%20meses%20ao%20Simulador%20de%20Escala%205x2%20(R%24%2067).'
      : '#oferta';
  };

  return (
    <div className="min-h-screen bg-[#02040D] text-white selection:bg-[#16C469]/30 selection:text-white">
      {/* Topbar Minimalista */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#02040D]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#16C469]/40 bg-[#16C469]/15 font-mono text-xs font-black text-[#16C469]">
              SB
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-tight text-white">SmartBid</span>
              <span className="ml-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D8AC69]">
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16C469] px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#03140A] transition-colors hover:bg-[#22D678]"
            >
              <span>Liberar · R$ 67</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(22, 196, 105, 0.22), transparent 70%)',
          }}
        />
        <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-12 text-center sm:px-6 sm:pb-20 sm:pt-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D8AC69]/40 bg-[#D8AC69]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#F0CE99]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16C469]" />
            Ferramenta Web • EC 141/2026 • Acesso 12 Meses (Celular & PC)
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl">
            Monte sua{' '}
            <span className="text-[#F0CE99]">Escala 5x2 (42h · EC 141/2026)</span> e calcule a{' '}
            <span className="text-[#16C469]">saída noturna exata</span> em 1 clique
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            O <strong className="text-white">Simulador Web de Carga Horária & Escala 5x2</strong>{' '}
            calcula automaticamente a <strong className="text-[#16C469]">Hora Noturna Reduzida (52m30s) + pós-05h</strong>{' '}
            (ex.: entrada <span className="font-mono font-bold text-white">22:00</span> → saída exata{' '}
            <span className="font-mono font-bold text-[#34d399]">06:21</span>), gera a grade mensal
            com rodízio de domingos, lança <strong className="text-white">Falta [FA]</strong> e{' '}
            <strong className="text-white">Atestado [AT]</strong> e exporta em{' '}
            <strong className="text-white">Excel e PDF</strong> com o nome da sua empresa.
          </p>

          {/* Bloco de Vídeo Real 16:9 do Simulador na Dobra Principal */}
          <div className="mx-auto mt-8 max-w-3xl">
            <div className="overflow-hidden rounded-2xl border-2 border-[#16C469]/60 bg-[#060A15] shadow-[0_24px_80px_rgba(22,196,105,0.2)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#080E1E] px-4 py-2.5 text-left">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#16C469]" />
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F0CE99]">
                    VEJA O SIMULADOR FUNCIONANDO NA PRÁTICA
                  </span>
                </div>
                <span className="rounded border border-[#16C469]/40 bg-[#16C469]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#34d399]">
                  22:00 → 06:21 • Grade 5x2 • Excel & PDF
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
                      className="h-full w-full object-contain bg-black"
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
                          'radial-gradient(circle at 50% 45%, rgba(2,4,13,0.45) 0%, rgba(2,4,13,0.92) 85%)',
                      }}
                    />

                    {/* Botão de Play bem visível no celular e desktop */}
                    <div className="relative z-10 flex flex-col items-center px-4">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#16C469] bg-[#16C469] text-[#03140A] shadow-[0_0_40px_rgba(22,196,105,0.6)] transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20">
                        <Play className="ml-1 h-8 w-8 fill-current sm:h-9 sm:w-9" />
                      </div>
                      <div className="mt-4 text-sm font-extrabold text-white sm:text-base">
                        {videoLoadError
                          ? 'Vídeo demonstrativo sendo atualizado — confira os detalhes abaixo'
                          : 'Assistir demonstração real do Simulador (1 min)'}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-slate-300">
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

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <PrimaryCtaButton
              href={getCtaHref('escalas_hero')}
              onClick={handleCheckoutClick('escalas_hero')}
              label="Liberar Simulador por 12 Meses · R$ 67"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#16C469]" /> Pagamento único (12 meses de acesso)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#16C469]" /> Liberação automática por e-mail
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 text-[#16C469]" /> Roda no celular e computador
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16C469]" /> Garantia de 7 dias
            </span>
          </div>
        </div>
      </section>

      {/* OS 3 GANCHOS PRINCIPAIS */}
      <section className="border-b border-white/10 py-16 sm:py-20">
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
                  className="flex flex-col rounded-2xl border border-white/12 bg-white/[0.03] p-6 hover:border-[#16C469]/40 transition-colors"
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
      <section className="border-b border-white/10 py-16">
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

      {/* OFERTA — R$ 67,00 ACESSO 12 MESES */}
      <section id="oferta" className="border-b border-white/10 py-16 sm:py-24">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border-2 border-[#16C469]/60 bg-gradient-to-b from-[#0A1812] to-[#050811] p-7 shadow-[0_24px_80px_rgba(22,196,105,0.18)] sm:p-10">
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

              <div className="mt-8 rounded-2xl border border-white/10 bg-black/40 p-5">
                <div className="text-xs font-semibold text-slate-400 line-through">
                  De R$ 197,00 por apenas
                </div>
                <div className="mt-1 flex items-baseline justify-center gap-1">
                  <span className="text-lg font-bold text-[#16C469]">R$</span>
                  <span className="text-5xl font-black tracking-tight text-white">67</span>
                  <span className="text-xl font-extrabold text-slate-300">,00</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-[#F0CE99]">
                  Pagamento único · Acesso 12 meses · Pix ou Cartão
                </div>
              </div>

              <div className="mt-6">
                <PrimaryCtaButton
                  href={getCtaHref('escalas_offer_card')}
                  onClick={handleCheckoutClick('escalas_offer_card')}
                  label="Liberar Acesso Agora · R$ 67"
                  fullWidth
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3.5 w-3.5 text-[#16C469]" /> Compra 100% Segura (Hotmart)
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#16C469]" /> 7 dias de garantia
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#16C469]" /> Acesso imediato em /escalas
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-center text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-[#D8AC69]" />
              Precisa precificar contratos?{' '}
              <Link href="/planilha" className="font-bold text-[#F0CE99] underline underline-offset-4">
                Veja a Planilha FPV 12 Abas
              </Link>
            </span>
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
    </div>
  );
}
