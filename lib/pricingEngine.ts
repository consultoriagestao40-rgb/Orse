import { EnterpriseCalculationResult } from '@/types/enterprise';
import { detectAutoLucroRole, isTributoIss, isTributoIvaPorFora } from '@/lib/taxRegimes';

export function calculateLaborCost(colab: any, premissas: any): any {
  const isSpot = colab.tipoItem === 'SPOT' || premissas?.isSpot || premissas?.tipoProposta === 'SPOT';
  if (isSpot) {
    const qtyDemanda = Number(colab.quantidadeDemanda ?? colab.quantidade ?? 1);
    const unit = colab.unidadeMedida || 'DIA';
    const precoUnitDemanda = Number(colab.precoUnitarioDemanda ?? 0);
    const configAtivos = colab.ativosConfig || {};

    const totalMensalMaoObra = Number(configAtivos.custoMensalMaoObra || 0);
    const totalMensalVeiculo = Number(configAtivos.custoMensalVeiculo || 0);
    const totalMensalCombustivel = Number(configAtivos.custoMensalCombustivel || 0);

    const divisor = unit === 'HORA' ? 176 : unit === 'MES' ? 1 : 22;

    const custoMaoObra = (totalMensalMaoObra / divisor) * qtyDemanda;
    const custoVeiculo = (totalMensalVeiculo / divisor) * qtyDemanda;
    const custoCombustivel = (totalMensalCombustivel / divisor) * qtyDemanda;

    const outrosCustos = custoCombustivel;
    let fallbackCustoTotalDireto = custoMaoObra + custoVeiculo + outrosCustos;
    let custoUnitarioCalculado = precoUnitDemanda > 0
      ? precoUnitDemanda
      : (qtyDemanda > 0 ? fallbackCustoTotalDireto / qtyDemanda : 0);

    // Fallback inteligente: se o item veio de um cargo CLT (ex: conversão Recorrente -> SPOT)
    // e ainda não possui precoUnitarioDemanda nem custoMensalMaoObra na Equipe Técnica,
    // calcula o custo mensal integral do cargo pela CCT para nunca zerar a mão de obra.
    if (precoUnitDemanda <= 0 && fallbackCustoTotalDireto <= 0) {
      const cargoRef = colab.cargo || colab.configFinanceira || {};
      if (Number(cargoRef.pisoSalarial) > 0) {
        const cltRes = computeCltLaborCost(
          { ...colab, tipoItem: 'POSTO_FIXO', quantidade: 1 },
          { ...premissas, isSpot: false, tipoProposta: 'RECORRENTE' }
        );
        const cltMensalUnit = Number(cltRes?.custoTotal || 0);
        if (cltMensalUnit > 0) {
          custoUnitarioCalculado = cltMensalUnit / divisor;
          fallbackCustoTotalDireto = custoUnitarioCalculado * qtyDemanda;
        }
      }
    }

    const custoTotalDireto = precoUnitDemanda > 0 ? (qtyDemanda * precoUnitDemanda) : fallbackCustoTotalDireto;

    return {
      remuneracao: custoTotalDireto,
      encargos: 0,
      blocoA: custoTotalDireto,
      beneficios: 0,
      ativos: 0,
      custoTotal: custoTotalDireto,
      custoUnitarioCalculado,
      detalheBlocoB: {
        uniformes: 0,
        epis: 0,
        materiais: 0,
        maquinas: 0,
        descartaveis: 0,
        servicos: 0
      },
      detalheBlocoC: {
        va: 0,
        vt: 0,
        custosSindicato: 0,
        vaFerias: 0,
        cestaBasica: 0,
        descontoVA: 0,
        descontoVT: 0,
        exames: 0,
        reservaTecnica: 0,
        reservaTecnicaPct: 0,
        manutencao: 0,
        manutencaoPct: 0,
        outros: 0
      },
      custoTotalDireto: custoTotalDireto
    };
  }

  return computeCltLaborCost(colab, premissas);
}

