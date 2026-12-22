'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Sidebar from '@/components/Sidebar';
import { 
  Building2, TrendingUp, ShieldCheck, UserCheck, 
  FileText, PieChart, Save, Plus, Trash2, ClipboardList, X,
  Calculator, Phone, Mail, MapPin, User, Briefcase, Calendar, Hash, History, Eye, RefreshCw, ArrowUpRight, AlignLeft, ChevronRight, CheckCircle2, DollarSign, Info, ChevronDown, ChevronUp
} from 'lucide-react';
import { calculateEnterprisePrice, calculateLaborCost } from '@/lib/pricingEngine';
import { getCCTs } from '@/app/ccts/actions';
import { getEscalas } from '@/app/escalas/actions';
import { getProdutos } from '@/app/produtos/actions';
import { createCliente, getClientes } from '@/app/clientes/actions';
import { createProduto, updateProduto } from '@/app/produtos/actions';
import { saveProposta, getPropostaCompleta, getLoggedUser, getProposalPageInitData, logPropostaAction, getHistoricoProposta } from '@/app/propostas/actions';
import { melhorarTextoCartaIA } from '@/app/propostas/carta-ia-actions';
import { getTiposServico, getSegmentos, createTipoServico, createSegmento } from '@/app/admin/settings/actions';
import { getEquipesTecnicas } from '@/app/admin/equipes-tecnicas/actions';
import { useSearchParams, useRouter } from 'next/navigation';
import { Box, Drill, Trash, Presentation, Award, Sparkles, Users, Trophy, Lightbulb, Wrench, Trees, HardHat, ConciergeBell, ChevronLeft, Factory, Store, Bus, Building, Hospital, ShoppingBag, GraduationCap, Share2, Clock, Smartphone, Cpu, CreditCard, AlertTriangle } from 'lucide-react';
import BrazilMap from '@/components/BrazilMap';
import DocumentoA4 from '@/components/DocumentoA4';
import PropostaCartaA4 from '@/components/PropostaCartaA4';
import TemplateEditorModal from '@/components/TemplateEditorModal';
import SearchableSelect, { SearchableSelectOption } from '@/components/SearchableSelect';
import FpvPdfDocument from '@/components/FpvPdfDocument';
import RichTextField, { RichTextDisplay, stripHtmlToText } from '@/components/RichTextField';
import { FileDown, Printer, Upload, Search, Check, Globe, ExternalLink } from 'lucide-react';
import { getEmpresasEmissoras } from '@/app/admin/settings/empresas-actions';
import {
  REGIMES_TRIBUTARIOS,
  MODOS_TRIBUTARIOS,
  ANEXOS_SIMPLES,
  getDefaultTributos,
  getAdjustedGrupoAForRegime,
  getDefaultEncargosForRegime,
  buildDreEncargosFromCLT,
  computeGrupoFCumulativo,
  applyAutoLucroRealToTributos,
  computeLucroRealVisualIrCsll,
  computeEffectiveDreTaxPct,
  detectAutoLucroRole,
  isTributoIvaPorFora,
  isTributoIss,
  getDreTributoRowLabel,
  getRegimeShortLabel,
  RegimeTributario,
  ModoTributario,
  AnexoSimples
} from '@/lib/taxRegimes';

const TABS = [
  { id: 'dados', label: '1. Cliente', icon: Building2 },
  { id: 'premissas', label: '2. Taxas e Tributos', icon: TrendingUp },
  { id: 'encargos', label: '3. Encargos CLT', icon: ShieldCheck },
  { id: 'quadro', label: '4. Quadro Equipe', icon: UserCheck },
  { id: 'composicao', label: '5. Composição Mão de Obra', icon: Users },
  { id: 'materiais', label: '6. Materiais', icon: Box },
  { id: 'maquinas', label: '7. Máquinas', icon: Drill },
  { id: 'descartaveis', label: '8. Descartáveis', icon: Trash },
  { id: 'extrato', label: '9. Extrato de Custos', icon: FileText },
  { id: 'resumo', label: '10. Resumo da Proposta', icon: ClipboardList },
  { id: 'dre', label: '11. DRE Projeto', icon: PieChart },
  { id: 'historico', label: '12. Histórico & Auditoria', icon: History },
  { id: 'carta', label: '13. Carta Simples (A4)', icon: FileText }
];

const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

function resolveSpotItemPricing(
  item: any,
  opts: {
    ccts?: any[];
    equipesTecnicas?: any[];
    sindicatoId?: string;
    encargos?: any;
    reservaTecnicaPct?: number;
    manutencaoPct?: number;
    maquinas?: number;
    totalEquipeQtd?: number;
    forceRecalculateUnitPrice?: boolean;
    targetUnit?: string;
  }
) {
  const { ccts = [], equipesTecnicas = [], sindicatoId = '' } = opts;
  const eqById = item.equipeTecnicaId
    ? equipesTecnicas.find((x: any) => x.id === item.equipeTecnicaId)
    : null;

  const cctId = item.cargo?.cctId || item.configFinanceira?.cctId || sindicatoId;
  const cctBase =
    (item.cctBase && Object.keys(item.cctBase).length > 0 ? item.cctBase : null) ||
    ccts.find((c: any) => c.id === cctId) ||
    ccts.find((c: any) => c.id === sindicatoId) ||
    {};

  const cargoRef = item.cargo || item.configFinanceira || {};
  let cltMonthlyCost = 0;
  if (Number(cargoRef.pisoSalarial) > 0) {
    const cltRes = calculateLaborCost(
      {
        ...item,
        tipoItem: 'POSTO_FIXO',
        quantidade: 1,
        cargo: cargoRef,
        cctBase,
      },
      {
        reservaTecnicaPct: opts.reservaTecnicaPct || 0,
        manutencaoPct: opts.manutencaoPct || 0,
        encargos: opts.encargos,
        cctGlobal: cctBase,
        maquinas: Number(opts.maquinas) || 0,
        totalEquipeQuantidade: opts.totalEquipeQtd || 1,
        isSpot: false,
      }
    );
    cltMonthlyCost = Number(cltRes?.custoTotal || 0);
  }

  const rawQty = Number(item.quantidadeDemanda ?? item.quantidade ?? 1);
  const qty = !isNaN(rawQty) && rawQty > 0 ? rawQty : 1;

  let unit = opts.targetUnit || item.unidadeMedida || '';
  if (!unit) {
    if (!eqById && cltMonthlyCost > 0 && Number(item.quantidade) > 0 && Number(item.quantidade) < 1) {
      unit = 'MES';
    } else {
      unit = 'DIA';
    }
  }

  let precoUnit = opts.forceRecalculateUnitPrice ? 0 : Number(item.precoUnitarioDemanda ?? 0);
  if (precoUnit <= 0) {
    if (eqById) {
      precoUnit =
        unit === 'HORA'
          ? Number(eqById.valorHoraSugerido || 0)
          : unit === 'MES'
          ? Number(eqById.custoMensalTotal || eqById.custoMensalMaoObra || 0)
          : Number(eqById.valorDiariaSugerido || 0);
    } else if (cltMonthlyCost > 0) {
      const divisor = unit === 'HORA' ? 176 : unit === 'MES' ? 1 : 22;
      precoUnit = Number((cltMonthlyCost / divisor).toFixed(2));
    } else if (opts.forceRecalculateUnitPrice && Number(item.precoUnitarioDemanda) > 0) {
      const prevUnit = item.unidadeMedida || 'DIA';
      const prevMult = prevUnit === 'HORA' ? 176 : prevUnit === 'MES' ? 1 : 22;
      const baseMensal = Number(item.precoUnitarioDemanda) * prevMult;
      const nextDiv = unit === 'HORA' ? 176 : unit === 'MES' ? 1 : 22;
      precoUnit = Number((baseMensal / nextDiv).toFixed(2));
    }
  }

  const healedAtivosConfig = {
    ...(item.ativosConfig || {}),
    custoMensalMaoObra:
      eqById?.custoMensalMaoObra ||
      item.ativosConfig?.custoMensalMaoObra ||
      (cltMonthlyCost > 0 ? cltMonthlyCost : 0),
    custoMensalVeiculo: eqById?.custoMensalVeiculo || item.ativosConfig?.custoMensalVeiculo || 0,
    custoMensalCombustivel: eqById?.custoMensalCombustivel || item.ativosConfig?.custoMensalCombustivel || 0,
    custoMensalTotal:
      eqById?.custoMensalTotal ||
      item.ativosConfig?.custoMensalTotal ||
      (cltMonthlyCost > 0 ? cltMonthlyCost : 0),
  };

  return {
    unidadeMedida: unit,
    quantidadeDemanda: qty,
    precoUnitarioDemanda: precoUnit,
    cctBase,
    ativosConfig: healedAtivosConfig,
  };
}

function PropostaEditor() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = searchParams.get('id');

  const [activeTab, setActiveTab] = useState('dados');
  const [companyLogo, setCompanyLogo] = useState<string>('https://via.placeholder.com/300x80?text=Silva+Consultoria');
  const [companyName, setCompanyName] = useState<string>('Silva Consultoria');
  const [fpvExportMode, setFpvExportMode] = useState<string | null>(null);
  const [showFpvExportMenu, setShowFpvExportMenu] = useState(false);
  const [composicaoViewMode, setComposicaoViewMode] = useState<'BOTH' | 'UNIT' | 'TOTAL'>('BOTH');
  const [historicoData, setHistoricoData] = useState<any>(null);
  const [loadingHistorico, setLoadingHistorico] = useState(false);
  const [filtroHistorico, setFiltroHistorico] = useState<'TODOS' | 'ACESSOS' | 'ALTERACOES' | 'IMPRESSOES_EXPORTACOES'>('TODOS');

  const carregarHistorico = async () => {
    if (!id) return;
    setLoadingHistorico(true);
    try {
      const res = await getHistoricoProposta(id);
      if (res?.success) {
        setHistoricoData(res);
      }
    } catch (e) {
      console.error('Erro ao carregar histórico:', e);
    } finally {
      setLoadingHistorico(false);
    }
  };

  const handleExportFpv = (mode: 'ALL' | string) => {
    const numRaw = proposta?.cliente?.numeroProposta;
    const num = numRaw ? "FPV-" + String(numRaw).padStart(3, '0') : "FPV-XXX";
    const rev = proposta?.cliente?.revisao || "R01";
    const clientName = (proposta?.cliente?.cliente || proposta?.cliente?.razaoSocial || "Cliente").replace(/[/\\?%*:|"<>]/g, '-').trim();
    
    const oldTitle = document.title;
    let fileName = ("FPV - " + num + "-" + rev + " - " + clientName).toUpperCase();
    
    if (mode !== 'ALL') {
      const tabInfo = TABS.find(t => t.id === mode);
      const tabName = tabInfo ? tabInfo.label.toUpperCase() : mode.toUpperCase();
      fileName = ("FPV - " + num + "-" + rev + " - " + clientName + " - " + tabName).toUpperCase();
    }
    
    if (id) {
      logPropostaAction(id, mode === 'ALL' ? 'EXPORT_PDF' : 'PRINT', { tela: mode });
    }
    setFpvExportMode(mode);
    document.title = fileName;
    
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.title = oldTitle;
        setFpvExportMode(null);
      }, 500);
    }, 200);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cookie = document.cookie.split('; ').find(row => row.startsWith('sb_user='));
      if (cookie) {
        try {
          const parsed = JSON.parse(decodeURIComponent(cookie.split('=')[1]));
          if (parsed.tenantLogoUrl) {
            setCompanyLogo(parsed.tenantLogoUrl);
          }
          if (parsed.tenantNome) {
            setCompanyName(parsed.tenantNome);
          }
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, []);
  const [viewMode, setViewMode] = useState<'slide' | 'document' | 'carta'>('document');
  const [resumoViewMode, setResumoViewMode] = useState<'separada' | 'consolidada'>('separada');
  const [loadingIaObjeto, setLoadingIaObjeto] = useState(false);
  const [backupObjetoAntesIa, setBackupObjetoAntesIa] = useState<string | null>(null);
  const [erroIaObjeto, setErroIaObjeto] = useState<string | null>(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/templates').then(r => r.json()).then(data => {
      if (Array.isArray(data)) setTemplates(data);
    }).catch(console.error);
  }, [showTemplateModal]);

  const [empresasEmissoras, setEmpresasEmissoras] = useState<any[]>([]);
  const [selectedEmpresaId, setSelectedEmpresaId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [versions, setVersions] = useState<any[]>([]);
  const loadedSnapshotRef = useRef<{ json: string; resultado: any } | null>(null);
  const prevSindicatoIdRef = useRef<string | null>(null);

  const handleVersionChange = async (versionId: string) => {
    if (!id) return;
    setLoading(true);
    try {
      const fullData = await getPropostaCompleta(id, versionId);
      if (fullData) {
        const clientObj = (clientesList || []).find((c: any) => c.id === fullData.clientId);
        const savedSindicatoId = (fullData.premissas as any)?.meta?.sindicatoId || '';

        const switchedProposta = {
          ...proposta,
          id: fullData.id,
          encargos: fullData.encargos ? {
            ...fullData.encargos,
            outrosEncargos: Array.isArray(fullData.encargos.outrosEncargos) ? fullData.encargos.outrosEncargos : []
          } : proposta.encargos,
          premissas: {
            ...fullData.premissas,
            outrosBeneficios: Array.isArray((fullData.premissas as any)?.outrosBeneficios) ? (fullData.premissas as any).outrosBeneficios : [],
            tributos: Array.isArray(fullData.premissas.tributos) ? fullData.premissas.tributos : []
          },
          equipe: (fullData.equipe || []).map((e: any) => {
             const isProposalSpot = fullData.cliente?.tipoProposta === 'SPOT';
             const isItemSpot = isProposalSpot || e.tipoItem === 'SPOT';
             if (isItemSpot) {
               const resolved = resolveSpotItemPricing(e, {
                 ccts: ccts || [],
                 equipesTecnicas: equipesTecnicasDb || [],
                 sindicatoId: savedSindicatoId,
                 encargos: fullData.encargos || proposta.encargos,
                 reservaTecnicaPct: fullData.premissas?.reservaTecnicaPct || 0,
                 manutencaoPct: fullData.premissas?.manutencaoPct || 0,
                 maquinas: Number((fullData as any).insumos?.maquinas) || 0,
                 totalEquipeQtd: (fullData.equipe || []).reduce((acc: number, x: any) => acc + (Number(x.quantidade) || 0), 0) || 1
               });
               return {
                 ...e,
                 tipoItem: 'SPOT',
                 unidadeMedida: resolved.unidadeMedida,
                 quantidadeDemanda: resolved.quantidadeDemanda,
                 precoUnitarioDemanda: resolved.precoUnitarioDemanda,
                 showConfig: false,
                 cctBase: resolved.cctBase,
                 ativosConfig: resolved.ativosConfig
               };
             }
             return {
               ...e,
               showConfig: false,
               cctBase: e.savedCctBase || (ccts || []).find((c: any) => c.id === (e.cargo?.cctId || savedSindicatoId)) || {}
             };
          }),
          versao: fullData.versao,
          insumos: (() => {
            const rawInsumos = (fullData as any).insumos || {};
            return {
              ...rawInsumos,
              materiais: rawInsumos.materiais || 0,
              maquinas: rawInsumos.maquinas || 0,
              descartaveis: rawInsumos.descartaveis || 0,
              servicos: rawInsumos.servicos || 0,
              servicosDescricao: rawInsumos.servicosDescricao || '',
              outrosCustos: Array.isArray(rawInsumos.outrosCustos) ? rawInsumos.outrosCustos : (rawInsumos.servicos ? [{ id: '1', descricao: rawInsumos.servicosDescricao || 'Serviços Terceirizados', valor: rawInsumos.servicos }] : []),
              detalheMateriais: rawInsumos.detalheMateriais || [],
              detalheMaquinas: rawInsumos.detalheMaquinas || [],
              detalheDescartaveis: rawInsumos.detalheDescartaveis || []
            };
          })(),
          cliente: {
            ...proposta.cliente,
            cliente: clientObj?.nomeFantasia || fullData.cliente.clienteNome || '',
            sindicatoId: savedSindicatoId,
            contato: fullData.cliente.contato || '',
            celular: fullData.cliente.celular || '',
            email: fullData.cliente.email || '',
            objetoProposta: fullData.cliente.objetoProposta || '',
            hasEscopoTecnico: fullData.cliente.hasEscopoTecnico || false,
            escopoTecnico: fullData.cliente.escopoTecnico || '',
            cartaSimples: fullData.cliente.cartaSimples || null,
            cidade: fullData.cliente.cidade || '',
            dataElaboracao: fullData.cliente.dataElaboracao || '',
            numeroProposta: (fullData as any).numero || '',
            revisao: `R${String(fullData.versao).padStart(2, '0')}`,
            tipoServicos: fullData.cliente.tipoServicos || '',
            tipoProposta: fullData.cliente.tipoProposta || 'RECORRENTE',
            segmento: clientObj?.segmento || fullData.cliente.segmento || '',
            vendedorNome: (!fullData.cliente.vendedorNome || fullData.cliente.vendedorNome === 'Ádamo Quadros') ? (currentUser?.nome || 'Ádamo Quadros') : fullData.cliente.vendedorNome,
            vendedorCargo: (!fullData.cliente.vendedorCargo || fullData.cliente.vendedorCargo === 'Novos Negócios') ? (currentUser?.cargo || (currentUser?.role === 'ADMIN' ? 'Diretor Comercial' : currentUser?.role === 'MANAGER' ? 'Gerente Comercial' : 'Novos Negócios')) : fullData.cliente.vendedorCargo,
            vendedorTelefone: (!fullData.cliente.vendedorTelefone || fullData.cliente.vendedorTelefone === '(41) 9 9737-0880') ? (currentUser?.celular || '(41) 9 9737-0880') : fullData.cliente.vendedorTelefone,
            vendedorEmail: (!fullData.cliente.vendedorEmail || fullData.cliente.vendedorEmail === 'contato@silvaconsultoria.com.br') ? (currentUser?.email || 'contato@silvaconsultoria.com.br') : fullData.cliente.vendedorEmail,
            quadroEfetivoSubtitulo: fullData.cliente.quadroEfetivoSubtitulo || 'Quadro efetivo - Opções',
            quadroEfetivoClausula1: fullData.cliente.quadroEfetivoClausula1 || 'Em casos de trabalho em feriados ou necessidades de jornada fora do escopo o funcionário deverá ter duas folgas compensatórias em sequência;',
            quadroEfetivoClausula2: fullData.cliente.quadroEfetivoClausula2 || 'Para reduções no efetivo prazo de 30 (trinta) dias;',
            quadroEfetivoClausula3: fullData.cliente.quadroEfetivoClausula3 || 'Intervalo para jornadas acima de 6h diárias de no mínimo 60 minutos, entre 4h a 6h o intervalo será de 15 minutos (CLT).',
            condicoesColaboradores: fullData.cliente.condicoesColaboradores || [],
            condicoesCliente: fullData.cliente.condicoesCliente || [],
            razaoSocial: fullData.cliente.razaoSocial || '',
            cnpj: fullData.cliente.cnpj || '',
            dataInicio: fullData.cliente.dataInicio || '',
            dataVencimento: fullData.cliente.dataVencimento || '',
            contatoCargo: fullData.cliente.contatoCargo || '',
            condicaoColaboradores1: fullData.cliente.condicaoColaboradores1 || 'Vale alimentação de R$900,00;',
            condicaoColaboradores2: fullData.cliente.condicaoColaboradores2 || 'Cesta trimestral de assiduidade;',
            condicaoColaboradores3: fullData.cliente.condicaoColaboradores3 || '2 Vales transporte por dia.',
            condicaoCliente1: fullData.cliente.condicaoCliente1 || 'Faturamento dos serviços aos dias 15 ou 30 de cada mês com vencimento nos próximos 15 dias;',
            condicaoCliente2: fullData.cliente.condicaoCliente2 || 'Reajuste anual, automático e equivalente ao dissídio da categoria (SIEMACO) todo mês fevereiro de cada ano subsequente;',
            condicaoCliente3: fullData.cliente.condicaoCliente3 || 'Próximo reajuste Fevereiro/2027.'
          },
          dreTaxPercent: (fullData as any).dreTaxPercent,
          dreEncargos: (fullData as any).dreEncargos,
          itensInclusosExcluidos: (fullData as any).itensInclusosExcluidos || [
            { id: '1', descricao: 'Fornecimento de mão de obra', incluso: true },
            { id: '2', descricao: 'Fornecimento de insumos necessario para a prestação dos serviços', incluso: true },
            { id: '3', descricao: 'Maquinas e equipamentos', incluso: false },
            { id: '4', descricao: 'Produtos químicos', incluso: false },
            { id: '5', descricao: 'Descartaveis', incluso: false }
          ],
        };
        const serializedSwitched = JSON.stringify(switchedProposta);
        prevSindicatoIdRef.current = savedSindicatoId;
        if ((fullData as any).resultado) {
          loadedSnapshotRef.current = { json: serializedSwitched, resultado: (fullData as any).resultado };
          setResultado((fullData as any).resultado);
        } else {
          loadedSnapshotRef.current = null;
        }
        setProposta(switchedProposta);
        setInitialPropostaJson(serializedSwitched);
      }
    } catch (err) {
      console.error('Erro ao trocar versão:', err);
      showAlert('Erro ao carregar versão selecionada.', 'error', 'Erro');
    } finally {
      setLoading(false);
    }
  };
  const [ccts, setCcts] = useState<any[]>([]);
  const [equipesTecnicasDb, setEquipesTecnicasDb] = useState<any[]>([]);
  const [escalasDb, setEscalasDb] = useState<any[]>([]);
  const [produtosDb, setProdutosDb] = useState<any[]>([]);
  const [segmentos, setSegmentos] = useState<any[]>([]);
  const [showNewTipoModal, setShowNewTipoModal] = useState(false);
  const [newTipoName, setNewTipoName] = useState('');
  const [isSavingTipo, setIsSavingTipo] = useState(false);
  const [showNewSegmentoModal, setShowNewSegmentoModal] = useState(false);
  const [newSegmentoName, setNewSegmentoName] = useState('');
  const [isSavingSegmento, setIsSavingSegmento] = useState(false);
  const [clientesList, setClientesList] = useState<any[]>([]);
  const [tiposServico, setTiposServico] = useState<any[]>([]);
  const [showClientDropdown, setShowClientDropdown] = useState(false);

  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [newClientForm, setNewClientForm] = useState({ nomeFantasia: '', razaoSocial: '', cnpj: '', email: '', whatsapp: '', endereco: '', contato: '', contatoCargo: '', segmento: '' });
  const [savingClient, setSavingClient] = useState(false);
  const [searchingQuickCnpj, setSearchingQuickCnpj] = useState(false);
  const [uploadingQuickClientPdf, setUploadingQuickClientPdf] = useState(false);
  const [quickClientFeedback, setQuickClientFeedback] = useState<string | null>(null);
  const quickClientPdfRef = React.useRef<HTMLInputElement>(null);

  const [showNewProductModal, setShowNewProductModal] = useState(false);
  const [newProductForm, setNewProductForm] = useState({ descricao: '', precoUnitario: 0, unidade: 'UN', categoria: 'Geral' });
  const [savingProduct, setSavingProduct] = useState(false);
  const [activeProdutoTipo, setActiveProdutoTipo] = useState<'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis' | ''>(''); // To know which section opened the product modal

  // Estados de Cotação Web de Materiais / Produtos na Proposta
  const [webQuoteModalItem, setWebQuoteModalItem] = useState<{ tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis'; item: any } | null>(null);
  const [webQuoteLoading, setWebQuoteLoading] = useState(false);
  const [webQuoteResult, setWebQuoteResult] = useState<any | null>(null);
  const [webQuoteError, setWebQuoteError] = useState<string | null>(null);
  const [applyingWebQuote, setApplyingWebQuote] = useState(false);

  // Modal de Busca por Lupa de Insumos/Materiais/Máquinas/Descartáveis
  const [insumoPickerModal, setInsumoPickerModal] = useState<{
    tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis';
    categorias: string[];
    titulo: string;
    targetRowId?: string | null;
  } | null>(null);
  const [insumoPickerQuery, setInsumoPickerQuery] = useState('');
  const [insumoPickerAllCategories, setInsumoPickerAllCategories] = useState(false);
  const [insumoPickerQuoteProdId, setInsumoPickerQuoteProdId] = useState<string | null>(null);

  // Modal de Busca por Lupa de Função/Cargo (CLT) ou Serviço/Equipe (SPOT)
  const [cargoPickerModal, setCargoPickerModal] = useState<{
    postoId: string;
    mode: 'CLT' | 'SPOT';
  } | null>(null);
  const [cargoPickerQuery, setCargoPickerQuery] = useState('');
  const [cargoPickerShowAllCcts, setCargoPickerShowAllCcts] = useState(false);

  // Modal de Detalhamento de Custos do Cargo (CCT: Salário, Benefícios, Sindicato, EPIs) ou Equipe Spot
  const [cargoCostDetailsModal, setCargoCostDetailsModal] = useState<{
    mode: 'CLT' | 'SPOT';
    cargo?: any;
    cct?: any;
    posto?: any;
    equipeTecnica?: any;
  } | null>(null);

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [presentationMode, setPresentationMode] = useState(false);

  const [initialPropostaJson, setInitialPropostaJson] = useState<string | null>(null);
  const [showConfirmDiscardModal, setShowConfirmDiscardModal] = useState(false);
  const [goBackAfterSave, setGoBackAfterSave] = useState(false);
  const [pendingNavigationUrl, setPendingNavigationUrl] = useState<string | null>(null);

  const [proposta, setProposta] = useState<any>({
    id: null,
    cliente: { 
      cliente: '', 
      cidade: '', 
      dataElaboracao: '', 
      numeroProposta: '', 
      revisao: '', 
      tipoServicos: '', 
      contato: '', 
      contatoCargo: '', 
      celular: '', 
      email: '', 
      objetoProposta: '', 
      hasEscopoTecnico: false, 
      escopoTecnico: '', 
      sindicatoId: '',
      segmento: '',
      vendedorNome: '',
      vendedorCargo: '',
      vendedorTelefone: '',
      vendedorEmail: '',
      quadroEfetivoSubtitulo: 'Quadro efetivo - Opções',
      quadroEfetivoClausula1: 'Em casos de trabalho em feriados ou necessidades de jornada fora do escopo o funcionário deverá ter duas folgas compensatórias em sequência;',
      quadroEfetivoClausula2: 'Para reduções no efetivo prazo de 30 (trinta) dias;',
      quadroEfetivoClausula3: 'Intervalo para jornadas acima de 6h diárias de no mínimo 60 minutos, entre 4h a 6h o intervalo será de 15 minutos (CLT).',
      condicoesColaboradores: [
         'Vale alimentação de R$900,00;',
         'Cesta trimestral de assiduidade;',
         '2 Vales transporte por dia.'
      ],
      condicoesCliente: [
         'Faturamento dos serviços aos dias 15 ou 30 de cada mês com vencimento nos próximos 15 dias;',
         'Reajuste anual, automático e equivalente ao dissídio da categoria (SIEMACO) todo mês fevereiro de cada ano subsequente;',
         'Próximo reajuste Fevereiro/2027.'
      ],
      razaoSocial: '',
      cnpj: '',
      dataInicio: '',
      dataVencimento: '',
      contatoCargo: '',
      condicaoColaboradores1: 'Vale alimentação de R$900,00;',
      condicaoColaboradores2: 'Cesta trimestral de assiduidade;',
      condicaoColaboradores3: '2 Vales transporte por dia.',
      condicaoCliente1: 'Faturamento dos serviços aos dias 15 ou 30 de cada mês com vencimento nos próximos 15 dias;',
      condicaoCliente2: 'Reajuste anual, automático e equivalente ao dissídio da categoria (SIEMACO) todo mês fevereiro de cada ano subsequente;',
      condicaoCliente3: 'Próximo reajuste Fevereiro/2027.'
    },
    premissas: { 
      taxaAdm: 5, 
      margemLucro: 10,
      comissaoVendedor: 0,
      empresaEmissoraId: '',
      regimeTributario: 'LUCRO_REAL',
      modoTributario: 'ATUAL',
      anexoSimples: 'ANEXO_IV',
      incluirCbsNaBaseIss: false,
      tributos: getDefaultTributos('LUCRO_REAL', 'ATUAL', 'ANEXO_IV', 10, 0),
      reservaTecnicaPct: 0,
      manutencaoPct: 0,
      outrosBeneficios: []
    },
    encargos: getDefaultEncargosForRegime('LUCRO_REAL', 'ANEXO_IV'),
    equipe: [],
    versao: 1,
    insumos: {
      materiais: 0,
      maquinas: 0,
      descartaveis: 0,
      servicos: 0,
      servicosDescricao: '',
      outrosCustos: [],
      detalheMateriais: [],
      detalheMaquinas: [],
      detalheDescartaveis: []
    },
    itensInclusosExcluidos: [
      { id: '1', descricao: 'Fornecimento de mão de obra', incluso: true },
      { id: '2', descricao: 'Fornecimento de insumos necessario para a prestação dos serviços', incluso: true },
      { id: '3', descricao: 'Maquinas e equipamentos', incluso: false },
      { id: '4', descricao: 'Produtos químicos', incluso: false },
      { id: '5', descricao: 'Descartaveis', incluso: false }
    ]
  });

  const [resultado, setResultado] = useState<any>(null);
  const [activeAdicionaisPostoId, setActiveAdicionaisPostoId] = useState<string | null>(null);
  const [activeEpisPostoId, setActiveEpisPostoId] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(1);
  const [productSearch, setProductSearch] = useState<{ [key: string]: string }>({
    detalheMateriais: '',
    detalheMaquinas: '',
    detalheDescartaveis: ''
  });

  // =========================================================================
  // ESTADOS DA DRE PARAMETRIZADA E EDITÁVEL
  // =========================================================================
  const [dreTaxPercent, setDreTaxPercent] = useState<number | ''>(12.5);
  const [showChangelogModal, setShowChangelogModal] = useState(false);
  const [showSaveChoiceModal, setShowSaveChoiceModal] = useState(false);
  const [showFirstSaveModal, setShowFirstSaveModal] = useState(false);
  const [customAlert, setCustomAlert] = useState<{
     title: string;
     message: string;
     type: 'success' | 'error' | 'warning' | 'info';
     onClose?: () => void;
  } | null>(null);

  const showAlert = (
     message: string,
     type: 'success' | 'error' | 'warning' | 'info' = 'info',
     title: string = 'Aviso',
     onClose?: () => void
  ) => {
     setCustomAlert({ title, message, type, onClose });
  };
  const [changelogText, setChangelogText] = useState('');
  const [dreEncargos, setDreEncargos] = useState(() =>
     buildDreEncargosFromCLT(getDefaultEncargosForRegime('LUCRO_REAL', 'ANEXO_IV'))
  );

  // Estado para controlar a expansão e retração das contas do DRE
  const [dreExpandedRows, setDreExpandedRows] = useState<Record<string, boolean>>({
     '01': true,
     '01.1': false,
     '01.2': false,
     '02': true,
     '02.1': false,
     '03': true,
     '03.1': false,
     '03.2': false,
     '03.3': false,
     '03.4': false,
     '03.5': false,
     '03.6': false,
     '03.7': false,
     '03.8': false,
     '03.9': false
  });

  // Sincroniza parâmetros padrão do DRE com os dados da Proposta quando carregada
  useEffect(() => {
     if (proposta && proposta.id) {
        if (proposta.dreTaxPercent !== undefined && proposta.dreTaxPercent !== null) {
           setDreTaxPercent(proposta.dreTaxPercent);
        } else {
           // Tributos padrão (soma de todos os impostos)
           const totalTributos = (proposta.premissas?.tributos || []).reduce((acc: number, t: any) => acc + (t.percent || 0), 0);
           if (totalTributos > 0) {
              setDreTaxPercent(totalTributos);
           }
        }

        if (proposta.dreEncargos && typeof proposta.dreEncargos === 'object') {
           setDreEncargos(proposta.dreEncargos);
        } else {
           // Encargos padrão dos grupos
           const fgtsVal = proposta.encargos?.grupoA?.fgts ?? 8.00;
           const inssVal = proposta.encargos?.grupoA?.previdenciaSocial ?? 20.00;
           const decimoTerceiroVal = proposta.encargos?.grupoC?.decimoTerceiro ?? 9.39;
           const feriasVal = proposta.encargos?.grupoB?.ferias ?? 9.35;
           const fgtsRescisorioVal = proposta.encargos?.grupoD?.indenizacaoSemJustaCausa ?? 0.99;
        
        // Outros encargos sum
        let outrosSoma = 0;
        const pEnc = proposta.encargos;
        if (pEnc && typeof pEnc === 'object') {
           Object.entries(pEnc).forEach(([grupoNome, grupo]: [string, any]) => {
              if (grupo && typeof grupo === 'object') {
                 Object.entries(grupo).forEach(([key, val]: [string, any]) => {
                    if (
                       !(grupoNome === 'grupoA' && key === 'fgts') &&
                       !(grupoNome === 'grupoA' && key === 'previdenciaSocial') &&
                       !(grupoNome === 'grupoC' && key === 'decimoTerceiro') &&
                       !(grupoNome === 'grupoB' && key === 'ferias') &&
                       !(grupoNome === 'grupoD' && key === 'indenizacaoSemJustaCausa')
                    ) {
                       outrosSoma += Number(val) || 0;
                    }
                 });
              }
           });
        }

        setDreEncargos({
           fgts: fgtsVal,
           decimoTerceiro: decimoTerceiroVal,
           ferias: feriasVal,
           fgtsRescisorio: fgtsRescisorioVal,
           outros: Number(outrosSoma.toFixed(2)) || 2.71,
           inss: inssVal
        });
         }
      }
  }, [proposta.id, proposta.dreTaxPercent, proposta.dreEncargos]);

  useEffect(() => {
    async function load() {
      try {
        console.log('Iniciando carregamento do Editor FPV...');
        setLoading(true);
        const res = await getProposalPageInitData(id || undefined);
        if (!res.success) {
          showAlert(res.error || 'Erro ao carregar dados.', 'error', 'Erro');
          setLoading(false);
          return;
        }

        const {
          dataCcts,
          dataEscalas,
          dataProdutos,
          dataTipos,
          dataSegmentos,
          loggedUser,
          dataEmpresas,
          eqRes,
          clientesData,
          fullData
        } = res;
        
        setCcts(dataCcts || []);
        setEquipesTecnicasDb(eqRes?.success ? eqRes.list : []);
        setEscalasDb(dataEscalas || []);
        setProdutosDb(dataProdutos || []);
        setTiposServico(dataTipos || []);
        setSegmentos(dataSegmentos || []);
        setEmpresasEmissoras(dataEmpresas || []);
        if (dataEmpresas && dataEmpresas.length > 0) setSelectedEmpresaId(dataEmpresas[0].id);
        setClientesList(clientesData || []);
        console.log('CCTs, Escalas, Produtos, Tipos de Serviço, Segmentos e Clientes carregados em paralelo via Server Action única.');

        setCurrentUser(loggedUser || null);
        const superAdmins = ['admin@smartbidhub.com.br', 'admin@smartbid.com'];
        const userEmail = loggedUser?.email?.toLowerCase()?.trim() || '';
        if (loggedUser && superAdmins.includes(userEmail)) {
          router.push('/admin/empresas');
          return;
        }

        if (id) {
          console.log('Proposta ID recebido:', id);
          logPropostaAction(id, 'ACCESS', { tela: 'FPV' });
          getHistoricoProposta(id).then(res => { if (res?.success) setHistoricoData(res); }).catch(() => {});
          if (fullData) {
            console.log('Proposta encontrada. Mapeando dados...');
            const clientObj = (clientesData || []).find((c: any) => c.id === fullData.clientId);
            let savedSindicatoId = (fullData.premissas as any)?.meta?.sindicatoId || '';
            
            // Fallback para propostas antigas: Se não houver sindicatoId no meta, pega do primeiro cargo
            if (!savedSindicatoId && (fullData.equipe?.[0] as any)?.cargo?.cctId) {
               savedSindicatoId = (fullData.equipe[0] as any).cargo.cctId;
            }
            
            const loadedProposta = {
                ...proposta,
                id: fullData.id,
                cliente: { 
                  ...proposta.cliente, 
                  cliente: clientObj?.nomeFantasia || fullData.cliente.clienteNome || '', 
                  codigo: clientObj?.codigo || (fullData.cliente as any).codigo || '',
                  sindicatoId: savedSindicatoId,
                  contato: fullData.cliente.contato || '',
                  celular: fullData.cliente.celular || '',
                  email: fullData.cliente.email || '',
                  objetoProposta: fullData.cliente.objetoProposta || '',
                  hasEscopoTecnico: fullData.cliente.hasEscopoTecnico || false,
                  escopoTecnico: fullData.cliente.escopoTecnico || '',
                  cartaSimples: fullData.cliente.cartaSimples || null,
                  cidade: fullData.cliente.cidade || '',
                  dataElaboracao: fullData.cliente.dataElaboracao || '',
                  numeroProposta: (fullData as any).numero || '',
                  revisao: `R${String(fullData.versao).padStart(2, '0')}`,
                  tipoServicos: fullData.cliente.tipoServicos || '',
                  tipoProposta: fullData.cliente.tipoProposta || 'RECORRENTE',
                  empresaEmissoraId: (fullData.cliente as any).empresaEmissoraId || (fullData.premissas as any)?.empresaEmissoraId || '',
                  regimeTributario: (fullData.premissas as any)?.regimeTributario || (fullData.cliente as any).regimeTributario || 'LUCRO_REAL',
                  modoTributario: (fullData.premissas as any)?.modoTributario || (fullData.cliente as any).modoTributario || 'ATUAL',
                  segmento: clientObj?.segmento || fullData.cliente.segmento || '',
                  vendedorNome: (!fullData.cliente.vendedorNome || fullData.cliente.vendedorNome === 'Ádamo Quadros') ? (loggedUser?.nome || 'Ádamo Quadros') : fullData.cliente.vendedorNome,
                  vendedorCargo: (!fullData.cliente.vendedorCargo || fullData.cliente.vendedorCargo === 'Novos Negócios') ? (loggedUser?.cargo || (loggedUser?.role === 'ADMIN' ? 'Diretor Comercial' : loggedUser?.role === 'MANAGER' ? 'Gerente Comercial' : 'Novos Negócios')) : fullData.cliente.vendedorCargo,
                  vendedorTelefone: (!fullData.cliente.vendedorTelefone || fullData.cliente.vendedorTelefone === '(41) 9 9737-0880' || fullData.cliente.vendedorTelefone === '(41) 99737-0880') ? (loggedUser?.celular || '(41) 9 9737-0880') : fullData.cliente.vendedorTelefone,
                  vendedorEmail: (!fullData.cliente.vendedorEmail || fullData.cliente.vendedorEmail === 'contato@silvaconsultoria.com.br') ? (loggedUser?.email || 'contato@silvaconsultoria.com.br') : fullData.cliente.vendedorEmail,
                  quadroEfetivoSubtitulo: fullData.cliente.quadroEfetivoSubtitulo || 'Quadro efetivo - Opções',
                  quadroEfetivoClausula1: fullData.cliente.quadroEfetivoClausula1 || 'Em casos de trabalho em feriados ou necessidades de jornada fora do escopo o funcionário deverá ter duas folgas compensatórias em sequência;',
                  quadroEfetivoClausula2: fullData.cliente.quadroEfetivoClausula2 || 'Para reduções no efetivo prazo de 30 (trinta) dias;',
                  quadroEfetivoClausula3: fullData.cliente.quadroEfetivoClausula3 || 'Intervalo para jornadas acima de 6h diárias de no mínimo 60 minutos, entre 4h a 6h o intervalo será de 15 minutos (CLT).',
                  condicaoColaboradores1: fullData.cliente.condicaoColaboradores1 || 'Vale alimentação de R$900,00;',
                  condicaoColaboradores2: fullData.cliente.condicaoColaboradores2 || 'Cesta trimestral de assiduidade;',
                  condicaoColaboradores3: fullData.cliente.condicaoColaboradores3 || '2 Vales transporte por dia.',
                  condicaoCliente1: fullData.cliente.condicaoCliente1 || 'Faturamento dos serviços aos dias 15 ou 30 de cada mês com vencimento nos próximos 15 dias;',
                  condicaoCliente2: fullData.cliente.condicaoCliente2 || 'Reajuste anual, automático e equivalente ao disssídio da categoria (SIEMACO) todo mês fevereiro de cada ano subsequente;',
                  condicaoCliente3: fullData.cliente.condicaoCliente3 || 'Próximo reajuste Fevereiro/2027.',
                  razaoSocial: fullData.cliente.razaoSocial || '',
                  cnpj: fullData.cliente.cnpj || '',
                  dataInicio: fullData.cliente.dataInicio || '',
                  dataVencimento: fullData.cliente.dataVencimento || '',
                  contatoCargo: fullData.cliente.contatoCargo || '',
                  condicoesColaboradores: fullData.cliente.condicoesColaboradores || [],
                  condicoesCliente: fullData.cliente.condicoesCliente || [],
                  itensInclusosExcluidos: fullData.cliente.itensInclusosExcluidos || []
                },
                insumos: {
                  materiais: fullData.insumos?.materiais || 0,
                  maquinas: fullData.insumos?.maquinas || 0,
                  descartaveis: fullData.insumos?.descartaveis || 0,
                  servicos: fullData.insumos?.servicos || 0,
                  servicosDescricao: fullData.insumos?.servicosDescricao || '',
                  outrosCustos: Array.isArray(fullData.insumos?.outrosCustos) ? fullData.insumos.outrosCustos : (fullData.insumos?.servicos ? [{ id: '1', descricao: fullData.insumos?.servicosDescricao || 'Serviços Terceirizados', valor: fullData.insumos?.servicos }] : []),
                  detalheMateriais: fullData.insumos?.detalheMateriais || [],
                  detalheMaquinas: fullData.insumos?.detalheMaquinas || [],
                  detalheDescartaveis: fullData.insumos?.detalheDescartaveis || [],
                },
                encargos: fullData.encargos ? {
                  ...fullData.encargos,
                  outrosEncargos: Array.isArray(fullData.encargos.outrosEncargos) ? fullData.encargos.outrosEncargos : []
                } : proposta.encargos,
                premissas: {
                  ...fullData.premissas,
                  empresaEmissoraId: (fullData.premissas as any)?.empresaEmissoraId || (fullData.cliente as any)?.empresaEmissoraId || '',
                  regimeTributario: (fullData.premissas as any)?.regimeTributario || (fullData.cliente as any)?.regimeTributario || 'LUCRO_REAL',
                  modoTributario: (fullData.premissas as any)?.modoTributario || (fullData.cliente as any)?.modoTributario || 'ATUAL',
                  anexoSimples: (fullData.premissas as any)?.anexoSimples || 'ANEXO_IV',
                  incluirCbsNaBaseIss: Boolean((fullData.premissas as any)?.incluirCbsNaBaseIss),
                  outrosBeneficios: Array.isArray((fullData.premissas as any)?.outrosBeneficios) ? (fullData.premissas as any).outrosBeneficios : [],
                  tributos: Array.isArray(fullData.premissas.tributos) ? fullData.premissas.tributos : []
                },
                equipe: (fullData.equipe || []).map((e: any) => {
                    const isProposalSpot = (fullData.cliente?.tipoProposta === 'SPOT');
                    const isItemSpot = isProposalSpot || e.tipoItem === 'SPOT';
                    if (isItemSpot) {
                       const resolved = resolveSpotItemPricing(e, {
                          ccts: dataCcts || [],
                          equipesTecnicas: eqRes?.success ? eqRes.list : [],
                          sindicatoId: savedSindicatoId,
                          encargos: fullData.encargos || proposta.encargos,
                          reservaTecnicaPct: fullData.premissas?.reservaTecnicaPct || 0,
                          manutencaoPct: fullData.premissas?.manutencaoPct || 0,
                          maquinas: Number(fullData.insumos?.maquinas) || 0,
                          totalEquipeQtd: (fullData.equipe || []).reduce((acc: number, x: any) => acc + (Number(x.quantidade) || 0), 0) || 1
                       });
                       return {
                          ...e,
                          tipoItem: 'SPOT',
                          quantidadeDemanda: resolved.quantidadeDemanda,
                          precoUnitarioDemanda: resolved.precoUnitarioDemanda,
                          unidadeMedida: resolved.unidadeMedida,
                          showConfig: false,
                          cctBase: resolved.cctBase,
                          ativosConfig: resolved.ativosConfig
                       };
                    }
                    return {
                       ...e,
                       tipoItem: e.tipoItem || 'POSTO_FIXO',
                       quantidadeDemanda: e.quantidadeDemanda,
                       precoUnitarioDemanda: e.precoUnitarioDemanda,
                       unidadeMedida: e.unidadeMedida,
                       showConfig: false,
                       cctBase: e.savedCctBase || (dataCcts || []).find((c: any) => c.id === (e.cargo?.cctId || savedSindicatoId)) || {},
                       ativosConfig: e.ativosConfig || {}
                    };
                 }),
                versao: fullData.versao,
                dreEncargos: (fullData as any).dreEncargos,
                encargos: (fullData as any).encargos || proposta.encargos,
                itensInclusosExcluidos: (fullData.cliente as any).itensInclusosExcluidos || [
                   { id: '1', descricao: 'Fornecimento de mão de obra', incluso: true },
                   { id: '2', descricao: 'Fornecimento de insumos necessario para a prestação dos serviços', incluso: true },
                   { id: '3', descricao: 'Maquinas e equipamentos', incluso: false },
                   { id: '4', descricao: 'Produtos químicos', incluso: false },
                   { id: '5', descricao: 'Descartaveis', incluso: false }
                ],
                dreTaxPercent: (fullData as any).dreTaxPercent
             };
             const serializedLoaded = JSON.stringify(loadedProposta);
             prevSindicatoIdRef.current = savedSindicatoId;
             if ((fullData as any).resultado) {
               loadedSnapshotRef.current = { json: serializedLoaded, resultado: (fullData as any).resultado };
               setResultado((fullData as any).resultado);
             } else {
               loadedSnapshotRef.current = null;
             }
             setProposta(loadedProposta);
             if (loadedProposta.premissas?.empresaEmissoraId) {
               setSelectedEmpresaId(loadedProposta.premissas.empresaEmissoraId);
             }
             setInitialPropostaJson(serializedLoaded);
             setVersions(fullData.availableVersions || []);
             console.log('Estado da proposta atualizado.');
          } else {
             console.warn('Proposta não encontrada no banco.');
             showAlert('Você não tem permissão para visualizar esta proposta ou ela não existe.', 'error', 'Erro', () => router.push('/'));
          }
        } else if (loggedUser) {
           console.log('Nova proposta: inicializando com o perfil do vendedor logado...');
           const searchClientId = searchParams.get('clientId');
           const searchLeadId = searchParams.get('leadId');
           const searchClienteNome = searchParams.get('clienteNome') || '';
           const searchCnpj = searchParams.get('cnpj') || '';
           const searchContato = searchParams.get('contato') || '';
           const searchEmail = searchParams.get('email') || '';
           const searchCelular = searchParams.get('telefone') || '';
           const foundClient = searchClientId ? (clientesData || []).find((c: any) => c.id === searchClientId) : null;
           
           const defaultNewProposta = {
              ...proposta,
              cliente: {
                 ...proposta.cliente,
                 leadId: searchLeadId || undefined,
                 cliente: searchClienteNome || foundClient?.nomeFantasia || '',
                 razaoSocial: foundClient?.razaoSocial || searchClienteNome || '',
                 cnpj: searchCnpj || foundClient?.cnpj || '',
                 contato: searchContato || foundClient?.contato || '',
                 email: searchEmail || foundClient?.email || '',
                 celular: searchCelular || foundClient?.whatsapp || '',
                 segmento: foundClient?.segmento || '',
                 vendedorNome: loggedUser.nome,
                 vendedorCargo: loggedUser.cargo || (loggedUser.role === 'ADMIN' ? 'Diretor Comercial' : loggedUser.role === 'MANAGER' ? 'Gerente Comercial' : 'Novos Negócios'),
                 vendedorTelefone: loggedUser.celular || '(41) 9 9737-0880',
                 vendedorEmail: loggedUser.email
              }
           };
           setProposta(defaultNewProposta);
           setInitialPropostaJson(JSON.stringify(defaultNewProposta));
        }
      } catch (err) {
        console.error('CRITICAL ERROR no Editor FPV:', err);
        showAlert('Erro ao carregar editor. Verifique o console ou contate o suporte.', 'error', 'Erro');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const hasChanges = initialPropostaJson !== null && initialPropostaJson !== currentJson;
      if (hasChanges) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [initialPropostaJson, proposta]);

  useEffect(() => {
    const currentJson = JSON.stringify(proposta);
    const hasChanges = initialPropostaJson !== null && initialPropostaJson !== currentJson;

    if (!hasChanges) return;

    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');
      
      if (anchor) {
        const href = anchor.getAttribute('href');
        if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
          e.preventDefault();
          e.stopPropagation();
          setPendingNavigationUrl(href);
          setGoBackAfterSave(true);
          setShowConfirmDiscardModal(true);
        }
      }
    };

    document.addEventListener('click', handleAnchorClick, true);
    return () => {
      document.removeEventListener('click', handleAnchorClick, true);
    };
  }, [initialPropostaJson, proposta]);

  useEffect(() => {
    const currentJson = JSON.stringify(proposta);
    const hasChanges = initialPropostaJson !== null && initialPropostaJson !== currentJson;

    if (!hasChanges) return;

    // Push dummy state to capture popstate back transition
    window.history.pushState(null, '', window.location.href);

    const handlePopState = (e: PopStateEvent) => {
      window.history.pushState(null, '', window.location.href);
      setPendingNavigationUrl('BACK');
      setGoBackAfterSave(true);
      setShowConfirmDiscardModal(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [initialPropostaJson, proposta]);

  const totalTributos = (proposta.premissas.tributos || []).reduce((acc: any, t: any) => acc + (t.percent || 0), 0);

  useEffect(() => {
    if (proposta.equipe.length > 0) {
      // Preserva 100% o snapshot gravado da versão enquanto o usuário apenas abriu a FPV sem editar nenhum campo
      if (loadedSnapshotRef.current && JSON.stringify(proposta) === loadedSnapshotRef.current.json) {
        setResultado(loadedSnapshotRef.current.resultado);
        return;
      }

      const selectedCct = ccts.find(c => c.id === proposta.cliente.sindicatoId);
      const isProposalSpot = proposta.cliente?.tipoProposta === 'SPOT';

      // Sanitize and heal ativosConfig for SPOT services dynamically on calculation
      const totalEquipeQtd = proposta.equipe.reduce((acc: number, x: any) => acc + (Number(x.quantidade) || 0), 0) || 1;
      const sanitizedItems = proposta.equipe.map((item: any) => {
        const isItemSpot = isProposalSpot || item.tipoItem === 'SPOT';
        if (isItemSpot) {
          const resolved = resolveSpotItemPricing(item, {
            ccts,
            equipesTecnicas: equipesTecnicasDb,
            sindicatoId: proposta.cliente?.sindicatoId || '',
            encargos: proposta.encargos,
            reservaTecnicaPct: proposta.premissas?.reservaTecnicaPct || 0,
            manutencaoPct: proposta.premissas?.manutencaoPct || 0,
            maquinas: Number(proposta.insumos?.maquinas) || 0,
            totalEquipeQtd
          });
          return {
            ...item,
            tipoItem: 'SPOT',
            precoUnitarioDemanda: resolved.precoUnitarioDemanda,
            quantidadeDemanda: resolved.quantidadeDemanda,
            unidadeMedida: resolved.unidadeMedida,
            cctBase: resolved.cctBase,
            ativosConfig: resolved.ativosConfig
          };
        }
        return item;
      });

      const calcInput = {
        tipoProposta: proposta.cliente?.tipoProposta,
        regimeTributario: proposta.premissas?.regimeTributario || 'LUCRO_REAL',
        modoTributario: proposta.premissas?.modoTributario || 'ATUAL',
        incluirCbsNaBaseIss: Boolean(proposta.premissas?.incluirCbsNaBaseIss),
        items: sanitizedItems,
        impostos: {
          list: Array.isArray(proposta.premissas?.tributos) ? proposta.premissas.tributos : [],
          total: totalTributos,
        },
        margens: { adm: proposta.premissas.taxaAdm, lucro: proposta.premissas.margemLucro, comissaoVendedor: proposta.premissas.comissaoVendedor },
        reservaTecnicaPct: proposta.premissas.reservaTecnicaPct || 0,
        manutencaoPct: proposta.premissas.manutencaoPct || 0,
        encargos: proposta.encargos,
        outrosEncargosTotal: Array.isArray(proposta.encargos?.outrosEncargos)
          ? proposta.encargos.outrosEncargos.reduce((acc: number, it: any) => acc + (Number(it.valor) || 0), 0)
          : 0,
        outrosBeneficiosTotal: Array.isArray(proposta.premissas?.outrosBeneficios)
          ? proposta.premissas.outrosBeneficios.reduce((acc: number, it: any) => acc + (Number(it.valor) || 0), 0)
          : 0,
        cctGlobal: selectedCct,
        insumosGlobais: {
          materiais: proposta.insumos.materiais,
          maquinas: proposta.insumos.maquinas,
          descartaveis: proposta.insumos.descartaveis,
          servicos: Array.isArray(proposta.insumos?.outrosCustos) && proposta.insumos.outrosCustos.length > 0
            ? proposta.insumos.outrosCustos.reduce((acc: number, it: any) => acc + (Number(it.valor) || 0), 0)
            : Number(proposta.insumos.servicos || 0)
        }
      };
      setResultado(calculateEnterprisePrice(calcInput));
    }
  }, [proposta, totalTributos, ccts, equipesTecnicasDb]);

  // Sincroniza a CCTBase da equipe apenas quando o usuário efetivamente troca o sindicato principal após o carregamento
  useEffect(() => {
    const currentSind = proposta.cliente.sindicatoId || '';
    if (!currentSind || ccts.length === 0) return;
    if (prevSindicatoIdRef.current === null) {
      prevSindicatoIdRef.current = currentSind;
      return;
    }
    if (prevSindicatoIdRef.current === currentSind) return;
    prevSindicatoIdRef.current = currentSind;

    const selectedCct = ccts.find(c => c.id === currentSind);
    if (selectedCct) {
      loadedSnapshotRef.current = null;
      const newEquipe = proposta.equipe.map((p: any) => ({
        ...p,
        cctBase: selectedCct
      }));
      setProposta((prev: any) => ({ ...prev, equipe: newEquipe }));
    }
  }, [proposta.cliente.sindicatoId, ccts]);

  // Atalhos de teclado para o Modo Apresentação
  useEffect(() => {
    if (!presentationMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setCurrentSlide(prev => (prev === 13 ? 1 : prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentSlide(prev => (prev === 1 ? 13 : prev - 1));
      } else if (e.key === 'Escape') {
        setPresentationMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [presentationMode]);

  // Atualiza o title do documento constantemente para que impressoes via Ctrl+P ou menu do navegador
  // sugiram o nome correto de arquivo do PDF
  useEffect(() => {
    const numRaw = proposta.cliente?.numeroProposta;
    const num = numRaw ? `FPV-${String(numRaw).padStart(3, '0')}` : "FPV-XXX";
    const rev = proposta.cliente?.revisao || "R01";
    const clientName = proposta.cliente?.cliente || proposta.cliente?.razaoSocial || "Cliente";
    document.title = `PROPOSTA COMERCIAL - ${num}-${rev} - ${clientName}`.toUpperCase();
  }, [proposta.cliente?.numeroProposta, proposta.cliente?.revisao, proposta.cliente?.cliente, proposta.cliente?.razaoSocial]);

  const handleCalcularProposta = async () => {
    try {
      setLoading(true);
      const [dataProdutos, dataCcts] = await Promise.all([
        getProdutos(),
        getCCTs()
      ]);
      setProdutosDb(dataProdutos || []);
      setCcts(dataCcts || []);

      const updateList = (list: any[], db: any[]) => {
        if (!Array.isArray(list)) return [];
        return list.map(item => {
          const prodDb = db.find(p => p.id === item.id || p.codigo === item.codigo);
          if (prodDb) {
            const novoPreco = Number(prodDb.precoUnitario || prodDb.valor || 0);
            const qtd = Number(item.quantidade || item.qtde || 0);
            const vida = Number(item.vidaUtil || 1);
            return {
              ...item,
              precoUnitario: novoPreco,
              custoMensal: vida > 0 ? (novoPreco * qtd) / vida : (novoPreco * qtd)
            };
          }
          return item;
        });
      };

      const newEquipe = proposta.equipe.map((posto: any) => {
        let newCctBase = posto.cctBase;
        let newCargo = posto.cargo;
        if (posto.cctBase?.id) {
          const dbCct = dataCcts?.find((c: any) => c.id === posto.cctBase.id);
          if (dbCct) {
            newCctBase = dbCct;
            if (posto.cargo?.nome) {
              const dbCargo = dbCct.cargos?.find((c: any) => c.nome === posto.cargo.nome);
              if (dbCargo) newCargo = dbCargo;
            }
          }
        }
        return {
          ...posto,
          cctBase: newCctBase,
          cargo: newCargo,
          configFinanceira: {
            ...posto.configFinanceira,
            epi: updateList(posto.configFinanceira?.epi, dataProdutos || []),
            uniformes: updateList(posto.configFinanceira?.uniformes, dataProdutos || []),
            equipamentos: updateList(posto.configFinanceira?.equipamentos, dataProdutos || []),
            insumos: updateList(posto.configFinanceira?.insumos, dataProdutos || []),
          }
        };
      });

      const newInsumos = {
        ...proposta.insumos,
        detalheMateriais: updateList(proposta.insumos?.detalheMateriais, dataProdutos || []),
        detalheDescartaveis: updateList(proposta.insumos?.detalheDescartaveis, dataProdutos || []),
        detalheMaquinas: updateList(proposta.insumos?.detalheMaquinas, dataProdutos || []),
      };
      
      const calcTotal = (arr: any[]) => arr.reduce((acc, curr) => acc + (curr.custoMensal || 0), 0);
      newInsumos.materiais = calcTotal(newInsumos.detalheMateriais);
      newInsumos.descartaveis = calcTotal(newInsumos.detalheDescartaveis);
      newInsumos.maquinas = calcTotal(newInsumos.detalheMaquinas);

      loadedSnapshotRef.current = null;
      setProposta((prev: any) => ({
        ...prev,
        equipe: newEquipe,
        insumos: newInsumos
      }));

      showAlert("Custos recalculados com sucesso com os valores atualizados do banco de dados!", 'success', 'Sucesso');
    } catch (error) {
      console.error(error);
      showAlert("Erro ao recalcular proposta.", 'error', 'Erro');
    } finally {
      setLoading(false);
    }
  };

  const addTributo = () => {
    loadedSnapshotRef.current = null;
    setProposta({ ...proposta, premissas: { ...proposta.premissas, tributos: [...proposta.premissas.tributos, { id: Math.random().toString(), nome: '', percent: 0 }] } });
  };

  const handleChangeRegimeOrModo = (
    newRegime: RegimeTributario,
    newModo: ModoTributario,
    customTributos?: any[],
    empresaId?: string,
    newAnexo?: AnexoSimples
  ) => {
    loadedSnapshotRef.current = null;
    const anexoEfetivo: AnexoSimples = newAnexo || proposta.premissas?.anexoSimples || 'ANEXO_IV';
    const mLucro = Number(proposta.premissas?.margemLucro) || 0;
    const cVend = Number(proposta.premissas?.comissaoVendedor) || 0;

    const rawTributos = Array.isArray(customTributos) && customTributos.length > 0
      ? customTributos.map((t: any, idx: number) => ({
          id: String(t.id || idx + 1),
          nome: String(t.nome || ''),
          percent: Number(t.percent || 0),
          tipoCalculo: t.tipoCalculo,
          autoLucroRole: t.autoLucroRole,
        }))
      : getDefaultTributos(newRegime, newModo, anexoEfetivo, mLucro, cVend);

    const nextTributos = applyAutoLucroRealToTributos(rawTributos, newRegime, mLucro, cVend);
    const nextEncargos = getDefaultEncargosForRegime(newRegime, anexoEfetivo, proposta.encargos);
    const nextDreEncargos = buildDreEncargosFromCLT(nextEncargos);

    const cargaEfetivaDre = computeEffectiveDreTaxPct({
      tributos: nextTributos,
      regime: newRegime,
      margemLucroPct: mLucro,
      comissaoPct: cVend,
    });

    setDreTaxPercent(cargaEfetivaDre);
    setDreEncargos(nextDreEncargos);
    setProposta((prev: any) => ({
      ...prev,
      cliente: {
        ...prev.cliente,
        empresaEmissoraId: empresaId !== undefined ? empresaId : prev.cliente.empresaEmissoraId,
        regimeTributario: newRegime,
        modoTributario: newModo,
      },
      premissas: {
        ...prev.premissas,
        empresaEmissoraId: empresaId !== undefined ? empresaId : prev.premissas.empresaEmissoraId,
        regimeTributario: newRegime,
        modoTributario: newModo,
        anexoSimples: anexoEfetivo,
        tributos: nextTributos,
      },
      encargos: nextEncargos,
      dreEncargos: nextDreEncargos,
    }));
  };

  const handleSelectEmpresaEmissora = (empId: string) => {
    setSelectedEmpresaId(empId);
    if (!empId) {
      setProposta((prev: any) => ({
        ...prev,
        cliente: { ...prev.cliente, empresaEmissoraId: '' },
        premissas: { ...prev.premissas, empresaEmissoraId: '' },
      }));
      return;
    }
    const emp = empresasEmissoras.find((e: any) => e.id === empId);
    if (!emp) return;
    const reg = (emp.regimeTributario || 'LUCRO_REAL') as RegimeTributario;
    const mod = (emp.modoTributario || 'ATUAL') as ModoTributario;
    const tribs = Array.isArray(emp.tributosPadrao) && emp.tributosPadrao.length > 0
      ? emp.tributosPadrao
      : getDefaultTributos(reg, mod);
    handleChangeRegimeOrModo(reg, mod, tribs, empId);
  };

  const addPosto = () => {
    const defaultCCT = ccts[0] || { id: 'mock', funcao: 'Selecione a CCT', pisoSalarial: 0 };
    setProposta({ 
      ...proposta, 
      equipe: [...proposta.equipe, { id: Math.random().toString(), nomeCargo: defaultCCT.funcao, quantidade: 1, escala: '5x2', configFinanceira: defaultCCT, ativosConfig: {} }] 
    });
  };

  const updatePosto = (id: string, field: string, val: any) => {
    const newEquipe = proposta.equipe.map((p: any) => p.id === id ? { ...p, [field]: val } : p);
    setProposta({ ...proposta, equipe: newEquipe });
  };

  const calculateAutoNoturno = (hInicio: string, hFim: string, diasMesRaw: number | string) => {
    const diasMes = Number(diasMesRaw) || 0;
    if (!hInicio || !hFim || diasMes <= 0) return 0;
    
    try {
      const getMinutes = (time: string) => {
        const [h, m] = time.split(':').map(Number);
        return h * 60 + m;
      };

      const inicio = getMinutes(hInicio);
      const fim = getMinutes(hFim);
      
      let noturnasMinutos = 0;
      const NOTURNO_INICIO = 22 * 60; // 22:00
      const NOTURNO_FIM = 5 * 60;    // 05:00

      if (fim < inicio) {
        // Cruza a meia-noite
        noturnasMinutos += Math.max(0, (24 * 60) - Math.max(inicio, NOTURNO_INICIO));
        noturnasMinutos += Math.max(0, Math.min(fim, NOTURNO_FIM));
        
        // Súmula 60 TST: Prorrogação se trabalhou todo o período noturno
        if (inicio <= NOTURNO_INICIO && fim >= NOTURNO_FIM) {
          noturnasMinutos += Math.max(0, fim - NOTURNO_FIM);
        }
      } else {
        // Mesmo dia
        noturnasMinutos += Math.max(0, Math.min(fim, NOTURNO_FIM) - Math.min(inicio, NOTURNO_FIM));
        noturnasMinutos += Math.max(0, Math.min(fim, 24 * 60) - Math.max(inicio, NOTURNO_INICIO));
      }

      const horasNoturnasPorDia = (noturnasMinutos / 60) * 1.142857;
      return Number((horasNoturnasPorDia * diasMes).toFixed(2));
    } catch (e) {
      return 0;
    }
  };

  
  
  const handleSaveTipoServico = async () => {
    if (!newTipoName.trim()) return;
    setIsSavingTipo(true);
    try {
      const res = await createTipoServico(newTipoName);
      if (res.success && res.data) {
        setTiposServico([...tiposServico, res.data]);
        setProposta({...proposta, cliente: {...proposta.cliente, tipoServicos: res.data.nome}});
        setShowNewTipoModal(false);
        setNewTipoName('');
      } else {
        showAlert("Erro ao criar tipo de serviço: " + res.error, 'error', 'Erro');
      }
    } catch (e) {
      showAlert("Erro ao criar tipo de serviço", 'error', 'Erro');
    } finally {
      setIsSavingTipo(false);
    }
  };

  const handleSaveSegmento = async () => {
    if (!newSegmentoName.trim()) return;
    setIsSavingSegmento(true);
    try {
      const res = await createSegmento(newSegmentoName);
      if (res.success && res.data) {
        setSegmentos([...segmentos, res.data]);
        setProposta({...proposta, cliente: {...proposta.cliente, segmento: res.data.nome}});
        setShowNewSegmentoModal(false);
        setNewSegmentoName('');
      } else {
        showAlert("Erro ao criar segmento: " + res.error, 'error', 'Erro');
      }
    } catch (e) {
      showAlert("Erro ao criar segmento", 'error', 'Erro');
    } finally {
      setIsSavingSegmento(false);
    }
  };

  const handleQuickClientCnpjSearch = async (cnpjVal?: string) => {
    const raw = cnpjVal !== undefined ? cnpjVal : newClientForm.cnpj;
    const cleanCnpj = String(raw || '').replace(/\D/g, '');
    if (cleanCnpj.length !== 14) {
      if (cnpjVal === undefined) {
        showAlert('Digite um CNPJ válido com 14 números para buscar os dados.', 'warning', 'Atenção');
      }
      return;
    }

    try {
      setSearchingQuickCnpj(true);
      setQuickClientFeedback(null);
      const res = await fetch('/api/clientes/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cnpj: cleanCnpj }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (cnpjVal === undefined) {
          showAlert(json.error || 'Não foi possível localizar este CNPJ.', 'warning', 'Atenção');
        }
        return;
      }
      const d = json.data || {};
      setNewClientForm((prev) => ({
        ...prev,
        cnpj: d.cnpj || prev.cnpj,
        razaoSocial: d.razaoSocial || prev.razaoSocial,
        nomeFantasia: d.nomeFantasia || d.razaoSocial || prev.nomeFantasia,
        endereco: d.endereco || prev.endereco,
        email: d.email || prev.email,
        whatsapp: d.whatsapp || prev.whatsapp,
        contato: d.contato || prev.contato,
        contatoCargo: d.contatoCargo || prev.contatoCargo,
      }));
      setQuickClientFeedback('Dados puxados automaticamente pelo CNPJ (Receita Federal)!');
      setTimeout(() => setQuickClientFeedback(null), 5000);
    } catch (err) {
      console.error('Erro ao buscar CNPJ no modal rápido:', err);
    } finally {
      setSearchingQuickCnpj(false);
    }
  };

  const handleQuickClientCnpjChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const digits = raw.replace(/\D/g, '').slice(0, 14);
    let formatted = raw;
    if (digits.length === 14) {
      formatted = `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
    }
    setNewClientForm((prev) => ({ ...prev, cnpj: formatted }));
    if (digits.length === 14) {
      handleQuickClientCnpjSearch(digits);
    }
  };

  const handleQuickClientPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      showAlert('Selecione um arquivo PDF (Cartão CNPJ ou Ficha Cadastral).', 'warning', 'Formato Inválido');
      return;
    }

    try {
      setUploadingQuickClientPdf(true);
      setQuickClientFeedback(null);
      const fData = new FormData();
      fData.append('pdf', file);

      const res = await fetch('/api/clientes/extract', {
        method: 'POST',
        body: fData,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showAlert(json.error || 'Não foi possível extrair os dados do PDF.', 'error', 'Erro');
        return;
      }
      const d = json.data || {};
      setNewClientForm((prev) => ({
        ...prev,
        cnpj: d.cnpj || prev.cnpj,
        razaoSocial: d.razaoSocial || prev.razaoSocial,
        nomeFantasia: d.nomeFantasia || d.razaoSocial || prev.nomeFantasia,
        endereco: d.endereco || prev.endereco,
        email: d.email || prev.email,
        whatsapp: d.whatsapp || prev.whatsapp,
        contato: d.contato || prev.contato,
        contatoCargo: d.contatoCargo || prev.contatoCargo,
      }));
      setQuickClientFeedback(
        json.source === 'PDF_AND_RECEITA'
          ? 'PDF lido com sucesso e enriquecido com dados da Receita Federal!'
          : 'Dados extraídos do PDF com sucesso!'
      );
      setTimeout(() => setQuickClientFeedback(null), 5000);
    } catch (err: any) {
      showAlert('Erro ao processar PDF: ' + (err?.message || 'Tente novamente.'), 'error', 'Erro');
    } finally {
      setUploadingQuickClientPdf(false);
      if (quickClientPdfRef.current) quickClientPdfRef.current.value = '';
    }
  };

  const handleSaveNewClient = async () => {
    if (!newClientForm.nomeFantasia.trim()) return showAlert('Nome Fantasia é obrigatório', 'warning', 'Atenção');
    setSavingClient(true);
    try {
      const res = await createCliente(newClientForm);
      if (res.success || !res.error) {
        // success
        const updatedClientes = await getClientes();
        setClientesList(updatedClientes || []);
        setProposta({
          ...proposta,
          cliente: {
             ...proposta.cliente,
             cliente: newClientForm.nomeFantasia,
             razaoSocial: newClientForm.razaoSocial || newClientForm.nomeFantasia,
             codigo: (res as any).data?.codigo || '',
             cnpj: newClientForm.cnpj,
             email: newClientForm.email,
             celular: newClientForm.whatsapp,
             contato: newClientForm.contato,
             contatoCargo: newClientForm.contatoCargo,
             segmento: newClientForm.segmento
          }
        });
        setShowNewClientModal(false);
        setQuickClientFeedback(null);
        setNewClientForm({ nomeFantasia: '', razaoSocial: '', cnpj: '', email: '', whatsapp: '', endereco: '', contato: '', contatoCargo: '', segmento: '' });
      } else {
        showAlert(res.error, 'error', 'Erro');
      }
    } catch (err: any) {
      showAlert(err.message, 'error', 'Erro');
    } finally {
      setSavingClient(false);
    }
  };

  const fetchWebQuoteForProduct = async (descricao: string, unidade?: string) => {
    if (!descricao || descricao.trim().length < 2) {
      setWebQuoteError('Informe a descrição do produto para pesquisar preços na web.');
      return;
    }
    try {
      setWebQuoteLoading(true);
      setWebQuoteError(null);
      setWebQuoteResult(null);
      const res = await fetch('/api/produtos/price-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ descricao: descricao.trim(), unidade: unidade || 'UN' }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setWebQuoteError(json.error || 'Não foi possível localizar preços na web para este item.');
        return;
      }
      setWebQuoteResult(json);
    } catch (err: any) {
      setWebQuoteError(err?.message || 'Erro ao pesquisar preços na web.');
    } finally {
      setWebQuoteLoading(false);
    }
  };

  const openInsumoWebQuote = (tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis', item: any) => {
    setWebQuoteModalItem({ tipo, item });
    setWebQuoteResult(null);
    setWebQuoteError(null);
    fetchWebQuoteForProduct(item.descricao, item.unidade);
  };

  const applyInsumoWebPrice = async (novoPreco: number, alsoUpdateCatalog: boolean = true) => {
    if (!webQuoteModalItem) return;
    const { tipo, item } = webQuoteModalItem;
    try {
      setApplyingWebQuote(true);
      // 1. Atualiza imediatamente na proposta atual e recalcula o custo mensal do item e do bloco
      updateInsumoItem(tipo, item.id, 'precoUnitario', Number(novoPreco));

      // 2. Se o item existe no catálogo de Produtos, atualiza o preço base no catálogo para futuras propostas
      // (propostas antigas já salvas permanecem inalteradas com seu snapshot, a menos que o usuário clique em "Atualizar Cálculo")
      if (alsoUpdateCatalog) {
        const prodDb = produtosDb.find(p => p.id === item.id || p.codigo === item.codigo);
        if (prodDb) {
          await updateProduto(prodDb.id, {
            descricao: prodDb.descricao,
            unidade: prodDb.unidade || 'UN',
            categoria: prodDb.categoria || 'Geral',
            precoUnitario: Number(novoPreco),
          });
          setProdutosDb(prev => prev.map(p => p.id === prodDb.id ? { ...p, precoUnitario: Number(novoPreco) } : p));
        }
      }

      setWebQuoteModalItem(null);
      setWebQuoteResult(null);
    } catch (err) {
      console.error('Erro ao aplicar preço cotado:', err);
    } finally {
      setApplyingWebQuote(false);
    }
  };

  const handleSaveNewProduct = async () => {
    if (!newProductForm.descricao.trim()) return showAlert('Descrição é obrigatória', 'warning', 'Atenção');
    setSavingProduct(true);
    try {
      const res = await createProduto(newProductForm);
      if (res.success && res.produto) {
        const updatedProdutos = await getProdutos();
        setProdutosDb(updatedProdutos || []);
        if (activeProdutoTipo) {
           addInsumoItem(activeProdutoTipo, res.produto);
        }
        setShowNewProductModal(false);
        setWebQuoteResult(null);
        setWebQuoteError(null);
        setNewProductForm({ descricao: '', precoUnitario: 0, unidade: 'UN', categoria: 'Geral' });
      } else {
        showAlert(res.error, 'error', 'Erro');
      }
    } catch (err: any) {
      showAlert(err.message, 'error', 'Erro');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleVoltar = () => {
    const currentJson = JSON.stringify(proposta);
    if (initialPropostaJson && initialPropostaJson !== currentJson) {
      setPendingNavigationUrl('BACK');
      setGoBackAfterSave(true);
      setShowConfirmDiscardModal(true);
    } else {
      const prevPath = typeof window !== 'undefined' ? sessionStorage.getItem('prevPath') : null;
      if (prevPath && typeof prevPath === 'string' && prevPath.startsWith('/')) {
        router.push(prevPath);
      } else if (typeof window !== 'undefined' && window.history.length > 1) {
        router.back();
      } else {
        router.push('/pipeline');
      }
    }
  };

  const handleSave = async () => {
    if (!proposta.cliente.cliente) return showAlert('Por favor, selecione ou informe o cliente.', 'warning', 'Atenção');
    if (!proposta.cliente.segmento || proposta.cliente.segmento === 'Sem Segmento') {
      return showAlert('Por favor, selecione o Segmento do Cliente.', 'warning', 'Atenção');
    }
    if (proposta.equipe.length === 0) return showAlert('Adicione ao menos um posto no quadro de equipe.', 'warning', 'Atenção');

    // Se for nova proposta, abre o modal de escolha de primeiro salvamento
    if (!proposta.id) {
      setShowFirstSaveModal(true);
      return;
    }

    // Se for edição, sempre fecha e volta após salvar
    setGoBackAfterSave(true);
    setShowSaveChoiceModal(true);
  };

  // novaVersao=false → salva sobrepondo a versão atual (mesma versão)
  // novaVersao=true  → cria nova revisão com changelog
  const executeSave = async (changelog: string, novaVersao: boolean = false) => {
    try {
      setSaving(true);
      const res = await saveProposta({ 
        ...proposta, 
        resultado, 
        dreTaxPercent, 
        dreEncargos, 
        changelog,
        novaVersao 
      });
      if (res.success) {
        carregarHistorico();
        const msg = novaVersao
          ? `Nova Revisão R${String(res.versao).padStart(2, '0')} salva com sucesso!`
          : `Proposta salva na mesma versão R${String(res.versao).padStart(2, '0')}.`;
        
        const onSaveConfirm = () => {
          if (goBackAfterSave) {
            if (pendingNavigationUrl && pendingNavigationUrl !== 'BACK' && typeof pendingNavigationUrl === 'string' && pendingNavigationUrl.startsWith('/')) {
               router.push(pendingNavigationUrl);
            } else {
               const prevPath = typeof window !== 'undefined' ? sessionStorage.getItem('prevPath') : null;
               if (prevPath && typeof prevPath === 'string' && prevPath.startsWith('/')) {
                 router.push(prevPath);
               } else if (typeof window !== 'undefined' && window.history.length > 1) {
                 router.back();
               } else {
                 router.push('/pipeline');
               }
            }
          } else if (!proposta.id) {
             router.push(`/propostas/nova?id=${res.propostaId}`);
          }
        };

        showAlert(msg, 'success', 'Sucesso!', onSaveConfirm);

        const novoNumero = res.numeroProposta || proposta.cliente.numeroProposta;
        const novaRevisao = `R${String(res.versao).padStart(2, '0')}`;
        const savedProposta = { 
          ...proposta, 
          id: res.propostaId, 
          versao: res.versao,
          cliente: {
            ...proposta.cliente,
            numeroProposta: novoNumero,
            revisao: novaRevisao
          },
          dreTaxPercent,
          dreEncargos
        };
        const serializedSaved = JSON.stringify(savedProposta);
        loadedSnapshotRef.current = resultado ? { json: serializedSaved, resultado } : null;
        setProposta(savedProposta);
        setInitialPropostaJson(serializedSaved);
        
        getPropostaCompleta(res.propostaId).then(updatedData => {
           if (updatedData) setVersions(updatedData.availableVersions || []);
        });

        setShowChangelogModal(false);
        setShowSaveChoiceModal(false);
        setChangelogText('');
      } else {
        showAlert('Erro ao salvar: ' + res.error, 'error', 'Erro');
      }
    } catch (e: any) {
      showAlert('Erro inesperado: ' + e.message, 'error', 'Erro');
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const sumGroup = (g: any) => Object.values(g).reduce((a: any, b: any) => a + Number(b), 0) as number;
  const totalGeralEncargos = proposta.encargos.grupoA ? (sumGroup(proposta.encargos.grupoA) + sumGroup(proposta.encargos.grupoB) + sumGroup(proposta.encargos.grupoC) + sumGroup(proposta.encargos.grupoD) + sumGroup(proposta.encargos.grupoE) + sumGroup(proposta.encargos.grupoF)) : 0;
  const isSpot = proposta.cliente?.tipoProposta === 'SPOT' || proposta.equipe.some((e: any) => e.tipoItem === 'SPOT');
 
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

  const addEmptyInsumoRow = (tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis') => {
    const current = proposta.insumos[tipo] || [];
    const newRowId = `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newItem = {
      id: newRowId,
      codigo: '-',
      descricao: '',
      unidade: 'UN',
      precoUnitario: 0,
      quantidade: 1,
      vidaUtil: 1,
      custoMensal: 0
    };
    const newList = [...current, newItem];
    const total = newList.reduce((acc: number, x: any) => acc + (Number(x.custoMensal) || 0), 0);
    const tipoTotal = tipo.replace('detalhe', '').toLowerCase();
    setProposta({
      ...proposta,
      insumos: {
        ...proposta.insumos,
        [tipo]: newList,
        [tipoTotal]: total
      }
    });
  };

  const openInsumoPicker = (
    tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis',
    categorias: string[],
    titulo: string,
    targetRowId?: string | null
  ) => {
    setInsumoPickerModal({ tipo, categorias, titulo, targetRowId: targetRowId || null });
    setInsumoPickerQuery('');
    setInsumoPickerAllCategories(false);
    setInsumoPickerQuoteProdId(null);
    setWebQuoteResult(null);
    setWebQuoteError(null);
  };

  const selectProductForInsumoRow = async (
    tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis',
    targetRowId: string | null | undefined,
    produto: any,
    customPrice?: number,
    alsoUpdateCatalog: boolean = false
  ) => {
    const effectivePrice = customPrice !== undefined ? Number(customPrice) : Number(produto.precoUnitario || 0);
    const current = proposta.insumos[tipo] || [];

    let newList: any[];
    if (targetRowId) {
      let matched = false;
      newList = current.map((x: any) => {
        if (!matched && x.id === targetRowId) {
          matched = true;
          const qty = Number(x.quantidade) || 1;
          const vu = Number(x.vidaUtil) || 1;
          return {
            ...x,
            id: x.id || `ins_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            produtoId: produto.id || x.produtoId,
            codigo: produto.codigo ?? '-',
            descricao: produto.descricao || '',
            unidade: produto.unidade || 'UN',
            precoUnitario: effectivePrice,
            quantidade: qty,
            vidaUtil: vu,
            custoMensal: (qty * effectivePrice) / vu
          };
        }
        return x;
      });
    } else {
      newList = [
        ...current,
        {
          id: `ins_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          produtoId: produto.id,
          codigo: produto.codigo,
          descricao: produto.descricao,
          unidade: produto.unidade || 'UN',
          precoUnitario: effectivePrice,
          quantidade: 1,
          vidaUtil: 1,
          custoMensal: effectivePrice,
          unidadeVinculada: ''
        }
      ];
    }

    const total = newList.reduce((acc: number, x: any) => acc + (Number(x.custoMensal) || 0), 0);
    const tipoTotal = tipo.replace('detalhe', '').toLowerCase();
    setProposta({
      ...proposta,
      insumos: {
        ...proposta.insumos,
        [tipo]: newList,
        [tipoTotal]: total
      }
    });

    if (alsoUpdateCatalog && customPrice !== undefined && produto?.id) {
      try {
        await updateProduto(produto.id, {
          descricao: produto.descricao,
          unidade: produto.unidade || 'UN',
          categoria: produto.categoria || 'Geral',
          precoUnitario: effectivePrice,
        });
        setProdutosDb(prev => prev.map(p => p.id === produto.id ? { ...p, precoUnitario: effectivePrice } : p));
      } catch (err) {
        console.error('Erro ao atualizar preço base do produto no catálogo:', err);
      }
    }

    setInsumoPickerModal(null);
    setInsumoPickerQuoteProdId(null);
    setWebQuoteResult(null);
  };

  const addInsumoItem = (tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis', produto: any) => {
    const current = proposta.insumos[tipo] || [];
    const newItem = {
      id: `ins_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      produtoId: produto.id,
      codigo: produto.codigo,
      descricao: produto.descricao,
      precoUnitario: produto.precoUnitario,
      quantidade: 1,
      vidaUtil: 1,
      custoMensal: produto.precoUnitario,
      unidadeVinculada: ''
    };
    const newList = [...current, newItem];
    const total = newList.reduce((acc, x) => acc + x.custoMensal, 0);
    const tipoTotal = tipo.replace('detalhe', '').toLowerCase();
    setProposta({
      ...proposta,
      insumos: {
        ...proposta.insumos,
        [tipo]: newList,
        [tipoTotal]: total
      }
    });
  };

  const removeInsumoItem = (tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis', id: string, rowIdx?: number) => {
    const current = proposta.insumos[tipo] || [];
    const newList = rowIdx !== undefined
      ? current.filter((_: any, idx: number) => idx !== rowIdx)
      : current.filter((x: any) => x.id !== id);
    const total = newList.reduce((acc: number, x: any) => acc + (Number(x.custoMensal) || 0), 0);
    const tipoTotal = tipo.replace('detalhe', '').toLowerCase();
    setProposta({
      ...proposta,
      insumos: {
        ...proposta.insumos,
        [tipo]: newList,
        [tipoTotal]: total
      }
    });
  };

  const updateInsumoItem = (tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis', id: string, field: string, value: any, rowIdx?: number) => {
    const seenIds = new Set<string>();
    const newList = (proposta.insumos[tipo] || []).map((x: any, idx: number) => {
      // Garante que linhas antigas salvas com IDs duplicados passem a ter IDs únicos independentes
      let safeId = x.id;
      if (!safeId || seenIds.has(safeId)) {
        safeId = `ins_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
      }
      seenIds.add(safeId);

      const isTarget = rowIdx !== undefined ? idx === rowIdx : x.id === id;
      if (isTarget) {
        const updated = { ...x, id: safeId, [field]: value };
        updated.custoMensal = (Number(updated.quantidade || 0) * Number(updated.precoUnitario || 0)) / (Number(updated.vidaUtil) || 1);
        return updated;
      }
      return safeId !== x.id ? { ...x, id: safeId } : x;
    });
    const total = newList.reduce((acc: number, x: any) => acc + (Number(x.custoMensal) || 0), 0);
    const tipoTotal = tipo.replace('detalhe', '').toLowerCase();
    setProposta({
      ...proposta,
      insumos: {
        ...proposta.insumos,
        [tipo]: newList,
        [tipoTotal]: total
      }
    });
  };

  const handleAddOutroCusto = () => {
    const newItem = {
      id: Math.random().toString(36).substring(2, 9),
      descricao: '',
      valor: 0
    };
    const currentList = Array.isArray(proposta.insumos?.outrosCustos) ? proposta.insumos.outrosCustos : [];
    const updatedList = [...currentList, newItem];
    const totalVal = updatedList.reduce((acc: number, it: any) => acc + (Number(it.valor) || 0), 0);
    setProposta((prev: any) => ({
      ...prev,
      insumos: {
        ...prev.insumos,
        outrosCustos: updatedList,
        servicos: totalVal
      }
    }));
  };

  const handleUpdateOutroCusto = (id: string, field: 'descricao' | 'valor', value: any) => {
    const currentList = Array.isArray(proposta.insumos?.outrosCustos) ? proposta.insumos.outrosCustos : [];
    const updatedList = currentList.map((it: any) => it.id === id ? { ...it, [field]: value } : it);
    const totalVal = updatedList.reduce((acc: number, it: any) => acc + (Number(it.valor) || 0), 0);
    setProposta((prev: any) => ({
      ...prev,
      insumos: {
        ...prev.insumos,
        outrosCustos: updatedList,
        servicos: totalVal
      }
    }));
  };

  const handleRemoveOutroCusto = (id: string) => {
    const currentList = Array.isArray(proposta.insumos?.outrosCustos) ? proposta.insumos.outrosCustos : [];
    const updatedList = currentList.filter((it: any) => it.id !== id);
    const totalVal = updatedList.reduce((acc: number, it: any) => acc + (Number(it.valor) || 0), 0);
    setProposta((prev: any) => ({
      ...prev,
      insumos: {
        ...prev.insumos,
        outrosCustos: updatedList,
        servicos: totalVal
      }
    }));
  };

  const handleAddOutroEncargo = () => {
    const newItem = {
      id: Math.random().toString(36).substring(2, 9),
      descricao: '',
      valor: 0
    };
    const currentList = Array.isArray(proposta.encargos?.outrosEncargos) ? proposta.encargos.outrosEncargos : [];
    setProposta((prev: any) => ({
      ...prev,
      encargos: {
        ...prev.encargos,
        outrosEncargos: [...currentList, newItem]
      }
    }));
  };

  const handleUpdateOutroEncargo = (id: string, field: 'descricao' | 'valor', value: any) => {
    const currentList = Array.isArray(proposta.encargos?.outrosEncargos) ? proposta.encargos.outrosEncargos : [];
    const updatedList = currentList.map((it: any) => it.id === id ? { ...it, [field]: value } : it);
    setProposta((prev: any) => ({
      ...prev,
      encargos: {
        ...prev.encargos,
        outrosEncargos: updatedList
      }
    }));
  };

  const handleRemoveOutroEncargo = (id: string) => {
    const currentList = Array.isArray(proposta.encargos?.outrosEncargos) ? proposta.encargos.outrosEncargos : [];
    const updatedList = currentList.filter((it: any) => it.id !== id);
    setProposta((prev: any) => ({
      ...prev,
      encargos: {
        ...prev.encargos,
        outrosEncargos: updatedList
      }
    }));
  };

  const handleAddOutroBeneficio = () => {
    const newItem = {
      id: Math.random().toString(36).substring(2, 9),
      descricao: '',
      valor: 0
    };
    const currentList = Array.isArray(proposta.premissas?.outrosBeneficios) ? proposta.premissas.outrosBeneficios : [];
    setProposta((prev: any) => ({
      ...prev,
      premissas: {
        ...prev.premissas,
        outrosBeneficios: [...currentList, newItem]
      }
    }));
  };

  const handleUpdateOutroBeneficio = (id: string, field: 'descricao' | 'valor', value: any) => {
    const currentList = Array.isArray(proposta.premissas?.outrosBeneficios) ? proposta.premissas.outrosBeneficios : [];
    const updatedList = currentList.map((it: any) => it.id === id ? { ...it, [field]: value } : it);
    setProposta((prev: any) => ({
      ...prev,
      premissas: {
        ...prev.premissas,
        outrosBeneficios: updatedList
      }
    }));
  };

  const handleRemoveOutroBeneficio = (id: string) => {
    const currentList = Array.isArray(proposta.premissas?.outrosBeneficios) ? proposta.premissas.outrosBeneficios : [];
    const updatedList = currentList.filter((it: any) => it.id !== id);
    setProposta((prev: any) => ({
      ...prev,
      premissas: {
        ...prev.premissas,
        outrosBeneficios: updatedList
      }
    }));
  };


  const renderHistoricoTab = () => {
    if (!id) {
      return (
        <div className="w-full bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
          <div className="w-16 h-16 bg-emerald-50 text-[#1B4D3E] rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
            <History size={32} />
          </div>
          <h3 className="text-base font-bold text-slate-800 uppercase tracking-wider mb-2">Trilha de Auditoria e Histórico da FPV</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mb-6">
            Esta é uma proposta nova em elaboração. Para ativar a auditoria completa de acessos, alterações, impressões, exportações e controle de versões, salve a FPV pela primeira vez.
          </p>
          <button 
            type="button" 
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#1B4D3E] hover:bg-[#13382D] text-white text-xs font-semibold px-5 py-2.5 rounded-lg shadow-sm transition-all"
          >
            <Save size={15} /> {saving ? 'Salvando...' : 'Salvar FPV Agora'}
          </button>
        </div>
      );
    }

    const resumo = historicoData?.resumo || {
      totalVersoes: 1,
      versaoAtual: 1,
      totalAcessos: 0,
      totalImpressoes: 0,
      totalExportacoes: 0,
      totalAlteracoes: 0,
      dataCriacao: new Date().toISOString(),
      ultimaModificacao: new Date().toISOString()
    };

    const logs: any[] = historicoData?.logs || [];
    const versoes: any[] = historicoData?.versoes || [];
    const usuariosAcesso: any[] = historicoData?.usuariosAcesso || [];

    const logsFiltrados = logs.filter(l => {
      if (filtroHistorico === 'TODOS') return true;
      if (filtroHistorico === 'ACESSOS') return l.action === 'ACCESS';
      if (filtroHistorico === 'ALTERACOES') return ['CREATE', 'VERSION_SAVE', 'VERSION_UPDATE', 'STATUS_CHANGE', 'TRANSFER', 'SHARE', 'UNSHARE'].includes(l.action);
      if (filtroHistorico === 'IMPRESSOES_EXPORTACOES') return ['PRINT', 'EXPORT_CSV', 'EXPORT_PDF'].includes(l.action);
      return true;
    });

    const formatDataHora = (isoStr: string) => {
      if (!isoStr) return '-';
      try {
        const d = new Date(isoStr);
        return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      } catch {
        return isoStr;
      }
    };

    const getActionBadge = (action: string) => {
      switch (action) {
        case 'ACCESS':
          return { label: 'Acesso à FPV', bg: 'bg-blue-50 text-blue-700 border-blue-200', icon: '👁️' };
        case 'CREATE':
          return { label: 'Proposta Criada', bg: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold', icon: '✨' };
        case 'VERSION_SAVE':
          return { label: 'Nova Versão Gerada', bg: 'bg-emerald-100 text-[#1B4D3E] border-emerald-300 font-bold', icon: '💾' };
        case 'VERSION_UPDATE':
          return { label: 'Versão Atualizada', bg: 'bg-teal-50 text-teal-700 border-teal-200', icon: '📝' };
        case 'STATUS_CHANGE':
          return { label: 'Status Alterado', bg: 'bg-amber-50 text-amber-800 border-amber-300', icon: '🔄' };
        case 'PRINT':
          return { label: 'Impressão Realizada', bg: 'bg-purple-50 text-purple-700 border-purple-200', icon: '🖨️' };
        case 'EXPORT_CSV':
          return { label: 'Exportação CSV', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: '📊' };
        case 'EXPORT_PDF':
          return { label: 'Exportação PDF', bg: 'bg-rose-50 text-rose-700 border-rose-200', icon: '📄' };
        case 'SHARE':
          return { label: 'Compartilhamento', bg: 'bg-cyan-50 text-cyan-700 border-cyan-200', icon: '👥' };
        case 'TRANSFER':
          return { label: 'Transferência de Dono', bg: 'bg-orange-50 text-orange-700 border-orange-200', icon: '🔁' };
        default:
          return { label: action, bg: 'bg-slate-100 text-slate-700 border-slate-300', icon: '📌' };
      }
    };

    return (
      <div className="w-full space-y-6">
        
        {/* CABEÇALHO DO HISTÓRICO */}
        <div className="bg-white border border-[#1B4D3E]/20 shadow-sm rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#1B4D3E] border border-emerald-200 flex items-center justify-center shrink-0 shadow-xs">
              <History size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wider">Histórico & Auditoria da FPV</h2>
                <span className="bg-[#1B4D3E] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {proposta?.cliente?.numeroProposta ? `FPV-${String(proposta.cliente.numeroProposta).padStart(3, '0')}` : 'FPV Ativa'}
                </span>
                <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                  v{resumo.versaoAtual}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Rastreabilidade de alterações de custos, acessos de colaboradores, impressões e exportações desta proposta.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={carregarHistorico}
              disabled={loadingHistorico}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-all shadow-xs cursor-pointer disabled:opacity-50"
              title="Recarregar registros de auditoria"
            >
              <RefreshCw size={13} className={loadingHistorico ? 'animate-spin text-[#1B4D3E]' : 'text-slate-500'} />
              <span>{loadingHistorico ? 'Atualizando...' : 'Atualizar Dados'}</span>
            </button>
          </div>
        </div>

        {/* 4 CARDS RESUMO / KPIS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Versões */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Versões Geradas</div>
              <div className="text-2xl font-black text-slate-900 mt-1 flex items-baseline gap-2">
                <span>{resumo.totalVersoes}</span>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  Ativa: v{resumo.versaoAtual}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Última: {formatDataHora(resumo.ultimaModificacao)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#1B4D3E] flex items-center justify-center shrink-0 border border-emerald-100">
              <ClipboardList size={20} />
            </div>
          </div>

          {/* Card 2: Acessos */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Acessos à FPV</div>
              <div className="text-2xl font-black text-slate-900 mt-1 flex items-baseline gap-2">
                <span>{resumo.totalAcessos}</span>
                <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                  {usuariosAcesso.length} {usuariosAcesso.length === 1 ? 'usuário' : 'usuários'}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Visualizações registradas
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100">
              <Eye size={20} />
            </div>
          </div>

          {/* Card 3: Impressões */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Impressões</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {resumo.totalImpressoes}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Extratos e telas impressas
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-100">
              <Printer size={20} />
            </div>
          </div>

          {/* Card 4: Exportações */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Exportações</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {resumo.totalExportacoes}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Downloads em CSV e PDFs
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 border border-indigo-100">
              <FileDown size={20} />
            </div>
          </div>

        </div>

        {/* PAINEL DIVIDIDO: USUÁRIOS QUE ACESSARAM & HISTÓRICO DE VERSÕES */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* TABELA DE USUÁRIOS QUE ACESSARAM */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-[#1B4D3E]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Usuários que Acessaram a FPV</h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500">{usuariosAcesso.length} registrados</span>
            </div>
            
            <div className="p-0 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/60 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                    <th className="py-2.5 px-4">Colaborador</th>
                    <th className="py-2.5 px-4 text-center">Acessos</th>
                    <th className="py-2.5 px-4 text-right">Último Acesso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usuariosAcesso.map((item, idx) => (
                    <tr key={item.user.id || idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {item.user.avatarUrl ? (
                            <img src={item.user.avatarUrl} alt="" className="w-7 h-7 rounded-full object-cover border border-slate-200" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-emerald-100 text-[#1B4D3E] font-bold text-[10px] flex items-center justify-center border border-emerald-200">
                              {(item.user.nome || 'U').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-800">{item.user.nome || 'Usuário'}</div>
                            <div className="text-[10px] text-slate-400">{item.user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-block bg-blue-50 text-blue-700 font-extrabold text-[11px] px-2.5 py-0.5 rounded-full border border-blue-200">
                          {item.totalAcessos}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-slate-600 text-[11px]">
                        {formatDataHora(item.ultimoAcesso)}
                      </td>
                    </tr>
                  ))}
                  {usuariosAcesso.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-slate-400 text-xs">
                        Nenhum acesso registrado ainda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* TABELA DE VERSÕES GERADAS */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList size={16} className="text-[#1B4D3E]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Versões Geradas da FPV</h3>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                Total: {versoes.length}
              </span>
            </div>

            <div className="p-0 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/60 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                    <th className="py-2.5 px-4">Versão</th>
                    <th className="py-2.5 px-4 text-right">Faturamento Mensal</th>
                    <th className="py-2.5 px-4 text-right">Custo Direto</th>
                    <th className="py-2.5 px-4 text-right">Data de Geração</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {versoes.map((v, idx) => (
                    <tr key={v.id || idx} className={`hover:bg-slate-50/80 transition-colors ${idx === 0 ? 'bg-emerald-50/30' : ''}`}>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        <div className="flex items-center gap-1.5">
                          <span className="bg-[#1B4D3E] text-white text-[10px] font-black px-2 py-0.5 rounded">
                            v{v.versao}
                          </span>
                          {idx === 0 && (
                            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.2 rounded uppercase">
                              Atual
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-[#1B4D3E]">
                        {formatCurrency(v.precoVenda || 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-600">
                        {formatCurrency(v.custoTotal || 0)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-500 text-[11px]">
                        {formatDataHora(v.dataCriacao)}
                      </td>
                    </tr>
                  ))}
                  {versoes.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400 text-xs">
                        Nenhuma versão registrada no banco.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* FEED / TRILHA COMPLETA DE AUDITORIA */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          
          {/* CABEÇALHO DO FEED COM FILTROS */}
          <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Trilha Completa de Ações e Auditoria</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Histórico cronológico detalhado de todas as operações realizadas nesta FPV.</p>
            </div>

            {/* BOTÕES DE FILTRO */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'TODOS', label: 'Todas as Ações' },
                { id: 'ACESSOS', label: '👁️ Acessos' },
                { id: 'ALTERACOES', label: '✏️ Alterações & Versões' },
                { id: 'IMPRESSOES_EXPORTACOES', label: '🖨️ Impressões & Exportações' }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroHistorico(f.id as any)}
                  className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    filtroHistorico === f.id
                      ? 'bg-[#1B4D3E] text-white border-[#1B4D3E] shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* LISTA DO FEED */}
          <div className="p-6">
            <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
              {logsFiltrados.map((log, idx) => {
                const badge = getActionBadge(log.action);
                const user = log.user || { nome: 'Usuário', email: '' };
                const details = log.details || {};
                
                return (
                  <div key={log.id || idx} className="relative group">
                    {/* Marcador na linha */}
                    <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-white border-2 border-[#1B4D3E] flex items-center justify-center shadow-xs">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#1B4D3E]" />
                    </div>

                    <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4 hover:border-slate-300 transition-all shadow-2xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.bg}`}>
                            <span>{badge.icon}</span>
                            <span>{badge.label}</span>
                          </span>
                          <span className="text-xs font-bold text-slate-800">{user.nome}</span>
                          {user.cargo && (
                            <span className="text-[10px] text-slate-400 font-medium">({user.cargo})</span>
                          )}
                        </div>

                        <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                          <Clock size={12} />
                          <span>{formatDataHora(log.createdAt)}</span>
                        </div>
                      </div>

                      {/* DETALHES DO LOG */}
                      <div className="text-xs text-slate-600 mt-1 pl-1">
                        {log.action === 'ACCESS' && (
                          <span>Visualizou e consultou os dados da FPV no sistema.</span>
                        )}
                        {log.action === 'CREATE' && (
                          <span className="font-semibold text-emerald-800">
                            Criação inicial da proposta comercial no sistema (Versão 1).
                          </span>
                        )}
                        {log.action === 'VERSION_SAVE' && (
                          <span>
                            Gerou e salvou nova versão oficial da proposta: <strong className="text-emerald-800">Versão {details.versao || ''}</strong>.
                            {details.changelog && <span className="italic text-slate-500 block mt-0.5">"{details.changelog}"</span>}
                          </span>
                        )}
                        {log.action === 'VERSION_UPDATE' && (
                          <span>
                            Atualizou os parâmetros da <strong className="text-teal-800">Versão {details.versao || ''}</strong>.
                            {details.changelog && <span className="italic text-slate-500 block mt-0.5">"{details.changelog}"</span>}
                          </span>
                        )}
                        {log.action === 'STATUS_CHANGE' && (
                          <span>
                            Alterou o status da proposta para <strong className="text-amber-800">{details.newStatus}</strong>.
                          </span>
                        )}
                        {log.action === 'PRINT' && (
                          <span>
                            Disparou a impressão de relatório da FPV {details.tela ? `(Aba: ${details.tela})` : ''}.
                          </span>
                        )}
                        {log.action === 'EXPORT_CSV' && (
                          <span>
                            Exportou a planilha de composição de custos em formato CSV {details.tela ? `(${details.tela})` : ''}.
                          </span>
                        )}
                        {log.action === 'EXPORT_PDF' && (
                          <span>
                            Gerou e exportou documento da proposta em formato PDF {details.tela ? `(${details.tela})` : ''}.
                          </span>
                        )}
                        {log.action === 'SHARE' && (
                          <span>
                            Compartilhou acesso da proposta com <strong>{details.sharedWithUserName || details.sharedWithUserId}</strong> ({details.role || 'PARTICIPANTE'}).
                          </span>
                        )}
                        {log.action === 'TRANSFER' && (
                          <span>
                            Transferiu a titularidade da proposta de <strong>{details.fromUserName}</strong> para <strong>{details.toUserName}</strong>.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {logsFiltrados.length === 0 && (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Nenhum registro de auditoria encontrado para o filtro selecionado.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    );
  };


  const renderComposicaoMaoDeObra = () => {
    const colunasComposicao = proposta.equipe.map((p: any, idx: number) => {
      const itemRes = resultado?.items?.find((x: any) => x.id === p.id);
      const isItemSpot = isSpot || p.tipoItem === 'SPOT';
      const qtd = isItemSpot ? Number(p.quantidadeDemanda ?? p.quantidade ?? 1) : Number(p.quantidade || 1);

      // Bloco A - Remuneração
      const bA = itemRes?.detalhes?.detalheBlocoA;
      const salarioBase = Number(bA?.salarioBase ?? p.cargo?.salarioBase ?? 0);
      const temPeric = Boolean(p.parametrosPosto?.periculosidade !== undefined ? p.parametrosPosto?.periculosidade : p.cargo?.periculosidade);
      const periculosidade = Number(bA?.periculosidade ?? (temPeric ? salarioBase * 0.3 : 0));
      const pctInsalub = Number(p.parametrosPosto?.insalubridadePercent !== undefined ? p.parametrosPosto?.insalubridadePercent : (p.cargo?.insalubridadePercent || 0));
      const insalubridade = Number(bA?.insalubridade ?? 0);
      const noturno = Number(bA?.noturno ?? 0);
      const intrajornada = Number(bA?.intrajornada ?? 0);
      const dsr = Number(bA?.dsr ?? 0);
      const outrosIndenizatorios = Number((bA?.outros || 0) + (bA?.outrosIndenizatorios || 0));
      const remuTotal = Number(itemRes?.detalhes?.remuneracao ?? (salarioBase + periculosidade + insalubridade + noturno + intrajornada + dsr + outrosIndenizatorios));

      // Encargos Sociais
      const encargos = Number(itemRes?.detalhes?.encargos ?? 0);
      const outrosBlocoA = Number(itemRes?.detalhes?.outrosBlocoA ?? 0);
      const blocoATotal = Number(itemRes?.detalhes?.blocoA ?? (remuTotal + encargos + outrosBlocoA));

      // Benefícios (Montante C)
      const bC = itemRes?.detalhes?.detalheBlocoC;
      const vaBruto = Number(bC?.va ?? 0);
      const descontoVA = Math.abs(Number(bC?.descontoVA ?? 0));
      const vaLiquido = vaBruto - descontoVA;
      const vaFerias = Number(bC?.vaFerias ?? 0);
      const vtBruto = Number(bC?.vt ?? 0);
      const descontoVT = Math.abs(Number(bC?.descontoVT ?? 0));
      const vtLiquido = vtBruto - descontoVT;
      const cestaBasica = Number((bC?.cestaBasica || 0) + (bC?.adicionalAssiduidade || 0));
      const sindicatoAssistencia = Number(bC?.custosSindicato ?? 0);
      const exames = Number(bC?.exames ?? 0);
      const reservaTecnica = Number(bC?.reservaTecnica ?? 0);
      const manutencao = Number(bC?.manutencao ?? 0);
      const outrosBeneficios = Number(bC?.outros ?? 0);
      const beneficiosTotal = Number(itemRes?.detalhes?.beneficios ?? 0);

      // Ativos / Uniformes e EPIs
      const uniformesEpis = Number(itemRes?.detalhes?.ativos ?? 0);

      // Custo Direto Unitário do Posto
      const custoDiretoUnit = Number(itemRes?.detalhes?.custoTotal ?? (blocoATotal + beneficiosTotal + uniformesEpis));

      // Formação de Preço em Cascata (Mesmas premissas do motor oficial: Por Dentro + Lucro 34% + CBS/IBS Por Fora s/ ISS na Base)
      const txAdm = (Number(proposta.premissas?.taxaAdm) || 0) / 100;
      const txLucro = (Number(proposta.premissas?.margemLucro) || 0) / 100;
      const txComissao = (Number(proposta.premissas?.comissaoVendedor) || 0) / 100;
      const admUnit = custoDiretoUnit * txAdm;
      const lucroUnit = (custoDiretoUnit + admUnit) * txLucro;
      const subtotalMargensUnit = custoDiretoUnit + admUnit + lucroUnit;
      const divisorEquiv = Number(resultado?.divisor) || 1;
      const precoVendaUnit = itemRes?.precoVenda && qtd > 0
        ? (itemRes.precoVenda / qtd)
        : (divisorEquiv > 0 ? (subtotalMargensUnit / divisorEquiv) : subtotalMargensUnit);
      const ratioFaturamento = (resultado?.faturamentoBruto || 0) > 0 ? (precoVendaUnit / resultado.faturamentoBruto) : 0;
      const comissaoUnit = (resultado?.comissaoVendedor || 0) > 0
        ? (resultado.comissaoVendedor * ratioFaturamento)
        : (precoVendaUnit * txComissao);
      const impostosUnit = (resultado?.impostosTotais || 0) > 0
        ? (resultado.impostosTotais * ratioFaturamento)
        : Math.max(0, precoVendaUnit - subtotalMargensUnit - comissaoUnit);

      return {
        id: p.id,
        indice: idx + 1,
        cargoNome: p.nomeCargo || `Função ${idx + 1}`,
        identificacao: p.identificacao || '',
        escala: p.escala || '44h',
        quantidade: qtd,
        temPeric,
        salarioBase,
        periculosidade,
        insalubridade,
        noturno,
        intrajornada,
        dsr,
        outrosIndenizatorios,
        remuTotal,
        encargos,
        outrosBlocoA,
        blocoATotal,
        vaLiquido,
        vaFerias,
        vtLiquido,
        cestaBasica,
        sindicatoAssistencia,
        exames,
        reservaTecnica,
        manutencao,
        outrosBeneficios,
        beneficiosTotal,
        uniformesEpis,
        custoDiretoUnit,
        admUnit,
        lucroUnit,
        comissaoUnit,
        subtotalMargensUnit,
        impostosUnit,
        precoVendaUnit,
        salarioBaseTotal: salarioBase * qtd,
        periculosidadeTotal: periculosidade * qtd,
        insalubridadeTotal: insalubridade * qtd,
        noturnoTotal: noturno * qtd,
        intrajornadaTotal: intrajornada * qtd,
        dsrTotal: dsr * qtd,
        outrosIndenizatoriosTotal: outrosIndenizatorios * qtd,
        remuTotalTotal: remuTotal * qtd,
        encargosTotal: encargos * qtd,
        outrosBlocoATotal: outrosBlocoA * qtd,
        blocoATotalTotal: blocoATotal * qtd,
        vaLiquidoTotal: vaLiquido * qtd,
        vaFeriasTotal: vaFerias * qtd,
        vtLiquidoTotal: vtLiquido * qtd,
        cestaBasicaTotal: cestaBasica * qtd,
        sindicatoAssistenciaTotal: sindicatoAssistencia * qtd,
        examesTotal: exames * qtd,
        reservaTecnicaTotal: reservaTecnica * qtd,
        manutencaoTotal: manutencao * qtd,
        outrosBeneficiosTotal: outrosBeneficios * qtd,
        beneficiosTotalTotal: beneficiosTotal * qtd,
        uniformesEpisTotal: uniformesEpis * qtd,
        custoDiretoTotal: custoDiretoUnit * qtd,
        admTotal: admUnit * qtd,
        lucroTotal: lucroUnit * qtd,
        comissaoTotal: comissaoUnit * qtd,
        subtotalMargensTotal: subtotalMargensUnit * qtd,
        impostosTotal: impostosUnit * qtd,
        precoVendaTotal: precoVendaUnit * qtd,
        precoVendaAnual: precoVendaUnit * qtd * 12
      };
    });

    const consolidado = {
      totalPostos: colunasComposicao.reduce((acc, c) => acc + c.quantidade, 0),
      salarioBaseTotal: colunasComposicao.reduce((acc, c) => acc + c.salarioBaseTotal, 0),
      periculosidadeTotal: colunasComposicao.reduce((acc, c) => acc + c.periculosidadeTotal, 0),
      insalubridadeTotal: colunasComposicao.reduce((acc, c) => acc + c.insalubridadeTotal, 0),
      noturnoTotal: colunasComposicao.reduce((acc, c) => acc + c.noturnoTotal, 0),
      intrajornadaTotal: colunasComposicao.reduce((acc, c) => acc + c.intrajornadaTotal, 0),
      dsrTotal: colunasComposicao.reduce((acc, c) => acc + c.dsrTotal, 0),
      outrosIndenizatoriosTotal: colunasComposicao.reduce((acc, c) => acc + c.outrosIndenizatoriosTotal, 0),
      remuTotalTotal: colunasComposicao.reduce((acc, c) => acc + c.remuTotalTotal, 0),
      encargosTotal: colunasComposicao.reduce((acc, c) => acc + c.encargosTotal, 0),
      outrosBlocoATotal: colunasComposicao.reduce((acc, c) => acc + c.outrosBlocoATotal, 0),
      blocoATotalTotal: colunasComposicao.reduce((acc, c) => acc + c.blocoATotalTotal, 0),
      vaLiquidoTotal: colunasComposicao.reduce((acc, c) => acc + c.vaLiquidoTotal, 0),
      vaFeriasTotal: colunasComposicao.reduce((acc, c) => acc + c.vaFeriasTotal, 0),
      vtLiquidoTotal: colunasComposicao.reduce((acc, c) => acc + c.vtLiquidoTotal, 0),
      cestaBasicaTotal: colunasComposicao.reduce((acc, c) => acc + c.cestaBasicaTotal, 0),
      sindicatoAssistenciaTotal: colunasComposicao.reduce((acc, c) => acc + c.sindicatoAssistenciaTotal, 0),
      examesTotal: colunasComposicao.reduce((acc, c) => acc + c.examesTotal, 0),
      reservaTecnicaTotal: colunasComposicao.reduce((acc, c) => acc + c.reservaTecnicaTotal, 0),
      manutencaoTotal: colunasComposicao.reduce((acc, c) => acc + c.manutencaoTotal, 0),
      outrosBeneficiosTotal: colunasComposicao.reduce((acc, c) => acc + c.outrosBeneficiosTotal, 0),
      beneficiosTotalTotal: colunasComposicao.reduce((acc, c) => acc + c.beneficiosTotalTotal, 0),
      uniformesEpisTotal: colunasComposicao.reduce((acc, c) => acc + c.uniformesEpisTotal, 0),
      custoDiretoTotal: colunasComposicao.reduce((acc, c) => acc + c.custoDiretoTotal, 0),
      admTotal: colunasComposicao.reduce((acc, c) => acc + c.admTotal, 0),
      lucroTotal: colunasComposicao.reduce((acc, c) => acc + c.lucroTotal, 0),
      comissaoTotal: colunasComposicao.reduce((acc, c) => acc + c.comissaoTotal, 0),
      subtotalMargensTotal: colunasComposicao.reduce((acc, c) => acc + c.subtotalMargensTotal, 0),
      impostosTotal: colunasComposicao.reduce((acc, c) => acc + c.impostosTotal, 0),
      precoVendaTotal: colunasComposicao.reduce((acc, c) => acc + c.precoVendaTotal, 0),
      precoVendaAnual: colunasComposicao.reduce((acc, c) => acc + c.precoVendaAnual, 0),
    };

    const medio = (valTotal: number) => consolidado.totalPostos > 0 ? (valTotal / consolidado.totalPostos) : 0;

    const exportComposicaoCSV = () => {
      const sep = ';';
      const formatNum = (n: number) => n.toFixed(2).replace('.', ',');
      const rows: string[][] = [];

      const h1 = ['COMPOSIÇÃO DE CUSTO DE MÃO DE OBRA'];
      const h2 = ['FUNÇÃO / CARGO'];
      const h3 = ['QUANTIDADE DE POSTOS'];

      colunasComposicao.forEach(c => {
        h1.push(`FUNÇÃO ${c.indice}`, `FUNÇÃO ${c.indice}`);
        const labelNome = c.identificacao ? `${c.cargoNome} (${c.identificacao})` : c.cargoNome;
        h2.push(labelNome, labelNome);
        h3.push(`${c.quantidade} posto(s)`, `${c.quantidade} posto(s)`);
      });
      h1.push('TOTAL CONTRATO', 'TOTAL CONTRATO');
      h2.push('CONSOLIDADO', 'CONSOLIDADO');
      h3.push(`${consolidado.totalPostos} postos`, `${consolidado.totalPostos} postos`);

      const hColTypes = ['ITEM / DISCRIMINAÇÃO'];
      colunasComposicao.forEach(() => {
        hColTypes.push('Custo Unit', 'Total');
      });
      hColTypes.push('Médio Unit', 'Total Geral');

      rows.push(h1, h2, h3, hColTypes);

      const addRow = (label: string, getVal: (c: typeof colunasComposicao[0]) => { unit: number; total: number }, totalConsolidado: { unit: number; total: number }) => {
        const line: string[] = [label];
        colunasComposicao.forEach(c => {
          const v = getVal(c);
          line.push(formatNum(v.unit), formatNum(v.total));
        });
        line.push(formatNum(totalConsolidado.unit), formatNum(totalConsolidado.total));
        rows.push(line);
      };

      // Montante A
      rows.push(['--- MONTANTE "A" - REMUNERAÇÃO ---']);
      addRow('1.1) Salário Base Mensal', c => ({ unit: c.salarioBase, total: c.salarioBaseTotal }), { unit: medio(consolidado.salarioBaseTotal), total: consolidado.salarioBaseTotal });
      addRow('1.2) Periculosidade', c => ({ unit: c.periculosidade, total: c.periculosidadeTotal }), { unit: medio(consolidado.periculosidadeTotal), total: consolidado.periculosidadeTotal });
      addRow('1.3) Insalubridade', c => ({ unit: c.insalubridade, total: c.insalubridadeTotal }), { unit: medio(consolidado.insalubridadeTotal), total: consolidado.insalubridadeTotal });
      addRow('1.4) Adicional Noturno', c => ({ unit: c.noturno, total: c.noturnoTotal }), { unit: medio(consolidado.noturnoTotal), total: consolidado.noturnoTotal });
      addRow('1.5) Intrajornada', c => ({ unit: c.intrajornada, total: c.intrajornadaTotal }), { unit: medio(consolidado.intrajornadaTotal), total: consolidado.intrajornadaTotal });
      addRow('1.6) DSR s/ Adicionais', c => ({ unit: c.dsr, total: c.dsrTotal }), { unit: medio(consolidado.dsrTotal), total: consolidado.dsrTotal });
      if (consolidado.outrosIndenizatoriosTotal > 0) {
        addRow('1.7) Outros Adicionais / Gratificações', c => ({ unit: c.outrosIndenizatorios, total: c.outrosIndenizatoriosTotal }), { unit: medio(consolidado.outrosIndenizatoriosTotal), total: consolidado.outrosIndenizatoriosTotal });
      }
      addRow('Total Remuneração', c => ({ unit: c.remuTotal, total: c.remuTotalTotal }), { unit: medio(consolidado.remuTotalTotal), total: consolidado.remuTotalTotal });

      // Encargos
      rows.push(['--- ENCARGOS SOCIAIS ---']);
      addRow(`2) Encargos Sociais (${totalGeralEncargos.toFixed(2)}%)`, c => ({ unit: c.encargos, total: c.encargosTotal }), { unit: medio(consolidado.encargosTotal), total: consolidado.encargosTotal });
      if (consolidado.outrosBlocATotal > 0) {
        addRow('3) Outros Encargos Indenizatórios', c => ({ unit: c.outrosBlocoA, total: c.outrosBlocATotal }), { unit: medio(consolidado.outrosBlocATotal), total: consolidado.outrosBlocATotal });
      }
      addRow('Total do Montante "A"', c => ({ unit: c.blocoATotal, total: c.blocoATotalTotal }), { unit: medio(consolidado.blocoATotalTotal), total: consolidado.blocoATotalTotal });

      // Montante B
      rows.push(['--- MONTANTE "B" - INSUMOS POR POSTO ---']);
      addRow('1) Uniformes e EPI\'s', c => ({ unit: c.uniformesEpis, total: c.uniformesEpisTotal }), { unit: medio(consolidado.uniformesEpisTotal), total: consolidado.uniformesEpisTotal });
      addRow('Total do Montante "B"', c => ({ unit: c.uniformesEpis, total: c.uniformesEpisTotal }), { unit: medio(consolidado.uniformesEpisTotal), total: consolidado.uniformesEpisTotal });

      // Montante C
      rows.push(['--- MONTANTE "C" - CUSTOS DIVERSOS E BENEFÍCIOS ---']);
      addRow('1) Vale Alimentação (Líquido)', c => ({ unit: c.vaLiquido, total: c.vaLiquidoTotal }), { unit: medio(consolidado.vaLiquidoTotal), total: consolidado.vaLiquidoTotal });
      if (consolidado.vaFeriasTotal > 0) {
        addRow('1.1) Vale Alimentação Sobre Férias', c => ({ unit: c.vaFerias, total: c.vaFeriasTotal }), { unit: medio(consolidado.vaFeriasTotal), total: consolidado.vaFeriasTotal });
      }
      addRow('2) Vale Transporte (Líquido)', c => ({ unit: c.vtLiquido, total: c.vtLiquidoTotal }), { unit: medio(consolidado.vtLiquidoTotal), total: consolidado.vtLiquidoTotal });
      addRow('3) Custos com Sindicatos', c => ({ unit: c.sindicatoAssistencia, total: c.sindicatoAssistenciaTotal }), { unit: medio(consolidado.sindicatoAssistenciaTotal), total: consolidado.sindicatoAssistenciaTotal });
      addRow('4) Cesta Básica / Assiduidade', c => ({ unit: c.cestaBasica, total: c.cestaBasicaTotal }), { unit: medio(consolidado.cestaBasicaTotal), total: consolidado.cestaBasicaTotal });
      addRow('5) Exames Médicos', c => ({ unit: c.exames, total: c.examesTotal }), { unit: medio(consolidado.examesTotal), total: consolidado.examesTotal });
      addRow('6) Reservas Técnicas', c => ({ unit: c.reservaTecnica, total: c.reservaTecnicaTotal }), { unit: medio(consolidado.reservaTecnicaTotal), total: consolidado.reservaTecnicaTotal });
      addRow('7) Manutenção Equipamentos', c => ({ unit: c.manutencao, total: c.manutencaoTotal }), { unit: medio(consolidado.manutencaoTotal), total: consolidado.manutencaoTotal });
      if (consolidado.outrosBeneficiosTotal > 0) {
        addRow('8) Outros Benefícios', c => ({ unit: c.outrosBeneficios, total: c.outrosBeneficiosTotal }), { unit: medio(consolidado.outrosBeneficiosTotal), total: consolidado.outrosBeneficiosTotal });
      }
      addRow('Total do Montante "C"', c => ({ unit: c.beneficiosTotal, total: c.beneficiosTotalTotal }), { unit: medio(consolidado.beneficiosTotalTotal), total: consolidado.beneficiosTotalTotal });

      // Custo Direto
      rows.push(['--- CUSTO DIRETO TOTAL ---']);
      addRow('Custo Direto Total da Mão de Obra (A+B+C)', c => ({ unit: c.custoDiretoUnit, total: c.custoDiretoTotal }), { unit: medio(consolidado.custoDiretoTotal), total: consolidado.custoDiretoTotal });

      // Montante D
      rows.push(['--- MONTANTE "D" - BDI ---']);
      addRow(`Administração (${proposta.premissas.taxaAdm.toFixed(2)}%)`, c => ({ unit: c.admUnit, total: c.admTotal }), { unit: medio(consolidado.admTotal), total: consolidado.admTotal });
      addRow(`Lucro (${proposta.premissas.margemLucro.toFixed(2)}%)`, c => ({ unit: c.lucroUnit, total: c.lucroTotal }), { unit: medio(consolidado.lucroTotal), total: consolidado.lucroTotal });
      addRow(`Comissão do Vendedor (${(proposta.premissas.comissaoVendedor || 0).toFixed(2)}%)`, c => ({ unit: c.comissaoUnit, total: c.comissaoTotal }), { unit: medio(consolidado.comissaoTotal), total: consolidado.comissaoTotal });
      addRow('Total dos Montantes "A+B+C+D"', c => ({ unit: c.subtotalMargensUnit, total: c.subtotalMargensTotal }), { unit: medio(consolidado.subtotalMargensTotal), total: consolidado.subtotalMargensTotal });

      // Impostos e Totais Finais
      rows.push(['--- IMPOSTOS E TOTAIS FINAIS ---']);
      addRow(`Impostos (${totalTributos.toFixed(2)}%)`, c => ({ unit: c.impostosUnit, total: c.impostosTotal }), { unit: medio(consolidado.impostosTotal), total: consolidado.impostosTotal });
      addRow('Valor Mensal do Posto (Preço Unitário)', c => ({ unit: c.precoVendaUnit, total: c.precoVendaTotal }), { unit: medio(consolidado.precoVendaTotal), total: consolidado.precoVendaTotal });
      addRow('Valor Total Mensal da Função', c => ({ unit: c.precoVendaTotal, total: c.precoVendaTotal }), { unit: consolidado.precoVendaTotal, total: consolidado.precoVendaTotal });
      addRow('Valor Total Anual da Função (12 Meses)', c => ({ unit: c.precoVendaAnual, total: c.precoVendaAnual }), { unit: consolidado.precoVendaAnual, total: consolidado.precoVendaAnual });

      if (id) {
        logPropostaAction(id, 'EXPORT_CSV', { tela: 'Composição Mão de Obra' });
      }
      const csvContent = rows.map(r => r.join(sep)).join('\r\n');
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const numRaw = proposta?.cliente?.numeroProposta;
      const num = numRaw ? "FPV-" + String(numRaw).padStart(3, '0') : "FPV";
      a.href = url;
      a.download = `Composicao_Mao_de_Obra_${num}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    if (proposta.equipe.length === 0) {
      return (
        <div className="w-full bg-white border border-[#1B4D3E] shadow-xl text-xs text-slate-800 rounded p-12 text-center">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">Nenhum posto cadastrado</h3>
          <p className="text-slate-400 text-xs mb-4">Adicione colaboradores no Quadro de Equipe para visualizar a composição de custos.</p>
          <button
            onClick={() => setActiveTab('quadro')}
            className="inline-flex items-center gap-2 bg-[#1B4D3E] hover:bg-[#13382D] text-white px-4 py-2 rounded text-xs font-bold uppercase transition-all"
          >
            Ir para Quadro Equipe
          </button>
        </div>
      );
    }

    const totalCols = 1 + (colunasComposicao.length * 2) + 2;

    return (
      <div className="w-full bg-white border border-[#1B4D3E] shadow-xl text-xs text-slate-800 rounded overflow-hidden print:border-none print:shadow-none">
        
        {/* CABEÇALHO PLANILHA - EXATAMENTE IGUAL AO EXTRATO */}
        <div className="bg-[#1B4D3E] text-white flex justify-between items-center px-6 py-4 border-b border-white">
          <div>
            <h2 className="font-bold uppercase text-xl tracking-widest">Planilha de Custos — Composição de Mão de Obra</h2>
            <div className="text-[10px] text-emerald-200 font-bold uppercase tracking-wider mt-0.5">
              Efetivo Total: {consolidado.totalPostos} {consolidado.totalPostos === 1 ? 'colaborador' : 'colaboradores'} alocados em {colunasComposicao.length} {colunasComposicao.length === 1 ? 'função' : 'funções'}
            </div>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={exportComposicaoCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 active:bg-white/30 text-white rounded text-xs font-bold border border-white/30 transition-all cursor-pointer shadow-xs"
              title="Exportar planilha para CSV"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 active:bg-white/30 text-white rounded text-xs font-bold border border-white/30 transition-all cursor-pointer shadow-xs"
              title="Imprimir visualização"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-slate-800">
            <thead>
              {/* MONTANTE A HEADER */}
              <tr className="bg-[#1B4D3E] text-white border-b border-white/20">
                <th colSpan={totalCols} className="py-2 text-center uppercase tracking-widest font-bold">
                  Montante "A" — Mão-de-Obra (Estratificação por Função)
                </th>
              </tr>

              {/* CABEÇALHO COM OS NOMES DAS FUNÇÕES */}
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300 text-[10px] uppercase tracking-wider">
                <th className="py-2.5 px-6 min-w-[280px]">1) Função / Discriminação</th>
                {colunasComposicao.map((c) => (
                  <th key={`h-${c.id}`} colSpan={2} className="py-2 px-3 text-center border-l border-slate-300">
                    <div className="font-extrabold text-slate-800 text-xs">{c.cargoNome}</div>
                    {c.identificacao && (
                      <div className="text-[10px] text-[#1B4D3E] font-bold tracking-wider mt-0.5 bg-emerald-50 border border-emerald-200/80 rounded px-1.5 py-0.5 inline-block">
                        {c.identificacao}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-500 font-semibold normal-case mt-0.5">
                      {c.quantidade} {c.quantidade > 1 ? 'postos' : 'posto'} ({c.escala})
                    </div>
                  </th>
                ))}
                <th colSpan={2} className="py-2 px-3 text-center border-l border-slate-300 bg-slate-200">
                  <div className="font-extrabold text-slate-900 text-xs">Total Contrato</div>
                  <div className="text-[10px] text-slate-600 font-semibold normal-case">
                    {consolidado.totalPostos} postos alocados
                  </div>
                </th>
              </tr>

              {/* SUB-HEADER CUSTO UNIT E TOTAL */}
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-300 text-[9px] uppercase tracking-wider">
                <th className="py-1 px-6 text-slate-400">Linha de Custo</th>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`subh-${c.id}`}>
                    <th className="py-1 px-3 text-right border-l border-slate-200 text-slate-500 min-w-[105px]">Custo Unit</th>
                    <th className="py-1 px-3 text-right bg-emerald-100/50 font-bold text-slate-700 min-w-[115px]">Total ({c.quantidade}x)</th>
                  </React.Fragment>
                ))}
                <th className="py-1 px-3 text-right border-l border-slate-300 bg-slate-100 text-slate-600 min-w-[110px]">Médio Unit</th>
                <th className="py-1 px-3 text-right bg-emerald-200/50 font-bold text-slate-900 min-w-[125px]">Total Geral</th>
              </tr>
            </thead>

            <tbody>
              {/* 1.1) Salário Base */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-semibold text-slate-800">1.1) Salário mensal (sem encargos)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`sal-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.salarioBase)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.salarioBaseTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.salarioBaseTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.salarioBaseTotal)}</td>
              </tr>

              {/* 1.2) Periculosidade */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-semibold text-slate-800">1.2) Periculosidade (30%)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`peric-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{c.periculosidade > 0 ? formatCurrency(c.periculosidade) : '-'}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{c.periculosidadeTotal > 0 ? formatCurrency(c.periculosidadeTotal) : '-'}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{consolidado.periculosidadeTotal > 0 ? formatCurrency(medio(consolidado.periculosidadeTotal)) : '-'}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{consolidado.periculosidadeTotal > 0 ? formatCurrency(consolidado.periculosidadeTotal) : '-'}</td>
              </tr>

              {/* 1.3) Insalubridade */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-semibold text-slate-800">1.3) Insalubridade</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`insalub-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{c.insalubridade > 0 ? formatCurrency(c.insalubridade) : '-'}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{c.insalubridadeTotal > 0 ? formatCurrency(c.insalubridadeTotal) : '-'}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{consolidado.insalubridadeTotal > 0 ? formatCurrency(medio(consolidado.insalubridadeTotal)) : '-'}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{consolidado.insalubridadeTotal > 0 ? formatCurrency(consolidado.insalubridadeTotal) : '-'}</td>
              </tr>

              {/* 1.4) Adicional Noturno */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-semibold text-slate-800">1.4) Adicional Noturno</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`noturno-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{c.noturno > 0 ? formatCurrency(c.noturno) : '-'}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{c.noturnoTotal > 0 ? formatCurrency(c.noturnoTotal) : '-'}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{consolidado.noturnoTotal > 0 ? formatCurrency(medio(consolidado.noturnoTotal)) : '-'}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{consolidado.noturnoTotal > 0 ? formatCurrency(consolidado.noturnoTotal) : '-'}</td>
              </tr>

              {/* 1.5) Intrajornada */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-semibold text-slate-800">1.5) Intrajornada</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`intra-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{c.intrajornada > 0 ? formatCurrency(c.intrajornada) : '-'}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{c.intrajornadaTotal > 0 ? formatCurrency(c.intrajornadaTotal) : '-'}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{consolidado.intrajornadaTotal > 0 ? formatCurrency(medio(consolidado.intrajornadaTotal)) : '-'}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{consolidado.intrajornadaTotal > 0 ? formatCurrency(consolidado.intrajornadaTotal) : '-'}</td>
              </tr>

              {/* 1.6) DSR */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-semibold text-slate-800">1.6) DSR sobre Adicionais</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`dsr-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{c.dsr > 0 ? formatCurrency(c.dsr) : '-'}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{c.dsrTotal > 0 ? formatCurrency(c.dsrTotal) : '-'}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{consolidado.dsrTotal > 0 ? formatCurrency(medio(consolidado.dsrTotal)) : '-'}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{consolidado.dsrTotal > 0 ? formatCurrency(consolidado.dsrTotal) : '-'}</td>
              </tr>

              {/* 1.7) Outros / Gratificações */}
              {consolidado.outrosIndenizatoriosTotal > 0 && (
                <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                  <td className="py-1.5 px-6 font-semibold text-slate-800">1.7) Outros Adicionais / Gratificações</td>
                  {colunasComposicao.map((c) => (
                    <React.Fragment key={`outros-remu-${c.id}`}>
                      <td className="py-1.5 px-3 text-right border-l border-slate-200">{c.outrosIndenizatorios > 0 ? formatCurrency(c.outrosIndenizatorios) : '-'}</td>
                      <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{c.outrosIndenizatoriosTotal > 0 ? formatCurrency(c.outrosIndenizatoriosTotal) : '-'}</td>
                    </React.Fragment>
                  ))}
                  <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.outrosIndenizatoriosTotal))}</td>
                  <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.outrosIndenizatoriosTotal)}</td>
                </tr>
              )}

              {/* Total Remuneração (Total Função no Extrato) */}
              <tr className="bg-[#3b8026] text-white font-bold border-y border-[#2d631d]">
                <td className="py-1.5 px-6 text-right">Total Remuneração</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`tot-remu-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-[#2d631d]">{formatCurrency(c.remuTotal)}</td>
                    <td className="py-1.5 px-3 text-right">{formatCurrency(c.remuTotalTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-[#2d631d]">{formatCurrency(medio(consolidado.remuTotalTotal))}</td>
                <td className="py-1.5 px-3 text-right font-extrabold">{formatCurrency(consolidado.remuTotalTotal)}</td>
              </tr>

              {/* 2) Encargos Sociais */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold">2) Encargos Sociais ({totalGeralEncargos.toFixed(2)}%)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`enc-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.encargos)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.encargosTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.encargosTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.encargosTotal)}</td>
              </tr>

              {/* 3) Outros Encargos se houver */}
              {consolidado.outrosBlocATotal > 0 && (
                <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                  <td className="py-1.5 px-6 font-bold">3) Outros Encargos Indenizatórios</td>
                  {colunasComposicao.map((c) => (
                    <React.Fragment key={`outros-enc-${c.id}`}>
                      <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.outrosBlocoA)}</td>
                      <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.outrosBlocATotal)}</td>
                    </React.Fragment>
                  ))}
                  <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.outrosBlocATotal))}</td>
                  <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.outrosBlocATotal)}</td>
                </tr>
              )}

              {/* Total Montante A */}
              <tr className="bg-[#1B4D3E] text-white font-bold border-y border-white">
                <td className="py-2.5 px-6 text-right uppercase tracking-wider">Total do Montante "A" (Bloco A)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`tot-ma-${c.id}`}>
                    <td className="py-2.5 px-3 text-right border-l border-white/20">{formatCurrency(c.blocoATotal)}</td>
                    <td className="py-2.5 px-3 text-right">{formatCurrency(c.blocoATotalTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-2.5 px-3 text-right border-l border-white/20">{formatCurrency(medio(consolidado.blocoATotalTotal))}</td>
                <td className="py-2.5 px-3 text-right font-extrabold">{formatCurrency(consolidado.blocoATotalTotal)}</td>
              </tr>

              {/* MONTANTE B - INSUMOS POR POSTO (UNIFORMES E EPIS) */}
              <tr className="bg-[#1B4D3E] text-white border-y-2 border-white/20">
                <th colSpan={totalCols} className="py-2 text-center uppercase tracking-widest font-bold">
                  Montante "B" — Insumos (Uniformes e EPI's por Posto)
                </th>
              </tr>

              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">1) Uniformes e EPI's</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`epi-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.uniformesEpis)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.uniformesEpisTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.uniformesEpisTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.uniformesEpisTotal)}</td>
              </tr>

              {/* Total Montante B */}
              <tr className="bg-[#1B4D3E] text-white font-bold border-y border-white">
                <td className="py-2.5 px-6 text-right uppercase tracking-wider">Total do Montante "B"</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`tot-mb-${c.id}`}>
                    <td className="py-2.5 px-3 text-right border-l border-white/20">{formatCurrency(c.uniformesEpis)}</td>
                    <td className="py-2.5 px-3 text-right">{formatCurrency(c.uniformesEpisTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-2.5 px-3 text-right border-l border-white/20">{formatCurrency(medio(consolidado.uniformesEpisTotal))}</td>
                <td className="py-2.5 px-3 text-right font-extrabold">{formatCurrency(consolidado.uniformesEpisTotal)}</td>
              </tr>

              {/* MONTANTE C - BENEFÍCIOS */}
              <tr className="bg-[#1B4D3E] text-white border-y-2 border-white/20">
                <th colSpan={totalCols} className="py-2 text-center uppercase tracking-widest font-bold">
                  Montante "C" — Custos Diversos e Benefícios
                </th>
              </tr>

              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">1) Vale Alimentação (Líquido)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`va-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.vaLiquido)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.vaLiquidoTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.vaLiquidoTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.vaLiquidoTotal)}</td>
              </tr>

              {consolidado.vaFeriasTotal > 0 && (
                <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                  <td className="py-1.5 px-6 font-bold text-slate-800">1.1) Vale Alimentação Sobre Férias</td>
                  {colunasComposicao.map((c) => (
                    <React.Fragment key={`va-ferias-${c.id}`}>
                      <td className="py-1.5 px-3 text-right border-l border-slate-200">{c.vaFerias > 0 ? formatCurrency(c.vaFerias) : '-'}</td>
                      <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{c.vaFeriasTotal > 0 ? formatCurrency(c.vaFeriasTotal) : '-'}</td>
                    </React.Fragment>
                  ))}
                  <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.vaFeriasTotal))}</td>
                  <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.vaFeriasTotal)}</td>
                </tr>
              )}

              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">2) Vale Transporte (Líquido)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`vt-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.vtLiquido)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.vtLiquidoTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.vtLiquidoTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.vtLiquidoTotal)}</td>
              </tr>

              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">3) Custos com Sindicatos</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`sindicato-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.sindicatoAssistencia)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.sindicatoAssistenciaTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.sindicatoAssistenciaTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.sindicatoAssistenciaTotal)}</td>
              </tr>

              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">4) Cesta Básica / Assiduidade</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`cesta-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.cestaBasica)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.cestaBasicaTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.cestaBasicaTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.cestaBasicaTotal)}</td>
              </tr>

              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">5) Exames Médicos</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`exames-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.exames)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.examesTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.examesTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.examesTotal)}</td>
              </tr>

              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">6) Reservas Técnicas</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`reserva-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.reservaTecnica)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.reservaTecnicaTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.reservaTecnicaTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.reservaTecnicaTotal)}</td>
              </tr>

              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">7) Manutenção Equipamentos</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`manut-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.manutencao)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.manutencaoTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.manutencaoTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.manutencaoTotal)}</td>
              </tr>

              {consolidado.outrosBeneficiosTotal > 0 && (
                <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                  <td className="py-1.5 px-6 font-bold text-slate-800">8) Outros Benefícios</td>
                  {colunasComposicao.map((c) => (
                    <React.Fragment key={`outros-ben-${c.id}`}>
                      <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.outrosBeneficios)}</td>
                      <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.outrosBeneficiosTotal)}</td>
                    </React.Fragment>
                  ))}
                  <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.outrosBeneficiosTotal))}</td>
                  <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.outrosBeneficiosTotal)}</td>
                </tr>
              )}

              {/* Total Montante C */}
              <tr className="bg-[#1B4D3E] text-white font-bold border-y border-white">
                <td className="py-2.5 px-6 text-right uppercase tracking-wider">Total do Montante "C"</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`tot-mc-${c.id}`}>
                    <td className="py-2.5 px-3 text-right border-l border-white/20">{formatCurrency(c.beneficiosTotal)}</td>
                    <td className="py-2.5 px-3 text-right">{formatCurrency(c.beneficiosTotalTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-2.5 px-3 text-right border-l border-white/20">{formatCurrency(medio(consolidado.beneficiosTotalTotal))}</td>
                <td className="py-2.5 px-3 text-right font-extrabold">{formatCurrency(consolidado.beneficiosTotalTotal)}</td>
              </tr>

              {/* CUSTO DIRETO TOTAL */}
              <tr className="bg-[#3b8026] text-white font-bold border-y border-[#2d631d]">
                <td className="py-2.5 px-6 text-right uppercase tracking-wider">Custo Direto Total da Mão de Obra (A+B+C)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`tot-cd-${c.id}`}>
                    <td className="py-2.5 px-3 text-right border-l border-[#2d631d] font-bold">{formatCurrency(c.custoDiretoUnit)}</td>
                    <td className="py-2.5 px-3 text-right font-bold">{formatCurrency(c.custoDiretoTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-2.5 px-3 text-right border-l border-[#2d631d] font-bold">{formatCurrency(medio(consolidado.custoDiretoTotal))}</td>
                <td className="py-2.5 px-3 text-right font-black">{formatCurrency(consolidado.custoDiretoTotal)}</td>
              </tr>

              {/* MONTANTE D - BDI */}
              <tr className="bg-[#1B4D3E] text-white border-y-2 border-white/20">
                <th colSpan={totalCols} className="py-2 text-center uppercase tracking-widest font-bold">
                  Montante "D" — BDI
                </th>
              </tr>

              {/* Administração */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">Administração ({proposta.premissas.taxaAdm.toFixed(2)}%)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`adm-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.admUnit)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.admTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.admTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.admTotal)}</td>
              </tr>

              {/* Lucro */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">Lucro ({proposta.premissas.margemLucro.toFixed(2)}%)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`lucro-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{formatCurrency(c.lucroUnit)}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{formatCurrency(c.lucroTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{formatCurrency(medio(consolidado.lucroTotal))}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{formatCurrency(consolidado.lucroTotal)}</td>
              </tr>

              {/* Comissão Vendedor */}
              <tr className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                <td className="py-1.5 px-6 font-bold text-slate-800">Comissão do Vendedor ({(proposta.premissas.comissaoVendedor || 0).toFixed(2)}%)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`comissao-${c.id}`}>
                    <td className="py-1.5 px-3 text-right border-l border-slate-200">{c.comissaoUnit > 0 ? formatCurrency(c.comissaoUnit) : '-'}</td>
                    <td className="py-1.5 px-3 text-right bg-emerald-100/50 font-semibold">{c.comissaoTotal > 0 ? formatCurrency(c.comissaoTotal) : '-'}</td>
                  </React.Fragment>
                ))}
                <td className="py-1.5 px-3 text-right border-l border-slate-300 bg-slate-50">{consolidado.comissaoTotal > 0 ? formatCurrency(medio(consolidado.comissaoTotal)) : '-'}</td>
                <td className="py-1.5 px-3 text-right bg-emerald-100/70 font-semibold">{consolidado.comissaoTotal > 0 ? formatCurrency(consolidado.comissaoTotal) : '-'}</td>
              </tr>

              {/* Total dos Montantes A+B+C+D */}
              <tr className="bg-[#599e41] text-white font-bold border-y border-[#488234]">
                <td className="py-2.5 px-6 text-right uppercase tracking-wider">Total dos Montantes "A+B+C+D"</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`sub-margens-${c.id}`}>
                    <td className="py-2.5 px-3 text-right border-l border-[#488234] font-bold">{formatCurrency(c.subtotalMargensUnit)}</td>
                    <td className="py-2.5 px-3 text-right font-bold">{formatCurrency(c.subtotalMargensTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-2.5 px-3 text-right border-l border-[#488234] font-bold">{formatCurrency(medio(consolidado.subtotalMargensTotal))}</td>
                <td className="py-2.5 px-3 text-right font-black">{formatCurrency(consolidado.subtotalMargensTotal)}</td>
              </tr>

              {/* Impostos */}
              <tr className="bg-[#8ec277] text-slate-900 border-b border-white">
                <td className="py-2 px-6 font-bold uppercase">Impostos ({totalTributos.toFixed(2)}%)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`imp-${c.id}`}>
                    <td className="py-2 px-3 text-right border-l border-white/30 font-bold">{formatCurrency(c.impostosUnit)}</td>
                    <td className="py-2 px-3 text-right font-bold">{formatCurrency(c.impostosTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-2 px-3 text-right border-l border-white/30 font-bold">{formatCurrency(medio(consolidado.impostosTotal))}</td>
                <td className="py-2 px-3 text-right font-black">{formatCurrency(consolidado.impostosTotal)}</td>
              </tr>

              {/* VALOR MENSAL DO POSTO (PREÇO UNITÁRIO) */}
              <tr className="bg-[#1B4D3E] text-white font-black border-t-4 border-white text-sm tracking-widest">
                <td className="py-4 px-6 text-right uppercase">Valor Mensal do Posto (Preço Unitário)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`pv-unit-${c.id}`}>
                    <td className="py-4 px-3 text-right border-l border-white/20 text-white font-black text-sm">{formatCurrency(c.precoVendaUnit)}</td>
                    <td className="py-4 px-3 text-right text-emerald-200/60 text-xs italic">-</td>
                  </React.Fragment>
                ))}
                <td className="py-4 px-3 text-right border-l border-white/20 text-white font-black text-sm">{formatCurrency(medio(consolidado.precoVendaTotal))}</td>
                <td className="py-4 px-3 text-right text-emerald-200/60 text-xs italic">-</td>
              </tr>

              {/* VALOR TOTAL MENSAL DA FUNÇÃO */}
              <tr className="bg-[#13382D] text-white font-black border-t border-white/20 text-sm tracking-widest">
                <td className="py-4 px-6 text-right uppercase">Valor Total Mensal da Função</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`pv-tot-${c.id}`}>
                    <td className="py-4 px-3 text-right border-l border-white/20 text-emerald-200/70 text-xs font-semibold">{c.quantidade}x posto(s)</td>
                    <td className="py-4 px-3 text-right text-white font-black text-sm">{formatCurrency(c.precoVendaTotal)}</td>
                  </React.Fragment>
                ))}
                <td className="py-4 px-3 text-right border-l border-white/20 text-emerald-200/70 text-xs font-semibold">{consolidado.totalPostos} postos</td>
                <td className="py-4 px-3 text-right text-white font-black text-sm">{formatCurrency(consolidado.precoVendaTotal)}</td>
              </tr>

              {/* VALOR TOTAL ANUAL DA FUNÇÃO (12 MESES) */}
              <tr className="bg-black text-white font-black border-t border-slate-800 text-xs tracking-widest uppercase">
                <td className="py-4 px-6 text-right">Valor Total Anual da Função (12 Meses)</td>
                {colunasComposicao.map((c) => (
                  <React.Fragment key={`pv-anual-${c.id}`}>
                    <td className="py-4 px-3 text-right border-l border-slate-800 text-slate-400 font-normal">{formatCurrency(c.precoVendaUnit * 12)}</td>
                    <td className="py-4 px-3 text-right text-white font-black">{formatCurrency(c.precoVendaAnual)}</td>
                  </React.Fragment>
                ))}
                <td className="py-4 px-3 text-right border-l border-slate-800 text-slate-400 font-normal">{formatCurrency(medio(consolidado.precoVendaAnual))}</td>
                <td className="py-4 px-3 text-right text-white font-black">{formatCurrency(consolidado.precoVendaAnual)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderInsumosTab = (tipo: 'detalheMateriais' | 'detalheMaquinas' | 'detalheDescartaveis', categorias: string[], titulo: string) => {
    const itens = proposta.insumos[tipo] || [];
    const total = proposta.insumos[tipo.replace('detalhe', '').toLowerCase()] || 0;

    return (
      <div className="bg-white border border-slate-300 rounded-md shadow-sm overflow-hidden">
        <div className="bg-[#1B4D3E] px-6 py-4 flex flex-wrap justify-between items-center gap-3 border-b border-[#13382D]">
          <h2 className="text-white text-sm font-bold uppercase tracking-wider flex items-center gap-2">
            <Box size={16} /> {titulo}
          </h2>
          <div className="flex items-center gap-4">
            <div className="text-white font-bold text-lg">
              Total Mensal: {formatCurrency(total)}
            </div>
            <button
              type="button"
              onClick={() => addEmptyInsumoRow(tipo)}
              className="bg-white hover:bg-emerald-50 text-[#1B4D3E] text-xs font-extrabold uppercase tracking-wider px-4 py-2 rounded-lg shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} /> Inserir Item
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-4 flex flex-wrap justify-between items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
            <p className="text-xs text-slate-600 font-medium">
              Clique em <strong>+ Inserir Item</strong> para criar uma linha na tabela e clique na <strong>🔍 Lupa</strong> do item para pesquisar no catálogo e consultar preços atualizados na Web.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openInsumoPicker(tipo, categorias, titulo, null)}
                className="text-[11px] bg-[#1B4D3E] hover:bg-[#13382D] text-white font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Search size={13} /> Buscar no Catálogo
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveProdutoTipo(tipo);
                  setShowNewProductModal(true);
                }}
                className="text-[11px] text-[#1B4D3E] font-bold uppercase tracking-wider hover:bg-emerald-100 transition-colors bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 cursor-pointer flex items-center gap-1"
              >
                <Plus size={13} /> Novo Produto
              </button>
            </div>
          </div>

          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                <th className="px-4 py-2.5 w-20">Cód.</th>
                <th className="px-4 py-2.5">Descrição do Item / Produto</th>
                <th className="px-4 py-2.5 w-44">Identificação / Vínculo</th>
                <th className="px-4 py-2.5 text-right">Preço Unit. / Cotação Web</th>
                <th className="px-4 py-2.5 text-center w-20">Qtd.</th>
                <th className="px-4 py-2.5 text-center w-24">Vida Útil (Meses)</th>
                <th className="px-4 py-2.5 text-right">Custo Mensal</th>
                <th className="px-4 py-2.5 text-center w-16">Ação</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const unidadesDisponiveis: string[] = Array.from(
                  new Set(
                    (proposta.equipe || [])
                      .map((p: any) => String(p.identificacao || '').trim())
                      .filter(Boolean)
                  )
                );
                return itens.map((item: any, idx: number) => (
                <tr key={`${item.id}-${idx}`} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-500 font-bold">{item.codigo || '-'}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Clique na lupa 🔍 ao lado para selecionar ou digite a descrição..."
                        className="flex-1 bg-white text-slate-800 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E]"
                        value={item.descricao || ''}
                        onChange={(e) => updateInsumoItem(tipo, item.id, 'descricao', e.target.value, idx)}
                      />
                      <button
                        type="button"
                        onClick={() => openInsumoPicker(tipo, categorias, titulo, item.id)}
                        className="px-3 py-1.5 bg-[#1B4D3E] hover:bg-[#13382D] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer shadow-xs"
                        title="Abrir Catálogo com Filtro e Pesquisa de Preço Web"
                      >
                        <Search size={13} />
                        <span className="hidden sm:inline">Buscar</span>
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      value={item.unidadeVinculada || ''}
                      onChange={(e) => updateInsumoItem(tipo, item.id, 'unidadeVinculada', e.target.value, idx)}
                      title="Vincule este item a uma Identificação/Unidade específica ou deixe Global"
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold outline-none focus:border-[#1B4D3E] ${
                        item.unidadeVinculada
                          ? 'bg-emerald-50/70 border-emerald-300 text-[#1B4D3E]'
                          : 'bg-white border-slate-300 text-slate-600'
                      }`}
                    >
                      <option value="">Global (Contrato)</option>
                      {unidadesDisponiveis.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                      {item.unidadeVinculada && !unidadesDisponiveis.includes(item.unidadeVinculada) && (
                        <option value={item.unidadeVinculada}>{item.unidadeVinculada}</option>
                      )}
                    </select>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <input 
                        type="number" 
                        step="0.01"
                        className="w-28 bg-white text-slate-800 border border-slate-300 rounded px-2 py-1 text-right font-bold outline-none focus:border-[#1B4D3E]"
                        value={item.precoUnitario}
                        onChange={(e) => updateInsumoItem(tipo, item.id, 'precoUnitario', (e.target.value === '' ? '' : Number(e.target.value)), idx)}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!item.descricao || !item.descricao.trim()) {
                            openInsumoPicker(tipo, categorias, titulo, item.id);
                          } else {
                            openInsumoWebQuote(tipo, item);
                          }
                        }}
                        className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-[#1B4D3E] border border-emerald-200 rounded text-[10px] font-black uppercase flex items-center gap-1 transition-all shrink-0 cursor-pointer"
                        title="Pesquisar Preço Mínimo, Médio e Ofertas na Web"
                      >
                        <Globe size={11} /> Cotar Web
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <input 
                      type="number" 
                      className="bg-white text-slate-800 border border-slate-300 rounded px-2 py-1 text-center font-bold outline-none focus:border-[#1B4D3E] mx-auto block"
                      value={item.quantidade}
                      onChange={(e) => updateInsumoItem(tipo, item.id, 'quantidade', (e.target.value === '' ? '' : Number(e.target.value)), idx)}
                      style={{ width: `${Math.max(3, String(item.quantidade || '').length) + 3}ch`, minWidth: '60px' }}
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <input 
                      type="number" 
                      className="bg-white text-slate-800 border border-slate-300 rounded px-2 py-1 text-center font-bold outline-none focus:border-[#1B4D3E] mx-auto block"
                      value={item.vidaUtil}
                      onChange={(e) => updateInsumoItem(tipo, item.id, 'vidaUtil', (e.target.value === '' ? '' : Number(e.target.value)), idx)}
                      style={{ width: `${Math.max(3, String(item.vidaUtil || '').length) + 3}ch`, minWidth: '60px' }}
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold text-[#1B4D3E] bg-emerald-50">
                    {formatCurrency(item.custoMensal)}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <button onClick={() => removeInsumoItem(tipo, item.id, idx)} className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ));
              })()}
              {itens.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-slate-400 italic">
                    Nenhum item adicionado. Clique em <strong>"+ Inserir Item"</strong> acima e use a <strong>🔍 Lupa</strong> para selecionar o produto.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderEncargoTable = (grupoNome: string, titulo: string, descricao: string, dados: Record<string, number>, setDados: any) => {
     return (
        <div className="bg-white border border-slate-300 rounded-md overflow-hidden mb-6">
           <div className="bg-[#1B4D3E] text-white font-bold uppercase text-xs py-2 px-4">{titulo}</div>
           <div className="bg-slate-50 text-slate-600 text-[11px] py-1 px-4 border-b border-slate-300">{descricao}</div>
           <table className="w-full text-left border-collapse text-xs">
              <tbody>
                 {Object.entries(dados).map(([key, val]) => (
                    <tr key={key} className="border-b border-slate-200 last:border-0 hover:bg-slate-50">
                       <td className="py-2 px-4 text-slate-700 font-bold uppercase text-[10px]">
                          {key === 'previdenciaSocial' ? 'INSS - PREVIDENCIA SOCIAL' : key.replace(/([A-Z])/g, ' $1').trim()}
                       </td>
                       <td className="py-2 px-4 text-right w-24">
                          <div className="flex items-center justify-end gap-1">
                             <input type="number" step="0.01" className="w-16 bg-white border border-slate-300 text-right font-medium text-slate-800 focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] outline-none rounded px-1 py-0.5" value={val} onChange={(e) => setDados({...dados, [key]: (e.target.value === '' ? '' : Number(e.target.value))})} />
                             <span className="text-slate-500">%</span>
                          </div>
                       </td>
                    </tr>
                 ))}
              </tbody>
              <tfoot>
                 <tr className="bg-emerald-100/50 text-[#1B4D3E] font-bold text-xs border-t border-slate-300">
                    <td className="py-2 px-4">Total {grupoNome}</td>
                    <td className="py-2 px-4 text-right">{sumGroup(dados).toFixed(2)}%</td>
                 </tr>
              </tfoot>
           </table>
        </div>
     );
  };

  if (loading) {
     return (
        <div className="flex min-h-screen bg-slate-50">
           <Sidebar />
           <main className="flex-1 flex items-center justify-center">
              <div className="text-[#1B4D3E] font-bold animate-pulse">Carregando Editor FPV...</div>
           </main>
        </div>
     );
  }

  return (
    <>
      <div className={`flex min-h-screen bg-slate-50 ${fpvExportMode ? 'print:hidden' : ''}`}>
      <Sidebar />
      <main className="flex-1 overflow-x-hidden p-8 flex flex-col items-center">
        
        {/* HEADER ENTERPRISE */}
        <header className="w-full max-w-7xl flex justify-between items-end mb-6 border-b border-slate-300 pb-4">
            <div className="flex flex-col">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleVoltar}
                  className="p-2 rounded-full hover:bg-slate-200 text-slate-700 transition-all active:scale-90 bg-white border border-slate-200 shadow-xs flex items-center justify-center shrink-0 cursor-pointer mr-1"
                  title="Voltar ao Dashboard"
                >
                  <ChevronLeft size={20} className="stroke-[3]" />
                </button>
                <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
                   FPV - Gestão de Formação de Preço de Vendas
                </h1>
                {id && versions.length > 1 && (
                  <div className="flex flex-col ml-4">
                    <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1">
                      <History size={16} className="text-slate-500 shrink-0" />
                      <select 
                        className="bg-transparent text-xs font-black text-slate-700 uppercase outline-none cursor-pointer"
                        value={versions.find(v => v.versao === proposta.versao)?.id || ''}
                        onChange={(e) => handleVersionChange(e.target.value)}
                      >
                        {versions.map((v) => (
                          <option key={v.id} value={v.id}>
                            Versão {v.versao} ({v.data})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div 
                      className="text-[9px] text-slate-400 mt-1 max-w-[280px] truncate hover:text-slate-700 hover:whitespace-normal transition-all font-semibold uppercase tracking-tighter"
                      title={versions.find(v => v.versao === proposta.versao)?.changelog || 'Sem descrição.'}
                    >
                      💡 {versions.find(v => v.versao === proposta.versao)?.changelog || 'Criação inicial da proposta'}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4 bell-header-spacing">
               {id && versions.length <= 1 && (
                 <span className="text-xs text-slate-500 bg-slate-200 px-3 py-1 rounded-full font-medium">Revisão {proposta.versao}</span>
               )}
               {!id && (
                 <span className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full font-medium">Nova Proposta</span>
               )}
               <div className="relative inline-block text-left">
                 <button 
                   type="button"
                   onClick={() => setShowFpvExportMenu(!showFpvExportMenu)}
                   className="bg-white border border-[#1B4D3E] hover:bg-emerald-50 text-[#1B4D3E] text-sm font-semibold py-2 px-4 rounded shadow-sm transition-all flex items-center gap-2 cursor-pointer"
                   title="Exportar FPV em PDF (Completo ou por Tela)"
                 >
                   <FileDown size={16} />
                   <span>Exportar FPV</span>
                   <ChevronDown size={14} className={`transition-transform ${showFpvExportMenu ? 'rotate-180' : ''}`} />
                 </button>

                 {showFpvExportMenu && (
                   <div className="origin-top-right absolute right-0 mt-1.5 w-64 rounded-xl shadow-2xl bg-white border border-slate-200 divide-y divide-slate-100 z-50 animate-in fade-in zoom-in-95">
                     <div className="p-2">
                       <button
                         type="button"
                         onClick={() => {
                           setShowFpvExportMenu(false);
                           handleExportFpv('ALL');
                         }}
                         className="w-full text-left px-3 py-2 text-xs font-bold text-slate-800 hover:bg-emerald-50 hover:text-[#1B4D3E] rounded-lg transition-colors flex items-center gap-2.5 cursor-pointer"
                       >
                         <span className="p-1.5 bg-emerald-100 text-[#1B4D3E] rounded">
                           <FileText size={15} />
                         </span>
                         <div>
                           <div className="font-bold">FPV Completo</div>
                           <div className="text-[10px] text-slate-400 font-normal">Todas as telas técnicas em A4 (sem DRE)</div>
                         </div>
                       </button>
                     </div>
                     <div className="p-2">
                       <button
                         type="button"
                         onClick={() => {
                           setShowFpvExportMenu(false);
                           handleExportFpv(activeTab);
                         }}
                         className="w-full text-left px-3 py-2 text-xs font-bold text-slate-800 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors flex items-center gap-2.5 cursor-pointer"
                       >
                         <span className="p-1.5 bg-blue-100 text-blue-700 rounded">
                           <Printer size={15} />
                         </span>
                         <div>
                           <div className="font-bold">Exportar Apenas Esta Tela</div>
                           <div className="text-[10px] text-slate-400 font-normal">
                             Somente {TABS.find(t => t.id === activeTab)?.label || activeTab}
                           </div>
                         </div>
                       </button>
                     </div>
                   </div>
                 )}
               </div>
               <button 
                 onClick={handleCalcularProposta}
                 disabled={loading}
                 className="border border-[#1B4D3E] text-[#1B4D3E] hover:bg-emerald-50/30 bg-white text-sm font-semibold py-2 px-4 rounded shadow-sm transition-all duration-200 flex items-center gap-2 disabled:opacity-50"
               >
                  <Calculator size={16} /> Calcular Proposta
               </button>
               <button 
                 onClick={handleSave}
                 disabled={saving}
                 className="bg-[#1B4D3E] hover:bg-[#13382D] text-white text-sm font-semibold py-2 px-6 rounded shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50"
               >
                  <Save size={16} /> {saving ? 'Salvando...' : 'Salvar FPV'}
               </button>
            </div>
        </header>

        {/* NAVEGAÇÃO POR ABAS - ESTILO MULTI-LINHA PARA EVITAR SCROLL */}
        {activeTab !== 'comercial' && (
           <div className="w-full max-w-7xl mb-8 border-b border-slate-200">
              <nav className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pb-2">
                 {TABS.filter(tab => {
                    if (proposta.cliente.tipoProposta === 'SPOT' && (tab.id === 'dre' || tab.id === 'encargos')) {
                       return false;
                    }
                    return true;
                 }).map((tab) => {
                    let label = tab.label;
                    if (proposta.cliente.tipoProposta === 'SPOT' && tab.id === 'quadro') {
                       label = '4. Serviços';
                    }
                    return (
                       <button 
                          key={tab.id} 
                          onClick={() => {
                             if (tab.id !== 'dados' && (!proposta.cliente.segmento || proposta.cliente.segmento === 'Sem Segmento')) {
                                showAlert('Por favor, selecione o Segmento do Cliente antes de avançar.', 'warning', 'Atenção');
                                return;
                             }
                             setActiveTab(tab.id);
                             if (tab.id === "historico") {
                                carregarHistorico();
                             }
                          }} 
                          className={`
                             whitespace-nowrap py-3 px-1 border-b-2 font-bold text-xs uppercase tracking-widest flex items-center gap-2 transition-all duration-200
                             ${activeTab === tab.id 
                                ? 'border-[#1B4D3E] text-[#1B4D3E] scale-105 opacity-100' 
                                : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 opacity-100'}
                          `}
                       >
                          <tab.icon size={14} className={activeTab === tab.id ? 'text-[#1B4D3E]' : 'text-slate-400'} /> 
                          {label}
                       </button>
                    );
                 })}
              </nav>

           </div>
        )}

        {/* ÁREA DE CONTEÚDO */}
        <div className="w-full max-w-7xl min-h-[600px]">
           
           {/* ABA 1: CLIENTE (Layout Profissional) */}
           {activeTab === 'dados' && (
              <div className="bg-white border border-slate-300 rounded-md shadow-sm">
                 <div className="bg-[#1B4D3E] px-6 py-3 border-b border-[#13382D] rounded-t-md">
                    <h2 className="text-white text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                       <FileText size={16} /> Identificação do Projeto
                    </h2>
                 </div>
                 <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                     <div className="space-y-2 md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">Modalidade da Proposta</label>
                        <div className="flex gap-4 p-1 bg-slate-200/60 rounded-xl max-w-lg">
                           <button
                              type="button"
                              onClick={() => {
                                 const updatedEquipe = proposta.equipe.map((p: any) => ({
                                    ...p,
                                    tipoItem: 'POSTO_FIXO'
                                 }));
                                 setProposta({
                                    ...proposta,
                                    cliente: { ...proposta.cliente, tipoProposta: 'RECORRENTE' },
                                    equipe: updatedEquipe
                                 });
                              }}
                              className={`flex-1 text-center py-2.5 text-xs font-black rounded-lg uppercase tracking-wide transition-all ${proposta.cliente.tipoProposta !== 'SPOT' ? 'bg-[#1B4D3E] text-white shadow-md' : 'text-slate-600 hover:text-slate-900'}`}
                           >
                              💼 CLT Recorrente
                           </button>
                           <button
                              type="button"
                              onClick={() => {
                                 const totalEqQtd = proposta.equipe.reduce((acc: number, x: any) => acc + (Number(x.quantidade) || 0), 0) || 1;
                                 const updatedEquipe = proposta.equipe.map((p: any) => {
                                    const resolved = resolveSpotItemPricing(p, {
                                       ccts,
                                       equipesTecnicas: equipesTecnicasDb,
                                       sindicatoId: proposta.cliente?.sindicatoId || '',
                                       encargos: proposta.encargos,
                                       reservaTecnicaPct: proposta.premissas?.reservaTecnicaPct || 0,
                                       manutencaoPct: proposta.premissas?.manutencaoPct || 0,
                                       maquinas: Number(proposta.insumos?.maquinas) || 0,
                                       totalEquipeQtd: totalEqQtd
                                    });
                                    return {
                                       ...p,
                                       tipoItem: 'SPOT',
                                       quantidadeDemanda: resolved.quantidadeDemanda,
                                       unidadeMedida: resolved.unidadeMedida,
                                       precoUnitarioDemanda: resolved.precoUnitarioDemanda,
                                       cctBase: resolved.cctBase,
                                       ativosConfig: resolved.ativosConfig
                                    };
                                 });
                                 setProposta({
                                    ...proposta,
                                    cliente: { ...proposta.cliente, tipoProposta: 'SPOT' },
                                    equipe: updatedEquipe
                                 });
                              }}
                              className={`flex-1 text-center py-2.5 text-xs font-black rounded-lg uppercase tracking-wide transition-all ${proposta.cliente.tipoProposta === 'SPOT' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:text-slate-900'}`}
                           >
                              ⚡ Serviços SPOT
                           </button>
                        </div>
                        <p className="text-[10px] text-slate-400 font-semibold uppercase">
                           {proposta.cliente.tipoProposta === 'SPOT' 
                              ? '⚡ Módulo Spot ativo: serviços por diária/hora, sem jornadas CLT complexas, DRE desativado.' 
                              : '💼 Módulo Recorrente ativo: escalas CLT, encargos completos de convenção coletiva (CCT) e DRE do projeto.'
                           }
                        </p>
                     </div>

                     {/* EMPRESA EMISSORA E ENQUADRAMENTO TRIBUTÁRIO */}
                     <div className="space-y-2 md:col-span-2 bg-emerald-50/40 p-4 rounded-xl border border-emerald-200/70">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                           <label className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Briefcase size={14} className="text-[#1B4D3E]" /> Empresa Emissora (CNPJ de Faturamento & Enquadramento Tributário)
                           </label>
                           <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-[#1B4D3E] text-white">
                              {getRegimeShortLabel(proposta.premissas?.regimeTributario || 'LUCRO_REAL')} •{' '}
                              {MODOS_TRIBUTARIOS.find(m => m.id === (proposta.premissas?.modoTributario || 'ATUAL'))?.shortLabel || 'PIS / COFINS / ISS'}
                           </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                           <select
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm font-bold text-slate-800 outline-none focus:border-[#1B4D3E]"
                              value={proposta.premissas?.empresaEmissoraId || selectedEmpresaId || ''}
                              onChange={(e) => handleSelectEmpresaEmissora(e.target.value)}
                           >
                              <option value="">-- Selecione a Empresa Emissora desta FPV --</option>
                              {empresasEmissoras.map((emp: any) => (
                                 <option key={emp.id} value={emp.id}>
                                    {emp.nomeFantasia} {emp.cnpj ? `(${emp.cnpj})` : ''} — [{getRegimeShortLabel(emp.regimeTributario)}]
                                 </option>
                              ))}
                           </select>
                           <p className="text-[11px] text-slate-600 leading-snug">
                              Ao selecionar a empresa emissora, o sistema aplica automaticamente seu <strong>Enquadramento Tributário</strong> (Simples Normal, Simples Híbrido, Lucro Presumido ou Lucro Real) na aba <strong>2. Taxas e Tributos</strong> e ajusta o <strong>Grupo A (Encargos CLT)</strong>.
                           </p>
                        </div>
                     </div>

                    <div className="space-y-1 relative">
                       
                       <div className="flex justify-between items-center">
                          <label className="text-xs font-semibold text-slate-700">Cliente (Buscar Cadastrado)</label>
                          <button 
                             onClick={() => setShowNewClientModal(true)}
                             className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider hover:text-emerald-800 transition-colors bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200"
                          >
                             + Novo Cliente
                          </button>
                       </div>

                       <input 
                          type="text" 
                          placeholder="Digite para buscar..."
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E]" 
                          value={proposta.cliente.cliente} 
                          onChange={(e) => {
                             setProposta({...proposta, cliente: {...proposta.cliente, cliente: e.target.value}});
                             setShowClientDropdown(true);
                          }}
                          onFocus={() => setShowClientDropdown(true)}
                          onBlur={() => setTimeout(() => setShowClientDropdown(false), 200)}
                       />
                       {showClientDropdown && (
                          <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                             {clientesList.filter((c: any) => c.nomeFantasia.toLowerCase().includes(proposta.cliente.cliente.toLowerCase())).map((c: any) => (
                                <div 
                                   key={c.id} 
                                   className="px-4 py-2 hover:bg-emerald-50 cursor-pointer text-sm font-medium text-slate-700"
                                   onClick={() => {
                                       setProposta({
                                          ...proposta, 
                                          cliente: {
                                             ...proposta.cliente, 
                                             cliente: c.nomeFantasia,
                                             codigo: c.codigo || '',
                                             razaoSocial: c.razaoSocial || '',
                                             cnpj: c.cnpj || '',
                                             cidade: c.cidade || '',
                                             email: c.email || '',
                                             celular: c.whatsapp || '',
                                             contato: c.contato || '',
                                             contatoCargo: c.contatoCargo || '',
                                             segmento: c.segmento || ''
                                          }
                                       });
                                       setShowClientDropdown(false);
                                    }}
                                >
                                   {c.nomeFantasia} <span className="text-xs text-slate-400">({c.cnpj})</span>
                                </div>
                             ))}
                             {clientesList.filter((c: any) => c.nomeFantasia.toLowerCase().includes(proposta.cliente.cliente.toLowerCase())).length === 0 && (
                                <div className="px-4 py-2 text-sm text-slate-500 italic">Nenhum cliente encontrado</div>
                             )}
                          </div>
                       )}
                    </div>
                    
                    <div className="space-y-1">
                       <label className="text-xs font-semibold text-slate-700">Cidade Base</label>
                       <input type="text" className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E]" value={proposta.cliente.cidade} onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, cidade: e.target.value}})} />
                    </div>

                    <div className="space-y-1">
                       <label className="text-xs font-semibold text-slate-700">Data de Elaboração</label>
                       <input type="date" className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E]" value={proposta.cliente.dataElaboracao} onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, dataElaboracao: e.target.value}})} />
                    </div>

                     <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                          Nº da Proposta
                          <span className="text-[9px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase">Auto</span>
                        </label>
                        <input 
                          type="text" 
                          readOnly 
                          className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded text-sm text-slate-600 font-bold outline-none cursor-default select-all" 
                          value={proposta.cliente.numeroProposta || (proposta.id ? '' : 'Gerado ao salvar')} 
                          placeholder="Gerado ao salvar"
                        />
                     </div>

                     <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                          Revisão
                          <span className="text-[9px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase">Auto</span>
                        </label>
                        <input 
                          type="text" 
                          readOnly
                          className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded text-sm text-slate-600 font-bold outline-none cursor-default" 
                          value={proposta.id ? `R${String(proposta.versao).padStart(2, '0')}` : 'R01 (ao salvar)'} 
                        />
                     </div>

                     <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700">Sindicato / Regra Técnica</label>
                        <SearchableSelect
                           value={proposta.cliente.sindicatoId || ''}
                           onChange={(val) => setProposta({...proposta, cliente: {...proposta.cliente, sindicatoId: val}})}
                           placeholder="Selecione o Sindicato..."
                           searchPlaceholder="Filtrar sindicato por nome ou UF..."
                           options={ccts.map((c: any) => ({
                              value: c.id,
                              label: `${c.nome} (${c.uf})`,
                              badge: c.uf,
                              keywords: [c.nome, c.uf, c.codigoSindicato || '']
                           }))}
                        />
                     </div>

                    <div className="space-y-1">
                       <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-slate-700">Tipo dos Serviços</label>
                          <button onClick={() => setShowNewTipoModal(true)} className="text-[10px] bg-emerald-100 hover:bg-emerald-200 text-emerald-700 font-bold px-2 py-0.5 rounded transition-colors flex items-center gap-1"><Plus size={12}/> Novo</button>
                       </div>
                       <SearchableSelect
                          value={proposta.cliente.tipoServicos || ''}
                          onChange={(val) => setProposta({...proposta, cliente: {...proposta.cliente, tipoServicos: val}})}
                          placeholder="Selecione o Tipo..."
                          searchPlaceholder="Filtrar tipo de serviço..."
                          options={tiposServico.map((t: any) => ({
                             value: t.nome,
                             label: t.nome,
                             keywords: [t.nome]
                          }))}
                       />
                    </div>

                    <div className="space-y-1">
                       <label className="text-xs font-semibold text-slate-700">Contato / Responsável</label>
                       <input type="text" className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E]" value={proposta.cliente.contato} onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, contato: e.target.value}})} />
                    </div>

                    <div className="space-y-1">
                       <label className="text-xs font-semibold text-slate-700">Cargo do Contato</label>
                       <input type="text" className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E]" value={proposta.cliente.contatoCargo || ''} onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, contatoCargo: e.target.value}})} />
                    </div>

                    <div className="space-y-1">
                       <label className="text-xs font-semibold text-slate-700">Celular / WhatsApp</label>
                       <input type="text" className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E]" value={proposta.cliente.celular} onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, celular: e.target.value}})} />
                    </div>

                    <div className="space-y-1">
                       <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-slate-700">Segmento do Cliente</label>
                          <button onClick={() => setShowNewSegmentoModal(true)} className="text-[10px] bg-emerald-100 hover:bg-emerald-200 text-emerald-700 font-bold px-2 py-0.5 rounded transition-colors flex items-center gap-1"><Plus size={12}/> Novo</button>
                       </div>
                       <SearchableSelect
                          value={proposta.cliente.segmento || ''}
                          onChange={(val) => setProposta({...proposta, cliente: {...proposta.cliente, segmento: val}})}
                          placeholder="Selecione o Segmento..."
                          searchPlaceholder="Filtrar segmento..."
                          options={segmentos.map((s: any) => ({
                             value: s.nome,
                             label: s.nome,
                             keywords: [s.nome]
                          }))}
                       />
                    </div>

                    <div className="md:col-span-2 space-y-1">
                       <label className="text-xs font-semibold text-slate-700">E-mail Comercial</label>
                       <input type="email" className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E]" value={proposta.cliente.email} onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, email: e.target.value}})} />
                    </div>

                    <div className="md:col-span-2 space-y-1.5">
                       <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-semibold text-slate-700">Objeto da Proposta</label>
                          <div className="flex items-center gap-2">
                             {backupObjetoAntesIa !== null && (
                                <button
                                   type="button"
                                   onClick={() => {
                                      setProposta((prev: any) => ({ ...prev, cliente: { ...prev.cliente, objetoProposta: backupObjetoAntesIa } }));
                                      setBackupObjetoAntesIa(null);
                                   }}
                                   className="px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer"
                                >
                                   Desfazer IA
                                </button>
                             )}
                             <button
                                type="button"
                                disabled={loadingIaObjeto}
                                onClick={async () => {
                                   const htmlAtual = proposta.cliente.objetoProposta || '';
                                   const textoPlano = stripHtmlToText(htmlAtual);
                                   if (textoPlano.trim().length < 5) {
                                      setErroIaObjeto('Escreva pelo menos um resumo do serviço antes de clicar em melhorar com IA.');
                                      return;
                                   }
                                   setErroIaObjeto(null);
                                   setLoadingIaObjeto(true);
                                   try {
                                      const emp = empresasEmissoras.find((e) => e.id === selectedEmpresaId) || empresasEmissoras[0];
                                      const res = await melhorarTextoCartaIA(textoPlano, 'texto', {
                                         cliente: proposta.cliente.cliente || proposta.cliente.razaoSocial || '',
                                         empresa: emp?.nomeFantasia || '',
                                         referencia: proposta.cliente.tipoServicos || '',
                                      });
                                      if (res.success && res.html) {
                                         setBackupObjetoAntesIa(htmlAtual);
                                         setProposta((prev: any) => ({ ...prev, cliente: { ...prev.cliente, objetoProposta: res.html } }));
                                      } else {
                                         setErroIaObjeto(res.error || 'Não foi possível melhorar o texto agora.');
                                      }
                                   } catch {
                                      setErroIaObjeto('Erro de conexão ao consultar a IA.');
                                   } finally {
                                      setLoadingIaObjeto(false);
                                   }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-gradient-to-r from-[#1B4D3E] to-emerald-600 hover:from-[#143d31] hover:to-emerald-700 text-white text-[11px] font-bold shadow-sm transition-all disabled:opacity-60 cursor-pointer"
                             >
                                <Sparkles size={12} />
                                {loadingIaObjeto ? 'Melhorando com IA...' : 'Melhorar texto com IA'}
                             </button>
                          </div>
                       </div>
                       {erroIaObjeto && (
                          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                             {erroIaObjeto}
                          </p>
                       )}
                       <RichTextField
                          value={proposta.cliente.objetoProposta || ''}
                          onChange={(html) => setProposta({...proposta, cliente: {...proposta.cliente, objetoProposta: html}})}
                          placeholder="Descreva detalhadamente o objeto da proposta (use a barra acima para formatar fonte, tamanho, cores, alinhamento, marcadores, numeração e recuo de parágrafo)..."
                          minHeight={200}
                       />
                    </div>

                    <div className="md:col-span-2 flex items-center gap-2 pt-2 pb-1">
                       <input 
                          type="checkbox" 
                          id="hasEscopoTecnico"
                          className="w-4 h-4 text-[#1B4D3E] border-slate-300 rounded focus:ring-[#1B4D3E] cursor-pointer"
                          checked={proposta.cliente.hasEscopoTecnico || false}
                          onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, hasEscopoTecnico: e.target.checked}})}
                       />
                       <label htmlFor="hasEscopoTecnico" className="text-xs font-bold text-slate-700 cursor-pointer select-none">
                          📋 Incluir Escopo Técnico na Proposta
                       </label>
                    </div>

                    {proposta.cliente.hasEscopoTecnico && (
                       <div className="md:col-span-2 space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700">Detalhamento do Escopo Técnico</label>
                          <RichTextField
                             value={proposta.cliente.escopoTecnico || ''}
                             onChange={(html) => setProposta({...proposta, cliente: {...proposta.cliente, escopoTecnico: html}})}
                             placeholder="Descreva aqui de forma detalhada o escopo técnico a ser executado..."
                             minHeight={200}
                          />
                       </div>
                    )}

                    {/* ITENS INCLUSOS E EXCLUSOS (Aba 1) */}
                    <div className="md:col-span-2 space-y-4 pt-6 mt-4 border-t border-slate-200">
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Itens Inclusos e Exclusos</h3>
                                <p className="text-xs text-slate-500 mt-1">Configure os itens que farão parte do escopo desta proposta.</p>
                            </div>
                            <button
                                type="button"
                                className="px-4 py-2 bg-[#1B4D3E] hover:bg-[#13382d] text-white font-bold text-[10px] uppercase tracking-wider rounded transition-all active:scale-95 shadow-sm cursor-pointer"
                                onClick={() => {
                                   const newId = String(Date.now());
                                   const newItem = { id: newId, descricao: 'Novo Item', incluso: true };
                                   const newList = [...(proposta.itensInclusosExcluidos || []), newItem];
                                   setProposta({ ...proposta, itensInclusosExcluidos: newList });
                                }}
                             >
                                ➕ Novo Item
                             </button>
                        </div>
                        
                        <div className="overflow-hidden border border-slate-200 rounded-lg">
                           <table className="w-full text-left border-collapse">
                              <thead>
                                 <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                                    <th className="px-4 py-3 w-16 text-center">Item</th>
                                    <th className="px-4 py-3">Descrição</th>
                                    <th className="px-4 py-3 text-center w-28">Incluso?</th>
                                    <th className="px-4 py-3 text-center w-16">Ação</th>
                                 </tr>
                              </thead>
                              <tbody>
                                 {(proposta.itensInclusosExcluidos || []).map((p: any, idx: number) => (
                                    <tr key={p.id || idx} className="border-b border-slate-100 hover:bg-slate-50/50 bg-white">
                                       <td className="px-4 py-3 text-center text-xs font-bold text-slate-400">
                                          {String(idx + 1).padStart(2, '0')}
                                       </td>
                                       <td className="px-4 py-3">
                                          <input 
                                             type="text" 
                                             className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 outline-none focus:border-[#1B4D3E] font-medium"
                                             value={p.descricao || ''}
                                             onChange={(e) => {
                                                const newList = proposta.itensInclusosExcluidos.map((item: any) => 
                                                   item.id === p.id ? { ...item, descricao: e.target.value } : item
                                                );
                                                setProposta({ ...proposta, itensInclusosExcluidos: newList });
                                             }}
                                          />
                                       </td>
                                       <td className="px-4 py-3 text-center">
                                          <input 
                                             type="checkbox" 
                                             className="w-4 h-4 text-[#1B4D3E] focus:ring-[#1B4D3E] border-slate-300 rounded cursor-pointer"
                                             checked={!!p.incluso}
                                             onChange={(e) => {
                                                const newList = proposta.itensInclusosExcluidos.map((item: any) => 
                                                   item.id === p.id ? { ...item, incluso: e.target.checked } : item
                                                );
                                                setProposta({ ...proposta, itensInclusosExcluidos: newList });
                                             }}
                                          />
                                       </td>
                                       <td className="px-4 py-3 text-center">
                                          <button
                                             type="button"
                                             className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-all cursor-pointer"
                                             onClick={() => {
                                                const newList = proposta.itensInclusosExcluidos.filter((item: any) => item.id !== p.id);
                                                setProposta({ ...proposta, itensInclusosExcluidos: newList });
                                             }}
                                          >
                                             <Trash2 size={16} />
                                          </button>
                                       </td>
                                    </tr>
                                 ))}
                              </tbody>
                           </table>
                        </div>
                    </div>
                 </div>
              </div>
           )}

           {/* ABA 2: TAXAS E TRIBUTOS */}
           {activeTab === 'premissas' && (
              <div className="space-y-6">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-md border border-slate-300 shadow-sm flex flex-col gap-2">
                       <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Taxa Administrativa (%)</label>
                       <input
                          type="number"
                          step="0.01"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-lg font-bold text-slate-800 outline-none focus:border-[#1B4D3E]"
                          value={proposta.premissas.taxaAdm}
                          onChange={(e) => {
                             loadedSnapshotRef.current = null;
                             const val = e.target.value === '' ? '' : Number(e.target.value);
                             setProposta({ ...proposta, premissas: { ...proposta.premissas, taxaAdm: val } });
                          }}
                       />
                    </div>
                    <div className="bg-white p-6 rounded-md border border-slate-300 shadow-sm flex flex-col gap-2">
                       <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Margem de Lucro Líquida (%)</label>
                       <input
                          type="number"
                          step="0.01"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-lg font-bold text-slate-800 outline-none focus:border-[#1B4D3E]"
                          value={proposta.premissas.margemLucro}
                          onChange={(e) => {
                             loadedSnapshotRef.current = null;
                             const val = e.target.value === '' ? '' : Number(e.target.value);
                             const reg = (proposta.premissas?.regimeTributario || 'LUCRO_REAL') as RegimeTributario;
                             const nextT = applyAutoLucroRealToTributos(
                                proposta.premissas?.tributos || [],
                                reg,
                                Number(val) || 0,
                                Number(proposta.premissas?.comissaoVendedor) || 0
                             );
                             setDreTaxPercent(
                                computeEffectiveDreTaxPct({
                                   tributos: nextT,
                                   regime: reg,
                                   margemLucroPct: Number(val) || 0,
                                   comissaoPct: Number(proposta.premissas?.comissaoVendedor) || 0,
                                })
                             );
                             setProposta({
                                ...proposta,
                                premissas: { ...proposta.premissas, margemLucro: val, tributos: nextT },
                             });
                          }}
                       />
                    </div>
                    <div className="bg-white p-6 rounded-md border border-slate-300 shadow-sm flex flex-col gap-2">
                        <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Comissão do Vendedor (%)</label>
                        <input
                           type="number"
                           step="0.01"
                           className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-lg font-bold text-slate-800 outline-none focus:border-[#1B4D3E]"
                           value={proposta.premissas.comissaoVendedor ?? 0}
                           onChange={(e) => {
                              loadedSnapshotRef.current = null;
                              const val = e.target.value === '' ? '' : Number(e.target.value);
                              const reg = (proposta.premissas?.regimeTributario || 'LUCRO_REAL') as RegimeTributario;
                              const nextT = applyAutoLucroRealToTributos(
                                 proposta.premissas?.tributos || [],
                                 reg,
                                 Number(proposta.premissas?.margemLucro) || 0,
                                 Number(val) || 0
                              );
                              setDreTaxPercent(
                                 computeEffectiveDreTaxPct({
                                    tributos: nextT,
                                    regime: reg,
                                    margemLucroPct: Number(proposta.premissas?.margemLucro) || 0,
                                    comissaoPct: Number(val) || 0,
                                 })
                              );
                              setProposta({
                                 ...proposta,
                                 premissas: { ...proposta.premissas, comissaoVendedor: val, tributos: nextT },
                              });
                           }}
                        />
                     </div>
                 </div>

                 <div className="bg-white border border-slate-300 rounded-md shadow-sm overflow-hidden">
                    <div className="bg-slate-50 border-b border-slate-300 px-6 py-4">
                       <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                          <div>
                             <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Enquadramento Tributário & Reforma Tributária (IBS / CBS)</h3>
                             <p className="text-xs text-slate-500 mt-0.5">
                                CBS e IBS calculados por fora retirando o ISS da base (LC 214/2025, art. 12, § 2º). No Lucro Real, IRPJ (25%) e CSLL (9%) são calculados sobre o lucro operacional (34%) e convertidos automaticamente para o Extrato.
                             </p>
                          </div>
                          <button onClick={addTributo} className="bg-[#1B4D3E] hover:bg-[#13382D] text-white px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1 shadow-sm"><Plus size={14}/> Nova Linha de Imposto</button>
                       </div>

                       {/* Seletor dos 4 Regimes Tributários */}
                       <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
                          {REGIMES_TRIBUTARIOS.map((reg) => {
                             const isSelected = (proposta.premissas?.regimeTributario || 'LUCRO_REAL') === reg.id;
                             return (
                                <button
                                   key={reg.id}
                                   type="button"
                                   onClick={() =>
                                      handleChangeRegimeOrModo(
                                         reg.id,
                                         (proposta.premissas?.modoTributario || 'ATUAL') as ModoTributario
                                      )
                                   }
                                   className={`text-left p-3 rounded-lg border transition-all ${
                                      isSelected
                                         ? 'bg-[#1B4D3E]/10 border-[#1B4D3E] ring-1 ring-[#1B4D3E]'
                                         : 'bg-white border-slate-200 hover:border-slate-300'
                                   }`}
                                >
                                   <div className="flex items-center justify-between mb-1">
                                      <span className={`text-xs font-black uppercase ${isSelected ? 'text-[#1B4D3E]' : 'text-slate-700'}`}>
                                         {reg.shortLabel}
                                      </span>
                                      {isSelected && <Check size={14} className="text-[#1B4D3E]" />}
                                   </div>
                                   <p className="text-[10px] text-slate-500 leading-tight">{reg.descricao}</p>
                                </button>
                             );
                          })}
                       </div>

                       {/* Seletor de Anexo III vs Anexo IV quando for Simples ou Simples Híbrido */}
                       {((proposta.premissas?.regimeTributario === 'SIMPLES_NORMAL' ||
                          proposta.premissas?.regimeTributario === 'SIMPLES_HIBRIDO')) && (
                          <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 mb-4">
                             <div className="text-[11px] font-extrabold text-[#1B4D3E] uppercase tracking-wider mb-2">
                                Anexo de Faturamento do Simples Nacional (Parametriza DAS e Encargos Sociais CLT):
                             </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {ANEXOS_SIMPLES.map((anx) => {
                                   const currentAnx = (proposta.premissas?.anexoSimples || 'ANEXO_IV') as AnexoSimples;
                                   const isAnxSelected = currentAnx === anx.id;
                                   return (
                                      <button
                                         key={anx.id}
                                         type="button"
                                         onClick={() =>
                                            handleChangeRegimeOrModo(
                                               (proposta.premissas?.regimeTributario || 'SIMPLES_NORMAL') as RegimeTributario,
                                               (proposta.premissas?.modoTributario || 'ATUAL') as ModoTributario,
                                               undefined,
                                               undefined,
                                               anx.id
                                            )
                                         }
                                         className={`text-left p-3 rounded-lg border transition-all ${
                                            isAnxSelected
                                               ? 'bg-white border-[#1B4D3E] ring-2 ring-[#1B4D3E]/30 shadow-xs'
                                               : 'bg-white/70 border-emerald-200 hover:border-emerald-400'
                                         }`}
                                      >
                                         <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-black text-[#1B4D3E]">{anx.label}</span>
                                            {isAnxSelected && <Check size={14} className="text-[#1B4D3E]" />}
                                         </div>
                                         <p className="text-[10px] text-slate-600 leading-tight">{anx.descricao}</p>
                                      </button>
                                   );
                                })}
                             </div>
                          </div>
                       )}

                       {/* Seletor de Transição PIS/COFINS -> IBS/CBS */}
                       <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                             Modelo de Tributos s/ Faturamento:
                          </span>
                          <div className="flex flex-wrap gap-2">
                             {MODOS_TRIBUTARIOS.map((m) => {
                                const isActiveModo = (proposta.premissas?.modoTributario || 'ATUAL') === m.id;
                                return (
                                   <button
                                      key={m.id}
                                      type="button"
                                      onClick={() =>
                                         handleChangeRegimeOrModo(
                                            (proposta.premissas?.regimeTributario || 'LUCRO_REAL') as RegimeTributario,
                                            m.id
                                         )
                                      }
                                      className={`px-3 py-1.5 rounded-md text-xs font-bold border transition-all ${
                                         isActiveModo
                                            ? 'bg-[#1B4D3E] text-white border-[#1B4D3E] shadow-sm'
                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                      }`}
                                   >
                                      {m.shortLabel}
                                   </button>
                                );
                             })}
                          </div>
                       </div>

                       {(proposta.premissas?.modoTributario || 'ATUAL') === 'TRANSICAO_CBS' && (
                          <label className="mt-2 bg-amber-50/80 border border-amber-200 rounded-lg p-3 flex items-start gap-3 cursor-pointer hover:bg-amber-50 transition-colors">
                             <input
                                type="checkbox"
                                checked={Boolean(proposta.premissas?.incluirCbsNaBaseIss)}
                                onChange={(e) =>
                                   setProposta((prev: any) => ({
                                      ...prev,
                                      premissas: {
                                         ...prev.premissas,
                                         incluirCbsNaBaseIss: e.target.checked,
                                      },
                                   }))
                                }
                                className="mt-0.5 w-4 h-4 rounded border-amber-400 text-[#1B4D3E] focus:ring-[#1B4D3E] cursor-pointer"
                             />
                             <div className="space-y-0.5">
                                <span className="text-xs font-extrabold text-amber-950 block">
                                   Incluir CBS na base do ISS (Postura Conservadora · Transição 2027)
                                </span>
                                <span className="text-[11px] text-amber-800/90 leading-snug block">
                                   Aplica a CBS sobre Custos + Taxas + Lucro e calcula o ISS por dentro sobre o valor total da nota, protegendo sua margem caso a prefeitura cobre ISS sobre a CBS. Desmarcado = padrão LC 214/2025 (sem bitributação).
                                </span>
                             </div>
                          </label>
                       )}
                    </div>
                    <div className="p-6 space-y-3">
                       {(() => {
                          const regAtual = (proposta.premissas?.regimeTributario || 'LUCRO_REAL') as RegimeTributario;
                          const autoIrRates =
                             regAtual === 'LUCRO_REAL'
                                ? computeLucroRealVisualIrCsll({
                                     margemLucroPct: Number(proposta.premissas?.margemLucro) || 0,
                                     comissaoPct: Number(proposta.premissas?.comissaoVendedor) || 0,
                                     tributos: proposta.premissas.tributos || [],
                                  })
                                : { irpjVisualPct: 0, csllVisualPct: 0 };

                          return proposta.premissas.tributos.map((t: any) => {
                             const autoRole = detectAutoLucroRole(t, regAtual);
                             const isPorFora = isTributoIvaPorFora(t);
                             const isManualIrLucroReal =
                                regAtual === 'LUCRO_REAL' &&
                                !autoRole &&
                                (/\b(CSLL|IRPJ|IR)\b/i.test(String(t.nome || '')));
                             const displayedInputPercent =
                                autoRole === 'IRPJ_25'
                                   ? autoIrRates.irpjVisualPct
                                   : autoRole === 'CSLL_9'
                                     ? autoIrRates.csllVisualPct
                                     : t.percent;

                             return (
                                <div key={t.id} className="flex flex-wrap sm:flex-nowrap gap-3 items-center">
                                   <div className="flex-1 min-w-[220px]">
                                      <input
                                         type="text"
                                         className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-sm text-slate-800 focus:border-[#1B4D3E] outline-none"
                                         placeholder="Descrição do Imposto..."
                                         value={t.nome}
                                         onChange={(e) => {
                                            loadedSnapshotRef.current = null;
                                            const newT = proposta.premissas.tributos.map((x: any) =>
                                               x.id === t.id ? { ...x, nome: e.target.value } : x
                                            );
                                            const synced = applyAutoLucroRealToTributos(
                                               newT,
                                               regAtual,
                                               Number(proposta.premissas?.margemLucro) || 0,
                                               Number(proposta.premissas?.comissaoVendedor) || 0
                                            );
                                            setDreTaxPercent(
                                               computeEffectiveDreTaxPct({
                                                  tributos: synced,
                                                  regime: regAtual,
                                                  margemLucroPct: Number(proposta.premissas?.margemLucro) || 0,
                                                  comissaoPct: Number(proposta.premissas?.comissaoVendedor) || 0,
                                               })
                                            );
                                            setProposta({ ...proposta, premissas: { ...proposta.premissas, tributos: synced } });
                                         }}
                                      />
                                   </div>

                                   {isPorFora && (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-300 whitespace-nowrap">
                                         Por Fora · Base s/ ISS
                                      </span>
                                   )}
                                   {autoRole && (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 whitespace-nowrap">
                                         Auto 34% s/ Lucro → % Extrato
                                      </span>
                                   )}
                                   {isManualIrLucroReal && (
                                      <button
                                         type="button"
                                         onClick={() => {
                                            loadedSnapshotRef.current = null;
                                            const inferredRole = /CSLL/i.test(String(t.nome || '')) ? 'CSLL_9' : 'IRPJ_25';
                                            const restored = proposta.premissas.tributos.map((x: any) =>
                                               x.id === t.id ? { ...x, tipoCalculo: 'LUCRO_34', autoLucroRole: inferredRole } : x
                                            );
                                            const synced = applyAutoLucroRealToTributos(
                                               restored,
                                               regAtual,
                                               Number(proposta.premissas?.margemLucro) || 0,
                                               Number(proposta.premissas?.comissaoVendedor) || 0
                                            );
                                            setDreTaxPercent(
                                               computeEffectiveDreTaxPct({
                                                  tributos: synced,
                                                  regime: regAtual,
                                                  margemLucroPct: Number(proposta.premissas?.margemLucro) || 0,
                                                  comissaoPct: Number(proposta.premissas?.comissaoVendedor) || 0,
                                               })
                                            );
                                            setProposta({ ...proposta, premissas: { ...proposta.premissas, tributos: synced } });
                                         }}
                                         className="px-2 py-1 rounded text-[10px] font-bold bg-slate-100 hover:bg-indigo-50 text-indigo-700 border border-slate-300 whitespace-nowrap cursor-pointer"
                                         title="Voltar para o cálculo automático de 34% sobre o lucro operacional"
                                      >
                                         ↺ Usar 34% s/ Lucro
                                      </button>
                                   )}

                                   <div className="relative w-32">
                                      <input
                                         type="number"
                                         step="0.01"
                                         className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-sm font-bold text-slate-800 focus:border-[#1B4D3E] outline-none text-right pr-8"
                                         value={displayedInputPercent}
                                         onChange={(e) => {
                                            loadedSnapshotRef.current = null;
                                            const val = e.target.value === '' ? '' : Number(e.target.value);
                                            const newT = proposta.premissas.tributos.map((x: any) => {
                                               if (x.id !== t.id) return x;
                                               // Se o usuário editar manualmente IRPJ/CSLL no Lucro Real, respeita a edição manual (Por Dentro)
                                               if (autoRole) {
                                                  return { ...x, percent: val, tipoCalculo: 'POR_DENTRO', autoLucroRole: undefined };
                                               }
                                               return { ...x, percent: val };
                                            });
                                            const synced = applyAutoLucroRealToTributos(
                                               newT,
                                               regAtual,
                                               Number(proposta.premissas?.margemLucro) || 0,
                                               Number(proposta.premissas?.comissaoVendedor) || 0
                                            );
                                            setDreTaxPercent(
                                               computeEffectiveDreTaxPct({
                                                  tributos: synced,
                                                  regime: regAtual,
                                                  margemLucroPct: Number(proposta.premissas?.margemLucro) || 0,
                                                  comissaoPct: Number(proposta.premissas?.comissaoVendedor) || 0,
                                               })
                                            );
                                            setProposta({ ...proposta, premissas: { ...proposta.premissas, tributos: synced } });
                                         }}
                                      />
                                      <span className="absolute right-3 top-2 text-slate-400 text-sm">%</span>
                                   </div>
                                   <button
                                      onClick={() => {
                                         loadedSnapshotRef.current = null;
                                         const filtered = proposta.premissas.tributos.filter((x: any) => x.id !== t.id);
                                         const synced = applyAutoLucroRealToTributos(
                                            filtered,
                                            regAtual,
                                            Number(proposta.premissas?.margemLucro) || 0,
                                            Number(proposta.premissas?.comissaoVendedor) || 0
                                         );
                                         setDreTaxPercent(
                                            computeEffectiveDreTaxPct({
                                               tributos: synced,
                                               regime: regAtual,
                                               margemLucroPct: Number(proposta.premissas?.margemLucro) || 0,
                                               comissaoPct: Number(proposta.premissas?.comissaoVendedor) || 0,
                                            })
                                         );
                                         setProposta({ ...proposta, premissas: { ...proposta.premissas, tributos: synced } });
                                      }}
                                      className="text-slate-400 hover:text-red-600"
                                   >
                                      <Trash2 size={16}/>
                                   </button>
                                </div>
                             );
                          });
                       })()}
                    </div>
                    <div className="bg-[#1B4D3E] text-white px-6 py-4 flex flex-wrap justify-between items-center gap-3">
                       {(resultado?.impostosPorForaPct || 0) > 0 ? (
                          <>
                             <div>
                                <span className="font-bold uppercase text-xs tracking-wider block">
                                   Tributos Por Dentro (s/ Serviços): {Number(resultado?.impostosPorDentroPct ?? 0).toFixed(2)}%  •  CBS/IBS Por Fora (s/ Base sem ISS): {Number(resultado?.impostosPorForaPct ?? 0).toFixed(2)}%
                                </span>
                                <span className="text-[10px] text-emerald-200">
                                   Base Serviços: {formatCurrency(resultado?.precoBaseSemIva || 0)} • Base CBS/IBS sem ISS: {formatCurrency(resultado?.baseCalculoIva || 0)} • Carga efetiva equivalente na NF: {Number(resultado?.cargaEfetivaTotalPct ?? 0).toFixed(2)}%
                                </span>
                             </div>
                             <span className="text-base font-black whitespace-nowrap">
                                {Number(resultado?.impostosPorDentroPct ?? 0).toFixed(2)}% + {Number(resultado?.impostosPorForaPct ?? 0).toFixed(2)}% Por Fora
                             </span>
                          </>
                       ) : (
                          <>
                             <div>
                                <span className="font-bold uppercase text-xs tracking-wider block">Total de Tributos sobre Faturamento</span>
                                <span className="text-[10px] text-emerald-200">
                                   Alíquota integral refletida 1:1 no Extrato do Cliente
                                </span>
                             </div>
                             <span className="text-xl font-bold">
                                {Number(resultado?.impostosPorDentroPct ?? totalTributos).toFixed(2)}%
                             </span>
                          </>
                       )}
                    </div>
                 </div>
              </div>
           )}

           {/* ABA 3: ENCARGOS CLT (GRUPOS A-F) */}
           {activeTab === 'encargos' && proposta.encargos.grupoA && (
              <div className="space-y-6">
                 <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2">
                       <ShieldCheck size={20} className="text-[#1B4D3E]" />
                       <div>
                          <h2 className="text-lg font-bold text-slate-800">Parâmetros Sociais e Trabalhistas</h2>
                          <p className="text-xs text-slate-500">
                             Parametrizados automaticamente pelo regime selecionado ({getRegimeShortLabel(proposta.premissas?.regimeTributario)}
                             {(proposta.premissas?.regimeTributario === 'SIMPLES_NORMAL' || proposta.premissas?.regimeTributario === 'SIMPLES_HIBRIDO')
                                ? ` • ${proposta.premissas?.anexoSimples === 'ANEXO_III' ? 'Anexo III' : 'Anexo IV'}`
                                : ''}) — todas as alíquotas abaixo são livremente editáveis.
                          </p>
                       </div>
                    </div>
                 </div>
                 
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6">
                    <div>
                       {renderEncargoTable('Grupo A', 'Encargos Sociais - Grupo A', 'Obrigações que incidem diretamente sobre a folha de pagamento', proposta.encargos.grupoA, (val: any) => {
                          loadedSnapshotRef.current = null;
                          const nextF = computeGrupoFCumulativo(val, proposta.encargos.grupoB, proposta.encargos.grupoC);
                          const nextEnc = { ...proposta.encargos, grupoA: val, grupoF: { ...proposta.encargos.grupoF, incidenciaCumulativa: nextF } };
                          setProposta({ ...proposta, encargos: nextEnc });
                       })}
                       {renderEncargoTable('Grupo B', 'Encargos Sociais - Grupo B', 'Ocorrências de faltas / ausências justificadas. Incide o Grupo A', proposta.encargos.grupoB, (val: any) => {
                          loadedSnapshotRef.current = null;
                          const nextF = computeGrupoFCumulativo(proposta.encargos.grupoA, val, proposta.encargos.grupoC);
                          const nextEnc = { ...proposta.encargos, grupoB: val, grupoF: { ...proposta.encargos.grupoF, incidenciaCumulativa: nextF } };
                          setProposta({ ...proposta, encargos: nextEnc });
                       })}
                       {renderEncargoTable('Grupo C', 'Encargos Sociais - Grupo C', 'Provisionamento de 13º e férias. Incide o Grupo A', proposta.encargos.grupoC, (val: any) => {
                          loadedSnapshotRef.current = null;
                          const nextF = computeGrupoFCumulativo(proposta.encargos.grupoA, proposta.encargos.grupoB, val);
                          const nextEnc = { ...proposta.encargos, grupoC: val, grupoF: { ...proposta.encargos.grupoF, incidenciaCumulativa: nextF } };
                          setProposta({ ...proposta, encargos: nextEnc });
                       })}
                    </div>
                    <div>
                       {renderEncargoTable('Grupo D', 'Encargos Sociais - Grupo D', 'Demissão sem justa causa e indenizações', proposta.encargos.grupoD, (val: any) => {
                          loadedSnapshotRef.current = null;
                          setProposta({ ...proposta, encargos: { ...proposta.encargos, grupoD: val } });
                       })}
                       {renderEncargoTable('Grupo E', 'Encargos Sociais - Grupo E', 'Provisionamento de casos especiais (maternidade, etc)', proposta.encargos.grupoE, (val: any) => {
                          loadedSnapshotRef.current = null;
                          setProposta({ ...proposta, encargos: { ...proposta.encargos, grupoE: val } });
                       })}
                       {renderEncargoTable('Grupo F', 'Encargos Sociais - Grupo F', 'Incidências cumulativas do Grupo A sobre B e C', proposta.encargos.grupoF, (val: any) => {
                          loadedSnapshotRef.current = null;
                          setProposta({ ...proposta, encargos: { ...proposta.encargos, grupoF: val } });
                       })}
                    </div>
                 </div>

                 <div className="bg-[#1B4D3E] text-white p-6 rounded-md shadow flex justify-between items-center border border-[#13382D]">
                    <span className="font-bold uppercase tracking-wider text-sm">Total Geral dos Encargos Sociais</span>
                    <span className="text-2xl font-bold">{totalGeralEncargos.toFixed(2)}%</span>
                 </div>
              </div>
           )}

           {/* ABA 4: QUADRO EQUIPE */}
           {activeTab === 'quadro' && (
               proposta.cliente.tipoProposta === 'SPOT' ? (
                  <div className="bg-white border border-slate-300 rounded-md shadow-sm overflow-hidden animate-fade-in">
                     <div className="bg-slate-50 border-b border-slate-300 px-6 py-4 flex justify-between items-center">
                        <div>
                           <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                              ⚡ Serviços Técnicos Sob Demanda (SPOT)
                           </h2>
                           <p className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">
                              Aloque as equipes de serviços técnicos com seus custos logísticos e defina a comissão comercial.
                           </p>
                        </div>
                        <button onClick={() => {
                            const newId = Math.random().toString();
                            setProposta({ 
                               ...proposta, 
                               equipe: [...proposta.equipe, { 
                                  id: newId, 
                                  tipoItem: 'SPOT',
                                  nomeCargo: 'Selecione a Equipe', 
                                  unidadeMedida: 'DIA',
                                  quantidadeDemanda: 1,
                                  precoUnitarioDemanda: 0,
                                  comissaoVendedorPct: 0,
                                  equipeTecnicaId: '',
                                  quantidade: 1, 
                                  escala: 'SPOT', 
                                  cargo: {}, 
                                  cctBase: {},
                                  identificacao: '',
                                  parametrosPosto: {
                                     diasTrabalhadosMes: 22,
                                     periculosidade: false,
                                     insalubridadePercent: 0,
                                     adicionalNoturnoHoras: 0,
                                     intrajornadaHoras: 0,
                                     dsrPercent: 0,
                                     horarioInicio: '08:00',
                                     horarioFim: '17:00'
                                  },
                                  ativosConfig: {} 
                               }] 
                            });
                        }} className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded transition-colors flex items-center gap-1 shadow-sm">
                           <Plus size={14}/> Inserir Serviço
                        </button>
                     </div>
                     <div className="p-0 overflow-x-auto">
                        <table className="w-full min-w-[820px] text-left text-sm border-collapse">
                           <thead>
                              <tr className="bg-slate-100 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                                 <th className="px-6 py-3 w-28 text-center">Qtd.</th>
                                 <th className="px-6 py-3">Serviço / Equipe Técnica</th>
                                 <th className="px-6 py-3">Unidade</th>
                                 <th className="px-6 py-3 text-right">Custo Unitário</th>
                                 <th className="px-6 py-3 text-right">Custo Total</th>
                                 <th className="px-6 py-3 text-right">Ação</th>
                              </tr>
                           </thead>
                           <tbody>
                              {proposta.equipe.map((p: any) => (
                                 <tr key={p.id} className="border-b border-slate-200 hover:bg-slate-50">
                                    <td className="px-6 py-4">
                                       <input 
                                          type="number" 
                                          step="any"
                                          min="0"
                                          className="w-24 bg-white border border-slate-300 rounded px-2 py-1 text-center font-bold text-slate-800 outline-none focus:border-blue-500" 
                                          value={p.quantidadeDemanda ?? 1} 
                                          onChange={(e) => {
                                             const val = e.target.value === '' ? '' : Number(e.target.value);
                                             const newE = proposta.equipe.map((x: any) => x.id === p.id ? {...x, tipoItem: 'SPOT', quantidadeDemanda: val} : x);
                                             setProposta({...proposta, equipe: newE});
                                          }} 
                                       />
                                    </td>
                                    <td className="px-6 py-4">
                                       {(() => {
                                          const eqSelected = equipesTecnicasDb.find((x: any) => x.id === p.equipeTecnicaId);
                                          const hasSelectedSpot = Boolean(eqSelected || (p.nomeCargo && p.nomeCargo !== 'Selecione o Serviço/Equipe'));
                                          return (
                                             <div className="flex items-center gap-2">
                                                <div
                                                   onClick={() => {
                                                      setCargoPickerModal({ postoId: p.id, mode: 'SPOT' });
                                                      setCargoPickerQuery('');
                                                   }}
                                                   className={`flex-1 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between gap-2 ${
                                                      hasSelectedSpot
                                                         ? 'bg-white border-slate-300 hover:border-blue-600 text-slate-800 font-bold'
                                                         : 'bg-slate-50 border-dashed border-slate-300 hover:border-blue-500 text-slate-400 italic'
                                                   }`}
                                                >
                                                   <div className="truncate">
                                                      <span>{eqSelected?.nome || (hasSelectedSpot ? p.nomeCargo : 'Clique na lupa 🔍 para selecionar o Serviço/Equipe...')}</span>
                                                      {eqSelected && (
                                                         <span className="block text-[10px] text-slate-500 font-normal">
                                                            Diária: {formatCurrency(Number(eqSelected.valorDiariaSugerido) || 0)} • Hora: {formatCurrency(Number(eqSelected.valorHoraSugerido) || 0)}
                                                         </span>
                                                      )}
                                                   </div>
                                                </div>
                                                <button
                                                   type="button"
                                                   onClick={() => {
                                                      setCargoPickerModal({ postoId: p.id, mode: 'SPOT' });
                                                      setCargoPickerQuery('');
                                                   }}
                                                   className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer shadow-xs"
                                                   title="Buscar Serviço / Equipe Técnica com Filtro"
                                                >
                                                   <Search size={13} />
                                                   <span className="hidden sm:inline">Buscar</span>
                                                </button>
                                                {hasSelectedSpot && (
                                                   <button
                                                      type="button"
                                                      onClick={() =>
                                                         setCargoCostDetailsModal({
                                                            mode: 'SPOT',
                                                            posto: p,
                                                            equipeTecnica: eqSelected || {
                                                               nome: p.nomeCargo,
                                                               valorDiariaSugerido: p.precoUnitarioDemanda,
                                                               valorHoraSugerido: p.precoUnitarioDemanda,
                                                               ...(p.ativosConfig || {})
                                                            }
                                                         })
                                                      }
                                                      className="px-2.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#1B4D3E] border border-emerald-200 rounded-lg text-xs font-extrabold flex items-center gap-1 transition-all shrink-0 cursor-pointer"
                                                      title="Ver Composição de Custos deste Serviço / Equipe"
                                                   >
                                                      <Eye size={13} />
                                                      <span className="hidden md:inline">Custos</span>
                                                   </button>
                                                )}
                                             </div>
                                          );
                                       })()}
                                    </td>
                                    <td className="px-6 py-4">
                                       <select 
                                          className="bg-white border border-slate-300 rounded px-3 py-1.5 text-sm font-medium text-slate-800 outline-none focus:border-blue-500" 
                                          value={p.unidadeMedida || 'DIA'} 
                                          onChange={(e) => {
                                             const unit = e.target.value;
                                             const totalEqQtd = proposta.equipe.reduce((acc: number, x: any) => acc + (Number(x.quantidade) || 0), 0) || 1;
                                             const resolved = resolveSpotItemPricing(p, {
                                                ccts,
                                                equipesTecnicas: equipesTecnicasDb,
                                                sindicatoId: proposta.cliente?.sindicatoId || '',
                                                encargos: proposta.encargos,
                                                reservaTecnicaPct: proposta.premissas?.reservaTecnicaPct || 0,
                                                manutencaoPct: proposta.premissas?.manutencaoPct || 0,
                                                maquinas: Number(proposta.insumos?.maquinas) || 0,
                                                totalEquipeQtd: totalEqQtd,
                                                forceRecalculateUnitPrice: true,
                                                targetUnit: unit
                                             });
                                             const newE = proposta.equipe.map((x: any) => x.id === p.id ? {
                                                ...x, 
                                                tipoItem: 'SPOT',
                                                unidadeMedida: unit, 
                                                precoUnitarioDemanda: resolved.precoUnitarioDemanda
                                             } : x);
                                             setProposta({...proposta, equipe: newE});
                                          }}
                                       >
                                          <option value="DIA" className="text-slate-800 bg-white">DIA (Diária)</option>
                                          <option value="HORA" className="text-slate-800 bg-white">HORA (Hora Técnica)</option>
                                          <option value="MES" className="text-slate-800 bg-white">MÊS (Posto / Período)</option>
                                       </select>
                                    </td>
                                    <td className="px-6 py-4">
                                       <div className="relative flex justify-end items-center">
                                          <span className="absolute left-2 text-xs font-semibold text-slate-400">R$</span>
                                          <input 
                                             type="number" 
                                             step="0.01"
                                             className="w-32 bg-white border border-slate-300 rounded pl-7 pr-2 py-1 text-right font-bold text-slate-800 outline-none focus:border-blue-500" 
                                             value={p.precoUnitarioDemanda ?? (resultado?.items?.find((x: any) => x.id === p.id)?.detalhes?.custoUnitarioCalculado ? Number(resultado.items.find((x: any) => x.id === p.id).detalhes.custoUnitarioCalculado.toFixed(2)) : 0)} 
                                             onChange={(e) => {
                                                const val = e.target.value === '' ? '' : Number(e.target.value);
                                                const newE = proposta.equipe.map((x: any) => x.id === p.id ? {...x, tipoItem: 'SPOT', precoUnitarioDemanda: val} : x);
                                                setProposta({...proposta, equipe: newE});
                                             }} 
                                          />
                                       </div>
                                    </td>
                                    <td className="px-6 py-4 text-right font-bold text-slate-900">
                                       {(() => {
                                          const itemRes = resultado?.items?.find((x: any) => x.id === p.id);
                                          const directCalc = Number(p.quantidadeDemanda || 0) * Number(p.precoUnitarioDemanda || 0);
                                          const totalCusto = directCalc > 0 ? directCalc : Number(itemRes?.custoTotal || 0);
                                          return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalCusto);
                                       })()}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                       <button 
                                          onClick={() => setProposta({...proposta, equipe: proposta.equipe.filter((x: any) => x.id !== p.id)})} 
                                          className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors" 
                                       >
                                          <Trash2 size={16}/>
                                       </button>
                                    </td>
                                 </tr>
                              ))}
                              {proposta.equipe.length === 0 && (
                                 <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic text-sm">
                                       Nenhum serviço adicionado. Clique em "Inserir Serviço" para começar.
                                    </td>
                                 </tr>
                              )}
                           </tbody>
                        </table>
                     </div>
                  </div>
               ) : (
                  <div className="bg-white border border-slate-300 rounded-md shadow-sm overflow-hidden">
                     <div className="bg-slate-50 border-b border-slate-300 px-6 py-4 flex justify-between items-center">
                        <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2"><UserCheck size={16}/> Quadro de Colaboradores</h2>
                        <button onClick={() => {
                            const newId = Math.random().toString();
                            setProposta({ 
                               ...proposta, 
                               equipe: [...proposta.equipe, { 
                                  id: newId, 
                                  nomeCargo: 'Selecione a Função', 
                                  quantidade: 1, 
                                  escala: '', 
                                  cargo: {}, 
                                  cctBase: {},
                                  parametrosPosto: {
                                     diasTrabalhadosMes: 22,
                                     periculosidade: false,
                                     insalubridadePercent: 0,
                                     adicionalNoturnoHoras: 0,
                                     intrajornadaHoras: 0,
                                     dsrPercent: 0,
                                     horarioInicio: '08:00',
                                     horarioFim: '17:00'
                                  },
                                  ativosConfig: {} 
                               }] 
                            });
                        }} className="bg-[#1B4D3E] hover:bg-[#13382D] text-white text-xs font-semibold px-4 py-2 rounded transition-colors flex items-center gap-1">
                           <Plus size={14}/> Inserir Posto
                        </button>
                     </div>
                     <div className="p-0 overflow-x-auto">
                        <table className="w-full min-w-[820px] text-left text-sm border-collapse">
                           <thead>
                              <tr className="bg-slate-100 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                                 <th className="px-3 py-3 w-20 text-center">Qtd.</th>
                                 <th className="px-3 py-3">Função Vinculada à CCT</th>
                                 <th className="px-3 py-3 w-44">Identificação / Posto</th>
                                 <th className="px-3 py-3 w-44">Escala</th>
                                 <th className="px-3 py-3 text-right whitespace-nowrap">Ação</th>
                              </tr>
                           </thead>
                           <tbody>
                              {proposta.equipe.map((p: any) => {
                                 const currentCctId = p.cctBase?.id || ccts.find((c: any) => c.cargos?.some((cg: any) => cg.id === p.cargo?.id))?.id || '';
                                 const currentCargoId = p.cargo?.id || '';
                                 const currentSelectValue = (currentCctId && currentCargoId) ? `${currentCctId}|${currentCargoId}` : (currentCargoId || '');
                                 
                                 const matchingEscala = escalasDb.find((esc: any) => esc.nome === p.escala)
                                    || escalasDb.find((esc: any) => p.escala && esc.nome.toLowerCase().startsWith(String(p.escala).toLowerCase()))
                                    || escalasDb.find((esc: any) => p.escala && esc.nome.toLowerCase().includes(String(p.escala).toLowerCase()));
                                 const effectiveEscalaValue = matchingEscala ? matchingEscala.nome : (p.escala || '');
                                 const adicionalExtraVal = Number(p.parametrosPosto?.adicionalExtraValor) || 0;

                                 return (
                                 <React.Fragment key={p.id}>
                                    <tr className="border-b border-slate-200 hover:bg-slate-50">
                                       <td className="px-3 py-3 text-center">
                                          <input type="number" step="any" min="0" className="w-16 bg-white border border-slate-300 rounded px-2 py-1 text-center font-bold text-slate-800 outline-none focus:border-[#1B4D3E]" value={p.quantidade} onChange={(e) => updatePosto(p.id, 'quantidade', (e.target.value === '' ? '' : Number(e.target.value)))} />
                                       </td>
                                       <td className="px-3 py-3 max-w-[280px] xl:max-w-[380px]">
                                          {(() => {
                                             const cctObj = ccts.find((x: any) => x.id === currentCctId) || ccts.find((x: any) => x.id === proposta.cliente.sindicatoId) || p.cctBase || {};
                                             const cargoObj = (cctObj?.cargos || []).find((cg: any) => cg.id === currentCargoId) || p.cargo || {};
                                             const hasSelectedCargo = Boolean(currentCargoId || (p.nomeCargo && p.nomeCargo !== 'Selecione a Função'));
                                             const displayCargoName = cargoObj?.nome || (hasSelectedCargo ? p.nomeCargo : '');
                                             const displayPiso = Number(cargoObj?.pisoSalarial || p.cargo?.pisoSalarial || 0);

                                             return (
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                   <div
                                                      onClick={() => {
                                                         setCargoPickerModal({ postoId: p.id, mode: 'CLT' });
                                                         setCargoPickerQuery('');
                                                         setCargoPickerShowAllCcts(!proposta.cliente.sindicatoId);
                                                      }}
                                                      title={hasSelectedCargo && cctObj?.nome ? `${displayCargoName} — Piso: ${formatCurrency(displayPiso)} • ${cctObj.nome}` : undefined}
                                                      className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between gap-2 ${
                                                         hasSelectedCargo
                                                            ? 'bg-white border-slate-300 hover:border-[#1B4D3E] text-slate-800 font-bold'
                                                            : 'bg-slate-50 border-dashed border-slate-300 hover:border-[#1B4D3E] text-slate-400 italic'
                                                      }`}
                                                   >
                                                      <div className="min-w-0 flex-1">
                                                         <div className="truncate">
                                                            {displayCargoName || (!proposta.cliente.sindicatoId ? '⚠️ Selecione o Sindicato na Aba 1 ou clique na 🔍 Lupa...' : 'Clique na 🔍 Lupa para selecionar a Função...')}
                                                         </div>
                                                         {hasSelectedCargo && (
                                                            <div className="truncate text-[10px] text-slate-500 font-normal">
                                                               Piso: {formatCurrency(displayPiso)} {cctObj?.nome ? `• ${cctObj.nome}` : ''}
                                                            </div>
                                                         )}
                                                      </div>
                                                   </div>

                                                   <button
                                                      type="button"
                                                      onClick={() => {
                                                         setCargoPickerModal({ postoId: p.id, mode: 'CLT' });
                                                         setCargoPickerQuery('');
                                                         setCargoPickerShowAllCcts(!proposta.cliente.sindicatoId);
                                                      }}
                                                      className="px-2.5 py-2 bg-[#1B4D3E] hover:bg-[#13382D] text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer shadow-xs"
                                                      title="Abrir Lista de Funções / Cargos com Filtro de Pesquisa"
                                                   >
                                                      <Search size={13} />
                                                      <span className="hidden 2xl:inline">Buscar</span>
                                                   </button>

                                                   {hasSelectedCargo && (
                                                      <button
                                                         type="button"
                                                         onClick={() =>
                                                            setCargoCostDetailsModal({
                                                               mode: 'CLT',
                                                               cargo: cargoObj,
                                                               cct: cctObj,
                                                               posto: p
                                                            })
                                                         }
                                                         className="px-2 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#1B4D3E] border border-emerald-200 rounded-lg text-xs font-extrabold flex items-center gap-1 transition-all shrink-0 cursor-pointer shadow-xs"
                                                         title="Ver Composição Completa de Custos deste Cargo (Salário, Benefícios, Sindicato e EPIs da CCT)"
                                                      >
                                                         <Eye size={13} />
                                                         <span className="hidden 2xl:inline">Custos</span>
                                                      </button>
                                                   )}
                                                </div>
                                             );
                                          })()}
                                       </td>
                                       <td className="px-3 py-3 min-w-[135px]">
                                          <input
                                             type="text"
                                             placeholder="Ex: Portaria, Bloco A..."
                                             className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] transition-all shadow-xs"
                                             value={p.identificacao || ''}
                                             onChange={(e) => updatePosto(p.id, 'identificacao', e.target.value)}
                                          />
                                       </td>
                                       <td className="px-3 py-3 min-w-[150px]">
                                          <select
                                             value={effectiveEscalaValue}
                                             onChange={(e) => {
                                                const val = e.target.value;
                                                const chosenEscala = escalasDb.find((esc: any) => esc.nome === val);
                                                if (chosenEscala) {
                                                   const param = {...p.parametrosPosto, diasTrabalhadosMes: chosenEscala.diasTrabalhadosMes};
                                                   const newE = proposta.equipe.map((x: any) => x.id === p.id ? {...x, escala: chosenEscala.nome, parametrosPosto: param} : x);
                                                   setProposta({...proposta, equipe: newE});
                                                } else {
                                                   updatePosto(p.id, 'escala', val);
                                                }
                                             }}
                                             className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#1B4D3E] cursor-pointer"
                                          >
                                             <option value="">Selecione a Escala...</option>
                                             {escalasDb.map((esc: any) => (
                                                <option key={esc.id || esc.nome} value={esc.nome}>
                                                   {esc.nome} ({esc.diasTrabalhadosMes || 0} dias/mês)
                                                </option>
                                             ))}
                                          </select>
                                       </td>
                                       <td className="px-3 py-3 text-right whitespace-nowrap">
                                          <div className="flex items-center justify-end gap-1.5">
                                             {adicionalExtraVal > 0 && (
                                                <span 
                                                   className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-black px-2 py-1 rounded-lg shadow-xs" 
                                                   title={`${p.parametrosPosto?.adicionalExtraNome || 'Adicional Extra'}: R$ ${adicionalExtraVal.toFixed(2)} (${p.parametrosPosto?.adicionalExtraIncideEncargos !== false ? 'Com Encargos CLT' : 'Indenizatório'})`}
                                                >
                                                   ⭐ +R$ {adicionalExtraVal.toFixed(2)}
                                                </span>
                                             )}
                                             <button 
                                                type="button"
                                                onClick={() => setActiveAdicionaisPostoId(p.id)}
                                                className="px-2.5 py-1.5 rounded-lg border border-slate-200/80 bg-white hover:border-[#1B4D3E] hover:bg-emerald-50/30 text-slate-700 hover:text-[#1B4D3E] font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-xs active:scale-[0.97]"
                                                title="Configurar Adicionais e Jornada"
                                             >
                                                <span>⚙️</span> Adicionais
                                             </button>
                                             
                                             <button 
                                                type="button"
                                                onClick={() => setActiveEpisPostoId(p.id)}
                                                className="px-2.5 py-1.5 rounded-lg border border-slate-200/80 bg-white hover:border-[#1B4D3E] hover:bg-emerald-50/30 text-slate-700 hover:text-[#1B4D3E] font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-xs active:scale-[0.97]"
                                                title="Configurar EPIs Especiais do Posto"
                                             >
                                                <span>🛡️</span> EPIs
                                                {((p.parametrosPosto?.episAdicionais || []).length > 0) && (
                                                   <span className="bg-[#1B4D3E] text-white text-[9px] px-1.5 py-0.5 rounded-full font-black shadow-xs">
                                                      {(p.parametrosPosto?.episAdicionais || []).length}
                                                   </span>
                                                )}
                                             </button>
 
                                             <button 
                                                type="button"
                                                onClick={() => setProposta({...proposta, equipe: proposta.equipe.filter((x: any) => x.id !== p.id)})} 
                                                className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-all active:scale-95" 
                                                title="Remover Posto"
                                             >
                                                <Trash2 size={15}/>
                                             </button>
                                          </div>
                                       </td>
                                    </tr>
                                 </React.Fragment>
                                 );
                              })}
                              {proposta.equipe.length === 0 && (
                                 <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-sm">
                                       Nenhum posto adicionado. Clique em "Inserir Posto" para começar.
                                    </td>
                                 </tr>
                              )}
                           </tbody>
                        </table>
                     </div>
                  </div>
               )
           )}

           {/* ABA 5: COMPOSIÇÃO MÃO DE OBRA (ESTRATIFICADA POR FUNÇÃO/POSTO) */}
           {activeTab === 'composicao' && renderComposicaoMaoDeObra()}

            {activeTab === 'materiais' && renderInsumosTab('detalheMateriais', ['MATERIAIS E INSUMO', 'PRODUTOS E INSUMOS', 'MATERIAIS', 'INSUMOS', 'PRODUTOS DE LIMPEZA'], 'Materiais e Produtos de Limpeza')}
            {activeTab === 'maquinas' && renderInsumosTab('detalheMaquinas', ['EQUIPAMENTOS LOCADO', 'EQUIPAMENTOS DEPRECIADOS', 'MAQUINAS', 'EQUIPAMENTOS'], 'Máquinas e Equipamentos')}
            {activeTab === 'descartaveis' && renderInsumosTab('detalheDescartaveis', ['DESCARTÁVEIS', 'DESCARTAVEIS'], 'Descartáveis')}

            {/* ABA 5: EXTRATO (100% IGUAL AO PRINT - PLANILHA DE CUSTOS) */}
           {activeTab === 'extrato' && (
              <div className="w-full bg-white border border-[#1B4D3E] shadow-xl text-xs text-slate-800 rounded overflow-hidden print:border-none print:shadow-none">
                 
                 {/* CABEÇALHO PLANILHA */}
                 <div className="bg-[#1B4D3E] text-white flex justify-center items-center px-6 py-4 border-b border-white">
                    <h2 className="font-bold uppercase text-xl tracking-widest">Planilha de Custos</h2>
                 </div>

                 <table className="w-full text-left border-collapse text-slate-800">
                    <thead>
                       {/* MONTANTE A */}
                       <tr className="bg-[#1B4D3E] text-white border-b border-white/20">
                          <th colSpan={isSpot ? 5 : 4} className="py-2 text-center uppercase tracking-widest font-bold">Montante "A" - Mão-de-obra</th>
                       </tr>
                       <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300 text-[10px] uppercase tracking-wider">
                          <th className="py-2 px-6 w-[56%]">
                             <div className="grid grid-cols-12 gap-3 items-center">
                                <span className="col-span-4">1) Função</span>
                                <span className="col-span-4">Identificação</span>
                                <span className="col-span-4">Escala</span>
                             </div>
                          </th>
                          <th className="py-2 px-6 text-center">Qtd.</th>
                          {isSpot && <th className="py-2 px-6 text-center">Unidade</th>}
                          <th className="py-2 px-6 text-right">Custo Unit</th>
                          <th className="py-2 px-6 text-right">Total</th>
                       </tr>
                    </thead>
                    <tbody>
                        {proposta.equipe.map((p: any, idx: number) => {
                           const itemRes = resultado?.items?.find((x: any) => x.id === p.id);
                           const isSpotItem = isSpot || p.tipoItem === 'SPOT';
                           const qty = isSpotItem ? Number(p.quantidadeDemanda ?? p.quantidade ?? 1) : Number(p.quantidade || 1);
                           const custoTotal = itemRes?.detalhes?.remuneracao ?? itemRes?.custoTotal ?? (isSpotItem ? (qty * Number(p.precoUnitarioDemanda || 0)) : 0);
                           const custoUnitario = isSpotItem
                             ? (Number(p.precoUnitarioDemanda) || Number(itemRes?.detalhes?.custoUnitarioCalculado) || (qty > 0 ? custoTotal / qty : 0))
                             : custoTotal;
                           const totalLinha = isSpotItem ? custoTotal : (custoTotal * qty);
                           return (
                              <tr key={idx} className="border-b border-slate-200 border-dotted hover:bg-slate-50">
                                 <td className="py-1.5 px-6 font-semibold text-slate-800">
                                    <div className="grid grid-cols-12 gap-3 items-center">
                                       <span className="col-span-4">{p.nomeCargo}</span>
                                       <span className="col-span-4 text-slate-700 font-medium">{p.identificacao || '—'}</span>
                                       <span className="col-span-4 text-slate-700 font-medium">{p.escala || '—'}</span>
                                    </div>
                                 </td>
                                 <td className="py-1.5 px-6 text-center font-bold">{qty}</td>
                                 {isSpot && <td className="py-1.5 px-6 text-center uppercase font-bold text-slate-600">{p.unidadeMedida === 'MES' ? 'MÊS' : (p.unidadeMedida || 'DIA')}</td>}
                                 <td className="py-1.5 px-6 text-right">{formatCurrency(custoUnitario)}</td>
                                 <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">{formatCurrency(totalLinha)}</td>
                              </tr>
                           );
                        })}
                        
                        {/* Total Função */}
                        <tr className="bg-[#3b8026] text-white font-bold border-y border-[#2d631d]">
                           <td colSpan={isSpot ? 4 : 3} className="py-1.5 px-6 text-right">Total Função</td>
                           <td className="py-1.5 px-6 text-right">
                              {formatCurrency(
                                 resultado?.items?.reduce((acc: any, i: any) => {
                                    const isItemSpot = isSpot || i.tipoItem === 'SPOT';
                                    const remu = i.detalhes?.remuneracao ?? i.custoTotal ?? 0;
                                    return acc + (isItemSpot ? remu : (remu * (i.quantidade || 1)));
                                 }, 0) || 0
                              )}
                           </td>
                        </tr>

                        {/* Encargos e Outros */}
                        {!isSpot && (
                           <>
                              <tr className="border-b border-slate-200 border-dotted">
                                 <td className="py-1.5 px-6 font-bold">2) Encargos Sociais</td>
                                 <td className="py-1.5 px-6 text-center font-bold">{totalGeralEncargos.toFixed(2)}%</td>
                                 <td className="py-1.5 px-6 text-right">-</td>
                                 <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">
                                    {formatCurrency(resultado?.items?.reduce((acc: any, i: any) => acc + ((i.detalhes?.encargos || 0) * i.quantidade), 0) || 0)}
                                 </td>
                              </tr>
                              {(() => {
                                 const totalOutrosIndenizatorios = resultado?.items?.reduce((acc: any, i: any) => acc + ((i.detalhes?.outrosBlocoA || 0) * i.quantidade), 0) || 0;
                                 const itemComExtra = proposta.equipe.find((p: any) => p.parametrosPosto?.adicionalExtraIncideEncargos === false && Number(p.parametrosPosto?.adicionalExtraValor) > 0);
                                 const hasIndenizatorio = totalOutrosIndenizatorios > 0;
                                 const labelOutros = hasIndenizatorio 
                                    ? `3) Outros (${itemComExtra?.parametrosPosto?.adicionalExtraNome || 'Adicional Extra do Contrato / Verba Indenizatória'})`
                                    : null;
                                 const customEncargos = Array.isArray(proposta.encargos?.outrosEncargos) ? proposta.encargos.outrosEncargos : [];

                                 return (
                                    <>
                                       {hasIndenizatorio && (
                                          <tr className="border-b border-slate-200 border-dotted">
                                             <td className="py-1.5 px-6 font-bold">{labelOutros}</td>
                                             <td className="py-1.5 px-6 text-center">-</td>
                                             <td className="py-1.5 px-6 text-right">-</td>
                                             <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">{formatCurrency(totalOutrosIndenizatorios)}</td>
                                          </tr>
                                       )}
                                       {customEncargos.map((item: any, idx: number) => {
                                          const rowNum = (hasIndenizatorio ? 4 : 3) + idx;
                                          return (
                                             <tr key={item.id || idx} className="border-b border-slate-200 border-dotted hover:bg-emerald-50/30 transition-colors">
                                                <td colSpan={2} className="py-1.5 px-6">
                                                   <div className="flex items-center gap-2">
                                                      <span className="text-slate-600 font-extrabold text-xs">{rowNum})</span>
                                                      <input
                                                         type="text"
                                                         value={item.descricao || ''}
                                                         onChange={(e) => handleUpdateOutroEncargo(item.id, 'descricao', e.target.value)}
                                                         placeholder="Descrição do encargo ou verba adicional..."
                                                         className="flex-1 max-w-md px-2.5 py-1 border border-slate-300 rounded-md font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-xs shadow-xs transition-all"
                                                      />
                                                      <button
                                                         type="button"
                                                         onClick={() => handleRemoveOutroEncargo(item.id)}
                                                         className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                                         title="Excluir linha"
                                                      >
                                                         <Trash2 className="w-4 h-4" />
                                                      </button>
                                                   </div>
                                                </td>
                                                <td className="py-1.5 px-6 text-center text-slate-400 font-semibold">-</td>
                                                <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">
                                                   <div className="flex items-center justify-end gap-1.5">
                                                      <span className="text-xs text-slate-500 font-extrabold">R$</span>
                                                      <input
                                                         type="number"
                                                         step="0.01"
                                                         min="0"
                                                         value={item.valor ?? 0}
                                                         onChange={(e) => {
                                                            const val = parseFloat(e.target.value) || 0;
                                                            handleUpdateOutroEncargo(item.id, 'valor', val);
                                                         }}
                                                         className="w-32 px-2.5 py-1 border border-slate-300 rounded-md text-right font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-xs shadow-xs transition-all"
                                                      />
                                                   </div>
                                                </td>
                                             </tr>
                                          );
                                       })}
                                       <tr className="border-b border-slate-200 bg-slate-50/60">
                                          <td colSpan={4} className="py-2 px-6">
                                             <button
                                                type="button"
                                                onClick={handleAddOutroEncargo}
                                                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                                             >
                                                + Adicionar nova Linha
                                             </button>
                                          </td>
                                       </tr>
                                    </>
                                 );
                              })()}
                           </>
                        )}
                        
                        {/* Total Montante A */}
                        <tr className="bg-[#1B4D3E] text-white font-bold border-y border-white">
                           <td colSpan={isSpot ? 4 : 3} className="py-2.5 px-6 text-right uppercase tracking-wider">Total do Montante "A" (Bloco A)</td>
                           <td className="py-2.5 px-6 text-right">
                              {formatCurrency(
                                 (resultado?.items?.reduce((acc: any, i: any) => {
                                    const isItemSpot = isSpot || i.tipoItem === 'SPOT';
                                    const bA = i.detalhes?.blocoA ?? i.detalhes?.remuneracao ?? i.custoTotal ?? 0;
                                    return acc + (isItemSpot ? bA : (bA * (i.quantidade || 1)));
                                 }, 0) || 0) +
                                 (Array.isArray(proposta.encargos?.outrosEncargos)
                                    ? proposta.encargos.outrosEncargos.reduce((acc: number, it: any) => acc + (Number(it.valor) || 0), 0)
                                    : 0)
                              )}
                           </td>
                        </tr>

                        {/* MONTANTE B */}
                        <tr className="bg-[#1B4D3E] text-white border-y-2 border-white/20">
                           <th colSpan={isSpot ? 5 : 4} className="py-2.5 px-6">
                              <div className="flex items-center justify-between">
                                 <span className="uppercase tracking-widest font-bold">Montante "B" - Insumos</span>
                                 <button
                                    type="button"
                                    onClick={handleAddOutroCusto}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/20 hover:bg-white/30 active:bg-white/40 text-white rounded text-xs font-bold border border-white/40 transition-all cursor-pointer shadow-xs"
                                    title="Adicionar nova linha de custo ou serviço"
                                 >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Adicionar Linha</span>
                                 </button>
                              </div>
                           </th>
                        </tr>
                        {(() => {
                           const b = resultado?.items?.reduce((acc: any, i: any) => {
                               const d = i.detalhes?.detalheBlocoB;
                               return {
                                  ativos: acc.ativos + (i.detalhes?.ativos || 0) * (i.quantidade || 1),
                                  materiais: acc.materiais + (d?.materiais || 0) * (i.quantidade || 1),
                                  maquinas: acc.maquinas + (d?.maquinas || 0) * (i.quantidade || 1),
                                  descartaveis: acc.descartaveis + (d?.descartaveis || 0) * (i.quantidade || 1),
                                  servicos: acc.servicos + (d?.servicos || 0) * (i.quantidade || 1),
                               };
                           }, { ativos: 0, materiais: 0, maquinas: 0, descartaveis: 0, servicos: 0 }) || { ativos: 0, materiais: 0, maquinas: 0, descartaveis: 0, servicos: 0 };

                           const baseRows = [
                              ...(!isSpot ? [{ label: "Uniformes e EPI's", val: b.ativos }] : []),
                              { label: 'Materiais e produtos de limpeza', val: proposta.insumos.materiais },
                              { 
                                label: 'Máquinas e equipamentos', 
                                val: isSpot ? totalMaquinasNaoLocadas : proposta.insumos.maquinas,
                              },
                              { label: 'Descartáveis', val: proposta.insumos.descartaveis },
                              ...(isSpot ? [{ label: 'Equipamentos Locados', val: totalMaquinasLocadas }] : []),
                           ];

                           const outros = Array.isArray(proposta.insumos?.outrosCustos) ? proposta.insumos.outrosCustos : [];

                           return (
                              <>
                                 {baseRows.map((row, idx) => (
                                    <tr key={`base-${idx}`} className="border-b border-slate-200 border-dotted hover:bg-slate-50/50 transition-colors">
                                       <td colSpan={isSpot ? 4 : 3} className="py-1.5 px-6 font-bold text-slate-800">
                                          {idx + 1}) {row.label}
                                       </td>
                                       <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">
                                          {formatCurrency(row.val)}
                                       </td>
                                    </tr>
                                 ))}

                                 {outros.map((item: any, idx: number) => {
                                    const rowNumber = baseRows.length + idx + 1;
                                    return (
                                       <tr key={item.id || idx} className="border-b border-slate-200 border-dotted hover:bg-emerald-50/30 transition-colors">
                                          <td colSpan={isSpot ? 4 : 3} className="py-1.5 px-6">
                                             <div className="flex items-center gap-2">
                                                <span className="text-slate-600 font-extrabold text-xs">{rowNumber})</span>
                                                <input
                                                   type="text"
                                                   value={item.descricao || ''}
                                                   onChange={(e) => handleUpdateOutroCusto(item.id, 'descricao', e.target.value)}
                                                   placeholder="Descrição do serviço ou custo adicional..."
                                                   className="flex-1 max-w-md px-2.5 py-1 border border-slate-300 rounded-md font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-xs shadow-xs transition-all"
                                                />
                                                <button
                                                   type="button"
                                                   onClick={() => handleRemoveOutroCusto(item.id)}
                                                   className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                                   title="Excluir linha"
                                                >
                                                   <Trash2 className="w-4 h-4" />
                                                </button>
                                             </div>
                                          </td>
                                          <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">
                                             <div className="flex items-center justify-end gap-1.5">
                                                <span className="text-xs text-slate-500 font-extrabold">R$</span>
                                                <input
                                                   type="number"
                                                   step="0.01"
                                                   min="0"
                                                   value={item.valor ?? 0}
                                                   onChange={(e) => {
                                                      const val = parseFloat(e.target.value) || 0;
                                                      handleUpdateOutroCusto(item.id, 'valor', val);
                                                   }}
                                                   className="w-32 px-2.5 py-1 border border-slate-300 rounded-md text-right font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-xs shadow-xs transition-all"
                                                />
                                             </div>
                                          </td>
                                       </tr>
                                    );
                                 })}

                                 <tr className="border-b border-slate-200 bg-slate-50/60">
                                    <td colSpan={isSpot ? 5 : 4} className="py-2 px-6">
                                       <button
                                          type="button"
                                          onClick={handleAddOutroCusto}
                                          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                                       >
                                          + Adicionar nova Linha
                                       </button>
                                    </td>
                                 </tr>
                              </>
                           );
                        })()}

                        <tr className="bg-[#1B4D3E] text-white font-bold border-y border-white">
                           <td colSpan={isSpot ? 4 : 3} className="py-2.5 px-6 text-right uppercase tracking-wider">Total do Montante "B"</td>
                           <td className="py-2.5 px-6 text-right">
                              {formatCurrency(
                                 (resultado?.items?.reduce((acc: any, i: any) => acc + ((i.detalhes?.ativos || 0) * (i.quantidade || 1)), 0) || 0) + 
                                 (proposta.insumos.materiais || 0) + 
                                 (isSpot ? (totalMaquinasNaoLocadas + totalMaquinasLocadas) : (proposta.insumos.maquinas || 0)) + 
                                 (proposta.insumos.descartaveis || 0) + 
                                 (Array.isArray(proposta.insumos?.outrosCustos) && proposta.insumos.outrosCustos.length > 0
                                    ? proposta.insumos.outrosCustos.reduce((acc: number, c: any) => acc + (Number(c.valor) || 0), 0)
                                    : (proposta.insumos.servicos || 0))
                              )}
                           </td>
                        </tr>

                        {/* MONTANTE C */}
                        {!isSpot && (
                           <>
                              <tr className="bg-[#1B4D3E] text-white border-y-2 border-white/20">
                           <th colSpan={4} className="py-2.5 px-6">
                              <div className="flex items-center justify-between">
                                 <span className="uppercase tracking-widest font-bold">Montante "C" - Benefícios Detalhados</span>
                                 <button
                                    type="button"
                                    onClick={handleAddOutroBeneficio}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/20 hover:bg-white/30 active:bg-white/40 text-white rounded text-xs font-bold border border-white/40 transition-all cursor-pointer shadow-xs"
                                    title="Adicionar novo benefício ou custo adicional"
                                 >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Adicionar Linha</span>
                                 </button>
                              </div>
                           </th>
                        </tr>
                        {(() => {
                           const b = resultado?.items?.reduce((acc: any, i: any) => {
                               const d = i.detalhes?.detalheBlocoC;
                               return {
                                  va: acc.va + (d?.va || 0) * i.quantidade,
                                  vt: acc.vt + (d?.vt || 0) * i.quantidade,
                                  custosSindicato: acc.custosSindicato + (d?.custosSindicato || 0) * i.quantidade,
                                  vaFerias: acc.vaFerias + (d?.vaFerias || 0) * i.quantidade,
                                  cestaBasica: acc.cestaBasica + (d?.cestaBasica || 0) * i.quantidade,
                                  adicionalAssiduidade: acc.adicionalAssiduidade + (d?.adicionalAssiduidade || 0) * i.quantidade,
                                  descontoVA: acc.descontoVA + (d?.descontoVA || 0) * i.quantidade,
                                  descontoVT: acc.descontoVT + (d?.descontoVT || 0) * i.quantidade,
                                  exames: acc.exames + (d?.exames || 0) * i.quantidade,
                                  reservaTecnica: acc.reservaTecnica + (d?.reservaTecnica || 0) * i.quantidade,
                                  reservaTecnicaPct: d?.reservaTecnicaPct || acc.reservaTecnicaPct,
                                  manutencao: acc.manutencao + (d?.manutencao || 0) * i.quantidade,
                                  manutencaoPct: d?.manutencaoPct || acc.manutencaoPct,
                                  outros: acc.outros + (d?.outros || 0) * i.quantidade,
                               };
                            }, { va:0, vt:0, custosSindicato:0, vaFerias:0, cestaBasica:0, adicionalAssiduidade:0, descontoVA:0, descontoVT:0, exames:0, reservaTecnica:0, reservaTecnicaPct:0, manutencao:0, manutencaoPct:0, outros:0 }) || { va:0, vt:0, custosSindicato:0, vaFerias:0, cestaBasica:0, adicionalAssiduidade:0, descontoVA:0, descontoVT:0, exames:0, reservaTecnica:0, reservaTecnicaPct:0, manutencao:0, manutencaoPct:0, outros:0 };

                           const rowsBase: any[] = [
                               { label: '1) Vale Alimentação', val: b.va },
                               { label: '2) Vale Transporte', val: b.vt },
                               { label: '3) Custos com Sindicatos', val: b.custosSindicato },
                               { label: '4) Vale Alimentação Sobre Férias', val: b.vaFerias },
                               { label: '5) Cesta Básica Assiduidade(+)', val: b.cestaBasica },
                               ...(b.adicionalAssiduidade > 0 ? [{ label: '5.1) Adicional Assiduidade (Posto)', val: b.adicionalAssiduidade }] : []),
                               { label: '6) Desconto de VA(-)', val: b.descontoVA, red: true },
                               { label: '7) Desconto de VT(-)', val: b.descontoVT, red: true },
                               { label: '8) Exames Médicos', val: b.exames },
                               { label: '9) Reservas Técnicas', val: b.reservaTecnica, pct: b.reservaTecnicaPct, field: 'reservaTecnicaPct' },
                               { label: '10) Manutenção Equipamentos', val: b.manutencao, pct: b.manutencaoPct, field: 'manutencaoPct' },
                               ...(b.outros > 0 ? [{ 
                                 label: proposta.cliente.tipoProposta === 'SPOT' && proposta.insumos?.servicosDescricao
                                    ? `11) Outros (${proposta.insumos.servicosDescricao})` 
                                    : '11) Outros (especificar)', 
                                 val: b.outros 
                               }] : []),
                             ];

                           const customBeneficios = Array.isArray(proposta.premissas?.outrosBeneficios) ? proposta.premissas.outrosBeneficios : [];

                           return (
                              <>
                                 {rowsBase.map((row, i) => (
                                    <tr key={i} className="border-b border-slate-200 border-dotted">
                                        <td colSpan={row.pct !== undefined ? 2 : 3} className={"py-1 px-6 font-bold " + (row.red ? "text-red-600" : "")}>{row.label}</td>
                                        {row.field !== undefined && (
                                           <td className="py-1 px-6 text-center font-bold bg-slate-50 text-slate-500">
                                              <div className="flex items-center justify-center gap-1">
                                                 <input 
                                                    type="number" 
                                                    step="0.01"
                                                    className="w-14 bg-white border border-slate-300 text-slate-800 text-right px-1 py-0.5 rounded outline-none focus:border-[#1B4D3E]"
                                                    value={(proposta.premissas as any)[row.field]}
                                                    onChange={(e) => {
                                                       const val = (e.target.value === '' ? '' : Number(e.target.value));
                                                       setProposta({...proposta, premissas: {...proposta.premissas, [row.field]: val}});
                                                    }}
                                                 />
                                                 <span>%</span>
                                              </div>
                                           </td>
                                        )}
                                        <td className={"py-1.5 px-6 text-right bg-emerald-100/50 font-semibold " + (row.red ? "text-red-600" : "")}>
                                           {row.val < 0 ? "-" + formatCurrency(Math.abs(row.val)) : formatCurrency(row.val)}
                                        </td>
                                    </tr>
                                 ))}

                                 {customBeneficios.map((item: any, idx: number) => {
                                    const rowNumber = rowsBase.length + idx + 1;
                                    return (
                                       <tr key={item.id || idx} className="border-b border-slate-200 border-dotted hover:bg-emerald-50/30 transition-colors">
                                          <td colSpan={3} className="py-1.5 px-6">
                                             <div className="flex items-center gap-2">
                                                <span className="text-slate-600 font-extrabold text-xs">{rowNumber})</span>
                                                <input
                                                   type="text"
                                                   value={item.descricao || ''}
                                                   onChange={(e) => handleUpdateOutroBeneficio(item.id, 'descricao', e.target.value)}
                                                   placeholder="Descrição do benefício ou custo adicional..."
                                                   className="flex-1 max-w-md px-2.5 py-1 border border-slate-300 rounded-md font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-xs shadow-xs transition-all"
                                                />
                                                <button
                                                   type="button"
                                                   onClick={() => handleRemoveOutroBeneficio(item.id)}
                                                   className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                                   title="Excluir linha"
                                                >
                                                   <Trash2 className="w-4 h-4" />
                                                </button>
                                             </div>
                                          </td>
                                          <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">
                                             <div className="flex items-center justify-end gap-1.5">
                                                <span className="text-xs text-slate-500 font-extrabold">R$</span>
                                                <input
                                                   type="number"
                                                   step="0.01"
                                                   min="0"
                                                   value={item.valor ?? 0}
                                                   onChange={(e) => {
                                                      const val = parseFloat(e.target.value) || 0;
                                                      handleUpdateOutroBeneficio(item.id, 'valor', val);
                                                   }}
                                                   className="w-32 px-2.5 py-1 border border-slate-300 rounded-md text-right font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-xs shadow-xs transition-all"
                                                />
                                             </div>
                                          </td>
                                       </tr>
                                    );
                                 })}

                                 <tr className="border-b border-slate-200 bg-slate-50/60">
                                    <td colSpan={4} className="py-2 px-6">
                                       <button
                                          type="button"
                                          onClick={handleAddOutroBeneficio}
                                          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                                       >
                                          + Adicionar nova Linha
                                       </button>
                                    </td>
                                 </tr>

                                 <tr className="bg-[#1B4D3E] text-white font-bold border-y border-white">
                                    <td colSpan={3} className="py-2.5 px-6 text-right uppercase tracking-wider">Total do Montante "C"</td>
                                    <td className="py-2.5 px-6 text-right">
                                       {formatCurrency(
                                          (resultado?.items?.reduce((acc: any, i: any) => acc + ((i.detalhes?.beneficios || 0) * i.quantidade), 0) || 0) +
                                          customBeneficios.reduce((acc: number, it: any) => acc + (Number(it.valor) || 0), 0)
                                       )}
                                    </td>
                                 </tr>
                              </>
                           );
                        })()}
                           </>
                        )}
                        {/* MONTANTE D - BDI */}
                        <tr className="bg-[#1B4D3E] text-white border-y-2 border-white/20">
                           <th colSpan={isSpot ? 5 : 4} className="py-2 text-center uppercase tracking-widest font-bold">Montante "D" - BDI</th>
                        </tr>
                        <tr className="border-b border-slate-200 border-dotted">
                           <td className="py-1.5 px-6 font-bold w-[50%]">Administração</td>
                           <td colSpan={isSpot ? 3 : 2} className="py-1.5 px-6 text-center font-bold bg-slate-50">{proposta.premissas.taxaAdm.toFixed(2)}%</td>
                           <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">
                              {formatCurrency(resultado?.taxaAdm || 0)}
                           </td>
                        </tr>
                        <tr className="border-b border-slate-200 border-dotted">
                            <td className="py-1.5 px-6 font-bold">Lucro</td>
                            <td colSpan={isSpot ? 3 : 2} className="py-1.5 px-6 text-center font-bold bg-slate-50">{proposta.premissas.margemLucro.toFixed(2)}%</td>
                            <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">
                               {formatCurrency(resultado?.margemLucro || 0)}
                            </td>
                         </tr>
                         <tr className="border-b border-slate-200 border-dotted">
                            <td className="py-1.5 px-6 font-bold">Comissão do Vendedor</td>
                            <td colSpan={isSpot ? 3 : 2} className="py-1.5 px-6 text-center font-bold bg-slate-50">{(proposta.premissas.comissaoVendedor ?? 0).toFixed(2)}%</td>
                            <td className="py-1.5 px-6 text-right bg-emerald-100/50 font-semibold">
                               {formatCurrency(resultado?.comissaoVendedor || 0)}
                            </td>
                         </tr>
                        <tr className="bg-[#599e41] text-white font-bold border-y border-[#488234]">
                           <td colSpan={isSpot ? 4 : 3} className="py-2.5 px-6 text-right uppercase tracking-wider">Total dos Montantes "A+B+C+D"</td>
                           <td className="py-2.5 px-6 text-right">
                              {formatCurrency((resultado?.custoDiretoTotal || 0) + (resultado?.taxaAdm || 0) + (resultado?.margemLucro || 0) + (resultado?.comissaoVendedor || 0))}
                           </td>
                        </tr>

                        {/* IMPOSTOS (POR DENTRO S/ SERVIÇOS + CBS/IBS POR FORA S/ BASE SEM ISS) */}
                        {(() => {
                           const todosTributos = Array.isArray(resultado?.tributosDetalhados) && resultado.tributosDetalhados.length > 0
                              ? resultado.tributosDetalhados
                              : proposta.premissas.tributos.map((t: any) => ({
                                   id: t.id,
                                   nome: t.nome,
                                   percentNominal: Number(t.percent) || 0,
                                   percentVisualExtrato: Number(t.percent) || 0,
                                   valor: (resultado?.faturamentoBruto || 0) * ((Number(t.percent) || 0) / 100),
                                   baseCalculo: resultado?.faturamentoBruto || 0,
                                   tipoCalculo: 'POR_DENTRO',
                                }));

                           const tributosDentro = todosTributos.filter((t: any) => t.tipoCalculo !== 'POR_FORA');
                           const tributosFora = todosTributos.filter((t: any) => t.tipoCalculo === 'POR_FORA');
                           const hasPorFora = tributosFora.length > 0;

                           const somaDentroPct = tributosDentro.reduce((acc: number, t: any) => acc + (Number(t.percentNominal) || 0), 0);
                           const somaDentroVal = tributosDentro.reduce((acc: number, t: any) => acc + (Number(t.valor) || 0), 0);
                           const somaForaPct = tributosFora.reduce((acc: number, t: any) => acc + (Number(t.percentNominal) || 0), 0);
                           const somaForaVal = tributosFora.reduce((acc: number, t: any) => acc + (Number(t.valor) || 0), 0);
                           const precoBaseServico = Number(resultado?.precoBaseSemIva) || ((resultado?.faturamentoBruto || 0) - somaForaVal);
                           const baseSemIss = Number(resultado?.baseCalculoIva) || precoBaseServico;

                           return (
                              <>
                                 <tr className="bg-[#8ec277] text-slate-900 border-b border-white">
                                    <td className="py-2 px-6 font-bold uppercase">
                                       {hasPorFora ? 'Impostos s/ Serviços (Por Dentro)' : 'Impostos'}
                                    </td>
                                    <td colSpan={isSpot ? 3 : 2} className="py-2 px-6 text-center font-bold">
                                       {somaDentroPct.toFixed(2)}%
                                    </td>
                                    <td className="py-2 px-6 text-right font-bold">{formatCurrency(somaDentroVal)}</td>
                                 </tr>
                                 {tributosDentro.map((t: any, i: number) => (
                                    <tr key={t.id || `dentro-${i}`} className="border-b border-slate-200 border-dotted">
                                       <td className="py-1 px-6 font-bold">{t.nome}</td>
                                       <td colSpan={isSpot ? 3 : 2} className="py-1 px-6 text-center font-bold bg-slate-50">
                                          {Number(t.percentNominal).toFixed(2)}%
                                       </td>
                                       <td className="py-1 px-6 text-right bg-emerald-100/50 font-semibold">
                                          {formatCurrency(Number(t.valor) || 0)}
                                       </td>
                                    </tr>
                                 ))}

                                 {hasPorFora && (
                                    <>
                                       <tr className="bg-slate-800 text-white font-bold border-y border-slate-700">
                                          <td colSpan={isSpot ? 4 : 3} className="py-2.5 px-6 text-right uppercase tracking-wider">
                                             Valor da Prestação dos Serviços (Base Antes da CBS/IBS)
                                          </td>
                                          <td className="py-2.5 px-6 text-right font-bold">
                                             {formatCurrency(precoBaseServico)}
                                          </td>
                                       </tr>
                                       <tr className="bg-amber-100 text-slate-900 border-b border-amber-200">
                                          <td className="py-2 px-6 font-bold uppercase">
                                             IVA Sobre Consumo — Por Fora (Base s/ ISS: {formatCurrency(baseSemIss)})
                                          </td>
                                          <td colSpan={isSpot ? 3 : 2} className="py-2 px-6 text-center font-bold">
                                             {somaForaPct.toFixed(2)}%
                                          </td>
                                          <td className="py-2 px-6 text-right font-bold">{formatCurrency(somaForaVal)}</td>
                                       </tr>
                                       {tributosFora.map((t: any, i: number) => (
                                          <tr key={t.id || `fora-${i}`} className="border-b border-slate-200 border-dotted">
                                             <td className="py-1 px-6 font-bold">
                                                {t.nome}
                                                <span className="ml-1.5 text-[10px] font-semibold text-slate-500">
                                                   (Incidente por fora s/ {formatCurrency(Number(t.baseCalculo) || baseSemIss)} — sem ISS)
                                                </span>
                                             </td>
                                             <td colSpan={isSpot ? 3 : 2} className="py-1 px-6 text-center font-bold bg-amber-50/60">
                                                {Number(t.percentNominal).toFixed(2)}%
                                             </td>
                                             <td className="py-1 px-6 text-right bg-amber-50/60 font-semibold">
                                                {formatCurrency(Number(t.valor) || 0)}
                                             </td>
                                          </tr>
                                       ))}
                                    </>
                                 )}
                              </>
                           );
                        })()}

                        {/* TOTAIS FINAIS */}
                        <tr className="bg-[#1B4D3E] text-white font-black border-t-4 border-white text-sm tracking-widest">
                           <td colSpan={isSpot ? 4 : 3} className="py-5 px-6 text-right uppercase">Total dos Montantes "A+B+C+D" + Impostos</td>
                           <td className="py-5 px-6 text-right text-white !text-white">
                              {formatCurrency(resultado?.faturamentoBruto || 0)}
                           </td>
                        </tr>
                        {!isSpot && (
                           <tr className="bg-black text-white font-black border-t border-slate-800 text-xs tracking-widest uppercase">
                              <td colSpan={isSpot ? 4 : 3} className="py-4 px-6 text-right">Valor Total Anual do Contrato</td>
                              <td className="py-4 px-6 text-right text-white !text-white">
                                 {formatCurrency((resultado?.faturamentoBruto || 0) * 12)}
                              </td>
                           </tr>
                        )}
                     </tbody>
                 </table>
              </div>
           )}

         {/* ABA 6: RESUMO DA PROPOSTA */}
            {activeTab === 'resumo' && (() => {
              const fc = formatCurrency;
              const divisorTributos = resultado?.divisor || 1;
              const txAdm = (proposta.premissas.taxaAdm || 0) / 100;
              const txLucro = (proposta.premissas.margemLucro || 0) / 100;

              // Função auxiliar para aplicar a cascata solicitada a um custo direto
              const applyCascata = (custo: any) => {
                const cD = Number(custo) || 0;
                const comAdm = cD * (1 + txAdm);
                const comLucro = comAdm * (1 + txLucro);
                return divisorTributos > 0 ? (comLucro / divisorTributos) : comLucro;
              };

               return (
                <div className="space-y-6">

                  {/* SELETOR DE VISÃO DO RESUMO (VISÃO 01 SEPARADA vs VISÃO 02 CONSOLIDADA) */}
                  <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                    <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                      Formato do Resumo da Proposta:
                    </div>
                    <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setResumoViewMode('separada')}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                          resumoViewMode === 'separada'
                            ? 'bg-[#1B4D3E] text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Visão 01 · Separada (Mão de Obra + Insumos)
                      </button>
                      <button
                        type="button"
                        onClick={() => setResumoViewMode('consolidada')}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                          resumoViewMode === 'consolidada'
                            ? 'bg-[#1B4D3E] text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Visão 02 · Consolidada (Tudo Incluso por Posto)
                      </button>
                    </div>
                  </div>

                  {resumoViewMode === 'consolidada' ? (() => {
                    const matByUnit = new Map<string, number>();
                    const maqByUnit = new Map<string, number>();
                    const descByUnit = new Map<string, number>();
                    let globalMat = 0;
                    let globalMaq = 0;
                    let globalDesc = 0;

                    const detMat = Array.isArray(proposta.insumos?.detalheMateriais) ? proposta.insumos.detalheMateriais : [];
                    if (detMat.length > 0) {
                      detMat.forEach((it: any) => {
                        const v = applyCascata(Number(it.custoMensal || 0));
                        const u = String(it.unidadeVinculada || '').trim();
                        if (u) matByUnit.set(u, (matByUnit.get(u) || 0) + v);
                        else globalMat += v;
                      });
                    } else if (Number(proposta.insumos?.materiais || 0) > 0) {
                      globalMat += applyCascata(Number(proposta.insumos.materiais));
                    }

                    const detMaq = Array.isArray(proposta.insumos?.detalheMaquinas) ? proposta.insumos.detalheMaquinas : [];
                    if (detMaq.length > 0) {
                      detMaq.forEach((it: any) => {
                        const v = applyCascata(Number(it.custoMensal || 0));
                        const u = String(it.unidadeVinculada || '').trim();
                        if (u) maqByUnit.set(u, (maqByUnit.get(u) || 0) + v);
                        else globalMaq += v;
                      });
                    } else if (Number(proposta.insumos?.maquinas || 0) > 0) {
                      globalMaq += applyCascata(Number(proposta.insumos.maquinas));
                    }

                    const detDesc = Array.isArray(proposta.insumos?.detalheDescartaveis) ? proposta.insumos.detalheDescartaveis : [];
                    if (detDesc.length > 0) {
                      detDesc.forEach((it: any) => {
                        const v = applyCascata(Number(it.custoMensal || 0));
                        const u = String(it.unidadeVinculada || '').trim();
                        if (u) descByUnit.set(u, (descByUnit.get(u) || 0) + v);
                        else globalDesc += v;
                      });
                    } else if (Number(proposta.insumos?.descartaveis || 0) > 0) {
                      globalDesc += applyCascata(Number(proposta.insumos.descartaveis));
                    }

                    const outrosCustosVal = applyCascata(
                      Array.isArray(proposta.insumos?.outrosCustos) && proposta.insumos.outrosCustos.length > 0
                        ? proposta.insumos.outrosCustos.reduce((acc: number, c: any) => acc + (Number(c.valor) || 0), 0)
                        : Number(proposta.insumos?.servicos || 0)
                    );

                    // Garante que insumos vinculados a uma Identificação entrem 1 única vez (sem duplicar se houver 2 postos na mesma unidade)
                    const consumedUnits = new Set<string>();
                    const rows = (proposta.equipe || []).map((p: any, idx: number) => {
                      const itemRes = resultado?.items?.find((x: any) => x.id === p.id);
                      const maoDeObra = Number(itemRes?.precoVenda || 0);
                      const isSpotItem = isSpot || p.tipoItem === 'SPOT';
                      const qty = isSpotItem ? Number(p.quantidadeDemanda ?? p.quantidade ?? 1) : Number(p.quantidade || 1);
                      const ident = String(p.identificacao || '').trim();

                      let mat = 0;
                      let maq = 0;
                      let desc = 0;
                      if (ident && !consumedUnits.has(ident)) {
                        consumedUnits.add(ident);
                        mat = matByUnit.get(ident) || 0;
                        maq = maqByUnit.get(ident) || 0;
                        desc = descByUnit.get(ident) || 0;
                      }
                      return {
                        id: p.id || idx,
                        idx,
                        nomeCargo: p.nomeCargo,
                        identificacao: ident,
                        escala: p.escala || '—',
                        qty,
                        unidadeMedida: p.unidadeMedida === 'MES' ? 'MÊS' : (p.unidadeMedida || 'DIA'),
                        maoDeObra,
                        mat,
                        maq,
                        desc,
                        total: maoDeObra + mat + maq + desc,
                      };
                    });

                    // Qualquer insumo vinculado a uma unidade que não está mais na equipe cai em Globais para não sumir do total
                    for (const [u, v] of matByUnit.entries()) if (!consumedUnits.has(u)) globalMat += v;
                    for (const [u, v] of maqByUnit.entries()) if (!consumedUnits.has(u)) globalMaq += v;
                    for (const [u, v] of descByUnit.entries()) if (!consumedUnits.has(u)) globalDesc += v;

                    const globalTotal = globalMat + globalMaq + globalDesc + outrosCustosVal;

                    return (
                      <div className="bg-white border border-slate-300 rounded-md shadow-sm overflow-hidden">
                        <div className="bg-[#1B4D3E] px-6 py-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <UserCheck size={16} className="text-emerald-300" />
                            <h2 className="text-xs font-black text-white uppercase tracking-widest">
                              Resumo Consolidado — Mão de Obra + Materiais + Equipamentos por Posto / Identificação
                            </h2>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-200 uppercase">Preço de Venda Final</span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs text-slate-800">
                            <thead>
                              <tr className="bg-[#1B4D3E] text-white text-[10px] font-bold uppercase tracking-wider">
                                <th className="px-3 py-2 w-10 text-center">Item</th>
                                <th className="px-3 py-2">Descrição — Mão de Obra</th>
                                <th className="px-3 py-2">Identificação</th>
                                <th className="px-3 py-2">Escala</th>
                                <th className="px-3 py-2 text-center">Qtd.</th>
                                {isSpot && <th className="px-3 py-2 text-center">Unidade</th>}
                                <th className="px-3 py-2 text-right">Mão de Obra</th>
                                <th className="px-3 py-2 text-right">Materiais</th>
                                <th className="px-3 py-2 text-right">Máquinas</th>
                                <th className="px-3 py-2 text-right">Descartáveis</th>
                                <th className="px-3 py-2 text-right">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rows.length === 0 ? (
                                <tr>
                                  <td colSpan={isSpot ? 11 : 10} className="px-6 py-8 text-center text-slate-400 italic">
                                    Nenhum colaborador no Quadro de Equipe (Aba 4).
                                  </td>
                                </tr>
                              ) : (
                                rows.map((r: any) => (
                                  <tr key={r.id} className={`border-b border-slate-200 ${r.idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                                    <td className="px-3 py-2 text-center font-bold text-slate-500">{r.idx + 1}</td>
                                    <td className="px-3 py-2 font-semibold text-slate-800">{r.nomeCargo}</td>
                                    <td className="px-3 py-2 font-medium text-slate-700">{r.identificacao || '—'}</td>
                                    <td className="px-3 py-2 font-medium text-slate-700">{r.escala}</td>
                                    <td className="px-3 py-2 text-center font-bold text-slate-800">{r.qty}</td>
                                    {isSpot && <td className="px-3 py-2 text-center uppercase font-bold text-slate-600">{r.unidadeMedida}</td>}
                                    <td className="px-3 py-2 text-right text-slate-700">{fc(r.maoDeObra)}</td>
                                    <td className="px-3 py-2 text-right text-slate-700">{fc(r.mat)}</td>
                                    <td className="px-3 py-2 text-right text-slate-700">{fc(r.maq)}</td>
                                    <td className="px-3 py-2 text-right text-slate-700">{fc(r.desc)}</td>
                                    <td className="px-3 py-2 text-right font-black bg-emerald-50 text-emerald-800">{fc(r.total)}</td>
                                  </tr>
                                ))
                              )}
                              {globalTotal > 0.01 && (
                                <tr className="border-b border-slate-200 bg-amber-50/40">
                                  <td className="px-3 py-2 text-center font-bold text-slate-400">—</td>
                                  <td colSpan={isSpot ? 5 : 4} className="px-3 py-2 font-semibold text-slate-600 italic">
                                    Itens Globais (Sem vínculo de unidade){outrosCustosVal > 0 ? ' + Outros Custos' : ''}
                                  </td>
                                  <td className="px-3 py-2 text-right text-slate-500">—</td>
                                  <td className="px-3 py-2 text-right text-slate-700">{fc(globalMat + outrosCustosVal)}</td>
                                  <td className="px-3 py-2 text-right text-slate-700">{fc(globalMaq)}</td>
                                  <td className="px-3 py-2 text-right text-slate-700">{fc(globalDesc)}</td>
                                  <td className="px-3 py-2 text-right font-bold text-slate-800 bg-amber-50">{fc(globalTotal)}</td>
                                </tr>
                              )}
                            </tbody>
                            <tfoot>
                              <tr className="bg-[#1B4D3E] text-white font-black">
                                <td colSpan={isSpot ? 10 : 9} className="px-3 py-2.5 text-right uppercase tracking-wider text-xs">
                                  Total Geral Consolidado (Preço de Venda Final)
                                </td>
                                <td className="px-3 py-2.5 text-right text-white !text-white">
                                  {fc(resultado?.faturamentoBruto || 0)}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>
                    );
                  })() : (
                  <>
                  {/* BLOCO 1: MÃO DE OBRA */}
                  <div className="bg-white border border-slate-300 rounded-md shadow-sm overflow-hidden">
                    <div className="bg-[#1B4D3E] px-6 py-3 flex items-center gap-2">
                      <UserCheck size={16} className="text-emerald-300" />
                      <h2 className="text-xs font-black text-white uppercase tracking-widest">1) Mão de Obra — Quadro de Colaboradores</h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs text-slate-800">
                        <thead>
                          <tr className="bg-[#1B4D3E] text-white text-[10px] font-bold uppercase tracking-wider">
                            <th className="px-4 py-2 w-10 text-center">Item</th>
                            <th className="px-4 py-2">Descrição — Mão de Obra</th>
                            <th className="px-4 py-2">Identificação</th>
                            <th className="px-4 py-2">Escala</th>
                            <th className="px-4 py-2 text-center">Qtd.</th>
                            {isSpot && <th className="px-4 py-2 text-center">Unidade</th>}
                            <th className="px-4 py-2 text-right">Preço Unit. Venda</th>
                            <th className="px-4 py-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {proposta.equipe.length === 0 ? (
                            <tr><td colSpan={isSpot ? 8 : 7} className="px-6 py-8 text-center text-slate-400 italic">Nenhum colaborador no Quadro de Equipe (Aba 4).</td></tr>
                          ) : (
                            proposta.equipe.map((p: any, idx: number) => {
                              const itemRes = resultado?.items?.find((x: any) => x.id === p.id);
                              const precoVendaItem = itemRes?.precoVenda || 0;
                              const isSpotItem = isSpot || p.tipoItem === 'SPOT';
                              const qty = isSpotItem ? Number(p.quantidadeDemanda ?? p.quantidade ?? 1) : Number(p.quantidade || 1);
                              const precoUnitario = qty > 0 ? (precoVendaItem / qty) : 0;
                              return (
                                <tr key={p.id} className={`border-b border-slate-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                                  <td className="px-4 py-2 text-center font-bold text-slate-500">{idx + 1}</td>
                                  <td className="px-4 py-2 font-semibold text-slate-800">{p.nomeCargo}</td>
                                  <td className="px-4 py-2 font-medium text-slate-700">{p.identificacao || '—'}</td>
                                  <td className="px-4 py-2 font-medium text-slate-700">{p.escala || '—'}</td>
                                  <td className="px-4 py-2 text-center font-bold text-slate-800">{qty}</td>
                                  {isSpot && <td className="px-4 py-2 text-center uppercase font-bold text-slate-600">{p.unidadeMedida === 'MES' ? 'MÊS' : (p.unidadeMedida || 'DIA')}</td>}
                                  <td className="px-4 py-2 text-right text-slate-700">{fc(precoUnitario)}</td>
                                  <td className="px-4 py-2 text-right font-semibold bg-emerald-50 text-emerald-800">{fc(precoVendaItem)}</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                        <tfoot>
                          <tr className="bg-[#1B4D3E] text-white font-black">
                            <td colSpan={isSpot ? 7 : 6} className="px-4 py-2.5 text-right uppercase tracking-wider text-xs">Subtotal Mão de Obra (Preço de Venda Final)</td>
                            <td className="px-4 py-2.5 text-right text-white !text-white">
                               {fc(resultado?.items?.reduce((acc: any, i: any) => acc + (i.precoVenda || 0), 0) || 0)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {/* BLOCO 2: INSUMOS */}
                  <div className="bg-white border border-slate-300 rounded-md shadow-sm overflow-hidden">
                    <div className="bg-[#0B2E24] px-6 py-3 flex items-center gap-2">
                      <ClipboardList size={16} className="text-slate-300" />
                      <h2 className="text-xs font-black text-white uppercase tracking-widest">2) Materiais, Equipamentos e Insumos</h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs text-slate-800">
                        <thead>
                          <tr className="bg-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200">
                            <th className="px-6 py-2 w-10 text-center">Item</th>
                            <th className="px-6 py-2">Descrição</th>
                            <th className="px-6 py-2 text-right w-48">Preço de Venda (R$)</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-slate-200 hover:bg-slate-50">
                            <td className="px-6 py-2.5 text-center font-bold text-slate-500">2</td>
                            <td className="px-6 py-2.5 font-semibold text-slate-700">Materiais e produtos de limpeza</td>
                            <td className="px-6 py-2.5 text-right font-bold text-slate-800">
                              {fc(applyCascata(proposta.insumos.materiais))}
                            </td>
                          </tr>
                          <tr className="border-b border-slate-200 hover:bg-slate-50">
                            <td className="px-6 py-2.5 text-center font-bold text-slate-500">3</td>
                            <td className="px-6 py-2.5 font-semibold text-slate-700">Máquinas e equipamentos</td>
                            <td className="px-6 py-2.5 text-right font-bold text-slate-800">
                              {fc(applyCascata(isSpot ? totalMaquinasNaoLocadas : proposta.insumos.maquinas))}
                            </td>
                          </tr>
                          <tr className="border-b border-slate-200 hover:bg-slate-50">
                            <td className="px-6 py-2.5 text-center font-bold text-slate-500">4</td>
                            <td className="px-6 py-2.5 font-semibold text-slate-700">Descartáveis</td>
                            <td className="px-6 py-2.5 text-right font-bold text-slate-800">
                              {fc(applyCascata(proposta.insumos.descartaveis))}
                            </td>
                          </tr>
                          {isSpot && (
                            <tr className="border-b border-slate-200 hover:bg-slate-50">
                              <td className="px-6 py-2.5 text-center font-bold text-slate-500">5</td>
                              <td className="px-6 py-2.5 font-semibold text-slate-700">Equipamentos Locados</td>
                              <td className="px-6 py-2.5 text-right font-bold text-slate-800">
                                {fc(applyCascata(totalMaquinasLocadas))}
                              </td>
                            </tr>
                          )}
                          {(Array.isArray(proposta.insumos?.outrosCustos) && proposta.insumos.outrosCustos.length > 0) ? (
                            proposta.insumos.outrosCustos.map((item: any, idx: number) => (
                              <tr key={item.id || idx} className="border-b border-slate-200 hover:bg-slate-50">
                                <td className="px-6 py-2.5 text-center font-bold text-slate-500">{(isSpot ? 6 : 5) + idx}</td>
                                <td className="px-6 py-2.5 font-semibold text-slate-700">{item.descricao || 'Custo / Serviço Adicional'}</td>
                                <td className="px-6 py-2.5 text-right font-bold text-slate-800">
                                  {fc(applyCascata(Number(item.valor) || 0))}
                                </td>
                              </tr>
                            ))
                          ) : ((proposta.insumos?.servicos || 0) > 0 ? (
                            <tr className="border-b border-slate-200 hover:bg-slate-50">
                              <td className="px-6 py-2.5 text-center font-bold text-slate-500">{isSpot ? 6 : 5}</td>
                              <td className="px-6 py-2.5 font-semibold text-slate-700">
                                {proposta.insumos?.servicosDescricao ? `Serviços (${proposta.insumos.servicosDescricao})` : 'Serviços'}
                              </td>
                              <td className="px-6 py-2.5 text-right font-bold text-slate-800">
                                {fc(applyCascata(proposta.insumos.servicos))}
                              </td>
                            </tr>
                          ) : null)}
                        </tbody>
                        <tfoot>
                          <tr className="bg-[#0B2E24] text-white font-black">
                            <td colSpan={2} className="px-6 py-2.5 text-right uppercase tracking-wider text-xs">Subtotal Materiais e Insumos (Preço de Venda Final)</td>
                            <td className="px-6 py-2.5 text-right text-white !text-white">
                              {fc(applyCascata(
                                Number(proposta.insumos.materiais || 0) + 
                                Number(isSpot ? (totalMaquinasNaoLocadas + totalMaquinasLocadas) : proposta.insumos.maquinas || 0) + 
                                Number(proposta.insumos.descartaveis || 0) + 
                                Number(
                                  Array.isArray(proposta.insumos?.outrosCustos) && proposta.insumos.outrosCustos.length > 0
                                    ? proposta.insumos.outrosCustos.reduce((acc: number, c: any) => acc + (Number(c.valor) || 0), 0)
                                    : (proposta.insumos.servicos || 0)
                                )
                              ))}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                  </>
                  )}

                  {/* BLOCO TOTAL GERAL */}
                  <div className="bg-[#1B4D3E] p-8 rounded-xl border-t-4 border-emerald-400 flex flex-col md:flex-row justify-between items-center gap-6 shadow-xl">
                    <div className="text-white">
                      <h3 className="text-sm font-black uppercase tracking-widest text-emerald-300 mb-1">Total Geral da Proposta</h3>
                      <p className="text-[10px] font-bold text-emerald-100/60 uppercase">Mão de Obra + Insumos Globais — Valor Final de Venda</p>
                    </div>
                    <div className="text-5xl font-black text-white !text-white tracking-tighter">
                      {fc(resultado?.faturamentoBruto || 0)}
                    </div>
                  </div>

                </div>
              );
            })()}

           {/* ABA 7: DRE - ORÇAMENTO EXECUTIVO E DRE ULTRA PREMIUM */}
            {activeTab === 'dre' && (() => {
               // 1. Cálculos de Remuneração e Adicionais dos Colaboradores (100% reconciliado com o Pricing Engine / CCT)
               let totalSalarios = 0;
               let totalInsalubridade = 0;
               let totalPericulosidade = 0;
               let totalNoturno = 0;
               let totalIntrajornada = 0;
               let totalDsr = 0;
               let totalOutrosAdicionais = 0;

               proposta.equipe.forEach((colab: any) => {
                  const qty = Number(colab.quantidade) || 1;
                  const itemEngine = resultado?.items?.find((x: any) => x.id === colab.id);
                  const dA = itemEngine?.detalhes?.detalheBlocoA;
                  const cargo = colab.cargo || {};
                  const param = colab.parametrosPosto || {};
                  const cctEfetiva = colab.cctBase || {};
                  const salarioMinimoRef = Number(cctEfetiva.salarioMinimo) || 1621;

                  if (dA) {
                     const salBase = Number(dA.salarioBase) || 0;
                     let insalVal = Number(dA.insalubridade) || 0;
                     let outrosVal = Number(dA.outros) || 0;

                     // Quando a CCT (ex.: SIEMACO Coletores) grava o adicional de insalubridade (10%, 20% ou 40% do SM/Piso) em cargo.gratificacoes:
                     const gratCargo = Number(cargo.gratificacoes) || 0;
                     const pareceInsalubridadeNaGrat =
                        insalVal === 0 &&
                        gratCargo > 0 &&
                        outrosVal >= gratCargo &&
                        ([0.1, 0.2, 0.4].some((f) => Math.abs(gratCargo - salarioMinimoRef * f) < 1.5) ||
                         [0.1, 0.2, 0.4].some((f) => Math.abs(gratCargo - salBase * f) < 1.5));

                     if (pareceInsalubridadeNaGrat) {
                        insalVal += gratCargo;
                        outrosVal = Math.max(0, outrosVal - gratCargo);
                     }

                     totalSalarios += salBase * qty;
                     totalInsalubridade += insalVal * qty;
                     totalPericulosidade += (Number(dA.periculosidade) || 0) * qty;
                     totalNoturno += (Number(dA.noturno) || 0) * qty;
                     totalIntrajornada += (Number(dA.intrajornada) || 0) * qty;
                     totalDsr += (Number(dA.dsr) || 0) * qty;
                     totalOutrosAdicionais += outrosVal * qty;
                  } else {
                     const salarioBase = Number(cargo.pisoSalarial || 0) || 0;
                     const temPericulosidade = param.periculosidade !== undefined ? param.periculosidade : (cargo.periculosidade || false);
                     const adicionalPericulosidade = temPericulosidade ? salarioBase * 0.3 : 0;

                     const pctInsalubridade = param.insalubridadePercent !== undefined ? param.insalubridadePercent : (cargo.insalubridadePercent || 0);
                     const baseInsalubridade = cctEfetiva.insalubridadeBase === 'SALARIO' ? salarioBase : salarioMinimoRef;
                     let adicionalInsalubridade = baseInsalubridade * (pctInsalubridade / 100);

                     let adicionalNoturno = 0;
                     if (param.adicionalNoturnoHoras > 0) {
                       const valorHora = salarioBase / 220;
                       adicionalNoturno = (valorHora * 0.2) * param.adicionalNoturnoHoras;
                     }

                     let intrajornada = 0;
                     if (param.intrajornadaHoras > 0) {
                       const valorHora = salarioBase / 220;
                       intrajornada = (valorHora * 1.5) * param.intrajornadaHoras;
                     }

                     let dsrAdicionais = 0;
                     if (param.dsrPercent > 0) {
                       dsrAdicionais = (adicionalNoturno + intrajornada) * (param.dsrPercent / 100);
                     }

                     const adicionalExtra = Number(param.adicionalExtraValor) || 0;
                     const adicionalExtraIncide = param.adicionalExtraIncideEncargos !== false;
                     const gratCargo = Number(cargo.gratificacoes) || 0;
                     let outrosCargo =
                        (Number(cargo.adicionalCopa) || 0) +
                        gratCargo +
                        (Number(cargo.assiduidade) || 0) +
                        (Number(cargo.anuenio) || 0) +
                        (adicionalExtraIncide && adicionalExtra > 0 ? adicionalExtra : 0);

                     const pareceInsalubridadeNaGrat =
                        adicionalInsalubridade === 0 &&
                        gratCargo > 0 &&
                        ([0.1, 0.2, 0.4].some((f) => Math.abs(gratCargo - salarioMinimoRef * f) < 1.5) ||
                         [0.1, 0.2, 0.4].some((f) => Math.abs(gratCargo - salarioBase * f) < 1.5));

                     if (pareceInsalubridadeNaGrat) {
                        adicionalInsalubridade += gratCargo;
                        outrosCargo = Math.max(0, outrosCargo - gratCargo);
                     }

                     totalSalarios += salarioBase * qty;
                     totalInsalubridade += adicionalInsalubridade * qty;
                     totalPericulosidade += adicionalPericulosidade * qty;
                     totalNoturno += adicionalNoturno * qty;
                     totalIntrajornada += intrajornada * qty;
                     totalDsr += dsrAdicionais * qty;
                     totalOutrosAdicionais += outrosCargo * qty;
                  }
               });

               const totalRemuneracaoBase = totalSalarios + totalInsalubridade + totalPericulosidade + totalNoturno + totalIntrajornada + totalDsr + totalOutrosAdicionais;

               // 2. Cálculos de Encargos Parametrizados na Tela (+ encargos customizados se houver)
               const totalCustomEncargos = Array.isArray(proposta.encargos?.outrosEncargos)
                  ? proposta.encargos.outrosEncargos.reduce((acc: number, c: any) => acc + (Number(c.valor) || 0), 0)
                  : 0;
               const encargosValores = {
                  fgts: totalRemuneracaoBase * (dreEncargos.fgts / 100),
                  decimoTerceiro: totalRemuneracaoBase * (dreEncargos.decimoTerceiro / 100),
                  ferias: totalRemuneracaoBase * (dreEncargos.ferias / 100),
                  fgtsRescisorio: totalRemuneracaoBase * (dreEncargos.fgtsRescisorio / 100),
                  outros: totalRemuneracaoBase * (dreEncargos.outros / 100) + totalCustomEncargos,
                  inss: totalRemuneracaoBase * (dreEncargos.inss / 100)
               };
               const totalEncargosSociais = Object.values(encargosValores).reduce((a, b) => a + b, 0);

               // 3. Cálculos de Benefícios a partir do Pricing Engine (incluindo Cesta/Assiduidade Indenizatória integral sem desconto!)
               const totalVT = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.vt || 0) * i.quantidade), 0) || 0;
               const totalVA = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.va || 0) * i.quantidade), 0) || 0;
               const totalVAFerias = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.vaFerias || 0) * i.quantidade), 0) || 0;
               const totalCesta = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.cestaBasica || 0) * i.quantidade), 0) || 0;
               const totalAssiduidadeIndenizatoria = resultado?.items?.reduce((acc: number, i: any) => {
                  const qty = Number(i.quantidade) || 1;
                  const assidPosto = Number(i.detalhes?.detalheBlocoC?.adicionalAssiduidade) || 0;
                  const extraIndeniz = Number(i.detalhes?.outrosBlocoA ?? i.detalhes?.detalheBlocoC?.adicionalExtraIndenizatorio) || 0;
                  return acc + (assidPosto + extraIndeniz) * qty;
               }, 0) || 0;
               const totalCestaEAssiduidade = totalCesta + totalAssiduidadeIndenizatoria;
               const totalSindicato = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.custosSindicato || 0) * i.quantidade), 0) || 0;
               const totalReservaTecnica = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.reservaTecnica || 0) * i.quantidade), 0) || 0;
               const totalOutrosBen = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.outros || 0) * i.quantidade), 0) || 0;
               const totalCustomBeneficios = Array.isArray(proposta.premissas?.outrosBeneficios)
                  ? proposta.premissas.outrosBeneficios.reduce((acc: number, b: any) => acc + (Number(b.valor) || 0), 0)
                  : 0;
               const totalDescontoVA = Math.abs(resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.descontoVA || 0) * i.quantidade), 0) || 0);
               const totalDescontoVT = Math.abs(resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.descontoVT || 0) * i.quantidade), 0) || 0);

               const totalBeneficiosSubtotal = (totalVT + totalVA + totalVAFerias + totalCestaEAssiduidade + totalSindicato + totalReservaTecnica + totalOutrosBen + totalCustomBeneficios) - (totalDescontoVA + totalDescontoVT);

               // 4. Cálculos de SSMA
               const totalEpi = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.ativos || 0) * i.quantidade), 0) || 0;
               const totalExames = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.exames || 0) * i.quantidade), 0) || 0;
               const totalSSMASubtotal = totalEpi + totalExames;

               // 5. Materiais, Descartáveis e Equipamentos
               const totalOutrosCustosInsumos = Array.isArray(proposta.insumos?.outrosCustos) && proposta.insumos.outrosCustos.length > 0
                  ? proposta.insumos.outrosCustos.reduce((acc: number, c: any) => acc + (Number(c.valor) || 0), 0)
                  : (Number(proposta.insumos?.servicos) || 0);
               const totalMateriais = (Number(proposta.insumos?.materiais) || 0) + (Number(proposta.insumos?.descartaveis) || 0) + totalOutrosCustosInsumos;
               const totalManutencaoMaq = resultado?.items?.reduce((acc: number, i: any) => acc + ((i.detalhes?.detalheBlocoC?.manutencao || 0) * i.quantidade), 0) || 0;
               const totalMaquinas = (Number(proposta.insumos?.maquinas) || 0) + totalManutencaoMaq;

               // 6. Valores Totais Mensais e Anuais
               const receitaMensal = resultado?.faturamentoBruto || 0;
               const tributosMensal = receitaMensal * ((Number(dreTaxPercent) || 0) / 100);
               const receitaLiquidaMensal = receitaMensal - tributosMensal;

               const custoOperacionalMensal = totalRemuneracaoBase + totalEncargosSociais + totalBeneficiosSubtotal + totalSSMASubtotal + totalMateriais + totalMaquinas;
               const margemBrutaMensal = receitaLiquidaMensal - custoOperacionalMensal;

               // Função de renderização de célula de moeda e percentual vertical
               const renderValueCell = (value: number, baseValue: number, isMargem = false) => {
                  const pct = baseValue > 0 ? (value / baseValue) * 100 : 0;
                  return (
                     <td className="p-3 text-right whitespace-nowrap">
                        <div className={`font-bold text-xs ${isMargem ? 'text-[#1B4D3E]' : 'text-slate-700'}`}>
                           {formatCurrency(value)}
                        </div>
                        <div className="text-[9px] font-bold text-slate-400 block mt-0.5">
                           {pct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                        </div>
                     </td>
                  );
               };

               const toggleRow = (id: string) => {
                  setDreExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
               };

               return (
                  <div className="w-full bg-white border border-slate-100 shadow-[0_20px_50px_rgba(27,77,62,0.06)] rounded-2xl overflow-hidden flex flex-col">
                     {/* Cabeçalho da DRE */}
                     <div className="bg-gradient-to-r from-[#1B4D3E] via-[#2A6D5A] to-[#12362b] text-white p-5 flex items-center justify-between border-b border-emerald-500/20">
                        <div className="flex items-center gap-3">
                           <div className="bg-white/10 p-2.5 rounded-xl border border-white/10 shadow-inner">
                              <PieChart className="text-emerald-400" size={18} />
                           </div>
                           <div>
                              <h3 className="font-extrabold text-xs uppercase tracking-widest text-emerald-100/90">DRE do Projeto</h3>
                              <p className="text-[10px] text-emerald-200 uppercase font-bold tracking-wider mt-0.5">Demonstração do Resultado & Orçamento Executivo</p>
                           </div>
                        </div>
                        <div className="text-right">
                           <span className="bg-[#D4AF37]/15 text-[#e5c158] border border-[#D4AF37]/35 text-[9px] px-3 py-1 rounded-full font-black tracking-widest uppercase shadow-sm">
                              Margem Bruta Proposta: {((margemBrutaMensal / (receitaMensal || 1)) * 100).toFixed(1)}%
                           </span>
                        </div>
                     </div>

                     {/* Planilha de Cálculo */}
                     <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[1400px]">
                           <thead>
                              <tr className="bg-[#F8FAFC] text-slate-400 uppercase text-[9px] tracking-wider font-black border-b border-slate-200/80">
                                 <th className="p-4 text-left w-96">Estrutura DRE</th>
                                 {MONTHS.map(m => (
                                    <th key={m} className="p-4 text-right w-28 font-extrabold">{m}</th>
                                 ))}
                                 <th className="p-4 text-right w-36 bg-emerald-50/50 text-[#1B4D3E] font-black border-l border-slate-200/60">TOTAL ANUAL</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-slate-100">
                              
                              {/* 01. RECEITA BRUTA */}
                              <tr className="bg-slate-50/60 font-bold border-b border-slate-200/60 hover:bg-slate-100/40 transition-colors">
                                 <td className="p-3 pl-4 flex items-center gap-2">
                                    <button onClick={() => toggleRow('01')} className="text-slate-400 hover:text-[#1B4D3E] p-1 rounded hover:bg-slate-200/50 transition-colors">
                                       <span className="text-xs transition-transform duration-200 block">{dreExpandedRows['01'] ? '▼' : '►'}</span>
                                    </button>
                                    <span className="text-xs uppercase tracking-wider font-extrabold text-blue-700">01. RECEITA BRUTA</span>
                                 </td>
                                 {MONTHS.map(m => renderValueCell(receitaMensal, receitaMensal))}
                                 <td className="p-3 text-right bg-emerald-50/20 font-black border-l border-slate-200/60 text-blue-800">
                                    <div className="text-xs">{formatCurrency(receitaMensal * 12)}</div>
                                    <div className="text-[9px] text-slate-400 mt-0.5">100.0%</div>
                                 </td>
                              </tr>

                              {/* 01.1 - Receita de Serviços */}
                              {dreExpandedRows['01'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('01.1')} className="text-slate-400 hover:text-[#1B4D3E] p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['01.1'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs text-slate-700">01.1 - Receita de Serviços</span>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(receitaMensal, receitaMensal))}
                                    <td className="p-2.5 text-right bg-slate-50/50 font-bold border-l border-slate-200/40">
                                       <div className="text-xs">{formatCurrency(receitaMensal * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">100.0%</div>
                                    </td>
                                 </tr>
                              )}

                              {/* 01.1.1 - Serviços Vendidos */}
                              {dreExpandedRows['01'] && dreExpandedRows['01.1'] && (
                                 <tr className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">01.1.1 - Serviços Vendidos</td>
                                    {MONTHS.map(m => renderValueCell(receitaMensal, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(receitaMensal * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">100.0%</div>
                                    </td>
                                 </tr>
                              )}

                              {/* 01.1.2 a 01.1.5 (Zeradões) */}
                              {dreExpandedRows['01'] && dreExpandedRows['01.1'] && ['01.1.2 - Serviços Extras', '01.1.3 - Assistência Técnica', '01.1.4 - Vendas de Produtos', '01.1.5 - Comissão de Vendas'].map(lbl => (
                                 <tr key={lbl} className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors text-slate-400">
                                    <td className="p-2 pl-14 text-xs font-medium">{lbl}</td>
                                    {MONTHS.map(m => <td key={m} className="p-2 text-right">-</td>)}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100">-</td>
                                 </tr>
                              ))}

                              {/* 01.2 - Receita de Vendas */}
                              {dreExpandedRows['01'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100 text-slate-400">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('01.2')} className="text-slate-300 p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['01.2'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs">01.2 - Receita de Vendas</span>
                                    </td>
                                    {MONTHS.map(m => <td key={m} className="p-2.5 text-right">-</td>)}
                                    <td className="p-2.5 text-right font-bold border-l border-slate-200/40">-</td>
                                 </tr>
                              )}

                              {/* 1.3 - Garantia */}
                              {dreExpandedRows['01'] && (
                                 <tr className="border-b border-slate-100 text-slate-400">
                                    <td className="p-2 pl-12 text-xs font-semibold">1.3 - Garantia</td>
                                    {MONTHS.map(m => <td key={m} className="p-2 text-right">-</td>)}
                                    <td className="p-2 text-right font-bold border-l border-slate-200/40">-</td>
                                 </tr>
                              )}

                              {/* 02. TRIBUTO SOBRE FATURAMENTO */}
                              <tr className="bg-slate-50/60 font-bold border-b border-slate-200/60 hover:bg-slate-100/40 transition-colors">
                                 <td className="p-3 pl-4 flex items-center gap-2">
                                    <button onClick={() => toggleRow('02')} className="text-slate-400 hover:text-[#1B4D3E] p-1 rounded hover:bg-slate-200/50 transition-colors">
                                       <span className="text-xs transition-transform duration-200 block">{dreExpandedRows['02'] ? '▼' : '►'}</span>
                                    </button>
                                    <span className="text-xs uppercase tracking-wider font-extrabold text-red-600">02. TRIBUTO SOBRE FATURAMENTO</span>
                                 </td>
                                 {MONTHS.map(m => renderValueCell(tributosMensal, receitaMensal))}
                                 <td className="p-3 text-right bg-red-50/20 font-black border-l border-slate-200/60 text-red-800">
                                    <div className="text-xs">{formatCurrency(tributosMensal * 12)}</div>
                                    <div className="text-[9px] text-slate-400 mt-0.5">
                                       {((tributosMensal / (receitaMensal || 1)) * 100).toFixed(1)}%
                                    </div>
                                 </td>
                              </tr>

                              {/* 02.1 - Tributos */}
                              {dreExpandedRows['02'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('02.1')} className="text-slate-400 hover:text-[#1B4D3E] p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['02.1'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs text-slate-700">02.1 - Tributos</span>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(tributosMensal, receitaMensal))}
                                    <td className="p-2.5 text-right bg-slate-50/50 font-bold border-l border-slate-200/40">
                                       <div className="text-xs">{formatCurrency(tributosMensal * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((tributosMensal / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              )}

                              {/* 02.1.1 - Tributos conforme Regime Selecionado (EDITÁVEL NA TELA!) */}
                              {dreExpandedRows['02'] && dreExpandedRows['02.1'] && (
                                 <tr className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-3 pl-14">
                                       <div className="text-xs font-bold text-slate-700">
                                          {getDreTributoRowLabel(
                                             proposta.premissas?.regimeTributario,
                                             proposta.premissas?.modoTributario,
                                             (proposta.premissas?.anexoSimples || 'ANEXO_IV') as AnexoSimples
                                          )}
                                       </div>
                                       <div className="flex items-center gap-1 text-[9px] text-slate-400 mt-1">
                                          Taxa Real: 
                                          <input 
                                             type="number" 
                                             step="0.01" 
                                             value={dreTaxPercent} 
                                             onChange={(e) => setDreTaxPercent((e.target.value === '' ? '' : Number(e.target.value)))} 
                                             className="w-12 py-0.5 border border-slate-200 rounded text-center text-[10px] font-black text-[#1B4D3E] bg-[#F8FAFC] focus:bg-white focus:ring-2 focus:ring-emerald-500/10 outline-none" 
                                          /> %
                                       </div>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(tributosMensal, receitaMensal))}
                                    <td className="p-3 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(tributosMensal * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((tributosMensal / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              )}

                              {/* 02.1.2 e 02.1.3 (Zeradões) */}
                              {dreExpandedRows['02'] && dreExpandedRows['02.1'] && ['02.1.2 - Sefaz', '02.1.3 - Retenção na fonte'].map(lbl => (
                                 <tr key={lbl} className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors text-slate-400">
                                    <td className="p-2 pl-14 text-xs font-medium">{lbl}</td>
                                    {MONTHS.map(m => <td key={m} className="p-2 text-right">-</td>)}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100">-</td>
                                 </tr>
                              ))}

                              {/* (=) RECEITA LÍQUIDA */}
                              <tr className="bg-blue-50/40 font-black border-y border-slate-200/80 text-blue-900">
                                 <td className="p-3.5 pl-6 text-xs uppercase tracking-wider">(=) RECEITA LÍQUIDA</td>
                                 {MONTHS.map(m => renderValueCell(receitaLiquidaMensal, receitaMensal))}
                                 <td className="p-3.5 text-right bg-blue-100/20 font-black border-l border-slate-300">
                                    <div className="text-xs">{formatCurrency(receitaLiquidaMensal * 12)}</div>
                                    <div className="text-[9px] text-blue-800/80 mt-0.5">
                                       {((receitaLiquidaMensal / (receitaMensal || 1)) * 100).toFixed(1)}%
                                    </div>
                                 </td>
                              </tr>

                              {/* 03. CUSTO OPERACIONAL */}
                              <tr className="bg-slate-50/60 font-bold border-b border-slate-200/60 hover:bg-slate-100/40 transition-colors">
                                 <td className="p-3 pl-4 flex items-center gap-2">
                                    <button onClick={() => toggleRow('03')} className="text-slate-400 hover:text-[#1B4D3E] p-1 rounded hover:bg-slate-200/50 transition-colors">
                                       <span className="text-xs transition-transform duration-200 block">{dreExpandedRows['03'] ? '▼' : '►'}</span>
                                    </button>
                                    <span className="text-xs uppercase tracking-wider font-extrabold text-[#1B4D3E]">03. CUSTO OPERACIONAL</span>
                                 </td>
                                 {MONTHS.map(m => renderValueCell(custoOperacionalMensal, receitaMensal))}
                                 <td className="p-3 text-right bg-emerald-50/20 font-black border-l border-slate-200/60 text-[#1B4D3E]">
                                    <div className="text-xs">{formatCurrency(custoOperacionalMensal * 12)}</div>
                                    <div className="text-[9px] text-slate-400 mt-0.5">
                                       {((custoOperacionalMensal / (receitaMensal || 1)) * 100).toFixed(1)}%
                                    </div>
                                 </td>
                              </tr>

                              {/* 03.1 - Salários e Remuneração */}
                              {dreExpandedRows['03'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('03.1')} className="text-slate-400 hover:text-[#1B4D3E] p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['03.1'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs text-slate-700">03.1 - Salários e Remuneração</span>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(totalRemuneracaoBase, receitaMensal))}
                                    <td className="p-2.5 text-right bg-slate-50/50 font-bold border-l border-slate-200/40">
                                       <div className="text-xs">{formatCurrency(totalRemuneracaoBase * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((totalRemuneracaoBase / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              )}

                              {/* 03.1.1 - Salários */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.1'] && (
                                 <tr className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">03.1.1 - Salários</td>
                                    {MONTHS.map(m => renderValueCell(totalSalarios, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(totalSalarios * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">{((totalSalarios / (receitaMensal || 1)) * 100).toFixed(1)}%</div>
                                    </td>
                                 </tr>
                              )}

                              {/* 03.1.2 - Insalubridade */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.1'] && totalInsalubridade > 0 && (
                                 <tr className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">03.1.2 - Insalubridade</td>
                                    {MONTHS.map(m => renderValueCell(totalInsalubridade, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(totalInsalubridade * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">{((totalInsalubridade / (receitaMensal || 1)) * 100).toFixed(1)}%</div>
                                    </td>
                                 </tr>
                              )}

                              {/* 03.1.3 - Periculosidade */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.1'] && totalPericulosidade > 0 && (
                                 <tr className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">03.1.3 - Periculosidade</td>
                                    {MONTHS.map(m => renderValueCell(totalPericulosidade, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(totalPericulosidade * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">{((totalPericulosidade / (receitaMensal || 1)) * 100).toFixed(1)}%</div>
                                    </td>
                                 </tr>
                              )}

                              {/* 03.1.9 - Adicional Noturno */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.1'] && (totalNoturno + totalIntrajornada + totalDsr) > 0 && (
                                 <tr className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">03.1.10 - Adicional Noturno & DSR</td>
                                    {MONTHS.map(m => renderValueCell(totalNoturno + totalIntrajornada + totalDsr, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency((totalNoturno + totalIntrajornada + totalDsr) * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">{(((totalNoturno + totalIntrajornada + totalDsr) / (receitaMensal || 1)) * 100).toFixed(1)}%</div>
                                    </td>
                                 </tr>
                              )}

                              {/* 03.1.11 - Adicionais Extras / Gratificações */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.1'] && totalOutrosAdicionais > 0 && (
                                 <tr className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">03.1.11 - Adicionais Extras / Gratificações</td>
                                    {MONTHS.map(m => renderValueCell(totalOutrosAdicionais, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(totalOutrosAdicionais * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">{((totalOutrosAdicionais / (receitaMensal || 1)) * 100).toFixed(1)}%</div>
                                    </td>
                                 </tr>
                              )}

                              {/* 03.2 - Encargos Sociais (EDITÁVEL NA TELA!) */}
                              {dreExpandedRows['03'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('03.2')} className="text-slate-400 hover:text-[#1B4D3E] p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['03.2'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs text-slate-700">03.2 - Encargos Sociais</span>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(totalEncargosSociais, receitaMensal))}
                                    <td className="p-2.5 text-right bg-slate-50/50 font-bold border-l border-slate-200/40">
                                       <div className="text-xs">{formatCurrency(totalEncargosSociais * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((totalEncargosSociais / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              )}

                              {/* Sub-itens de encargos editáveis */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.2'] && [
                                 { key: 'fgts', lbl: '03.2.1 - Recolhimento FGTS', val: encargosValores.fgts },
                                 { key: 'decimoTerceiro', lbl: '03.2.2 - 13º Salário', val: encargosValores.decimoTerceiro },
                                 { key: 'ferias', lbl: '03.2.3 - Férias', val: encargosValores.ferias },
                                 { key: 'fgtsRescisorio', lbl: '03.2.4 - FGTS Rescisório', val: encargosValores.fgtsRescisorio },
                                 { key: 'outros', lbl: '03.2.5 - Outros Encargos', val: encargosValores.outros },
                                 { key: 'inss', lbl: '03.2.6 - INSS', val: encargosValores.inss }
                              ].map(item => (
                                 <tr key={item.key} className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-3 pl-14">
                                       <div className="text-xs font-bold text-slate-700">{item.lbl}</div>
                                       <div className="flex items-center gap-1 text-[9px] text-slate-400 mt-1">
                                          Taxa Real: 
                                          <input 
                                             type="number" 
                                             step="0.01" 
                                             value={(dreEncargos as any)[item.key]} 
                                             onChange={(e) => setDreEncargos({ ...dreEncargos, [item.key]: (e.target.value === '' ? '' : Number(e.target.value)) })} 
                                             className="w-12 py-0.5 border border-slate-200 rounded text-center text-[10px] font-black text-[#1B4D3E] bg-[#F8FAFC] focus:bg-white focus:ring-2 focus:ring-emerald-500/10 outline-none" 
                                          /> %
                                       </div>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(item.val, receitaMensal))}
                                    <td className="p-3 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(item.val * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((item.val / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              ))}

                              {/* 03.3 - Benefícios */}
                              {dreExpandedRows['03'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('03.3')} className="text-slate-400 hover:text-[#1B4D3E] p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['03.3'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs text-slate-700">03.3 - Benefícios</span>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(totalBeneficiosSubtotal, receitaMensal))}
                                    <td className="p-2.5 text-right bg-slate-50/50 font-bold border-l border-slate-200/40">
                                       <div className="text-xs">{formatCurrency(totalBeneficiosSubtotal * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((totalBeneficiosSubtotal / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              )}

                              {/* Sub-itens de Benefícios */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.3'] && [
                                 { lbl: '03.3.1 - Vale Transporte (Líquido)', val: totalVT - totalDescontoVT },
                                 { lbl: '03.3.2 - Vale Alimentação (Líquido)', val: totalVA - totalDescontoVA },
                                 { lbl: '03.3.3 - Vale Alimentação Sobre Férias', val: totalVAFerias },
                                 { lbl: '03.3.4 - Cesta Básica / Assiduidade (Integral s/ Desconto)', val: totalCestaEAssiduidade },
                                 { lbl: '03.3.5 - Custos Sindicais / Outros Benefícios CCT', val: totalSindicato + totalReservaTecnica + totalOutrosBen + totalCustomBeneficios }
                              ].map(item => (
                                 <tr key={item.lbl} className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">{item.lbl}</td>
                                    {MONTHS.map(m => renderValueCell(item.val, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(item.val * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((item.val / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              ))}

                              {/* 03.4 - Diárias (Zeradão) */}
                              {dreExpandedRows['03'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100 text-slate-400">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('03.4')} className="text-slate-300 p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['03.4'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs">03.4 - Diárias</span>
                                    </td>
                                    {MONTHS.map(m => <td key={m} className="p-2.5 text-right">-</td>)}
                                    <td className="p-2.5 text-right font-bold border-l border-slate-200/40">-</td>
                                 </tr>
                              )}

                              {/* 03.5 - SSMA */}
                              {dreExpandedRows['03'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('03.5')} className="text-slate-400 hover:text-[#1B4D3E] p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['03.5'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs text-slate-700">03.5 - SSMA</span>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(totalSSMASubtotal, receitaMensal))}
                                    <td className="p-2.5 text-right bg-slate-50/50 font-bold border-l border-slate-200/40">
                                       <div className="text-xs">{formatCurrency(totalSSMASubtotal * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((totalSSMASubtotal / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              )}

                              {/* Sub-itens SSMA */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.5'] && [
                                 { lbl: '03.5.1 - Equipamento de Proteção Individual (EPI)', val: totalEpi },
                                 { lbl: '03.5.3 - Exames Médicos / Periódicos', val: totalExames }
                              ].map(item => (
                                 <tr key={item.lbl} className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">{item.lbl}</td>
                                    {MONTHS.map(m => renderValueCell(item.val, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(item.val * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((item.val / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              ))}

                              {/* 03.6 - Materiais */}
                              {dreExpandedRows['03'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('03.6')} className="text-slate-400 hover:text-[#1B4D3E] p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['03.6'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs text-slate-700">03.6 - Materiais</span>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(totalMateriais, receitaMensal))}
                                    <td className="p-2.5 text-right bg-slate-50/50 font-bold border-l border-slate-200/40">
                                       <div className="text-xs">{formatCurrency(totalMateriais * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((totalMateriais / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              )}

                              {/* Sub-itens Materiais */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.6'] && (
                                 <tr className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">03.6.1 - Materiais de Limpeza e de Higiene</td>
                                    {MONTHS.map(m => renderValueCell(totalMateriais, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(totalMateriais * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">{((totalMateriais / (receitaMensal || 1)) * 100).toFixed(1)}%</div>
                                    </td>
                                 </tr>
                              )}

                              {/* 03.7 - Equipamentos */}
                              {dreExpandedRows['03'] && (
                                 <tr className="bg-slate-50/30 font-semibold border-b border-slate-100">
                                    <td className="p-2.5 pl-8 flex items-center gap-1.5">
                                       <button onClick={() => toggleRow('03.7')} className="text-slate-400 hover:text-[#1B4D3E] p-0.5 rounded">
                                          <span className="text-[10px]">{dreExpandedRows['03.7'] ? '▼' : '►'}</span>
                                       </button>
                                       <span className="text-xs text-slate-700">03.7 - Equipamentos</span>
                                    </td>
                                    {MONTHS.map(m => renderValueCell(totalMaquinas, receitaMensal))}
                                    <td className="p-2.5 text-right bg-slate-50/50 font-bold border-l border-slate-200/40">
                                       <div className="text-xs">{formatCurrency(totalMaquinas * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">
                                          {((totalMaquinas / (receitaMensal || 1)) * 100).toFixed(1)}%
                                       </div>
                                    </td>
                                 </tr>
                              )}

                              {/* Sub-itens Equipamentos */}
                              {dreExpandedRows['03'] && dreExpandedRows['03.7'] && (
                                 <tr className="border-b border-slate-100/50 hover:bg-slate-50/30 transition-colors">
                                    <td className="p-2 pl-14 text-xs text-slate-500 font-medium">03.7.2 - Depreciação / Locação de Equipamentos</td>
                                    {MONTHS.map(m => renderValueCell(totalMaquinas, receitaMensal))}
                                    <td className="p-2 text-right font-semibold border-l border-slate-100 text-slate-600">
                                       <div className="text-[11px]">{formatCurrency(totalMaquinas * 12)}</div>
                                       <div className="text-[9px] text-slate-400 mt-0.5">{((totalMaquinas / (receitaMensal || 1)) * 100).toFixed(1)}%</div>
                                    </td>
                                 </tr>
                              )}

                              {/* (=) MARGEM BRUTA */}
                              <tr className="bg-emerald-50 font-black border-t-2 border-emerald-500/30 text-[#1B4D3E]">
                                 <td className="p-3.5 pl-6 text-xs uppercase tracking-widest flex items-center gap-2">
                                    <span>📈</span> (=) MARGEM BRUTA
                                 </td>
                                 {MONTHS.map(m => renderValueCell(margemBrutaMensal, receitaMensal, true))}
                                 <td className="p-3.5 text-right bg-[#1B4D3E] font-black text-emerald-300 border-l border-emerald-700 shadow-inner">
                                    <div className="text-xs">{formatCurrency(margemBrutaMensal * 12)}</div>
                                    <div className="text-[9px] text-emerald-200 mt-0.5">
                                       {((margemBrutaMensal / (receitaMensal || 1)) * 100).toFixed(1)}%
                                    </div>
                                 </td>
                              </tr>

                           </tbody>
                        </table>
                     </div>
                  </div>
               );
            })()}

            {activeTab === 'historico' && renderHistoricoTab()}

            {activeTab === 'carta' && (
               <div className="space-y-4 animate-fadeIn">
                  {empresasEmissoras.length > 1 && (
                     <div className="no-print flex items-center justify-end gap-2">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Empresa Emissora:</span>
                        <select
                           value={selectedEmpresaId}
                           onChange={(e) => setSelectedEmpresaId(e.target.value)}
                           className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-[#1B4D3E]"
                        >
                           {empresasEmissoras.map((emp) => (
                              <option key={emp.id} value={emp.id}>{emp.nomeFantasia}</option>
                           ))}
                        </select>
                     </div>
                  )}
                  <PropostaCartaA4
                     proposta={proposta}
                     resultado={resultado}
                     empresaEmissora={empresasEmissoras.find(e => e.id === selectedEmpresaId) || empresasEmissoras[0]}
                     companyLogo={companyLogo}
                     onUpdateCarta={(carta: any) => setProposta((prev: any) => ({...prev, cliente: {...prev.cliente, cartaSimples: carta}}))}
                  />
               </div>
            )}

            {activeTab === 'comercial' && (
               <div className="space-y-8 animate-fadeIn">
                  {/* ESTILOS DE IMPRESSÃO EXCLUSIVOS PARA O SLIDE DECK */}
                  <style>{`
                     /* Estilos exclusivos para o Modo Apresentação - Aumento de Fontes */
                     .presentation-mode-active .text-[10px] { font-size: 14px !important; }
                     .presentation-mode-active .text-[11px] { font-size: 15px !important; }
                     .presentation-mode-active .text-[13px] { font-size: 18px !important; }
                     .presentation-mode-active .text-[15px] { font-size: 20px !important; }
                     .presentation-mode-active .text-xs { font-size: 16px !important; line-height: 22px !important; }
                     .presentation-mode-active .text-sm { font-size: 18px !important; line-height: 26px !important; }
                     .presentation-mode-active .text-base { font-size: 22px !important; line-height: 30px !important; }
                     .presentation-mode-active .text-lg { font-size: 26px !important; line-height: 34px !important; }
                     .presentation-mode-active .text-xl { font-size: 30px !important; line-height: 38px !important; }
                     .presentation-mode-active .text-2xl { font-size: 36px !important; line-height: 44px !important; }
                     .presentation-mode-active .text-3xl { font-size: 42px !important; line-height: 52px !important; }
                     .presentation-mode-active .text-4xl { font-size: 54px !important; line-height: 64px !important; }
                     .presentation-mode-active .text-5xl { font-size: 68px !important; line-height: 78px !important; }
                     
                     .presentation-mode-active .p-16 { padding: 4.5rem !important; }
                     .presentation-mode-active .p-8 { padding: 2.5rem !important; }
                     .presentation-mode-active .p-6 { padding: 2rem !important; }
                     .presentation-mode-active .gap-8 { gap: 2.5rem !important; }

                     @media screen {
                        .print-slide-deck {
                           display: none !important;
                        }
                     }
                     `}</style>
                     {viewMode === 'slide' && (
                        <style dangerouslySetInnerHTML={{__html: `
                           @media print {
                        @page {
                            size: 297mm 167mm !important;
                            margin: 0 !important;
                         }
                        
                        * {
                           -webkit-print-color-adjust: exact !important;
                           print-color-adjust: exact !important;
                           color-adjust: exact !important;
                        }

                        body {
                           margin: 0 !important;
                           padding: 0 !important;
                           background: white !important;
                        }

                        body * {
                           visibility: hidden !important;
                        }

                        .print-slide-deck, .print-slide-deck * {
                           visibility: visible !important;
                        }

                        .print-slide-deck {
                           display: block !important;
                           position: absolute !important;
                           left: 0 !important;
                           top: 0 !important;
                           width: 297mm !important;
                           height: auto !important;
                           background: transparent !important;
                           margin: 0 !important;
                           padding: 0 !important;
                           border: none !important;
                        }

                        /* ESCALA DE TEXTOS E ELEMENTOS AUMENTADOS PARA ALTA QUALIDADE NO IMPRESSO A4 */
                        .print-slide-deck .text-[7.5px] { font-size: 16px !important; line-height: 22px !important; }
                        .print-slide-deck .text-[8px] { font-size: 17px !important; line-height: 23px !important; }
                        .print-slide-deck .text-[8.5px] { font-size: 18px !important; line-height: 24px !important; }
                        .print-slide-deck .text-[9px] { font-size: 19px !important; line-height: 25px !important; }
                        .print-slide-deck .text-[9.5px] { font-size: 20px !important; line-height: 26px !important; }
                        .print-slide-deck .text-[10px] { font-size: 21px !important; line-height: 27px !important; }
                        .print-slide-deck .text-[11px] { font-size: 22px !important; line-height: 28px !important; }
                        .print-slide-deck .text-[12px] { font-size: 23px !important; line-height: 29px !important; }
                        .print-slide-deck .text-[13px] { font-size: 24px !important; line-height: 30px !important; }
                        .print-slide-deck .text-[14px] { font-size: 25px !important; line-height: 31px !important; }
                        .print-slide-deck .text-[15px] { font-size: 26px !important; line-height: 32px !important; }
                        
                        .print-slide-deck .text-xs { font-size: 21px !important; line-height: 28px !important; }
                        .print-slide-deck .text-sm { font-size: 24px !important; line-height: 32px !important; }
                        .print-slide-deck .text-base { font-size: 28px !important; line-height: 38px !important; }
                        .print-slide-deck .text-lg { font-size: 32px !important; line-height: 42px !important; }
                        .print-slide-deck .text-xl { font-size: 36px !important; line-height: 46px !important; }
                        .print-slide-deck .text-2xl { font-size: 42px !important; line-height: 52px !important; }
                        .print-slide-deck .text-3xl { font-size: 50px !important; line-height: 60px !important; }
                        .print-slide-deck .text-4xl { font-size: 64px !important; line-height: 76px !important; }
                        .print-slide-deck .text-5xl { font-size: 78px !important; line-height: 90px !important; }

                        .print-slide-deck .p-16 { padding: 2.5rem 3.5rem !important; }
                        .print-slide-deck .p-8 { padding: 1.5rem 2rem !important; }
                        .print-slide-deck .p-6 { padding: 1rem 1.5rem !important; }
                        .print-slide-deck .gap-8 { gap: 2rem !important; }
                        .print-slide-deck .gap-6 { gap: 1.5rem !important; }

                        /* REDIMENSIONAR E AMPLIAR CÍRCULOS DE ÍCONES NO PRINT */
                        .print-slide-deck .w-10 { width: 4rem !important; height: 4rem !important; }
                        .print-slide-deck .h-10 { height: 4rem !important; }
                        .print-slide-deck .w-12 { width: 5rem !important; height: 5rem !important; }
                        .print-slide-deck .h-12 { height: 5rem !important; }
                        
                        /* GARANTIR QUE OS SVGS DO LUCIDE CRESÇAM PROPORCIONALMENTE NO PRINT */
                        .print-slide-deck svg[viewBox="0 0 24 24"] { 
                           width: 2.2rem !important; 
                           height: 2.2rem !important; 
                           stroke-width: 2.5 !important;
                        }

                        /* AUMENTAR A GAP DO GRID DE KPIS E LARGURA DE DESCRIÇÕES NO PRINT */
                        .print-slide-deck .gap-1.5 { gap: 2rem !important; }
                        .print-slide-deck .max-w-\[65px\] { max-w: 130px !important; }
                        .print-slide-deck .max-w-\[80px\] { max-w: 160px !important; }
                        .print-slide-deck .max-w-\[90px\] { max-w: 170px !important; }
                        .print-slide-deck .max-w-\[100px\] { max-w: 190px !important; }

                        /* GENEROSO ESPAÇAMENTO E BORDAS NAS TABELAS NO PRINT */
                        .print-slide-deck table th, 
                        .print-slide-deck table td {
                           padding: 0.75rem 1rem !important;
                        }

                        .print-slide {
                            display: flex !important;
                            page-break-after: always !important;
                            break-after: page !important;
                            page-break-inside: avoid !important;
                            break-inside: avoid !important;
                            width: 297mm !important;
                            height: 167mm !important;
                            max-height: 167mm !important;
                            box-sizing: border-box !important;
                            margin: 0 !important;
                            padding: 2.5rem 3.5rem !important;
                            position: relative !important;
                            overflow: hidden !important;
                            border: none !important;
                         }

                        /* FORÇAR RENDERIZAÇÃO DE CORES DE FUNDO EXPLICITAMENTE */
                        .print-slide.bg-[#1e4480], .print-slide[class*="bg-[#1e4480]"] {
                           background-color: #1e4480 !important;
                        }
                        .print-slide.bg-slate-950, .print-slide[class*="bg-slate-950"] {
                           background-color: #020617 !important;
                        }
                        .print-slide.bg-white, .print-slide[class*="bg-white"] {
                           background-color: #ffffff !important;
                        }
                     }
                  `}} />
                  )}

                  {/* CONTROLES E AÇÕES */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-4">
                     <div className="flex-1 w-full overflow-x-auto pb-1 scrollbar-hide">
                        <div className="flex items-center gap-8 min-w-max">
                           <nav className="flex items-center gap-6">
                              <button 
                                 onClick={() => setActiveTab('dre')}
                                 className="flex items-center gap-2 text-slate-500 hover:text-[#1B4D3E] transition-colors font-bold text-[11px] uppercase tracking-widest py-2 pr-4 border-r border-slate-200"
                              >
                                 <ChevronLeft size={16} /> Voltar
                              </button>
                              <button 
                                 onClick={() => setViewMode('document')} 
                                 className={`
                                    whitespace-nowrap py-2 px-3 border-b-2 font-bold text-[11px] uppercase tracking-widest flex items-center gap-2 transition-all duration-200
                                    ${viewMode === 'document' 
                                       ? 'border-[#1B4D3E] text-[#1B4D3E] opacity-100' 
                                       : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 opacity-100'}
                                 `}
                              >
                                 <FileText size={16} className={viewMode === 'document' ? 'text-[#1B4D3E]' : 'text-slate-400'} />
                                 Documento Simples (A4)
                              </button>
                              <button 
                                 onClick={() => setViewMode('slide')} 
                                 className={`
                                    whitespace-nowrap py-2 px-3 border-b-2 font-bold text-[11px] uppercase tracking-widest flex items-center gap-2 transition-all duration-200
                                    ${viewMode === 'slide' 
                                       ? 'border-[#1B4D3E] text-[#1B4D3E] opacity-100' 
                                       : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 opacity-100'}
                                 `}
                              >
                                 <Presentation size={16} className={viewMode === 'slide' ? 'text-[#1B4D3E]' : 'text-slate-400'} />
                                 Slide Deck (Apresentação)
                              </button>
                              <button 
                                 onClick={() => setViewMode('carta')} 
                                 className={`
                                    whitespace-nowrap py-2 px-3 border-b-2 font-bold text-[11px] uppercase tracking-widest flex items-center gap-2 transition-all duration-200
                                    ${viewMode === 'carta' 
                                       ? 'border-[#1B4D3E] text-[#1B4D3E] opacity-100' 
                                       : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 opacity-100'}
                                 `}
                              >
                                 <FileText size={16} className={viewMode === 'carta' ? 'text-[#1B4D3E]' : 'text-slate-400'} />
                                 Carta Simples (1 Folha)
                              </button>
                           </nav>

                           {(viewMode === 'document' || viewMode === 'carta') && (
                             <div className="flex items-center gap-2 whitespace-nowrap ml-2">
                               <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Empresa Emissora:</span>
                               <select 
                                 value={selectedEmpresaId} 
                                 onChange={(e) => setSelectedEmpresaId(e.target.value)}
                                 className="px-3 py-1.5 border border-slate-300 rounded-md text-[11px] font-bold text-slate-800 focus:outline-none focus:border-[#1B4D3E]"
                               >
                                 {empresasEmissoras.map(emp => (
                                   <option key={emp.id} value={emp.id}>{emp.nomeFantasia}</option>
                                 ))}
                               </select>
                             </div>
                           )}
                        </div>
                     </div>
                     {viewMode === 'slide' && (
                        <div className="flex items-center justify-end gap-3 shrink-0">
                           <div className="flex gap-3">
                              <button
                                 type="button"
                                 onClick={() => setPresentationMode(true)}
                                 className="bg-[#1B4D3E] hover:bg-[#13382D] text-white font-extrabold px-5 py-3 rounded-xl text-xs uppercase tracking-widest flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
                              >
                                 <span>🖥️</span> Apresentar
                              </button>
                              <button
                                 type="button"
                                 onClick={() => {
                                    const oldTitle = document.title;
                                    const numRaw = proposta.cliente.numeroProposta;
                                    const num = numRaw ? `FPV-${String(numRaw).padStart(3, '0')}` : "FPV-XXX";
                                    const rev = proposta.cliente.revisao || "R01";
                                    const clientName = proposta.cliente.cliente || proposta.cliente.razaoSocial || "Cliente";
                                    document.title = `PROPOSTA COMERCIAL - ${num}-${rev} - ${clientName}`.toUpperCase();
                                    window.print();
                                    setTimeout(() => { document.title = oldTitle; }, 100);
                                 }}
                                 className="bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-white font-extrabold px-5 py-3 rounded-xl text-xs uppercase tracking-widest flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
                              >
                                 <span>🖨️</span> Salvar PDF / Imprimir
                              </button>
                           </div>
                        </div>
                     )}
                  </div>

                  {/* CONTAINER DO DOCUMENTO SIMPLES A4 */}
                  {viewMode === 'document' && (
                     <div className="w-full bg-slate-200 border border-slate-300 rounded-xl overflow-hidden min-h-[600px] mb-8">
                        <DocumentoA4 
                           proposta={proposta} 
                           resultado={resultado}
                           empresaEmissora={empresasEmissoras.find(e => e.id === selectedEmpresaId) || empresasEmissoras[0]} 
                           templates={templates}
                           onUpdateClausulas={(clausulas: any[]) => setProposta({...proposta, cliente: {...proposta.cliente, clausulasA4: clausulas}})}
                           onUpdateCliente={(cliente: any) => setProposta({...proposta, cliente})}
                           onUpdateItens={(itens: any[]) => setProposta({...proposta, itensInclusosExcluidos: itens})}
                        />
                     </div>
                  )}

                  {/* CONTAINER DA CARTA SIMPLES (1 FOLHA A4) */}
                  {viewMode === 'carta' && (
                     <PropostaCartaA4
                        proposta={proposta}
                        resultado={resultado}
                        empresaEmissora={empresasEmissoras.find(e => e.id === selectedEmpresaId) || empresasEmissoras[0]}
                        companyLogo={companyLogo}
                        onUpdateCarta={(carta: any) => setProposta((prev: any) => ({...prev, cliente: {...prev.cliente, cartaSimples: carta}}))}
                     />
                  )}

                  {/* CONTAINER DOS SLIDES PARA VISUALIZAÇÃO EM TELA */}
                  <div className={viewMode !== 'slide' ? 'hidden' : (presentationMode 
                     ? "fixed inset-0 bg-slate-950/98 z-[99999] flex flex-col justify-center items-center select-none p-6 presentation-mode-active" 
                     : "w-full bg-slate-900/5 rounded-3xl p-8 border border-slate-200/40 flex justify-center items-center overflow-hidden relative"
                  )}>
                     {/* BOTÃO VOLTAR (ESQUERDA) */}
                     <button
                        type="button"
                        onClick={() => setCurrentSlide(currentSlide === 1 ? 13 : currentSlide - 1)}
                        className={`absolute left-4 top-1/2 -translate-y-1/2 z-[100] w-14 h-14 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-[#1e4480] hover:text-white hover:border-[#1e4480] shadow-xl active:scale-95 transition-all cursor-pointer ${presentationMode ? 'bg-white/10 border-white/20 text-white hover:bg-white/20 hover:border-white/30 backdrop-blur-sm' : ''}`}
                     >
                        <ChevronLeft size={28} className="stroke-[3] -ml-1" />
                     </button>
                     
                     {/* BOTÃO AVANÇAR (DIREITA) */}
                     <button
                        type="button"
                        onClick={() => setCurrentSlide(currentSlide === 13 ? 1 : currentSlide + 1)}
                        className={`absolute right-4 top-1/2 -translate-y-1/2 z-[100] w-14 h-14 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-[#1e4480] hover:text-white hover:border-[#1e4480] shadow-xl active:scale-95 transition-all cursor-pointer ${presentationMode ? 'bg-white/10 border-white/20 text-white hover:bg-white/20 hover:border-white/30 backdrop-blur-sm' : ''}`}
                     >
                        <ChevronRight size={28} className="stroke-[3] -mr-1" />
                     </button>

                     <div className={presentationMode
                        ? "w-[90vw] h-[50.625vw] max-h-[85vh] max-w-[151.1vh] bg-white border border-slate-200 shadow-2xl rounded-2xl overflow-hidden relative flex flex-col justify-between"
                        : "w-full max-w-[960px] aspect-[16/9] min-w-[760px] bg-white border border-slate-200 shadow-2xl rounded-2xl overflow-hidden relative select-none flex flex-col justify-between"
                     }>
                        
                        {/* SLIDE 01 (MENSAGEM DE VISITA E AGRADECIMENTO) */}
                        {currentSlide === 2 && (
                           <div className="absolute inset-0 w-full h-full flex flex-col justify-between p-16 z-10 animate-fadeIn bg-white overflow-hidden text-slate-800">
                              {/* Linhas diagonais decorativas */}
                              <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-50" xmlns="http://www.w3.org/2000/svg">
                                 <line x1="-50" y1="150" x2="350" y2="-250" stroke="#E2E8F0" strokeWidth="10" />
                                 <line x1="-50" y1="200" x2="400" y2="-250" stroke="#E2E8F0" strokeWidth="6" />
                                 <line x1="-50" y1="250" x2="450" y2="-250" stroke="#E2E8F0" strokeWidth="3" />
                                 
                                 <line x1="600" y1="800" x2="1100" y2="300" stroke="#E2E8F0" strokeWidth="10" />
                                 <line x1="650" y1="800" x2="1150" y2="300" stroke="#E2E8F0" strokeWidth="6" />
                                 <line x1="700" y1="800" x2="1200" y2="300" stroke="#E2E8F0" strokeWidth="3" />
                              </svg>

                              <div className="grid grid-cols-12 gap-8 items-center h-full relative z-10">
                                 <div className="col-span-8 flex flex-col justify-center space-y-5 pr-4">
                                    {/* Olá, Karin! */}
                                    <h2 className="text-3xl font-black text-[#1E3A8A] tracking-tight leading-none">
                                       Olá, {proposta.cliente.contato || "Karin"}!
                                    </h2>

                                    {/* Mensagem Principal */}
                                    <div className="text-slate-600 text-xs leading-relaxed space-y-4 font-medium">
                                       <p>
                                          O desenvolvimento deste projeto teve como base as informações reunidas por meio da visita técnica realizada, com o objetivo de corresponder, da forma mais eficaz possível, às necessidades do <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">{proposta.cliente.cliente || "Erasto Gaertner"}</strong> no que se refere aos serviços de <strong className="font-extrabold text-slate-800">{proposta.cliente.tipoServicos || stripHtmlToText(proposta.cliente.objetoProposta) || "Limpeza e conservação"}</strong>.
                                       </p>
                                       <p className="font-semibold text-slate-700">
                                          Estamos imensamente gratos desde já pela oportunidade!
                                       </p>
                                    </div>

                                    <div className="space-y-4">
                                       <span className="text-xs font-bold text-slate-500 block">Att,</span>
                                       
                                       {/* Seller Card (Pill card) */}
                                       <div className="bg-[#2B547E] text-white px-5 py-3 rounded-2xl inline-flex flex-col space-y-0.5 shadow-md max-w-sm">
                                          <span className="text-sm font-black tracking-tight">{proposta.cliente.vendedorNome || "Ádamo Quadros"}</span>
                                          <span className="text-[10px] text-slate-200/80 font-bold uppercase tracking-wider">{proposta.cliente.vendedorCargo || "Novos Negócios"}</span>
                                          <span className="text-[10px] text-slate-200/80 font-bold">{proposta.cliente.vendedorTelefone || "(41) 9 9737-0880"}</span>
                                          <span className="text-[10px] text-slate-200/80 font-bold truncate">{proposta.cliente.vendedorEmail || "contato@silvaconsultoria.com.br"}</span>
                                       </div>
                                    </div>
                                 </div>

                                 {/* Logo JVS no Slide 1 */}
                                 <div className="col-span-4 flex flex-col justify-center items-center pl-8 border-l border-slate-100 h-full">
                                    <img 
                                       src={companyLogo} 
                                       alt="Silva Consultoria" 
                                       className="max-h-24 w-auto object-contain mb-4"
                                    />
                                    <div className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">FACILITIES</div>
                                 </div>
                              </div>

                              <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto pr-28">
                                 <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                 <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">02</span>
                              </div>

                           </div>
                        )}

                        {/* SLIDE 02 (CAPA DA PROPOSTA - COM FOTO E FILTRO AZUL) */}
                        {currentSlide === 1 && (
                           <div className="absolute inset-0 w-full h-full flex flex-col justify-between p-16 z-10 text-white overflow-hidden bg-slate-950">
                              {/* Imagem de Fundo Nativa HTML para Garantir Renderização */}
                              <img 
                                 src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=1200" 
                                 alt="Capa Fundo" 
                                 className="absolute inset-0 w-full h-full object-cover opacity-40 scale-105 filter blur-[0.5px]"
                              />
                              
                              {/* Overlay Azul Escuro do Print */}
                              <div className="absolute inset-0 bg-[#1e4480]/85 backdrop-blur-[1px]"></div>

                              {/* Conteúdo Central */}
                              <div className="relative z-20 flex flex-col justify-center items-center h-full w-full space-y-12">
                                 {/* Logo Silva Consultoria em Branco Puro */}
                                 <div className="flex flex-col items-center space-y-4 animate-fadeIn">
                                    <img 
                                       src={companyLogo} 
                                       alt="Silva Consultoria Logo" 
                                       className="max-h-32 w-auto object-contain"
                                    />
                                    <div className="text-[11px] font-black tracking-[0.3em] text-white/90 uppercase pl-1.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]">FACILITIES</div>
                                 </div>

                                 {/* Caixa de Texto Pílula "PROPOSTA COMERCIAL" idêntica ao Print */}
                                 <div className="w-full max-w-2xl border-2 border-white rounded-full bg-white/10 px-12 py-4 shadow-xl backdrop-blur-md text-center hover:bg-white/15 transition-all duration-300 transform hover:scale-[1.01]">
                                    <span className="text-white text-base font-black tracking-[0.25em] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)]">
                                       PROPOSTA COMERCIAL
                                    </span>
                                 </div>
                              </div>
                              {/* Rodapé Interno do Slide */}
                              <div className="relative z-20 flex justify-between items-end w-full text-white/70 text-[10px] font-extrabold uppercase tracking-wider pr-28">
                                 <div className="flex gap-16">
                                    <div className="space-y-1">
                                       <div>Cliente: <strong className="text-white">{proposta.cliente.cliente || "Nome do Cliente"}</strong></div>
                                       <div>Nº Proposta: <strong className="text-white">{proposta.cliente.numeroProposta || "FPV-XXXX"}</strong></div>
                                    </div>
                                    <div className="space-y-1">
                                       <div>Data: <strong className="text-white">
                                          {proposta.cliente.dataElaboracao 
                                             ? new Date(proposta.cliente.dataElaboracao + 'T12:00:00').toLocaleDateString('pt-BR') 
                                             : new Date().toLocaleDateString('pt-BR')}
                                       </strong></div>
                                       <div>Revisão: <strong className="text-white">{proposta.cliente.revisao || "R01"}</strong></div>
                                    </div>
                                 </div>
                                 <span className="text-[9px] font-black text-white/80 bg-white/10 px-2.5 py-0.5 rounded backdrop-blur-xs">01</span>
                              </div>

                           </div>
                        )}

                        
                         {currentSlide === 3 && (
                            <div className="w-full h-full bg-[#1e4480] p-16 flex flex-col justify-between relative overflow-hidden text-white rounded-2xl border border-slate-200 select-none">
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-50" y1="150" x2="350" y2="-250" stroke="#FFFFFF" strokeWidth="10" />
                                  <line x1="-50" y1="200" x2="400" y2="-250" stroke="#FFFFFF" strokeWidth="6" />
                                  <line x1="-50" y1="250" x2="450" y2="-250" stroke="#FFFFFF" strokeWidth="3" />
                                  
                                  <line x1="600" y1="800" x2="1100" y2="300" stroke="#FFFFFF" strokeWidth="10" />
                                  <line x1="650" y1="800" x2="1150" y2="300" stroke="#FFFFFF" strokeWidth="6" />
                                  <line x1="700" y1="800" x2="1200" y2="300" stroke="#FFFFFF" strokeWidth="3" />
                               </svg>

                               <div className="grid grid-cols-12 gap-8 items-center h-[calc(100%-40px)] relative z-10">
                                  <div className="col-span-7 flex flex-col justify-center space-y-5 pl-2 h-full text-white">
                                     <div>
                                        <h2 className="text-4xl font-black text-white tracking-tight leading-none uppercase">
                                           QUEM SOMOS
                                        </h2>
                                        <p className="text-white/95 text-[14px] font-semibold leading-relaxed mt-4 max-w-xl">
                                           Há mais de 30 anos no mercado de Facilities, somos especialistas em prestações de serviços de limpeza profissional e similares.
                                        </p>
                                     </div>

                                     <div className="grid grid-cols-5 gap-4 pt-6 border-t border-white/15">
                                        <div className="flex flex-col items-center text-center">
                                           <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                              <Award size={26} className="text-white shrink-0" />
                                           </div>
                                           <span className="text-[14px] font-bold text-white leading-none whitespace-nowrap">+de <strong className="text-xl font-black">30</strong></span>
                                           <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                              Anos de atuação em Facilities
                                           </span>
                                        </div>

                                        <div className="flex flex-col items-center text-center">
                                           <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                              <MapPin size={26} className="text-white shrink-0" />
                                           </div>
                                           <span className="text-[14px] font-bold text-white leading-none whitespace-nowrap"><strong className="text-xl font-black">+100</strong></span>
                                           <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                              postos ativos
                                           </span>
                                        </div>

                                        <div className="flex flex-col items-center text-center">
                                           <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                              <Users size={26} className="text-white shrink-0" />
                                           </div>
                                           <span className="text-[14px] font-bold text-white leading-none whitespace-nowrap">+ <strong className="text-xl font-black">200</strong></span>
                                           <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                              Clientes atendidos
                                           </span>
                                        </div>

                                        <div className="flex flex-col items-center text-center">
                                           <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                              <ShieldCheck size={26} className="text-white shrink-0" />
                                           </div>
                                           <span className="text-[11px] font-bold text-white leading-none whitespace-nowrap block w-full text-center"><strong className="text-base font-black">+100</strong> mil m²</span>
                                           <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                              de limpeza em altura
                                           </span>
                                        </div>

                                        <div className="flex flex-col items-center text-center">
                                           <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                              <Sparkles size={26} className="text-white shrink-0" />
                                           </div>
                                           <span className="text-[11px] font-bold text-white leading-none whitespace-nowrap block w-full text-center"><strong className="text-base font-black">+500</strong> mil m²</span>
                                           <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                              de Pisos tratados
                                           </span>
                                        </div>
                                     </div>
                                  </div>

                                  <div className="col-span-5 h-full flex flex-col justify-center items-center relative pr-2">
                                     <div className="w-full max-w-[300px] aspect-square drop-shadow-lg">
                                        <BrazilMap highlightedStates={['PR', 'SC', 'RS']} className="w-full h-full" />
                                     </div>
                                     <div className="text-[13px] font-black text-white uppercase tracking-widest mt-4 bg-white/10 px-4 py-1.5 rounded-full shadow-sm">
                                        Atendimento em toda Região Sul
                                     </div>
                                  </div>
                               </div>

                               <div className="relative z-20 flex justify-between items-end w-full text-white/70 text-[10px] font-extrabold uppercase tracking-wider pr-4 mt-auto">
                                  <span className="text-[9px] font-bold text-white/70 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                  <span className="text-[9px] font-black text-white bg-white/10 px-2.5 py-0.5 rounded backdrop-blur-xs">03</span>
                               </div>
                            </div>
                         )}

                         {currentSlide === 4 && (
                            <div className="w-full h-full bg-white p-16 flex flex-col justify-between relative overflow-hidden text-slate-800 rounded-2xl border border-slate-200 select-none">
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-50" y1="150" x2="350" y2="-250" stroke="#E2E8F0" strokeWidth="10" />
                                  <line x1="-50" y1="200" x2="400" y2="-250" stroke="#E2E8F0" strokeWidth="6" />
                                  <line x1="-50" y1="250" x2="450" y2="-250" stroke="#E2E8F0" strokeWidth="3" />
                                  
                                  <line x1="600" y1="800" x2="1100" y2="300" stroke="#E2E8F0" strokeWidth="10" />
                                  <line x1="650" y1="800" x2="1150" y2="300" stroke="#E2E8F0" strokeWidth="6" />
                                  <line x1="700" y1="800" x2="1200" y2="300" stroke="#E2E8F0" strokeWidth="3" />
                               </svg>
                               
                               <div className="grid grid-cols-12 gap-8 items-center h-[calc(100%-40px)] relative z-10">
                                  <div className="col-span-7 flex flex-col justify-center space-y-4 pl-2 h-full">
                                     <div>
                                        <h2 className="text-4xl font-black text-[#1E3A8A] tracking-tight leading-none uppercase">
                                           NOSSOS VALORES
                                        </h2>
                                        <p className="text-slate-600 text-[14px] font-semibold leading-relaxed mt-5 text-justify">
                                           Nosso compromisso é guiado por princípios sólidos: agimos com <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">ética</strong>, mantendo a integridade acima de benefícios momentâneos. Buscamos <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">agilidade</strong>, <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">eficiência</strong> e <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">excelência</strong> através do aprimoramento contínuo de processos e sistemas. <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">Valorizamos nossas pessoas</strong>, promovendo um ambiente humanizado e soluções que garantem a satisfação e a permanência dos colaboradores. Somos comprometidos com a <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">entrega</strong> dos nossos acordos, mesmo diante de desafios. Além disso, investimos em <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">inovação</strong> e <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">tecnologia</strong> para otimizar a automação, produtividade e eficiência.
                                        </p>
                                     </div>
                                  </div>

                                  <div className="col-span-5 h-full w-full flex items-center justify-center relative">

                                     <div className="relative w-full h-[220px] z-20">
                                        <img 
                                           src="/hand-support.png" 
                                           alt="Mão de suporte"
                                           className="absolute right-[-10px] bottom-[-85px] w-[320px] h-auto pointer-events-none opacity-90 z-0 mix-blend-multiply"
                                        />
                                        <div className="absolute top-[-12px] left-1/2 -translate-x-1/2 flex items-center justify-center w-20 h-20 rounded-full bg-[#1e4480] text-white shadow-2xl z-10 transition-all duration-300 hover:scale-105">
                                           <Trophy size={36} className="text-white shrink-0" />
                                        </div>

                                        <div className="absolute bottom-[100px] left-4 flex items-center justify-center w-20 h-20 rounded-full bg-[#1e4480] text-white shadow-2xl z-10 transition-all duration-300 hover:scale-105">
                                           <Lightbulb size={36} className="text-white shrink-0" />
                                        </div>

                                        <div className="absolute bottom-[100px] right-4 flex items-center justify-center w-20 h-20 rounded-full bg-[#1e4480] text-white shadow-2xl z-10 transition-all duration-300 hover:scale-105">
                                           <Users size={36} className="text-white shrink-0" />
                                        </div>
                                     </div>
                                  </div>
                               </div>

                               <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                  <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">04</span>
                               </div>
                            </div>
                         )}

                         {currentSlide === 5 && (
                            <div className="w-full h-full bg-white p-16 flex flex-col justify-between relative overflow-hidden text-slate-800 rounded-2xl border border-slate-200 select-none">
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-50" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                                  <line x1="-100" y1="150" x2="450" y2="-400" stroke="#F1F5F9" strokeWidth="12" />
                                  <line x1="-100" y1="200" x2="500" y2="-400" stroke="#F1F5F9" strokeWidth="6" />
                                  <line x1="-100" y1="250" x2="550" y2="-400" stroke="#F1F5F9" strokeWidth="3" />
                                  
                                  <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                                  <line x1="550" y1="900" x2="1250" y2="200" stroke="#F1F5F9" strokeWidth="12" />
                               </svg>
                               
                               <div className="relative z-10 flex flex-col h-[calc(100%-30px)] justify-between">
                                  <div>
                                     <h2 className="text-3xl font-black text-[#1e4480] uppercase tracking-tight leading-none mb-6">
                                        PRINCIPAIS SERVIÇOS PRESTADOS
                                     </h2>

                                     <div className="grid grid-cols-2 gap-12 mt-2">
                                        <div className="flex flex-col space-y-3">
                                           <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-2">
                                              <span className="text-[#1e4480] text-[15px] font-black tracking-wide uppercase leading-tight max-w-[300px]">
                                                 TERCEIRIZAÇÃO DE SERVIÇOS DE FACILITIES
                                              </span>
                                              <div className="text-[#1e4480] shrink-0">
                                                 <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-14 h-14 shrink-0">
                                                    <path d="M12 52L24 40M52 52L40 40" stroke="#1e4480" strokeWidth="3" />
                                                    <path d="M22 38L14 30M42 38L50 30" stroke="#1e4480" strokeWidth="3" />
                                                    <line x1="24" y1="40" x2="36" y2="28" stroke="#1e4480" strokeWidth="2.5" />
                                                    <line x1="40" y1="40" x2="28" y2="28" stroke="#1e4480" strokeWidth="2.5" />
                                                    <path d="M18 42C18 42 22 46 28 46C34 46 38 42 38 36" stroke="#1e4480" strokeWidth="2.5" />
                                                    <path d="M32 8L34 14L40 16L34 18L32 24L30 18L24 16L30 14Z" fill="#1e4480" />
                                                 </svg>
                                              </div>
                                           </div>
                                           <p className="text-slate-600 text-[14px] font-semibold leading-relaxed mt-2 text-justify">
                                              Gestão e execução de serviços essenciais, como limpeza, manutenção e segurança, que garantem o bom funcionamento e organização de um ambiente de trabalho. Nossa função é cuidar de tudo isso para que a empresa possa focar no que faz de melhor, enquanto oferecemos um space eficiente, seguro e bem cuidado.
                                           </p>
                                        </div>

                                        <div className="flex flex-col space-y-3">
                                           <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-2">
                                              <span className="text-[#1e4480] text-[15px] font-black tracking-wide uppercase leading-tight">
                                                 LIMPEZA EM ALTURA
                                              </span>
                                              <div className="text-[#1e4480] shrink-0">
                                                 <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-14 h-14 shrink-0">
                                                    <rect x="6" y="6" width="20" height="52" rx="2" stroke="#cbd5e1" strokeWidth="1.5" />
                                                    <line x1="6" y1="20" x2="26" y2="20" stroke="#cbd5e1" strokeWidth="1.5" />
                                                    <line x1="6" y1="36" x2="26" y2="36" stroke="#cbd5e1" strokeWidth="1.5" />
                                                    <line x1="16" y1="6" x2="16" y2="58" stroke="#cbd5e1" strokeWidth="1.5" />
                                                    <line x1="38" y1="2" x2="38" y2="62" stroke="#1e4480" strokeWidth="1.5" strokeDasharray="3 3" />
                                                    <line x1="48" y1="2" x2="48" y2="62" stroke="#1e4480" strokeWidth="1.5" />
                                                    <circle cx="48" cy="22" r="4" fill="#1e4480" />
                                                    <path d="M44 20H48V24" stroke="#1e4480" strokeWidth="2" />
                                                    <path d="M48 26L42 36" stroke="#1e4480" strokeWidth="4" />
                                                 </svg>
                                              </div>
                                           </div>
                                           <p className="text-slate-600 text-[14px] font-semibold leading-relaxed mt-2 text-justify">
                                              Serviço que é realizado em áreas de difícil acesso, como fachadas de prédios, janelas externas e estruturas elevadas. Usamos equipamentos específicos e técnicas seguras para garantir que essas superfícies sejam limpas de maneira eficiente, mantendo a estética e a segurança dos espaços altos, onde o cuidado e a precisão são essenciais.
                                           </p>
                                        </div>
                                     </div>
                                  </div>

                                  <div className="flex justify-around items-center w-full pt-4 mt-auto border-t border-slate-100 relative z-20">
                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl hover:scale-105 transition-all duration-300">
                                           <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                              <circle cx="32" cy="16" r="6" fill="currentColor" />
                                              <path d="M26 14C26 12 30 10 34 10H38" stroke="currentColor" strokeWidth="2.5" />
                                              <path d="M22 28C22 24 25 24 32 24C39 24 42 24 42 28V46H22V28Z" fill="currentColor" />
                                              <path d="M28 24V46M36 24V46" stroke="#1e4480" strokeWidth="1.5" />
                                              <path d="M22 30L12 34L12 48" stroke="currentColor" strokeWidth="3.5" />
                                              <line x1="10" y1="12" x2="10" y2="54" stroke="currentColor" strokeWidth="2.5" />
                                              <path d="M4 54H16L18 58H2L4 54Z" fill="currentColor" />
                                              <path d="M42 30L50 36L50 44" stroke="currentColor" strokeWidth="3.5" />
                                              <path d="M46 44H54L56 56H44L46 44Z" fill="currentColor" />
                                              <path d="M46 44C46 44 48 40 50 40C52 40 54 44 54 44" stroke="currentColor" strokeWidth="1.5" />
                                           </svg>
                                        </div>
                                        <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                           LIMPEZA
                                        </span>
                                     </div>

                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl hover:scale-105 transition-all duration-300">
                                           <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                              <path d="M18 18C18 10 24 8 32 8C40 8 46 10 46 18H18Z" fill="currentColor" />
                                              <path d="M14 18H50V20C50 20 40 22 32 22C24 22 14 20 14 20Z" fill="currentColor" />
                                              <path d="M32 10L35 13L32 16L29 13Z" fill="#eab308" />
                                              <circle cx="32" cy="25" r="6" fill="currentColor" />
                                              <path d="M16 38C16 33 20 32 32 32C44 32 48 33 48 38V52H16V38Z" fill="currentColor" />
                                              <path d="M28 32L32 40L36 32Z" fill="#ffffff" />
                                              <path d="M31 35L33 35L33 48L31 48Z" fill="#1e4480" />
                                              <path d="M22 36L25 38L24 41L20 41L19 38Z" fill="#eab308" />
                                              <path d="M16 34H22" stroke="#eab308" strokeWidth="2.5" />
                                              <path d="M42 34H48" stroke="#eab308" strokeWidth="2.5" />
                                           </svg>
                                        </div>
                                        <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                           PORTARIA
                                        </span>
                                     </div>

                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl hover:scale-105 transition-all duration-300">
                                           <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                              <path d="M4 42H60V54H4V42Z" fill="currentColor" />
                                              <line x1="8" y1="46" x2="56" y2="46" stroke="#1e4480" strokeWidth="2" />
                                              <circle cx="22" cy="22" r="5" fill="currentColor" />
                                              <path d="M17 18C15 21 16 25 22 25C28 25 29 21 27 18" stroke="currentColor" strokeWidth="2.5" />
                                              <path d="M12 36C12 30 15 28 22 28C29 28 32 30 32 36V42H12V36Z" fill="currentColor" />
                                              <circle cx="42" cy="22" r="5" fill="currentColor" />
                                              <path d="M37 20C37 15 47 15 47 20" stroke="currentColor" strokeWidth="2" />
                                              <path d="M32 36C32 30 35 28 42 28C49 28 52 30 52 36V42H32V36Z" fill="currentColor" />
                                              <path d="M26 38L30 32H34L38 38H26Z" fill="#cbd5e1" stroke="currentColor" strokeWidth="1.5" />
                                              <line x1="24" y1="40" x2="40" y2="40" stroke="currentColor" strokeWidth="2" />
                                           </svg>
                                        </div>
                                        <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                           RECEPÇÃO
                                        </span>
                                     </div>

                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl hover:scale-105 transition-all duration-300">
                                           <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                              <circle cx="48" cy="20" r="8" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
                                              <path d="M48 10V12M48 28V30M38 20H40M56 20H58" stroke="currentColor" strokeWidth="2" />
                                              <circle cx="28" cy="18" r="6" fill="currentColor" />
                                              <path d="M22 15C22 13 26 11 31 11H36" stroke="currentColor" strokeWidth="2.5" />
                                              <path d="M16 30C16 26 19 25 28 25C37 25 40 26 40 30V48H16V30Z" fill="currentColor" />
                                              <path d="M38 32L48 28L48 40" stroke="currentColor" strokeWidth="3.5" />
                                              <path d="M46 20L50 24" stroke="currentColor" strokeWidth="3.5" />
                                              <circle cx="45" cy="19" r="3" stroke="currentColor" strokeWidth="2" fill="#1e4480" />
                                              <circle cx="51" cy="25" r="3" stroke="currentColor" strokeWidth="2" fill="#1e4480" />
                                              <rect x="20" y="29" width="4" height="6" rx="0.5" fill="#ffffff" />
                                           </svg>
                                        </div>
                                        <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                           MANUTENÇÃO
                                        </span>
                                     </div>

                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl hover:scale-105 transition-all duration-300">
                                           <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                              <path d="M14 20C14 20 22 12 32 12C42 12 50 20 50 20H14Z" fill="currentColor" stroke="currentColor" strokeWidth="1" />
                                              <ellipse cx="32" cy="20" rx="22" ry="3" fill="currentColor" />
                                              <circle cx="32" cy="26" r="5" fill="currentColor" />
                                              <path d="M18 36C18 32 21 31 32 31C43 31 46 32 46 36V50H18V36Z" fill="currentColor" />
                                              <path d="M24 31V50M40 31V50" stroke="#1e4480" strokeWidth="2.5" />
                                              <path d="M44 38C44 38 48 34 52 35C52 35 54 40 48 42" fill="currentColor" />
                                              <path d="M48 30C48 30 52 27 55 30C55 30 54 35 49 33" fill="currentColor" />
                                              <path d="M28 42H36L38 48H26L28 42Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" />
                                              <circle cx="32" cy="38" r="2" fill="#eab308" />
                                           </svg>
                                        </div>
                                        <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                           JARDINAGEM
                                        </span>
                                     </div>
                                  </div>
                               </div>

                               <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                  <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">05</span>
                               </div>
                            </div>
                         )}

                         {currentSlide === 6 && (
                            <div className="w-full h-full bg-[#1e4480] p-16 flex flex-col justify-between relative overflow-hidden text-white rounded-2xl border border-slate-200 select-none">
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-50" y1="150" x2="350" y2="-250" stroke="#FFFFFF" strokeWidth="10" />
                                  <line x1="600" y1="800" x2="1100" y2="300" stroke="#FFFFFF" strokeWidth="10" />
                               </svg>
                               
                               <div className="relative z-10 flex flex-col h-[calc(100%-30px)] justify-between text-white">
                                  <div>
                                     <h2 className="text-3xl font-black text-white uppercase tracking-tight leading-none mb-6">
                                        SETORES ATENDIDOS
                                     </h2>

                                     <div className="grid grid-cols-2 gap-12 mt-2">
                                        <div className="flex flex-col space-y-3">
                                           <div className="flex flex-col border-b border-white/20 pb-2">
                                              <div style={{ width: '48px', height: '4px', backgroundColor: 'white', marginBottom: '8px' }}></div>
                                              <div className="flex items-center justify-between gap-4">
                                                 <span className="text-white text-[15px] font-black tracking-wide uppercase leading-tight">
                                                    INDÚSTRIA
                                                 </span>
                                                 <div className="bg-white/10 p-2 rounded-xl text-white shrink-0 shadow-sm">
                                                    <Factory size={22} className="stroke-[2.5]" />
                                                 </div>
                                              </div>
                                           </div>
                                           <p className="text-white/90 text-[14px] font-semibold leading-relaxed mt-2 text-justify">
                                              Com processos minuciosos e detalhados, o setor industrial trouxe para o escopo da Silva Consultoria a capacidade de atender clientes de alta exigência. Possuímos qualidade técnica validada no mercado para atender as mais variadas necessidades da indústria.
                                           </p>
                                        </div>

                                        <div className="flex flex-col space-y-3 pl-2">
                                           <div className="flex flex-col border-b border-white/20 pb-2">
                                              <div style={{ width: '48px', height: '4px', backgroundColor: 'white', marginBottom: '8px' }}></div>
                                              <div className="flex items-center justify-between gap-4">
                                                 <span className="text-white text-[15px] font-black tracking-wide uppercase leading-tight">
                                                    VAREJO
                                                 </span>
                                                 <div className="bg-white/10 p-2 rounded-xl text-white shrink-0 shadow-sm">
                                                    <Store size={22} className="stroke-[2.5]" />
                                                 </div>
                                              </div>
                                           </div>
                                           <p className="text-white/90 text-[14px] font-semibold leading-relaxed mt-2 text-justify">
                                              Um dos setores com maior participação em nossa carteira de clientes, o varejo exigiu resiliência e trabalho árduo em busca de superar os desafios operacionais, que por fim, resultaram em constantes avaliações positivas de satisfação e controle dos indicadores de rotatividade e absenteísmo.
                                           </p>
                                        </div>
                                     </div>
                                  </div>

                                  <div className="flex justify-around items-center w-full pt-4 mt-auto border-t border-white/20 relative z-20">
                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                           <Bus size={22} className="stroke-[2]" />
                                        </div>
                                        <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[100px] leading-tight">
                                           TRANSPORTE<br />E LOGÍSTICA
                                        </span>
                                     </div>

                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                           <Building size={22} className="stroke-[2]" />
                                        </div>
                                        <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[110px] leading-tight">
                                           CONDOMÍNIOS<br />E EDIFÍCIOS
                                        </span>
                                     </div>

                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                           <Hospital size={22} className="stroke-[2]" />
                                        </div>
                                        <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[100px] leading-tight">
                                           CLÍNICAS E<br />HOSPITAIS
                                        </span>
                                     </div>

                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                           <ShoppingBag size={22} className="stroke-[2]" />
                                        </div>
                                        <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[100px] leading-tight">
                                           SHOPPING<br />CENTERS
                                        </span>
                                     </div>

                                     <div className="flex flex-col items-center justify-center">
                                        <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                           <GraduationCap size={22} className="stroke-[2]" />
                                        </div>
                                        <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[120px] leading-tight">
                                           ESTABELECIMENTOS<br />EDUCACIONAIS
                                        </span>
                                     </div>
                                  </div>
                               </div>

                               <div className="flex justify-between items-center border-t border-white/20 pt-4 mt-auto">
                                  <span className="text-[9px] font-bold text-white/60 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                  <span className="text-[9px] font-black text-white/80 bg-white/10 px-2.5 py-0.5 rounded">06</span>
                               </div>
                            </div>
                         )}
{/* SLIDE 07 (PRINCIPAIS FERRAMENTAS - DIVIDIDO LADO A LADO) */}
                         {currentSlide === 7 && (
                            <div className="absolute inset-0 w-full h-full grid grid-cols-2 z-10 animate-fadeIn bg-white overflow-hidden">
                               {/* Metade Esquerda (Branca) */}
                               <div className="col-span-1 bg-white p-16 flex flex-col justify-between relative h-full text-slate-800 border-r border-slate-100">
                                  {/* Stripes de fundo no topo esquerdo */}
                                  <svg className="absolute top-0 left-0 w-64 h-64 pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                                     <line x1="-50" y1="150" x2="150" y2="-50" stroke="#1e4480" strokeWidth="10" />
                                     <line x1="-50" y1="200" x2="200" y2="-50" stroke="#1e4480" strokeWidth="6" />
                                     <line x1="-50" y1="250" x2="250" y2="-50" stroke="#1e4480" strokeWidth="3" />
                                  </svg>

                                  <div className="relative z-10 flex flex-col h-full justify-between">
                                     {/* Título */}
                                     <div>
                                        <h2 className="text-3xl font-black text-[#1e4480] uppercase tracking-tight leading-none mb-8">
                                           PRINCIPAIS<br />
                                           FERRAMENTAS
                                        </h2>
                                     </div>

                                     {/* Itens da esquerda */}
                                     <div className="space-y-6 my-auto">
                                        {/* Bitrix24 */}
                                        <div className="flex gap-4 items-start">
                                           <div className="bg-[#1e4480]/10 p-2 rounded-xl text-[#1e4480] shrink-0 mt-1">
                                              <Share2 size={20} className="stroke-[2.5]" />
                                           </div>
                                           <div className="space-y-1">
                                              <h3 className="text-[#1e4480] text-xs font-black tracking-wider uppercase">BITRIX24</h3>
                                              <p className="text-slate-500 text-[8.5px] font-semibold leading-relaxed">
                                                 CRM, armazenamento de dados e documentos, gestão de resultados, planejamento estratégico.
                                              </p>
                                              {/* Logo Bitrix24 */}
                                              <div className="pt-2 flex items-center gap-1 select-none">
                                                 <span className="text-[#00A4E4] font-black text-sm tracking-tight">Bitrix</span>
                                                 <span className="text-[#435560] font-black text-sm tracking-tight">24</span>
                                                 <div className="w-3.5 h-3.5 rounded-full border-2 border-[#00A4E4] flex items-center justify-center text-[7px] text-[#00A4E4] font-black ml-0.5">L</div>
                                              </div>
                                           </div>
                                        </div>

                                        {/* Secullum */}
                                        <div className="flex gap-4 items-start">
                                           <div className="bg-[#1e4480]/10 p-2 rounded-xl text-[#1e4480] shrink-0 mt-1">
                                              <Clock size={20} className="stroke-[2.5]" />
                                           </div>
                                           <div className="space-y-1">
                                              <h3 className="text-[#1e4480] text-xs font-black tracking-wider uppercase">SECULLUM</h3>
                                              <p className="text-slate-500 text-[8.5px] font-semibold leading-relaxed">
                                                 Controle de ponto digital, envio e assinatura de holerites e documentos administrativos, controle e gestão de turnover.
                                              </p>
                                              {/* Logo Secullum */}
                                              <div className="pt-2 flex flex-col select-none">
                                                 <div className="flex items-center gap-1">
                                                    <Award size={14} className="text-amber-500 shrink-0" />
                                                    <span className="text-slate-700 font-black text-xs tracking-tight lowercase">secullum</span>
                                                 </div>
                                                 <span className="text-slate-400 text-[7px] font-bold pl-5 leading-none">Ser fácil para ser humano.</span>
                                              </div>
                                           </div>
                                        </div>
                                     </div>

                                     {/* Rodapé Esquerdo */}
                                     <div className="pt-4 border-t border-slate-100 flex items-center text-slate-400 text-[9px] font-bold uppercase tracking-widest">
                                        <span>www.smartbidhub.com.br</span>
                                     </div>
                                  </div>
                               </div>

                               {/* Metade Direita (Azul) */}
                               <div className="col-span-1 bg-[#1e4480] p-16 flex flex-col justify-between relative h-full text-white">
                                  {/* Stripes de fundo */}
                                  <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                                     <line x1="150" y1="400" x2="400" y2="150" stroke="#FFFFFF" strokeWidth="10" />
                                     <line x1="200" y1="400" x2="450" y2="150" stroke="#FFFFFF" strokeWidth="6" />
                                     <line x1="250" y1="400" x2="500" y2="150" stroke="#FFFFFF" strokeWidth="3" />
                                  </svg>

                                  <div className="relative z-10 flex flex-col h-full justify-between">
                                     {/* Espaço superior para alinhar com o título da esquerda */}
                                     <div className="h-12"></div>

                                     {/* Itens da direita */}
                                     <div className="space-y-4 my-auto">
                                        {/* Nexus Operacional (IA Core - Destaque Principal) */}
                                        <div className="flex gap-4 items-start border-b border-white/10 pb-3">
                                           <div className="bg-emerald-500/20 p-2 rounded-xl text-emerald-400 shrink-0 mt-1 border border-emerald-500/30">
                                              <Cpu size={20} className="stroke-[2.5] animate-pulse" />
                                           </div>
                                           <div className="space-y-1">
                                              <div className="flex items-center gap-2">
                                                 <h3 className="text-white text-xs font-black tracking-wider uppercase">NEXUS OPERACIONAL</h3>
                                                 <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[7px] px-1.5 py-0.5 rounded-full font-black tracking-widest uppercase">IA CORE</span>
                                              </div>
                                              <p className="text-white/80 text-[8px] font-semibold leading-relaxed">
                                                 Mesa de operação inteligente baseada em IA, otimizando agendamentos de frotas, distribuição de escalas e monitoramento de serviços em tempo real.
                                              </p>
                                              {/* Logo Nexus */}
                                              <div className="pt-1 flex items-center gap-1 select-none">
                                                 <span className="text-emerald-400 font-black text-xs tracking-tight">Nexus</span>
                                                 <span className="text-white font-extrabold text-xs tracking-tight">Operacional</span>
                                              </div>
                                           </div>
                                        </div>

                                        {/* Onvio */}
                                        <div className="flex gap-4 items-start">
                                           <div className="bg-white/10 p-2 rounded-xl text-white shrink-0 mt-1">
                                              <User size={20} className="stroke-[2.5]" />
                                           </div>
                                           <div className="space-y-1">
                                              <h3 className="text-white text-xs font-black tracking-wider uppercase">ONVIO</h3>
                                              <p className="text-white/80 text-[8px] font-semibold leading-relaxed">
                                                 Registro e gestão de documentação de funcionários.
                                              </p>
                                              {/* Logo Onvio */}
                                              <div className="pt-1.5 flex flex-col select-none">
                                                 <span className="text-orange-400/80 text-[6px] font-extrabold tracking-widest uppercase">THOMSON REUTERS</span>
                                                 <span className="text-orange-500 font-black text-sm tracking-tight leading-none mt-0.5">ONVIO</span>
                                              </div>
                                           </div>
                                        </div>

                                        {/* Check-List Fácil */}
                                        <div className="flex gap-4 items-start">
                                           <div className="bg-white/10 p-2 rounded-xl text-white shrink-0 mt-1">
                                              <Smartphone size={20} className="stroke-[2.5]" />
                                           </div>
                                           <div className="space-y-1">
                                              <h3 className="text-white text-xs font-black tracking-wider uppercase">CHECK-LIST FÁCIL</h3>
                                              <p className="text-white/80 text-[8px] font-semibold leading-relaxed">
                                                 Plataforma digital de desenvolvimento e gestão de processos internos com registro fotográfico, SLA's etc.
                                              </p>
                                              {/* Logo Check-List Fácil */}
                                              <div className="pt-1.5 flex items-center gap-1 select-none text-[#10B981]">
                                                 <span className="text-sm font-black tracking-tight flex items-center gap-1">✔ checklistfácil</span>
                                              </div>
                                           </div>
                                        </div>
                                     </div>

                                     {/* Rodapé Direito */}
                                     <div className="pt-4 border-t border-white/20 flex justify-between items-center text-white/60 text-[9px] font-bold">
                                        <span className="uppercase tracking-widest">www.smartbidhub.com.br</span>
                                        <span className="text-white/80 bg-white/10 px-2.5 py-0.5 rounded font-black">07</span>
                                     </div>
                                  </div>
                               </div>
                            </div>
                         )}

                          {currentSlide === 8 && (
                            <div className="absolute inset-0 w-full h-full flex flex-col justify-between p-16 z-10 text-slate-800 overflow-hidden bg-white">
                               {/* Linhas diagonais decorativas da marca */}
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-50" y1="150" x2="350" y2="-250" stroke="#1e4480" strokeWidth="10" />
                                  <line x1="-50" y1="200" x2="400" y2="-250" stroke="#1e4480" strokeWidth="6" />
                                  <line x1="-50" y1="250" x2="450" y2="-250" stroke="#1e4480" strokeWidth="3" />
                                  
                                  <line x1="600" y1="800" x2="1100" y2="300" stroke="#1e4480" strokeWidth="10" />
                                  <line x1="650" y1="800" x2="1150" y2="300" stroke="#1e4480" strokeWidth="6" />
                                  <line x1="700" y1="800" x2="1200" y2="300" stroke="#1e4480" strokeWidth="3" />
                               </svg>

                               <div className="flex flex-col justify-between h-full relative z-10">
                                  {/* Header */}
                                  <div className="flex justify-between items-start pb-4 border-b border-slate-100">
                                     <h2 className="text-3xl font-black text-[#1e4480] tracking-tight leading-none uppercase">
                                        OBJETO & ESCOPO TÉCNICO
                                     </h2>
                                     <img 
                                        src={companyLogo} 
                                        alt="Silva Consultoria Logo" 
                                        className="max-h-10 w-auto object-contain"
                                     />
                                  </div>

                                  {/* Content Area */}
                                  <div className="my-auto w-full max-w-4xl mx-auto">
                                     {proposta.cliente.hasEscopoTecnico ? (
                                        <div className="grid grid-cols-2 gap-8 items-stretch">
                                           {/* Left: Objeto da Proposta */}
                                           <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                                              <div>
                                                 <span className="text-[10px] font-black text-[#1e4480] uppercase tracking-widest block mb-2">01. OBJETO DA PROPOSTA</span>
                                                 <RichTextDisplay
                                                    content={proposta.cliente.objetoProposta}
                                                    fallback={proposta.cliente.tipoServicos || 'Prestação de serviços especializados de limpeza, conservação e facilities.'}
                                                    className="text-xs font-semibold leading-relaxed text-slate-700"
                                                 />
                                              </div>
                                           </div>

                                           {/* Right: Escopo Técnico */}
                                           <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                                              <div>
                                                 <span className="text-[10px] font-black text-[#1e4480] uppercase tracking-widest block mb-2">02. ESCOPO TÉCNICO</span>
                                                 <RichTextDisplay
                                                    content={proposta.cliente.escopoTecnico}
                                                    fallback="Detalhamento das atividades operacionais conforme solicitação e cronograma alinhado."
                                                    className="text-xs font-semibold leading-relaxed text-slate-700 overflow-y-auto max-h-[160px]"
                                                 />
                                              </div>
                                           </div>
                                        </div>
                                     ) : (
                                        <div className="max-w-2xl mx-auto bg-slate-50 border border-slate-200/80 rounded-2xl p-8 text-center shadow-sm">
                                           <span className="text-[10px] font-black text-[#1e4480] uppercase tracking-widest block mb-3">OBJETO DA PROPOSTA</span>
                                           <RichTextDisplay
                                              content={proposta.cliente.objetoProposta}
                                              fallback={proposta.cliente.tipoServicos || 'Prestação de serviços especializados de limpeza, conservação e facilities.'}
                                              className="text-sm font-bold leading-relaxed text-slate-700"
                                           />
                                        </div>
                                     )}
                                  </div>

                                  {/* Footer */}
                                  <div className="flex justify-between items-center w-full text-slate-400 text-[9px] font-bold uppercase tracking-wider pt-2 border-t border-slate-100">
                                     <span>www.smartbidhub.com.br</span>
                                     <span className="text-[#1e4480] bg-slate-100 px-2.5 py-0.5 rounded font-black">08</span>
                                  </div>
                               </div>
                            </div>
                          )}


                         {currentSlide === 9 && (
                            <div className="w-full h-full bg-white p-12 flex flex-col justify-between relative overflow-hidden text-slate-800 rounded-2xl border border-slate-200 select-none">
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                                  <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                               </svg>

                               <div className="flex flex-col justify-between h-full relative z-10 w-full">
                                  <div className="flex justify-between items-center w-full pb-4 border-b border-slate-100">
                                     <div className="flex flex-col">
                                        <span className="text-[#1e4480] text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                        <h2 className="text-xl font-black text-[#1e4480] uppercase tracking-tight">QUADRO DE EQUIPE EFETIVO</h2>
                                     </div>
                                     <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                                  </div>

                                  <div className="my-auto w-full max-w-4xl mx-auto grid grid-cols-12 gap-8 items-stretch">
                                     <div className="col-span-8 bg-white rounded-2xl border border-slate-150 shadow-lg overflow-hidden flex flex-col">
                                        <div className="bg-[#1e4480] text-center py-3">
                                           <h3 className="text-white text-xs font-black tracking-widest uppercase">{proposta.cliente.quadroEfetivoSubtitulo || 'Quadro efetivo - Opções'}</h3>
                                        </div>
                                        <div className="flex-1">
                                           <table className="w-full text-left border-collapse">
                                              <thead>
                                                 <tr className="bg-slate-50 text-[#1e4480] text-[10px] font-black uppercase tracking-wider border-b border-slate-200">
                                                    <th className="px-5 py-3">Função</th>
                                                    <th className="px-5 py-3 text-center w-24">Qtd.</th>
                                                    <th className="px-5 py-3 text-center w-28">Escala</th>
                                                    <th className="px-5 py-3 text-center w-36">Horário</th>
                                                 </tr>
                                              </thead>
                                              <tbody>
                                                 {proposta.equipe && proposta.equipe.length > 0 ? (
                                                    proposta.equipe.map((p: any, idx: number) => (
                                                       <tr key={p.id || idx} className={`border-b border-slate-100 text-[10px] font-bold text-slate-700 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                                                          <td className="px-5 py-3.5 font-black text-slate-800">{p.nomeCargo || "Selecione a Função"}</td>
                                                          <td className="px-5 py-3.5 text-center font-black text-[#1e4480]">{(p.tipoItem === 'SPOT' ? p.quantidadeDemanda || 0 : p.quantidade || 0).toFixed(2).replace('.', ',')}</td>
                                                          <td className="px-5 py-3.5 text-center">{p.escala || "A definir"}</td>
                                                          <td className="px-5 py-3.5 text-center font-semibold text-slate-500">
                                                             {p.parametrosPosto?.horarioInicio && p.parametrosPosto?.horarioFim 
                                                                ? `${p.parametrosPosto.horarioInicio} às ${p.parametrosPosto.horarioFim}` 
                                                                : '08:00 às 17:00'}
                                                          </td>
                                                       </tr>
                                                    ))
                                                 ) : (
                                                    <tr className="border-b border-slate-100 text-[10px] font-semibold text-slate-400 italic">
                                                       <td colSpan={4} className="px-5 py-8 text-center bg-slate-50/10">Nenhum posto de trabalho inserido.</td>
                                                    </tr>
                                                 )}
                                              </tbody>
                                           </table>
                                        </div>
                                     </div>

                                     <div className="col-span-4 flex flex-col justify-center">
                                        <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-6 shadow-xs space-y-4">
                                           <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                                              <div className="w-2 h-4 bg-[#1e4480] rounded-full shrink-0"></div>
                                              <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Diretrizes Operacionais</h4>
                                           </div>
                                           <div className="space-y-3">
                                              {(() => {
                                                 const clausulas = proposta.cliente.quadroEfetivoClausulas || [
                                                    proposta.cliente.quadroEfetivoClausula1 || 'Em casos de trabalho em feriados ou necessidades de jornada fora do escopo o funcionário deverá ter duas folgas compensatórias em sequência;',
                                                    proposta.cliente.quadroEfetivoClausula2 || 'Para reduções no efetivo prazo de 30 (trinta) dias;',
                                                    proposta.cliente.quadroEfetivoClausula3 || 'Intervalo para jornadas acima de 6h diárias de no mínimo 60 minutos, entre 4h a 6h o intervalo será de 15 minutos (CLT).'
                                                 ];
                                                 return clausulas.map((c: string, cIdx: number) => (
                                                    <div key={cIdx} className="flex items-start gap-2.5">
                                                       <svg className="w-4 h-4 text-[#1e4480] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
                                                       </svg>
                                                       <p className="text-slate-600 text-[8.5px] font-semibold leading-relaxed">{c}</p>
                                                    </div>
                                                 ));
                                              })()}
                                           </div>
                                        </div>
                                     </div>
                                  </div>

                                  <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                                     <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                     <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">09</span>
                                  </div>
                               </div>
                            </div>
                         )}

                         {currentSlide === 10 && (
                            <div className="w-full h-full bg-white p-12 flex flex-col justify-between relative overflow-hidden text-slate-800 rounded-2xl border border-slate-200 select-none">
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                                  <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                               </svg>

                               <div className="relative z-10 flex flex-col h-full justify-between">
                                  <div className="flex justify-between items-center w-full pb-4 border-b border-slate-100">
                                     <div className="flex flex-col">
                                        <span className="text-[#1e4480] text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                        <h2 className="text-xl font-black text-[#1e4480] uppercase tracking-tight">ITENS INCLUSOS E EXCLUSÍDOS</h2>
                                     </div>
                                     <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                                  </div>

                                  <div className="my-auto w-full max-w-4xl mx-auto">
                                     <div className="w-full bg-white rounded-2xl border border-slate-150 shadow-lg overflow-hidden">
                                        <table className="w-full text-left border-collapse">
                                           <thead>
                                              <tr className="bg-[#1e4480] text-white text-[10px] font-black uppercase tracking-wider border-b border-slate-200">
                                                 <th className="px-6 py-3.5 w-32">Item</th>
                                                 <th className="px-6 py-3.5">Descrição</th>
                                                 <th className="px-6 py-3.5 text-center w-40">Status</th>
                                              </tr>
                                           </thead>
                                           <tbody>
                                              {(proposta.itensInclusosExcluidos || []).map((p: any, idx: number) => (
                                                 <tr key={p.id || idx} className={`border-b border-slate-100 text-[10px] font-bold text-slate-700 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                                                    <td className="px-6 py-3.5 font-black text-slate-500">{String(idx + 1).padStart(2, '0')}</td>
                                                    <td className="px-6 py-3.5 font-semibold text-slate-800 leading-normal">{p.descricao}</td>
                                                    <td className="px-6 py-3.5 text-center">
                                                       {p.incluso ? (
                                                          <div className="w-7 h-7 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto shadow-xs">
                                                             <svg className="w-4 h-4 stroke-[3.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"></path>
                                                             </svg>
                                                          </div>
                                                       ) : (
                                                          <div className="w-7 h-7 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-400 mx-auto opacity-90 shadow-xs">
                                                             <svg className="w-3.5 h-3.5 stroke-[3]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"></path>
                                                             </svg>
                                                          </div>
                                                       )}
                                                    </td>
                                                 </tr>
                                              ))}
                                           </tbody>
                                        </table>
                                     </div>
                                  </div>

                                  <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                                     <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                     <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">10</span>
                                  </div>
                               </div>
                            </div>
                         )}

                         {currentSlide === 11 && (() => {
                            const fc = formatCurrency;
                            const divisorTributos = resultado?.divisor || 1;
                            const txAdm = (proposta.premissas.taxaAdm || 0) / 100;
                            const txLucro = (proposta.premissas.margemLucro || 0) / 100;
                            
                            const applyCascata = (custo: any) => {
                              const cD = Number(custo) || 0;
                              const comAdm = cD * (1 + txAdm);
                              const comLucro = comAdm * (1 + txLucro);
                              return divisorTributos > 0 ? (comLucro / divisorTributos) : comLucro;
                            };

                            const maoDeObraSubtotal = resultado?.items?.reduce((acc: any, i: any) => acc + (i.precoVenda || 0), 0) || 0;
                            const insumosSubtotal = applyCascata(
                              Number(proposta.insumos.materiais || 0) + 
                              Number(proposta.insumos.maquinas || 0) + 
                              Number(proposta.insumos.descartaveis || 0) + 
                              Number(proposta.insumos.servicos || 0)
                            );

                            const renderInsumoRow = (label: string, value: number) => {
                               const isZero = value === 0;
                               return (
                                  <tr key={label} className={`border-b border-slate-100 ${isZero ? 'opacity-40 text-slate-400 bg-slate-50/10' : 'text-slate-700 font-bold'}`}>
                                     <td className="py-3 px-4 font-semibold">{label}</td>
                                     <td className={`py-3 px-4 text-right font-black ${isZero ? 'text-slate-300' : 'text-slate-800'}`}>
                                        {isZero ? '-' : fc(value)}
                                     </td>
                                  </tr>
                               );
                            };

                            return (
                               <div className="w-full h-full bg-white p-12 flex flex-col justify-between relative overflow-hidden text-slate-800 rounded-2xl border border-slate-200 select-none">
                                  <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" xmlns="http://www.w3.org/2000/svg">
                                     <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                                     <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                                  </svg>

                                  <div className="relative z-10 flex flex-col h-full justify-between">
                                     <div className="flex justify-between items-center w-full pb-4 border-b border-slate-100">
                                        <div className="flex flex-col">
                                           <span className="text-[#1e4480] text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                           <h2 className="text-xl font-black text-[#1e4480] uppercase tracking-tight">RESUMO DA PROPOSTA COMERCIAL</h2>
                                        </div>
                                        <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                                     </div>

                                     <div className="my-auto w-full max-w-4xl mx-auto grid grid-cols-12 gap-8 items-stretch">
                                        <div className="col-span-7 bg-white rounded-2xl border border-slate-150 shadow-lg overflow-hidden flex flex-col justify-between">
                                           <table className="w-full text-left border-collapse text-[10px]">
                                              <thead>
                                                 <tr className="bg-[#1e4480] text-white text-[10px] font-black uppercase tracking-wider border-b border-slate-200">
                                                    <th className="py-3.5 px-4">Grupo de Custo</th>
                                                    <th className="py-3.5 px-4 text-right">Valor Mensal</th>
                                                 </tr>
                                              </thead>
                                              <tbody>
                                                 <tr className="border-b border-slate-100 text-slate-700 font-bold">
                                                    <td className="py-3.5 px-4 font-black">Mão de Obra Efetiva (Postos)</td>
                                                    <td className="py-3.5 px-4 text-right font-black text-[#1e4480]">{fc(maoDeObraSubtotal)}</td>
                                                 </tr>
                                                 {renderInsumoRow('Materiais e Equipamentos', applyCascata(Number(proposta.insumos.materiais || 0) + Number(proposta.insumos.maquinas || 0)))}
                                                 {renderInsumoRow('Descartáveis e Higiene', applyCascata(Number(proposta.insumos.descartaveis || 0)))}
                                                 {renderInsumoRow('Outros Serviços / Operações', applyCascata(Number(proposta.insumos.servicos || 0)))}
                                              </tbody>
                                           </table>
                                           
                                           <div className="bg-slate-50 border-t border-slate-150 p-4 flex justify-between items-center mt-auto">
                                              <span className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Valor Total Mensal Proposto</span>
                                              <span className="text-lg font-black text-[#1b4d3e] bg-emerald-50 border border-emerald-250 px-4 py-1.5 rounded-xl shadow-xs">
                                                 {fc(maoDeObraSubtotal + insumosSubtotal)}
                                              </span>
                                           </div>
                                        </div>

                                        <div className="col-span-5 flex flex-col justify-center">
                                           <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-6 shadow-xs space-y-4">
                                              <div className="flex items-center gap-2 border-b border-slate-255 pb-2">
                                                 <div className="w-2 h-4 bg-[#1e4480] rounded-full shrink-0"></div>
                                                 <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Premissas do Investimento</h4>
                                              </div>
                                              <div className="space-y-3.5">
                                                 <div className="flex items-start gap-2.5">
                                                    <svg className="w-4 h-4 text-[#1e4480] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                       <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                                    </svg>
                                                    <p className="text-slate-600 text-[8.5px] font-semibold leading-relaxed">Os valores propostos contemplam todos os encargos sociais, tributos (PIS, COFINS, ISS), taxas de administração e insumos descritos na proposta;</p>
                                                 </div>
                                                 <div className="flex items-start gap-2.5">
                                                    <svg className="w-4 h-4 text-[#1e4480] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                       <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                                    </svg>
                                                    <p className="text-slate-600 text-[8.5px] font-semibold leading-relaxed">Faturamento mensal com vencimento a ser pactuado nas condições gerais da contratação, emitido após a prestação dos serviços.</p>
                                                 </div>
                                              </div>
                                           </div>
                                        </div>
                                     </div>

                                     <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                        <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">11</span>
                                     </div>
                                  </div>
                               </div>
                            );
                         })()}

                         {currentSlide === 12 && (
                            <div className="w-full h-full bg-white p-12 flex flex-col justify-between relative overflow-hidden text-slate-800 rounded-2xl border border-slate-200 select-none">
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                                  <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                               </svg>

                               <div className="relative z-10 flex flex-col h-full justify-between">
                                  <div className="flex justify-between items-center w-full pb-4 border-b border-slate-100">
                                     <div className="flex flex-col">
                                        <span className="text-[#1e4480] text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                        <h2 className="text-xl font-black text-[#1e4480] uppercase tracking-tight">CONDIÇÕES GERAIS DA PROPOSTA</h2>
                                     </div>
                                     <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                                  </div>
                             {(() => {
                                const condsColab = [
                                   proposta.cliente?.condicaoColaboradores1 || "Vale alimentação de R$900,00;",
                                   proposta.cliente?.condicaoColaboradores2 || "Cesta trimestral de assiduidade;",
                                   proposta.cliente?.condicaoColaboradores3 || "2 Vales transporte por dia."
                                ].filter(Boolean);

                                const condsCli = [
                                   proposta.cliente?.condicaoCliente1 || "Faturamento dos serviços aos dias 15 ou 30 de cada mês com vencimento nos próximos 15 dias;",
                                   proposta.cliente?.condicaoCliente2 || "Reajuste anual, automático e equivalente ao dissídio da categoria (SIEMACO) todo mês fevereiro de cada ano subsequente;",
                                   proposta.cliente?.condicaoCliente3 || "Próximo reajuste Fevereiro/2027."
                                ].filter(Boolean);

                                return (
                                   <div className="my-auto w-full max-w-4xl mx-auto grid grid-cols-2 gap-x-8 gap-y-4">
                                      <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-5 shadow-xs space-y-3">
                                         <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                                            <Calendar size={16} className="text-[#1e4480]" />
                                            <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Prazos e Validade</h4>
                                         </div>
                                         <div className="space-y-2">
                                            <div className="flex justify-between items-center text-[10px] border-b border-slate-100/50 pb-1.5">
                                               <span className="text-slate-500 font-bold">Validade da Proposta:</span>
                                               <span className="text-slate-800 font-black">{proposta.condicoes?.validadeProposta || "15 (quinze) dias"}</span>
                                            </div>
                                            <div className="flex justify-between items-center text-[10px] border-b border-slate-100/50 pb-1.5">
                                               <span className="text-slate-500 font-bold">Prazo de Início dos Serviços:</span>
                                               <span className="text-slate-800 font-black">{proposta.condicoes?.prazoInicio || "20 (vinte) dias"}</span>
                                            </div>
                                            <div className="flex justify-between items-center text-[10px] pb-0.5">
                                               <span className="text-slate-500 font-bold">Vigência Contratual Mínima:</span>
                                               <span className="text-slate-800 font-black">{proposta.condicoes?.vigenciaContratual || "12 (doze) meses"}</span>
                                            </div>
                                         </div>
                                      </div>

                                      <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-5 shadow-xs space-y-3">
                                         <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                                            <CreditCard size={16} className="text-[#1e4480]" />
                                            <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Faturamento e Reajuste</h4>
                                         </div>
                                         <div className="space-y-2">
                                            <div className="flex justify-between items-center text-[10px] border-b border-slate-100/50 pb-1.5">
                                               <span className="text-slate-500 font-bold">Prazo de Pagamento:</span>
                                               <span className="text-slate-800 font-black">{proposta.condicoes?.prazoPagamento || "30 dias líquido"}</span>
                                            </div>
                                            <div className="flex justify-between items-center text-[10px] border-b border-slate-100/50 pb-1.5">
                                               <span className="text-slate-500 font-bold">Base de Reajuste Anual:</span>
                                               <span className="text-slate-800 font-black">{proposta.condicoes?.baseReajuste || "Convenção Coletiva (CCT) / IPCA"}</span>
                                            </div>
                                            <div className="flex justify-between items-center text-[10px] pb-0.5">
                                               <span className="text-slate-500 font-bold">Garantias e Seguros:</span>
                                               <span className="text-[#1b4d3e] font-black uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-150 text-[9px]">Inclusos e Ativos</span>
                                            </div>
                                         </div>
                                      </div>

                                      <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-5 shadow-xs space-y-3">
                                         <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                                            <UserCheck size={16} className="text-[#1e4480]" />
                                            <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Condições dos Colaboradores</h4>
                                         </div>
                                         <div className="space-y-1">
                                            {condsColab.map((cond, idx) => (
                                               <div key={idx} className="text-slate-700 font-semibold text-[9.5px] leading-normal pl-1.5 relative before:content-['•'] before:absolute before:left-0 before:text-[#1b4d3e]">
                                                  {cond}
                                               </div>
                                            ))}
                                         </div>
                                      </div>

                                      <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-5 shadow-xs space-y-3">
                                         <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                                            <Briefcase size={16} className="text-[#1e4480]" />
                                            <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Condições para o Cliente</h4>
                                         </div>
                                         <div className="space-y-1">
                                            {condsCli.map((cond, idx) => (
                                               <div key={idx} className="text-slate-700 font-semibold text-[9.5px] leading-normal pl-1.5 relative before:content-['•'] before:absolute before:left-0 before:text-[#1b4d3e]">
                                                  {cond}
                                               </div>
                                            ))}
                                         </div>
                                      </div>
                                   </div>
                                );
                             })()}
<div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                                     <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                     <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded font-black">12</span>
                                  </div>
                               </div>
                            </div>
                         )}

                         {currentSlide === 13 && (
                            <div className="w-full h-full bg-[#1e4480] p-12 flex flex-col justify-between relative overflow-hidden text-white rounded-2xl border border-slate-200 select-none">
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-50" y1="150" x2="350" y2="-250" stroke="#FFFFFF" strokeWidth="10" />
                                  <line x1="600" y1="800" x2="1100" y2="300" stroke="#FFFFFF" strokeWidth="10" />
                               </svg>

                               <div className="relative z-10 flex flex-col h-full justify-between">
                                  <div className="flex justify-between items-center w-full pb-4 border-b border-white/20">
                                     <div className="flex flex-col">
                                        <span className="text-white/70 text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                        <h2 className="text-xl font-black text-white uppercase tracking-tight">TERMO DE ACEITE E CONTRATAÇÃO</h2>
                                     </div>
                                     <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                                  </div>

                                  <div className="my-auto w-full max-w-4xl mx-auto grid grid-cols-12 gap-8 items-center text-white">
                                     <div className="col-span-6 space-y-4">
                                        <h3 className="text-lg font-black tracking-tight leading-snug">Estamos prontos para iniciar a nossa parceria de sucesso!</h3>
                                        <div className="text-white/80 text-[10px] leading-relaxed space-y-2 font-semibold text-justify">
                                           <p>Ao assinar este termo de aceite, o <strong className="text-white font-extrabold">{proposta.cliente.cliente || "Erasto Gaertner"}</strong> manifesta sua concordância com os valores descritos, premissas de investimento e condições comerciais apresentadas nesta proposta comercial.</p>
                                           <p>Este documento servirá como base oficial para a elaboração do instrumento jurídico definitivo (Contrato de Prestação de Serviços) entre as partes.</p>
                                        </div>
                                        <div className="bg-white/5 border border-white/10 rounded-xl p-3 mt-3.5 space-y-2 text-[9px] font-semibold text-white/90">
                                           <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                              <div className="flex flex-col">
                                                 <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">Razão Social</span>
                                                 <span className="truncate text-white font-bold">{proposta.cliente.razaoSocial || proposta.cliente.cliente || "Não informada"}</span>
                                              </div>
                                              <div className="flex flex-col">
                                                 <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">CNPJ</span>
                                                 <span className="text-white font-bold">{proposta.cliente.cnpj || "Não informado"}</span>
                                              </div>
                                              <div className="flex flex-col">
                                                 <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">Data de Início</span>
                                                 <span className="text-white font-bold">{proposta.cliente.dataInicio ? proposta.cliente.dataInicio.split('-').reverse().join('/') : "A definir"}</span>
                                              </div>
                                              <div className="flex flex-col">
                                                 <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">Data de Vencimento</span>
                                                 <span className="text-white font-bold">{proposta.cliente.dataVencimento ? proposta.cliente.dataVencimento.split('-').reverse().join('/') : "A definir"}</span>
                                              </div>
                                              <div className="flex flex-col col-span-2">
                                                 <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">Cargo do Contato / Representante</span>
                                                 <span className="truncate text-white font-bold">{proposta.cliente.contatoCargo || "Representante Legal"}</span>
                                              </div>
                                           </div>
                                        </div>
                                     </div>

                                     <div className="col-span-6 grid grid-cols-2 gap-4">
                                        <div className="bg-white/10 rounded-2xl p-5 border border-white/15 shadow-md flex flex-col justify-between h-40">
                                           <div className="flex flex-col">
                                              <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white/90">CONTRATANTE</span>
                                              <span className="text-[8.5px] text-white/70 font-semibold mt-1 truncate">{proposta.cliente.cliente || "Erasto Gaertner"}</span>
                                           </div>
                                           <div className="border-t border-white/30 pt-3 mt-auto flex flex-col text-center">
                                              <div className="h-6 w-full mb-1"></div>
                                              <span className="text-[9px] font-black text-white">Assinatura / Carimbo</span>
                                              <span className="text-[8px] text-white/50 font-bold uppercase mt-0.5">Representante Legal</span>
                                           </div>
                                        </div>

                                        <div className="bg-white/10 rounded-2xl p-5 border border-white/15 shadow-md flex flex-col justify-between h-40">
                                           <div className="flex flex-col">
                                              <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white/90">CONTRATADA</span>
                                              <span className="text-[8.5px] text-white/70 font-semibold mt-1 truncate">Silva Consultoria Empresarial LTDA</span>
                                           </div>
                                           <div className="border-t border-white/30 pt-3 mt-auto flex flex-col text-center">
                                              <div className="h-6 w-full mb-1 flex items-center justify-center">
                                                 <span className="text-[8px] text-emerald-300 font-extrabold tracking-wider bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/35 uppercase select-none">Assinado Digitalmente</span>
                                              </div>
                                              <span className="text-[9px] font-black text-white">{proposta.cliente.vendedorNome || "Ádamo Quadros"}</span>
                                              <span className="text-[8px] text-white/50 font-bold uppercase mt-0.5">{proposta.cliente.vendedorCargo || "Novos Negócios"}</span>
                                           </div>
                                        </div>
                                     </div>
                                  </div>

                                  <div className="flex justify-between items-center border-t border-white/20 pt-4 mt-auto">
                                     <span className="text-[9px] font-bold text-white/70 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                     <span className="text-[9px] font-black text-white bg-white/10 px-2.5 py-0.5 rounded">13</span>
                                  </div>
                               </div>
                            </div>
                         )}
                     </div>
                  </div>
{/* OS CONTROLES DE NAVEGAÇÃO FORAM MOVIDOS PARA AS LATERAIS DO CONTAINER DOS SLIDES */}

                  {/* FORMULÁRIO DE ATUALIZAÇÃO DOS DADOS DOS SLIDES E DO VENDEDOR */}
                  {viewMode === 'slide' && (
                  <div className="space-y-6">
                     {currentSlide === 2 && (
                        <>
                           {/* SEÇÃO 1: DADOS DO CLIENTE E CONTEÚDO */}
                     <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm">
                        <div className="bg-slate-800 -mx-8 -mt-8 px-6 py-4 border-b border-slate-700 rounded-t-2xl mb-6">
                           <h3 className="text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                              📝 Personalizar Conteúdo dos Slides (Dados do Cliente)
                           </h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                           <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-700">Nome do Cliente</label>
                              <input 
                                 type="text" 
                                 className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] font-medium" 
                                 value={proposta.cliente.cliente || ''} 
                                 onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, cliente: e.target.value}})} 
                              />
                           </div>
                           <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-700">Nome do Contato</label>
                              <input 
                                 type="text" 
                                 className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] font-medium" 
                                 value={proposta.cliente.contato || ''} 
                                 onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, contato: e.target.value}})} 
                              />
                           </div>
                           <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-700">Serviços / Escopo da Proposta</label>
                              <input 
                                 type="text" 
                                 className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] font-medium" 
                                 value={proposta.cliente.tipoServicos || ''} 
                                 placeholder="ex: Limpeza e conservação, Portaria"
                                 onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, tipoServicos: e.target.value}})} 
                              />
                           </div>
                        </div>
                     </div>

                     {/* SEÇÃO 2: DADOS DO VENDEDOR */}
                     <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm">
                        <div className="bg-[#1B4D3E] -mx-8 -mt-8 px-6 py-4 border-b border-[#13382D] rounded-t-2xl mb-6">
                           <h3 className="text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                              👤 Personalizar Dados do Emissor / Vendedor Comercial
                           </h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                           <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-700">Nome do Vendedor</label>
                              <input 
                                 type="text" 
                                 className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] font-medium" 
                                 value={proposta.cliente.vendedorNome || ''} 
                                 onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, vendedorNome: e.target.value}})} 
                              />
                           </div>
                           <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-700">Cargo / Departamento</label>
                              <input 
                                 type="text" 
                                 className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] font-medium" 
                                 value={proposta.cliente.vendedorCargo || ''} 
                                 onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, vendedorCargo: e.target.value}})} 
                              />
                           </div>
                           <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-700">Telefone / WhatsApp</label>
                              <input 
                                 type="text" 
                                 className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] font-medium" 
                                 value={proposta.cliente.vendedorTelefone || ''} 
                                 onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, vendedorTelefone: e.target.value}})} 
                              />
                           </div>
                           <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-700">E-mail Comercial</label>
                              <input 
                                 type="email" 
                                 className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] font-medium" 
                                 value={proposta.cliente.vendedorEmail || ''} 
                                 onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, vendedorEmail: e.target.value}})} 
                              />
                           </div>
                        </div>
                     </div>
                        </>
                     )}

                     {currentSlide === 8 && (
                      <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm mt-6">
                         <div className="bg-[#1e4480] -mx-8 -mt-8 px-6 py-4 border-b border-[#16325e] rounded-t-2xl mb-6">
                            <h3 className="text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                               ⚙️ Objeto & Escopo Técnico (Slide 8)
                            </h3>
                         </div>
                         
                         <div className="space-y-4">
                            <div>
                               <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Objeto da Proposta</label>
                               <RichTextField
                                  value={proposta.cliente.objetoProposta || ''}
                                  onChange={(html) => setProposta({...proposta, cliente: {...proposta.cliente, objetoProposta: html}})}
                                  minHeight={180}
                               />
                            </div>
                            <div className="flex items-center gap-2 py-2">
                               <input 
                                  type="checkbox" 
                                  id="hasEscopoTecnicoSlide"
                                  className="rounded text-[#1e4480] focus:ring-[#1e4480]"
                                  checked={proposta.cliente.hasEscopoTecnico}
                                  onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, hasEscopoTecnico: e.target.checked}})}
                               />
                               <label htmlFor="hasEscopoTecnicoSlide" className="text-xs font-bold text-slate-600">Inserir Escopo Técnico</label>
                            </div>
                            {proposta.cliente.hasEscopoTecnico && (
                               <div>
                                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Escopo Técnico Detalhado</label>
                                  <RichTextField
                                     value={proposta.cliente.escopoTecnico || ''}
                                     onChange={(html) => setProposta({...proposta, cliente: {...proposta.cliente, escopoTecnico: html}})}
                                     placeholder="Descreva aqui de forma detalhada o escopo técnico a ser executado..."
                                     minHeight={180}
                                  />
                               </div>
                            )}
                         </div>
                      </div>
                     )}

                     {currentSlide === 9 && (
                      <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm mt-6">
                         <div className="bg-[#1e4480] -mx-8 -mt-8 px-6 py-4 border-b border-[#16325e] rounded-t-2xl mb-6">
                            <h3 className="text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                               📋 Personalizar Quadro Efetivo & Observações (Slide 09)
                            </h3>
                         </div>
                         
                         {/* SEÇÃO 1: INTEGRANTES DO QUADRO EFETIVO (LEITURA) */}
                         <div className="space-y-4 border-b border-slate-100 pb-6 mb-6">
                            <div>
                               <h4 className="text-xs font-black text-[#1e4480] uppercase tracking-wider flex items-center gap-1.5">
                                  👥 Integrantes do Quadro Efetivo (Visualização)
                               </h4>
                               <p className="text-slate-500 text-[10px] font-semibold mt-1">
                                  ℹ️ Estes itens são importados automaticamente da <strong>Aba 4 (Quadro de Equipe)</strong> e não podem ser alterados diretamente neste slide.
                               </p>
                            </div>

                            <div className="overflow-x-auto">
                               <table className="w-full text-left border-collapse border border-slate-200 rounded-xl overflow-hidden">
                                  <thead>
                                     <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                                        <th className="px-4 py-2.5">Função</th>
                                        <th className="px-4 py-2.5 text-center w-24">Qtd</th>
                                        <th className="px-4 py-2.5 text-center w-32">Escala</th>
                                        <th className="px-4 py-2.5 text-center w-36">Horário</th>
                                     </tr>
                                  </thead>
                                  <tbody>
                                     {(proposta.equipe || []).map((p: any, idx: number) => (
                                        <tr key={p.id || idx} className="border-b border-slate-100 text-xs font-bold text-slate-700 hover:bg-slate-50/30">
                                           <td className="px-4 py-2.5 font-black text-slate-800">{p.nomeCargo || "Nova Função"}</td>
                                           <td className="px-4 py-2.5 text-center">{p.tipoItem === 'SPOT' ? p.quantidadeDemanda || 0 : p.quantidade || 0}</td>
                                           <td className="px-4 py-2.5 text-center">{p.escala || "Á definir"}</td>
                                           <td className="px-4 py-2.5 text-center">
                                              {p.parametrosPosto?.horarioInicio && p.parametrosPosto?.horarioFim 
                                                 ? `${p.parametrosPosto.horarioInicio} às ${p.parametrosPosto.horarioFim}` 
                                                 : '08:00 às 17:00'}
                                           </td>
                                        </tr>
                                     ))}
                                     {(!proposta.equipe || proposta.equipe.length === 0) && (
                                        <tr>
                                           <td colSpan={4} className="px-4 py-8 text-center text-slate-400 italic text-xs font-semibold">
                                              Nenhum cargo no Quadro de Equipe.
                                           </td>
                                        </tr>
                                     )}
                                  </tbody>
                               </table>
                            </div>
                         </div>

                         {/* SEÇÃO 2: CLÁUSULAS OPERACIONAIS DINÂMICAS */}
                         <div className="space-y-4">
                            <div className="flex justify-between items-center">
                               <div>
                                  <h4 className="text-xs font-black text-[#1e4480] uppercase tracking-wider">
                                     📝 Cláusulas & Observações Operacionais
                                  </h4>
                                  <p className="text-slate-500 text-[10px] font-semibold mt-1">
                                     Adicione, remova ou edite as observações e regras operacionais exibidas na base do Slide 09.
                                  </p>
                               </div>
                               <button
                                  type="button"
                                  className="px-3 py-1.5 bg-[#1e4480] hover:bg-[#16325e] text-white font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all active:scale-95 shadow-sm cursor-pointer shrink-0"
                                  onClick={() => {
                                     const currentClausulas = proposta.cliente.quadroEfetivoClausulas || [
                                        proposta.cliente.quadroEfetivoClausula1 || 'Em casos de trabalho em feriados ou necessidades de jornada fora do escopo o funcionário deverá ter duas folgas compensatórias em sequência;',
                                        proposta.cliente.quadroEfetivoClausula2 || 'Para reduções no efetivo prazo de 30 (trinta) dias;',
                                        proposta.cliente.quadroEfetivoClausula3 || 'Intervalo para jornadas acima de 6h diárias de no mínimo 60 minutos, entre 4h a 6h o intervalo será de 15 minutos (CLT).'
                                     ];
                                     const newList = [...currentClausulas, 'Nova cláusula ou observação...'];
                                     setProposta({
                                        ...proposta,
                                        cliente: {
                                           ...proposta.cliente,
                                           quadroEfetivoClausulas: newList
                                        }
                                     });
                                  }}
                               >
                                  ➕ Nova Cláusula
                               </button>
                            </div>

                            <div className="space-y-3">
                               {(() => {
                                  const currentClausulas = proposta.cliente.quadroEfetivoClausulas || [
                                     proposta.cliente.quadroEfetivoClausula1 || 'Em casos de trabalho em feriados ou necessidades de jornada fora do escopo o funcionário deverá ter duas folgas compensatórias em sequência;',
                                     proposta.cliente.quadroEfetivoClausula2 || 'Para reduções no efetivo prazo de 30 (trinta) dias;',
                                     proposta.cliente.quadroEfetivoClausula3 || 'Intervalo para jornadas acima de 6h diárias de no mínimo 60 minutos, entre 4h a 6h o intervalo será de 15 minutos (CLT).'
                                  ];
                                  return currentClausulas.map((c: string, idx: number) => (
                                     <div key={idx} className="flex gap-3 items-start bg-slate-50 p-4 border border-slate-200 rounded-xl">
                                        <div className="w-6 h-6 rounded-full bg-[#1e4480] text-white font-black text-xs flex items-center justify-center shrink-0">
                                           {String(idx + 1).padStart(2, '0')}
                                        </div>
                                        <textarea
                                           rows={2}
                                           className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 outline-none focus:border-[#1e4480] font-medium resize-none"
                                           value={c}
                                           onChange={(e) => {
                                              const newList = [...currentClausulas];
                                              newList[idx] = e.target.value;
                                              setProposta({
                                                 ...proposta,
                                                 cliente: {
                                                    ...proposta.cliente,
                                                    quadroEfetivoClausulas: newList
                                                 }
                                              });
                                           }}
                                        />
                                        <button
                                           type="button"
                                           className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-all cursor-pointer shrink-0 mt-1"
                                           onClick={() => {
                                              const newList = currentClausulas.filter((_: string, i: number) => i !== idx);
                                              setProposta({
                                                 ...proposta,
                                                 cliente: {
                                                    ...proposta.cliente,
                                                    quadroEfetivoClausulas: newList
                                                 }
                                              });
                                           }}
                                        >
                                           <Trash size={16} />
                                        </button>
                                     </div>
                                  ));
                               })()}
                            </div>

                            <div className="grid grid-cols-1 gap-4 pt-4 border-t border-slate-100">
                               <div className="space-y-1">
                                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Subtítulo / Título da Tabela</label>
                                  <input 
                                     type="text" 
                                     className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-[#1e4480] font-semibold" 
                                     value={proposta.cliente.quadroEfetivoSubtitulo || 'Quadro efetivo'} 
                                     onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, quadroEfetivoSubtitulo: e.target.value}})} 
                                  />
                               </div>
                            </div>
                         </div>
                      </div>
                     )}
                     {currentSlide === 10 && (
                      <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm mt-6">
                         <div className="bg-[#1B4D3E] -mx-8 -mt-8 px-6 py-4 border-b border-[#13382D] rounded-t-2xl mb-6">
                            <h3 className="text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                               📋 Personalizar Tabela de Itens Inclusos e Excluídos (Slide 09)
                            </h3>
                         </div>
                         <div className="space-y-4">
                            <div className="flex justify-between items-center">
                               <p className="text-slate-500 text-xs font-semibold">
                                  Abaixo você pode editar os nomes, descrições e o status de inclusão de cada item exibido no Slide 09. Marque a caixa para definir o item como "Incluso" (Sim) ou desmarque para deixá-lo "Excluído" (Não).
                               </p>
                               <button
                                  type="button"
                                  className="px-3 py-1.5 bg-[#1B4D3E] hover:bg-[#13382d] text-white font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all active:scale-95 shadow-sm cursor-pointer shrink-0"
                                  onClick={() => {
                                     const newId = String(Date.now());
                                     const newItem = { id: newId, descricao: 'Fornecimento de...', incluso: true };
                                     const newList = [...(proposta.itensInclusosExcluidos || []), newItem];
                                     setProposta({ ...proposta, itensInclusosExcluidos: newList });
                                  }}
                               >
                                  ➕ Novo Item
                               </button>
                            </div>
                            <div className="overflow-x-auto">
                               <table className="w-full text-left border-collapse">
                                  <thead>
                                     <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                                        <th className="px-4 py-3 w-28 text-center">Item</th>
                                        <th className="px-4 py-3">Descrição</th>
                                        <th className="px-4 py-3 text-center w-28">Incluso?</th>
                                        <th className="px-4 py-3 text-center w-20">Ações</th>
                                     </tr>
                                  </thead>
                                  <tbody>
                                     {(proposta.itensInclusosExcluidos || []).map((p: any, idx: number) => (
                                        <tr key={p.id || idx} className="border-b border-slate-100 hover:bg-slate-50/50">
                                           <td className="px-4 py-3 flex justify-center">
                                              <div className="w-16 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-800 font-black text-center select-none">
                                                 {String(idx + 1).padStart(2, '0')}
                                              </div>
                                           </td>
                                           <td className="px-4 py-3">
                                              <input 
                                                 type="text" 
                                                 className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 outline-none focus:border-[#1B4D3E] font-medium"
                                                 value={p.descricao || ''}
                                                 onChange={(e) => {
                                                    const newList = proposta.itensInclusosExcluidos.map((item: any) => 
                                                       item.id === p.id ? { ...item, descricao: e.target.value } : item
                                                    );
                                                    setProposta({ ...proposta, itensInclusosExcluidos: newList });
                                                 }}
                                              />
                                           </td>
                                           <td className="px-4 py-3 text-center">
                                              <input 
                                                 type="checkbox" 
                                                 className="w-4 h-4 text-[#1B4D3E] focus:ring-[#1B4D3E] border-slate-300 rounded cursor-pointer"
                                                 checked={!!p.incluso}
                                                 onChange={(e) => {
                                                    const newList = proposta.itensInclusosExcluidos.map((item: any) => 
                                                       item.id === p.id ? { ...item, incluso: e.target.checked } : item
                                                    );
                                                    setProposta({ ...proposta, itensInclusosExcluidos: newList });
                                                 }}
                                              />
                                           </td>
                                           <td className="px-4 py-3 text-center">
                                              <button
                                                 type="button"
                                                 className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                                                 onClick={() => {
                                                    const newList = proposta.itensInclusosExcluidos.filter((item: any) => item.id !== p.id);
                                                    setProposta({ ...proposta, itensInclusosExcluidos: newList });
                                                 }}
                                              >
                                                 <Trash size={16} />
                                              </button>
                                           </td>
                                        </tr>
                                     ))}
                                  </tbody>
                               </table>
                            </div>
                         </div>
                      </div>
                     )}

                     {currentSlide === 11 && (
                      <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm mt-6">
                         <div className="bg-[#1B4D3E] -mx-8 -mt-8 px-6 py-4 border-b border-[#13382D] rounded-t-2xl mb-6">
                            <h3 className="text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                               📋 Resumo Comercial da Proposta (Slide 10)
                            </h3>
                         </div>
                         <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-start gap-3">
                            <svg className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                            <div>
                               <p className="font-bold mb-1">Cálculo Automático de Valores</p>
                               <p className="leading-relaxed">
                                  Os valores e quantitativos exibidos no Slide 10 são compilados e consolidados em tempo real com base no Quadro de Equipe (Mão de Obra) e nos Insumos (Materiais, Máquinas, Descartáveis, Serviços).
                               </p>
                               <p className="mt-2 font-black">
                                  Para modificar qualquer preço de venda ou quantidade, ajuste as respectivas abas do editor à esquerda.
                               </p>
                            </div>
                         </div>
                      </div>
                     )}

                     {currentSlide === 12 && (
                      <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm mt-6">
                         <div className="bg-[#1e4480] -mx-8 -mt-8 px-6 py-4 border-b border-[#13382D] rounded-t-2xl mb-6">
                            <h3 className="text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                               ⚙️ Condições Gerais da Proposta (Slide 12)
                            </h3>
                         </div>
                         
                         <div className="space-y-6">
                            {/* Colaboradores */}
                            <div>
                               <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider mb-3">
                                  Condições para os Colaboradores
                                </h4>
                               <div className="space-y-3">
                                  <div>
                                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Condição 1</label>
                                     <input 
                                        type="text" 
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                        value={proposta.cliente.condicaoColaboradores1 || ''}
                                        onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, condicaoColaboradores1: e.target.value}})}
                                     />
                                  </div>
                                  <div>
                                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Condição 2</label>
                                     <input 
                                        type="text" 
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                        value={proposta.cliente.condicaoColaboradores2 || ''}
                                        onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, condicaoColaboradores2: e.target.value}})}
                                     />
                                  </div>
                                  <div>
                                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Condição 3</label>
                                     <input 
                                        type="text" 
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                        value={proposta.cliente.condicaoColaboradores3 || ''}
                                        onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, condicaoColaboradores3: e.target.value}})}
                                     />
                                  </div>
                               </div>
                            </div>

                            {/* Cliente */}
                            <div className="border-t border-slate-150 pt-5">
                               <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider mb-3">
                                  Condições para o Cliente
                               </h4>
                               <div className="space-y-3">
                                  <div>
                                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Condição 1</label>
                                     <input 
                                        type="text" 
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                        value={proposta.cliente.condicaoCliente1 || ''}
                                        onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, condicaoCliente1: e.target.value}})}
                                     />
                                  </div>
                                  <div>
                                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Condição 2</label>
                                     <input 
                                        type="text" 
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                        value={proposta.cliente.condicaoCliente2 || ''}
                                        onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, condicaoCliente2: e.target.value}})}
                                     />
                                  </div>
                                  <div>
                                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Condição 3</label>
                                     <input 
                                        type="text" 
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                        value={proposta.cliente.condicaoCliente3 || ''}
                                        onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, condicaoCliente3: e.target.value}})}
                                     />
                                  </div>
                               </div>
                            </div>
                         </div>
                      </div>
                     )}

                     {currentSlide === 12 && (() => {
                        const condsColab = proposta.cliente.condicoesColaboradores || [
                           proposta.cliente.condicaoColaboradores1 || 'Vale alimentação de R$900,00;',
                           proposta.cliente.condicaoColaboradores2 || 'Cesta trimestral de assiduidade;',
                           proposta.cliente.condicaoColaboradores3 || '2 Vales transporte por dia.'
                        ];
                        const condsCli = proposta.cliente.condicoesCliente || [
                           proposta.cliente.condicaoCliente1 || 'Faturamento dos serviços aos dias 15 ou 30 de cada mês com vencimento nos próximos 15 dias;',
                           proposta.cliente.condicaoCliente2 || 'Reajuste anual, automático e equivalente ao dissídio da categoria (SIEMACO) todo mês fevereiro de cada ano subsequente;',
                           proposta.cliente.condicaoCliente3 || 'Próximo reajuste Fevereiro/2027.'
                        ];

                        return (
                           <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm mt-6">
                              <div className="bg-[#1e4480] -mx-8 -mt-8 px-6 py-4 border-b border-[#13382D] rounded-t-2xl mb-6">
                                 <h3 className="text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                                    ⚙️ Condições Gerais da Proposta (Slide 11)
                                 </h3>
                              </div>
                              
                              <div className="space-y-6">
                                 {/* Colaboradores */}
                                 <div>
                                    <div className="flex justify-between items-center mb-3">
                                       <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">
                                          Condições para os Colaboradores
                                       </h4>
                                       <button
                                          type="button"
                                          className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-colors border border-emerald-200"
                                          onClick={() => {
                                             const newList = [...condsColab, 'Nova condição de colaborador...'];
                                             setProposta({...proposta, cliente: {...proposta.cliente, condicoesColaboradores: newList}});
                                          }}
                                       >
                                          + Adicionar
                                       </button>
                                    </div>
                                    <div className="space-y-2">
                                       {condsColab.map((cond: string, idx: number) => (
                                          <div key={idx} className="flex gap-2 items-center">
                                             <span className="text-[10px] text-slate-400 font-bold shrink-0">{idx + 1}.</span>
                                             <input 
                                                type="text" 
                                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                                value={cond}
                                                onChange={(e) => {
                                                   const newList = [...condsColab];
                                                   newList[idx] = e.target.value;
                                                   setProposta({...proposta, cliente: {...proposta.cliente, condicoesColaboradores: newList}});
                                                }}
                                             />
                                             <button
                                                type="button"
                                                className="bg-red-50 text-red-600 hover:bg-red-100 p-1.5 rounded-lg border border-red-200 transition-colors shrink-0"
                                                onClick={() => {
                                                   const newList = condsColab.filter((_: string, i: number) => i !== idx);
                                                   setProposta({...proposta, cliente: {...proposta.cliente, condicoesColaboradores: newList}});
                                                }}
                                             >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                </svg>
                                             </button>
                                          </div>
                                       ))}
                                    </div>
                                 </div>

                                 {/* Cliente */}
                                 <div className="border-t border-slate-150 pt-5">
                                    <div className="flex justify-between items-center mb-3">
                                       <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">
                                          Condições para o Cliente
                                       </h4>
                                       <button
                                          type="button"
                                          className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-colors border border-emerald-200"
                                          onClick={() => {
                                             const newList = [...condsCli, 'Nova condição de cliente...'];
                                             setProposta({...proposta, cliente: {...proposta.cliente, condicoesCliente: newList}});
                                          }}
                                       >
                                          + Adicionar
                                       </button>
                                    </div>
                                    <div className="space-y-2">
                                       {condsCli.map((cond: string, idx: number) => (
                                          <div key={idx} className="flex gap-2 items-center">
                                             <span className="text-[10px] text-slate-400 font-bold shrink-0">{idx + 1}.</span>
                                             <input 
                                                type="text" 
                                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                                value={cond}
                                                onChange={(e) => {
                                                   const newList = [...condsCli];
                                                   newList[idx] = e.target.value;
                                                   setProposta({...proposta, cliente: {...proposta.cliente, condicoesCliente: newList}});
                                                }}
                                             />
                                             <button
                                                type="button"
                                                className="bg-red-50 text-red-600 hover:bg-red-100 p-1.5 rounded-lg border border-red-200 transition-colors shrink-0"
                                                onClick={() => {
                                                   const newList = condsCli.filter((_: string, i: number) => i !== idx);
                                                   setProposta({...proposta, cliente: {...proposta.cliente, condicoesCliente: newList}});
                                                }}
                                             >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                </svg>
                                             </button>
                                          </div>
                                       ))}
                                    </div>
                                 </div>
                              </div>
                           </div>
                        );
                     })()}

                     {currentSlide === 13 && (
                      <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm mt-6">
                         <div className="bg-[#1e4480] -mx-8 -mt-8 px-6 py-4 border-b border-[#13382D] rounded-t-2xl mb-6">
                            <h3 className="text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2">
                               📝 Informações de Aceite (Slide 13)
                            </h3>
                         </div>
                         
                         <div className="space-y-4">
                            <div>
                               <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Razão Social</label>
                               <input 
                                  type="text" 
                                  placeholder="Preenchido automaticamente ao buscar cliente..."
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                  value={proposta.cliente.razaoSocial || proposta.cliente.cliente || ''}
                                  onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, razaoSocial: e.target.value}})}
                               />
                            </div>
                            <div>
                               <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">CNPJ</label>
                               <input 
                                  type="text" 
                                  placeholder="Preenchido automaticamente ao buscar cliente..."
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                  value={proposta.cliente.cnpj || ''}
                                  onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, cnpj: e.target.value}})}
                               />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                               <div>
                                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Data Início</label>
                                  <input 
                                     type="date" 
                                     className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                     value={proposta.cliente.dataInicio || ''}
                                     onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, dataInicio: e.target.value}})}
                                  />
                               </div>
                               <div>
                                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Data Vencimento</label>
                                  <input 
                                     type="date" 
                                     className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                     value={proposta.cliente.dataVencimento || ''}
                                     onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, dataVencimento: e.target.value}})}
                                  />
                               </div>
                            </div>
                            <div className="border-t border-slate-100 pt-4 mt-2">
                               <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Cargo do Contato</label>
                               <input 
                                  type="text" 
                                  placeholder="Ex: Diretor Financeiro"
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1e4480] font-semibold"
                                  value={proposta.cliente.contatoCargo || ''}
                                  onChange={(e) => setProposta({...proposta, cliente: {...proposta.cliente, contatoCargo: e.target.value}})}
                               />
                            </div>
                         </div>
                      </div>
                     )}
                  </div>
                  )}
                     
                     {/* Floating Controls Dock no Modo Apresentação */}
                     {presentationMode && (
                        <div className="absolute bottom-6 bg-slate-900/90 backdrop-blur text-white px-6 py-3 rounded-full flex items-center gap-6 shadow-2xl z-[100000] border border-slate-700/50">
                           <button 
                              type="button"
                              onClick={() => setCurrentSlide(prev => (prev === 1 ? 13 : prev - 1))}
                              className="hover:text-emerald-400 font-extrabold text-sm transition-all"
                           >
                              ◀ Anterior
                           </button>
                           <span className="font-extrabold text-xs tracking-widest text-slate-400">
                              SLIDE {String(currentSlide).padStart(2, '0')} / 13
                           </span>
                           <button 
                              type="button"
                              onClick={() => setCurrentSlide(prev => (prev === 13 ? 1 : prev + 1))}
                              className="hover:text-emerald-400 font-extrabold text-sm transition-all"
                           >
                              Próximo ▶
                           </button>
                           <div className="h-4 w-px bg-slate-700" />
                           <button 
                              type="button"
                              onClick={() => setPresentationMode(false)}
                              className="text-rose-400 hover:text-rose-300 font-extrabold text-xs uppercase tracking-wider transition-all"
                           >
                              Sair (ESC) 🚪
                           </button>
                        </div>
                     )}
               </div>
            )}


        </div>
      
         
         {/* ========================================================================= */}
         {/* ESTILOS DE ANIMAÇÃO PARA OS MODAIS ULTRA PREMIUM                          */}
         {/* ========================================================================= */}
         <style>{`
            @keyframes modalFadeIn {
               from { opacity: 0; transform: scale(0.97) translateY(8px); }
               to { opacity: 1; transform: scale(1) translateY(0); }
            }
            .animate-modal-in {
               animation: modalFadeIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            }
         `}</style>

         {/* ========================================================================= */}
         {/* MODAL 1: PARAMETROS & JORNADA DO POSTO                                    */}
         {/* ========================================================================= */}
         {(() => {
            if (!activeAdicionaisPostoId) return null;
            const p = proposta.equipe.find((x: any) => x.id === activeAdicionaisPostoId);
            if (!p) return null;
            return (
               <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4 transition-all duration-300">
                  <div className="bg-white/95 rounded-2xl border border-slate-100 shadow-[0_25px_60px_-15px_rgba(27,77,62,0.18)] max-w-2xl w-full flex flex-col max-h-[90vh] overflow-hidden animate-modal-in">
                     {/* Cabeçalho */}
                     <div className="bg-gradient-to-r from-[#1B4D3E] via-[#2A6D5A] to-[#12362b] text-white p-5 flex items-center justify-between border-b-2 border-emerald-500/20">
                        <div className="flex items-center gap-3">
                           <div className="bg-white/10 p-2 rounded-xl border border-white/10">
                              <span className="text-lg">⚙️</span>
                           </div>
                           <div>
                              <h3 className="font-extrabold text-xs uppercase tracking-widest text-emerald-100/90">Parâmetros & Jornada</h3>
                              <div className="mt-1 flex items-center gap-2">
                                 <span className="bg-[#D4AF37]/15 text-[#e5c158] border border-[#D4AF37]/35 text-[9px] px-2 py-0.5 rounded-full font-black tracking-wider uppercase">
                                    Posto: {p.nomeCargo}
                                 </span>
                              </div>
                           </div>
                        </div>
                        <button 
                           onClick={() => setActiveAdicionaisPostoId(null)}
                           className="text-white/80 hover:text-white transition-all p-2 rounded-xl hover:bg-white/10 active:scale-95"
                        >
                           <X size={18} />
                        </button>
                     </div>

                     {/* Conteúdo */}
                     <div className="p-6 overflow-y-auto space-y-6">
                        {/* Grid 1: Adicionais */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                           <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Periculosidade</label>
                              <select 
                                 className="w-full bg-slate-50/50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none hover:border-slate-300 focus:bg-white focus:border-[#1B4D3E] focus:ring-4 focus:ring-emerald-500/10 shadow-xs transition-all duration-200" 
                                 value={p.parametrosPosto?.periculosidade ? 'SIM' : 'NAO'} 
                                 onChange={(e) => {
                                    const param = {...p.parametrosPosto, periculosidade: e.target.value === 'SIM'};
                                    updatePosto(p.id, 'parametrosPosto', param);
                                 }}
                              >
                                 <option value="NAO">Não</option>
                                 <option value="SIM">Sim (30%)</option>
                              </select>
                           </div>

                           <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Insalubridade (%)</label>
                              <select 
                                 className="w-full bg-slate-50/50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none hover:border-slate-300 focus:bg-white focus:border-[#1B4D3E] focus:ring-4 focus:ring-emerald-500/10 shadow-xs transition-all duration-200" 
                                 value={p.parametrosPosto?.insalubridadePercent || 0} 
                                 onChange={(e) => {
                                    const param = {...p.parametrosPosto, insalubridadePercent: (e.target.value === '' ? '' : Number(e.target.value))};
                                    updatePosto(p.id, 'parametrosPosto', param);
                                 }}
                              >
                                 <option value={0}>0%</option>
                                 <option value={10}>10% (Mínimo)</option>
                                 <option value={20}>20% (Médio)</option>
                                 <option value={40}>40% (Máximo)</option>
                              </select>
                           </div>

                           <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Horas Noturnas (Mês)</label>
                              <input 
                                 type="number" 
                                 className="w-full bg-slate-50/50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 outline-none hover:border-slate-300 focus:bg-white focus:border-[#1B4D3E] focus:ring-4 focus:ring-emerald-500/10 shadow-xs transition-all duration-200" 
                                 value={p.parametrosPosto?.adicionalNoturnoHoras || 0} 
                                 onChange={(e) => {
                                    const param = {...p.parametrosPosto, adicionalNoturnoHoras: (e.target.value === '' ? '' : Number(e.target.value))};
                                    updatePosto(p.id, 'parametrosPosto', param);
                                 }} 
                              />
                           </div>

                           <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Intrajornada (Horas/Mês)</label>
                              <input 
                                 type="number" 
                                 className="w-full bg-slate-50/50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 outline-none hover:border-slate-300 focus:bg-white focus:border-[#1B4D3E] focus:ring-4 focus:ring-emerald-500/10 shadow-xs transition-all duration-200" 
                                 value={p.parametrosPosto?.intrajornadaHoras || 0} 
                                 onChange={(e) => {
                                    const param = {...p.parametrosPosto, intrajornadaHoras: (e.target.value === '' ? '' : Number(e.target.value))};
                                    updatePosto(p.id, 'parametrosPosto', param);
                                 }} 
                              />
                           </div>

                            <div className="space-y-1.5">
                               <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">DSR s/ Adicionais (%)</label>
                               <input 
                                  type="number" 
                                  step="0.01"
                                  className="w-full bg-slate-50/50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 outline-none hover:border-slate-300 focus:bg-white focus:border-[#1B4D3E] focus:ring-4 focus:ring-emerald-500/10 shadow-xs transition-all duration-200" 
                                  value={p.parametrosPosto?.dsrPercent || 0} 
                                  onChange={(e) => {
                                     const param = {...p.parametrosPosto, dsrPercent: (e.target.value === "" ? "" : Number(e.target.value))};
                                     updatePosto(p.id, "parametrosPosto", param);
                                  }} 
                               />
                            </div>

                            <div className="space-y-1.5">
                               <label className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block flex items-center gap-1">
                                  <span>🎁</span> Adicional Assiduidade (R$/mês)
                               </label>
                               <input 
                                  type="number" 
                                  step="0.01"
                                  min="0"
                                  placeholder="R$ 0,00"
                                  className="w-full bg-emerald-50/40 border border-emerald-300/80 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none hover:border-emerald-400 focus:bg-white focus:border-[#1B4D3E] focus:ring-4 focus:ring-emerald-500/10 shadow-xs transition-all duration-200" 
                                  value={p.parametrosPosto?.adicionalAssiduidade !== undefined && p.parametrosPosto?.adicionalAssiduidade !== null ? p.parametrosPosto.adicionalAssiduidade : ""} 
                                  onChange={(e) => {
                                     const val = e.target.value === "" ? "" : Number(e.target.value);
                                     const param = {...p.parametrosPosto, adicionalAssiduidade: val};
                                     updatePosto(p.id, "parametrosPosto", param);
                                  }} 
                               />
                            </div>
                        </div>

                        {/* Seção Adicional Extra / Gratificação de Contrato / Posto */}
                        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 space-y-3 relative overflow-hidden">
                           <div className="flex items-center justify-between border-b border-amber-200/60 pb-2">
                              <h4 className="text-xs font-black text-amber-900 uppercase tracking-wider flex items-center gap-2">
                                 <span>⭐</span> Adicional Extra / Gratificação Específica do Posto
                              </h4>
                              <span className="text-[10px] font-bold text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded-full border border-amber-300">
                                 Exclusivo deste contrato
                              </span>
                           </div>
                           <p className="text-[11px] text-amber-800/90 leading-relaxed">
                              Adicione gratificação de função, adicional de liderança ou verba específica deste posto. <strong>Não altera a CCT base no banco nem afeta outras propostas.</strong>
                           </p>
                           <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                              <div className="space-y-1 sm:col-span-1">
                                 <label className="text-[10px] font-bold text-amber-900 uppercase tracking-wider block">Identificação / Nome</label>
                                 <input 
                                    type="text" 
                                    placeholder="Ex: Gratificação Liderança"
                                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 shadow-xs" 
                                    value={p.parametrosPosto?.adicionalExtraNome || ''}
                                    onChange={(e) => {
                                       const param = {...p.parametrosPosto, adicionalExtraNome: e.target.value};
                                       updatePosto(p.id, 'parametrosPosto', param);
                                    }}
                                 />
                              </div>

                              <div className="space-y-1">
                                 <label className="text-[10px] font-bold text-amber-900 uppercase tracking-wider block">Valor (R$/mês)</label>
                                 <input 
                                    type="number" 
                                    step="0.01"
                                    min="0"
                                    placeholder="R$ 0,00"
                                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 shadow-xs" 
                                    value={p.parametrosPosto?.adicionalExtraValor !== undefined && p.parametrosPosto?.adicionalExtraValor !== null ? p.parametrosPosto.adicionalExtraValor : ''}
                                    onChange={(e) => {
                                       const val = e.target.value === '' ? '' : Number(e.target.value);
                                       const param = {...p.parametrosPosto, adicionalExtraValor: val};
                                       updatePosto(p.id, 'parametrosPosto', param);
                                    }}
                                 />
                              </div>

                              <div className="space-y-1">
                                 <label className="text-[10px] font-bold text-amber-900 uppercase tracking-wider block">Incide Encargos CLT?</label>
                                 <select 
                                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 shadow-xs" 
                                    value={p.parametrosPosto?.adicionalExtraIncideEncargos !== false ? 'SIM' : 'NAO'}
                                    onChange={(e) => {
                                       const incide = e.target.value === 'SIM';
                                       const param = {...p.parametrosPosto, adicionalExtraIncideEncargos: incide};
                                       updatePosto(p.id, 'parametrosPosto', param);
                                    }}
                                 >
                                    <option value="SIM">Sim (Salário + Encargos CLT)</option>
                                    <option value="NAO">Não (Verba Indenizatória)</option>
                                 </select>
                              </div>
                           </div>
                        </div>

                        {/* Seção de Jornada */}
                        <div className="bg-[#F8FAFC]/80 border border-slate-100 rounded-2xl p-5 shadow-xs space-y-4 relative overflow-hidden">
                           <h4 className="text-xs font-extrabold text-[#1B4D3E] uppercase tracking-wider flex items-center gap-2 border-b border-slate-200/60 pb-2.5">
                              <span>📅</span> Horários & Dias Trabalhados
                           </h4>
                           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="space-y-1.5">
                                 <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Horário de Início</label>
                                 <input 
                                    type="time" 
                                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-[#1B4D3E] transition-all" 
                                    value={p.parametrosPosto?.horarioInicio || '08:00'} 
                                    onChange={(e) => {
                                       const hInicio = e.target.value;
                                       const hFim = p.parametrosPosto?.horarioFim || '17:00';
                                       const dias = p.parametrosPosto?.diasTrabalhadosMes || 22;
                                       const noturnoAuto = calculateAutoNoturno(hInicio, hFim, dias);
                                       const param = {...p.parametrosPosto, horarioInicio: hInicio, adicionalNoturnoHoras: noturnoAuto};
                                       updatePosto(p.id, 'parametrosPosto', param);
                                    }} 
                                 />
                              </div>

                              <div className="space-y-1.5">
                                 <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Horário de Saída</label>
                                 <input 
                                    type="time" 
                                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-[#1B4D3E] transition-all" 
                                    value={p.parametrosPosto?.horarioFim || '17:00'} 
                                    onChange={(e) => {
                                       const hFim = e.target.value;
                                       const hInicio = p.parametrosPosto?.horarioInicio || '08:00';
                                       const dias = p.parametrosPosto?.diasTrabalhadosMes || 22;
                                       const noturnoAuto = calculateAutoNoturno(hInicio, hFim, dias);
                                       const param = {...p.parametrosPosto, horarioFim: hFim, adicionalNoturnoHoras: noturnoAuto};
                                       updatePosto(p.id, 'parametrosPosto', param);
                                    }} 
                                 />
                              </div>

                              <div className="space-y-1.5">
                                 <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Dias Trab. / Mês</label>
                                 <input 
                                    type="number" 
                                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-[#1B4D3E] transition-all" 
                                    value={p.parametrosPosto?.diasTrabalhadosMes || 22} 
                                    onChange={(e) => {
                                       const dias = (e.target.value === '' ? '' : Number(e.target.value));
                                       const hInicio = p.parametrosPosto?.horarioInicio || '08:00';
                                       const hFim = p.parametrosPosto?.horarioFim || '17:00';
                                       const noturnoAuto = calculateAutoNoturno(hInicio, hFim, dias);
                                       const param = {...p.parametrosPosto, diasTrabalhadosMes: dias, adicionalNoturnoHoras: noturnoAuto};
                                       updatePosto(p.id, 'parametrosPosto', param);
                                    }} 
                                 />
                              </div>
                           </div>

                           <div className="bg-emerald-50/50 text-[#1B4D3E] p-4 rounded-xl text-xs font-bold border border-emerald-100/50 flex items-center justify-between shadow-xs">
                              <span className="flex items-center gap-1.5 text-emerald-950 font-bold">⏰ Cálculo automático de adicionais:</span>
                              <span className="bg-[#1B4D3E] text-white px-3 py-1 rounded-lg font-black text-xs shadow-sm">
                                 {p.parametrosPosto?.adicionalNoturnoHoras || 0}h / mês
                              </span>
                           </div>
                        </div>
                     </div>

                     {/* Rodapé */}
                     <div className="bg-[#F8FAFC] px-6 py-4.5 flex justify-end border-t border-slate-100/60 rounded-b-2xl">
                        <button 
                           onClick={() => setActiveAdicionaisPostoId(null)}
                           className="bg-gradient-to-r from-[#1B4D3E] to-[#12362b] hover:from-[#153a2f] hover:to-[#0f2a22] text-white font-extrabold px-6 py-3 rounded-xl text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-[0_4px_14px_rgba(27,77,62,0.25)] hover:shadow-[0_6px_20px_rgba(27,77,62,0.35)] active:scale-[0.98] cursor-pointer"
                        >
                           <Save size={14} /> Fechar & Salvar
                        </button>
                     </div>
                  </div>
               </div>
            );
         })()}

         {/* ========================================================================= */}
         {/* MODAL 2: EPIS & UNIFORMES ADICIONAIS DO POSTO                              */}
         {/* ========================================================================= */}
         {(() => {
            if (!activeEpisPostoId) return null;
            const p = proposta.equipe.find((x: any) => x.id === activeEpisPostoId);
            if (!p) return null;
            return (
               <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4 transition-all duration-300">
                  <div className="bg-white/95 rounded-2xl border border-slate-100 shadow-[0_25px_60px_-15px_rgba(27,77,62,0.18)] max-w-4xl w-full flex flex-col max-h-[90vh] overflow-hidden animate-modal-in">
                     {/* Cabeçalho */}
                     <div className="bg-gradient-to-r from-[#1B4D3E] via-[#2A6D5A] to-[#12362b] text-white p-5 flex items-center justify-between border-b-2 border-emerald-500/20">
                        <div className="flex items-center gap-3">
                           <div className="bg-white/10 p-2 rounded-xl border border-white/10">
                              <span className="text-lg">🛡️</span>
                           </div>
                           <div>
                              <h3 className="font-extrabold text-xs uppercase tracking-widest text-emerald-100/90">EPIs & Uniformes Especiais</h3>
                              <div className="mt-1 flex items-center gap-2">
                                 <span className="bg-[#D4AF37]/15 text-[#e5c158] border border-[#D4AF37]/35 text-[9px] px-2 py-0.5 rounded-full font-black tracking-wider uppercase">
                                    Posto: {p.nomeCargo}
                                 </span>
                              </div>
                           </div>
                        </div>
                        <button 
                           onClick={() => setActiveEpisPostoId(null)}
                           className="text-white/80 hover:text-white transition-all p-2 rounded-xl hover:bg-white/10 active:scale-95"
                        >
                           <X size={18} />
                        </button>
                     </div>

                     {/* Conteúdo */}
                     <div className="p-6 overflow-y-auto space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                           <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                              Cadastre itens adicionais específicos para este posto
                           </p>
                           <button 
                              onClick={() => {
                                 const epis = p.parametrosPosto?.episAdicionais || [];
                                 const param = {...p.parametrosPosto, episAdicionais: [...epis, { id: Math.random().toString(), descricao: '', quantidade: 1, precoUnitario: 0, vidaUtil: 6 }]};
                                 updatePosto(p.id, 'parametrosPosto', param);
                              }}
                              className="bg-emerald-50 hover:bg-emerald-100/80 text-[#1B4D3E] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border border-emerald-100/50 shadow-xs hover:shadow-sm"
                           >
                              <Plus size={14} /> Inserir Item
                           </button>
                        </div>

                        {(p.parametrosPosto?.episAdicionais || []).length > 0 ? (
                           <div className="overflow-hidden border border-slate-100 rounded-2xl shadow-xs bg-white">
                              <table className="w-full text-xs">
                                 <thead className="bg-[#F8FAFC] text-slate-400 uppercase text-[9px] tracking-wider font-extrabold border-b border-slate-100">
                                    <tr>
                                       <th className="px-5 py-3 text-left">Descrição do Item</th>
                                       <th className="px-5 py-3 text-center w-24">Qtd</th>
                                       <th className="px-5 py-3 text-center w-36">Preço Unitário</th>
                                       <th className="px-5 py-3 text-center w-32">Vida Útil (meses)</th>
                                       <th className="px-5 py-3 text-right w-36">Custo / Mês</th>
                                       <th className="px-5 py-3 text-center w-16"></th>
                                    </tr>
                                 </thead>
                                 <tbody className="divide-y divide-slate-100">
                                    {p.parametrosPosto.episAdicionais.map((epi: any, epiIdx: number) => (
                                       <tr key={epi.id || epiIdx} className="hover:bg-[#F8FAFC]/40 transition-colors">
                                          <td className="px-5 py-3">
                                             <input 
                                                type="text" 
                                                className="w-full bg-slate-50/40 border border-slate-200/60 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#1B4D3E] focus:ring-2 focus:ring-emerald-500/5 outline-none transition-all" 
                                                placeholder="Ex: Roupa Térmica p/ Câmara Fria"
                                                value={epi.descricao}
                                                onChange={(e) => {
                                                   const newEpis = [...p.parametrosPosto.episAdicionais];
                                                   newEpis[epiIdx].descricao = e.target.value;
                                                   updatePosto(p.id, 'parametrosPosto', {...p.parametrosPosto, episAdicionais: newEpis});
                                                }}
                                             />
                                          </td>
                                          <td className="px-5 py-3">
                                             <input 
                                                type="number" 
                                                className="w-full bg-slate-50/40 border border-slate-200/60 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 text-center focus:bg-white focus:border-[#1B4D3E] outline-none transition-all" 
                                                value={epi.quantidade}
                                                onChange={(e) => {
                                                   const newEpis = [...p.parametrosPosto.episAdicionais];
                                                   newEpis[epiIdx].quantidade = (e.target.value === '' ? '' : Number(e.target.value));
                                                   updatePosto(p.id, 'parametrosPosto', {...p.parametrosPosto, episAdicionais: newEpis});
                                                }}
                                             />
                                          </td>
                                          <td className="px-5 py-3">
                                             <div className="relative">
                                                <span className="absolute left-2.5 top-2 text-slate-400 text-xs">R$</span>
                                                <input 
                                                   type="number" 
                                                   step="0.01"
                                                   className="w-full bg-slate-50/40 border border-slate-200/60 rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-bold text-slate-800 text-center focus:bg-white focus:border-[#1B4D3E] outline-none transition-all" 
                                                   value={epi.precoUnitario}
                                                   onChange={(e) => {
                                                      const newEpis = [...p.parametrosPosto.episAdicionais];
                                                      newEpis[epiIdx].precoUnitario = (e.target.value === '' ? '' : Number(e.target.value));
                                                      updatePosto(p.id, 'parametrosPosto', {...p.parametrosPosto, episAdicionais: newEpis});
                                                   }}
                                                />
                                             </div>
                                          </td>
                                          <td className="px-5 py-3">
                                             <input 
                                                type="number" 
                                                className="w-full bg-slate-50/40 border border-slate-200/60 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 text-center focus:bg-white focus:border-[#1B4D3E] outline-none transition-all" 
                                                value={epi.vidaUtil}
                                                onChange={(e) => {
                                                   const newEpis = [...p.parametrosPosto.episAdicionais];
                                                   newEpis[epiIdx].vidaUtil = (e.target.value === '' ? '' : Number(e.target.value));
                                                   updatePosto(p.id, 'parametrosPosto', {...p.parametrosPosto, episAdicionais: newEpis});
                                                }}
                                             />
                                          </td>
                                          <td className="px-5 py-3 text-right font-black text-[#1B4D3E] text-xs">
                                             R$ {((epi.precoUnitario * epi.quantidade) / (epi.vidaUtil || 1)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                          </td>
                                          <td className="px-5 py-3 text-center">
                                             <button 
                                                onClick={() => {
                                                   const newEpis = p.parametrosPosto.episAdicionais.filter((_: any, i: number) => i !== epiIdx);
                                                   updatePosto(p.id, 'parametrosPosto', {...p.parametrosPosto, episAdicionais: newEpis});
                                                }}
                                                className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                                                title="Excluir EPI"
                                             >
                                                <Trash2 size={15} />
                                             </button>
                                          </td>
                                       </tr>
                                    ))}
                                 </tbody>
                              </table>
                           </div>
                        ) : (
                           <div className="bg-[#F8FAFC] border border-dashed border-slate-200 rounded-2xl py-12 text-center">
                              <p className="text-sm text-slate-400 font-medium italic">Nenhum EPI ou uniforme especial adicionado a este posto.</p>
                              <p className="text-xs text-slate-300 mt-1.5">Clique em "Inserir Item" no canto superior direito para começar.</p>
                           </div>
                        )}
                     </div>

                     {/* Rodapé */}
                     <div className="bg-[#F8FAFC] px-6 py-4.5 flex justify-between items-center border-t border-slate-100/60 rounded-b-2xl">
                        <div>
                           <span className="text-[10px] font-bold text-slate-400 uppercase block tracking-wider">Custo Total Especial</span>
                           <span className="text-base font-black text-[#1B4D3E]">
                              R$ {((p.parametrosPosto?.episAdicionais || []).reduce((acc: number, item: any) => acc + ((item.precoUnitario * item.quantidade) / (item.vidaUtil || 1)), 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">/ mês</span>
                           </span>
                        </div>
                        <button 
                           onClick={() => setActiveEpisPostoId(null)}
                           className="bg-gradient-to-r from-[#1B4D3E] to-[#12362b] hover:from-[#153a2f] hover:to-[#0f2a22] text-white font-extrabold px-6 py-3 rounded-xl text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-[0_4px_14px_rgba(27,77,62,0.25)] hover:shadow-[0_6px_20px_rgba(27,77,62,0.35)] active:scale-[0.98] cursor-pointer"
                        >
                           <Save size={14} /> Fechar & Salvar
                        </button>
                     </div>
                  </div>
               </div>
            );
         })()}

      
         
         {/* MODAL NOVO TIPO SERVICO */}
         {showNewTipoModal && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
               <div className="bg-white rounded-md shadow-2xl w-full max-w-sm overflow-hidden flex flex-col border border-slate-300">
                  <div className="bg-[#1B4D3E] px-4 py-3 flex justify-between items-center">
                     <h2 className="text-white text-xs font-bold uppercase flex items-center gap-2"><Plus size={14}/> Novo Tipo de Serviço</h2>
                     <button onClick={() => setShowNewTipoModal(false)} className="text-white/60 hover:text-white transition-colors"><X size={16}/></button>
                  </div>
                  <div className="p-4 space-y-4">
                     <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 uppercase">Nome do Tipo</label>
                        <input type="text" className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm outline-none focus:border-[#1B4D3E] text-slate-800" value={newTipoName} onChange={e => setNewTipoName(e.target.value)} placeholder="Ex: Limpeza Comercial" autoFocus />
                     </div>
                     <button disabled={isSavingTipo} onClick={handleSaveTipoServico} className="w-full bg-[#1B4D3E] hover:bg-[#13382D] text-white font-bold py-2 rounded text-sm transition-colors shadow-sm disabled:opacity-50">
                        {isSavingTipo ? 'Salvando...' : 'Salvar Tipo'}
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL NOVO SEGMENTO */}
         {showNewSegmentoModal && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
               <div className="bg-white rounded-md shadow-2xl w-full max-w-sm overflow-hidden flex flex-col border border-slate-300">
                  <div className="bg-[#1B4D3E] px-4 py-3 flex justify-between items-center">
                     <h2 className="text-white text-xs font-bold uppercase flex items-center gap-2"><Plus size={14}/> Novo Segmento</h2>
                     <button onClick={() => setShowNewSegmentoModal(false)} className="text-white/60 hover:text-white transition-colors"><X size={16}/></button>
                  </div>
                  <div className="p-4 space-y-4">
                     <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 uppercase">Nome do Segmento</label>
                        <input type="text" className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm outline-none focus:border-[#1B4D3E] text-slate-800" value={newSegmentoName} onChange={e => setNewSegmentoName(e.target.value)} placeholder="Ex: Condomínios" autoFocus />
                     </div>
                     <button disabled={isSavingSegmento} onClick={handleSaveSegmento} className="w-full bg-[#1B4D3E] hover:bg-[#13382D] text-white font-bold py-2 rounded text-sm transition-colors shadow-sm disabled:opacity-50">
                        {isSavingSegmento ? 'Salvando...' : 'Salvar Segmento'}
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL NOVO CLIENTE */}
         {showNewClientModal && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
               <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full flex flex-col overflow-hidden animate-modal-in">
                  <div className="bg-[#1B4D3E] text-white p-4 flex justify-between items-center gap-3">
                     <div>
                        <h3 className="font-bold text-sm uppercase tracking-wider">Cadastrar Novo Cliente</h3>
                        <p className="text-[10px] text-emerald-200 font-medium mt-0.5">Digite o CNPJ ou suba o PDF do Cartão CNPJ / Ficha Cadastral para preenchimento automático</p>
                     </div>
                     <div className="flex items-center gap-2">
                        <input
                           ref={quickClientPdfRef}
                           type="file"
                           accept=".pdf,application/pdf"
                           onChange={handleQuickClientPdfUpload}
                           className="hidden"
                        />
                        <button
                           type="button"
                           onClick={() => quickClientPdfRef.current?.click()}
                           disabled={uploadingQuickClientPdf || searchingQuickCnpj}
                           className="bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-300/30 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
                        >
                           <Upload size={13} />
                           {uploadingQuickClientPdf ? 'Lendo PDF...' : 'Subir PDF / CNPJ'}
                        </button>
                        <button onClick={() => setShowNewClientModal(false)} className="text-white/80 hover:text-white p-1"><X size={18} /></button>
                     </div>
                  </div>
                  {quickClientFeedback && (
                     <div className="mx-6 mt-4 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2">
                        <Check size={14} className="text-emerald-600 shrink-0" />
                        <span>{quickClientFeedback}</span>
                     </div>
                  )}
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto max-h-[70vh]">
                     <div className="space-y-1">
                        <div className="flex justify-between items-center">
                           <label className="text-[10px] font-bold text-slate-500 uppercase">CNPJ (Busca Automática)</label>
                           {searchingQuickCnpj && <span className="text-[10px] font-bold text-[#1B4D3E] animate-pulse">Consultando Receita...</span>}
                        </div>
                        <div className="flex gap-1.5">
                           <input
                              type="text"
                              placeholder="00.000.000/0000-00"
                              className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800"
                              value={newClientForm.cnpj}
                              onChange={handleQuickClientCnpjChange}
                           />
                           <button
                              type="button"
                              onClick={() => handleQuickClientCnpjSearch()}
                              disabled={searchingQuickCnpj}
                              className="px-3 py-2 bg-[#1B4D3E] hover:bg-[#12362b] text-white rounded text-xs font-bold flex items-center gap-1 shrink-0 disabled:opacity-50"
                              title="Consultar dados na Receita Federal pelo CNPJ"
                           >
                              <Search size={13} />
                              Puxar
                           </button>
                        </div>
                     </div>
                     <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Nome Fantasia *</label>
                        <input type="text" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newClientForm.nomeFantasia} onChange={e => setNewClientForm({...newClientForm, nomeFantasia: e.target.value})} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Razão Social</label>
                        <input type="text" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newClientForm.razaoSocial} onChange={e => setNewClientForm({...newClientForm, razaoSocial: e.target.value})} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Endereço Completo</label>
                        <input type="text" placeholder="Rua, Nº, Bairro, Cidade - UF" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newClientForm.endereco} onChange={e => setNewClientForm({...newClientForm, endereco: e.target.value})} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">E-mail Comercial</label>
                        <input type="email" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newClientForm.email} onChange={e => setNewClientForm({...newClientForm, email: e.target.value})} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Celular / WhatsApp</label>
                        <input type="text" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newClientForm.whatsapp} onChange={e => setNewClientForm({...newClientForm, whatsapp: e.target.value})} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Contato (Responsável)</label>
                        <input type="text" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newClientForm.contato} onChange={e => setNewClientForm({...newClientForm, contato: e.target.value})} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Cargo do Contato</label>
                        <input type="text" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newClientForm.contatoCargo || ''} onChange={e => setNewClientForm({...newClientForm, contatoCargo: e.target.value})} />
                     </div>
                     <div className="space-y-1 md:col-span-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Segmento</label>
                        <select className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newClientForm.segmento} onChange={e => setNewClientForm({...newClientForm, segmento: e.target.value})}>
                           <option value="" className="text-slate-800 bg-white">Selecione...</option>
                           {segmentos.map((s) => <option key={s.id} value={s.nome} className="text-slate-800 bg-white">{s.nome}</option>)}
                        </select>
                     </div>
                  </div>
                  <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50">
                     <button onClick={() => setShowNewClientModal(false)} className="px-4 py-2 rounded text-sm font-bold text-slate-600 hover:bg-slate-200">Cancelar</button>
                     <button onClick={handleSaveNewClient} disabled={savingClient} className="px-4 py-2 rounded text-sm font-bold bg-[#1B4D3E] text-white hover:bg-[#12362b] disabled:opacity-50">
                        {savingClient ? 'Salvando...' : 'Salvar Cliente'}
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL DE PESQUISA POR LUPA DE EQUIPAMENTOS, INSUMOS E PRODUTOS (COM COTAÇÃO WEB INTEGRADA) */}
         {insumoPickerModal && (
            <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4">
               <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full flex flex-col overflow-hidden animate-modal-in border border-slate-200 max-h-[88vh]">
                  <div className="bg-[#1B4D3E] text-white px-6 py-4 flex flex-wrap justify-between items-center gap-3">
                     <div>
                        <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                           <Search size={16} className="text-emerald-300" />
                           Selecionar Item — {insumoPickerModal.titulo}
                        </h3>
                        <p className="text-[11px] text-emerald-100 mt-0.5">
                           Digite para filtrar instantaneamente, consulte o preço atualizado na Web e clique em <strong>Selecionar</strong>.
                        </p>
                     </div>
                     <div className="flex items-center gap-2">
                        <button
                           type="button"
                           onClick={() => {
                              setActiveProdutoTipo(insumoPickerModal.tipo);
                              setShowNewProductModal(true);
                           }}
                           className="bg-white/15 hover:bg-white/25 text-white border border-white/30 px-3 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                        >
                           <Plus size={13} /> Novo Produto
                        </button>
                        <button
                           type="button"
                           onClick={() => {
                              setInsumoPickerModal(null);
                              setInsumoPickerQuoteProdId(null);
                              setWebQuoteResult(null);
                           }}
                           className="text-white/80 hover:text-white p-1 cursor-pointer"
                        >
                           <X size={20} />
                        </button>
                     </div>
                  </div>

                  {/* Barra de Pesquisa e Filtro de Categoria */}
                  <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                     <div className="relative flex-1">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                           type="text"
                           autoFocus
                           placeholder="Digite o nome do produto, código ou marca para filtrar..."
                           className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-2 focus:ring-[#1B4D3E]/20"
                           value={insumoPickerQuery}
                           onChange={(e) => setInsumoPickerQuery(e.target.value)}
                        />
                     </div>
                     <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-1 shrink-0">
                        <button
                           type="button"
                           onClick={() => setInsumoPickerAllCategories(false)}
                           className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold uppercase transition-all cursor-pointer ${
                              !insumoPickerAllCategories
                                 ? 'bg-[#1B4D3E] text-white shadow-xs'
                                 : 'text-slate-600 hover:bg-slate-100'
                           }`}
                        >
                           Desta Categoria
                        </button>
                        <button
                           type="button"
                           onClick={() => setInsumoPickerAllCategories(true)}
                           className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold uppercase transition-all cursor-pointer ${
                              insumoPickerAllCategories
                                 ? 'bg-[#1B4D3E] text-white shadow-xs'
                                 : 'text-slate-600 hover:bg-slate-100'
                           }`}
                        >
                           Todos ({produtosDb.length})
                        </button>
                     </div>
                  </div>

                  {/* Lista Filtrada de Produtos */}
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                     {(() => {
                        const normalizedCats = insumoPickerModal.categorias.map((c) => normalizeText(c));
                        const q = normalizeText(insumoPickerQuery);
                        const list = produtosDb.filter((p) => {
                           if (!insumoPickerAllCategories) {
                              const matchesCat = normalizedCats.includes(normalizeText(p.categoria));
                              if (!matchesCat) return false;
                           }
                           if (!q) return true;
                           return (
                              normalizeText(p.descricao).includes(q) ||
                              String(p.codigo || '').toLowerCase().includes(q) ||
                              normalizeText(p.marca || '').includes(q) ||
                              normalizeText(p.categoria || '').includes(q)
                           );
                        });

                        if (list.length === 0) {
                           return (
                              <div className="p-12 text-center space-y-3">
                                 <p className="text-sm font-bold text-slate-500">
                                    Nenhum produto encontrado com "{insumoPickerQuery}".
                                 </p>
                                 {!insumoPickerAllCategories && (
                                    <button
                                       type="button"
                                       onClick={() => setInsumoPickerAllCategories(true)}
                                       className="text-xs font-extrabold text-[#1B4D3E] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-4 py-2 rounded-lg cursor-pointer"
                                    >
                                       Pesquisar em Todas as Categorias ({produtosDb.length} itens)
                                    </button>
                                 )}
                              </div>
                           );
                        }

                        return list.map((prod: any) => {
                           const isQuotingThis = insumoPickerQuoteProdId === prod.id;
                           return (
                              <div key={prod.id} className="p-4 hover:bg-slate-50/80 transition-colors">
                                 <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                       <div className="flex items-center gap-2 flex-wrap">
                                          <span className="font-mono text-[11px] font-black bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                                             #{prod.codigo}
                                          </span>
                                          <span className="text-sm font-extrabold text-slate-800">
                                             {prod.descricao}
                                          </span>
                                       </div>
                                       <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500 font-semibold">
                                          <span>Unidade: <strong>{prod.unidade || 'UN'}</strong></span>
                                          {prod.categoria && <span>• Categoria: <strong>{prod.categoria}</strong></span>}
                                          {prod.marca && <span>• Marca: <strong>{prod.marca}</strong></span>}
                                       </div>
                                    </div>

                                    <div className="flex items-center gap-2.5 shrink-0">
                                       <div className="text-right mr-1">
                                          <span className="text-[10px] font-bold text-slate-400 uppercase block">Preço Base</span>
                                          <span className="text-sm font-black text-[#1B4D3E]">
                                             {formatCurrency(Number(prod.precoUnitario) || 0)}
                                          </span>
                                       </div>

                                       <button
                                          type="button"
                                          onClick={() => {
                                             if (isQuotingThis) {
                                                setInsumoPickerQuoteProdId(null);
                                                setWebQuoteResult(null);
                                                setWebQuoteError(null);
                                             } else {
                                                setInsumoPickerQuoteProdId(prod.id);
                                                fetchWebQuoteForProduct(prod.descricao, prod.unidade);
                                             }
                                          }}
                                          className={`px-3 py-2 rounded-xl text-xs font-extrabold uppercase flex items-center gap-1.5 border transition-all cursor-pointer ${
                                             isQuotingThis
                                                ? 'bg-emerald-100 text-[#1B4D3E] border-emerald-300'
                                                : 'bg-emerald-50 hover:bg-emerald-100 text-[#1B4D3E] border-emerald-200'
                                          }`}
                                          title="Pesquisar Preço Atualizado na Web para este Produto"
                                       >
                                          <Globe size={13} />
                                          <span>{isQuotingThis ? 'Fechar Cotação' : 'Cotar Web'}</span>
                                       </button>

                                       <button
                                          type="button"
                                          onClick={() =>
                                             selectProductForInsumoRow(
                                                insumoPickerModal.tipo,
                                                insumoPickerModal.targetRowId,
                                                prod
                                             )
                                          }
                                          className="px-4 py-2 bg-[#1B4D3E] hover:bg-[#13382D] text-white rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                       >
                                          <Check size={14} /> Selecionar
                                       </button>
                                    </div>
                                 </div>

                                 {/* Painel Expansível de Pesquisa de Preço Web para este Produto */}
                                 {isQuotingThis && (
                                    <div className="mt-3 p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl space-y-3">
                                       {webQuoteLoading ? (
                                          <div className="py-4 text-center flex items-center justify-center gap-2 text-xs font-bold text-[#1B4D3E]">
                                             <RefreshCw size={16} className="animate-spin" />
                                             <span>Buscando preços em tempo real na Web para "{prod.descricao}"...</span>
                                          </div>
                                       ) : webQuoteError ? (
                                          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-bold text-rose-700">
                                             {webQuoteError}
                                          </div>
                                       ) : webQuoteResult ? (
                                          <div className="space-y-3">
                                             <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <div className="bg-white border border-slate-200 rounded-xl p-3 text-center">
                                                   <span className="text-[10px] font-black text-slate-400 uppercase block">Preço no Catálogo</span>
                                                   <span className="text-base font-black text-slate-800 block mt-0.5">
                                                      {formatCurrency(Number(prod.precoUnitario) || 0)}
                                                   </span>
                                                </div>
                                                <div className="bg-white border border-emerald-300 rounded-xl p-3 text-center flex flex-col justify-between">
                                                   <div>
                                                      <span className="text-[10px] font-black text-emerald-700 uppercase block">Preço Mínimo (Web)</span>
                                                      <span className="text-base font-black text-emerald-900 block mt-0.5">
                                                         {formatCurrency(webQuoteResult.precoMinimo)}
                                                      </span>
                                                   </div>
                                                   <button
                                                      type="button"
                                                      onClick={() =>
                                                         selectProductForInsumoRow(
                                                            insumoPickerModal.tipo,
                                                            insumoPickerModal.targetRowId,
                                                            prod,
                                                            webQuoteResult.precoMinimo,
                                                            true
                                                         )
                                                      }
                                                      className="mt-2 w-full bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase py-1.5 rounded-lg transition-colors cursor-pointer"
                                                   >
                                                      Usar Mínimo e Selecionar
                                                   </button>
                                                </div>
                                                <div className="bg-white border border-blue-300 rounded-xl p-3 text-center flex flex-col justify-between">
                                                   <div>
                                                      <span className="text-[10px] font-black text-blue-700 uppercase block">Preço Médio (Web)</span>
                                                      <span className="text-base font-black text-blue-900 block mt-0.5">
                                                         {formatCurrency(webQuoteResult.precoMedio)}
                                                      </span>
                                                   </div>
                                                   <button
                                                      type="button"
                                                      onClick={() =>
                                                         selectProductForInsumoRow(
                                                            insumoPickerModal.tipo,
                                                            insumoPickerModal.targetRowId,
                                                            prod,
                                                            webQuoteResult.precoMedio,
                                                            true
                                                         )
                                                      }
                                                      className="mt-2 w-full bg-[#1B4D3E] hover:bg-[#13382D] text-white text-[10px] font-black uppercase py-1.5 rounded-lg transition-colors cursor-pointer"
                                                   >
                                                      Usar Médio e Selecionar
                                                   </button>
                                                </div>
                                             </div>

                                             {(webQuoteResult.ofertas || []).length > 0 && (
                                                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto divide-y divide-slate-100">
                                                   {(webQuoteResult.ofertas || []).map((of: any, idx: number) => (
                                                      <div key={idx} className="px-3 py-2 flex items-center justify-between gap-2 text-xs hover:bg-slate-50">
                                                         <div className="min-w-0 flex-1">
                                                            <span className="font-bold text-slate-800 truncate block">{of.titulo}</span>
                                                            <span className="text-[10px] text-slate-500 font-semibold uppercase">{of.loja}</span>
                                                         </div>
                                                         <div className="flex items-center gap-2 shrink-0">
                                                            <span className="font-black text-slate-900">{formatCurrency(of.preco)}</span>
                                                            <button
                                                               type="button"
                                                               onClick={() =>
                                                                  selectProductForInsumoRow(
                                                                     insumoPickerModal.tipo,
                                                                     insumoPickerModal.targetRowId,
                                                                     prod,
                                                                     of.preco,
                                                                     true
                                                                  )
                                                               }
                                                               className="px-2.5 py-1 bg-slate-100 hover:bg-[#1B4D3E] hover:text-white text-slate-700 rounded text-[10px] font-bold uppercase transition-colors cursor-pointer"
                                                            >
                                                               Usar Este
                                                            </button>
                                                         </div>
                                                      </div>
                                                   ))}
                                                </div>
                                             )}
                                          </div>
                                       ) : null}
                                    </div>
                                 )}
                              </div>
                           );
                        });
                     })()}
                  </div>
               </div>
            </div>
         )}

         {/* MODAL DE SELEÇÃO DE FUNÇÃO / CARGO (CCT) OU SERVIÇO / EQUIPE (SPOT) COM LUPA DE CUSTOS */}
         {cargoPickerModal && (
            <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4">
               <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full flex flex-col overflow-hidden animate-modal-in border border-slate-200 max-h-[88vh]">
                  <div className="bg-[#1B4D3E] text-white px-6 py-4 flex justify-between items-center">
                     <div>
                        <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                           <UserCheck size={16} className="text-emerald-300" />
                           {cargoPickerModal.mode === 'SPOT'
                              ? 'Selecionar Serviço / Equipe Técnica (Spot)'
                              : 'Selecionar Função / Cargo Vinculado à CCT'}
                        </h3>
                        <p className="text-[11px] text-emerald-100 mt-0.5">
                           Digite para filtrar instantaneamente e clique na <strong>🔍 Lupa (Ver Custos)</strong> para inspecionar Salário, Benefícios, Sindicato e EPIs do cargo.
                        </p>
                     </div>
                     <button
                        type="button"
                        onClick={() => setCargoPickerModal(null)}
                        className="text-white/80 hover:text-white p-1 cursor-pointer"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  {/* Barra de Pesquisa Digitável */}
                  <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                     <div className="relative flex-1">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                           type="text"
                           autoFocus
                           placeholder={
                              cargoPickerModal.mode === 'SPOT'
                                 ? 'Digite o nome do serviço ou equipe técnica para filtrar...'
                                 : 'Digite o nome da função/cargo, sindicato, UF ou piso salarial...'
                           }
                           className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:border-[#1B4D3E] focus:ring-2 focus:ring-[#1B4D3E]/20"
                           value={cargoPickerQuery}
                           onChange={(e) => setCargoPickerQuery(e.target.value)}
                        />
                     </div>

                     {cargoPickerModal.mode === 'CLT' && proposta.cliente.sindicatoId && (
                        <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-1 shrink-0">
                           <button
                              type="button"
                              onClick={() => setCargoPickerShowAllCcts(false)}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold uppercase transition-all cursor-pointer ${
                                 !cargoPickerShowAllCcts
                                    ? 'bg-[#1B4D3E] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                              }`}
                           >
                              Sindicato da Proposta
                           </button>
                           <button
                              type="button"
                              onClick={() => setCargoPickerShowAllCcts(true)}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold uppercase transition-all cursor-pointer ${
                                 cargoPickerShowAllCcts
                                    ? 'bg-[#1B4D3E] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                              }`}
                           >
                              Todas as CCTs
                           </button>
                        </div>
                     )}
                  </div>

                  {/* Lista de Cargos / Funções ou Equipes Spot */}
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                     {cargoPickerModal.mode === 'SPOT' ? (
                        (() => {
                           const q = normalizeText(cargoPickerQuery);
                           const list = equipesTecnicasDb.filter((eq: any) => {
                              if (!q) return true;
                              return normalizeText(eq.nome || '').includes(q);
                           });

                           if (list.length === 0) {
                              return (
                                 <div className="p-12 text-center text-sm font-bold text-slate-400">
                                    Nenhum serviço ou equipe técnica encontrado para "{cargoPickerQuery}".
                                 </div>
                              );
                           }

                           return list.map((eq: any) => (
                              <div key={eq.id} className="p-4 hover:bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                                 <div className="min-w-0 flex-1">
                                    <span className="text-sm font-extrabold text-slate-800 block">{eq.nome}</span>
                                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-600">
                                       <span className="bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded font-bold">
                                          Diária Sugerida: {formatCurrency(Number(eq.valorDiariaSugerido) || 0)}
                                       </span>
                                       <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded font-bold">
                                          Hora Sugerida: {formatCurrency(Number(eq.valorHoraSugerido) || 0)}
                                       </span>
                                       {Number(eq.custoMensalTotal) > 0 && (
                                          <span className="text-[11px] text-slate-500 font-semibold">
                                             Custo Mensal Base: {formatCurrency(Number(eq.custoMensalTotal))}
                                          </span>
                                       )}
                                    </div>
                                 </div>

                                 <div className="flex items-center gap-2 shrink-0">
                                    <button
                                       type="button"
                                       onClick={() =>
                                          setCargoCostDetailsModal({
                                             mode: 'SPOT',
                                             equipeTecnica: eq
                                          })
                                       }
                                       className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#1B4D3E] border border-emerald-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
                                       title="Ver Composição de Custos desta Equipe Técnica"
                                    >
                                       <Search size={13} /> Ver Custos
                                    </button>
                                    <button
                                       type="button"
                                       onClick={() => {
                                          const newE = proposta.equipe.map((x: any) => {
                                             if (x.id === cargoPickerModal.postoId) {
                                                const unit = x.unidadeMedida || 'DIA';
                                                const preco = unit === 'HORA' ? eq.valorHoraSugerido : unit === 'MES' ? (eq.custoMensalTotal || eq.custoMensalMaoObra || 0) : eq.valorDiariaSugerido;
                                                return {
                                                   ...x,
                                                   tipoItem: 'SPOT',
                                                   nomeCargo: eq.nome,
                                                   equipeTecnicaId: eq.id,
                                                   precoUnitarioDemanda: preco,
                                                   quantidade: 1,
                                                   quantidadeDemanda: x.quantidadeDemanda ?? 1,
                                                   unidadeMedida: unit,
                                                   ativosConfig: {
                                                      custoMensalMaoObra: eq.custoMensalMaoObra,
                                                      custoMensalVeiculo: eq.custoMensalVeiculo,
                                                      custoMensalCombustivel: eq.custoMensalCombustivel,
                                                      custoMensalTotal: eq.custoMensalTotal
                                                   }
                                                };
                                             }
                                             return x;
                                          });
                                          setProposta({ ...proposta, equipe: newE });
                                          setCargoPickerModal(null);
                                       }}
                                       className="px-4 py-2 bg-[#1B4D3E] hover:bg-[#13382D] text-white rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                    >
                                       <Check size={14} /> Selecionar
                                    </button>
                                 </div>
                              </div>
                           ));
                        })()
                     ) : (
                        (() => {
                           const q = normalizeText(cargoPickerQuery);
                           const targetPosto = proposta.equipe.find((x: any) => x.id === cargoPickerModal.postoId);
                           const availableCcts = ccts.filter(
                              (c: any) =>
                                 cargoPickerShowAllCcts ||
                                 !proposta.cliente.sindicatoId ||
                                 c.id === proposta.cliente.sindicatoId
                           );

                           const entries: { cct: any; cargo: any }[] = [];
                           availableCcts.forEach((c: any) => {
                              (c.cargos || []).forEach((cg: any) => {
                                 if (!q) {
                                    entries.push({ cct: c, cargo: cg });
                                 } else {
                                    const match =
                                       normalizeText(cg.nome || '').includes(q) ||
                                       normalizeText(c.nome || '').includes(q) ||
                                       normalizeText(c.uf || '').includes(q) ||
                                       String(cg.pisoSalarial || '').includes(q);
                                    if (match) entries.push({ cct: c, cargo: cg });
                                 }
                              });
                           });

                           if (entries.length === 0) {
                              return (
                                 <div className="p-12 text-center space-y-3">
                                    <p className="text-sm font-bold text-slate-500">
                                       Nenhuma função encontrada{cargoPickerQuery ? ` para "${cargoPickerQuery}"` : ''}.
                                    </p>
                                    {!cargoPickerShowAllCcts && proposta.cliente.sindicatoId && (
                                       <button
                                          type="button"
                                          onClick={() => setCargoPickerShowAllCcts(true)}
                                          className="text-xs font-extrabold text-[#1B4D3E] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-4 py-2 rounded-lg cursor-pointer"
                                       >
                                          Mostrar Funções de Todos os Sindicatos / CCTs
                                       </button>
                                    )}
                                 </div>
                              );
                           }

                           return entries.map(({ cct, cargo }) => {
                              const epiMensal = Array.isArray(cargo.episConfig)
                                 ? cargo.episConfig.reduce(
                                      (acc: number, it: any) =>
                                         acc + (Number(it.precoUnitario || 0) * Number(it.quantidade || 0)) / (Number(it.vidaUtil) || 1),
                                      0
                                   )
                                 : Number(cargo.uniformeEpi || cct.uniformeEpi || 0);

                              return (
                                 <div key={`${cct.id}_${cargo.id}`} className="p-4 hover:bg-slate-50 transition-colors flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                       <div className="flex items-center gap-2 flex-wrap">
                                          <span className="text-sm font-extrabold text-slate-900">{cargo.nome}</span>
                                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                             {cct.nome} ({cct.uf})
                                          </span>
                                       </div>
                                       <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
                                          <span className="bg-emerald-50 text-[#1B4D3E] border border-emerald-200 px-2 py-0.5 rounded font-extrabold">
                                             Salário Base: {formatCurrency(Number(cargo.pisoSalarial) || 0)}
                                          </span>
                                          <span className="bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded font-bold">
                                             VA ({cct.vaTipo === 'DIARIO' ? 'Diário' : 'Mensal'}): {formatCurrency(Number(cct.vaValor) || 0)}
                                          </span>
                                          {Number(cct.custosSindicato) > 0 && (
                                             <span className="bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 rounded font-bold">
                                                Sindicato: {formatCurrency(Number(cct.custosSindicato))}
                                             </span>
                                          )}
                                          <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded font-bold">
                                             Uniforme/EPIs: {formatCurrency(epiMensal)}/mês
                                          </span>
                                          {Number(cargo.insalubridadePercent) > 0 && (
                                             <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded font-bold">
                                                Insalubridade: {cargo.insalubridadePercent}%
                                             </span>
                                          )}
                                          {cargo.periculosidade && (
                                             <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded font-bold">
                                                Periculosidade: 30%
                                             </span>
                                          )}
                                       </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                       <button
                                          type="button"
                                          onClick={() =>
                                             setCargoCostDetailsModal({
                                                mode: 'CLT',
                                                cargo,
                                                cct,
                                                posto: targetPosto
                                             })
                                          }
                                          className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#1B4D3E] border border-emerald-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
                                          title="Ver Composição Detalhada de Custos deste Cargo (Salário, Benefícios, Sindicato e EPIs)"
                                       >
                                          <Search size={13} /> Ver Custos
                                       </button>

                                       <button
                                          type="button"
                                          onClick={() => {
                                             const newE = proposta.equipe.map((x: any) =>
                                                x.id === cargoPickerModal.postoId
                                                   ? { ...x, nomeCargo: cargo.nome, cargo: cargo, cctBase: cct }
                                                   : x
                                             );
                                             setProposta({
                                                ...proposta,
                                                cliente: {
                                                   ...proposta.cliente,
                                                   sindicatoId: proposta.cliente.sindicatoId || cct.id
                                                },
                                                equipe: newE
                                             });
                                             setCargoPickerModal(null);
                                          }}
                                          className="px-4 py-2 bg-[#1B4D3E] hover:bg-[#13382D] text-white rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                       >
                                          <Check size={14} /> Selecionar
                                       </button>
                                    </div>
                                 </div>
                              );
                           });
                        })()
                     )}
                  </div>
               </div>
            </div>
         )}

         {/* MODAL DE COMPOSIÇÃO DETALHADA DE CUSTOS DO CARGO (CCT: SALÁRIO, BENEFÍCIOS, SINDICATO, EPIs) */}
         {cargoCostDetailsModal && (
            <div className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
               <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full flex flex-col overflow-hidden animate-modal-in border border-slate-200 max-h-[90vh]">
                  <div className="bg-[#1B4D3E] text-white px-6 py-4 flex justify-between items-center">
                     <div>
                        <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                           <Calculator size={16} className="text-emerald-300" />
                           {cargoCostDetailsModal.mode === 'SPOT'
                              ? `Composição de Custos — ${cargoCostDetailsModal.equipeTecnica?.nome || 'Serviço / Equipe'}`
                              : `Composição de Custos do Cargo (CCT) — ${cargoCostDetailsModal.cargo?.nome || 'Função'}`}
                        </h3>
                        <p className="text-[11px] text-emerald-100 mt-0.5">
                           {cargoCostDetailsModal.mode === 'SPOT'
                              ? 'Detalhamento da estrutura de custos mensais, diária e hora técnica sugerida.'
                              : `Sindicato / CCT: ${cargoCostDetailsModal.cct?.nome || 'Padrão'} (${cargoCostDetailsModal.cct?.uf || '-'})`}
                        </p>
                     </div>
                     <button
                        type="button"
                        onClick={() => setCargoCostDetailsModal(null)}
                        className="text-white/80 hover:text-white p-1 cursor-pointer"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  <div id="cargo-cost-modal-printable" className="p-6 overflow-y-auto space-y-5 text-xs text-slate-800">
                     {cargoCostDetailsModal.mode === 'SPOT' ? (
                        (() => {
                           const eq = cargoCostDetailsModal.equipeTecnica || {};
                           const mObra = Number(eq.custoMensalMaoObra || 0);
                           const veic = Number(eq.custoMensalVeiculo || 0);
                           const comb = Number(eq.custoMensalCombustivel || 0);
                           const totalMensal = Number(eq.custoMensalTotal || mObra + veic + comb);
                           return (
                              <div className="space-y-4">
                                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                                       <span className="text-[10px] font-black text-slate-400 uppercase block">Mão de Obra Mensal</span>
                                       <span className="text-base font-black text-slate-800 mt-1 block">{formatCurrency(mObra)}</span>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                                       <span className="text-[10px] font-black text-slate-400 uppercase block">Veículo / Frota Mensal</span>
                                       <span className="text-base font-black text-slate-800 mt-1 block">{formatCurrency(veic)}</span>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                                       <span className="text-[10px] font-black text-slate-400 uppercase block">Combustível / Outros</span>
                                       <span className="text-base font-black text-slate-800 mt-1 block">{formatCurrency(comb)}</span>
                                    </div>
                                 </div>
                                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5">
                                       <span className="text-[10px] font-black text-emerald-700 uppercase block">Custo Mensal Total</span>
                                       <span className="text-base font-black text-[#1B4D3E] mt-1 block">{formatCurrency(totalMensal)}</span>
                                    </div>
                                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5">
                                       <span className="text-[10px] font-black text-blue-700 uppercase block">Valor Diária Sugerido (÷22)</span>
                                       <span className="text-base font-black text-blue-900 mt-1 block">{formatCurrency(Number(eq.valorDiariaSugerido) || totalMensal / 22)}</span>
                                    </div>
                                    <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3.5">
                                       <span className="text-[10px] font-black text-indigo-700 uppercase block">Valor Hora Sugerido (÷176)</span>
                                       <span className="text-base font-black text-indigo-900 mt-1 block">{formatCurrency(Number(eq.valorHoraSugerido) || totalMensal / 176)}</span>
                                    </div>
                                 </div>
                              </div>
                           );
                        })()
                     ) : (
                        (() => {
                           const cargo = cargoCostDetailsModal.cargo || {};
                           const cct = cargoCostDetailsModal.cct || {};
                           const posto = cargoCostDetailsModal.posto || {
                              quantidade: 1,
                              escala: '5x2',
                              parametrosPosto: { diasTrabalhadosMes: 22 }
                           };

                           const simColab = {
                              ...posto,
                              cargo,
                              cctBase: cct,
                              parametrosPosto: posto?.parametrosPosto || { diasTrabalhadosMes: 22 }
                           };

                           const calc = calculateLaborCost(simColab, {
                              ...proposta.premissas,
                              encargos: proposta.encargos,
                              cctGlobal: cct,
                              maquinas: proposta.insumos?.maquinas || 0,
                              totalEquipeQuantidade:
                                 proposta.equipe.reduce((acc: number, e: any) => acc + (Number(e.quantidade) || 1), 0) || 1
                           });

                           const dA = calc.detalheBlocoA || {};
                           const dC = calc.detalheBlocoC || {};
                           const episCct: any[] = Array.isArray(cargo.episConfig) ? cargo.episConfig : [];
                           const episPosto: any[] = Array.isArray(posto?.parametrosPosto?.episAdicionais)
                              ? posto.parametrosPosto.episAdicionais
                              : [];
                           const diasTrab = Number(posto?.parametrosPosto?.diasTrabalhadosMes) || 22;
                           const qtdPosto = Number(posto?.quantidade) || 1;

                           return (
                              <div className="space-y-5">
                                 {/* Cards Resumo Topo */}
                                 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                                       <span className="text-[10px] font-black text-slate-400 uppercase block">1. Mão de Obra + Encargos</span>
                                       <span className="text-sm font-black text-slate-800 mt-1 block">{formatCurrency(calc.blocoA || 0)}</span>
                                    </div>
                                    <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-3">
                                       <span className="text-[10px] font-black text-blue-700 uppercase block">2. Benefícios (CCT)</span>
                                       <span className="text-sm font-black text-blue-900 mt-1 block">{formatCurrency(calc.beneficios || 0)}</span>
                                    </div>
                                    <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3">
                                       <span className="text-[10px] font-black text-amber-800 uppercase block">3. Uniformes e EPIs</span>
                                       <span className="text-sm font-black text-amber-900 mt-1 block">{formatCurrency(calc.ativos || 0)}</span>
                                    </div>
                                    <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3">
                                       <span className="text-[10px] font-black text-[#1B4D3E] uppercase block">Custo Unit. / Colaborador</span>
                                       <span className="text-base font-black text-[#1B4D3E] mt-0.5 block">{formatCurrency(calc.custoTotal || 0)}</span>
                                    </div>
                                 </div>

                                 {/* BLOCO 1: SALÁRIO E ENCARGOS */}
                                 <div className="border border-slate-200 rounded-xl overflow-hidden">
                                    <div className="bg-slate-100 px-4 py-2.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 flex justify-between items-center">
                                       <span>1. Salário Base, Adicionais e Encargos Sociais (Bloco A)</span>
                                       <span className="text-[#1B4D3E]">{formatCurrency(calc.blocoA || 0)}</span>
                                    </div>
                                    <div className="divide-y divide-slate-100 p-3 space-y-1.5">
                                       <div className="flex justify-between py-1">
                                          <span className="font-semibold text-slate-600">Piso Salarial Base (CCT)</span>
                                          <span className="font-bold text-slate-900">{formatCurrency(dA.salarioBase || cargo.pisoSalarial || 0)}</span>
                                       </div>
                                       {Number(dA.insalubridade) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">
                                                Adicional de Insalubridade ({cargo.insalubridadePercent || posto?.parametrosPosto?.insalubridadePercent || 0}%)
                                             </span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dA.insalubridade)}</span>
                                          </div>
                                       )}
                                       {Number(dA.periculosidade) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">Adicional de Periculosidade (30%)</span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dA.periculosidade)}</span>
                                          </div>
                                       )}
                                       {Number(dA.outros) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">
                                                {Number(dA.insalubridade) === 0 &&
                                                Number(cargo.gratificacoes) > 0 &&
                                                ([0.1, 0.2, 0.4].some((f) => Math.abs(Number(cargo.gratificacoes) - (Number(cct.salarioMinimo) || 1621) * f) < 1.5) ||
                                                 [0.1, 0.2, 0.4].some((f) => Math.abs(Number(cargo.gratificacoes) - (Number(cargo.pisoSalarial) || 0) * f) < 1.5))
                                                   ? 'Insalubridade / Adicionais CCT'
                                                   : 'Gratificações / Assiduidade / Adicionais CCT'}
                                             </span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dA.outros)}</span>
                                          </div>
                                       )}
                                       {Number(dA.noturno) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">Adicional Noturno</span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dA.noturno)}</span>
                                          </div>
                                       )}
                                       {Number(dA.intrajornada) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">Intrajornada</span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dA.intrajornada)}</span>
                                          </div>
                                       )}
                                       {Number(dA.dsr) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">DSR sobre Adicionais</span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dA.dsr)}</span>
                                          </div>
                                       )}
                                       <div className="flex justify-between py-1.5 bg-slate-50 px-2 rounded font-bold">
                                          <span>Total da Remuneração Bruta</span>
                                          <span>{formatCurrency(calc.remuneracao || 0)}</span>
                                       </div>
                                       <div className="flex justify-between py-1">
                                          <span className="font-semibold text-slate-600">
                                             Encargos Sociais e Trabalhistas ({totalGeralEncargos.toFixed(2)}%)
                                          </span>
                                          <span className="font-bold text-slate-900">{formatCurrency(calc.encargos || 0)}</span>
                                       </div>
                                       {Number(dA.outrosIndenizatorios) > 0 && (
                                          <div className="flex justify-between py-1 text-emerald-800 bg-emerald-50/60 px-2 rounded">
                                             <span className="font-semibold">
                                                {dA.adicionalExtraNome || 'Cesta / Assiduidade'} (Isento de Encargos · s/ Desconto)
                                             </span>
                                             <span className="font-bold">{formatCurrency(dA.outrosIndenizatorios)}</span>
                                          </div>
                                       )}
                                    </div>
                                 </div>

                                 {/* BLOCO 2: BENEFÍCIOS DA CCT */}
                                 <div className="border border-slate-200 rounded-xl overflow-hidden">
                                    <div className="bg-slate-100 px-4 py-2.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 flex justify-between items-center">
                                       <span>2. Benefícios e Custos Sindicais Previstos na CCT ({diasTrab} dias/mês)</span>
                                       <span className="text-blue-800">{formatCurrency(calc.beneficios || 0)}</span>
                                    </div>
                                    <div className="divide-y divide-slate-100 p-3 space-y-1.5">
                                       <div className="flex justify-between py-1">
                                          <span className="font-semibold text-slate-600">
                                             Vale Alimentação ({cct.vaTipo === 'DIARIO' ? `${formatCurrency(Number(cct.vaValor) || 0)}/dia × ${diasTrab}d` : 'Mensal'})
                                          </span>
                                          <span className="font-bold text-slate-900">{formatCurrency(dC.va || 0)}</span>
                                       </div>
                                       <div className="flex justify-between py-1">
                                          <span className="font-semibold text-slate-600">
                                             Vale Transporte ({formatCurrency(Number(cct.vtValor) || 0)}/dia × {diasTrab}d)
                                          </span>
                                          <span className="font-bold text-slate-900">{formatCurrency(dC.vt || 0)}</span>
                                       </div>
                                       <div className="flex justify-between py-1">
                                          <span className="font-semibold text-slate-600">
                                             Custos com Sindicatos (Assist. Médica, Social e Formação - CCT)
                                          </span>
                                          <span className="font-bold text-slate-900">{formatCurrency(dC.custosSindicato || 0)}</span>
                                       </div>
                                       {Number(dC.vaFerias) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">Provisão de Vale Alimentação sobre Férias (1/12)</span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dC.vaFerias)}</span>
                                          </div>
                                       )}
                                       {Number(dC.cestaBasica) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">Cesta Básica / Assiduidade (CCT · s/ Desconto)</span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dC.cestaBasica)}</span>
                                          </div>
                                       )}
                                       {Number(dC.adicionalAssiduidade) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">Adicional Assiduidade do Posto (s/ Desconto)</span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dC.adicionalAssiduidade)}</span>
                                          </div>
                                       )}
                                       {Number(dC.exames) > 0 && (
                                          <div className="flex justify-between py-1">
                                             <span className="font-semibold text-slate-600">Exames Médicos Ocupacionais (PCMSO)</span>
                                             <span className="font-bold text-slate-900">{formatCurrency(dC.exames)}</span>
                                          </div>
                                       )}
                                       {Math.abs(Number(dC.descontoVA)) > 0 && (
                                          <div className="flex justify-between py-1 text-rose-600">
                                             <span className="font-semibold">(-) Desconto Legal de Vale Alimentação ({cct.vaDescPercent || 0}%)</span>
                                             <span className="font-bold">-{formatCurrency(Math.abs(Number(dC.descontoVA)))}</span>
                                          </div>
                                       )}
                                       {Math.abs(Number(dC.descontoVT)) > 0 && (
                                          <div className="flex justify-between py-1 text-rose-600">
                                             <span className="font-semibold">(-) Desconto Legal de Vale Transporte ({cct.vtDescPercent ?? 6}%)</span>
                                             <span className="font-bold">-{formatCurrency(Math.abs(Number(dC.descontoVT)))}</span>
                                          </div>
                                       )}
                                    </div>
                                 </div>

                                 {/* BLOCO 3: UNIFORMES E EPIs DA CCT */}
                                 <div className="border border-slate-200 rounded-xl overflow-hidden">
                                    <div className="bg-slate-100 px-4 py-2.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 flex justify-between items-center">
                                       <span>3. Composição de Uniformes e EPIs deste Cargo (CCT)</span>
                                       <span className="text-amber-800">{formatCurrency(calc.ativos || 0)}/mês</span>
                                    </div>
                                    <div className="p-3">
                                       {episCct.length > 0 ? (
                                          <table className="w-full text-left border-collapse text-[11px]">
                                             <thead>
                                                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                                                   <th className="py-1.5">Item (EPI / Uniforme)</th>
                                                   <th className="py-1.5 text-center">Qtd.</th>
                                                   <th className="py-1.5 text-right">Preço Unit.</th>
                                                   <th className="py-1.5 text-center">Vida Útil</th>
                                                   <th className="py-1.5 text-right">Custo Mensal</th>
                                                </tr>
                                             </thead>
                                             <tbody className="divide-y divide-slate-100">
                                                {episCct.map((ep: any, idx: number) => {
                                                   const cMensal =
                                                      (Number(ep.precoUnitario || 0) * Number(ep.quantidade || 0)) /
                                                      (Number(ep.vidaUtil) || 1);
                                                   return (
                                                      <tr key={idx}>
                                                         <td className="py-1.5 font-semibold text-slate-800">{ep.descricao || ep.nome || 'Item EPI'}</td>
                                                         <td className="py-1.5 text-center font-bold">{ep.quantidade || 1}</td>
                                                         <td className="py-1.5 text-right">{formatCurrency(Number(ep.precoUnitario) || 0)}</td>
                                                         <td className="py-1.5 text-center">{ep.vidaUtil || 1}m</td>
                                                         <td className="py-1.5 text-right font-bold text-[#1B4D3E]">{formatCurrency(cMensal)}</td>
                                                      </tr>
                                                   );
                                                })}
                                                {episPosto.map((ep: any, idx: number) => {
                                                   const cMensal =
                                                      (Number(ep.precoUnitario || 0) * Number(ep.quantidade || 0)) /
                                                      (Number(ep.vidaUtil) || 1);
                                                   return (
                                                      <tr key={`extra_${idx}`} className="bg-amber-50/40">
                                                         <td className="py-1.5 font-semibold text-amber-900">
                                                            [EPI Especial do Posto] {ep.descricao}
                                                         </td>
                                                         <td className="py-1.5 text-center font-bold">{ep.quantidade || 1}</td>
                                                         <td className="py-1.5 text-right">{formatCurrency(Number(ep.precoUnitario) || 0)}</td>
                                                         <td className="py-1.5 text-center">{ep.vidaUtil || 1}m</td>
                                                         <td className="py-1.5 text-right font-bold text-amber-800">{formatCurrency(cMensal)}</td>
                                                      </tr>
                                                   );
                                                })}
                                             </tbody>
                                          </table>
                                       ) : (
                                          <p className="text-slate-500 italic py-2">
                                             Valor fixo mensal de Uniformes/EPIs na CCT: <strong>{formatCurrency(calc.ativos || 0)}</strong>
                                          </p>
                                       )}
                                    </div>
                                 </div>

                                 {/* Rodapé de Totalização do Posto */}
                                 <div className="bg-[#1B4D3E] text-white rounded-xl p-4 flex flex-wrap justify-between items-center gap-3">
                                    <div>
                                       <span className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold block">
                                          Custo Direto Mensal por Colaborador
                                       </span>
                                       <span className="text-lg font-black">{formatCurrency(calc.custoTotal || 0)}</span>
                                    </div>
                                    <div className="text-right">
                                       <span className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold block">
                                          Total do Posto ({qtdPosto} colaborador{qtdPosto > 1 ? 'es' : ''})
                                       </span>
                                       <span className="text-lg font-black text-emerald-300">
                                          {formatCurrency((calc.custoTotal || 0) * qtdPosto)}
                                       </span>
                                    </div>
                                 </div>
                              </div>
                           );
                        })()
                     )}
                  </div>

                  <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
                     <button
                        type="button"
                        onClick={() => {
                           const contentEl = document.getElementById('cargo-cost-modal-printable');
                           if (!contentEl) return;
                           const tituloCargo =
                              cargoCostDetailsModal.mode === 'SPOT'
                                 ? `Composição de Custos — ${cargoCostDetailsModal.equipeTecnica?.nome || 'Serviço / Equipe'}`
                                 : `Composição de Custos do Cargo (CCT) — ${cargoCostDetailsModal.cargo?.nome || 'Função'}`;
                           const subtitulo =
                              cargoCostDetailsModal.mode === 'SPOT'
                                 ? 'Detalhamento da estrutura de custos mensais, diária e hora técnica sugerida.'
                                 : `Sindicato / CCT: ${cargoCostDetailsModal.cct?.nome || 'Padrão'} (${cargoCostDetailsModal.cct?.uf || '-'})`;
                           const clienteLabel = proposta.cliente?.cliente || proposta.cliente?.razaoSocial || '';
                           const stylesHtml = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
                              .map((el) => el.outerHTML)
                              .join('\n');

                           const win = window.open('', '_blank', 'width=920,height=1050');
                           if (!win) return;
                           win.document.open();
                           win.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${tituloCargo.replace(/</g, '&lt;')}</title>
${stylesHtml}
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; height: auto !important; overflow: visible !important; }
  .print-wrapper { max-width: 100%; margin: 0 auto; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
</style>
</head>
<body>
  <div class="print-wrapper">
    <div style="background:#1B4D3E;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0;display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;">${tituloCargo.replace(/</g, '&lt;')}</div>
        <div style="font-size:10px;opacity:0.9;margin-top:3px;">${subtitulo.replace(/</g, '&lt;')}</div>
      </div>
      <div style="text-align:right;font-size:10px;opacity:0.9;">
        ${clienteLabel ? `<div style="font-weight:700;">${clienteLabel.replace(/</g, '&lt;')}</div>` : ''}
        <div>${new Date().toLocaleDateString('pt-BR')}</div>
      </div>
    </div>
    <div style="border:1px solid #e2e8f0;border-top:none;border-radius:0 0 10px 10px;padding:16px 18px;font-size:11px;color:#1e293b;" class="space-y-4">
      ${contentEl.innerHTML}
    </div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`);
                           win.document.close();
                        }}
                        className="px-4 py-2 bg-white hover:bg-slate-100 text-[#1B4D3E] border border-[#1B4D3E] rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
                     >
                        <Printer size={14} />
                        Exportar PDF
                     </button>
                     <button
                        type="button"
                        onClick={() => setCargoCostDetailsModal(null)}
                        className="px-5 py-2 bg-[#1B4D3E] hover:bg-[#13382D] text-white rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                     >
                        Fechar Detalhamento
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL DE COTAÇÃO DE PREÇO NA WEB PARA ITEM DA PROPOSTA */}
         {webQuoteModalItem && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
               <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full flex flex-col overflow-hidden animate-modal-in border border-slate-200">
                  <div className="bg-[#1B4D3E] text-white px-5 py-4 flex justify-between items-center">
                     <div>
                        <h3 className="font-bold text-xs uppercase tracking-widest flex items-center gap-2">
                           <Globe size={15} className="text-emerald-300" /> Pesquisa de Preços na Web em Tempo Real
                        </h3>
                        <p className="text-[11px] text-emerald-200 font-bold mt-0.5 uppercase">{webQuoteModalItem.item.descricao}</p>
                     </div>
                     <button onClick={() => setWebQuoteModalItem(null)} className="text-white/80 hover:text-white"><X size={18} /></button>
                  </div>

                  <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
                     {webQuoteLoading ? (
                        <div className="py-10 text-center space-y-2">
                           <RefreshCw size={24} className="animate-spin text-[#1B4D3E] mx-auto" />
                           <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">Consultando preços no Google Shopping e fornecedores...</p>
                        </div>
                     ) : webQuoteError ? (
                        <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-xs font-bold text-rose-700">
                           {webQuoteError}
                        </div>
                     ) : webQuoteResult ? (
                        <>
                           <div className="grid grid-cols-3 gap-3">
                              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                                 <span className="text-[10px] font-black text-slate-400 uppercase block">Preço Atual</span>
                                 <span className="text-base font-black text-slate-800 block mt-1">{formatCurrency(Number(webQuoteModalItem.item.precoUnitario) || 0)}</span>
                                 <span className="text-[9px] text-slate-400 block mt-1">Na proposta atual</span>
                              </div>

                              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center flex flex-col justify-between">
                                 <div>
                                    <span className="text-[10px] font-black text-emerald-700 uppercase block">Preço Mínimo (Web)</span>
                                    <span className="text-base font-black text-emerald-900 block mt-1">{formatCurrency(webQuoteResult.precoMinimo)}</span>
                                 </div>
                                 <button
                                    type="button"
                                    disabled={applyingWebQuote}
                                    onClick={() => applyInsumoWebPrice(webQuoteResult.precoMinimo, true)}
                                    className="mt-2 w-full bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase py-1.5 rounded-lg transition-colors"
                                 >
                                    Usar Mínimo
                                 </button>
                              </div>

                              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center flex flex-col justify-between">
                                 <div>
                                    <span className="text-[10px] font-black text-blue-700 uppercase block">Preço Médio (Web)</span>
                                    <span className="text-base font-black text-blue-900 block mt-1">{formatCurrency(webQuoteResult.precoMedio)}</span>
                                 </div>
                                 <button
                                    type="button"
                                    disabled={applyingWebQuote}
                                    onClick={() => applyInsumoWebPrice(webQuoteResult.precoMedio, true)}
                                    className="mt-2 w-full bg-[#1B4D3E] hover:bg-[#13382D] text-white text-[10px] font-black uppercase py-1.5 rounded-lg transition-colors"
                                 >
                                    Usar Preço Médio
                                 </button>
                              </div>
                           </div>

                           <p className="text-[10px] text-slate-500 italic bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                              💡 Ao aplicar um novo valor, ele atualiza este item na proposta atual e no catálogo de produtos. Propostas anteriores já salvas permanecem com o valor original congelado (só atualizam se clicar em <strong>"Atualizar Cálculo"</strong>).
                           </p>

                           <div>
                              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                                 Ofertas Encontradas ({webQuoteResult.ofertas?.length || 0})
                              </h4>
                              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                                 {(webQuoteResult.ofertas || []).map((of: any, idx: number) => (
                                    <div key={idx} className="p-3 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 text-xs">
                                       <div className="min-w-0 flex-1">
                                          <p className="font-bold text-slate-800 truncate">{of.titulo}</p>
                                          <div className="flex items-center gap-2 mt-0.5">
                                             <span className="text-[10px] font-bold text-slate-500 uppercase">{of.loja}</span>
                                             {of.link && (
                                                <a
                                                   href={of.link}
                                                   target="_blank"
                                                   rel="noopener noreferrer"
                                                   className="text-[10px] text-emerald-700 hover:underline inline-flex items-center gap-0.5 font-bold"
                                                >
                                                   Ver loja <ExternalLink size={10} />
                                                </a>
                                             )}
                                          </div>
                                       </div>
                                       <div className="flex items-center gap-2 shrink-0">
                                          <span className="font-black text-slate-900">{formatCurrency(of.preco)}</span>
                                          <button
                                             type="button"
                                             disabled={applyingWebQuote}
                                             onClick={() => applyInsumoWebPrice(of.preco, true)}
                                             className="px-2.5 py-1 bg-slate-100 hover:bg-[#1B4D3E] hover:text-white text-slate-700 rounded text-[10px] font-bold uppercase transition-colors"
                                          >
                                             Aplicar
                                          </button>
                                       </div>
                                    </div>
                                 ))}
                              </div>
                           </div>
                        </>
                     ) : null}
                  </div>
               </div>
            </div>
         )}

         {/* MODAL NOVO PRODUTO */}
         {showNewProductModal && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
               <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full flex flex-col overflow-hidden animate-modal-in">
                  <div className="bg-[#1B4D3E] text-white p-4 flex justify-between items-center">
                     <h3 className="font-bold text-sm uppercase tracking-wider">Cadastrar Novo Produto</h3>
                     <button onClick={() => { setShowNewProductModal(false); setWebQuoteResult(null); setWebQuoteError(null); }} className="text-white/80 hover:text-white"><X size={18} /></button>
                  </div>
                  <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
                     <div className="space-y-1">
                        <div className="flex justify-between items-center">
                           <label className="text-[10px] font-bold text-slate-500 uppercase">Descrição *</label>
                           <button
                              type="button"
                              onClick={() => fetchWebQuoteForProduct(newProductForm.descricao, newProductForm.unidade)}
                              disabled={webQuoteLoading}
                              className="text-[10px] font-black text-[#1B4D3E] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded uppercase flex items-center gap-1 transition-all disabled:opacity-50"
                           >
                              <Globe size={11} />
                              {webQuoteLoading ? 'Pesquisando...' : 'Pesquisar Preço na Web'}
                           </button>
                        </div>
                        <input type="text" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newProductForm.descricao} onChange={e => setNewProductForm({...newProductForm, descricao: e.target.value})} />
                     </div>

                     {webQuoteError && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-bold text-rose-700">
                           {webQuoteError}
                        </div>
                     )}

                     {webQuoteResult && (
                        <div className="bg-slate-50 border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
                           <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black text-[#1B4D3E] uppercase">Preços Encontrados na Web</span>
                              <button type="button" onClick={() => setWebQuoteResult(null)} className="text-[10px] font-bold text-slate-400 hover:text-slate-600">Fechar</button>
                           </div>
                           <div className="grid grid-cols-3 gap-2">
                              <div className="bg-white border border-slate-200 rounded-lg p-2 text-center">
                                 <span className="text-[9px] font-bold text-slate-400 uppercase block">Atual</span>
                                 <span className="text-xs font-black text-slate-700">{formatCurrency(Number(newProductForm.precoUnitario) || 0)}</span>
                              </div>
                              <button
                                 type="button"
                                 onClick={() => setNewProductForm({ ...newProductForm, precoUnitario: webQuoteResult.precoMinimo })}
                                 className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg p-2 text-center"
                              >
                                 <span className="text-[9px] font-black text-emerald-700 uppercase block">Usar Mínimo</span>
                                 <span className="text-xs font-black text-emerald-900">{formatCurrency(webQuoteResult.precoMinimo)}</span>
                              </button>
                              <button
                                 type="button"
                                 onClick={() => setNewProductForm({ ...newProductForm, precoUnitario: webQuoteResult.precoMedio })}
                                 className="bg-blue-50 hover:bg-blue-100 border border-blue-300 rounded-lg p-2 text-center"
                              >
                                 <span className="text-[9px] font-black text-blue-700 uppercase block">Usar Médio</span>
                                 <span className="text-xs font-black text-blue-900">{formatCurrency(webQuoteResult.precoMedio)}</span>
                              </button>
                           </div>
                        </div>
                     )}

                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                           <label className="text-[10px] font-bold text-slate-500 uppercase">Preço Unitário (R$)</label>
                           <input type="number" step="0.01" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newProductForm.precoUnitario} onChange={e => setNewProductForm({...newProductForm, precoUnitario: Number(e.target.value)})} />
                        </div>
                        <div className="space-y-1">
                           <label className="text-[10px] font-bold text-slate-500 uppercase">Unidade</label>
                           <input type="text" placeholder="Ex: UN, KG, M" className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newProductForm.unidade} onChange={e => setNewProductForm({...newProductForm, unidade: e.target.value})} />
                        </div>
                     </div>
                     <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Categoria</label>
                        <select className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:border-[#1B4D3E] outline-none bg-white text-slate-800" value={newProductForm.categoria} onChange={e => setNewProductForm({...newProductForm, categoria: e.target.value})}>
                           <option value="Geral" className="text-slate-800 bg-white">Geral</option>
                           <option value="MATERIAL DE LIMPEZA" className="text-slate-800 bg-white">Material de Limpeza</option>
                           <option value="DESCARTAVEIS" className="text-slate-800 bg-white">Descartáveis</option>
                           <option value="MAQUINAS E EQUIPAMENTOS" className="text-slate-800 bg-white">Máquinas e Equipamentos</option>
                           <option value="EPI" className="text-slate-800 bg-white">EPI</option>
                           <option value="UNIFORME">Uniforme</option>
                        </select>
                     </div>
                  </div>
                  <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50">
                     <button onClick={() => setShowNewProductModal(false)} className="px-4 py-2 rounded text-sm font-bold text-slate-600 hover:bg-slate-200">Cancelar</button>
                     <button onClick={handleSaveNewProduct} disabled={savingProduct} className="px-4 py-2 rounded text-sm font-bold bg-[#1B4D3E] text-white hover:bg-[#12362b] disabled:opacity-50">
                        {savingProduct ? 'Salvando...' : 'Salvar Produto'}
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL DE DETECÇÃO DE ALTERAÇÕES E DESCARTE */}
         {showConfirmDiscardModal && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
               {/* Backdrop Blur */}
               <div 
                  className="fixed inset-0 bg-slate-900/60 backdrop-blur-md transition-opacity duration-300 animate-in fade-in"
                  onClick={() => {
                     setShowConfirmDiscardModal(false);
                     setPendingNavigationUrl(null);
                     setGoBackAfterSave(false);
                  }}
               />
               
               {/* Modal Content */}
               <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 relative z-10 animate-in fade-in zoom-in-95 duration-200 text-left">
                  <div className="flex items-center gap-4 mb-5">
                     <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
                        <AlertTriangle size={24} className="stroke-[2.5]" />
                     </div>
                     <div>
                        <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Deseja salvar as alterações realizadas?</h3>
                        <p className="text-xs text-slate-500 font-semibold mt-0.5">Detectamos modificações pendentes nesta FPV.</p>
                     </div>
                  </div>
                  
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 font-medium">
                     Você realizou alterações nas tabelas ou premissas de formação de preços. Se sair sem salvar, essas modificações serão perdidas definitivamente.
                  </p>
                  
                  <div className="flex flex-col gap-2.5">
                     <button
                        type="button"
                        onClick={() => {
                           setShowConfirmDiscardModal(false);
                           setGoBackAfterSave(true);
                           handleSave();
                        }}
                        className="w-full bg-[#1B4D3E] hover:bg-[#13382D] text-white text-xs font-extrabold uppercase tracking-widest py-3.5 px-4 rounded-xl shadow-md transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                     >
                        <span>💾</span> Salvar e Sair
                     </button>
                     
                     <button
                        type="button"
                        onClick={() => {
                           setInitialPropostaJson(JSON.stringify(proposta)); // Marca como salvas localmente para pular interceptação
                           setShowConfirmDiscardModal(false);
                           if (pendingNavigationUrl && pendingNavigationUrl !== 'BACK') {
                              router.push(pendingNavigationUrl);
                           } else {
                              const prevPath = typeof window !== 'undefined' ? sessionStorage.getItem('prevPath') : null;
                              if (prevPath) {
                                 router.push(prevPath);
                              } else if (typeof window !== 'undefined' && window.history.length > 1) {
                                 router.back();
                              } else {
                                 router.push('/pipeline');
                              }
                           }
                        }}
                        className="w-full bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-extrabold uppercase tracking-widest py-3.5 px-4 rounded-xl transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                     >
                        <span>🗑️</span> Descartar e Sair
                     </button>
                     
                     <button
                        type="button"
                        onClick={() => {
                           setShowConfirmDiscardModal(false);
                           setPendingNavigationUrl(null);
                           setGoBackAfterSave(false);
                        }}
                        className="w-full bg-slate-50 hover:bg-slate-100 text-slate-500 border border-slate-200 text-xs font-extrabold uppercase tracking-widest py-3.5 px-4 rounded-xl transition-all active:scale-98 cursor-pointer text-center font-bold"
                     >
                        Voltar e Continuar Editando
                     </button>
                  </div>
               </div>
            </div>
         )}


         {/* MODAL DE ESCOLHA DE SALVAMENTO (EDIÇÃO) */}
          {/* MODAL DE PRIMEIRO SALVAMENTO (NOVA PROPOSTA) */}
          {showFirstSaveModal && (
             <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
                <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 transform scale-100 transition-all duration-300">
                   <div className="flex flex-col items-center text-center">
                      <div className="w-16 h-16 bg-[#1B4D3E]/5 border border-[#1B4D3E]/10 rounded-2xl flex items-center justify-center text-[#1B4D3E] mb-6 shadow-sm">
                         <Save size={32} />
                      </div>
                      <h3 className="text-xl font-black text-slate-800 mb-2">Salvar Proposta</h3>
                      <p className="text-sm text-slate-500 mb-8 px-2 font-medium">
                         Esta é a primeira vez que você está salvando esta proposta. Como deseja prosseguir?
                      </p>
                   </div>
                   
                   <div className="space-y-4">
                      <button
                         onClick={async () => {
                            setShowFirstSaveModal(false);
                            setGoBackAfterSave(false);
                            await executeSave('Criação inicial da proposta', false);
                         }}
                         className="w-full text-left p-4 rounded-2xl border border-slate-200 hover:border-[#1B4D3E]/30 hover:bg-[#1B4D3E]/5 hover:shadow-md transition-all group flex items-start gap-4 cursor-pointer"
                      >
                         <div className="w-10 h-10 bg-slate-100 group-hover:bg-white rounded-xl flex items-center justify-center text-slate-500 group-hover:text-[#1B4D3E] shadow-sm">
                            <Clock size={20} />
                         </div>
                         <div>
                            <h4 className="font-bold text-slate-800 group-hover:text-[#1B4D3E] mb-0.5">Salvar e Continuar Editando</h4>
                            <p className="text-xs text-slate-500">Salva a proposta e permanece na tela de edição</p>
                         </div>
                      </button>

                      <button
                         onClick={async () => {
                            setShowFirstSaveModal(false);
                            setGoBackAfterSave(true);
                            await executeSave('Criação inicial da proposta', false);
                         }}
                         className="w-full text-left p-4 rounded-2xl border border-[#1B4D3E]/10 bg-[#1B4D3E]/5 hover:border-[#1B4D3E]/30 hover:bg-[#1B4D3E]/10 hover:shadow-md transition-all group flex items-start gap-4 cursor-pointer"
                      >
                         <div className="w-10 h-10 bg-white/50 group-hover:bg-white rounded-xl flex items-center justify-center text-[#1B4D3E] shadow-sm">
                            <CheckCircle2 size={20} />
                         </div>
                         <div>
                            <h4 className="font-bold text-[#1B4D3E] mb-0.5">Salvar e Fechar</h4>
                            <p className="text-xs text-[#1B4D3E]/70">Salva a proposta e retorna para a tela inicial (Pipeline)</p>
                         </div>
                      </button>
                   </div>

                   <button 
                      onClick={() => {
                         setShowFirstSaveModal(false);
                         setGoBackAfterSave(false);
                      }}
                      className="mt-8 w-full py-3 px-4 font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all tracking-wider cursor-pointer"
                   >
                      CANCELAR
                   </button>
                </div>
             </div>
          )}

          {/* CUSTOM ALERT DIALOG MODAL */}
          {customAlert && (
             <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100000] p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 transform scale-100 transition-all duration-300">
                   <div className="flex flex-col items-center text-center">
                      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 shadow-sm border ${
                         customAlert.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-600' :
                         customAlert.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-600' :
                         customAlert.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-600' :
                         'bg-blue-50 border-blue-200 text-blue-600'
                      }`}>
                         {customAlert.type === 'success' && <CheckCircle2 size={32} />}
                         {customAlert.type === 'error' && <AlertTriangle size={32} />}
                         {customAlert.type === 'warning' && <AlertTriangle size={32} />}
                         {customAlert.type === 'info' && <Info size={32} />}
                      </div>
                      <h3 className="text-xl font-black text-slate-800 mb-2">{customAlert.title}</h3>
                      <p className="text-sm text-slate-500 mb-8 px-2 font-medium leading-relaxed text-center">
                         {customAlert.message}
                      </p>
                   </div>
                   
                   <button
                      onClick={() => {
                         const onClose = customAlert.onClose;
                         setCustomAlert(null);
                         if (onClose) onClose();
                      }}
                      className={`w-full text-xs font-extrabold uppercase tracking-widest py-3.5 px-4 rounded-xl shadow-md transition-all active:scale-98 cursor-pointer text-center text-white ${
                         customAlert.type === 'success' ? 'bg-[#1B4D3E] hover:bg-[#13382D]' :
                         customAlert.type === 'error' ? 'bg-rose-600 hover:bg-rose-700' :
                         customAlert.type === 'warning' ? 'bg-amber-500 hover:bg-amber-600' :
                         'bg-blue-600 hover:bg-blue-700'
                      }`}
                   >
                      OK
                   </button>
                </div>
             </div>
          )}

      {showSaveChoiceModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 transform scale-100 transition-all duration-300">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-[#1B4D3E]/5 border border-[#1B4D3E]/10 rounded-2xl flex items-center justify-center text-[#1B4D3E] mb-6 shadow-sm">
                <Save size={32} />
              </div>
              <h3 className="text-xl font-black text-slate-800 mb-2">Como deseja salvar?</h3>
              <p className="text-sm text-slate-500 mb-8 px-2 font-medium">
                Escolha se esta alteração deve gerar uma nova revisão da proposta ou sobrescrever a versão atual.
              </p>
            </div>
            
            <div className="space-y-4">
              <button
                onClick={() => executeSave('Atualização na mesma revisão', false)}
                className="w-full text-left p-4 rounded-2xl border border-slate-200 hover:border-[#1B4D3E]/30 hover:bg-[#1B4D3E]/5 hover:shadow-md transition-all group flex items-start gap-4"
              >
                <div className="w-10 h-10 bg-slate-100 group-hover:bg-white rounded-xl flex items-center justify-center text-slate-500 group-hover:text-[#1B4D3E] shadow-sm">
                  <Save size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 group-hover:text-[#1B4D3E] mb-0.5">Salvar mesma Versão</h4>
                  <p className="text-xs text-slate-500">Sobrescreve a revisão atual sem criar histórico</p>
                </div>
              </button>

              <button
                onClick={() => {
                   setShowSaveChoiceModal(false);
                   setShowChangelogModal(true);
                }}
                className="w-full text-left p-4 rounded-2xl border border-[#1B4D3E]/10 bg-[#1B4D3E]/5 hover:border-[#1B4D3E]/30 hover:bg-[#1B4D3E]/10 hover:shadow-md transition-all group flex items-start gap-4"
              >
                <div className="w-10 h-10 bg-white/50 group-hover:bg-white rounded-xl flex items-center justify-center text-[#1B4D3E] shadow-sm">
                  <History size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-[#1B4D3E] mb-0.5">Salvar Nova Versão</h4>
                  <p className="text-xs text-[#1B4D3E]/70">Cria a Revisão R{String((proposta.versao || 1) + 1).padStart(2, '0')} e gera uma nova Proposta Comercial preservando o histórico da anterior</p>
                </div>
              </button>
            </div>

            <button 
              onClick={() => {
                setShowSaveChoiceModal(false);
                setGoBackAfterSave(false);
              }}
              className="mt-8 w-full py-3 px-4 font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all tracking-wider"
            >
              CANCELAR
            </button>
          </div>
        </div>
      )}

      {/* MODAL OBRIGATÓRIO DE CHANGELOG PARA REVISÕES */}
      {showChangelogModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 transform scale-100 transition-all duration-300">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-amber-50 border border-amber-200 rounded-full flex items-center justify-center text-amber-600 mb-4 shadow-sm">
                <History size={24} />
              </div>
              <h2 className="text-xl font-black text-slate-800 tracking-tight">Descrever Alterações da Versão</h2>
              <p className="text-xs text-slate-400 mt-2 font-medium">
                Como você está salvando a <strong className="text-amber-600 font-extrabold">Revisão R${String(proposta.versao + 1).padStart(2, '0')}</strong>, descreva de forma clara e obrigatória o que foi alterado nesta versão para fins de histórico.
              </p>
            </div>
            
            <div className="mt-6">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Resumo das Mudanças</label>
              <textarea 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#1B4D3E] focus:border-[#1B4D3E] focus:bg-white transition-all resize-none h-32"
                placeholder="Ex: Ajuste na taxa tributária da DRE, aumento do percentual de férias dos colaboradores, correção de insumos de limpeza..."
                value={changelogText}
                onChange={(e) => setChangelogText(e.target.value)}
              />
              <div className="flex justify-between items-center mt-2 px-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-tighter">Mínimo 5 caracteres</span>
                <span className={`text-[10px] font-extrabold uppercase ${changelogText.trim().length >= 5 ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {changelogText.trim().length} caracteres
                </span>
              </div>
            </div>
            
            <div className="mt-8 flex gap-3">
              <button 
                onClick={() => {
                  setShowChangelogModal(false);
                  setChangelogText('');
                  setGoBackAfterSave(false);
                }}
                disabled={saving}
                className="flex-1 py-3.5 bg-slate-50 hover:bg-slate-100 text-slate-500 font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-colors border border-slate-200/60 active:scale-[0.98] cursor-pointer"
              >
                Cancelar
              </button>
              <button 
                onClick={() => executeSave(changelogText.trim(), true)}
                disabled={saving || changelogText.trim().length < 5}
                className="flex-1 py-3.5 bg-[#1B4D3E] hover:bg-[#13382d] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-colors active:scale-[0.98] cursor-pointer shadow-[0_4px_14px_rgba(27,77,62,0.2)]"
              >
                {saving ? 'Salvando...' : 'Salvar Versão'}
              </button>
            </div>
          </div>
        </div>
      )}

<div className={`print-slide-deck hidden ${viewMode === 'slide' ? 'print:block' : ''}`}>
                     {/* SLIDE 01 PRINT - CAPA COMERCIAL */}
                     <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-[#020617] p-16 flex flex-col justify-between relative overflow-hidden h-[100vh]">
                        {/* Imagem de Fundo Nativa HTML para Garantir Renderização */}
                        <img 
                           src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=1200" 
                           alt="Capa Fundo" 
                           className="absolute inset-0 w-full h-full object-cover opacity-40 scale-105 filter blur-[0.5px]"
                        />
                        {/* Overlay Azul */}
                        <div className="absolute inset-0 bg-[#1e4480]/85 backdrop-blur-[1px]"></div>
                        
                        <div className="relative z-20 flex flex-col justify-center items-center h-full w-full space-y-12">
                           <div className="flex flex-col items-center space-y-4">
                              <img 
                                 src={companyLogo} 
                                 alt="Silva Consultoria Logo" 
                                 className="max-h-32 w-auto object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.25)]"
                              />
                              <div className="text-[11px] font-black tracking-[0.3em] text-white/90 uppercase pl-1.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]">FACILITIES</div>
                           </div>
                           <div className="w-full max-w-2xl border-2 border-white rounded-full bg-white/10 px-12 py-4 shadow-xl backdrop-blur-md text-center">
                              <span className="text-white text-base font-black tracking-[0.25em] uppercase">
                                 PROPOSTA COMERCIAL
                              </span>
                           </div>
                        </div>
                        <div className="relative z-20 flex justify-between items-end w-full text-white/70 text-[10px] font-extrabold uppercase tracking-wider pr-4 mt-auto">
                           <div className="flex justify-start gap-16 text-white/70 text-[10px] font-extrabold uppercase tracking-wider">
                              <div className="space-y-1">
                                 <div>Cliente: <strong className="text-white">{proposta.cliente.cliente || "Nome do Cliente"}</strong></div>
                                 <div>Nº Proposta: <strong className="text-white">{proposta.cliente.numeroProposta || "FPV-XXXX"}</strong></div>
                              </div>
                              <div className="space-y-1">
                                 <div>Data: <strong className="text-white">
                                    {proposta.cliente.dataElaboracao 
                                       ? new Date(proposta.cliente.dataElaboracao + 'T12:00:00').toLocaleDateString('pt-BR') 
                                       : new Date().toLocaleDateString('pt-BR')}
                                 </strong></div>
                                 <div>Revisão: <strong className="text-white">{proposta.cliente.revisao || "R01"}</strong></div>
                              </div>
                           </div>
                           <span className="text-[9px] font-black text-white bg-white/10 px-2.5 py-0.5 rounded backdrop-blur-xs">01</span>
                        </div>
                     </div>

                     {/* SLIDE 02 PRINT - MENSAGEM COMERCIAL */}
                     <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-white p-16 flex flex-col justify-between relative overflow-hidden h-[100vh]">
                        {/* Stripes de fundo */}
                        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40" xmlns="http://www.w3.org/2000/svg">
                           <line x1="-50" y1="150" x2="350" y2="-250" stroke="#E2E8F0" strokeWidth="10" />
                           <line x1="-50" y1="200" x2="400" y2="-250" stroke="#E2E8F0" strokeWidth="6" />
                           <line x1="-50" y1="250" x2="450" y2="-250" stroke="#E2E8F0" strokeWidth="3" />
                           <line x1="600" y1="800" x2="1100" y2="300" stroke="#E2E8F0" strokeWidth="10" />
                           <line x1="650" y1="800" x2="1150" y2="300" stroke="#E2E8F0" strokeWidth="6" />
                           <line x1="700" y1="800" x2="1200" y2="300" stroke="#E2E8F0" strokeWidth="3" />
                        </svg>
                        
                        <div className="grid grid-cols-12 gap-8 items-center h-full relative z-10">
                           <div className="col-span-8 flex flex-col justify-center space-y-6 pr-4">
                              <h2 className="text-3xl font-black text-[#1E3A8A] tracking-tight leading-none">
                                 Olá, {proposta.cliente.contato || "Karin"}!
                              </h2>
                              <div className="text-slate-600 text-xs leading-relaxed space-y-4 font-medium">
                                 <p>
                                    O desenvolvimento deste projeto teve como base as informações reunidas por meio da visita técnica realizada, com o objetivo de corresponder, da forma mais eficaz possível, às necessidades do <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">{proposta.cliente.cliente || "Erasto Gaertner"}</strong> no que se refere aos serviços de <strong className="font-extrabold text-slate-800">{proposta.cliente.tipoServicos || stripHtmlToText(proposta.cliente.objetoProposta) || "Limpeza e conservação"}</strong>.
                                 </p>
                                 <p className="font-semibold text-slate-700">
                                    Estamos imensamente gratos desde já pela oportunidade!
                                 </p>
                              </div>
                              <div className="space-y-4">
                                 <span className="text-xs font-bold text-slate-500 block">Att,</span>
                                 <div className="bg-[#2B547E] text-white px-5 py-3 rounded-2xl inline-flex flex-col space-y-0.5 shadow-md max-w-sm">
                                    <span className="text-sm font-black tracking-tight">{proposta.cliente.vendedorNome || "Ádamo Quadros"}</span>
                                    <span className="text-[10px] text-slate-200/80 font-bold uppercase tracking-wider">{proposta.cliente.vendedorCargo || "Novos Negócios"}</span>
                                    <span className="text-[10px] text-slate-200/80 font-bold">{proposta.cliente.vendedorTelefone || "(41) 9 9737-0880"}</span>
                                    <span className="text-[10px] text-slate-200/80 font-bold truncate">{proposta.cliente.vendedorEmail || "contato@silvaconsultoria.com.br"}</span>
                                 </div>
                              </div>
                           </div>
                           <div className="col-span-4 flex flex-col justify-center items-center pl-8 border-l border-slate-100 h-full">
                              <img 
                                 src={companyLogo} 
                                 alt="Silva Consultoria" 
                                 className="max-h-24 w-auto object-contain mb-4"
                              />
                              <div className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">FACILITIES</div>
                           </div>
                        </div>
                        <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                           <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                           <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">02</span>
                        </div>
                     </div>

                     
                      <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-[#1e4480] p-16 flex flex-col justify-between relative overflow-hidden h-[100vh] text-white">
                         <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                            <line x1="-50" y1="150" x2="350" y2="-250" stroke="#FFFFFF" strokeWidth="10" />
                            <line x1="-50" y1="200" x2="400" y2="-250" stroke="#FFFFFF" strokeWidth="6" />
                            <line x1="-50" y1="250" x2="450" y2="-250" stroke="#FFFFFF" strokeWidth="3" />
                            
                            <line x1="600" y1="800" x2="1100" y2="300" stroke="#FFFFFF" strokeWidth="10" />
                            <line x1="650" y1="800" x2="1150" y2="300" stroke="#FFFFFF" strokeWidth="6" />
                            <line x1="700" y1="800" x2="1200" y2="300" stroke="#FFFFFF" strokeWidth="3" />
                         </svg>

                         <div className="grid grid-cols-12 gap-8 items-center h-[calc(100%-40px)] relative z-10">
                            <div className="col-span-7 flex flex-col justify-center space-y-5 pl-2 h-full text-white">
                               <div>
                                  <h2 className="text-4xl font-black text-white tracking-tight leading-none uppercase">
                                     QUEM SOMOS
                                  </h2>
                                  <p className="text-white/95 text-[14px] font-semibold leading-relaxed mt-4 max-w-xl">
                                     Há mais de 30 anos no mercado de Facilities, somos especialistas em prestações de serviços de limpeza profissional e similares.
                                  </p>
                               </div>

                               <div className="grid grid-cols-5 gap-4 pt-6 border-t border-white/15">
                                  <div className="flex flex-col items-center text-center">
                                     <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                        <Award size={26} className="text-white shrink-0" />
                                     </div>
                                     <span className="text-[14px] font-bold text-white leading-none whitespace-nowrap">+de <strong className="text-xl font-black">30</strong></span>
                                     <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                        Anos de atuação em Facilities
                                     </span>
                                  </div>

                                  <div className="flex flex-col items-center text-center">
                                     <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                        <MapPin size={26} className="text-white shrink-0" />
                                     </div>
                                     <span className="text-[14px] font-bold text-white leading-none whitespace-nowrap"><strong className="text-xl font-black">+100</strong></span>
                                     <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                        postos ativos
                                     </span>
                                  </div>

                                  <div className="flex flex-col items-center text-center">
                                     <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                        <Users size={26} className="text-white shrink-0" />
                                     </div>
                                     <span className="text-[14px] font-bold text-white leading-none whitespace-nowrap">+ <strong className="text-xl font-black">200</strong></span>
                                     <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                        Clientes atendidos
                                     </span>
                                  </div>

                                  <div className="flex flex-col items-center text-center">
                                     <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                        <ShieldCheck size={26} className="text-white shrink-0" />
                                     </div>
                                     <span className="text-[11px] font-bold text-white leading-none whitespace-nowrap block w-full text-center"><strong className="text-base font-black">+100</strong> mil m²</span>
                                     <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                        de limpeza em altura
                                     </span>
                                  </div>

                                  <div className="flex flex-col items-center text-center">
                                     <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-md">
                                        <Sparkles size={26} className="text-white shrink-0" />
                                     </div>
                                     <span className="text-[11px] font-bold text-white leading-none whitespace-nowrap block w-full text-center"><strong className="text-base font-black">+500</strong> mil m²</span>
                                     <span className="text-[10px] font-extrabold text-white/90 uppercase mt-1 leading-tight tracking-wide block max-w-[85px]">
                                        de Pisos tratados
                                     </span>
                                  </div>
                               </div>
                            </div>

                            <div className="col-span-5 h-full flex flex-col justify-center items-center relative pr-2">
                               <div style={{ width: '280px', height: '280px' }} className="relative drop-shadow-lg flex items-center justify-center">
                                  <BrazilMap highlightedStates={['PR', 'SC', 'RS']} className="w-full h-full" />
                               </div>
                               <div className="text-[11px] font-black text-white uppercase tracking-widest mt-4 bg-white/10 px-4 py-1 rounded-full shadow-sm">
                                  Atendimento em toda Região Sul
                               </div>
                            </div>
                         </div>

                         <div className="relative z-20 flex justify-between items-end w-full text-white/70 text-[10px] font-extrabold uppercase tracking-wider pr-4 mt-auto">
                            <span className="text-[9px] font-bold text-white/70 uppercase tracking-widest">www.smartbidhub.com.br</span>
                            <span className="text-[9px] font-black text-white bg-white/10 px-2.5 py-0.5 rounded backdrop-blur-xs">03</span>
                         </div>
                      </div>

                      {/* SLIDE 04 PRINT - NOSSOS VALORES */}
                      <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-white p-16 flex flex-col justify-between relative overflow-hidden h-[100vh]">
                         <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40" xmlns="http://www.w3.org/2000/svg">
                            <line x1="-50" y1="150" x2="350" y2="-250" stroke="#E2E8F0" strokeWidth="10" />
                            <line x1="-50" y1="200" x2="400" y2="-250" stroke="#E2E8F0" strokeWidth="6" />
                            <line x1="-50" y1="250" x2="450" y2="-250" stroke="#E2E8F0" strokeWidth="3" />
                            
                            <line x1="600" y1="800" x2="1100" y2="300" stroke="#E2E8F0" strokeWidth="10" />
                            <line x1="650" y1="800" x2="1150" y2="300" stroke="#E2E8F0" strokeWidth="6" />
                            <line x1="700" y1="800" x2="1200" y2="300" stroke="#E2E8F0" strokeWidth="3" />
                         </svg>
                         
                         <div className="grid grid-cols-12 gap-8 items-center h-[calc(100%-40px)] relative z-10">
                            <div className="col-span-7 flex flex-col justify-center space-y-4 pl-2 h-full">
                               <div>
                                  <h2 className="text-4xl font-black text-[#1E3A8A] tracking-tight leading-none uppercase">
                                     NOSSOS VALORES
                                  </h2>
                                  <p className="text-slate-600 text-[14px] font-semibold leading-relaxed mt-5 text-justify">
                                     Nosso compromisso é guiado por princípios sólidos: agimos com <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">ética</strong>, mantendo a integridade acima de benefícios momentâneos. Buscamos <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">agilidade</strong>, <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">eficiência</strong> e <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">excelência</strong> através do aprimoramento contínuo de processos e sistemas. <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">Valorizamos nossas pessoas</strong>, promovendo um ambiente humanizado e soluções que garantem a satisfação e a permanência dos colaboradores. Somos comprometidos com a <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">entrega</strong> dos nossos acordos, mesmo diante de desafios. Além disso, investimos em <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">inovação</strong> e <strong className="underline decoration-[#1B4D3E] decoration-2 font-black text-slate-800">tecnologia</strong> para otimizar a automação, produtividade e eficiência.
                                  </p>
                               </div>
                            </div>

                            <div className="col-span-5 h-full w-full flex items-center justify-center relative">

                               <div className="relative w-full h-[220px] z-20">
                                  <img 
                                     src="/hand-support.png" 
                                     alt="Mão de suporte"
                                     className="absolute right-[-10px] bottom-[-85px] w-[320px] h-auto pointer-events-none opacity-90 z-0 mix-blend-multiply"
                                  />
                                  <div className="absolute top-[-12px] left-1/2 -translate-x-1/2 flex items-center justify-center w-20 h-20 rounded-full bg-[#1e4480] text-white shadow-2xl z-10 transition-all duration-300 hover:scale-105">
                                     <Trophy size={36} className="text-white shrink-0" />
                                  </div>

                                  <div className="absolute bottom-[100px] left-4 flex items-center justify-center w-20 h-20 rounded-full bg-[#1e4480] text-white shadow-2xl z-10 transition-all duration-300 hover:scale-105">
                                     <Lightbulb size={36} className="text-white shrink-0" />
                                  </div>

                                  <div className="absolute bottom-[100px] right-4 flex items-center justify-center w-20 h-20 rounded-full bg-[#1e4480] text-white shadow-2xl z-10 transition-all duration-300 hover:scale-105">
                                     <Users size={36} className="text-white shrink-0" />
                                  </div>
                               </div>
                            </div>
                         </div>

                         <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                            <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">04</span>
                         </div>
                      </div>

                      {/* SLIDE 05 PRINT - PRINCIPAIS SERVIÇOS PRESTADOS */}
                      <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-white p-16 flex flex-col justify-between relative overflow-hidden h-[100vh]">
                         <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-50" xmlns="http://www.w3.org/2000/svg">
                            <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                            <line x1="-100" y1="150" x2="450" y2="-400" stroke="#F1F5F9" strokeWidth="12" />
                            <line x1="-100" y1="200" x2="500" y2="-400" stroke="#F1F5F9" strokeWidth="6" />
                            <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                            <line x1="550" y1="900" x2="1250" y2="200" stroke="#F1F5F9" strokeWidth="12" />
                         </svg>
                         
                         <div className="relative z-10 flex flex-col h-[calc(100%-30px)] justify-between">
                            <div>
                               <h2 className="text-3xl font-black text-[#1e4480] uppercase tracking-tight leading-none mb-6">
                                  PRINCIPAIS SERVIÇOS PRESTADOS
                               </h2>

                               <div className="grid grid-cols-2 gap-12 mt-2">
                                  <div className="flex flex-col space-y-3">
                                     <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-2">
                                        <span className="text-[#1e4480] text-[15px] font-black tracking-wide uppercase leading-tight max-w-[300px]">
                                           TERCEIRIZAÇÃO DE SERVIÇOS DE FACILITIES
                                        </span>
                                        <div className="text-[#1e4480] shrink-0">
                                           <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-14 h-14 shrink-0">
                                              <path d="M12 52L24 40M52 52L40 40" stroke="#1e4480" strokeWidth="3" />
                                              <path d="M22 38L14 30M42 38L50 30" stroke="#1e4480" strokeWidth="3" />
                                              <line x1="24" y1="40" x2="36" y2="28" stroke="#1e4480" strokeWidth="2.5" />
                                              <line x1="40" y1="40" x2="28" y2="28" stroke="#1e4480" strokeWidth="2.5" />
                                              <path d="M18 42C18 42 22 46 28 46C34 46 38 42 38 36" stroke="#1e4480" strokeWidth="2.5" />
                                              <path d="M32 8L34 14L40 16L34 18L32 24L30 18L24 16L30 14Z" fill="#1e4480" />
                                           </svg>
                                        </div>
                                     </div>
                                     <p className="text-slate-600 text-[14px] font-semibold leading-relaxed mt-2 text-justify">
                                        Gestão e execução de serviços essenciais, como limpeza, manutenção e segurança, que garantem o bom funcionamento e organização de um ambiente de trabalho. Nossa função é cuidar de tudo isso para que a empresa possa focar no que faz de melhor, enquanto oferecemos um espaço eficiente, seguro e bem cuidado.
                                     </p>
                                  </div>

                                  <div className="flex flex-col space-y-3">
                                     <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-2">
                                        <span className="text-[#1e4480] text-[15px] font-black tracking-wide uppercase leading-tight">
                                           LIMPEZA EM ALTURA
                                        </span>
                                        <div className="text-[#1e4480] shrink-0">
                                           <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-14 h-14 shrink-0">
                                              <rect x="6" y="6" width="20" height="52" rx="2" stroke="#cbd5e1" strokeWidth="1.5" />
                                              <line x1="6" y1="20" x2="26" y2="20" stroke="#cbd5e1" strokeWidth="1.5" />
                                              <line x1="6" y1="36" x2="26" y2="36" stroke="#cbd5e1" strokeWidth="1.5" />
                                              <line x1="16" y1="6" x2="16" y2="58" stroke="#cbd5e1" strokeWidth="1.5" />
                                              <line x1="38" y1="2" x2="38" y2="62" stroke="#1e4480" strokeWidth="1.5" strokeDasharray="3 3" />
                                              <line x1="48" y1="2" x2="48" y2="62" stroke="#1e4480" strokeWidth="1.5" />
                                              <circle cx="48" cy="22" r="4" fill="#1e4480" />
                                              <path d="M44 20H48V24" stroke="#1e4480" strokeWidth="2" />
                                              <path d="M48 26L42 36" stroke="#1e4480" strokeWidth="4" />
                                           </svg>
                                        </div>
                                     </div>
                                     <p className="text-slate-600 text-[14px] font-semibold leading-relaxed mt-2 text-justify">
                                        Serviço que é realizado em áreas de difícil acesso, como fachadas de prédios, janelas externas e estruturas elevadas. Usamos equipamentos específicos e técnicas seguras para garantir que essas superfícies sejam limpas de maneira eficiente, mantendo a estética e a segurança dos espaços altos, onde o cuidado e a precisão são essenciais.
                                     </p>
                                  </div>
                               </div>
                            </div>

                            <div className="flex justify-around items-center w-full pt-4 mt-auto border-t border-slate-100 relative z-20">
                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl">
                                     <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                        <circle cx="32" cy="16" r="6" fill="currentColor" />
                                        <path d="M26 14C26 12 30 10 34 10H38" stroke="currentColor" strokeWidth="2.5" />
                                        <path d="M22 28C22 24 25 24 32 24C39 24 42 24 42 28V46H22V28Z" fill="currentColor" />
                                        <path d="M28 24V46M36 24V46" stroke="#1e4480" strokeWidth="1.5" />
                                        <path d="M22 30L12 34L12 48" stroke="currentColor" strokeWidth="3.5" />
                                        <line x1="10" y1="12" x2="10" y2="54" stroke="currentColor" strokeWidth="2.5" />
                                        <path d="M4 54H16L18 58H2L4 54Z" fill="currentColor" />
                                        <path d="M42 30L50 36L50 44" stroke="currentColor" strokeWidth="3.5" />
                                        <path d="M46 44H54L56 56H44L46 44Z" fill="currentColor" />
                                        <path d="M46 44C46 44 48 40 50 40C52 40 54 44 54 44" stroke="currentColor" strokeWidth="1.5" />
                                     </svg>
                                  </div>
                                  <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                     LIMPEZA
                                  </span>
                               </div>

                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl">
                                     <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                        <path d="M18 18C18 10 24 8 32 8C40 8 46 10 46 18H18Z" fill="currentColor" />
                                        <path d="M14 18H50V20C50 20 40 22 32 22C24 22 14 20 14 20Z" fill="currentColor" />
                                        <path d="M32 10L35 13L32 16L29 13Z" fill="#eab308" />
                                        <circle cx="32" cy="25" r="6" fill="currentColor" />
                                        <path d="M16 38C16 33 20 32 32 32C44 32 48 33 48 38V52H16V38Z" fill="currentColor" />
                                        <path d="M28 32L32 40L36 32Z" fill="#ffffff" />
                                        <path d="M31 35L33 35L33 48L31 48Z" fill="#1e4480" />
                                        <path d="M22 36L25 38L24 41L20 41L19 38Z" fill="#eab308" />
                                        <path d="M16 34H22" stroke="#eab308" strokeWidth="2.5" />
                                        <path d="M42 34H48" stroke="#eab308" strokeWidth="2.5" />
                                     </svg>
                                  </div>
                                  <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                     PORTARIA
                                  </span>
                                </div>

                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl">
                                     <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                        <path d="M4 42H60V54H4V42Z" fill="currentColor" />
                                        <line x1="8" y1="46" x2="56" y2="46" stroke="#1e4480" strokeWidth="2" />
                                        <circle cx="22" cy="22" r="5" fill="currentColor" />
                                        <path d="M17 18C15 21 16 25 22 25C28 25 29 21 27 18" stroke="currentColor" strokeWidth="2.5" />
                                        <path d="M12 36C12 30 15 28 22 28C29 28 32 30 32 36V42H12V36Z" fill="currentColor" />
                                        <circle cx="42" cy="22" r="5" fill="currentColor" />
                                        <path d="M37 20C37 15 47 15 47 20" stroke="currentColor" strokeWidth="2" />
                                        <path d="M32 36C32 30 35 28 42 28C49 28 52 30 52 36V42H32V36Z" fill="currentColor" />
                                        <path d="M26 38L30 32H34L38 38H26Z" fill="#cbd5e1" stroke="currentColor" strokeWidth="1.5" />
                                        <line x1="24" y1="40" x2="40" y2="40" stroke="currentColor" strokeWidth="2" />
                                     </svg>
                                  </div>
                                  <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                     RECEPÇÃO
                                  </span>
                               </div>

                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl">
                                     <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                        <circle cx="48" cy="20" r="8" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
                                        <path d="M48 10V12M48 28V30M38 20H40M56 20H58" stroke="currentColor" strokeWidth="2" />
                                        <circle cx="28" cy="18" r="6" fill="currentColor" />
                                        <path d="M22 15C22 13 26 11 31 11H36" stroke="currentColor" strokeWidth="2.5" />
                                        <path d="M16 30C16 26 19 25 28 25C37 25 40 26 40 30V48H16V30Z" fill="currentColor" />
                                        <path d="M38 32L48 28L48 40" stroke="currentColor" strokeWidth="3.5" />
                                        <path d="M46 20L50 24" stroke="currentColor" strokeWidth="3.5" />
                                        <circle cx="45" cy="19" r="3" stroke="currentColor" strokeWidth="2" fill="#1e4480" />
                                        <circle cx="51" cy="25" r="3" stroke="currentColor" strokeWidth="2" fill="#1e4480" />
                                        <rect x="20" y="29" width="4" height="6" rx="0.5" fill="#ffffff" />
                                     </svg>
                                  </div>
                                  <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                     MANUTENÇÃO
                                  </span>
                               </div>

                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-[#1e4480] text-white w-20 h-20 flex items-center justify-center rounded-full shadow-xl">
                                     <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-white">
                                        <path d="M14 20C14 20 22 12 32 12C42 12 50 20 50 20H14Z" fill="currentColor" stroke="currentColor" strokeWidth="1" />
                                        <ellipse cx="32" cy="20" rx="22" ry="3" fill="currentColor" />
                                        <circle cx="32" cy="26" r="5" fill="currentColor" />
                                        <path d="M18 36C18 32 21 31 32 31C43 31 46 32 46 36V50H18V36Z" fill="currentColor" />
                                        <path d="M24 31V50M40 31V50" stroke="#1e4480" strokeWidth="2.5" />
                                        <path d="M44 38C44 38 48 34 52 35C52 35 54 40 48 42" fill="currentColor" />
                                        <path d="M48 30C48 30 52 27 55 30C55 30 54 35 49 33" fill="currentColor" />
                                        <path d="M28 42H36L38 48H26L28 42Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" />
                                        <circle cx="32" cy="38" r="2" fill="#eab308" />
                                     </svg>
                                  </div>
                                  <span className="text-[#1e4480] text-[12px] font-black tracking-wider uppercase mt-2.5">
                                     JARDINAGEM
                                  </span>
                               </div>
                            </div>
                         </div>

                         <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                            <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">05</span>
                         </div>
                      </div>

                      {/* SLIDE 06 PRINT - SETORES ATENDIDOS */}
                      <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-[#1e4480] p-16 flex flex-col justify-between relative overflow-hidden h-[100vh] text-white">
                         <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                            <line x1="-50" y1="150" x2="350" y2="-250" stroke="#FFFFFF" strokeWidth="10" />
                            <line x1="600" y1="800" x2="1100" y2="300" stroke="#FFFFFF" strokeWidth="10" />
                         </svg>
                         
                         <div className="relative z-10 flex flex-col h-[calc(100%-30px)] justify-between text-white">
                            <div>
                               <h2 className="text-3xl font-black text-white uppercase tracking-tight leading-none mb-6">
                                  SETORES ATENDIDOS
                               </h2>

                               <div className="grid grid-cols-2 gap-12 mt-2">
                                  <div className="flex flex-col space-y-3">
                                     <div className="flex flex-col border-b border-white/20 pb-2">
                                        <div style={{ width: '48px', height: '4px', backgroundColor: 'white', marginBottom: '8px' }}></div>
                                        <div className="flex items-center justify-between gap-4">
                                           <span className="text-white text-[15px] font-black tracking-wide uppercase leading-tight">
                                              INDÚSTRIA
                                           </span>
                                           <div className="bg-white/10 p-2 rounded-xl text-white shrink-0 shadow-sm">
                                              <Factory size={22} className="stroke-[2.5]" />
                                           </div>
                                        </div>
                                     </div>
                                     <p className="text-white/90 text-[14px] font-semibold leading-relaxed mt-2 text-justify">
                                        Com processos minuciosos e detalhados, o setor industrial trouxe para o escopo da Silva Consultoria a capacidade de atender clientes de alta exigência. Possuímos qualidade técnica validada no mercado para atender as mais variadas necessidades da indústria.
                                     </p>
                                  </div>

                                  <div className="flex flex-col space-y-3 pl-2">
                                     <div className="flex flex-col border-b border-white/20 pb-2">
                                        <div style={{ width: '48px', height: '4px', backgroundColor: 'white', marginBottom: '8px' }}></div>
                                        <div className="flex items-center justify-between gap-4">
                                           <span className="text-white text-[15px] font-black tracking-wide uppercase leading-tight">
                                              VAREJO
                                           </span>
                                           <div className="bg-white/10 p-2 rounded-xl text-white shrink-0 shadow-sm">
                                              <Store size={22} className="stroke-[2.5]" />
                                           </div>
                                        </div>
                                     </div>
                                     <p className="text-white/90 text-[14px] font-semibold leading-relaxed mt-2 text-justify">
                                        Um dos setores com maior participação em nossa carteira de clientes, o varejo exigiu resiliência e trabalho árduo em busca de superar os desafios operacionais, que por fim, resultaram in constantes avaliações positivas de satisfação e controle dos indicadores de rotatividade e absenteísmo.
                                     </p>
                                  </div>
                               </div>
                            </div>

                            <div className="flex justify-around items-center w-full pt-4 mt-auto border-t border-white/20 relative z-20">
                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                     <Bus size={22} className="stroke-[2]" />
                                  </div>
                                  <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[100px] leading-tight">
                                     TRANSPORTE<br />E LOGÍSTICA
                                  </span>
                               </div>

                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                     <Building size={22} className="stroke-[2]" />
                                  </div>
                                  <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[110px] leading-tight">
                                     CONDOMÍNIOS<br />E EDIFÍCIOS
                                  </span>
                               </div>

                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                     <Hospital size={22} className="stroke-[2]" />
                                  </div>
                                  <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[100px] leading-tight">
                                     CLÍNICAS E<br />HOSPITAIS
                                  </span>
                               </div>

                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                     <ShoppingBag size={22} className="stroke-[2]" />
                                  </div>
                                  <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[100px] leading-tight">
                                     SHOPPING<br />CENTERS
                                  </span>
                               </div>

                               <div className="flex flex-col items-center justify-center">
                                  <div className="bg-white text-[#1e4480] shadow-xl w-14 h-14 flex items-center justify-center rounded-full">
                                     <GraduationCap size={22} className="stroke-[2]" />
                                  </div>
                                  <span className="text-white text-[11px] font-black tracking-wider uppercase mt-2.5 text-center max-w-[120px] leading-tight">
                                     ESTABELECIMENTOS<br />EDUCACIONAIS
                                  </span>
                               </div>
                            </div>
                         </div>

                         <div className="flex justify-between items-center border-t border-white/20 pt-4 mt-auto">
                            <span className="text-[9px] font-bold text-white/60 uppercase tracking-widest">www.smartbidhub.com.br</span>
                            <span className="text-[9px] font-black text-white/80 bg-white/10 px-2.5 py-0.5 rounded">06</span>
                         </div>
                      </div>

                      {/* {/* SLIDE 07 PRINT - PRINCIPAIS FERRAMENTAS */}
                      <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-white grid grid-cols-2 relative overflow-hidden h-[100vh] text-slate-800">
                         {/* Metade Esquerda (Branca) */}
                         <div className="col-span-1 bg-white p-16 flex flex-col justify-between relative h-full border-r border-slate-100">
                            {/* Stripes de fundo */}
                            <svg className="absolute top-0 left-0 w-64 h-64 pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                               <line x1="-50" y1="150" x2="150" y2="-50" stroke="#1e4480" strokeWidth="10" />
                               <line x1="-50" y1="200" x2="200" y2="-50" stroke="#1e4480" strokeWidth="6" />
                               <line x1="-50" y1="250" x2="250" y2="-50" stroke="#1e4480" strokeWidth="3" />
                            </svg>
                            
                            <div className="relative z-10 flex flex-col h-full justify-between">
                               <div>
                                  <h2 className="text-3xl font-black text-[#1e4480] uppercase tracking-tight leading-none mb-8">
                                     PRINCIPAIS<br />
                                     FERRAMENTAS
                                  </h2>
                               </div>
                               
                               <div className="space-y-6 my-auto">
                                  {/* Bitrix24 */}
                                  <div className="flex gap-4 items-start">
                                     <div className="bg-[#1e4480]/10 p-2 rounded-xl text-[#1e4480] shrink-0 mt-1">
                                        <Share2 size={20} className="stroke-[2.5]" />
                                     </div>
                                     <div className="space-y-1">
                                        <h3 className="text-[#1e4480] text-xs font-black tracking-wider uppercase">BITRIX24</h3>
                                        <p className="text-slate-500 text-[8.5px] font-semibold leading-relaxed">
                                           CRM, armazenamento de dados e documentos, gestão de resultados, planejamento estratégico.
                                        </p>
                                        <div className="pt-2 flex items-center gap-1 select-none">
                                           <span className="text-[#00A4E4] font-black text-sm tracking-tight">Bitrix</span>
                                           <span className="text-[#435560] font-black text-sm tracking-tight">24</span>
                                           <div className="w-3.5 h-3.5 rounded-full border-2 border-[#00A4E4] flex items-center justify-center text-[7px] text-[#00A4E4] font-black ml-0.5">L</div>
                                        </div>
                                     </div>
                                  </div>
                                  
                                  {/* Secullum */}
                                  <div className="flex gap-4 items-start">
                                     <div className="bg-[#1e4480]/10 p-2 rounded-xl text-[#1e4480] shrink-0 mt-1">
                                        <Clock size={20} className="stroke-[2.5]" />
                                     </div>
                                     <div className="space-y-1">
                                        <h3 className="text-[#1e4480] text-xs font-black tracking-wider uppercase">SECULLUM</h3>
                                        <p className="text-slate-500 text-[8.5px] font-semibold leading-relaxed">
                                           Controle de ponto digital, envio e assinatura de holerites e documentos administrativos, controle e gestão de turnover.
                                        </p>
                                        <div className="pt-2 flex flex-col select-none">
                                           <div className="flex items-center gap-1">
                                              <Award size={14} className="text-amber-500 shrink-0" />
                                              <span className="text-slate-700 font-black text-xs tracking-tight lowercase">secullum</span>
                                           </div>
                                           <span className="text-slate-400 text-[7px] font-bold pl-5 leading-none">Ser fácil para ser humano.</span>
                                        </div>
                                     </div>
                                  </div>
                               </div>
                               
                               <div className="pt-4 border-t border-slate-100 flex items-center text-slate-400 text-[9px] font-bold uppercase tracking-widest">
                                  <span>www.smartbidhub.com.br</span>
                                </div>
                            </div>
                         </div>
                         
                         {/* Metade Direita (Azul) */}
                         <div className="col-span-1 bg-[#1e4480] p-16 flex flex-col justify-between relative h-full text-white">
                            {/* Stripes de fundo */}
                            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                               <line x1="150" y1="400" x2="400" y2="150" stroke="#FFFFFF" strokeWidth="10" />
                               <line x1="200" y1="400" x2="450" y2="150" stroke="#FFFFFF" strokeWidth="6" />
                               <line x1="250" y1="400" x2="500" y2="150" stroke="#FFFFFF" strokeWidth="3" />
                            </svg>
                            
                            <div className="relative z-10 flex flex-col h-full justify-between">
                               <div className="h-12"></div>
                               
                               <div className="space-y-4 my-auto">
                                  {/* Nexus Operacional (IA Core - Destaque Principal) */}
                                  <div className="flex gap-4 items-start border-b border-white/10 pb-3">
                                     <div className="bg-emerald-500/20 p-2 rounded-xl text-emerald-400 shrink-0 mt-1 border border-emerald-500/30">
                                        <Cpu size={20} className="stroke-[2.5] animate-pulse" />
                                     </div>
                                     <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                           <h3 className="text-white text-xs font-black tracking-wider uppercase">NEXUS OPERACIONAL</h3>
                                           <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[7px] px-1.5 py-0.5 rounded-full font-black tracking-widest uppercase">IA CORE</span>
                                        </div>
                                        <p className="text-white/80 text-[8px] font-semibold leading-relaxed">
                                           Mesa de operação inteligente baseada em IA, otimizando agendamentos de frotas, distribuição de escalas e monitoramento de services em tempo real.
                                        </p>
                                        <div className="pt-1 flex items-center gap-1 select-none">
                                           <span className="text-emerald-400 font-black text-xs tracking-tight">Nexus</span>
                                           <span className="text-white font-extrabold text-xs tracking-tight">Operacional</span>
                                        </div>
                                     </div>
                                  </div>
                                  
                                  {/* Onvio */}
                                  <div className="flex gap-4 items-start">
                                     <div className="bg-white/10 p-2 rounded-xl text-white shrink-0 mt-1">
                                        <User size={20} className="stroke-[2.5]" />
                                     </div>
                                     <div className="space-y-1">
                                        <h3 className="text-white text-xs font-black tracking-wider uppercase">ONVIO</h3>
                                        <p className="text-white/80 text-[8.5px] font-semibold leading-relaxed">
                                           Registro e gestão de documentação de funcionários.
                                        </p>
                                        <div className="pt-1.5 flex flex-col select-none">
                                           <span className="text-orange-400/80 text-[6px] font-extrabold tracking-widest uppercase">THOMSON REUTERS</span>
                                           <span className="text-orange-500 font-black text-sm tracking-tight leading-none mt-0.5">ONVIO</span>
                                        </div>
                                     </div>
                                  </div>
                                  
                                  {/* Check-List Fácil */}
                                  <div className="flex gap-4 items-start">
                                     <div className="bg-white/10 p-2 rounded-xl text-white shrink-0 mt-1">
                                        <Smartphone size={20} className="stroke-[2.5]" />
                                     </div>
                                     <div className="space-y-1">
                                        <h3 className="text-white text-xs font-black tracking-wider uppercase">CHECK-LIST FÁCIL</h3>
                                        <p className="text-white/80 text-[8.5px] font-semibold leading-relaxed">
                                           Plataforma digital de desenvolvimento e gestão de processos internos com registro fotográfico, SLA's etc.
                                        </p>
                                        <div className="pt-1.5 flex items-center gap-1 select-none text-[#10B981]">
                                           <span className="text-sm font-black tracking-tight flex items-center gap-1">✔ checklistfácil</span>
                                        </div>
                                     </div>
                                  </div>
                               </div>
                               
                               <div className="pt-4 border-t border-white/20 flex justify-between items-center text-white/60 text-[9px] font-bold">
                                  <span className="uppercase tracking-widest">www.smartbidhub.com.br</span>
                                  <span className="text-white/80 bg-white/10 px-2.5 py-0.5 rounded font-black">07</span>
                               </div>
                            </div>
                         </div>
                      </div>

{/* SLIDE 08 PRINT - OBJETO E ESCOPO TÉCNICO */}
                       <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-white p-16 flex flex-col justify-between relative overflow-hidden h-[100vh] text-slate-800">
                          {/* Linhas diagonais decorativas da marca */}
                          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                             <line x1="-50" y1="150" x2="350" y2="-250" stroke="#1e4480" strokeWidth="10" />
                             <line x1="-50" y1="200" x2="400" y2="-250" stroke="#1e4480" strokeWidth="6" />
                             <line x1="-50" y1="250" x2="450" y2="-250" stroke="#1e4480" strokeWidth="3" />
                             
                             <line x1="600" y1="800" x2="1100" y2="300" stroke="#1e4480" strokeWidth="10" />
                             <line x1="650" y1="800" x2="1150" y2="300" stroke="#1e4480" strokeWidth="6" />
                             <line x1="700" y1="800" x2="1200" y2="300" stroke="#1e4480" strokeWidth="3" />
                          </svg>

                          <div className="relative z-10 flex flex-col h-full justify-between">
                             {/* Header */}
                             <div className="flex justify-between items-start pb-4 border-b border-slate-100">
                                <h2 className="text-3xl font-black text-[#1e4480] tracking-tight leading-none uppercase">
                                   OBJETO & ESCOPO TÉCNICO
                                </h2>
                                <img 
                                   src={companyLogo} 
                                   alt="Silva Consultoria Logo" 
                                   className="max-h-10 w-auto object-contain"
                                />
                             </div>

                             {/* Content Area */}
                             <div className="my-auto w-full max-w-5xl mx-auto">
                                {proposta.cliente.hasEscopoTecnico ? (
                                   <div className="grid grid-cols-2 gap-12 items-stretch">
                                      {/* Left: Objeto da Proposta */}
                                      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 shadow-sm flex flex-col justify-between">
                                         <div>
                                            <span className="text-[12px] font-black text-[#1e4480] uppercase tracking-widest block mb-3">01. OBJETO DA PROPOSTA</span>
                                            <RichTextDisplay
                                               content={proposta.cliente.objetoProposta}
                                               fallback={proposta.cliente.tipoServicos || 'Prestação de serviços especializados de limpeza, conservação e facilities.'}
                                               className="text-sm font-semibold leading-relaxed text-slate-700"
                                            />
                                         </div>
                                      </div>

                                      {/* Right: Escopo Técnico */}
                                      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 shadow-sm flex flex-col justify-between">
                                         <div>
                                            <span className="text-[12px] font-black text-[#1e4480] uppercase tracking-widest block mb-3">02. ESCOPO TÉCNICO</span>
                                            <RichTextDisplay
                                               content={proposta.cliente.escopoTecnico}
                                               fallback="Detalhamento das atividades operacionais conforme solicitação e cronograma alinhado."
                                               className="text-sm font-semibold leading-relaxed text-slate-700 overflow-y-auto max-h-[220px]"
                                            />
                                         </div>
                                      </div>
                                   </div>
                                ) : (
                                   <div className="max-w-3xl mx-auto bg-slate-50 border border-slate-200/80 rounded-2xl p-10 text-center shadow-sm">
                                      <span className="text-[12px] font-black text-[#1e4480] uppercase tracking-widest block mb-4">OBJETO DA PROPOSTA</span>
                                      <RichTextDisplay
                                         content={proposta.cliente.objetoProposta}
                                         fallback={proposta.cliente.tipoServicos || 'Prestação de serviços especializados de limpeza, conservação e facilities.'}
                                         className="text-base font-bold leading-relaxed text-slate-700"
                                      />
                                   </div>
                                )}
                             </div>

                             {/* Footer */}
                             <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto text-slate-400 text-[9px] font-bold">
                                <span className="uppercase tracking-widest">www.smartbidhub.com.br</span>
                                <span className="text-[#1e4480] bg-slate-100 px-2.5 py-0.5 rounded font-black">08</span>
                             </div>
                          </div>
                       </div>

                       
                      <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-white p-16 flex flex-col justify-between relative overflow-hidden h-[100vh] text-slate-800">
                         <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" xmlns="http://www.w3.org/2000/svg">
                            <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                            <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                         </svg>

                         <div className="flex flex-col justify-between h-full relative z-10 w-full">
                            <div className="flex justify-between items-center w-full pb-4 border-b border-slate-100">
                               <div className="flex flex-col">
                                  <span className="text-[#1e4480] text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                  <h2 className="text-xl font-black text-[#1e4480] uppercase tracking-tight">QUADRO DE EQUIPE EFETIVO</h2>
                               </div>
                               <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                            </div>

                            <div className="my-auto w-full max-w-4xl mx-auto grid grid-cols-12 gap-8 items-stretch">
                               <div className="col-span-8 bg-white rounded-2xl border border-slate-150 shadow-lg overflow-hidden flex flex-col">
                                  <div className="bg-[#1e4480] text-center py-3">
                                     <h3 className="text-white text-xs font-black tracking-widest uppercase">{proposta.cliente.quadroEfetivoSubtitulo || 'Quadro efetivo - Opções'}</h3>
                                  </div>
                                  <div className="flex-1">
                                     <table className="w-full text-left border-collapse">
                                        <thead>
                                           <tr className="bg-slate-50 text-[#1e4480] text-[10px] font-black uppercase tracking-wider border-b border-slate-200">
                                              <th className="px-5 py-3">Função</th>
                                              <th className="px-5 py-3 text-center w-24">Qtd.</th>
                                              <th className="px-5 py-3 text-center w-28">Escala</th>
                                              <th className="px-5 py-3 text-center w-36">Horário</th>
                                           </tr>
                                        </thead>
                                        <tbody>
                                           {proposta.equipe && proposta.equipe.length > 0 ? (
                                              proposta.equipe.map((p: any, idx: number) => (
                                                 <tr key={p.id || idx} className={`border-b border-slate-100 text-[10px] font-bold text-slate-700 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                                                    <td className="px-5 py-3.5 font-black text-slate-800">{p.nomeCargo || "Selecione a Função"}</td>
                                                    <td className="px-5 py-3.5 text-center font-black text-[#1e4480]">{(p.tipoItem === 'SPOT' ? p.quantidadeDemanda || 0 : p.quantidade || 0).toFixed(2).replace('.', ',')}</td>
                                                    <td className="px-5 py-3.5 text-center">{p.escala || "A definir"}</td>
                                                    <td className="px-5 py-3.5 text-center font-semibold text-slate-500">
                                                       {p.parametrosPosto?.horarioInicio && p.parametrosPosto?.horarioFim 
                                                          ? `${p.parametrosPosto.horarioInicio} às ${p.parametrosPosto.horarioFim}` 
                                                          : '08:00 às 17:00'}
                                                    </td>
                                                 </tr>
                                              ))
                                           ) : (
                                              <tr className="border-b border-slate-100 text-[10px] font-semibold text-slate-400 italic">
                                                 <td colSpan={4} className="px-5 py-8 text-center bg-slate-50/10">Nenhum posto de trabalho inserido.</td>
                                              </tr>
                                           )}
                                        </tbody>
                                     </table>
                                  </div>
                               </div>

                               <div className="col-span-4 flex flex-col justify-center">
                                  <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-6 shadow-xs space-y-4">
                                     <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                                        <div className="w-2 h-4 bg-[#1e4480] rounded-full shrink-0"></div>
                                        <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Diretrizes Operacionais</h4>
                                     </div>
                                     <div className="space-y-3">
                                        {(() => {
                                           const clausulas = proposta.cliente.quadroEfetivoClausulas || [
                                              proposta.cliente.quadroEfetivoClausula1 || 'Em casos de trabalho em feriados ou necessidades de jornada fora do escopo o funcionário deverá ter duas folgas compensatórias em sequência;',
                                              proposta.cliente.quadroEfetivoClausula2 || 'Para reduções no efetivo prazo de 30 (trinta) dias;',
                                              proposta.cliente.quadroEfetivoClausula3 || 'Intervalo para jornadas acima de 6h diárias de no mínimo 60 minutos, entre 4h a 6h o intervalo será de 15 minutos (CLT).'
                                           ];
                                           return clausulas.map((c: string, cIdx: number) => (
                                              <div key={cIdx} className="flex items-start gap-2.5">
                                                 <svg className="w-4 h-4 text-[#1e4480] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
                                                 </svg>
                                                 <p className="text-slate-600 text-[8.5px] font-semibold leading-relaxed">{c}</p>
                                              </div>
                                           ));
                                        })()}
                                     </div>
                                  </div>
                               </div>
                            </div>

                            <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                               <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                               <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">09</span>
                            </div>
                         </div>
                      </div>

                      {/* SLIDE 10 PRINT - ITENS INCLUSOS E EXCLUSÍDOS */}
                      <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-white p-16 flex flex-col justify-between relative overflow-hidden h-[100vh] text-slate-800">
                         <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" xmlns="http://www.w3.org/2000/svg">
                            <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                            <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                         </svg>

                         <div className="relative z-10 flex flex-col h-full justify-between">
                            <div className="flex justify-between items-center w-full pb-4 border-b border-slate-100">
                               <div className="flex flex-col">
                                  <span className="text-[#1e4480] text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                  <h2 className="text-xl font-black text-[#1e4480] uppercase tracking-tight">ITENS INCLUSOS E EXCLUSÍDOS</h2>
                               </div>
                               <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                            </div>

                            <div className="my-auto w-full max-w-4xl mx-auto">
                               <div className="w-full bg-white rounded-2xl border border-slate-150 shadow-lg overflow-hidden">
                                  <table className="w-full text-left border-collapse">
                                     <thead>
                                        <tr className="bg-[#1e4480] text-white text-[10px] font-black uppercase tracking-wider border-b border-slate-200">
                                           <th className="px-6 py-3.5 w-32">Item</th>
                                           <th className="px-6 py-3.5">Descrição</th>
                                           <th className="px-6 py-3.5 text-center w-40">Status</th>
                                        </tr>
                                     </thead>
                                     <tbody>
                                        {(proposta.itensInclusosExcluidos || []).map((p: any, idx: number) => (
                                           <tr key={p.id || idx} className={`border-b border-slate-100 text-[10px] font-bold text-slate-700 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                                              <td className="px-6 py-3.5 font-black text-slate-500">{String(idx + 1).padStart(2, '0')}</td>
                                              <td className="px-6 py-3.5 font-semibold text-slate-800 leading-normal">{p.descricao}</td>
                                              <td className="px-6 py-3.5 text-center">
                                                 {p.incluso ? (
                                                    <div className="w-7 h-7 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto shadow-xs">
                                                       <svg className="w-4 h-4 stroke-[3.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"></path>
                                                       </svg>
                                                    </div>
                                                 ) : (
                                                    <div className="w-7 h-7 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-400 mx-auto opacity-90 shadow-xs">
                                                       <svg className="w-3.5 h-3.5 stroke-[3]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"></path>
                                                       </svg>
                                                    </div>
                                                 )}
                                              </td>
                                           </tr>
                                        ))}
                                     </tbody>
                                  </table>
                               </div>
                            </div>

                            <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                               <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                               <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">10</span>
                            </div>
                         </div>
                      </div>

                      {/* SLIDE 11 PRINT - RESUMO DA PROPOSTA */}
                      {(() => {
                         const fc = formatCurrency;
                         const divisorTributos = resultado?.divisor || 1;
                         const txAdm = (proposta.premissas.taxaAdm || 0) / 100;
                         const txLucro = (proposta.premissas.margemLucro || 0) / 100;
                         
                         const applyCascata = (custo: any) => {
                           const cD = Number(custo) || 0;
                           const comAdm = cD * (1 + txAdm);
                           const comLucro = comAdm * (1 + txLucro);
                           return divisorTributos > 0 ? (comLucro / divisorTributos) : comLucro;
                         };

                         const maoDeObraSubtotal = resultado?.items?.reduce((acc: any, i: any) => acc + (i.precoVenda || 0), 0) || 0;
                         const insumosSubtotal = applyCascata(
                           Number(proposta.insumos.materiais || 0) + 
                           Number(proposta.insumos.maquinas || 0) + 
                           Number(proposta.insumos.descartaveis || 0) + 
                           Number(proposta.insumos.servicos || 0)
                         );

                         const renderInsumoRow = (label: string, value: number) => {
                            const isZero = value === 0;
                            return (
                               <tr key={label} className={`border-b border-slate-100 ${isZero ? 'opacity-40 text-slate-400 bg-slate-50/10' : 'text-slate-700 font-bold'}`}>
                                  <td className="py-3 px-4 font-semibold">{label}</td>
                                  <td className={`py-3 px-4 text-right font-black ${isZero ? 'text-slate-300' : 'text-slate-800'}`}>
                                     {isZero ? '-' : fc(value)}
                                  </td>
                               </tr>
                            );
                         };

                         return (
                            <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-white p-16 flex flex-col justify-between relative overflow-hidden h-[100vh] text-slate-800">
                               <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" xmlns="http://www.w3.org/2000/svg">
                                  <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                                  <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                               </svg>

                               <div className="relative z-10 flex flex-col h-full justify-between">
                                  <div className="flex justify-between items-center w-full pb-4 border-b border-slate-100">
                                     <div className="flex flex-col">
                                        <span className="text-[#1e4480] text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                        <h2 className="text-xl font-black text-[#1e4480] uppercase tracking-tight">RESUMO DA PROPOSTA COMERCIAL</h2>
                                     </div>
                                     <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                                  </div>

                                  <div className="my-auto w-full max-w-4xl mx-auto grid grid-cols-12 gap-8 items-stretch">
                                     <div className="col-span-7 bg-white rounded-2xl border border-slate-150 shadow-lg overflow-hidden flex flex-col justify-between">
                                        <table className="w-full text-left border-collapse text-[10px]">
                                           <thead>
                                              <tr className="bg-[#1e4480] text-white text-[10px] font-black uppercase tracking-wider border-b border-slate-200">
                                                 <th className="py-3.5 px-4">Grupo de Custo</th>
                                                 <th className="py-3.5 px-4 text-right">Valor Mensal</th>
                                              </tr>
                                           </thead>
                                           <tbody>
                                              <tr className="border-b border-slate-100 text-slate-700 font-bold">
                                                 <td className="py-3.5 px-4 font-black">Mão de Obra Efetiva (Postos)</td>
                                                 <td className="py-3.5 px-4 text-right font-black text-[#1e4480]">{fc(maoDeObraSubtotal)}</td>
                                              </tr>
                                              {renderInsumoRow('Materiais e Equipamentos', applyCascata(Number(proposta.insumos.materiais || 0) + Number(proposta.insumos.maquinas || 0)))}
                                              {renderInsumoRow('Descartáveis e Higiene', applyCascata(Number(proposta.insumos.descartaveis || 0)))}
                                              {renderInsumoRow('Outros Serviços / Operações', applyCascata(Number(proposta.insumos.servicos || 0)))}
                                           </tbody>
                                        </table>
                                        
                                        <div className="bg-slate-50 border-t border-slate-150 p-4 flex justify-between items-center mt-auto">
                                           <span className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Valor Total Mensal Proposto</span>
                                           <span className="text-lg font-black text-[#1b4d3e] bg-emerald-50 border border-emerald-250 px-4 py-1.5 rounded-xl shadow-xs">
                                              {fc(maoDeObraSubtotal + insumosSubtotal)}
                                           </span>
                                        </div>
                                     </div>

                                     <div className="col-span-5 flex flex-col justify-center">
                                        <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-6 shadow-xs space-y-4">
                                           <div className="flex items-center gap-2 border-b border-slate-255 pb-2">
                                              <div className="w-2 h-4 bg-[#1e4480] rounded-full shrink-0"></div>
                                              <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Premissas do Investimento</h4>
                                           </div>
                                           <div className="space-y-3.5">
                                              <div className="flex items-start gap-2.5">
                                                 <svg className="w-4 h-4 text-[#1e4480] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                                 </svg>
                                                 <p className="text-slate-600 text-[8.5px] font-semibold leading-relaxed">Os valores propostos contemplam todos os encargos sociais, tributos (PIS, COFINS, ISS), taxas de administração e insumos descritos na proposta;</p>
                                              </div>
                                              <div className="flex items-start gap-2.5">
                                                 <svg className="w-4 h-4 text-[#1e4480] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                                 </svg>
                                                 <p className="text-slate-600 text-[8.5px] font-semibold leading-relaxed">Faturamento mensal com vencimento a ser pactuado nas condições gerais da contratação, emitido após a prestação dos serviços.</p>
                                              </div>
                                           </div>
                                        </div>
                                     </div>
                                  </div>

                                  <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                                     <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                                     <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded">11</span>
                                  </div>
                               </div>
                            </div>
                         );
                      })()}

                      {/* SLIDE 12 PRINT - CONDIÇÕES DA PROPOSTA */}
                      <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-white p-16 flex flex-col justify-between relative overflow-hidden h-[100vh] text-slate-800">
                         <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" xmlns="http://www.w3.org/2000/svg">
                            <line x1="-100" y1="100" x2="400" y2="-400" stroke="#F1F5F9" strokeWidth="18" />
                            <line x1="500" y1="900" x2="1200" y2="200" stroke="#F1F5F9" strokeWidth="18" />
                         </svg>

                         <div className="relative z-10 flex flex-col h-full justify-between">
                            <div className="flex justify-between items-center w-full pb-4 border-b border-slate-100">
                               <div className="flex flex-col">
                                  <span className="text-[#1e4480] text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                  <h2 className="text-xl font-black text-[#1e4480] uppercase tracking-tight">CONDIÇÕES GERAIS DA PROPOSTA</h2>
                               </div>
                               <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                            </div>

                            
                                   {(() => {
                                      const condsColab = [
                                         proposta.cliente?.condicaoColaboradores1 || "Vale alimentação de R$900,00;",
                                         proposta.cliente?.condicaoColaboradores2 || "Cesta trimestral de assiduidade;",
                                         proposta.cliente?.condicaoColaboradores3 || "2 Vales transporte por dia."
                                      ].filter(Boolean);

                                      const condsCli = [
                                         proposta.cliente?.condicaoCliente1 || "Faturamento dos serviços aos dias 15 ou 30 de cada mês com vencimento nos próximos 15 dias;",
                                         proposta.cliente?.condicaoCliente2 || "Reajuste anual, automático e equivalente ao dissídio da categoria (SIEMACO) todo mês fevereiro de cada ano subsequente;",
                                         proposta.cliente?.condicaoCliente3 || "Próximo reajuste Fevereiro/2026."
                                      ].filter(Boolean);

                                      return (
                                         <div className="my-auto w-full max-w-4xl mx-auto grid grid-cols-2 gap-x-8 gap-y-4">
                                            <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-5 shadow-xs space-y-3">
                                               <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                                                  <Calendar size={16} className="text-[#1e4480]" />
                                                  <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Prazos e Validade</h4>
                                               </div>
                                               <div className="space-y-2">
                                                  <div className="flex justify-between items-center text-[10px] border-b border-slate-100/50 pb-1.5">
                                                     <span className="text-slate-500 font-bold">Validade da Proposta:</span>
                                                     <span className="text-slate-800 font-black">{proposta.condicoes?.validadeProposta || "15 (quinze) dias"}</span>
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] border-b border-slate-100/50 pb-1.5">
                                                     <span className="text-slate-500 font-bold">Prazo de Início dos Serviços:</span>
                                                     <span className="text-slate-800 font-black">{proposta.condicoes?.prazoInicio || "20 (vinte) dias"}</span>
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] pb-0.5">
                                                     <span className="text-slate-500 font-bold">Vigência Contratual Mínima:</span>
                                                     <span className="text-slate-800 font-black">{proposta.condicoes?.vigenciaContratual || "12 (doze) meses"}</span>
                                                  </div>
                                               </div>
                                            </div>

                                            <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-5 shadow-xs space-y-3">
                                               <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                                                  <CreditCard size={16} className="text-[#1e4480]" />
                                                  <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Faturamento e Reajuste</h4>
                                               </div>
                                               <div className="space-y-2">
                                                  <div className="flex justify-between items-center text-[10px] border-b border-slate-100/50 pb-1.5">
                                                     <span className="text-slate-500 font-bold">Prazo de Pagamento:</span>
                                                     <span className="text-slate-800 font-black">{proposta.condicoes?.prazoPagamento || "30 dias líquido"}</span>
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] border-b border-slate-100/50 pb-1.5">
                                                     <span className="text-slate-500 font-bold">Base de Reajuste Anual:</span>
                                                     <span className="text-slate-800 font-black">{proposta.condicoes?.baseReajuste || "Convenção Coletiva (CCT) / IPCA"}</span>
                                                  </div>
                                                  <div className="flex justify-between items-center text-[10px] pb-0.5">
                                                     <span className="text-slate-500 font-bold">Garantias e Seguros:</span>
                                                     <span className="text-[#1b4d3e] font-black uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-150 text-[9px]">Inclusos e Ativos</span>
                                                  </div>
                                               </div>
                                            </div>

                                            <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-5 shadow-xs space-y-3">
                                               <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                                                  <UserCheck size={16} className="text-[#1e4480]" />
                                                  <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Condições dos Colaboradores</h4>
                                               </div>
                                               <div className="space-y-1">
                                                  {condsColab.map((cond, idx) => (
                                                     <div key={idx} className="text-slate-700 font-semibold text-[9.5px] leading-normal pl-1.5 relative before:content-['•'] before:absolute before:left-0 before:text-[#1b4d3e]">
                                                        {cond}
                                                     </div>
                                                  ))}
                                               </div>
                                            </div>

                                            <div className="bg-slate-50/70 border border-slate-150 rounded-2xl p-5 shadow-xs space-y-3">
                                               <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                                                  <Briefcase size={16} className="text-[#1e4480]" />
                                                  <h4 className="text-[10px] font-black text-[#1e4480] uppercase tracking-wider">Condições para o Cliente</h4>
                                               </div>
                                               <div className="space-y-1">
                                                  {condsCli.map((cond, idx) => (
                                                     <div key={idx} className="text-slate-700 font-semibold text-[9.5px] leading-normal pl-1.5 relative before:content-['•'] before:absolute before:left-0 before:text-[#1b4d3e]">
                                                        {cond}
                                                     </div>
                                                  ))}
                                               </div>
                                            </div>
                                         </div>
                                      );
                                   })()}
                            <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-auto">
                               <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">www.smartbidhub.com.br</span>
                               <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded font-black">12</span>
                            </div>
                         </div>
                      </div>

                      {/* SLIDE 13 PRINT - ACEITE */}
                      <div className="print-slide w-full aspect-[16/9] border border-slate-200 bg-[#1e4480] p-16 flex flex-col justify-between relative overflow-hidden h-[100vh] text-white">
                         <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                            <line x1="-50" y1="150" x2="350" y2="-250" stroke="#FFFFFF" strokeWidth="10" />
                            <line x1="600" y1="800" x2="1100" y2="300" stroke="#FFFFFF" strokeWidth="10" />
                         </svg>

                         <div className="relative z-10 flex flex-col h-full justify-between">
                            <div className="flex justify-between items-center w-full pb-4 border-b border-white/20">
                               <div className="flex flex-col">
                                  <span className="text-white/70 text-[10px] font-black tracking-[0.2em] uppercase">SILVA CONSULTORIA</span>
                                  <h2 className="text-xl font-black text-white uppercase tracking-tight">TERMO DE ACEITE E CONTRATAÇÃO</h2>
                               </div>
                               <img src={companyLogo} alt="Silva Logo" className="max-h-10 w-auto object-contain" />
                            </div>

                            <div className="my-auto w-full max-w-4xl mx-auto grid grid-cols-12 gap-8 items-center text-white">
                               <div className="col-span-6 space-y-4">
                                  <h3 className="text-lg font-black tracking-tight leading-snug">Estamos prontos para iniciar a nossa parceria de sucesso!</h3>
                                  <div className="text-white/80 text-[10px] leading-relaxed space-y-2 font-semibold text-justify">
                                     <p>Ao assinar este termo de aceite, o <strong className="text-white font-extrabold">{proposta.cliente.cliente || "Erasto Gaertner"}</strong> manifesta sua concordância com os valores descritos, premissas de investimento e condições comerciais apresentadas nesta proposta comercial.</p>
                                     <p>Este documento servirá como base oficial para a elaboração do instrumento jurídico definitivo (Contrato de Prestação de Serviços) entre as partes.</p>
                                  </div>
                                  <div className="bg-white/5 border border-white/10 rounded-xl p-3 mt-3.5 space-y-2 text-[9px] font-semibold text-white/90">
                                     <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                        <div className="flex flex-col">
                                           <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">Razão Social</span>
                                           <span className="truncate text-white font-bold">{proposta.cliente.razaoSocial || proposta.cliente.cliente || "Não informada"}</span>
                                        </div>
                                        <div className="flex flex-col">
                                           <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">CNPJ</span>
                                           <span className="text-white font-bold">{proposta.cliente.cnpj || "Não informado"}</span>
                                        </div>
                                        <div className="flex flex-col">
                                           <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">Data de Início</span>
                                           <span className="text-white font-bold">{proposta.cliente.dataInicio || "A definir"}</span>
                                        </div>
                                        <div className="flex flex-col">
                                           <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">Data de Vencimento</span>
                                           <span className="text-white font-bold">{proposta.cliente.dataVencimento || "A definir"}</span>
                                        </div>
                                        <div className="flex flex-col col-span-2">
                                           <span className="text-[7.5px] font-black text-white/55 uppercase tracking-wider">Cargo do Contato / Representante</span>
                                           <span className="truncate text-white font-bold">{proposta.cliente.contatoCargo || "Representante Legal"}</span>
                                        </div>
                                     </div>
                                  </div>
                               </div>

                               <div className="col-span-6 grid grid-cols-2 gap-4">
                                  <div className="bg-white/10 rounded-2xl p-5 border border-white/15 shadow-md flex flex-col justify-between h-40">
                                     <div className="flex flex-col">
                                        <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white/90">CONTRATANTE</span>
                                        <span className="text-[8.5px] text-white/70 font-semibold mt-1 truncate">{proposta.cliente.cliente || "Erasto Gaertner"}</span>
                                     </div>
                                     <div className="border-t border-white/30 pt-3 mt-auto flex flex-col text-center">
                                        <div className="h-6 w-full mb-1"></div>
                                        <span className="text-[9px] font-black text-white">Assinatura / Carimbo</span>
                                        <span className="text-[8px] text-white/50 font-bold uppercase mt-0.5">Representante Legal</span>
                                     </div>
                                  </div>

                                  <div className="bg-white/10 rounded-2xl p-5 border border-white/15 shadow-md flex flex-col justify-between h-40">
                                     <div className="flex flex-col">
                                        <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white/90">CONTRATADA</span>
                                        <span className="text-[8.5px] text-white/70 font-semibold mt-1 truncate">Silva Consultoria Empresarial LTDA</span>
                                     </div>
                                     <div className="border-t border-white/30 pt-3 mt-auto flex flex-col text-center">
                                        <div className="h-6 w-full mb-1 flex items-center justify-center">
                                           <span className="text-[8px] text-emerald-300 font-extrabold tracking-wider bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/35 uppercase select-none">Assinado Digitalmente</span>
                                        </div>
                                        <span className="text-[9px] font-black text-white">{proposta.cliente.vendedorNome || "Ádamo Quadros"}</span>
                                        <span className="text-[8px] text-white/50 font-bold uppercase mt-0.5">{proposta.cliente.vendedorCargo || "Novos Negócios"}</span>
                                     </div>
                                  </div>
                               </div>
                            </div>

                            <div className="flex justify-between items-center border-t border-white/20 pt-4 mt-auto">
                               <span className="text-[9px] font-bold text-white/70 uppercase tracking-widest">www.smartbidhub.com.br</span>
                               <span className="text-[9px] font-black text-white bg-white/10 px-2.5 py-0.5 rounded">13</span>
                            </div>
                         </div>
                      </div>

                   </div>

      </main>
    </div>

    {/* COMPONENTE DE EXPORTAÇÃO E IMPRESSÃO DO FPV EM PDF (FORA DO CONTAINER DO APP) */}
    {fpvExportMode && (
      <FpvPdfDocument
        mode={fpvExportMode}
        proposta={proposta}
        resultado={resultado}
        empresaEmissora={empresasEmissoras.find((e: any) => e.id === selectedEmpresaId)}
        companyLogo={companyLogo}
        companyName={companyName}
        escalasDb={escalasDb}
      />
    )}
  </>
  );
}

export default function NovaPropostaPage() {
  return (
    <Suspense fallback={<div>Carregando...</div>}>
      <PropostaEditor />
    </Suspense>
  );
}
