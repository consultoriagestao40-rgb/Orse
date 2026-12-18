import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const FALLBACK_JVS_TENANT_ID = 'cmpplrmri000004jsw45vjg7p';
const FALLBACK_ALLOWED_TENANTS = [
  'cmpplrmri000004jsw45vjg7p', // Grupo JVS
  'cmq59w5gj000104jj9zvps5vq', // SLIMPE - COMERCIO DE ARTIGOS PARA LIMPEZA LTDA
];

export interface AgentAuthContext {
  tenantId: string;
  allowedTenantIds: string[];
  isSaasScope: boolean;
}

export type AgentAuthResult =
  | { ok: true; ctx: AgentAuthContext }
  | { ok: false; response: NextResponse };

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Executa comparação dummy para manter tempo constante mesmo com tamanhos diferentes
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAllowedTenantIds(): { defaultTenantId: string; allowedTenantIds: string[] } {
  const defaultTenantId = (process.env.AGENT_DEFAULT_TENANT_ID || FALLBACK_JVS_TENANT_ID).trim();
  const envAllowed = (process.env.AGENT_ALLOWED_TENANT_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const allowedSet = new Set<string>([
    defaultTenantId,
    ...(envAllowed.length > 0 ? envAllowed : FALLBACK_ALLOWED_TENANTS),
  ]);

  return {
    defaultTenantId,
    allowedTenantIds: Array.from(allowedSet),
  };
}

export function authenticateAgentRequest(request: NextRequest): AgentAuthResult {
  const expectedKey = (process.env.AGENT_API_KEY || '').trim();
  if (!expectedKey) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'AGENT_API_KEY não configurada no servidor.' },
        { status: 503 }
      ),
    };
  }

  const providedKey = (request.headers.get('x-api-key') || '').trim();
  if (!providedKey || !safeEqual(providedKey, expectedKey)) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Unauthorized: header x-api-key ausente ou inválido.' },
        { status: 401 }
      ),
    };
  }

  const { defaultTenantId, allowedTenantIds } = getAllowedTenantIds();
  const requestedTenantId = (request.nextUrl.searchParams.get('tenantId') || '').trim();
  const scope = (request.nextUrl.searchParams.get('scope') || '').trim().toLowerCase();

  let tenantId = defaultTenantId;
  if (requestedTenantId) {
    if (!allowedTenantIds.includes(requestedTenantId)) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            ok: false,
            error: 'Forbidden: tenantId não autorizado para a integração do Grupo JVS.',
          },
          { status: 403 }
        ),
      };
    }
    tenantId = requestedTenantId;
  }

  return {
    ok: true,
    ctx: {
      tenantId,
      allowedTenantIds,
      isSaasScope: scope === 'saas',
    },
  };
}

export async function resolveTenantUser(
  tenantId: string,
  hint?: string | null
): Promise<{ id: string; nome: string; email: string } | null> {
  const cleanHint = String(hint || '').trim();
  if (cleanHint) {
    const matched = await prisma.user.findFirst({
      where: {
        tenantId,
        OR: [
          { id: cleanHint },
          { email: { equals: cleanHint, mode: 'insensitive' } },
          { nome: { contains: cleanHint, mode: 'insensitive' } },
        ],
      },
      select: { id: true, nome: true, email: true },
    });
    if (matched) return matched;
  }

  // Fallback para ADMIN do tenant (preferencialmente Cristiano Silva)
  const admin = await prisma.user.findFirst({
    where: {
      tenantId,
      role: 'ADMIN',
    },
    orderBy: { createdAt: 'asc' },
    select: { id: true, nome: true, email: true },
  });
  if (admin) return admin;

  return prisma.user.findFirst({
    where: { tenantId },
    orderBy: { createdAt: 'asc' },
    select: { id: true, nome: true, email: true },
  });
}

export function clampLimit(raw: string | null, fallback: number, max = 100): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(Math.floor(n), max);
}
