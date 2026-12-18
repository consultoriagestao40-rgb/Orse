import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateAgentRequest } from '@/lib/agent-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = authenticateAgentRequest(request);
  if (!auth.ok) return auth.response;

  const { tenantId } = auth.ctx;
  const sp = request.nextUrl.searchParams;
  const uf = (sp.get('uf') || '').trim().toUpperCase();
  const search = (sp.get('search') || '').trim();

  try {
    const cctWhere: any = { tenantId };
    if (uf) {
      cctWhere.uf = uf;
    }
    if (search) {
      cctWhere.OR = [
        { nome: { contains: search, mode: 'insensitive' } },
        { cidade: { contains: search, mode: 'insensitive' } },
        { cargos: { some: { nome: { contains: search, mode: 'insensitive' } } } },
      ];
    }

    const [ccts, escalas] = await Promise.all([
      prisma.cCT.findMany({
        where: cctWhere,
        orderBy: [{ vigenciaFim: 'desc' }, { nome: 'asc' }],
        include: {
          cargos: {
            ...(search
              ? {
                  // Se o filtro bate no nome de algum cargo mas não no nome da CCT, o cliente ainda vê os cargos
                }
              : {}),
            orderBy: { nome: 'asc' },
            select: {
              id: true,
              nome: true,
              pisoSalarial: true,
              adicionalCopa: true,
              gratificacoes: true,
              assiduidade: true,
              insalubridadePercent: true,
            },
          },
        },
      }),
      prisma.escala.findMany({
        where: { tenantId },
        orderBy: { nome: 'asc' },
        select: {
          id: true,
          nome: true,
          diasTrabalhadosMes: true,
          horasMensais: true,
        },
      }),
    ]);

    const data = ccts.map((c) => ({
      id: c.id,
      nome: c.nome,
      uf: c.uf,
      cidade: c.cidade,
      vigenciaInicio: c.vigenciaInicio,
      vigenciaFim: c.vigenciaFim,
      salarioMinimo: c.salarioMinimo,
      insalubridadeBase: c.insalubridadeBase,
      beneficios: {
        vaValor: c.vaValor,
        vaTipo: c.vaTipo,
        vaDescPercent: c.vaDescPercent,
        vaRefeicaoLocal: c.vaRefeicaoLocal,
        vaProvisFerias: c.vaProvisFerias,
        vtValor: c.vtValor,
        vtDescPercent: c.vtDescPercent,
        cestaBasica: c.cestaBasica,
        seguroVida: c.seguroVida,
        examesMedicos: c.examesMedicos,
        uniformeEpi: c.uniformeEpi,
        custosSindicato: c.custosSindicato,
        outrosBeneficios: c.outrosBeneficios,
      },
      encargosProvisoes: {
        encargoInss: c.encargoInss,
        encargoFgts: c.encargoFgts,
        encargoRat: c.encargoRat,
        provisFerias: c.provisFerias,
        provis13: c.provis13,
        provisRescisao: c.provisRescisao,
        reservaTecnica: c.reservaTecnica,
        manutencaoEquipamentos: c.manutencaoEquipamentos,
      },
      tributosBdiPadrao: {
        pis: c.pis,
        cofins: c.cofins,
        iss: c.iss,
        taxaAdm: c.taxaAdm,
        margemLucro: c.margemLucro,
      },
      cargosCount: c.cargos.length,
      cargos: c.cargos,
    }));

    return NextResponse.json({
      ok: true,
      tenantId,
      cctsCount: data.length,
      ccts: data,
      escalas,
    });
  } catch (err: any) {
    console.error('[GET /api/agent/ccts]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Erro ao consultar CCTs, cargos e escalas.' },
      { status: 500 }
    );
  }
}
