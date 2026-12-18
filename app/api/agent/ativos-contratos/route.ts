import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateAgentRequest, clampLimit } from '@/lib/agent-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = authenticateAgentRequest(request);
  if (!auth.ok) return auth.response;

  const { tenantId } = auth.ctx;
  const sp = request.nextUrl.searchParams;
  const search = (sp.get('search') || '').trim();
  const tipo = (sp.get('tipo') || 'all').trim().toLowerCase();
  const limit = clampLimit(sp.get('limit'), 50, 100);

  try {
    const wantContratos = tipo === 'all' || tipo === 'contratos';
    const wantAtivos = tipo === 'all' || tipo === 'ativos';
    const wantOs = tipo === 'all' || tipo === 'os';

    const [contratos, comodatos, ativos, ordensServico] = await Promise.all([
      wantContratos
        ? prisma.contrato.findMany({
            where: {
              tenantId,
              ...(search
                ? {
                    OR: [
                      { client: { nomeFantasia: { contains: search, mode: 'insensitive' } } },
                      { client: { cnpj: { contains: search, mode: 'insensitive' } } },
                      { status: { contains: search, mode: 'insensitive' } },
                    ],
                  }
                : {}),
            },
            orderBy: { createdAt: 'desc' },
            take: limit,
            include: {
              client: { select: { id: true, nomeFantasia: true, razaoSocial: true, cnpj: true } },
              empresaEmissora: { select: { id: true, nomeFantasia: true, cnpj: true } },
              proposta: { select: { id: true, numero: true } },
            },
          })
        : Promise.resolve(null),

      wantContratos
        ? prisma.contratoComodato.findMany({
            where: {
              tenantId,
              ...(search
                ? {
                    OR: [
                      { client: { nomeFantasia: { contains: search, mode: 'insensitive' } } },
                      { status: { contains: search, mode: 'insensitive' } },
                    ],
                  }
                : {}),
            },
            orderBy: { createdAt: 'desc' },
            take: limit,
            include: {
              client: { select: { id: true, nomeFantasia: true, cnpj: true } },
              empresaEmissora: { select: { id: true, nomeFantasia: true } },
              itens: {
                include: {
                  ativo: { select: { id: true, codigo: true, descricao: true, status: true, valor: true } },
                },
              },
            },
          })
        : Promise.resolve(null),

      wantAtivos
        ? prisma.ativo.findMany({
            where: {
              tenantId,
              ...(search
                ? {
                    OR: [
                      { codigo: { contains: search, mode: 'insensitive' } },
                      { descricao: { contains: search, mode: 'insensitive' } },
                      { status: { contains: search, mode: 'insensitive' } },
                    ],
                  }
                : {}),
            },
            orderBy: { updatedAt: 'desc' },
            take: limit,
            include: {
              categoria: { select: { id: true, nome: true } },
            },
          })
        : Promise.resolve(null),

      wantOs
        ? prisma.ordemServicoAtivo.findMany({
            where: {
              tenantId,
              ...(search
                ? {
                    OR: [
                      { client: { nomeFantasia: { contains: search, mode: 'insensitive' } } },
                      { ativo: { descricao: { contains: search, mode: 'insensitive' } } },
                      { ativo: { codigo: { contains: search, mode: 'insensitive' } } },
                      { status: { contains: search, mode: 'insensitive' } },
                      { tecnicoResponsavel: { contains: search, mode: 'insensitive' } },
                    ],
                  }
                : {}),
            },
            orderBy: { dataEmissao: 'desc' },
            take: limit,
            include: {
              client: { select: { id: true, nomeFantasia: true, cnpj: true } },
              ativo: { select: { id: true, codigo: true, descricao: true, status: true } },
              contratoComodato: { select: { id: true, codigo: true, status: true } },
            },
          })
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      ok: true,
      tenantId,
      ...(contratos !== null
        ? {
            contratos: contratos.map((c) => ({
              id: c.id,
              propostaNumero: c.proposta?.numero || null,
              status: c.status,
              dataInicio: c.dataInicio,
              vigenciaMeses: c.vigenciaMeses,
              dataReajuste: c.dataReajuste,
              indiceReajuste: c.indiceReajuste,
              valorMensal: Number(c.valorMensal || 0),
              valorTotal: Number(c.valorTotal || 0),
              cliente: c.client,
              empresaEmissora: c.empresaEmissora,
            })),
            contratosComodato: (comodatos || []).map((cm) => ({
              id: cm.id,
              codigo: cm.codigo,
              status: cm.status,
              dataInicio: cm.dataInicio,
              vigenciaMeses: cm.vigenciaMeses,
              dataVencimento: cm.dataVencimento,
              valorMinimoMensal: Number(cm.valorMinimoMensal || 0),
              cliente: cm.client,
              empresaEmissora: cm.empresaEmissora,
              itensCount: cm.itens.length,
              itens: cm.itens.map((it) => it.ativo),
            })),
          }
        : {}),
      ...(ativos !== null
        ? {
            ativos: ativos.map((a) => ({
              id: a.id,
              codigo: a.codigo,
              descricao: a.descricao,
              valor: Number(a.valor || 0),
              status: a.status,
              categoria: a.categoria?.nome || null,
              observacao: a.observacao,
            })),
          }
        : {}),
      ...(ordensServico !== null
        ? {
            ordensServico: ordensServico.map((os) => ({
              id: os.id,
              codigo: os.codigo,
              tipo: os.tipo,
              status: os.status,
              dataEmissao: os.dataEmissao,
              dataPrevista: os.dataPrevista,
              dataExecucao: os.dataExecucao,
              tecnicoResponsavel: os.tecnicoResponsavel,
              observacao: os.observacao,
              cliente: os.client,
              ativo: os.ativo,
              contratoComodatoCodigo: os.contratoComodato?.codigo || null,
            })),
          }
        : {}),
    });
  } catch (err: any) {
    console.error('[GET /api/agent/ativos-contratos]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Erro ao consultar ativos e contratos.' },
      { status: 500 }
    );
  }
}