function computeCltLaborCost(colab: any, premissas: any): any {

  // Busca resiliente da CCT e do Cargo
  // Prioridade de CCT: 1. Do colaborador, 2. Global da proposta (selecionada na Aba 1), 3. Config Financeira (backup)
  const cctGlobal = premissas.cctGlobal || {};
  const cargo = colab.cargo || colab.configFinanceira || {}; 
  const cctColab = colab.cctBase || {};
  const param = colab.parametrosPosto || {};
  
  // A CCT efetiva é a do colab se tiver valores próprios, senão tenta a global da proposta, ou o que estiver no cargo
  const hasKeys = (obj: any) => obj && typeof obj === 'object' && Object.keys(obj).length > 0;
  const cctEfetiva = (hasKeys(cctColab) && (cctColab.vaValor !== undefined || cctColab.vtValor !== undefined))
    ? cctColab
    : (hasKeys(cctGlobal)
        ? cctGlobal
        : (hasKeys(cargo.cct)
            ? cargo.cct
            : (hasKeys(cctColab) ? cctColab : {})));
  
  // Base de Remuneração
  const salarioBase = Number(cargo.pisoSalarial || 0) || 0;
  
  // Periculosidade: Pega do parâmetro manual ou do cargo
  const temPericulosidade = param.periculosidade !== undefined ? param.periculosidade : (cargo.periculosidade || false);
  const adicionalPericulosidade = temPericulosidade ? salarioBase * 0.3 : 0;
  
  // Insalubridade: Pega do parâmetro manual ou do cargo
  const pctInsalubridade = param.insalubridadePercent !== undefined ? param.insalubridadePercent : (cargo.insalubridadePercent || 0);
  
  // Base de cálculo da insalubridade (Mínimo vs Salário da Função)
  const baseInsalubridade = cctEfetiva.insalubridadeBase === 'SALARIO' 
    ? salarioBase 
    : (Number(cctEfetiva.salarioMinimo) || 1621);

  const adicionalInsalubridade = baseInsalubridade * (pctInsalubridade / 100);

  // Adicional Extra específico do posto/contrato desta proposta
  const adicionalExtraValor = Number(param.adicionalExtraValor || colab.adicionalExtraValor || 0) || 0;
  const adicionalExtraIncideEncargos = param.adicionalExtraIncideEncargos !== undefined 
    ? Boolean(param.adicionalExtraIncideEncargos) 
    : true;

  const outrosAdicionais = Number(cargo.adicionalCopa || 0) + 
                           Number(cargo.gratificacoes || 0) + 
                           Number(cargo.assiduidade || 0) + 
                           Number(cargo.anuenio || 0) + 
                           (adicionalExtraIncideEncargos ? adicionalExtraValor : 0);
  
  // Cálculo de Horas Noturnas (20% sobre a hora normal)
  let adicionalNoturno = 0;
  if (param.adicionalNoturnoHoras > 0) {
    const valorHora = salarioBase / 220; 
    adicionalNoturno = (valorHora * 0.2) * param.adicionalNoturnoHoras;
  }
  
  // Cálculo de Intrajornada (50% de acréscimo)
  let intrajornada = 0;
  if (param.intrajornadaHoras > 0) {
    const valorHora = salarioBase / 220;
    intrajornada = (valorHora * 1.5) * param.intrajornadaHoras;
  }

  // DSR sobre adicionais
  let dsrAdicionais = 0;
  if (param.dsrPercent > 0) {
    dsrAdicionais = (adicionalNoturno + intrajornada) * (param.dsrPercent / 100);
  }
  
  const baseRemuneracao = Number(salarioBase) || 0;
  const remuInsalubridade = Number(adicionalInsalubridade) || 0;
  const remuPericulosidade = Number(adicionalPericulosidade) || 0;
  const remuOutros = Number(outrosAdicionais) || 0;
  const remuNoturno = Number(adicionalNoturno) || 0;
  const remuIntra = Number(intrajornada) || 0;
  const remuDsr = Number(dsrAdicionais) || 0;

  const totalRemuneracao = baseRemuneracao + remuInsalubridade + remuPericulosidade + remuOutros + remuNoturno + remuIntra + remuDsr;

  // 2. Encargos e Provisões (Bloco A)
  // Se houver estrutura de grupos de encargos detalhada nas premissas, utiliza ela. Senão, usa o fallback da CCT.
  let percentualEncargosGerais = 0;
  let hasEncargosValues = false;
  const pEnc = premissas.encargos;

  if (pEnc && typeof pEnc === 'object') {
    // Soma todos os valores de todos os grupos (A, B, C, D, E, F)
    Object.values(pEnc).forEach((grupo: any) => {
      if (grupo && typeof grupo === 'object') {
        Object.values(grupo).forEach((val: any) => {
          percentualEncargosGerais += Number(val) || 0;
          hasEncargosValues = true;
        });
      }
    });
  }

  // Se não houver nenhum valor definido no objeto encargos (ou seja, o objeto está ausente ou vazio),
  // usa os campos individuais da CCT/Default como fallback.
  if (!hasEncargosValues) {
    percentualEncargosGerais = 
      (cctEfetiva.encargoInss || 20) + 
      (cctEfetiva.encargoFgts || 8) + 
      (cctEfetiva.encargoRat || 0) + 
      (cctEfetiva.provisFerias || 11.11) + 
      (cctEfetiva.provis13 || 8.33) + 
      (cctEfetiva.provisRescisao || 0);
  }
    
  const adicionalExtraIndenizatorio = (!adicionalExtraIncideEncargos && adicionalExtraValor > 0) ? adicionalExtraValor : 0;
  const totalEncargos = totalRemuneracao * (percentualEncargosGerais / 100);
  const totalBlocoA = totalRemuneracao + totalEncargos + adicionalExtraIndenizatorio;

  // 3. Inteligência de Escalas para Benefícios
  let diasEscala = 22;
  if (param.diasTrabalhadosMes) {
    diasEscala = param.diasTrabalhadosMes;
  } else {
    diasEscala = colab.escala === '5x2' ? 22 : colab.escala === '6x1' ? 26 : 15.21;
  }
  
  // 4. BLOCO C - BENEFICIOS
  // 1) Vale Alimentação
  const custoVABruto = Number(cctEfetiva.vaTipo === 'DIARIO' ? (cctEfetiva.vaValor || 0) * diasEscala : (cctEfetiva.vaValor || 0)) || 0;
  
  // 2) Vale Transporte Bruto
  const custoVTBruto = Number((cctEfetiva.vtValor || 0) * diasEscala) || 0;
  
  // 3) Custos com Sindicatos (Assitência Médica/Social)
  const custosSindicato = Number(cctEfetiva.custosSindicato || 0) || 0;
  
  // 6) Vale Alimentação Sobre Férias
  const vaSobreFerias = cctEfetiva.vaProvisFerias ? (custoVABruto / 12) : 0;
  
  // 7) Cesta Básica Assiduidade(+)
  const cestaBasica = Number(cctEfetiva.cestaBasica || 0) || 0;
  
  // 8) Desconto de VA(-) - Incide sobre o benefício mensal concedido (PAT)
  const vaDescPct = Number(cctEfetiva.vaDescPercent || 0) || 0;
  const descontoVA = (custoVABruto * vaDescPct) / 100;
  
  // 9) Desconto de VT(-) - Geralmente 6%
  const vtDescPct = (cctEfetiva.vtDescPercent !== undefined && cctEfetiva.vtDescPercent !== null && cctEfetiva.vtDescPercent !== '')
    ? Number(cctEfetiva.vtDescPercent)
    : 6;
  const descontoVT = (salarioBase * vtDescPct) / 100;
  
  // 10) Exames Médicos
  const examesMedicos = Number(cctEfetiva.examesMedicos || 0) || 0;
  
  // 11) Reservas Técnicas e 12) Manutenção (Pega das premissas globais do projeto)
  const reservaTecnicaPct = Number(premissas.reservaTecnicaPct) || 0;
  const reservaTecnicaValor = totalBlocoA * (reservaTecnicaPct / 100);
  
  const manutencaoPct = Number(premissas.manutencaoPct) || 0;
  const maquinasGlobal = Number(premissas.maquinas) || 0;
  const totalEquipe = Number(premissas.totalEquipeQuantidade) || 1;
  const totalManutencaoGlobal = maquinasGlobal * (manutencaoPct / 100);
  const manutencaoValor = totalEquipe > 0 ? (totalManutencaoGlobal / totalEquipe) : 0;

  const outrosBeneficios = Number(cctEfetiva.outrosBeneficios || 0) || 0;
  const adicionalAssiduidade = Number(param.adicionalAssiduidade || colab.adicionalAssiduidade || 0) || 0;

  const totalBeneficios = (custoVABruto + custoVTBruto + custosSindicato + vaSobreFerias + cestaBasica + examesMedicos + reservaTecnicaValor + manutencaoValor + outrosBeneficios + adicionalAssiduidade) - (descontoVA + descontoVT);

  // 5. BLOCO B - INSUMOS (Unificado para manter extrato limpo)
  // Calcula o total de ativos priorizando o valor manual do colaborador, depois a composição detalhada do cargo, e por fim o valor fixo.
  const calculateEpiTotal = (c: any) => {
    if (!c.episConfig || !Array.isArray(c.episConfig)) return Number(c.uniformeEpi || 0);
    return c.episConfig.reduce((acc: number, item: any) => {
      const custoMensal = (Number(item.precoUnitario || 0) * Number(item.quantidade || 0)) / (Number(item.vidaUtil) || 1);
      return acc + custoMensal;
    }, 0);
  };

  const calculateEpiAdicionaisTotal = (p: any) => {
    if (!p.episAdicionais || !Array.isArray(p.episAdicionais)) return 0;
    return p.episAdicionais.reduce((acc: number, item: any) => {
      const custoMensal = (Number(item.precoUnitario || 0) * Number(item.quantidade || 0)) / (Number(item.vidaUtil) || 1);
      return acc + (custoMensal || 0);
    }, 0);
  };

  const ativosCustoMensal = Number(colab.ativosCustoMensal) || calculateEpiTotal(cargo) || Number(cctEfetiva.uniformeEpi) || 0;
  const custoEpiAdicionais = calculateEpiAdicionaisTotal(param);
  const totalAtivos = ativosCustoMensal + custoEpiAdicionais;

  const custoTotalDireto = totalBlocoA + totalBeneficios + totalAtivos;

  return {
    remuneracao: totalRemuneracao,
    encargos: totalEncargos,
    outrosBlocoA: adicionalExtraIndenizatorio,
    blocoA: totalBlocoA,
    beneficios: totalBeneficios,
    ativos: totalAtivos,
    custoTotal: custoTotalDireto,
    detalheBlocoA: {
      salarioBase,
      insalubridade: remuInsalubridade,
      periculosidade: remuPericulosidade,
      noturno: remuNoturno,
      intrajornada: remuIntra,
      dsr: remuDsr,
      outros: remuOutros,
      outrosIndenizatorios: adicionalExtraIndenizatorio,
      adicionalExtra: adicionalExtraValor,
      adicionalExtraNome: param.adicionalExtraNome || 'Adicional Extra do Contrato',
      adicionalExtraIncideEncargos
    },
    detalheBlocoB: {
      uniformes: totalAtivos,
      epis: 0,
      materiais: 0,
      maquinas: 0,
      descartaveis: 0,
      servicos: 0
    },
    detalheBlocoC: {
      va: custoVABruto,
      vt: custoVTBruto,
      custosSindicato: custosSindicato,
      vaFerias: vaSobreFerias,
      cestaBasica: cestaBasica,
      adicionalAssiduidade: adicionalAssiduidade,
      adicionalExtraIndenizatorio: adicionalExtraIndenizatorio,
      adicionalExtraNome: param.adicionalExtraNome || 'Adicional Extra do Contrato',
      descontoVA: -descontoVA,
      descontoVT: -descontoVT,
      exames: examesMedicos,
      reservaTecnica: reservaTecnicaValor,
      reservaTecnicaPct: reservaTecnicaPct,
      manutencao: manutencaoValor,
      manutencaoPct: manutencaoPct,
      outros: outrosBeneficios
    },
    custoTotalDireto: custoTotalDireto * (Number(colab.quantidade) || 1)
  };

}

