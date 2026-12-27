"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ContractModel,
  ContractPost,
  DayCellStatus,
} from "@/types/simuladorEscalas";
import { INITIAL_CONTRACTS } from "@/lib/simulador-escalas/defaultContracts";
import {
  makeOverrideKey,
  MESES_ANO,
  simularEscalaMensalPosto,
  sincronizarEquipeDoPosto,
} from "@/lib/simulador-escalas/scheduleSimulatorEngine";
import { converterCargaSemanalParaDiariaMin } from "@/lib/simulador-escalas/workloadEngine";
import {
  exportContractScaleToExcel,
  exportContractScaleToPdf,
} from "@/lib/simulador-escalas/exportExcelPdf";
import { CompactPostsTable } from "@/components/simulador-escalas/CompactPostsTable";
import { MonthlyScaleSimulatorTab } from "@/components/simulador-escalas/MonthlyScaleSimulatorTab";
import { SimuladorAccessGate } from "@/components/simulador-escalas/SimuladorAccessGate";
import {
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  LogOut,
  Printer,
  RotateCcw,
  Trash2,
} from "lucide-react";

const STORAGE_KEY = "smartbid_simulador_escalas_5x2_state_v1";

export function ScheduleSimulatorDashboard() {
  const [hydrated, setHydrated] = useState(false);
  const [contracts, setContracts] = useState<ContractModel[]>(INITIAL_CONTRACTS);
  const [activeContractId, setActiveContractId] = useState<string>(
    INITIAL_CONTRACTS[0].id
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          contracts: ContractModel[];
          activeContractId: string;
        };
        if (Array.isArray(parsed.contracts) && parsed.contracts.length > 0) {
          const migrated = parsed.contracts.map((c) => ({
            ...c,
            cliente:
              typeof c.cliente === "string"
                ? c.cliente.replace(/^Contrato Modelo/i, "Unidade Modelo").replace(/^Contrato \/ Setor/i, "Unidade / Setor")
                : c.cliente,
          }));
          setContracts(migrated);
          setActiveContractId(
            migrated.some((c) => c.id === parsed.activeContractId)
              ? parsed.activeContractId
              : migrated[0].id
          );
        }
      }
    } catch {
      // fallback
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ contracts, activeContractId })
      );
    } catch {
      // ignore
    }
  }, [contracts, activeContractId, hydrated]);

  const activeContract = useMemo(
    () =>
      contracts.find((c) => c.id === activeContractId) || contracts[0],
    [contracts, activeContractId]
  );

  const simulations = useMemo(
    () =>
      activeContract.postos.map((post) =>
        simularEscalaMensalPosto(activeContract, post)
      ),
    [activeContract]
  );

  const totalPessoas = useMemo(
    () =>
      simulations.reduce(
        (acc, s) => acc + s.linhasColaboradores.length,
        0
      ),
    [simulations]
  );

  const todosFolgamDomingo = useMemo(
    () =>
      simulations.every(
        (s) =>
          s.post.escala === "12x36" ||
          s.linhasColaboradores.every((r) => r.totalDomingosFolga >= 1)
      ),
    [simulations]
  );

  const updateActiveContract = (
    updater: (prev: ContractModel) => ContractModel
  ) => {
    setContracts((prev) =>
      prev.map((c) => (c.id === activeContract.id ? updater(c) : c))
    );
  };

  const handleUpdateContractMeta = (patch: Partial<ContractModel>) => {
    updateActiveContract((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdatePost = (
    postId: string,
    updater: (prev: ContractPost) => ContractPost
  ) => {
    updateActiveContract((prev) => ({
      ...prev,
      postos: prev.postos.map((p) => (p.id === postId ? updater(p) : p)),
    }));
  };

  const handleAddPost = (template?: Partial<ContractPost>) => {
    const nextNum = String(activeContract.postos.length + 1).padStart(2, "0");
    const escala = template?.escala || "5x2_nova_42h";
    const cargaSem = template?.cargaSemanalAlvoHoras ?? 42;
    const intMin = template?.intervaloMin ?? 60;
    const { cargaDiariaMin, cargaSabadoMin } =
      converterCargaSemanalParaDiariaMin(cargaSem, escala, intMin, "gozado");

    const basePost: ContractPost = {
      id: `posto_${Date.now()}`,
      nomePosto: template?.nomePosto || `Turno ${nextNum}`,
      funcao: template?.funcao || `Equipe Turno ${nextNum}`,
      qtdColaboradoresTitulares: template?.qtdColaboradoresTitulares ?? 2,
      minimoPresentesDia: 1,
      vagasSimultaneas: 1,
      diasOperacao: template?.diasOperacao || "dom_dom",
      escala,
      diasPermitidosFolga: template?.diasPermitidosFolga || [5, 6, 0],
      alternarDomingosMes: template?.alternarDomingosMes ?? true,
      incluirFolguistaAutomatico: false,
      cargaSemanalAlvoHoras: cargaSem,
      horaEntrada: template?.horaEntrada || "08:00",
      cargaDiariaAlvoMin: template?.cargaDiariaAlvoMin ?? cargaDiariaMin,
      cargaSabadoAlvoMin: template?.cargaSabadoAlvoMin ?? cargaSabadoMin,
      intervaloMin: intMin,
      modoIntervalo: template?.modoIntervalo || "gozado",
      inicioIntervaloManual: template?.inicioIntervaloManual,
      aplicarHoraReduzidaNoturna:
        template?.aplicarHoraReduzidaNoturna ?? true,
      prorrogarHoraNoturnaPos05h:
        template?.prorrogarHoraNoturnaPos05h ?? true,
      modoCalculoNoturno: template?.modoCalculoNoturno || "ajustar_saida",
      colaboradores: [],
    };
    basePost.colaboradores = sincronizarEquipeDoPosto(basePost);

    updateActiveContract((prev) => ({
      ...prev,
      postos: [...prev.postos, basePost],
    }));
  };

  const handleDuplicatePost = (postId: string) => {
    const orig = activeContract.postos.find((p) => p.id === postId);
    if (!orig) return;
    const copia: ContractPost = {
      ...orig,
      id: `posto_${Date.now()}`,
      nomePosto: `${orig.nomePosto} (2)`,
      funcao: `${orig.funcao} (2)`,
      colaboradores: orig.colaboradores.map((c, idx) => ({
        ...c,
        id: `emp_${Date.now()}_${idx}`,
      })),
    };
    updateActiveContract((prev) => ({
      ...prev,
      postos: [...prev.postos, copia],
    }));
  };

  const handleRemovePost = (postId: string) => {
    updateActiveContract((prev) => ({
      ...prev,
      postos: prev.postos.filter((p) => p.id !== postId),
    }));
  };

  const handleCreateBlankContract = () => {
    const num = contracts.length + 1;
    const novoPosto: ContractPost = {
      id: `posto_${Date.now()}_01`,
      nomePosto: "Equipe Principal",
      funcao: "Operador",
      qtdColaboradoresTitulares: 3,
      minimoPresentesDia: 1,
      vagasSimultaneas: 1,
      diasOperacao: "dom_dom",
      escala: "5x2_nova_42h",
      diasPermitidosFolga: [5, 6, 0],
      alternarDomingosMes: true,
      incluirFolguistaAutomatico: false,
      cargaSemanalAlvoHoras: 42,
      horaEntrada: "22:00",
      cargaDiariaAlvoMin: 504,
      cargaSabadoAlvoMin: 504,
      intervaloMin: 60,
      modoIntervalo: "gozado",
      inicioIntervaloManual: "01:00",
      aplicarHoraReduzidaNoturna: true,
      prorrogarHoraNoturnaPos05h: true,
      modoCalculoNoturno: "ajustar_saida",
      colaboradores: [],
    };
    novoPosto.colaboradores = sincronizarEquipeDoPosto(novoPosto);

    const novoContrato: ContractModel = {
      id: `ctr_${Date.now()}`,
      codigoContrato: `ESC-00${num}`,
      nomeEmpresa: activeContract.nomeEmpresa || "Sua Empresa Ltda",
      cliente: `Unidade / Setor 0${num}`,
      unidade: "Unidade Principal",
      cidadeUf: "",
      mesCompetencia: activeContract.mesCompetencia,
      anoCompetencia: activeContract.anoCompetencia,
      sindicatoCct: "Nova Regra 5x2 (42h)",
      custoDiariaCobertura: 160,
      observacoes: "",
      overridesCalendario: {},
      postos: [novoPosto],
    };

    setContracts((prev) => [...prev, novoContrato]);
    setActiveContractId(novoContrato.id);
  };

  const handleSetCellOverride = (
    postId: string,
    empId: string,
    dia: number,
    novoStatus: DayCellStatus | null
  ) => {
    const key = makeOverrideKey(postId, empId, dia);
    updateActiveContract((prev) => {
      const nextMap = { ...prev.overridesCalendario };
      if (novoStatus === null) delete nextMap[key];
      else nextMap[key] = novoStatus;
      return { ...prev, overridesCalendario: nextMap };
    });
  };

  return (
    <SimuladorAccessGate>
      {({ onLogoutAccess }) => (
        <div className="min-h-screen bg-slate-100 text-slate-900">
          {/* TOPO EXECUTIVO SMARTBID */}
          <header className="no-print sticky top-0 z-30 border-b border-slate-800 bg-[#060A15] px-3.5 py-2 text-white shadow">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#16C469]/50 bg-[#16C469]/15 font-mono text-[11px] font-black text-[#16C469]">
                  SB
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold tracking-tight text-white sm:text-sm">
                    SmartBid{" "}
                    <span className="font-normal text-slate-400">•</span>{" "}
                    Simulador de Carga Horária & Escala 5x2
                  </span>
                  <span className="hidden rounded border border-[#16C469]/30 bg-[#16C469]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#16C469] sm:inline">
                    EC 141/2026
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1">
                  <Building2 className="h-3 w-3 text-[#16C469]" />
                  <select
                    value={activeContract.id}
                    onChange={(e) => setActiveContractId(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-white focus:outline-none"
                  >
                    {contracts.map((c) => (
                      <option key={c.id} value={c.id} className="text-slate-900">
                        {c.cliente}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleCreateBlankContract}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                >
                  <FolderPlus className="h-3 w-3 text-[#16C469]" />
                  Nova Escala
                </button>

                {contracts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const rem = contracts.filter(
                        (c) => c.id !== activeContract.id
                      );
                      setContracts(rem);
                      setActiveContractId(rem[0].id);
                    }}
                    title="Excluir escala atual"
                    className="rounded border border-red-900/60 bg-red-950/40 p-1 text-red-300 hover:bg-red-900/50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    exportContractScaleToExcel(activeContract, simulations)
                  }
                  className="inline-flex items-center gap-1 rounded bg-[#16C469] px-3 py-1 text-[11px] font-extrabold text-[#03140A] hover:bg-[#22D678]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Exportar Excel (.xlsx)
                </button>

                <button
                  type="button"
                  onClick={() =>
                    exportContractScaleToPdf(activeContract, simulations)
                  }
                  className="inline-flex items-center gap-1 rounded bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-indigo-500"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Exportar PDF (.pdf)
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Imprimir"
                  className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:bg-slate-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setContracts(INITIAL_CONTRACTS);
                    setActiveContractId(INITIAL_CONTRACTS[0].id);
                  }}
                  title="Restaurar modelos demonstrativos"
                  className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-400 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onLogoutAccess}
                  title="Bloquear acesso / Sair"
                  className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-400 hover:text-red-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1600px] space-y-3 px-3 py-3">
            {/* FAIXA DE PERSONALIZAÇÃO LIVRE PELO COMPRADOR (SUA EMPRESA + UNIDADE/SETOR + MÊS) */}
            <section className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs shadow-sm">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-emerald-700">
                    Sua Empresa:
                  </span>
                  <input
                    type="text"
                    value={activeContract.nomeEmpresa || ""}
                    onChange={(e) =>
                      handleUpdateContractMeta({ nomeEmpresa: e.target.value })
                    }
                    placeholder="Digite o nome da sua empresa"
                    className="w-48 rounded border border-emerald-300 bg-emerald-50/30 px-2 py-1 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500">
                    Unidade / Setor:
                  </span>
                  <input
                    type="text"
                    value={activeContract.cliente}
                    onChange={(e) =>
                      handleUpdateContractMeta({ cliente: e.target.value })
                    }
                    placeholder="Ex: Loja Centro / Produção / Portaria"
                    className="w-52 rounded border border-slate-300 px-2 py-1 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500">
                    Local:
                  </span>
                  <input
                    type="text"
                    value={activeContract.unidade}
                    onChange={(e) =>
                      handleUpdateContractMeta({ unidade: e.target.value })
                    }
                    placeholder="Unidade / Filial"
                    className="w-36 rounded border border-slate-300 px-2 py-1 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-bold text-slate-500">
                    Mês:
                  </span>
                  <select
                    value={activeContract.mesCompetencia}
                    onChange={(e) =>
                      handleUpdateContractMeta({
                        mesCompetencia: parseInt(e.target.value, 10),
                      })
                    }
                    className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-800"
                  >
                    {MESES_ANO.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={2025}
                    max={2035}
                    value={activeContract.anoCompetencia}
                    onChange={(e) =>
                      handleUpdateContractMeta({
                        anoCompetencia: parseInt(e.target.value, 10) || 2027,
                      })
                    }
                    className="w-16 rounded border border-slate-300 px-1.5 py-1 font-mono text-xs font-bold text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="rounded bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                  Equipe Total: <b>{totalPessoas}</b> pessoas
                </span>
                {todosFolgamDomingo && (
                  <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Domingos OK
                  </span>
                )}
              </div>
            </section>

            {/* 1. JORNADA, HORÁRIO DE SAÍDA & DIAS DE FOLGA */}
            <CompactPostsTable
              contract={activeContract}
              onUpdatePost={handleUpdatePost}
              onAddPost={handleAddPost}
              onDuplicatePost={handleDuplicatePost}
              onRemovePost={handleRemovePost}
            />

            {/* 2. ESCALA MENSAL PRONTA */}
            <MonthlyScaleSimulatorTab
              contract={activeContract}
              simulations={simulations}
              onSetCellOverride={handleSetCellOverride}
              onUpdatePost={handleUpdatePost}
              onClearAllOverrides={() =>
                updateActiveContract((p) => ({ ...p, overridesCalendario: {} }))
              }
            />
          </div>
        </div>
      )}
    </SimuladorAccessGate>
  );
}
