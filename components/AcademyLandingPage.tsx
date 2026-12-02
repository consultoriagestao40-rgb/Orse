'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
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
  FileText,
  Layers,
  Lock,
  Play,
  Presentation,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import {
  HOTMART_ACADEMY_167_URL,
  buildHotmartCheckoutUrl,
  trackHotmartCheckoutClick,
} from '@/lib/academyCheckout';
import '@/components/lp/lp.css';

type HeroPreviewTab = 'planilha' | 'portal' | 'software';
type RegimeDemoKey = 'anexo4' | 'presumido' | 'reforma';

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
      'Armadilha clássica: quem cota Limpeza no Anexo III esquece os 20% de INSS Patronal sobre a folha e amarga prejuízo líquido já no 1º mês.',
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
      'Vantagem competitiva B2B: os R$ 509,90 destacados por fora geram crédito financeiro integral não-cumulativo para o seu cliente tomador PJ!',
  },
};

const CURRICULUM_MODULES = [
  {
    code: 'MÓDULO 00',
    title: 'Boas-Vindas, Mapa do Método FPV e Visão Geral das Ferramentas',
    lessonsCount: '1 Aula + Tour Completo',
    deliverable: 'Guia Rápido da Formação + Acesso à Área de Membros',
    lessons: [
      'Aula 00 • Como dominar a Engenharia de Custos B2B, onde baixar cada ferramenta e como ativar seus 30 dias VIP no SmartBid Hub',
    ],
  },
  {
    code: 'MÓDULO 01',
    title: 'Fundamentos da Engenharia de Custos e Arquitetura dos 4 Montantes (IN 05/2017)',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Planilha-Sistema FPV 12 Abas (.xlsx) + Manual PDF + Apostila Módulo 01',
    lessons: [
      'Aula 1.1 • Arquitetura dos 4 Montantes FPV (Montantes A, B, C e D) e Mapa Interligado das 12 Abas',
      'Aula 1.2 • Por que o "Fator K Chutado" (2,1x ou 2,3x) quebra prestadoras e como funciona a Engenharia Reversa da Margem',
      'Aula 1.3 • A Matemática Real do Gross-up ("Por Dentro") vs. Markup ("Por Fora") na Formação do Preço de Venda',
    ],
  },
  {
    code: 'MÓDULO 02',
    title: 'Convenção Coletiva (MTE), Escalas 5x2 / 6x1 / 12x36 e Adicionais Trabalhistas',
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
      'Aula 3.1 • Anatomia do Grupo A (36,80%), Diferença Crítica entre Simples Anexo III vs. Anexo IV e Fator RAT × FAP',
      'Aula 3.2 • Provisões Mensais: Grupo B (Ausências Legais), Grupo C (13º Salário e Férias + 1/3) e Conta Vinculada',
      'Aula 3.3 • Custos Rescisórios (Grupos D e E), Incidência Cumulativa do Grupo F e Fechamento Auditável (78,25%)',
    ],
  },
  {
    code: 'MÓDULO 04',
    title: 'Montante B: Uniformes, EPIs (NR-06), Produtividade por m² e Depreciação de Máquinas',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Apostila Técnica Módulo 04 Gabaritada (PDF)',
    lessons: [
      'Aula 4.1 • Enxoval de Uniformes, EPIs com CA válido (NR-06), Vida Útil em Meses e Rateio Mensal na Aba 05',
      'Aula 4.2 • Produtividade Referencial por Metro Quadrado (IN 05/2017), Diluição Técnica de Químicos (1:100 / 1:200) e Aba 06',
      'Aula 4.3 • Depreciação Linear de Equipamentos, Provisão de Manutenção Preventiva e Descartáveis de Higiene (Abas 07 e 08)',
    ],
  },
  {
    code: 'MÓDULO 05',
    title: 'Planejamento Tributário, Reforma Tributária (IBS / CBS) e Split Payment',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Apostila Técnica Módulo 05 Atualizada LC 214/2025 (PDF)',
    lessons: [
      'Aula 5.1 • Os 4 Regimes Tributários na Prática (Simples III, Simples IV, Lucro Presumido e Lucro Real) na Aba 02',
      'Aula 5.2 • Reforma Tributária (EC 132 e LC 214/2025): Transição CBS / IBS Por Fora (Base sem ISS) e Cláusula de Salvaguarda',
      'Aula 5.3 • Split Payment Automático, Retenções na Fonte (INSS 11%, IRRF, CSRF 4,65% e ISS) e Proteção do Fluxo de Caixa',
    ],
  },
  {
    code: 'MÓDULO 06',
    title: 'Proposta Comercial Blindada (Súmula 331 TST), Capital de Giro e Repactuação',
    lessonsCount: '3 Aulas Práticas',
    deliverable: 'Apostila Módulo 06 + Minuta Proposta (.docx) + Pitch Deck 10 Slides (.pptx)',
    lessons: [
      'Aula 6.1 • Como montar uma Proposta Técnico-Comercial Blindada e vencer concorrente com preço inexequível (Súmula 331 TST)',
      'Aula 6.2 • Capital de Giro de Implantação, Ciclo Financeiro de 45–60 Dias e Cálculo Exato do Payback do Contrato (Aba 11)',
      'Aula 6.3 • Gestão Pós-Venda: Repactuação de Mão de Obra (Data-Base CCT), Reajuste por Índice (IPCA/IGP-M) e Reequilíbrio',
    ],
  },
  {
    code: 'MÓDULO BÔNUS',
    title: 'Máquina de Prospecção Ativa B2B, Decisores no LinkedIn, CRM e 30 Dias VIP SmartBid Hub',
    lessonsCount: '4 Aulas de Aceleração Comercial',
    deliverable: 'Scripts Comerciais B2B + Voucher 30 Dias VIP SmartBid Hub',
    lessons: [
      'Bônus 01 • Máquina de Prospecção Ativa B2B: Mapeamento Geográfico por CNAE, Porte e Potencial de Postos no SmartBid Hub',
      'Bônus 02 • Como Chegar aos Decisores Certos (Facilities, Compras, Síndicos Profissionais e RH) e Scripts de Abordagem',
      'Bônus 03 • Gestão de Pipeline CRM, Proposta com Link Rastreável em Tempo Real e Cadência Executiva de Follow-up',
      'Bônus 04 • Masterclass Prática no Software SmartBid Hub: Do Orçamento Auditável ao Contrato Fechado em Minutos',
    ],
  },
];

