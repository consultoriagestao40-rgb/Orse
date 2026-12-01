export type RegimeTributario =
  | 'SIMPLES_NORMAL'
  | 'SIMPLES_HIBRIDO'
  | 'LUCRO_PRESUMIDO'
  | 'LUCRO_REAL';

export type ModoTributario = 'ATUAL' | 'TRANSICAO_CBS' | 'IVA_DUAL';

export type AnexoSimples = 'ANEXO_III' | 'ANEXO_IV';

export interface TributoItem {
  id: string;
  nome: string;
  percent: number;
  tipoCalculo?: 'POR_DENTRO' | 'POR_FORA' | 'LUCRO_34';
  autoLucroRole?: 'IRPJ_25' | 'CSLL_9';
}

export const ANEXOS_SIMPLES: {
  id: AnexoSimples;
  label: string;
  shortLabel: string;
  dasInicial: number;
  descricao: string;
}[] = [
  {
    id: 'ANEXO_III',
    label: 'Anexo III — Portaria, Recepção, Zeladoria e Manutenção',
    shortLabel: 'Anexo III (Grupo A: 8%)',
    dasInicial: 6.0,
    descricao: 'INSS Patronal (20%), RAT e Sistema S já inclusos na guia do DAS. Na folha resta apenas 8% de FGTS.',
  },
  {
    id: 'ANEXO_IV',
    label: 'Anexo IV — Limpeza, Conservação e Vigilância (LC 123/2006)',
    shortLabel: 'Anexo IV (Grupo A: 31%)',
    dasInicial: 4.5,
    descricao: 'DAS inicial reduzido (4,50%), recolhendo por fora 20% INSS Patronal + 3% RAT×FAP + 8% FGTS (isento de 5,80% Sistema S).',
  },
];