export function calculateEnterprisePrice(proposal: any): any {
  const {
    items = [],
    impostos,
    margens,
    reservaTecnicaPct,
    manutencaoPct,
    encargos,
    insumosGlobais,
    outrosEncargosTotal = 0,
    outrosBeneficiosTotal = 0,
    regimeTributario,
  } = proposal;

  const isSpot = proposal.tipoProposta === 'SPOT' || proposal.cliente?.tipoProposta === 'SPOT' || items.some((i: any) => i.tipoItem === 'SPOT');

  let custoDiretoTotal = 0;

  // 1. Custo dos Insumos Globais e Custos Adicionais
  const custoInsumosGlobais = (Number(insumosGlobais?.materiais) || 0) +
                             (Number(insumosGlobais?.maquinas) || 0) +
                             (Number(insumosGlobais?.descartaveis) || 0) +
                             (Number(insumosGlobais?.servicos) || 0);

  const outrosCustosGlobais = (Number(outrosEncargosTotal) || 0) + (Number(outrosBeneficiosTotal) || 0);

  custoDiretoTotal += custoInsumosGlobais + outrosCustosGlobais;

  // 2. Parâmetros de Margens, Regime e Impostos (Por Dentro, Lucro 34% e CBS/IBS Por Fora s/ ISS na Base)
  const txAdm = (Number(margens?.adm) || 0) / 100;
  const txLucro = (Number(margens?.lucro) || 0) / 100;
  const txComissao = (Number(margens?.comissaoVendedor) || 0) / 100;

  const listaImpostos: any[] = Array.isArray(impostos?.list) ? impostos.list : [];
  const hasStructuredList = listaImpostos.length > 0;

  let pctPorDentro = 0;
  let pctIss = 0;
  let pctIvaPorFora = 0;
  let hasIrpjAuto34 = false;
  let hasCsllAuto34 = false;

  if (hasStructuredList) {
    for (const t of listaImpostos) {
      const role = detectAutoLucroRole(t, regimeTributario);
      if (role === 'IRPJ_25') {
        hasIrpjAuto34 = true;
        continue;
      }
      if (role === 'CSLL_9') {
        hasCsllAuto34 = true;
        continue;
      }
      const p = Math.max(0, Number(t.percent) || 0);
      if (isTributoIvaPorFora(t)) {
        pctIvaPorFora += p;
      } else {
        pctPorDentro += p;
        if (isTributoIss(t)) {
          pctIss += p;
        }
      }
    }
  } else {
    pctPorDentro = Math.max(0, Number(impostos?.total) || 0);
  }

  // Regra dos 34% sobre o lucro da operação (25% IRPJ + 9% CSLL sobre o LAIR)
  const rateIr34 = (hasIrpjAuto34 ? 0.25 : 0) + (hasCsllAuto34 ? 0.09 : 0);
  const multLucroBrutoPreIr = rateIr34 > 0 && rateIr34 < 0.95 ? (txLucro / (1 - rateIr34)) : txLucro;

  // Divisor apenas dos tributos "Por Dentro" + comissão
  const divisorDentro = Math.max(0.05, 1 - (pctPorDentro / 100) - txComissao);

  // Opção Conservadora (Transição 2027): aplica CBS sobre (Custos + Taxas + Lucro) e depois ISS por dentro do total da nota.
  // Padrão LC 214/2025 (false): ISS por dentro do serviço (sem CBS) e CBS por fora retirando o ISS da base (sem bitributação).
  const incluirCbsNaBaseIss = Boolean(proposal.incluirCbsNaBaseIss) && pctIvaPorFora > 0 && pctIss > 0;

  const baseIvaRatioSobrePrecoBase = Math.max(0, 1 - (pctIss / 100));
  const fatorIvaPorFora = incluirCbsNaBaseIss
    ? (1 + (pctIvaPorFora / 100))
    : (1 + baseIvaRatioSobrePrecoBase * (pctIvaPorFora / 100));

  // Multiplicador linear exato do Custo Direto -> Preço Final de Venda c/ IVA
  const fatorCascataTotal = ((1 + txAdm) * (1 + multLucroBrutoPreIr) / divisorDentro) * fatorIvaPorFora;
  const divisorEquivalente = fatorCascataTotal > 0
    ? ((1 + txAdm) * (1 + txLucro)) / fatorCascataTotal
    : 1;

  const totalEquipeQtd = items.reduce((acc: number, x: any) => acc + (Number(x.quantidade) || 0), 0);

  let faturamentoServicosSpot = 0;

  const itemResults = items.map((item: any) => {
    const isItemSpot = isSpot || item.tipoItem === 'SPOT';
    const res = calculateLaborCost(
      { ...item, tipoItem: isItemSpot ? 'SPOT' : (item.tipoItem || 'POSTO_FIXO') },
      {
        reservaTecnicaPct: margens?.reservaTecnicaPct || reservaTecnicaPct,
        manutencaoPct: margens?.manutencaoPct || manutencaoPct,
        encargos,
        cctGlobal: proposal.cctGlobal,
        maquinas: Number(proposal.insumosGlobais?.maquinas) || 0,
        totalEquipeQuantidade: totalEquipeQtd,
        isSpot: isItemSpot
      }
    );

    const custoD = Number(res.custoTotalDireto) || 0;
    const precoVendaItem = custoD * fatorCascataTotal;
    if (isItemSpot) {
      faturamentoServicosSpot += precoVendaItem;
    }

    custoDiretoTotal += custoD;

    return {
      ...item,
      tipoItem: isItemSpot ? 'SPOT' : (item.tipoItem || 'POSTO_FIXO'),
      custoTotal: custoD,
      precoVenda: precoVendaItem,
      detalhes: res
    };
  });

  const totalExtras = custoInsumosGlobais + outrosCustosGlobais;
  const faturamentoExtras = totalExtras > 0 ? (totalExtras * fatorCascataTotal) : 0;
  const faturamentoMaoDeObra = isSpot
    ? faturamentoServicosSpot
    : itemResults.reduce((acc: number, i: any) => acc + (i.precoVenda || 0), 0);

  const faturamentoBruto = faturamentoMaoDeObra + faturamentoExtras;

  // Decomposição financeira exata da cascata
  const valorAdm = custoDiretoTotal * txAdm;
  const subtotalComAdm = custoDiretoTotal + valorAdm;
  const valorMargemLucro = subtotalComAdm * txLucro;
  const valorLair = rateIr34 > 0 && rateIr34 < 0.95 ? (valorMargemLucro / (1 - rateIr34)) : valorMargemLucro;
  const valorIrpjAuto = hasIrpjAuto34 ? (valorLair * 0.25) : 0;
  const valorCsllAuto = hasCsllAuto34 ? (valorLair * 0.09) : 0;

  const basePorDentro = incluirCbsNaBaseIss ? faturamentoBruto : (fatorIvaPorFora > 0 ? (faturamentoBruto / fatorIvaPorFora) : faturamentoBruto);
  const valorComissao = basePorDentro * txComissao;
  const valorIss = basePorDentro * (pctIss / 100);
  const baseCalculoIva = incluirCbsNaBaseIss
    ? (fatorIvaPorFora > 0 ? (faturamentoBruto * divisorDentro) / fatorIvaPorFora : 0)
    : Math.max(0, basePorDentro - valorIss);
  const valorIvaPorForaCalc = baseCalculoIva * (pctIvaPorFora / 100);
  const precoBaseSemIva = incluirCbsNaBaseIss
    ? Math.max(0, faturamentoBruto - valorIvaPorForaCalc)
    : basePorDentro;

  let valorImpostos = 0;
  let impostosPorDentroTotais = 0;
  let impostosPorDentroPct = 0;
  let impostosPorForaTotais = 0;
  let impostosPorForaPct = 0;

  const tributosDetalhados = hasStructuredList
    ? listaImpostos.map((t: any) => {
        const role = detectAutoLucroRole(t, regimeTributario);
        const pNom = Math.max(0, Number(t.percent) || 0);
        let valor = 0;
        let baseCalculo = precoBaseSemIva;
        let tipo: 'POR_DENTRO' | 'POR_FORA' | 'LUCRO_34' = 'POR_DENTRO';
        let percentExibido = pNom;

        if (role === 'IRPJ_25') {
          valor = valorIrpjAuto;
          baseCalculo = precoBaseSemIva;
          tipo = 'LUCRO_34';
          percentExibido = precoBaseSemIva > 0 ? Number(((valor / precoBaseSemIva) * 100).toFixed(2)) : pNom;
          impostosPorDentroTotais += valor;
          impostosPorDentroPct += percentExibido;
        } else if (role === 'CSLL_9') {
          valor = valorCsllAuto;
          baseCalculo = precoBaseSemIva;
          tipo = 'LUCRO_34';
          percentExibido = precoBaseSemIva > 0 ? Number(((valor / precoBaseSemIva) * 100).toFixed(2)) : pNom;
          impostosPorDentroTotais += valor;
          impostosPorDentroPct += percentExibido;
        } else if (isTributoIvaPorFora(t)) {
          valor = baseCalculoIva * (pNom / 100);
          baseCalculo = baseCalculoIva;
          tipo = 'POR_FORA';
          percentExibido = pNom;
          impostosPorForaTotais += valor;
          impostosPorForaPct += percentExibido;
        } else {
          valor = basePorDentro * (pNom / 100);
          baseCalculo = basePorDentro;
          tipo = 'POR_DENTRO';
          percentExibido = pNom;
          impostosPorDentroTotais += valor;
          impostosPorDentroPct += percentExibido;
        }

        valorImpostos += valor;
        const percentSobreNotaTotal = faturamentoBruto > 0 ? (valor / faturamentoBruto) * 100 : percentExibido;

        return {
          id: t.id,
          nome: t.nome,
          percentNominal: percentExibido,
          percentVisualExtrato: percentExibido,
          percentSobreNotaTotal,
          valor,
          baseCalculo,
          tipoCalculo: tipo,
        };
      })
    : [];

  if (!hasStructuredList) {
    valorImpostos = precoBaseSemIva * (pctPorDentro / 100);
    impostosPorDentroTotais = valorImpostos;
    impostosPorDentroPct = pctPorDentro;
  }

  const cargaEfetivaTotalPct = faturamentoBruto > 0 ? (valorImpostos / faturamentoBruto) * 100 : pctPorDentro;

  return {
    items: itemResults,
    custoDiretoTotal,
    faturamentoBruto,
    precoBaseSemIva,
    incluirCbsNaBaseIss,
    valorIss,
    baseCalculoIva,
    valorIvaPorFora: faturamentoBruto - precoBaseSemIva,
    impostosTotais: valorImpostos,
    impostosPorDentroTotais,
    impostosPorDentroPct: Number(impostosPorDentroPct.toFixed(2)),
    impostosPorForaTotais,
    impostosPorForaPct: Number(impostosPorForaPct.toFixed(2)),
    cargaEfetivaTotalPct,
    tributosDetalhados,
    margemLucro: valorMargemLucro,
    lairOperacional: valorLair,
    taxaAdm: valorAdm,
    divisor: divisorEquivalente,
    divisorDentro,
    fatorCascataTotal,
    comissaoVendedor: valorComissao,
    outrosEncargosTotal: Number(outrosEncargosTotal) || 0,
    outrosBeneficiosTotal: Number(outrosBeneficiosTotal) || 0
  };
}
