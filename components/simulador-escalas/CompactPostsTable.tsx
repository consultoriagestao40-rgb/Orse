"use client";

import React from "react";
import {
  ContractModel,
  ContractPost,
  PostOperationDays,
  ScaleType,
} from "@/types/simuladorEscalas";
import {
  calcularJornadaESaidaPosto,
  converterCargaSemanalParaDiariaMin,
  formatDurationHHMM,
  formatDurationHuman,
  parseHHMMToMinutes,
  SCALE_PRESETS,
} from "@/lib/simulador-escalas/workloadEngine";
import {
  ORDEM_SEG_A_DOM,
  sincronizarEquipeDoPosto,
} from "@/lib/simulador-escalas/scheduleSimulatorEngine";
import {
  CalendarCheck,
  Copy,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

interface CompactPostsTableProps {
  contract: ContractModel;
  onUpdatePost: (
    postId: string,
    updater: (prev: ContractPost) => ContractPost
  ) => void;
  onAddPost: (template?: Partial<ContractPost>) => void;
  onDuplicatePost: (postId: string) => void;
  onRemovePost: (postId: string) => void;
}

export function CompactPostsTable({
  contract,
  onUpdatePost,
  onAddPost,
  onDuplicatePost,
  onRemovePost,
}: CompactPostsTableProps) {
  const handleCargaSemanalChange = (
    post: ContractPost,
    novaCargaSemanal: number
  ) => {
    const { cargaDiariaMin, cargaSabadoMin } =
      converterCargaSemanalParaDiariaMin(
        novaCargaSemanal,
        post.escala,
        post.intervaloMin,
        post.modoIntervalo
      );
    onUpdatePost(post.id, (prev) => ({
      ...prev,
      cargaSemanalAlvoHoras: novaCargaSemanal,
      cargaDiariaAlvoMin: cargaDiariaMin,
      cargaSabadoAlvoMin: cargaSabadoMin,
    }));
  };

  const handleEscalaChange = (post: ContractPost, novaEscala: ScaleType) => {
    const preset = SCALE_PRESETS[novaEscala];
    const cargaSem = preset.cargaSemanalPadraoHoras;
    const { cargaDiariaMin, cargaSabadoMin } =
      converterCargaSemanalParaDiariaMin(
        cargaSem,
        novaEscala,
        preset.intervaloPadraoMin,
        post.modoIntervalo
      );
    onUpdatePost(post.id, (prev) => {
      const next: ContractPost = {
        ...prev,
        escala: novaEscala,
        intervaloMin: preset.intervaloPadraoMin,
        cargaSemanalAlvoHoras: cargaSem,
        cargaDiariaAlvoMin: cargaDiariaMin,
        cargaSabadoAlvoMin: cargaSabadoMin,
      };
      next.colaboradores = sincronizarEquipeDoPosto(next);
      return next;
    });
  };

  const handleToggleDiaFolga = (post: ContractPost, jsDay: number) => {
    const atuais = post.diasPermitidosFolga?.length
      ? post.diasPermitidosFolga
      : [5, 6, 0];
    const jaTem = atuais.includes(jsDay);
    let novos: number[];
    if (jaTem) {
      if (atuais.length <= 1) return; // Mantém ao menos 1 dia selecionado
      novos = atuais.filter((d) => d !== jsDay);
    } else {
      novos = [...atuais, jsDay];
    }
    onUpdatePost(post.id, (p) => ({
      ...p,
      diasPermitidosFolga: novos,
    }));
  };

  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
      {/* CABEÇALHO SIMPLES E DIRETO */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
            1. Jornada, Horário de Saída & Programação das Folgas
          </span>
          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
            Nova 5x2 (EC 141/2026)
          </span>
        </div>

        <button
          type="button"
          onClick={() => onAddPost()}
          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
        >
          <Plus className="h-3.5 w-3.5 text-emerald-600" />+ Adicionar Outro Turno/Equipe
        </button>
      </div>

      {/* LISTA DE EQUIPES / TURNOS (POR PADRÃO APENAS 1 BLOCO ÚNICO E LIMPO!) */}
      <div className="divide-y-2 divide-slate-200">
        {contract.postos.map((post) => {
          const calc = calcularJornadaESaidaPosto(post);
          const diasFolgaAtivos = post.diasPermitidosFolga?.length
            ? post.diasPermitidosFolga
            : [5, 6, 0];
          const ehNoturno =
            calc.minutosNoturnosRelogio > 0 ||
            parseHHMMToMinutes(post.horaEntrada) >= 18 * 60 ||
            parseHHMMToMinutes(post.horaEntrada) < 5 * 60;

          return (
            <div key={post.id} className="p-3 space-y-2.5">
              {/* LINHA 1: VARIÁVEIS DE CARGA HORÁRIA E HORA DE SAÍDA */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-tight text-slate-500">
                      <th className="min-w-[165px] pb-1.5 text-left">
                        Equipe / Função
                      </th>
                      <th className="w-24 pb-1.5 text-center text-slate-800">
                        Qtd. Pessoas
                      </th>
                      <th className="w-28 pb-1.5 text-center">
                        Tem Folguista?
                      </th>
                      <th className="min-w-[145px] pb-1.5 text-left">
                        Escala
                      </th>
                      <th className="w-20 pb-1.5 text-center text-emerald-800">
                        Carga Sem.
                      </th>
                      <th className="w-20 pb-1.5 text-center">Carga/Dia</th>
                      <th className="w-24 pb-1.5 text-center">Início</th>
                      <th className="w-24 pb-1.5 text-center">Intervalo</th>
                      <th className="w-24 pb-1.5 text-center">Red. Noturna</th>
                      <th className="min-w-[145px] pb-1.5 text-center text-emerald-700">
                        Hora que Precisa Sair
                      </th>
                      {contract.postos.length > 1 && (
                        <th className="w-14 pb-1.5 text-center">Ações</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {/* EQUIPE / FUNÇÃO */}
                      <td className="pr-2 pt-1.5">
                        <input
                          type="text"
                          value={post.funcao}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdatePost(post.id, (p) => ({
                              ...p,
                              funcao: val,
                              nomePosto: val || p.nomePosto,
                            }));
                          }}
                          placeholder="Ex: ASG Noturno"
                          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
                        />
                      </td>

                      {/* QTD PESSOAS NA EQUIPE (UM ÚNICO BLOCO!) */}
                      <td className="px-1.5 pt-1.5 text-center">
                        <input
                          type="number"
                          min={1}
                          max={40}
                          value={post.qtdColaboradoresTitulares || 3}
                          onChange={(e) => {
                            const qtd = Math.max(
                              1,
                              parseInt(e.target.value, 10) || 1
                            );
                            onUpdatePost(post.id, (p) => {
                              const next: ContractPost = {
                                ...p,
                                qtdColaboradoresTitulares: qtd,
                              };
                              next.colaboradores = sincronizarEquipeDoPosto(next);
                              return next;
                            });
                          }}
                          className="w-16 rounded border-2 border-slate-400 bg-white px-2 py-1 text-center font-mono text-sm font-extrabold text-slate-900 focus:border-emerald-600 focus:outline-none"
                        />
                      </td>

                      {/* TEM FOLGUISTA? (PADRÃO: NÃO!) */}
                      <td className="px-1.5 pt-1.5 text-center">
                        <div className="inline-flex rounded border border-slate-300 bg-slate-100 p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePost(post.id, (p) => {
                                const next: ContractPost = {
                                  ...p,
                                  incluirFolguistaAutomatico: false,
                                };
                                next.colaboradores =
                                  sincronizarEquipeDoPosto(next);
                                return next;
                              })
                            }
                            className={`rounded px-2 py-1 text-[11px] font-extrabold transition ${
                              !post.incluirFolguistaAutomatico
                                ? "bg-slate-900 text-white shadow-sm"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            NÃO
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePost(post.id, (p) => {
                                const next: ContractPost = {
                                  ...p,
                                  incluirFolguistaAutomatico: true,
                                };
                                next.colaboradores =
                                  sincronizarEquipeDoPosto(next);
                                return next;
                              })
                            }
                            className={`rounded px-2 py-1 text-[11px] font-extrabold transition ${
                              post.incluirFolguistaAutomatico
                                ? "bg-sky-600 text-white shadow-sm"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            SIM
                          </button>
                        </div>
                      </td>

                      {/* ESCALA */}
                      <td className="px-1.5 pt-1.5">
                        <select
                          value={post.escala}
                          onChange={(e) =>
                            handleEscalaChange(
                              post,
                              e.target.value as ScaleType
                            )
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
                        >
                          {Object.values(SCALE_PRESETS).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.shortLabel}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* CARGA HORÁRIA SEMANAL */}
                      <td className="px-1.5 pt-1.5 text-center">
                        <div className="inline-flex items-center rounded border-2 border-emerald-500 bg-emerald-50/40 px-1.5 py-1">
                          <input
                            type="number"
                            step="0.5"
                            min={6}
                            max={60}
                            value={post.cargaSemanalAlvoHoras}
                            onChange={(e) =>
                              handleCargaSemanalChange(
                                post,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="w-11 bg-transparent text-center font-mono text-sm font-extrabold text-slate-900 focus:outline-none"
                          />
                          <span className="font-mono text-[10px] font-bold text-emerald-700">
                            h
                          </span>
                        </div>
                      </td>

                      {/* CARGA / DIA */}
                      <td className="px-1.5 pt-1.5 text-center">
                        <input
                          type="time"
                          value={formatDurationHHMM(post.cargaDiariaAlvoMin)}
                          onChange={(e) =>
                            onUpdatePost(post.id, (p) => ({
                              ...p,
                              cargaDiariaAlvoMin: Math.max(
                                30,
                                parseHHMMToMinutes(e.target.value)
                              ),
                            }))
                          }
                          className="w-[76px] rounded border border-slate-200 bg-slate-50 px-1.5 py-1.5 text-center font-mono text-xs font-semibold text-slate-700"
                        />
                      </td>

                      {/* HORÁRIO INÍCIO */}
                      <td className="px-1.5 pt-1.5 text-center">
                        <input
                          type="time"
                          value={post.horaEntrada}
                          onChange={(e) =>
                            onUpdatePost(post.id, (p) => ({
                              ...p,
                              horaEntrada: e.target.value,
                            }))
                          }
                          className="w-[82px] rounded border border-slate-300 bg-white px-1.5 py-1.5 text-center font-mono text-xs font-extrabold text-slate-900"
                        />
                      </td>

                      {/* INTERVALO */}
                      <td className="px-1.5 pt-1.5 text-center">
                        <select
                          value={String(post.intervaloMin)}
                          onChange={(e) => {
                            const novoInt = parseInt(e.target.value, 10);
                            onUpdatePost(post.id, (p) => ({
                              ...p,
                              intervaloMin: novoInt,
                            }));
                          }}
                          className="w-[76px] rounded border border-slate-300 bg-white px-1.5 py-1.5 font-mono text-xs font-semibold text-slate-800"
                        >
                          <option value="60">1h</option>
                          <option value="72">1h12</option>
                          <option value="90">1h30</option>
                          <option value="120">2h</option>
                          <option value="30">30m</option>
                          <option value="15">15m</option>
                          <option value="0">0m</option>
                        </select>
                      </td>

                      {/* REDUZIR NOTURNA */}
                      <td className="px-1.5 pt-1.5 text-center">
                        <div className="flex flex-col items-center">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePost(post.id, (p) => ({
                                ...p,
                                aplicarHoraReduzidaNoturna:
                                  !p.aplicarHoraReduzidaNoturna,
                                modoCalculoNoturno: "ajustar_saida",
                              }))
                            }
                            className={`w-16 rounded py-1.5 font-mono text-xs font-extrabold transition ${
                              post.aplicarHoraReduzidaNoturna
                                ? "bg-indigo-600 text-white"
                                : "border border-slate-300 bg-slate-100 text-slate-600"
                            }`}
                          >
                            {post.aplicarHoraReduzidaNoturna ? "SIM" : "NÃO"}
                          </button>
                          {ehNoturno && post.aplicarHoraReduzidaNoturna && (
                            <label className="mt-0.5 flex cursor-pointer items-center gap-1 text-[9px] text-indigo-700">
                              <input
                                type="checkbox"
                                checked={post.prorrogarHoraNoturnaPos05h}
                                onChange={(e) =>
                                  onUpdatePost(post.id, (p) => ({
                                    ...p,
                                    prorrogarHoraNoturnaPos05h:
                                      e.target.checked,
                                  }))
                                }
                                className="h-2.5 w-2.5"
                              />
                              <span>Pós-05h</span>
                            </label>
                          )}
                        </div>
                      </td>

                      {/* HORA QUE PRECISA SAIR */}
                      <td className="pl-2 pt-1.5">
                        <div className="rounded-md bg-slate-950 px-3 py-1.5 text-center text-white">
                          <div className="flex items-center justify-center gap-1.5">
                            <span className="font-mono text-lg font-extrabold text-[#34d399]">
                              {calc.horaSaidaCalculada}
                            </span>
                            {calc.cruzaMeiaNoite && (
                              <span className="rounded bg-indigo-500/30 px-1 py-0.2 font-mono text-[9px] font-bold text-indigo-200">
                                +1d
                              </span>
                            )}
                          </div>
                          <span className="block font-mono text-[10px] text-slate-400">
                            {formatDurationHuman(calc.tempoRelogioTrabalhadoMin)} rel.
                            {calc.ganhoHoraReduzidaMin > 0
                              ? ` • -${formatDurationHuman(calc.ganhoHoraReduzidaMin)} not.`
                              : ""}
                          </span>
                        </div>
                      </td>

                      {/* AÇÕES QUANDO HÁ MAIS DE 1 TURNO */}
                      {contract.postos.length > 1 && (
                        <td className="pl-1 pt-1.5 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onDuplicatePost(post.id)}
                              title="Duplicar turno"
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemovePost(post.id)}
                              title="Remover turno"
                              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* LINHA 2: PROGRAMADOR VISUAL DOS DIAS DE FOLGA E REVEZAMENTO DE DOMINGO */}
              {post.escala !== "12x36" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50/60 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-950">
                      <CalendarCheck className="h-3.5 w-3.5 text-amber-700" />
                      Programar Folgas nos Dias:
                    </span>

                    <div className="flex flex-wrap items-center gap-1">
                      {ORDEM_SEG_A_DOM.map((d) => {
                        const marcado = diasFolgaAtivos.includes(d.jsDay);
                        return (
                          <button
                            key={d.jsDay}
                            type="button"
                            onClick={() => handleToggleDiaFolga(post, d.jsDay)}
                            className={`rounded px-2.5 py-1 text-xs font-extrabold transition ${
                              marcado
                                ? d.jsDay === 0
                                  ? "bg-orange-600 text-white shadow-sm"
                                  : "bg-amber-500 text-slate-950 shadow-sm"
                                : "border border-slate-300 bg-white text-slate-500 hover:bg-slate-100"
                            }`}
                          >
                            {marcado ? `✓ ${d.label}` : d.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* ATALHOS RÁPIDOS DE 1 CLIQUE */}
                    <div className="hidden items-center gap-1 border-l border-amber-300 pl-2 sm:flex">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePost(post.id, (p) => ({
                            ...p,
                            diasOperacao: "dom_dom",
                            diasPermitidosFolga: [5, 6, 0],
                            alternarDomingosMes: true,
                          }))
                        }
                        className="rounded border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-100"
                      >
                        Sex/Sáb/Dom (Alternar)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePost(post.id, (p) => ({
                            ...p,
                            diasOperacao: "seg_sex",
                            diasPermitidosFolga: [6, 0],
                          }))
                        }
                        className="rounded border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-100"
                      >
                        Sáb/Dom Fixo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePost(post.id, (p) => ({
                            ...p,
                            diasOperacao: "dom_dom",
                            diasPermitidosFolga: [1, 2, 3, 4, 5, 6, 0],
                            alternarDomingosMes: true,
                          }))
                        }
                        className="rounded border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-100"
                      >
                        Semana Toda
                      </button>
                    </div>
                  </div>

                  {/* CHAVE DE REVEZAMENTO DE DOMINGO + OPERAÇÃO */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePost(post.id, (p) => ({
                          ...p,
                          alternarDomingosMes: !p.alternarDomingosMes,
                        }))
                      }
                      className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold transition ${
                        post.alternarDomingosMes
                          ? "bg-emerald-700 text-white shadow-sm"
                          : "border border-slate-300 bg-white text-slate-700"
                      }`}
                    >
                      <RefreshCw className="h-3 w-3" />
                      {post.alternarDomingosMes
                        ? "Alternando Domingos (Todos folgam Dom)"
                        : "Dias Fixos sem Alternar"}
                    </button>

                    <select
                      value={post.diasOperacao}
                      onChange={(e) => {
                        const op = e.target.value as PostOperationDays;
                        onUpdatePost(post.id, (p) => ({
                          ...p,
                          diasOperacao: op,
                        }));
                      }}
                      className="rounded border border-amber-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                    >
                      <option value="dom_dom">Opera Dom a Dom (Revezar)</option>
                      <option value="seg_sab">Fecha Domingo (Todos folgam Dom)</option>
                      <option value="seg_sex">Opera Seg a Sex</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
