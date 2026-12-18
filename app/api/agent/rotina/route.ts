import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateAgentRequest, clampLimit, resolveTenantUser } from '@/lib/agent-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = authenticateAgentRequest(request);
  if (!auth.ok) return auth.response;

  const { tenantId } = auth.ctx;
  const sp = request.nextUrl.searchParams;
  const tipo = (sp.get('tipo') || 'all').trim().toLowerCase();
  const status = (sp.get('status') || '').trim();
  const responsavel = (sp.get('responsavel') || '').trim();
  const onlyOverdue = sp.get('onlyOverdue') === 'true';
  const limit = clampLimit(sp.get('limit'), 50, 100);
  const now = new Date();

  try {
    const wantTasks = tipo === 'all' || tipo === 'tasks';
    const wantAtas = tipo === 'all' || tipo === 'atas';
    const wantPics = tipo === 'all' || tipo === 'pics';

    const [tasks, atas, pics] = await Promise.all([
      wantTasks
        ? prisma.task.findMany({
            where: {
              tenantId,
              ...(status ? { status: { contains: status, mode: 'insensitive' } } : {}),
              ...(responsavel
                ? {
                    responsavel: {
                      OR: [
                        { id: responsavel },
                        { email: { equals: responsavel, mode: 'insensitive' } },
                        { nome: { contains: responsavel, mode: 'insensitive' } },
                      ],
                    },
                  }
                : {}),
              ...(onlyOverdue
                ? {
                    vencimento: { lt: now },
                    NOT: { status: { in: ['CONCLUIDA', 'CONCLUÍDA', 'FINALIZADA', 'CANCELADA'] } },
                  }
                : {}),
            },
            orderBy: [{ vencimento: 'asc' }, { createdAt: 'desc' }],
            take: limit,
            include: {
              stage: { select: { id: true, nome: true } },
              criador: { select: { id: true, nome: true, email: true } },
              responsavel: { select: { id: true, nome: true, email: true } },
            },
          })
        : Promise.resolve(null),

      wantAtas
        ? prisma.ata.findMany({
            where: {
              tenantId,
              ...(status ? { status: { contains: status, mode: 'insensitive' } } : {}),
              ...(responsavel
                ? {
                    acoes: {
                      some: {
                        responsavel: {
                          OR: [
                            { id: responsavel },
                            { nome: { contains: responsavel, mode: 'insensitive' } },
                          ],
                        },
                      },
                    },
                  }
                : {}),
              ...(onlyOverdue
                ? {
                    acoes: {
                      some: {
                        concluida: false,
                        dataLimite: { lt: now },
                      },
                    },
                  }
                : {}),
            },
            orderBy: { dataReuniou: 'desc' },
            take: limit,
            include: {
              acoes: {
                include: {
                  responsavel: { select: { id: true, nome: true, email: true } },
                },
                orderBy: { dataLimite: 'asc' },
              },
            },
          })
        : Promise.resolve(null),

      wantPics
        ? prisma.pic.findMany({
            where: {
              tenantId,
              ...(status ? { status: { contains: status, mode: 'insensitive' } } : {}),
            },
            orderBy: { updatedAt: 'desc' },
            take: limit,
            include: {
              stage: { select: { id: true, nome: true, ordem: true } },
              contrato: {
                select: {
                  id: true,
                  status: true,
                  dataInicio: true,
                  valorMensal: true,
                  client: { select: { id: true, nomeFantasia: true, cnpj: true } },
                },
              },
              secoes: {
                orderBy: { ordem: 'asc' },
                include: {
                  acoes: {
                    orderBy: { ordem: 'asc' },
                    include: {
                      responsavel: { select: { id: true, nome: true, email: true } },
                    },
                  },
                },
              },
            },
          })
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      ok: true,
      tenantId,
      ...(tasks !== null
        ? {
            tasks: tasks.map((t) => ({
              id: t.id,
              codigo: t.codigo,
              titulo: t.titulo,
              descricao: t.descricao,
              status: t.status,
              prioridade: t.prioridade,
              vencimento: t.vencimento,
              atrasada: Boolean(t.vencimento && new Date(t.vencimento) < now && !/CONCLU|FINALIZ|CANCEL/i.test(t.status)),
              stage: t.stage,
              criador: t.criador,
              responsavel: t.responsavel,
              createdAt: t.createdAt,
            })),
          }
        : {}),
      ...(atas !== null
        ? {
            atas: atas.map((a) => ({
              id: a.id,
              titulo: a.titulo,
              dataReuniou: a.dataReuniou,
              horaReuniou: a.horaReuniou,
              local: a.local,
              categoria: a.categoria,
              status: a.status,
              criadorNome: a.criadorNome,
              pautas: a.pautas,
              acoes: a.acoes
                .filter((ac) => (!onlyOverdue ? true : !ac.concluida && new Date(ac.dataLimite) < now))
                .map((ac) => ({
                  id: ac.id,
                  item: ac.item,
                  descricao: ac.descricao,
                  dataLimite: ac.dataLimite,
                  concluida: ac.concluida,
                  concluidaEm: ac.concluidaEm,
                  atrasada: !ac.concluida && new Date(ac.dataLimite) < now,
                  responsavel: ac.responsavel,
                })),
            })),
          }
        : {}),
      ...(pics !== null
        ? {
            pics: pics.map((p) => ({
              id: p.id,
              status: p.status,
              valorMensal: p.valorMensal,
              stage: p.stage,
              cliente: p.contrato?.client || null,
              contratoDataInicio: p.contrato?.dataInicio || null,
              secoes: p.secoes.map((s) => ({
                id: s.id,
                nome: s.nome,
                acoes: s.acoes
                  .filter((ac) => {
                    if (onlyOverdue) {
                      return Boolean(ac.dataLimite && new Date(ac.dataLimite) < now && !/CONCLU|FINALIZ/i.test(ac.status));
                    }
                    if (responsavel) {
                      return (
                        ac.responsavel?.id === responsavel ||
                        (ac.responsavel?.nome || '').toLowerCase().includes(responsavel.toLowerCase())
                      );
                    }
                    return true;
                  })
                  .map((ac) => ({
                    id: ac.id,
                    descricao: ac.descricao,
                    status: ac.status,
                    dataLimite: ac.dataLimite,
                    responsavel: ac.responsavel,
                  })),
              })),
            })),
          }
        : {}),
    });
  } catch (err: any) {
    console.error('[GET /api/agent/rotina]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Erro ao consultar rotina (tasks, atas e PICs).' },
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
    const tipo = String(body?.tipo || 'task').trim().toLowerCase();
    const criador = await resolveTenantUser(tenantId, body?.criador || body?.criadorId);

    if (!criador) {
      return NextResponse.json(
        { ok: false, error: 'Nenhum usuário encontrado no tenant.' },
        { status: 400 }
      );
    }

    // MODO A: Criar Ata + AtaAcao
    if (tipo === 'ata') {
      const titulo = String(body?.titulo || '').trim();
      if (!titulo) {
        return NextResponse.json({ ok: false, error: 'titulo é obrigatório para criar uma Ata.' }, { status: 400 });
      }

      const dataReuniou = body?.dataReuniou ? new Date(body.dataReuniou) : new Date();
      const pautas = Array.isArray(body?.pautas) ? body.pautas : body?.pautas ? [String(body.pautas)] : [titulo];
      const consideracoes = String(body?.consideracoes || body?.resumo || 'Ata registrada via Jarvis (CEO).').trim();

      const acoesInput = Array.isArray(body?.acoes) ? body.acoes : [];
      const acoesCreate: Array<{
        item: string;
        descricao: string;
        responsavelId: string;
        dataLimite: Date;
        concluida: boolean;
      }> = [];

      for (let i = 0; i < acoesInput.length; i++) {
        const a = acoesInput[i];
        const desc = String(a?.descricao || '').trim();
        if (!desc) continue;
        const resp = await resolveTenantUser(tenantId, a?.responsavel || a?.responsavelId);
        acoesCreate.push({
          item: String(a?.item || `${i + 1}`),
          descricao: desc,
          responsavelId: resp?.id || criador.id,
          dataLimite: a?.dataLimite ? new Date(a.dataLimite) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          concluida: false,
        });
      }

      const ata = await prisma.ata.create({
        data: {
          titulo,
          dataReuniou,
          horaReuniou: body?.horaReuniou ? String(body.horaReuniou) : null,
          local: body?.local ? String(body.local) : 'Reunião Executiva (Jarvis)',
          pautas,
          participantesPresentes: Array.isArray(body?.participantes)
            ? body.participantes
            : [{ userId: criador.id, nome: criador.nome, email: criador.email, presente: true }],
          consideracoes,
          relatorio: body?.relatorio ? String(body.relatorio) : null,
          categoria: String(body?.categoria || 'Diretoria'),
          status: String(body?.status || 'Finalizada'),
          criadorNome: criador.nome,
          tenantId,
          ...(acoesCreate.length > 0 ? { acoes: { create: acoesCreate } } : {}),
        },
        include: {
          acoes: {
            include: { responsavel: { select: { id: true, nome: true, email: true } } },
          },
        },
      });

      return NextResponse.json({ ok: true, tipo: 'ata', ata }, { status: 201 });
    }

    // MODO B: Criar Task delegada a um usuário da equipe
    const titulo = String(body?.titulo || '').trim();
    if (!titulo) {
      return NextResponse.json({ ok: false, error: 'titulo é obrigatório para criar uma Task.' }, { status: 400 });
    }

    const responsavel = await resolveTenantUser(tenantId, body?.responsavel || body?.responsavelId);

    // Idempotência básica: evita duplicar tarefa idêntica nos últimos 5 min
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    const dupTask = await prisma.task.findFirst({
      where: {
        tenantId,
        titulo: { equals: titulo, mode: 'insensitive' },
        createdAt: { gte: fiveMinAgo },
      },
      include: {
        stage: { select: { id: true, nome: true } },
        responsavel: { select: { id: true, nome: true, email: true } },
      },
    });
    if (dupTask) {
      return NextResponse.json({ ok: true, idempotent: true, tipo: 'task', task: dupTask });
    }

    let stage = await prisma.taskStage.findFirst({
      where: {
        tenantId,
        ...(body?.stage ? { nome: { contains: String(body.stage), mode: 'insensitive' } } : {}),
      },
      orderBy: { ordem: 'asc' },
    });

    if (!stage) {
      stage = await prisma.taskStage.findFirst({
        where: { tenantId },
        orderBy: { ordem: 'asc' },
      });
    }

    if (!stage) {
      stage = await prisma.taskStage.create({
        data: { nome: 'A Fazer', ordem: 0, tenantId },
      });
    }

    const task = await prisma.task.create({
      data: {
        titulo,
        descricao: body?.descricao ? String(body.descricao).trim() : null,
        status: String(body?.status || 'PENDENTE').toUpperCase(),
        prioridade: String(body?.prioridade || 'MEDIA').toUpperCase(),
        vencimento: body?.vencimento ? new Date(body.vencimento) : null,
        stageId: stage.id,
        criadorId: criador.id,
        responsavelId: responsavel?.id || criador.id,
        tenantId,
      },
      include: {
        stage: { select: { id: true, nome: true } },
        criador: { select: { id: true, nome: true, email: true } },
        responsavel: { select: { id: true, nome: true, email: true } },
      },
    });

    return NextResponse.json({ ok: true, tipo: 'task', task }, { status: 201 });
  } catch (err: any) {
    console.error('[POST /api/agent/rotina]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Erro ao criar tarefa ou ata.' },
      { status: 500 }
    );
  }
}
