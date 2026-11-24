import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { extractAttributionFromRequest, sendMetaCapiEvent } from '@/lib/marketing-attribution'

function normalizeLocalBrPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.startsWith('55') && digits.length >= 12) {
    return digits.slice(2)
  }
  return digits
}

function maskEmailHint(email: string): string {
  const [local, domain] = String(email || '').split('@')
  if (!local || !domain) return email
  if (local.length <= 3) return `${local[0] || '*'}***@${domain}`
  return `${local.slice(0, 3)}***${local.slice(-2)}@${domain}`
}

export async function POST(request: Request) {
  try {
    const { nome, email, password, empresa, celular, plano, attribution: rawAttribution, eventId } = await request.json()
    const attribution = extractAttributionFromRequest(request, rawAttribution)

    if (!nome || !email || !password || !empresa?.trim()) {
      return NextResponse.json({ error: 'Nome, empresa, e-mail e senha são obrigatórios.' }, { status: 400 })
    }

    const celularDigits = normalizeLocalBrPhone(celular)
    if (celularDigits.length < 10) {
      return NextResponse.json({ error: 'Informe um WhatsApp válido com DDD.' }, { status: 400 })
    }

    const emailNorm = email.toLowerCase().trim()

    // Validação da Política de Senhas Fortes
    const { validatePasswordStrength, hashPassword } = await import('@/lib/security')
    const passwordCheck = validatePasswordStrength(password)
    if (!passwordCheck.valid) {
      return NextResponse.json(
        {
          error:
            passwordCheck.errors[0] ||
            'Por favor, crie uma senha mais forte (mínimo 8 caracteres com maiúsculas, números e símbolos).',
        },
        { status: 400 }
      )
    }

    // 1. Verifica se já existe usuário com este e-mail exato
    const existingByEmail = await prisma.user.findUnique({
      where: { email: emailNorm },
      include: { tenant: true },
    })

    if (existingByEmail && existingByEmail.emailVerified) {
      return NextResponse.json(
        { error: 'Já existe uma conta ativa com este e-mail. Clique em "Entrar" para fazer login.' },
        { status: 409 }
      )
    }

    // 2. Verifica se já existe conta (ativa ou pendente de e-mail) com o MESMO WhatsApp (DDD + número)
    const phoneMatches = await prisma.user.findMany({
      where: {
        OR: [
          { celular: celularDigits },
          { celular: `55${celularDigits}` },
          { tenant: { whatsappPhone: celularDigits } },
          { tenant: { whatsappPhone: `55${celularDigits}` } },
        ],
      },
      include: { tenant: true },
      orderBy: { createdAt: 'desc' },
    })

    const verifiedSamePhone = phoneMatches.find((u) => u.emailVerified && u.tenant?.ativo !== false)
    if (verifiedSamePhone) {
      return NextResponse.json(
        {
          error: `Este WhatsApp já possui uma conta ativa vinculada ao e-mail ${maskEmailHint(
            verifiedSamePhone.email
          )}. Clique em "Entrar" para acessar seu painel.`,
        },
        { status: 409 }
      )
    }

    // 3. Se existe um cadastro PENDENTE (emailVerified === false) do mesmo e-mail ou do mesmo WhatsApp
    // (ex.: usuário clicou em "Corrigir e-mail informado" ou digitou nome da empresa/e-mail com erro),
    // reaproveita e atualiza o mesmo Tenant/User sem duplicar conta, WhatsApp ou evento StartTrial no Meta Ads!
    const pendingCandidate =
      existingByEmail ||
      phoneMatches.find((u) => !u.emailVerified && u.tenant?.plano === 'TESTE')

    const hashedPassword = await hashPassword(password)
    const { generateVerificationToken, sendVerificationEmail } = await import('@/lib/email-verification')
    const verificationToken = generateVerificationToken()
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 horas

    if (pendingCandidate && pendingCandidate.tenantId) {
      await prisma.tenant.update({
        where: { id: pendingCandidate.tenantId },
        data: {
          nomeFantasia: empresa.trim(),
          whatsappPhone: celularDigits,
        },
      })

      const updatedUser = await prisma.user.update({
        where: { id: pendingCandidate.id },
        data: {
          nome: nome.trim(),
          email: emailNorm,
          password: hashedPassword,
          celular: celularDigits,
          emailVerificationToken: verificationToken,
          emailVerificationExpiresAt: verificationExpiresAt,
        },
      })

      // Sincroniza eventual correção de e-mail/empresa no CRM SaaS sem disparar novo WhatsApp
      const phoneTail8 = celularDigits.slice(-8)
      await prisma.saasLead
        .updateMany({
          where: {
            OR: [
              { email: pendingCandidate.email },
              ...(phoneTail8.length === 8 ? [{ telefone: { contains: phoneTail8 } }] : []),
            ],
          },
          data: {
            nome: nome.trim(),
            empresa: empresa.trim(),
            email: emailNorm,
          },
        })
        .catch(() => {})

      try {
        await sendVerificationEmail({
          email: updatedUser.email,
          nome: updatedUser.nome,
          token: verificationToken,
        })
      } catch (mailErr) {
        console.error('Falha ao reenviar e-mail de verificação na correção de cadastro:', mailErr)
      }

      return NextResponse.json({
        success: true,
        reusedPendingAccount: true,
        requireVerification: true,
        email: updatedUser.email,
        message: 'Dados atualizados! Enviamos o link de confirmação para o e-mail corrigido.',
      })
    }

    // 4. Novo cadastro inédito: cria Tenant isolado em período de Teste Grátis
    const tenant = await prisma.tenant.create({
      data: {
        nomeFantasia: empresa.trim(),
        cnpj: `TEMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        plano: 'TESTE',
        trialStartedAt: new Date(),
        limiteUsuarios: 3,
        whatsappPhone: celularDigits,
        features: {
          entregas: false,
          ativos: false,
          erpflex: false,
          ...(attribution ? { attribution } : {}),
        } as any,
      },
    })
    const tenantId = tenant.id

    const user = await prisma.user.create({
      data: {
        nome: nome.trim(),
        email: emailNorm,
        password: hashedPassword,
        role: 'ADMIN',
        celular: celularDigits,
        tenantId,
        emailVerified: false,
        mustChangePassword: false,
        emailVerificationToken: verificationToken,
        emailVerificationExpiresAt: verificationExpiresAt,
      },
      include: { tenant: true },
    })

    // Dispara o e-mail de ativação com o link seguro
    try {
      await sendVerificationEmail({
        email: user.email,
        nome: user.nome,
        token: verificationToken,
      })
    } catch (mailErr) {
      console.error('Falha ao disparar e-mail de verificação no registro:', mailErr)
    }

    // Dispara Boas-Vindas no WhatsApp Oficial e registra o Lead no CRM do Super Admin (1 única vez por cliente)
    try {
      const { processSaasTrialOnboarding } = await import('@/lib/saas-onboarding')
      await processSaasTrialOnboarding({
        nome: user.nome,
        empresa: empresa.trim(),
        email: user.email,
        celular: celularDigits,
        planoInteresse: plano || 'Teste Grátis 30 Dias',
        origem: 'CADASTRO_TRIAL_30D',
        attribution,
      })
    } catch (onbErr) {
      console.error('Falha ao processar onboarding SaaS no registro:', onbErr)
    }

    // Dispara eventos server-side na Meta Conversions API (CAPI) com desduplicação via eventId
    try {
      const baseEventId = typeof eventId === 'string' && eventId ? eventId : `srv_trial_${tenant.id}`
      await Promise.all([
        sendMetaCapiEvent({
          eventName: 'CompleteRegistration',
          eventId: `${baseEventId}_reg`,
          request,
          email: user.email,
          phone: celularDigits,
          fullName: user.nome,
          attribution,
          customData: { content_name: plano || 'Trial 30 Dias', status: 'registered' },
        }),
        sendMetaCapiEvent({
          eventName: 'StartTrial',
          eventId: baseEventId,
          request,
          email: user.email,
          phone: celularDigits,
          fullName: user.nome,
          attribution,
          customData: { content_name: plano || 'Trial 30 Dias', value: 149, currency: 'BRL' },
        }),
      ])
    } catch (capiErr) {
      console.warn('Aviso Meta CAPI no registro:', capiErr)
    }

    return NextResponse.json({
      success: true,
      requireVerification: true,
      email: user.email,
      message: 'Conta criada com sucesso! Enviamos um link de confirmação para o seu e-mail.',
    })
  } catch (error: any) {
    console.error('Register Error:', error)
    return NextResponse.json({ error: error.message || 'Erro interno no servidor.' }, { status: 500 })
  }
}
