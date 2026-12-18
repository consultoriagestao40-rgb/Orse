import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateAgentRequest, clampLimit } from '@/lib/agent-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = authenticateAgentRequest(request);
  if (!auth.ok) return auth.response;

  const { tenantId } = auth.ctx;
  const sp = request.nextUrl.searchParams;
  const status = (sp.get('status') || '').trim();
  const search = (sp.get('search') || '').trim();
  const limit = clampLimit(sp.get('limit'), 30, 100);

  try {
    const where: any = { tenantId };
    if (status) {
      where.status = { equals: status, mode: 'insensitive' };
    }
    if (search) {
      const numericSearch = /^\d+$/.test(search) ? Number(search) : null;
      where.OR = [
        ...(numericSearch !== null ? [{ numero: numericSearch }] : []),
        { client: { nomeFantasia: { contains: search, mode: 'insensitive' } } },
        { client: { razaoSocial: { contains: search, mode: 'insensitive' } } },
        { client: { cnpj: { contains: search, mode: 'insensitive' } } },
        { user: { nome: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [propostas, empresas] = await Promise.all([
      prisma.proposta.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        take: limit,
        include: {
          client: {
            select: { id: true, nomeFantasia: true, razaoSocial: true, cnpj: true, segmento: true },
          },
          user: {
            select: { id: true, nome: true, email: true },
          },
          versoes: {
            orderBy: { versao: 'desc' },
            take: 1,
            include: {
              items: {
                select: {
                  id: true,
                  nomeCargo: true,
                  quantidade: true,
                  escala: true,
                  tipoItem: true,
                  unidadeMedida: true,
                  quantidadeDemanda: true,
                  custoDireto: true,
                  custoTotalItem: true,
                },
              },
            },
          },
          documentosComerciais: {
            orderBy: [{ versaoFPV: 'desc' }, { createdAt: 'desc' }],
            take: 1,
            select: {
              id: true,
              status: true,
              empresaEmissora: {
                select: { id: true, nomeFantasia: true, cnpj: true, regimeTributario: true, modoTributario: true },
              },
            },
          },
        },
      }),
      prisma.empresaEmissora.findMany({
        where: { tenantId },
        select: { id: true, nomeFantasia: true, cnpj: true, regimeTributario: true, modoTributario: true },
      }),
    ]);

    const empresaById = new Map(empresas.map((e) => [e.id, e]));

    const data = propostas.map((p) => {
      const v = p.versoes[0] || null;
      const meta = (v?.metadados as any) || {};
      const empIdFromMeta = meta.empresaEmissoraId || meta.premissas?.empresaEmissoraId || '';
      const empresaEmissora =
        (empIdFromMeta && empresaById.get(empIdFromMeta)) ||
        p.documentosComerciais[0]?.empresaEmissora ||
        empresas[0] ||
        null;

      return {
        id: p.id,
        numero: p.numero,
        referencia: `FPV-${String(p.numero).padStart(3, '0')}`,
        status: p.status,
        createdAt: p.createdAt,
        tipoProposta: meta.tipoProposta || (v?.items.some((i) => i.tipoItem === 'SPOT') ? 'SPOT' : 'RECORRENTE'),
        cliente: p.client
          ? {
              id: p.client.id,
              nomeFantasia: p.client.nomeFantasia,
              razaoSocial: p.client.razaoSocial,
              cnpj: p.client.cnpj,
              segmento: p.client.segmento,
            }
          : {
              nomeFantasia: meta.clienteNome || 'Sem cliente',
              cnpj: meta.cnpj || null,
            },
        vendedor: p.user ? { id: p.user.id, nome: p.user.nome, email: p.user.email } : null,
        empresaEmissora: empresaEmissora
          ? {
              id: empresaEmissora.id,
              nomeFantasia: empresaEmissora.nomeFantasia,
              cnpj: empresaEmissora.cnpj,
              regimeTributario: meta.regimeTributario || empresaEmissora.regimeTributario,
              modoTributario: meta.modoTributario || empresaEmissora.modoTributario,
            }
          : null,
        ultimaVersao: v
          ? {
              versao: v.versao,
              dataCriacao: v.dataCriacao,
              custoTotal: Number(v.custoTotal || 0),
              precoVenda: Number(v.precoVenda || 0),
              impostos: v.impostos,
              margens: v.margens,
              items: v.items.map((it) => ({
                nomeCargo: it.nomeCargo,
                quantidade: it.quantidade,
                escala: it.escala,
                tipoItem: it.tipoItem,
                unidadeMedida: it.unidadeMedida,
                quantidadeDemanda: it.quantidadeDemanda,
                custoDireto: Number(it.custoDireto || 0),
                custoTotalItem: Number(it.custoTotalItem || 0),
              })),
            }
          : null,
      };
    });

    return NextResponse.json({
      ok: true,
      tenantId,
      count: data.length,
      propostas: data,
    });
  } catch (err: any) {
    console.error('[GET /api/agent/propostas]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Erro ao consultar propostas.' },
      { status: 500 }
    );
  }
}
