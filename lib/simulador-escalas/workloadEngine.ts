import {
  ContractPost,
  PostOperationDays,
  ScaleType,
  ShiftCalculationResult,
  ShiftLegalAlert,
} from "@/types/simuladorEscalas";

export interface ScalePresetMeta {
  id: ScaleType;
  label: string;
  shortLabel: string;
  descricao: string;
  cargaSemanalPadraoHoras: number;
  diasTrabalhadosPorSemanaRef: number; // Divisor p/ converter Carga Semanal digitada (ex: 42) em Carga Diária
  cargaDiariaPadraoMin: number;
  cargaSabadoPadraoMin: number;
  intervaloPadraoMin: number;
  diasOperacaoSugerido: PostOperationDays;
  divisorMensalPadrao: number;
  fatorEfetivoPorVaga: number; // Sugestão de colaboradores por posição simultânea
}

export const SCALE_PRESETS: Record<ScaleType, ScalePresetMeta> = {
  "5x2_nova_42h": {
    id: "5x2_nova_42h",
    label: "5x2 Nova Regra (EC 141/2026 • 42h • 2 Folgas)",
    shortLabel: "5x2 (42h EC141)",
    descricao:
      "Vigente desde 16/12/2026: máx. 42h/sem (8h24/dia), 2 folgas semanais (juntas ou separadas) e divisor 210.",
    cargaSemanalPadraoHoras: 42,
    diasTrabalhadosPorSemanaRef: 5,
    cargaDiariaPadraoMin: 504, // 8h24
    cargaSabadoPadraoMin: 504,
    intervaloPadraoMin: 60,
    diasOperacaoSugerido: "seg_sex",
    divisorMensalPadrao: 210,
    fatorEfetivoPorVaga: 1.4,
  },
  "5x2_nova_40h": {
    id: "5x2_nova_40h",
    label: "5x2 Fase Final (Dez/2027 • 40h • 2 Folgas)",
    shortLabel: "5x2 (40h)",
    descricao:
      "2ª etapa da EC 141/2026 (a partir de 16/12/2027): teto de 40h/sem (8h00/dia), 2 folgas semanais e divisor 200.",
    cargaSemanalPadraoHoras: 40,
    diasTrabalhadosPorSemanaRef: 5,
    cargaDiariaPadraoMin: 480, // 8h00
    cargaSabadoPadraoMin: 480,
    intervaloPadraoMin: 60,
    diasOperacaoSugerido: "seg_sex",
    divisorMensalPadrao: 200,
    fatorEfetivoPorVaga: 1.4,
  },
  "12x36": {
    id: "12x36",
    label: "12x36 Plantão (Média 42h/sem)",
    shortLabel: "12x36",
    descricao:
      "Plantão de 12h (11h trab. + 1h int.) × 36h descanso. Média de 3,5 plantões/semana = 42h.",
    cargaSemanalPadraoHoras: 42,
    diasTrabalhadosPorSemanaRef: 3.5,
    cargaDiariaPadraoMin: 660,
    cargaSabadoPadraoMin: 660,
    intervaloPadraoMin: 60,
    diasOperacaoSugerido: "dom_dom",
    divisorMensalPadrao: 180,
    fatorEfetivoPorVaga: 2,
  },
  "4x2": {
    id: "4x2",
    label: "4x2 Revezamento (4 Trab × 2 Folgas)",
    shortLabel: "4x2",
    descricao: "4 dias trabalhados seguidos de 2 dias de descanso remunerado.",
    cargaSemanalPadraoHoras: 42,
    diasTrabalhadosPorSemanaRef: 4.6667,
    cargaDiariaPadraoMin: 540,
    cargaSabadoPadraoMin: 540,
    intervaloPadraoMin: 60,
    diasOperacaoSugerido: "dom_dom",
    divisorMensalPadrao: 210,
    fatorEfetivoPorVaga: 1.5,
  },
  parcial_30h: {
    id: "parcial_30h",
    label: "5x2 Parcial 30h (6h00/dia • Int. 15m)",
    shortLabel: "5x2 (30h)",
    descricao: "Turnos de 6h00 em 5 dias da semana (2 folgas) com intervalo de 15 min.",
    cargaSemanalPadraoHoras: 30,
    diasTrabalhadosPorSemanaRef: 5,
    cargaDiariaPadraoMin: 360,
    cargaSabadoPadraoMin: 360,
    intervaloPadraoMin: 15,
    diasOperacaoSugerido: "seg_sex",
    divisorMensalPadrao: 150,
    fatorEfetivoPorVaga: 1,
  },
  "5x2_44h": {
    id: "5x2_44h",
    label: "5x2 Legado 44h (8h48/dia • Pré-EC 141)",
    shortLabel: "5x2 (44h Leg.)",
    descricao: "Modelo antigo de 44h semanais (8h48/dia • divisor 220) para comparação com a nova regra.",
    cargaSemanalPadraoHoras: 44,
    diasTrabalhadosPorSemanaRef: 5,
    cargaDiariaPadraoMin: 528,
    cargaSabadoPadraoMin: 0,
    intervaloPadraoMin: 60,
    diasOperacaoSugerido: "seg_sex",
    divisorMensalPadrao: 220,
    fatorEfetivoPorVaga: 1,
  },
  "6x1_44h_igual": {
    id: "6x1_44h_igual",
    label: "6x1 Exceção CCT / Legado (1 Folga)",
    shortLabel: "6x1 (Exceção)",
    descricao: "Exige autorização excepcional em lei/CCT após a EC 141/2026 (divide carga por 6 dias).",
    cargaSemanalPadraoHoras: 42,
    diasTrabalhadosPorSemanaRef: 6,
    cargaDiariaPadraoMin: 420,
    cargaSabadoPadraoMin: 420,
    intervaloPadraoMin: 60,
    diasOperacaoSugerido: "dom_dom",
    divisorMensalPadrao: 210,
    fatorEfetivoPorVaga: 1.17,
  },
  "6x1_44h_8e4": {
    id: "6x1_44h_8e4",
    label: "6x1 Legado (Seg–Sex + Sáb 4h)",
    shortLabel: "6x1 (Sáb 4h)",
    descricao: "Modelo legado com turno curto de 4h aos sábados.",
    cargaSemanalPadraoHoras: 44,
    diasTrabalhadosPorSemanaRef: 6,
    cargaDiariaPadraoMin: 480,
    cargaSabadoPadraoMin: 240,
    intervaloPadraoMin: 60,
    diasOperacaoSugerido: "seg_sab",
    divisorMensalPadrao: 220,
    fatorEfetivoPorVaga: 1,
  },
  "5x1": {
    id: "5x1",
    label: "5x1 Exceção CCT (Ciclo 6 dias)",
    shortLabel: "5x1",
    descricao: "5 dias trabalhados × 1 folga (ciclo de 6 dias).",
    cargaSemanalPadraoHoras: 42,
    diasTrabalhadosPorSemanaRef: 5.8333,
    cargaDiariaPadraoMin: 432,
    cargaSabadoPadraoMin: 432,
    intervaloPadraoMin: 60,
    diasOperacaoSugerido: "dom_dom",
    divisorMensalPadrao: 210,
    fatorEfetivoPorVaga: 1.2,
  },
  parcial_36h: {
    id: "parcial_36h",
    label: "6x1 Parcial 36h (6h00/dia • Exceção)",
    shortLabel: "36h (6x1)",
    descricao: "6 dias de 6h00 (sujeito à regra de 2 folgas da EC 141/2026).",
    cargaSemanalPadraoHoras: 36,
    diasTrabalhadosPorSemanaRef: 6,
    cargaDiariaPadraoMin: 360,
    cargaSabadoPadraoMin: 360,
    intervaloPadraoMin: 15,
    diasOperacaoSugerido: "seg_sab",
    divisorMensalPadrao: 180,
    fatorEfetivoPorVaga: 1,
  },
  personalizada: {
    id: "personalizada",
    label: "Personalizada (Livre)",
    shortLabel: "Livre",
    descricao: "Carga horária semanal/diária livre.",
    cargaSemanalPadraoHoras: 42,
    diasTrabalhadosPorSemanaRef: 5,
    cargaDiariaPadraoMin: 504,
    cargaSabadoPadraoMin: 504,
    intervaloPadraoMin: 60,
    diasOperacaoSugerido: "seg_sex",
    divisorMensalPadrao: 210,
    fatorEfetivoPorVaga: 1,
  },
};

