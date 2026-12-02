import type { NextRequest } from 'next/server';
import {
  SITE_INTEGRATION_MAX_BODY_BYTES,
  authenticateSiteToken,
  checkSiteRateLimit,
  extractBearerToken,
  ingestSiteLead,
  validateSiteLeadPayload,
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

export async function POST(request: NextRequest) {
  try {
    // 1. Limite de tamanho do corpo (256 KB)
    const contentLength = Number(request.headers.get('content-length') || '0');
    if (contentLength > SITE_INTEGRATION_MAX_BODY_BYTES) {
      return jsonResponse(
        { ok: false, erro: 'corpo da requisição excede o limite de 256 KB' },
        422
      );
    }

    // 2. Rate limit por IP + prefixo do token (60 req/min)
    const forwardedFor = request.headers.get('x-forwarded-for') || '';
    const clientIp =
      forwardedFor.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip')?.trim() ||
      'unknown';

    const rawToken = extractBearerToken(request);
    const rateKey = `inbound:${clientIp}:${rawToken ? rawToken.slice(0, 16) : 'anon'}`;
    const rate = checkSiteRateLimit(rateKey);
    if (!rate.allowed) {
      return jsonResponse(
        { ok: false, erro: 'excesso de envios; aguarde alguns segundos e tente novamente' },
        429,
        { 'Retry-After': String(rate.retryAfterSec) }
      );
    }

    // 3. Autenticação estrita por Bearer Token exclusivo de entrada de leads
    const config = await authenticateSiteToken(rawToken, 'inbound');
    if (!config) {
      return jsonResponse({ ok: false, erro: 'não autorizado' }, 401);
    }

    // 4. Leitura segura do JSON (com validação de tamanho real em bytes)
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, 'utf8') > SITE_INTEGRATION_MAX_BODY_BYTES) {
      return jsonResponse(
        { ok: false, erro: 'corpo da requisição excede o limite de 256 KB' },
        422
      );
    }

    let parsedBody: any;
    try {
      parsedBody = rawText ? JSON.parse(rawText) : null;
    } catch {
      return jsonResponse(
        { ok: false, erro: 'JSON malformado no corpo da requisição', campos: {} },
        422
      );
    }

    // 5. Validação semântica dos campos (proposta vs materiais + LGPD)
    const validation = validateSiteLeadPayload(parsedBody);
    if (!validation.ok) {
      return jsonResponse(
        {
          ok: false,
          erro: validation.erro,
          campos: validation.campos,
        },
        422
      );
    }

    // 6. Gravação idempotente no CRM + disparo assíncrono de notificações
    const result = await ingestSiteLead({
      config,
      payload: validation.data,
      rawBody: parsedBody,
    });

    return jsonResponse(result.body, result.status);
  } catch (err) {
    // Nunca expõe stack trace na resposta externa
    console.error('[POST /api/integracoes/site/leads] Erro interno:', err);
    return jsonResponse(
      { ok: false, erro: 'erro interno ao processar o lead' },
      500
    );
  }
}

function methodNotAllowed() {
  return jsonResponse(
    { ok: false, erro: 'método não permitido; utilize POST' },
    405,
    { Allow: 'POST' }
  );
}

export async function GET() {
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
