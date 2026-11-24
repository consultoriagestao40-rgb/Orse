export const ART_STYLE_ROTATION = [
  'cascade',
  'versus',
  'light',
  'checklist',
  'lphero',
  'darkgold',
  'blueprint',
  'minimal',
] as const;

export type SeoArtStyle = (typeof ART_STYLE_ROTATION)[number];

export interface ArtStyleMeta {
  id: SeoArtStyle;
  shortBadge: string;
  modalLabel: string;
  activeClass: string;
}

export const ART_STYLE_METADATA: Record<SeoArtStyle, ArtStyleMeta> = {
  cascade: {
    id: 'cascade',
    shortBadge: '🎨 Arte 01: Cascata 3D',
    modalLabel: '🎨 01. Cascata 3D (Verde)',
    activeClass: 'bg-[#1B4D3E] text-white border-[#1B4D3E]',
  },
  versus: {
    id: 'versus',
    shortBadge: '⚡ Arte 02: Manual vs SmartBid',
    modalLabel: '⚡ 02. Antes vs Depois (Navy)',
    activeClass: 'bg-[#1E3A8A] text-white border-[#1E3A8A]',
  },
  light: {
    id: 'light',
    shortBadge: '☀️ Arte 03: Bento Claro',
    modalLabel: '☀️ 03. Bento Claro (Editorial)',
    activeClass: 'bg-[#E05A1B] text-white border-[#E05A1B]',
  },
  checklist: {
    id: 'checklist',
    shortBadge: '☑️ Arte 04: Checklist 5 Passos',
    modalLabel: '☑️ 04. Checklist (Areia & Terracota)',
    activeClass: 'bg-[#C2410C] text-white border-[#C2410C]',
  },
  lphero: {
    id: 'lphero',
    shortBadge: '💻 Arte 05: Tela do Sistema',
    modalLabel: '💻 05. Vitrine Sistema (6 Telas)',
    activeClass: 'bg-[#0F172A] text-white border-[#0F172A]',
  },
  darkgold: {
    id: 'darkgold',
    shortBadge: '🏆 Arte 06: Raio-X Diretoria',
    modalLabel: '🏆 06. Carbono & Âmbar (KPI)',
    activeClass: 'bg-amber-600 text-white border-amber-600',
  },
  blueprint: {
    id: 'blueprint',
    shortBadge: '📐 Arte 07: Quadro Técnico',
    modalLabel: '📐 07. Blueprint Azul (Tabela)',
    activeClass: 'bg-[#0C4A6E] text-white border-[#0C4A6E]',
  },
  minimal: {
    id: 'minimal',
    shortBadge: '📰 Arte 08: Pôster Suíço',
    modalLabel: '📰 08. Pôster Minimalista (Branco)',
    activeClass: 'bg-slate-800 text-white border-slate-800',
  },
};

export function isValidSeoArtStyle(val: unknown): val is SeoArtStyle {
  return typeof val === 'string' && (ART_STYLE_ROTATION as readonly string[]).includes(val);
}

export type SeoPillarId =
  | 'comercial_propostas'
  | 'prospeccao_funil'
  | 'engenharia_fpv'
  | 'escalas_operacao'
  | 'limpeza_tecnica_sst'
  | 'contratos_implantacao'
  | 'tributario_reforma'
  | 'cct_repactuacao';

export const PILLAR_ROTATION_ORDER: SeoPillarId[] = [
  'comercial_propostas',
  'escalas_operacao',
  'prospeccao_funil',
  'engenharia_fpv',
  'limpeza_tecnica_sst',
  'contratos_implantacao',
  'tributario_reforma',
  'cct_repactuacao',
];

export interface PillarCreativeDeck {
  pillarId: SeoPillarId;
  categoryLabel: string;
  seriesTag: string;
  cascadeHook: string;
  cascadeSubtitle: string;
  lightBannerTag: string;
  lightBannerInsight: string;
  bigKpiValue: string;
  bigKpiLabel: string;
  bigKpiContext: string;
  cards: Array<{ title: string; subtitle: string; metric: string }>;
  versusManualTitle: string;
  versusManualPains: string[];
  versusSmartTitle: string;
  versusSmartWins: string[];
  checklistItems: Array<{ title: string; detail: string; tag: string }>;
  blueprintRows: Array<{ rubric: string; rule: string; impact: string }>;
  bottomBadges: [string, string, string];
  hashtags: string[];
  preferredScreen: 'fpv_table' | 'proposals_radar' | 'sales_funnel' | 'annual_pipeline' | 'pic_implantation' | 'cct_database';
}