/**
 * Converte a Carga Horária Semanal digitada pelo usuário (ex: 42, 44, 40, 36)
 * na Carga Diária Alvo em minutos de acordo com a escala escolhida.
 */
export function converterCargaSemanalParaDiariaMin(
  cargaSemanalHoras: number,
  escala: ScaleType,
  intervaloMin: number,
  modoIntervalo: "gozado" | "indenizado"
): { cargaDiariaMin: number; cargaSabadoMin: number } {
  const hSem = Math.max(4, Number(cargaSemanalHoras) || 42);
  const totalMinSemana = hSem * 60;

  if (escala === "12x36") {
    // Na 12x36 são 3,5 plantões por semana (ex: 42h / 3,5 = 12h00 = 720 min de plantão bruto)
    // Se o intervalo é gozado dentro do plantão (padrão 12x36: 07h às 19h), desconta o intervalo da carga líquida p/ fechar 12h totais!
    const plantaoBrutoMin = Math.round(totalMinSemana / 3.5);
    const liquida =
      modoIntervalo === "gozado"
        ? Math.max(60, plantaoBrutoMin - intervaloMin)
        : plantaoBrutoMin;
    return { cargaDiariaMin: liquida, cargaSabadoMin: liquida };
  }

  if (escala === "6x1_44h_8e4") {
    const sabMin = Math.min(240, Math.round(totalMinSemana / 6));
    const segSexMin = Math.round((totalMinSemana - sabMin) / 5);
    return { cargaDiariaMin: segSexMin, cargaSabadoMin: sabMin };
  }

  if (
    escala === "5x2_nova_42h" ||
    escala === "5x2_nova_40h" ||
    escala === "5x2_44h" ||
    escala === "parcial_30h" ||
    escala === "personalizada"
  ) {
    const diaria = Math.round(totalMinSemana / 5);
    return { cargaDiariaMin: diaria, cargaSabadoMin: diaria };
  }

  if (escala === "5x1") {
    // Em 5x1, frequentemente o mercado divide a carga semanal base por 6 (ex: 44h -> 7h20; 42h -> 7h00)
    const diaria = Math.round(totalMinSemana / 6);
    return { cargaDiariaMin: diaria, cargaSabadoMin: diaria };
  }

  if (escala === "4x2") {
    const diaria = Math.round(totalMinSemana / (7 * (4 / 6)));
    return { cargaDiariaMin: diaria, cargaSabadoMin: diaria };
  }

  // Padrão 6x1 (42h / 6 = 7h00 = 420 min; 44h / 6 = 7h20 = 440 min; 36h / 6 = 6h00 = 360 min)
  const diaria = Math.round(totalMinSemana / 6);
  return { cargaDiariaMin: diaria, cargaSabadoMin: diaria };
}

