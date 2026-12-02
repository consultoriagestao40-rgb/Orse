import { NextRequest, NextResponse } from 'next/server';
import { extractTextFromPdf, parseCCT } from '@/lib/cctParser';
import { getSessionUser } from '@/lib/sessionUser';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

interface CctWebResult {
  title: string;
  link: string;
  snippet: string;
  source: string;
}

const ESTADOS_NOMES: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins',
};

const SINDICATOS_POR_UF: Record<string, string> = {
  SC: 'SEAC-SC FEVASC ICAEPS',
  PR: 'SEAC-PR SIEMACO FEACONSPAR',
  SP: 'SEAC-SP SIEMACO FEMACO',
  RS: 'SINDASSEIO FEEAC',
  RJ: 'SEAC-RJ SIEMACO-RIO',
  MG: 'SEAC-MG SINDEAC',
  BA: 'SEAC-BA LIMPURB',
  GO: 'SEAC-GO SECONS',
  DF: 'SEAC-DF SINDISERVICOS',
  ES: 'SEAC-ES LINDES',
  PE: 'SEAC-PE STEALMOAIC',
  CE: 'SEAC-CE SEEACONCE',
};

function decodeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeNoAccents(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

/**
 * Fonte Oficial #1: Repositório Nacional de Convenções Coletivas da FEBRAC (Mediador MTE)
 * 100% gratuito, oficial e cobre todos os 27 estados brasileiros.
 */
async function searchFebracOfficial(ufClean: string, estadoExtenso: string): Promise<CctWebResult[]> {
  const found: CctWebResult[] = [];
  if (!ufClean) return found;

  try {
    // 1A. Busca na página oficial consolidada por Estado
    const pageRes = await fetch('https://febrac.org.br/convencoes-coletivas/', {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (pageRes.ok) {
      const html = await pageRes.text();
      const rows = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
      const targetState = normalizeNoAccents(estadoExtenso);

      for (const row of rows) {
        const thMatch = row.match(/<th[\s\S]*?<\/th>/i);
        if (!thMatch) continue;
        const thText = normalizeNoAccents(decodeHtml(thMatch[0]).replace(/^estado\s+/i, ''));
        if (thText === targetState || thText.includes(targetState)) {
          const links = [...row.matchAll(/<a[^>]*href=["']([^"']+\.pdf[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)];
          for (const lm of links) {
            const pdfLink = lm[1].trim();
            const rawLabel = decodeHtml(lm[2]).replace(/^PDF\s*/i, '').replace(/↗/g, '').trim();
            found.push({
              title: `CCT Oficial MTE (${ufClean}) • ${rawLabel || pdfLink.split('/').pop()} — Asseio, Limpeza e Conservação`,
              link: pdfLink,
              snippet: `Instrumento normativo oficial registrado no Mediador MTE (${estadoExtenso}) disponibilizado pela FEBRAC / SEAC-${ufClean}.`,
              source: 'febrac.org.br (Oficial SEAC/MTE)',
            });
          }
        }
      }
    }
  } catch {
    // Continua silenciosamente para WP API / buscadores
  }

  // 1B. Complementa com API pública de mídia da FEBRAC filtrando pelo prefixo MTE da UF (ex: SC00, PR00, SP00)
  try {
    const wpUrl = `https://febrac.org.br/wp-json/wp/v2/media?search=${encodeURIComponent(ufClean + '00')}&per_page=8`;
    const wpRes = await fetch(wpUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(6000),
    });
    if (wpRes.ok) {
      const items = await wpRes.json();
      if (Array.isArray(items)) {
        for (const item of items) {
          const srcUrl = String(item?.source_url || '');
          if (!srcUrl.toLowerCase().endsWith('.pdf')) continue;
          const fileName = srcUrl.split('/').pop() || '';
          if (!fileName.toUpperCase().startsWith(ufClean)) continue;
          const titleClean = decodeHtml(item?.title?.rendered || fileName);
          const yearMatch = srcUrl.match(/\/(202[4-9])\//) || fileName.match(/(202[4-9])/);
          const yearLabel = yearMatch ? yearMatch[1] : '';
          found.push({
            title: `Mediador MTE ${titleClean} ${yearLabel ? `(${yearLabel})` : ''} — ${estadoExtenso}`,
            link: srcUrl,
            snippet: `Arquivo oficial PDF registrado no Mediador MTE para ${estadoExtenso} (${fileName}).`,
            source: 'febrac.org.br',
          });
        }
      }
    }
  } catch {
    // Ignora falha pontual
  }

  return found;
}

/**
 * Fonte #2: Serper.dev (Google Search API — usada apenas se houver chave e saldo de créditos)
 */
async function searchSerperIfAvailable(query: string, apiKey?: string): Promise<CctWebResult[]> {
  if (!apiKey) return [];
  const cleanKey = apiKey.replace(/^["']|["']$/g, '').trim();
  if (!cleanKey) return [];

  try {
    const response = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'X-API-KEY': cleanKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: query,
        gl: 'br',
        hl: 'pt-br',
        num: 10,
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) return [];
    const searchData = await response.json();
    const organic = searchData.organic || [];

    return organic
      .filter(
        (item: any) =>
          item?.link &&
          (item.link.toLowerCase().includes('.pdf') || item.title?.toLowerCase().includes('pdf'))
      )
      .map((item: any) => ({
        title: decodeHtml(item.title),
        link: item.link,
        snippet: decodeHtml(item.snippet || ''),
        source: safeHostname(item.link),
      }));
  } catch {
    return [];
  }
}

/**
 * Fonte #3: DuckDuckGo HTML Search (Gratuito, sem chave de API e sem limite de créditos)
 */
async function searchDuckDuckGoPdfs(query: string): Promise<CctWebResult[]> {
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
      },
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) return [];
    const html = await res.text();
    const out: CctWebResult[] = [];

    const blocks =
      html.match(/<div[^>]*class="[^"]*result__body[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi) || [];

    for (const block of blocks) {
      const linkMatch = block.match(
        /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i
      );
      if (!linkMatch) continue;

      let rawUrl = linkMatch[1];
      if (rawUrl.includes('uddg=')) {
        const encoded = rawUrl.split('uddg=')[1]?.split('&')[0];
        if (encoded) rawUrl = decodeURIComponent(encoded);
      }

      const title = decodeHtml(linkMatch[2]);
      const snippetMatch = block.match(
        /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>/i
      );
      const snippet = snippetMatch ? decodeHtml(snippetMatch[1]) : '';

      if (rawUrl.startsWith('http') && (rawUrl.toLowerCase().includes('.pdf') || title.toLowerCase().includes('pdf'))) {
        out.push({
          title,
          link: rawUrl,
          snippet,
          source: safeHostname(rawUrl),
        });
      }
    }

    // Caso o layout simplificado retorne apenas <a class="result__a">
    if (out.length === 0) {
      const links = [
        ...html.matchAll(/<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi),
      ];
      for (const lm of links) {
        let rawUrl = lm[1];
        if (rawUrl.includes('uddg=')) {
          const encoded = rawUrl.split('uddg=')[1]?.split('&')[0];
          if (encoded) rawUrl = decodeURIComponent(encoded);
        }
        const title = decodeHtml(lm[2]);
        if (rawUrl.startsWith('http') && rawUrl.toLowerCase().includes('.pdf')) {
          out.push({
            title,
            link: rawUrl,
            snippet: '',
            source: safeHostname(rawUrl),
          });
        }
      }
    }

    return out;
  } catch {
    return [];
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Sessão expirada. Faça login novamente.' }, { status: 401 });
    }

    const body = await req.json();
    const { action, termo, uf, pdfUrl, nomeSindicato, autoSave } = body;

    // 1. AÇÃO: BUSCAR CCTS NA WEB (Multi-Fonte Resiliente: FEBRAC Oficial + DuckDuckGo + Serper opcional)
    if (action === 'search') {
      const ufClean = (uf || '').toUpperCase().trim();
      const termoClean = (termo || 'Limpeza e Conservação').trim();
      const estadoExtenso = ESTADOS_NOMES[ufClean] || ufClean;
      const sindicatosUf = SINDICATOS_POR_UF[ufClean] || `SEAC-${ufClean}`;

      const serperQuery = `filetype:pdf convenção coletiva "${termoClean}" ("${estadoExtenso}" OR "${ufClean}") 2025 OR 2026 OR 2027`;
      const ddgQueryPrimary = `convenção coletiva trabalho ${estadoExtenso} ${termoClean} ${sindicatosUf} 2026 filetype:pdf`;
      const ddgQueryUnion = `site:seac-${ufClean.toLowerCase()}.org.br cct 2026 filetype:pdf`;

      const isAsseioLimpezaPortaria =
        /limpeza|asseio|conserva|seac|siemaco|fevasc|portaria|facilities|zeladoria|servente/i.test(termoClean);

      const [febracResults, serperResults, ddgPrimary, ddgUnion] = await Promise.all([
        isAsseioLimpezaPortaria ? searchFebracOfficial(ufClean, estadoExtenso) : Promise.resolve([]),
        searchSerperIfAvailable(serperQuery, process.env.SERPER_API_KEY),
        searchDuckDuckGoPdfs(ddgQueryPrimary),
        searchDuckDuckGoPdfs(ddgQueryUnion),
      ]);

      // Mescla e desduplica priorizando links oficiais de CCTs vigentes (2026/2025)
      const seenLinks = new Set<string>();
      const merged: CctWebResult[] = [];

      for (const item of [...febracResults, ...serperResults, ...ddgPrimary, ...ddgUnion]) {
        const normalizedLink = item.link.trim();
        if (!normalizedLink || seenLinks.has(normalizedLink)) continue;
        // Descarta PDFs administrativos irrelevantes (ex: tabela contribuição patronal avulsa ou parecer PEC)
        if (/parecer.*pec|cartilha%20tomador|tabela.*contribui/i.test(normalizedLink)) continue;
        seenLinks.add(normalizedLink);
        merged.push(item);
      }

      return NextResponse.json({
        success: true,
        query: ddgQueryPrimary,
        count: merged.length,
        results: merged.slice(0, 12),
      });
    }

    // 2. AÇÃO: BAIXAR PDF DA WEB, ANALISAR VIGÊNCIA E CADASTRAR CCT
    if (action === 'import') {
      if (!pdfUrl) {
        return NextResponse.json({ success: false, error: 'URL do PDF não informada.' }, { status: 400 });
      }

      const pdfRes = await fetch(pdfUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'application/pdf,*/*',
        },
        signal: AbortSignal.timeout(20000),
      });

      if (!pdfRes.ok) {
        throw new Error(`Não foi possível baixar o PDF da fonte original (${pdfRes.status}).`);
      }

      const arrayBuffer = await pdfRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const textoBruto = await extractTextFromPdf(buffer);
      if (!textoBruto || textoBruto.trim().length < 50) {
        return NextResponse.json(
          {
            success: false,
            error: 'O PDF baixado não contém texto legível (pode ser digitalização sem OCR).',
          },
          { status: 400 }
        );
      }

      const base64Data = buffer.toString('base64');
      const dataPdfUrl = `data:application/pdf;base64,${base64Data}`;

      const fileNameMatch = decodeURIComponent(pdfUrl.split('/').pop()?.split('?')[0] || 'convencao_coletiva.pdf');
      const parsedData = await parseCCT(textoBruto, fileNameMatch);

      if (nomeSindicato && nomeSindicato.trim()) {
        parsedData.nome = nomeSindicato.trim();
      }
      if (uf && uf.trim()) {
        parsedData.uf = uf.toUpperCase().trim();
      }

      if (autoSave) {
        const sIni = String(parsedData.vigenciaInicio).split('T')[0];
        const sFim = String(parsedData.vigenciaFim).split('T')[0];
        const vigInicio = new Date(`${sIni}T12:00:00.000Z`);
        const vigFim = new Date(`${sFim}T12:00:00.000Z`);

        const novaCct = await prisma.cCT.create({
          data: {
            nome: parsedData.nome,
            uf: parsedData.uf,
            cidade: parsedData.cidade || '',
            vigenciaInicio: vigInicio,
            vigenciaFim: vigFim,
            tenantId: user.tenantId || null,

            vaValor: parsedData.vaValor || 0,
            vaTipo: parsedData.vaTipo || 'DIARIO',
            vaDescPercent: parsedData.vaDescPercent || 0,
            vaRefeicaoLocal: parsedData.vaRefeicaoLocal || 0,
            vtValor: parsedData.vtValor || 0,
            vtDescPercent: parsedData.vtDescPercent || 6,
            seguroVida: parsedData.seguroVida || 0,
            cestaBasica: parsedData.cestaBasica || 0,
            examesMedicos: parsedData.examesMedicos || 0,
            custosSindicato: parsedData.custosSindicato || 0,
            insalubridadeBase: parsedData.insalubridadeBase || 'MINIMO',
            salarioMinimo: parsedData.salarioMinimo || 1621,
            provisFerias: parsedData.provisFerias || 11.11,
            provis13: parsedData.provis13 || 8.33,
            encargoInss: parsedData.encargoInss || 20,
            encargoFgts: parsedData.encargoFgts || 8,

            pdfUrl: dataPdfUrl,
            pdfNome: fileNameMatch,
            textoCompleto: textoBruto,
            resumoClausulas: parsedData.clausulas as any,

            cargos: {
              create: (parsedData.cargos || []).map((c) => ({
                nome: c.nome,
                pisoSalarial: c.pisoSalarial,
                insalubridadePercent: c.insalubridadePercent || 0,
                gratificacoes: c.gratificacoes || 0,
                assiduidade: c.assiduidade || 0,
                adicionalCopa: c.adicionalCopa || 0,
              })),
            },
          },
          include: {
            cargos: true,
          },
        });

        return NextResponse.json({
          success: true,
          saved: true,
          cctId: novaCct.id,
          cct: novaCct,
          message: 'CCT localizada na web, baixada, vigência extraída da cláusula e salva com sucesso!',
        });
      }

      return NextResponse.json({
        success: true,
        saved: false,
        parsedData,
        pdfUrl: dataPdfUrl,
        pdfNome: fileNameMatch,
        message: 'CCT localizada e analisada com sucesso!',
      });
    }

    return NextResponse.json({ success: false, error: 'Ação inválida.' }, { status: 400 });
  } catch (error: any) {
    console.error('Erro na rota de busca de CCT com IA:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Erro ao processar busca de CCT na web.',
      },
      { status: 500 }
    );
  }
}