export const PILLAR_CREATIVE_DECKS: Record<SeoPillarId, PillarCreativeDeck> = {
  comercial_propostas: {
    pillarId: 'comercial_propostas',
    categoryLabel: 'Vendas B2B & Propostas',
    seriesTag: 'Comercial B2B • Alta Conversão',
    cascadeHook: 'Enviar PDF mudo no WhatsApp faz você perder contratos no escuro.',
    cascadeSubtitle: 'Apresente escopo executivo, rastreie o minuto exato da leitura e colha assinatura digital em 1 clique.',
    lightBannerTag: 'DIFERENCIAL COMPETITIVO NA MESA DE COMPRAS',
    lightBannerInsight: 'Propostas interativas com rastreio de abertura aumentam a velocidade de retorno e evitam leilão de preço.',
    bigKpiValue: '3,4x',
    bigKpiLabel: 'MAIS RESPOSTA COMERCIAL',
    bigKpiContext: 'Quando o vendedor liga no minuto exato em que o comprador abre a proposta por link rastreado.',
    cards: [
      { title: 'Alerta de Leitura', subtitle: 'Saiba na hora quando o cliente abriu o orçamento', metric: 'Ao Vivo' },
      { title: 'Controle REV-01/02', subtitle: 'Histórico completo de revisões sem perder arquivos', metric: 'Versionado' },
      { title: 'Extrato Protegido', subtitle: 'Planilha aberta auditável sem expor seu Excel', metric: 'Blindado' },
      { title: 'Slide Deck + PDF', subtitle: 'Apresentação executiva interativa e versão A4', metric: 'Híbrido' },
      { title: 'Aceite Eletrônico', subtitle: 'Aprovação digital com validade jurídica imediata', metric: '1 Clique' },
    ],
    versusManualTitle: 'PROPOSTA EM WORD / PDF COMUM',
    versusManualPains: [
      'Você envia no WhatsApp e fica dias sem saber se o cliente leu',
      'Revisões REV-01 e REV-02 viram bagunça de pastas e valores divergentes',
      'Mandar a planilha aberta expõe suas fórmulas internas ao mercado',
      'Visual genérico faz o comprador comparar apenas o menor preço',
    ],
    versusSmartTitle: 'PROPOSTA INTERATIVA SMARTBID',
    versusSmartWins: [
      'Radar avisa em tempo real quantas vezes cada aba foi visualizada',
      'Versionamento automático REV-01/REV-02 conectado à FPV',
      'Extrato Analítico limpo para Compras sem entregar seu Excel',
      'Apresentação executiva + assinatura digital integrada na tela',
    ],
    checklistItems: [
      { title: 'Vincule a proposta direto à memória da FPV', detail: 'Zero digitação dupla entre planilha de custos e documento comercial.', tag: 'PRECISÃO' },
      { title: 'Inclua escopo técnico e SLA por ambiente', detail: 'Mostre metodologia, cronograma e supervisão antes de falar de preço.', tag: 'AUTORIDADE' },
      { title: 'Escolha entre preço fechado ou planilha aberta', detail: 'Atenda compras corporativas com extrato analítico protegido.', tag: 'COMPRAS B2B' },
      { title: 'Envie por Link Interativo com telemetria ativa', detail: 'Monitore abertura, tempo de leitura e compartilhamento interno.', tag: 'RASTREIO' },
      { title: 'Habilite o aceite eletrônico imediato', detail: 'Reduza o ciclo de fechamento eliminando idas e vindas de papel.', tag: 'CONVERSÃO' },
    ],
    blueprintRows: [
      { rubric: 'Apresentação Institucional & Cases', rule: 'Slide deck executivo adaptado ao segmento do cliente', impact: '+Autoridade' },
      { rubric: 'Quadro de Postos, Escalas e Turnos', rule: 'Sincronizado automaticamente com os cargos da FPV', impact: 'Zero Divergência' },
      { rubric: 'Demonstrativo Analítico (Opcional)', rule: 'Montantes A, B, C, BDI e Tributos sem expor fórmulas', impact: 'Padrão Editais' },
      { rubric: 'Telemetria + Assinatura Eletrônica', rule: 'Rastreamento por seção + aceite jurídico com IP/hash', impact: 'Ciclo -40%' },
    ],
    bottomBadges: ['Link Rastreado', 'Histórico REV', 'Aceite Digital'],
    hashtags: ['#VendasB2B', '#PropostaComercial', '#Facilities', '#Terceirizacao', '#GestaoComercial', '#SmartBidHub'],
    preferredScreen: 'proposals_radar',
  },

  prospeccao_funil: {
    pillarId: 'prospeccao_funil',
    categoryLabel: 'Prospecção B2B & CRM',
    seriesTag: 'Máquina de Vendas • Funil B2B',
    cascadeHook: 'Sem processo de prospecção e vistoria, sua empresa vive refém de indicação.',
    cascadeSubtitle: 'Construa um funil previsível de condomínios, indústrias, clínicas e galpões com CRM especializado em Facilities.',
    lightBannerTag: 'PREVISIBILIDADE DE RECEITA RECORRENTE',
    lightBannerInsight: 'Mapear decisores certos e padronizar a visita técnica dobra o aproveitamento das propostas emitidas.',
    bigKpiValue: '18,5%',
    bigKpiLabel: 'CONVERSÃO DE PROPOSTAS',
    bigKpiContext: 'Taxa média alcançada quando visita técnica, ATA de escopo e follow-up operam no mesmo CRM.',
    cards: [
      { title: 'Busca de Leads B2B', subtitle: 'Mapeamento por CNPJ, segmento e região alvo', metric: 'Prospecção' },
      { title: 'Qualificação Rápida', subtitle: 'Filtro de porte, nº de postos e decisor real', metric: 'ICP Certo' },
      { title: 'Visita Técnica & ATA', subtitle: 'Checklist de m², postos, turnos e insumos', metric: 'Zero Furo' },
      { title: 'Kanban Comercial', subtitle: 'Follow-up estruturado no WhatsApp e e-mail', metric: 'Pipeline' },
      { title: 'Metas da Equipe', subtitle: 'Run-rate mensal e conversão por executivo', metric: 'Cockpit' },
    ],
    versusManualTitle: 'COMERCIAL NA AGENDA / WHATSAPP SOLTO',
    versusManualPains: [
      'Leads esquecidos no WhatsApp pessoal de cada vendedor',
      'Visita técnica no improviso esquece EPIs, máquinas ou intrajornada',
      'Diretoria não enxerga quantas propostas estão quentes no mês',
      'Dependência total de indicações esporádicas para crescer',
    ],
    versusSmartTitle: 'CRM & FUNIL B2B NO SMARTBID',
    versusSmartWins: [
      'Captação e histórico centralizado de contatos, e-mails e conversas',
      'Transição direta do Lead vistoriado para o orçamento na FPV',
      'Funil visual em 5 etapas com taxas reais de avanço comercial',
      'Previsibilidade mensal de novos contratos recorrentes',
    ],
    checklistItems: [
      { title: 'Defina o perfil ideal de contrato (ICP)', detail: 'Priorize indústrias, hospitais, logística e condomínios com ticket saudável.', tag: 'SEGMENTAÇÃO' },
      { title: 'Qualifique a dor operacional antes do orçamento', detail: 'Descubra falhas de cobertura, turnover ou passivo do fornecedor atual.', tag: 'DIAGNÓSTICO' },
      { title: 'Padronize o checklist de vistoria técnica', detail: 'Levante área em m², criticidade de banheiros, acessos e maquinário.', tag: 'LEVANTAMENTO' },
      { title: 'Entregue a proposta em até 24h após a visita', detail: 'Velocidade executiva transmite organização operacional imediata.', tag: 'AGILIDADE' },
      { title: 'Execute cadência ativa de follow-up consultivo', detail: 'Use os alertas de leitura da proposta para abordar na hora certa.', tag: 'FECHAMENTO' },
    ],
    blueprintRows: [
      { rubric: '1. Prospecção & Mapeamento B2B', rule: 'Identificação de empresas-alvo e gestores de Facilities/Compras', impact: 'Topo de Funil' },
      { rubric: '2. Conexão & Diagnóstico', rule: 'Levantamento de postos atuais, dores de SLA e janela de troca', impact: 'Qualificação' },
      { rubric: '3. Vistoria Técnica Padronizada', rule: 'Coleta de metragem, escalas, CCT local e enxoval operacional', impact: 'Orçamento Exato' },
      { rubric: '4. Proposta Rastreada & Negociação', rule: 'Envio interativo com defesa técnica de custos e fechamento', impact: 'Receita Anual' },
    ],
    bottomBadges: ['CRM Nativo', 'Funil 5 Etapas', 'Metas ao Vivo'],
    hashtags: ['#ProspeccaoB2B', '#VendasComplexas', '#CRM', '#Facilities', '#TerceirizacaoDeServicos', '#CrescimentoB2B'],
    preferredScreen: 'sales_funnel',
  },

  engenharia_fpv: {
    pillarId: 'engenharia_fpv',
    categoryLabel: 'Engenharia de Custos & FPV',
    seriesTag: 'Precificação Exata • Margem Real',
    cascadeHook: 'Multiplicar o salário por 2,2 não é precificar — é apostar sua margem no escuro.',
    cascadeSubtitle: 'Estruture Montantes A, B e C, reserva técnica, depreciação e Gross-up com precisão matemática auditável.',
    lightBannerTag: 'ENGENHARIA DE CUSTOS SEM FÓRMULA QUEBRADA',
    lightBannerInsight: 'Somar impostos por fora em vez de aplicar o divisor Gross-up come até 3,8% do lucro líquido todo mês.',
    bigKpiValue: '4% a 9%',
    bigKpiLabel: 'MARGEM SALVA NA FPV',
    bigKpiContext: 'Diferença média recuperada ao eliminar erros de Gross-up, ferista, depreciação e encargos cumulativos.',
    cards: [
      { title: 'Montante A Exato', subtitle: 'Salário base, adicionais e Grupos A a F', metric: '68% a 76%' },
      { title: 'Reserva & Ferista', subtitle: 'Cobertura anual de férias e ausências legais', metric: 'Sem Furo' },
      { title: 'Montante B Real', subtitle: 'Cotação web de químicos, EPIs e depreciação', metric: 'Ao Vivo' },
      { title: 'BDI & Taxa Adm', subtitle: 'Custeio da estrutura central + lucro alvo', metric: 'Auditável' },
      { title: 'Divisor Gross-up', subtitle: 'Impostos calculados por dentro sobre a NF', metric: 'DRE Limpa' },
    ],
    versusManualTitle: 'PLANILHA DE EXCEL IMPROVISADA',
    versusManualPains: [
      'Célula sobrescrita esconde erro grave em 13º, férias ou DSR',
      'Preços defasados de materiais químicos, EPIs e maquinário',
      'Impostos somados por fora geram lucro real menor que o previsto',
      'Horas perdidas para simular outro cenário de escala ou margem',
    ],
    versusSmartTitle: 'MOTOR DE FPV DO SMARTBID HUB',
    versusSmartWins: [
      'Fórmulas trabalhistas e tributárias homologadas e travadas contra erro',
      'Busca integrada de preços reais de insumos na web em segundos',
      'Cálculo nativo de Gross-up e DRE projetada em R$ e percentual',
      'Simulação instantânea de margem, BDI e múltiplas empresas emissoras',
    ],
    checklistItems: [
      { title: 'Separe rigorosamente Montantes A, B e C', detail: 'Isolar folha, insumos e benefícios indenizatórios evita bitributação de encargos.', tag: 'ESTRUTURA' },
      { title: 'Provisione substituição de férias (ferista)', detail: 'Postos contínuos exigem cobertura remunerada nos 30 dias de descanso anual.', tag: 'COBERTURA' },
      { title: 'Rateie equipamentos pela vida útil técnica', detail: 'Lavadoras, enceradeiras e rádios entram por depreciação + manutenção mensal.', tag: 'MONTANTE B' },
      { title: 'Aplique o divisor complementar (Gross-up)', detail: 'Divida o custo direto por (1 - soma de tributos, BDI, lucro e comissão).', tag: 'MATEMÁTICA' },
      { title: 'Valide a DRE do contrato antes do envio', detail: 'Confira o resultado líquido em reais após todos os descontos sobre a NF.', tag: 'GOVERNANÇA' },
    ],
    blueprintRows: [
      { rubric: 'Montante A (Folha + Encargos A–F)', rule: 'Piso CCT + adicionais + incidência cumulativa Grupo A x B', impact: '68% a 76% do Contrato' },
      { rubric: 'Montante B (Materiais, EPIs e Máquinas)', rule: 'Consumo mensal + custo unitário dividido pela vida útil', impact: '4% a 10% do Contrato' },
      { rubric: 'Montante C (Benefícios Sindicais)', rule: 'VT (deduzido 6% do base) + VA/VR + Cesta + Seguro CCT', impact: '10% a 16% do Contrato' },
      { rubric: 'BDI + Impostos por Dentro (Gross-up)', rule: 'Custo Direto ÷ (1 − [% Tributos + % Adm + % Lucro])', impact: 'Margem Líquida Real' },
    ],
    bottomBadges: ['FPV Homologada', 'Cotação Web', 'DRE Instantânea'],
    hashtags: ['#EngenhariaDeCustos', '#FormacaoDePrecos', '#FPV', '#Facilities', '#OrcamentoEmpresarial', '#MargemDeLucro'],
    preferredScreen: 'fpv_table',
  },

  escalas_operacao: {
    pillarId: 'escalas_operacao',
    categoryLabel: 'Escalas, Portaria & Segurança',
    seriesTag: 'Operação 24x7 • Escalas & Turnos',
    cascadeHook: 'Um detalhe esquecido no posto 12x36 consome todo o lucro da portaria.',
    cascadeSubtitle: 'Domine o dimensionamento de 4 colaboradores no 24h, hora noturna reduzida (52m30s), intrajornada e DSR.',
    lightBannerTag: 'DIMENSIONAMENTO EXATO DE POSTOS 24 HORAS',
    lightBannerInsight: 'Esquecer a hora noturna reduzida ou a intrajornada indenizada no 12x36 gera passivo trabalhista e prejuízo mensal.',
    bigKpiValue: '15,22',
    bigKpiLabel: 'PLANTÕES MÉDIOS / MÊS',
    bigKpiContext: 'Base técnica exata por colaborador na escala 12x36 para dimensionar VT, VA/VR e cobertura anual.',
    cards: [
      { title: 'Posto 24h = 4 Pessoas', subtitle: '2 plantonistas diurnos + 2 noturnos (Par/Ímpar)', metric: 'Cobertura 24x7' },
      { title: 'Hora Reduzida 52m30s', subtitle: 'Acréscimo técnico das 22h às 05h + prorrogação', metric: '+14,28% Hora' },
      { title: 'Adicional Noturno + DSR', subtitle: '20% normativo com reflexo no descanso remunerado', metric: 'Montante A' },
      { title: 'Intrajornada 1 Hora', subtitle: 'Rendição por folguista ou pagamento indenizado CCT', metric: 'Obrigatório' },
      { title: 'VT & VR por Escala', subtitle: 'Cálculo exato de dias trabalhados (5x2, 6x1, 12x36)', metric: 'Montante C' },
    ],
    versusManualTitle: 'ORÇAMENTO DE ESCALA NO CHUTE',
    versusManualPains: [
      'Orça 22 dias fixos de VT/VR em posto 12x36 e encarece a proposta',
      'Esquece a redução da hora noturna (52m30s) e o reflexo sobre DSR',
      'Ignora o pagamento ou cobertura de 1h de intervalo intrajornada',
      'Confunde custo de 1 colaborador com custo total do posto 24h',
    ],
    versusSmartTitle: 'MOTOR DE ESCALAS SMARTBID',
    versusSmartWins: [
      'Seleciona 5x2, 6x1, 12x36 Diurno/Noturno ou SDF em 1 clique',
      'Calcula automaticamente adicional noturno, hora reduzida e DSR',
      'Ajusta sozinho os dias exatos de Vale-Transporte e Vale-Refeição',
      'Exibe o custo unitário por colaborador e o total consolidado do posto',
    ],
    checklistItems: [
      { title: 'Confirme a quantidade real de pessoas por posto', detail: 'Posto 12h todos os dias exige 2 colaboradores; posto 24h exige 4 colaboradores.', tag: 'QUADRO' },
      { title: 'Verifique se haverá rendição de intervalo (almocista)', detail: 'Sem cobertura física de 1h, provisione a intrajornada indenizada da CCT.', tag: 'INTRAJORNADA' },
      { title: 'Aplique adicional noturno + hora reduzida (52m30s)', detail: 'Das 22h às 05h cada 52m30s equivalem a 1 hora cheia com reflexo em DSR.', tag: 'NOTURNO' },
      { title: 'Calibre os dias de benefícios conforme a escala', detail: 'Use 15,22 a 16 plantões na 12x36, 22 dias na 5x2 e 26 dias na 6x1.', tag: 'BENEFÍCIOS' },
      { title: 'Confira a regra de feriados na CCT da categoria', detail: 'Valide se a convenção exige adicional ou folga compensatória em feriados.', tag: 'SINDICATO' },
    ],
    blueprintRows: [
      { rubric: 'Escala 5x2 Administrativo (44h)', rule: '1 colaborador por posto • ~22 dias úteis/mês de VT e VR', impact: 'Horário Comercial' },
      { rubric: 'Escala 6x1 Operacional (44h)', rule: '1 colaborador por posto • ~26 dias trabalhados/mês', impact: 'Seg a Sáb / Shopping' },
      { rubric: 'Posto 12x36 Diurno (365 dias)', rule: '2 colaboradores (Par/Ímpar) • ~15,22 plantões cada + intrajornada', impact: 'Portaria / Apoio 12h' },
      { rubric: 'Posto 12x36 Noturno (22h–05h+)', rule: '2 colaboradores + Adic. Noturno 20% + Hora 52m30s + DSR', impact: 'Vigilância / Portaria 24h' },
    ],
    bottomBadges: ['12x36 Nativo', 'Noturno + DSR', 'Portaria & Vigia'],
    hashtags: ['#Escala12x36', '#Portaria', '#SegurancaPatrimonial', '#Facilities', '#DepartamentoPessoal', '#Terceirizacao'],
    preferredScreen: 'fpv_table',
  },

  limpeza_tecnica_sst: {
    pillarId: 'limpeza_tecnica_sst',
    categoryLabel: 'Limpeza Técnica & SST',
    seriesTag: 'Produtividade m² • NR-6 & ANVISA',
    cascadeHook: 'Subdimensionar insalubridade, EPIs ou m² quebra a operação no primeiro mês.',
    cascadeSubtitle: 'Combine produtividade ABNT NBR 14082, enquadramento correto da Súmula 448 TST e enxoval técnico de químicos.',
    lightBannerTag: 'PRODUTIVIDADE TÉCNICA E SEGURANÇA JURÍDICA',
    lightBannerInsight: 'Banheiros coletivos de grande circulação podem exigir insalubridade em grau máximo (40%) com reflexo total nos encargos.',
    bigKpiValue: '600 m²',
    bigKpiLabel: 'A 1.200 m² POR SERVENTE',
    bigKpiContext: 'Faixa técnica de referência (NBR 14082) em áreas administrativas internas conforme obstaculização e SLA.',
    cards: [
      { title: 'Produtividade m²', subtitle: 'Dimensionamento técnico ABNT NBR 14082 por piso', metric: 'Quadro Exato' },
      { title: 'Súmula 448 TST', subtitle: 'Insalubridade 20% ou 40% em banheiros coletivos', metric: '+Reflexos' },
      { title: 'EPIs NR-6 & NR-35', subtitle: 'Luvas, botas, óculos e cinto por vida útil mensal', metric: 'SST Blindado' },
      { title: 'Diluição Química', subtitle: 'Saneantes concentrados e papéis per capita', metric: 'Montante B' },
      { title: 'Maquinário & PMOC', subtitle: 'Lavadoras, enceradeiras e manutenção preventiva', metric: 'Alta Perf.' },
    ],
    versusManualTitle: 'DIMENSIONAMENTO EMPÍRICO',
    versusManualPains: [
      'Chuta quantidade de serventes sem medir m² e criticidade sanitária',
      'Omite insalubridade 40% em banheiro coletivo e sofre ação trabalhista',
      'Esquece reposição de EPIs (NR-6) e diluição técnica de saneantes',
      'Equipe sobrecarregada entrega qualidade baixa e gera cancelamento',
    ],
    versusSmartTitle: 'ENGENHARIA OPERACIONAL SMARTBID',
    versusSmartWins: [
      'Enquadramento imediato de insalubridade 20%/40% e periculosidade 30%',
      'Catálogo estruturado de EPIs e uniformes com rateio automático por vida útil',
      'Cotação de químicos, descartáveis e máquinas direto na web em tempo real',
      'Escopo técnico profissional detalhado na proposta comercial',
    ],
    checklistItems: [
      { title: 'Mapeie a metragem por tipo de área e criticidade', detail: 'Separe escritórios, banheiros coletivos, vidros, pátios e áreas hospitalares.', tag: 'NBR 14082' },
      { title: 'Valide o grau de insalubridade exigido na CCT/TST', detail: 'Considere Súmula 448 TST (40% em sanitários de grande circulação pública).', tag: 'TRABALHISTA' },
      { title: 'Monte o enxoval completo de EPIs e uniformes', detail: 'Divida cada item (bota, luva nitrílica, calça, camisa) pelos meses de troca.', tag: 'NR-6 / SST' },
      { title: 'Calcule descartáveis pela população fixa e flutuante', detail: 'Papel higiênico, toalha e sabonete espuma variam pelo número de usuários.', tag: 'INSUMOS' },
      { title: 'Mecanize áreas grandes para ganhar competitividade', detail: 'Uma lavadora automática multiplica a produtividade em galpões e shoppings.', tag: 'EFICIÊNCIA' },
    ],
    blueprintRows: [
      { rubric: 'Áreas Administrativas / Escritórios', rule: '600 m² a 1.200 m² por auxiliar (conforme layout e frequência)', impact: 'Produtividade Base' },
      { rubric: 'Banheiros Coletivos / Alto Fluxo', rule: 'Atenção à Súmula 448 TST (Insalubridade 40% + EPIs específicos)', impact: 'Risco Crítico' },
      { rubric: 'Galpões Logísticos & Pisos Industriais', rule: '2.500 m² a 5.000 m² com lavadora tripulada/operada a pé', impact: 'Ganho de Escala' },
      { rubric: 'Enxoval de EPIs & Saneantes (Montante B)', rule: 'Custo Unitário ÷ Vida Útil (meses) + diluição técnica homologada', impact: 'Custo Controlado' },
    ],
    bottomBadges: ['NBR 14082', 'EPIs por Vida Útil', 'Insumos Web'],
    hashtags: ['#LimpezaProfissional', '#AsseioEConservacao', '#Facilities', '#SegurancaDoTrabalho', '#Insalubridade', '#GestaoPredial'],
    preferredScreen: 'fpv_table',
  },

  contratos_implantacao: {
    pillarId: 'contratos_implantacao',
    categoryLabel: 'Gestão de Contratos & Implantação',
    seriesTag: 'Pós-Venda • PIC & Retenção B2B',
    cascadeHook: 'Fechar o contrato é metade do jogo — o lucro real se ganha na implantação.',
    cascadeSubtitle: 'Conecte Comercial, RH, Compras e Operações no PIC (Processo de Implantação de Contrato) e zere falhas no Dia 1.',
    lightBannerTag: 'EXCELÊNCIA OPERACIONAL DO DIA 1 À RENOVAÇÃO',
    lightBannerInsight: 'Contratos implantados com cronograma PIC estruturado têm muito menos turnover nos primeiros 90 dias.',
    bigKpiValue: '100%',
    bigKpiLabel: 'GOVERNANÇA NA IMPLANTAÇÃO',
    bigKpiContext: 'Rastreabilidade total entre o que foi orçado na proposta comercial e o que RH, Compras e Operação entregam.',
    cards: [
      { title: 'Passagem de Bastão', subtitle: 'Proposta aprovada vira contrato e PIC sem ruído', metric: 'Integrado' },
      { title: 'Recrutamento & DP', subtitle: 'Vagas, exames ASO e admissão dentro do prazo', metric: 'SLA Dia 1' },
      { title: 'Compras & Enxoval', subtitle: 'Entrega rastreada de EPIs, uniformes e materiais', metric: 'No Posto' },
      { title: 'Alertas de Vigência', subtitle: 'Avisos automáticos de vencimento e renovação', metric: 'Retenção' },
      { title: 'Compliance Mensal', subtitle: 'Organização de certidões, FGTS e INSS para o cliente', metric: 'Zero Risco' },
    ],
    versusManualTitle: 'IMPLANTAÇÃO NO IMPROVISO',
    versusManualPains: [
      'Operação assume o contrato sem saber o que o comercial prometeu',
      'Atraso na compra de uniformes, EPIs ou máquinas na estreia do posto',
      'Alto turnover nos primeiros 60 dias corrói toda a margem de partida',
      'Vencimentos e renovações esquecidos em planilhas desatualizadas',
    ],
    versusSmartTitle: 'CONTRATOS & PIC NO SMARTBID',
    versusSmartWins: [
      'Geração automática da minuta contratual a partir da proposta aceita',
      'Kanban de Implantação (PIC) alinhando RH, Compras, SST e Supervisão',
      'Controle de entregas de EPIs e insumos alinhado ao orçamento da FPV',
      'Painel central de vigências, aditivos e alertas antecipados de reajuste',
    ],
    checklistItems: [
      { title: 'Realize o Handover Comercial → Operações com a FPV', detail: 'Entregue quadro de cargos, salários, maquinário e SLA exatos aprovados.', tag: 'HANDOVER' },
      { title: 'Dispare recrutamento, ASO e integração com antecedência', detail: 'Garanta titular e reserva treinados antes do primeiro dia de operação.', tag: 'RH & DP' },
      { title: 'Confirme logística de uniformes, EPIs e químicos', detail: 'Valide recebimento em campo com protocolo de entrega assinado.', tag: 'SUPRIMENTOS' },
      { title: 'Faça acompanhamento intensivo nos primeiros 30 dias', detail: 'Visitas técnicas de supervisão blindam a percepção de valor do cliente.', tag: 'SLA INICIAL' },
      { title: 'Ative alertas automáticos de aniversário e CCT', detail: 'Monitore renovações e repactuações com 60 dias de antecedência.', tag: 'CONTRATOS' },
    ],
    blueprintRows: [
      { rubric: 'Semana 1 — Contrato & Kick-off Interno', rule: 'Assinatura digital da minuta + abertura automática do card no PIC', impact: 'Alinhamento Total' },
      { rubric: 'Semana 2 — Seleção, ASO e Admissão', rule: 'Contratação rigorosa dentro do piso e benefícios previstos na FPV', impact: 'Zero Desvio Folha' },
      { rubric: 'Semana 3 — Suprimentos, EPIs e Máquinas', rule: 'Separação e envio do enxoval exato do Montante B para a unidade', impact: 'Custo no Budget' },
      { rubric: 'Dia 1 a 30 — Partida Assistida & SLA', rule: 'Check-in com gestor do contrato e ativação da régua de vigência', impact: 'Fidelização B2B' },
    ],
    bottomBadges: ['Kanban PIC', 'Minuta Automática', 'Alertas Vigência'],
    hashtags: ['#GestaoDeContratos', '#ImplantacaoDeContratos', '#OperacoesFacilities', '#Terceirizacao', '#SLAB2B', '#LiderancaOperacional'],
    preferredScreen: 'pic_implantation',
  },

  tributario_reforma: {
    pillarId: 'tributario_reforma',
    categoryLabel: 'Tributação & Reforma 2027',
    seriesTag: 'Planejamento Fiscal • IBS, CBS & Regimes',
    cascadeHook: 'Contratos assinados agora atravessam 2027: sua planilha já simula CBS e Split Payment?',
    cascadeSubtitle: 'Compare Simples Anexo III/IV, Lucro Presumido, Lucro Real e o novo IVA Dual com crédito B2B na ponta do lápis.',
    lightBannerTag: 'INTELIGÊNCIA TRIBUTÁRIA PARA PRESTADORAS B2B',
    lightBannerInsight: 'Com o Split Payment e o crédito pleno B2B de IBS/CBS, escolher o CNPJ emissor certo define quem ganha a concorrência.',
    bigKpiValue: '2027',
    bigKpiLabel: 'VIRADA CBS + SPLIT PAYMENT',
    bigKpiContext: 'Extinção do PIS/COFINS, entrada cheia da CBS federal e retenção automática do imposto na liquidação da NF.',
    cards: [
      { title: 'CBS Cheia em 2027', subtitle: 'Extinção definitiva de PIS/COFINS no faturamento', metric: 'Novo Divisor' },
      { title: 'Split Payment', subtitle: 'Tributo retido na liquidação exige capital de giro', metric: 'Caixa Real' },
      { title: 'Crédito Pleno B2B', subtitle: 'Contratante abate IBS/CBS destacado na sua NF', metric: 'Competitivo' },
      { title: 'Anexo III vs IV', subtitle: 'Impacto dos 20% de INSS Patronal sobre a folha', metric: 'Grupo A' },
      { title: 'Multi-CNPJ na FPV', subtitle: 'Compare preço final entre empresas do seu grupo', metric: '1 Clique' },
    ],
    versusManualTitle: 'PRECIFICAÇÃO CEGA À TRANSIÇÃO',
    versusManualPains: [
      'Assina contrato de 24 a 36 meses apenas com alíquotas antigas',
      'Minuta sem cláusula de reequilíbrio automático para CBS e IBS',
      'Não deduz créditos de EPIs, uniformes e químicos no regime não cumulativo',
      'Escolhe o CNPJ emissor errado e perde preço frente ao concorrente',
    ],
    versusSmartTitle: 'SIMULADOR TRIBUTÁRIO SMARTBID',
    versusSmartWins: [
      'Compara Regime Atual, Transição 2027 (CBS+ISS) e IVA Pleno na FPV',
      'Cadastra múltiplas empresas emissoras (Simples, Híbrido, Presumido, Real)',
      'Ajusta automaticamente o INSS Patronal do Grupo A conforme o regime',
      'Minutas contratuais preparadas para proteção de equilíbrio fiscal',
    ],
    checklistItems: [
      { title: 'Mapeie o regime de cada CNPJ do seu grupo empresarial', detail: 'Diferencie Anexo III (isento INSS folha) do Anexo IV, Presumido e Real.', tag: 'ENQUADRAMENTO' },
      { title: 'Simule a virada de 2027 nos contratos plurianuais', detail: 'Projete a substituição de PIS/COFINS pela CBS federal no Gross-up.', tag: 'TRANSIÇÃO' },
      { title: 'Avalie o preço líquido de créditos para clientes B2B', detail: 'Grandes contratantes no Lucro Real priorizam notas que geram crédito integral.', tag: 'CRÉDITO B2B' },
      { title: 'Dimensione o capital de giro para o Split Payment', detail: 'A folha sai antes do recebimento e o tributo será separado no pagamento.', tag: 'FLUXO DE CAIXA' },
      { title: 'Insira cláusula expressa de reequilíbrio tributário', detail: 'Garanta repasse contratual imediato a cada etapa legal do cronograma.', tag: 'BLINDAGEM' },
    ],
    blueprintRows: [
      { rubric: 'Simples Nacional Anexo III', rule: 'DAS único na NF • Isento de 20% INSS Patronal e Sistema S na folha', impact: 'Manutenção / Portaria' },
      { rubric: 'Simples Anexo IV / Híbrido', rule: 'Recolhe 20% INSS + RAT na folha • Opção de destacar IBS/CBS por fora', impact: 'Limpeza / Vigilância' },
      { rubric: 'Lucro Presumido → Transição CBS', rule: 'Extinção PIS/COFINS (3,65%) em 2027 e entrada do regime CBS + ISS', impact: 'Revisão de Gross-up' },
      { rubric: 'Lucro Real / IVA Dual Pleno', rule: 'Não cumulatividade com crédito sobre Montante B e repasse B2B', impact: 'Contratos Corporativos' },
    ],
    bottomBadges: ['Multi-Emissora', 'Simulador 2027', 'Gross-up Exato'],
    hashtags: ['#ReformaTributaria', '#IBSeCBS', '#PlanejamentoTributario', '#Facilities', '#Terceirizacao', '#GestaoFinanceira'],
    preferredScreen: 'annual_pipeline',
  },

  cct_repactuacao: {
    pillarId: 'cct_repactuacao',
    categoryLabel: 'Legislação, CCT & Repactuação',
    seriesTag: 'Sindicatos • Data-Base & Dissídio',
    cascadeHook: 'Absorver dissídio da CCT por perder o prazo de reajuste destrói o ano inteiro.',
    cascadeSubtitle: 'Controle datas-base sindicais, separe repactuação de mão de obra (CCT) do IPCA de insumos e comprove cada centavo.',
    lightBannerTag: 'GOVERNANÇA SINDICAL E REEQUILÍBRIO ANUAL',
    lightBannerInsight: 'Apresentar o quadro analítico Antes vs. Depois da nova CCT aprova o reajuste com transparência e sem atrito.',
    bigKpiValue: '100%',
    bigKpiLabel: 'REPASSE AUDITÁVEL DA CCT',
    bigKpiContext: 'Memória comparativa separando o reajuste sindical dos Montantes A e C da correção inflacionária (IPCA) do Montante B.',
    cards: [
      { title: 'Banco de CCTs', subtitle: 'Pisos normativos, VA/VR, cesta e cláusulas por região', metric: 'Centralizado' },
      { title: 'Alerta Data-Base', subtitle: 'Monitoramento ativo dos sindicatos (SIEMACO, SEAC...)', metric: 'Zero Atraso' },
      { title: 'Encargos A a F', subtitle: 'Explicação técnica aberta para compras e auditoria', metric: 'Auditável' },
      { title: 'CCT vs. IPCA', subtitle: 'Folha corrige no dissídio; materiais corrigem em 12m', metric: 'Duplo Índice' },
      { title: 'Carta de Reajuste', subtitle: 'Memória antes vs. depois pronta para aprovação', metric: 'Em Minutos' },
    ],
    versusManualTitle: 'CONTROLE SINDICAL MANUAL',
    versusManualPains: [
      'Orçamentista usa piso salarial vencido e fecha contrato já defasado',
      'Esquece benefícios obrigatórios da CCT (seguro, odonto, fundo social)',
      'Perde o prazo de aniversário/data-base e amarga meses sem reajuste',
      'Demora dias montando planilha comparativa quando sai o dissídio',
    ],
    versusSmartTitle: 'CENTRAL DE CCTs & REAJUSTE SMARTBID',
    versusSmartWins: [
      'Cargos, pisos e benefícios da CCT vinculados direto à linha do posto',
      'Lupa de composição salarial e encargos sociais 100% transparente',
      'Alertas automáticos de contratos com repactuação ou reajuste pendente',
      'Recálculo rápido da FPV gerando o demonstrativo de equilíbrio anual',
    ],
    checklistItems: [
      { title: 'Confira a CCT pelo município de prestação do serviço', detail: 'Enquadramento correto evita piso errado em clientes multi-unidades.', tag: 'TERRITORIALIDADE' },
      { title: 'Mapeie todas as cláusulas econômicas obrigatórias', detail: 'Inclua cesta básica, vale-refeição, seguro de vida e benefícios sociais.', tag: 'MONTANTE C' },
      { title: 'Separe na minuta a regra de CCT da regra de IPCA', detail: 'Mão de obra repactua na data-base sindical; insumos reajustam a cada 12m.', tag: 'CLÁUSULA' },
      { title: 'Resgate eventuais diferenças de dissídio retroativo', detail: 'Quando a CCT homologa com atraso, documente e cobre os meses retroativos.', tag: 'RETROATIVO' },
      { title: 'Anexe o comparativo analítico Antes vs. Depois', detail: 'Transparência técnica acelera o aceite do setor jurídico e de compras.', tag: 'APROVAÇÃO' },
    ],
    blueprintRows: [
      { rubric: 'Montantes A e C (Mão de Obra + Benefícios)', rule: 'Repactuação anual vinculada à Data-Base da CCT da categoria', impact: 'Repasse Integral' },
      { rubric: 'Montante B (Materiais, EPIs e Equipamentos)', rule: 'Reajuste contratual a cada 12 meses pelo índice IPCA / IGP-M', impact: 'Reposição Inflação' },
      { rubric: 'Grupos A, B, C e D de Encargos Sociais', rule: 'Recálculo automático dos reflexos sobre o novo piso normativo', impact: 'Equilíbrio Folha' },
      { rubric: 'Dissídio Homologado com Efeito Retroativo', rule: 'Apuração das diferenças mensais entre a data-base e a homologação', impact: 'Proteção de Caixa' },
    ],
    bottomBadges: ['Central de CCTs', 'Memória Antes/Depois', 'Alerta Dissídio'],
    hashtags: ['#ConvencaoColetiva', '#CCT', '#RepactuacaoDeContratos', '#EncargosSociais', '#Facilities', '#Terceirizacao'],
    preferredScreen: 'cct_database',
  },
};

