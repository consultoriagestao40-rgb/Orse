"use client";

import React, { useState } from "react";
import {
  ContractModel,
  ContractPost,
  DayCellStatus,
  PostMonthlySimulation,
} from "@/types/simuladorEscalas";
import {
  DIAS_SEMANA_CURTO,
  getDaysInMonth,
  getWeekday,
  MESES_ANO,
} from "@/lib/simulador-escalas/scheduleSimulatorEngine";
import { SCALE_PRESETS } from "@/lib/simulador-escalas/workloadEngine";
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";

type ClickActionMode = "TOGGLE_TF" | "FA" | "AT" | "ERASE";

interface MonthlyScaleSimulatorTabProps {
  contract: ContractModel;
  simulations: PostMonthlySimulation[];
  onSetCellOverride: (
    postId: string,
    empId: string,
    dia: number,
    novoStatus: DayCellStatus | null
  ) => void;
  onUpdatePost: (
    postId: string,
    updater: (prev: ContractPost) => ContractPost
  ) => void;
  onClearAllOverrides: () => void;
}

const CELL_STYLES: Record<
  DayCellStatus,
  { bg: string; text: string; label: string; title: string }
> = {
  T: {
    bg: "bg-white hover:bg-slate-100",
    text: "text-slate-600 font-medium",
    label: "T",
    title: "Trabalhando",
  },
  TS: {
    bg: "bg-teal-50 hover:bg-teal-100",
    text: "text-teal-900 font-bold",
    label: "TS",
    title: "Sábado Reduzido",
  },
  F: {
    bg: "bg-amber-200/80 hover:bg-amber-300",
    text: "text-amber-950 font-extrabold",
    label: "F",
    title: "Folga Programada",
  },
  FD: {
    bg: "bg-orange-500 hover:bg-orange-600",
    text: "text-white font-extrabold",
    label: "FD",
    title: "Folga no Domingo",
  },
  COB: {
    bg: "bg-sky-100 hover:bg-sky-200",
    text: "text-sky-900 font-extrabold",
    label: "CB",
    title: "Cobertura Folguista",
  },
  FA: {
    bg: "bg-red-500 hover:bg-red-600",
    text: "text-white font-extrabold",
    label: "FA",
    title: "Falta",
  },
  AT: {
    bg: "bg-rose-200 hover:bg-rose-300",
    text: "text-rose-950 font-extrabold",
    label: "AT",
    title: "Atestado",
  },
  FE: {
    bg: "bg-purple-200 hover:bg-purple-300",
    text: "text-purple-950 font-extrabold",
    label: "FE",
    title: "Férias",
  },
};

