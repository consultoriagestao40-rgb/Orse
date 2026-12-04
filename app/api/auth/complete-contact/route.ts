import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';

const SUPER_ADMINS = ['admin@smartbidhub.com.br', 'admin@smartbid.com'];

function normalizeBrPhone(raw: unknown): string {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  return d;
}

function isValidBrPhone(digits: string): boolean {
  if (digits.length < 10 || digits.length > 11) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  const ddd = Number(digits.slice(0, 2));
  if (ddd < 11 || ddd > 99) return false;
  return true;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionEmail = cookieStore.get('sb_session')?.value?.toLowerCase().trim();
    if (!sessionEmail || !sessionEmail.includes('@')) {
      return NextResponse.json({ needsContact: false });
    }
    if (SUPER_ADMINS.includes(sessionEmail)) {
      return NextResponse.json({ needsContact: false });
    }

    const user = await prisma.user.findUnique({
      where: { email: sessionEmail },
      include: { tenant: true },
    });

    if (!user) {
      return NextResponse.json({ needsContact: false });
    }

    const userDigits = normalizeBrPhone(user.celular);
    const tenantDigits = normalizeBrPhone(user.tenant?.whatsappPhone);
    const hasPhone = userDigits.length >= 10 || tenantDigits.length >= 10;

    // Exige WhatsApp de qualquer conta em TESTE (ou criada via Google OAuth) que ainda esteja sem celular
    if (!hasPhone && (user.tenant?.plano === 'TESTE' || user.role === 'ADMIN')) {
      const nomeEmpresa = user.tenant?.nomeFantasia || '';
      const isEmpresaGenerica = /^Empresa de\s+/i.test(nomeEmpresa);
      return NextResponse.json({
        needsContact: true,
        nome: user.nome || '',
        email: user.email,
        empresa: isEmpresaGenerica ? '' : nomeEmpresa,
        isEmpresaGenerica,
      });
    }

    return NextResponse.json({ needsContact: false });
  } catch (err) {
    console.error('[complete-contact GET]', err);
    return NextResponse.json({ needsContact: false });
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionEmail = cookieStore.get('sb_session')?.value?.toLowerCase().trim();
    if (!sessionEmail || !sessionEmail.includes('@')) {
      return NextResponse.json({ error: 'Sessão expirada. Faça login novamente.' }, { status: 401 });
    }

    const body = await request.json();
    const celularDigits = normalizeBrPhone(body?.celular);
    const empresaLimpa = String(body?.empresa || '').trim();

    if (!isValidBrPhone(celularDigits)) {
      return NextResponse.json(
        { error: 'Informe um WhatsApp válido com DDD (10 ou 11 dígitos).' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: sessionEmail },
      include: { tenant: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });
    }

    const nomeAtual = user.tenant?.nomeFantasia || '';
    const isEmpresaGenerica = /^Empresa de\s+/i.test(nomeAtual);
    if (isEmpresaGenerica && empresaLimpa.length < 2) {
      return NextResponse.json(
        { error: 'Informe o nome da sua empresa para continuar.' },
        { status: 400 }
      );
    }

    // 1. Atualiza o User
    await prisma.user.update({
      where: { id: user.id },
      data: { celular: celularDigits },
    });

    // 2. Atualiza o Tenant (whatsappPhone e nomeFantasia se informado)
    const novoNomeEmpresa = empresaLimpa.length >= 2 ? empresaLimpa : nomeAtual;
    if (user.tenantId) {
      await prisma.tenant.update({
        where: { id: user.tenantId },
        data: {
          whatsappPhone: celularDigits,
          ...(empresaLimpa.length >= 2 ? { nomeFantasia: empresaLimpa } : {}),
        },
      });
    }

    // 3. Atualiza o SaasLead correspondente (CRM SaaS do Super Admin)
    try {
      const existingLead = await prisma.saasLead.findFirst({
        where: { email: { equals: sessionEmail, mode: 'insensitive' } },
        orderBy: { createdAt: 'desc' },
      });

      if (existingLead) {
        await prisma.saasLead.update({
          where: { id: existingLead.id },
          data: {
            telefone: celularDigits,
            ...(empresaLimpa.length >= 2 ? { empresa: empresaLimpa } : {}),
          },
        });
      }
    } catch (leadErr) {
      console.warn('[complete-contact] Erro ao atualizar SaasLead:', leadErr);
    }

    // 4. Dispara notificação/onboarding se o WhatsApp ainda não tinha sido enviado
    try {
      const { processSaasTrialOnboarding } = await import('@/lib/saas-onboarding');
      await processSaasTrialOnboarding({
        nome: user.nome,
        empresa: novoNomeEmpresa || `Empresa de ${user.nome}`,
        email: user.email,
        celular: celularDigits,
        planoInteresse: 'Teste Grátis 30 Dias (Google - WhatsApp Confirmado)',
        origem: 'GOOGLE_AUTH',
      });
    } catch (onbErr) {
      console.warn('[complete-contact] Aviso onboarding:', onbErr);
    }

    const response = NextResponse.json({
      success: true,
      celular: celularDigits,
      empresa: novoNomeEmpresa,
    });

    // Limpa cookie de pendência
    response.cookies.set('sb_needs_whatsapp', '', {
      maxAge: 0,
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('[complete-contact POST]', err);
    return NextResponse.json(
      { error: 'Não foi possível salvar seu contato. Tente novamente.' },
      { status: 500 }
    );
  }
}