/**
 * Classifica qualquer título, slug ou tópico em um dos 8 Pilares Editoriais
 */
export function classifyTopicPillar(text: string): SeoPillarId {
  const lower = (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/prospec|funil|lead|crm|vistoria|visita tecnica|follow-up|decisor|meta comercial|comissionamento|reativar/.test(lower)) {
    return 'prospeccao_funil';
  }
  if (/rev-01|rev-02|revisoes|rastre|telemetria|assinatura digital|assinatura eletronica|planilha aberta|demonstrativo analitico|apresentar uma proposta|proposta comercial|vence concorrentes|pdf estatico|multimidia/.test(lower)) {
    return 'comercial_propostas';
  }
  if (/pic\b|implantacao|turnover|absenteismo|passivo solidario|auditoria mensal|auditoria de folha|vencimento de contrato|renovacao|aditivo|handover|bastao|ficha de epi/.test(lower)) {
    return 'contratos_implantacao';
  }
  if (/12x36|6x1|5x2|sdf\b|portaria|vigilancia|vigia|noturno|52m30|intrajornada|zeladoria|bombeiro|ronda|controle de acesso/.test(lower)) {
    return 'escalas_operacao';
  }
  if (/insalubridade|sumula 448|nbr 14082|m2|m²|produtividade|hospitalar|anvisa|epi\b|epis\b|nr-6|nr-35|jardinagem|areas verdes|pmoc|manutencao predial|quimicos|saneantes|papel higienico/.test(lower)) {
    return 'limpeza_tecnica_sst';
  }
  if (/reforma tributaria|\bibs\b|\bcbs\b|split payment|anexo iii|anexo iv|simples hibrido|simples nacional|lucro presumido|lucro real|retencao de 11|cessao de mao de obra|multiplas empresas emissoras/.test(lower)) {
    return 'tributario_reforma';
  }
  if (/repactuacao|reajuste|data-base|dissidio|ipca|igp-m|igpm|grupos a|grupo b|grupo c|encargos sociais|sindicato|siemaco|seac|licitac|lei 14\.133|retroativo|plr\b/.test(lower)) {
    return 'cct_repactuacao';
  }
  return 'engenharia_fpv';
}