// Fator exato da Hora Noturna Reduzida CLT Art. 73 §1º: 60 min / 52,5 min = 8 / 7
export const NIGHT_REDUCTION_FACTOR = 60 / 52.5; // 1.1428571428571428

export function parseHHMMToMinutes(hhmm: string): number {
  if (!hhmm || !hhmm.includes(":")) return 8 * 60;
  const [hStr, mStr] = hhmm.trim().split(":");
  const h = Math.max(0, Math.min(23, parseInt(hStr || "0", 10) || 0));
  const m = Math.max(0, Math.min(59, parseInt(mStr || "0", 10) || 0));
  return h * 60 + m;
}

export function formatMinutesToClock(totalMinutesFromMidnight: number): {
  hhmm: string;
  cruzaMeiaNoite: boolean;
} {
  const rounded = Math.round(totalMinutesFromMidnight);
  const cruzaMeiaNoite = rounded >= 1440;
  const normalized = ((rounded % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return {
    hhmm: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
    cruzaMeiaNoite,
  };
}

export function formatDurationHHMM(minutes: number): string {
  const sign = minutes < 0 ? "-" : "";
  const abs = Math.round(Math.abs(minutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatDurationHuman(minutes: number): string {
  const sign = minutes < 0 ? "-" : "";
  const abs = Math.round(Math.abs(minutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h === 0) return `${sign}${m}min`;
  if (m === 0) return `${sign}${h}h`;
  return `${sign}${h}h ${String(m).padStart(2, "0")}m`;
}

/**
 * Verifica se um instante contínuo (em minutos desde 00:00 do dia de entrada)
 * está dentro do período noturno urbano (22:00 às 05:00) ou em prorrogação Súmula 60 TST.
 */
function isNightMinute(
  absoluteMin: number,
  prorrogarPos05h: boolean,
  jaTrabalhouNoiteAntesDas05: boolean
): boolean {
  const minOfDay = ((Math.floor(absoluteMin) % 1440) + 1440) % 1440;
  const inStandardNight = minOfDay >= 22 * 60 || minOfDay < 5 * 60;
  if (inStandardNight) return true;

  // Prorrogação da hora noturna após 05:00 (Art. 73 §5º CLT / Súmula 60, II TST)
  if (prorrogarPos05h && jaTrabalhouNoiteAntesDas05 && minOfDay >= 5 * 60 && minOfDay < 12 * 60) {
    return true;
  }
  return false;
}

/**
 * Simula a jornada em passos de 0.25 minuto (15 segundos — divisor exato de 52m30s!)
 * para encontrar com precisão cirúrgica o horário de saída, intervalo, minutos noturnos e alertas CLT.
 */
export function calcularJornadaESaidaPosto(post: ContractPost): ShiftCalculationResult {
  const entradaMin = parseHHMMToMinutes(post.horaEntrada);
  const cargaAlvoMin = Math.max(30, post.cargaDiariaAlvoMin);
  const intervaloGozadoMin = post.modoIntervalo === "gozado" ? Math.max(0, post.intervaloMin) : 0;

  // Determinar início do intervalo
  let offsetInicioIntervaloRelogio: number | null = null;
  if (intervaloGozadoMin > 0 && post.inicioIntervaloManual && post.inicioIntervaloManual.includes(":")) {
    const manualMin = parseHHMMToMinutes(post.inicioIntervaloManual);
    offsetInicioIntervaloRelogio = (manualMin - entradaMin + 1440) % 1440;
  }

  const STEP = 0.25; // 15 segundos (exato para 52.5 min)
  let cursorAbsMin = entradaMin;
  let relogioTrabalhadoMin = 0;
  let computadoAcumuladoMin = 0;
  let noturnoRelogioMin = 0;
  let noturnoComputadoMin = 0;
  let intervaloRealizado = intervaloGozadoMin === 0;
  let absInicioIntervalo = entradaMin;
  let absFimIntervalo = entradaMin;
  let jaTrabalhouNoiteAntesDas05 = false;

  const usarFatorNaSaida =
    post.aplicarHoraReduzidaNoturna && post.modoCalculoNoturno === "ajustar_saida";

  // Limite de segurança de 24h (1440 min)
  let safetySteps = 0;
  const maxSteps = (24 * 60) / STEP;

  while (safetySteps < maxSteps) {
    // Checar critério de parada:
    // - Se "ajustar_saida": para assim que atingir cargaAlvoMin computada!
    // - Se "relogio_fixo": para assim que atingir cargaAlvoMin de RELÓGIO trabalhado!
    if (usarFatorNaSaida) {
      if (computadoAcumuladoMin >= cargaAlvoMin - 1e-6) break;
    } else {
      if (relogioTrabalhadoMin >= cargaAlvoMin - 1e-6) break;
    }

    // Gatilho de intervalo gozado:
    if (!intervaloRealizado) {
      const atingiuManual =
        offsetInicioIntervaloRelogio !== null &&
        cursorAbsMin - entradaMin >= offsetInicioIntervaloRelogio - 1e-6;
      const metadeAlvo = cargaAlvoMin / 2;
      const atingiuMeioAutomatico =
        offsetInicioIntervaloRelogio === null &&
        (usarFatorNaSaida
          ? computadoAcumuladoMin >= metadeAlvo - 1e-6
          : relogioTrabalhadoMin >= metadeAlvo - 1e-6);

      if (atingiuManual || atingiuMeioAutomatico) {
        absInicioIntervalo = cursorAbsMin;
        cursorAbsMin += intervaloGozadoMin;
        absFimIntervalo = cursorAbsMin;
        intervaloRealizado = true;
        continue;
      }
    }

    // Avaliar o passo de 15 segundos de trabalho efetivo
    const minOfDay = ((Math.floor(cursorAbsMin) % 1440) + 1440) % 1440;
    if (minOfDay >= 22 * 60 || minOfDay < 5 * 60) {
      jaTrabalhouNoiteAntesDas05 = true;
    }

    const ehNoturno = isNightMinute(
      cursorAbsMin,
      post.prorrogarHoraNoturnaPos05h,
      jaTrabalhouNoiteAntesDas05
    );

    const fatorPasso =
      ehNoturno && post.aplicarHoraReduzidaNoturna ? NIGHT_REDUCTION_FACTOR : 1;

    relogioTrabalhadoMin += STEP;
    computadoAcumuladoMin += STEP * fatorPasso;

    if (ehNoturno) {
      noturnoRelogioMin += STEP;
      noturnoComputadoMin += STEP * (post.aplicarHoraReduzidaNoturna ? NIGHT_REDUCTION_FACTOR : 1);
    }

    cursorAbsMin += STEP;
    safetySteps++;
  }

  // Caso o intervalo manual tenha sido colocado além do fim da jornada, garante aplicação se gozado
  if (!intervaloRealizado && intervaloGozadoMin > 0) {
    absInicioIntervalo = cursorAbsMin;
    cursorAbsMin += intervaloGozadoMin;
    absFimIntervalo = cursorAbsMin;
    intervaloRealizado = true;
  }

  const permanenciaTotalMin = cursorAbsMin - entradaMin;
  const saidaFormatada = formatMinutesToClock(cursorAbsMin);
  const inicioIntFmt = formatMinutesToClock(absInicioIntervalo);
  const fimIntFmt = formatMinutesToClock(absFimIntervalo);

  const ganhoHoraReduzidaMin = Math.max(0, noturnoComputadoMin - noturnoRelogioMin);
  const horasExtrasFictasPorTurnoMin =
    post.modoCalculoNoturno === "relogio_fixo" && post.aplicarHoraReduzidaNoturna
      ? Math.max(0, computadoAcumuladoMin - cargaAlvoMin)
      : 0;

  // Cálculo específico de Sábado para 6x1 (8h Seg-Sex + 4h Sábado)
  let saidaSabadoCalculada: string | undefined;
  let permanenciaSabadoMin: number | undefined;
  if (post.escala === "6x1_44h_8e4" && post.cargaSabadoAlvoMin > 0) {
    const intSabado = post.cargaSabadoAlvoMin > 240 ? 15 : 0; // Até 4h não exige intervalo CLT Art. 71
    permanenciaSabadoMin = post.cargaSabadoAlvoMin + intSabado;
    saidaSabadoCalculada = formatMinutesToClock(entradaMin + permanenciaSabadoMin).hhmm;
  }

  // Carga semanal estimada e recomendação de efetivo do posto
  const { cargaSemanalHoras, divisorMensal, efetivoSugerido } =
    calcularMetricasSemanaisEEfetivo(post, computadoAcumuladoMin);

  // Alertas Trabalhistas CLT
  const alertasTurno = gerarAlertasLegaisTurno(
    post,
    computadoAcumuladoMin,
    relogioTrabalhadoMin,
    permanenciaTotalMin,
    ganhoHoraReduzidaMin,
    horasExtrasFictasPorTurnoMin
  );

  return {
    horaEntrada: formatMinutesToClock(entradaMin).hhmm,
    horaSaidaCalculada: saidaFormatada.hhmm,
    cruzaMeiaNoite: saidaFormatada.cruzaMeiaNoite,
    inicioIntervaloEstimado: intervaloGozadoMin > 0 ? inicioIntFmt.hhmm : "—",
    fimIntervaloEstimado: intervaloGozadoMin > 0 ? fimIntFmt.hhmm : "—",
    cargaAlvoComputadaMin: Math.round(cargaAlvoMin),
    tempoRelogioTrabalhadoMin: Math.round(relogioTrabalhadoMin),
    tempoIntervaloGozadoMin: Math.round(intervaloGozadoMin),
    tempoPermanenciaTotalMin: Math.round(permanenciaTotalMin),
    minutosNoturnosRelogio: Math.round(noturnoRelogioMin),
    minutosNoturnosComputados: Math.round(noturnoComputadoMin),
    ganhoHoraReduzidaMin: Math.round(ganhoHoraReduzidaMin),
    horasExtrasFictasPorTurnoMin: Math.round(horasExtrasFictasPorTurnoMin),
    saidaSabadoCalculada,
    permanenciaSabadoMin,
    cargaSemanalComputadaHoras: cargaSemanalHoras,
    cargaMensalDivisorPadrao: divisorMensal,
    efetivoRecomendadoPosto: efetivoSugerido,
    alertasTurno,
  };
}

function calcularMetricasSemanaisEEfetivo(
  post: ContractPost,
  computadoDiaMin: number
): {
  cargaSemanalHoras: number;
  divisorMensal: number;
  efetivoSugerido: number;
} {
  const vagas = Math.max(1, post.vagasSimultaneas);
  const preset = SCALE_PRESETS[post.escala];
  let cargaSemanalMin = computadoDiaMin * 5;
  let efetivoSugerido = vagas;

  switch (post.escala) {
    case "5x2_nova_42h":
    case "5x2_nova_40h":
    case "5x2_44h":
    case "parcial_30h":
      cargaSemanalMin = computadoDiaMin * 5;
      efetivoSugerido =
        post.diasOperacao === "dom_dom"
          ? vagas + Math.max(1, Math.ceil((vagas * 2) / 5)) // 7 dias / 5 dias = 1.4x (cobre as 2 folgas semanais!)
          : post.diasOperacao === "seg_sab"
          ? vagas + Math.max(1, Math.ceil(vagas / 5))       // 6 dias / 5 dias = 1.2x (cobre a 2ª folga!)
          : vagas;
      break;
    case "6x1_44h_igual":
    case "parcial_36h":
      cargaSemanalMin = computadoDiaMin * 6;
      efetivoSugerido =
        post.diasOperacao === "dom_dom"
          ? vagas + Math.ceil(vagas / 6) // Ex: 1 vaga Dom-Dom precisa de titular + cobertura na folga
          : vagas;
      break;
    case "6x1_44h_8e4":
      cargaSemanalMin = computadoDiaMin * 5 + Math.max(0, post.cargaSabadoAlvoMin);
      efetivoSugerido = vagas;
      break;
    case "12x36":
      // Em média 3.5 plantões por semana
      cargaSemanalMin = computadoDiaMin * 3.5;
      efetivoSugerido = vagas * 2; // Turma A e Turma B para este turno de 12h
      break;
    case "5x1":
      cargaSemanalMin = computadoDiaMin * (7 * (5 / 6));
      efetivoSugerido = Math.ceil(vagas * (6 / 5));
      break;
    case "4x2":
      cargaSemanalMin = computadoDiaMin * (7 * (4 / 6));
      efetivoSugerido = Math.ceil(vagas * (6 / 4));
      break;
    default:
      cargaSemanalMin =
        post.diasOperacao === "seg_sex"
          ? computadoDiaMin * 5
          : computadoDiaMin * 6;
      efetivoSugerido =
        post.diasOperacao === "dom_dom" ? Math.ceil(vagas * 1.2) : vagas;
  }

  return {
    cargaSemanalHoras: Math.round((cargaSemanalMin / 60) * 100) / 100,
    divisorMensal: preset?.divisorMensalPadrao || 220,
    efetivoSugerido,
  };
}

function gerarAlertasLegaisTurno(
  post: ContractPost,
  computadoMin: number,
  relogioMin: number,
  permanenciaMin: number,
  ganhoNoturnoMin: number,
  extrasFictasMin: number
): ShiftLegalAlert[] {
  const alertas: ShiftLegalAlert[] = [];

  // 1. Intervalo Intrajornada (Art. 71 CLT)
  if (post.modoIntervalo === "indenizado") {
    alertas.push({
      nivel: "aviso",
      titulo: "Intervalo Intrajornada Indenizado (Art. 71 §4º CLT)",
      detalhe:
        "Sem parada de intervalo: a saída foi antecipada, porém exige pagamento indenizatório de intrajornada (+50% sobre o período suprimido).",
    });
  } else {
    if (computadoMin > 360 && post.intervaloMin < 60) {
      if (post.intervaloMin >= 30) {
        alertas.push({
          nivel: "aviso",
          titulo: `Intervalo Reduzido (${post.intervaloMin} min)`,
          detalhe:
            "Jornadas acima de 6h exigem mínimo de 1h (Art. 71 CLT), salvo autorização expressa em CCT/ACT para 30 min (Art. 611-A, III CLT).",
        });
      } else {
        alertas.push({
          nivel: "critico",
          titulo: "Risco Trabalhista: Intervalo Inferior ao Mínimo Legal",
          detalhe: `Jornada computada de ${formatDurationHuman(computadoMin)} exige no mínimo 60 min de intervalo intrajornada.`,
        });
      }
    } else if (computadoMin > 240 && computadoMin <= 360 && post.intervaloMin < 15) {
      alertas.push({
        nivel: "critico",
        titulo: "Intervalo Mínimo de 15 min Obrigatório",
        detalhe: "Jornadas entre 4h e 6h exigem pausa obrigatória de 15 minutos (Art. 71 §1º CLT).",
      });
    }
  }

  // 2. Explicação da Hora Noturna Reduzida
  if (ganhoNoturnoMin > 0 && post.modoCalculoNoturno === "ajustar_saida") {
    alertas.push({
      nivel: "ok",
      titulo: `Redução Noturna Aplicada na Saída (-${formatDurationHuman(ganhoNoturnoMin)} no relógio)`,
      detalhe: `Trabalha ${formatDurationHuman(relogioMin)} de relógio que equivalem a ${formatDurationHuman(computadoMin)} computados pela hora de 52m30s (Art. 73 §1º CLT).`,
    });
  } else if (extrasFictasMin > 0 && post.modoCalculoNoturno === "relogio_fixo") {
    alertas.push({
      nivel: "aviso",
      titulo: `Hora Ficta Noturna Excedente (+${formatDurationHuman(extrasFictasMin)}/turno)`,
      detalhe: `Mantendo saída fixa no relógio, a redução de 52m30s gera ${formatDurationHuman(computadoMin)} computados por plantão. Verifique pagamento da hora noturna reduzida na CCT.`,
    });
  }

  // 3. Limite diário CLT (Art. 58 e 59: 8h + 2h extras = 10h, exceto 12x36)
  if (post.escala !== "12x36" && computadoMin > 600) {
    alertas.push({
      nivel: "critico",
      titulo: "Jornada Diária Acima de 10h (Art. 59 CLT)",
      detalhe:
        "Fora do regime 12x36, a jornada diária (mesmo com compensação ou horas extras) não pode exceder 10h computadas.",
    });
  }

  // 4. Interjornada mínima de 11h entre dois turnos seguidos (Art. 66 CLT)
  if (post.escala !== "12x36" && 1440 - permanenciaMin < 11 * 60) {
    alertas.push({
      nivel: "critico",
      titulo: "Violação de Interjornada Mínima de 11h (Art. 66 CLT)",
      detalhe: `Permanência total de ${formatDurationHuman(permanenciaMin)} deixa menos de 11h de descanso até a entrada do dia seguinte.`,
    });
  }

  // 5. Conformidade Nova Regra 5x2 (EC 141/2026 - Teto 42h e 2 folgas semanais)
  if (post.cargaSemanalAlvoHoras > 42) {
    alertas.push({
      nivel: "aviso",
      titulo: `Acima do Teto de 42h da Nova Regra 5x2 (EC 141/2026)`,
      detalhe: `Desde 16/12/2026 o limite constitucional caiu de 44h para 42h semanais (divisor 210), caindo para 40h em dez/2027.`,
    });
  }
  if (
    post.escala === "6x1_44h_igual" ||
    post.escala === "6x1_44h_8e4" ||
    post.escala === "parcial_36h" ||
    post.escala === "5x1"
  ) {
    alertas.push({
      nivel: "aviso",
      titulo: "Escala com 1 Folga (Exige Exceção CCT — EC 141/2026)",
      detalhe:
        "A nova regra geral garante 2 folgas semanais (5x2). Escalas 6x1/5x1 só são válidas em exceções autorizadas em lei/CCT.",
    });
  }

  if (alertas.length === 0) {
    alertas.push({
      nivel: "ok",
      titulo: "Jornada 100% Conforme CLT",
      detalhe: "Carga horária, intervalo intrajornada e descanso interjornada de 11h respeitados.",
    });
  }

  return alertas;
}
