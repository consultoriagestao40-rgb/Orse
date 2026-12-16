import React, { useState, useEffect, useRef } from 'react';
import numeroPorExtenso from '@/lib/numeroPorExtenso';
import { RichTextDisplay, isHtmlContent } from '@/components/RichTextField';

export default function DocumentoA4({ proposta, resultado, empresaEmissora, templates, onUpdateClausulas, onUpdateCliente, onUpdateItens, isPublicView = false }: { proposta: any, resultado: any, empresaEmissora: any, templates?: any[], onUpdateClausulas?: (c: any[]) => void, onUpdateCliente?: (c: any) => void, onUpdateItens?: (i: any[]) => void, isPublicView?: boolean }) {
  const color = proposta.tenant?.primaryColor || '#1B4D3E';
  
  const getThemeColors = (hex: string) => {
    let c = hex.replace('#', '').trim();
    if (c.length === 3) {
      c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    }
    if (c.length !== 6) {
      c = '1B4D3E';
    }

    const r = parseInt(c.substring(0, 2), 16);
    const g = parseInt(c.substring(2, 4), 16);
    const b = parseInt(c.substring(4, 6), 16);

    const darken = (val: number, amt: number) => Math.max(0, val - amt);
    const rHover = darken(r, 20);
    const gHover = darken(g, 20);
    const bHover = darken(b, 20);
    const hexHover = '#' + ((1 << 24) + (rHover << 16) + (gHover << 8) + bHover).toString(16).slice(1);

    const hexLight = `rgba(${r}, ${g}, ${b}, 0.08)`;
    
    const rDark = darken(r, 45);
    const gDark = darken(g, 45);
    const bDark = darken(b, 45);
    const hexDark = '#' + ((1 << 24) + (rDark << 16) + (gDark << 8) + bDark).toString(16).slice(1);

    return {
      primary: '#' + c,
      rgb: `${r}, ${g}, ${b}`,
      hover: hexHover,
      light: hexLight,
      dark: hexDark,
    };
  };

  const theme = getThemeColors(color);

  const themeStyleHtml = `
    :root {
      --primary-color: ${theme.primary};
      --primary-color-rgb: ${theme.rgb};
      --primary-color-hover: ${theme.hover};
      --primary-color-light: ${theme.light};
      --primary-color-dark: ${theme.dark};
    }
    
    /* Override classes Tailwind do verde padrão */
    .bg-\\[\\#1B4D3E\\], .bg-\\[\\#1b4d3e\\] {
      background-color: var(--primary-color) !important;
    }
    .hover\\:bg-\\[\\#13382D\\]:hover, .hover\\:bg-\\[\\#13382d\\]:hover, .hover\\:bg-\\[\\#143d31\\]:hover {
      background-color: var(--primary-color-hover) !important;
    }
    .text-\\[\\#1B4D3E\\], .text-\\[\\#1b4d3e\\] {
      color: var(--primary-color) !important;
    }
    .border-\\[\\#1B4D3E\\], .border-\\[\\#1b4d3e\\] {
      border-color: var(--primary-color) !important;
    }
    .focus\\:border-\\[\\#1B4D3E\\]:focus, .focus\\:border-\\[\\#1b4d3e\\]:focus {
      border-color: var(--primary-color) !important;
    }
    .focus\\:ring-\\[\\#1B4D3E\\]:focus, .focus\\:ring-\\[\\#1b4d3e\\]:focus {
      --tw-ring-color: var(--primary-color) !important;
    }
    .hover\\:text-\\[\\#1B4D3E\\]:hover, .hover\\:text-\\[\\#1b4d3e\\]:hover {
      color: var(--primary-color) !important;
    }
    .hover\\:border-\\[\\#1B4D3E\\]:hover, .hover\\:border-\\[\\#1b4d3e\\]:hover {
      border-color: var(--primary-color) !important;
    }
    .bg-\\[\\#0B2E24\\], .bg-\\[\\#0b2e24\\] {
      background-color: var(--primary-color-hover) !important;
    }
    
    /* FPV Specific Green Rows (Lighter & Darker shades) */
    .bg-\\[\\#3b8026\\], .bg-\\[\\#3B8026\\] {
      background-color: var(--primary-color-hover) !important;
    }
    .border-\\[\\#2d631d\\], .border-\\[\\#2D631D\\] {
      border-color: var(--primary-color-dark) !important;
    }
    .bg-\\[\\#599e41\\], .bg-\\[\\#599E41\\] {
      background-color: var(--primary-color) !important;
    }
    .border-\\[\\#488234\\], .border-\\[\\#488234\\] {
      border-color: var(--primary-color-hover) !important;
    }
    .bg-\\[\\#8ec277\\], .bg-\\[\\#8EC277\\] {
      background-color: rgba(${theme.rgb}, 0.25) !important;
    }
    
    /* Standard Emerald Overrides */
    .text-emerald-400 { color: var(--primary-color) !important; }
    .text-emerald-550 { color: var(--primary-color) !important; }
    .text-emerald-500 { color: var(--primary-color) !important; }
    .text-emerald-600 { color: var(--primary-color-hover) !important; }
    .text-emerald-700 { color: var(--primary-color-hover) !important; }
    .text-emerald-750 { color: var(--primary-color-hover) !important; }
    .text-emerald-800 { color: var(--primary-color-dark) !important; }
    .text-emerald-900 { color: var(--primary-color-dark) !important; }
    
    .bg-emerald-50 { background-color: var(--primary-color-light) !important; }
    .bg-emerald-55\\/30 { background-color: var(--primary-color-light) !important; }
    .bg-emerald-50\\/30 { background-color: var(--primary-color-light) !important; }
    .bg-emerald-100 { background-color: var(--primary-color-light) !important; }
    .bg-emerald-100\\/50 { background-color: var(--primary-color-light) !important; }
    .bg-emerald-200 { background-color: var(--primary-color-light) !important; }
    .bg-emerald-400 { background-color: var(--primary-color) !important; }
    .bg-emerald-500 { background-color: var(--primary-color) !important; }
    .bg-emerald-600 { background-color: var(--primary-color-hover) !important; }
    .bg-emerald-800 { background-color: var(--primary-color-dark) !important; }
    .bg-emerald-900 { background-color: var(--primary-color-dark) !important; }
    .bg-emerald-950 { background-color: var(--primary-color-dark) !important; }
    
    .border-emerald-100 { border-color: var(--primary-color-light) !important; }
    .border-emerald-200 { border-color: var(--primary-color-light) !important; }
    .border-emerald-300 { border-color: var(--primary-color-light) !important; }
    .border-emerald-400 { border-color: var(--primary-color) !important; }
    .border-emerald-500 { border-color: var(--primary-color) !important; }
    .border-emerald-600 { border-color: var(--primary-color-hover) !important; }
    h4 {
      break-after: avoid !important;
      page-break-after: avoid !important;
    }
  `;

  const [companyLogo, setCompanyLogo] = useState<string>(
    proposta.tenant?.logoUrl || 'https://via.placeholder.com/300x80?text=Silva+Consultoria'
  );

  useEffect(() => {
    if (proposta.tenant?.logoUrl) {
      setCompanyLogo(proposta.tenant.logoUrl);
    } else if (typeof window !== 'undefined') {
      const cookie = document.cookie.split('; ').find(row => row.startsWith('sb_user='));
      if (cookie) {
        try {
          const parsed = JSON.parse(decodeURIComponent(cookie.split('=')[1]));
          if (parsed.tenantLogoUrl) {
            setCompanyLogo(parsed.tenantLogoUrl);
          }
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, [proposta.tenant?.logoUrl]);

  // Dynamic brand color theme injection for DocumentoA4 (covers private and public proposals view/print)
  useEffect(() => {
    const color = proposta.tenant?.primaryColor || '#1B4D3E';
    
    const getThemeColors = (hex: string) => {
      let c = hex.replace('#', '').trim();
      if (c.length === 3) {
        c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
      }
      if (c.length !== 6) {
        c = '1B4D3E';
      }

      const r = parseInt(c.substring(0, 2), 16);
      const g = parseInt(c.substring(2, 4), 16);
      const b = parseInt(c.substring(4, 6), 16);

      const darken = (val: number, amt: number) => Math.max(0, val - amt);
      const rHover = darken(r, 20);
      const gHover = darken(g, 20);
      const bHover = darken(b, 20);
      const hexHover = '#' + ((1 << 24) + (rHover << 16) + (gHover << 8) + bHover).toString(16).slice(1);

      const hexLight = `rgba(${r}, ${g}, ${b}, 0.08)`;
      
      const rDark = darken(r, 45);
      const gDark = darken(g, 45);
      const bDark = darken(b, 45);
      const hexDark = '#' + ((1 << 24) + (rDark << 16) + (gDark << 8) + bDark).toString(16).slice(1);

      return {
        primary: '#' + c,
        rgb: `${r}, ${g}, ${b}`,
        hover: hexHover,
        light: hexLight,
        dark: hexDark,
      };
    };

    const theme = getThemeColors(color);
    
    // Inject or update unique style sheet for proposal view/print
    let style = document.getElementById('dynamic-document-theme-style') as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = 'dynamic-document-theme-style';
      document.head.appendChild(style);
    }
    style.innerHTML = `
      :root {
        --primary-color: ${theme.primary};
        --primary-color-rgb: ${theme.rgb};
        --primary-color-hover: ${theme.hover};
        --primary-color-light: ${theme.light};
        --primary-color-dark: ${theme.dark};
      }
      
      /* Override classes Tailwind do verde padrão */
      .bg-\\[\\#1B4D3E\\], .bg-\\[\\#1b4d3e\\] {
        background-color: var(--primary-color) !important;
      }
      .hover\\:bg-\\[\\#13382D\\]:hover, .hover\\:bg-\\[\\#13382d\\]:hover, .hover\\:bg-\\[\\#143d31\\]:hover {
        background-color: var(--primary-color-hover) !important;
      }
      .text-\\[\\#1B4D3E\\], .text-\\[\\#1b4d3e\\] {
        color: var(--primary-color) !important;
      }
      .border-\\[\\#1B4D3E\\], .border-\\[\\#1b4d3e\\] {
        border-color: var(--primary-color) !important;
      }
      .focus\\:border-\\[\\#1B4D3E\\]:focus, .focus\\:border-\\[\\#1b4d3e\\]:focus {
        border-color: var(--primary-color) !important;
      }
      .focus\\:ring-\\[\\#1B4D3E\\]:focus, .focus\\:ring-\\[\\#1b4d3e\\]:focus {
        --tw-ring-color: var(--primary-color) !important;
      }
      .hover\\:text-\\[\\#1B4D3E\\]:hover, .hover\\:text-\\[\\#1b4d3e\\]:hover {
        color: var(--primary-color) !important;
      }
      .hover\\:border-\\[\\#1B4D3E\\]:hover, .hover\\:border-\\[\\#1b4d3e\\]:hover {
        border-color: var(--primary-color) !important;
      }
      .bg-\\[\\#0B2E24\\], .bg-\\[\\#0b2e24\\] {
        background-color: var(--primary-color-hover) !important;
      }
      
      /* FPV Specific Green Rows (Lighter & Darker shades) */
      .bg-\\[\\#3b8026\\], .bg-\\[\\#3B8026\\] {
        background-color: var(--primary-color-hover) !important;
      }
      .border-\\[\\#2d631d\\], .border-\\[\\#2D631D\\] {
        border-color: var(--primary-color-dark) !important;
      }
      .bg-\\[\\#599e41\\], .bg-\\[\\#599E41\\] {
        background-color: var(--primary-color) !important;
      }
      .border-\\[\\#488234\\], .border-\\[\\#488234\\] {
        border-color: var(--primary-color-hover) !important;
      }
      .bg-\\[\\#8ec277\\], .bg-\\[\\#8EC277\\] {
        background-color: rgba(${theme.rgb}, 0.25) !important;
      }
      
      /* Standard Emerald Overrides */
      .text-emerald-400 { color: var(--primary-color) !important; }
      .text-emerald-500 { color: var(--primary-color) !important; }
      .text-emerald-600 { color: var(--primary-color-hover) !important; }
      .text-emerald-700 { color: var(--primary-color-hover) !important; }
      .text-emerald-750 { color: var(--primary-color-hover) !important; }
      .text-emerald-800 { color: var(--primary-color-dark) !important; }
      .text-emerald-900 { color: var(--primary-color-dark) !important; }
      
      .bg-emerald-50 { background-color: var(--primary-color-light) !important; }
      .bg-emerald-55\\/30 { background-color: var(--primary-color-light) !important; }
      .bg-emerald-100 { background-color: var(--primary-color-light) !important; }
      .bg-emerald-100\\/50 { background-color: var(--primary-color-light) !important; }
      .bg-emerald-200 { background-color: var(--primary-color-light) !important; }
      .bg-emerald-400 { background-color: var(--primary-color) !important; }
      .bg-emerald-500 { background-color: var(--primary-color) !important; }
      .bg-emerald-600 { background-color: var(--primary-color-hover) !important; }
      .bg-emerald-800 { background-color: var(--primary-color-dark) !important; }
      .bg-emerald-900 { background-color: var(--primary-color-dark) !important; }
      .bg-emerald-950 { background-color: var(--primary-color-dark) !important; }
      
      .border-emerald-100 { border-color: var(--primary-color-light) !important; }
      .border-emerald-200 { border-color: var(--primary-color-light) !important; }
      .border-emerald-300 { border-color: var(--primary-color-light) !important; }
      .border-emerald-400 { border-color: var(--primary-color) !important; }
      .border-emerald-500 { border-color: var(--primary-color) !important; }
      .border-emerald-600 { border-color: var(--primary-color-hover) !important; }
      h4 {
        break-after: avoid !important;
        page-break-after: avoid !important;
      }
    `;
    document.head.appendChild(style);
  }, [proposta.tenant?.primaryColor]);

  const [showEditorModal, setShowEditorModal] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [scaledHeight, setScaledHeight] = useState<string | number>('auto');
  
  const docRef = useRef<HTMLDivElement | null>(null);

  // Auto-responsividade para telas menores de 840px
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const handleResize = () => {
        if (window.innerWidth < 840) {
          const computedZoom = (window.innerWidth - 32) / 794;
          setZoomLevel(Math.max(0.35, computedZoom));
        } else {
          setZoomLevel(1);
        }
      };
      
      handleResize();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  // Observador de redimensionamento do documento para ajustar a altura da caixa pai
  useEffect(() => {
    if (docRef.current && typeof window !== 'undefined') {
      const docEl = docRef.current;
      const updateHeight = () => {
        setScaledHeight(docEl.offsetHeight * zoomLevel);
      };
      
      const resizeObserver = new ResizeObserver(updateHeight);
      resizeObserver.observe(docEl);
      
      updateHeight();
      
      return () => resizeObserver.disconnect();
    }
  }, [zoomLevel]);

  if (!proposta || !proposta.cliente) return <div className="p-10 text-center">Carregando dados da proposta...</div>;
  if (!empresaEmissora) return <div className="p-10 text-center">Selecione uma Empresa Emissora para visualizar o documento.</div>;

  // Calculos e formatadores
  const fmt = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  const formatBRDate = (d: string) => {
    if (!d || !d.includes('-')) return d || "-";
    return d.split('-').reverse().join('/');
  };
  
  const equipe = proposta.equipe || [];
  
  // Cascata
  const totalTributosPct = (() => {
    const tributosList = Array.isArray(proposta?.premissas?.tributos) ? proposta.premissas.tributos : [];
    if (tributosList.length > 0) {
      return tributosList.reduce((acc: number, t: any) => acc + (Number(t.percentual || t.percent || t.aliquota) || 0), 0);
    }
    return 16.25;
  })();
  const divisorTributos = (resultado?.divisor && resultado.divisor > 0 && resultado.divisor < 1)
    ? resultado.divisor
    : (1 - (totalTributosPct / 100) || 0.8375);

  const txAdm = (proposta.premissas?.taxaAdm || 0) / 100;
  const txLucro = (proposta.premissas?.margemLucro || 0) / 100;
  
  const applyCascata = (custo: any) => {
    const cD = Number(custo) || 0;
    const comAdm = cD * (1 + txAdm);
    const comLucro = comAdm * (1 + txLucro);
    return divisorTributos > 0 ? (comLucro / divisorTributos) : comLucro;
  };

   const isSpot = equipe.some((e: any) => e.tipoItem === 'SPOT');

  const normalizeText = (text: string) => {
    if (!text) return "";
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  };

  const isLocado = (desc: string) => {
    if (!desc) return false;
    const normalized = normalizeText(desc);
    return normalized.includes('locado') || normalized.includes('locada') || normalized.includes('locacao') || normalized.includes('locaco') || normalized.includes('locação');
  };

  const detalheMaquinas = proposta.insumos?.detalheMaquinas || [];
  const totalMaquinasLocadas = detalheMaquinas
    .filter((item: any) => isLocado(item.descricao))
    .reduce((acc: number, item: any) => acc + (item.custoMensal || 0), 0);
  const totalMaquinasNaoLocadas = detalheMaquinas
    .filter((item: any) => !isLocado(item.descricao))
    .reduce((acc: number, item: any) => acc + (item.custoMensal || 0), 0);

  const rawTotalEquipe = resultado?.items?.reduce((acc: any, i: any) => acc + (i.precoVenda || 0), 0) || 0;
  
  const detalheMateriais = proposta.insumos?.detalheMateriais || [];
  const detalheDescartaveis = proposta.insumos?.detalheDescartaveis || [];
  const outrosCustosList = Array.isArray(proposta.insumos?.outrosCustos)
    ? proposta.insumos.outrosCustos.filter((it: any) => Number(it?.valor) > 0)
    : [];
  const custoOutrosServicos = outrosCustosList.length > 0
    ? outrosCustosList.reduce((acc: number, it: any) => acc + (Number(it.valor) || 0), 0)
    : Number(proposta.insumos?.servicos || 0);

  const vMateriais = (detalheMateriais.length === 0 && (!proposta.insumos?.materiais || Number(proposta.insumos.materiais) === 0))
    ? 0
    : applyCascata(proposta.insumos?.materiais || 0);
  const vMaquinas = (detalheMaquinas.length === 0 && (!proposta.insumos?.maquinas || Number(proposta.insumos.maquinas) === 0))
    ? 0
    : applyCascata(isSpot ? totalMaquinasNaoLocadas : (proposta.insumos?.maquinas || 0));
  const vLocacaoEquipamentos = (isSpot && totalMaquinasLocadas > 0)
    ? applyCascata(totalMaquinasLocadas)
    : 0;
  const vDescartaveis = (detalheDescartaveis.length === 0 && (!proposta.insumos?.descartaveis || Number(proposta.insumos.descartaveis) === 0))
    ? 0
    : applyCascata(proposta.insumos?.descartaveis || 0);
  const vServicos = custoOutrosServicos > 0
    ? applyCascata(custoOutrosServicos)
    : 0;
  
  const totalInsumos = vMateriais + vMaquinas + vLocacaoEquipamentos + vDescartaveis + vServicos;
  
  const somaCalculada = rawTotalEquipe + totalInsumos;
  const faturamentoOficial = Number(resultado?.faturamentoBruto || 0);
  const totalGeral = faturamentoOficial > 0 ? faturamentoOficial : somaCalculada;

  // Se rawTotalEquipe foi gravado englobando o faturamento bruto total, ajustamos totalEquipe = totalGeral - totalInsumos
  const isEquipeContendoFaturamentoTotal = totalGeral > 0 && totalInsumos > 0 && Math.abs(rawTotalEquipe - totalGeral) < 1.00;
  const totalEquipe = isEquipeContendoFaturamentoTotal
    ? Math.max(0, totalGeral - totalInsumos)
    : rawTotalEquipe;

  const renderTabelaComercial = () => (
    <div className="mt-8 pr-2 font-sans w-full max-w-full">
        {/* QUADRO EFETIVO */}
        <div className="break-inside-avoid print:break-inside-avoid mb-6 w-full max-w-full">
          <h5 className="font-black uppercase mb-2 text-[10px]">QUADRO EFETIVO / SERVIÇOS</h5>
          <div className="overflow-x-auto w-full max-w-full border border-slate-300 rounded-lg no-print-border">
            <table className="w-full text-left border-collapse text-xs min-w-[580px] sm:min-w-0">
              <thead>
                <tr className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                  <th className="p-2 border-r border-b border-slate-300">Cargo / Função</th>
                  <th className="p-2 border-r border-b border-slate-300 text-center">Escala</th>
                  <th className="p-2 border-r border-b border-slate-300 text-center">Qtd</th>
                  {isSpot && <th className="p-2 border-r border-b border-slate-300 text-center">Unidade</th>}
                  <th className="p-2 border-r border-b border-slate-300 text-right">Valor Unit.</th>
                  <th className="p-2 border-b border-slate-300 text-right">{isSpot ? 'Valor' : 'Valor Mensal'}</th>
                </tr>
              </thead>
              <tbody>
                {equipe.map((item: any, idx: number) => {
                  let precoVendaTotal = resultado?.items?.[idx]?.precoVenda || 0;
                  const isSpotItem = item.tipoItem === 'SPOT';
                  const qty = isSpotItem ? (item.quantidadeDemanda || 1) : (item.quantidade || 1);

                  if (isEquipeContendoFaturamentoTotal && rawTotalEquipe > 0) {
                    const prop = (resultado?.items?.[idx]?.precoVenda || 0) / (rawTotalEquipe || 1);
                    precoVendaTotal = prop * totalEquipe;
                  }

                  const precoUnitario = isSpotItem ? (precoVendaTotal / qty) : (item.quantidade > 0 ? precoVendaTotal / item.quantidade : 0);
                  
                  return (
                    <tr key={idx} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                      <td className="p-2 border-r border-b border-slate-200 font-bold text-slate-800">{item.nomeCargo}</td>
                      <td className="p-2 border-r border-b border-slate-200 text-center text-slate-600">{item.escala}</td>
                      <td className="p-2 border-r border-b border-slate-200 text-center text-slate-600">{qty}</td>
                      {isSpot && <td className="p-2 border-r border-b border-slate-200 text-center uppercase font-bold text-slate-600">{item.unidadeMedida === 'MES' ? 'MÊS' : (item.unidadeMedida || 'DIA')}</td>}
                      <td className="p-2 border-r border-b border-slate-200 text-right text-slate-600">{fmt(precoUnitario)}</td>
                      <td className="p-2 border-b border-slate-200 text-right font-bold text-slate-800">{fmt(precoVendaTotal)}</td>
                    </tr>
                  );
                })}
                {equipe.length === 0 && (
                  <tr><td colSpan={isSpot ? 6 : 5} className="p-4 text-center text-slate-500 italic">Nenhum posto de serviço adicionado.</td></tr>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-200 font-black text-slate-900">
                  <td colSpan={isSpot ? 5 : 4} className="p-2 border-r border-slate-300 text-right uppercase">Total dos Serviços:</td>
                  <td className="p-2 border-slate-300 text-right">{fmt(totalEquipe)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* INSUMOS E MATERIAIS */}
        <div className="break-inside-avoid print:break-inside-avoid mb-6 w-full max-w-full">
          <h5 className="font-black uppercase mb-2 text-[10px]">EQUIPAMENTOS E INSUMOS</h5>
          <div className="overflow-x-auto w-full max-w-full border border-slate-300 rounded-lg no-print-border">
            <table className="w-full text-left border-collapse text-xs min-w-[400px] sm:min-w-0">
              <thead>
                <tr className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                  <th className="p-2 border-r border-b border-slate-300">Descrição</th>
                  <th className="p-2 border-b border-slate-300 text-right">{isSpot ? 'Valor' : 'Valor Mensal'}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-white border-b border-slate-200">
                  <td className="p-2 border-r border-slate-200 font-bold text-slate-800">Materiais de Limpeza e Consumo</td>
                  <td className="p-2 text-right text-slate-700">{fmt(vMateriais)}</td>
                </tr>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <td className="p-2 border-r border-slate-200 font-bold text-slate-800">Máquinas e Equipamentos</td>
                  <td className="p-2 text-right text-slate-700">{fmt(vMaquinas)}</td>
                </tr>
                <tr className="bg-white border-b border-slate-200">
                  <td className="p-2 border-r border-slate-200 font-bold text-slate-800">Materiais Descartáveis</td>
                  <td className="p-2 text-right text-slate-700">{fmt(vDescartaveis)}</td>
                </tr>
                {vLocacaoEquipamentos > 0 && (
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <td className="p-2 border-r border-slate-200 font-bold text-slate-800">Equipamentos Locados</td>
                    <td className="p-2 text-right text-slate-700">{fmt(vLocacaoEquipamentos)}</td>
                  </tr>
                )}
                {vServicos > 0 && (
                  outrosCustosList.length > 0 ? (
                    outrosCustosList.map((oc: any, ocIdx: number) => (
                      <tr key={oc.id || `oc-${ocIdx}`} className={ocIdx % 2 === 0 ? "bg-white border-b border-slate-200" : "bg-slate-50 border-b border-slate-200"}>
                        <td className="p-2 border-r border-slate-200 font-bold text-slate-800">{oc.descricao || "Outros Custos / Serviços Adicionais"}</td>
                        <td className="p-2 text-right text-slate-700">{fmt(applyCascata(Number(oc.valor) || 0))}</td>
                      </tr>
                    ))
                  ) : (
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <td className="p-2 border-r border-slate-200 font-bold text-slate-800">{proposta.insumos?.servicosDescricao || "Outros Custos / Serviços Adicionais"}</td>
                      <td className="p-2 text-right text-slate-700">{fmt(vServicos)}</td>
                    </tr>
                  )
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-200 font-black text-slate-900">
                  <td className="p-2 border-r border-slate-300 text-right uppercase">Total de Equipamentos e Insumos:</td>
                  <td className="p-2 border-slate-300 text-right">{fmt(totalInsumos)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* VALOR TOTAL */}
        <div className="w-full mt-8 p-5 bg-[#1B4D3E] total-premium-card text-white flex flex-col sm:flex-row justify-between items-center text-center gap-3 font-black text-sm sm:text-base mb-2 uppercase tracking-wide rounded-none border border-emerald-950 shadow-md">
          <span className="text-white !text-white tracking-wider">VALOR TOTAL DA PROPOSTA:</span>
          <span className="text-lg sm:text-2xl text-white !text-white font-black tracking-tight">{fmt(totalGeral)} {isSpot ? '' : 'Mensal'}</span>
        </div>
        {totalGeral > 0 && (
          <div className="text-center text-[#1B4D3E] font-bold text-[10px] uppercase mb-12 tracking-wider">
            ({numeroPorExtenso.porExtenso(totalGeral, numeroPorExtenso.estilo.monetario)})
          </div>
        )}
    </div>
  );

  const renderTabelaItensInclusosExcluidos = () => {
    return (
      <div className="w-full mt-4 break-inside-avoid print:break-inside-avoid">
        <div className="overflow-x-auto w-full border border-slate-300 rounded-lg no-print-border">
          <table className="w-full text-left border-collapse text-xs min-w-[500px] sm:min-w-0">
            <thead>
              <tr className="bg-slate-100 text-[10px] font-bold uppercase tracking-wider border-b border-slate-300">
                <th className="px-4 py-2 border-r border-slate-300 w-16">Item</th>
                <th className="px-4 py-2 border-r border-slate-300">Descrição</th>
                <th className="px-4 py-2 text-center w-32">Status</th>
              </tr>
            </thead>
            <tbody>
              {(proposta.itensInclusosExcluidos || []).map((p: any, idx: number) => (
                <tr key={p.id || idx} className="border-b border-slate-300 text-[10px] text-slate-800">
                  <td className="px-4 py-2 border-r border-slate-200 text-slate-600">{String(idx + 1).padStart(2, '0')}</td>
                  <td className="px-4 py-2 border-r border-slate-200 font-semibold">{p.descricao}</td>
                  <td className="px-4 py-2 text-center font-bold">
                    {p.incluso ? (
                      <span className="text-emerald-600">INCLUSO</span>
                    ) : (
                      <span className="text-rose-600">NÃO INCLUSO</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderTabelaMateriaisSemValores = () => {
    const detalheMateriais = proposta.insumos?.detalheMateriais || [];
    return (
      <div className="w-full mt-4 break-inside-avoid print:break-inside-avoid mb-6">
        <div className="overflow-x-auto w-full border border-slate-300 rounded-lg no-print-border">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                <th className="p-2 border-r border-b border-slate-300 w-24">Código</th>
                <th className="p-2 border-r border-b border-slate-300">Descrição do Material</th>
                <th className="p-2 border-b border-slate-300 text-center w-24">Qtd.</th>
              </tr>
            </thead>
            <tbody>
              {detalheMateriais.map((item: any, idx: number) => (
                <tr key={item.id || idx} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                  <td className="p-2 border-r border-b border-slate-200 font-mono text-[10px] text-slate-500">{item.codigo || '-'}</td>
                  <td className="p-2 border-r border-b border-slate-200 font-bold text-slate-800">{item.descricao}</td>
                  <td className="p-2 border-b border-slate-200 text-center text-slate-700 font-bold">{item.quantidade || 0}</td>
                </tr>
              ))}
              {detalheMateriais.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-slate-400 italic">Nenhum material cadastrado nesta proposta.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderTabelaEquipamentosSemValores = () => {
    const detalheMaquinas = proposta.insumos?.detalheMaquinas || [];
    return (
      <div className="w-full mt-4 break-inside-avoid print:break-inside-avoid mb-6">
        <div className="overflow-x-auto w-full border border-slate-300 rounded-lg no-print-border">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                <th className="p-2 border-r border-b border-slate-300 w-24">Código</th>
                <th className="p-2 border-r border-b border-slate-300">Descrição do Equipamento</th>
                <th className="p-2 border-b border-slate-300 text-center w-24">Qtd.</th>
              </tr>
            </thead>
            <tbody>
              {detalheMaquinas.map((item: any, idx: number) => (
                <tr key={item.id || idx} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                  <td className="p-2 border-r border-b border-slate-200 font-mono text-[10px] text-slate-500">{item.codigo || '-'}</td>
                  <td className="p-2 border-r border-b border-slate-200 font-bold text-slate-800">{item.descricao}</td>
                  <td className="p-2 border-b border-slate-200 text-center text-slate-700 font-bold">{item.quantidade || 0}</td>
                </tr>
              ))}
              {detalheMaquinas.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-slate-400 italic">Nenhum equipamento cadastrado nesta proposta.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderTermoDeAceite = (clauseNum: number, startIdx: number) => (
    <div className="mt-4">
      <div className="text-[13px] text-justify space-y-4 mb-6 text-slate-800 leading-relaxed pl-4">
         <p><span className="font-bold mr-1">{clauseNum}.{startIdx + 1}.</span>Ao assinar este termo de aceite, o <strong>{proposta.cliente?.cliente?.toUpperCase() || proposta.cliente?.nomeFantasia?.toUpperCase() || proposta.cliente?.clienteNome?.toUpperCase() || proposta.cliente?.razaoSocial?.toUpperCase() || "CLIENTE"}</strong> manifesta sua concordância com os valores descritos, premissas de investimento e condições comerciais apresentadas nesta proposta comercial.</p>
         <p><span className="font-bold mr-1">{clauseNum}.{startIdx + 2}.</span>Este documento servirá como base oficial para a elaboração do instrumento jurídico definitivo (Contrato de Prestação de Serviços) entre as partes.</p>
      </div>
      
      <div className="w-full mt-4">
        <div className="overflow-x-auto w-full border border-slate-300 rounded-lg no-print-border">
          <table className="w-full text-left border-collapse min-w-[500px] sm:min-w-0">
            <tbody>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 w-1/4 uppercase">Razão Social</td>
                <td className="px-4 py-2 font-semibold">{proposta.cliente?.razaoSocial || ""}</td>
              </tr>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 uppercase">Nome Fantasia</td>
                <td className="px-4 py-2 font-semibold">{proposta.cliente?.cliente || proposta.cliente?.nomeFantasia || proposta.cliente?.clienteNome || ""}</td>
              </tr>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 uppercase">CNPJ</td>
                <td className="px-4 py-2 font-semibold">{proposta.cliente?.cnpj || ""}</td>
              </tr>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 uppercase">Valor</td>
                <td className="px-4 py-2 font-black text-slate-900">{fmt(totalGeral)} {totalGeral > 0 ? `(${numeroPorExtenso.porExtenso(totalGeral, numeroPorExtenso.estilo.monetario)})` : ''}</td>
              </tr>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 uppercase">Início</td>
                <td className="px-4 py-2 font-semibold">{formatBRDate(proposta.cliente?.dataInicio)}</td>
              </tr>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 uppercase">Vencimento</td>
                <td className="px-4 py-2 font-semibold">{formatBRDate(proposta.cliente?.dataVencimento)}</td>
              </tr>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 uppercase">Contato</td>
                <td className="px-4 py-2 font-semibold">{proposta.cliente?.contato || ""}</td>
              </tr>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 uppercase">Cargo</td>
                <td className="px-4 py-2 font-semibold">{proposta.cliente?.contatoCargo || ""}</td>
              </tr>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 uppercase">Celular</td>
                <td className="px-4 py-2 font-semibold">{proposta.cliente?.celular || ""}</td>
              </tr>
              <tr className="border-b border-slate-200 text-[10px] text-slate-800">
                <td className="px-4 py-2 border-r border-slate-200 font-bold bg-slate-100 uppercase">E-mail</td>
                <td className="px-4 py-2 font-semibold">{proposta.cliente?.email || ""}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-24 pt-10 grid grid-cols-1 sm:grid-cols-2 gap-12 sm:gap-12 text-center break-inside-avoid print:break-inside-avoid max-w-2xl mx-auto font-sans">
         {/* ISSUER / SELLER SIGNATURE */}
         <div className="flex flex-col items-center justify-end">
            {proposta.cliente?.vendedorAvatarUrl ? (
               <img 
                  src={proposta.cliente.vendedorAvatarUrl} 
                  alt={proposta.cliente.vendedorNome || "Vendedor"} 
                  className="w-14 h-14 rounded-full object-cover border border-slate-300 shadow-xs mb-3 shrink-0"
               />
            ) : (
               <div className="w-14 h-14 rounded-full border border-dashed border-slate-300 flex items-center justify-center text-slate-300 text-[10px] mb-3 shrink-0">
                  Foto
               </div>
            )}
            <div className="w-full border-t border-slate-900 pt-2 font-black text-[10px] uppercase">
               {empresaEmissora?.nomeFantasia || "CONTRATADA"}
            </div>
            <div className="mt-1 font-bold text-[10px] text-slate-800">
               {proposta.cliente?.vendedorNome || "Ádamo Quadros"}
            </div>
            <div className="text-[9px] text-slate-500 uppercase tracking-wider">
               {proposta.cliente?.vendedorCargo || "Novos Negócios"}
            </div>
         </div>

         {/* CLIENT SIGNATURE */}
         <div className="flex flex-col items-center justify-end w-full relative">
            {proposta.statusAssinatura === 'ASSINADO' ? (
              <div className="mb-2 w-full max-w-[285px] bg-emerald-50/70 border border-emerald-500/30 rounded-xl p-3 flex flex-col items-center text-center shadow-xs relative overflow-hidden break-inside-avoid animate-fadeIn">
                {/* Background watermarked stamp text or subtle grid */}
                <div className="absolute top-0 right-0 p-1 text-[7px] bg-emerald-500 text-white font-black uppercase tracking-wider rounded-bl-lg shadow-sm">
                  Autêntico
                </div>
                
                {/* Drawn/Cursive signature image if available */}
                {proposta.assinaturaBase64 ? (
                  <img 
                    src={proposta.assinaturaBase64} 
                    alt="Assinatura" 
                    className="h-14 w-auto object-contain mb-1.5 max-w-full mix-blend-multiply" 
                  />
                ) : (
                  <div className="h-14 flex items-center justify-center italic text-emerald-800 font-serif text-lg mb-1.5">
                    {proposta.nomeAssinante}
                  </div>
                )}
                
                {/* Stamp Details */}
                <div className="w-full border-t border-emerald-500/20 pt-1.5 text-left text-[8px] text-emerald-900 font-sans leading-normal">
                  <div className="font-black text-[8px] text-center text-emerald-800 uppercase tracking-wide flex items-center justify-center gap-1 mb-1">
                     ✓ ASSINADO ELETRONICAMENTE
                  </div>
                  <div className="truncate"><strong>Assinante:</strong> {proposta.nomeAssinante}</div>
                  <div className="truncate"><strong>CPF/CNPJ:</strong> {proposta.cpfAssinante}</div>
                  {proposta.emailAssinante && <div className="truncate"><strong>E-mail:</strong> {proposta.emailAssinante}</div>}
                  <div><strong>Data/Hora:</strong> {proposta.dataAssinatura ? new Date(proposta.dataAssinatura).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</div>
                  <div className="truncate"><strong>IP de Registro:</strong> <span className="font-mono">{proposta.ipAssinante || '187.64.12.195'}</span></div>
                </div>
              </div>
            ) : (
              <div className="w-14 h-14 mb-3 shrink-0" />
            )}
            <div className="w-full border-t border-slate-900 pt-2 font-black text-[10px] uppercase">
               {proposta.cliente?.razaoSocial || proposta.cliente?.cliente || proposta.cliente?.nomeFantasia || proposta.cliente?.clienteNome || "CLIENTE"}
            </div>
            <div className="mt-1 font-bold text-[10px] text-slate-800">
               {proposta.nomeAssinante || proposta.cliente?.contato || "Representante Legal"}
            </div>
            <div className="text-[9px] text-slate-500 uppercase tracking-wider">
               {proposta.statusAssinatura === 'ASSINADO' ? "Assinatura Eletrônica" : (proposta.cliente?.contatoCargo || "Testemunha / Aceite")}
            </div>
         </div>
      </div>
    </div>
  );

  const moveClausula = (idx: number, dir: 'up' | 'down') => {
    if (!onUpdateClausulas || !proposta.cliente.clausulasA4) return;
    const list = [...proposta.cliente.clausulasA4];
    if (dir === 'up' && idx > 0) {
      [list[idx], list[idx - 1]] = [list[idx - 1], list[idx]];
    } else if (dir === 'down' && idx < list.length - 1) {
      [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
    } else {
      return;
    }
    
    const renumbered = list.map((c, newIdx) => {
       const clauseNum = newIdx + 1;
       const rawTitulo = c.titulo.replace(/^(?:CL[ÁA]US[U]?L[A]?|CL[ÁA]US[U]?|CL[ÁA]US)?\s*\d*\s*[\.\-–]?\s*/i, '').trim();
       const novoTitulo = `CLÁUSULA ${String(clauseNum).padStart(2,'0')} - ${rawTitulo}`;
       
       const novoTexto = c.texto.split('\n').map((linha: string) => {
         return linha.replace(/^(\s*)\d+\.(\d+)\.?(\s*)/, (m: any, p1: any, minor: any, p3: any) => {
           return `${p1}${clauseNum}.${minor}.${p3}`;
         });
       }).join('\n');
       
       return { ...c, titulo: novoTitulo, texto: novoTexto };
    });
    
    onUpdateClausulas(renumbered);
  };

  if (isPublicView) {
    return (
      <div className="w-full text-slate-900 text-xs">
        <style dangerouslySetInnerHTML={{__html: `
           /* Mantém o alinhamento das tabelas original */
          table {
            width: 100% !important;
          }
          
          /* Preservar a estilização do bloco de total premium */
          .total-premium-card {
            background-color: var(--primary-color, #1B4D3E) !important;
            border: 1px solid var(--primary-color-hover, #10b981) !important;
          }
          .total-premium-card span {
            color: white !important;
            opacity: 0.9;
          }
          .total-premium-card span.text-2xl {
            color: white !important;
            opacity: 1;
          }

          /* On screen, force outer layout table to behave as a block div to allow children to scroll and wrap */
          .public-doc-table {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            border: none !important;
          }
          .public-doc-tbody, .public-doc-tr, .public-doc-td {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            border: none !important;
            box-sizing: border-box !important;
          }
          .public-doc-thead, .public-doc-tfoot {
            display: none !important;
          }

          @media print {
            .public-doc-table {
              display: table !important;
              width: 100% !important;
            }
            .public-doc-thead {
              display: table-header-group !important;
            }
            .public-doc-tbody {
              display: table-row-group !important;
            }
            .public-doc-tr {
              display: table-row !important;
            }
            .public-doc-td {
              display: table-cell !important;
            }
            .public-doc-tfoot {
              display: table-footer-group !important;
            }
            @page { margin: 0 !important; size: auto; }
            .no-print { display: none !important; }
            * {
               -webkit-print-color-adjust: exact !important;
               print-color-adjust: exact !important;
               color-adjust: exact !important;
            }
            html, body, #__next, 
            [class*="min-h-screen"], 
            [class*="overflow-auto"] {
              background: white !important;
              background-color: white !important;
              height: auto !important;
              min-height: 0 !important;
              max-height: none !important;
              overflow: visible !important;
              display: block !important;
              position: static !important;
              padding: 0 !important;
              margin: 0 !important;
            }
            .print-a4-page {
              display: block !important;
              position: relative !important;
              width: 210mm !important;
              margin: 0 auto !important;
              padding: 0 !important;
              box-sizing: border-box !important;
              box-shadow: none !important;
              border: none !important;
              height: auto !important;
              min-height: 0 !important;
              max-height: none !important;
              overflow: visible !important;
            }
            .print-margin-header, .print-margin-footer { height: 20mm; }
            .print-content-cell { padding: 0 20mm !important; }
          }
        `}} />

        <div className="bg-white w-full relative text-slate-900 text-xs">
          <table className="w-full border-collapse public-doc-table">
            <thead className="public-doc-thead">
              <tr><td className="print-margin-header border-none p-0"></td></tr>
            </thead>
            <tbody className="public-doc-tbody">
              <tr className="public-doc-tr">
                <td className="public-doc-td print-content-cell px-2 py-6 sm:px-6 md:px-12 md:py-10 border-none align-top w-full max-w-full">
                  
                  {/* CABEÇALHO HORIZONTAL */}
                  <div className="flex flex-col sm:flex-row items-center justify-between border-b-2 border-slate-900 pb-6 mb-6 gap-4 sm:gap-0">
                    <div className="w-32 hidden sm:block"></div>
                    <div className="flex flex-col items-center text-center flex-1 order-2 sm:order-1">
                      <h1 className="text-base sm:text-lg font-black uppercase tracking-widest">{empresaEmissora.nomeFantasia}</h1>
                      <p className="font-bold mt-1 text-[10px]">CNPJ: {empresaEmissora.cnpj}</p>
                      {empresaEmissora.endereco && <p className="text-[10px]">{empresaEmissora.endereco}</p>}
                      {empresaEmissora.telefone && <p className="text-[10px]">Telefone: {empresaEmissora.telefone}</p>}
                      {empresaEmissora.email && <p className="text-[10px]">Email: {empresaEmissora.email}</p>}
                    </div>
                    <div className="w-full sm:w-32 flex justify-center sm:justify-end order-1 sm:order-2">
                      <img src={companyLogo} alt="Logo" className="h-12 object-contain" />
                    </div>
                  </div>

                  {/* TÍTULO */}
                  <div className="text-center mb-8">
                    <h2 className="text-base font-black uppercase tracking-tight">PROPOSTA COMERCIAL DE PRESTAÇÃO DE SERVIÇOS</h2>
                    <p className="font-bold mt-2 text-[10px]">Proposta nº {proposta.cliente?.numeroProposta && proposta.cliente.numeroProposta !== "0000" && proposta.cliente.numeroProposta !== "" ? proposta.cliente.numeroProposta : (proposta.numero ? (proposta.numero.toString().includes('FPV') ? proposta.numero : `FPV-${proposta.numero.toString().padStart(3, '0')}`) : "FPV-XXXX")} - Rev. {String(proposta.cliente?.revisao || "01").padStart(2, '0')}</p>
                    <p className="text-[10px]">Data: {proposta.cliente?.dataElaboracao ? proposta.cliente.dataElaboracao.split('-').reverse().join('/') : new Date().toLocaleDateString('pt-BR')}</p>
                  </div>

                  {/* DADOS DO CLIENTE */}
                  <div className="bg-slate-100 border-l-4 border-slate-900 p-4 mb-8">
                    <h3 className="font-bold uppercase mb-3 text-xs text-slate-900">DADOS DO CLIENTE</h3>
                    <div className="flex flex-col gap-1 text-xs text-slate-900">
                      <p><strong>Cliente:</strong> {proposta.cliente?.cliente || proposta.cliente?.nomeFantasia || proposta.cliente?.clienteNome || proposta.cliente?.razaoSocial}</p>
                      <p><strong>Código:</strong> {proposta.cliente?.codigo ? `CLI-${String(proposta.cliente.codigo).padStart(4, '0')}` : 'Não cadastrado'}</p>
                      <p><strong>CNPJ/CPF:</strong> {proposta.cliente?.cnpj}</p>
                      <p><strong>Endereço:</strong> {proposta.cliente?.endereco || proposta.cliente?.logradouro ? `${proposta.cliente?.logradouro || proposta.cliente?.endereco}${proposta.cliente?.numero ? `, ${proposta.cliente?.numero}` : ''}${proposta.cliente?.bairro ? `, ${proposta.cliente?.bairro}` : ''}${proposta.cliente?.cidade ? `, ${proposta.cliente?.cidade}${proposta.cliente?.uf && proposta.cliente?.uf !== 'undefined' ? ` - ${proposta.cliente?.uf}` : ''}` : ''}` : proposta.cliente?.cidade}</p>
                      <p><strong>Cidade:</strong> {proposta.cliente?.cidade || ''}</p>
                      <p><strong>Telefone:</strong> {proposta.cliente?.celular || proposta.cliente?.telefone}</p>
                      <p><strong>Email:</strong> {proposta.cliente?.email}</p>
                      <p><strong>Contato:</strong> {proposta.cliente?.contato}</p>
                    </div>
                  </div>

                  {/* CLÁUSULAS */}
                  <h3 className="font-black uppercase mb-4 text-xs text-center border-b-2 border-slate-900 pb-2 mt-8">CLÁUSULAS E CONDIÇÕES</h3>
                  <div className="space-y-4 text-justify">
                    {proposta.cliente?.clausulasA4 && proposta.cliente.clausulasA4.length > 0 ? (
                       <>
                         {proposta.cliente.clausulasA4.map((clausula: any, idx: number) => {
                            const clauseNum = idx + 1;
                            let rawTitulo = clausula.titulo.replace(/^(?:CL[ÁA]US[U]?L[A]?|CL[ÁA]US[U]?|CL[ÁA]US)?\s*\d*\s*[\.\-–]?\s*/i, '').trim();
                            rawTitulo = rawTitulo.replace(/^[\d.\s-]*\s*/, '').trim();
                            const tituloFinal = `${String(clauseNum).padStart(2,'0')} - ${rawTitulo}`;
                            const txt = clausula.texto || '';
                            const hasTabela = txt.toUpperCase().includes('[TABELA]');
                            const hasItens = txt.toUpperCase().includes('[ITENS]');
                            const hasAceite = txt.toUpperCase().includes('[TERMO_ACEITE]');
                            const hasMateriais = txt.toUpperCase().includes('[MATERIAIS]');
                            const hasEquipamentos = txt.toUpperCase().includes('[EQUIPAMENTOS]');

                            const nomeCliente = proposta.cliente?.nomeFantasia || proposta.cliente?.razaoSocial || '';
                            const textoLimpo = txt
                              .replace(/\[CLIENTE_NOME\]/gi, nomeCliente)
                              .replace(/\[NUMERO_PROPOSTA\]/gi, proposta.numero || '')
                              .replace(/\[REVISAO\]/gi, proposta.cliente?.revisao || `R${String(proposta.versao || 1).padStart(2, '0')}`)
                              .replace(/\[TABELA\]/gi, '')
                              .replace(/\[ITENS\]/gi, '')
                              .replace(/\[TERMO_ACEITE\]/gi, '')
                              .replace(/\[MATERIAIS\]/gi, '')
                              .replace(/\[EQUIPAMENTOS\]/gi, '')
                              .replace(/\[OBJETO_PROPOSTA\]/gi, proposta.cliente?.objetoProposta || '')
                              .replace(/\[ESCOPO_TECNICO\]/gi, (proposta.cliente?.hasEscopoTecnico && proposta.cliente?.escopoTecnico) ? proposta.cliente.escopoTecnico : '')
                              .replace(/\[CONDICOES_COMERCIAIS\]/gi, (proposta.cliente?.condicoesCliente || []).join('\n'))
                              .replace(/\[VALOR_TOTAL\]/gi, fmt(totalGeral))
                              .trim();

                            let paragrafos = textoLimpo
                              ? textoLimpo.split(/\n/).filter((p: string) => p.trim() !== '')
                              : [];
                            const hasHtmlBlock = isHtmlContent(textoLimpo);
                              
                            return (
                              <div key={idx} className={idx > 0 ? "mt-6" : ""}>
                                <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">{tituloFinal}</h4>
                                {hasHtmlBlock ? (
                                  <div className="pl-4 mt-2 mb-4 text-justify">
                                    <span className="font-bold mr-1">{clauseNum}.1.</span>
                                    <RichTextDisplay content={textoLimpo} inline />
                                  </div>
                                ) : paragrafos.length > 0 && (
                                  <div className="pl-4 mt-2 mb-4">
                                    {paragrafos.map((p: string, pIdx: number) => (
                                      <p key={pIdx} className="mb-2 text-justify">
                                        <span className="font-bold mr-1">{clauseNum}.{pIdx + 1}.</span>{p.replace(/^\d+\.\d+\.?\s*/, '')}
                                      </p>
                                    ))}
                                  </div>
                                )}
                                
                                {hasTabela && renderTabelaComercial()}
                                {hasItens && renderTabelaItensInclusosExcluidos()}
                                {hasAceite && renderTermoDeAceite(clauseNum, paragrafos.length)}
                                {hasMateriais && renderTabelaMateriaisSemValores()}
                                {hasEquipamentos && renderTabelaEquipamentosSemValores()}
                              </div>
                            );
                          })}
                       </>
                    ) : (
                      <>
                        {/* Fallback original */}
                        <div>
                          <h4 className="font-bold uppercase">01 - DO OBJETO E ESCOPO</h4>
                          <div className="pl-4 mt-2">
                            {proposta.cliente?.objetoProposta && (
                              <div className="mb-2 text-justify">
                                <span className="font-bold mr-1">1.1.</span>
                                <RichTextDisplay content={proposta.cliente.objetoProposta} inline />
                              </div>
                            )}
                            {proposta.cliente?.hasEscopoTecnico && proposta.cliente?.escopoTecnico && (
                              <div className="text-justify">
                                <span className="font-bold mr-1">1.2.</span>
                                <RichTextDisplay content={proposta.cliente.escopoTecnico} inline />
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div>
                          <h4 className="font-bold uppercase mt-6">02 - DAS CONDIÇÕES COMERCIAIS</h4>
                          <div className="pl-4 mt-2">
                             {proposta.cliente?.condicoesCliente?.map((c: string, i: number) => (
                                <p key={i} className="mb-2 text-justify">
                                  <span className="font-bold mr-1">2.{i+1}.</span>{c}
                                </p>
                             ))}
                             {!proposta.cliente?.condicoesCliente?.length && (
                               <p className="text-justify"><span className="font-bold mr-1">2.1.</span>As condições comerciais seguirão o padrão estipulado em contrato, com vencimento conforme acordado e validade da proposta de 30 dias.</p>
                             )}
                          </div>
                        </div>

                        <div className="mt-6">
                          <h4 className="font-bold uppercase">03 - RESUMO COMERCIAL DA PROPOSTA</h4>
                          <div className="pl-4 mt-2">
                            <p className="text-justify"><span className="font-bold mr-1">3.1.</span>Valores referentes aos serviços prestados, equipe alocada e insumos, conforme detalhamento a seguir:</p>
                          </div>
                          {renderTabelaComercial()}
                        </div>

                        <div className="mt-6">
                          <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">04 - ITENS INCLUSOS E EXCLUSOS</h4>
                          {renderTabelaItensInclusosExcluidos()}
                        </div>

                        <div className="mt-16">
                          <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">05 - TERMO DE ACEITE</h4>
                          {renderTermoDeAceite(5, 0)}
                        </div>
                      </>
                    )}

                    {/* Fallback de Segurança */}
                    {(() => {
                      if (!proposta.cliente?.clausulasA4 || proposta.cliente.clausulasA4.length === 0) return null;
                      const textStr = JSON.stringify(proposta.cliente?.clausulasA4 || []);
                      const textStrUpper = textStr.toUpperCase();
                      const temObjeto = proposta.cliente.clausulasA4.some((c: any) => c.titulo.toUpperCase().includes('OBJETO') || c.titulo.toUpperCase().includes('ESCOPO'));
                      const temCondicoes = proposta.cliente.clausulasA4.some((c: any) => c.titulo.toUpperCase().includes('CONDI'));
                      const temAceite = proposta.cliente.clausulasA4.some((c: any) => c.titulo.toUpperCase().includes('ACEITE'));
                      
                      const missObjeto = !textStrUpper.includes('[OBJETO_PROPOSTA]') && !textStrUpper.includes('[ESCOPO_TECNICO]') && !temObjeto;
                      const missCondicoes = !textStrUpper.includes('[CONDICOES_COMERCIAIS]') && !temCondicoes;
                      const missTabela = !textStrUpper.includes('[TABELA]');
                      const missItens = !textStrUpper.includes('[ITENS]');
                      const missAceite = !textStrUpper.includes('[TERMO_ACEITE]') && !temAceite;
                      
                      const clauseOffset = proposta.cliente.clausulasA4.length + 1;
                      let currentFallbackClause = clauseOffset;
                      
                      return (
                        <div className="mt-8 space-y-8">
                          {missObjeto && (
                            <div>
                              <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                                {String(currentFallbackClause++).padStart(2,'0')} - DO OBJETO E ESCOPO
                              </h4>
                              <div className="pl-4 mt-2">
                                {proposta.cliente?.objetoProposta && (
                                  <div className="mb-2 text-justify">
                                    <span className="font-bold mr-1">{currentFallbackClause - 1}.1.</span>
                                    <RichTextDisplay content={proposta.cliente.objetoProposta} inline />
                                  </div>
                                )}
                                {proposta.cliente?.hasEscopoTecnico && proposta.cliente?.escopoTecnico && (
                                  <div className="text-justify">
                                    <span className="font-bold mr-1">{currentFallbackClause - 1}.2.</span>
                                    <RichTextDisplay content={proposta.cliente.escopoTecnico} inline />
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                          {missCondicoes && (
                            <div>
                              <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                                {String(currentFallbackClause++).padStart(2,'0')} - DAS CONDIÇÕES COMERCIAIS
                              </h4>
                              <div className="pl-4 mt-2">
                                 {proposta.cliente?.condicoesCliente?.map((c: string, i: number) => (
                                    <p key={i} className="mb-2 text-justify">
                                      <span className="font-bold mr-1">{currentFallbackClause - 1}.{i+1}.</span>{c}
                                    </p>
                                 ))}
                                 {!proposta.cliente?.condicoesCliente?.length && (
                                   <p className="text-justify"><span className="font-bold mr-1">{currentFallbackClause - 1}.1.</span>As condições comerciais seguirão o padrão estipulado em contrato, com vencimento conforme acordado e validade da proposta de 30 dias.</p>
                                 )}
                              </div>
                            </div>
                          )}
                          {missTabela && (
                            <div>
                              <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                                {String(currentFallbackClause++).padStart(2,'0')} - RESUMO FINANCEIRO
                              </h4>
                              {renderTabelaComercial()}
                            </div>
                          )}
                          {missItens && (
                            <div>
                              <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                                {String(currentFallbackClause++).padStart(2,'0')} - ITENS INCLUSOS E EXCLUSOS
                              </h4>
                              {renderTabelaItensInclusosExcluidos()}
                            </div>
                          )}
                          {missAceite && (
                            <div>
                              <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                                {String(currentFallbackClause++).padStart(2,'0')} - TERMO DE ACEITE
                              </h4>
                              {renderTermoDeAceite(currentFallbackClause - 1, 0)}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                </td>
              </tr>
            </tbody>
            <tfoot className="public-doc-tfoot">
              <tr><td className="print-margin-footer border-none p-0"></td></tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-200 min-h-screen py-8 flex flex-col items-center overflow-x-hidden overflow-y-auto print:bg-white print:py-0 w-full">
      <style dangerouslySetInnerHTML={{ __html: themeStyleHtml }} />
      
      {/* Botão de Voltar para não bugar o fluxo - Só aparece na tela, não na impressão */}
      <div className="w-full max-w-[210mm] px-4 mb-4 flex justify-between items-center no-print">
        <button onClick={() => window.history.back()} className="px-4 py-2 bg-white rounded-lg shadow text-sm font-bold text-slate-600 hover:bg-slate-50 shrink-0">
          ← Voltar
        </button>
        <div className="flex gap-2 items-center no-mobile-controls">
          <div className="flex items-center gap-1 bg-white rounded-lg shadow px-2 py-1 mr-4 no-print border border-slate-200">
            <button onClick={() => setZoomLevel(prev => Math.max(0.5, prev - 0.1))} className="w-8 h-8 flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 rounded-md font-bold transition-colors" title="Reduzir Zoom">-</button>
            <span className="text-xs font-bold text-slate-600 w-12 text-center">{Math.round(zoomLevel * 100)}%</span>
            <button onClick={() => setZoomLevel(prev => Math.min(2, prev + 0.1))} className="w-8 h-8 flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 rounded-md font-bold transition-colors" title="Aumentar Zoom">+</button>
          </div>
          {onUpdateClausulas && (
            <button 
              onClick={() => {
                if (!proposta.cliente.clausulasA4 || proposta.cliente.clausulasA4.length === 0) {
                   const defaultCondicoes = proposta.cliente?.condicoesCliente?.length > 0 
                     ? proposta.cliente.condicoesCliente.join('\n') 
                     : 'As condições comerciais seguirão o padrão estipulado em contrato, com vencimento conforme acordado e validade da proposta de 30 dias.';
                   
                   const txtObjeto = proposta.cliente?.objetoProposta || '';
                   const txtEscopo = (proposta.cliente?.hasEscopoTecnico && proposta.cliente?.escopoTecnico) ? `\n\n${proposta.cliente.escopoTecnico}` : '';
                   
                   onUpdateClausulas([
                     { titulo: 'CLÁUSULA 01 - DO OBJETO E ESCOPO', texto: `${txtObjeto}${txtEscopo}`.trim() },
                     { titulo: 'CLÁUSULA 02 - DAS CONDIÇÕES COMERCIAIS', texto: defaultCondicoes },
                     { titulo: 'CLÁUSULA 03 - RESUMO COMERCIAL DA PROPOSTA', texto: '[TABELA]' },
                     { titulo: 'CLÁUSULA 04 - ITENS INCLUSOS E EXCLUSOS', texto: '[ITENS]' },
                     { titulo: 'CLÁUSULA 05 - TERMO DE ACEITE', texto: '[TERMO_ACEITE]' }
                   ]);
                }
                setShowEditorModal(true);
              }} 
              className="px-6 py-2 bg-amber-500 rounded-lg shadow text-sm font-black text-white hover:bg-amber-600 transition-colors"
            >
              ✏️ Editar Cláusulas
            </button>
          )}
          <button onClick={() => window.print()} className="px-6 py-2 bg-[#1B4D3E] rounded-lg shadow text-sm font-black text-white hover:bg-[#143d31]">
            🖨️ Imprimir PDF
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @media (max-width: 840px) {
          .no-mobile-controls {
            display: none !important;
          }
        }
        @media print {
          /* Zera a margem nativa e remove cabeçalho/rodapé do navegador */
          @page { margin: 0 !important; size: auto; }
          
          /* Oculta completamente a barra de controle superior */
          .no-print {
            display: none !important;
          }
          
          * {
             -webkit-print-color-adjust: exact !important;
             print-color-adjust: exact !important;
             color-adjust: exact !important;
          }

          /* Força todas as tags ancestrais a permitirem altura dinâmica e overflow visível na impressão */
          html, body, #__next, 
          [class*="min-h-screen"], 
          [class*="overflow-auto"], 
          [class*="bg-slate-200"] {
            background: white !important;
            background-color: white !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
            display: block !important;
            position: static !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          .print-a4-page {
            display: block !important;
            position: relative !important; /* Importante para quebra de página fluida em multiplas folhas! */
            width: 210mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            box-sizing: border-box !important;
            box-shadow: none !important;
            border: none !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
          }

          /* Margens e preenchimentos da célula de conteúdo */
          .print-margin-header, .print-margin-footer {
             height: 20mm;
          }
          .print-content-cell {
              padding: 0 20mm !important;
          }
          
          /* Neutralizar os wrappers de escala para a impressão */
          .no-print-height {
            height: auto !important;
            display: block !important;
            overflow: visible !important;
          }
          .no-print-transform {
            transform: none !important;
            display: block !important;
            height: auto !important;
            overflow: visible !important;
          }
        }
      `}} />

      <div 
        className="w-full flex justify-center no-print-height print:h-auto print:overflow-visible" 
        style={{ height: scaledHeight }}
      >
        <div 
          ref={docRef}
          className="transition-transform duration-200 origin-top flex justify-center print:block print:transform-none no-print-transform"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          <div className="print-a4-page bg-white w-[210mm] min-h-[297mm] print:min-h-0 shadow-2xl print:shadow-none relative text-slate-900 text-xs">
          <table className="w-full border-collapse break-inside-avoid print:break-inside-avoid">
          <thead>
            <tr><td className="print-margin-header border-none p-0"></td></tr>
          </thead>
          <tbody>
            <tr>
              <td className="print-content-cell px-16 py-12 print:py-0 border-none align-top">
                
        {/* CABEÇALHO HORIZONTAL */}
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-6 mb-6">
          {/* Espaçador invisível na esquerda para manter o texto 100% centralizado */}
          <div className="w-40"></div>
          
          {/* DADOS DA EMPRESA CENTRALIZADOS */}
          <div className="flex flex-col items-center text-center flex-1">
            <h1 className="text-xl font-black uppercase tracking-widest">{empresaEmissora.nomeFantasia}</h1>
            <p className="font-bold mt-1">CNPJ: {empresaEmissora.cnpj}</p>
            {empresaEmissora.endereco && <p>{empresaEmissora.endereco}</p>}
            {empresaEmissora.telefone && <p>Telefone: {empresaEmissora.telefone}</p>}
            {empresaEmissora.email && <p>Email: {empresaEmissora.email}</p>}
          </div>

          {/* LOGOTIPO NA DIREITA */}
          <div className="w-40 flex justify-end">
            <img src={companyLogo} alt="Logo" className="h-16 object-contain" />
          </div>
        </div>

        {/* TÍTULO */}
        <div className="text-center mb-8">
          <h2 className="text-lg font-black uppercase tracking-tight">PROPOSTA COMERCIAL DE PRESTAÇÃO DE SERVIÇOS</h2>
          <p className="font-bold mt-2">Proposta nº {proposta.cliente?.numeroProposta && proposta.cliente.numeroProposta !== "0000" && proposta.cliente.numeroProposta !== "" ? proposta.cliente.numeroProposta : (proposta.numero ? (proposta.numero.toString().includes('FPV') ? proposta.numero : `FPV-${proposta.numero.toString().padStart(3, '0')}`) : "FPV-XXXX")} - Rev. {String(proposta.cliente?.revisao || "01").padStart(2, '0')}</p>
          <p>Data: {proposta.cliente?.dataElaboracao ? proposta.cliente.dataElaboracao.split('-').reverse().join('/') : new Date().toLocaleDateString('pt-BR')}</p>
        </div>

        {/* DADOS DO CLIENTE - EXATO MODELO ORIGINAL */}
        <div className="bg-slate-100 border-l-4 border-slate-900 p-4 mb-8">
          <h3 className="font-bold uppercase mb-3 text-sm text-slate-900">DADOS DO CLIENTE</h3>
          <div className="flex flex-col gap-1 text-[13px] text-slate-900">
            <p><strong>Cliente:</strong> {proposta.cliente?.cliente || proposta.cliente?.razaoSocial}</p>
            <p><strong>Código:</strong> {proposta.cliente?.codigo ? `CLI-${String(proposta.cliente.codigo).padStart(4, '0')}` : 'Não cadastrado'}</p>
            <p><strong>CNPJ/CPF:</strong> {proposta.cliente?.cnpj}</p>
            <p><strong>Endereço:</strong> {proposta.cliente?.endereco || proposta.cliente?.logradouro ? `${proposta.cliente?.logradouro || proposta.cliente?.endereco}${proposta.cliente?.numero ? `, ${proposta.cliente?.numero}` : ''}${proposta.cliente?.bairro ? `, ${proposta.cliente?.bairro}` : ''}${proposta.cliente?.cidade ? `, ${proposta.cliente?.cidade}${proposta.cliente?.uf && proposta.cliente?.uf !== 'undefined' ? ` - ${proposta.cliente?.uf}` : ''}` : ''}` : proposta.cliente?.cidade}</p>
            <p><strong>Cidade:</strong> {proposta.cliente?.cidade || ''}</p>
            <p><strong>Telefone:</strong> {proposta.cliente?.celular || proposta.cliente?.telefone}</p>
            <p><strong>Email:</strong> {proposta.cliente?.email}</p>
            <p><strong>Contato:</strong> {proposta.cliente?.contato}</p>
          </div>
        </div>

        {/* CLÁUSULAS */}
        <h3 className="font-black uppercase mb-4 text-sm text-center border-b-2 border-slate-900 pb-2 mt-8">CLÁUSULAS E CONDIÇÕES</h3>
        <div className="space-y-4 text-justify">
          {proposta.cliente?.clausulasA4 && proposta.cliente.clausulasA4.length > 0 ? (
             <>
               {proposta.cliente.clausulasA4.map((clausula: any, idx: number) => {
                  const clauseNum = idx + 1;
                  // Limpa prefixos como "CLÁUSULA 1 -", "1.", "1 -", etc.
                  let rawTitulo = clausula.titulo.replace(/^(?:CL[ÁA]US[U]?L[A]?|CL[ÁA]US[U]?|CL[ÁA]US)?\s*\d*\s*[\.\-–]?\s*/i, '').trim();
                  rawTitulo = rawTitulo.replace(/^[\d.\s-]*\s*/, '').trim();
                  
                  const tituloFinal = `${String(clauseNum).padStart(2,'0')} - ${rawTitulo}`;
                  
                  const txt = clausula.texto || '';
                  const hasTabela = txt.toUpperCase().includes('[TABELA]');
                  const hasItens = txt.toUpperCase().includes('[ITENS]');
                  const hasAceite = txt.toUpperCase().includes('[TERMO_ACEITE]');
                  const hasMateriais = txt.toUpperCase().includes('[MATERIAIS]');
                  const hasEquipamentos = txt.toUpperCase().includes('[EQUIPAMENTOS]');

                  // Substituir todas as tags dinâmicas
                  const nomeCliente = proposta.cliente?.nomeFantasia || proposta.cliente?.razaoSocial || '';
                  
                  const textoLimpo = txt
                    .replace(/\[CLIENTE_NOME\]/gi, nomeCliente)
                    .replace(/\[NUMERO_PROPOSTA\]/gi, proposta.numero || '')
                    .replace(/\[REVISAO\]/gi, proposta.cliente?.revisao || `R${String(proposta.versao || 1).padStart(2, '0')}`)
                    .replace(/\[TABELA\]/gi, '')
                    .replace(/\[ITENS\]/gi, '')
                    .replace(/\[TERMO_ACEITE\]/gi, '')
                    .replace(/\[MATERIAIS\]/gi, '')
                    .replace(/\[EQUIPAMENTOS\]/gi, '')
                    .replace(/\[OBJETO_PROPOSTA\]/gi, proposta.cliente?.objetoProposta || '')
                    .replace(/\[ESCOPO_TECNICO\]/gi, (proposta.cliente?.hasEscopoTecnico && proposta.cliente?.escopoTecnico) ? proposta.cliente.escopoTecnico : '')
                    .replace(/\[CONDICOES_COMERCIAIS\]/gi, (proposta.cliente?.condicoesCliente || []).join('\n'))
                    .replace(/\[VALOR_TOTAL\]/gi, fmt(totalGeral))
                    .trim();

                  let paragrafos = textoLimpo
                    ? textoLimpo.split(/\n/).filter((p: string) => p.trim() !== '')
                    : [];
                  const hasHtmlBlock = isHtmlContent(textoLimpo);
                    
                  return (
                    <div key={idx} className={idx > 0 ? "mt-6" : ""}>
                      <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">{tituloFinal}</h4>
                      {hasHtmlBlock ? (
                        <div className="pl-4 mt-2 mb-4 text-justify">
                          <span className="font-bold mr-1">{clauseNum}.1.</span>
                          <RichTextDisplay content={textoLimpo} inline />
                        </div>
                      ) : paragrafos.length > 0 && (
                        <div className="pl-4 mt-2 mb-4">
                          {paragrafos.map((p: string, pIdx: number) => (
                            <p key={pIdx} className="mb-2 text-justify">
                              <span className="font-bold mr-1">{clauseNum}.{pIdx + 1}.</span>{p.replace(/^\d+\.\d+\.?\s*/, '')}
                            </p>
                          ))}
                        </div>
                      )}
                      
                      {hasTabela && renderTabelaComercial()}
                      {hasItens && renderTabelaItensInclusosExcluidos()}
                      {hasAceite && renderTermoDeAceite(clauseNum, paragrafos.length)}
                      {hasMateriais && renderTabelaMateriaisSemValores()}
                      {hasEquipamentos && renderTabelaEquipamentosSemValores()}
                    </div>
                  );
                })}
             </>
          ) : (
            <>
              <div>
                <h4 className="font-bold uppercase">01 - DO OBJETO E ESCOPO</h4>
                <div className="pl-4 mt-2">
                  {proposta.cliente?.objetoProposta && (
                    <div className="mb-2 text-justify">
                      <span className="font-bold mr-1">1.1.</span>
                      <RichTextDisplay content={proposta.cliente.objetoProposta} inline />
                    </div>
                  )}
                  {proposta.cliente?.hasEscopoTecnico && proposta.cliente?.escopoTecnico && (
                    <div className="text-justify">
                      <span className="font-bold mr-1">1.2.</span>
                      <RichTextDisplay content={proposta.cliente.escopoTecnico} inline />
                    </div>
                  )}
                </div>
              </div>
              
              <div>
                <h4 className="font-bold uppercase mt-6">02 - DAS CONDIÇÕES COMERCIAIS</h4>
                <div className="pl-4 mt-2">
                   {proposta.cliente?.condicoesCliente?.map((c: string, i: number) => (
                      <p key={i} className="mb-2 text-justify">
                        <span className="font-bold mr-1">2.{i+1}.</span>{c}
                      </p>
                   ))}
                   {!proposta.cliente?.condicoesCliente?.length && (
                     <p className="text-justify"><span className="font-bold mr-1">2.1.</span>As condições comerciais seguirão o padrão estipulado em contrato, com vencimento conforme acordado e validade da proposta de 30 dias.</p>
                   )}
                </div>
              </div>

              <div className="mt-6">
                <h4 className="font-bold uppercase">03 - RESUMO COMERCIAL DA PROPOSTA</h4>
                <div className="pl-4 mt-2">
                  <p className="text-justify"><span className="font-bold mr-1">3.1.</span>Valores referentes aos serviços prestados, equipe alocada e insumos, conforme detalhamento a seguir:</p>
                </div>
                {renderTabelaComercial()}
              </div>

              <div className="mt-6">
                <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">04 - ITENS INCLUSOS E EXCLUSOS</h4>
                {renderTabelaItensInclusosExcluidos()}
              </div>

              <div className="mt-16">
                <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">05 - TERMO DE ACEITE</h4>
                {renderTermoDeAceite(5, 0)}
              </div>
            </>
          )}

          {/* Fallback de Segurança: Se as tabelas não foram injetadas pelas tags, injetamos no final (apenas se houver clausulas) */}
          {(() => {
            if (!proposta.cliente?.clausulasA4 || proposta.cliente.clausulasA4.length === 0) return null;
            
            const textStr = JSON.stringify(proposta.cliente?.clausulasA4 || []);
            const textStrUpper = textStr.toUpperCase();
            const temObjeto = proposta.cliente.clausulasA4.some((c: any) => c.titulo.toUpperCase().includes('OBJETO') || c.titulo.toUpperCase().includes('ESCOPO'));
            const temCondicoes = proposta.cliente.clausulasA4.some((c: any) => c.titulo.toUpperCase().includes('CONDI'));
            const temAceite = proposta.cliente.clausulasA4.some((c: any) => c.titulo.toUpperCase().includes('ACEITE'));
            
            const missObjeto = !textStrUpper.includes('[OBJETO_PROPOSTA]') && !textStrUpper.includes('[ESCOPO_TECNICO]') && !temObjeto;
            const missCondicoes = !textStrUpper.includes('[CONDICOES_COMERCIAIS]') && !temCondicoes;
            const missTabela = !textStrUpper.includes('[TABELA]');
            const missItens = !textStrUpper.includes('[ITENS]');
            const missAceite = !textStrUpper.includes('[TERMO_ACEITE]') && !temAceite;
            
            const clauseOffset = proposta.cliente.clausulasA4.length + 1;
            let currentFallbackClause = clauseOffset;
            
            return (
              <div className="mt-8 space-y-8">
                {missObjeto && (
                  <div>
                    <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                      {String(currentFallbackClause++).padStart(2,'0')} - DO OBJETO E ESCOPO
                    </h4>
                    <div className="pl-4 mt-2">
                      {proposta.cliente?.objetoProposta && (
                        <div className="mb-2 text-justify">
                          <span className="font-bold mr-1">{currentFallbackClause - 1}.1.</span>
                          <RichTextDisplay content={proposta.cliente.objetoProposta} inline />
                        </div>
                      )}
                      {proposta.cliente?.hasEscopoTecnico && proposta.cliente?.escopoTecnico && (
                        <div className="text-justify">
                          <span className="font-bold mr-1">{currentFallbackClause - 1}.2.</span>
                          <RichTextDisplay content={proposta.cliente.escopoTecnico} inline />
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {missCondicoes && (
                  <div>
                    <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                      {String(currentFallbackClause++).padStart(2,'0')} - DAS CONDIÇÕES COMERCIAIS
                    </h4>
                    <div className="pl-4 mt-2">
                       {proposta.cliente?.condicoesCliente?.map((c: string, i: number) => (
                          <p key={i} className="mb-2 text-justify">
                            <span className="font-bold mr-1">{currentFallbackClause - 1}.{i+1}.</span>{c}
                          </p>
                       ))}
                       {!proposta.cliente?.condicoesCliente?.length && (
                         <p className="text-justify"><span className="font-bold mr-1">{currentFallbackClause - 1}.1.</span>As condições comerciais seguirão o padrão estipulado em contrato, com vencimento conforme acordado e validade da proposta de 30 dias.</p>
                       )}
                    </div>
                  </div>
                )}
                {missTabela && (
                  <div>
                    <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                      {String(currentFallbackClause++).padStart(2,'0')} - RESUMO FINANCEIRO
                    </h4>
                    {renderTabelaComercial()}
                  </div>
                )}
                {missItens && (
                  <div>
                    <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                      {String(currentFallbackClause++).padStart(2,'0')} - ITENS INCLUSOS E EXCLUSOS
                    </h4>
                    {renderTabelaItensInclusosExcluidos()}
                  </div>
                )}
                {missAceite && (
                  <div>
                    <h4 className="font-bold uppercase border-b-2 border-slate-900 pb-2 mb-4">
                      {String(currentFallbackClause++).padStart(2,'0')} - TERMO DE ACEITE
                    </h4>
                    {renderTermoDeAceite(currentFallbackClause - 1, 0)}
                  </div>
                )}
              </div>
            );
          })()}

        </div>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr><td className="print-margin-footer border-none p-0"></td></tr>
          </tfoot>
        </table>
        </div>
      </div>
    </div>

      {/* MODAL DE EDIÇÃO DE CLÁUSULAS */}
      {showEditorModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-6 no-print">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#1e4480] px-6 py-4 border-b border-[#16325e] flex justify-between items-center shrink-0">
               <h3 className="text-white text-sm font-extrabold uppercase tracking-wider flex items-center gap-2">
                  ✏️ Editar Cláusulas do Contrato
               </h3>
               <button 
                 onClick={() => setShowEditorModal(false)}
                 className="text-white hover:text-red-300 font-bold text-xl leading-none"
               >
                 ×
               </button>
            </div>
            
            <div className="p-6 overflow-y-auto bg-slate-100 flex-1 space-y-6">
              
              {/* Template Selector */}
              {templates && templates.length > 0 && (
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                  <label className="text-[10px] font-black text-[#1e4480] uppercase tracking-widest block mb-2">Carregar Template Rápido</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-xs text-slate-800 font-bold focus:outline-none focus:border-[#1e4480]"
                    onChange={(e) => {
                      const t = templates.find(x => x.id === e.target.value);
                      if (t && onUpdateClausulas) {
                        if(confirm('Isso vai substituir suas cláusulas atuais. Continuar?')) {
                          const base = t.clausulas.map((c:any) => ({ titulo: c.titulo, texto: c.texto }));
                          if (base.length > 0) {
                            // Preserva ou adiciona as tags especiais apenas se não existirem no template
                            if (!base.some((c:any) => c.texto.toUpperCase().includes('[TABELA]'))) {
                              base.push({ titulo: 'RESUMO FINANCEIRO', texto: '[TABELA]' });
                            }
                            if (!base.some((c:any) => c.texto.toUpperCase().includes('[ITENS]'))) {
                              base.push({ titulo: 'ITENS INCLUSOS E EXCLUSOS', texto: '[ITENS]' });
                            }
                            if (!base.some((c:any) => c.texto.toUpperCase().includes('[TERMO_ACEITE]'))) {
                              base.push({ titulo: 'TERMO DE ACEITE', texto: '[TERMO_ACEITE]' });
                            }
                          }
                          
                          // Renumera e formata as cláusulas de forma limpa
                          const renumbered = base.map((c: any, newIdx: number) => {
                            const clauseNum = newIdx + 1;
                            let rawTitulo = c.titulo.replace(/^(?:CL[ÁA]US[U]?L[A]?|CL[ÁA]US[U]?|CL[ÁA]US)?\s*\d*\s*[\.\-–]?\s*/i, '').trim();
                            rawTitulo = rawTitulo.replace(/^[\d.\s-]*\s*/, '').trim();
                            const novoTitulo = `CLÁUSULA ${String(clauseNum).padStart(2,'0')} - ${rawTitulo}`;
                            
                            const novoTexto = c.texto.split('\n').map((linha: string) => {
                              return linha.replace(/^(\s*)\d+\.(\d+)\.?(\s*)/, (m: any, p1: any, minor: any, p3: any) => {
                                return `${p1}${clauseNum}.${minor}.${p3}`;
                              });
                            }).join('\n');
                            
                            return { titulo: novoTitulo, texto: novoTexto };
                          });
                          
                          onUpdateClausulas(renumbered);
                        }
                      }
                      e.target.value = "";
                    }}
                  >
                    <option value="" className="text-slate-800 bg-white">-- Selecione para substituir --</option>
                    {templates.map(t => <option key={t.id} value={t.id} className="text-slate-800 bg-white">{t.nome}</option>)}
                  </select>
                </div>
              )}

              {/* Lista de Cláusulas */}
              <div className="space-y-4">
                 <div className="flex justify-between items-center border-b border-slate-300 pb-2">
                    <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                       Cláusulas Atuais
                    </h4>
                    <button 
                      onClick={() => {
                        if (onUpdateClausulas) {
                          const list = [...(proposta.cliente.clausulasA4 || [])];
                          list.push({ titulo: `NOVA CLÁUSULA`, texto: '' });
                          onUpdateClausulas(list);
                        }
                      }}
                      className="text-emerald-700 bg-emerald-100 hover:bg-emerald-200 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-colors"
                    >
                      + Adicionar Cláusula
                    </button>
                 </div>
                 
                 {(proposta.cliente.clausulasA4 || []).map((clausula: any, idx: number) => (
                   <div key={idx} className="bg-white border border-slate-300 p-4 rounded-xl space-y-3 relative shadow-sm">
                      <div className="absolute top-4 right-4 flex items-center gap-2">
                        <button 
                          onClick={() => moveClausula(idx, 'up')}
                          disabled={idx === 0}
                          className="text-slate-400 hover:text-blue-500 disabled:opacity-30 transition-colors"
                          title="Mover para cima"
                        >
                          ⬆️
                        </button>
                        <button 
                          onClick={() => moveClausula(idx, 'down')}
                          disabled={idx === (proposta.cliente.clausulasA4.length - 1)}
                          className="text-slate-400 hover:text-blue-500 disabled:opacity-30 transition-colors"
                          title="Mover para baixo"
                        >
                          ⬇️
                        </button>
                        <button 
                          onClick={() => {
                            if (onUpdateClausulas) {
                              const list = [...proposta.cliente.clausulasA4];
                              list.splice(idx, 1);
                              onUpdateClausulas(list);
                            }
                          }}
                          className="text-slate-400 hover:text-red-500 ml-2 transition-colors"
                          title="Remover Cláusula"
                        >
                          ✕
                        </button>
                      </div>
                      <div>
                        <input 
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg text-sm px-4 py-2.5 font-bold focus:outline-none focus:border-[#1e4480]"
                          value={clausula.titulo}
                          placeholder="Ex: DO OBJETO"
                          onChange={(e) => {
                            if (onUpdateClausulas) {
                              const list = [...proposta.cliente.clausulasA4];
                              list[idx] = { ...list[idx], titulo: e.target.value };
                              onUpdateClausulas(list);
                            }
                          }}
                        />
                      </div>
                      <div>
                        <textarea 
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg text-sm px-4 py-3 min-h-[120px] resize-y focus:outline-none focus:border-[#1e4480]"
                          value={clausula.texto}
                          placeholder="Digite o texto da cláusula... Ou use as tags: [TABELA], [ITENS], [TERMO_ACEITE], [MATERIAIS], [EQUIPAMENTOS]"
                          onChange={(e) => {
                            if (onUpdateClausulas) {
                              const list = [...proposta.cliente.clausulasA4];
                              list[idx] = { ...list[idx], texto: e.target.value };
                              onUpdateClausulas(list);
                            }
                          }}
                        />
                      </div>
                      {clausula.texto.includes('[TERMO_ACEITE]') && onUpdateCliente && (
                         <div className="mt-4 bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl shadow-sm">
                            <h5 className="text-[10px] font-black text-indigo-800 uppercase mb-3 flex items-center gap-1.5">
                              <span className="text-sm">📝</span> Dados Exclusivos do Termo de Aceite
                            </h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                               <div>
                                 <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">Razão Social</label>
                                 <input className="w-full text-xs px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-300 font-semibold" value={proposta.cliente.razaoSocial || ''} onChange={e => onUpdateCliente({...proposta.cliente, razaoSocial: e.target.value})} />
                               </div>
                               <div>
                                 <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">Nome Fantasia</label>
                                 <input className="w-full text-xs px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-300 font-semibold" value={proposta.cliente.cliente || ''} onChange={e => onUpdateCliente({...proposta.cliente, cliente: e.target.value})} />
                               </div>
                               <div>
                                 <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">CNPJ</label>
                                 <input className="w-full text-xs px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-300 font-semibold" value={proposta.cliente.cnpj || ''} onChange={e => onUpdateCliente({...proposta.cliente, cnpj: e.target.value})} />
                               </div>
                               <div>
                                 <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">E-mail</label>
                                 <input className="w-full text-xs px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-300 font-semibold" value={proposta.cliente.email || ''} onChange={e => onUpdateCliente({...proposta.cliente, email: e.target.value})} />
                               </div>
                               <div>
                                 <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">Data de Início</label>
                                 <input type="date" className="w-full text-xs px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-300 font-semibold" value={proposta.cliente.dataInicio || ''} onChange={e => onUpdateCliente({...proposta.cliente, dataInicio: e.target.value})} placeholder="DD/MM/AAAA" />
                               </div>
                               <div>
                                 <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">Data de Vencimento</label>
                                 <input type="date" className="w-full text-xs px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-300 font-semibold" value={proposta.cliente.dataVencimento || ''} onChange={e => onUpdateCliente({...proposta.cliente, dataVencimento: e.target.value})} placeholder="DD/MM/AAAA" />
                               </div>
                               <div>
                                 <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">Nome do Contato</label>
                                 <input className="w-full text-xs px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-300 font-semibold" value={proposta.cliente.contato || ''} onChange={e => onUpdateCliente({...proposta.cliente, contato: e.target.value})} />
                               </div>
                               <div>
                                 <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">Cargo do Contato</label>
                                 <input className="w-full text-xs px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-300 font-semibold" value={proposta.cliente.contatoCargo || ''} onChange={e => onUpdateCliente({...proposta.cliente, contatoCargo: e.target.value})} />
                               </div>
                               <div>
                                 <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">Celular</label>
                                 <input className="w-full text-xs px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-300 font-semibold" value={proposta.cliente.celular || ''} onChange={e => onUpdateCliente({...proposta.cliente, celular: e.target.value})} />
                               </div>
                            </div>
                         </div>
                      )}
                      
                      {clausula.texto.includes('[ITENS]') && onUpdateItens && (
                         <div className="mt-4 bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl shadow-sm">
                            <div className="flex justify-between items-center mb-3">
                               <h5 className="text-[10px] font-black text-emerald-800 uppercase flex items-center gap-1.5">
                                 <span className="text-sm">📦</span> Itens Inclusos e Exclusos
                               </h5>
                               <button 
                                  onClick={() => {
                                    const newId = String(Date.now());
                                    const newList = [...(proposta.itensInclusosExcluidos || []), { id: newId, descricao: 'Novo Item...', incluso: true }];
                                    onUpdateItens(newList);
                                  }}
                                  className="text-[9px] font-bold bg-emerald-600 text-white px-3 py-1.5 rounded-md hover:bg-emerald-700 transition-colors shadow-sm"
                               >
                                 + NOVO ITEM
                               </button>
                            </div>
                            <div className="space-y-2">
                               {(proposta.itensInclusosExcluidos || []).map((item: any, iIdx: number) => (
                                  <div key={item.id || iIdx} className="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-emerald-100 shadow-sm">
                                     <span className="text-[10px] font-black text-emerald-800 w-5 text-center">{String(iIdx + 1).padStart(2,'0')}</span>
                                     <input 
                                        className="flex-1 text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:border-emerald-500 font-medium text-slate-700" 
                                        value={item.descricao || ''}
                                        onChange={e => {
                                           const newList = [...proposta.itensInclusosExcluidos];
                                           newList[iIdx] = { ...newList[iIdx], descricao: e.target.value };
                                           onUpdateItens(newList);
                                        }}
                                     />
                                     <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                        <input 
                                           type="checkbox" 
                                           className="w-3.5 h-3.5 text-emerald-600 focus:ring-emerald-600 border-slate-300 rounded cursor-pointer" 
                                           checked={!!item.incluso}
                                           onChange={e => {
                                              const newList = [...proposta.itensInclusosExcluidos];
                                              newList[iIdx] = { ...newList[iIdx], incluso: e.target.checked };
                                              onUpdateItens(newList);
                                           }}
                                        />
                                        <span className="text-[9px] font-bold text-slate-600 tracking-wide uppercase">Incluso</span>
                                     </label>
                                     <button 
                                        onClick={() => {
                                           const newList = [...proposta.itensInclusosExcluidos];
                                           newList.splice(iIdx, 1);
                                           onUpdateItens(newList);
                                        }}
                                        className="text-rose-400 hover:text-rose-600 font-bold text-sm px-2 transition-colors"
                                        title="Remover Item"
                                     >✕</button>
                                  </div>
                               ))}
                            </div>
                         </div>
                      )}
                   </div>
                 ))}
                 
                 {(proposta.cliente.clausulasA4?.length || 0) === 0 && (
                   <div className="text-center p-8 bg-white border border-slate-200 rounded-xl">
                     <p className="text-slate-500 text-sm font-medium">Nenhuma cláusula definida.</p>
                     <p className="text-slate-400 text-xs mt-1">Carregue um template acima ou adicione manualmente.</p>
                   </div>
                 )}
              </div>
            </div>
            
            <div className="bg-white p-4 border-t border-slate-200 flex justify-end shrink-0">
               <button 
                 onClick={() => setShowEditorModal(false)}
                 className="px-6 py-2.5 bg-[#1e4480] text-white font-bold rounded-lg hover:bg-[#16325e] transition-colors"
               >
                 Concluído
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
