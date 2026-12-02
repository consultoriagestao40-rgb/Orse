'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileSpreadsheet,
  Flame,
  Layers,
  Lock,
  Play,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  HOTMART_ACADEMY_167_URL,
  buildHotmartCheckoutUrl,
  trackHotmartCheckoutClick,
} from '@/lib/academyCheckout';
import '@/components/lp/lp.css';

type RegimeDemoKey = 'anexo4' | 'presumido' | 'reforma';

/**
 * Componente de transição suave ao entrar na tela (Scroll Reveal 60fps)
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
 * Botão Laranja de Alta Conversão com efeito Shimmer Luminoso + Elevação
 */
function OrangeCheckoutButton({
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
    lg: 'px-7 py-4 sm:px-9 sm:py-5 text-base sm:text-lg rounded-2xl',
    xl: 'px-8 py-5 sm:px-10 sm:py-6 text-base sm:text-xl rounded-2xl',
  }[size];

  return (
    <a
      href={href}
      onClick={onClick}
      className={`group relative overflow-hidden inline-flex flex-col items-center justify-center bg-gradient-to-r from-[#FF7A1A] via-[#FF5E00] to-[#EA580C] hover:from-[#FF882E] hover:via-[#FF6A00] hover:to-[#F97316] text-white font-extrabold tracking-tight shadow-[0_14px_38px_-6px_rgba(255,94,0,0.55)] hover:shadow-[0_20px_48px_-6px_rgba(255,94,0,0.75)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 border border-orange-300/30 ${sizeClasses} ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {/* Brilho em movimento contínuo */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2.5 text-center">
        <span>{label}</span>
        <ArrowRight className="w-5 h-5 shrink-0 group-hover:translate-x-1.5 transition-transform duration-300" />
      </span>
      {sublabel && (
        <span className="relative z-10 text-[11px] sm:text-xs font-semibold text-orange-100 mt-0.5">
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
      'Argumento matador de vendas B2B: os R$ 509,90 destacados por fora geram crédito tributário integral para o seu cliente PJ abater na operação dele!',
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
    a: 'Sim! Esse é um dos maiores medos de quem entra, e por isso desenhamos a Planilha-Sistema de 12 Abas como um painel guiado: você só preenche os campos brancos/destacados (salário da CCT, escala, benefícios e regime) e todas as fórmulas de encargos, gross-up, DRE e Reforma Tributária rodam sozinhas. Além disso, você ganha 30 dias VIP no Software SmartBid Hub, que faz tudo em tela web.',
  },
  {
    q: 'Se eu calcular todos os encargos certos, meu preço não vai ficar caro demais perto da concorrência?',
    a: 'Pelo contrário: primeiro você descobre seu "preço piso real" (Aba 12) para nunca pagar para trabalhar. Segundo, no Módulo 06 você recebe a Minuta Word + Apresentação de 10 Slides que mostram ao comprador corporativo o risco jurídico da Súmula 331 do TST ao contratar empresas amadoras com preço inexequível. É assim que empresas sérias ganham contratos sem entrar em leilão suicida.',
  },
  {
    q: 'Serve para quais tipos de serviços terceirizados?',
    a: 'Limpeza Técnica e Conservação, Portaria Presencial 12x36/24h, Controle de Acesso, Recepção, Copa, Jardinagem, Zeladoria, Manutenção Predial, Apoio Administrativo e Facilities multisseriços — tanto para clientes privados (condomínios, indústrias, clínicas, galpões, escolas) quanto como base técnica de composição para licitações (IN 05/2017).',
  },
  {
    q: 'O curso e a planilha já estão atualizados para a Reforma Tributária (CBS e IBS)?',
    a: '100% atualizados com a EC 132/2023 e a Lei Complementar 214/2025! Você aprende e aplica o cálculo de CBS e IBS "por fora" retirando o ISS da base (art. 12, § 2º, V), entende o impacto do Split Payment no capital de giro e já leva a cláusula contratual pronta de reequilíbrio automático (art. 374) na minuta editável.',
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
    academy_ferramentas: HOTMART_ACADEMY_167_URL,
    academy_stack: HOTMART_ACADEMY_167_URL,
    academy_garantia: HOTMART_ACADEMY_167_URL,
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
      'academy_ferramentas',
      'academy_stack',
      'academy_garantia',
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
    <div className="min-h-screen bg-[#FBFAF7] text-[#111418] selection:bg-[#FF6200] selection:text-white pb-24 md:pb-0 overflow-x-hidden">
      {/* ELEMENTO 01 • BARRA DE CONTEXTO, ESCASSEZ DE LOTE E AUTORIDADE */}
      <div className="bg-gradient-to-r from-[#FF6200] via-[#EA580C] to-[#C2410C] text-white px-4 py-2.5 text-center text-xs sm:text-sm font-semibold shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/25 text-white font-extrabold text-[11px] uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5 text-amber-200" /> Condição de Lançamento • 88% OFF
          </span>
          <span>
            Curso Completo + Planilha 12 Abas + Kit Proposta +{' '}
            <strong className="underline decoration-amber-200 underline-offset-2">
              30 Dias VIP do Software SmartBid Hub
            </strong>{' '}
            por apenas <strong>12x de R$ 17,27</strong>
          </span>
        </div>
      </div>

      {/* HEADER FIXO EXECUTIVO */}
      <header className="sticky top-0 z-40 bg-[#071913]/95 backdrop-blur-md border-b border-white/10 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/academy" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-[#1B4D3E] text-[#061510] flex items-center justify-center font-black text-sm shadow-sm">
              SB
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-base tracking-tight text-white">
                SmartBid <span className="text-[#FF7A1A]">Academy</span>
              </div>
              <div className="text-[11px] text-white/65 hidden sm:block">
                Engenharia de Custos & Precificação B2B
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-xs uppercase tracking-wider font-semibold text-white/75">
            <a href="#dor" className="hover:text-white transition-colors">
              O Problema
            </a>
            <a href="#simulador" className="hover:text-white transition-colors">
              Simulador Ao Vivo
            </a>
            <a href="#modulos" className="hover:text-white transition-colors">
              8 Módulos
            </a>
            <a href="#arsenal" className="hover:text-white transition-colors">
              Planilha + Proposta
            </a>
            <a href="#oferta" className="hover:text-[#FF7A1A] transition-colors">
              Oferta R$ 167
            </a>
          </nav>

          <OrangeCheckoutButton
            href={checkoutUrls.academy_topbar}
            onClick={() => handleCheckout('academy_topbar')}
            label="QUERO MINHA VAGA"
            size="sm"
          />
        </div>
      </header>

      {/* ELEMENTOS 02, 03, 04 E 05 • PRIMEIRA DOBRA DE IMPACTO (HEADLINE + SUBHEADLINE + VSL + CTA LARANJA) */}
      <section className="relative bg-[#071913] text-white pt-10 pb-16 sm:pt-16 sm:pb-24 overflow-hidden border-b border-white/10">
        {/* Luzes radiais de fundo para profundidade */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[480px] rounded-full bg-emerald-500/15 blur-[130px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 w-[520px] h-[360px] rounded-full bg-[#FF6200]/12 blur-[120px]"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Coluna Esquerda: Copy de Impacto na 1ª Dobra */}
            <div className="lg:col-span-7 space-y-5">
              {/* Supratexto explícito do Combo Tangível logo no topo da 1ª dobra */}
              <div className="inline-flex flex-wrap items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-[#FF6200]/20 via-emerald-500/15 to-white/5 border border-[#FF7A1A]/50 text-white text-xs sm:text-[13px] font-extrabold tracking-wide shadow-sm">
                <Sparkles className="w-4 h-4 text-[#FF8C38] shrink-0" />
                <span>
                  CURSO COMPLETO <span className="text-[#FF8C38]">+</span> PLANILHA DE FORMAÇÃO DE PREÇOS (12 ABAS){' '}
                  <span className="text-[#FF8C38]">+</span> KIT PROPOSTA BLINDADA{' '}
                  <span className="text-[#FF8C38]">+</span> 30 DIAS VIP DO SISTEMA
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[46px] font-black tracking-tight leading-[1.1] text-white">
                Pare de orçar no escuro: precifique qualquer contrato de terceirização em minutos com{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF9838] via-[#FF7A1A] to-[#FF5500]">
                  margem líquida blindada.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-2xl">
                Domine o método prático de <strong className="text-white">20+ anos em Facilities</strong> e já baixe
                pronto para usar hoje: o <strong className="text-[#FF9838]">Curso Completo (22 aulas)</strong> + a{' '}
                <strong className="text-[#FF9838]">Planilha-Sistema FPV de 12 Abas</strong> +{' '}
                <strong className="text-[#FF9838]">Proposta Editável (Word e PowerPoint c/ Súmula 331 TST)</strong> +{' '}
                <strong className="text-emerald-300">30 Dias VIP no Software SmartBid Hub</strong> — mesmo que hoje você
                não domine Excel, encargos ou a Reforma Tributária.
              </p>

              {/* Bullets rápidos de Desejo + Contorno do Medo */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                {[
                  'Descubra na hora o preço piso exato antes de dar desconto',
                  'Planilha 12 Abas desbloqueada: preencha e gere a DRE pronta',
                  '100% atualizado c/ Reforma Tributária (LC 214/2025)',
                  'Desarme concorrentes amadores usando a Súmula 331 TST',
                  '22 aulas curtas (5 a 12 min) direto na prática sem enrolação',
                  'BÔNUS VIP: 30 Dias Grátis no Software SmartBid Hub',
                ].map((b, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-sm text-white/90 font-medium">
                    <div className="w-5 h-5 rounded-full bg-[#FF6200]/20 border border-[#FF7A1A]/50 text-[#FF8C38] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                    <span>{b}</span>
                  </div>
                ))}
              </div>

              {/* CTA Laranja Principal na Primeira Dobra */}
              <div className="pt-2 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <OrangeCheckoutButton
                    href={checkoutUrls.academy_hero}
                    onClick={() => handleCheckout('academy_hero')}
                    label="QUERO BLINDAR MEUS ORÇAMENTOS AGORA"
                    sublabel="Acesso imediato à Planilha 12 Abas + 22 Aulas + Kit Proposta + 30d Software"
                    size="lg"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-white/70">
                  <span>
                    De <strong className="line-through text-rose-400">R$ 1.382,00</strong> por{' '}
                    <strong className="text-white text-sm">12x de R$ 17,27</strong> (ou R$ 167 à vista)
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                    <ShieldCheck className="w-4 h-4" /> Garantia Incondicional de 7 Dias
                  </span>
                </div>
              </div>
            </div>

            {/* Coluna Direita: VSL Real de 54s (Cristiano no Estúdio + Slide) */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl p-2 bg-gradient-to-b from-white/20 via-white/5 to-transparent border border-white/15 shadow-2xl">
                <div className="rounded-2xl overflow-hidden bg-[#040E0B] relative aspect-video border border-white/10">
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
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/20 flex flex-col items-center justify-center p-4">
                        <div className="relative flex items-center justify-center">
                          <span className="absolute w-20 h-20 rounded-full bg-[#FF6200]/50 animate-ping" />
                          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[#FF8429] to-[#EA580C] text-white flex items-center justify-center shadow-[0_0_40px_rgba(255,98,0,0.85)] group-hover:scale-110 transition-transform duration-300">
                            <Play className="w-8 h-8 fill-current ml-1" />
                          </div>
                        </div>
                        <div className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/75 border border-white/20 text-xs font-bold text-white backdrop-blur-sm">
                          <Volume2 className="w-3.5 h-3.5 text-[#FF7A1A]" /> Clique para assistir (0:54s) • Veja por dentro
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

                {/* Mini Vitrine de Entregáveis abaixo do Vídeo */}
                <div className="p-4 grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-base sm:text-lg font-black text-[#FF8C38]">12 Abas</div>
                    <div className="text-[11px] text-white/70 leading-tight">Planilha-Sistema Desbloqueada</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-base sm:text-lg font-black text-emerald-300">Word + PPT</div>
                    <div className="text-[11px] text-white/70 leading-tight">Kit Proposta Súmula 331</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-base sm:text-lg font-black text-amber-300">30 Dias VIP</div>
                    <div className="text-[11px] text-white/70 leading-tight">Software SmartBid Hub</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ELEMENTO 06 • FAIXA DE CREDIBILIDADE E AUTORIDADE DE CAMPO */}
      <section className="bg-[#0C261D] border-b border-white/10 py-6 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { num: '20+ Anos', label: 'De Trincheira Real em Contratos de Facilities' },
            { num: 'IN 05/2017', label: 'Padrão Auditável de Composição de Custos' },
            { num: 'LC 214/2025', label: 'Atualizado c/ Reforma Tributária (CBS/IBS)' },
            { num: 'R$ 0 Mensal', label: 'Planilha e Modelos Seus Para Sempre' },
          ].map((stat, idx) => (
            <div key={idx} className="space-y-0.5">
              <div className="text-xl sm:text-2xl font-black text-[#FF8C38]">{stat.num}</div>
              <div className="text-xs text-white/75 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ELEMENTO 07 • APROFUNDAMENTO NA DOR (PEDRO SOBRAL: A FERIDA ABERTA DO EMPRESÁRIO DE FACILITIES) */}
      <section id="dor" className="py-16 sm:py-24 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl mx-auto text-center mb-14 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-100 text-rose-900 text-xs font-extrabold uppercase tracking-wider">
              <AlertTriangle className="w-3.5 h-3.5" /> A Verdade Que Ninguém Te Conta Na Terceirização
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#111418] leading-tight">
              Você sua sangue para fechar o contrato, assume folha, falta às 6h da manhã... e no dia 5 descobre que{' '}
              <span className="text-rose-700">pagou para trabalhar?</span>
            </h2>
            <p className="text-base sm:text-lg text-[#47505B] leading-relaxed">
              Na locação de mão de obra, sua margem líquida real mora entre <strong>8% e 14%</strong>. Basta copiar a
              planilha errada da internet ou multiplicar o salário por um &ldquo;Fator K 2,2x&rdquo; para cair em uma
              destas <strong>4 armadilhas fatais</strong>:
            </p>
          </Reveal>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                loss: 'PREJUÍZO IMEDIATO DE ATÉ 23%',
                title: '1. Cotar Limpeza ou Vigilância achando que é Anexo III (e esquecer o Anexo IV)',
                desc: 'Limpeza, conservação e vigilância tributam no Anexo IV (LC 123/2006): os 20% de INSS Patronal + RAT NÃO estão dentro do DAS! Quem cota sem jogar o Grupo A na folha assina falência parcelada em 12 meses.',
              },
              {
                loss: 'COME 35% DO SEU LUCRO LÍQUIDO',
                title: '2. Somar impostos "por fora" em vez de calcular Gross-up "por dentro"',
                desc: 'Imposto incide sobre o valor total da Nota Fiscal, não sobre o custo. Multiplicar R$ 4.350 por 1,3233 gera R$ 5.756 — deixando um buraco invisível de R$ 672 por colaborador todos os meses frente ao preço correto de R$ 6.428.',
              },
              {
                loss: 'BOMBA-RELÓGIO NO TST',
                title: '3. Esquecer Hora Noturna Reduzida (1,1428), Intrajornada e DSR na escala 12x36',
                desc: 'Das 22h às 05h o relógio marca 7 horas, mas a CLT manda pagar 8 horas noturnas reduzidas (52m30s) com reflexo no DSR, férias, 13º e FGTS. Sem isso na planilha, o lucro inteiro evapora na primeira rescisão.',
              },
              {
                loss: 'CONTRATO TRAVADO EM 2026/2027',
                title: '4. Ignorar a Reforma Tributária (CBS/IBS) e o Split Payment Bancário',
                desc: 'A LC 214/2025 calcula CBS e IBS por fora sobre a base sem o ISS e retém o imposto automaticamente no pagamento da fatura. Quem assinar contrato hoje sem a Cláusula de Salvaguarda (Art. 374) vai absorver a conta sozinho.',
              },
            ].map((trap, idx) => (
              <Reveal key={idx} delay={idx * 90}>
                <div className="h-full p-6 sm:p-8 rounded-3xl bg-white border border-[#E6E2DA] hover:border-rose-300 hover:shadow-xl transition-all duration-300 group">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-extrabold mb-3">
                    <ShieldAlert className="w-3.5 h-3.5" /> {trap.loss}
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#111418] mb-2.5 leading-snug group-hover:text-rose-950 transition-colors">
                    {trap.title}
                  </h3>
                  <p className="text-sm text-[#47505B] leading-relaxed">{trap.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ELEMENTO 08 • DO CAOS AO DESEJO (ANTES VS. DEPOIS) */}
      <section className="py-16 sm:py-24 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF6200]">
              A Virada de Chave Comercial
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#111418]">
              A diferença brutal entre continuar cotando no escuro e dominar a Engenharia SmartBid
            </h2>
          </Reveal>

          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            {/* ANTES */}
            <Reveal delay={50}>
              <div className="h-full rounded-3xl bg-rose-50/50 border-2 border-rose-200/80 p-6 sm:p-8 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 text-rose-900 text-xs font-extrabold uppercase">
                  <XCircle className="w-4 h-4" /> Como 90% das Prestadoras Sofrem Hoje
                </div>
                <h3 className="text-xl font-extrabold text-rose-950">Orçamento no &ldquo;Achismo&rdquo; e Medo na Negociação</h3>
                <ul className="space-y-3 text-sm text-rose-950/85">
                  {[
                    'Leva horas catando cláusula de CCT e remendando fórmulas quebradas no Excel.',
                    'Quando o cliente pede "10% de desconto pra fechar agora", abaixa o preço rezando pra sobrar alguma coisa.',
                    'Manda um PDF simples de 1 página e perde contratos bons para aventureiros que mergulham preço.',
                    'Não sabe quanto capital de giro vai precisar nos primeiros 45 dias até receber a 1ª fatura.',
                    'Chega no dissídio anual e toma prejuízo porque o contrato não tinha cláusula técnica de repactuação.',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            {/* DEPOIS */}
            <Reveal delay={150}>
              <div className="h-full rounded-3xl bg-[#071913] text-white border-2 border-emerald-500/40 p-6 sm:p-8 space-y-4 shadow-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-300 text-xs font-extrabold uppercase">
                  <CheckCircle2 className="w-4 h-4" /> Você Ainda Hoje Com o SmartBid Academy
                </div>
                <h3 className="text-xl font-extrabold text-white">Precisão Cirúrgica no Centavo e Autoridade Executiva</h3>
                <ul className="space-y-3 text-sm text-white/90">
                  {[
                    'Monta qualquer posto 5x2, 6x1 ou 12x36 em minutos com memória aberta dos 4 Montantes (IN 05/2017).',
                    'Enxerga na Aba 12 o limite exato de negociação comercial sem sacrificar 1 centavo do lucro essencial.',
                    'Apresenta Proposta Blindada (Word + 10 Slides) expondo o risco da Súmula 331 TST ao cliente e justificando seu valor.',
                    'Calcula antes de assinar o capital de giro exato de implantação e o mês de Payback do contrato.',
                    'Já entrega contratos prontos para a Reforma Tributária (CBS/IBS Por Fora + Cláusula Art. 374 LC 214).',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#FF8C38] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          <Reveal delay={200} className="mt-10 text-center">
            <OrangeCheckoutButton
              href={checkoutUrls.academy_dor}
              onClick={() => handleCheckout('academy_dor')}
              label="QUERO PRECIFICAR COM SEGURANÇA ABSOLUTA"
              sublabel="12x de R$ 17,27 ou R$ 167 à vista • Liberação imediata na Hotmart"
              size="lg"
            />
          </Reveal>
        </div>
      </section>

      {/* ELEMENTO 09 • MECANISMO ÚNICO INTERATIVO (SIMULADOR FPV + REFORMA AO VIVO) */}
      <section id="simulador" className="py-16 sm:py-24 bg-[#071913] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl mx-auto text-center mb-10 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 text-[#FF8C38] text-xs font-extrabold uppercase tracking-wider">
              <Calculator className="w-3.5 h-3.5" /> Teste Agora o Motor Que Você Vai Receber
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              Clique abaixo e veja o impacto real de cada Regime e da Reforma Tributária no mesmo posto
            </h2>
            <p className="text-sm sm:text-base text-white/75">
              Essa engenharia inteira já vem <strong>100% automatizada</strong> na sua Planilha de 12 Abas e nos seus 30
              Dias VIP do Software SmartBid Hub:
            </p>
          </Reveal>

          {/* Seletores Interativos */}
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
                className={`px-4 sm:px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-300 cursor-pointer ${
                  regimeKey === btn.key
                    ? 'bg-gradient-to-r from-[#FF7A1A] to-[#EA580C] text-white shadow-[0_8px_25px_rgba(255,98,0,0.45)] scale-[1.03]'
                    : 'bg-white/10 text-white/80 hover:bg-white/15 border border-white/15'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Card Dinâmico */}
          <Reveal>
            <div className="max-w-4xl mx-auto rounded-3xl bg-white text-[#111418] p-6 sm:p-9 shadow-2xl transition-all duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E2DA] pb-5 mb-6">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#FF6200]">
                    {activeDemo.badge}
                  </div>
                  <h3 className="text-xl font-black text-[#111418] mt-0.5">{activeDemo.title}</h3>
                  <p className="text-xs text-[#47505B] mt-0.5">{activeDemo.subtitle}</p>
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-right shrink-0">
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
                  <div className="text-[11px] text-[#FF6200] font-bold mt-0.5">{activeDemo.ivaPorFora}</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#071913] text-white">
                <div className="space-y-1 max-w-xl">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#FF8C38]">
                    Insight de Trincheira
                  </div>
                  <p className="text-xs sm:text-sm text-white/90 leading-relaxed">{activeDemo.alertNote}</p>
                </div>
                <div className="sm:text-right shrink-0 border-t sm:border-t-0 border-white/15 pt-3 sm:pt-0">
                  <div className="text-[11px] uppercase tracking-wider text-white/70">Valor Final da NF</div>
                  <div className="text-2xl sm:text-3xl font-black text-emerald-300">{activeDemo.valorTotalNf}</div>
                </div>
              </div>

              <div className="mt-7 text-center">
                <OrangeCheckoutButton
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

      {/* ELEMENTO 10 • CONTORNO DO MEDO & QUALIFICAÇÃO ("MESMO QUE VOCÊ...") */}
      <section className="py-16 sm:py-20 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#1B4D3E]">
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
                  'Você já começa anos à frente da concorrência amadora: com estrutura de custos profissional, minuta jurídica e apresentação comercial de grande porte.',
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
                  <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#FF6200] flex items-center justify-center font-black text-sm">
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

      {/* ELEMENTO 11 • VITRINE ESTILO NETFLIX DOS 8 MÓDULOS + GRADE COMPLETA DAS 22 AULAS */}
      <section id="modulos" className="py-16 sm:py-24 bg-[#081C15] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <Reveal className="text-center max-w-3xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
              Área de Membros Cinematográfica • Hotmart Club
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              Conheça por dentro os 8 Módulos e as 22 Aulas Práticas que esperam por você
            </h2>
            <p className="text-sm sm:text-base text-white/75">
              Do zero absoluto da Convenção Coletiva até Reforma Tributária, Proposta Blindada e Máquina de Prospecção
              B2B:
            </p>
          </Reveal>

          {/* Vitrine Visual Estilo Netflix com as 8 Capas Oficiais */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5">
            {NETFLIX_POSTERS.map((poster, idx) => (
              <Reveal key={poster.code} delay={idx * 50}>
                <button
                  type="button"
                  onClick={() => setOpenModuleIdx(idx)}
                  className={`group relative rounded-2xl overflow-hidden border transition-all duration-300 text-left w-full cursor-pointer ${
                    openModuleIdx === idx
                      ? 'border-[#FF7A1A] ring-2 ring-[#FF7A1A]/50 -translate-y-1.5 shadow-[0_14px_30px_rgba(255,98,0,0.35)]'
                      : 'border-white/15 hover:-translate-y-1.5 hover:border-white/40'
                  }`}
                >
                  <img
                    src={poster.img}
                    alt={poster.label}
                    loading="lazy"
                    className="w-full aspect-[2/3] object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
                    <div className="text-[10px] font-extrabold text-[#FF8C38]">{poster.code}</div>
                  </div>
                </button>
              </Reveal>
            ))}
          </div>

          {/* Acordeão Detalhado das 22 Aulas */}
          <div className="max-w-4xl mx-auto space-y-3">
            {CURRICULUM_MODULES.map((mod, idx) => {
              const isOpen = openModuleIdx === idx;
              return (
                <div
                  key={mod.code}
                  className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                    isOpen ? 'bg-white text-[#111418] border-[#FF7A1A]' : 'bg-white/5 text-white border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenModuleIdx(isOpen ? null : idx)}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5">
                      <span
                        className={`inline-flex w-fit px-2.5 py-1 rounded-lg font-mono text-xs font-extrabold ${
                          isOpen ? 'bg-[#FF6200] text-white' : 'bg-white/10 text-emerald-300'
                        }`}
                      >
                        {mod.code}
                      </span>
                      <div>
                        <h3 className="text-sm sm:text-base font-extrabold">{mod.title}</h3>
                        <div className={`text-xs mt-0.5 ${isOpen ? 'text-[#47505B]' : 'text-white/65'}`}>
                          {mod.lessonsCount} •{' '}
                          <span className={isOpen ? 'text-[#1B4D3E] font-bold' : 'text-[#FF8C38] font-semibold'}>
                            {mod.deliverable}
                          </span>
                        </div>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-2 border-t border-[#E6E2DA] bg-[#FBFAF7] space-y-2.5">
                      {mod.lessons.map((lesson, lIdx) => (
                        <div key={lIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#111418] font-medium">
                          <Play className="w-4 h-4 text-[#FF6200] shrink-0 mt-0.5 fill-current" />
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
            <OrangeCheckoutButton
              href={checkoutUrls.academy_curriculo}
              onClick={() => handleCheckout('academy_curriculo')}
              label="DESTRAVAR ACESSO ÀS 22 AULAS + FERRAMENTAS"
              sublabel="Assista no computador ou pelo aplicativo Hotmart no celular"
              size="lg"
            />
          </div>
        </div>
      </section>

      {/* ELEMENTO 12 • ARSENAL VISUAL DE FERRAMENTAS PRONTAS & BÔNUS VIP */}
      <section id="arsenal" className="py-16 sm:py-24 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <Reveal className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF6200]">
              Mais Que Um Curso: Um Arsenal Operacional Pronto
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#111418]">
              Veja as ferramentas editáveis que você baixa hoje mesmo para usar na sua empresa
            </h2>
          </Reveal>

          {/* 4 Cards Visuais com as Artes Oficiais */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                img: '/academy/cover-planilha.jpg',
                value: 'Vendido por R$ 197',
                title: 'Planilha-Sistema FPV 12 Abas (.xlsx)',
                desc: '100% desbloqueada com menus suspensos para os 4 regimes, encargos A–F, escalas 12x36, Reforma IBS/CBS por fora e DRE automática.',
              },
              {
                img: '/academy/cover-proposta.jpg',
                value: 'Vendido por R$ 147',
                title: 'Kit Proposta Blindada (Word + 10 Slides)',
                desc: 'Minuta editável .docx + Pitch Deck .pptx com defesa Súmula 331 TST, SLA, repactuação CCT e cláusula de salvaguarda da Reforma.',
              },
              {
                img: '/academy/cover-ebook.jpg',
                value: 'Vendido por R$ 147',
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
                  className={`h-full rounded-3xl overflow-hidden border transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl flex flex-col ${
                    item.vip ? 'bg-[#071913] text-white border-[#FF7A1A]' : 'bg-[#FBFAF7] text-[#111418] border-[#E6E2DA]'
                  }`}
                >
                  <img src={item.img} alt={item.title} loading="lazy" className="w-full aspect-square object-cover" />
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                          item.vip ? 'bg-[#FF6200] text-white' : 'bg-[#EAF1ED] text-[#1B4D3E]'
                        }`}
                      >
                        {item.value} • INCLUSO GRÁTIS
                      </span>
                      <h3 className="text-base font-extrabold leading-snug">{item.title}</h3>
                      <p className={`text-xs leading-relaxed ${item.vip ? 'text-white/80' : 'text-[#47505B]'}`}>
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Raio-X das 12 Abas da Planilha */}
          <div className="rounded-3xl bg-[#FBFAF7] border border-[#E6E2DA] p-6 sm:p-10">
            <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1B4D3E]">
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
                  className="p-3.5 rounded-2xl bg-white border border-[#E6E2DA] hover:border-[#1B4D3E]/40 transition-colors flex items-start gap-3"
                >
                  <span className="w-8 h-8 rounded-lg bg-[#071913] text-[#FF8C38] font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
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

      {/* ELEMENTO 14 • IMPACTO FINANCEIRO CONCRETO (ESTUDOS DE CASO DE CAMPO) */}
      <section className="py-16 sm:py-20 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#1B4D3E]">
              Matemática Real de Retorno (ROI)
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#111418]">
              Veja quanto 1 único ajuste recupera no caixa da sua empresa logo no primeiro contrato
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
                <div className="h-full p-6 sm:p-7 rounded-3xl bg-white border border-[#E6E2DA] shadow-sm space-y-3">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#47505B]">{c.tag}</div>
                  <div className="text-xl sm:text-2xl font-black text-[#1B4D3E]">{c.metric}</div>
                  <p className="text-sm text-[#47505B] leading-relaxed">{c.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ELEMENTO 13 • AUTORIDADE REAL COM RETRATO OFICIAL DE CRISTIANO SILVA */}
      <section className="py-16 sm:py-24 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="rounded-3xl bg-[#071913] text-white p-6 sm:p-10 lg:p-12 grid md:grid-cols-12 gap-8 lg:gap-10 items-center shadow-2xl border border-white/10">
              <div className="md:col-span-5">
                <div className="relative rounded-3xl overflow-hidden border-2 border-[#FF7A1A]/50 shadow-2xl max-w-xs mx-auto">
                  <img
                    src="/academy/cristiano-silva.jpg"
                    alt="Cristiano Silva — Especialista em Facilities e Criador do SmartBid Hub"
                    loading="lazy"
                    className="w-full aspect-[4/5] object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/60 to-transparent">
                    <div className="font-black text-lg text-white">Cristiano Silva</div>
                    <div className="text-xs text-[#FF8C38] font-bold">
                      20+ Anos em Facilities • Criador do SmartBid Hub
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
                  <Award className="w-3.5 h-3.5" /> Quem Vai Pegar Na Sua Mão
                </span>
                <h2 className="text-2xl sm:text-3xl font-black leading-tight">
                  Não é teoria de palco. É engenharia forjada em mais de 20 anos de operação real em Facilities.
                </h2>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                  Empresário e consultor com mais de duas décadas na trincheira de contratos de Limpeza Técnica,
                  Portaria, Multisseriços e Terceirização B2B, fundador da{' '}
                  <strong className="text-white">Silva Consultoria Empresarial</strong> e arquiteto do software{' '}
                  <strong className="text-white">SmartBid Hub</strong>.
                </p>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                  Depois de auditar centenas de planilhas que sangravam caixa por erros invisíveis de encargos, escalas
                  e tributos, condensou todo o seu sistema operacional em um método direto para que qualquer dono ou
                  gestor de prestadora orce com segurança de multinacional.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ELEMENTO 15 • EMPILHAMENTO DE VALOR (ANCORAGEM R$ 1.382 → R$ 167) + BOTÃO LARANJA GIGANTE */}
      <section id="oferta" className="py-16 sm:py-24 bg-[#061510] text-white relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full bg-[#FF6200]/15 blur-[130px]"
        />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-10 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FF6200]/20 text-[#FF9838] border border-[#FF7A1A]/40 text-xs font-extrabold uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5" /> Oferta Única de Lançamento • Acesso Imediato
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight">
              Revise tudo o que você leva hoje por menos que uma pizza por mês
            </h2>
          </Reveal>

          <Reveal>
            <div className="rounded-3xl bg-white text-[#111418] shadow-2xl overflow-hidden border-2 border-[#FF7A1A]">
              {/* Lista de Valor Empilhado */}
              <div className="p-6 sm:p-8 border-b border-[#E6E2DA] space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#47505B] mb-2">
                  Tudo liberado na sua área de membros agora:
                </div>

                {VALUE_STACK.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      item.highlight ? 'bg-orange-50/90 border-[#FF7A1A]' : 'bg-[#FBFAF7] border-[#E6E2DA]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          item.highlight ? 'bg-[#FF6200] text-white' : 'bg-[#1B4D3E] text-white'
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <div>
                        <span
                          className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded mb-1 ${
                            item.highlight ? 'bg-[#FF6200] text-white' : 'bg-[#EAF1ED] text-[#1B4D3E]'
                          }`}
                        >
                          {item.tag}
                        </span>
                        <div className="text-xs sm:text-sm font-bold text-[#111418] leading-snug">{item.title}</div>
                      </div>
                    </div>
                    <div className="text-xs sm:text-sm font-mono font-bold text-rose-700/80 line-through pl-8 sm:pl-0 shrink-0">
                      {item.price}
                    </div>
                  </div>
                ))}
              </div>

              {/* Box de Preço Ancorado + CTA Laranja */}
              <div className="p-6 sm:p-10 bg-gradient-to-b from-white to-orange-50/40 text-center space-y-6">
                <div className="space-y-1.5">
                  <div className="text-sm sm:text-base font-bold text-[#47505B]">
                    Soma real de todos os itens separados:{' '}
                    <span className="line-through text-rose-700 font-extrabold">R$ 1.382,00</span>
                  </div>
                  <div className="inline-block px-3.5 py-1 rounded-full bg-emerald-100 text-[#1B4D3E] text-xs font-black uppercase tracking-wide">
                    VOCÊ ECONOMIZA R$ 1.215,00 HOJE (88% DE DESCONTO)
                  </div>
                </div>

                <div>
                  <div className="text-xs uppercase tracking-widest font-extrabold text-[#47505B]">
                    Seu investimento único hoje:
                  </div>
                  <div className="text-5xl sm:text-6xl font-black tracking-tight text-[#111418] mt-1">
                    12x de <span className="text-[#FF6200]">R$ 17,27</span>
                  </div>
                  <div className="text-base sm:text-xl font-extrabold text-[#111418] mt-1.5">
                    ou apenas <span className="text-[#1B4D3E] underline">R$ 167,00 à vista</span> no PIX ou Cartão
                  </div>
                  <div className="text-xs text-[#47505B] mt-1.5">
                    Menos de <strong>R$ 0,58 por dia</strong> — um único erro evitado em 1 servente já devolve mais de
                    20x esse valor.
                  </div>
                </div>

                <div className="max-w-xl mx-auto space-y-3">
                  <OrangeCheckoutButton
                    href={checkoutUrls.academy_stack}
                    onClick={() => handleCheckout('academy_stack')}
                    label="SIM! QUERO ACESSO IMEDIATO POR R$ 167"
                    sublabel="Clique para finalizar no ambiente 100% seguro da Hotmart"
                    size="xl"
                    fullWidth
                  />

                  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-[#47505B] pt-1 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-[#1B4D3E]" /> Pagamento Seguro Hotmart
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-[#FF6200]" /> Liberação Imediata no E-mail
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#1B4D3E]" /> 7 Dias de Garantia Incondicional
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ELEMENTO 16 • GARANTIA BLINDADA INCONDICIONAL DE 7 DIAS */}
      <section className="py-16 sm:py-20 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="rounded-3xl bg-[#FBFAF7] border-2 border-[#1B4D3E]/30 p-6 sm:p-10 flex flex-col md:flex-row items-center gap-6 sm:gap-8 shadow-lg">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-[#071913] to-[#1B4D3E] text-[#FF8C38] flex flex-col items-center justify-center shrink-0 shadow-lg border border-emerald-400/30">
                <ShieldCheck className="w-11 h-11" />
                <span className="text-[10px] font-black uppercase tracking-wider text-white mt-0.5">7 DIAS ZERO RISCO</span>
              </div>

              <div className="space-y-3 text-center md:text-left">
                <h3 className="text-xl sm:text-2xl font-black text-[#111418]">
                  O Risco É 100% Meu: Teste Tudo Por 7 Dias Sem Compromisso
                </h3>
                <p className="text-sm sm:text-base text-[#47505B] leading-relaxed">
                  Inscreva-se agora, entre na plataforma, abra a <strong>Planilha-Sistema de 12 Abas</strong>, baixe os
                  modelos de <strong>Proposta Word e PowerPoint</strong> e ative seus <strong>30 Dias VIP</strong> no
                  SmartBid Hub. Se em até 7 dias você achar que não valeu 10 vezes os R$ 167 investidos, basta apertar
                  1 botão na Hotmart e devolvemos <strong>100% do seu dinheiro na hora</strong>. Sem letras miúdas.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ELEMENTO 17 • QUEBRA DE OBJEÇÕES (FAQ) + FECHAMENTO "OS 2 CAMINHOS" (PEDRO SOBRAL) */}
      <section className="py-16 sm:py-24 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div>
            <div className="text-center mb-10 space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF6200]">
                Tire Sua Última Dúvida
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-[#111418]"> Perguntas Frequentes</h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((faq, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white border border-[#E6E2DA] overflow-hidden transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <span className="font-extrabold text-sm sm:text-base text-[#111418]">{faq.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#FF6200] shrink-0 transition-transform duration-300 ${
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

          {/* Fechamento Clássico Pedro Sobral: "Os 2 Caminhos" */}
          <Reveal>
            <div className="rounded-3xl bg-[#071913] text-white p-7 sm:p-12 text-center space-y-6 shadow-2xl border border-white/10">
              <span className="inline-block px-3.5 py-1 rounded-full bg-white/10 text-[#FF8C38] text-xs font-extrabold uppercase tracking-wider">
                Hora da Decisão
              </span>
              <h2 className="text-2xl sm:text-4xl font-black leading-tight max-w-2xl mx-auto">
                A partir deste segundo, você só tem dois caminhos na sua frente:
              </h2>
              <div className="grid sm:grid-cols-2 gap-4 text-left max-w-3xl mx-auto text-sm">
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                  <div className="font-extrabold text-rose-400 uppercase text-xs">Caminho 01 • Continuar Igual</div>
                  <p className="text-white/75 leading-relaxed">
                    Fechar esta página, continuar montando propostas na dúvida se o Anexo IV, o noturno ou a Reforma
                    Tributária estão comendo sua margem e torcer para sobrar caixa no fim do mês.
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 space-y-1.5">
                  <div className="font-extrabold text-emerald-300 uppercase text-xs">
                    Caminho 02 • Blindar Sua Empresa Hoje
                  </div>
                  <p className="text-white/90 leading-relaxed">
                    Investir míseros <strong>R$ 17,27 por mês</strong> (com 7 dias de risco zero), baixar agora a
                    Planilha de 12 Abas + Proposta Blindada + 30 Dias VIP do Software e assumir o controle absoluto do
                    seu lucro.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <OrangeCheckoutButton
                  href={checkoutUrls.academy_fechamento}
                  onClick={() => handleCheckout('academy_fechamento')}
                  label="ESCOLHO BLINDAR MINHA MARGEM AGORA • R$ 167"
                  sublabel="12x de R$ 17,27 ou R$ 167 à vista no PIX • Acesso em menos de 2 minutos"
                  size="lg"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* RODAPÉ */}
      <footer className="bg-[#061510] text-white/65 py-10 text-xs border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="font-extrabold text-white text-sm">SmartBid Academy • SmartBid Hub</div>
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

      {/* BARRA FIXA MOBILE COM BOTÃO LARANJA DE ALTO CONTRASTE */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#071913]/95 backdrop-blur-md border-t border-white/15 px-4 py-3 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="text-white">
            <div className="text-[10px] font-semibold text-rose-300 line-through">De R$ 1.382,00</div>
            <div className="text-sm font-black">
              12x <span className="text-[#FF8C38]">R$ 17,27</span>{' '}
              <span className="text-[11px] font-medium text-white/70">(R$ 167)</span>
            </div>
          </div>
          <a
            href={checkoutUrls.academy_sticky_mobile}
            onClick={() => handleCheckout('academy_sticky_mobile')}
            className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-gradient-to-r from-[#FF7A1A] to-[#EA580C] text-white font-extrabold text-xs shadow-[0_6px_20px_rgba(255,98,0,0.5)] shrink-0"
          >
            <span>GARANTIR VAGA</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