/**
 * Banco curado de 64 pautas altamente diversificadas (8 temas por pilar, intercalados)
 */
export const CURATED_TOPIC_BY_PILLAR: Record<SeoPillarId, string[]> = {
  comercial_propostas: [
    'Você trava quando o cliente pede sua planilha de custos aberta? Como enviar o Demonstrativo Analítico sem expor seu Excel',
    'Controle de propostas comerciais e revisões (REV-01 e REV-02) em Facilities: como rastrear a leitura pelo cliente ao vivo',
    'Como defender seu preço técnico quando o concorrente mergulha o orçamento abaixo do piso da CCT',
    'Assinatura eletrônica e telemetria de leitura em propostas de terceirização: como encurtar o fechamento B2B',
    'Escopo técnico e SLA na proposta de Facilities: o que compradores corporativos avaliam antes de olhar o preço',
    'Como montar proposta comercial de limpeza e portaria para condomínios logísticos e galpões industriais',
    'Proposta integrada de Facilities (Limpeza + Portaria + Recepção + Jardinagem): como consolidar postos e ganhar ticket médio',
    'Por que substituir propostas em PDF estático por links interativos rastreáveis em concorrências B2B',
  ],
  escalas_operacao: [
    'Planilha de custos para portaria presencial 24 horas: cálculo de 4 colaboradores 12x36, intrajornada e adicional noturno',
    'Hora noturna reduzida (52m30s), prorrogação após as 05h e reflexo no DSR: como orçar postos noturnos sem erro',
    'Escala 5x2 (44h), 6x1 ou 12x36: comparativo real de custo mensal por posto na terceirização',
    'Orçamento de controle de acesso, vigia desarmado e recepção corporativa para condomínios e indústrias',
    'Como calcular posto SDF (Sábados, Domingos e Feriados) e cobertura de almocista na planilha de custos',
    'Planilha de custos para zeladoria predial e bombeiro civil em edifícios corporativos e shoppings',
    'Vale-Transporte (desconto de 6%) e Vale-Refeição nas escalas 12x36 vs 5x2: quantos dias orçar por mês?',
    'Feriados trabalhados e folgas compensatórias nas escalas 12x36 e 6x1: como provisionar na FPV',
  ],
  prospeccao_funil: [
    'Como estruturar o funil comercial de conversão na terceirização: de leads e visitas técnicas ao contrato assinado',
    'Roteiro de vistoria e visita técnica em Facilities: checklist prático para não esquecer postos, EPIs ou máquinas',
    'Prospecção ativa B2B para empresas de limpeza e portaria: como abordar síndicos profissionais, indústrias e clínicas',
    'Como organizar o follow-up comercial de propostas de terceirização sem deixar orçamentos esfriarem no WhatsApp',
    'Indicadores comerciais em Facilities: qual a conversão ideal entre visita técnica, proposta emitida e venda fechada?',
    'Como mapear decisores de Facilities e Suprimentos em redes varejistas, escolas, hospitais e centros empresariais',
    'Metas comerciais e comissionamento para vendedores de contratos recorrentes de prestação de serviços',
    'Como destravar propostas em análise no setor de compras B2B usando inteligência de abertura em tempo real',
  ],
  engenharia_fpv: [
    'Como calcular o custo de ferista, folguista e reserva técnica em contratos de terceirização de mão de obra',
    'Cálculo de depreciação e manutenção de máquinas de limpeza (lavadoras de piso e enceradeiras) na FPV',
    'Markup multiplicador vs. Gross-up por dentro: o erro silencioso que corrói a margem líquida na prestação de serviços',
    'Como precificar serviços Spot de limpeza pós-obra, vidros em altura e tratamento de pisos com margem acima de 25%',
    'Como dimensionar Taxa de Administração (escritório central e supervisão) sem ficar fora de preço na concorrência',
    'Planilha de orçamento para apoio administrativo, mensageria e copeiragem corporativa: salários, enxoval e BDI',
    'Cotação de insumos químicos, descartáveis e equipamentos em tempo real: como proteger o Montante B da inflação',
    'DRE projetada por contrato de terceirização: como validar o lucro líquido em reais antes de enviar a proposta',
  ],
  limpeza_tecnica_sst: [
    'Adicional de insalubridade 20% e 40% na limpeza de banheiros coletivos (Súmula 448 TST): impacto real na FPV',
    'Tabela de produtividade de limpeza por m² (ABNT NBR 14082): escritórios, banheiros, áreas externas e galpões',
    'Guia de EPIs obrigatórios e cálculo de vida útil mensal na limpeza hospitalar, industrial e em altura (NR-6 e NR-35)',
    'Como dimensionar diluição de químicos saneantes, papel toalha, papel higiênico e sabonete em contratos de limpeza',
    'Planilha de custos para jardinagem, poda e conservação de áreas verdes: roçadeiras, combustível e equipe',
    'Proposta e precificação de manutenção predial preventiva e corretiva (PMOC, elétrica e hidráulica)',
    'Limpeza técnica hospitalar e ambulatorial: protocolos ANVISA, enxoval por cores e adicionais na planilha de custos',
    'Mecanização da limpeza em galpões e condomínios: quando vale a pena incluir lavadora automática no contrato?',
  ],
  contratos_implantacao: [
    'Checklist de implantação de contrato de Facilities (PIC): do fechamento comercial aos primeiros 30 dias de operação',
    'Como reduzir o turnover e o absenteísmo nos primeiros 90 dias em contratos de limpeza e portaria terceirizada',
    'Auditoria mensal de encargos trabalhistas (FGTS, INSS e certidões): como blindar o cliente de responsabilidade solidária',
    'Gestão de vigência e alertas de renovação contratual em Facilities: como evitar cancelamentos por falta de acompanhamento',
    'Controle de entrega de uniformes, EPIs e fichas assinadas por colaborador na operação de serviços terceirizados',
    'Passagem de bastão Comercial → Operações: como garantir que o contrato implantado respeite o orçamento da FPV',
    'Aditivos contratuais de acréscimo e supressão de postos: como recalcular custos mantendo a margem operacional',
    'Reunião executiva de SLA em Facilities: como comprovar entrega de valor e renovar contratos sem guerra de preços',
  ],
  tributario_reforma: [
    'Reforma Tributária (IBS e CBS) em contratos de limpeza e portaria: simulação prática do novo Gross-up em 2027',
    'Impacto do Split Payment (IBS e CBS) no fluxo de caixa e capital de giro das empresas de terceirização',
    'Simples Nacional Anexo III vs Anexo IV na terceirização de limpeza, portaria, jardinagem e manutenção: qual escolher?',
    'Lucro Presumido vs Lucro Real na terceirização de mão de obra: como os créditos de insumos e IBS/CBS mudam o preço',
    'Diferença entre cessão de mão de obra e empreitada global: regras da retenção de 11% de INSS na Nota Fiscal',
    'Modelo de cláusula de reequilíbrio econômico-financeiro para transição tributária (CBS e IBS) em contratos B2B',
    'Créditos tributários sobre EPIs, uniformes, químicos e equipamentos (Montante B): como ganhar competitividade B2B',
    'Grupos de Facilities com múltiplas empresas emissoras: como simular qual CNPJ entrega a melhor margem em cada proposta',
  ],
  cct_repactuacao: [
    'Repactuação pela data-base da CCT vs. reajuste de materiais pelo IPCA: como montar a memória comparativa anual',
    'Como explicar tecnicamente os Grupos A, B, C e D de encargos sociais quando o comprador questiona sua planilha',
    'Dissídio coletivo homologado com atraso: como apurar e cobrar diferenças retroativas nos contratos de Facilities',
    'Benefícios sindicais obrigatórios na CCT (cesta básica, seguro de vida, auxílio saúde e familiar): alocação no Montante C',
    'Contratos multi-regionais com múltiplas CCTs (SIEMACO, SEAC, SINDESP): como precificar cada praça sem erro de piso',
    'Provisão de rescisão no Grupo C (aviso prévio indenizado e multa de 40% do FGTS): como calibrar na planilha de custos',
    'Prêmio assiduidade, anuênio e PLR previstos em Convenção Coletiva: incidências trabalhistas e impacto no orçamento',
    'Exequibilidade de planilha de custos em licitações (Lei 14.133) e concorrências privadas de terceirização',
  ],
};

