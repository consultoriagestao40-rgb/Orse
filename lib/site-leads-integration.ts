import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { sendMail } from '@/lib/mail';
import { normalizeBrazilPhone, sendOfficialWhatsAppNotification } from '@/lib/whatsapp-official';

export const SITE_INTEGRATION_MAX_BODY_BYTES = 262_144; // 256 KB
export const SITE_INTEGRATION_RATE_LIMIT_MAX = 60; // 60 requisições por minuto
export const SITE_INTEGRATION_RATE_LIMIT_WINDOW_MS = 60_000;

const CANONICAL_APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.smartbidhub.com.br')
  .replace(/\/$/, '')
  .replace('https://smartbidhub.com.br', 'https://www.smartbidhub.com.br');

// Rate limiter em memória por instância (por IP / prefixo de token)
const rateLimitBuckets = new Map<string, number[]>();

let schemaEnsured = false;

export async function ensureSiteIntegrationSchema(): Promise<void> {
  if (schemaEnsured) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "SiteIntegrationConfig" (
        "tenantId" TEXT PRIMARY KEY REFERENCES "Tenant"("id") ON DELETE CASCADE,
        "inboundTokenHash" TEXT,
        "inboundTokenHint" TEXT,
        "inboundTokenUpdatedAt" TIMESTAMPTZ,
        "conversionsTokenHash" TEXT,
        "conversionsTokenHint" TEXT,
        "conversionsTokenUpdatedAt" TIMESTAMPTZ,
        "pipelineId" TEXT,
        "stageId" TEXT,
        "assignMode" TEXT NOT NULL DEFAULT 'FIXED',
        "assignedUserId" TEXT,
        "roundRobinUserIds" JSONB NOT NULL DEFAULT '[]'::jsonb,
        "lastRoundRobinIdx" INTEGER NOT NULL DEFAULT -1,
        "notifyEmails" TEXT,
        "notifyWhatsappPhones" TEXT,
        "notifyAssignedWhatsapp" BOOLEAN NOT NULL DEFAULT true,
        "active" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "SiteIntegrationConfig_inboundTokenHash_idx"
      ON "SiteIntegrationConfig"("inboundTokenHash");
    `);

    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "SiteIntegrationConfig_conversionsTokenHash_idx"
      ON "SiteIntegrationConfig"("conversionsTokenHash");
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "SiteLeadIntegration" (
        "id" TEXT PRIMARY KEY,
        "tenantId" TEXT NOT NULL REFERENCES "Tenant"("id") ON DELETE CASCADE,
        "externalId" TEXT NOT NULL,
        "leadId" TEXT NOT NULL REFERENCES "Lead"("id") ON DELETE CASCADE,
        "linkedClientId" TEXT,
        "linkedExistingLeadId" TEXT,
        "formulario" TEXT NOT NULL,
        "isTest" BOOLEAN NOT NULL DEFAULT false,
        "criadoEmSite" TIMESTAMPTZ,
        "contatoNome" TEXT NOT NULL,
        "contatoEmail" TEXT NOT NULL,
        "contatoTelefone" TEXT,
        "contatoCargo" TEXT,
        "empresaNome" TEXT,
        "empresaCnpj" TEXT,
        "servicos" JSONB NOT NULL DEFAULT '[]'::jsonb,
        "servicosTexto" TEXT,
        "segmento" TEXT,
        "cidade" TEXT,
        "porte" TEXT,
        "tipoDemanda" TEXT,
        "mensagem" TEXT,
        "utmSource" TEXT,
        "utmMedium" TEXT,
        "utmCampaign" TEXT,
        "utmTerm" TEXT,
        "utmContent" TEXT,
        "gclid" TEXT,
        "fbclid" TEXT,
        "paginaEntrada" TEXT,
        "paginaFormulario" TEXT,
        "referencia" TEXT,
        "canalOrigem" TEXT,
        "lgpdConsentimento" BOOLEAN NOT NULL DEFAULT true,
        "lgpdTexto" TEXT,
        "lgpdData" TIMESTAMPTZ,
        "rawPayload" JSONB NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "SiteLeadIntegration_tenant_external_unique" UNIQUE ("tenantId", "externalId")
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "SiteLeadIntegration_tenant_created_idx"
      ON "SiteLeadIntegration"("tenantId", "createdAt" DESC);
    `);

    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "SiteLeadIntegration_leadId_idx"
      ON "SiteLeadIntegration"("leadId");
    `);

    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "SiteLeadIntegration_gclid_idx"
      ON "SiteLeadIntegration"("tenantId", "gclid");
    `);

    schemaEnsured = true;
  } catch (err) {
    console.error('[SiteIntegration] Erro ao garantir schema SQL:', err);
    throw err;
  }
}

export function hashApiToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}

export function generateSiteApiToken(kind: 'inbound' | 'conversions'): {
  rawToken: string;
  tokenHash: string;
  tokenHint: string;
} {
  const prefix = kind === 'inbound' ? 'sb_site_live_' : 'sb_site_conv_';
  const secret = crypto.randomBytes(24).toString('hex');
  const rawToken = `${prefix}${secret}`;
  const tokenHash = hashApiToken(rawToken);
  const tokenHint = `${rawToken.slice(0, 17)}...${rawToken.slice(-6)}`;
  return { rawToken, tokenHash, tokenHint };
}

