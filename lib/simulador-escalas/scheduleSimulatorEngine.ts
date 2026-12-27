import {
  ContractModel,
  ContractPost,
  DailyPostCoverage,
  DayCellStatus,
  EmployeeMonthlyRow,
  EmployeeSlotConfig,
  PostMonthlySimulation,
} from "@/types/simuladorEscalas";
import {
  calcularJornadaESaidaPosto,
  converterCargaSemanalParaDiariaMin,
  SCALE_PRESETS,
} from "@/lib/simulador-escalas/workloadEngine";

export const DIAS_SEMANA_CURTO = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// Ordem Segunda a Domingo para exibição nos botões de programação de folgas
export const ORDEM_SEG_A_DOM = [
  { jsDay: 1, label: "Seg" },
  { jsDay: 2, label: "Ter" },
  { jsDay: 3, label: "Qua" },
  { jsDay: 4, label: "Qui" },
  { jsDay: 5, label: "Sex" },
  { jsDay: 6, label: "Sáb" },
  { jsDay: 0, label: "Dom" },
];

export const MESES_ANO = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export function getDaysInMonth(mes1a12: number, ano: number): number {
  return new Date(ano, mes1a12, 0).getDate();
}

export function getWeekday(ano: number, mes1a12: number, dia: number): number {
  return new Date(ano, mes1a12 - 1, dia).getDay(); // 0 = Dom .. 6 = Sáb
}

/** Converte dia JS (0=Dom..6=Sáb) para índice Segunda=0 .. Domingo=6 */
export function toIsoMondayIndex(jsDay: number): number {
  return (jsDay + 6) % 7;
}

/** Índice da semana Seg..Dom dentro do mês (0, 1, 2, 3, 4, 5) — mantém Sex, Sáb e Dom na mesma semana! */
export function getMondayWeekIndexInMonth(
  ano: number,
  mes1a12: number,
  dia: number
): number {
  const firstDayIso = toIsoMondayIndex(getWeekday(ano, mes1a12, 1));
  return Math.floor((firstDayIso + (dia - 1)) / 7);
}

export function postoOperaNoDiaSemana(
  post: ContractPost,
  diaSemana: number
): boolean {
  if (post.diasOperacao === "seg_sex") {
    return diaSemana >= 1 && diaSemana <= 5;
  }
  if (post.diasOperacao === "seg_sab") {
    return diaSemana >= 1 && diaSemana <= 6;
  }
  return true; // dom_dom
}

export function makeOverrideKey(
  postId: string,
  empId: string,
  dia: number
): string {
  return `${postId}__${empId}__${dia}`;
}

/**
 * Sincroniza a lista de colaboradores titulares da equipe com `qtdColaboradoresTitulares`,
 * preservando nomes já digitados e adicionando Folguista SOMENTE se `incluirFolguistaAutomatico === true`.
 */