/**
 * Lista intercalada (Round-Robin entre os 8 pilares) para nunca concentrar pautas do mesmo assunto
 */
export const INTERLEAVED_CURATED_TOPICS: string[] = (() => {
  const result: string[] = [];
  const maxLen = Math.max(...PILLAR_ROTATION_ORDER.map((p) => CURATED_TOPIC_BY_PILLAR[p].length));
  for (let i = 0; i < maxLen; i++) {
    for (const pillar of PILLAR_ROTATION_ORDER) {
      const item = CURATED_TOPIC_BY_PILLAR[pillar][i];
      if (item) result.push(item);
    }
  }
  return result;
})();

const GENERIC_TOPIC_STOPWORDS = new Set([
  'como', 'guia', 'pratico', 'completo', 'memoria', 'calculo', 'calcular', 'montar', 'fazer',
  'estruturar', 'empresas', 'empresa', 'servicos', 'servico', 'terceirizacao', 'terceirizados',
  'terceirizada', 'facilities', 'contrato', 'contratos', 'prestacao', 'modelo', 'passo',
  'sistema', 'software', 'planilha', 'custos', 'custo', 'orcamento', 'orcamentos', 'formacao',
  'preco', 'precos', 'venda', 'fpv', 'para', 'pela', 'pelo', 'pelos', 'pelas', 'seus', 'suas',
  'qual', 'quais', 'onde', 'quando', 'porque', 'sobre', 'entre', 'sem', 'com', 'dos', 'das',
  'nos', 'nas', 'uma', 'uns', 'umas', 'ano', 'anos', 'mes', 'meses', '2024', '2025', '2026',
  '2027', '2028', '2029', '2030', 'obra', 'mao', 'real', 'pratica', 'regra', 'regras',
  'gratis', 'gratuita', 'gratuito', 'baixar', 'download', 'pronta', 'pronto', 'exemplo',
]);

