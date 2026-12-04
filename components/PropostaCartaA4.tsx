'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, Printer, RotateCcw, RefreshCw, Check, AlertCircle, FileText, Loader2 } from 'lucide-react';
import numeroPorExtenso from '@/lib/numeroPorExtenso';
import RichTextField, { RichTextDisplay, isHtmlContent, stripHtmlToText } from '@/components/RichTextField';
import { melhorarTextoCartaIA } from '@/app/propostas/carta-ia-actions';

export interface CartaSimplesState {
  cidadeData?: string;
  clienteLinha?: string;
  aosCuidados?: string;
  referencia?: string;
  textoPrincipal?: string;
  rotuloValor?: string;
  mostrarDetalheLinhas?: boolean;
  valorCustomizado?: string;
  observacaoExecucao?: string;
  condicoesComerciais?: string;
  assinaturaNome?: string;
  assinaturaCargo?: string;
  assinaturaTelefone?: string;
  assinaturaEmail?: string;
  mostrarExtenso?: boolean;
}

interface PropostaCartaA4Props {
  proposta: any;
  resultado: any;
  empresaEmissora?: any;
  companyLogo?: string;
  onUpdateCarta: (carta: CartaSimplesState) => void;
  onUpdateObjetoAba01?: (html: string) => void;
}

const MESES_PT = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function formatarDataPorExtenso(dataStr?: string): string {
  const hoje = new Date();
  let dia = hoje.getDate();
  let mes = hoje.getMonth();
  let ano = hoje.getFullYear();

  if (dataStr && /^\d{4}-\d{2}-\d{2}/.test(dataStr)) {
    const [y, m, d] = dataStr.slice(0, 10).split('-').map(Number);
    if (y && m && d) {
      ano = y;
      mes = m - 1;
      dia = d;
    }
  }
  return `${dia} de ${MESES_PT[mes] || ''} de ${ano}`;
}

function fmtBRL(val: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
}

function textoSimplesParaHtml(linhas: string[]): string {
  const validas = linhas.map((l) => l.trim()).filter(Boolean);
  if (validas.length === 0) return '';
  return validas.map((l) => `<p>${l}</p>`).join('');
}

