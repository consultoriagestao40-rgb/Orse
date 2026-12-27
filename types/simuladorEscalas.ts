export type ScaleType =
  | "5x2_nova_42h"   // NOVA REGRA EC 141/2026: 5x2 máx 42h/sem (8h24/dia • 2 folgas/sem)
  | "5x2_nova_40h"   // TRANSIÇÃO Dez/2027: 5x2 máx 40h/sem (8h00/dia • 2 folgas/sem)
  | "12x36"          // Plantão 12h x 36h descanso (Média 42h/sem • apenas T ou F)
  | "4x2"            // 4 dias trabalho x 2 folgas
  | "parcial_30h"    // 5x2 parcial 30h/sem (6h00/dia • 2 folgas/sem)
  | "5x2_44h"        // Legado 5x2 44h (8h48/dia)
  | "6x1_44h_igual"  // Exceção CCT 6x1 (1 folga/sem)
  | "6x1_44h_8e4"    // Legado 6x1 (Seg-Sex + Sáb 4h)
  | "5x1"            // Exceção CCT 5x1
  | "parcial_36h"    // 6x1 36h
  | "personalizada"; // Livre

export type PostOperationDays =
  | "seg_sex"   // Opera Segunda a Sexta (Sáb e Dom todos folgam)
  | "seg_sab"   // Opera Segunda a Sábado (Dom todos folgam)
  | "dom_dom";  // Opera Domingo a Domingo (Revezamento nos dias escolhidos)

export type BreakMode = "gozado" | "indenizado";

export type NightCalcMode = "ajustar_saida" | "relogio_fixo";

export type DayCellStatus =
  | "T"   // Trabalho normal
  | "TS"  // Trabalho Sábado reduzido
  | "F"   // Folga semanal
  | "FD"  // Folga no Domingo
  | "FA"  // Falta
  | "AT"  // Atestado
  | "FE"  // Férias
  | "COB"; // Cobertura Folguista (somente quando folguista opcional = SIM)

export interface EmployeeSlotConfig {
  id: string;
  nome: string;
  turmaOuCicloOffset: number;
  segundaFolgaSemana?: number;
  domingoOffset: number;
  isFolguista?: boolean;
}

export interface ContractPost {
  id: string;
  nomePosto: string;
  funcao: string;
  qtdColaboradoresTitulares: number;
  minimoPresentesDia: number;
  vagasSimultaneas: number;
  diasOperacao: PostOperationDays;
  escala: ScaleType;

  // Programação Automática de Folgas da Equipe
  diasPermitidosFolga: number[]; // 0=Dom..6=Sáb (ex: [5, 6, 0] = Sex, Sáb, Dom)
  alternarDomingosMes: boolean;

  // Folguista Extra Opcional (DESLIGADO por padrão)
  incluirFolguistaAutomatico: boolean;

  // Variáveis de Jornada e Cálculo de Saída
  cargaSemanalAlvoHoras: number;
  horaEntrada: string;
  cargaDiariaAlvoMin: number;
  cargaSabadoAlvoMin: number;
  intervaloMin: number;
  modoIntervalo: BreakMode;
  inicioIntervaloManual?: string;

  // Hora Noturna Reduzida (52m30s)
  aplicarHoraReduzidaNoturna: boolean;
  prorrogarHoraNoturnaPos05h: boolean;
  modoCalculoNoturno: NightCalcMode;

  colaboradores: EmployeeSlotConfig[];
}

export interface ContractModel {
  id: string;
  codigoContrato: string;
  nomeEmpresa: string;   // Campo livre "Sua Empresa" que sai no cabeçalho do Excel e PDF!
  cliente: string;       // Nome do Contrato / Setor / Cliente
  unidade: string;       // Local / Filial / Setor
  cidadeUf: string;
  mesCompetencia: number;
  anoCompetencia: number;
  sindicatoCct: string;
  custoDiariaCobertura: number;
  observacoes: string;
  postos: ContractPost[];
  overridesCalendario: Record<string, DayCellStatus>;
}

export interface ShiftCalculationResult {
  horaEntrada: string;
  horaSaidaCalculada: string;
  cruzaMeiaNoite: boolean;
  inicioIntervaloEstimado: string;
  fimIntervaloEstimado: string;
  cargaAlvoComputadaMin: number;
  tempoRelogioTrabalhadoMin: number;
  tempoIntervaloGozadoMin: number;
  tempoPermanenciaTotalMin: number;
  minutosNoturnosRelogio: number;
  minutosNoturnosComputados: number;
  ganhoHoraReduzidaMin: number;
  horasExtrasFictasPorTurnoMin: number;
  saidaSabadoCalculada?: string;
  permanenciaSabadoMin?: number;
  cargaSemanalComputadaHoras: number;
  cargaMensalDivisorPadrao: number;
  efetivoRecomendadoPosto: number;
  alertasTurno: ShiftLegalAlert[];
}

export interface ShiftLegalAlert {
  nivel: "ok" | "aviso" | "critico";
  titulo: string;
  detalhe: string;
}

export interface EmployeeMonthlyRow {
  employee: EmployeeSlotConfig;
  postId: string;
  postName: string;
  dias: {
    dia: number;
    diaSemana: number;
    status: DayCellStatus;
    isOverride: boolean;
    horarioLabel: string;
    minutosComputados: number;
    minutosRelogio: number;
    minutosNoturnos: number;
  }[];
  totalDiasTrabalhados: number;
  totalFolgas: number;
  totalDomingosFolga: number;
  totalFaltas: number;
  totalAtestados: number;
  totalFerias: number;
  totalHorasComputadasMes: number;
  totalHorasRelogioMes: number;
  totalHorasNoturnasMes: number;
  maiorSequenciaDiasSemFolga: number;
  alertasColaborador: string[];
}

export interface DailyPostCoverage {
  dia: number;
  diaSemana: number;
  postoOperaNesteDia: boolean;
  metaPresentes: number;
  presentesEfetivos: number;
  folgasNoDia: number;
  faltasEAtestadosNoDia: number;
  coberturasExtrasNoDia: number;
  saldoCobertura: number;
  statusCobertura: "fechado" | "coberto" | "descoberto" | "excedente";
}

export interface PostMonthlySimulation {
  post: ContractPost;
  shiftCalc: ShiftCalculationResult;
  linhasColaboradores: EmployeeMonthlyRow[];
  coberturaDiaria: DailyPostCoverage[];
  totalTurnosDescobertosMes: number;
  turnosDescobertosPorFolga: number;
  turnosDescobertosPorFaltaAtestado: number;
  custoCoberturaEstimadoMes: number;
  folguistasNecessariosSugeridos: number;
}
