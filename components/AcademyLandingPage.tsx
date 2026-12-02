'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Lock,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  HOTMART_ACADEMY_167_URL,
  CRISTIANO_LINKEDIN_URL,
  buildHotmartCheckoutUrl,
  trackHotmartCheckoutClick,
} from '@/lib/academyCheckout';
import '@/components/lp/lp.css';

type RegimeDemoKey = 'anexo4' | 'presumido' | 'reforma';

/**
 * Transição suave ao entrar na tela (Scroll Reveal 60fps)
 */
function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delay}ms`,
        transitionDuration: '700ms',
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`transition-all will-change-transform ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-7'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Regra 60-30-10: os 10% de cor vibrante (#F97316 → #EA580C) ficam reservados
 * EXCLUSIVAMENTE para os pontos de ação (Checkout e Play).
 */
function ActionCheckoutButton({
  href,
  onClick,
  label,
  sublabel,
  size = 'lg',
  fullWidth = false,
}: {
  href: string;
  onClick: () => void;
  label: string;
  sublabel?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fullWidth?: boolean;
}) {
  const sizeClasses = {
    sm: 'px-4 py-2.5 text-xs sm:text-sm rounded-xl',
    md: 'px-6 py-3.5 text-sm sm:text-base rounded-2xl',
    lg: 'px-7 py-4 sm:px-8 sm:py-4.5 text-base sm:text-lg rounded-2xl',
    xl: 'px-8 py-5 sm:px-10 sm:py-5.5 text-base sm:text-xl rounded-2xl',
  }[size];

  return (
    <a
      href={href}
      onClick={onClick}
      className={`group relative overflow-hidden inline-flex flex-col items-center justify-center bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:from-[#FB923C] hover:to-[#F97316] text-white font-bold tracking-tight shadow-[0_12px_30px_-8px_rgba(234,88,12,0.5)] hover:shadow-[0_18px_38px_-8px_rgba(234,88,12,0.65)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 ${sizeClasses} ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2.5 text-center">
        <span>{label}</span>
        <ArrowRight className="w-5 h-5 shrink-0 group-hover:translate-x-1 transition-transform duration-300" />
      </span>
      {sublabel && (
        <span className="relative z-10 text-[11px] sm:text-xs font-medium text-white/90 mt-0.5">
          {sublabel}
        </span>
      )}
    </a>
  );
}

const REGIME_DEMOS: Record<
  RegimeDemoKey,
  {
    badge: string;
    title: string;
    subtitle: string;
    custoMontanteAB: string;
    encargosClt: string;
    bdiLucro: string;
    tributosPorDentro: string;
    precoBaseServico: string;
    ivaPorFora: string;
    valorTotalNf: string;
    lucroLiquidoReais: string;
    alertNote: string;
  }
> = {
  anexo4: {
    badge: 'Simples Nacional • Anexo IV (Limpeza & Vigilância)',
    title: 'Posto Servente de Limpeza 44h (1 Colaborador)',
    subtitle: 'CPP 20% + RAT recolhidos em GPS por fora do DAS (LC 123/2006, art. 18, § 5º-C)',
    custoMontanteAB: 'R$ 4.350,00',
    encargosClt: '78,25% (Grupos A–F c/ INSS 20%)',
    bdiLucro: '6,00% Adm + 10,00% Lucro',
    tributosPorDentro: '7,80% (DAS Efetivo Anexo IV)',
    precoBaseServico: 'R$ 5.708,66',
    ivaPorFora: 'R$ 0,00 (Regime Atual)',
    valorTotalNf: 'R$ 5.708,66',
    lucroLiquidoReais: 'R$ 570,87 / mês',
    alertNote:
      'Armadilha clássica: quem cota Limpeza achando que é Anexo III esquece os 20% de INSS Patronal sobre a folha e amarga prejuízo líquido já no 1º mês.',
  },
  presumido: {
    badge: 'Lucro Presumido • Padrão Corporativo B2B',
    title: 'Posto Servente de Limpeza 44h (1 Colaborador)',
    subtitle: 'PIS 0,65% + COFINS 3,00% + ISS 5,00% + IRPJ 4,80% + CSLL 2,88% (Gross-up Por Dentro)',
    custoMontanteAB: 'R$ 4.350,00',
    encargosClt: '78,25% (Grupo A 36,80% + B a F)',
    bdiLucro: '6,00% Adm + 10,00% Lucro',
    tributosPorDentro: '16,33% s/ Faturamento Bruto',
    precoBaseServico: 'R$ 6.428,25',
    ivaPorFora: 'R$ 0,00 (Regime Atual)',
    valorTotalNf: 'R$ 6.428,25',
    lucroLiquidoReais: 'R$ 642,83 / mês',
    alertNote:
      'No Gross-up real, Custo ÷ (1 − 0,3233) preserva exatos 10,00% líquidos após todos os impostos e retenções na fonte (INSS 11%, CSRF 4,65% e IRRF).',
  },
  reforma: {
    badge: 'Reforma Tributária • LC 214/2025 (CBS/IBS Por Fora)',
    title: 'Posto Servente de Limpeza 44h (Transição IVA Dual)',
    subtitle: 'CBS 8,80% calculada POR FORA sobre a base SEM o ISS (art. 12, § 2º, V da LC 214/2025)',
    custoMontanteAB: 'R$ 4.350,00',
    encargosClt: '78,25% (Grupo A 36,80% + B a F)',
    bdiLucro: '6,00% Adm + 10,00% Lucro',
    tributosPorDentro: '12,68% (ISS 5,00% + IRPJ/CSLL 7,68%)',
    precoBaseServico: 'R$ 6.099,27',
    ivaPorFora: '+ R$ 509,90 (CBS 8,80% s/ Base sem ISS)',
    valorTotalNf: 'R$ 6.609,17',
    lucroLiquidoReais: 'R$ 609,93 / mês',
    alertNote:
      'Argumento matador de vendas B2B: os R$ 509,90 destacados por fora geram crédito tributário integral para o seu cliente PJ abater na operação dele.',
  },
};

const NETFLIX_POSTERS = [
  { code: 'MÓD. 00', img: '/academy/mod-00.jpg', label: 'Boas-Vindas & Acesso VIP' },
  { code: 'MÓD. 01', img: '/academy/mod-01.jpg', label: '4 Montantes & Gross-Up' },
  { code: 'MÓD. 02', img: '/academy/mod-02.jpg', label: 'CCT, Escalas & Adicionais' },
  { code: 'MÓD. 03', img: '/academy/mod-03.jpg', label: 'Encargos CLT Grupos A–F' },
  { code: 'MÓD. 04', img: '/academy/mod-04.jpg', label: 'EPIs, m² & Máquinas' },
  { code: 'MÓD. 05', img: '/academy/mod-05.jpg', label: '4 Regimes & Reforma IVA' },
  { code: 'MÓD. 06', img: '/academy/mod-06.jpg', label: 'Proposta Súmula 331 & Giro' },
  { code: 'BÔNUS', img: '/academy/mod-bonus.jpg', label: 'Máquina Comercial B2B' },
];

const CURRICULUM_MODULES = [
  {
    code: 'MÓDULO 00',
    title: 'Boas-Vindas, Mapa do Método FPV e Ativação dos 30 Dias VIP',
    lessonsCount: '1 Aula + Tour das Ferramentas',
    deliverable: 'Guia da Formação + Ativação VIP SmartBid Hub',
    lessons: [
      'Aula 00 • Visão executiva do método, download dos materiais e ativação dos 30 dias grátis no Software SmartBid Hub',
    ],
  },
  {
    code: 'MÓDULO 01',
    title: 'Arquitetura dos 4 Montantes (IN 05/2017) e Fim do "Fator K Chutado"',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Planilha-Sistema FPV 12 Abas (.xlsx) + Manual PDF + Apostila 01',
    lessons: [
      'Aula 1.1 • Arquitetura dos 4 Montantes FPV (Montantes A, B, C e D) e Mapa Interligado das 12 Abas',
      'Aula 1.2 • Por que multiplicar salário por "2,2x" quebra empresas e como fazer a Engenharia Reversa do Lucro',
      'Aula 1.3 • A Matemática Real do Gross-up ("Por Dentro") vs. Markup ("Por Fora") e Extrato vs. DRE',
    ],
  },
  {
    code: 'MÓDULO 02',
    title: 'Convenção Coletiva no MTE, Escalas 5x2 / 6x1 / 12x36 e Adicionais',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Apostila Técnica Módulo 02 Gabaritada (PDF)',
    lessons: [
      'Aula 2.1 • Enquadramento Sindical Correto (Preponderância vs. Categoria Diferenciada) e Busca Oficial no Mediador MTE',
      'Aula 2.2 • Engenharia de Escalas (5x2, 6x1 e 12x36 Diurno/Noturno), Divisor 220h e Dimensionamento na Aba 04',
      'Aula 2.3 • Adicional Noturno + Hora Reduzida (52m30s = 1,1428), Intrajornada Indenizada, Insalubridade, Periculosidade e DSR',
    ],
  },
  {
    code: 'MÓDULO 03',
    title: 'Engenharia dos Encargos Sociais CLT (Grupos A a F) e Conta Vinculada',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Apostila Técnica Módulo 03 Gabaritada (PDF)',
    lessons: [
      'Aula 3.1 • Anatomia do Grupo A (36,80%), Diferença Vital entre Simples Anexo III vs. Anexo IV e Fator RAT × FAP',
      'Aula 3.2 • Provisões Mensais: Grupo B (Ausências Legais), Grupo C (13º e Férias + 1/3) e Conta Vinculada',
      'Aula 3.3 • Custos Rescisórios (Grupos D e E), Incidência Cumulativa do Grupo F e Fechamento Auditável (78,25%)',
    ],
  },
  {
    code: 'MÓDULO 04',
    title: 'Montante B: Uniformes, EPIs (NR-06), Produtividade m² e Máquinas',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Apostila Técnica Módulo 04 Gabaritada (PDF)',
    lessons: [
      'Aula 4.1 • Enxoval de Uniformes, EPIs com CA válido (NR-06), Vida Útil em Meses e Rateio Mensal na Aba 05',
      'Aula 4.2 • Produtividade por Metro Quadrado (IN 05/2017), Diluição Técnica de Químicos (1:100 / 1:200) e Aba 06',
      'Aula 4.3 • Depreciação Linear de Equipamentos, Provisão de Manutenção Preventiva e Descartáveis (Abas 07 e 08)',
    ],
  },
  {
    code: 'MÓDULO 05',
    title: 'Planejamento Tributário, Reforma Tributária (IBS / CBS) e Split Payment',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Apostila Módulo 05 Atualizada LC 214/2025 (PDF)',
    lessons: [
      'Aula 5.1 • Os 4 Regimes Tributários na Prática (Simples III, Simples IV, Lucro Presumido e Lucro Real) na Aba 02',
      'Aula 5.2 • Reforma Tributária (EC 132 e LC 214/2025): Transição CBS / IBS Por Fora (Base sem ISS) e Salvaguarda Art. 374',
      'Aula 5.3 • Split Payment Automático, Retenções na Fonte (INSS 11%, IRRF, CSRF 4,65% e ISS) e Fluxo de Caixa',
    ],
  },
  {
    code: 'MÓDULO 06',
    title: 'Proposta Comercial Blindada (Súmula 331 TST), Capital de Giro e Repactuação',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Minuta Word (.docx) + Apresentação 10 Slides (.pptx) + Apostila 06',
    lessons: [
      'Aula 6.1 • Proposta Técnico-Comercial Blindada e Defesa Contra Concorrente Inexequível (Súmula 331 TST)',
      'Aula 6.2 • Capital de Giro de Implantação, Ciclo Financeiro de 45–60 Dias e Cálculo Exato do Payback (Aba 11)',
      'Aula 6.3 • Gestão Pós-Venda: Repactuação de Mão de Obra (CCT), Reajuste por Índice (IPCA) e Reequilíbrio',
    ],
  },
  {
    code: 'MÓDULO BÔNUS',
    title: 'Máquina de Prospecção Ativa B2B, Decisores no LinkedIn e Pipeline CRM',
    lessonsCount: '4 Aulas de Aceleração Comercial',
    deliverable: 'Scripts de Abordagem + Radar B2B no SmartBid Hub',
    lessons: [
      'Bônus 01 • Mapeamento Geográfico B2B por CNAE e Porte Empresarial dentro do SmartBid Hub',
      'Bônus 02 • Como Chegar aos Decisores no LinkedIn (Compras, Facilities e Síndicos) e Scripts Consultivos',
      'Bônus 03 • Gestão de Pipeline CRM, Cadência Executiva de Follow-up e Receita Recorrente',
      'Bônus 04 • Proposta Interativa por Link Rastreável em Tempo Real e Passagem de Bastão (PIC)',
    ],
  },
];

const SPREADSHEET_TABS = [
  { num: '01', name: 'PAINEL & INSTRUÇÕES', desc: 'Roteiro guiado célula por célula sem risco de quebrar fórmulas.' },
  { num: '02', name: 'PARÂMETROS & TRIBUTOS', desc: '4 Regimes + Transição Reforma (CBS/IBS Por Fora sem ISS na base).' },
  { num: '03', name: 'ENCARGOS CLT (A a F)', desc: 'Memória aberta de INSS, FGTS, RAT×FAP, Férias, 13º e Rescisão.' },
  { num: '04', name: 'MÃO DE OBRA & ESCALAS', desc: '5x2, 6x1 e 12x36 c/ hora noturna reduzida (1,1428), intrajornada e CCT.' },
  { num: '05', name: 'UNIFORMES & EPIs', desc: 'Controle por CA (NR-06), vida útil e rateio mensal por colaborador.' },
  { num: '06', name: 'INSUMOS & QUÍMICOS', desc: 'Produtividade por m² (IN 05/2017) e diluição técnica automática.' },
  { num: '07', name: 'MÁQUINAS & DEPRECIAÇÃO', desc: 'Depreciação linear mensal + provisão de manutenção preventiva.' },
  { num: '08', name: 'HIGIENE & DESCARTÁVEIS', desc: 'Dimensionamento per capita de papéis, sabonetes e sacos de lixo.' },
  { num: '09', name: 'QUADRO RESUMO FPV', desc: 'Consolidação Montantes A + B + BDI + Tributos c/ Gross-up exato.' },
  { num: '10', name: 'DRE DO CONTRATO', desc: 'Faturamento bruto, retenções na fonte, custos diretos e lucro líquido.' },
  { num: '11', name: 'CAPITAL DE GIRO & PAYBACK', desc: 'Caixa necessário para 30/45/60 dias e mês exato de retorno.' },
  { num: '12', name: 'SENSIBILIDADE & DESCONTO', desc: 'Simulador de piso comercial para nunca assinar contrato no prejuízo.' },
];

const VALUE_STACK = [
  {
    title: 'Formação Completa SmartBid Academy (8 Módulos • 22 Videoaulas Práticas Direto ao Ponto)',
    tag: 'Treinamento Principal',
    price: 'R$ 497,00',
  },
  {
    title: 'Planilha-Sistema FPV Profissional de 12 Abas Interligadas (.xlsx Desbloqueada • 4 Regimes + Reforma IBS/CBS)',
    tag: 'Sistema Excel Oficial',
    price: 'R$ 197,00',
  },
  {
    title: 'Coleção com 6 Apostilas Técnicas Gabaritadas + Manual Ilustrado em PDF',
    tag: 'Biblioteca de Consulta',
    price: 'R$ 147,00',
  },
  {
    title: 'Kit Proposta Comercial Vencedora & Blindada (Word Editável .docx + PowerPoint 10 Slides .pptx c/ Súmula 331 TST)',
    tag: 'Kit Fechamento B2B',
    price: 'R$ 147,00',
  },
  {
    title: 'Módulo Bônus: Máquina de Prospecção Ativa B2B (Mapa CNAE + Decisores LinkedIn + Scripts + CRM)',
    tag: 'Acelerador de Vendas',
    price: 'R$ 197,00',
  },
  {
    title: 'PRESENTE VIP: 30 Dias de Acesso Completo ao Software SmartBid Hub (Motor FPV + CCT + Link Rastreável + CRM)',
    tag: 'Presente VIP Incluso',
    price: 'R$ 197,00',
    highlight: true,
  },
];

const FAQS = [
  {
    q: 'Não sou bom em Excel nem em contabilidade. Vou conseguir usar?',
    a: 'Sim! Desenhamos a Planilha-Sistema de 12 Abas como um painel guiado: você só preenche os campos de entrada (salário da CCT, escala, benefícios e regime) e todas as fórmulas de encargos, gross-up, DRE e Reforma Tributária rodam sozinhas. Além disso, você ganha 30 dias VIP no Software SmartBid Hub, que faz tudo em tela web.',
  },
  {
    q: 'Se eu calcular todos os encargos certos, meu preço não vai ficar caro demais perto da concorrência?',
    a: 'Primeiro você descobre seu "preço piso real" (Aba 12) para nunca pagar para trabalhar. Segundo, no Módulo 06 você recebe a Minuta Word + Apresentação de 10 Slides que mostram ao comprador corporativo o risco jurídico da Súmula 331 do TST ao contratar empresas amadoras com preço inexequível. É assim que empresas sérias ganham contratos sem entrar em leilão suicida.',
  },
  {
    q: 'Serve para quais tipos de serviços terceirizados?',
    a: 'Limpeza Técnica e Conservação, Portaria Presencial 12x36/24h, Controle de Acesso, Recepção, Copa, Jardinagem, Zeladoria, Manutenção Predial, Apoio Administrativo e Facilities multisseriços — tanto para clientes privados (condomínios, indústrias, clínicas, galpões, escolas) quanto como base técnica de composição para licitações (IN 05/2017).',
  },
  {
    q: 'O curso e a planilha já estão atualizados para a Reforma Tributária (CBS e IBS)?',
    a: '100% atualizados com a EC 132/2023 e a Lei Complementar 214/2025. Você aplica o cálculo de CBS e IBS "por fora" retirando o ISS da base (art. 12, § 2º, V), entende o impacto do Split Payment no capital de giro e já leva a cláusula contratual pronta de reequilíbrio automático (art. 374) na minuta editável.',
  },
  {
    q: 'Não tenho tempo para cursos longos de 40 horas. Quanto tempo duram as aulas?',
    a: 'Respeitamos a rotina de quem toca operação. São 22 aulas cirúrgicas de 5 a 12 minutos cada, direto na tela da planilha e em estudos de caso reais. Em um único final de semana você domina o método inteiro — e já pode baixar e usar a Planilha e a Proposta nos primeiros 10 minutos após a compra.',
  },
  {
    q: 'Como funcionam os 30 Dias VIP no Software SmartBid Hub?',
    a: 'Assim que sua inscrição é confirmada na Hotmart, você recebe na Aula 00 o passo a passo para liberar 30 dias de acesso completo ao SmartBid Hub sem custo adicional: monte orçamentos automatizados, dispare propostas por link interativo (recebendo alerta quando o cliente abre) e mapeie empresas da sua região por CNAE.',
  },
  {
    q: 'Os arquivos (Planilha .xlsx, Word .docx, PowerPoint .pptx e Apostilas PDF) são meus para sempre?',
    a: 'Sim! Todos os materiais baixáveis ficam liberados para download vitalício e são 100% editáveis/desbloqueados para personalizar com a logomarca da sua empresa. O acesso às videoaulas na Hotmart Club fica disponível por 12 meses completos.',
  },
  {
    q: 'E se eu comprar e achar que não valeu a pena?',
    a: 'O risco é 100% nosso. Você tem 7 Dias de Garantia Incondicional garantidos pela própria Hotmart. Entre, assista às aulas, abra a planilha e avalie os modelos de proposta. Se não ficar impressionado com o nível técnico, basta 1 clique para receber 100% do seu dinheiro de volta.',
  },
];

export default function AcademyLandingPage() {
  const [vslPlaying, setVslPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [regimeKey, setRegimeKey] = useState<RegimeDemoKey>('reforma');
  const [openModuleIdx, setOpenModuleIdx] = useState<number | null>(1);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [checkoutUrls, setCheckoutUrls] = useState<Record<string, string>>({
    academy_topbar: HOTMART_ACADEMY_167_URL,
    academy_hero: HOTMART_ACADEMY_167_URL,
    academy_dor: HOTMART_ACADEMY_167_URL,
    academy_simulador: HOTMART_ACADEMY_167_URL,
    academy_curriculo: HOTMART_ACADEMY_167_URL,
    academy_stack: HOTMART_ACADEMY_167_URL,
    academy_fechamento: HOTMART_ACADEMY_167_URL,
    academy_sticky_mobile: HOTMART_ACADEMY_167_URL,
  });

  useEffect(() => {
    const keys = [
      'academy_topbar',
      'academy_hero',
      'academy_dor',
      'academy_simulador',
      'academy_curriculo',
      'academy_stack',
      'academy_fechamento',
      'academy_sticky_mobile',
    ];
    const mapped: Record<string, string> = {};
    for (const k of keys) {
      mapped[k] = buildHotmartCheckoutUrl(HOTMART_ACADEMY_167_URL, k);
    }
    setCheckoutUrls(mapped);
  }, []);

  const handleCheckout = (ctaId: string) => {
    trackHotmartCheckoutClick({
      ctaId,
      productId: 'smartbid_academy_167',
      productName: 'SmartBid Academy Completo + Planilha 12 Abas + 30 Dias VIP',
      value: 167.0,
    });
  };

  const handlePlayVsl = () => {
    setVslPlaying(true);
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.play().catch(() => {});
      }
    }, 60);
  };

  const activeDemo = REGIME_DEMOS[regimeKey];

  return (
    <div className="min-h-screen bg-[#FBFAF7] text-[#111418] selection:bg-[#1B4D3E] selection:text-white pb-24 md:pb-0 overflow-x-hidden">
      {/* FAIXA DE TOPO SÓBRIA (30% Verde Institucional #0D261E — sem brigar com os CTAs) */}
      <div className="bg-[#0D261E] text-white/95 px-4 py-2.5 text-center text-xs sm:text-[13px] font-medium border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-emerald-200 font-semibold text-[11px] uppercase tracking-wider">
            <Sparkles className="w-3 h-3" /> Edição Atualizada LC 214/2025
          </span>
          <span>
            Curso Completo + Planilha 12 Abas + Kit Proposta + <strong>30 Dias VIP SmartBid Hub</strong> com{' '}
            <strong className="text-white underline underline-offset-2">88% de desconto hoje</strong>
          </span>
        </div>
      </div>

      {/* HEADER CLARO E LIMPO (60% Papel Quente #FBFAF7 + 30% Verde #1B4D3E + 10% Ação Laranja) */}
      <header className="sticky top-0 z-40 bg-[#FBFAF7]/95 backdrop-blur-md border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/academy" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1B4D3E] text-white flex items-center justify-center font-extrabold text-sm shadow-xs">
              SB
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-base tracking-tight text-[#111418]">
                SmartBid <span className="text-[#1B4D3E]">Academy</span>
              </div>
              <div className="text-[11px] text-[#525B66] hidden sm:block">
                Engenharia de Custos & Precificação B2B
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#47505B]">
            <a href="#dor" className="hover:text-[#111418] transition-colors">
              Diagnóstico
            </a>
            <a href="#simulador" className="hover:text-[#111418] transition-colors">
              Simulador FPV
            </a>
            <a href="#modulos" className="hover:text-[#111418] transition-colors">
              8 Módulos
            </a>
            <a href="#arsenal" className="hover:text-[#111418] transition-colors">
              Planilha + Proposta
            </a>
            <a href="#oferta" className="hover:text-[#1B4D3E] font-semibold transition-colors">
              Inscrição
            </a>
          </nav>

          <ActionCheckoutButton
            href={checkoutUrls.academy_topbar}
            onClick={() => handleCheckout('academy_topbar')}
            label="Garantir Vaga • R$ 167"
            size="sm"
          />
        </div>
      </header>

      {/* PRIMEIRA DOBRA HARMONIZADA (REGRA 60-30-10: 60% Claro #FBFAF7 • 30% Verde #1B4D3E / Grafite #111418 • 10% Laranja SÓ nos Pontos de Ação) */}
      <section className="relative bg-[#FBFAF7] pt-10 pb-16 sm:pt-14 sm:pb-24 border-b border-[#E6E2DA] overflow-hidden">
        {/* Luz suave e quase imperceptível de fundo para dar profundidade sem pesar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 w-[640px] h-[420px] rounded-full bg-[#1B4D3E]/[0.05] blur-[110px]"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Coluna Esquerda: Leitura Limpa, Forte e Confortável */}
            <div className="lg:col-span-7 space-y-5">
              {/* Supratexto limpo na cor secundária institucional (30%) */}
              <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF1ED] border border-[#1B4D3E]/15 text-[#1B4D3E] text-xs font-bold tracking-wide">
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span>
                  CURSO COMPLETO + PLANILHA DE PREÇOS (12 ABAS) + KIT PROPOSTA + 30 DIAS DO SISTEMA
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[46px] font-black tracking-tight leading-[1.11] text-[#111418]">
                Pare de orçar no escuro: precifique contratos de terceirização em minutos com{' '}
                <span className="text-[#1B4D3E]">margem líquida blindada.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#47505B] leading-relaxed max-w-2xl">
                Domine o método prático de <strong className="text-[#111418]">20+ anos em Facilities</strong> e já
                receba pronto para usar hoje o <strong className="text-[#111418]">Curso Completo (22 aulas)</strong>, a{' '}
                <strong className="text-[#111418]">Planilha-Sistema FPV de 12 Abas</strong>, os{' '}
                <strong className="text-[#111418]">Modelos de Proposta Blindada (Word e PowerPoint)</strong> e{' '}
                <strong className="text-[#111418]">30 Dias VIP no Software SmartBid Hub</strong> — mesmo sem dominar
                Excel ou a Reforma Tributária.
              </p>

              {/* Bullets calmos em tom único (#1B4D3E + #111418) */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                {[
                  'Descubra na hora o preço piso exato antes de dar desconto',
                  'Planilha 12 Abas desbloqueada: preencha e gere a DRE pronta',
                  '100% atualizado c/ Reforma Tributária (LC 214/2025)',
                  'Desarme concorrentes amadores usando a Súmula 331 TST',
                  '22 aulas curtas (5 a 12 min) direto na prática sem enrolação',
                  'Incluso: 30 Dias VIP Grátis no Software SmartBid Hub',
                ].map((b, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-sm text-[#1E242B] font-medium">
                    <div className="w-5 h-5 rounded-full bg-[#EAF1ED] text-[#1B4D3E] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                    <span>{b}</span>
                  </div>
                ))}
              </div>

              {/* 10% DE DESTAQUE: O Botão Laranja brilha sozinho no fundo claro */}
              <div className="pt-3 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <ActionCheckoutButton
                    href={checkoutUrls.academy_hero}
                    onClick={() => handleCheckout('academy_hero')}
                    label="QUERO BLINDAR MEUS ORÇAMENTOS AGORA"
                    sublabel="Acesso imediato ao Curso + Planilha 12 Abas + Proposta + 30d VIP"
                    size="lg"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#525B66]">
                  <span>
                    De <span className="line-through">R$ 1.382,00</span> por{' '}
                    <strong className="text-[#111418] text-sm">12x de R$ 17,27</strong> (ou R$ 167 à vista)
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1B4D3E] font-semibold">
                    <ShieldCheck className="w-4 h-4" /> Garantia Incondicional de 7 Dias
                  </span>
                </div>
              </div>
            </div>

            {/* Coluna Direita: Moldura Branca Elegante + VSL de 54s */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl p-3 bg-white border border-[#E6E2DA] shadow-[0_20px_50px_-15px_rgba(17,20,24,0.1)]">
                <div className="rounded-2xl overflow-hidden bg-[#0D261E] relative aspect-video border border-[#E6E2DA]">
                  {!vslPlaying ? (
                    <button
                      type="button"
                      onClick={handlePlayVsl}
                      aria-label="Assistir apresentação de 54 segundos do SmartBid Academy"
                      className="group relative w-full h-full block text-left cursor-pointer"
                    >
                      <img
                        src="/academy/aula-00-poster.jpg"
                        alt="Cristiano Silva apresentando o SmartBid Academy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition-colors flex flex-col items-center justify-center p-4">
                        {/* Ponto de Ação Play (10% Laranja) */}
                        <div className="relative flex items-center justify-center">
                          <span className="absolute w-18 h-18 rounded-full bg-[#F97316]/40 animate-ping" />
                          <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform duration-300">
                            <Play className="w-7 h-7 fill-current ml-0.5" />
                          </div>
                        </div>
                        <div className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 text-[#111418] text-xs font-bold shadow-md">
                          <Volume2 className="w-3.5 h-3.5 text-[#EA580C]" /> Assistir apresentação (0:54s)
                        </div>
                      </div>
                    </button>
                  ) : (
                    <video
                      ref={videoRef}
                      src="/academy/aula-00-vsl.mp4"
                      poster="/academy/aula-00-poster.jpg"
                      controls
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                {/* Resumo sóbrio e harmonizado (sem mistura de cores) */}
                <div className="pt-3 grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-2.5 rounded-xl bg-[#FBFAF7] border border-[#E6E2DA]">
                    <div className="text-sm sm:text-base font-extrabold text-[#1B4D3E]">12 Abas</div>
                    <div className="text-[11px] text-[#525B66] leading-tight mt-0.5">Planilha Desbloqueada</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FBFAF7] border border-[#E6E2DA]">
                    <div className="text-sm sm:text-base font-extrabold text-[#1B4D3E]">Word + PPT</div>
                    <div className="text-[11px] text-[#525B66] leading-tight mt-0.5">Proposta Súmula 331</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FBFAF7] border border-[#E6E2DA]">
                    <div className="text-sm sm:text-base font-extrabold text-[#1B4D3E]">30 Dias VIP</div>
                    <div className="text-[11px] text-[#525B66] leading-tight mt-0.5">Software SmartBid</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAIXA DE AUTORIDADE (30% Verde Institucional #1B4D3E — paleta monocromática limpa) */}
      <section className="bg-[#1B4D3E] py-6 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { num: 'Manserv • Orbenk', label: '+20 Anos Liderando Grandes Operações de Facilities' },
            { num: 'IN 05/2017', label: 'Padrão Auditável de Composição de Custos' },
            { num: 'LC 214/2025', label: 'Atualizado c/ Reforma Tributária (CBS/IBS)' },
            { num: 'Vitalício', label: 'Planilha e Modelos Seus Sem Mensalidade' },
          ].map((stat, idx) => (
            <div key={idx} className="space-y-0.5">
              <div className="text-xl sm:text-2xl font-black text-white">{stat.num}</div>
              <div className="text-xs text-white/80 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* DOR: A FERIDA ABERTA DA TERCEIRIZAÇÃO (60% Fundo Branco Limpo #FFFFFF) */}
      <section id="dor" className="py-16 sm:py-24 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl mx-auto text-center mb-14 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#EAF1ED] text-[#1B4D3E] text-xs font-bold uppercase tracking-wider">
              <AlertTriangle className="w-3.5 h-3.5" /> Diagnóstico Real de Margem
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#111418] leading-tight">
              Você sua sangue para fechar o contrato, assume folha, falta às 6h da manhã... e no dia 5 descobre que
              sobrou quase nada no caixa?
            </h2>
            <p className="text-base sm:text-lg text-[#47505B] leading-relaxed">
              Na locação de mão de obra, sua margem líquida real mora entre <strong>8% e 14%</strong>. Basta copiar uma
              planilha genérica ou multiplicar o salário por &ldquo;Fator K 2,2x&rdquo; para cair em uma destas{' '}
              <strong>4 armadilhas silenciosas</strong>:
            </p>
          </Reveal>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                loss: 'ARMADILHA #01 • ROMBO DE ATÉ 23% NO POSTO',
                title: 'Cotar Limpeza ou Vigilância achando que é Anexo III (e esquecer o Anexo IV)',
                desc: 'Limpeza, conservação e vigilância tributam no Anexo IV (LC 123/2006): os 20% de INSS Patronal + RAT NÃO estão dentro do DAS. Quem cota sem jogar o Grupo A na folha paga para trabalhar.',
              },
              {
                loss: 'ARMADILHA #02 • EROSÃO DE 35% DO LUCRO',
                title: 'Somar impostos "por fora" em vez de calcular Gross-up "por dentro"',
                desc: 'Imposto incide sobre o valor total da Nota Fiscal, não sobre o custo. Multiplicar R$ 4.350 por 1,3233 gera R$ 5.756 — deixando um furo mensal de R$ 672 por colaborador frente ao preço real de R$ 6.428.',
              },
              {
                loss: 'ARMADILHA #03 • PASSIVO NA ESCALA 12X36',
                title: 'Ignorar Hora Noturna Reduzida (1,1428), Intrajornada e DSR',
                desc: 'Das 22h às 05h o relógio marca 7 horas, mas a CLT manda pagar 8 horas noturnas reduzidas (52m30s) com reflexo em DSR, férias, 13º e FGTS. Sem isso na planilha, o lucro evapora na rescisão.',
              },
              {
                loss: 'ARMADILHA #04 • REFORMA TRIBUTÁRIA LC 214/2025',
                title: 'Entrar na transição CBS/IBS sem retirar o ISS da base e sem Cláusula Art. 374',
                desc: 'O novo IVA Dual é calculado por fora sobre a base sem o ISS e retido via Split Payment. Contratos assinados hoje sem cláusula expressa de recomposição automática travam sua margem.',
              },
            ].map((trap, idx) => (
              <Reveal key={idx} delay={idx * 90}>
                <div className="h-full p-6 sm:p-8 rounded-3xl bg-[#FBFAF7] border border-[#E6E2DA] hover:border-[#1B4D3E]/35 hover:shadow-lg transition-all duration-300">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E6E2DA] text-[#47505B] text-[11px] font-bold mb-3">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#EA580C]" /> {trap.loss}
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#111418] mb-2.5 leading-snug">{trap.title}</h3>
                  <p className="text-sm text-[#47505B] leading-relaxed">{trap.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* DESEJO: ANTES VS. DEPOIS (60% Papel Quente #FBFAF7 + 30% Verde #0D261E) */}
      <section className="py-16 sm:py-24 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1B4D3E]">
              Do Achismo à Engenharia Executiva
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#111418]">
              O que muda imediatamente na sua empresa quando você domina o Método SmartBid
            </h2>
          </Reveal>

          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            <Reveal delay={50}>
              <div className="h-full rounded-3xl bg-white border border-[#E6E2DA] p-6 sm:p-8 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-[#47505B] text-xs font-bold uppercase">
                  <XCircle className="w-4 h-4 text-slate-500" /> Como 90% Cotam Hoje (No Escuro)
                </div>
                <h3 className="text-xl font-extrabold text-[#111418]">Insegurança no Preço e Medo de Negociar</h3>
                <ul className="space-y-3 text-sm text-[#47505B]">
                  {[
                    'Perde horas catando cláusula de CCT e remendando fórmulas quebradas no Excel.',
                    'Quando o cliente pede "10% de desconto pra fechar agora", abaixa o preço sem saber se vai dar prejuízo.',
                    'Manda um PDF simples de 1 página e perde bons contratos para aventureiros de preço inexequível.',
                    'Não calcula a necessidade real de capital de giro para bancar os primeiros 45 dias de operação.',
                    'Sofre no dissídio anual porque o contrato não tinha cláusula técnica de repactuação.',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <XCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={150}>
              <div className="h-full rounded-3xl bg-[#0D261E] text-white p-6 sm:p-8 space-y-4 shadow-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-bold uppercase">
                  <CheckCircle2 className="w-4 h-4" /> Você Com o SmartBid Academy
                </div>
                <h3 className="text-xl font-extrabold text-white">Domínio no Centavo e Proposta que Impõe Respeito</h3>
                <ul className="space-y-3 text-sm text-white/85">
                  {[
                    'Monta qualquer posto 5x2, 6x1 ou 12x36 em minutos com memória aberta dos 4 Montantes (IN 05/2017).',
                    'Enxerga na Aba 12 o limite exato de negociação comercial sem sacrificar sua margem líquida.',
                    'Entrega Proposta Blindada (Word + 10 Slides) expondo o risco da Súmula 331 TST ao comprador.',
                    'Sabe antes de assinar o capital de giro exato de implantação e o mês de Payback do contrato.',
                    'Contratos blindados para a Reforma Tributária (CBS/IBS Por Fora + Cláusula Art. 374 LC 214).',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          <Reveal delay={200} className="mt-10 text-center">
            <ActionCheckoutButton
              href={checkoutUrls.academy_dor}
              onClick={() => handleCheckout('academy_dor')}
              label="QUERO PRECIFICAR COM SEGURANÇA ABSOLUTA"
              sublabel="12x de R$ 17,27 ou R$ 167 à vista • Liberação imediata na Hotmart"
              size="lg"
            />
          </Reveal>
        </div>
      </section>

      {/* MECANISMO ÚNICO AO VIVO: SIMULADOR INTERATIVO (30% Verde Institucional #0D261E) */}
      <section id="simulador" className="py-16 sm:py-24 bg-[#0D261E] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl mx-auto text-center mb-10 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-bold uppercase tracking-wider">
              <Calculator className="w-3.5 h-3.5" /> Demonstração Interativa do Motor FPV
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              Veja na prática como o mesmo posto muda de preço entre os Regimes e a Reforma Tributária
            </h2>
            <p className="text-sm sm:text-base text-white/75">
              Toda essa matemática já vem pronta na sua <strong>Planilha de 12 Abas</strong> e nos seus{' '}
              <strong>30 Dias VIP do Software SmartBid Hub</strong>:
            </p>
          </Reveal>

          <div className="flex flex-wrap justify-center gap-2.5 mb-8">
            {[
              { key: 'anexo4' as const, label: '1. Simples Nacional • Anexo IV' },
              { key: 'presumido' as const, label: '2. Lucro Presumido • Atual' },
              { key: 'reforma' as const, label: '3. Reforma LC 214/2025 • CBS Por Fora' },
            ].map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => setRegimeKey(btn.key)}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 cursor-pointer ${
                  regimeKey === btn.key
                    ? 'bg-white text-[#111418] shadow-lg scale-[1.02]'
                    : 'bg-white/10 text-white/80 hover:bg-white/15 border border-white/15'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <Reveal>
            <div className="max-w-4xl mx-auto rounded-3xl bg-white text-[#111418] p-6 sm:p-9 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E2DA] pb-5 mb-6">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">{activeDemo.badge}</div>
                  <h3 className="text-xl font-black text-[#111418] mt-0.5">{activeDemo.title}</h3>
                  <p className="text-xs text-[#47505B] mt-0.5">{activeDemo.subtitle}</p>
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-[#EAF1ED] border border-[#1B4D3E]/15 text-right shrink-0">
                  <div className="text-[11px] font-bold text-[#1B4D3E] uppercase">Lucro Líquido Blindado (10%)</div>
                  <div className="text-xl font-black text-[#1B4D3E]">{activeDemo.lucroLiquidoReais}</div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 mb-6">
                <div className="p-4 rounded-2xl bg-[#FBFAF7] border border-[#E6E2DA]">
                  <div className="text-xs text-[#47505B] font-semibold">Custo Direto (Montantes A + B)</div>
                  <div className="text-xl font-black text-[#111418] mt-1">{activeDemo.custoMontanteAB}</div>
                  <div className="text-[11px] text-[#47505B] mt-0.5">{activeDemo.encargosClt}</div>
                </div>

                <div className="p-4 rounded-2xl bg-[#FBFAF7] border border-[#E6E2DA]">
                  <div className="text-xs text-[#47505B] font-semibold">Impostos s/ Base (Por Dentro)</div>
                  <div className="text-xl font-black text-[#111418] mt-1">{activeDemo.tributosPorDentro}</div>
                  <div className="text-[11px] text-[#47505B] mt-0.5">{activeDemo.bdiLucro}</div>
                </div>

                <div className="p-4 rounded-2xl bg-[#FBFAF7] border border-[#E6E2DA]">
                  <div className="text-xs text-[#47505B] font-semibold">Prestação s/ IVA + Destaque</div>
                  <div className="text-xl font-black text-[#111418] mt-1">{activeDemo.precoBaseServico}</div>
                  <div className="text-[11px] text-[#1B4D3E] font-bold mt-0.5">{activeDemo.ivaPorFora}</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#FBFAF7] border border-[#E6E2DA]">
                <div className="space-y-1 max-w-xl">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#1B4D3E]">
                    Leitura Executiva
                  </div>
                  <p className="text-xs sm:text-sm text-[#47505B] leading-relaxed">{activeDemo.alertNote}</p>
                </div>
                <div className="sm:text-right shrink-0 border-t sm:border-t-0 border-[#E6E2DA] pt-3 sm:pt-0">
                  <div className="text-[11px] uppercase tracking-wider text-[#47505B] font-semibold">
                    Valor Final da NF
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-[#1B4D3E]">{activeDemo.valorTotalNf}</div>
                </div>
              </div>

              <div className="mt-7 text-center">
                <ActionCheckoutButton
                  href={checkoutUrls.academy_simulador}
                  onClick={() => handleCheckout('academy_simulador')}
                  label="BAIXAR ESSA PLANILHA PRONTA + TREINAMENTO COMPLETO"
                  size="md"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CONTORNO DO MEDO ("MESMO QUE VOCÊ...") — 60% Claro #FBFAF7 */}
      <section className="py-16 sm:py-20 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1B4D3E]">
              Sem Travas Técnicas, Sem Enrolação
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#111418]">
              Feito sob medida para você — mesmo que hoje você tenha algum destes receios:
            </h2>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                fear: '"Tenho medo de não saber mexer no Excel"',
                answer:
                  'A Planilha de 12 Abas já vem com todas as fórmulas prontas e menus suspensos. E você ainda ganha 30 dias VIP no Software SmartBid Hub.',
              },
              {
                fear: '"Estou abrindo minha prestadora do zero"',
                answer:
                  'Você já começa anos à frente da concorrência amadora: com estrutura de custos profissional, minuta jurídica e apresentação de grande porte.',
              },
              {
                fear: '"Já tenho contratos rodando há anos"',
                answer:
                  'Audite sua carteira atual em uma tarde, estanque vazamentos de encargos/impostos e aplique repactuação técnica na próxima data-base da CCT.',
              },
              {
                fear: '"Não tenho tempo para aulas longas"',
                answer:
                  '22 aulas diretas de 5 a 12 minutos. Você assiste um módulo no intervalo do almoço e já aplica no orçamento real do mesmo dia.',
              },
            ].map((card, i) => (
              <Reveal key={i} delay={i * 80}>
                <div className="h-full p-6 rounded-3xl bg-white border border-[#E6E2DA] shadow-xs hover:shadow-md transition-all space-y-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#EAF1ED] text-[#1B4D3E] flex items-center justify-center font-extrabold text-sm">
                    0{i + 1}
                  </div>
                  <h3 className="text-base font-extrabold text-[#111418] leading-snug">{card.fear}</h3>
                  <p className="text-xs sm:text-sm text-[#47505B] leading-relaxed">{card.answer}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* VITRINE DOS 8 MÓDULOS + 22 AULAS (60% Branco #FFFFFF + Capas Oficiais em Verde Escuro 30%) */}
      <section id="modulos" className="py-16 sm:py-24 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <Reveal className="text-center max-w-3xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#EAF1ED] text-[#1B4D3E] text-xs font-bold uppercase tracking-wider">
              Área de Membros Oficial • Hotmart Club
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#111418]">
              Conheça por dentro os 8 Módulos e as 22 Aulas Práticas que esperam por você
            </h2>
            <p className="text-sm sm:text-base text-[#47505B]">
              Clique em qualquer capa abaixo para explorar as aulas e materiais complementares de cada módulo:
            </p>
          </Reveal>

          {/* Esteira Contínua Infinita (Entra pela Direita → Sai pela Esquerda) */}
          <div className="academy-marquee-viewport py-3 -mx-4 sm:mx-0">
            <div className="academy-marquee-track">
              {[0, 1].map((loopIdx) => (
                <div
                  key={loopIdx}
                  aria-hidden={loopIdx === 1 ? 'true' : undefined}
                  className="flex items-stretch gap-4 sm:gap-5 pr-4 sm:pr-5"
                >
                  {NETFLIX_POSTERS.map((poster, idx) => (
                    <button
                      key={`${loopIdx}-${poster.code}`}
                      type="button"
                      tabIndex={loopIdx === 1 ? -1 : 0}
                      onClick={() => {
                        setOpenModuleIdx(idx);
                        const el = document.getElementById('grade-aulas');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }}
                      className={`group relative w-[185px] sm:w-[220px] shrink-0 rounded-2xl overflow-hidden border transition-all duration-300 text-left cursor-pointer ${
                        openModuleIdx === idx
                          ? 'border-[#EA580C] ring-2 ring-[#F97316]/40 -translate-y-2 shadow-xl'
                          : 'border-[#E6E2DA] hover:-translate-y-2 hover:shadow-xl'
                      }`}
                    >
                      <img
                        src={poster.img}
                        alt={poster.label}
                        loading="eager"
                        className="w-full aspect-[2/3] object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Acordeão Limpo das 22 Aulas */}
          <div id="grade-aulas" className="max-w-4xl mx-auto space-y-3">
            {CURRICULUM_MODULES.map((mod, idx) => {
              const isOpen = openModuleIdx === idx;
              return (
                <div
                  key={mod.code}
                  className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                    isOpen ? 'bg-[#FBFAF7] border-[#1B4D3E]/40 shadow-sm' : 'bg-white border-[#E6E2DA]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenModuleIdx(isOpen ? null : idx)}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#FBFAF7] transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5">
                      <span
                        className={`inline-flex w-fit px-2.5 py-1 rounded-lg font-mono text-xs font-bold ${
                          isOpen ? 'bg-[#1B4D3E] text-white' : 'bg-[#EAF1ED] text-[#1B4D3E]'
                        }`}
                      >
                        {mod.code}
                      </span>
                      <div>
                        <h3 className="text-sm sm:text-base font-extrabold text-[#111418]">{mod.title}</h3>
                        <div className="text-xs text-[#47505B] mt-0.5">
                          {mod.lessonsCount} • <span className="text-[#1B4D3E] font-semibold">{mod.deliverable}</span>
                        </div>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-[#47505B] shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-2 border-t border-[#E6E2DA] bg-white space-y-2.5">
                      {mod.lessons.map((lesson, lIdx) => (
                        <div
                          key={lIdx}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-[#111418] font-medium"
                        >
                          <Play className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5 fill-current" />
                          <span>{lesson}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="text-center pt-2">
            <ActionCheckoutButton
              href={checkoutUrls.academy_curriculo}
              onClick={() => handleCheckout('academy_curriculo')}
              label="DESTRAVAR ACESSO ÀS 22 AULAS + FERRAMENTAS"
              sublabel="Assista no computador ou pelo aplicativo Hotmart no celular"
              size="lg"
            />
          </div>
        </div>
      </section>

      {/* ARSENAL DE FERRAMENTAS PRONTAS + MAPA DAS 12 ABAS (60% Papel Quente #FBFAF7) */}
      <section id="arsenal" className="py-16 sm:py-24 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <Reveal className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1B4D3E]">
              Mais Que Um Curso: Ferramentas Editáveis Prontas
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#111418]">
              O arsenal completo que você baixa hoje mesmo para rodar na sua operação
            </h2>
          </Reveal>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                img: '/academy/cover-planilha.jpg',
                value: 'Avaliado em R$ 197',
                title: 'Planilha-Sistema FPV 12 Abas (.xlsx)',
                desc: '100% desbloqueada com menus suspensos para os 4 regimes, encargos A–F, escalas 12x36, Reforma IBS/CBS por fora e DRE automática.',
              },
              {
                img: '/academy/cover-proposta.jpg',
                value: 'Avaliado em R$ 147',
                title: 'Kit Proposta Blindada (Word + 10 Slides)',
                desc: 'Minuta editável .docx + Pitch Deck .pptx com defesa Súmula 331 TST, SLA, repactuação CCT e cláusula de salvaguarda da Reforma.',
              },
              {
                img: '/academy/cover-ebook.jpg',
                value: 'Avaliado em R$ 147',
                title: 'Manual Técnico + 6 Apostilas Gabaritadas',
                desc: 'Guias completos em PDF A4 com tabelas de produtividade IN 05/2017, checklists de CCT, fórmulas abertas e exercícios resolvidos.',
              },
              {
                img: '/academy/cover-curso.jpg',
                value: 'Presente VIP • R$ 197',
                title: '30 Dias VIP no Software SmartBid Hub',
                desc: 'Teste completo da plataforma web: envie propostas por Link Rastreável (saiba quando o cliente abriu), use IA de CCTs e Radar B2B por CNAE.',
                vip: true,
              },
            ].map((item, idx) => (
              <Reveal key={idx} delay={idx * 90}>
                <div
                  className={`h-full rounded-3xl overflow-hidden border transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl flex flex-col bg-white ${
                    item.vip ? 'border-[#1B4D3E] ring-1 ring-[#1B4D3E]/20' : 'border-[#E6E2DA]'
                  }`}
                >
                  <img src={item.img} alt={item.title} loading="lazy" className="w-full aspect-square object-cover" />
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#EAF1ED] text-[#1B4D3E]">
                        {item.value} • INCLUSO
                      </span>
                      <h3 className="text-base font-extrabold text-[#111418] leading-snug">{item.title}</h3>
                      <p className="text-xs leading-relaxed text-[#47505B]">{item.desc}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Mapa das 12 Abas */}
          <div className="rounded-3xl bg-white border border-[#E6E2DA] p-6 sm:p-10">
            <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">
                <FileSpreadsheet className="w-4 h-4" /> Arquitetura Interna da Planilha Mestra
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-[#111418]">
                As 12 Abas Interligadas que transformam seu Excel em um Sistema de Engenharia FPV
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {SPREADSHEET_TABS.map((tab) => (
                <div
                  key={tab.num}
                  className="p-3.5 rounded-2xl bg-[#FBFAF7] border border-[#E6E2DA] hover:border-[#1B4D3E]/35 transition-colors flex items-start gap-3"
                >
                  <span className="w-8 h-8 rounded-lg bg-[#1B4D3E] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {tab.num}
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-[#111418]">{tab.name}</div>
                    <p className="text-xs text-[#47505B] mt-0.5 leading-relaxed">{tab.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ROI / ESTUDOS DE CASO DE CAMPO (60% Branco #FFFFFF) */}
      <section className="py-16 sm:py-20 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1B4D3E]">
              Matemática Real de Retorno (ROI)
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#111418]">
              Quanto 1 único ajuste recupera no caixa da sua empresa logo no primeiro contrato
            </h2>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                tag: 'CASO REAL #01 • LIMPEZA EM CONDOMÍNIO (4 POSTOS)',
                metric: '+ R$ 26.880 / ano preservados',
                desc: 'Correção do cálculo "por fora" para Gross-up "por dentro" + ajuste do Simples Anexo IV (20% INSS Patronal) que antes saía direto do bolso do sócio.',
              },
              {
                tag: 'CASO REAL #02 • PORTARIA 24H ESCALA 12X36',
                metric: 'Zero Passivo Noturno & Intrajornada',
                desc: 'Inclusão exata do fator 1,1428 (hora reduzida noturna 52m30s) + reflexo de DSR e intrajornada na planilha aberta aprovada pelo síndico profissional.',
              },
              {
                tag: 'CASO REAL #03 • CONTRATO INDUSTRIAL B2B',
                metric: 'Vitória mesmo 11% acima do menor preço',
                desc: 'Uso da Proposta Blindada + 10 Slides demonstrando ao comprador que o concorrente mais barato não cobria piso + FGTS + INSS (risco Súmula 331 TST).',
              },
            ].map((c, idx) => (
              <Reveal key={idx} delay={idx * 100}>
                <div className="h-full p-6 sm:p-7 rounded-3xl bg-[#FBFAF7] border border-[#E6E2DA] space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#525B66]">{c.tag}</div>
                  <div className="text-xl sm:text-2xl font-black text-[#1B4D3E]">{c.metric}</div>
                  <p className="text-sm text-[#47505B] leading-relaxed">{c.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* O ESPECIALISTA + PROVA SOCIAL VERIFICADA NO LINKEDIN */}
      <section className="py-16 sm:py-24 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <Reveal>
            <div className="rounded-3xl bg-[#0D261E] text-white p-6 sm:p-10 lg:p-12 grid md:grid-cols-12 gap-8 lg:gap-10 items-center shadow-xl">
              <div className="md:col-span-4">
                <div className="relative rounded-3xl overflow-hidden border border-white/15 shadow-xl max-w-xs mx-auto">
                  <img
                    src="/academy/cristiano-silva.jpg"
                    alt="Cristiano Silva — Especialista em Facilities e Criador do SmartBid Hub"
                    loading="lazy"
                    className="w-full aspect-[4/5] object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/55 to-transparent">
                    <div className="font-black text-lg text-white">Cristiano Silva</div>
                    <div className="text-xs text-emerald-200 font-semibold">
                      Executivo de Facilities & Criador do SmartBid Hub
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-8 space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-bold uppercase tracking-wider">
                  <Award className="w-3.5 h-3.5" /> Trajetória Real Comprovada nas Gigantes do Setor
                </span>
                <h2 className="text-2xl sm:text-3xl font-black leading-tight">
                  Aprenda com quem gerenciou milhares de colaboradores nas maiores operações de Facilities do Brasil.
                </h2>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                  Nada de teoria de quem nunca assinou uma folha de ponto. <strong className="text-white">Cristiano Silva</strong>{' '}
                  construiu carreira executiva liderando operações complexas, precificação de grandes contratos e
                  eficiência operacional em referências nacionais do setor — incluindo{' '}
                  <strong className="text-white">8 anos como Gerente de Operações na Manserv</strong>,{' '}
                  <strong className="text-white">Gerente de Unidade na Orbenk</strong>,{' '}
                  <strong className="text-white">Gerente Corporativo e Head de Facilities na TerceirizeMais / Costa Oeste</strong>,
                  além de fundar o <strong className="text-white">SmartBid Hub</strong>.
                </p>

                <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
                  {[
                    { k: 'Manserv (8 Anos)', v: 'Gerente de Operações III em Contratos de Grande Porte' },
                    { k: 'Orbenk & Costa Oeste', v: 'Gerente de Unidade, Corporativo & Head de Facilities' },
                    { k: 'SmartBid Hub', v: 'Criador da Plataforma de Engenharia FPV & IA em Facilities' },
                  ].map((cred, idx) => (
                    <div key={idx} className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                      <div className="text-sm font-extrabold text-white">{cred.k}</div>
                      <div className="text-[11px] text-white/75 leading-snug mt-0.5">{cred.v}</div>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <a
                    href={CRISTIANO_LINKEDIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#111418] hover:bg-emerald-50 text-xs sm:text-sm font-extrabold transition-all shadow-md"
                  >
                    <span>Conferir Perfil Verificado no LinkedIn (2.300+ seguidores)</span>
                    <ArrowRight className="w-4 h-4 text-[#1B4D3E]" />
                  </a>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Vitrine dos 3 Prints Reais do LinkedIn (Prova Social Auditável) */}
          <Reveal delay={120}>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">
                    Histórico Profissional Público & Auditável
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#111418]">
                    Experiência executiva real que sustenta cada cálculo deste treinamento:
                  </h3>
                </div>
                <a
                  href={CRISTIANO_LINKEDIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-[#1B4D3E] hover:underline inline-flex items-center gap-1"
                >
                  Abrir LinkedIn em nova guia <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="grid md:grid-cols-3 gap-5 items-start">
                {[
                  {
                    src: '/academy/linkedin-perfil.jpg',
                    alt: 'Perfil Verificado LinkedIn Cristiano Silva — Gestão de Facilities & Tecnologia',
                    caption: 'Perfil Verificado • Gestão de Facilities & IA',
                  },
                  {
                    src: '/academy/linkedin-exp-1.jpg',
                    alt: 'Experiência Head de Facilities TerceirizeMais e Gerente Corporativo Costa Oeste',
                    caption: 'Head de Facilities & Gerente Corporativo de Filiais',
                  },
                  {
                    src: '/academy/linkedin-exp-2.jpg',
                    alt: 'Experiência Gerente de Unidade Orbenk e 8 anos Manserv Gerente de Operações III',
                    caption: 'Gerente de Unidade Orbenk & 8 Anos na Manserv',
                  },
                ].map((shot, idx) => (
                  <a
                    key={idx}
                    href={CRISTIANO_LINKEDIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block rounded-2xl bg-white border border-[#E6E2DA] p-3 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="rounded-xl overflow-hidden border border-[#E6E2DA]/70 bg-white">
                      <img
                        src={shot.src}
                        alt={shot.alt}
                        loading="lazy"
                        className="w-full h-auto object-contain"
                      />
                    </div>
                    <div className="pt-2.5 px-1 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#111418]">{shot.caption}</span>
                      <span className="text-[#1B4D3E] font-semibold group-hover:translate-x-0.5 transition-transform">
                        Ver →
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* OFERTA ÚNICA + EMPILHAMENTO DE VALOR (30% Verde Institucional #0D261E + Card Branco 60% + CTA Laranja 10%) */}
      <section id="oferta" className="py-16 sm:py-24 bg-[#0D261E] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-10 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-bold uppercase tracking-wider">
              Condição Especial de Lançamento • Acesso Imediato
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
              Tudo o que você recebe agora ao entrar para o SmartBid Academy
            </h2>
          </Reveal>

          <Reveal>
            <div className="rounded-3xl bg-white text-[#111418] shadow-2xl overflow-hidden border border-white/15">
              <div className="p-6 sm:p-8 border-b border-[#E6E2DA] space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#525B66] mb-2">
                  Os 6 entregáveis liberados na sua conta:
                </div>

                {VALUE_STACK.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      item.highlight ? 'bg-[#EAF1ED]/70 border-[#1B4D3E]/30' : 'bg-[#FBFAF7] border-[#E6E2DA]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-[#1B4D3E] text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <div>
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded mb-1 bg-[#EAF1ED] text-[#1B4D3E]">
                          {item.tag}
                        </span>
                        <div className="text-xs sm:text-sm font-bold text-[#111418] leading-snug">{item.title}</div>
                      </div>
                    </div>
                    <div className="text-xs sm:text-sm font-mono font-semibold text-[#525B66] line-through pl-8 sm:pl-0 shrink-0">
                      {item.price}
                    </div>
                  </div>
                ))}
              </div>

              {/* Preço Ancorado + Ponto de Ação Laranja (10%) */}
              <div className="p-6 sm:p-10 bg-[#FBFAF7] text-center space-y-6">
                <div className="space-y-1.5">
                  <div className="text-sm sm:text-base font-medium text-[#47505B]">
                    Soma individual dos entregáveis:{' '}
                    <span className="line-through font-bold text-[#111418]">R$ 1.382,00</span>
                  </div>
                  <div className="inline-block px-3.5 py-1 rounded-full bg-[#EAF1ED] text-[#1B4D3E] text-xs font-extrabold uppercase tracking-wide">
                    ECONOMIA IMEDIATA DE R$ 1.215,00 (88% OFF)
                  </div>
                </div>

                <div>
                  <div className="text-xs uppercase tracking-widest font-bold text-[#525B66]">
                    Investimento único hoje:
                  </div>
                  <div className="text-5xl sm:text-6xl font-black tracking-tight text-[#111418] mt-1">
                    12x de <span className="text-[#1B4D3E]">R$ 17,27</span>
                  </div>
                  <div className="text-base sm:text-xl font-bold text-[#47505B] mt-1.5">
                    ou <strong className="text-[#111418]">R$ 167,00 à vista</strong> no PIX ou Cartão
                  </div>
                  <div className="text-xs text-[#525B66] mt-1.5">
                    Menos de R$ 0,58 por dia — um único erro evitado em 1 servente já devolve mais de 20x esse valor.
                  </div>
                </div>

                <div className="max-w-xl mx-auto space-y-3">
                  <ActionCheckoutButton
                    href={checkoutUrls.academy_stack}
                    onClick={() => handleCheckout('academy_stack')}
                    label="SIM! QUERO ACESSO IMEDIATO POR R$ 167"
                    sublabel="Clique para finalizar no ambiente 100% seguro da Hotmart"
                    size="xl"
                    fullWidth
                  />

                  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-[#525B66] pt-1 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-[#1B4D3E]" /> Checkout Oficial Hotmart
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-[#1B4D3E]" /> Liberação Imediata no E-mail
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#1B4D3E]" /> 7 Dias de Garantia Total
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* GARANTIA BLINDADA DE 7 DIAS (60% Branco #FFFFFF) */}
      <section className="py-16 sm:py-20 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="rounded-3xl bg-[#FBFAF7] border border-[#E6E2DA] p-6 sm:p-10 flex flex-col md:flex-row items-center gap-6 sm:gap-8">
              <div className="w-22 h-22 rounded-3xl bg-[#1B4D3E] text-white flex flex-col items-center justify-center shrink-0 shadow-md p-4">
                <ShieldCheck className="w-10 h-10" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider mt-1">7 DIAS</span>
              </div>

              <div className="space-y-2.5 text-center md:text-left">
                <h3 className="text-xl sm:text-2xl font-black text-[#111418]">
                  O Risco É 100% Nosso: Teste Tudo Por 7 Dias Sem Compromisso
                </h3>
                <p className="text-sm sm:text-base text-[#47505B] leading-relaxed">
                  Inscreva-se agora, entre na plataforma, abra a <strong>Planilha-Sistema de 12 Abas</strong>, baixe os
                  modelos de <strong>Proposta Word e PowerPoint</strong> e ative seus <strong>30 Dias VIP</strong> no
                  SmartBid Hub. Se em até 7 dias você achar que não valeu 10 vezes os R$ 167 investidos, basta apertar
                  1 botão na Hotmart e devolvemos <strong>100% do seu dinheiro</strong>.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ + FECHAMENTO "OS 2 CAMINHOS" (60% Papel Quente #FBFAF7) */}
      <section className="py-16 sm:py-24 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div>
            <div className="text-center mb-10 space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-[#1B4D3E]">Dúvidas Frequentes</span>
              <h2 className="text-2xl sm:text-4xl font-black text-[#111418]">Perguntas Respondidas</h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((faq, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={idx} className="rounded-2xl bg-white border border-[#E6E2DA] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <span className="font-bold text-sm sm:text-base text-[#111418]">{faq.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#1B4D3E] shrink-0 transition-transform duration-300 ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 sm:px-6 pb-5 pt-2 text-sm text-[#47505B] leading-relaxed border-t border-[#E6E2DA]/60">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Fechamento Os 2 Caminhos */}
          <Reveal>
            <div className="rounded-3xl bg-[#0D261E] text-white p-7 sm:p-12 text-center space-y-6 shadow-xl">
              <span className="inline-block px-3.5 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-bold uppercase tracking-wider">
                Sua Decisão Agora
              </span>
              <h2 className="text-2xl sm:text-4xl font-black leading-tight max-w-2xl mx-auto">
                A partir deste momento, existem apenas dois caminhos:
              </h2>
              <div className="grid sm:grid-cols-2 gap-4 text-left max-w-3xl mx-auto text-sm">
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                  <div className="font-bold text-white/70 uppercase text-xs">Caminho 01 • Continuar no Escuro</div>
                  <p className="text-white/75 leading-relaxed">
                    Fechar esta página, seguir montando orçamentos na dúvida se o Anexo IV, o noturno ou a Reforma
                    Tributária estão corroendo sua margem e torcer para sobrar caixa.
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-white/10 border border-emerald-300/30 space-y-1.5">
                  <div className="font-bold text-emerald-200 uppercase text-xs">
                    Caminho 02 • Blindar Sua Empresa Hoje
                  </div>
                  <p className="text-white/95 leading-relaxed">
                    Investir <strong>12x de R$ 17,27</strong> com 7 dias de risco zero, baixar agora a Planilha de 12
                    Abas + Proposta Blindada + 30 Dias VIP do Sistema e assumir o controle do seu lucro.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <ActionCheckoutButton
                  href={checkoutUrls.academy_fechamento}
                  onClick={() => handleCheckout('academy_fechamento')}
                  label="BLINDAR MINHA PRECIFICAÇÃO AGORA • R$ 167"
                  sublabel="12x de R$ 17,27 ou R$ 167 à vista no PIX • Liberação em menos de 2 minutos"
                  size="lg"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* RODAPÉ LIMPO */}
      <footer className="bg-[#111418] text-white/65 py-10 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="font-bold text-white text-sm">SmartBid Academy • SmartBid Hub</div>
            <div className="mt-0.5">Silva Consultoria Empresarial LTDA • Todos os direitos reservados.</div>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/lp" className="hover:text-white transition-colors">
              Conhecer o Software
            </Link>
            <Link href="/termos" className="hover:text-white transition-colors">
              Termos de Uso
            </Link>
            <Link href="/privacidade" className="hover:text-white transition-colors">
              Privacidade (LGPD)
            </Link>
          </div>
        </div>
      </footer>

      {/* BARRA FIXA MOBILE (Fundo Claro 60% + Botão Laranja 10%) */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-[#E6E2DA] px-4 py-3 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-medium text-[#525B66] line-through">De R$ 1.382,00</div>
            <div className="text-sm font-black text-[#111418]">
              12x <span className="text-[#1B4D3E]">R$ 17,27</span>{' '}
              <span className="text-[11px] font-medium text-[#525B66]">(R$ 167)</span>
            </div>
          </div>
          <a
            href={checkoutUrls.academy_sticky_mobile}
            onClick={() => handleCheckout('academy_sticky_mobile')}
            className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white font-bold text-xs shadow-md shrink-0"
          >
            <span>GARANTIR VAGA</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
