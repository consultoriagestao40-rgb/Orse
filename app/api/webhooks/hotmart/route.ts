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

function getAllowedProductIds(): string[] {
  const raw = process.env.HOTMART_ESCALAS_PRODUCT_ID || '';
  return raw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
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
    const telefone = String(buyer.checkout_phone || buyer.phone || body.phone_number || '').trim() || null;
    const productId = String(product.id ?? product.ucode ?? body.prod ?? '').trim() || null;
    const transaction = String(purchase.transaction || body.transaction || '').trim() || null;

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { ok: true, ignored: true, reason: 'E-mail do comprador ausente no evento' },
        { status: 200 }
      );
    }

    // Se HOTMART_ESCALAS_PRODUCT_ID estiver configurado, filtra apenas os produtos do simulador
    const allowedProducts = getAllowedProductIds();
    if (allowedProducts.length > 0 && productId && !allowedProducts.includes(productId)) {
      return NextResponse.json(
        { ok: true, ignored: true, reason: `Produto ${productId} fora da lista do Simulador` },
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
  });
}