export default function PropostaCartaA4({
  proposta,
  resultado,
  empresaEmissora,
  companyLogo: propLogo,
  onUpdateCarta,
  onUpdateObjetoAba01,
}: PropostaCartaA4Props) {
  const cliente = proposta?.cliente || {};
  const saved: CartaSimplesState = cliente.cartaSimples || {};

  // Logotipo do tenant / sistema (mesma lógica do DocumentoA4)
  const [logoUrl, setLogoUrl] = useState<string>(
    proposta?.tenant?.logoUrl || propLogo || ''
  );

  useEffect(() => {
    if (proposta?.tenant?.logoUrl) {
      setLogoUrl(proposta.tenant.logoUrl);
      return;
    }
    if (propLogo && !propLogo.includes('via.placeholder.com')) {
      setLogoUrl(propLogo);
      return;
    }
    if (typeof window !== 'undefined') {
      const cookie = document.cookie.split('; ').find((row) => row.startsWith('sb_user='));
      if (cookie) {
        try {
          const parsed = JSON.parse(decodeURIComponent(cookie.split('=')[1]));
          if (parsed.tenantLogoUrl) {
            setLogoUrl(parsed.tenantLogoUrl);
          }
        } catch {
          // ignora erro de parse
        }
      }
    }
  }, [proposta?.tenant?.logoUrl, propLogo]);

  // Cálculos de valor alinhados com o DocumentoA4 e pricingEngine
  const valoresCalculados = useMemo(() => {
    const equipe = proposta?.equipe || [];
    const isSpot =
      cliente?.tipoProposta === 'SPOT' ||
      equipe.some((e: any) => e.tipoItem === 'SPOT');

    const tributosList = Array.isArray(proposta?.premissas?.tributos)
      ? proposta.premissas.tributos
      : [];
    const totalTributosPct =
      tributosList.length > 0
        ? tributosList.reduce(
            (acc: number, t: any) => acc + (Number(t.percentual || t.percent || t.aliquota) || 0),
            0
          )
        : 16.25;
    const divisorTributos =
      resultado?.divisor && resultado.divisor > 0 && resultado.divisor < 1
        ? resultado.divisor
        : 1 - totalTributosPct / 100 || 0.8375;

    const txAdm = (proposta?.premissas?.taxaAdm || 0) / 100;
    const txLucro = (proposta?.premissas?.margemLucro || 0) / 100;

    const applyCascata = (custo: any) => {
      const cD = Number(custo) || 0;
      const comAdm = cD * (1 + txAdm);
      const comLucro = comAdm * (1 + txLucro);
      return divisorTributos > 0 ? comLucro / divisorTributos : comLucro;
    };

    const rawTotalEquipe =
      resultado?.items?.reduce((acc: number, i: any) => acc + (i.precoVenda || 0), 0) || 0;

    const detalheMateriais = proposta?.insumos?.detalheMateriais || [];
    const detalheMaquinas = proposta?.insumos?.detalheMaquinas || [];
    const detalheDescartaveis = proposta?.insumos?.detalheDescartaveis || [];

    const vMateriais =
      detalheMateriais.length === 0 && (!proposta?.insumos?.materiais || Number(proposta.insumos.materiais) === 0)
        ? 0
        : applyCascata(proposta?.insumos?.materiais || 0);
    const vMaquinas =
      detalheMaquinas.length === 0 && (!proposta?.insumos?.maquinas || Number(proposta.insumos.maquinas) === 0)
        ? 0
        : applyCascata(proposta?.insumos?.maquinas || 0);
    const vDescartaveis =
      detalheDescartaveis.length === 0 && (!proposta?.insumos?.descartaveis || Number(proposta.insumos.descartaveis) === 0)
        ? 0
        : applyCascata(proposta?.insumos?.descartaveis || 0);
    const vServicos =
      detalheMaquinas.length === 0 && (!proposta?.insumos?.servicos || Number(proposta.insumos.servicos) === 0)
        ? 0
        : applyCascata(proposta?.insumos?.servicos || 0);

    const totalInsumosRaw = vMateriais + vMaquinas + vDescartaveis + vServicos;
    const faturamentoOficial = Number(resultado?.faturamentoBruto || 0);
    const totalGeral =
      faturamentoOficial > 0 ? faturamentoOficial : rawTotalEquipe + totalInsumosRaw;

    // Garante que a soma das linhas (Mão de Obra + Insumos) bata no centavo com o Total Oficial da FPV (A+B+C+D + Impostos)
    const fatorPorFora =
      faturamentoOficial > 0 && Number(resultado?.precoBaseSemIva) > 0
        ? faturamentoOficial / Number(resultado.precoBaseSemIva)
        : 1;
    const totalInsumos = Math.min(totalGeral, totalInsumosRaw * fatorPorFora);
    const totalEquipe = Math.max(0, totalGeral - totalInsumos);

    return {
      isSpot,
      totalEquipe,
      totalInsumos,
      totalGeral,
    };
  }, [proposta, resultado, cliente?.tipoProposta]);

  // Valores padrão derivados automaticamente do sistema
  const defaultCidadeData = `${cliente.cidade || 'Curitiba'}, ${formatarDataPorExtenso(cliente.dataElaboracao)}`;
  const defaultClienteLinha = cliente.cliente || cliente.nomeFantasia || cliente.razaoSocial || '';
  const defaultAosCuidados = cliente.contato || '';
  const defaultReferencia =
    cliente.tipoServicos ||
    (cliente.objetoProposta ? stripHtmlToText(cliente.objetoProposta).split('\n')[0]?.slice(0, 90) : '') ||
    'Proposta Comercial de Prestação de Serviços';
  const defaultTextoPrincipal = cliente.objetoProposta || '';
  const defaultRotuloValor = valoresCalculados.isSpot
    ? 'Valor do investimento:'
    : 'Valor do investimento mensal:';
  const defaultCondicoes =
    Array.isArray(cliente.condicoesCliente) && cliente.condicoesCliente.length > 0
      ? textoSimplesParaHtml(cliente.condicoesCliente)
      : '<p>Faturamento conforme acordado em contrato, com validade desta proposta de 30 dias.</p>';

  const state: CartaSimplesState = {
    cidadeData: saved.cidadeData !== undefined ? saved.cidadeData : defaultCidadeData,
    clienteLinha: saved.clienteLinha !== undefined ? saved.clienteLinha : defaultClienteLinha,
    aosCuidados: saved.aosCuidados !== undefined ? saved.aosCuidados : defaultAosCuidados,
    referencia: saved.referencia !== undefined ? saved.referencia : defaultReferencia,
    textoPrincipal: saved.textoPrincipal !== undefined ? saved.textoPrincipal : defaultTextoPrincipal,
    rotuloValor: saved.rotuloValor !== undefined ? saved.rotuloValor : defaultRotuloValor,
    mostrarDetalheLinhas: saved.mostrarDetalheLinhas ?? false,
    valorCustomizado: saved.valorCustomizado ?? '',
    observacaoExecucao: saved.observacaoExecucao ?? '',
    condicoesComerciais:
      saved.condicoesComerciais !== undefined ? saved.condicoesComerciais : defaultCondicoes,
    assinaturaNome: saved.assinaturaNome !== undefined ? saved.assinaturaNome : (cliente.vendedorNome || ''),
    assinaturaCargo: saved.assinaturaCargo !== undefined ? saved.assinaturaCargo : (cliente.vendedorCargo || ''),
    assinaturaTelefone:
      saved.assinaturaTelefone !== undefined ? saved.assinaturaTelefone : (cliente.vendedorTelefone || ''),
    assinaturaEmail:
      saved.assinaturaEmail !== undefined ? saved.assinaturaEmail : (cliente.vendedorEmail || ''),
    mostrarExtenso: saved.mostrarExtenso ?? true,
  };

  const updateField = (patch: Partial<CartaSimplesState>) => {
    onUpdateCarta({ ...state, ...patch });
  };

  // Estados da IA
  const [loadingIaTexto, setLoadingIaTexto] = useState(false);
  const [loadingIaCond, setLoadingIaCond] = useState(false);
  const [backupTextoAntesIa, setBackupTextoAntesIa] = useState<string | null>(null);
  const [backupCondAntesIa, setBackupCondAntesIa] = useState<string | null>(null);
  const [feedbackIa, setFeedbackIa] = useState<{ tipo: 'ok' | 'erro'; msg: string } | null>(null);

  const handleMelhorarTextoIA = async (secao: 'texto' | 'condicoes') => {
    const htmlAtual = secao === 'texto' ? (state.textoPrincipal || '') : (state.condicoesComerciais || '');
    const textoPlano = stripHtmlToText(htmlAtual);

    if (textoPlano.trim().length < 5) {
      setFeedbackIa({
        tipo: 'erro',
        msg: 'Escreva primeiro o que você deseja oferecer para a IA poder melhorar o texto.',
      });
      return;
    }

    setFeedbackIa(null);
    if (secao === 'texto') {
      setLoadingIaTexto(true);
    } else {
      setLoadingIaCond(true);
    }

    try {
      const res = await melhorarTextoCartaIA(textoPlano, secao, {
        cliente: state.clienteLinha,
        empresa: empresaEmissora?.nomeFantasia || empresaEmissora?.razaoSocial || '',
        referencia: state.referencia,
      });

      if (res.success && res.html) {
        if (secao === 'texto') {
          setBackupTextoAntesIa(htmlAtual);
          updateField({ textoPrincipal: res.html });
        } else {
          setBackupCondAntesIa(htmlAtual);
          updateField({ condicoesComerciais: res.html });
        }
        setFeedbackIa({
          tipo: 'ok',
          msg: 'Texto melhorado pela IA! Se preferir voltar ao original, clique em "Desfazer IA".',
        });
      } else {
        setFeedbackIa({
          tipo: 'erro',
          msg: res.error || 'Não foi possível melhorar o texto agora.',
        });
      }
    } catch {
      setFeedbackIa({ tipo: 'erro', msg: 'Erro de conexão ao consultar a IA.' });
    } finally {
      setLoadingIaTexto(false);
      setLoadingIaCond(false);
    }
  };

  const numeroFormatado = cliente.numeroProposta
    ? `FPV-${String(cliente.numeroProposta).padStart(3, '0')}`
    : '';
  const revisaoFormatada = cliente.revisao || 'R01';
  const codigoProposta = numeroFormatado
    ? `${numeroFormatado} · ${revisaoFormatada}`
    : revisaoFormatada;

  const handleImprimir = () => {
    const oldTitle = document.title;
    const num = numeroFormatado ? `${numeroFormatado}-${revisaoFormatada}` : `PROPOSTA-${revisaoFormatada}`;
    const clientName = state.clienteLinha || 'Cliente';
    document.title = `PROPOSTA - ${num} - ${clientName}`.toUpperCase();
    window.print();
    setTimeout(() => {
      document.title = oldTitle;
    }, 150);
  };

  const corPrimaria = proposta?.tenant?.primaryColor || '#1B4D3E';
  const mostrarLogoValido = Boolean(logoUrl && !logoUrl.includes('via.placeholder.com'));
  const totalExibido = valoresCalculados.totalGeral;

  return (
    <div className="w-full space-y-5">
      {/* CSS exclusivo de impressão: apenas 1 folha A4 limpa */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @media print {
            @page {
              size: A4 portrait;
              margin: 0 !important;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html, body {
              width: 210mm !important;
              height: 296mm !important;
              max-height: 296mm !important;
              overflow: hidden !important;
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
            }
            body * {
              visibility: hidden !important;
            }
            .print-carta-a4-sheet, .print-carta-a4-sheet * {
              visibility: visible !important;
            }
            .print-carta-a4-sheet {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 210mm !important;
              height: 296mm !important;
              min-height: 0 !important;
              max-height: 296mm !important;
              overflow: hidden !important;
              margin: 0 !important;
              padding: 18mm 20mm !important;
              background: #ffffff !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              box-sizing: border-box !important;
              break-after: avoid !important;
              page-break-after: avoid !important;
            }
            .no-print {
              display: none !important;
            }
          }
          .carta-rich-output p { margin: 0 0 8px 0; }
          .carta-rich-output p:last-child { margin-bottom: 0; }
          .carta-rich-output ul { list-style: disc; padding-left: 18px; margin: 6px 0 8px 0; }
          .carta-rich-output ol { list-style: decimal; padding-left: 18px; margin: 6px 0 8px 0; }
          .carta-rich-output li { margin-bottom: 3px; }
        `
      }} />

      {/* Barra superior de ações */}
      <div className="no-print bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1B4D3E]/10 text-[#1B4D3E] flex items-center justify-center">
            <FileText size={17} />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800">Proposta Carta Simples — 1 Folha A4</h3>
            <p className="text-[11px] text-slate-500">
              Modelo direto, sem tabelas, usando o logotipo e os dados da FPV. Edite à esquerda e confira a folha A4 ao lado.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleImprimir}
          className="bg-[#1B4D3E] hover:bg-[#143d31] text-white font-bold px-5 py-2.5 rounded-lg text-xs uppercase tracking-wider flex items-center gap-2 shadow-sm active:scale-95 transition-all cursor-pointer"
        >
          <Printer size={15} />
          Salvar PDF / Imprimir (A4)
        </button>
      </div>

      {/* Feedback da IA */}
      {feedbackIa && (
        <div
          className={`no-print px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            feedbackIa.tipo === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackIa.tipo === 'ok' ? <Check size={15} /> : <AlertCircle size={15} />}
            <span>{feedbackIa.msg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackIa(null)}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Layout 2 colunas: Editor à esquerda + Prévia A4 à direita */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* COLUNA ESQUERDA: EDITOR RÁPIDO */}
        <div className="no-print xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5 shadow-sm">
          {/* Dados do Cliente Simplificados */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
              1. Cabeçalho & Cliente (Simplificado)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Local e Data</label>
                <input
                  type="text"
                  value={state.cidadeData || ''}
                  onChange={(e) => updateField({ cidadeData: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Cliente</label>
                <input
                  type="text"
                  value={state.clienteLinha || ''}
                  onChange={(e) => updateField({ clienteLinha: e.target.value })}
                  placeholder="Nome do cliente"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">At. (Aos cuidados de)</label>
                <input
                  type="text"
                  value={state.aosCuidados || ''}
                  onChange={(e) => updateField({ aosCuidados: e.target.value })}
                  placeholder="Nome do contato"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Ref. (Assunto)</label>
                <input
                  type="text"
                  value={state.referencia || ''}
                  onChange={(e) => updateField({ referencia: e.target.value })}
                  placeholder="Ex.: Prestação de serviços de limpeza"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
            </div>
          </div>

          {/* Texto Principal (Objeto da Proposta da Aba 01) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                2. Texto Principal (Objeto da Proposta)
              </h4>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMelhorarTextoIA('texto')}
                  disabled={loadingIaTexto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#1B4D3E] to-emerald-600 hover:from-[#143d31] hover:to-emerald-700 text-white text-[11px] font-bold shadow-sm transition-all disabled:opacity-60 cursor-pointer"
                >
                  {loadingIaTexto ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Sparkles size={13} />
                  )}
                  {loadingIaTexto ? 'Melhorando...' : 'Melhorar texto com IA'}
                </button>

                {backupTextoAntesIa !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      updateField({ textoPrincipal: backupTextoAntesIa });
                      setBackupTextoAntesIa(null);
                    }}
                    title="Voltar ao texto antes da IA"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer"
                  >
                    <RotateCcw size={12} /> Desfazer IA
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => updateField({ textoPrincipal: cliente.objetoProposta || '' })}
                  title="Puxar novamente o texto do Objeto da Proposta da Aba 01"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                >
                  <RefreshCw size={12} /> Puxar Aba 01
                </button>
              </div>
            </div>

            <RichTextField
              value={state.textoPrincipal || ''}
              onChange={(html) => {
                updateField({ textoPrincipal: html });
                if (onUpdateObjetoAba01 && !saved.textoPrincipal) {
                  // mantém separado após edição manual, sem sobrescrever sem querer
                }
              }}
              placeholder="Escreva o resumo do serviço (ex.: 02 ASG Noturno 12x36, 01 Lavadora A-260 com insumos) e clique em 'Melhorar texto com IA'..."
              minHeight={150}
            />
          </div>

          {/* Valores (sem tabela) */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
              3. Valor do Investimento (Sem Tabela)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Título do Valor</label>
                <input
                  type="text"
                  value={state.rotuloValor || ''}
                  onChange={(e) => updateField({ rotuloValor: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  Valor calculado na FPV
                </label>
                <div className="px-3 py-1.5 text-xs font-black text-[#1B4D3E] bg-emerald-50/70 border border-emerald-200 rounded-lg">
                  {fmtBRL(totalExibido)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(state.mostrarExtenso)}
                  onChange={(e) => updateField({ mostrarExtenso: e.target.checked })}
                  className="rounded border-slate-300 text-[#1B4D3E] focus:ring-[#1B4D3E]"
                />
                <span>Mostrar valor por extenso</span>
              </label>

              {valoresCalculados.totalEquipe > 0 && valoresCalculados.totalInsumos > 0 && (
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(state.mostrarDetalheLinhas)}
                    onChange={(e) => updateField({ mostrarDetalheLinhas: e.target.checked })}
                    className="rounded border-slate-300 text-[#1B4D3E] focus:ring-[#1B4D3E]"
                  />
                  <span>Separar Mão de Obra / Insumos (em linhas simples)</span>
                </label>
              )}
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                Observação de Execução / Prazo (opcional)
              </label>
              <input
                type="text"
                value={state.observacaoExecucao || ''}
                onChange={(e) => updateField({ observacaoExecucao: e.target.value })}
                placeholder="Ex.: Início imediato após aprovação / Execução em 3 noites"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
              />
            </div>
          </div>

          {/* Condições Comerciais */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                4. Condições Comerciais
              </h4>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMelhorarTextoIA('condicoes')}
                  disabled={loadingIaCond}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1B4D3E]/10 hover:bg-[#1B4D3E]/20 text-[#1B4D3E] text-[11px] font-bold transition-all disabled:opacity-60 cursor-pointer"
                >
                  {loadingIaCond ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Sparkles size={12} />
                  )}
                  {loadingIaCond ? 'Melhorando...' : 'Melhorar com IA'}
                </button>
                {backupCondAntesIa !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      updateField({ condicoesComerciais: backupCondAntesIa });
                      setBackupCondAntesIa(null);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 text-[11px] font-semibold cursor-pointer"
                  >
                    <RotateCcw size={11} /> Desfazer
                  </button>
                )}
              </div>
            </div>

            <RichTextField
              value={state.condicoesComerciais || ''}
              onChange={(html) => updateField({ condicoesComerciais: html })}
              placeholder="Condição de pagamento, faturamento, reajuste, validade..."
              minHeight={105}
            />
          </div>

          {/* Assinatura */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
              5. Assinatura
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Nome</label>
                <input
                  type="text"
                  value={state.assinaturaNome || ''}
                  onChange={(e) => updateField({ assinaturaNome: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Telefone / WhatsApp</label>
                <input
                  type="text"
                  value={state.assinaturaTelefone || ''}
                  onChange={(e) => updateField({ assinaturaTelefone: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Cargo (opcional)</label>
                <input
                  type="text"
                  value={state.assinaturaCargo || ''}
                  onChange={(e) => updateField({ assinaturaCargo: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">E-mail (opcional)</label>
                <input
                  type="text"
                  value={state.assinaturaEmail || ''}
                  onChange={(e) => updateField({ assinaturaEmail: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA: FOLHA A4 LIMPA (SEM TABELAS) */}
        <div className="xl:col-span-7 flex justify-center bg-slate-200/80 border border-slate-300 rounded-2xl p-4 sm:p-6 overflow-x-auto">
          <div
            className="print-carta-a4-sheet bg-white text-slate-900 shadow-xl border border-slate-200 flex flex-col justify-between"
            style={{
              width: '210mm',
              minHeight: '297mm',
              padding: '18mm 20mm',
              fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              fontSize: '11pt',
              lineHeight: 1.55,
              boxSizing: 'border-box',
            }}
          >
            <div className="space-y-6">
              {/* CABEÇALHO COM LOGOTIPO DO SISTEMA */}
              <div
                className="flex items-center justify-between pb-4"
                style={{ borderBottom: `2px solid ${corPrimaria}` }}
              >
                <div className="flex items-center">
                  {mostrarLogoValido ? (
                    <img
                      src={logoUrl}
                      alt={empresaEmissora?.nomeFantasia || 'Logotipo'}
                      className="max-h-16 max-w-[230px] object-contain"
                    />
                  ) : (
                    <span
                      className="text-xl font-black uppercase tracking-wider"
                      style={{ color: corPrimaria }}
                    >
                      {empresaEmissora?.nomeFantasia || 'JVS Facilities'}
                    </span>
                  )}
                </div>

                {empresaEmissora && (
                  <div className="text-right text-[9pt] text-slate-500 leading-snug">
                    <div className="font-bold text-slate-800">{empresaEmissora.nomeFantasia}</div>
                    {empresaEmissora.cnpj && <div>CNPJ: {empresaEmissora.cnpj}</div>}
                    {empresaEmissora.telefone && <div>{empresaEmissora.telefone}</div>}
                    {empresaEmissora.email && <div>{empresaEmissora.email}</div>}
                  </div>
                )}
              </div>

              {/* DATA + NÚMERO/VERSÃO + DESTINATÁRIO SIMPLIFICADO */}
              <div className="space-y-3 text-[10.5pt]">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-slate-700">{state.cidadeData || ''}</p>
                  {codigoProposta && (
                    <p
                      className="text-[9.5pt] font-bold uppercase tracking-wide whitespace-nowrap"
                      style={{ color: corPrimaria }}
                    >
                      Proposta Nº {codigoProposta}
                    </p>
                  )}
                </div>

                <div className="space-y-0.5">
                  {state.clienteLinha && (
                    <p className="font-bold text-slate-900 text-[11.5pt]">{state.clienteLinha}</p>
                  )}
                  {state.aosCuidados && (
                    <p className="text-slate-800">At. {state.aosCuidados}</p>
                  )}
                  {state.referencia && (
                    <p className="pt-1 font-semibold text-slate-900">
                      Ref.: {state.referencia}
                    </p>
                  )}
                </div>
              </div>

              {/* TEXTO PRINCIPAL (OBJETO DA PROPOSTA) */}
              <div className="text-[10.5pt] text-slate-800 leading-relaxed carta-rich-output">
                {state.textoPrincipal && stripHtmlToText(state.textoPrincipal).trim() !== '' ? (
                  isHtmlContent(state.textoPrincipal) ? (
                    <RichTextDisplay content={state.textoPrincipal} />
                  ) : (
                    <div className="whitespace-pre-wrap">{state.textoPrincipal}</div>
                  )
                ) : (
                  <p className="italic text-slate-400">
                    Preencha o Objeto da Proposta na Aba 01 ou digite o texto ao lado.
                  </p>
                )}
              </div>

              {/* VALORES (LINHAS LIMPAS, SEM TABELA) */}
              <div className="pt-2 space-y-2 text-[10.5pt]">
                <p className="font-bold text-slate-900">
                  {state.rotuloValor || defaultRotuloValor}
                </p>

                {state.mostrarDetalheLinhas &&
                valoresCalculados.totalEquipe > 0 &&
                valoresCalculados.totalInsumos > 0 ? (
                  <div className="space-y-1 pl-1">
                    <div className="flex justify-between max-w-md text-slate-800">
                      <span>Mão de obra / Equipe</span>
                      <span className="font-semibold">{fmtBRL(valoresCalculados.totalEquipe)}</span>
                    </div>
                    <div className="flex justify-between max-w-md text-slate-800">
                      <span>Insumos, materiais e equipamentos</span>
                      <span className="font-semibold">{fmtBRL(valoresCalculados.totalInsumos)}</span>
                    </div>
                    <div
                      className="flex justify-between max-w-md pt-1.5 mt-1 font-black text-slate-900 text-[11.5pt]"
                      style={{ borderTop: '1px solid #cbd5e1' }}
                    >
                      <span>TOTAL</span>
                      <span style={{ color: corPrimaria }}>{fmtBRL(totalExibido)}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[13pt] font-black" style={{ color: corPrimaria }}>
                    {fmtBRL(totalExibido)}
                    {!valoresCalculados.isSpot && (
                      <span className="text-[10pt] font-semibold text-slate-600"> / mês</span>
                    )}
                  </p>
                )}

                {state.mostrarExtenso && totalExibido > 0 && (
                  <p className="text-[9.5pt] text-slate-600 italic">
                    ({numeroPorExtenso.porExtenso(totalExibido, numeroPorExtenso.estilo.monetario)})
                  </p>
                )}

                {state.observacaoExecucao && state.observacaoExecucao.trim() !== '' && (
                  <p className="pt-1 text-slate-800 whitespace-pre-wrap">
                    {state.observacaoExecucao}
                  </p>
                )}
              </div>

              {/* CONDIÇÕES COMERCIAIS */}
              {state.condicoesComerciais && stripHtmlToText(state.condicoesComerciais).trim() !== '' && (
                <div className="pt-1 space-y-1.5 text-[10pt] text-slate-800">
                  <p className="font-bold text-slate-900">Condições comerciais:</p>
                  <div className="carta-rich-output leading-relaxed">
                    {isHtmlContent(state.condicoesComerciais) ? (
                      <RichTextDisplay content={state.condicoesComerciais} />
                    ) : (
                      <div className="whitespace-pre-wrap">{state.condicoesComerciais}</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ASSINATURA NO RODAPÉ DA CARTA */}
            <div className="pt-8 space-y-1 text-[10.5pt] text-slate-800">
              <p className="pb-3">Atenciosamente,</p>
              {state.assinaturaNome && (
                <p className="font-bold text-slate-900">{state.assinaturaNome}</p>
              )}
              {state.assinaturaCargo && (
                <p className="text-[9.5pt] text-slate-600">{state.assinaturaCargo}</p>
              )}
              {state.assinaturaTelefone && (
                <p className="text-[10pt] text-slate-800">{state.assinaturaTelefone}</p>
              )}
              {state.assinaturaEmail && (
                <p className="text-[9.5pt] text-slate-600">{state.assinaturaEmail}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