function timingSafeHexEquals(hexA: string, hexB: string): boolean {
  try {
    const bufA = Buffer.from(hexA, 'hex');
    const bufB = Buffer.from(hexB, 'hex');
    if (bufA.length !== bufB.length || bufA.length === 0) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('authorization') || request.headers.get('Authorization');
  if (!auth) return null;
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length >= 16 ? token : null;
}

export function checkSiteRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - SITE_INTEGRATION_RATE_LIMIT_WINDOW_MS;
  const existing = (rateLimitBuckets.get(key) || []).filter((ts) => ts > cutoff);

  if (existing.length >= SITE_INTEGRATION_RATE_LIMIT_MAX) {
    const oldest = existing[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + SITE_INTEGRATION_RATE_LIMIT_WINDOW_MS - now) / 1000));
    rateLimitBuckets.set(key, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  rateLimitBuckets.set(key, existing);

  // Limpeza leve periódica
  if (rateLimitBuckets.size > 1000) {
    for (const [k, arr] of rateLimitBuckets.entries()) {
      const filtered = arr.filter((ts) => ts > cutoff);
      if (filtered.length === 0) rateLimitBuckets.delete(k);
      else rateLimitBuckets.set(k, filtered);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export interface SiteIntegrationConfigRow {
  tenantId: string;
  inboundTokenHash: string | null;
  inboundTokenHint: string | null;
  inboundTokenUpdatedAt: Date | null;
  conversionsTokenHash: string | null;
  conversionsTokenHint: string | null;
  conversionsTokenUpdatedAt: Date | null;
  pipelineId: string | null;
  stageId: string | null;
  assignMode: 'FIXED' | 'ROUND_ROBIN';
  assignedUserId: string | null;
  roundRobinUserIds: string[];
  lastRoundRobinIdx: number;
  notifyEmails: string | null;
  notifyWhatsappPhones: string | null;
  notifyAssignedWhatsapp: boolean;
  active: boolean;
}

function normalizeConfigRow(raw: any): SiteIntegrationConfigRow {
  let rr: string[] = [];
  if (Array.isArray(raw.roundRobinUserIds)) {
    rr = raw.roundRobinUserIds.map(String);
  } else if (typeof raw.roundRobinUserIds === 'string') {
    try {
      const parsed = JSON.parse(raw.roundRobinUserIds);
      if (Array.isArray(parsed)) rr = parsed.map(String);
    } catch {
      rr = [];
    }
  }
  return {
    tenantId: String(raw.tenantId),
    inboundTokenHash: raw.inboundTokenHash || null,
    inboundTokenHint: raw.inboundTokenHint || null,
    inboundTokenUpdatedAt: raw.inboundTokenUpdatedAt ? new Date(raw.inboundTokenUpdatedAt) : null,
    conversionsTokenHash: raw.conversionsTokenHash || null,
    conversionsTokenHint: raw.conversionsTokenHint || null,
    conversionsTokenUpdatedAt: raw.conversionsTokenUpdatedAt ? new Date(raw.conversionsTokenUpdatedAt) : null,
    pipelineId: raw.pipelineId || null,
    stageId: raw.stageId || null,
    assignMode: raw.assignMode === 'ROUND_ROBIN' ? 'ROUND_ROBIN' : 'FIXED',
    assignedUserId: raw.assignedUserId || null,
    roundRobinUserIds: rr,
    lastRoundRobinIdx: typeof raw.lastRoundRobinIdx === 'number' ? raw.lastRoundRobinIdx : -1,
    notifyEmails: raw.notifyEmails || null,
    notifyWhatsappPhones: raw.notifyWhatsappPhones || null,
    notifyAssignedWhatsapp: raw.notifyAssignedWhatsapp !== false,
    active: raw.active !== false,
  };
}

export async function authenticateSiteToken(
  rawToken: string | null,
  scope: 'inbound' | 'conversions'
): Promise<SiteIntegrationConfigRow | null> {
  if (!rawToken) return null;
  await ensureSiteIntegrationSchema();

  const candidateHash = hashApiToken(rawToken);
  const col = scope === 'inbound' ? '"inboundTokenHash"' : '"conversionsTokenHash"';

  const rows = await prisma.$queryRawUnsafe<any[]>(
    `SELECT * FROM "SiteIntegrationConfig" WHERE ${col} = $1 AND "active" = true LIMIT 1`,
    candidateHash
  );

  if (rows.length > 0) {
    const storedHash = scope === 'inbound' ? rows[0].inboundTokenHash : rows[0].conversionsTokenHash;
    if (storedHash && timingSafeHexEquals(candidateHash, String(storedHash))) {
      return normalizeConfigRow(rows[0]);
    }
  }

  // Fallback opcional via variável de ambiente (sem tocar em código)
  const envToken =
    scope === 'inbound'
      ? (process.env.SITE_LEADS_BEARER_TOKEN || '').trim()
      : (process.env.SITE_CONVERSIONS_BEARER_TOKEN || '').trim();
  const envTenantId = (process.env.SITE_LEADS_TENANT_ID || '').trim();

  if (envToken && envTenantId) {
    const envHash = hashApiToken(envToken);
    if (timingSafeHexEquals(candidateHash, envHash)) {
      const existingCfg = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "SiteIntegrationConfig" WHERE "tenantId" = $1 LIMIT 1`,
        envTenantId
      );
      if (existingCfg.length > 0) {
        const cfg = normalizeConfigRow(existingCfg[0]);
        return cfg.active ? cfg : null;
      }
      return {
        tenantId: envTenantId,
        inboundTokenHash: null,
        inboundTokenHint: 'env',
        inboundTokenUpdatedAt: null,
        conversionsTokenHash: null,
        conversionsTokenHint: 'env',
        conversionsTokenUpdatedAt: null,
        pipelineId: null,
        stageId: null,
        assignMode: 'FIXED',
        assignedUserId: null,
        roundRobinUserIds: [],
        lastRoundRobinIdx: -1,
        notifyEmails: process.env.SITE_LEADS_NOTIFY_EMAILS || null,
        notifyWhatsappPhones: null,
        notifyAssignedWhatsapp: true,
        active: true,
      };
    }
  }

  return null;
}

function cleanStr(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function stripAccentsLower(val: string): string {
  return val
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function formatCnpjCanonical(raw: string): { formatted: string | null; digits: string | null } {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return { formatted: null, digits: null };
  if (digits.length === 14) {
    const formatted = `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
    return { formatted, digits };
  }
  return { formatted: raw.trim().slice(0, 32), digits };
}

function parseSafeIsoDate(raw: unknown): Date | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const d = new Date(raw.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

function classifySiteChannel(origem: {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  gclid: string;
  fbclid: string;
  referencia: string;
}): string {
  const src = origem.utmSource.toLowerCase();
  const med = origem.utmMedium.toLowerCase();
  const ref = origem.referencia.toLowerCase();
  const isPaid = /(cpc|ppc|paid|ads|cpm|pmax|display|remarketing|paid_social|trafego)/i.test(med);

  if (origem.gclid || (src.includes('google') && (isPaid || Boolean(origem.utmCampaign)))) {
    return 'Google Ads';
  }
  if (origem.fbclid || /(facebook|instagram|meta|^fb$|^ig$)/i.test(src)) {
    return isPaid || origem.fbclid || Boolean(origem.utmCampaign) ? 'Meta Ads' : 'Social Orgânico (Meta)';
  }
  if (src.includes('linkedin') || ref.includes('linkedin.com')) {
    return isPaid ? 'LinkedIn Ads' : 'LinkedIn';
  }
  if (src.includes('bing') && isPaid) {
    return 'Bing Ads';
  }
  if (origem.utmSource) {
    return origem.utmMedium ? `${origem.utmSource} / ${origem.utmMedium}` : origem.utmSource;
  }
  if (/(google\.|bing\.|yahoo\.|duckduckgo\.)/i.test(ref)) {
    return 'Orgânico (Busca)';
  }
  return 'Orgânico / Direto';
}

export interface ValidatedSiteLeadPayload {
  idExterno: string;
  formulario: 'proposta' | 'materiais';
  teste: boolean;
  criadoEm: Date | null;
  contato: {
    nome: string;
    email: string;
    telefoneNorm: string | null;
    telefoneOriginal: string;
    cargo: string;
  };
  empresa: {
    nome: string;
    cnpjFormatted: string | null;
    cnpjDigits: string | null;
  };
  demanda: {
    servicos: string[];
    segmento: string;
    cidade: string;
    porte: string;
    tipoDemanda: string;
    mensagem: string;
  };
  origem: {
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
    utmTerm: string;
    utmContent: string;
    gclid: string;
    fbclid: string;
    paginaEntrada: string;
    paginaFormulario: string;
    referencia: string;
    canalClassificado: string;
  };
  lgpd: {
    consentimento: boolean;
    texto: string;
    data: Date;
  };
}

export function validateSiteLeadPayload(
  body: any
): { ok: true; data: ValidatedSiteLeadPayload } | { ok: false; erro: string; campos: Record<string, string> } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      ok: false,
      erro: 'O corpo da requisição deve ser um objeto JSON válido.',
      campos: {},
    };
  }

  const campos: Record<string, string> = {};

  const idExterno = cleanStr(body.id_externo, 190);
  if (!idExterno) {
    campos['id_externo'] = 'obrigatório';
  }

  const formularioRaw = cleanStr(body.formulario, 40).toLowerCase();
  if (formularioRaw !== 'proposta' && formularioRaw !== 'materiais') {
    campos['formulario'] = "obrigatório (valores aceitos: 'proposta' ou 'materiais')";
  }
  const formulario: 'proposta' | 'materiais' = formularioRaw === 'materiais' ? 'materiais' : 'proposta';

  const teste = body.teste === true || body.teste === 'true' || body.teste === 1;
  const criadoEm = parseSafeIsoDate(body.criado_em);

  const contatoObj = body.contato && typeof body.contato === 'object' ? body.contato : {};
  const contatoNome = cleanStr(contatoObj.nome, 180);
  const contatoEmail = cleanStr(contatoObj.email, 180).toLowerCase();
  const contatoTelefoneOriginal = cleanStr(contatoObj.telefone, 60);
  const contatoCargo = cleanStr(contatoObj.cargo, 140);

  if (!contatoNome) {
    campos['contato.nome'] = 'obrigatório';
  }
  if (!contatoEmail) {
    campos['contato.email'] = 'obrigatório';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contatoEmail)) {
    campos['contato.email'] = 'e-mail inválido';
  }

  let telefoneNorm: string | null = null;
  if (contatoTelefoneOriginal) {
    const rawDigits = contatoTelefoneOriginal.replace(/\D/g, '').replace(/^0+/, '');
    if (rawDigits.length < 8) {
      if (formularioRaw === 'proposta') {
        campos['contato.telefone'] = 'telefone inválido (informe DDD + número)';
      }
    } else {
      telefoneNorm = normalizeBrazilPhone(rawDigits) || rawDigits;
    }
  } else if (formularioRaw === 'proposta') {
    campos['contato.telefone'] = 'obrigatório no formulário de proposta';
  }

  const empresaObj = body.empresa && typeof body.empresa === 'object' ? body.empresa : {};
  const empresaNome = cleanStr(empresaObj.nome, 200);
  const cnpjRaw = cleanStr(empresaObj.cnpj, 40);
  const { formatted: cnpjFormatted, digits: cnpjDigits } = formatCnpjCanonical(cnpjRaw);

  if (formularioRaw === 'proposta' && !empresaNome) {
    campos['empresa.nome'] = 'obrigatório no formulário de proposta';
  }

  const demandaObj = body.demanda && typeof body.demanda === 'object' ? body.demanda : {};
  let servicos: string[] = [];
  if (Array.isArray(demandaObj.servicos)) {
    servicos = demandaObj.servicos
      .map((s: unknown) => cleanStr(s, 160))
      .filter(Boolean);
  } else if (typeof demandaObj.servicos === 'string' && demandaObj.servicos.trim()) {
    servicos = [cleanStr(demandaObj.servicos, 160)];
  }

  const segmento = cleanStr(demandaObj.segmento, 180);
  const cidade = cleanStr(demandaObj.cidade, 140);
  const porte = cleanStr(demandaObj.porte, 180);
  const tipoDemanda = cleanStr(demandaObj.tipo_demanda, 120);
  const mensagem = cleanStr(demandaObj.mensagem, 4000);

  if (formularioRaw === 'proposta') {
    if (servicos.length === 0) {
      campos['demanda.servicos'] = 'informe ao menos um serviço desejado';
    }
    if (!segmento) {
      campos['demanda.segmento'] = 'obrigatório no formulário de proposta';
    }
    if (!cidade) {
      campos['demanda.cidade'] = 'obrigatório no formulário de proposta';
    }
    if (!tipoDemanda) {
      campos['demanda.tipo_demanda'] = 'obrigatório no formulário de proposta';
    }
  }

  const lgpdObj = body.lgpd && typeof body.lgpd === 'object' ? body.lgpd : null;
  if (!lgpdObj) {
    campos['lgpd'] = 'bloco de consentimento LGPD obrigatório';
  } else if (lgpdObj.consentimento !== true) {
    campos['lgpd.consentimento'] = 'o consentimento LGPD deve ser true';
  }
  const lgpdTexto = cleanStr(lgpdObj?.texto, 1500);
  const lgpdData = parseSafeIsoDate(lgpdObj?.data) || criadoEm || new Date();

  if (Object.keys(campos).length > 0) {
    const firstField = Object.keys(campos)[0];
    return {
      ok: false,
      erro: `Dados inválidos ou ausentes (${firstField}: ${campos[firstField]}).`,
      campos,
    };
  }

  const origemObj = body.origem && typeof body.origem === 'object' ? body.origem : {};
  const utmSource = cleanStr(origemObj.utm_source, 140);
  const utmMedium = cleanStr(origemObj.utm_medium, 140);
  const utmCampaign = cleanStr(origemObj.utm_campaign, 200);
  const utmTerm = cleanStr(origemObj.utm_term, 200);
  const utmContent = cleanStr(origemObj.utm_content, 200);
  const gclid = cleanStr(origemObj.gclid, 255);
  const fbclid = cleanStr(origemObj.fbclid, 255);
  const paginaEntrada = cleanStr(origemObj.pagina_entrada, 500);
  const paginaFormulario = cleanStr(origemObj.pagina_formulario, 500);
  const referencia = cleanStr(origemObj.referencia, 500);

  const canalClassificado = classifySiteChannel({
    utmSource,
    utmMedium,
    utmCampaign,
    gclid,
    fbclid,
    referencia,
  });

  return {
    ok: true,
    data: {
      idExterno,
      formulario,
      teste,
      criadoEm,
      contato: {
        nome: contatoNome,
        email: contatoEmail,
        telefoneNorm,
        telefoneOriginal: contatoTelefoneOriginal,
        cargo: contatoCargo,
      },
      empresa: {
        nome: empresaNome,
        cnpjFormatted,
        cnpjDigits,
      },
      demanda: {
        servicos,
        segmento,
        cidade,
        porte,
        tipoDemanda,
        mensagem,
      },
      origem: {
        utmSource,
        utmMedium,
        utmCampaign,
        utmTerm,
        utmContent,
        gclid,
        fbclid,
        paginaEntrada,
        paginaFormulario,
        referencia,
        canalClassificado,
      },
      lgpd: {
        consentimento: true,
        texto: lgpdTexto,
        data: lgpdData,
      },
    },
  };
}

async function ensureTenantInitialStage(
  tenantId: string,
  preferredPipelineId: string | null,
  preferredStageId: string | null
): Promise<{ pipelineId: string; stageId: string; stageNome: string }> {
  if (preferredStageId) {
    const st = await prisma.leadStage.findFirst({
      where: {
        id: preferredStageId,
        pipeline: { tenantId },
      },
      include: { pipeline: true },
    });
    if (st && st.pipelineId) {
      return { pipelineId: st.pipelineId, stageId: st.id, stageNome: st.nome };
    }
  }

  let pipeline = preferredPipelineId
    ? await prisma.pipeline.findFirst({
        where: { id: preferredPipelineId, tenantId },
        include: { stages: { orderBy: { ordem: 'asc' } } },
      })
    : null;

  if (!pipeline) {
    pipeline = await prisma.pipeline.findFirst({
      where: { tenantId },
      orderBy: { createdAt: 'asc' },
      include: { stages: { orderBy: { ordem: 'asc' } } },
    });
  }

  if (!pipeline) {
    pipeline = await prisma.pipeline.create({
      data: {
        nome: 'Vendas Geral',
        tenantId,
        stages: {
          create: [
            { nome: 'Novo', ordem: 0, color: 'bg-slate-100' },
            { nome: 'Contato Realizado', ordem: 1, color: 'bg-sky-100' },
            { nome: 'Proposta Enviada', ordem: 2, color: 'bg-amber-100' },
            { nome: 'Em Negociação', ordem: 3, color: 'bg-indigo-100' },
            { nome: 'Contrato Fechado', ordem: 4, color: 'bg-emerald-100' },
            { nome: 'Desqualificado', ordem: 5, color: 'bg-rose-100' },
          ],
        },
      },
      include: { stages: { orderBy: { ordem: 'asc' } } },
    });
  }

  if (pipeline.stages.length === 0) {
    const createdStage = await prisma.leadStage.create({
      data: { nome: 'Novo', ordem: 0, color: 'bg-slate-100', pipelineId: pipeline.id },
    });
    return { pipelineId: pipeline.id, stageId: createdStage.id, stageNome: createdStage.nome };
  }

  // Prioriza estágio explícito "Novo" / "Entrada" / "Descoberta" ou o primeiro da ordem
  const novoStage =
    pipeline.stages.find((s) => /^(novo|novos|entrada|leads?\s+site|descoberta)$/i.test(s.nome.trim())) ||
    pipeline.stages[0];

  return { pipelineId: pipeline.id, stageId: novoStage.id, stageNome: novoStage.nome };
}

async function resolveAssigneeForSiteLead(config: SiteIntegrationConfigRow): Promise<{
  id: string;
  nome: string;
  email: string;
  celular: string | null;
} | null> {
  const tenantUsers = await prisma.user.findMany({
    where: { tenantId: config.tenantId },
    select: { id: true, nome: true, email: true, celular: true, role: true },
    orderBy: { createdAt: 'asc' },
  });

  if (tenantUsers.length === 0) return null;

  if (config.assignMode === 'ROUND_ROBIN' && config.roundRobinUserIds.length > 0) {
    const eligiblePool = config.roundRobinUserIds
      .map((uid) => tenantUsers.find((u) => u.id === uid))
      .filter((u): u is NonNullable<typeof u> => Boolean(u));

    if (eligiblePool.length > 0) {
      const nextIdx = (config.lastRoundRobinIdx + 1) % eligiblePool.length;
      await prisma.$executeRawUnsafe(
        `UPDATE "SiteIntegrationConfig" SET "lastRoundRobinIdx" = $1, "updatedAt" = NOW() WHERE "tenantId" = $2`,
        nextIdx,
        config.tenantId
      );
      return eligiblePool[nextIdx];
    }
  }

  if (config.assignedUserId) {
    const fixedUser = tenantUsers.find((u) => u.id === config.assignedUserId);
    if (fixedUser) return fixedUser;
  }

  return (
    tenantUsers.find((u) => u.role === 'ADMIN') ||
    tenantUsers.find((u) => u.role === 'MANAGER') ||
    tenantUsers[0]
  );
}

async function matchTenantCatalogNames(
  tenantId: string,
  rawSegmento: string,
  rawServicos: string[]
): Promise<{ matchedSegmento: string | null; matchedServicos: string[] }> {
  const [segmentosDb, servicosDb] = await Promise.all([
    prisma.segmento.findMany({ where: { tenantId, ativo: true }, select: { nome: true } }),
    prisma.tipoServico.findMany({ where: { tenantId, ativo: true }, select: { nome: true } }),
  ]);

  let matchedSegmento: string | null = null;
  if (rawSegmento) {
    const normSeg = stripAccentsLower(rawSegmento);
    const exact = segmentosDb.find((s) => stripAccentsLower(s.nome) === normSeg);
    matchedSegmento = exact ? exact.nome : rawSegmento;
  }

  const matchedServicos = rawServicos.map((srv) => {
    const normSrv = stripAccentsLower(srv);
    const exact = servicosDb.find((t) => stripAccentsLower(t.nome) === normSrv);
    return exact ? exact.nome : srv;
  });

  return { matchedSegmento, matchedServicos };
}

async function findExistingEntitiesForDeduplication(
  tenantId: string,
  params: {
    cnpjDigits: string | null;
    email: string;
    telefoneNorm: string | null;
  }
): Promise<{
  existingClient: { id: string; codigo: number; nomeFantasia: string } | null;
  existingLead: { id: string; codigo: number; nomeFantasia: string } | null;
}> {
  const phoneSuffix = params.telefoneNorm ? params.telefoneNorm.replace(/\D/g, '').slice(-9) : null;

  // 1. Verifica Cliente existente no mesmo tenant (CNPJ, e-mail ou telefone)
  const clients = await prisma.client.findMany({
    where: {
      tenantId,
      OR: [
        ...(params.email ? [{ email: { equals: params.email, mode: 'insensitive' as const } }] : []),
        ...(phoneSuffix && phoneSuffix.length >= 8 ? [{ whatsapp: { contains: phoneSuffix } }] : []),
        ...(params.cnpjDigits && params.cnpjDigits.length >= 8
          ? [{ cnpj: { contains: params.cnpjDigits.slice(0, 8) } }]
          : []),
      ],
    },
    select: { id: true, codigo: true, nomeFantasia: true, cnpj: true, email: true, whatsapp: true },
    take: 10,
  });

  let existingClient: { id: string; codigo: number; nomeFantasia: string } | null = null;
  for (const c of clients) {
    const cCnpjDigits = (c.cnpj || '').replace(/\D/g, '');
    if (params.cnpjDigits && cCnpjDigits && cCnpjDigits === params.cnpjDigits) {
      existingClient = { id: c.id, codigo: c.codigo, nomeFantasia: c.nomeFantasia };
      break;
    }
    if (params.email && (c.email || '').trim().toLowerCase() === params.email) {
      existingClient = { id: c.id, codigo: c.codigo, nomeFantasia: c.nomeFantasia };
      break;
    }
    if (phoneSuffix && phoneSuffix.length >= 8 && (c.whatsapp || '').replace(/\D/g, '').endsWith(phoneSuffix)) {
      existingClient = { id: c.id, codigo: c.codigo, nomeFantasia: c.nomeFantasia };
      break;
    }
  }

  // 2. Verifica Lead anterior existente no mesmo tenant
  const leads = await prisma.lead.findMany({
    where: {
      tenantId,
      OR: [
        ...(params.email ? [{ email: { equals: params.email, mode: 'insensitive' as const } }] : []),
        ...(phoneSuffix && phoneSuffix.length >= 8 ? [{ telefone: { contains: phoneSuffix } }] : []),
        ...(params.cnpjDigits && params.cnpjDigits.length >= 8
          ? [{ cnpj: { contains: params.cnpjDigits.slice(0, 8) } }]
          : []),
      ],
    },
    select: { id: true, codigo: true, nomeFantasia: true, cnpj: true, email: true, telefone: true },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  let existingLead: { id: string; codigo: number; nomeFantasia: string } | null = null;
  for (const l of leads) {
    const lCnpjDigits = (l.cnpj || '').replace(/\D/g, '');
    if (params.cnpjDigits && lCnpjDigits && lCnpjDigits === params.cnpjDigits) {
      existingLead = { id: l.id, codigo: l.codigo, nomeFantasia: l.nomeFantasia };
      break;
    }
    if (params.email && (l.email || '').trim().toLowerCase() === params.email) {
      existingLead = { id: l.id, codigo: l.codigo, nomeFantasia: l.nomeFantasia };
      break;
    }
    if (phoneSuffix && phoneSuffix.length >= 8 && (l.telefone || '').replace(/\D/g, '').endsWith(phoneSuffix)) {
      existingLead = { id: l.id, codigo: l.codigo, nomeFantasia: l.nomeFantasia };
      break;
    }
  }

  return { existingClient, existingLead };
}

function buildLeadTitle(data: ValidatedSiteLeadPayload, servicosMatched: string[]): string {
  const empresaLabel = data.empresa.nome || data.contato.nome;
  let servicosLabel = '';
  if (servicosMatched.length === 1) {
    servicosLabel = servicosMatched[0];
  } else if (servicosMatched.length === 2) {
    servicosLabel = `${servicosMatched[0]}, ${servicosMatched[1]}`;
  } else if (servicosMatched.length > 2) {
    servicosLabel = `${servicosMatched[0]}, ${servicosMatched[1]} (+${servicosMatched.length - 2})`;
  } else if (data.formulario === 'materiais') {
    servicosLabel = 'Materiais';
  } else {
    servicosLabel = 'Proposta';
  }

  const baseTitle = `Site — ${servicosLabel} — ${empresaLabel}`;
  const fullTitle = data.teste ? `[TESTE] ${baseTitle}` : baseTitle;
  return fullTitle.slice(0, 220);
}

function buildDetailedAuditNote(
  data: ValidatedSiteLeadPayload,
  servicosMatched: string[],
  segmentoMatched: string | null,
  links: {
    existingClient: { id: string; codigo: number; nomeFantasia: string } | null;
    existingLead: { id: string; codigo: number; nomeFantasia: string } | null;
  }
): string {
  const lines: string[] = [];
  if (data.teste) {
    lines.push('🧪 MODO TESTE ATIVO (excluído das métricas comerciais e conversões Google Ads)');
  }
  lines.push(`🌐 Origem: Site Institucional (${data.formulario === 'proposta' ? 'Pedido de Proposta' : 'Download de Materiais'})`);
  lines.push(`📣 Canal Classificado: ${data.origem.canalClassificado}`);
  lines.push(`🆔 ID Externo: ${data.idExterno}`);

  if (links.existingClient) {
    lines.push(
      `🔗 Vinculado a Cliente já cadastrado: #${links.existingClient.codigo} — ${links.existingClient.nomeFantasia} (sem duplicar cadastro)`
    );
  }
  if (links.existingLead) {
    lines.push(
      `🔗 Histórico anterior encontrado no CRM: Lead #${links.existingLead.codigo} — ${links.existingLead.nomeFantasia}`
    );
  }

  lines.push('');
  lines.push('📋 DADOS DO CONTATO E EMPRESA:');
  lines.push(`• Contato: ${data.contato.nome}${data.contato.cargo ? ` (${data.contato.cargo})` : ''}`);
  lines.push(`• E-mail: ${data.contato.email}`);
  if (data.contato.telefoneOriginal) {
    lines.push(`• Telefone: ${data.contato.telefoneOriginal} (Normalizado: ${data.contato.telefoneNorm || '-'})`);
  }
  if (data.empresa.nome) lines.push(`• Empresa: ${data.empresa.nome}`);
  if (data.empresa.cnpjFormatted) lines.push(`• CNPJ: ${data.empresa.cnpjFormatted}`);

  if (
    servicosMatched.length > 0 ||
    segmentoMatched ||
    data.demanda.cidade ||
    data.demanda.porte ||
    data.demanda.tipoDemanda ||
    data.demanda.mensagem
  ) {
    lines.push('');
    lines.push('🏢 ESCOPO DA DEMANDA:');
    if (servicosMatched.length > 0) lines.push(`• Serviços: ${servicosMatched.join(' · ')}`);
    if (segmentoMatched) lines.push(`• Segmento: ${segmentoMatched}`);
    if (data.demanda.cidade) lines.push(`• Cidade: ${data.demanda.cidade}`);
    if (data.demanda.porte) lines.push(`• Porte Estimado: ${data.demanda.porte}`);
    if (data.demanda.tipoDemanda) lines.push(`• Tipo de Demanda: ${data.demanda.tipoDemanda}`);
    if (data.demanda.mensagem) lines.push(`• Mensagem do Cliente: "${data.demanda.mensagem}"`);
  }

  lines.push('');
  lines.push('📊 RASTREAMENTO DE MÍDIA E UTMs:');
  lines.push(`• utm_source: ${data.origem.utmSource || '-'} | utm_medium: ${data.origem.utmMedium || '-'} | utm_campaign: ${data.origem.utmCampaign || '-'}`);
  if (data.origem.utmTerm || data.origem.utmContent) {
    lines.push(`• utm_term: ${data.origem.utmTerm || '-'} | utm_content: ${data.origem.utmContent || '-'}`);
  }
  if (data.origem.gclid) lines.push(`• gclid: ${data.origem.gclid}`);
  if (data.origem.fbclid) lines.push(`• fbclid: ${data.origem.fbclid}`);
  if (data.origem.paginaEntrada) lines.push(`• Página de Entrada: ${data.origem.paginaEntrada}`);
  if (data.origem.paginaFormulario) lines.push(`• Página do Formulário: ${data.origem.paginaFormulario}`);
  if (data.origem.referencia) lines.push(`• Referência (Referrer): ${data.origem.referencia}`);

  lines.push('');
  lines.push(
    `🔒 Consentimento LGPD: Sim (${data.lgpd.data.toISOString()})${data.lgpd.texto ? ` — "${data.lgpd.texto}"` : ''}`
  );

  return lines.join('\n');
}

async function sendWhatsAppAlertViaTenantOrOfficial(
  tenantId: string,
  phone: string,
  message: string
): Promise<void> {
  const cleanPhone = normalizeBrazilPhone(phone);
  if (!cleanPhone) return;

  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        whatsappInstanceId: true,
        whatsappToken: true,
        whatsappClientToken: true,
        whatsappConnected: true,
      },
    });

    if (tenant?.whatsappInstanceId && tenant?.whatsappToken && tenant?.whatsappClientToken) {
      const url = `https://api.z-api.io/instances/${tenant.whatsappInstanceId}/token/${tenant.whatsappToken}/send-text`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Client-Token': tenant.whatsappClientToken,
        },
        body: JSON.stringify({ phone: cleanPhone, message }),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) return;
    }

    await sendOfficialWhatsAppNotification({
      phone: cleanPhone,
      message,
      fallbackTenantId: tenantId,
    });
  } catch (err) {
    console.warn('[SiteIntegration] Aviso: falha ao disparar alerta WhatsApp:', err);
  }
}

