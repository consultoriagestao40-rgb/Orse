'use server';

import { prisma } from '@/lib/prisma';
import { getLoggedUser } from '@/app/propostas/actions';
import { revalidatePath } from 'next/cache';
import {
  ensureSiteIntegrationSchema,
  generateSiteApiToken,
} from '@/lib/site-leads-integration';

async function requireAdminOrManager() {
  const user = await getLoggedUser();
  if (!user || !user.tenantId) {
    throw new Error('Usuário não autenticado.');
  }
  if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
    throw new Error('Apenas Administradores ou Gestores podem gerenciar integrações de API.');
  }
  return user;
}

export async function getSiteIntegrationSettings() {
  try {
    const user = await requireAdminOrManager();
    await ensureSiteIntegrationSchema();

    const [cfgRows, pipelines, users, recentLogs] = await Promise.all([
      prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "SiteIntegrationConfig" WHERE "tenantId" = $1 LIMIT 1`,
        user.tenantId
      ),
      prisma.pipeline.findMany({
        where: { tenantId: user.tenantId },
        include: { stages: { orderBy: { ordem: 'asc' } } },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.user.findMany({
        where: { tenantId: user.tenantId },
        select: { id: true, nome: true, email: true, celular: true, role: true },
        orderBy: { nome: 'asc' },
      }),
      prisma.$queryRawUnsafe<any[]>(
        `SELECT
          "id", "externalId", "leadId", "formulario", "isTest",
          "contatoNome", "contatoEmail", "empresaNome",
          "canalOrigem", "utmSource", "utmCampaign", "gclid",
          "lgpdConsentimento", "createdAt"
         FROM "SiteLeadIntegration"
         WHERE "tenantId" = $1
         ORDER BY "createdAt" DESC
         LIMIT 25`,
        user.tenantId
      ),
    ]);

    const raw = cfgRows[0] || null;
    let roundRobinUserIds: string[] = [];
    if (raw?.roundRobinUserIds) {
      if (Array.isArray(raw.roundRobinUserIds)) {
        roundRobinUserIds = raw.roundRobinUserIds.map(String);
      } else if (typeof raw.roundRobinUserIds === 'string') {
        try {
          const parsed = JSON.parse(raw.roundRobinUserIds);
          if (Array.isArray(parsed)) roundRobinUserIds = parsed.map(String);
        } catch {
          roundRobinUserIds = [];
        }
      }
    }

    return {
      success: true,
      config: {
        active: raw ? raw.active !== false : true,
        hasInboundToken: Boolean(raw?.inboundTokenHash),
        inboundTokenHint: raw?.inboundTokenHint || null,
        inboundTokenUpdatedAt: raw?.inboundTokenUpdatedAt
          ? new Date(raw.inboundTokenUpdatedAt).toISOString()
          : null,
        hasConversionsToken: Boolean(raw?.conversionsTokenHash),
        conversionsTokenHint: raw?.conversionsTokenHint || null,
        conversionsTokenUpdatedAt: raw?.conversionsTokenUpdatedAt
          ? new Date(raw.conversionsTokenUpdatedAt).toISOString()
          : null,
        pipelineId: raw?.pipelineId || pipelines[0]?.id || '',
        stageId: raw?.stageId || pipelines[0]?.stages?.[0]?.id || '',
        assignMode: raw?.assignMode === 'ROUND_ROBIN' ? 'ROUND_ROBIN' : 'FIXED',
        assignedUserId: raw?.assignedUserId || user.id,
        roundRobinUserIds,
        notifyEmails: raw?.notifyEmails || '',
        notifyWhatsappPhones: raw?.notifyWhatsappPhones || '',
        notifyAssignedWhatsapp: raw ? raw.notifyAssignedWhatsapp !== false : true,
      },
      pipelines: pipelines.map((p) => ({
        id: p.id,
        nome: p.nome,
        stages: p.stages.map((s) => ({ id: s.id, nome: s.nome, ordem: s.ordem })),
      })),
      users,
      recentLogs: recentLogs.map((r) => ({
        id: String(r.id),
        externalId: String(r.externalId),
        leadId: String(r.leadId),
        formulario: String(r.formulario),
        isTest: Boolean(r.isTest),
        contatoNome: String(r.contatoNome || ''),
        contatoEmail: String(r.contatoEmail || ''),
        empresaNome: r.empresaNome ? String(r.empresaNome) : null,
        canalOrigem: r.canalOrigem ? String(r.canalOrigem) : 'Site',
        utmCampaign: r.utmCampaign ? String(r.utmCampaign) : null,
        hasGclid: Boolean(r.gclid),
        createdAt: new Date(r.createdAt).toISOString(),
      })),
    };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erro ao carregar configurações da integração.' };
  }
}

export async function saveSiteIntegrationSettings(input: {
  active: boolean;
  pipelineId: string;
  stageId: string;
  assignMode: 'FIXED' | 'ROUND_ROBIN';
  assignedUserId: string;
  roundRobinUserIds: string[];
  notifyEmails: string;
  notifyWhatsappPhones: string;
  notifyAssignedWhatsapp: boolean;
}) {
  try {
    const user = await requireAdminOrManager();
    await ensureSiteIntegrationSchema();

    const assignMode = input.assignMode === 'ROUND_ROBIN' ? 'ROUND_ROBIN' : 'FIXED';
    const rrJson = JSON.stringify(Array.isArray(input.roundRobinUserIds) ? input.roundRobinUserIds : []);

    await prisma.$executeRawUnsafe(
      `INSERT INTO "SiteIntegrationConfig" (
        "tenantId", "pipelineId", "stageId", "assignMode", "assignedUserId",
        "roundRobinUserIds", "notifyEmails", "notifyWhatsappPhones",
        "notifyAssignedWhatsapp", "active", "createdAt", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6::jsonb, $7, $8,
        $9, $10, NOW(), NOW()
      )
      ON CONFLICT ("tenantId") DO UPDATE SET
        "pipelineId" = EXCLUDED."pipelineId",
        "stageId" = EXCLUDED."stageId",
        "assignMode" = EXCLUDED."assignMode",
        "assignedUserId" = EXCLUDED."assignedUserId",
        "roundRobinUserIds" = EXCLUDED."roundRobinUserIds",
        "notifyEmails" = EXCLUDED."notifyEmails",
        "notifyWhatsappPhones" = EXCLUDED."notifyWhatsappPhones",
        "notifyAssignedWhatsapp" = EXCLUDED."notifyAssignedWhatsapp",
        "active" = EXCLUDED."active",
        "updatedAt" = NOW()`,
      user.tenantId,
      input.pipelineId || null,
      input.stageId || null,
      assignMode,
      input.assignedUserId || null,
      rrJson,
      (input.notifyEmails || '').trim() || null,
      (input.notifyWhatsappPhones || '').trim() || null,
      Boolean(input.notifyAssignedWhatsapp),
      Boolean(input.active)
    );

    revalidatePath('/admin/settings');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erro ao salvar configurações.' };
  }
}

export async function rotateSiteIntegrationToken(kind: 'inbound' | 'conversions') {
  try {
    const user = await requireAdminOrManager();
    await ensureSiteIntegrationSchema();

    const { rawToken, tokenHash, tokenHint } = generateSiteApiToken(kind);

    if (kind === 'inbound') {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "SiteIntegrationConfig" (
          "tenantId", "inboundTokenHash", "inboundTokenHint", "inboundTokenUpdatedAt", "active", "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, NOW(), true, NOW(), NOW())
        ON CONFLICT ("tenantId") DO UPDATE SET
          "inboundTokenHash" = EXCLUDED."inboundTokenHash",
          "inboundTokenHint" = EXCLUDED."inboundTokenHint",
          "inboundTokenUpdatedAt" = NOW(),
          "updatedAt" = NOW()`,
        user.tenantId,
        tokenHash,
        tokenHint
      );
    } else {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "SiteIntegrationConfig" (
          "tenantId", "conversionsTokenHash", "conversionsTokenHint", "conversionsTokenUpdatedAt", "active", "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, NOW(), true, NOW(), NOW())
        ON CONFLICT ("tenantId") DO UPDATE SET
          "conversionsTokenHash" = EXCLUDED."conversionsTokenHash",
          "conversionsTokenHint" = EXCLUDED."conversionsTokenHint",
          "conversionsTokenUpdatedAt" = NOW(),
          "updatedAt" = NOW()`,
        user.tenantId,
        tokenHash,
        tokenHint
      );
    }

    revalidatePath('/admin/settings');
    return {
      success: true,
      rawToken,
      tokenHint,
      updatedAt: new Date().toISOString(),
    };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erro ao gerar novo token.' };
  }
}

export async function revokeSiteIntegrationToken(kind: 'inbound' | 'conversions') {
  try {
    const user = await requireAdminOrManager();
    await ensureSiteIntegrationSchema();

    if (kind === 'inbound') {
      await prisma.$executeRawUnsafe(
        `UPDATE "SiteIntegrationConfig"
         SET "inboundTokenHash" = NULL, "inboundTokenHint" = NULL, "inboundTokenUpdatedAt" = NOW(), "updatedAt" = NOW()
         WHERE "tenantId" = $1`,
        user.tenantId
      );
    } else {
      await prisma.$executeRawUnsafe(
        `UPDATE "SiteIntegrationConfig"
         SET "conversionsTokenHash" = NULL, "conversionsTokenHint" = NULL, "conversionsTokenUpdatedAt" = NOW(), "updatedAt" = NOW()
         WHERE "tenantId" = $1`,
        user.tenantId
      );
    }

    revalidatePath('/admin/settings');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erro ao revogar token.' };
  }
}

export async function anonymizeSiteLeadLgpd(leadId: string) {
  try {
    const user = await requireAdminOrManager();
    await ensureSiteIntegrationSchema();

    const lead = await prisma.lead.findFirst({
      where: { id: leadId, tenantId: user.tenantId },
    });
    if (!lead) {
      return { success: false, error: 'Lead não encontrado.' };
    }

    await prisma.$transaction(async (tx) => {
      await tx.leadContact.deleteMany({ where: { leadId } });
      await tx.comment.deleteMany({ where: { leadId } });
      await tx.leadHistory.deleteMany({ where: { leadId } });
      await tx.lead.update({
        where: { id: leadId },
        data: {
          nomeFantasia: `Titular Anonimizado (LGPD) #${lead.codigo}`,
          razaoSocial: null,
          cnpj: null,
          email: null,
          telefone: null,
          contatoNome: 'Anonimizado (LGPD)',
        },
      });
      await tx.leadHistory.create({
        data: {
          leadId,
          tipo: 'LGPD',
          descricao: `Dados pessoais anonimizados em atendimento à LGPD por ${user.nome} em ${new Date().toISOString()}.`,
        },
      });
      await tx.$executeRawUnsafe(
        `UPDATE "SiteLeadIntegration"
         SET "contatoNome" = 'ANONIMIZADO_LGPD',
             "contatoEmail" = 'anonimizado@lgpd.invalid',
             "contatoTelefone" = NULL,
             "contatoCargo" = NULL,
             "mensagem" = NULL,
             "rawPayload" = '{"anonimizado_lgpd": true}'::jsonb,
             "updatedAt" = NOW()
         WHERE "leadId" = $1 AND "tenantId" = $2`,
        leadId,
        user.tenantId
      );
    });

    revalidatePath('/leads');
    revalidatePath('/admin/settings');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erro ao anonimizar dados do lead.' };
  }
}
