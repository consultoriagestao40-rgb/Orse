import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const ACCESS_COOKIE_NAME = 'sb_escala_access';

function getSigningSecret(): string {
  return (
    process.env.HOTMART_HOTTOK ||
    process.env.AGENT_API_KEY ||
    process.env.SIMULADOR_ESCALAS_ACCESS_CODES ||
    'smartbid_escalas_cookie_secret_v1'
  );
}

function signCookiePayload(payload: string): string {
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

function verifyCookiePayload(token: string): string | null {
  if (!token) return null;
  const lastDot = token.lastIndexOf('.');
  if (lastDot <= 0) return null;
  const payload = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  const expected = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
  const bufA = Buffer.from(sig);
  const bufB = Buffer.from(expected);
  if (bufA.length !== bufB.length) return null;
  if (!crypto.timingSafeEqual(bufA, bufB)) return null;
  return payload;
}

function getValidAccessCodes(): string[] {
  const raw = process.env.SIMULADOR_ESCALAS_ACCESS_CODES || 'SMARTBID5X2,ESCALA5X2';
  return raw
    .split(',')
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);
}

function setAccessCookie(res: NextResponse, payload: string) {
  res.cookies.set(ACCESS_COOKIE_NAME, signCookiePayload(payload), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 180, // 180 dias
  });
}

export async function GET() {
  const cookieStore = await cookies();
  const sbSession = cookieStore.get('sb_session')?.value || '';
  const rawToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value || '';

  // 1. Assinante logado no SmartBid Hub tem acesso automático
  if (sbSession.includes('@')) {
    return NextResponse.json({ authorized: true, mode: 'smartbid_session', email: sbSession });
  }

  // 2. Verifica cookie assinado do Simulador
  const payload = verifyCookiePayload(rawToken);
  if (!payload) {
    return NextResponse.json({ authorized: false });
  }

  if (payload === 'vip_code') {
    return NextResponse.json({ authorized: true, mode: 'vip_code' });
  }

  if (payload.startsWith('email:')) {
    const email = payload.slice('email:'.length).trim().toLowerCase();
    try {
      const record = await prisma.simuladorEscalasAccess.findUnique({ where: { email } });
      const isExpired = Boolean(record?.expiresAt && record.expiresAt.getTime() < Date.now());
      if (record && record.status === 'ACTIVE' && !isExpired) {
        return NextResponse.json({
          authorized: true,
          mode: 'hotmart_email',
          email: record.email,
          nome: record.nome,
        });
      }
    } catch (err) {
      console.error('[Simulador Verify GET] Erro ao consultar Postgres:', err);
    }

    // Revogado (reembolso/chargeback) ou expirado -> limpa cookie imediatamente
    const res = NextResponse.json({ authorized: false, revoked: true });
    res.cookies.delete(ACCESS_COOKIE_NAME);
    return res;
  }

  return NextResponse.json({ authorized: false });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: 'check_email' | 'set_password' | 'login' | 'code';
      email?: string;
      password?: string;
      code?: string;
    };

    const action = body.action || (body.code ? 'code' : 'check_email');

    // A) Fluxo opcional por Código VIP (cortesia / acesso interno)
    if (action === 'code') {
      const typed = (body.code || '').trim().toUpperCase();
      if (!typed) {
        return NextResponse.json(
          { authorized: false, error: 'Digite o código de acesso VIP.' },
          { status: 400 }
        );
      }
      const validCodes = getValidAccessCodes();
      if (!validCodes.includes(typed)) {
        return NextResponse.json(
          { authorized: false, error: 'Código VIP inválido.' },
          { status: 401 }
        );
      }
      const res = NextResponse.json({ authorized: true, mode: 'vip_code' });
      setAccessCookie(res, 'vip_code');
      return res;
    }

    const email = (body.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { authorized: false, error: 'Informe um e-mail válido.' },
        { status: 400 }
      );
    }

    const record = await prisma.simuladorEscalasAccess.findUnique({ where: { email } });

    if (!record) {
      return NextResponse.json(
        {
          authorized: false,
          found: false,
          error:
            'E-mail não encontrado. Utilize exatamente o mesmo e-mail usado na compra pela Hotmart (aguarde alguns segundos se acabou de pagar via Pix).',
        },
        { status: 404 }
      );
    }

    if (record.status !== 'ACTIVE') {
      return NextResponse.json(
        {
          authorized: false,
          found: true,
          revoked: true,
          error:
            'O acesso para este e-mail está desativado (reembolso, cancelamento ou chargeback registrado na Hotmart).',
        },
        { status: 403 }
      );
    }

    if (record.expiresAt && record.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        {
          authorized: false,
          found: true,
          expired: true,
          error: 'Sua licença anual (12 meses) expirou. Renove para continuar utilizando.',
        },
        { status: 403 }
      );
    }

    // B) Passo 1: checar se é primeiro acesso (precisa definir senha) ou login com senha existente
    if (action === 'check_email') {
      return NextResponse.json({
        authorized: false,
        found: true,
        needsPassword: !record.passwordHash,
        nome: record.nome,
        email: record.email,
      });
    }

    const password = (body.password || '').trim();

    // C) Passo 2A: Primeiro acesso — comprador define sua senha pessoal
    if (action === 'set_password') {
      if (record.passwordHash) {
        return NextResponse.json(
          { authorized: false, error: 'Este e-mail já possui senha cadastrada. Faça login com sua senha.' },
          { status: 409 }
        );
      }
      if (password.length < 6) {
        return NextResponse.json(
          { authorized: false, error: 'Crie uma senha com pelo menos 6 caracteres.' },
          { status: 400 }
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);
      await prisma.simuladorEscalasAccess.update({
        where: { email },
        data: { passwordHash, lastAccessAt: new Date() },
      });

      const res = NextResponse.json({
        authorized: true,
        mode: 'hotmart_email',
        email: record.email,
        nome: record.nome,
      });
      setAccessCookie(res, `email:${record.email}`);
      return res;
    }

    // D) Passo 2B: Acesso recorrente — valida senha cadastrada
    if (action === 'login') {
      if (!record.passwordHash) {
        return NextResponse.json({
          authorized: false,
          found: true,
          needsPassword: true,
          error: 'Defina sua senha de primeiro acesso para entrar.',
        });
      }
      const match = await bcrypt.compare(password, record.passwordHash);
      if (!match) {
        return NextResponse.json(
          { authorized: false, error: 'Senha incorreta. Tente novamente.' },
          { status: 401 }
        );
      }

      await prisma.simuladorEscalasAccess.update({
        where: { email },
        data: { lastAccessAt: new Date() },
      });

      const res = NextResponse.json({
        authorized: true,
        mode: 'hotmart_email',
        email: record.email,
        nome: record.nome,
      });
      setAccessCookie(res, `email:${record.email}`);
      return res;
    }

    return NextResponse.json({ authorized: false, error: 'Ação inválida.' }, { status: 400 });
  } catch (err) {
    console.error('[Simulador Verify POST] Erro:', err);
    return NextResponse.json(
      { authorized: false, error: 'Erro ao validar acesso. Tente novamente.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authorized: false });
  res.cookies.delete(ACCESS_COOKIE_NAME);
  return res;
}