export function extractDistinctiveStems(text: string): string[] {
  const normalized = (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const stems = new Set<string>();

  for (const tok of tokens) {
    if (tok.length < 3) continue;
    if (GENERIC_TOPIC_STOPWORDS.has(tok)) continue;
    const stem = tok.length > 6 ? tok.slice(0, 6) : tok.replace(/s$/, '');
    if (stem.length >= 3 && !GENERIC_TOPIC_STOPWORDS.has(stem)) {
      stems.add(stem);
    }
  }
  return Array.from(stems);
}

/**
 * Detecta se um tema candidato é semanticamente repetido em relação a um artigo já existente
 * (Ex: barra "reajuste de contrato ipca" e "reajuste de contrato igpm" quando "reajuste de contrato" já foi publicado)
 */
export function areTopicsSemanticallySimilar(candidate: string, existingTitleOrSlug: string, isRecent = false): boolean {
  const stemsA = extractDistinctiveStems(candidate);
  // Tópico composto apenas por termos genéricos (ex: "planilha de custos de terceirização grátis") já é coberto pelos pilares
  if (stemsA.length === 0) return true;

  const stemsB = extractDistinctiveStems(existingTitleOrSlug);
  if (stemsB.length === 0) return false;

  const setB = new Set(stemsB);
  let overlap = 0;
  for (const s of stemsA) {
    if (setB.has(s)) overlap++;
  }

  if (overlap === 0) return false;

  const minLen = Math.min(stemsA.length, stemsB.length);
  const unionLen = new Set([...stemsA, ...stemsB]).size;
  const containment = overlap / minLen;
  const jaccard = overlap / unionLen;

  // Se um dos tópicos só tem 1 radical distintivo (ex: "reajus") e bateu, é variação rasa do mesmo tema!
  if (minLen === 1 && overlap === 1) return true;

  // Se tem 2 radicais distintivos e ambos coincidem (ou 1 coincide contra artigo recente)
  if (minLen === 2 && (overlap === 2 || (isRecent && overlap >= 1 && jaccard >= 0.34))) return true;

  // Para tópicos mais longos, bloqueia alta sobreposição
  if (containment >= 0.66 || jaccard >= 0.44) return true;
  if (isRecent && (containment >= 0.5 || jaccard >= 0.32)) return true;

  return false;
}

export function hashStringDeterministic(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export interface MinimalArticleForCopy {
  slug: string;
  title: string;
  excerpt?: string;
  metaDescription?: string;
  category?: string;
  sections?: Array<{
    heading?: string;
    bullets?: string[];
    highlightBox?: { title: string; text: string };
  }>;
}

/**
 * Gera legendas variadas (6 estruturas de copywriting executivo + hashtags dinâmicas por pilar)
 * para LinkedIn, Instagram e Facebook — nunca repetindo o mesmo texto padrão todo dia.
 */
export function buildSocialPostCopy(article: MinimalArticleForCopy, style?: SeoArtStyle): string {
  const pillar = classifyTopicPillar(`${article.slug} ${article.title} ${article.category || ''}`);
  const deck = PILLAR_CREATIVE_DECKS[pillar];

  const cleanTitle = (article.title || '')
    .replace(/\(Guia 2026\)/gi, '(Guia 2027)')
    .replace(/\(2026\)/gi, '(2027)')
    .replace(/:\s*Guia Prático e Memória de Cálculo\s*\(\d{4}\)/gi, '')
    .replace(/no SmartBid Hub/gi, 'na prática')
    .trim();

  const rawExcerpt = (article.excerpt || article.metaDescription || deck.cascadeSubtitle)
    .replace(/no SmartBid Hub/gi, 'com engenharia integrada')
    .replace(/para o SmartBid Hub/gi, 'para uma plataforma especializada')
    .replace(/SmartBid Hub/gi, 'plataforma especializada')
    .trim();

  const rawBullets =
    article.sections?.find((s) => Array.isArray(s.bullets) && s.bullets.length >= 2)?.bullets?.slice(0, 3) ||
    deck.checklistItems.slice(0, 3).map((c) => `${c.title}: ${c.detail}`);

  const bullets = rawBullets.map((b) =>
    b
      .replace(/SmartBid Hub\s*\([^)]*\):\s*/gi, '')
      .replace(/no SmartBid Hub/gi, 'com automação')
      .replace(/SmartBid Hub/gi, 'sistema especializado')
      .trim()
  );

  const highlightInsight = (article.sections?.[0]?.highlightBox?.text || deck.lightBannerInsight)
    .replace(/no SmartBid Hub,?\s*/gi, 'Na prática, ')
    .replace(/O SmartBid Hub/gi, 'Um motor integrado')
    .replace(/SmartBid Hub/gi, 'automação especializada')
    .trim();

  const styleQuery = style ? `&s=${encodeURIComponent(style)}` : '';
  const lpLink = `https://www.smartbidhub.com.br/lp?post=${encodeURIComponent(article.slug)}${styleQuery}`;
  const articleLink = `https://www.smartbidhub.com.br/conteudos/${encodeURIComponent(article.slug)}`;
  const tagsLine = deck.hashtags.join(' ');

  const variantIdx = hashStringDeterministic(article.slug || cleanTitle) % 6;

  if (variantIdx === 0) {
    // Ângulo 1: Provocação Direta de Mercado + Checklist
    return `⚡ ${cleanTitle}

${deck.cascadeHook}

${rawExcerpt}

Na hora de estruturar a operação e defender sua margem B2B, valide estes 3 pilares:
${bullets.map((b) => `▸ ${b}`).join('\n')}

📖 Guia técnico completo: ${articleLink}
🚀 Teste o SmartBid Hub grátis por 30 dias (FPV por CCT + CRM + Propostas Rastreadas): ${lpLink}

${tagsLine}`;
  }

  if (variantIdx === 1) {
    // Ângulo 2: Visão de Diretoria / Bastidores de Concorrência
    return `🎯 Bastidores de quem fecha contratos saudáveis em Facilities:

${cleanTitle}

${highlightInsight}

O que separa as prestadoras que crescem com lucro daquelas que compram faturamento sem margem:
${bullets.map((b) => `✅ ${b}`).join('\n')}

Quer ver como automatizar esse fluxo do comercial ao contrato em minutos?
👉 Libere 30 dias sem custo: ${lpLink}

${tagsLine}`;
  }

  if (variantIdx === 2) {
    // Ângulo 3: Contraste Processo Manual vs. Gestão Profissional
    return `📉 No improviso: ${deck.versusManualPains[0].toLowerCase()}.
📈 Com governança técnica: ${deck.versusSmartWins[0].toLowerCase()}.

Tema técnico de hoje: ${cleanTitle}

${rawExcerpt}

Pontos de atenção imediata:
${bullets.map((b, i) => `${i + 1}. ${b}`).join('\n')}

🔗 Leia a análise completa em: ${articleLink}
💡 Experimente o SmartBid Hub por 30 dias grátis: ${lpLink}

${tagsLine}`;
  }

  if (variantIdx === 3) {
    // Ângulo 4: Regra de Ouro / Auditoria Operacional e Comercial
    return `🔍 Ponto de auditoria para diretores e orçamentistas de Terceirização:

"${cleanTitle}"

${rawExcerpt}

Três verificações indispensáveis antes de bater o martelo:
${bullets.map((b) => `• ${b}`).join('\n')}

💡 ${deck.lightBannerInsight}

Substitua planilhas soltas pelo ecossistema completo de Facilities (30 dias grátis):
👉 ${lpLink}

${tagsLine}`;
  }

  if (variantIdx === 4) {
    // Ângulo 5: Dado de Impacto + Aplicação Prática
    return `📊 [${deck.categoryLabel.toUpperCase()}] ${cleanTitle}

Dado de referência no setor: ${deck.bigKpiValue} (${deck.bigKpiLabel.toLowerCase()}) — ${deck.bigKpiContext.charAt(0).toLowerCase() + deck.bigKpiContext.slice(1)}

Resumo executivo para aplicar na sua prestadora:
${bullets.map((b) => `✔️ ${b}`).join('\n')}

📘 Artigo completo com tabela técnica: ${articleLink}
🚀 Comece seu teste gratuito de 30 dias no SmartBid Hub: ${lpLink}

${tagsLine}`;
  }

  // Ângulo 6: Consultivo Executivo Direto
  return `🏢 ${cleanTitle}

Em contratos B2B de Limpeza, Portaria, Manutenção e Facilities, competitividade real não vem de cortar margem — vem de dominar cada rubrica técnica e apresentar valor com velocidade executiva.

${rawExcerpt}

O que não pode passar batido:
${bullets.map((b) => `👉 ${b}`).join('\n')}

Conheça o motor de Engenharia de Custos, CRM e Propostas Interativas do SmartBid Hub (30 dias grátis):
🔗 ${lpLink}

${tagsLine}`;
}
