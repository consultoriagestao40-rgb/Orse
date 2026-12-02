import type { NextRequest } from 'next/server';
import {
  authenticateSiteToken,
  checkSiteRateLimit,
  extractBearerToken,
  getSiteConversionsSince,
} from '@/lib/site-leads-integration';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function jsonResponse(body: Record<string, any>, status: number, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(extraHeaders || {}),
    },
  });
}

export async function GET(request: NextRequest) {
  try {
    const forwardedFor = request.headers.get('x-forwarded-for') || '';
    const clientIp =
      forwardedFor.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip')?.trim() ||
      'unknown';

    const rawToken = extractBearerToken(request);
    const rate = checkSiteRateLimit(`conversions:${clientIp}:${rawToken ? rawToken.slice(0, 16) : 'anon'}`);
    if (!rate.allowed) {
      return jsonResponse(
        { ok: false, erro: 'excesso de requisições; aguarde alguns segundos' },
        429,
        { 'Retry-After': String(rate.retryAfterSec) }
      );
    }

    // Autenticação exclusiva pelo token somente-leitura de conversões (Fase 2)
    const config = await authenticateSiteToken(rawToken, 'conversions');
    if (!config) {
      return jsonResponse({ ok: false, erro: 'não autorizado' }, 401);
    }

    const searchParams = request.nextUrl.searchParams;
    const desdeParam = searchParams.get('desde') || searchParams.get('since');
    const includeTests =
      searchParams.get('incluir_testes') === 'true' || searchParams.get('incluir_testes') === '1';

    let sinceDate: Date;
    if (desdeParam) {
      sinceDate = new Date(desdeParam);
      if (Number.isNaN(sinceDate.getTime())) {
        return jsonResponse(
          {
            ok: false,
            erro: 'parâmetro "desde" inválido; informe uma data ISO 8601 (ex: 2026-12-01T00:00:00-03:00)',
            campos: { desde: 'formato de data inválido' },
          },
          422
        );
      }
    } else {
      sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    }

    const leads = await getSiteConversionsSince({
      tenantId: config.tenantId,
      sinceDate,
      includeTests,
    });

    return jsonResponse(
      {
        ok: true,
        desde: sinceDate.toISOString(),
        total: leads.length,
        leads,
      },
      200
    );
  } catch (err) {
    console.error('[GET /api/integracoes/site/conversoes] Erro interno:', err);
    return jsonResponse(
      { ok: false, erro: 'erro interno ao consultar conversões' },
      500
    );
  }
}

function methodNotAllowed() {
  return jsonResponse(
    { ok: false, erro: 'método não permitido; utilize GET' },
    405,
    { Allow: 'GET' }
  );
}

export async function POST() {
  return methodNotAllowed();
}
export async function PUT() {
  return methodNotAllowed();
}
export async function PATCH() {
  return methodNotAllowed();
}
export async function DELETE() {
  return methodNotAllowed();
}
