import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateAgentRequest, clampLimit, resolveTenantUser } from '@/lib/agent-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = authenticateAgentRequest(request);
  if (!auth.ok) return auth.response;

  const { tenantId } = auth.ctx;
  const sp = request.nextUrl.searchParams;
  const stage = (sp.get('stage') || '').trim();
  const search = (sp.get('search') || '').trim();
  const owner = (sp.get('owner') || '').trim();
  const limit = clampLimit(sp.get('limit'), 50, 100);

  try {
    const where: any = { tenantId };
    if (stage) {
      where.stage = {
        OR: [
          { id: stage },
          { nome: { contains: stage, mode: 'insensitive' } },
        ],
      };
    }
    if (owner) {
      where.assignedTo = {
        OR: [
          { id: owner },
          { email: { equals: owner, mode: 'insensitive' } },
          { nome: { contains: owner, mode: 'insensitive' } },
        ],
      };
    }
    if (search) {
      where.OR = [
        { nomeFantasia: { contains: search, mode: 'insensitive' } },
        { razaoSocial: { contains: search, mode: 'insensitive' } },
        { contatoNome: { contains: search, mode: 'insensitive' } },
        { cnpj: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { telefone: { contains: search, mode: 'insensitive' } },
        { cidade: { contains: search, mode: 'insensitive' } },
      ];
    }

    const leads = await prisma.lead.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }],
      take: limit,
      include: {
        stage: { select: { id: true, nome: true, ordem: true } },
        pipeline: { select: { id: true, nome: true } },
        assignedTo: { select: { id: true, nome: true, email: true } },
        contacts: {
          select: { id: true, nome: true, telefone: true, email: true, cargo: true },
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, titulo: true, tipo: true, status: true, dataInicio: true, descricao: true, createdAt: true },
        },
        comments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, texto: true, createdAt: true, user: { select: { nome: true } } },
        },
      },
    });

    const data = leads.map((l) => ({
      id: l.id,
      codigo: l.codigo,
      nomeFantasia: l.nomeFantasia,
      razaoSocial: l.razaoSocial,
      cnpj: l.cnpj,
      email: l.email,
      telefone: l.telefone,
      contatoNome: l.contatoNome,
      cidade: l.cidade,
      uf: l.uf,
      segmento: l.segmento,
      valorEst: Number(l.valorEst || 0),
      tags: l.tags,
      pipeline: l.pipeline,
      stage: l.stage,
      responsavel: l.assignedTo,
      contacts: l.contacts,
      ultimaAtividade: l.activities[0] || null,
      ultimoComentario: l.comments[0]
        ? {
            id: l.comments[0].id,
            texto: l.comments[0].texto,
            autor: l.comments[0].user?.nome || null,
            createdAt: l.comments[0].createdAt,
          }
        : null,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    }));

    return NextResponse.json({
      ok: true,
      tenantId,
      count: data.length,
      leads: data,
    });
  } catch (err: any) {
    console.error('[GET /api/agent/crm-leads]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Erro ao consultar leads do CRM.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = authenticateAgentRequest(request);
  if (!auth.ok) return auth.response;

  const { tenantId } = auth.ctx;

  try {
    const body = await request.json();
    const action = String(body?.action || '').trim().toLowerCase();
    const actor = await resolveTenantUser(tenantId, body?.responsavel || body?.owner || body?.userId);

    if (!actor) {
      return NextResponse.json(
        { ok: false, error: 'Nenhum usuário encontrado no tenant para atribuir a operação.' },
        { status: 400 }
      );
    }

    // MODO A: Adicionar follow-up (Activity ou Comment) em um Lead existente
    if (action === 'followup' || action === 'activity' || action === 'comment' || body?.leadId) {
      const leadId = String(body?.leadId || '').trim();
      if (!leadId) {
        return NextResponse.json({ ok: false, error: 'leadId é obrigatório para registrar follow-up.' }, { status: 400 });
      }

      const lead = await prisma.lead.findFirst({
        where: { id: leadId, tenantId },
        select: { id: true, nomeFantasia: true },
      });
      if (!lead) {
        return NextResponse.json({ ok: false, error: 'Lead não encontrado neste tenant.' }, { status: 404 });
      }

      const texto = String(body?.texto || body?.descricao || body?.comentario || '').trim();
      const titulo = String(body?.titulo || '').trim();

      if (action === 'comment' || (!titulo && texto && !body?.dataInicio)) {
        if (!texto) {
          return NextResponse.json({ ok: false, error: 'texto é obrigatório para criar comentário.' }, { status: 400 });
        }
        // Idempotência básica: evita comentário idêntico nos últimos 5 minutos
        const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
        const dup = await prisma.comment.findFirst({
          where: { leadId: lead.id, tenantId, texto, createdAt: { gte: fiveMinAgo } },
        });
        if (dup) {
          return NextResponse.json({ ok: true, idempotent: true, tipo: 'comment', comment: dup });
        }

        const comment = await prisma.comment.create({
          data: {
            leadId: lead.id,
            userId: actor.id,
            texto,
            tenantId,
          },
        });
        return NextResponse.json({ ok: true, tipo: 'comment', leadId: lead.id, comment }, { status: 201 });
      }

      const actTitulo = titulo || `Follow-up Jarvis — ${lead.nomeFantasia}`;
      const dataInicio = body?.dataInicio ? new Date(body.dataInicio) : new Date();
      const dataFim = body?.dataFim ? new Date(body.dataFim) : new Date(dataInicio.getTime() + 30 * 60 * 1000);

      const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
      const dupAct = await prisma.activity.findFirst({
        where: { leadId: lead.id, tenantId, titulo: actTitulo, createdAt: { gte: fiveMinAgo } },
      });
      if (dupAct) {
        return NextResponse.json({ ok: true, idempotent: true, tipo: 'activity', activity: dupAct });
      }

      const activity = await prisma.activity.create({
        data: {
          leadId: lead.id,
          userId: actor.id,
          titulo: actTitulo,
          descricao: texto || null,
          tipo: String(body?.tipo || 'FOLLOW_UP').toUpperCase(),
          dataInicio,
          dataFim,
          status: String(body?.status || 'PENDENTE').toUpperCase(),
          tenantId,
        },
      });

      return NextResponse.json({ ok: true, tipo: 'activity', leadId: lead.id, activity }, { status: 201 });
    }

    // MODO B: Criar novo Lead comercial
    const nomeFantasia = String(body?.nomeFantasia || body?.empresa || body?.nome || '').trim();
    if (!nomeFantasia) {
      return NextResponse.json(
        { ok: false, error: 'nomeFantasia (ou empresa) é obrigatório para criar um lead.' },
        { status: 400 }
      );
    }

    // Idempotência básica: se já existe lead com mesmo nomeFantasia (ou mesmo CNPJ/telefone) criado nas últimas 24h
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existing = await prisma.lead.findFirst({
      where: {
        tenantId,
        nomeFantasia: { equals: nomeFantasia, mode: 'insensitive' },
        createdAt: { gte: dayAgo },
      },
      include: { stage: { select: { id: true, nome: true } } },
    });
    if (existing) {
      return NextResponse.json({ ok: true, idempotent: true, lead: existing });
    }

    // Resolve pipeline & stage padrão do tenant
    const pipeline = await prisma.pipeline.findFirst({
      where: {
        tenantId,
        ...(body?.pipeline ? { nome: { contains: String(body.pipeline), mode: 'insensitive' } } : {}),
      },
      include: { stages: { orderBy: { ordem: 'asc' } } },
      orderBy: { createdAt: 'asc' },
    });

    let stageId = String(body?.stageId || '').trim();
    if (!stageId && body?.stage && pipeline) {
      const matchedStage = pipeline.stages.find((s) =>
        s.nome.toLowerCase().includes(String(body.stage).toLowerCase())
      );
      stageId = matchedStage?.id || '';
    }
    if (!stageId) {
      stageId = pipeline?.stages[0]?.id || '';
    }
    if (!stageId) {
      const anyStage = await prisma.leadStage.findFirst({
        where: { pipeline: { tenantId } },
        orderBy: { ordem: 'asc' },
      });
      stageId = anyStage?.id || '';
    }
    if (!stageId) {
      return NextResponse.json(
        { ok: false, error: 'Nenhum estágio de funil (LeadStage) configurado para este tenant.' },
        { status: 400 }
      );
    }

    const created = await prisma.lead.create({
      data: {
        nomeFantasia,
        razaoSocial: body?.razaoSocial ? String(body.razaoSocial).trim() : null,
        cnpj: body?.cnpj ? String(body.cnpj).trim() : null,
        email: body?.email ? String(body.email).trim() : null,
        telefone: body?.telefone ? String(body.telefone).trim() : null,
        contatoNome: body?.contatoNome ? String(body.contatoNome).trim() : null,
        cidade: body?.cidade ? String(body.cidade).trim() : null,
        uf: body?.uf ? String(body.uf).trim().toUpperCase() : null,
        segmento: body?.segmento ? String(body.segmento).trim() : null,
        valorEst: Number(body?.valorEst || 0) || 0,
        tags: body?.tags ? String(body.tags).trim() : 'JARVIS',
        pipelineId: pipeline?.id || null,
        stageId,
        assignedToId: actor.id,
        tenantId,
      },
      include: {
        stage: { select: { id: true, nome: true } },
        pipeline: { select: { id: true, nome: true } },
        assignedTo: { select: { id: true, nome: true, email: true } },
      },
    });

    if (body?.observacao || body?.notas) {
      await prisma.comment.create({
        data: {
          leadId: created.id,
          userId: actor.id,
          texto: String(body.observacao || body.notas).trim(),
          tenantId,
        },
      });
    }

    return NextResponse.json({ ok: true, lead: created }, { status: 201 });
  } catch (err: any) {
    console.error('[POST /api/agent/crm-leads]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Erro ao criar lead/follow-up.' },
      { status: 500 }
    );
  }
}
