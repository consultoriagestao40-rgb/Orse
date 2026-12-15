'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Lock,
  Play,
  ShieldCheck,
  Volume2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  HOTMART_ACADEMY_167_URL,
  CRISTIANO_LINKEDIN_URL,
  buildHotmartCheckoutUrl,
  trackHotmartCheckoutClick,
} from '@/lib/academyCheckout';
import '@/components/academy/academy.css';

type RegimeDemoKey = 'anexo4' | 'presumido' | 'reforma';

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
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delay}ms`,
        transitionDuration: '650ms',
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`transition-all will-change-transform ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Kicker editorial minimalista (sem pílula colorida e sem ícone clichê de IA)
 */
function SectionKicker({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D8AC69]">
      {children}
    </div>
  );
}

/**
 * Botão primário de alta conversão (estilo Kairos / Protagon):
 * Verde Esmeralda Vivo (#16C469) com texto preto nítido em caixa-alta Sora,
 * isolado contra o universo 100% Preto Obsidiana + Dourado Champagne.
 */
function PrimaryCtaButton({
  href,
  onClick,
  label,
  size = 'md',
  fullWidth = false,
}: {
  href: string;
  onClick: () => void;
  label: string;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}) {
  const sizes = {
    sm: 'px-5 py-2.5 text-[11px] rounded-lg',
    md: 'px-7 py-4 text-xs sm:text-[13px] rounded-lg',
    lg: 'px-9 py-4.5 text-xs sm:text-sm rounded-lg',
  }[size];

  return (
    <a
      href={href}
      onClick={onClick}
      className={`group inline-flex items-center justify-center gap-2.5 bg-[#16C469] hover:bg-[#22D678] text-[#03140A] font-extrabold uppercase tracking-[0.07em] shadow-[0_0_32px_rgba(22,196,105,0.28)] hover:shadow-[0_0_44px_rgba(22,196,105,0.46)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 ${sizes} ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      <span>{label}</span>
      <ArrowRight className="w-4 h-4 stroke-[2.5] shrink-0 group-hover:translate-x-0.5 transition-transform duration-300" />
    </a>
  );
}

const REGIME_DEMOS: Record<
  RegimeDemoKey,
  {
    badge: string;
    title: string;
    subtitle: string;
    custoMontanteABC: string;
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
    custoMontanteABC: 'R$ 4.350,00',
    encargosClt: '78,25% (Grupos A–F c/ INSS 20%)',
    bdiLucro: '6,00% Adm + 10,00% Lucro',
    tributosPorDentro: '7,80% (DAS Efetivo Anexo IV)',
    precoBaseServico: 'R$ 5.708,66',
    ivaPorFora: 'R$ 0,00 (Regime Atual)',
    valorTotalNf: 'R$ 5.708,66',
    lucroLiquidoReais: 'R$ 570,87 / mês',
    alertNote:
      'Quem cota Limpeza achando que é Anexo III esquece os 20% de INSS Patronal sobre a folha e amarga prejuízo líquido já no 1º mês.',
  },
  presumido: {
    badge: 'Lucro Presumido • Padrão Corporativo B2B',
    title: 'Posto Servente de Limpeza 44h (1 Colaborador)',
    subtitle: 'PIS 0,65% + COFINS 3,00% + ISS 5,00% + IRPJ 4,80% + CSLL 2,88% (Gross-up Por Dentro)',
    custoMontanteABC: 'R$ 4.350,00',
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
    custoMontanteABC: 'R$ 4.350,00',
    encargosClt: '78,25% (Grupo A 36,80% + B a F)',
    bdiLucro: '6,00% Adm + 10,00% Lucro',
    tributosPorDentro: '12,68% (ISS 5,00% + IRPJ/CSLL 7,68%)',
    precoBaseServico: 'R$ 6.099,27',
    ivaPorFora: '+ R$ 509,90 (CBS 8,80% s/ Base sem ISS)',
    valorTotalNf: 'R$ 6.609,17',
    lucroLiquidoReais: 'R$ 609,93 / mês',
    alertNote:
      'Diferencial comercial B2B: os R$ 509,90 destacados por fora geram crédito tributário integral para o seu cliente PJ abater na operação dele.',
  },
};

const NETFLIX_POSTERS = [
  { code: 'MÓD. 00', img: '/academy/mod-00.webp', label: 'Boas-Vindas & Acesso VIP' },
  { code: 'MÓD. 01', img: '/academy/mod-01.webp', label: '4 Montantes & Gross-Up' },
  { code: 'MÓD. 02', img: '/academy/mod-02.webp', label: 'CCT, Escalas & Adicionais' },
  { code: 'MÓD. 03', img: '/academy/mod-03.webp', label: 'Encargos CLT Grupos A–F' },
  { code: 'MÓD. 04', img: '/academy/mod-04.webp', label: 'EPIs, m² & Máquinas' },
  { code: 'MÓD. 05', img: '/academy/mod-05.webp', label: '4 Regimes & Reforma IVA' },
  { code: 'MÓD. 06', img: '/academy/mod-06.webp', label: 'Proposta Súmula 331 & Giro' },
  { code: 'BÔNUS', img: '/academy/mod-bonus.webp', label: 'Máquina Comercial B2B' },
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
      'Aula 1.1 • Arquitetura dos 4 Montantes FPV (Montante A: Mão de Obra, B: Insumos, C: Benefícios e D: BDI)',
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
  { num: '09', name: 'QUADRO RESUMO FPV', desc: 'Consolidação Montante A + B (Insumos) + C (Benefícios) + D (BDI).' },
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
    title: '30 Dias de Acesso VIP Completo ao Software SmartBid Hub (Motor FPV + CCT + Link Rastreável + CRM)',
    tag: 'Presente VIP Incluso',
    price: 'R$ 197,00',
    highlight: true,
  },
];

const FAQS = [
  {
    q: 'Não sou bom em Excel nem em contabilidade. Vou conseguir usar?',
    a: 'Sim. A Planilha-Sistema de 12 Abas funciona como um painel guiado: você só preenche os campos de entrada (salário da CCT, escala, benefícios e regime) e todas as fórmulas de encargos, gross-up, DRE e Reforma Tributária calculam sozinhas. Além disso, você recebe 30 dias VIP no Software SmartBid Hub.',
  },
  {
    q: 'Se eu calcular todos os encargos certos, meu preço não vai ficar caro perto da concorrência?',
    a: 'Primeiro você descobre seu "preço piso real" (Aba 12) para nunca pagar para trabalhar. Segundo, no Módulo 06 você recebe a Minuta Word + Apresentação de 10 Slides que demonstram ao comprador corporativo o risco jurídico da Súmula 331 do TST ao contratar propostas inexequíveis.',
  },
  {
    q: 'Serve para quais tipos de serviços terceirizados?',
    a: 'Limpeza Técnica e Conservação, Portaria Presencial 12x36/24h, Controle de Acesso, Recepção, Copa, Jardinagem, Zeladoria, Manutenção Predial, Apoio Administrativo e Facilities multisseriços — tanto contratos privados quanto base de composição IN 05/2017.',
  },
  {
    q: 'Já está atualizado para a Reforma Tributária (CBS e IBS)?',
    a: '100% atualizado com a EC 132/2023 e a Lei Complementar 214/2025: cálculo de CBS e IBS "por fora" retirando o ISS da base (art. 12, § 2º, V), impacto do Split Payment no capital de giro e cláusula contratual pronta de reequilíbrio automático (art. 374).',
  },
  {
    q: 'Quanto tempo duram as aulas?',
    a: 'São 22 aulas objetivas de 5 a 12 minutos cada, direto na tela da planilha e em contratos reais. Você assiste no seu ritmo e já pode baixar e usar a Planilha e a Proposta nos primeiros 10 minutos após a inscrição.',
  },
  {
    q: 'Como funcionam os 30 Dias VIP no Software SmartBid Hub?',
    a: 'Assim que sua inscrição é confirmada na Hotmart, a Aula 00 libera seu acesso VIP de 30 dias ao SmartBid Hub sem custo adicional: monte orçamentos automatizados, dispare propostas por link rastreável e mapeie empresas da sua região por CNAE.',
  },
  {
    q: 'Os arquivos (Planilha .xlsx, Word .docx, PowerPoint .pptx e Apostilas) ficam comigo para sempre?',
    a: 'Sim. Todos os arquivos são liberados para download vitalício, 100% desbloqueados e editáveis para personalizar com a marca da sua empresa. O acesso às videoaulas na Hotmart Club permanece ativo por 12 meses.',
  },
  {
    q: 'Como funciona a garantia de 7 dias?',
    a: 'Você tem 7 dias corridos de garantia incondicional processada diretamente pela Hotmart. Se entrar, baixar os materiais e entender que não era o momento, basta solicitar o reembolso em 1 clique para receber 100% do valor de volta.',
  },
];

const PLANILHA_PREVIEWS = [
  {
    id: 'tributos',
    aba: 'Aba 02 · Tributos & Reforma',
    titulo: 'Enquadramento Tributário & Reforma (IBS / CBS)',
    destaque: 'Simples (Anexo III/IV), Lucro Presumido e Lucro Real em 1 clique',
    descricao:
      'Escolha o regime e o cenário da Reforma Tributária nas células em amarelo dourado. Todas as alíquotas, o divisor por dentro, a CBS por fora (LC 214/2025) e o Grupo A do INSS se ajustam automaticamente nas 12 abas.',
    img: '/academy/planilha-preview-tributos.webp',
  },
  {
    id: 'encargos',
    aba: 'Aba 03 · Encargos CLT',
    titulo: 'Encargos Sociais e Trabalhistas (Grupos A a F)',
    destaque: 'Base IN 05/2017 com provisão de férias, 13º, rescisão e incidência F',
    descricao:
      'Todos os 6 grupos de encargos trabalhistas abertos rubrica por rubrica (INSS, FGTS, Sistema S, RAT×FAP, repositor de férias, aviso prévio, multa 40% e incidência cumulativa do Grupo F) — zero risco de esquecer passivo oculto.',
    img: '/academy/planilha-preview-encargos.webp',
  },
  {
    id: 'extrato',
    aba: 'Aba 10 · Extrato FPV',
    titulo: 'Extrato Oficial de Custos (Montantes A, B, C e D)',
    destaque: 'Visão completa de folha, insumos, benefícios CCT, BDI e impostos',
    descricao:
      'Consolidação automática dos Montantes A (mão de obra + encargos), B (uniformes, EPIs, químicos, máquinas depreciadas e descartáveis), C (benefícios CCT) e D (BDI + impostos por dentro e CBS por fora).',
    img: '/academy/planilha-preview-extrato.webp',
  },
  {
    id: 'dre',
    aba: 'Aba 11 · Proposta & DRE',
    titulo: 'Quadro Comercial de Venda + DRE Executiva do Contrato',
    destaque: 'Preço unitário por posto + lucro líquido real mensal e anual',
    descricao:
      'Quadro final pronto para colar na proposta comercial e DRE completa comprovando quanto sobra de lucro líquido real no bolso (em R$ e %) antes de você enviar o orçamento ao cliente.',
    img: '/academy/planilha-preview-dre.webp',
  },
];

export default function AcademyLandingPage() {
  const [vslPlaying, setVslPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [regimeKey, setRegimeKey] = useState<RegimeDemoKey>('reforma');
  const [openModuleIdx, setOpenModuleIdx] = useState<number | null>(1);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [activePreviewIdx, setActivePreviewIdx] = useState<number>(0);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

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
    <div className="min-h-screen bg-[#02040D] text-white selection:bg-[#D8AC69] selection:text-[#02040D] pb-24 md:pb-0 overflow-x-hidden">
      {/* HEADER SÓBRIO E MINIMALISTA (Obsidiana #02040D + Fio Dourado Sutil) */}
      <header className="sticky top-0 z-40 bg-[#02040D]/90 backdrop-blur-md border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <Link href="/academy" className="flex items-center gap-3">
            <div className="flex flex-col leading-none">
              <span className="text-[9px] font-semibold uppercase tracking-[0.28em] text-[#D8AC69]">
                FORMAÇÃO EXECUTIVA
              </span>
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-white mt-0.5">
                SMARTBID <span className="academy-gold-text">ACADEMY</span>
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-white/70">
            <a href="#diagnostico" className="hover:text-white transition-colors">
              O Método
            </a>
            <a href="#modulos" className="hover:text-white transition-colors">
              Módulos
            </a>
            <a href="#simulador" className="hover:text-white transition-colors">
              Simulador FPV
            </a>
            <a href="#arsenal" className="hover:text-white transition-colors">
              Ferramentas
            </a>
            <a href="#especialista" className="hover:text-white transition-colors">
              Mentor
            </a>
            <a href="#oferta" className="text-[#F0CE99] hover:text-white transition-colors">
              Investimento
            </a>
          </nav>

          <PrimaryCtaButton
            href={checkoutUrls.academy_topbar}
            onClick={() => handleCheckout('academy_topbar')}
            label="Garantir Vaga"
            size="sm"
          />
        </div>
      </header>

      {/* 1. HERO CINEMATOGRÁFICO DARK & GOLD (Estilo Wendell Carvalho / Protagon) */}
      <section
        className="relative pt-12 pb-16 sm:pt-20 sm:pb-24 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(760px 440px at 78% 36%, rgba(204, 143, 78, 0.14), transparent 70%), radial-gradient(600px 380px at 18% 10%, rgba(204, 143, 78, 0.06), transparent 70%)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Coluna Esquerda: Tipografia Esculpida Branca + Ouro Champagne */}
            <div className="lg:col-span-7 space-y-6">
              {/* Tag fina com borda 1px dourada e ponto vivo */}
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-[#D8AC69]/35 bg-[#080B18]/80">
                <span className="w-2 h-2 rounded-full bg-[#16C469]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90">
                  INSCRIÇÕES ABERTAS • ATUALIZADO LC 214/2025
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[48px] font-extrabold tracking-[-0.03em] leading-[1.09] text-white">
                Pare de orçar no escuro:{' '}
                <span className="academy-gold-text">
                  domine a engenharia de preços que blinda o lucro na terceirização
                </span>
              </h1>

              <p className="text-base sm:text-[17px] text-[#A3A9B7] leading-[1.68] max-w-xl font-normal">
                O treinamento prático de Cristiano Silva que entrega o método real das grandes operações de Facilities —
                já com a Planilha-Sistema de 12 Abas, Minuta Blindada e 30 dias VIP no Software SmartBid Hub.
              </p>

              {/* Par de Botões Executivo (Primário Verde + Secundário Ghost Dourado) */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <PrimaryCtaButton
                  href={checkoutUrls.academy_hero}
                  onClick={() => handleCheckout('academy_hero')}
                  label="Garantir minha inscrição"
                  size="md"
                />
                <a
                  href="#modulos"
                  className="inline-flex items-center justify-center px-6 py-4 rounded-lg border border-[#D8AC69]/30 hover:border-[#F0CE99]/60 bg-white/[0.02] hover:bg-white/[0.05] text-[#F0CE99] text-xs sm:text-[13px] font-bold uppercase tracking-[0.07em] transition-all"
                >
                  Conhecer os 8 módulos
                </a>
              </div>

              {/* Micro-ancoragem limpa */}
              <div className="pt-1 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8E95A5]">
                <span>
                  De <span className="line-through text-white/35">R$ 1.382</span> por{' '}
                  <strong className="text-white font-semibold">12x de R$ 17,27</strong> (ou R$ 167 à vista)
                </span>
                <span className="text-[#D8AC69]">• 7 dias de garantia incondicional</span>
              </div>
            </div>

            {/* Coluna Direita: Player Nativo Vertical 9:16 HD c/ Legenda Dinâmica (Zero marca externa) */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-[325px] sm:max-w-[350px] rounded-2xl p-2.5 bg-[#080B18] border border-[#D8AC69]/30 shadow-[0_32px_90px_rgba(0,0,0,0.85)]">
                <div className="rounded-xl overflow-hidden bg-[#02040D] relative aspect-[9/16] border border-white/[0.08]">
                  {!vslPlaying ? (
                    <button
                      type="button"
                      onClick={handlePlayVsl}
                      aria-label="Assistir apresentação completa da SmartBid Academy"
                      className="group relative w-full h-full block text-left cursor-pointer"
                    >
                      <img
                        src="/academy/vsl-vertical-poster.webp"
                        srcSet="/academy/vsl-vertical-poster-360.webp 360w, /academy/vsl-vertical-poster.webp 540w"
                        sizes="(max-width: 768px) 325px, 350px"
                        width={540}
                        height={960}
                        fetchPriority="high"
                        decoding="async"
                        alt="Cristiano Silva apresentando a SmartBid Academy"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#02040D]/80 via-black/15 to-transparent group-hover:via-black/5 transition-colors flex flex-col items-center justify-end pb-10 p-4">
                        <div className="relative flex items-center justify-center">
                          <span className="absolute w-20 h-20 rounded-full border border-[#F0CE99]/45 bg-[#D8AC69]/15" />
                          <div
                            className="relative w-16 h-16 rounded-full text-[#050608] flex items-center justify-center shadow-[0_12px_36px_rgba(216,172,105,0.5)] group-hover:scale-105 transition-transform duration-300"
                            style={{
                              background: 'linear-gradient(135deg, #CC8F4E 0%, #F0CE99 50%, #C68A47 100%)',
                            }}
                          >
                            <Play className="w-6 h-6 fill-current ml-0.5" />
                          </div>
                        </div>
                        <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#050712]/90 border border-[#D8AC69]/40 text-[#F0CE99] text-[11px] font-semibold uppercase tracking-[0.12em]">
                          <Volume2 className="w-3.5 h-3.5 text-[#F0CE99]" /> Assistir apresentação • 1:55
                        </div>
                      </div>
                    </button>
                  ) : (
                    <video
                      ref={videoRef}
                      src="/academy/vsl-vertical-hd.mp4"
                      poster="/academy/vsl-vertical-poster.webp"
                      controls
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 4 CARDS DE NÚMEROS EM OURO CHAMPAGNE (Padrão exato Wendell Carvalho) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-14 sm:mt-20">
            {[
              { num: '+20 Anos', label: 'LIDERANDO FACILITIES' },
              { num: '22 Aulas', label: 'DIRETO NA PRÁTICA' },
              { num: '12 Abas', label: 'PLANILHA-SISTEMA FPV' },
              { num: '30 Dias', label: 'VIP NO SMARTBID HUB' },
            ].map((item, i) => (
              <div
                key={i}
                className="rounded-xl bg-[#070A16] border border-white/[0.06] py-6 px-4 text-center"
              >
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight academy-gold-text">
                  {item.num}
                </div>
                <div className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.16em] text-[#737B8C] mt-1.5">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="academy-gold-line" />

      {/* 2. DIAGNÓSTICO EM GRADE ESCURA MINIMALISTA (Zero caixas coloridas gritantes) */}
      <section id="diagnostico" className="py-20 sm:py-28 bg-[#050814]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl mx-auto text-center space-y-4 mb-14">
            <SectionKicker>VOCÊ SE IDENTIFICA?</SectionKicker>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] leading-tight text-white">
              Você trabalha o mês inteiro com equipe em campo...{' '}
              <span className="academy-gold-text">e mesmo assim o caixa nunca sobra</span>
            </h2>
            <p className="text-sm sm:text-base text-[#8E95A5] leading-relaxed max-w-2xl mx-auto">
              Em contratos de mão de obra intensiva, um único erro de alíquota ou provisão drena 12 meses de lucro
              líquido antes mesmo de a equipe pisar no cliente.
            </p>
          </Reveal>

          <Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                'Multiplica o salário base por um "fator 2,2x" sem abrir férias, 1/3 constitucional, 13º e rescisão real.',
                'Confunde Simples Nacional Anexo III com Anexo IV e esquece os 20% de INSS Patronal por fora do DAS.',
                'Ignora a hora noturna reduzida (52m30s = 1,1428) e o reflexo de intrajornada nos postos 12x36.',
                'Aplica impostos como markup simples em vez de calcular o Gross-up real por dentro da Nota Fiscal.',
                'Não dimensiona capital de giro de implantação e sofre nos primeiros 60 dias até receber a 1ª fatura.',
                'Entra mudo em leilão de menor preço contra concorrentes amadores inexequíveis e perde bons contratos.',
              ].map((pain, idx) => (
                <div
                  key={idx}
                  className="h-full rounded-xl bg-[#090D1D] border border-white/[0.06] p-6 flex items-start gap-3.5"
                >
                  <X className="w-4 h-4 text-rose-500/80 shrink-0 mt-1 stroke-[2.2]" />
                  <p className="text-sm text-[#9DA4B3] leading-relaxed">{pain}</p>
                </div>
              ))}
            </div>
          </Reveal>

          {/* Virada de chave em moldura dourada sóbria */}
          <Reveal delay={160} className="mt-10">
            <div className="rounded-2xl bg-[#090D1D] border border-[#D8AC69]/30 p-7 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F0CE99]">
                  A ENGENHARIA FPV RESOLVE ISSO NA RAIZ
                </div>
                <h3 className="text-lg sm:text-2xl font-bold text-white leading-snug">
                  Em menos de um fim de semana você substitui o achismo pela mesma estrutura auditável das gigantes do setor.
                </h3>
              </div>
              <div className="shrink-0 w-full lg:w-auto">
                <PrimaryCtaButton
                  href={checkoutUrls.academy_dor}
                  onClick={() => handleCheckout('academy_dor')}
                  label="Destravar minha vaga"
                  size="md"
                  fullWidth
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <div className="academy-gold-line" />

      {/* 3. VITRINE CINEMA DOS 8 MÓDULOS + ESTEIRA 100% FULL-BLEED SEM LIMITADORES */}
      <section id="modulos" className="py-20 sm:py-28 bg-[#02040D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-3xl mx-auto space-y-4 mb-12">
            <SectionKicker>CONTEÚDO PROGRAMÁTICO</SectionKicker>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-white">
              Por dentro dos 8 módulos da <span className="academy-gold-text">SmartBid Academy</span>
            </h2>
            <p className="text-sm sm:text-base text-[#8E95A5]">
              Clique em qualquer módulo na esteira abaixo para abrir a grade detalhada das 22 aulas:
            </p>
          </Reveal>
        </div>

        {/* ESTEIRA 100% DE BORDA A BORDA DO MONITOR (SEM max-w-7xl E SEM MÁSCARAS LATERAIS) */}
        <div className="academy-marquee-viewport py-4 mb-14">
          <div className="academy-marquee-track">
            {[0, 1, 2].map((loopIdx) => (
              <div
                key={loopIdx}
                aria-hidden={loopIdx > 0 ? 'true' : undefined}
                className="flex items-stretch gap-4 sm:gap-5 pr-4 sm:pr-5"
              >
                {NETFLIX_POSTERS.map((poster, idx) => (
                  <button
                    key={`${loopIdx}-${poster.code}`}
                    type="button"
                    tabIndex={loopIdx > 0 ? -1 : 0}
                    onClick={() => {
                      setOpenModuleIdx(idx);
                      const el = document.getElementById('grade-aulas');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className={`group relative w-[185px] sm:w-[225px] shrink-0 rounded-xl overflow-hidden border transition-all duration-300 text-left cursor-pointer bg-[#090D1D] ${
                      openModuleIdx === idx
                        ? 'border-[#F0CE99] ring-1 ring-[#F0CE99]/50 -translate-y-2 shadow-[0_18px_42px_-10px_rgba(216,172,105,0.4)]'
                        : 'border-white/[0.08] hover:border-[#D8AC69]/55 hover:-translate-y-2'
                    }`}
                  >
                    <img
                      src={poster.img}
                      alt={poster.label}
                      width={440}
                      height={660}
                      loading="lazy"
                      decoding="async"
                      className="w-full aspect-[2/3] object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Acordeão Escuro & Dourado */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3" id="grade-aulas">
          {CURRICULUM_MODULES.map((mod, idx) => {
            const isOpen = openModuleIdx === idx;
            return (
              <div
                key={mod.code}
                className={`rounded-xl border transition-all duration-300 overflow-hidden ${
                  isOpen
                    ? 'bg-[#090D1D] border-[#D8AC69]/45'
                    : 'bg-[#060916] border-white/[0.06] hover:border-white/[0.14]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenModuleIdx(isOpen ? null : idx)}
                  className="w-full px-5 sm:px-6 py-4.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                    <span
                      className={`inline-flex w-fit px-2.5 py-1 rounded text-[11px] font-bold tracking-wider ${
                        isOpen
                          ? 'bg-[#D8AC69]/20 text-[#F0CE99] border border-[#D8AC69]/40'
                          : 'bg-white/[0.04] text-[#9DA4B3]'
                      }`}
                    >
                      {mod.code}
                    </span>
                    <div>
                      <h3 className="text-sm sm:text-[15px] font-bold text-white">{mod.title}</h3>
                      <div className="text-xs text-[#8E95A5] mt-0.5">
                        {mod.lessonsCount} • <span className="text-[#D8AC69]">{mod.deliverable}</span>
                      </div>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8E95A5] shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-[#F0CE99]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-white/[0.06] bg-[#040611] space-y-2.5">
                    {mod.lessons.map((lesson, lIdx) => (
                      <div
                        key={lIdx}
                        className="flex items-start gap-3 text-xs sm:text-sm text-white/85 font-normal"
                      >
                        <Play className="w-3.5 h-3.5 text-[#D8AC69] shrink-0 mt-1 fill-current" />
                        <span>{lesson}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="academy-gold-line" />

      {/* 4. SIMULADOR EXECUTIVO INTERATIVO (Obsidiana + Ouro Champagne) */}
      <section id="simulador" className="academy-cv-section py-20 sm:py-28 bg-[#050814]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl mx-auto text-center mb-10 space-y-4">
            <SectionKicker>ENGENHARIA NA PRÁTICA</SectionKicker>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-white">
              Veja como o mesmo posto muda de preço entre os regimes e a{' '}
              <span className="academy-gold-text">Reforma Tributária</span>
            </h2>
            <p className="text-sm sm:text-base text-[#8E95A5]">
              Simulação real já configurada dentro da Planilha de 12 Abas e do Software SmartBid Hub:
            </p>
          </Reveal>

          <div className="flex flex-wrap justify-center gap-2.5 mb-8">
            {[
              { key: 'anexo4' as const, label: 'Simples Nacional • Anexo IV' },
              { key: 'presumido' as const, label: 'Lucro Presumido • Atual' },
              { key: 'reforma' as const, label: 'Reforma LC 214/2025 • CBS Por Fora' },
            ].map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => setRegimeKey(btn.key)}
                className={`px-4 sm:px-5 py-2.5 rounded-lg text-xs sm:text-[13px] font-semibold transition-all duration-300 cursor-pointer border ${
                  regimeKey === btn.key
                    ? 'bg-[#D8AC69]/15 border-[#F0CE99]/60 text-[#F0CE99]'
                    : 'bg-[#090D1D] border-white/[0.07] text-[#8E95A5] hover:text-white'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <Reveal>
            <div className="rounded-2xl bg-[#090D1D] border border-[#D8AC69]/25 p-6 sm:p-9 shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.07] pb-6 mb-6">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D8AC69]">
                    {activeDemo.badge}
                  </div>
                  <h3 className="text-xl font-bold text-white mt-1">{activeDemo.title}</h3>
                  <p className="text-xs text-[#8E95A5] mt-1">{activeDemo.subtitle}</p>
                </div>
                <div className="px-4 py-3 rounded-xl bg-[#040611] border border-[#D8AC69]/30 text-right shrink-0">
                  <div className="text-[10px] font-semibold text-[#A3A9B7] uppercase tracking-wider">
                    Lucro Líquido Preservado (10%)
                  </div>
                  <div className="text-xl font-extrabold academy-gold-text mt-0.5">
                    {activeDemo.lucroLiquidoReais}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 mb-6">
                <div className="p-4 rounded-xl bg-[#040611] border border-white/[0.06]">
                  <div className="text-xs text-[#8E95A5]">Custo Direto (Montantes A + B + C)</div>
                  <div className="text-xl font-bold text-white mt-1">{activeDemo.custoMontanteABC}</div>
                  <div className="text-[11px] text-[#737B8C] mt-1">{activeDemo.encargosClt}</div>
                </div>

                <div className="p-4 rounded-xl bg-[#040611] border border-white/[0.06]">
                  <div className="text-xs text-[#8E95A5]">Tributos s/ Base (Por Dentro)</div>
                  <div className="text-xl font-bold text-white mt-1">{activeDemo.tributosPorDentro}</div>
                  <div className="text-[11px] text-[#737B8C] mt-1">{activeDemo.bdiLucro}</div>
                </div>

                <div className="p-4 rounded-xl bg-[#040611] border border-white/[0.06]">
                  <div className="text-xs text-[#8E95A5]">Prestação s/ IVA + Destaque</div>
                  <div className="text-xl font-bold text-white mt-1">{activeDemo.precoBaseServico}</div>
                  <div className="text-[11px] text-[#F0CE99] font-medium mt-1">{activeDemo.ivaPorFora}</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl bg-[#040611] border border-[#D8AC69]/20">
                <div className="space-y-1 max-w-xl">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D8AC69]">
                    Leitura Executiva
                  </div>
                  <p className="text-xs sm:text-sm text-[#A3A9B7] leading-relaxed">{activeDemo.alertNote}</p>
                </div>
                <div className="sm:text-right shrink-0 border-t sm:border-t-0 border-white/[0.06] pt-3 sm:pt-0">
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[#8E95A5]">Valor Final da NF</div>
                  <div className="text-2xl sm:text-3xl font-extrabold academy-gold-text mt-0.5">
                    {activeDemo.valorTotalNf}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <div className="academy-gold-line" />

      {/* 5. ARSENAL DE FERRAMENTAS + ARQUITETURA DAS 12 ABAS + CASOS DE ROI */}
      <section id="arsenal" className="academy-cv-section py-20 sm:py-28 bg-[#02040D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          <div>
            <Reveal className="text-center max-w-3xl mx-auto space-y-4 mb-12">
              <SectionKicker>FERRAMENTAS DE EXECUÇÃO</SectionKicker>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-white">
                Mais que aulas: o arsenal editável que você{' '}
                <span className="academy-gold-text">baixa e aplica hoje mesmo</span>
              </h2>
            </Reveal>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  img: '/academy/cover-planilha.webp',
                  value: 'Vendido por R$ 197',
                  title: 'Planilha-Sistema FPV 12 Abas (.xlsx)',
                  desc: '100% desbloqueada para os 4 regimes, encargos A–F, escalas 12x36, Reforma IBS/CBS por fora e DRE automática.',
                },
                {
                  img: '/academy/cover-proposta.webp',
                  value: 'Vendido por R$ 147',
                  title: 'Kit Proposta Blindada (Word + 10 Slides)',
                  desc: 'Minuta editável .docx + Pitch Deck .pptx com defesa Súmula 331 TST, SLA e cláusula de reequilíbrio.',
                },
                {
                  img: '/academy/cover-ebook.webp',
                  value: 'Vendido por R$ 147',
                  title: 'Manual Técnico + 6 Apostilas PDF',
                  desc: 'Tabelas oficiais de produtividade IN 05/2017, checklists de CCT, fórmulas abertas e estudos resolvidos.',
                },
                {
                  img: '/academy/cover-curso.webp',
                  value: 'Presente VIP • R$ 197',
                  title: '30 Dias VIP no Software SmartBid Hub',
                  desc: 'Envie propostas por Link Rastreável em tempo real, consulte CCTs com IA e mapeie empresas por CNAE.',
                  vip: true,
                },
              ].map((item, idx) => (
                <Reveal key={idx} delay={idx * 70}>
                  <div
                    className={`h-full rounded-xl overflow-hidden border transition-all duration-300 hover:-translate-y-1 flex flex-col bg-[#080B18] ${
                      item.vip ? 'border-[#D8AC69]/45' : 'border-white/[0.07]'
                    }`}
                  >
                    <img
                      src={item.img}
                      alt={item.title}
                      width={520}
                      height={520}
                      loading="lazy"
                      decoding="async"
                      className="w-full aspect-square object-cover border-b border-white/[0.06]"
                    />
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-2.5">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D8AC69]">
                        {item.value} • INCLUSO
                      </div>
                      <h3 className="text-[15px] font-bold text-white leading-snug">{item.title}</h3>
                      <p className="text-xs leading-relaxed text-[#8E95A5]">{item.desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* Mapa das 12 Abas em Grid Escuro Arquitetônico */}
          <div className="rounded-2xl bg-[#070A16] border border-white/[0.07] p-6 sm:p-10">
            <div className="text-center max-w-2xl mx-auto mb-9 space-y-2">
              <SectionKicker>ARQUITETURA DA PLANILHA MESTRA</SectionKicker>
              <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                As 12 Abas Interligadas que transformam seu Excel em um motor FPV
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {SPREADSHEET_TABS.map((tab) => (
                <div
                  key={tab.num}
                  className="p-4 rounded-xl bg-[#03050F] border border-white/[0.06] hover:border-[#D8AC69]/30 transition-colors flex items-start gap-3.5"
                >
                  <span className="w-8 h-8 rounded-lg bg-[#D8AC69]/12 border border-[#D8AC69]/30 text-[#F0CE99] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {tab.num}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white tracking-wide">{tab.name}</div>
                    <p className="text-xs text-[#8E95A5] mt-1 leading-relaxed">{tab.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3 Casos Reais de Retorno */}
          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                tag: 'CASO REAL 01 • CONDOMÍNIO 4 POSTOS',
                metric: '+ R$ 26.880 / ano',
                desc: 'Recuperados ao corrigir o cálculo "por fora" para Gross-up "por dentro" + inclusão correta dos 20% de INSS Patronal no Simples Anexo IV.',
              },
              {
                tag: 'CASO REAL 02 • PORTARIA 24H (12X36)',
                metric: 'Zero Passivo CLT',
                desc: 'Inclusão exata da hora noturna reduzida (fator 1,1428) + intrajornada e reflexo de DSR na planilha aberta aprovada pelo cliente.',
              },
              {
                tag: 'CASO REAL 03 • CONTRATO INDUSTRIAL',
                metric: '+11% Acima do Menor Preço',
                desc: 'Contrato fechado usando a Proposta Blindada para comprovar ao comprador o risco trabalhista (Súmula 331 TST) do concorrente mais barato.',
              },
            ].map((c, idx) => (
              <Reveal key={idx} delay={idx * 80}>
                <div className="h-full p-6 sm:p-7 rounded-xl bg-[#070A16] border border-white/[0.07] space-y-3">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#737B8C]">{c.tag}</div>
                  <div className="text-2xl font-extrabold academy-gold-text">{c.metric}</div>
                  <p className="text-sm text-[#9DA4B3] leading-relaxed">{c.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <div className="academy-gold-line" />

      {/* 5B. VEJA A PLANILHA FPV POR DENTRO (PRINTS REAIS DAS ABAS EM EXCEL) */}
      <section id="planilha-por-dentro" className="academy-cv-section py-20 sm:py-28 bg-[#050814]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <Reveal>
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#D8AC69]/35 bg-[#D8AC69]/10 text-[#F0CE99] text-[11px] font-semibold uppercase tracking-[0.18em]">
                Amostra Real · 12 Abas em Excel (.xlsx)
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.12] text-white">
                Veja a <span className="academy-gold-text">Planilha FPV por dentro</span> antes de se inscrever
              </h2>
              <p className="text-sm sm:text-base text-[#9DA4B3] leading-relaxed">
                Nada de tabela genérica travada. Clique nas abas abaixo para inspecionar a estrutura real de engenharia de custos que você recebe 100% desbloqueada e editável no Excel.
              </p>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div className="rounded-2xl bg-[#080B18] border border-[#D8AC69]/25 p-4 sm:p-6 lg:p-8 shadow-2xl space-y-6">
              {/* Abas interativas */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {PLANILHA_PREVIEWS.map((item, idx) => {
                  const active = idx === activePreviewIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActivePreviewIdx(idx)}
                      className={`text-left px-3.5 py-3 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#D8AC69]/15 border-[#D8AC69]/60 text-white shadow-md'
                          : 'bg-[#040711] border-white/[0.08] text-[#9DA4B3] hover:border-[#D8AC69]/30 hover:text-white'
                      }`}
                    >
                      <div className={`text-[10px] font-bold uppercase tracking-[0.15em] ${active ? 'text-[#F0CE99]' : 'text-[#737B8C]'}`}>
                        {item.aba}
                      </div>
                      <div className="text-xs sm:text-[13px] font-bold mt-1 leading-snug line-clamp-2">
                        {item.titulo}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Janela de Preview com Zoom */}
              {(() => {
                const current = PLANILHA_PREVIEWS[activePreviewIdx];
                return (
                  <div className="space-y-4">
                    <div
                      onClick={() => setLightboxOpen(true)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setLightboxOpen(true);
                      }}
                      className="group relative rounded-xl overflow-hidden border border-white/15 bg-white shadow-[0_20px_60px_rgba(0,0,0,0.65)] cursor-zoom-in"
                    >
                      <img
                        src={current.img}
                        alt={`${current.aba} — ${current.titulo}`}
                        width={1280}
                        height={768}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-auto block transition-transform duration-300 group-hover:scale-[1.01]"
                      />
                      <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#02040D]/85 border border-[#D8AC69]/40 text-[#F0CE99] text-xs font-semibold backdrop-blur-sm shadow-lg">
                        <ZoomIn className="w-3.5 h-3.5" />
                        Clique para ampliar
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
                      <div className="space-y-1 max-w-2xl">
                        <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#F0CE99]">
                          {current.destaque}
                        </div>
                        <p className="text-sm text-[#B7BECB] leading-relaxed">
                          {current.descricao}
                        </p>
                      </div>
                      <a
                        href={checkoutUrls.academy_stack}
                        onClick={() => handleCheckout('academy_planilha_preview')}
                        className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#16C469] hover:bg-[#13B05E] text-[#031B0E] font-extrabold text-sm tracking-tight shadow-[0_10px_30px_rgba(22,196,105,0.28)] transition-all"
                      >
                        Quero a Planilha + Formação
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                );
              })()}

              {/* Selos de garantia técnica */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.08] text-xs text-[#B7BECB]">
                {[
                  '12 abas 100% interligadas',
                  'Fórmulas abertas e auditáveis',
                  'Pronta para Reforma (IBS/CBS)',
                  'Download vitalício em .xlsx',
                ].map((badge) => (
                  <div key={badge} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#16C469] shrink-0" />
                    <span>{badge}</span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* LIGHTBOX DE ZOOM DA PLANILHA */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-6xl w-full space-y-3"
          >
            <div className="flex items-center justify-between text-white">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F0CE99]">
                  {PLANILHA_PREVIEWS[activePreviewIdx].aba}
                </div>
                <div className="text-sm sm:text-base font-bold">
                  {PLANILHA_PREVIEWS[activePreviewIdx].titulo}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                aria-label="Fechar ampliação"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-white/20 bg-white shadow-2xl">
              <img
                src={PLANILHA_PREVIEWS[activePreviewIdx].img}
                alt={PLANILHA_PREVIEWS[activePreviewIdx].titulo}
                width={1280}
                height={768}
                className="w-full h-auto block"
              />
            </div>
          </div>
        </div>
      )}

      <div className="academy-gold-line" />

      {/* 6. QUEM É CRISTIANO SILVA + PROVA AUDITÁVEL NO LINKEDIN */}
      <section id="especialista" className="academy-cv-section py-20 sm:py-28 bg-[#050814]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <Reveal>
            <div className="rounded-2xl bg-[#080B18] border border-[#D8AC69]/25 p-6 sm:p-10 lg:p-12 grid md:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="md:col-span-4">
                <div className="relative rounded-xl overflow-hidden border border-[#D8AC69]/30 max-w-xs mx-auto">
                  <img
                    src="/academy/cristiano-silva.webp"
                    alt="Cristiano Silva — Especialista em Facilities e Criador do SmartBid Hub"
                    width={520}
                    height={650}
                    loading="lazy"
                    decoding="async"
                    className="w-full aspect-[4/5] object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#02040D] via-[#02040D]/75 to-transparent">
                    <div className="font-bold text-base text-white">Cristiano Silva</div>
                    <div className="text-[11px] text-[#F0CE99] font-medium">
                      Executivo de Facilities & Fundador do SmartBid Hub
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-8 space-y-5">
                <SectionKicker>QUEM VAI GUIAR VOCÊ</SectionKicker>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight text-white">
                  Aprenda com quem gerenciou milhares de colaboradores nas{' '}
                  <span className="academy-gold-text">maiores operações de Facilities do país</span>
                </h2>
                <p className="text-sm sm:text-[15px] text-[#A3A9B7] leading-relaxed">
                  Nada de palco vazio ou teoria acadêmica distante do operacional. Cristiano Silva construiu trajetória
                  executiva liderando precificação de contratos corporativos e eficiência operacional em referências
                  nacionais — incluindo <strong className="text-white">8 anos como Gerente de Operações na Manserv</strong>,{' '}
                  <strong className="text-white">Gerente de Unidade na Orbenk</strong> e{' '}
                  <strong className="text-white">Gerente Corporativo e Head de Facilities na TerceirizeMais / Costa Oeste</strong>,
                  além de criar o ecossistema <strong className="text-[#F0CE99]">SmartBid Hub</strong>.
                </p>

                <div className="grid sm:grid-cols-3 gap-3 pt-1">
                  {[
                    { k: 'Manserv • 8 Anos', v: 'Gerente de Operações III em Contratos Corporativos' },
                    { k: 'Orbenk & Costa Oeste', v: 'Gerente de Unidade, Corporativo & Head de Facilities' },
                    { k: 'SmartBid Hub', v: 'Criador da Plataforma de Engenharia FPV & IA' },
                  ].map((cred, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-[#040611] border border-white/[0.06]">
                      <div className="text-xs font-bold text-[#F0CE99]">{cred.k}</div>
                      <div className="text-[11px] text-[#8E95A5] leading-snug mt-1">{cred.v}</div>
                    </div>
                  ))}
                </div>

                <div className="pt-1">
                  <a
                    href={CRISTIANO_LINKEDIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#F0CE99] hover:text-white border-b border-[#D8AC69]/50 pb-1 transition-colors"
                  >
                    <span>Verificar currículo público no LinkedIn (+2.300 seguidores)</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </Reveal>

          {/* 3 Capturas Auditáveis do LinkedIn */}
          <Reveal delay={100}>
            <div className="grid md:grid-cols-3 gap-5 items-start">
              {[
                {
                  src: '/academy/linkedin-perfil.webp',
                  w: 470,
                  h: 482,
                  alt: 'Perfil Verificado LinkedIn Cristiano Silva',
                  caption: 'Perfil Verificado • Gestão de Facilities & IA',
                },
                {
                  src: '/academy/linkedin-exp-1.webp',
                  w: 470,
                  h: 695,
                  alt: 'Experiência Head de Facilities TerceirizeMais e Costa Oeste',
                  caption: 'Head de Facilities & Gerente Corporativo',
                },
                {
                  src: '/academy/linkedin-exp-2.webp',
                  w: 470,
                  h: 754,
                  alt: 'Experiência Gerente de Unidade Orbenk e 8 anos Manserv',
                  caption: 'Gerente de Unidade Orbenk & 8 Anos Manserv',
                },
              ].map((shot, idx) => (
                <a
                  key={idx}
                  href={CRISTIANO_LINKEDIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block rounded-xl bg-[#080B18] border border-white/[0.07] hover:border-[#D8AC69]/45 p-3 transition-all duration-300"
                >
                  <div className="rounded-lg overflow-hidden bg-white">
                    <img
                      src={shot.src}
                      alt={shot.alt}
                      width={shot.w}
                      height={shot.h}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-auto object-contain"
                    />
                  </div>
                  <div className="pt-3 px-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-white/85">{shot.caption}</span>
                    <span className="text-[#D8AC69] group-hover:translate-x-0.5 transition-transform">Ver ↗</span>
                  </div>
                </a>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <div className="academy-gold-line" />

      {/* 7. OFERTA CENTRAL EM MOLDURA PRETO & OURO */}
      <section
        id="oferta"
        className="academy-cv-section py-20 sm:py-28 bg-[#02040D]"
        style={{
          backgroundImage:
            'radial-gradient(760px 420px at 50% 0%, rgba(204, 143, 78, 0.14), transparent 70%)',
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-12 space-y-4">
            <SectionKicker>INSCRIÇÃO OFICIAL</SectionKicker>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-white">
              Tudo o que você destrava hoje na <span className="academy-gold-text">SmartBid Academy</span>
            </h2>
          </Reveal>

          <Reveal>
            <div className="rounded-2xl bg-[#080B18] border border-[#D8AC69]/40 shadow-[0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden">
              <div className="p-6 sm:p-9 border-b border-white/[0.07] space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8E95A5] mb-3">
                  OS 6 ENTREGÁVEIS LIBERADOS IMEDIATAMENTE:
                </div>

                {VALUE_STACK.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      item.highlight
                        ? 'bg-[#D8AC69]/[0.08] border-[#D8AC69]/40'
                        : 'bg-[#040611] border-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-[#D8AC69]/20 border border-[#D8AC69]/45 text-[#F0CE99] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3 stroke-[2.8]" />
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D8AC69] mb-0.5">
                          {item.tag}
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-white leading-snug">{item.title}</div>
                      </div>
                    </div>
                    <div className="text-xs sm:text-sm font-mono text-white/35 line-through pl-8 sm:pl-0 shrink-0">
                      {item.price}
                    </div>
                  </div>
                ))}
              </div>

              {/* Preço & Checkout */}
              <div className="p-7 sm:p-11 bg-[#050814] text-center space-y-6">
                <div className="space-y-1.5">
                  <div className="text-xs sm:text-sm text-[#8E95A5]">
                    Valor individual somado:{' '}
                    <span className="line-through text-white/50 font-semibold">R$ 1.382,00</span>
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F0CE99]">
                    CONDIÇÃO ESPECIAL • 88% DE ECONOMIA IMEDIATA
                  </div>
                </div>

                <div>
                  <div className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white">
                    12x de <span className="academy-gold-text">R$ 17,27</span>
                  </div>
                  <div className="text-base sm:text-lg text-[#A3A9B7] mt-2">
                    ou <strong className="text-white font-bold">R$ 167,00 à vista</strong> no PIX ou cartão
                  </div>
                </div>

                <div className="max-w-md mx-auto space-y-3 pt-1">
                  <PrimaryCtaButton
                    href={checkoutUrls.academy_stack}
                    onClick={() => handleCheckout('academy_stack')}
                    label="Garantir acesso imediato • R$ 167"
                    size="lg"
                    fullWidth
                  />

                  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-[#8E95A5] pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#D8AC69]" /> Ambiente Seguro Hotmart
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#D8AC69]" /> 7 Dias de Garantia Incondicional
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <div className="academy-gold-line" />

      {/* 8. GARANTIA DE 7 DIAS + PERGUNTAS FREQUENTES */}
      <section className="academy-cv-section py-20 sm:py-28 bg-[#050814]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          <Reveal>
            <div className="rounded-2xl bg-[#080B18] border border-[#D8AC69]/30 p-7 sm:p-10 flex flex-col md:flex-row items-center gap-7">
              <div
                className="w-20 h-20 rounded-2xl text-[#050608] flex flex-col items-center justify-center shrink-0 p-3 shadow-[0_12px_32px_rgba(216,172,105,0.25)]"
                style={{
                  background: 'linear-gradient(135deg, #CC8F4E 0%, #F0CE99 50%, #C68A47 100%)',
                }}
              >
                <ShieldCheck className="w-9 h-9 stroke-[2.2]" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider mt-0.5">7 DIAS</span>
              </div>

              <div className="space-y-2 text-center md:text-left">
                <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D8AC69]">
                  RISCO ZERO • GARANTIA BLINDADA
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white">
                  Entre, baixe as ferramentas e avalie por 7 dias sem compromisso
                </h3>
                <p className="text-sm text-[#9DA4B3] leading-relaxed">
                  Acesse as aulas, abra a Planilha-Sistema de 12 Abas, avalie a Minuta Blindada e ative seus 30 dias VIP
                  no SmartBid Hub. Se por qualquer motivo entender que não faz sentido para o seu momento, a própria
                  Hotmart devolve 100% do seu investimento em um clique.
                </p>
              </div>
            </div>
          </Reveal>

          <div>
            <div className="text-center mb-10 space-y-3">
              <SectionKicker>DÚVIDAS FREQUENTES</SectionKicker>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Perguntas Respondidas</h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((faq, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border transition-colors overflow-hidden ${
                      open ? 'bg-[#080B18] border-[#D8AC69]/35' : 'bg-[#080B18]/70 border-white/[0.06]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      className="w-full px-5 sm:px-6 py-4.5 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="font-semibold text-sm sm:text-[15px] text-white">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#8E95A5] shrink-0 transition-transform duration-300 ${
                          open ? 'rotate-180 text-[#F0CE99]' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 sm:px-6 pb-5 pt-2 text-sm text-[#9DA4B3] leading-relaxed border-t border-white/[0.05]">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-center pt-2 space-y-4">
            <PrimaryCtaButton
              href={checkoutUrls.academy_fechamento}
              onClick={() => handleCheckout('academy_fechamento')}
              label="Quero entrar para a SmartBid Academy"
              size="lg"
            />
            <div className="text-xs text-[#737B8C]">
              Liberação automática no seu e-mail logo após a confirmação do pagamento.
            </div>
          </div>
        </div>
      </section>

      {/* RODAPÉ MINIMALISTA */}
      <footer className="bg-[#02040D] text-[#687082] py-10 text-xs border-t border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="font-bold text-white/90 text-sm tracking-tight">
              SMARTBID <span className="academy-gold-text">ACADEMY</span>
            </div>
            <div className="mt-0.5">Silva Consultoria Empresarial LTDA • Todos os direitos reservados.</div>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/lp" className="hover:text-white transition-colors">
              Software SmartBid Hub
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

      {/* BARRA FIXA MOBILE (Obsidiana #02040D + Ouro + Botão Esmeralda Vivo) */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#02040D]/95 backdrop-blur-md border-t border-[#D8AC69]/25 px-4 py-3 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] text-white/40 line-through">De R$ 1.382,00</div>
            <div className="text-sm font-extrabold text-white">
              12x <span className="academy-gold-text">R$ 17,27</span>{' '}
              <span className="text-[11px] font-normal text-[#8E95A5]">(R$ 167)</span>
            </div>
          </div>
          <a
            href={checkoutUrls.academy_sticky_mobile}
            onClick={() => handleCheckout('academy_sticky_mobile')}
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-[#16C469] text-[#03140A] font-extrabold uppercase tracking-wider text-[11px] shadow-[0_0_24px_rgba(22,196,105,0.35)] shrink-0"
          >
            <span>GARANTIR VAGA</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </a>
        </div>
      </div>
    </div>
  );
}