export function MonthlyScaleSimulatorTab({
  contract,
  simulations,
  onSetCellOverride,
  onUpdatePost,
  onClearAllOverrides,
}: MonthlyScaleSimulatorTabProps) {
  const [clickMode, setClickMode] = useState<ClickActionMode>("TOGGLE_TF");

  const totalDiasMes = getDaysInMonth(
    contract.mesCompetencia,
    contract.anoCompetencia
  );
  const diasArray = Array.from({ length: totalDiasMes }, (_, i) => i + 1);
  const totalOverrides = Object.keys(contract.overridesCalendario).length;

  const handleCellClick = (
    post: ContractPost,
    empId: string,
    dia: number,
    diaSemana: number,
    statusAtual: DayCellStatus
  ) => {
    if (clickMode === "ERASE") {
      onSetCellOverride(post.id, empId, dia, null);
      return;
    }
    if (clickMode === "FA" || clickMode === "AT") {
      onSetCellOverride(
        post.id,
        empId,
        dia,
        statusAtual === clickMode ? null : clickMode
      );
      return;
    }
    // TOGGLE_TF: alterna Trabalho <-> Folga (na 12x36 nunca usa FD, apenas T ou F!)
    if (statusAtual === "T" || statusAtual === "TS" || statusAtual === "COB") {
      const codigoFolga: DayCellStatus =
        post.escala === "12x36" ? "F" : diaSemana === 0 ? "FD" : "F";
      onSetCellOverride(post.id, empId, dia, codigoFolga);
    } else if (statusAtual === "F" || statusAtual === "FD") {
      onSetCellOverride(post.id, empId, dia, "T");
    } else {
      onSetCellOverride(post.id, empId, dia, null);
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
      {/* BARRA SIMPLES E LIMPA DA ESCALA */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
            2. Escala Mensal Pronta — {MESES_ANO[contract.mesCompetencia - 1]} /{" "}
            {contract.anoCompetencia}
          </span>
          <span className="hidden text-[11px] text-slate-500 sm:inline">
            • Clique em qualquer dia se quiser ajustar manualmente:
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "TOGGLE_TF", label: "Clicar: Trocar Trab ↔ Folga" },
              { id: "FA", label: "Lançar Falta [FA]" },
              { id: "AT", label: "Lançar Atestado [AT]" },
              { id: "ERASE", label: "Voltar Automático" },
            ] as { id: ClickActionMode; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setClickMode(m.id)}
              className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition ${
                clickMode === m.id
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {m.label}
            </button>
          ))}

          {totalOverrides > 0 && (
            <button
              type="button"
              onClick={onClearAllOverrides}
              className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
            >
              <RotateCcw className="h-3 w-3" />
              Zerar Ajustes Manuais ({totalOverrides})
            </button>
          )}
        </div>
      </div>

      {/* TABELA ÚNICA E LIMPA DA ESCALA */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="sticky left-0 z-20 min-w-[190px] border-r border-slate-300 bg-slate-100 px-3 py-2 text-left text-xs font-bold">
                Colaborador (clique p/ editar nome)
              </th>
              {diasArray.map((dia) => {
                const ds = getWeekday(
                  contract.anoCompetencia,
                  contract.mesCompetencia,
                  dia
                );
                const isDom = ds === 0;
                const isSab = ds === 6;
                const isSex = ds === 5;
                return (
                  <th
                    key={dia}
                    className={`min-w-[28px] border-r border-slate-200 px-0.5 py-1.5 text-center font-mono leading-tight ${
                      isDom
                        ? "bg-orange-100 text-orange-950"
                        : isSab || isSex
                        ? "bg-amber-50 text-amber-950"
                        : ""
                    }`}
                  >
                    <div className="text-[11px] font-extrabold">
                      {String(dia).padStart(2, "0")}
                    </div>
                    <div className="text-[9px] font-bold uppercase opacity-75">
                      {DIAS_SEMANA_CURTO[ds]}
                    </div>
                  </th>
                );
              })}
              <th className="w-11 border-r border-slate-200 bg-slate-100 px-1.5 text-center text-[11px] font-bold">
                Trab
              </th>
              <th className="w-11 border-r border-slate-200 bg-amber-50 px-1.5 text-center text-[11px] font-bold text-amber-950">
                Folgas
              </th>
              <th className="w-12 border-r border-slate-200 bg-orange-100/80 px-1.5 text-center text-[11px] font-extrabold text-orange-950">
                Dom
              </th>
              <th className="w-14 bg-slate-100 px-1.5 text-center text-[11px] font-bold">
                Horas
              </th>
            </tr>
          </thead>

          <tbody>
            {simulations.map((sim) => {
              const { post, shiftCalc, linhasColaboradores, coberturaDiaria } =
                sim;
              const preset = SCALE_PRESETS[post.escala];
              const diasFolgaNomes = (
                post.diasPermitidosFolga?.length
                  ? post.diasPermitidosFolga
                  : [5, 6, 0]
              )
                .map((d) => DIAS_SEMANA_CURTO[d])
                .join(", ");

              return (
                <React.Fragment key={post.id}>
                  {/* FAIXA RESUMO DA EQUIPE / TURNO */}
                  <tr className="border-y border-slate-800 bg-slate-900 text-white">
                    <td
                      colSpan={totalDiasMes + 5}
                      className="px-3 py-1.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <strong className="font-bold text-white">
                            {post.funcao || post.nomePosto}
                          </strong>
                          <span className="rounded bg-[#16C469]/20 border border-[#16C469]/40 px-2 py-0.5 font-mono text-[11px] font-bold text-[#34d399]">
                            Horário: {shiftCalc.horaEntrada} às{" "}
                            {shiftCalc.horaSaidaCalculada}
                            {shiftCalc.cruzaMeiaNoite ? " (+1d)" : ""} • Int.{" "}
                            {shiftCalc.tempoIntervaloGozadoMin}m
                          </span>
                          <span className="font-mono text-[11px] text-slate-300">
                            {preset.shortLabel} • {post.cargaSemanalAlvoHoras}h/sem •{" "}
                            {post.incluirFolguistaAutomatico
                              ? "Com Folguista"
                              : "Sem Folguista"}
                          </span>
                        </div>

                        <span className="text-[11px] text-amber-300 font-semibold">
                          {post.escala === "12x36"
                            ? "Revezamento 12x36 (T / F • DSR já incluso nas 36h)"
                            : `Folgas em: ${diasFolgaNomes} ${
                                post.alternarDomingosMes
                                  ? "(Alternando Domingos)"
                                  : "(Fixo)"
                              }`}
                        </span>
                      </div>
                    </td>
                  </tr>

                  {/* LINHAS DOS COLABORADORES DA EQUIPE */}
                  {linhasColaboradores.map((row) => {
                    const emp = row.employee;
                    return (
                      <tr
                        key={emp.id}
                        className="border-b border-slate-200 hover:bg-slate-50/60"
                      >
                        {/* NOME EDITÁVEL DIRETO NA LINHA */}
                        <td className="sticky left-0 z-10 border-r border-slate-300 bg-white px-3 py-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <input
                              type="text"
                              value={emp.nome}
                              onChange={(e) =>
                                onUpdatePost(post.id, (p) => ({
                                  ...p,
                                  colaboradores: p.colaboradores.map((c) =>
                                    c.id === emp.id
                                      ? { ...c, nome: e.target.value }
                                      : c
                                  ),
                                }))
                              }
                              className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-xs font-bold text-slate-900 hover:border-slate-300 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                            {row.alertasColaborador.length > 0 && (
                              <span
                                title={row.alertasColaborador.join(" | ")}
                                className="text-amber-500"
                              >
                                <AlertTriangle className="h-3.5 w-3.5" />
                              </span>
                            )}
                          </div>
                        </td>

                        {/* DIAS 01..31 */}
                        {row.dias.map((cel) => {
                          const st = CELL_STYLES[cel.status];
                          return (
                            <td
                              key={cel.dia}
                              onClick={() =>
                                handleCellClick(
                                  post,
                                  emp.id,
                                  cel.dia,
                                  cel.diaSemana,
                                  cel.status
                                )
                              }
                              title={`Dia ${cel.dia} (${
                                DIAS_SEMANA_CURTO[cel.diaSemana]
                              }) • ${st.title}${
                                cel.horarioLabel !== "—"
                                  ? ` (${cel.horarioLabel})`
                                  : ""
                              }`}
                              className={`h-8 cursor-pointer select-none border-r border-slate-200 p-0.5 text-center font-mono text-[11px] transition ${st.bg} ${st.text}`}
                            >
                              <div className="relative flex h-7 items-center justify-center rounded-sm">
                                {st.label}
                                {cel.isOverride && (
                                  <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-slate-950" />
                                )}
                              </div>
                            </td>
                          );
                        })}

                        {/* TOTAIS CLAROS À DIREITA */}
                        <td className="border-r border-slate-200 bg-slate-50 text-center font-mono text-xs font-bold text-slate-800">
                          {row.totalDiasTrabalhados}
                        </td>
                        <td className="border-r border-slate-200 bg-amber-50/70 text-center font-mono text-xs font-extrabold text-amber-950">
                          {row.totalFolgas}
                        </td>
                        <td className="border-r border-slate-200 bg-orange-50 text-center font-mono text-xs font-extrabold text-orange-900">
                          <span className="inline-flex items-center gap-0.5">
                            {row.totalDomingosFolga}
                            {row.totalDomingosFolga >= 1 && (
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            )}
                          </span>
                        </td>
                        <td className="bg-slate-50 text-center font-mono text-xs font-bold text-emerald-800">
                          {row.totalHorasComputadasMes}h
                        </td>
                      </tr>
                    );
                  })}

                  {/* LINHA FINAL SIMPLES: QUANTAS PESSOAS ESTÃO TRABALHANDO EM CADA DIA */}
                  <tr className="border-b-2 border-slate-300 bg-slate-100 text-[11px]">
                    <td className="sticky left-0 z-10 border-r border-slate-300 bg-slate-100 px-3 py-1.5 font-bold text-slate-700">
                      Trabalhando no Dia (Presentes)
                    </td>
                    {coberturaDiaria.map((cov) => {
                      if (!cov.postoOperaNesteDia) {
                        return (
                          <td
                            key={cov.dia}
                            className="border-r border-slate-200 text-center font-mono text-slate-400"
                          >
                            –
                          </td>
                        );
                      }
                      const zerado = cov.presentesEfetivos === 0;
                      return (
                        <td
                          key={cov.dia}
                          className={`border-r border-slate-200 text-center font-mono font-bold ${
                            zerado
                              ? "bg-red-600 text-white"
                              : "text-emerald-800"
                          }`}
                        >
                          {cov.presentesEfetivos}
                        </td>
                      );
                    })}
                    <td
                      colSpan={4}
                      className="px-2 text-center font-mono text-[11px] font-bold text-emerald-800"
                    >
                      {post.escala === "12x36"
                        ? "12x36 OK"
                        : linhasColaboradores.every(
                            (r) => r.totalDomingosFolga >= 1
                          )
                        ? "Todos c/ Dom OK"
                        : "Verificar Dom"}
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* LEGENDA SUPER ENXUTA */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            <b className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-slate-700">
              T
            </b>{" "}
            Trabalhando
          </span>
          <span>
            <b className="rounded bg-amber-200 px-1.5 py-0.5 font-mono text-amber-950">
              F
            </b>{" "}
            Folga Semanal (Sex/Sáb)
          </span>
          <span>
            <b className="rounded bg-orange-500 px-1.5 py-0.5 font-mono text-white">
              FD
            </b>{" "}
            Folga no Domingo
          </span>
          <span>
            <b className="rounded bg-red-500 px-1.5 py-0.5 font-mono text-white">
              FA
            </b>{" "}
            Falta
          </span>
          <span>
            <b className="rounded bg-rose-200 px-1.5 py-0.5 font-mono text-rose-950">
              AT
            </b>{" "}
            Atestado
          </span>
        </div>
        <span className="text-slate-500">
          Coluna <b>Dom</b> confirma quantos domingos cada colaborador folgou no mês
        </span>
      </div>
    </div>
  );
}