export function sincronizarEquipeDoPosto(post: ContractPost): EmployeeSlotConfig[] {
  const qtdTitulares = Math.max(
    1,
    post.qtdColaboradoresTitulares || post.vagasSimultaneas || 1
  );
  const funcaoBase = post.funcao?.trim() || "Colaborador";
  const titularesAtuais = (post.colaboradores || []).filter((c) => !c.isFolguista);
  const novosTitulares: EmployeeSlotConfig[] = [];

  for (let i = 0; i < qtdTitulares; i++) {
    const existente = titularesAtuais[i];
    if (existente) {
      novosTitulares.push(existente);
    } else {
      novosTitulares.push({
        id: `emp_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        nome: `${funcaoBase} ${String(i + 1).padStart(2, "0")}`,
        turmaOuCicloOffset: i,
        segundaFolgaSemana: 0,
        domingoOffset: i,
        isFolguista: false,
      });
    }
  }

  // Folguista é 100% OPCIONAL (só existe se o usuário ligar explicitamente!)
  if (post.incluirFolguistaAutomatico) {
    const folgExistentes = (post.colaboradores || []).filter((c) => c.isFolguista);
    if (folgExistentes.length > 0) {
      return [...novosTitulares, ...folgExistentes];
    }
    return [
      ...novosTitulares,
      {
        id: `folg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        nome: `Folguista (${funcaoBase})`,
        turmaOuCicloOffset: 1,
        segundaFolgaSemana: 2,
        domingoOffset: 1,
        isFolguista: true,
      },
    ];
  }

  return novosTitulares;
}

// Alias mantido para compatibilidade com chamadas existentes
export function gerarColaboradoresPadraoPosto(post: ContractPost): EmployeeSlotConfig[] {
  return sincronizarEquipeDoPosto({ ...post, colaboradores: [] });
}

/**
 * Constrói o ciclo ordenado de pares de folga [d1, d2] a partir dos dias permitidos pelo usuário
 * (ex: [5, 6, 0] = Sex, Sáb, Dom -> [[Sex, Sáb], [Sex, Dom], [Sáb, Dom]]).
 * Ordenado em ordem Seg..Dom para nunca gerar >5 dias seguidos trabalhados na transição de semana!
 */
export function construirCicloParesFolga5x2(diasPermitidosJs: number[]): [number, number][] {
  const unicos = Array.from(
    new Set((diasPermitidosJs?.length ? diasPermitidosJs : [5, 6, 0]).map((d) => ((d % 7) + 7) % 7))
  ).sort((a, b) => toIsoMondayIndex(a) - toIsoMondayIndex(b));

  if (unicos.length === 1) {
    const unico = unicos[0];
    const adj = unico === 0 ? 6 : (unico + 1) % 7;
    const par: [number, number] = [unico, adj].sort(
      (a, b) => toIsoMondayIndex(a) - toIsoMondayIndex(b)
    ) as [number, number];
    return [par];
  }

  if (unicos.length === 2) {
    return [[unicos[0], unicos[1]]];
  }

  if (unicos.length === 3) {
    // Ex: [Sex, Sáb, Dom] -> [[Sex, Sáb], [Sex, Dom], [Sáb, Dom]]
    return [
      [unicos[0], unicos[1]],
      [unicos[0], unicos[2]],
      [unicos[1], unicos[2]],
    ];
  }

  // Para 4 ou mais dias liberados (ex: Qui, Sex, Sáb, Dom ou Seg..Dom):
  // Garante pares bem distribuídos nos dias escolhidos e alta presença de Domingo (se Dom estiver liberado)
  // para que todos folguem no Domingo ao menos 1-2x no mês sem ultrapassar 5 dias seguidos!
  const temDom = unicos.includes(0);
  const semDom = unicos.filter((d) => d !== 0);
  const pares: [number, number][] = [];

  if (temDom && semDom.length >= 2) {
    for (let i = 0; i < semDom.length; i++) {
      // Intercala um par na semana com um par contendo Domingo, em ordem crescente Seg..Dom
      if (i % 2 === 0 && i + 1 < semDom.length) {
        pares.push([semDom[i], semDom[i + 1]]);
      }
      pares.push([semDom[i], 0]);
    }
    return pares;
  }

  // Sem domingo na seleção (ex: Ter, Qua, Qui, Sex)
  for (let i = 0; i < unicos.length; i++) {
    const a = unicos[i];
    const b = unicos[(i + 1) % unicos.length];
    const ordenado = [a, b].sort(
      (x, y) => toIsoMondayIndex(x) - toIsoMondayIndex(y)
    ) as [number, number];
    pares.push(ordenado);
  }
  return pares;
}

/**
 * Determina o status automático do colaborador titular no dia, respeitando:
 * - Os dias permitidos para folga definidos pelo usuário (ex: Sex, Sáb, Dom)
 * - O revezamento automático semanal para que TODOS folguem no domingo no mês!
 */
function calcularStatusBaseTitular(
  post: ContractPost,
  emp: EmployeeSlotConfig,
  empIndex: number,
  dia: number,
  diaSemana: number,
  weekIndexSegDom: number
): DayCellStatus {
  if (!postoOperaNoDiaSemana(post, diaSemana)) {
    if (post.escala === "12x36") return "F";
    return diaSemana === 0 ? "FD" : "F";
  }

  switch (post.escala) {
    case "12x36": {
      const trabalha = (dia + (emp.turmaOuCicloOffset ?? empIndex)) % 2 === 1;
      return trabalha ? "T" : "F";
    }

    case "5x1": {
      const posCiclo = (dia - 1 + (emp.turmaOuCicloOffset ?? empIndex)) % 6;
      if (posCiclo === 5) return diaSemana === 0 ? "FD" : "F";
      return "T";
    }

    case "4x2": {
      const posCiclo = (dia - 1 + (emp.turmaOuCicloOffset ?? empIndex) * 2) % 6;
      if (posCiclo === 4 || posCiclo === 5) return diaSemana === 0 ? "FD" : "F";
      return "T";
    }

    case "5x2_nova_42h":
    case "5x2_nova_40h":
    case "5x2_44h":
    case "parcial_30h":
    case "personalizada": {
      if (post.diasOperacao === "seg_sex") {
        if (diaSemana === 0) return "FD";
        if (diaSemana === 6) return "F";
        return "T";
      }

      const poolPermitido =
        post.diasPermitidosFolga && post.diasPermitidosFolga.length > 0
          ? post.diasPermitidosFolga
          : [5, 6, 0]; // Padrão: Sex, Sáb, Dom

      const passoRevezamento = post.alternarDomingosMes ? weekIndexSegDom : 0;

      if (post.diasOperacao === "seg_sab") {
        // Domingo já é fechado (FD p/ todos); sorteia/reveza a 2ª folga apenas nos dias permitidos de Seg..Sáb!
        const diasUteisPermitidos = poolPermitido
          .filter((d) => d >= 1 && d <= 6)
          .sort((a, b) => toIsoMondayIndex(a) - toIsoMondayIndex(b));
        const poolUtil =
          diasUteisPermitidos.length > 0 ? diasUteisPermitidos : [5, 6];
        const diaFolga2 =
          poolUtil[(empIndex + passoRevezamento) % poolUtil.length];
        if (diaSemana === diaFolga2) return "F";
        return "T";
      }

      // Operação Dom-Dom (7 dias):
      // Se modo FIXO e colaborador tiver 2 dias específicos escolhidos manualmente, respeita;
      // Se modo REVEZAMENTO AUTOMÁTICO (padrão!), roda pelos pares de diasPermitidosFolga (ex: Sex+Sáb -> Sex+Dom -> Sáb+Dom)!
      if (!post.alternarDomingosMes && emp.segundaFolgaSemana !== undefined) {
        const f1 = emp.turmaOuCicloOffset % 7;
        const f2 =
          emp.segundaFolgaSemana % 7 === f1
            ? (f1 + 1) % 7
            : emp.segundaFolgaSemana % 7;
        if (diaSemana === f1 || diaSemana === f2) {
          return diaSemana === 0 ? "FD" : "F";
        }
        return "T";
      }

      const cicloPares = construirCicloParesFolga5x2(poolPermitido);
      const [folgaA, folgaB] =
        cicloPares[(empIndex + passoRevezamento) % cicloPares.length];

      if (diaSemana === folgaA || diaSemana === folgaB) {
        return diaSemana === 0 ? "FD" : "F";
      }
      return "T";
    }

    case "6x1_44h_8e4": {
      if (diaSemana === 6) return "TS";
      const pool =
        post.diasPermitidosFolga?.length > 0
          ? post.diasPermitidosFolga
          : [5, 6, 0];
      const passo = post.alternarDomingosMes ? weekIndexSegDom : 0;
      const diaFg = pool[(empIndex + passo) % pool.length];
      if (diaSemana === diaFg) return diaSemana === 0 ? "FD" : "F";
      return "T";
    }

    case "6x1_44h_igual":
    case "parcial_36h":
    default: {
      if (post.diasOperacao === "seg_sab") {
        return diaSemana === 0 ? "FD" : "T";
      }
      const pool =
        post.diasPermitidosFolga?.length > 0
          ? [...post.diasPermitidosFolga].sort(
              (a, b) => toIsoMondayIndex(a) - toIsoMondayIndex(b)
            )
          : [5, 6, 0];
      const passo = post.alternarDomingosMes ? weekIndexSegDom : 0;
      const diaFg = pool[(empIndex + passo) % pool.length];
      if (diaSemana === diaFg) return diaSemana === 0 ? "FD" : "F";
      return "T";
    }
  }
}

function isStatusPresenteNoPosto(status: DayCellStatus): boolean {
  return status === "T" || status === "TS" || status === "COB";
}

export function simularEscalaMensalPosto(
  contract: ContractModel,
  post: ContractPost
): PostMonthlySimulation {
  const shiftCalc = calcularJornadaESaidaPosto(post);
  const totalDiasMes = getDaysInMonth(
    contract.mesCompetencia,
    contract.anoCompetencia
  );

  const titulares = post.colaboradores.filter((c) => !c.isFolguista);
  const folguistas = post.incluirFolguistaAutomatico
    ? post.colaboradores.filter((c) => c.isFolguista)
    : [];
  const listaAtiva = [...titulares, ...folguistas];

  const matrizStatus: Record<
    string,
    { status: DayCellStatus; isOverride: boolean }[]
  > = {};

  // 1. Preencher titulares com o revezamento automático nos dias permitidos
  titulares.forEach((emp, empIdx) => {
    matrizStatus[emp.id] = [];
    for (let dia = 1; dia <= totalDiasMes; dia++) {
      const diaSemana = getWeekday(
        contract.anoCompetencia,
        contract.mesCompetencia,
        dia
      );
      const weekIdx = getMondayWeekIndexInMonth(
        contract.anoCompetencia,
        contract.mesCompetencia,
        dia
      );

      const key = makeOverrideKey(post.id, emp.id, dia);
      const override = contract.overridesCalendario[key];

      if (override) {
        matrizStatus[emp.id].push({ status: override, isOverride: true });
      } else {
        const base = calcularStatusBaseTitular(
          post,
          emp,
          empIdx,
          dia,
          diaSemana,
          weekIdx
        );
        matrizStatus[emp.id].push({ status: base, isOverride: false });
      }
    }
  });

  // 2. Se (e SOMENTE SE) Folguista Opcional estiver ativado, aloca nos dias com menos presentes
  const ehEscala5x2 =
    post.escala === "5x2_nova_42h" ||
    post.escala === "5x2_nova_40h" ||
    post.escala === "5x2_44h" ||
    post.escala === "parcial_30h";
  const maxDiasFolguista = ehEscala5x2 ? 5 : 6;
  const metaAlvo = Math.max(
    1,
    post.minimoPresentesDia || post.vagasSimultaneas || 1
  );

  for (const folg of folguistas) {
    matrizStatus[folg.id] = [];
    let diasSeguidosFolguista = 0;
    let diasTrabSemanaSegDom = 0;

    for (let dia = 1; dia <= totalDiasMes; dia++) {
      const idx = dia - 1;
      const diaSemana = getWeekday(
        contract.anoCompetencia,
        contract.mesCompetencia,
        dia
      );
      if (diaSemana === 1) diasTrabSemanaSegDom = 0; // Reinicia na Segunda-feira

      const key = makeOverrideKey(post.id, folg.id, dia);
      const override = contract.overridesCalendario[key];

      if (override) {
        matrizStatus[folg.id].push({ status: override, isOverride: true });
        if (isStatusPresenteNoPosto(override)) {
          diasSeguidosFolguista++;
          diasTrabSemanaSegDom++;
        } else {
          diasSeguidosFolguista = 0;
        }
        continue;
      }

      const operaHoje = postoOperaNoDiaSemana(post, diaSemana);
      if (!operaHoje) {
        matrizStatus[folg.id].push({
          status: post.escala === "12x36" ? "F" : diaSemana === 0 ? "FD" : "F",
          isOverride: false,
        });
        diasSeguidosFolguista = 0;
        continue;
      }

      let presentesHoje = 0;
      for (const t of titulares) {
        if (isStatusPresenteNoPosto(matrizStatus[t.id][idx].status)) {
          presentesHoje++;
        }
      }

      const precisa = presentesHoje < titulares.length;
      const atingiuLimite =
        diasSeguidosFolguista >= maxDiasFolguista ||
        (ehEscala5x2 && diasTrabSemanaSegDom >= 5);

      if (precisa && !atingiuLimite) {
        matrizStatus[folg.id].push({ status: "COB", isOverride: false });
        diasSeguidosFolguista++;
        diasTrabSemanaSegDom++;
      } else {
        matrizStatus[folg.id].push({
          status: post.escala === "12x36" ? "F" : diaSemana === 0 ? "FD" : "F",
          isOverride: false,
        });
        diasSeguidosFolguista = 0;
      }
    }
  }

  // 3. Montar linhas dos colaboradores ativos
  const horarioPadraoLabel = `${shiftCalc.horaEntrada}–${shiftCalc.horaSaidaCalculada}`;
  const horarioSabadoLabel = shiftCalc.saidaSabadoCalculada
    ? `${shiftCalc.horaEntrada}–${shiftCalc.saidaSabadoCalculada}`
    : horarioPadraoLabel;

  const linhasColaboradores: EmployeeMonthlyRow[] = listaAtiva.map((emp) => {
    const celulas = matrizStatus[emp.id] || [];
    let totalDiasTrabalhados = 0;
    let totalFolgas = 0;
    let totalDomingosFolga = 0;
    let totalFaltas = 0;
    let totalAtestados = 0;
    let totalFerias = 0;
    let totalMinComputados = 0;
    let totalMinRelogio = 0;
    let totalMinNoturnos = 0;
    let seqAtual = 0;
    let maiorSeq = 0;

    const diasDetalhados = [];

    for (let dia = 1; dia <= totalDiasMes; dia++) {
      const idx = dia - 1;
      const diaSemana = getWeekday(
        contract.anoCompetencia,
        contract.mesCompetencia,
        dia
      );
      const cell = celulas[idx] || {
        status: "F" as DayCellStatus,
        isOverride: false,
      };
      const st = cell.status;

      let minComp = 0;
      let minRel = 0;
      let minNot = 0;
      let hLabel = "—";

      if (st === "T" || st === "COB") {
        totalDiasTrabalhados++;
        seqAtual++;
        maiorSeq = Math.max(maiorSeq, seqAtual);
        minComp =
          shiftCalc.cargaAlvoComputadaMin +
          shiftCalc.horasExtrasFictasPorTurnoMin;
        minRel = shiftCalc.tempoRelogioTrabalhadoMin;
        minNot = shiftCalc.minutosNoturnosRelogio;
        hLabel = horarioPadraoLabel;
      } else if (st === "TS") {
        totalDiasTrabalhados++;
        seqAtual++;
        maiorSeq = Math.max(maiorSeq, seqAtual);
        minComp = post.cargaSabadoAlvoMin || 240;
        minRel = post.cargaSabadoAlvoMin || 240;
        hLabel = horarioSabadoLabel;
      } else {
        seqAtual = 0;
        if (st === "F" || st === "FD") {
          totalFolgas++;
          if (diaSemana === 0) totalDomingosFolga++;
        } else if (st === "FA") {
          totalFaltas++;
        } else if (st === "AT") {
          totalAtestados++;
        } else if (st === "FE") {
          totalFerias++;
        }
      }

      totalMinComputados += minComp;
      totalMinRelogio += minRel;
      totalMinNoturnos += minNot;

      diasDetalhados.push({
        dia,
        diaSemana,
        status: st,
        isOverride: cell.isOverride,
        horarioLabel: hLabel,
        minutosComputados: minComp,
        minutosRelogio: minRel,
        minutosNoturnos: minNot,
      });
    }

    const alertasColaborador: string[] = [];
    if (ehEscala5x2 && maiorSeq > 5) {
      alertasColaborador.push(
        `${maiorSeq} dias seguidos trabalhados (Nova 5x2 permite máx. 5 dias seguidos).`
      );
    } else if (!ehEscala5x2 && maiorSeq > 6) {
      alertasColaborador.push(
        `${maiorSeq} dias seguidos trabalhados (limite máx. 6 dias).`
      );
    }
    if (post.escala !== "12x36" && totalDiasTrabalhados > 0 && totalDomingosFolga === 0) {
      alertasColaborador.push("Sem folga no domingo neste mês.");
    }

    return {
      employee: emp,
      postId: post.id,
      postName: post.nomePosto,
      dias: diasDetalhados,
      totalDiasTrabalhados,
      totalFolgas,
      totalDomingosFolga,
      totalFaltas,
      totalAtestados,
      totalFerias,
      totalHorasComputadasMes: Math.round((totalMinComputados / 60) * 10) / 10,
      totalHorasRelogioMes: Math.round((totalMinRelogio / 60) * 10) / 10,
      totalHorasNoturnasMes: Math.round((totalMinNoturnos / 60) * 10) / 10,
      maiorSequenciaDiasSemFolga: maiorSeq,
      alertasColaborador,
    };
  });

  // 4. Resumo de pessoas presentes por dia
  const coberturaDiaria: DailyPostCoverage[] = [];
  let totalTurnosDescobertosMes = 0;
  let turnosDescobertosPorFolga = 0;
  let turnosDescobertosPorFaltaAtestado = 0;

  for (let dia = 1; dia <= totalDiasMes; dia++) {
    const idx = dia - 1;
    const diaSemana = getWeekday(
      contract.anoCompetencia,
      contract.mesCompetencia,
      dia
    );
    const operaHoje = postoOperaNoDiaSemana(post, diaSemana);
    const metaPresentes = operaHoje ? metaAlvo : 0;

    let presentesEfetivos = 0;
    let folgasNoDia = 0;
    let faltasEAtestadosNoDia = 0;
    let coberturasExtrasNoDia = 0;

    for (const row of linhasColaboradores) {
      const st = row.dias[idx].status;
      if (st === "T" || st === "TS") {
        presentesEfetivos++;
      } else if (st === "COB") {
        presentesEfetivos++;
        coberturasExtrasNoDia++;
      } else if (st === "F" || st === "FD") {
        folgasNoDia++;
      } else if (st === "FA" || st === "AT" || st === "FE") {
        faltasEAtestadosNoDia++;
      }
    }

    const saldoCobertura = presentesEfetivos - metaPresentes;
    let statusCobertura: DailyPostCoverage["statusCobertura"] = "coberto";
    if (!operaHoje) {
      statusCobertura = presentesEfetivos > 0 ? "excedente" : "fechado";
    } else if (presentesEfetivos < metaPresentes) {
      statusCobertura = "descoberto";
      const deficit = metaPresentes - presentesEfetivos;
      totalTurnosDescobertosMes += deficit;
      const causadoPorFalta = Math.min(deficit, faltasEAtestadosNoDia);
      turnosDescobertosPorFaltaAtestado += causadoPorFalta;
      turnosDescobertosPorFolga += deficit - causadoPorFalta;
    }

    coberturaDiaria.push({
      dia,
      diaSemana,
      postoOperaNesteDia: operaHoje,
      metaPresentes,
      presentesEfetivos,
      folgasNoDia,
      faltasEAtestadosNoDia,
      coberturasExtrasNoDia,
      saldoCobertura,
      statusCobertura,
    });
  }

  return {
    post,
    shiftCalc,
    linhasColaboradores,
    coberturaDiaria,
    totalTurnosDescobertosMes,
    turnosDescobertosPorFolga,
    turnosDescobertosPorFaltaAtestado,
    custoCoberturaEstimadoMes:
      totalTurnosDescobertosMes * (contract.custoDiariaCobertura || 165),
    folguistasNecessariosSugeridos:
      totalTurnosDescobertosMes > 0
        ? Math.ceil(totalTurnosDescobertosMes / 20)
        : 0,
  };
}

export function aplicarPresetEscalaNoPosto(
  post: ContractPost,
  novaEscala: ContractPost["escala"]
): ContractPost {
  const preset = SCALE_PRESETS[novaEscala];
  const cargaSemanal = preset.cargaSemanalPadraoHoras;
  const { cargaDiariaMin, cargaSabadoMin } =
    converterCargaSemanalParaDiariaMin(
      cargaSemanal,
      novaEscala,
      preset.intervaloPadraoMin,
      post.modoIntervalo
    );
  const atualizado: ContractPost = {
    ...post,
    escala: novaEscala,
    cargaSemanalAlvoHoras: cargaSemanal,
    cargaDiariaAlvoMin: cargaDiariaMin,
    cargaSabadoAlvoMin: cargaSabadoMin,
    intervaloMin: preset.intervaloPadraoMin,
  };
  atualizado.colaboradores = sincronizarEquipeDoPosto(atualizado);
  return atualizado;
}