export const REGIMES_TRIBUTARIOS: {
  id: RegimeTributario;
  label: string;
  shortLabel: string;
  descricao: string;
  badgeClass: string;
}[] = [
  {
    id: 'SIMPLES_NORMAL',
    label: 'Simples Nacional (Guia DAS — Anexo III ou IV)',
    shortLabel: 'Simples Nacional',
    descricao: 'Faturamento integral no DAS (escolha abaixo se Anexo III ou Anexo IV para parametrizar encargos).',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'SIMPLES_HIBRIDO',
    label: 'Simples Híbrido (DAS Reduzido + CBS/IBS por Fora)',
    shortLabel: 'Simples Híbrido',
    descricao: 'Recolhe CBS/IBS por fora do DAS para transferir 100% de crédito ao cliente B2B (escolha Anexo III ou IV).',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    id: 'LUCRO_PRESUMIDO',
    label: 'Lucro Presumido (Base Presunção 2027 · Grupo A 36,80%)',
    shortLabel: 'Lucro Presumido',
    descricao: 'Enquadramento 2027 (IRPJ 4,80% + CSLL 2,88% + ISS + CBS por fora s/ base sem ISS) e Grupo A completo (36,80%).',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'LUCRO_REAL',
    label: 'Lucro Real (IR/CSLL 34% s/ Lucro · Grupo A 36,80%)',
    shortLabel: 'Lucro Real',
    descricao: 'IRPJ (25%) e CSLL (9%) calculados à base de 34% sobre o lucro da operação e convertidos no Extrato + CBS por fora.',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
];

export const MODOS_TRIBUTARIOS: {
  id: ModoTributario;
  label: string;
  shortLabel: string;
  descricao: string;
}[] = [
  {
    id: 'ATUAL',
    label: 'Sistema Vigente 2026 (PIS / COFINS / ISS Por Dentro)',
    shortLabel: '2026 (PIS / COFINS / ISS)',
    descricao: 'Estrutura tributária 2026 com PIS, COFINS e ISS calculados por dentro.',
  },
  {
    id: 'TRANSICAO_CBS',
    label: 'Transição 2027–2032 (ISS Por Dentro + CBS Por Fora s/ Base sem ISS)',
    shortLabel: '2027+ (CBS Por Fora + ISS)',
    descricao: 'Extingue PIS/COFINS. Retira o ISS da base (LC 214/2025, art. 12, § 2º, V) e aplica CBS por fora sobre a prestação.',
  },
  {
    id: 'IVA_DUAL',
    label: 'IVA Dual Pleno 2033+ (CBS + IBS Por Fora)',
    shortLabel: 'IVA Dual (CBS + IBS)',
    descricao: 'Substitui PIS, COFINS e ISS pelo IVA Dual (CBS Federal + IBS Est./Mun.) calculados 100% por fora.',
  },
];

export function isTributoIvaPorFora(t: any): boolean {
  if (!t) return false;
  if (t.tipoCalculo === 'POR_FORA') return true;
  if (t.tipoCalculo === 'POR_DENTRO' || t.tipoCalculo === 'LUCRO_34') return false;
  const nome = String(t.nome || '');
  if (/compens[aá]vel/i.test(nome)) return false;
  return /\b(CBS|IBS|IVA)\b/i.test(nome);
}

export function isTributoIss(t: any): boolean {
  if (!t) return false;
  const nome = String(t.nome || '');
  return /\bISS(QN)?\b/i.test(nome);
}

export function detectAutoLucroRole(t: any, regime?: string): 'IRPJ_25' | 'CSLL_9' | null {
  if (!t) return null;
  if (t.autoLucroRole === 'IRPJ_25' || t.autoLucroRole === 'CSLL_9') return t.autoLucroRole;
  if (regime !== 'LUCRO_REAL') return null;
  if (t.tipoCalculo === 'POR_DENTRO') return null; // manual override
  if (t.tipoCalculo === 'LUCRO_34') {
    const n = String(t.nome || '').toUpperCase();
    if (n.includes('CSLL')) return 'CSLL_9';
    if (/\bIR(PJ)?\b/.test(n)) return 'IRPJ_25';
  }
  return null;
}

/**
 * Converte a regra dos 34% sobre o lucro da operação (25% IRPJ + 9% CSLL sobre o LAIR)
 * em alíquotas percentuais sobre o Preço Base da Prestação dos Serviços (mesma base do ISS
 * e demais tributos Por Dentro), garantindo 100% de identidade entre a tela de Tributos e o Extrato.
 */
export function computeLucroRealVisualIrCsll(params: {
  margemLucroPct: number;
  comissaoPct: number;
  tributos: any[];
}): { irpjVisualPct: number; csllVisualPct: number } {
  const m = Math.max(0, Number(params.margemLucroPct) || 0) / 100;
  const c = Math.max(0, Number(params.comissaoPct) || 0) / 100;
  if (m <= 0) return { irpjVisualPct: 0, csllVisualPct: 0 };

  let pctDentroSemAuto = 0;

  for (const t of params.tributos || []) {
    const role = detectAutoLucroRole(t, 'LUCRO_REAL');
    if (role) continue;
    const p = Math.max(0, Number(t.percent) || 0);
    if (!isTributoIvaPorFora(t)) {
      pctDentroSemAuto += p;
    }
  }

  const vIrpj = m * (0.25 / 0.66);
  const vCsll = m * (0.09 / 0.66);
  const bPreTrib = 1 + m / 0.66;
  const divDentro = Math.max(0.05, 1 - pctDentroSemAuto / 100 - c);
  const pBaseSemIva = bPreTrib / divDentro;

  if (pBaseSemIva <= 0) return { irpjVisualPct: 0, csllVisualPct: 0 };

  return {
    irpjVisualPct: Number(((vIrpj / pBaseSemIva) * 100).toFixed(2)),
    csllVisualPct: Number(((vCsll / pBaseSemIva) * 100).toFixed(2)),
  };
}

/**
 * Calcula a carga tributária efetiva total equivalente sobre a Receita Bruta c/ IVA (para a DRE),
 * combinando tributos Por Dentro (sobre o Preço Base do Serviço) e CBS/IBS Por Fora (sobre Base sem ISS).
 */
export function computeEffectiveDreTaxPct(params: {
  tributos: any[];
  regime: RegimeTributario | string;
  margemLucroPct: number;
  comissaoPct: number;
}): number {
  const synced =
    params.regime === 'LUCRO_REAL'
      ? applyAutoLucroRealToTributos(
          params.tributos || [],
          'LUCRO_REAL',
          Number(params.margemLucroPct) || 0,
          Number(params.comissaoPct) || 0
        )
      : params.tributos || [];

  let pctDentro = 0;
  let pctIss = 0;
  let pctIva = 0;

  for (const t of synced) {
    const p = Math.max(0, Number(t.percent) || 0);
    if (isTributoIvaPorFora(t)) {
      pctIva += p;
    } else {
      pctDentro += p;
      if (isTributoIss(t)) pctIss += p;
    }
  }

  const ratioIvaSobreBase = Math.max(0, 1 - pctIss / 100) * (pctIva / 100);
  const fatorTotalSobreBase = 1 + ratioIvaSobreBase;
  if (fatorTotalSobreBase <= 0) return Number(pctDentro.toFixed(2));

  return Number((((pctDentro / 100 + ratioIvaSobreBase) / fatorTotalSobreBase) * 100).toFixed(2));
}

export function applyAutoLucroRealToTributos(
  tributos: TributoItem[],
  regime: RegimeTributario,
  margemLucroPct: number,
  comissaoPct: number
): TributoItem[] {
  if (regime !== 'LUCRO_REAL' || !Array.isArray(tributos)) return tributos;
  const hasAuto = tributos.some((t) => detectAutoLucroRole(t, 'LUCRO_REAL') !== null);
  if (!hasAuto) return tributos;

  const { irpjVisualPct, csllVisualPct } = computeLucroRealVisualIrCsll({
    margemLucroPct,
    comissaoPct,
    tributos,
  });

  return tributos.map((t) => {
    const role = detectAutoLucroRole(t, 'LUCRO_REAL');
    if (role === 'IRPJ_25') {
      return { ...t, percent: irpjVisualPct, tipoCalculo: 'LUCRO_34', autoLucroRole: 'IRPJ_25' };
    }
    if (role === 'CSLL_9') {
      return { ...t, percent: csllVisualPct, tipoCalculo: 'LUCRO_34', autoLucroRole: 'CSLL_9' };
    }
    return t;
  });
}

export function getDefaultTributos(
  regime: RegimeTributario = 'LUCRO_REAL',
  modo: ModoTributario = 'ATUAL',
  anexoSimples: AnexoSimples = 'ANEXO_IV',
  margemLucroPct = 10,
  comissaoPct = 0
): TributoItem[] {
  const isAnexoIII = anexoSimples === 'ANEXO_III';
  const normalizedRegime = String(regime || '').toUpperCase() === 'SIMPLES_NACIONAL' || String(regime || '').toUpperCase() === 'SIMPLES'
    ? 'SIMPLES_NORMAL'
    : regime;

  if (normalizedRegime === 'SIMPLES_NORMAL') {
    const dasBase = isAnexoIII ? 6.0 : 4.5;
    const labelAnexo = isAnexoIII ? 'Anexo III' : 'Anexo IV';
    if (modo === 'TRANSICAO_CBS') {
      return [
        { id: '1', nome: `DAS - Simples Nacional (${labelAnexo})`, percent: dasBase, tipoCalculo: 'POR_DENTRO' },
        { id: '2', nome: 'CBS Transição (Compensável no DAS)', percent: 0.9, tipoCalculo: 'POR_DENTRO' },
        { id: '3', nome: 'IBS Transição (Compensável no DAS)', percent: 0.1, tipoCalculo: 'POR_DENTRO' },
      ];
    }
    return [{ id: '1', nome: `DAS - Simples Nacional (${labelAnexo})`, percent: dasBase, tipoCalculo: 'POR_DENTRO' }];
  }

  if (regime === 'SIMPLES_HIBRIDO') {
    const labelAnexo = isAnexoIII ? 'Anexo III' : 'Anexo IV';
    if (modo === 'TRANSICAO_CBS') {
      return [
        { id: '1', nome: `DAS Reduzido ${labelAnexo} (IRPJ / CSLL / ISS)`, percent: isAnexoIII ? 4.2 : 3.5, tipoCalculo: 'POR_DENTRO' },
        { id: '2', nome: 'CBS (Híbrido · Por Fora do DAS)', percent: 8.8, tipoCalculo: 'POR_FORA' },
      ];
    }
    if (modo === 'IVA_DUAL') {
      return [
        { id: '1', nome: `DAS Residual ${labelAnexo} (IRPJ / CSLL)`, percent: isAnexoIII ? 2.0 : 1.5, tipoCalculo: 'POR_DENTRO' },
        { id: '2', nome: 'CBS (Híbrido · Por Fora do DAS)', percent: 8.8, tipoCalculo: 'POR_FORA' },
        { id: '3', nome: 'IBS (Híbrido · Por Fora do DAS)', percent: 5.0, tipoCalculo: 'POR_FORA' },
      ];
    }
    return [{ id: '1', nome: `DAS - Simples Nacional (${labelAnexo})`, percent: isAnexoIII ? 6.0 : 4.5, tipoCalculo: 'POR_DENTRO' }];
  }

  if (regime === 'LUCRO_PRESUMIDO') {
    // Enquadramento 2027: Presunção legal 32% (IRPJ 4,80% + CSLL 2,88%) + ISS por dentro + CBS/IBS por fora sem ISS na base
    if (modo === 'TRANSICAO_CBS') {
      return [
        { id: '1', nome: 'ISS', percent: 5.0, tipoCalculo: 'POR_DENTRO' },
        { id: '2', nome: 'IRPJ (Presunção 32%)', percent: 4.8, tipoCalculo: 'POR_DENTRO' },
        { id: '3', nome: 'CSLL (Presunção 32%)', percent: 2.88, tipoCalculo: 'POR_DENTRO' },
        { id: '4', nome: 'CBS (Por Fora · Base s/ ISS)', percent: 8.8, tipoCalculo: 'POR_FORA' },
      ];
    }
    if (modo === 'IVA_DUAL') {
      return [
        { id: '1', nome: 'IRPJ (Presunção 32%)', percent: 4.8, tipoCalculo: 'POR_DENTRO' },
        { id: '2', nome: 'CSLL (Presunção 32%)', percent: 2.88, tipoCalculo: 'POR_DENTRO' },
        { id: '3', nome: 'CBS (Contribuição s/ Bens e Serviços · Por Fora)', percent: 8.8, tipoCalculo: 'POR_FORA' },
        { id: '4', nome: 'IBS (Imposto s/ Bens e Serviços · Por Fora)', percent: 5.0, tipoCalculo: 'POR_FORA' },
      ];
    }
    return [
      { id: '1', nome: 'ISS', percent: 5.0, tipoCalculo: 'POR_DENTRO' },
      { id: '2', nome: 'PIS (Cumulativo)', percent: 0.65, tipoCalculo: 'POR_DENTRO' },
      { id: '3', nome: 'COFINS (Cumulativo)', percent: 3.0, tipoCalculo: 'POR_DENTRO' },
      { id: '4', nome: 'IRPJ (Presunção 32%)', percent: 4.8, tipoCalculo: 'POR_DENTRO' },
      { id: '5', nome: 'CSLL (Presunção 32%)', percent: 2.88, tipoCalculo: 'POR_DENTRO' },
    ];
  }

  // LUCRO_REAL: IRPJ (25%) + CSLL (9%) = 34% sobre o lucro da operação convertidos automaticamente em % visual p/ o Extrato
  let baseReal: TributoItem[];
  if (modo === 'TRANSICAO_CBS') {
    baseReal = [
      { id: '1', nome: 'ISS', percent: 5.0, tipoCalculo: 'POR_DENTRO' },
      { id: '2', nome: 'IRPJ (25% s/ Lucro Operacional)', percent: 2.5, tipoCalculo: 'LUCRO_34', autoLucroRole: 'IRPJ_25' },
      { id: '3', nome: 'CSLL (9% s/ Lucro Operacional)', percent: 0.9, tipoCalculo: 'LUCRO_34', autoLucroRole: 'CSLL_9' },
      { id: '4', nome: 'CBS (Por Fora · Base s/ ISS)', percent: 8.8, tipoCalculo: 'POR_FORA' },
    ];
  } else if (modo === 'IVA_DUAL') {
    baseReal = [
      { id: '1', nome: 'IRPJ (25% s/ Lucro Operacional)', percent: 2.5, tipoCalculo: 'LUCRO_34', autoLucroRole: 'IRPJ_25' },
      { id: '2', nome: 'CSLL (9% s/ Lucro Operacional)', percent: 0.9, tipoCalculo: 'LUCRO_34', autoLucroRole: 'CSLL_9' },
      { id: '3', nome: 'CBS (Contribuição s/ Bens e Serviços · Por Fora)', percent: 8.8, tipoCalculo: 'POR_FORA' },
      { id: '4', nome: 'IBS (Imposto s/ Bens e Serviços · Por Fora)', percent: 5.0, tipoCalculo: 'POR_FORA' },
    ];
  } else {
    baseReal = [
      { id: '1', nome: 'ISS', percent: 5.0, tipoCalculo: 'POR_DENTRO' },
      { id: '2', nome: 'PIS (Não-Cumulativo)', percent: 1.65, tipoCalculo: 'POR_DENTRO' },
      { id: '3', nome: 'COFINS (Não-Cumulativo)', percent: 7.6, tipoCalculo: 'POR_DENTRO' },
      { id: '4', nome: 'IRPJ (25% s/ Lucro Operacional)', percent: 2.5, tipoCalculo: 'LUCRO_34', autoLucroRole: 'IRPJ_25' },
      { id: '5', nome: 'CSLL (9% s/ Lucro Operacional)', percent: 0.9, tipoCalculo: 'LUCRO_34', autoLucroRole: 'CSLL_9' },
    ];
  }

  return applyAutoLucroRealToTributos(baseReal, 'LUCRO_REAL', margemLucroPct, comissaoPct);
}

export function sumGroupValues(grp: any): number {
  if (!grp || typeof grp !== 'object') return 0;
  return Object.values(grp).reduce((acc: number, v: any) => acc + (Number(v) || 0), 0);
}

export function computeGrupoFCumulativo(grupoA: any, grupoB: any, grupoC: any): number {
  const sumA = sumGroupValues(grupoA);
  const sumBC = sumGroupValues(grupoB) + sumGroupValues(grupoC);
  return Number(((sumA * sumBC) / 100).toFixed(2));
}

export function getAdjustedGrupoAForRegime(
  currentGrupoA: any,
  regime: RegimeTributario,
  anexoSimples: AnexoSimples = 'ANEXO_IV'
) {
  const base = currentGrupoA || {};
  const isSimples = regime === 'SIMPLES_NORMAL' || regime === 'SIMPLES_HIBRIDO' || String(regime || '').toUpperCase().startsWith('SIMPLES');

  if (isSimples) {
    if (anexoSimples === 'ANEXO_III') {
      // Anexo III: CPP (INSS 20%, Sistema S e RAT) já está incluída no DAS; resta apenas FGTS (8%) na folha
      return {
        ...base,
        previdenciaSocial: 0.0,
        fgts: 8.0,
        sesc: 0.0,
        senac: 0.0,
        sebrae: 0.0,
        incra: 0.0,
        salarioEducacao: 0.0,
        seguroAcidenteFap: 0.0,
      };
    }
    // Anexo IV (Limpeza, Conservação e Vigilância): 20% INSS + 8% FGTS + 3% RAT×FAP, isento de Sistema S (5,80%)
    return {
      ...base,
      previdenciaSocial: 20.0,
      fgts: 8.0,
      sesc: 0.0,
      senac: 0.0,
      sebrae: 0.0,
      incra: 0.0,
      salarioEducacao: 0.0,
      seguroAcidenteFap: Number(base.seguroAcidenteFap) > 0 ? Number(base.seguroAcidenteFap) : 3.0,
    };
  }

  // Lucro Presumido e Lucro Real: Grupo A completo oficial = 36,80% (editável)
  return {
    ...base,
    previdenciaSocial: 20.0,
    fgts: 8.0,
    sesc: 1.5,
    senac: 1.0,
    sebrae: 0.6,
    incra: 0.2,
    salarioEducacao: 2.5,
    seguroAcidenteFap: Number(base.seguroAcidenteFap) > 0 ? Number(base.seguroAcidenteFap) : 3.0,
  };
}

export function getDefaultEncargosForRegime(
  regime: RegimeTributario = 'LUCRO_REAL',
  anexoSimples: AnexoSimples = 'ANEXO_IV',
  currentEncargos?: any
) {
  const grupoB = currentEncargos?.grupoB || {
    ferias: 9.35,
    auxilioEnfermidade: 1.03,
    faltasLegais: 1.89,
    licencaPaternidade: 0.0,
    auxilioAcidente: 0.22,
    avisoPrevioTrabalhado: 0.15,
  };
  const grupoC = currentEncargos?.grupoC || {
    abonoFerias: 3.12,
    decimoTerceiro: 9.39,
  };
  const grupoD = currentEncargos?.grupoD || {
    indenizacaoSemJustaCausa: 0.99,
    contribuicaoSocial: 0.0,
    avisoPrevioIndenizado: 2.71,
    reflexoAvisoPrevio: 0.79,
    indenizacaoAdicional: 0.0,
  };
  const grupoE = currentEncargos?.grupoE || {
    licencaMaternidade: 0.99,
    auxilioAcidenteMais15: 0.0,
    incidenciaFgtsAviso: 1.19,
    abonoPecuniario: 0.0,
  };

  const grupoA = getAdjustedGrupoAForRegime(currentEncargos?.grupoA, regime, anexoSimples);
  const incidenciaCumulativa = computeGrupoFCumulativo(grupoA, grupoB, grupoC);

  return {
    ...(currentEncargos || {}),
    grupoA,
    grupoB,
    grupoC,
    grupoD,
    grupoE,
    grupoF: {
      incidenciaCumulativa,
    },
    outrosEncargos: Array.isArray(currentEncargos?.outrosEncargos) ? currentEncargos.outrosEncargos : [],
  };
}

export function buildDreEncargosFromCLT(encargos: any) {
  const gA = encargos?.grupoA || {};
  const gB = encargos?.grupoB || {};
  const gC = encargos?.grupoC || {};
  const gD = encargos?.grupoD || {};
  const gE = encargos?.grupoE || {};
  const gF = encargos?.grupoF || {};

  const fgts = Number(gA.fgts ?? 8.0);
  const inssEParafiscais = Number(
    (
      (Number(gA.previdenciaSocial) || 0) +
      (Number(gA.sesc) || 0) +
      (Number(gA.senac) || 0) +
      (Number(gA.sebrae) || 0) +
      (Number(gA.incra) || 0) +
      (Number(gA.salarioEducacao) || 0) +
      (Number(gA.seguroAcidenteFap) || 0)
    ).toFixed(2)
  );
  const ferias = Number(((Number(gB.ferias) || 0) + (Number(gC.abonoFerias) || 0)).toFixed(2));
  const decimoTerceiro = Number(gC.decimoTerceiro ?? 9.39);
  const fgtsRescisorio = Number(
    ((Number(gD.indenizacaoSemJustaCausa) || 0) + (Number(gD.contribuicaoSocial) || 0)).toFixed(2)
  );

  const totalAll =
    sumGroupValues(gA) +
    sumGroupValues(gB) +
    sumGroupValues(gC) +
    sumGroupValues(gD) +
    sumGroupValues(gE) +
    sumGroupValues(gF);
  const outros = Number(
    Math.max(0, totalAll - (fgts + inssEParafiscais + ferias + decimoTerceiro + fgtsRescisorio)).toFixed(2)
  );

  return {
    fgts,
    inss: inssEParafiscais,
    ferias,
    decimoTerceiro,
    fgtsRescisorio,
    outros,
  };
}

export function getDreTributoRowLabel(
  regime?: string,
  modo?: string,
  anexoSimples: AnexoSimples = 'ANEXO_IV'
): string {
  const isSimples = regime === 'SIMPLES_NORMAL' || regime === 'SIMPLES_HIBRIDO' || String(regime || '').toUpperCase().startsWith('SIMPLES');
  if (isSimples) {
    const anx = anexoSimples === 'ANEXO_III' ? 'Anexo III' : 'Anexo IV';
    if (regime === 'SIMPLES_HIBRIDO' && modo !== 'ATUAL') {
      return `02.1.1 - Simples Híbrido (${anx}) + IVA Por Fora`;
    }
    return `02.1.1 - Simples Nacional - DAS (${anx})`;
  }
  if (regime === 'LUCRO_PRESUMIDO') {
    if (modo === 'IVA_DUAL') return '02.1.1 - Tributos da Operação — Lucro Presumido (IRPJ / CSLL / CBS / IBS)';
    if (modo === 'TRANSICAO_CBS') return '02.1.1 - Tributos da Operação — Lucro Presumido (ISS / IRPJ / CSLL / CBS)';
    return '02.1.1 - Tributos s/ Faturamento — Lucro Presumido (ISS / PIS / COFINS / IRPJ / CSLL)';
  }
  // LUCRO_REAL
  if (modo === 'IVA_DUAL') return '02.1.1 - Tributos da Operação — Lucro Real (IRPJ / CSLL / CBS / IBS)';
  if (modo === 'TRANSICAO_CBS') return '02.1.1 - Tributos da Operação — Lucro Real (ISS / IRPJ / CSLL / CBS)';
  return '02.1.1 - Tributos da Operação — Lucro Real (ISS / PIS / COFINS / IRPJ / CSLL)';
}

export function getRegimeLabel(regime?: string): string {
  const found = REGIMES_TRIBUTARIOS.find((r) => r.id === regime);
  return found ? found.label : 'Lucro Real (Não-Cumulativo)';
}

export function getRegimeShortLabel(regime?: string): string {
  const found = REGIMES_TRIBUTARIOS.find((r) => r.id === regime);
  return found ? found.shortLabel : 'Lucro Real';
}
