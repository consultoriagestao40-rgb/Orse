import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { ContractModel, PostMonthlySimulation } from "@/types/simuladorEscalas";
import {
  DIAS_SEMANA_CURTO,
  getDaysInMonth,
  getWeekday,
  MESES_ANO,
} from "@/lib/simulador-escalas/scheduleSimulatorEngine";
import { formatDurationHuman, SCALE_PRESETS } from "@/lib/simulador-escalas/workloadEngine";

function sanitizeFilename(text: string): string {
  return (text || "Escala")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function exportContractScaleToExcel(
  contract: ContractModel,
  simulations: PostMonthlySimulation[]
): void {
  const wb = XLSX.utils.book_new();
  const mesNome = MESES_ANO[contract.mesCompetencia - 1] || "Mes";
  const empresaHeader = (contract.nomeEmpresa || "SUA EMPRESA").toUpperCase();
  const totalDias = getDaysInMonth(
    contract.mesCompetencia,
    contract.anoCompetencia
  );

  // ABA 1: QUADRO DE POSTOS E HORÁRIOS GERADOS
  const ws1Rows: (string | number)[][] = [
    [
      `${empresaHeader} — QUADRO DE CARGA HORÁRIA E HORÁRIOS GERADOS (EC 141/2026 • NOVA 5x2)`,
    ],
    [
      `Contrato / Setor: ${contract.cliente}`,
      `Local / Unidade: ${contract.unidade}`,
      `Competência: ${mesNome}/${contract.anoCompetencia}`,
    ],
    [],
    [
      "Equipe / Turno",
      "Função",
      "Escala",
      "Funcionamento",
      "Qtd. Pessoas",
      "Folguista",
      "Carga Semanal (h)",
      "Horário Início",
      "Intervalo",
      "Hora Reduzida Noturna",
      "Abatimento Noturno",
      "HORA DE SAÍDA GERADA",
      "Trabalho Relógio/Dia",
      "Carga Computada/Dia",
    ],
  ];

  for (const sim of simulations) {
    const { post, shiftCalc } = sim;
    const preset = SCALE_PRESETS[post.escala];
    const funcDias =
      post.diasOperacao === "dom_dom"
        ? "Dom a Dom (7d)"
        : post.diasOperacao === "seg_sab"
        ? "Seg a Sáb (6d)"
        : "Seg a Sex (5d)";

    ws1Rows.push([
      post.nomePosto,
      post.funcao,
      preset.shortLabel,
      funcDias,
      sim.linhasColaboradores.length,
      post.incluirFolguistaAutomatico ? "SIM" : "NÃO",
      post.cargaSemanalAlvoHoras,
      shiftCalc.horaEntrada,
      shiftCalc.tempoIntervaloGozadoMin > 0
        ? `${formatDurationHuman(shiftCalc.tempoIntervaloGozadoMin)} (${shiftCalc.inicioIntervaloEstimado}-${shiftCalc.fimIntervaloEstimado})`
        : "Indenizado / 0m",
      post.aplicarHoraReduzidaNoturna ? "SIM (52m30s)" : "NÃO",
      shiftCalc.ganhoHoraReduzidaMin > 0
        ? `-${formatDurationHuman(shiftCalc.ganhoHoraReduzidaMin)}`
        : "0m",
      `${shiftCalc.horaSaidaCalculada}${shiftCalc.cruzaMeiaNoite ? " (+1d)" : ""}`,
      formatDurationHuman(shiftCalc.tempoRelogioTrabalhadoMin),
      formatDurationHuman(shiftCalc.cargaAlvoComputadaMin),
    ]);
  }

  const ws1 = XLSX.utils.aoa_to_sheet(ws1Rows);
  ws1["!cols"] = [
    { wch: 24 },
    { wch: 22 },
    { wch: 16 },
    { wch: 16 },
    { wch: 13 },
    { wch: 11 },
    { wch: 16 },
    { wch: 14 },
    { wch: 22 },
    { wch: 18 },
    { wch: 16 },
    { wch: 20 },
    { wch: 18 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, "1_Quadro_de_Horarios");

  // ABA 2: ESCALA MENSAL PRONTA
  const diasHeaders: string[] = [];
  for (let d = 1; d <= totalDias; d++) {
    const ds = getWeekday(contract.anoCompetencia, contract.mesCompetencia, d);
    diasHeaders.push(`${String(d).padStart(2, "0")}/${DIAS_SEMANA_CURTO[ds]}`);
  }

  const ws2Rows: (string | number)[][] = [
    [
      `${empresaHeader} — ESCALA MENSAL DE TRABALHO E FOLGAS • ${contract.cliente.toUpperCase()} (${mesNome.toUpperCase()}/${contract.anoCompetencia})`,
    ],
    [
      "Legenda: T = Trabalho | TS = Sábado Reduzido | F = Folga Semanal | FD = Folga Domingo | CB = Cobertura Folguista | FA = Falta | AT = Atestado | FE = Férias",
    ],
    [],
    [
      "Equipe / Turno",
      "Horário Gerado",
      "Colaborador",
      "Tipo",
      ...diasHeaders,
      "Dias Trab.",
      "Folgas",
      "Domingos",
      "Faltas/AT",
      "Horas Mês",
    ],
  ];

  for (const sim of simulations) {
    const { post, shiftCalc, linhasColaboradores, coberturaDiaria } = sim;
    const hTurno = `${shiftCalc.horaEntrada} às ${shiftCalc.horaSaidaCalculada}`;

    for (const row of linhasColaboradores) {
      ws2Rows.push([
        post.funcao || post.nomePosto,
        hTurno,
        row.employee.nome,
        row.employee.isFolguista ? "Folguista" : "Titular",
        ...row.dias.map((d) => (d.status === "COB" ? "CB" : d.status)),
        row.totalDiasTrabalhados,
        row.totalFolgas,
        row.totalDomingosFolga,
        row.totalFaltas + row.totalAtestados,
        row.totalHorasComputadasMes,
      ]);
    }

    ws2Rows.push([
      post.funcao || post.nomePosto,
      post.incluirFolguistaAutomatico ? "C/ Folguista" : "Sem Folguista",
      "TRABALHANDO NO DIA (PRESENTES)",
      "Resumo",
      ...coberturaDiaria.map((c) =>
        c.postoOperaNesteDia ? c.presentesEfetivos : "FECH"
      ),
      "",
      "",
      "",
      post.escala === "12x36"
        ? "12x36 OK"
        : linhasColaboradores.every((r) => r.totalDomingosFolga >= 1)
        ? "DOMINGOS OK"
        : "VERIFICAR",
      "",
    ]);
    ws2Rows.push([]);
  }

  const ws2 = XLSX.utils.aoa_to_sheet(ws2Rows);
  ws2["!cols"] = [
    { wch: 24 },
    { wch: 16 },
    { wch: 26 },
    { wch: 11 },
    ...Array.from({ length: totalDias }, () => ({ wch: 7 })),
    { wch: 10 },
    { wch: 9 },
    { wch: 10 },
    { wch: 11 },
    { wch: 11 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, "2_Escala_Mensal_Pronta");

  const filename = `Escala_${sanitizeFilename(contract.nomeEmpresa)}_${sanitizeFilename(contract.cliente)}_${mesNome}_${contract.anoCompetencia}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export function exportContractScaleToPdf(
  contract: ContractModel,
  simulations: PostMonthlySimulation[]
): void {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const mesNome = MESES_ANO[contract.mesCompetencia - 1] || "Mês";
  const empresaHeader = (contract.nomeEmpresa || "SUA EMPRESA").toUpperCase();
  const totalDias = getDaysInMonth(
    contract.mesCompetencia,
    contract.anoCompetencia
  );

  // CABEÇALHO CORPORATIVO PERSONALIZADO COM A EMPRESA DO COMPRADOR
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 297, 22, "F");

  doc.setTextColor(22, 196, 105); // SmartBid Emerald
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(
    `${empresaHeader} • QUADRO DE HORÁRIOS E ESCALA 5x2 (EC 141/2026)`,
    12,
    10
  );

  doc.setTextColor(226, 232, 240);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    `Contrato / Setor: ${contract.cliente} (${contract.unidade})   |   Competência: ${mesNome}/${contract.anoCompetencia}`,
    12,
    17
  );

  // TABELA 1: RESUMO DOS TURNOS E HORÁRIOS DE SAÍDA GERADOS
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("1. Quadro de Turnos, Carga Horária e Horário de Saída Calculado", 12, 29);

  autoTable(doc, {
    startY: 32,
    margin: { left: 12, right: 12 },
    head: [
      [
        "Equipe / Função",
        "Escala",
        "Carga Sem.",
        "Entrada",
        "Intervalo",
        "Red. Noturna",
        "SAÍDA GERADA",
        "Carga/Dia",
        "Equipe",
        "Folguista",
      ],
    ],
    body: simulations.map((sim) => {
      const { post, shiftCalc } = sim;
      return [
        post.funcao || post.nomePosto,
        SCALE_PRESETS[post.escala].shortLabel,
        `${post.cargaSemanalAlvoHoras}h`,
        shiftCalc.horaEntrada,
        shiftCalc.tempoIntervaloGozadoMin > 0
          ? `${formatDurationHuman(shiftCalc.tempoIntervaloGozadoMin)} (${shiftCalc.inicioIntervaloEstimado}-${shiftCalc.fimIntervaloEstimado})`
          : "Indenizado",
        post.aplicarHoraReduzidaNoturna && shiftCalc.ganhoHoraReduzidaMin > 0
          ? `SIM (-${formatDurationHuman(shiftCalc.ganhoHoraReduzidaMin)})`
          : post.aplicarHoraReduzidaNoturna
          ? "SIM"
          : "NÃO",
        `${shiftCalc.horaSaidaCalculada}${shiftCalc.cruzaMeiaNoite ? " (+1d)" : ""}`,
        formatDurationHuman(shiftCalc.cargaAlvoComputadaMin),
        `${sim.linhasColaboradores.length} pessoas`,
        post.incluirFolguistaAutomatico ? "SIM" : "NÃO",
      ];
    }),
    styles: { fontSize: 7.5, cellPadding: 2 },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
    columnStyles: {
      6: { fontStyle: "bold", textColor: [5, 150, 105] },
    },
  });

  const diasCols = Array.from({ length: totalDias }, (_, i) => {
    const d = i + 1;
    const ds = getWeekday(contract.anoCompetencia, contract.mesCompetencia, d);
    return `${String(d).padStart(2, "0")}\n${DIAS_SEMANA_CURTO[ds].charAt(0)}`;
  });

  for (const sim of simulations) {
    const lastY =
      (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
        ?.finalY || 45;

    if (lastY > 155) {
      doc.addPage();
    }

    const startPostY = lastY > 155 ? 16 : lastY + 7;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${sim.post.funcao || sim.post.nomePosto} • Horário: ${sim.shiftCalc.horaEntrada} às ${sim.shiftCalc.horaSaidaCalculada} (${sim.post.cargaSemanalAlvoHoras}h/sem • Int. ${sim.shiftCalc.tempoIntervaloGozadoMin}m)`,
      12,
      startPostY
    );

    const bodyRows = sim.linhasColaboradores.map((row) => [
      row.employee.nome,
      ...row.dias.map((d) => (d.status === "COB" ? "CB" : d.status)),
      String(row.totalDiasTrabalhados),
      String(row.totalFolgas),
      `${row.totalHorasComputadasMes}h`,
    ]);

    bodyRows.push([
      "TRABALHANDO NO DIA",
      ...sim.coberturaDiaria.map((c) =>
        c.postoOperaNesteDia ? String(c.presentesEfetivos) : "-"
      ),
      "",
      "",
      sim.post.escala === "12x36"
        ? "12x36"
        : sim.linhasColaboradores.every((r) => r.totalDomingosFolga >= 1)
        ? "DOM OK"
        : "-",
    ]);

    autoTable(doc, {
      startY: startPostY + 2.5,
      margin: { left: 10, right: 10 },
      head: [["Colaborador", ...diasCols, "Tr", "Fg", "Hrs"]],
      body: bodyRows,
      styles: {
        fontSize: 6.2,
        cellPadding: 1,
        halign: "center",
        lineWidth: 0.1,
        lineColor: [203, 213, 225],
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        fontSize: 6,
      },
      columnStyles: {
        0: { halign: "left", cellWidth: 38, fontStyle: "bold" },
      },
      didParseCell: (data) => {
        if (
          data.section === "body" &&
          data.column.index > 0 &&
          data.column.index <= totalDias
        ) {
          const val = String(data.cell.raw || "");
          if (val === "F" || val === "FD") {
            data.cell.styles.fillColor = [254, 243, 199];
            data.cell.styles.textColor = [146, 64, 14];
            data.cell.styles.fontStyle = "bold";
          } else if (val === "FA" || val === "AT") {
            data.cell.styles.fillColor = [254, 226, 226];
            data.cell.styles.textColor = [153, 27, 27];
            data.cell.styles.fontStyle = "bold";
          } else if (val === "CB") {
            data.cell.styles.fillColor = [224, 242, 254];
            data.cell.styles.textColor = [7, 89, 133];
            data.cell.styles.fontStyle = "bold";
          } else if (val === "T" || val === "TS") {
            data.cell.styles.fillColor = [236, 253, 245];
            data.cell.styles.textColor = [6, 95, 70];
          }
        }
        if (data.section === "body" && data.row.index === bodyRows.length - 1) {
          data.cell.styles.fillColor = [15, 23, 42];
          data.cell.styles.textColor = [255, 255, 255];
          data.cell.styles.fontStyle = "bold";
        }
      },
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Legenda: T = Trabalho | F = Folga | FD = Folga Domingo | CB = Cobertura Folguista | FA = Falta | AT = Atestado   •   SmartBid Hub • Página ${p}/${pageCount}`,
      12,
      204
    );
  }

  const filename = `Escala_${sanitizeFilename(contract.nomeEmpresa)}_${sanitizeFilename(contract.cliente)}_${mesNome}_${contract.anoCompetencia}.pdf`;
  doc.save(filename);
}
