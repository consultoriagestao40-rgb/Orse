'use client';

import React from 'react';
import { RichTextDisplay } from '@/components/RichTextField';

interface FpvPdfDocumentProps {
  mode: 'ALL' | string; // 'ALL' para todas as telas ou id da aba ('dados', 'premissas', etc.)
  proposta: any;
  resultado: any;
  empresaEmissora?: any;
  companyLogo?: string;
  companyName?: string;
  escalasDb?: any[];
}

function formatCurrency(val: any): string {
  const n = Number(val) || 0;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatPercent(val: any): string {
  const n = Number(val) || 0;
  return `${n.toFixed(2)}%`;
}

export default function FpvPdfDocument({
  mode,
  proposta,
  resultado,
  empresaEmissora,
  companyLogo,
  companyName = 'SmartBid Hub',
  escalasDb = []
}: FpvPdfDocumentProps) {
  if (!mode) return null;

  const numRaw = proposta?.cliente?.numeroProposta;
  const num = numRaw ? `FPV-${String(numRaw).padStart(3, '0')}` : 'FPV-XXX';
  const rev = proposta?.cliente?.revisao || 'R01';
  const clientName = proposta?.cliente?.cliente || proposta?.cliente?.razaoSocial || 'Cliente';
  const isSpot = proposta?.cliente?.tipoProposta === 'SPOT';

  const shouldRender = (tabId: string) => {
    if (mode === 'ALL') return tabId !== 'dre';
    return mode === tabId;
  };

  // Barra de título de seção compacta e colada com a tabela seguinte (evita quebra órfã)
  const renderSectionHeader = (sectionTitle: string, sectionNumber: string) => (
    <div className="fpv-header-banner bg-[#1B4D3E] text-white px-2.5 py-0.5 font-bold text-[10px] uppercase tracking-wider rounded-t flex items-center justify-between mt-2 mb-0">
      <span>{sectionNumber}. {sectionTitle}</span>
      <span className="text-[8px] text-emerald-200 font-mono font-medium">{num} • Rev. {rev}</span>
    </div>
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        @media screen {
          #fpv-pdf-export-root {
            display: none !important;
          }
        }

        @media print {
          /* 1. Esconde absolutamente tudo do layout do app para zerar a altura residual */
          .print\\:hidden,
          body > div:first-child,
          aside,
          nav,
          header {
            display: none !important;
          }

          html, body {
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            background: white !important;
            overflow: visible !important;
          }

          /* 2. O documento FPV fica em position: static, determinando a altura REAL da impressão */
          #fpv-pdf-export-root {
            display: block !important;
            position: static !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }
          @page {
            size: A4 portrait;
            margin: 7mm 7mm 7mm 7mm !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          /* Fluxo 100% contínuo: sem forçar quebras de página nem bloquear blocos grandes */
          .fpv-header-banner {
            break-after: avoid !important;
            page-break-after: avoid !important;
          }
          thead {
            display: table-header-group !important;
          }
          tr {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          table {
            break-inside: auto !important;
            page-break-inside: auto !important;
            border-collapse: collapse !important;
            width: 100% !important;
          }
        }
      `}} />

      <div id="fpv-pdf-export-root" className="text-slate-900 font-sans text-xs">
        
        {/* CABEÇALHO CORPORATIVO PRINCIPAL */}
        <div className="border-b-2 border-[#1B4D3E] pb-1.5 mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {companyLogo ? (
              <img src={companyLogo} alt={companyName} className="h-8 max-w-[130px] object-contain" />
            ) : (
              <div className="font-black text-xs text-[#1B4D3E] uppercase tracking-wider">{companyName}</div>
            )}
            <div className="border-l border-slate-300 pl-2.5">
              <div className="text-[10px] font-black uppercase text-[#1B4D3E]">
                FPV • Formação de Preço de Vendas
              </div>
              <div className="text-[8.5px] text-slate-500 font-semibold">
                {num} • Rev. {rev} • {clientName}
              </div>
            </div>
          </div>
          <div className="text-right">
            <span className="bg-[#1B4D3E] text-white px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider">
              {mode === 'ALL' ? 'FPV Completo' : `Aba: ${mode.toUpperCase()}`}
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 1. IDENTIFICAÇÃO DO PROJETO & CLIENTE */}
        {/* ========================================================================= */}
        {shouldRender('dados') && (
          <div className="mb-2">
            {renderSectionHeader('Identificação do Projeto & Cliente', '01')}

            <div className="grid grid-cols-2 gap-1.5 bg-slate-50 p-2 rounded-b border border-slate-200">
              <div>
                <span className="text-[8px] uppercase font-bold text-slate-400 block">Cliente / Razão Social</span>
                <span className="text-[11px] font-black text-slate-800">{clientName}</span>
                {proposta.cliente.cnpj && (
                  <span className="text-[8.5px] text-slate-500 block font-mono">CNPJ: {proposta.cliente.cnpj}</span>
                )}
              </div>
              <div>
                <span className="text-[8px] uppercase font-bold text-slate-400 block">Cidade Base & Data</span>
                <span className="text-[11px] font-bold text-slate-800">{proposta.cliente.cidadeBase || 'Curitiba'}</span>
                <span className="text-[8.5px] text-slate-500 block">Data de Elaboração: {proposta.cliente.dataElaboracao || '-'}</span>
              </div>
              <div>
                <span className="text-[8px] uppercase font-bold text-slate-400 block">Segmento do Cliente</span>
                <span className="text-[10px] font-bold text-slate-700">{proposta.cliente.segmento || 'Geral'}</span>
              </div>
              <div>
                <span className="text-[8px] uppercase font-bold text-slate-400 block">Tipo dos Serviços</span>
                <span className="text-[10px] font-bold text-slate-700">{proposta.cliente.tipoServicos || 'Limpeza e Conservação'}</span>
              </div>
              <div>
                <span className="text-[8px] uppercase font-bold text-slate-400 block">Contato / Responsável</span>
                <span className="text-[10px] font-bold text-slate-700">{proposta.cliente.contato || '-'} {proposta.cliente.contatoCargo ? `(${proposta.cliente.contatoCargo})` : ''}</span>
                <span className="text-[8.5px] text-slate-500 block">{proposta.cliente.celular} • {proposta.cliente.email}</span>
              </div>
              <div>
                <span className="text-[8px] uppercase font-bold text-slate-400 block">Consultor Comercial</span>
                <span className="text-[10px] font-bold text-slate-700">{proposta.cliente.vendedorNome || '-'}</span>
                <span className="text-[8.5px] text-slate-500 block">{proposta.cliente.vendedorTelefone} • {proposta.cliente.vendedorEmail}</span>
              </div>
            </div>

            {proposta.cliente.objetoProposta && (
              <div className="bg-white p-1.5 rounded border border-slate-200 mt-1">
                <span className="text-[8px] uppercase font-black text-slate-500 block mb-0.5">Objeto da Proposta</span>
                <RichTextDisplay content={proposta.cliente.objetoProposta} className="text-[9px] text-slate-700 leading-snug" />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* 2. TAXAS E TRIBUTOS / BDI */}
        {/* ========================================================================= */}
        {shouldRender('premissas') && (() => {
          const taxaAdmPct = Number(proposta.premissas?.taxaAdm ?? proposta.premissas?.taxaAdministracao ?? 0);
          const lucroPct = Number(proposta.premissas?.margemLucro ?? proposta.premissas?.lucro ?? 0);
          const comissaoPct = Number(proposta.premissas?.comissaoVendedor ?? 0);
          const tributosList = Array.isArray(resultado?.tributosDetalhados) && resultado.tributosDetalhados.length > 0
            ? resultado.tributosDetalhados
            : (Array.isArray(proposta.premissas?.tributos) ? proposta.premissas.tributos : []);
          const totalTributosPct = resultado?.cargaEfetivaTotalPct !== undefined
            ? Number(resultado.cargaEfetivaTotalPct)
            : tributosList.reduce((acc: number, t: any) => acc + Number(t.percentNominal ?? t.percent ?? t.aliquota ?? 0), 0);
          const fatBruto = Number(resultado?.faturamentoBruto || 0);
          const valorImpostos = Number(resultado?.impostosTotais ?? (fatBruto * (totalTributosPct / 100)));

          return (
          <div className="mb-2">
            {renderSectionHeader('Taxas, Tributos e Premissas de BDI', '02')}

            <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-slate-50 border-x border-slate-200">
              <div className="bg-emerald-50 border border-emerald-200 p-1 rounded text-center">
                <span className="text-[7.5px] uppercase font-bold text-emerald-800 block">Taxa Administrativa</span>
                <span className="text-sm font-black text-emerald-900">{formatPercent(taxaAdmPct)}</span>
                <span className="text-[7.5px] text-emerald-700 block">{formatCurrency(resultado?.taxaAdm || 0)}</span>
              </div>
              <div className="bg-blue-50 border border-blue-200 p-1 rounded text-center">
                <span className="text-[7.5px] uppercase font-bold text-blue-800 block">Impostos s/ Faturamento</span>
                <span className="text-sm font-black text-blue-900">{formatPercent(totalTributosPct)}</span>
                <span className="text-[7.5px] text-blue-700 block">{formatCurrency(valorImpostos)}</span>
              </div>
              <div className="bg-amber-50 border border-amber-200 p-1 rounded text-center">
                <span className="text-[7.5px] uppercase font-bold text-amber-800 block">Margem / Lucro {comissaoPct > 0 ? `(+${comissaoPct}% Com.)` : ''}</span>
                <span className="text-sm font-black text-amber-900">{formatPercent(lucroPct + comissaoPct)}</span>
                <span className="text-[7.5px] text-amber-700 block">{formatCurrency((resultado?.margemLucro || 0) + (resultado?.comissaoVendedor || 0))}</span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-b overflow-hidden">
              <table className="w-full text-left border-collapse text-[8.5px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 font-bold text-slate-700">
                    <th className="py-0.5 px-2">Tributo</th>
                    <th className="py-0.5 px-2 text-right w-20">Alíquota (%)</th>
                    <th className="py-0.5 px-2 text-right w-24">Valor Mensal (R$)</th>
                    <th className="py-0.5 px-2">Descrição / Enquadramento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tributosList.map((t: any, idx: number) => {
                    const aliquota = Number(t.percentNominal ?? t.percent ?? t.aliquota ?? 0);
                    const valorTributo = t.valor !== undefined ? Number(t.valor) : (fatBruto > 0 ? (fatBruto * (aliquota / 100)) : 0);
                    const descBase = t.tipoCalculo === 'POR_FORA'
                      ? `Incidente por fora s/ base sem ISS (${formatCurrency(t.baseCalculo || 0)})`
                      : t.tipoCalculo === 'LUCRO_34'
                        ? `Equivalente s/ Serviços (Regra 34% s/ Lucro Operacional)`
                        : (t.descricao || 'Imposto incidente sobre a prestação de serviços');
                    return (
                      <tr key={t.id || idx}>
                        <td className="py-0.5 px-2 font-semibold text-slate-800">{t.nome || t.tributo || `Tributo ${idx + 1}`}</td>
                        <td className="py-0.5 px-2 text-right font-black text-slate-900">{formatPercent(aliquota)}</td>
                        <td className="py-0.5 px-2 text-right font-semibold text-slate-700">{formatCurrency(valorTributo)}</td>
                        <td className="py-0.5 px-2 text-slate-500">{descBase}</td>
                      </tr>
                    );
                  })}
                  {tributosList.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-1 px-2 text-center text-slate-400">Nenhum tributo individual configurado.</td>
                    </tr>
                  )}
                  {tributosList.length > 0 && (
                    <tr className="bg-slate-50 font-bold border-t border-slate-200">
                      <td className="py-0.5 px-2 uppercase">Total de Carga Tributária</td>
                      <td className="py-0.5 px-2 text-right font-black text-[#1B4D3E]">{formatPercent(totalTributosPct)}</td>
                      <td className="py-0.5 px-2 text-right font-black text-[#1B4D3E]">{formatCurrency(valorImpostos)}</td>
                      <td></td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* 3. ENCARGOS SOCIAIS CLT */}
        {/* ========================================================================= */}
        {shouldRender('encargos') && !isSpot && (
          <div className="mb-2">
            {renderSectionHeader('Encargos Sociais & Provisões Trabalhistas CLT', '03')}

            <div className="border border-slate-200 rounded-b overflow-hidden">
              <table className="w-full text-left border-collapse text-[8.5px]">
                <thead>
                  <tr className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                    <th className="py-0.5 px-2">Grupo / Verba Trabalhista</th>
                    <th className="py-0.5 px-2 text-right w-24">Percentual (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposta.encargos && typeof proposta.encargos === 'object' && Object.entries(proposta.encargos).map(([grupoKey, grupoVal]: [string, any]) => {
                    if (!grupoVal || typeof grupoVal !== 'object') return null;
                    const subtotal = Object.values(grupoVal).reduce((a: number, b: any) => a + (Number(b) || 0), 0);
                    return (
                      <React.Fragment key={grupoKey}>
                        <tr className="bg-slate-50 font-black text-slate-800">
                          <td className="py-0.5 px-2 uppercase">{grupoKey}</td>
                          <td className="py-0.5 px-2 text-right font-black text-[#1B4D3E]">{formatPercent(subtotal)}</td>
                        </tr>
                        {Object.entries(grupoVal).map(([itemKey, itemVal]: [string, any]) => (
                          <tr key={itemKey} className="text-slate-600">
                            <td className="py-0.5 px-4 pl-5">{itemKey}</td>
                            <td className="py-0.5 px-2 text-right font-semibold">{formatPercent(itemVal)}</td>
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  })}
                  <tr className="bg-[#1B4D3E] text-white font-black text-[9px]">
                    <td className="py-1 px-2 uppercase tracking-wider">Total Geral de Encargos Sociais</td>
                    <td className="py-1 px-2 text-right font-black">
                      {formatPercent(
                        Object.values(proposta.encargos || {}).reduce((acc: number, g: any) => {
                          if (g && typeof g === 'object') {
                            return acc + Object.values(g).reduce((s: number, v: any) => s + (Number(v) || 0), 0);
                          }
                          return acc;
                        }, 0)
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 4. QUADRO DE EQUIPE / COLABORADORES */}
        {/* ========================================================================= */}
        {shouldRender('quadro') && (
          <div className="mb-2">
            {renderSectionHeader('Quadro de Colaboradores & Postos de Trabalho', '04')}

            <div className="border border-slate-200 rounded-b overflow-hidden">
              <table className="w-full text-left border-collapse text-[8.5px]">
                <thead>
                  <tr className="bg-slate-100 font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200">
                    <th className="py-0.5 px-1.5 w-8 text-center">Qtd</th>
                    <th className="py-0.5 px-1.5">Função Vinculada à CCT</th>
                    <th className="py-0.5 px-1.5">Identificação</th>
                    <th className="py-0.5 px-1.5 w-20">Escala</th>
                    <th className="py-0.5 px-1.5 text-right w-16">Piso CCT</th>
                    <th className="py-0.5 px-1.5 text-right w-16">Adicionais</th>
                    <th className="py-0.5 px-1.5 text-right w-20">Remuneração</th>
                    <th className="py-0.5 px-1.5 text-right w-20">Custo Mensal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposta.equipe.map((p: any, idx: number) => {
                    const itemRes = resultado?.items?.find((x: any) => x.id === p.id);
                    const qty = Number(p.quantidade || 1);
                    const piso = Number(p.cargo?.pisoSalarial || 0);
                    const remu = itemRes?.detalhes?.remuneracao || 0;
                    const custoTot = itemRes?.custoTotalDireto || ((itemRes?.custoTotal || 0) * qty);
                    const extraVal = Number(p.parametrosPosto?.adicionalExtraValor) || 0;
                    const extraNome = p.parametrosPosto?.adicionalExtraNome;

                    return (
                      <tr key={p.id || idx}>
                        <td className="py-0.5 px-1.5 text-center font-black bg-slate-50">{qty}</td>
                        <td className="py-0.5 px-1.5 font-bold text-slate-800">
                          <div>{p.nomeCargo}</div>
                          {p.cctBase?.nome && (
                            <div className="text-[7.5px] text-slate-400 font-semibold">{p.cctBase.nome} ({p.cctBase.uf})</div>
                          )}
                          {extraVal > 0 && (
                            <div className="text-[7.5px] text-amber-700 font-black">
                              ⭐ +{formatCurrency(extraVal)} ({extraNome || 'Adicional Extra'}) [{p.parametrosPosto?.adicionalExtraIncideEncargos !== false ? 'CLT' : 'Indenizatório'}]
                            </div>
                          )}
                        </td>
                        <td className="py-0.5 px-1.5 font-semibold text-slate-700">{p.identificacao || '—'}</td>
                        <td className="py-0.5 px-1.5 text-slate-600 font-semibold">{p.escala || '5x2 (44h)'}</td>
                        <td className="py-0.5 px-1.5 text-right text-slate-700">{formatCurrency(piso)}</td>
                        <td className="py-0.5 px-1.5 text-right text-slate-700">{formatCurrency(remu > piso ? remu - piso : 0)}</td>
                        <td className="py-0.5 px-1.5 text-right font-bold text-slate-900">{formatCurrency(remu)}</td>
                        <td className="py-0.5 px-1.5 text-right font-black text-[#1B4D3E] bg-emerald-50/40">{formatCurrency(custoTot)}</td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-100 font-black text-slate-900">
                    <td className="py-0.5 px-1.5 text-center">{proposta.equipe.reduce((a: number, b: any) => a + Number(b.quantidade || 1), 0)}</td>
                    <td colSpan={5} className="py-0.5 px-1.5 uppercase text-right">Total Mão de Obra</td>
                    <td className="py-0.5 px-1.5 text-right text-[#1B4D3E] font-black">
                      {formatCurrency(resultado?.items?.reduce((a: number, b: any) => a + (b.custoTotalDireto || ((b.custoTotal || 0) * (b.quantidade || 1))), 0) || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 5, 6, 7. INSUMOS (MATERIAIS, MÁQUINAS, DESCARTÁVEIS) */}
        {/* ========================================================================= */}
        {(shouldRender('materiais') || shouldRender('maquinas') || shouldRender('descartaveis')) && (
          <div className="mb-2">
            
            {/* Materiais */}
            {shouldRender('materiais') && (
              <div className="mb-2">
                {renderSectionHeader('Materiais e Produtos de Limpeza', '05')}
                <table className="w-full text-left border border-slate-200 border-collapse text-[8.5px]">
                  <thead>
                    <tr className="bg-slate-100 font-bold text-slate-600 border-b border-slate-200">
                      <th className="py-0.5 px-1.5 w-12">Cód.</th>
                      <th className="py-0.5 px-1.5">Descrição</th>
                      <th className="py-0.5 px-1.5 text-right w-16">Preço Unit.</th>
                      <th className="py-0.5 px-1.5 text-center w-10">Qtd.</th>
                      <th className="py-0.5 px-1.5 text-center w-12">Vida Útil</th>
                      <th className="py-0.5 px-1.5 text-right w-20">Custo Mensal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(proposta.insumos?.detalheMateriais || []).map((m: any, i: number) => (
                      <tr key={i}>
                        <td className="py-0.5 px-1.5 font-mono text-slate-500">{m.codigo}</td>
                        <td className="py-0.5 px-1.5 font-semibold text-slate-800">{m.descricao}</td>
                        <td className="py-0.5 px-1.5 text-right">{formatCurrency(m.precoUnitario)}</td>
                        <td className="py-0.5 px-1.5 text-center">{m.quantidade}</td>
                        <td className="py-0.5 px-1.5 text-center">{m.vidaUtil}m</td>
                        <td className="py-0.5 px-1.5 text-right font-bold text-slate-900">{formatCurrency((Number(m.precoUnitario) * Number(m.quantidade)) / (Number(m.vidaUtil) || 1))}</td>
                      </tr>
                    ))}
                    {(!proposta.insumos?.detalheMateriais || proposta.insumos.detalheMateriais.length === 0) && (
                      <tr><td colSpan={6} className="py-0.5 px-1.5 text-center text-slate-400">Nenhum material cadastrado.</td></tr>
                    )}
                    <tr className="bg-slate-50 font-bold border-t border-slate-200">
                      <td colSpan={5} className="py-0.5 px-1.5 text-right uppercase">Total Materiais Mensal:</td>
                      <td className="py-0.5 px-1.5 text-right font-black text-[#1B4D3E]">{formatCurrency(proposta.insumos?.materiais || 0)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Máquinas - Somente renderiza se houver itens ou se for a tela específica de máquinas */}
            {shouldRender('maquinas') && (mode === 'maquinas' || (proposta.insumos?.detalheMaquinas && proposta.insumos.detalheMaquinas.length > 0)) && (
              <div className="mb-2">
                {renderSectionHeader('Máquinas e Equipamentos', '06')}
                <table className="w-full text-left border border-slate-200 border-collapse text-[8.5px]">
                  <thead>
                    <tr className="bg-slate-100 font-bold text-slate-600 border-b border-slate-200">
                      <th className="py-0.5 px-1.5 w-12">Cód.</th>
                      <th className="py-0.5 px-1.5">Descrição</th>
                      <th className="py-0.5 px-1.5 text-right w-16">Preço Unit.</th>
                      <th className="py-0.5 px-1.5 text-center w-10">Qtd.</th>
                      <th className="py-0.5 px-1.5 text-center w-12">Vida Útil</th>
                      <th className="py-0.5 px-1.5 text-right w-20">Custo Mensal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(proposta.insumos?.detalheMaquinas || []).map((m: any, i: number) => (
                      <tr key={i}>
                        <td className="py-0.5 px-1.5 font-mono text-slate-500">{m.codigo}</td>
                        <td className="py-0.5 px-1.5 font-semibold text-slate-800">{m.descricao}</td>
                        <td className="py-0.5 px-1.5 text-right">{formatCurrency(m.precoUnitario)}</td>
                        <td className="py-0.5 px-1.5 text-center">{m.quantidade}</td>
                        <td className="py-0.5 px-1.5 text-center">{m.vidaUtil}m</td>
                        <td className="py-0.5 px-1.5 text-right font-bold text-slate-900">{formatCurrency((Number(m.precoUnitario) * Number(m.quantidade)) / (Number(m.vidaUtil) || 1))}</td>
                      </tr>
                    ))}
                    {(!proposta.insumos?.detalheMaquinas || proposta.insumos.detalheMaquinas.length === 0) && (
                      <tr><td colSpan={6} className="py-0.5 px-1.5 text-center text-slate-400">Nenhuma máquina cadastrada.</td></tr>
                    )}
                    <tr className="bg-slate-50 font-bold border-t border-slate-200">
                      <td colSpan={5} className="py-0.5 px-1.5 text-right uppercase">Total Máquinas Mensal:</td>
                      <td className="py-0.5 px-1.5 text-right font-black text-[#1B4D3E]">{formatCurrency(proposta.insumos?.maquinas || 0)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Descartáveis - Somente renderiza se houver itens ou se for a tela específica de descartáveis */}
            {shouldRender('descartaveis') && (mode === 'descartaveis' || (proposta.insumos?.detalheDescartaveis && proposta.insumos.detalheDescartaveis.length > 0)) && (
              <div className="mb-2">
                {renderSectionHeader('Descartáveis e Higiene', '07')}
                <table className="w-full text-left border border-slate-200 border-collapse text-[8.5px]">
                  <thead>
                    <tr className="bg-slate-100 font-bold text-slate-600 border-b border-slate-200">
                      <th className="py-0.5 px-1.5 w-12">Cód.</th>
                      <th className="py-0.5 px-1.5">Descrição</th>
                      <th className="py-0.5 px-1.5 text-right w-16">Preço Unit.</th>
                      <th className="py-0.5 px-1.5 text-center w-10">Qtd.</th>
                      <th className="py-0.5 px-1.5 text-center w-12">Vida Útil</th>
                      <th className="py-0.5 px-1.5 text-right w-20">Custo Mensal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(proposta.insumos?.detalheDescartaveis || []).map((m: any, i: number) => (
                      <tr key={i}>
                        <td className="py-0.5 px-1.5 font-mono text-slate-500">{m.codigo}</td>
                        <td className="py-0.5 px-1.5 font-semibold text-slate-800">{m.descricao}</td>
                        <td className="py-0.5 px-1.5 text-right">{formatCurrency(m.precoUnitario)}</td>
                        <td className="py-0.5 px-1.5 text-center">{m.quantidade}</td>
                        <td className="py-0.5 px-1.5 text-center">{m.vidaUtil}m</td>
                        <td className="py-0.5 px-1.5 text-right font-bold text-slate-900">{formatCurrency((Number(m.precoUnitario) * Number(m.quantidade)) / (Number(m.vidaUtil) || 1))}</td>
                      </tr>
                    ))}
                    {(!proposta.insumos?.detalheDescartaveis || proposta.insumos.detalheDescartaveis.length === 0) && (
                      <tr><td colSpan={6} className="py-0.5 px-1.5 text-center text-slate-400">Nenhum descartável cadastrado.</td></tr>
                    )}
                    <tr className="bg-slate-50 font-bold border-t border-slate-200">
                      <td colSpan={5} className="py-0.5 px-1.5 text-right uppercase">Total Descartáveis Mensal:</td>
                      <td className="py-0.5 px-1.5 text-right font-black text-[#1B4D3E]">{formatCurrency(proposta.insumos?.descartaveis || 0)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* 8. EXTRATO DE CUSTOS (MONTANTES A, B, C) */}
        {/* ========================================================================= */}
        {shouldRender('extrato') && (
          <div className="mb-2">
            {renderSectionHeader('Planilha de Custos / Extrato Detalhado', '08')}

            {/* Montante A */}
            <div className="border border-slate-200 rounded-b overflow-hidden mb-1.5">
              <div className="bg-slate-100 text-slate-800 px-2 py-0.5 font-bold text-[8.5px] uppercase border-b border-slate-200">
                Montante "A" - Mão de Obra
              </div>
              <table className="w-full text-left border-collapse text-[8.5px]">
                <thead>
                  <tr className="bg-slate-50 font-semibold border-b border-slate-200 text-slate-600">
                    <th className="py-0.5 px-2">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <span className="col-span-4">Função / Discriminação</span>
                        <span className="col-span-4">Identificação</span>
                        <span className="col-span-4">Escala</span>
                      </div>
                    </th>
                    <th className="py-0.5 px-2 text-center w-12">Qtd</th>
                    <th className="py-0.5 px-2 text-right w-20">Custo Unitário</th>
                    <th className="py-0.5 px-2 text-right w-24">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposta.equipe.map((p: any, idx: number) => {
                    const itemRes = resultado?.items?.find((x: any) => x.id === p.id);
                    const qty = Number(p.quantidade || 1);
                    const custoTot = itemRes?.detalhes?.remuneracao || 0;
                    return (
                      <tr key={idx}>
                        <td className="py-0.5 px-2 font-semibold text-slate-800">
                          <div className="grid grid-cols-12 gap-2 items-center">
                            <span className="col-span-4">{p.nomeCargo}</span>
                            <span className="col-span-4 font-medium text-slate-700">{p.identificacao || '—'}</span>
                            <span className="col-span-4 font-medium text-slate-700">{p.escala || '—'}</span>
                          </div>
                        </td>
                        <td className="py-0.5 px-2 text-center font-bold">{qty}</td>
                        <td className="py-0.5 px-2 text-right">{formatCurrency(custoTot)}</td>
                        <td className="py-0.5 px-2 text-right font-bold text-slate-900 bg-emerald-50/20">{formatCurrency(custoTot * qty)}</td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={3} className="py-0.5 px-2 text-right">1) Total Remuneração Função</td>
                    <td className="py-0.5 px-2 text-right font-bold text-slate-900">
                      {formatCurrency(resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.remuneracao || 0) * (i.quantidade || 1)), 0) || 0)}
                    </td>
                  </tr>
                  {!isSpot && (
                    <>
                      <tr>
                        <td className="py-0.5 px-2 font-semibold text-slate-700">2) Encargos Sociais</td>
                        <td className="py-0.5 px-2 text-center font-bold text-slate-800">
                          {formatPercent(
                            ['grupoA', 'grupoB', 'grupoC', 'grupoD', 'grupoE', 'grupoF'].reduce((acc, k) => {
                              const g = proposta.encargos?.[k];
                              if (g && typeof g === 'object') {
                                return acc + Object.values(g).reduce((s: number, v: any) => s + (Number(v) || 0), 0);
                              }
                              return acc;
                            }, 0)
                          )}
                        </td>
                        <td className="py-0.5 px-2 text-right text-slate-400">-</td>
                        <td className="py-0.5 px-2 text-right font-bold text-slate-900">
                          {formatCurrency(resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.encargos || 0) * (i.quantidade || 1)), 0) || 0)}
                        </td>
                      </tr>
                      {(() => {
                        const totalOutros = resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.outrosBlocoA || 0) * (i.quantidade || 1)), 0) || 0;
                        const itemExtra = proposta.equipe.find((p: any) => p.parametrosPosto?.adicionalExtraIncideEncargos === false && Number(p.parametrosPosto?.adicionalExtraValor) > 0);
                        const hasIndenizatorio = totalOutros > 0;
                        const labelOutros = hasIndenizatorio
                          ? `3) Outros (${itemExtra?.parametrosPosto?.adicionalExtraNome || 'Adicional Extra / Verba Indenizatória'})`
                          : null;
                        const customEncargos = Array.isArray(proposta.encargos?.outrosEncargos) ? proposta.encargos.outrosEncargos : [];
                        return (
                          <>
                            {hasIndenizatorio && (
                              <tr>
                                <td className="py-0.5 px-2 font-semibold text-slate-700">{labelOutros}</td>
                                <td className="py-0.5 px-2 text-center text-slate-400">-</td>
                                <td className="py-0.5 px-2 text-right text-slate-400">-</td>
                                <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(totalOutros)}</td>
                              </tr>
                            )}
                            {customEncargos.map((item: any, idx: number) => {
                              const rowNum = (hasIndenizatorio ? 4 : 3) + idx;
                              return (
                                <tr key={item.id || idx}>
                                  <td className="py-0.5 px-2 font-semibold text-slate-700">{rowNum}) {item.descricao || 'Encargo / Verba Adicional'}</td>
                                  <td className="py-0.5 px-2 text-center text-slate-400">-</td>
                                  <td className="py-0.5 px-2 text-right text-slate-400">-</td>
                                  <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(Number(item.valor) || 0)}</td>
                                </tr>
                              );
                            })}
                          </>
                        );
                      })()}
                    </>
                  )}
                  <tr className="bg-[#1B4D3E] text-white font-black text-[9px]">
                    <td colSpan={3} className="py-0.5 px-2 uppercase text-right">Total Montante "A" (Mão de Obra)</td>
                    <td className="py-0.5 px-2 text-right font-black">
                      {formatCurrency(
                        (resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.blocoA || 0) * (i.quantidade || 1)), 0) || 0) +
                        (Array.isArray(proposta.encargos?.outrosEncargos)
                          ? proposta.encargos.outrosEncargos.reduce((a: number, b: any) => a + (Number(b.valor) || 0), 0)
                          : 0)
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Montante B */}
            <div className="border border-slate-200 rounded overflow-hidden mb-1.5">
              <div className="bg-slate-100 text-slate-800 px-2 py-0.5 font-bold text-[8.5px] uppercase border-b border-slate-200">
                Montante "B" - Insumos
              </div>
              <table className="w-full text-left border-collapse text-[8.5px]">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-0.5 px-2 font-semibold">1) Uniformes e EPIs</td>
                    <td className="py-0.5 px-2 text-right font-bold text-slate-900 w-24">{formatCurrency(resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.ativos || 0) * (i.quantidade || 1)), 0) || 0)}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-2 font-semibold">2) Materiais e Produtos de Limpeza</td>
                    <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(proposta.insumos?.materiais || 0)}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-2 font-semibold">3) Máquinas e Equipamentos</td>
                    <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(proposta.insumos?.maquinas || 0)}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-2 font-semibold">4) Descartáveis</td>
                    <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(proposta.insumos?.descartaveis || 0)}</td>
                  </tr>
                  {/* Linhas dinâmicas adicionais */}
                  {Array.isArray(proposta.insumos?.outrosCustos) && proposta.insumos.outrosCustos.length > 0 ? (
                    proposta.insumos.outrosCustos.map((item: any, idx: number) => (
                      <tr key={item.id || idx}>
                        <td className="py-0.5 px-2 font-semibold">{5 + idx}) {item.descricao || 'Custo / Serviço Adicional'}</td>
                        <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(Number(item.valor) || 0)}</td>
                      </tr>
                    ))
                  ) : ((proposta.insumos?.servicos || 0) > 0 ? (
                    <tr>
                      <td className="py-0.5 px-2 font-semibold">5) {proposta.insumos?.servicosDescricao || 'Serviços'}</td>
                      <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(proposta.insumos?.servicos || 0)}</td>
                    </tr>
                  ) : null)}
                  <tr className="bg-[#1B4D3E] text-white font-black text-[9px]">
                    <td className="py-0.5 px-2 uppercase text-right">Total Montante "B" (Insumos)</td>
                    <td className="py-0.5 px-2 text-right font-black">
                      {formatCurrency(
                        (resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.ativos || 0) * (i.quantidade || 1)), 0) || 0) +
                        (proposta.insumos?.materiais || 0) +
                        (proposta.insumos?.maquinas || 0) +
                        (proposta.insumos?.descartaveis || 0) +
                        (Array.isArray(proposta.insumos?.outrosCustos) && proposta.insumos.outrosCustos.length > 0
                          ? proposta.insumos.outrosCustos.reduce((acc: number, c: any) => acc + (Number(c.valor) || 0), 0)
                          : (proposta.insumos?.servicos || 0))
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Montante C */}
            {!isSpot && (
              <div className="border border-slate-200 rounded overflow-hidden mb-1.5">
                <div className="bg-slate-100 text-slate-800 px-2 py-0.5 font-bold text-[8.5px] uppercase border-b border-slate-200">
                  Montante "C" - Benefícios, Dedutíveis e Reservas
                </div>
                <table className="w-full text-left border-collapse text-[8.5px]">
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const b = resultado?.items?.reduce((acc: any, i: any) => {
                        const d = i.detalhes?.detalheBlocoC;
                        return {
                          va: acc.va + (d?.va || 0) * i.quantidade,
                          vt: acc.vt + (d?.vt || 0) * i.quantidade,
                          sindicato: acc.sindicato + (d?.custosSindicato || 0) * i.quantidade,
                          vaFerias: acc.vaFerias + (d?.vaFerias || 0) * i.quantidade,
                          cesta: acc.cesta + (d?.cestaBasica || 0) * i.quantidade,
                          assiduidade: acc.assiduidade + (d?.adicionalAssiduidade || 0) * i.quantidade,
                          descontoVA: acc.descontoVA + (d?.descontoVA || 0) * i.quantidade,
                          descontoVT: acc.descontoVT + (d?.descontoVT || 0) * i.quantidade,
                          exames: acc.exames + (d?.exames || 0) * i.quantidade,
                          reservaTecnica: acc.reservaTecnica + (d?.reservaTecnica || 0) * i.quantidade,
                          reservaTecnicaPct: d?.reservaTecnicaPct || acc.reservaTecnicaPct,
                          manutencao: acc.manutencao + (d?.manutencao || 0) * i.quantidade,
                          manutencaoPct: d?.manutencaoPct || acc.manutencaoPct,
                          outros: acc.outros + (d?.outros || 0) * i.quantidade,
                        };
                      }, {
                        va: 0, vt: 0, sindicato: 0, vaFerias: 0, cesta: 0, assiduidade: 0,
                        descontoVA: 0, descontoVT: 0, exames: 0, reservaTecnica: 0,
                        reservaTecnicaPct: 0, manutencao: 0, manutencaoPct: 0, outros: 0
                      }) || {
                        va: 0, vt: 0, sindicato: 0, vaFerias: 0, cesta: 0, assiduidade: 0,
                        descontoVA: 0, descontoVT: 0, exames: 0, reservaTecnica: 0,
                        reservaTecnicaPct: 0, manutencao: 0, manutencaoPct: 0, outros: 0
                      };

                      const customBeneficios = Array.isArray(proposta.premissas?.outrosBeneficios)
                        ? proposta.premissas.outrosBeneficios
                        : [];

                      return (
                        <>
                          <tr><td className="py-0.5 px-2">1) Vale Alimentação / Refeição</td><td className="py-0.5 px-2 text-right font-bold w-24">{formatCurrency(b.va)}</td></tr>
                          <tr><td className="py-0.5 px-2">2) Vale Transporte</td><td className="py-0.5 px-2 text-right font-bold">{formatCurrency(b.vt)}</td></tr>
                          <tr><td className="py-0.5 px-2">3) Custos Sindicato / Assistencial</td><td className="py-0.5 px-2 text-right font-bold">{formatCurrency(b.sindicato)}</td></tr>
                          {b.vaFerias > 0 && <tr><td className="py-0.5 px-2">4) Vale Alimentação Sobre Férias</td><td className="py-0.5 px-2 text-right font-bold">{formatCurrency(b.vaFerias)}</td></tr>}
                          <tr><td className="py-0.5 px-2">5) Cesta Básica / Benefício Social</td><td className="py-0.5 px-2 text-right font-bold">{formatCurrency(b.cesta)}</td></tr>
                          {b.assiduidade > 0 && <tr><td className="py-0.5 px-2">5.1) Adicional Assiduidade (Posto)</td><td className="py-0.5 px-2 text-right font-bold">{formatCurrency(b.assiduidade)}</td></tr>}
                          {b.descontoVA !== 0 && (
                            <tr className="text-red-700">
                              <td className="py-0.5 px-2 font-semibold">6) Desconto Legal de VA (-)</td>
                              <td className="py-0.5 px-2 text-right font-bold">-{formatCurrency(Math.abs(b.descontoVA))}</td>
                            </tr>
                          )}
                          {b.descontoVT !== 0 && (
                            <tr className="text-red-700">
                              <td className="py-0.5 px-2 font-semibold">7) Desconto Legal de VT (-)</td>
                              <td className="py-0.5 px-2 text-right font-bold">-{formatCurrency(Math.abs(b.descontoVT))}</td>
                            </tr>
                          )}
                          {b.exames > 0 && <tr><td className="py-0.5 px-2">8) Exames Médicos Ocupacionais</td><td className="py-0.5 px-2 text-right font-bold">{formatCurrency(b.exames)}</td></tr>}
                          {b.reservaTecnica > 0 && (
                            <tr>
                              <td className="py-0.5 px-2">9) Reserva Técnica ({Number(b.reservaTecnicaPct || 0).toFixed(2)}%)</td>
                              <td className="py-0.5 px-2 text-right font-bold">{formatCurrency(b.reservaTecnica)}</td>
                            </tr>
                          )}
                          {b.manutencao > 0 && (
                            <tr>
                              <td className="py-0.5 px-2">10) Manutenção de Equipamentos ({Number(b.manutencaoPct || 0).toFixed(2)}%)</td>
                              <td className="py-0.5 px-2 text-right font-bold">{formatCurrency(b.manutencao)}</td>
                            </tr>
                          )}
                          {b.outros > 0 && <tr><td className="py-0.5 px-2">11) Outros Benefícios</td><td className="py-0.5 px-2 text-right font-bold">{formatCurrency(b.outros)}</td></tr>}
                          {customBeneficios.map((item: any, idx: number) => (
                            <tr key={item.id || idx}>
                              <td className="py-0.5 px-2">{item.descricao || 'Benefício / Custo Extra'}</td>
                              <td className="py-0.5 px-2 text-right font-bold">{formatCurrency(Number(item.valor) || 0)}</td>
                            </tr>
                          ))}
                          <tr className="bg-[#1B4D3E] text-white font-black text-[9px]">
                            <td className="py-0.5 px-2 uppercase text-right">Total Montante "C" (Benefícios Líquidos)</td>
                            <td className="py-0.5 px-2 text-right font-black">
                              {formatCurrency(
                                (resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.beneficios || 0) * (i.quantidade || 1)), 0) || 0) +
                                customBeneficios.reduce((a: number, bItem: any) => a + (Number(bItem.valor) || 0), 0)
                              )}
                            </td>
                          </tr>
                        </>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
            )}

            {/* Montante D (BDI) + Impostos + Fechamento Geral do Extrato */}
            {(() => {
              const taxaAdmPct = Number(proposta.premissas?.taxaAdm ?? 0);
              const lucroPct = Number(proposta.premissas?.margemLucro ?? 0);
              const comissaoPct = Number(proposta.premissas?.comissaoVendedor ?? 0);
              const valorAdm = Number(resultado?.taxaAdm || 0);
              const valorLucro = Number(resultado?.margemLucro || 0);
              const valorComissao = Number(resultado?.comissaoVendedor || 0);
              const custoDiretoTotal = Number(resultado?.custoDiretoTotal || resultado?.custoTotal || 0);
              const totalABCD = custoDiretoTotal + valorAdm + valorLucro + valorComissao;

              const todosTributos =
                Array.isArray(resultado?.tributosDetalhados) && resultado.tributosDetalhados.length > 0
                  ? resultado.tributosDetalhados
                  : (proposta.premissas?.tributos || []).map((t: any) => ({
                      id: t.id,
                      nome: t.nome,
                      percentNominal: Number(t.percent ?? t.aliquota ?? 0),
                      valor: (Number(resultado?.faturamentoBruto || 0) * Number(t.percent ?? t.aliquota ?? 0)) / 100,
                      baseCalculo: Number(resultado?.faturamentoBruto || 0),
                      tipoCalculo: 'POR_DENTRO',
                    }));

              const tributosDentro = todosTributos.filter((t: any) => t.tipoCalculo !== 'POR_FORA');
              const tributosFora = todosTributos.filter((t: any) => t.tipoCalculo === 'POR_FORA');
              const hasPorFora = tributosFora.length > 0;

              const somaDentroPct = tributosDentro.reduce((acc: number, t: any) => acc + (Number(t.percentNominal) || 0), 0);
              const somaDentroVal = tributosDentro.reduce((acc: number, t: any) => acc + (Number(t.valor) || 0), 0);
              const somaForaPct = tributosFora.reduce((acc: number, t: any) => acc + (Number(t.percentNominal) || 0), 0);
              const somaForaVal = tributosFora.reduce((acc: number, t: any) => acc + (Number(t.valor) || 0), 0);
              const faturamentoBruto = Number(resultado?.faturamentoBruto || 0);
              const precoBaseServico = Number(resultado?.precoBaseSemIva) || (faturamentoBruto - somaForaVal);
              const baseSemIss = Number(resultado?.baseCalculoIva) || precoBaseServico;

              return (
                <div className="border border-slate-200 rounded overflow-hidden">
                  <div className="bg-slate-100 text-slate-800 px-2 py-0.5 font-bold text-[8.5px] uppercase border-b border-slate-200">
                    Montante "D" (BDI), Tributos e Fechamento da Proposta
                  </div>
                  <table className="w-full text-left border-collapse text-[8.5px]">
                    <tbody className="divide-y divide-slate-100">
                      <tr className="bg-slate-50 font-bold">
                        <td className="py-0.5 px-2 uppercase">Subtotal Operacional Direto (Montantes A + B + C)</td>
                        <td className="py-0.5 px-2 text-center w-20 text-slate-500">-</td>
                        <td className="py-0.5 px-2 text-right font-black w-24 text-slate-900">{formatCurrency(custoDiretoTotal)}</td>
                      </tr>
                      <tr>
                        <td className="py-0.5 px-2 font-semibold">Administração Central (BDI)</td>
                        <td className="py-0.5 px-2 text-center font-bold text-slate-600">{formatPercent(taxaAdmPct)}</td>
                        <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(valorAdm)}</td>
                      </tr>
                      <tr>
                        <td className="py-0.5 px-2 font-semibold">Margem de Lucro</td>
                        <td className="py-0.5 px-2 text-center font-bold text-slate-600">{formatPercent(lucroPct)}</td>
                        <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(valorLucro)}</td>
                      </tr>
                      { (comissaoPct > 0 || valorComissao > 0) && (
                        <tr>
                          <td className="py-0.5 px-2 font-semibold">Comissão Comercial</td>
                          <td className="py-0.5 px-2 text-center font-bold text-slate-600">{formatPercent(comissaoPct)}</td>
                          <td className="py-0.5 px-2 text-right font-bold text-slate-900">{formatCurrency(valorComissao)}</td>
                        </tr>
                      )}
                      <tr className="bg-emerald-50 font-bold">
                        <td className="py-0.5 px-2 uppercase text-[#1B4D3E]">Total dos Montantes "A + B + C + D"</td>
                        <td className="py-0.5 px-2 text-center text-[#1B4D3E]">{formatPercent(taxaAdmPct + lucroPct + comissaoPct)}</td>
                        <td className="py-0.5 px-2 text-right font-black text-[#1B4D3E]">{formatCurrency(totalABCD)}</td>
                      </tr>

                      {/* Impostos Por Dentro */}
                      <tr className="bg-slate-100 font-bold text-slate-800">
                        <td className="py-0.5 px-2 uppercase">
                          {hasPorFora ? 'Impostos s/ Serviços (Por Dentro)' : 'Impostos Fiscais s/ Faturamento'}
                        </td>
                        <td className="py-0.5 px-2 text-center">{formatPercent(somaDentroPct)}</td>
                        <td className="py-0.5 px-2 text-right">{formatCurrency(somaDentroVal)}</td>
                      </tr>
                      {tributosDentro.map((t: any, i: number) => (
                        <tr key={t.id || `pdf-dentro-${i}`}>
                          <td className="py-0.5 px-2 pl-4 text-slate-700">• {t.nome}</td>
                          <td className="py-0.5 px-2 text-center text-slate-600">{formatPercent(t.percentNominal)}</td>
                          <td className="py-0.5 px-2 text-right font-semibold text-slate-800">{formatCurrency(t.valor)}</td>
                        </tr>
                      ))}

                      {/* IVA Por Fora (Reforma Tributária CBS/IBS) */}
                      {hasPorFora && (
                        <>
                          <tr className="bg-slate-800 text-white font-bold">
                            <td colSpan={2} className="py-0.5 px-2 uppercase text-right">
                              Valor da Prestação dos Serviços (Antes da CBS/IBS)
                            </td>
                            <td className="py-0.5 px-2 text-right font-black">{formatCurrency(precoBaseServico)}</td>
                          </tr>
                          <tr className="bg-amber-100 font-bold text-slate-900">
                            <td className="py-0.5 px-2 uppercase">
                              IVA Sobre Consumo — Por Fora (Base s/ ISS: {formatCurrency(baseSemIss)})
                            </td>
                            <td className="py-0.5 px-2 text-center">{formatPercent(somaForaPct)}</td>
                            <td className="py-0.5 px-2 text-right">{formatCurrency(somaForaVal)}</td>
                          </tr>
                          {tributosFora.map((t: any, i: number) => (
                            <tr key={t.id || `pdf-fora-${i}`}>
                              <td className="py-0.5 px-2 pl-4 text-slate-700">
                                • {t.nome} (s/ {formatCurrency(t.baseCalculo || baseSemIss)} sem ISS)
                              </td>
                              <td className="py-0.5 px-2 text-center text-slate-600">{formatPercent(t.percentNominal)}</td>
                              <td className="py-0.5 px-2 text-right font-semibold text-slate-800">{formatCurrency(t.valor)}</td>
                            </tr>
                          ))}
                        </>
                      )}

                      {/* Total Geral Mensal e Anual */}
                      <tr className="bg-[#1B4D3E] text-white font-black text-[9.5px]">
                        <td colSpan={2} className="py-1 px-2 uppercase text-right">
                          Total Geral Mensal (Montantes A+B+C+D + Impostos)
                        </td>
                        <td className="py-1 px-2 text-right font-black">{formatCurrency(faturamentoBruto)}</td>
                      </tr>
                      {!isSpot && (
                        <tr className="bg-slate-900 text-white font-bold text-[8.5px]">
                          <td colSpan={2} className="py-0.5 px-2 uppercase text-right">
                            Valor Global Anual do Contrato (12 Meses)
                          </td>
                          <td className="py-0.5 px-2 text-right font-black">{formatCurrency(faturamentoBruto * 12)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        )}

        {/* ========================================================================= */}
        {/* 9. RESUMO DA PROPOSTA / INDICADORES */}
        {/* ========================================================================= */}
        {shouldRender('resumo') && (() => {
          const fatBruto = Number(resultado?.faturamentoBruto || 0);
          const totalTributosPct = (proposta.premissas?.tributos || []).reduce((acc: number, t: any) => acc + Number(t.percent ?? t.aliquota ?? 0), 0);
          const valorImpostos = Number(resultado?.impostosTotais ?? (fatBruto * (totalTributosPct / 100)));
          const custoDireto = Number(resultado?.custoDiretoTotal || resultado?.custoTotal || 0);
          const valorLucro = Number(resultado?.margemLucro || 0);
          const valorAdm = Number(resultado?.taxaAdm || 0);

          return (
          <div className="mb-2">
            {renderSectionHeader('Resumo Executivo da Proposta Comercial', '09')}

            <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-50 border-x border-slate-200">
              <div className="bg-emerald-900 text-white p-1.5 rounded text-center">
                <span className="text-[7.5px] uppercase font-bold tracking-widest text-emerald-200 block">
                  Preço Mensal Sugerido (Faturamento Bruto)
                </span>
                <span className="text-base font-black">{formatCurrency(fatBruto)}</span>
                <span className="text-[7.5px] text-emerald-300 block">Anual: {formatCurrency(fatBruto * 12)}</span>
              </div>
              <div className="bg-slate-800 text-white p-1.5 rounded text-center">
                <span className="text-[7.5px] uppercase font-bold tracking-widest text-slate-300 block">
                  Custo Operacional Direto Mensal
                </span>
                <span className="text-base font-black">{formatCurrency(custoDireto)}</span>
                <span className="text-[7.5px] text-slate-300 block">Anual: {formatCurrency(custoDireto * 12)}</span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-b overflow-hidden">
              <table className="w-full text-left border-collapse text-[8.5px]">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-0.5 px-2 font-semibold text-slate-700">Total Montante A (Mão de Obra e Encargos)</td>
                    <td className="py-0.5 px-2 text-right font-bold text-slate-900">
                      {formatCurrency(
                        (resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.blocoA || 0) * (i.quantidade || 1)), 0) || 0) +
                        (Array.isArray(proposta.encargos?.outrosEncargos)
                          ? proposta.encargos.outrosEncargos.reduce((a: number, b: any) => a + (Number(b.valor) || 0), 0)
                          : 0)
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-2 font-semibold text-slate-700">Total Montante B (Insumos, Máquinas e Uniformes)</td>
                    <td className="py-0.5 px-2 text-right font-bold text-slate-900">
                      {formatCurrency(
                        (resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.ativos || 0) * (i.quantidade || 1)), 0) || 0) +
                        (proposta.insumos?.materiais || 0) +
                        (proposta.insumos?.maquinas || 0) +
                        (proposta.insumos?.descartaveis || 0) +
                        (Array.isArray(proposta.insumos?.outrosCustos) && proposta.insumos.outrosCustos.length > 0
                          ? proposta.insumos.outrosCustos.reduce((acc: number, c: any) => acc + (Number(c.valor) || 0), 0)
                          : (proposta.insumos?.servicos || 0))
                      )}
                    </td>
                  </tr>
                  {!isSpot && (
                    <tr>
                      <td className="py-0.5 px-2 font-semibold text-slate-700">Total Montante C (Benefícios)</td>
                      <td className="py-0.5 px-2 text-right font-bold text-slate-900">
                        {formatCurrency(
                          (resultado?.items?.reduce((a: any, i: any) => a + ((i.detalhes?.beneficios || 0) * (i.quantidade || 1)), 0) || 0) +
                          (Array.isArray(proposta.premissas?.outrosBeneficios)
                            ? proposta.premissas.outrosBeneficios.reduce((a: number, b: any) => a + (Number(b.valor) || 0), 0)
                            : 0)
                        )}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-slate-50 font-bold">
                    <td className="py-0.5 px-2 uppercase">Custo Direto Total</td>
                    <td className="py-0.5 px-2 text-right font-black text-slate-900">{formatCurrency(custoDireto)}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-2 text-slate-700">Taxa Administrativa (BDI)</td>
                    <td className="py-0.5 px-2 text-right font-semibold text-slate-800">{formatCurrency(valorAdm)}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-2 text-slate-700">Tributos e Impostos Fiscais ({totalTributosPct.toFixed(2)}%)</td>
                    <td className="py-0.5 px-2 text-right font-bold text-red-700">{formatCurrency(valorImpostos)}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 px-2 text-slate-700">Margem de Lucro / Contribuição</td>
                    <td className="py-0.5 px-2 text-right font-bold text-emerald-700">{formatCurrency(valorLucro)}</td>
                  </tr>
                  <tr className="bg-[#1B4D3E] text-white font-black text-[9px]">
                    <td className="py-1 px-2 uppercase">Faturamento Bruto Mensal Sugerido</td>
                    <td className="py-1 px-2 text-right font-black">{formatCurrency(fatBruto)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Resumo Consolidado por Identificação / Unidade (quando preenchido na Aba 4) */}
            {(() => {
              const hasIdent = (proposta.equipe || []).some((p: any) => String(p.identificacao || '').trim() !== '');
              if (!hasIdent) return null;

              const txAdmF = (proposta.premissas?.taxaAdm || 0) / 100;
              const txLucroF = (proposta.premissas?.margemLucro || 0) / 100;
              const divTrib =
                resultado?.divisor && resultado.divisor > 0 && resultado.divisor < 1
                  ? resultado.divisor
                  : (1 - (totalTributosPct / 100) || 0.8375);
              const cascata = (c: number) => {
                const v = (Number(c) || 0) * (1 + txAdmF) * (1 + txLucroF);
                return divTrib > 0 ? v / divTrib : v;
              };

              const matMap = new Map<string, number>();
              const maqMap = new Map<string, number>();
              const descMap = new Map<string, number>();
              let gMat = 0, gMaq = 0, gDesc = 0;

              (proposta.insumos?.detalheMateriais || []).forEach((it: any) => {
                const v = cascata(Number(it.custoMensal || 0));
                const u = String(it.unidadeVinculada || '').trim();
                if (u) matMap.set(u, (matMap.get(u) || 0) + v); else gMat += v;
              });
              (proposta.insumos?.detalheMaquinas || []).forEach((it: any) => {
                const v = cascata(Number(it.custoMensal || 0));
                const u = String(it.unidadeVinculada || '').trim();
                if (u) maqMap.set(u, (maqMap.get(u) || 0) + v); else gMaq += v;
              });
              (proposta.insumos?.detalheDescartaveis || []).forEach((it: any) => {
                const v = cascata(Number(it.custoMensal || 0));
                const u = String(it.unidadeVinculada || '').trim();
                if (u) descMap.set(u, (descMap.get(u) || 0) + v); else gDesc += v;
              });

              const consumed = new Set<string>();
              const rows = (proposta.equipe || []).map((p: any, idx: number) => {
                const it = resultado?.items?.find((x: any) => x.id === p.id);
                const mo = Number(it?.precoVenda || 0);
                const qty = Number(p.quantidade || 1);
                const ident = String(p.identificacao || '').trim();
                let mat = 0, maq = 0, desc = 0;
                if (ident && !consumed.has(ident)) {
                  consumed.add(ident);
                  mat = matMap.get(ident) || 0;
                  maq = maqMap.get(ident) || 0;
                  desc = descMap.get(ident) || 0;
                }
                return { key: p.id || idx, nomeCargo: p.nomeCargo, ident, escala: p.escala || '—', qty, mo, mat, maq, desc };
              });

              for (const [u, v] of matMap.entries()) if (!consumed.has(u)) gMat += v;
              for (const [u, v] of maqMap.entries()) if (!consumed.has(u)) gMaq += v;
              for (const [u, v] of descMap.entries()) if (!consumed.has(u)) gDesc += v;
              const gTotal = gMat + gMaq + gDesc;

              return (
                <div className="mt-2 border border-slate-200 rounded overflow-hidden">
                  <div className="bg-slate-800 text-white px-2 py-1 text-[8px] font-black uppercase tracking-wider">
                    Resumo Consolidado por Posto / Identificação (Preço de Venda Final)
                  </div>
                  <table className="w-full text-left border-collapse text-[8px]">
                    <thead>
                      <tr className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                        <th className="py-0.5 px-1.5">Função</th>
                        <th className="py-0.5 px-1.5">Identificação</th>
                        <th className="py-0.5 px-1.5">Escala</th>
                        <th className="py-0.5 px-1.5 text-center w-8">Qtd</th>
                        <th className="py-0.5 px-1.5 text-right">Mão de Obra</th>
                        <th className="py-0.5 px-1.5 text-right">Materiais</th>
                        <th className="py-0.5 px-1.5 text-right">Máquinas</th>
                        <th className="py-0.5 px-1.5 text-right">Descart.</th>
                        <th className="py-0.5 px-1.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((r: any) => (
                        <tr key={r.key}>
                          <td className="py-0.5 px-1.5 font-semibold text-slate-800">{r.nomeCargo}</td>
                          <td className="py-0.5 px-1.5 font-medium text-slate-700">{r.ident || '—'}</td>
                          <td className="py-0.5 px-1.5 text-slate-600">{r.escala}</td>
                          <td className="py-0.5 px-1.5 text-center font-bold">{r.qty}</td>
                          <td className="py-0.5 px-1.5 text-right">{formatCurrency(r.mo)}</td>
                          <td className="py-0.5 px-1.5 text-right">{formatCurrency(r.mat)}</td>
                          <td className="py-0.5 px-1.5 text-right">{formatCurrency(r.maq)}</td>
                          <td className="py-0.5 px-1.5 text-right">{formatCurrency(r.desc)}</td>
                          <td className="py-0.5 px-1.5 text-right font-black text-slate-900 bg-emerald-50/30">
                            {formatCurrency(r.mo + r.mat + r.maq + r.desc)}
                          </td>
                        </tr>
                      ))}
                      {gTotal > 0.01 && (
                        <tr className="bg-amber-50/40">
                          <td colSpan={4} className="py-0.5 px-1.5 italic text-slate-600">Itens Globais (Sem vínculo)</td>
                          <td className="py-0.5 px-1.5 text-right">—</td>
                          <td className="py-0.5 px-1.5 text-right">{formatCurrency(gMat)}</td>
                          <td className="py-0.5 px-1.5 text-right">{formatCurrency(gMaq)}</td>
                          <td className="py-0.5 px-1.5 text-right">{formatCurrency(gDesc)}</td>
                          <td className="py-0.5 px-1.5 text-right font-bold">{formatCurrency(gTotal)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* 10. DRE DO PROJETO (12 MESES) */}
        {/* ========================================================================= */}
        {shouldRender('dre') && !isSpot && (
          <div className="mb-2">
            {renderSectionHeader('DRE - Demonstrativo de Resultado do Exercício (12 Meses)', '10')}

            <div className="border border-slate-200 rounded-b overflow-hidden">
              <table className="w-full text-left border-collapse text-[8px]">
                <thead>
                  <tr className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                    <th className="py-0.5 px-1.5">Conta / Descrição</th>
                    <th className="py-0.5 px-1.5 text-right w-20">Mensal (R$)</th>
                    <th className="py-0.5 px-1.5 text-right w-20">Anual (R$)</th>
                    <th className="py-0.5 px-1.5 text-right w-14">% Rec.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(() => {
                    const rec = Number(resultado?.faturamentoBruto || 0);
                    const totalTributosPct = (proposta.premissas?.tributos || []).reduce((acc: number, t: any) => acc + Number(t.percent ?? t.aliquota ?? 0), 0);
                    const imp = Number(resultado?.impostosTotais ?? (rec * (totalTributosPct / 100)));
                    const recLiq = rec - imp;
                    const custoTot = Number(resultado?.custoDiretoTotal || resultado?.custoTotal || 0);
                    const margem = recLiq - custoTot;

                    const row = (label: string, val: number, isHeader = false, isHighlight = false) => {
                      const pct = rec > 0 ? (val / rec) * 100 : 0;
                      return (
                        <tr className={`${isHeader ? 'bg-slate-50 font-bold' : ''} ${isHighlight ? 'bg-emerald-50/60 font-black text-[#1B4D3E]' : ''}`}>
                          <td className="py-0.5 px-1.5">{label}</td>
                          <td className="py-0.5 px-1.5 text-right">{formatCurrency(val)}</td>
                          <td className="py-0.5 px-1.5 text-right">{formatCurrency(val * 12)}</td>
                          <td className="py-0.5 px-1.5 text-right">{pct.toFixed(1)}%</td>
                        </tr>
                      );
                    };

                    return (
                      <>
                        {row('01. RECEITA OPERACIONAL BRUTA', rec, true, true)}
                        {row('02. DEDUÇÕES DA RECEITA (IMPOSTOS)', imp, false)}
                        {row('02.1 - RECEITA OPERACIONAL LÍQUIDA', recLiq, true)}
                        {row('03. CUSTOS OPERACIONAIS DIRETOS', custoTot, false)}
                        {row('04. MARGEM BRUTA CONTRIBUÍDA', margem, true, true)}
                      </>
                    );
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-2 text-center text-[8px] text-slate-400 border-t border-slate-200 pt-0.5">
          Documento gerado eletronicamente pelo SmartBid Hub • Sistema de Formação de Preço de Vendas (FPV)
        </div>

      </div>
    </>
  );
}