const SPREADSHEET_TABS = [
  { num: '01', name: 'PAINEL & INSTRUÇÕES', desc: 'Fluxo guiado de preenchimento sem risco de quebrar fórmulas.' },
  { num: '02', name: 'PARÂMETROS & TRIBUTOS', desc: 'Seletor automático dos 4 regimes + Transição Reforma (CBS/IBS Por Fora).' },
  { num: '03', name: 'ENCARGOS CLT (A a F)', desc: 'Memória aberta de INSS, FGTS, RAT×FAP, Férias, 13º e Rescisão.' },
  { num: '04', name: 'MÃO DE OBRA & ESCALAS', desc: 'Dimensionamento 5x2, 6x1 e 12x36 c/ noturno reduzido, intrajornada e CCT.' },
  { num: '05', name: 'UNIFORMES & EPIs', desc: 'Controle por CA (NR-06), reposição programada e custo mensal por posto.' },
  { num: '06', name: 'INSUMOS & QUÍMICOS', desc: 'Produtividade por m² (IN 05/2017) e diluição técnica de saneantes.' },
  { num: '07', name: 'EQUIPAMENTOS & MÁQUINAS', desc: 'Depreciação linear mensal + reserva de manutenção preventiva.' },
  { num: '08', name: 'DESCARTÁVEIS & HIGIENE', desc: 'Dimensionamento per capita de papéis, sabonete e sacos de resíduos.' },
  { num: '09', name: 'QUADRO RESUMO FPV', desc: 'Consolidação Montantes A + B + BDI + Tributos c/ Gross-up exato.' },
  { num: '10', name: 'DRE GERENCIAL DO CONTRATO', desc: 'Receita bruta, retenções na fonte, custos diretos, EBITDA e margem líquida.' },
  { num: '11', name: 'CAPITAL DE GIRO & PAYBACK', desc: 'Simulador de caixa para 30/45/60 dias e mês exato de retorno da implantação.' },
  { num: '12', name: 'SENSIBILIDADE & CENÁRIOS', desc: 'Teste de desconto comercial máximo antes de entrar na zona de prejuízo.' },
];

const VALUE_STACK = [
  {
    title: 'Formação Prática Completa SmartBid Academy (8 Módulos • 22 Aulas Full HD Direto ao Ponto)',
    tag: 'Curso Completo',
    price: 'R$ 497,00',
  },
  {
    title: 'Planilha-Sistema FPV Profissional de 12 Abas Interligadas (.xlsx 100% Desbloqueada • 4 Regimes + Reforma IBS/CBS)',
    tag: 'Ferramenta Oficial',
    price: 'R$ 197,00',
  },
  {
    title: 'Coleção com 6 Apostilas Técnicas Gabaritadas + Laboratórios de Fixação em PDF',
    tag: 'Material Técnico',
    price: 'R$ 147,00',
  },
  {
    title: 'Kit Proposta Técnico-Comercial Blindada (Minuta Word .docx c/ Súmula 331 TST & Art. 374 LC 214 + Pitch 10 Slides .pptx)',
    tag: 'Kit Fechamento',
    price: 'R$ 147,00',
  },
  {
    title: 'Módulo Bônus: Máquina de Prospecção Ativa B2B (Mapa por CNAE + Decisores LinkedIn + Scripts + Pipeline CRM)',
    tag: 'Bônus Comercial',
    price: 'R$ 197,00',
  },
  {
    title: 'PRESENTE VIP: 30 Dias de Acesso Completo ao Software SmartBid Hub (Motor FPV + CCT + Link Rastreável + CRM + PIC)',
    tag: 'Presente VIP Incluso',
    price: 'R$ 197,00',
    highlight: true,
  },
];

const FAQS = [
  {
    q: 'Para quais segmentos de prestação de serviços o método e a planilha servem?',
    a: 'Para toda empresa de Terceirização de Mão de Obra e Facilities B2B ou Licitações: Limpeza e Conservação, Portaria e Controle de Acesso, Recepção, Copa, Jardinagem, Zeladoria, Manutenção Predial, Apoio Administrativo e Logística Interna.',
  },
  {
    q: 'A Planilha-Sistema de 12 Abas vem desbloqueada? Preciso saber Excel avançado?',
    a: 'Sim! Você recebe o arquivo oficial `.xlsx` desbloqueado junto com o Manual Prático de Operação e Expansão em PDF. Todas as 12 abas já estão 100% interligadas com células de entrada sinalizadas — basta preencher salário da CCT, escala, insumos e selecionar o regime tributário.',
  },
  {
    q: 'O material já está atualizado com a Reforma Tributária (CBS e IBS)?',
    a: 'Sim, 100% atualizado com a EC 132/2023 e a Lei Complementar 214/2025! Tanto a Planilha-Sistema quanto o Módulo 05 e o Software SmartBid Hub já calculam o IVA Dual (CBS e IBS) "por fora" sobre a base de cálculo sem o ISS (art. 12, § 2º, V da LC 214/2025), além de incluir a Cláusula Contratual de Salvaguarda (art. 374) pronta na minuta Word.',
  },
  {
    q: 'Como funcionam os 30 Dias de Acesso VIP ao Software SmartBid Hub inclusos?',
    a: 'Ao entrar no SmartBid Academy, você recebe instruções imediatas na plataforma para ativar 30 dias de acesso completo ao ecossistema SmartBid Hub sem precisar cadastrar cartão adicional: gere propostas interativas com rastreamento de abertura em tempo real, use o Radar B2B por CNAE e automatize seus cálculos de postos.',
  },
  {
    q: 'Sou iniciante ou estou abrindo minha prestadora agora. Vou conseguir acompanhar?',
    a: 'Com certeza. As 22 aulas são objetivas, sem enrolação acadêmica, partindo do zero absoluto (o que compõe cada centavo de um posto CLT) até os temas mais avançados de retenções na fonte, capital de giro de implantação e defesa comercial perante compradores corporativos.',
  },
  {
    q: 'Já tenho empresa rodando há anos. O que muda na prática para mim?',
    a: 'Empresas em operação costumam recuperar o valor deste treinamento no primeiro contrato revisado: seja corrigindo enquadramento Anexo III vs. Anexo IV, ajustando hora noturna reduzida na 12x36, blindando repactuação anual por CCT ou substituindo propostas em PDF comum por dossiês executivos que justificam seu preço contra concorrentes amadores.',
  },
  {
    q: 'Por quanto tempo terei acesso às aulas e atualizações?',
    a: 'Você tem acesso completo por 12 meses a todas as videoaulas na Hotmart Club, podendo assistir quantas vezes quiser pelo computador ou celular, e todos os arquivos baixáveis (Planilha 12 Abas, 6 Apostilas PDF, Minuta Word e Apresentação PowerPoint) são seus para sempre.',
  },
  {
    q: 'E se eu entrar e achar que não era o que eu precisava?',
    a: 'Você está protegido pela Garantia Incondicional de 7 Dias direto na plataforma Hotmart. Entre, assista às aulas, teste a Planilha de 12 Abas e avalie cada material. Se por qualquer motivo não ficar satisfeito, basta solicitar o reembolso em 1 clique dentro de 7 dias e 100% do seu dinheiro é devolvido.',
  },
];

