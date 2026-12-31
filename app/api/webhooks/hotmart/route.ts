import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function normalizePhoneForMeta(raw: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

function getAllowedProductIds(): string[] {
  const raw = process.env.HOTMART_ESCALAS_PRODUCT_ID || '';
  return raw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

function resolveEventSourceUrl(productId: string | null): string {
  if (productId === '9451977') return 'https://www.smartbidhub.com.br/oferta-escalas';
  if (productId === '9415604' || productId === '9415642') return 'https://www.smartbidhub.com.br/planilha';
  if (productId === '9107863') return 'https://www.smartbidhub.com.br/academy';
  return 'https://www.smartbidhub.com.br';
}

const GRANT_EVENTS = new Set([
  'PURCHASE_APPROVED',
  'PURCHASE_COMPLETE',
  'PURCHASE_COMPLETED',
]);

const REVOKE_EVENTS = new Set([
  'PURCHASE_REFUNDED',
  'PURCHASE_CHARGEBACK',
  'PURCHASE_CANCELED',
  'PURCHASE_CANCELLED',
  'PURCHASE_PROTEST',
  'PURCHASE_DELAYED',
  'SUBSCRIPTION_CANCELLATION',
]);

async function sendMetaCapiPurchase(params: {
  email: string;
  nome: string | null;
  telefone: string | null;
  productId: string | null;
  productName: string | null;
  transaction: string | null;
  value: number;
  currency: string;
}): Promise<{ sent: boolean; status?: number; eventsReceived?: number; error?: string }> {
  const pixelId = (
    process.env.META_PIXEL_ID ||
    process.env.NEXT_PUBLIC_META_PIXEL_ID ||
    '1173511775363452'
  ).trim();
  const accessToken = (
    process.env.META_CAPI_ACCESS_TOKEN ||
    process.env.META_ACCESS_TOKEN ||
    ''
  ).trim();

  if (!pixelId || !accessToken) {
    return { sent: false, error: 'META_CAPI_ACCESS_TOKEN não configurado' };
  }

  const normalizedPhone = normalizePhoneForMeta(params.telefone);
  const nameParts = (params.nome || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const userData: Record<string, string[]> = {
    em: [sha256Hex(params.email.trim().toLowerCase())],
    country: [sha256Hex('br')],
  };
  if (normalizedPhone) {
    userData.ph = [sha256Hex(normalizedPhone)];
  }
  if (nameParts.length > 0) {
    userData.fn = [sha256Hex(nameParts[0])];
    if (nameParts.length > 1) {
      userData.ln = [sha256Hex(nameParts[nameParts.length - 1])];
    }
  }

  const eventId =
    params.transaction ||
    `hotmart_${params.productId || 'prod'}_${sha256Hex(params.email).slice(0, 12)}_${Date.now()}`;

  const customData: Record<string, any> = {
    value: Number.isFinite(params.value) && params.value > 0 ? Number(params.value.toFixed(2)) : 0,
    currency: (params.currency || 'BRL').toUpperCase(),
    content_type: 'product',
  };
  if (params.productId) {
    customData.content_ids = [params.productId];
  }
  if (params.productName) {
    customData.content_name = params.productName;
  }
  if (params.transaction) {
    customData.order_id = params.transaction;
  }

  const payload: Record<string, any> = {
    data: [
      {
        event_name: 'Purchase',
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: 'website',
        event_source_url: resolveEventSourceUrl(params.productId),
        user_data: userData,
        custom_data: customData,
      },
    ],
  };

  if (process.env.META_CAPI_TEST_EVENT_CODE) {
    payload.test_event_code = process.env.META_CAPI_TEST_EVENT_CODE.trim();
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const json = (await res.json().catch(() => ({}))) as Record<string, any>;
    if (!res.ok) {
      console.error('[Hotmart -> Meta CAPI] Falha HTTP', res.status, json);
      return {
        sent: false,
        status: res.status,
        error: json?.error?.message || `HTTP ${res.status}`,
      };
    }
    return {
      sent: true,
      status: res.status,
      eventsReceived: json?.events_received ?? 1,
    };
  } catch (err: any) {
    console.error('[Hotmart -> Meta CAPI] Erro de rede:', err);
    return { sent: false, error: err?.message || 'Erro de rede Meta CAPI' };
  }
}

export async function POST(request: Request) {
  try {
    const expectedHottok = (process.env.HOTMART_HOTTOK || '').trim();
    const headerHottok = (request.headers.get('x-hotmart-hottok') || '').trim();

    const body = (await request.json().catch(() => null)) as Record<string, any> | null;
    if (!body) {
      return NextResponse.json({ ok: false, error: 'Payload inválido' }, { status: 400 });
    }

    const bodyHottok = typeof body.hottok === 'string' ? body.hottok.trim() : '';
    const receivedHottok = headerHottok || bodyHottok;

    if (!expectedHottok) {
      return NextResponse.json(
        { ok: false, error: 'HOTMART_HOTTOK não configurado no servidor' },
        { status: 500 }
      );
    }

    if (!receivedHottok || !timingSafeCompare(receivedHottok, expectedHottok)) {
      return NextResponse.json({ ok: false, error: 'Hottok inválido' }, { status: 401 });
    }

    // Suporte a Hotmart Webhook v2.0 e v1.0
    const event = String(body.event || body.status || '').trim().toUpperCase();
    const buyer = body.data?.buyer || {};
    const product = body.data?.product || {};
    const purchase = body.data?.purchase || {};

    const email = String(buyer.email || body.email || '').trim().toLowerCase();
    const nome = String(buyer.name || body.name || '').trim() || null;
    const telefone =
      String(
        buyer.checkout_phone ||
          buyer.phone ||
          body.phone_number ||
          ''
      ).trim() || null;
    const productId = String(product.id ?? product.ucode ?? body.prod ?? '').trim() || null;
    const productName = String(product.name || body.prod_name || '').trim() || null;
    const transaction = String(purchase.transaction || body.transaction || '').trim() || null;

    const rawPrice =
      purchase.price?.value ??
      purchase.full_price?.value ??
      purchase.original_offer_price?.value ??
      body.price ??
      0;
    const purchaseValue = Number(rawPrice) || 0;
    const purchaseCurrency = String(
      purchase.price?.currency_value ||
        purchase.full_price?.currency_value ||
        body.currency ||
        'BRL'
    ).trim();

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { ok: true, ignored: true, reason: 'E-mail do comprador ausente no evento' },
        { status: 200 }
      );
    }

    // 1) META CAPI SERVER-SIDE PURCHASE (para TODOS os produtos da conta, ANTES do filtro de /escalas!)
    let metaCapi: { sent: boolean; status?: number; eventsReceived?: number; error?: string } | null = null;
    if (GRANT_EVENTS.has(event)) {
      metaCapi = await sendMetaCapiPurchase({
        email,
        nome,
        telefone,
        productId,
        productName,
        transaction,
        value: purchaseValue,
        currency: purchaseCurrency,
      });
    }

    // 2) Controle de acesso ao /escalas no Postgres (filtrado por HOTMART_ESCALAS_PRODUCT_ID)
    const allowedProducts = getAllowedProductIds();
    if (allowedProducts.length > 0 && productId && !allowedProducts.includes(productId)) {
      return NextResponse.json(
        {
          ok: true,
          accessIgnored: true,
          reason: `Produto ${productId} não pertence ao /escalas (Purchase CAPI processado)`,
          metaCapi,
        },
        { status: 200 }
      );
    }

    if (GRANT_EVENTS.has(event)) {
      const expiresAt = new Date();
      expiresAt.setFullYear(expiresAt.getFullYear() + 1); // Validade de 12 meses

      const record = await prisma.simuladorEscalasAccess.upsert({
        where: { email },
        create: {
          email,
          nome,
          telefone,
          status: 'ACTIVE',
          hotmartProductId: productId,
          hotmartTransaction: transaction,
          hotmartLastEvent: event,
          expiresAt,
        },
        update: {
          nome: nome || undefined,
          telefone: telefone || undefined,
          status: 'ACTIVE',
          hotmartProductId: productId || undefined,
          hotmartTransaction: transaction || undefined,
          hotmartLastEvent: event,
          expiresAt,
        },
      });

      return NextResponse.json({
        ok: true,
        action: 'GRANTED',
        email: record.email,
        status: record.status,
        expiresAt: record.expiresAt,
        metaCapi,
      });
    }

    if (REVOKE_EVENTS.has(event)) {
      const existing = await prisma.simuladorEscalasAccess.findUnique({ where: { email } });
      if (existing) {
        await prisma.simuladorEscalasAccess.update({
          where: { email },
          data: {
            status: 'REVOKED',
            hotmartLastEvent: event,
          },
        });
      }

      return NextResponse.json({
        ok: true,
        action: 'REVOKED',
        email,
        event,
      });
    }

    // Outros eventos informativos da Hotmart (ex.: PURCHASE_BILLET_PRINTED, SWITCH_PLAN)
    return NextResponse.json({ ok: true, ignored: true, event });
  } catch (err) {
    console.error('[Hotmart Webhook] Erro ao processar evento:', err);
    return NextResponse.json({ ok: false, error: 'Erro interno no webhook' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: '/api/webhooks/hotmart',
    configured: Boolean(process.env.HOTMART_HOTTOK),
    metaCapiConfigured: Boolean(process.env.META_CAPI_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN),
  });
}
