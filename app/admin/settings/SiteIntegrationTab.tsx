'use client';

import React, { useEffect, useState } from 'react';
import {
  Globe,
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Save,
  ShieldCheck,
  Bell,
  Users,
  ExternalLink,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import {
  getSiteIntegrationSettings,
  saveSiteIntegrationSettings,
  rotateSiteIntegrationToken,
  revokeSiteIntegrationToken,
  anonymizeSiteLeadLgpd,
} from './site-integration-actions';

export default function SiteIntegrationTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rotatingKind, setRotatingKind] = useState<'inbound' | 'conversions' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const [active, setActive] = useState(true);
  const [hasInboundToken, setHasInboundToken] = useState(false);
  const [inboundTokenHint, setInboundTokenHint] = useState<string | null>(null);
  const [inboundTokenUpdatedAt, setInboundTokenUpdatedAt] = useState<string | null>(null);
  const [newlyGeneratedInboundToken, setNewlyGeneratedInboundToken] = useState<string | null>(null);

  const [hasConversionsToken, setHasConversionsToken] = useState(false);
  const [conversionsTokenHint, setConversionsTokenHint] = useState<string | null>(null);
  const [conversionsTokenUpdatedAt, setConversionsTokenUpdatedAt] = useState<string | null>(null);
  const [newlyGeneratedConversionsToken, setNewlyGeneratedConversionsToken] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [pipelines, setPipelines] = useState<
    { id: string; nome: string; stages: { id: string; nome: string; ordem: number }[] }[]
  >([]);
  const [users, setUsers] = useState<
    { id: string; nome: string; email: string; celular: string | null; role: string }[]
  >([]);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);

  const [pipelineId, setPipelineId] = useState('');
  const [stageId, setStageId] = useState('');
  const [assignMode, setAssignMode] = useState<'FIXED' | 'ROUND_ROBIN'>('FIXED');
  const [assignedUserId, setAssignedUserId] = useState('');
  const [roundRobinUserIds, setRoundRobinUserIds] = useState<string[]>([]);
  const [notifyEmails, setNotifyEmails] = useState('');
  const [notifyWhatsappPhones, setNotifyWhatsappPhones] = useState('');
  const [notifyAssignedWhatsapp, setNotifyAssignedWhatsapp] = useState(true);

  const inboundUrl = 'https://www.smartbidhub.com.br/api/integracoes/site/leads';
  const conversionsUrl = 'https://www.smartbidhub.com.br/api/integracoes/site/conversoes';

  const loadAll = async () => {
    setLoading(true);
    const res = await getSiteIntegrationSettings();
    if (res.success && res.config) {
      setActive(res.config.active);
      setHasInboundToken(res.config.hasInboundToken);
      setInboundTokenHint(res.config.inboundTokenHint);
      setInboundTokenUpdatedAt(res.config.inboundTokenUpdatedAt);
      setHasConversionsToken(res.config.hasConversionsToken);
      setConversionsTokenHint(res.config.conversionsTokenHint);
      setConversionsTokenUpdatedAt(res.config.conversionsTokenUpdatedAt);
      setPipelines(res.pipelines || []);
      setUsers(res.users || []);
      setRecentLogs(res.recentLogs || []);
      setPipelineId(res.config.pipelineId);
      setStageId(res.config.stageId);
      setAssignMode(res.config.assignMode as 'FIXED' | 'ROUND_ROBIN');
      setAssignedUserId(res.config.assignedUserId);
      setRoundRobinUserIds(res.config.roundRobinUserIds || []);
      setNotifyEmails(res.config.notifyEmails || '');
      setNotifyWhatsappPhones(res.config.notifyWhatsappPhones || '');
      setNotifyAssignedWhatsapp(res.config.notifyAssignedWhatsapp);
    } else {
      setFeedback({ type: 'err', msg: res.error || 'Falha ao carregar configurações.' });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCopy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    const res = await saveSiteIntegrationSettings({
      active,
      pipelineId,
      stageId,
      assignMode,
      assignedUserId,
      roundRobinUserIds,
      notifyEmails,
      notifyWhatsappPhones,
      notifyAssignedWhatsapp,
    });
    setSaving(false);
    if (res.success) {
      setFeedback({ type: 'ok', msg: 'Configurações de entrada automática do Site salvas com sucesso!' });
    } else {
      setFeedback({ type: 'err', msg: res.error || 'Erro ao salvar configurações.' });
    }
  };

  const handleRotate = async (kind: 'inbound' | 'conversions') => {
    const label = kind === 'inbound' ? 'Entrada de Leads (POST)' : 'Conversões Google Ads (GET)';
    if (
      (kind === 'inbound' && hasInboundToken) ||
      (kind === 'conversions' && hasConversionsToken)
    ) {
      const ok = window.confirm(
        `Gerar um novo token de ${label}? O token anterior deixará de funcionar imediatamente.`
      );
      if (!ok) return;
    }

    setRotatingKind(kind);
    setFeedback(null);
    const res = await rotateSiteIntegrationToken(kind);
    setRotatingKind(null);

    if (res.success && res.rawToken) {
      if (kind === 'inbound') {
        setNewlyGeneratedInboundToken(res.rawToken);
        setHasInboundToken(true);
        setInboundTokenHint(res.tokenHint || null);
        setInboundTokenUpdatedAt(res.updatedAt || null);
      } else {
        setNewlyGeneratedConversionsToken(res.rawToken);
        setHasConversionsToken(true);
        setConversionsTokenHint(res.tokenHint || null);
        setConversionsTokenUpdatedAt(res.updatedAt || null);
      }
      setFeedback({
        type: 'ok',
        msg: 'Novo token gerado! Copie-o agora e envie por canal seguro — por segurança ele não será exibido novamente.',
      });
    } else {
      setFeedback({ type: 'err', msg: res.error || 'Erro ao gerar token.' });
    }
  };

  const handleRevoke = async (kind: 'inbound' | 'conversions') => {
    const ok = window.confirm('Deseja revogar este token imediatamente? Requisições usando ele passarão a receber 401.');
    if (!ok) return;
    const res = await revokeSiteIntegrationToken(kind);
    if (res.success) {
      if (kind === 'inbound') {
        setHasInboundToken(false);
        setInboundTokenHint(null);
        setNewlyGeneratedInboundToken(null);
      } else {
        setHasConversionsToken(false);
        setConversionsTokenHint(null);
        setNewlyGeneratedConversionsToken(null);
      }
      setFeedback({ type: 'ok', msg: 'Token revogado com sucesso.' });
    } else {
      setFeedback({ type: 'err', msg: res.error || 'Erro ao revogar token.' });
    }
  };

  const handleAnonymize = async (leadId: string, externalId: string) => {
    const ok = window.confirm(
      `Anonimizar permanentemente os dados pessoais do lead (${externalId}) conforme LGPD? Esta ação não pode ser desfeita.`
    );
    if (!ok) return;
    const res = await anonymizeSiteLeadLgpd(leadId);
    if (res.success) {
      setFeedback({ type: 'ok', msg: 'Dados pessoais do titular anonimizados com sucesso (LGPD).' });
      await loadAll();
    } else {
      setFeedback({ type: 'err', msg: res.error || 'Erro ao anonimizar.' });
    }
  };

  const selectedPipeline = pipelines.find((p) => p.id === pipelineId) || pipelines[0];
  const stagesForPipe = selectedPipeline?.stages || [];

  const toggleRoundRobinUser = (uid: string) => {
    setRoundRobinUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 flex items-center justify-center gap-3 text-slate-500">
        <Loader2 className="animate-spin" size={20} />
        <span className="text-sm font-medium">Carregando configuração da API do Site...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#1B4D3E]/10 text-[#1B4D3E] flex items-center justify-center shrink-0">
            <Globe size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              Site Institucional → Entrada Automática de Leads (API)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Receba pedidos de proposta e downloads de materiais do site direto no funil comercial, com UTMs, gclid, idempotência e alertas em tempo real (SLA 2h).
            </p>
          </div>
        </div>
        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 accent-[#1B4D3E] rounded"
          />
          <span className="text-xs font-bold text-slate-700">
            {active ? 'Integração Ativa' : 'Integração Pausada'}
          </span>
        </label>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-2.5 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? <ShieldCheck size={18} /> : <AlertTriangle size={18} />}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Endpoints & Tokens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Token 1: Entrada POST */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound size={18} className="text-[#1B4D3E]" />
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">
                1. Endpoint de Entrada (POST)
              </h3>
            </div>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                hasInboundToken
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {hasInboundToken ? 'Token Configurado' : 'Sem Token'}
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase">URL Pública (Produção)</label>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-700 truncate">
                POST {inboundUrl}
              </code>
              <button
                type="button"
                onClick={() => handleCopy('inboundUrl', inboundUrl)}
                className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold flex items-center gap-1"
              >
                {copiedKey === 'inboundUrl' ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                Copiar
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Escopo estrito: este token permite <strong>exclusivamente criar leads</strong> via <code>POST</code>. Não permite ler, listar, editar nem excluir registros.
          </p>

          {inboundTokenHint && (
            <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-600 flex items-center justify-between">
              <span>
                Token atual: <code className="font-mono font-bold text-slate-800">{inboundTokenHint}</code>
              </span>
              {inboundTokenUpdatedAt && (
                <span className="text-[11px] text-slate-400">
                  {new Date(inboundTokenUpdatedAt).toLocaleDateString('pt-BR')}
                </span>
              )}
            </div>
          )}

          {newlyGeneratedInboundToken && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2">
              <p className="text-xs font-bold text-amber-900">
                ⚠️ Copie o token secreto agora (exibido uma única vez):
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-white border border-amber-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 break-all">
                  {newlyGeneratedInboundToken}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy('newInbound', newlyGeneratedInboundToken)}
                  className="px-3 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                >
                  {copiedKey === 'newInbound' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === 'newInbound' ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={rotatingKind === 'inbound'}
              onClick={() => handleRotate('inbound')}
              className="px-3.5 py-2 rounded-xl bg-[#1B4D3E] hover:bg-[#163f33] text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              <RefreshCw size={14} className={rotatingKind === 'inbound' ? 'animate-spin' : ''} />
              {hasInboundToken ? 'Trocar / Rotacionar Token' : 'Gerar Token Secreto do Site'}
            </button>
            {hasInboundToken && (
              <button
                type="button"
                onClick={() => handleRevoke('inbound')}
                className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Trash2 size={14} />
                Revogar
              </button>
            )}
          </div>
        </div>

        {/* Token 2: Conversões Offline Fase 2 GET */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound size={18} className="text-indigo-600" />
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">
                2. Fase 2 — Conversões Google Ads (GET)
              </h3>
            </div>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                hasConversionsToken
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {hasConversionsToken ? 'Token Ativo' : 'Opcional'}
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase">URL de Leitura de Conversões</label>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-700 truncate">
                GET {conversionsUrl}?desde=2026-12-01T00:00:00Z
              </code>
              <button
                type="button"
                onClick={() => handleCopy('convUrl', conversionsUrl)}
                className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold flex items-center gap-1"
              >
                {copiedKey === 'convUrl' ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                Copiar
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Token separado, <strong>somente leitura</strong>, que lista leads com origem Site que avançaram de etapa (proposta enviada / contrato fechado), com <code>gclid</code> e <code>valor_mensal_estimado</code>.
          </p>

          {conversionsTokenHint && (
            <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-600 flex items-center justify-between">
              <span>
                Token atual: <code className="font-mono font-bold text-slate-800">{conversionsTokenHint}</code>
              </span>
              {conversionsTokenUpdatedAt && (
                <span className="text-[11px] text-slate-400">
                  {new Date(conversionsTokenUpdatedAt).toLocaleDateString('pt-BR')}
                </span>
              )}
            </div>
          )}

          {newlyGeneratedConversionsToken && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2">
              <p className="text-xs font-bold text-amber-900">
                ⚠️ Copie o token de leitura agora (exibido uma única vez):
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-white border border-amber-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 break-all">
                  {newlyGeneratedConversionsToken}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy('newConv', newlyGeneratedConversionsToken)}
                  className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center gap-1 shrink-0"
                >
                  {copiedKey === 'newConv' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === 'newConv' ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={rotatingKind === 'conversions'}
              onClick={() => handleRotate('conversions')}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              <RefreshCw size={14} className={rotatingKind === 'conversions' ? 'animate-spin' : ''} />
              {hasConversionsToken ? 'Trocar Token de Leitura' : 'Gerar Token de Leitura (Fase 2)'}
            </button>
            {hasConversionsToken && (
              <button
                type="button"
                onClick={() => handleRevoke('conversions')}
                className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Trash2 size={14} />
                Revogar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Regras de Roteamento, Funil e Alertas */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Funil de Destino
            </label>
            <select
              value={pipelineId}
              onChange={(e) => {
                const newPipeId = e.target.value;
                setPipelineId(newPipeId);
                const pipe = pipelines.find((p) => p.id === newPipeId);
                if (pipe?.stages?.[0]?.id) setStageId(pipe.stages[0].id);
              }}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 bg-white"
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Etapa Inicial (Equivalente a &quot;Novo&quot;)
            </label>
            <select
              value={stageId}
              onChange={(e) => setStageId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 bg-white"
            >
              {stagesForPipe.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Atribuição de Responsável */}
        <div className="border-t border-slate-100 pt-5 space-y-4">
          <div className="flex items-center gap-2">
            <Users size={17} className="text-[#1B4D3E]" />
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">
              Distribuição Comercial (Responsável pelo Atendimento)
            </h3>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setAssignMode('FIXED')}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                assignMode === 'FIXED'
                  ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Responsável Padrão Fixo
            </button>
            <button
              type="button"
              onClick={() => setAssignMode('ROUND_ROBIN')}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                assignMode === 'ROUND_ROBIN'
                  ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Rodízio Automático entre Vendedores
            </button>
          </div>

          {assignMode === 'FIXED' ? (
            <div className="max-w-md">
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Usuário Responsável pelos Leads do Site
              </label>
              <select
                value={assignedUserId}
                onChange={(e) => setAssignedUserId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 bg-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome} ({u.email})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <p className="text-xs text-slate-500 mb-2">
                Selecione os vendedores que participam da fila de rodízio automático:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {users.map((u) => {
                  const checked = roundRobinUserIds.includes(u.id);
                  return (
                    <label
                      key={u.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer text-xs ${
                        checked
                          ? 'bg-emerald-50/70 border-emerald-300 text-slate-900 font-bold'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRoundRobinUser(u.id)}
                        className="accent-[#1B4D3E]"
                      />
                      <span className="truncate">{u.nome}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Notificações SLA 2h */}
        <div className="border-t border-slate-100 pt-5 space-y-4">
          <div className="flex items-center gap-2">
            <Bell size={17} className="text-amber-600" />
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">
              Alertas Imediatos ao Comercial (Compromisso SLA 2h)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                E-mails Extras para Aviso Imediato (separados por vírgula)
              </label>
              <input
                type="text"
                value={notifyEmails}
                onChange={(e) => setNotifyEmails(e.target.value)}
                placeholder="Ex: comercial@grupojvsserv.com.br"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                O responsável atribuído já recebe e-mail + notificação no sino automaticamente.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                WhatsApps Extras para Alerta (DDD + número, separados por vírgula)
              </label>
              <input
                type="text"
                value={notifyWhatsappPhones}
                onChange={(e) => setNotifyWhatsappPhones(e.target.value)}
                placeholder="Ex: 41999990000"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800"
              />
              <label className="inline-flex items-center gap-2 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyAssignedWhatsapp}
                  onChange={(e) => setNotifyAssignedWhatsapp(e.target.checked)}
                  className="accent-[#1B4D3E]"
                />
                <span className="text-xs text-slate-600">
                  Avisar também o celular cadastrado do vendedor responsável via WhatsApp
                </span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl bg-[#1B4D3E] hover:bg-[#163f33] text-white text-sm font-bold flex items-center gap-2 shadow-sm transition"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Salvar Configurações da Integração
          </button>
        </div>
      </div>

      {/* Auditoria Recente + LGPD */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">
              Últimos Leads Recebidos do Site (Auditoria &amp; LGPD)
            </h3>
            <p className="text-xs text-slate-500">
              Histórico das últimas 25 entradas recebidas pelo webhook com JSON original auditado.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <RefreshCw size={13} /> Atualizar
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
            Nenhum lead recebido pelo endpoint do site ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                  <th className="py-2 pr-3">Data</th>
                  <th className="py-2 pr-3">ID Externo</th>
                  <th className="py-2 pr-3">Form</th>
                  <th className="py-2 pr-3">Empresa / Contato</th>
                  <th className="py-2 pr-3">Canal / UTM</th>
                  <th className="py-2 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentLogs.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                      {new Date(row.createdAt).toLocaleString('pt-BR')}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-700">
                      {row.isTest && (
                        <span className="mr-1.5 bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-sans font-bold text-[9px]">
                          TESTE
                        </span>
                      )}
                      {row.externalId}
                    </td>
                    <td className="py-2.5 pr-3 uppercase font-bold text-slate-600">{row.formulario}</td>
                    <td className="py-2.5 pr-3">
                      <div className="font-bold text-slate-800">{row.empresaNome || row.contatoNome}</div>
                      <div className="text-slate-400">{row.contatoEmail}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="font-semibold text-[#1B4D3E]">{row.canalOrigem}</span>
                      {row.utmCampaign && <span className="text-slate-400"> • {row.utmCampaign}</span>}
                      {row.hasGclid && (
                        <span className="ml-1.5 bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded text-[9px] font-bold">
                          GCLID
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap space-x-2">
                      <a
                        href={`/leads?leadId=${row.leadId}`}
                        className="inline-flex items-center gap-1 text-[#1B4D3E] hover:underline font-bold"
                      >
                        Abrir <ExternalLink size={12} />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleAnonymize(row.leadId, row.externalId)}
                        className="text-rose-600 hover:underline font-semibold"
                        title="Anonimizar dados pessoais deste titular conforme LGPD"
                      >
                        Anonimizar LGPD
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