export default function AcademyLandingPage() {
  const [heroTab, setHeroTab] = useState<HeroPreviewTab>('planilha');
  const [regimeKey, setRegimeKey] = useState<RegimeDemoKey>('reforma');
  const [openModuleIdx, setOpenModuleIdx] = useState<number | null>(1);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [checkoutUrls, setCheckoutUrls] = useState<Record<string, string>>({
    academy_topbar: HOTMART_ACADEMY_167_URL,
    academy_hero: HOTMART_ACADEMY_167_URL,
    academy_simulador: HOTMART_ACADEMY_167_URL,
    academy_curriculo: HOTMART_ACADEMY_167_URL,
    academy_stack: HOTMART_ACADEMY_167_URL,
    academy_garantia: HOTMART_ACADEMY_167_URL,
    academy_sticky_mobile: HOTMART_ACADEMY_167_URL,
  });

  useEffect(() => {
    setCheckoutUrls({
      academy_topbar: buildHotmartCheckoutUrl(HOTMART_ACADEMY_167_URL, 'academy_topbar'),
      academy_hero: buildHotmartCheckoutUrl(HOTMART_ACADEMY_167_URL, 'academy_hero'),
      academy_simulador: buildHotmartCheckoutUrl(HOTMART_ACADEMY_167_URL, 'academy_simulador'),
      academy_curriculo: buildHotmartCheckoutUrl(HOTMART_ACADEMY_167_URL, 'academy_curriculo'),
      academy_stack: buildHotmartCheckoutUrl(HOTMART_ACADEMY_167_URL, 'academy_stack'),
      academy_garantia: buildHotmartCheckoutUrl(HOTMART_ACADEMY_167_URL, 'academy_garantia'),
      academy_sticky_mobile: buildHotmartCheckoutUrl(HOTMART_ACADEMY_167_URL, 'academy_sticky_mobile'),
    });
  }, []);

  const handleCheckout = (ctaId: string) => {
    trackHotmartCheckoutClick({
      ctaId,
      productId: 'smartbid_academy_167',
      productName: 'SmartBid Academy Completo + Planilha 12 Abas + 30 Dias VIP',
      value: 167.0,
    });
  };

  const activeDemo = REGIME_DEMOS[regimeKey];

  return (
    <div className="min-h-screen bg-[#FBFAF7] text-[#111418] selection:bg-[#1B4D3E] selection:text-white pb-20 md:pb-0">
      {/* Top Urgency / Authority Strip */}
      <div className="bg-[#0D261E] text-white border-b border-white/10 px-4 py-2.5 text-center text-xs sm:text-sm font-medium">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-semibold text-[11px] uppercase tracking-wider border border-amber-400/30">
            <Sparkles className="w-3.5 h-3.5" /> Edição Atualizada • LC 214/2025
          </span>
          <span className="text-white/95">
            Formação FPV + Planilha 12 Abas + Kit Proposta +{' '}
            <strong className="text-amber-300 font-bold">30 Dias VIP do Software SmartBid Hub</strong> por{' '}
            <strong className="underline decoration-amber-400 underline-offset-2">12x de R$ 17,27</strong>
          </span>
        </div>
      </div>

      {/* Sticky Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#FBFAF7]/95 backdrop-blur-md border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/academy" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#1B4D3E] text-white flex items-center justify-center font-bold text-sm tracking-tight shadow-sm">
              SB
            </div>
            <div className="leading-tight">
              <div className="font-bold text-base tracking-tight text-[#111418]">
                SmartBid <span className="text-[#1B4D3E]">Academy</span>
              </div>
              <div className="text-[11px] text-[#47505B] font-medium hidden sm:block">
                Engenharia de Custos & Precificação B2B
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#47505B]">
            <a href="#armadilhas" className="hover:text-[#111418] transition-colors">
              Diagnóstico de Margem
            </a>
            <a href="#simulador" className="hover:text-[#111418] transition-colors">
              Simulador FPV
            </a>
            <a href="#curriculo" className="hover:text-[#111418] transition-colors">
              22 Aulas
            </a>
            <a href="#ferramentas" className="hover:text-[#111418] transition-colors">
              Planilha 12 Abas + Kit
            </a>
            <a href="#oferta" className="hover:text-[#111418] transition-colors">
              Oferta Especial
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href={checkoutUrls.academy_topbar}
              onClick={() => handleCheckout('academy_topbar')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B4D3E] hover:bg-[#13382D] text-white font-semibold text-xs sm:text-sm shadow-sm transition-all"
            >
              <span>Garantir Acesso • R$ 167</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-24 border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Copy Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF1ED] border border-[#1B4D3E]/20 text-[#1B4D3E] text-xs font-semibold tracking-wide uppercase">
                <Award className="w-3.5 h-3.5" />
                Para Donos, Gestores e Orçamentistas de Terceirização & Facilities
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-[#111418] leading-[1.12]">
                Pare de perder margem em planilhas cegas ou cotar contratos no escuro com{' '}
                <span className="text-[#1B4D3E] underline decoration-[#1B4D3E]/30 underline-offset-4">
                  &ldquo;Fator K&rdquo; chutado.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#47505B] leading-relaxed max-w-2xl">
                Domine na prática a <strong>Formação de Preço de Venda (FPV — IN 05/2017)</strong> para Limpeza,
                Portaria, Recepção, Copa, Jardinagem e Manutenção: encargos CLT auditáveis (Grupos A a F), CCT no MTE,
                produtividade por m², <strong>Reforma Tributária (CBS/IBS por fora sem ISS na base)</strong> e{' '}
                <strong>Proposta Comercial Blindada</strong> pronta para fechar contratos lucrativos.
              </p>

              {/* Key Deliverables Pill Checklist */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                {[
                  '22 Videoaulas Práticas Direto ao Ponto (8 Módulos)',
                  'Planilha-Sistema FPV de 12 Abas Interligadas (.xlsx)',
                  '6 Apostilas Técnicas Gabaritadas em PDF',
                  'Minuta Proposta Word + Apresentação 10 Slides (.pptx)',
                  'Reforma Tributária (LC 214/2025) + 4 Regimes Reais',
                  'Presente: 30 Dias VIP no Software SmartBid Hub',
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-sm text-[#111418] font-medium">
                    <div className="w-5 h-5 rounded-full bg-[#1B4D3E] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Primary CTA Block */}
              <div className="pt-3 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <a
                    href={checkoutUrls.academy_hero}
                    onClick={() => handleCheckout('academy_hero')}
                    className="inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl bg-[#1B4D3E] hover:bg-[#13382D] text-white font-bold text-base sm:text-lg shadow-lg shadow-[#1B4D3E]/20 transition-all group"
                  >
                    <span>QUERO O TREINAMENTO + KIT COMPLETO</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </a>

                  <div className="text-left">
                    <div className="text-xs text-[#47505B] line-through">Valor individual somado: R$ 1.382,00</div>
                    <div className="text-base font-extrabold text-[#111418]">
                      12x de <span className="text-[#1B4D3E]">R$ 17,27</span>{' '}
                      <span className="text-xs font-semibold text-[#47505B]">ou R$ 167 à vista</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#47505B]">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#1B4D3E]" /> Pagamento 100% Seguro via Hotmart
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#1B4D3E]" /> Liberação Imediata no PIX ou Cartão
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1B4D3E]" /> Garantia Incondicional de 7 Dias
                  </span>
                </div>
              </div>
            </div>

            {/* Right Interactive Showcase Column */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl border border-[#E6E2DA] shadow-xl overflow-hidden">
                {/* Interactive Switcher Header */}
                <div className="bg-[#0D261E] p-3 text-white">
                  <div className="flex items-center justify-between mb-2.5 px-1">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <span className="text-[11px] font-mono text-white/75">ECOSSISTEMA INCLUSO NO SEU ACESSO</span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 bg-black/25 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setHeroTab('planilha')}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                        heroTab === 'planilha'
                          ? 'bg-white text-[#111418] shadow-sm'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      Planilha 12 Abas
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroTab('portal')}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                        heroTab === 'portal'
                          ? 'bg-white text-[#111418] shadow-sm'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      22 Videoaulas
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroTab('software')}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                        heroTab === 'software'
                          ? 'bg-white text-[#111418] shadow-sm'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      30d VIP Software
                    </button>
                  </div>
                </div>

                {/* Tab 1: Planilha-Sistema 12 Abas */}
                {heroTab === 'planilha' && (
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E6E2DA] pb-3">
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">
                          Planilha-FPV-Completa-SmartBid.xlsx
                        </div>
                        <div className="text-sm font-bold text-[#111418]">
                          12 Abas Interligadas • Memória Auditável IN 05/2017
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#EAF1ED] text-[#1B4D3E] text-xs font-bold">
                        Desbloqueada
                      </span>
                    </div>

                    <div className="space-y-2 text-xs font-mono">
                      <div className="flex justify-between items-center p-2.5 rounded-xl bg-[#FBFAF7] border border-[#E6E2DA]">
                        <span className="text-[#47505B]">01. Montante A (Salário + Adic. + Encargos 78,25%)</span>
                        <span className="font-bold text-[#111418]">R$ 3.498,10</span>
                      </div>
                      <div className="flex justify-between items-center p-2.5 rounded-xl bg-[#FBFAF7] border border-[#E6E2DA]">
                        <span className="text-[#47505B]">02. Montante B (Benefícios CCT + EPI + Químicos)</span>
                        <span className="font-bold text-[#111418]">R$ 851,90</span>
                      </div>
                      <div className="flex justify-between items-center p-2.5 rounded-xl bg-[#FBFAF7] border border-[#E6E2DA]">
                        <span className="text-[#47505B]">03. BDI Adm (6%) + Lucro Alvo (10%) + ISS/IR/CSLL</span>
                        <span className="font-bold text-[#111418]">R$ 1.749,27</span>
                      </div>
                      <div className="flex justify-between items-center p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                        <span className="text-amber-900 font-semibold">
                          04. IVA Por Fora (CBS 8,80% s/ Base sem ISS)
                        </span>
                        <span className="font-bold text-amber-900">+ R$ 509,90</span>
                      </div>
                      <div className="flex justify-between items-center p-3 rounded-xl bg-[#1B4D3E] text-white">
                        <span className="font-sans font-semibold">Valor Final NF (Margem 10% Blindada)</span>
                        <span className="text-sm font-bold">R$ 6.609,17</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {['01_PAINEL', '02_TRIBUTOS', '03_ENCARGOS', '04_ESCALAS', '09_RESUMO_FPV', '10_DRE', '11_PAYBACK'].map(
                        (t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded bg-slate-100 text-[#47505B] font-mono text-[10px] font-semibold"
                          >
                            {t}
                          </span>
                        )
                      )}
                      <span className="px-2 py-0.5 rounded bg-[#EAF1ED] text-[#1B4D3E] font-mono text-[10px] font-bold">
                        +5 abas
                      </span>
                    </div>
                  </div>
                )}

                {/* Tab 2: Portal de Videoaulas */}
                {heroTab === 'portal' && (
                  <div className="p-5 space-y-4">
                    <div className="rounded-2xl bg-gradient-to-br from-[#0D261E] to-[#1B4D3E] p-4 text-white relative overflow-hidden">
                      <div className="flex items-center justify-between mb-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold">
                          HOTMART CLUB • FULL HD
                        </span>
                        <span className="text-xs text-white/80">8 Módulos • 22 Aulas</span>
                      </div>
                      <div className="text-base font-bold leading-snug mb-2">
                        Aulas Direto ao Ponto (5 a 12 min) com Tela da Planilha + Memória de Cálculo Aberta
                      </div>
                      <div className="inline-flex items-center gap-2 text-xs text-amber-300 font-semibold">
                        <Play className="w-3.5 h-3.5 fill-current" /> Assista no computador ou aplicativo Hotmart
                      </div>
                    </div>

                    <div className="space-y-2">
                      {[
                        { m: 'Mód. 01–03', d: '4 Montantes, CCT no MTE, Escalas 12x36 e Encargos A–F (78,25%)' },
                        { m: 'Mód. 04–05', d: 'Produtividade m², EPIs, 4 Regimes, Reforma IBS/CBS e Split Payment' },
                        { m: 'Mód. 06 + Bônus', d: 'Proposta Súmula 331, Capital de Giro, Repactuação e Máquina B2B' },
                      ].map((row, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-[#FBFAF7] border border-[#E6E2DA] flex items-start gap-2.5"
                        >
                          <span className="px-2 py-0.5 rounded bg-[#EAF1ED] text-[#1B4D3E] font-bold text-[11px] shrink-0">
                            {row.m}
                          </span>
                          <span className="text-xs text-[#47505B] font-medium">{row.d}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tab 3: 30 Dias VIP SmartBid Hub */}
                {heroTab === 'software' && (
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E6E2DA] pb-3">
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
                          Presente VIP Incluso (Valor R$ 197)
                        </div>
                        <div className="text-sm font-bold text-[#111418]">
                          30 Dias de Acesso Completo ao SmartBid Hub
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold">
                        30 Dias Grátis
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      {[
                        'Motor FPV Automatizado com 4 Regimes + Reforma Tributária',
                        'Proposta Interativa por Link com Alerta em Tempo Real quando o cliente abre',
                        'Biblioteca de Convenções Coletivas (CCTs) + Gestão de Repactuação',
                        'Radar Geográfico de Prospecção B2B por CNAE + Pipeline CRM Comercial',
                      ].map((feat, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#FBFAF7] border border-[#E6E2DA]"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5" />
                          <span className="text-[#111418] font-medium">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="px-5 py-3.5 bg-[#FBFAF7] border-t border-[#E6E2DA] flex items-center justify-between text-xs">
                  <span className="text-[#47505B] font-medium">Clique nas abas acima para inspecionar</span>
                  <a
                    href="#oferta"
                    className="font-bold text-[#1B4D3E] hover:underline inline-flex items-center gap-1"
                  >
                    Ver tudo que está incluso <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PAIN DIAGNOSTIC SECTION: 4 REAL NUMERICAL TRAPS */}
      <section id="armadilhas" className="py-16 sm:py-24 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-12 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1B4D3E]">
              Diagnóstico Real de Engenharia de Custos
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#111418]">
              Por que tantas prestadoras fecham contratos grandes, trabalham no limite e não veem a cor do dinheiro?
            </h2>
            <p className="text-base text-[#47505B]">
              Na terceirização de mão de obra intensiva, a margem líquida real gira entre <strong>8% e 14%</strong>. Um
              único erro silencioso na planilha não reduz seu lucro — ele transforma o contrato inteiro em prejuízo
              mensal pelos próximos 12 meses.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                badge: 'ERRO CRÍTICO #01 • ROMBO DE ATÉ 23% NO POSTO',
                title: 'Cotar Limpeza ou Vigilância achando que é Simples Anexo III (e esquecer o Anexo IV)',
                desc: 'Limpeza, conservação e vigilância enquadram-se no Anexo IV (LC 123/2006, art. 18, § 5º-C): os 20% de INSS Patronal + RAT NÃO estão dentro da guia do DAS. Quem usa planilha genérica esquece o Grupo A na folha e paga para trabalhar.',
              },
              {
                badge: 'ERRO CRÍTICO #02 • EROSÃO DE 35% DO LUCRO ALVO',
                title: 'Somar impostos "por fora" sobre o custo em vez de aplicar Gross-up "por dentro"',
                desc: 'Tributos e BDI incidem sobre a Nota Fiscal cheia, não sobre o custo direto. Se o seu custo é R$ 4.350 e suas taxas somam 32,33%, multiplicar por 1,3233 gera R$ 5.756 — faltando R$ 672 por posto todo mês para fechar a conta real de R$ 6.428.',
              },
              {
                badge: 'ERRO CRÍTICO #03 • PASSIVO TRABALHISTA OCULTO',
                title: 'Ignorar Hora Noturna Reduzida (52m30s = 1,1428), Intrajornada e DSR em Escalas 12x36',
                desc: 'Das 22h às 05h existem 8 horas noturnas pagas (e não 7 horas de relógio), além do reflexo em DSR, férias, 13º e FGTS. Sem memória exata na Aba 04, sua empresa perde na ponta do lápis ou sofre condenação na rescisão.',
              },
              {
                badge: 'ERRO CRÍTICO #04 • DESATUALIZAÇÃO LC 214/2025',
                title: 'Entrar na Reforma Tributária (CBS/IBS) sem retirar o ISS da base e sem Cláusula Art. 374',
                desc: 'Com o IVA Dual calculado por fora (art. 12, § 2º, V da LC 214/2025) e o Split Payment retendo o tributo na liquidação bancária, contratos assinados sem cláusula expressa de reequilíbrio automático ficam travados sem repasse.',
              },
            ].map((trap, i) => (
              <div
                key={i}
                className="p-6 sm:p-7 rounded-3xl bg-[#FBFAF7] border border-[#E6E2DA] hover:border-[#1B4D3E]/40 transition-all"
              >
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-bold mb-3">
                  <ShieldAlert className="w-3.5 h-3.5" /> {trap.badge}
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#111418] mb-2 leading-snug">{trap.title}</h3>
                <p className="text-sm text-[#47505B] leading-relaxed">{trap.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INTERACTIVE FPV ENGINE SIMULATOR */}
      <section id="simulador" className="py-16 sm:py-24 bg-[#0D261E] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-10 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Calculator className="w-3.5 h-3.5" /> Demonstração Real da Metodologia SmartBid Academy
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Veja na prática como o mesmo posto muda de preço entre os Regimes e a Reforma Tributária
            </h2>
            <p className="text-sm sm:text-base text-white/80">
              Alterne abaixo os cenários que você vai dominar na <strong>Planilha de 12 Abas</strong> e no{' '}
              <strong>Software SmartBid Hub</strong> para proteger exatamente <strong>10,00% de lucro líquido</strong>:
            </p>
          </div>

          {/* Regime Selector Buttons */}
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
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  regimeKey === btn.key
                    ? 'bg-amber-400 text-[#111418] shadow-lg'
                    : 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Simulator Card */}
          <div className="max-w-4xl mx-auto rounded-3xl bg-white text-[#111418] p-6 sm:p-8 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E2DA] pb-5 mb-6">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">{activeDemo.badge}</div>
                <h3 className="text-xl font-extrabold text-[#111418] mt-0.5">{activeDemo.title}</h3>
                <p className="text-xs text-[#47505B] mt-0.5">{activeDemo.subtitle}</p>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-[#EAF1ED] border border-[#1B4D3E]/20 text-right shrink-0">
                <div className="text-[11px] font-semibold text-[#47505B] uppercase">Lucro Líquido Garantido</div>
                <div className="text-lg font-extrabold text-[#1B4D3E]">{activeDemo.lucroLiquidoReais}</div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-[#FBFAF7] border border-[#E6E2DA]">
                <div className="text-xs text-[#47505B] font-medium">Custo Operacional (Montantes A + B)</div>
                <div className="text-lg font-extrabold text-[#111418] mt-1">{activeDemo.custoMontanteAB}</div>
                <div className="text-[11px] text-[#47505B] mt-0.5">{activeDemo.encargosClt}</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FBFAF7] border border-[#E6E2DA]">
                <div className="text-xs text-[#47505B] font-medium">BDI + Tributos s/ Base (Por Dentro)</div>
                <div className="text-lg font-extrabold text-[#111418] mt-1">{activeDemo.tributosPorDentro}</div>
                <div className="text-[11px] text-[#47505B] mt-0.5">{activeDemo.bdiLucro}</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FBFAF7] border border-[#E6E2DA]">
                <div className="text-xs text-[#47505B] font-medium">Valor da Prestação (Sem IVA)</div>
                <div className="text-lg font-extrabold text-[#111418] mt-1">{activeDemo.precoBaseServico}</div>
                <div className="text-[11px] text-[#1B4D3E] font-semibold mt-0.5">{activeDemo.ivaPorFora}</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#111418] text-white">
              <div className="space-y-1 max-w-xl">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Leitura Executiva de Auditoria
                </div>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">{activeDemo.alertNote}</p>
              </div>
              <div className="sm:text-right shrink-0 border-t sm:border-t-0 border-white/15 pt-3 sm:pt-0">
                <div className="text-[11px] uppercase tracking-wider text-white/70">Total Nota Fiscal</div>
                <div className="text-2xl font-extrabold text-amber-300">{activeDemo.valorTotalNf}</div>
              </div>
            </div>

            <div className="mt-6 text-center">
              <a
                href={checkoutUrls.academy_simulador}
                onClick={() => handleCheckout('academy_simulador')}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#1B4D3E] hover:bg-[#13382D] text-white font-bold text-sm sm:text-base transition-all shadow-md"
              >
                <span>Baixar a Planilha Oficial com Essa Engenharia Pronta + 22 Aulas</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* COMPLETE CURRICULUM: 8 MODULES / 22 LESSONS */}
      <section id="curriculo" className="py-16 sm:py-24 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1B4D3E]">
              Cronograma Completo na Hotmart Club
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#111418]">
              8 Módulos • 22 Aulas Direto ao Ponto, Sem Enrolação Teórica
            </h2>
            <p className="text-base text-[#47505B]">
              Cada módulo entrega aulas curtas e cirúrgicas acompanhadas da respectiva{' '}
              <strong>Apostila Técnica Gabaritada em PDF</strong> e aplicação direta na Planilha de 12 Abas.
            </p>
          </div>

          <div className="space-y-3.5">
            {CURRICULUM_MODULES.map((mod, idx) => {
              const isOpen = openModuleIdx === idx;
              return (
                <div
                  key={mod.code}
                  className="rounded-2xl bg-white border border-[#E6E2DA] overflow-hidden shadow-xs transition-all"
                >
                  <button
                    type="button"
                    onClick={() => setOpenModuleIdx(isOpen ? null : idx)}
                    className="w-full px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5">
                      <span className="inline-flex w-fit px-2.5 py-1 rounded-lg bg-[#EAF1ED] text-[#1B4D3E] font-mono text-xs font-bold">
                        {mod.code}
                      </span>
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-[#111418]">{mod.title}</h3>
                        <div className="text-xs text-[#47505B] mt-0.5">
                          {mod.lessonsCount} • <span className="text-[#1B4D3E] font-semibold">{mod.deliverable}</span>
                        </div>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-[#47505B] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-2 border-t border-[#E6E2DA] bg-[#FBFAF7]/60 space-y-2.5">
                      {mod.lessons.map((lesson, lIdx) => (
                        <div key={lIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#111418]">
                          <Play className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5" />
                          <span>{lesson}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <a
              href={checkoutUrls.academy_curriculo}
              onClick={() => handleCheckout('academy_curriculo')}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-[#1B4D3E] hover:bg-[#13382D] text-white font-bold text-base shadow-lg transition-all"
            >
              <span>COMEÇAR AGORA COM ACESSO IMEDIATO</span>
              <ArrowRight className="w-5 h-5" />
            </a>
          </div>
        </div>
      </section>

      {/* INSIDE THE DELIVERABLES: 12-TAB SYSTEM + PROPOSAL KIT + 30 DAYS SOFTWARE */}
      <section id="ferramentas" className="py-16 sm:py-24 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Part A: 12 Tabs Map */}
          <div>
            <div className="max-w-3xl mx-auto text-center mb-10 space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF1ED] text-[#1B4D3E] text-xs font-bold uppercase tracking-wider">
                <FileSpreadsheet className="w-3.5 h-3.5" /> Ferramenta Pronta para Uso Imediato
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#111418]">
                Por dentro da Planilha-Sistema FPV Oficial de 12 Abas Interligadas
              </h2>
              <p className="text-base text-[#47505B]">
                Esqueça planilhas remendadas com fórmulas quebradas. Você recebe um sistema completo em Excel (`.xlsx`
                desbloqueado) + Manual de Operação e Expansão em PDF:
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SPREADSHEET_TABS.map((tab) => (
                <div
                  key={tab.num}
                  className="p-4 rounded-2xl bg-[#FBFAF7] border border-[#E6E2DA] flex items-start gap-3"
                >
                  <span className="w-8 h-8 rounded-lg bg-[#1B4D3E] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {tab.num}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-[#111418] tracking-tight">{tab.name}</div>
                    <p className="text-xs text-[#47505B] mt-1 leading-relaxed">{tab.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Part B: 3 High-Ticket Bonus Pillars */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="p-6 sm:p-7 rounded-3xl bg-[#FBFAF7] border border-[#E6E2DA] space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EAF1ED] text-[#1B4D3E] flex items-center justify-center">
                <Scale className="w-5 h-5" />
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">
                Word (.docx) + PowerPoint (.pptx)
              </div>
              <h3 className="text-xl font-bold text-[#111418]">
                Kit Proposta Técnico-Comercial Blindada (Súmula 331 TST & Art. 374 LC 214)
              </h3>
              <p className="text-sm text-[#47505B] leading-relaxed">
                Minuta editável em Word + Apresentação Executiva de 10 Slides que educam o comprador sobre o risco de
                responsabilidade subsidiária trabalhista ao contratar o &ldquo;mais barato inexequível&rdquo; e já
                incluem cláusula de repactuação e salvaguarda da Reforma Tributária.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-3xl bg-[#FBFAF7] border border-[#E6E2DA] space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EAF1ED] text-[#1B4D3E] flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">
                Biblioteca Técnica de Consulta
              </div>
              <h3 className="text-xl font-bold text-[#111418]">
                6 Apostilas Oficiais Gabaritadas + Laboratórios Práticos em PDF
              </h3>
              <p className="text-sm text-[#47505B] leading-relaxed">
                Material denso de consulta rápida para você e sua equipe de orçamentos: tabelas referenciais de
                produtividade IN 05/2017, checklists de CCT, fórmulas de encargos sociais Grupos A a F, retenções na
                fonte e exercícios resolvidos passo a passo.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-[#0D261E] to-[#1B4D3E] text-white space-y-3 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl bg-white/15 text-amber-300 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-400 text-[#111418] text-[11px] font-extrabold uppercase">
                  Presente VIP Incluso
                </span>
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Acesso Completo Sem Custo Adicional
              </div>
              <h3 className="text-xl font-bold">30 Dias VIP no Software SmartBid Hub</h3>
              <p className="text-sm text-white/85 leading-relaxed">
                Além da planilha profissional, você ganha 30 dias liberados na plataforma SaaS líder em Facilities:
                monte propostas em minutos, envie por <strong>Link Interativo Rastreável</strong> (saiba a hora exata em
                que o cliente abriu) e prospecte empresas por CNAE no Radar B2B.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* INSTRUCTOR / AUTHORITY SECTION */}
      <section className="py-16 sm:py-20 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white border border-[#E6E2DA] p-6 sm:p-10 grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-4 flex flex-col items-center text-center">
              <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-[#0D261E] to-[#1B4D3E] text-white flex flex-col items-center justify-center shadow-lg">
                <span className="text-3xl font-extrabold tracking-tight">CS</span>
                <span className="text-[10px] uppercase tracking-widest text-amber-300 mt-1">SmartBid Hub</span>
              </div>
              <div className="mt-4">
                <div className="font-extrabold text-lg text-[#111418]">Cristiano Silva</div>
                <div className="text-xs text-[#1B4D3E] font-semibold">
                  Fundador do SmartBid Hub & Silva Consultoria Empresarial
                </div>
              </div>
            </div>

            <div className="md:col-span-8 space-y-3.5">
              <span className="text-xs font-bold uppercase tracking-widest text-[#1B4D3E]">
                Quem desenvolveu o método e as ferramentas
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111418] leading-tight">
                Engenharia nascida no campo de batalha real de contratos corporativos e industriais
              </h2>
              <p className="text-sm sm:text-base text-[#47505B] leading-relaxed">
                Especialista em Engenharia de Custos, Licitações, Precificação de Serviços Terceirizados e Gestão
                Operacional de Contratos de Facilities. Criador do <strong>SmartBid Hub</strong>, plataforma utilizada
                para estruturar planilhas de custos auditáveis, propostas comerciais rastreáveis, boletins de medição e
                operações B2B com margem líquida protegida.
              </p>
              <p className="text-sm sm:text-base text-[#47505B] leading-relaxed">
                No <strong>SmartBid Academy</strong>, você recebe exatamente a mesma metodologia técnica, as mesmas
                matrizes de cálculo e as mesmas defesas contratuais aplicadas diariamente em contratos reais de alta
                exigência.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* VALUE STACK & IRRESISTIBLE SINGLE OFFER */}
      <section id="oferta" className="py-16 sm:py-24 bg-[#0D261E] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-xs font-bold uppercase tracking-wider">
              Condição Especial de Lançamento • Oferta Única Completa
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Tudo o que você leva hoje ao destravar seu acesso ao SmartBid Academy
            </h2>
            <p className="text-sm sm:text-base text-white/80 max-w-2xl mx-auto">
              Um único ajuste em <strong>1 posto de trabalho</strong> já economiza de R$ 400 a R$ 800 todos os meses —
              pagando diversas vezes este investimento logo na sua próxima proposta enviada.
            </p>
          </div>

          <div className="rounded-3xl bg-white text-[#111418] shadow-2xl overflow-hidden border border-white/20">
            {/* Value Stack List */}
            <div className="p-6 sm:p-8 border-b border-[#E6E2DA] space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#47505B] mb-2">
                Resumo dos 6 entregáveis liberados na sua conta:
              </div>

              {VALUE_STACK.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    item.highlight
                      ? 'bg-amber-50/90 border-amber-300'
                      : 'bg-[#FBFAF7] border-[#E6E2DA]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        item.highlight ? 'bg-amber-500 text-white' : 'bg-[#1B4D3E] text-white'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                    <div>
                      <span
                        className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded mb-1 ${
                          item.highlight
                            ? 'bg-amber-200 text-amber-950'
                            : 'bg-[#EAF1ED] text-[#1B4D3E]'
                        }`}
                      >
                        {item.tag}
                      </span>
                      <div className="text-xs sm:text-sm font-bold text-[#111418] leading-snug">{item.title}</div>
                    </div>
                  </div>
                  <div className="text-xs sm:text-sm font-mono font-semibold text-[#47505B] line-through pl-8 sm:pl-0 shrink-0">
                    {item.price}
                  </div>
                </div>
              ))}
            </div>

            {/* Pricing Anchor & Checkout CTA */}
            <div className="p-6 sm:p-10 bg-gradient-to-b from-white to-[#FBFAF7] text-center space-y-6">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[#47505B]">
                  Valor total somado se adquirido separadamente:{' '}
                  <span className="line-through text-rose-700 font-bold">R$ 1.382,00</span>
                </div>
                <div className="inline-block px-3 py-0.5 rounded-full bg-emerald-100 text-[#1B4D3E] text-xs font-extrabold">
                  ECONOMIA IMEDIATA DE R$ 1.215,00 (88% OFF HOJE)
                </div>
              </div>

              <div>
                <div className="text-xs uppercase tracking-widest font-bold text-[#47505B]">Por apenas</div>
                <div className="text-4xl sm:text-6xl font-extrabold tracking-tight text-[#111418] mt-1">
                  12x de <span className="text-[#1B4D3E]">R$ 17,27</span>
                </div>
                <div className="text-base sm:text-lg font-bold text-[#47505B] mt-1">
                  ou <span className="text-[#111418]">R$ 167,00 à vista</span> no PIX ou Cartão
                </div>
                <div className="text-xs text-[#47505B] mt-1">
                  Equivale a menos de R$ 0,58 por dia para blindar toda a precificação da sua empresa
                </div>
              </div>

              <div className="max-w-xl mx-auto space-y-3">
                <a
                  href={checkoutUrls.academy_stack}
                  onClick={() => handleCheckout('academy_stack')}
                  className="w-full inline-flex items-center justify-center gap-3 px-8 py-5 rounded-2xl bg-[#1B4D3E] hover:bg-[#13382D] text-white font-extrabold text-base sm:text-xl shadow-xl shadow-[#1B4D3E]/25 transition-all group"
                >
                  <span>SIM! QUERO ACESSO IMEDIATO POR R$ 167</span>
                  <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                </a>

                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-[#47505B] pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-[#1B4D3E]" /> Checkout Oficial Hotmart
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Download className="w-3.5 h-3.5 text-[#1B4D3E]" /> Planilha .xlsx + PDFs + Word Liberados
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1B4D3E]" /> 7 Dias de Garantia Total
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7-DAY UNCONDITIONAL GUARANTEE */}
      <section className="py-14 sm:py-20 bg-white border-b border-[#E6E2DA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#FBFAF7] border-2 border-[#1B4D3E]/25 p-6 sm:p-10 flex flex-col md:flex-row items-center gap-6 sm:gap-8">
            <div className="w-20 h-20 rounded-3xl bg-[#1B4D3E] text-amber-300 flex flex-col items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-9 h-9" />
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-white mt-0.5">7 DIAS</span>
            </div>

            <div className="space-y-3 text-center md:text-left">
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#111418]">
                Garantia Blindada de Risco Zero por 7 Dias Incondicionais
              </h3>
              <p className="text-sm sm:text-base text-[#47505B] leading-relaxed">
                Entre agora na área de membros, assista às aulas, abra a <strong>Planilha-Sistema de 12 Abas</strong>,
                leia as apostilas e ative seu teste no <strong>SmartBid Hub</strong>. Se dentro de 7 dias você sentir
                que o material não entrega 10x o valor pago, basta apertar um botão na própria Hotmart e devolvemos{' '}
                <strong>100% do seu investimento</strong>, sem perguntas e sem burocracia.
              </p>
              <div className="pt-1">
                <a
                  href={checkoutUrls.academy_garantia}
                  onClick={() => handleCheckout('academy_garantia')}
                  className="inline-flex items-center gap-2 text-sm font-extrabold text-[#1B4D3E] hover:underline"
                >
                  Testar todo o método por 7 dias sem risco <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="py-16 sm:py-24 bg-[#FBFAF7] border-b border-[#E6E2DA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1B4D3E]">Dúvidas Frequentes</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111418]">
              Perguntas respondidas antes da sua inscrição
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div key={idx} className="rounded-2xl bg-white border border-[#E6E2DA] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <span className="font-bold text-sm sm:text-base text-[#111418]">{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#47505B] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <div className="px-5 sm:px-6 pb-5 pt-1 text-sm text-[#47505B] leading-relaxed border-t border-[#E6E2DA]/60">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#111418] text-white/70 py-10 text-xs">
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

      {/* STICKY MOBILE BOTTOM CONVERSION BAR */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-[#E6E2DA] px-4 py-3 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold text-[#47505B] line-through">De R$ 1.382,00</div>
            <div className="text-sm font-extrabold text-[#111418]">
              12x <span className="text-[#1B4D3E]">R$ 17,27</span>{' '}
              <span className="text-[11px] font-medium text-[#47505B]">(R$ 167)</span>
            </div>
          </div>
          <a
            href={checkoutUrls.academy_sticky_mobile}
            onClick={() => handleCheckout('academy_sticky_mobile')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1B4D3E] text-white font-bold text-xs shadow-md shrink-0"
          >
            <span>GARANTIR VAGA</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
