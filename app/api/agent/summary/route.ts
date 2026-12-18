import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateAgentRequest } from '@/lib/agent-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = authenticateAgentRequest(request);
  if (!auth.ok) return auth.response;

  const { tenantId, isSaasScope } = auth.ctx;

  try {
    const now = new Date();

    const [
      tenant,
      pipelines,
      leads,
      propostas,
      contratos,
      comodatos,
      pics,
      tasks,
      ataAcoesPendentes,
      saasLeadsSummary,
    ] = await Promise.all([
      prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { id: true, nomeFantasia: true, plano: true },
      }),
      prisma.pipeline.findMany({
        where: { tenantId },
        include: {
          stages: { orderBy: { ordem: 'asc' } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.lead.findMany({
        where: { tenantId },
        select: {
          id: true,
          pipelineId: true,
          stageId: true,
          valorEst: true,
          stage: { select: { id: true, nome: true, ordem: true } },
          pipeline: { select: { id: true, nome: true } },
        },
      }),
      prisma.proposta.findMany({
        where: { tenantId },
        select: {
          id: true,
          status: true,
          versoes: {
            orderBy: { versao: 'desc' },
            take: 1,
            select: {
              versao: true,
              custoTotal: true,
              precoVenda: true,
              margens: true,
            },
          },
        },
      }),
      prisma.contrato.findMany({
        where: { tenantId },
        select: { id: true, status: true, valorMensal: true, valorTotal: true },
      }),
      prisma.contratoComodato.findMany({
        where: { tenantId },
        select: { id: true, status: true, valorMinimoMensal: true },
      }),
      prisma.pic.findMany({
        where: { tenantId },
        select: {
          id: true,
          status: true,
          valorMensal: true,
          stage: { select: { nome: true } },
        },
      }),
      prisma.task.findMany({
        where: { tenantId },
        select: {
          id: true,
          status: true,
          vencimento: true,
          responsavel: { select: { id: true, nome: true } },
        },
      }),
      prisma.ataAcao.findMany({
        where: {
          concluida: false,
          ata: { tenantId },
        },
        select: {
          id: true,
          dataLimite: true,
          responsavel: { select: { id: true, nome: true } },
        },
      }),
      isSaasScope
        ? prisma.saasLead.groupBy({
            by: ['status'],
            _count: { id: true },
            _sum: { valorMensal: true },
          })
        : Promise.resolve(null),
    ]);

    // 1. Funil CRM agrupado por Pipeline e LeadStage
    const pipelineMap = new Map<
      string,
      {
        pipelineId: string;
        pipelineNome: string;
        totalLeads: number;
        valorPotencial: number;
        stages: Map<string, { stageId: string; stageNome: string; ordem: number; count: number; valorPotencial: number }>;
      }
    >();

    for (const p of pipelines) {
      const stagesMap = new Map<string, { stageId: string; stageNome: string; ordem: number; count: number; valorPotencial: number }>();
      for (const s of p.stages) {
        stagesMap.set(s.id, { stageId: s.id, stageNome: s.nome, ordem: s.ordem, count: 0, valorPotencial: 0 });
      }
      pipelineMap.set(p.id, {
        pipelineId: p.id,
        pipelineNome: p.nome,
        totalLeads: 0,
        valorPotencial: 0,
        stages: stagesMap,
      });
    }

    for (const l of leads) {
      const pId = l.pipelineId || 'sem_pipeline';
      const pNome = l.pipeline?.nome || 'Pipeline Principal';
      if (!pipelineMap.has(pId)) {
        pipelineMap.set(pId, {
          pipelineId: pId,
          pipelineNome: pNome,
          totalLeads: 0,
          valorPotencial: 0,
          stages: new Map(),
        });
      }
      const pEntry = pipelineMap.get(pId)!;
      const val = Number(l.valorEst || 0);
      pEntry.totalLeads += 1;
      pEntry.valorPotencial += val;

      const sId = l.stageId || 'sem_estagio';
      const sNome = l.stage?.nome || 'Sem Estágio';
      const sOrdem = l.stage?.ordem ?? 999;
      if (!pEntry.stages.has(sId)) {
        pEntry.stages.set(sId, { stageId: sId, stageNome: sNome, ordem: sOrdem, count: 0, valorPotencial: 0 });
      }
      const sEntry = pEntry.stages.get(sId)!;
      sEntry.count += 1;
      sEntry.valorPotencial += val;
    }

    const crmFunil = Array.from(pipelineMap.values()).map((p) => ({
      pipelineId: p.pipelineId,
      pipelineNome: p.pipelineNome,
      totalLeads: p.totalLeads,
      valorPotencial: Number(p.valorPotencial.toFixed(2)),
      stages: Array.from(p.stages.values())
        .sort((a, b) => a.ordem - b.ordem)
        .map((s) => ({
          stageId: s.stageId,
          stageNome: s.stageNome,
          count: s.count,
          valorPotencial: Number(s.valorPotencial.toFixed(2)),
        })),
    }));

    // 2. Propostas (última versão de cada FPV)
    const propostasPorStatus: Record<string, { count: number; precoVenda: number; custoTotal: number }> = {};
    let totalPrecoVenda = 0;
    let totalCusto = 0;
    let somaMargens = 0;
    let countMargens = 0;

    for (const pr of propostas) {
      const st = pr.status || 'ATIVO';
      const latest = pr.versoes[0];
      const pv = Number(latest?.precoVenda || 0);
      const ct = Number(latest?.custoTotal || 0);

      if (!propostasPorStatus[st]) {
        propostasPorStatus[st] = { count: 0, precoVenda: 0, custoTotal: 0 };
      }
      propostasPorStatus[st].count += 1;
      propostasPorStatus[st].precoVenda += pv;
      propostasPorStatus[st].custoTotal += ct;

      totalPrecoVenda += pv;
      totalCusto += ct;

      const mObj = latest?.margens as any;
      if (mObj && typeof mObj === 'object' && Number.isFinite(Number(mObj.lucro))) {
        somaMargens += Number(mObj.lucro);
        countMargens += 1;
      } else if (pv > 0 && ct > 0) {
        somaMargens += ((pv - ct) / pv) * 100;
        countMargens += 1;
      }
    }

    // 3. Contratos vigentes & comodato
    const isCancelado = (s: string) => /CANCELAD|ENCERRAD|RESCIND|INATIV/i.test(s || '');
    const contratosVigentes = contratos.filter((c) => !isCancelado(c.status));
    const comodatosVigentes = comodatos.filter((c) => !isCancelado(c.status));

    // 4. Operação & Governança (PICs, Tasks pendentes/vencidas por responsável, AtaAcao pendentes)
    const picsAtivos = pics.filter((p) => !/CONCLU|ENCERR|CANCEL|FINALIZ/i.test(p.status || ''));

    const isTaskDone = (s: string) => /CONCLU|FINALIZ|FECHAD|CANCEL|DONE/i.test(s || '');
    const tasksPendentes = tasks.filter((t) => !isTaskDone(t.status));
    const tasksVencidas = tasksPendentes.filter((t) => t.vencimento && new Date(t.vencimento) < now);

    const tasksByOwner = new Map<string, { responsavel: string; pendentes: number; vencidas: number }>();
    for (const t of tasksPendentes) {
      const key = t.responsavel?.id || 'sem_responsavel';
      const nome = t.responsavel?.nome || 'Sem responsável';
      if (!tasksByOwner.has(key)) {
        tasksByOwner.set(key, { responsavel: nome, pendentes: 0, vencidas: 0 });
      }
      const entry = tasksByOwner.get(key)!;
      entry.pendentes += 1;
      if (t.vencimento && new Date(t.vencimento) < now) {
        entry.vencidas += 1;
      }
    }

    const ataAcoesVencidas = ataAcoesPendentes.filter((a) => a.dataLimite && new Date(a.dataLimite) < now);

    return NextResponse.json({
      ok: true,
      generatedAt: now.toISOString(),
      tenant: tenant || { id: tenantId, nomeFantasia: 'Grupo JVS' },
      crm: {
        totalLeads: leads.length,
        valorPotencialTotal: Number(leads.reduce((acc, l) => acc + Number(l.valorEst || 0), 0).toFixed(2)),
        pipelines: crmFunil,
      },
      propostas: {
        total: propostas.length,
        somaPrecoVenda: Number(totalPrecoVenda.toFixed(2)),
        somaCustoTotal: Number(totalCusto.toFixed(2)),
        margemMediaPct: countMargens > 0 ? Number((somaMargens / countMargens).toFixed(2)) : 0,
        porStatus: Object.fromEntries(
          Object.entries(propostasPorStatus).map(([k, v]) => [
            k,
            {
              count: v.count,
              precoVenda: Number(v.precoVenda.toFixed(2)),
              custoTotal: Number(v.custoTotal.toFixed(2)),
            },
          ])
        ),
      },
      contratos: {
        total: contratos.length,
        vigentes: contratosVigentes.length,
        valorMensalVigente: Number(contratosVigentes.reduce((a, c) => a + Number(c.valorMensal || 0), 0).toFixed(2)),
        valorTotalVigente: Number(contratosVigentes.reduce((a, c) => a + Number(c.valorTotal || 0), 0).toFixed(2)),
        comodatosTotal: comodatos.length,
        comodatosVigentes: comodatosVigentes.length,
        comodatosValorMinimoMensal: Number(
          comodatosVigentes.reduce((a, c) => a + Number(c.valorMinimoMensal || 0), 0).toFixed(2)
        ),
      },
      operacaoGovernanca: {
        picsAtivos: picsAtivos.length,
        picsTotal: pics.length,
        tasksPendentes: tasksPendentes.length,
        tasksVencidas: tasksVencidas.length,
        tasksPorResponsavel: Array.from(tasksByOwner.values()).sort((a, b) => b.vencidas - a.vencidas || b.pendentes - a.pendentes),
        ataAcoesPendentes: ataAcoesPendentes.length,
        ataAcoesVencidas: ataAcoesVencidas.length,
      },
      ...(isSaasScope && saasLeadsSummary
        ? {
            saasLeads: saasLeadsSummary.map((g) => ({
              status: g.status,
              count: g._count.id,
              valorMensal: Number((g._sum.valorMensal || 0).toFixed(2)),
            })),
          }
        : {}),
    });
  } catch (err: any) {
    console.error('[GET /api/agent/summary]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Erro ao gerar resumo executivo.' },
      { status: 500 }
    );
  }
}