async function dispatchBackgroundCommercialAlerts(params: {
  config: SiteIntegrationConfigRow;
  leadId: string;
  leadCodigo: number;
  leadUrl: string;
  leadTitle: string;
  assignee: { id: string; nome: string; email: string; celular: string | null } | null;
  payload: ValidatedSiteLeadPayload;
  servicosMatched: string[];
  segmentoMatched: string | null;
}): Promise<void> {
  const { config, leadId, leadCodigo, leadUrl, leadTitle, assignee, payload, servicosMatched, segmentoMatched } = params;

  try {
    // 1. Notificações internas em tempo real no sino do SmartBid (Responsável + Gestores/Admins)
    const managersAndAdmins = await prisma.user.findMany({
      where: {
        tenantId: config.tenantId,
        role: { in: ['ADMIN', 'MANAGER'] },
      },
      select: { id: true },
    });

    const recipientIds = new Set<string>();
    if (assignee?.id) recipientIds.add(assignee.id);
    for (const u of managersAndAdmins) recipientIds.add(u.id);

    const prefix = payload.teste ? '🧪 [TESTE] ' : '🚨 ';
    const notifText = `${prefix}Novo Lead do Site (${payload.origem.canalClassificado}): ${payload.empresa.nome || payload.contato.nome} — SLA de retorno: até 2h!`;

    if (recipientIds.size > 0) {
      await prisma.notification.createMany({
        data: Array.from(recipientIds).map((userId) => ({
          userId,
          texto: notifText.slice(0, 250),
          link: `/leads?leadId=${leadId}`,
        })),
      });
    }
  } catch (err) {
    console.warn('[SiteIntegration] Falha ao criar notificações internas:', err);
  }

  // 2. E-mails imediatos para o responsável + lista configurada (ex: comercial@grupojvsserv.com.br)
  try {
    const emailRecipients = new Set<string>();
    if (assignee?.email) emailRecipients.add(assignee.email.trim().toLowerCase());
    if (config.notifyEmails) {
      config.notifyEmails
        .split(/[,;\s]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
        .forEach((e) => emailRecipients.add(e));
    }

    if (emailRecipients.size > 0) {
      const testTag = payload.teste ? '[TESTE] ' : '';
      const subject = `${testTag}🚨 Novo Lead do Site (#${leadCodigo}) — ${payload.empresa.nome || payload.contato.nome} [${payload.origem.canalClassificado}]`;

      const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: #1B4D3E; color: #ffffff; padding: 20px 24px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; opacity: 0.85; font-weight: 700;">
              ${payload.teste ? '🧪 AMBIENTE DE TESTE • ' : ''}ENTRADA AUTOMÁTICA DO SITE • SLA 2 HORAS
            </div>
            <h2 style="margin: 6px 0 0; font-size: 20px;">${leadTitle}</h2>
          </div>
          <div style="padding: 24px; background: #ffffff; color: #1e293b; font-size: 14px; line-height: 1.55;">
            <div style="background: #fef3c7; border: 1px solid #f59e0b; color: #92400e; padding: 10px 14px; border-radius: 8px; margin-bottom: 18px; font-weight: 600;">
              ⏱️ Compromisso comercial no site: retornar para o cliente em até <strong>2 horas</strong> em horário comercial.
            </div>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px;">
              <tr><td style="padding: 6px 0; color: #64748b; width: 150px;"><strong>Formulário:</strong></td><td>${payload.formulario === 'proposta' ? 'Pedido de Proposta' : 'Download de Materiais'}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;"><strong>Contato:</strong></td><td>${payload.contato.nome}${payload.contato.cargo ? ` (${payload.contato.cargo})` : ''}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;"><strong>E-mail:</strong></td><td><a href="mailto:${payload.contato.email}">${payload.contato.email}</a></td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;"><strong>Telefone / WhatsApp:</strong></td><td>${payload.contato.telefoneOriginal || '-'}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;"><strong>Empresa:</strong></td><td>${payload.empresa.nome || '-'}${payload.empresa.cnpjFormatted ? ` • CNPJ ${payload.empresa.cnpjFormatted}` : ''}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;"><strong>Serviços:</strong></td><td>${servicosMatched.join(', ') || '-'}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;"><strong>Segmento / Cidade:</strong></td><td>${segmentoMatched || '-'} ${payload.demanda.cidade ? `• ${payload.demanda.cidade}` : ''}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;"><strong>Porte / Tipo:</strong></td><td>${payload.demanda.porte || '-'} ${payload.demanda.tipoDemanda ? `(${payload.demanda.tipoDemanda})` : ''}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;"><strong>Canal / Campanha:</strong></td><td>${payload.origem.canalClassificado}${payload.origem.utmCampaign ? ` • ${payload.origem.utmCampaign}` : ''}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;"><strong>Responsável CRM:</strong></td><td>${assignee?.nome || 'Fila Comercial'}</td></tr>
            </table>
            ${
              payload.demanda.mensagem
                ? `<div style="background: #f8fafc; border-left: 4px solid #1B4D3E; padding: 12px 14px; margin-bottom: 20px;"><strong>Mensagem do cliente:</strong><br/>${payload.demanda.mensagem.replace(/</g, '&lt;')}</div>`
                : ''
            }
            <div style="text-align: center; margin-top: 22px;">
              <a href="${leadUrl}" style="display: inline-block; background: #1B4D3E; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 8px;">
                Abrir Lead #${leadCodigo} no SmartBid Hub →
              </a>
            </div>
          </div>
        </div>
      `;

      await sendMail({
        to: Array.from(emailRecipients).join(', '),
        subject,
        html,
        text: `${subject}\nContato: ${payload.contato.nome} (${payload.contato.email} / ${payload.contato.telefoneOriginal})\nAbrir no SmartBid: ${leadUrl}`,
      });
    }
  } catch (err) {
    console.warn('[SiteIntegration] Falha ao enviar e-mail de alerta comercial:', err);
  }

  // 3. Alerta instantâneo no WhatsApp do vendedor / telefones configurados (exceto em teste para não gerar ruído externo desnecessário se não configurado)
  try {
    const waPhones = new Set<string>();
    if (config.notifyAssignedWhatsapp && assignee?.celular) {
      const p = normalizeBrazilPhone(assignee.celular);
      if (p) waPhones.add(p);
    }
    if (config.notifyWhatsappPhones) {
      config.notifyWhatsappPhones
        .split(/[,;\s]+/)
        .map((raw) => normalizeBrazilPhone(raw))
        .filter((p): p is string => Boolean(p))
        .forEach((p) => waPhones.add(p));
    }

    if (waPhones.size > 0 && !payload.teste) {
      const waMsg = [
        `🚨 *NOVO LEAD DO SITE (${payload.origem.canalClassificado})*`,
        `⏱️ *SLA:* Retornar em até 2h`,
        ``,
        `🏢 *Empresa:* ${payload.empresa.nome || '-'}`,
        `👤 *Contato:* ${payload.contato.nome}${payload.contato.cargo ? ` (${payload.contato.cargo})` : ''}`,
        `📞 *Tel:* ${payload.contato.telefoneOriginal || '-'}`,
        `✉️ *E-mail:* ${payload.contato.email}`,
        servicosMatched.length > 0 ? `🛠️ *Serviços:* ${servicosMatched.join(', ')}` : '',
        payload.demanda.cidade ? `📍 *Cidade:* ${payload.demanda.cidade}${payload.demanda.porte ? ` • ${payload.demanda.porte}` : ''}` : '',
        `🎯 *Responsável:* ${assignee?.nome || 'Comercial'}`,
        ``,
        `👉 *Abrir no SmartBid:* ${leadUrl}`,
      ]
        .filter(Boolean)
        .join('\n');

      for (const phone of waPhones) {
        await sendWhatsAppAlertViaTenantOrOfficial(config.tenantId, phone, waMsg);
      }
    }
  } catch (err) {
    console.warn('[SiteIntegration] Falha no alerta WhatsApp:', err);
  }
}

export async function ingestSiteLead(params: {
  config: SiteIntegrationConfigRow;
  payload: ValidatedSiteLeadPayload;
  rawBody: Record<string, any>;
}): Promise<
  | { status: 200; body: { ok: true; id: string; duplicado: true } }
  | { status: 201; body: { ok: true; id: string; url: string } }
> {
  const { config, payload, rawBody } = params;
  await ensureSiteIntegrationSchema();

  // 1. Idempotência por (tenantId, id_externo)
  const existingRows = await prisma.$queryRawUnsafe<{ leadId: string }[]>(
    `SELECT "leadId" FROM "SiteLeadIntegration" WHERE "tenantId" = $1 AND "externalId" = $2 LIMIT 1`,
    config.tenantId,
    payload.idExterno
  );

  if (existingRows.length > 0 && existingRows[0].leadId) {
    return {
      status: 200,
      body: {
        ok: true,
        id: existingRows[0].leadId,
        duplicado: true,
      },
    };
  }

  // 2. Correspondência de cadastros existentes (Cliente / Lead) + Catálogos (Segmento / Serviço) + Etapa + Responsável
  const [catalogMatch, entityLinks, stageTarget, assignee] = await Promise.all([
    matchTenantCatalogNames(config.tenantId, payload.demanda.segmento, payload.demanda.servicos),
    findExistingEntitiesForDeduplication(config.tenantId, {
      cnpjDigits: payload.empresa.cnpjDigits,
      email: payload.contato.email,
      telefoneNorm: payload.contato.telefoneNorm,
    }),
    ensureTenantInitialStage(config.tenantId, config.pipelineId, config.stageId),
    resolveAssigneeForSiteLead(config),
  ]);

  const leadTitle = buildLeadTitle(payload, catalogMatch.matchedServicos);

  // Etiquetas estruturadas para filtro rápido no Kanban
  const tagsList: string[] = ['Site', payload.origem.canalClassificado];
  if (payload.formulario === 'proposta') {
    tagsList.push('Orçamento', 'Retornar Hoje');
  } else {
    tagsList.push('Materiais');
  }
  if (payload.teste) {
    tagsList.unshift('TESTE');
  }

  const auditNote = buildDetailedAuditNote(
    payload,
    catalogMatch.matchedServicos,
    catalogMatch.matchedSegmento,
    entityLinks
  );

  // 3. Criação transacional do Lead + Contato + Histórico + Comentário + Registro de Auditoria da Integração
  try {
    const createdLead = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.create({
        data: {
          nomeFantasia: leadTitle,
          razaoSocial: payload.empresa.nome || null,
          cnpj: payload.empresa.cnpjFormatted || null,
          email: payload.contato.email,
          telefone: payload.contato.telefoneNorm || null,
          cidade: payload.demanda.cidade || null,
          segmento: catalogMatch.matchedSegmento || null,
          contatoNome: payload.contato.nome,
          valorEst: 0,
          stageId: stageTarget.stageId,
          pipelineId: stageTarget.pipelineId,
          assignedToId: assignee?.id || null,
          tags: JSON.stringify(tagsList),
          tenantId: config.tenantId,
        },
      });

      await tx.leadContact.create({
        data: {
          leadId: lead.id,
          nome: payload.contato.nome,
          email: payload.contato.email,
          telefone: payload.contato.telefoneNorm || payload.contato.telefoneOriginal || null,
          cargo: payload.contato.cargo || null,
        },
      });

      await tx.leadHistory.create({
        data: {
          leadId: lead.id,
          tipo: 'ENTRADA_SITE',
          descricao: auditNote,
        },
      });

      if (assignee?.id) {
        await tx.comment.create({
          data: {
            leadId: lead.id,
            userId: assignee.id,
            tenantId: config.tenantId,
            texto: auditNote,
          },
        });
      }

      const integrationId = `sli_${crypto.randomBytes(12).toString('hex')}`;
      await tx.$executeRawUnsafe(
        `INSERT INTO "SiteLeadIntegration" (
          "id", "tenantId", "externalId", "leadId", "linkedClientId", "linkedExistingLeadId",
          "formulario", "isTest", "criadoEmSite",
          "contatoNome", "contatoEmail", "contatoTelefone", "contatoCargo",
          "empresaNome", "empresaCnpj",
          "servicos", "servicosTexto", "segmento", "cidade", "porte", "tipoDemanda", "mensagem",
          "utmSource", "utmMedium", "utmCampaign", "utmTerm", "utmContent",
          "gclid", "fbclid", "paginaEntrada", "paginaFormulario", "referencia", "canalOrigem",
          "lgpdConsentimento", "lgpdTexto", "lgpdData", "rawPayload", "createdAt", "updatedAt"
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9,
          $10, $11, $12, $13,
          $14, $15,
          $16::jsonb, $17, $18, $19, $20, $21, $22,
          $23, $24, $25, $26, $27,
          $28, $29, $30, $31, $32, $33,
          $34, $35, $36, $37::jsonb, NOW(), NOW()
        )`,
        integrationId,
        config.tenantId,
        payload.idExterno,
        lead.id,
        entityLinks.existingClient?.id || null,
        entityLinks.existingLead?.id || null,
        payload.formulario,
        payload.teste,
        payload.criadoEm,
        payload.contato.nome,
        payload.contato.email,
        payload.contato.telefoneNorm,
        payload.contato.cargo || null,
        payload.empresa.nome || null,
        payload.empresa.cnpjFormatted || null,
        JSON.stringify(catalogMatch.matchedServicos),
        catalogMatch.matchedServicos.join(' · ') || null,
        catalogMatch.matchedSegmento || null,
        payload.demanda.cidade || null,
        payload.demanda.porte || null,
        payload.demanda.tipoDemanda || null,
        payload.demanda.mensagem || null,
        payload.origem.utmSource || null,
        payload.origem.utmMedium || null,
        payload.origem.utmCampaign || null,
        payload.origem.utmTerm || null,
        payload.origem.utmContent || null,
        payload.origem.gclid || null,
        payload.origem.fbclid || null,
        payload.origem.paginaEntrada || null,
        payload.origem.paginaFormulario || null,
        payload.origem.referencia || null,
        payload.origem.canalClassificado,
        payload.lgpd.consentimento,
        payload.lgpd.texto || null,
        payload.lgpd.data,
        JSON.stringify(rawBody)
      );

      return lead;
    });

    const leadUrl = `${CANONICAL_APP_URL}/leads?leadId=${createdLead.id}`;

    // 4. Dispara alertas comerciais (Sino, E-mail SMTP e WhatsApp) em segundo plano sem travar a resposta HTTP
    void dispatchBackgroundCommercialAlerts({
      config,
      leadId: createdLead.id,
      leadCodigo: createdLead.codigo,
      leadUrl,
      leadTitle,
      assignee,
      payload,
      servicosMatched: catalogMatch.matchedServicos,
      segmentoMatched: catalogMatch.matchedSegmento,
    });

    return {
      status: 201,
      body: {
        ok: true,
        id: createdLead.id,
        url: leadUrl,
      },
    };
  } catch (err: any) {
    // Proteção contra condição de corrida simultânea com mesmo id_externo
    const raceRows = await prisma.$queryRawUnsafe<{ leadId: string }[]>(
      `SELECT "leadId" FROM "SiteLeadIntegration" WHERE "tenantId" = $1 AND "externalId" = $2 LIMIT 1`,
      config.tenantId,
      payload.idExterno
    );
    if (raceRows.length > 0 && raceRows[0].leadId) {
      return {
        status: 200,
        body: {
          ok: true,
          id: raceRows[0].leadId,
          duplicado: true,
        },
      };
    }
    throw err;
  }
}

export interface SiteConversionItem {
  id_externo: string;
  lead_id: string;
  formulario: string;
  gclid: string | null;
  fbclid: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  etapa: string;
  virou_proposta_enviada: boolean;
  virou_contrato_fechado: boolean;
  valor_mensal_estimado: number;
  data_mudanca: string;
}

export async function getSiteConversionsSince(params: {
  tenantId: string;
  sinceDate: Date;
  includeTests?: boolean;
}): Promise<SiteConversionItem[]> {
  await ensureSiteIntegrationSchema();

  const rows = await prisma.$queryRawUnsafe<
    {
      externalId: string;
      leadId: string;
      formulario: string;
      isTest: boolean;
      gclid: string | null;
      fbclid: string | null;
      utmSource: string | null;
      utmMedium: string | null;
      utmCampaign: string | null;
    }[]
  >(
    `SELECT
      "externalId", "leadId", "formulario", "isTest",
      "gclid", "fbclid", "utmSource", "utmMedium", "utmCampaign"
     FROM "SiteLeadIntegration"
     WHERE "tenantId" = $1
       AND ($2::boolean = true OR "isTest" = false)
     ORDER BY "createdAt" DESC
     LIMIT 1000`,
    params.tenantId,
    Boolean(params.includeTests)
  );

  if (rows.length === 0) return [];

  const leadIds = rows.map((r) => r.leadId);
  const leads = await prisma.lead.findMany({
    where: {
      id: { in: leadIds },
      tenantId: params.tenantId,
    },
    include: {
      stage: true,
      history: {
        where: { tipo: { in: ['MUDANCA_FASE', 'CONVERSAO', 'PROPOSTA'] } },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      propostas: {
        include: {
          versoes: {
            orderBy: { versao: 'desc' },
            take: 1,
            select: { precoVenda: true, dataCriacao: true },
          },
          documentosComerciais: {
            select: { status: true, statusAssinatura: true, valorTotal: true, updatedAt: true },
          },
          contrato: {
            select: { status: true, valorMensal: true, updatedAt: true },
          },
        },
      },
    },
  });

  const leadMap = new Map(leads.map((l) => [l.id, l]));
  const results: SiteConversionItem[] = [];

  for (const row of rows) {
    const lead = leadMap.get(row.leadId);
    if (!lead) continue;

    let latestChange = lead.updatedAt;
    if (lead.history[0]?.createdAt && lead.history[0].createdAt > latestChange) {
      latestChange = lead.history[0].createdAt;
    }

    let hasProposal = lead.propostas.length > 0;
    let hasClosedContract = false;
    let bestMonthlyValue = lead.valorEst || 0;

    for (const prop of lead.propostas) {
      if (prop.createdAt > latestChange) latestChange = prop.createdAt;
      const latestVer = prop.versoes[0];
      if (latestVer) {
        if (latestVer.dataCriacao > latestChange) latestChange = latestVer.dataCriacao;
        if (latestVer.precoVenda > bestMonthlyValue) bestMonthlyValue = latestVer.precoVenda;
      }
      const propStatusNorm = stripAccentsLower(prop.status || '');
      if (/^(aceit|aprov|fechad|ganh|contrat)/.test(propStatusNorm)) {
        hasClosedContract = true;
      }
      for (const doc of prop.documentosComerciais) {
        if (doc.updatedAt > latestChange) latestChange = doc.updatedAt;
        if (
          doc.statusAssinatura === 'ASSINADO' ||
          /^(assinad|aprovad|aceit)/.test(stripAccentsLower(doc.status || ''))
        ) {
          hasClosedContract = true;
        }
      }
      if (prop.contrato) {
        hasClosedContract = true;
        if (prop.contrato.updatedAt > latestChange) latestChange = prop.contrato.updatedAt;
        if (prop.contrato.valorMensal > 0) bestMonthlyValue = prop.contrato.valorMensal;
      }
    }

    const stageNorm = stripAccentsLower(lead.stage?.nome || '');
    if (/(proposta|orcamento|cotacao|negociacao|fechad|ganh|contrat|convertid|qualificad)/.test(stageNorm)) {
      hasProposal = true;
    }
    if (/(fechad|ganh|contratad|assinad|convertid)/.test(stageNorm)) {
      hasClosedContract = true;
    }

    if (latestChange < params.sinceDate) continue;

    results.push({
      id_externo: row.externalId,
      lead_id: lead.id,
      formulario: row.formulario,
      gclid: row.gclid || null,
      fbclid: row.fbclid || null,
      utm_source: row.utmSource || null,
      utm_medium: row.utmMedium || null,
      utm_campaign: row.utmCampaign || null,
      etapa: lead.stage?.nome || 'Novo',
      virou_proposta_enviada: hasProposal || hasClosedContract,
      virou_contrato_fechado: hasClosedContract,
      valor_mensal_estimado: Number(bestMonthlyValue.toFixed(2)),
      data_mudanca: latestChange.toISOString(),
    });
  }

  results.sort((a, b) => new Date(b.data_mudanca).getTime() - new Date(a.data_mudanca).getTime());
  return results;
}
