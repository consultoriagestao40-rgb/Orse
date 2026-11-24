import { ImageResponse } from 'next/og';
import {
  getAllSeoArticles,
  normalizePortugueseTopic,
  resolveAutoArtStyle,
  type SeoArticle,
  type SeoArtStyle,
} from '@/lib/seo-engine';
import {
  PILLAR_CREATIVE_DECKS,
  classifyTopicPillar,
  isValidSeoArtStyle,
} from '@/lib/seo-post-templates';

export const runtime = 'nodejs';
export const maxDuration = 60;

const FONT_URLS = {
  archivoBlack: 'https://fonts.gstatic.com/s/archivoblack/v23/HTxqL289NzCGg4MzN6KJ7eW6OYs.ttf',
  jakartaMedium: 'https://fonts.gstatic.com/s/plusjakartasans/v12/LDIbaomQNQcsA88c7O9yZ4KMCoOg4IA6-91aHEjcWuA_m07NSg.ttf',
  jakartaBold: 'https://fonts.gstatic.com/s/plusjakartasans/v12/LDIbaomQNQcsA88c7O9yZ4KMCoOg4IA6-91aHEjcWuA_TknNSg.ttf',
  jakartaExtraBold: 'https://fonts.gstatic.com/s/plusjakartasans/v12/LDIbaomQNQcsA88c7O9yZ4KMCoOg4IA6-91aHEjcWuA_KUnNSg.ttf',
};

let cachedFonts: any[] | null = null;

async function loadBrandFonts() {
  if (cachedFonts) return cachedFonts;
  try {
    const [archivoBuf, mediumBuf, boldBuf, extraBoldBuf] = await Promise.all([
      fetch(FONT_URLS.archivoBlack).then((r) => r.arrayBuffer()),
      fetch(FONT_URLS.jakartaMedium).then((r) => r.arrayBuffer()),
      fetch(FONT_URLS.jakartaBold).then((r) => r.arrayBuffer()),
      fetch(FONT_URLS.jakartaExtraBold).then((r) => r.arrayBuffer()),
    ]);
    cachedFonts = [
      { name: 'Archivo Black', data: archivoBuf, weight: 400 as const, style: 'normal' as const },
      { name: 'Plus Jakarta Sans', data: mediumBuf, weight: 500 as const, style: 'normal' as const },
      { name: 'Plus Jakarta Sans', data: boldBuf, weight: 700 as const, style: 'normal' as const },
      { name: 'Plus Jakarta Sans', data: extraBoldBuf, weight: 800 as const, style: 'normal' as const },
    ];
    return cachedFonts;
  } catch {
    return [];
  }
}

function clampText(text: string, maxChars: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > maxChars * 0.6 ? sliced.slice(0, lastSpace) : sliced).replace(/[.,;:!?-]+$/, '')}…`;
}

function cleanArticleHeadline(raw: string): string {
  return normalizePortugueseTopic(raw)
    .replace(/\(Guia 2026\)/gi, '')
    .replace(/\(Guia 2027\)/gi, '')
    .replace(/\(2026\)/gi, '')
    .replace(/\(2027\)/gi, '')
    .replace(/\s+2026\b/gi, '')
    .replace(/\(Modelo e Custos\)/gi, '')
    .replace(/\(Grupos A a F\)/gi, '')
    .replace(/\(Súmula 448 TST\)/gi, 'Súmula 448 TST')
    .replace(/:\s*Guia Prático e Memória de Cálculo.*$/gi, '')
    .replace(/:\s*Guia Prático Completo.*$/gi, '')
    .replace(/:\s*Guia Completo.*$/gi, '')
    .replace(/:\s*Guia Prático.*$/gi, '')
    .replace(/:\s*O Que Validar Antes de Assinar.*$/gi, '')
    .replace(/:\s*Passo a Passo para Blindar.*$/gi, '')
    .replace(/:\s*Erros Ocultos e Boas Práticas.*$/gi, '')
    .replace(/:\s*Estratégia Prática para Prestadoras.*$/gi, '')
    .replace(/:\s*Critérios Técnicos que Compras.*$/gi, '')
    .replace(/:\s*Como Estruturar com Precisão.*$/gi, '')
    .replace(/:\s*Impacto Real na Planilha de Custos.*$/gi, ' na Planilha de Custos')
    .replace(/:\s*Piso, Intrajornada e Adicional Noturno/gi, '')
    .replace(/\s*\+\s*Planilha de Controle de Facilities/gi, '')
    .replace(/^Software de /i, '')
    .replace(/^Como Fazer uma /i, '')
    .replace(/^Como Fazer /i, '')
    .replace(/^Como Calcular o /i, 'Cálculo de ')
    .replace(/^Como Calcular /i, 'Cálculo de ')
    .replace(/^Como Montar o /i, 'Montagem de ')
    .replace(/^Como Montar /i, 'Montagem de ')
    .trim();
}

const STOPWORD_ENDINGS = new Set([
  'DE', 'DA', 'DO', 'DAS', 'DOS', 'NA', 'NO', 'NAS', 'NOS',
  'EM', 'PARA', 'POR', 'COM', 'SEM', 'SOBRE', 'ENTRE',
  'E', 'OU', 'A', 'O', 'AS', 'OS', 'UM', 'UMA', 'QUE', 'USO', 'COMO', 'QUANDO',
]);

function trimTrailingStopwords(words: string[]): string[] {
  const copy = [...words];
  while (copy.length > 4 && STOPWORD_ENDINGS.has(copy[copy.length - 1].replace(/[^A-ZÀ-Ú0-9]/gi, '').toUpperCase())) {
    copy.pop();
  }
  return copy;
}

function splitUpperHeadline(text: string, maxWords = 11): { whitePart: string; orangePart: string } {
  let clean = cleanArticleHeadline(text).toUpperCase();
  if (clean.includes('?')) {
    clean = `${clean.split('?')[0].trim()}?`;
  } else if (clean.includes(':')) {
    clean = clean.split(':')[0].trim();
  }
  const words = clean.split(/\s+/).filter(Boolean);
  const compactWords = trimTrailingStopwords(words.length > maxWords ? words.slice(0, maxWords) : words);
  const splitIdx = Math.ceil(compactWords.length * 0.5);
  return {
    whitePart: compactWords.slice(0, splitIdx).join(' '),
    orangePart: compactWords.slice(splitIdx).join(' '),
  };
}

function splitSentenceHeadline(text: string, maxWords = 11): { firstHalf: string; secondHalf: string } {
  let clean = cleanArticleHeadline(text);
  if (clean.includes('?')) {
    clean = `${clean.split('?')[0].trim()}?`;
  } else if (clean.includes(':')) {
    clean = clean.split(':')[0].trim();
  }
  const words = clean.split(/\s+/).filter(Boolean);
  const compactWords = trimTrailingStopwords(words.length > maxWords ? words.slice(0, maxWords) : words);
  const splitIdx = Math.ceil(compactWords.length * 0.52);
  const firstHalf = compactWords.slice(0, splitIdx).join(' ');
  let secondHalf = compactWords.slice(splitIdx).join(' ');
  if (secondHalf && !secondHalf.endsWith('.') && !secondHalf.endsWith('?')) {
    secondHalf = `${secondHalf}.`;
  }
  return { firstHalf, secondHalf };
}

async function resolveStyleForSlug(
  slug: string,
  requestedStyle: string | null,
  preloadedArticles?: SeoArticle[]
): Promise<{ style: SeoArtStyle; chronoIdx: number }> {
  const autoResolved = await resolveAutoArtStyle(slug, preloadedArticles);
  if (isValidSeoArtStyle(requestedStyle)) {
    return { style: requestedStyle, chronoIdx: autoResolved.chronoIdx };
  }
  return autoResolved;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug') || '';
  const rawStyleParam = searchParams.get('style');
  const rawScreenParam = searchParams.get('screen');

  const [allArticles, fonts] = await Promise.all([
    getAllSeoArticles().catch(() => [] as SeoArticle[]),
    loadBrandFonts(),
  ]);
  const cleanSlug = slug.trim().toLowerCase();
  const article = cleanSlug ? allArticles.find((a) => a.slug === cleanSlug) || null : null;
  const resolvedInfo = await resolveStyleForSlug(slug, rawStyleParam, allArticles);
  const resolvedStyle = resolvedInfo.style;
  const chronoIdx = resolvedInfo.chronoIdx;

  const rawTitle = article?.title || 'Montagem de Propostas e Orçamento de Facilities';
  const pillarId = classifyTopicPillar(`${slug} ${rawTitle} ${article?.category || ''}`);
  const deck = PILLAR_CREATIVE_DECKS[pillarId];
  const category = (article?.category || deck.categoryLabel).toUpperCase();
  const cards = deck.cards;

  // Extrai conteúdo dinâmico específico do artigo quando disponível (evitando textos estáticos iguais)
  const dynamicHighlightTag = clampText(
    (article?.sections?.[0]?.highlightBox?.title || deck.lightBannerTag).toUpperCase(),
    54
  );
  const dynamicHighlightText = clampText(
    article?.sections?.[0]?.highlightBox?.text || deck.lightBannerInsight,
    118
  );
  const dynamicThesis = clampText(article?.excerpt || deck.cascadeSubtitle, 148);

  const dynamicChecklist = (() => {
    const rawBullets = article?.sections?.find((s) => Array.isArray(s.bullets) && s.bullets.length >= 4)?.bullets;
    if (!rawBullets) return deck.checklistItems;
    const structured = rawBullets
      .map((b, idx) => {
        const parts = b.split(':');
        if (parts.length >= 2 && parts[0].trim().length <= 48) {
          return {
            title: clampText(parts[0].trim(), 46),
            detail: clampText(parts.slice(1).join(':').trim(), 84),
            tag: deck.checklistItems[idx]?.tag || `PASSO 0${idx + 1}`,
          };
        }
        return null;
      })
      .filter((x): x is { title: string; detail: string; tag: string } => Boolean(x));
    return structured.length >= 4 ? [...structured, ...deck.checklistItems.slice(structured.length, 5)] : deck.checklistItems;
  })();

  const dynamicBlueprintRows = (() => {
    const secWithTable = article?.sections?.find((s) => s.table && Array.isArray(s.table.rows) && s.table.rows.length >= 3);
    if (!secWithTable?.table) return deck.blueprintRows;
    const allShortBadges = secWithTable.table.rows.slice(0, 4).every((r) => (r[2] || '').trim().length <= 28);
    if (!allShortBadges) return deck.blueprintRows;
    return secWithTable.table.rows.slice(0, 4).map((r, idx) => ({
      rubric: clampText(r[0] || deck.blueprintRows[idx]?.rubric || '', 40),
      rule: clampText(r[1] || deck.blueprintRows[idx]?.rule || '', 68),
      impact: clampText(r[2] || deck.blueprintRows[idx]?.impact || '', 26),
    }));
  })();

  // ============================================================================
  // MODELO 02: COMPARATIVO ANTES VS. DEPOIS (style=versus) — Midnight Navy 1080 x 1350 px
  // ============================================================================
  if (resolvedStyle === 'versus') {
    const { whitePart, orangePart } = splitUpperHeadline(rawTitle, 10);

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1350px',
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(155deg, #102042 0%, #091226 55%, #050A15 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '60px 64px 54px 64px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
          }}
        >
          {/* Glows Decorativos */}
          <div
            style={{
              position: 'absolute',
              top: '-180px',
              left: '-140px',
              width: '560px',
              height: '560px',
              borderRadius: '9999px',
              background: 'radial-gradient(circle, rgba(239,68,68,0.18) 0%, rgba(239,68,68,0) 70%)',
              display: 'flex',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-180px',
              right: '-140px',
              width: '620px',
              height: '620px',
              borderRadius: '9999px',
              background: 'radial-gradient(circle, rgba(16,185,129,0.24) 0%, rgba(16,185,129,0) 70%)',
              display: 'flex',
            }}
          />

          {/* TOPO */}
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '22px', width: '952px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '952px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 20px',
                  borderRadius: '999px',
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.16)',
                }}
              >
                <div style={{ width: '9px', height: '9px', borderRadius: '999px', background: '#FF7838', display: 'flex' }} />
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#E2E8F0', letterSpacing: '0.08em' }}>
                  {`COMPARATIVO B2B • ${category}`}
                </span>
              </div>

              <div
                style={{
                  padding: '9px 18px',
                  borderRadius: '999px',
                  background: 'rgba(52,211,153,0.14)',
                  border: '1px solid rgba(52,211,153,0.35)',
                  color: '#6EE7B7',
                  fontSize: '13px',
                  fontWeight: 800,
                  display: 'flex',
                }}
              >
                <span>IMPROVISO VS. GOVERNANÇA</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '952px' }}>
              <div
                style={{
                  fontFamily: '"Archivo Black", sans-serif',
                  fontSize: '52px',
                  lineHeight: 1.02,
                  letterSpacing: '-0.02em',
                  color: '#FFFFFF',
                  display: 'flex',
                  width: '952px',
                }}
              >
                {whitePart}
              </div>
              <div
                style={{
                  fontFamily: '"Archivo Black", sans-serif',
                  fontSize: '52px',
                  lineHeight: 1.02,
                  letterSpacing: '-0.02em',
                  color: '#FF7838',
                  display: 'flex',
                  width: '952px',
                }}
              >
                {orangePart}
              </div>
            </div>
          </div>

          {/* CENTRO: DUAS COLUNAS LADO A LADO (MANUAL VS SMARTBID) */}
          <div style={{ position: 'relative', display: 'flex', gap: '24px', width: '952px', alignItems: 'stretch' }}>
            {/* Coluna Esquerda: Dor Manual */}
            <div
              style={{
                flex: 1,
                borderRadius: '28px',
                background: 'linear-gradient(180deg, rgba(30,41,59,0.92) 0%, rgba(15,23,42,0.96) 100%)',
                border: '1.5px solid rgba(248,113,113,0.35)',
                padding: '32px 28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '20px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div
                  style={{
                    alignSelf: 'flex-start',
                    padding: '6px 14px',
                    borderRadius: '999px',
                    background: 'rgba(239,68,68,0.18)',
                    color: '#FCA5A5',
                    fontSize: '12px',
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    display: 'flex',
                  }}
                >
                  PROCESSO MANUAL (RISCO)
                </div>
                <span style={{ fontSize: '23px', fontWeight: 800, color: '#F8FAFC', lineHeight: 1.2 }}>
                  {deck.versusManualTitle}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {deck.versusManualPains.map((pain, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '14px',
                      padding: '16px',
                      borderRadius: '18px',
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.07)',
                    }}
                  >
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '999px',
                        background: 'rgba(239,68,68,0.22)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                        <path d="M18 6L6 18M6 6L18 18" stroke="#F87171" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                    </div>
                    <span style={{ fontSize: '17px', fontWeight: 500, color: '#CBD5E1', lineHeight: 1.35 }}>
                      {pain}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Coluna Direita: Ganho SmartBid */}
            <div
              style={{
                flex: 1,
                borderRadius: '28px',
                background: 'linear-gradient(165deg, #16533E 0%, #0C3325 65%, #072017 100%)',
                border: '2px solid rgba(52,211,153,0.55)',
                boxShadow: '0 22px 50px rgba(0,0,0,0.45)',
                padding: '32px 28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '20px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div
                  style={{
                    alignSelf: 'flex-start',
                    padding: '6px 14px',
                    borderRadius: '999px',
                    background: 'rgba(52,211,153,0.22)',
                    color: '#6EE7B7',
                    fontSize: '12px',
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    display: 'flex',
                  }}
                >
                  GESTÃO INTEGRADA B2B
                </div>
                <span style={{ fontSize: '23px', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
                  {deck.versusSmartTitle}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {deck.versusSmartWins.map((win, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '14px',
                      padding: '16px',
                      borderRadius: '18px',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(167,243,208,0.2)',
                    }}
                  >
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '999px',
                        background: '#10B981',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <path d="M5 13L9 17L19 7" stroke="#052E16" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span style={{ fontSize: '17px', fontWeight: 700, color: '#F0FDF4', lineHeight: 1.35 }}>
                      {win}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RODAPÉ */}
          <div
            style={{
              width: '952px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '18px',
              borderTop: '1px solid rgba(255,255,255,0.12)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  background: '#1B4D3E',
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontWeight: 800,
                  display: 'flex',
                }}
              >
                SmartBid Hub
              </div>
              <span style={{ fontSize: '16px', fontWeight: 600, color: '#94A3B8' }}>
                {deck.bottomBadges.join('  •  ')}
              </span>
            </div>

            <div
              style={{
                padding: '15px 30px',
                borderRadius: '999px',
                background: '#E05A1B',
                color: '#FFFFFF',
                fontSize: '17px',
                fontWeight: 800,
                display: 'flex',
              }}
            >
              Testar grátis por 30 dias →
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1350, fonts }
    );
  }

  // ============================================================================
  // MODELO 03: EDITORIAL CLARO + BENTO GRID DINÂMICO (style=light) — 1080 x 1350 px
  // ============================================================================
  if (resolvedStyle === 'light') {
    const { firstHalf, secondHalf } = splitSentenceHeadline(rawTitle);

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1350px',
            position: 'relative',
            overflow: 'hidden',
            background: '#F6F5F0',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '64px 68px 58px 68px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-280px',
              right: '-280px',
              width: '860px',
              height: '860px',
              borderRadius: '9999px',
              border: '1.5px solid rgba(27,77,62,0.08)',
              display: 'flex',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: '-160px',
              right: '-160px',
              width: '620px',
              height: '620px',
              borderRadius: '9999px',
              border: '1.5px solid rgba(224,90,27,0.10)',
              display: 'flex',
            }}
          />

          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '26px', width: '944px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '944px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 22px',
                  borderRadius: '999px',
                  background: '#FFFFFF',
                  border: '1.5px solid #E2E0D8',
                }}
              >
                <div style={{ width: '10px', height: '10px', borderRadius: '999px', background: '#E05A1B', display: 'flex' }} />
                <span style={{ fontSize: '15px', fontWeight: 800, color: '#1B4D3E', letterSpacing: '0.08em' }}>
                  {category}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 20px',
                  borderRadius: '999px',
                  background: '#0E3427',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 700,
                }}
              >
                <span>{deck.seriesTag}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '944px', marginTop: '4px' }}>
              <div
                style={{
                  fontSize: '60px',
                  fontWeight: 800,
                  lineHeight: 1.05,
                  letterSpacing: '-0.035em',
                  color: '#0F172A',
                  display: 'flex',
                  width: '944px',
                }}
              >
                {firstHalf}
              </div>
              <div
                style={{
                  fontSize: '60px',
                  fontWeight: 800,
                  lineHeight: 1.05,
                  letterSpacing: '-0.035em',
                  color: '#E05A1B',
                  display: 'flex',
                  width: '944px',
                }}
              >
                {secondHalf}
              </div>
            </div>
          </div>

          {/* CENTRO: BENTO GRID COM INSIGHT DINÂMICO DO ARTIGO */}
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '18px', width: '944px' }}>
            <div
              style={{
                width: '944px',
                borderRadius: '28px',
                background: 'linear-gradient(135deg, #184E3B 0%, #092219 100%)',
                padding: '30px 36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 20px 45px rgba(9,34,25,0.16)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '630px' }}>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#FF7838', letterSpacing: '0.1em' }}>
                  {dynamicHighlightTag}
                </span>
                <span style={{ fontSize: '25px', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.24 }}>
                  {dynamicHighlightText}
                </span>
              </div>
              <div
                style={{
                  padding: '18px 24px',
                  borderRadius: '20px',
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '190px',
                }}
              >
                <span style={{ fontSize: '34px', fontWeight: 800, color: '#FF7838' }}>{deck.bigKpiValue}</span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#D8E6DD' }}>{deck.bigKpiLabel}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '18px', width: '944px' }}>
              {cards.slice(0, 2).map((c, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    background: '#FFFFFF',
                    borderRadius: '24px',
                    padding: '26px 28px',
                    border: '1.5px solid #E5E3DC',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 800,
                        color: '#E05A1B',
                        background: '#FFF3ED',
                        padding: '5px 12px',
                        borderRadius: '999px',
                      }}
                    >
                      {`PONTO 0${i + 1}`}
                    </span>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#1B4D3E' }}>{c.metric}</span>
                  </div>
                  <span style={{ fontSize: '23px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{c.title}</span>
                  <span style={{ fontSize: '16px', fontWeight: 500, color: '#475569', lineHeight: 1.35 }}>{c.subtitle}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '18px', width: '944px' }}>
              {cards.slice(2, 4).map((c, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    background: '#FFFFFF',
                    borderRadius: '24px',
                    padding: '26px 28px',
                    border: '1.5px solid #E5E3DC',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 800,
                        color: '#1B4D3E',
                        background: '#ECFDF5',
                        padding: '5px 12px',
                        borderRadius: '999px',
                      }}
                    >
                      {`PONTO 0${i + 3}`}
                    </span>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#E05A1B' }}>{c.metric}</span>
                  </div>
                  <span style={{ fontSize: '23px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{c.title}</span>
                  <span style={{ fontSize: '16px', fontWeight: 500, color: '#475569', lineHeight: 1.35 }}>{c.subtitle}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              width: '944px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '18px',
              borderTop: '1.5px solid #E2E0D8',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              {deck.bottomBadges.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '999px',
                      background: '#DCFCE7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                      <path d="M5 13L9 17L19 7" stroke="#15803D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>{item}</span>
                </div>
              ))}
            </div>

            <div
              style={{
                padding: '16px 32px',
                borderRadius: '999px',
                background: '#E05A1B',
                color: '#FFFFFF',
                fontSize: '18px',
                fontWeight: 800,
                display: 'flex',
              }}
            >
              <span>Testar grátis por 30 dias →</span>
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1350, fonts }
    );
  }

  // ============================================================================
  // MODELO 04: CHECKLIST EXECUTIVO 5 PASSOS (style=checklist) — Areia & Terracota 1080 x 1350 px
  // ============================================================================
  if (resolvedStyle === 'checklist') {
    const { firstHalf, secondHalf } = splitSentenceHeadline(rawTitle, 10);

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1350px',
            position: 'relative',
            overflow: 'hidden',
            background: '#FAF5EE',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '0 64px 52px 64px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
          }}
        >
          {/* Barra Superior Terracota */}
          <div
            style={{
              width: '1080px',
              height: '14px',
              background: 'linear-gradient(90deg, #C2410C 0%, #EA580C 50%, #1B4D3E 100%)',
              marginLeft: '-64px',
              display: 'flex',
            }}
          />

          {/* TOPO */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', width: '952px', marginTop: '36px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '952px' }}>
              <div
                style={{
                  padding: '8px 18px',
                  borderRadius: '10px',
                  background: '#FFF7ED',
                  border: '1.5px solid #FDBA74',
                  color: '#C2410C',
                  fontSize: '14px',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  display: 'flex',
                }}
              >
                {`☑️ CHECKLIST B2B • ${category}`}
              </div>
              <span style={{ fontSize: '14px', fontWeight: 800, color: '#1B4D3E', letterSpacing: '0.06em' }}>
                SALVE PARA CONSULTAR ANTES DO ENVIO
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', width: '952px' }}>
              <span
                style={{
                  fontSize: '52px',
                  fontWeight: 800,
                  lineHeight: 1.06,
                  letterSpacing: '-0.03em',
                  color: '#1C1917',
                }}
              >
                {firstHalf}
              </span>
              <span
                style={{
                  fontSize: '52px',
                  fontWeight: 800,
                  lineHeight: 1.06,
                  letterSpacing: '-0.03em',
                  color: '#C2410C',
                }}
              >
                {secondHalf}
              </span>
            </div>
          </div>

          {/* LISTA DE 5 ITENS DE AUDITORIA */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '952px' }}>
            {dynamicChecklist.slice(0, 5).map((item, idx) => {
              const isOdd = idx % 2 === 1;
              return (
                <div
                  key={idx}
                  style={{
                    width: '952px',
                    borderRadius: '22px',
                    background: '#FFFFFF',
                    border: '1.5px solid #E7E0D6',
                    borderLeft: isOdd ? '8px solid #C2410C' : '8px solid #1B4D3E',
                    padding: '20px 26px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    boxShadow: '0 8px 20px rgba(28,25,23,0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px', width: '740px' }}>
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '14px',
                        background: isOdd ? '#FFF7ED' : '#ECFDF5',
                        color: isOdd ? '#C2410C' : '#1B4D3E',
                        fontSize: '20px',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {`0${idx + 1}`}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', width: '670px' }}>
                      <span style={{ fontSize: '21px', fontWeight: 800, color: '#0F172A', lineHeight: 1.2 }}>
                        {item.title}
                      </span>
                      <span style={{ fontSize: '15px', fontWeight: 500, color: '#57534E', lineHeight: 1.3 }}>
                        {item.detail}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '7px 14px',
                      borderRadius: '999px',
                      background: isOdd ? '#FFEDD5' : '#D1FAE5',
                      color: isOdd ? '#9A3412' : '#065F46',
                      fontSize: '12px',
                      fontWeight: 800,
                      letterSpacing: '0.05em',
                      display: 'flex',
                    }}
                  >
                    {item.tag}
                  </div>
                </div>
              );
            })}
          </div>

          {/* RODAPÉ ESCURO DE CONVERSÃO */}
          <div
            style={{
              width: '952px',
              borderRadius: '24px',
              background: '#113328',
              padding: '22px 30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>
                Automatize todo este checklist no SmartBid Hub
              </span>
              <span style={{ fontSize: '14px', fontWeight: 500, color: '#A7F3D0' }}>
                FPV por CCT • CRM Comercial • Proposta por Link • Contratos
              </span>
            </div>
            <div
              style={{
                padding: '13px 26px',
                borderRadius: '999px',
                background: '#EA580C',
                color: '#FFFFFF',
                fontSize: '16px',
                fontWeight: 800,
                display: 'flex',
              }}
            >
              30 dias grátis →
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1350, fonts }
    );
  }

  // ============================================================================
  // MODELO 06: EXECUTIVO CARBONO & ÂMBAR — RAIO-X DE DIRETORIA (style=darkgold) — 1080 x 1350 px
  // ============================================================================
  if (resolvedStyle === 'darkgold') {
    const { whitePart, orangePart } = splitUpperHeadline(rawTitle, 10);

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1350px',
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(160deg, #17191F 0%, #0E1015 58%, #08090C 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '64px 66px 56px 66px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-140px',
              right: '-140px',
              width: '540px',
              height: '540px',
              borderRadius: '9999px',
              background: 'radial-gradient(circle, rgba(245,158,11,0.22) 0%, rgba(245,158,11,0) 70%)',
              display: 'flex',
            }}
          />

          {/* TOPO */}
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '24px', width: '948px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '948px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 20px',
                  borderRadius: '999px',
                  background: 'rgba(245,158,11,0.12)',
                  border: '1px solid rgba(251,191,36,0.38)',
                }}
              >
                <div style={{ width: '9px', height: '9px', borderRadius: '999px', background: '#FBBF24', display: 'flex' }} />
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#FDE68A', letterSpacing: '0.09em' }}>
                  {`RAIO-X DE DIRETORIA • ${category}`}
                </span>
              </div>

              <span style={{ fontSize: '14px', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.08em' }}>
                SMARTBID INTELLIGENCE
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '948px' }}>
              <div
                style={{
                  fontFamily: '"Archivo Black", sans-serif',
                  fontSize: '54px',
                  lineHeight: 1.02,
                  letterSpacing: '-0.02em',
                  color: '#F8FAFC',
                  display: 'flex',
                  width: '948px',
                }}
              >
                {whitePart}
              </div>
              <div
                style={{
                  fontFamily: '"Archivo Black", sans-serif',
                  fontSize: '54px',
                  lineHeight: 1.02,
                  letterSpacing: '-0.02em',
                  color: '#FBBF24',
                  display: 'flex',
                  width: '948px',
                }}
              >
                {orangePart}
              </div>
            </div>
          </div>

          {/* CENTRO: BIG KPI + 3 CARTÕES EXECUTIVOS */}
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '20px', width: '948px' }}>
            <div
              style={{
                width: '948px',
                borderRadius: '28px',
                background: 'linear-gradient(135deg, #20242D 0%, #14171D 100%)',
                border: '1.5px solid rgba(251,191,36,0.42)',
                padding: '34px 38px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '32px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  paddingRight: '32px',
                  borderRight: '1.5px solid rgba(255,255,255,0.12)',
                  minWidth: '250px',
                }}
              >
                <span style={{ fontFamily: '"Archivo Black", sans-serif', fontSize: '64px', color: '#FBBF24', lineHeight: 1.0 }}>
                  {deck.bigKpiValue}
                </span>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#FDE68A', letterSpacing: '0.08em', marginTop: '8px' }}>
                  {deck.bigKpiLabel}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.08em' }}>
                  IMPACTO DIRETO NO RESULTADO OPERACIONAL
                </span>
                <span style={{ fontSize: '23px', fontWeight: 700, color: '#F8FAFC', lineHeight: 1.32 }}>
                  {deck.bigKpiContext}
                </span>
              </div>
            </div>

            {cards.slice(0, 3).map((c, idx) => (
              <div
                key={idx}
                style={{
                  width: '948px',
                  borderRadius: '22px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.10)',
                  padding: '24px 30px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', width: '710px' }}>
                  <div
                    style={{
                      width: '12px',
                      height: '46px',
                      borderRadius: '99px',
                      background: idx === 0 ? '#FBBF24' : idx === 1 ? '#10B981' : '#FF7838',
                      display: 'flex',
                    }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '22px', fontWeight: 800, color: '#FFFFFF' }}>{c.title}</span>
                    <span style={{ fontSize: '16px', fontWeight: 500, color: '#CBD5E1' }}>{c.subtitle}</span>
                  </div>
                </div>
                <div
                  style={{
                    padding: '10px 18px',
                    borderRadius: '12px',
                    background: 'rgba(251,191,36,0.14)',
                    color: '#FDE68A',
                    fontSize: '16px',
                    fontWeight: 800,
                    display: 'flex',
                  }}
                >
                  {c.metric}
                </div>
              </div>
            ))}
          </div>

          {/* RODAPÉ */}
          <div
            style={{
              width: '948px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '18px',
              borderTop: '1px solid rgba(255,255,255,0.12)',
            }}
          >
            <span style={{ fontSize: '16px', fontWeight: 700, color: '#CBD5E1' }}>
              smartbidhub.com.br  •  {deck.seriesTag}
            </span>
            <div
              style={{
                padding: '15px 30px',
                borderRadius: '999px',
                background: '#F59E0B',
                color: '#090D16',
                fontSize: '17px',
                fontWeight: 800,
                display: 'flex',
              }}
            >
              Liberar 30 dias grátis →
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1350, fonts }
    );
  }

  // ============================================================================
  // MODELO 07: BLUEPRINT TÉCNICO & QUADRO DE ENGENHARIA (style=blueprint) — Azul Royal 1080 x 1350 px
  // ============================================================================
  if (resolvedStyle === 'blueprint') {
    const { whitePart, orangePart } = splitUpperHeadline(rawTitle, 10);

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1350px',
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(150deg, #133876 0%, #0B224A 55%, #06132B 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '62px 64px 56px 64px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
          }}
        >
          {/* Círculos Técnicos de Engenharia */}
          <div
            style={{
              position: 'absolute',
              top: '-240px',
              right: '-200px',
              width: '700px',
              height: '700px',
              borderRadius: '9999px',
              border: '1px solid rgba(56,189,248,0.18)',
              display: 'flex',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-280px',
              left: '-200px',
              width: '760px',
              height: '760px',
              borderRadius: '9999px',
              border: '1px solid rgba(56,189,248,0.12)',
              display: 'flex',
            }}
          />

          {/* TOPO */}
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '20px', width: '952px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '952px' }}>
              <div
                style={{
                  padding: '9px 20px',
                  borderRadius: '10px',
                  background: 'rgba(56,189,248,0.15)',
                  border: '1px solid rgba(56,189,248,0.4)',
                  color: '#7DD3FC',
                  fontSize: '14px',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  display: 'flex',
                }}
              >
                {`📐 QUADRO TÉCNICO • ${category}`}
              </div>
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#BAE6FD' }}>
                {deck.seriesTag}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '952px' }}>
              <div
                style={{
                  fontFamily: '"Archivo Black", sans-serif',
                  fontSize: '52px',
                  lineHeight: 1.02,
                  color: '#FFFFFF',
                  display: 'flex',
                  width: '952px',
                }}
              >
                {whitePart}
              </div>
              <div
                style={{
                  fontFamily: '"Archivo Black", sans-serif',
                  fontSize: '52px',
                  lineHeight: 1.02,
                  color: '#38BDF8',
                  display: 'flex',
                  width: '952px',
                }}
              >
                {orangePart}
              </div>
            </div>

            <span style={{ fontSize: '19px', fontWeight: 500, color: '#CBD5E1', lineHeight: 1.38 }}>
              {dynamicThesis}
            </span>
          </div>

          {/* CENTRO: TABELA DE ARQUITETURA TÉCNICA */}
          <div
            style={{
              position: 'relative',
              width: '952px',
              borderRadius: '26px',
              overflow: 'hidden',
              background: '#FFFFFF',
              border: '2px solid rgba(125,211,252,0.45)',
              boxShadow: '0 24px 55px rgba(2,6,23,0.45)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                background: '#0F295C',
                padding: '18px 26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                width: '952px',
              }}
            >
              <span style={{ width: '280px' }}>RUBRICA / ETAPA CRÍTICA</span>
              <span style={{ width: '430px' }}>PARÂMETRO TÉCNICO DE REFERÊNCIA</span>
              <span style={{ width: '170px', textAlign: 'right' }}>IMPACTO B2B</span>
            </div>

            {dynamicBlueprintRows.map((row, idx) => (
              <div
                key={idx}
                style={{
                  padding: '24px 26px',
                  background: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                  borderBottom: idx < dynamicBlueprintRows.length - 1 ? '1px solid #E2E8F0' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '952px',
                }}
              >
                <span style={{ width: '280px', fontSize: '18px', fontWeight: 800, color: '#0F172A', lineHeight: 1.25 }}>
                  {row.rubric}
                </span>
                <span style={{ width: '430px', fontSize: '16px', fontWeight: 600, color: '#475569', lineHeight: 1.32 }}>
                  {row.rule}
                </span>
                <div style={{ width: '170px', display: 'flex', justifyContent: 'flex-end' }}>
                  <span
                    style={{
                      padding: '7px 14px',
                      borderRadius: '999px',
                      background: '#EFF6FF',
                      color: '#1D4ED8',
                      fontSize: '13px',
                      fontWeight: 800,
                    }}
                  >
                    {row.impact}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* RODAPÉ */}
          <div
            style={{
              width: '952px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', gap: '14px' }}>
              {deck.bottomBadges.map((b, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '12px',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.16)',
                      color: '#E0F2FE',
                      fontSize: '15px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <path d="M5 13L9 17L19 7" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>{b}</span>
                  </div>
              ))}
            </div>

            <div
              style={{
                padding: '15px 30px',
                borderRadius: '999px',
                background: '#FF6B1A',
                color: '#FFFFFF',
                fontSize: '17px',
                fontWeight: 800,
                display: 'flex',
              }}
            >
              Testar no SmartBid →
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1350, fonts }
    );
  }

  // ============================================================================
  // MODELO 08: PÔSTER EDITORIAL SUÍÇO ALTO CONTRASTE (style=minimal) — Branco Puro 1080 x 1350 px
  // ============================================================================
  if (resolvedStyle === 'minimal') {
    const { firstHalf, secondHalf } = splitSentenceHeadline(rawTitle, 10);

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1350px',
            background: '#FFFFFF',
            padding: '38px',
            display: 'flex',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
          }}
        >
          <div
            style={{
              width: '1004px',
              height: '1274px',
              borderRadius: '32px',
              border: '2.5px solid #0F172A',
              padding: '50px 54px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Header Suíço */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '26px',
                borderBottom: '2px solid #0F172A',
                width: '896px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '18px', height: '18px', background: '#1B4D3E', borderRadius: '4px', display: 'flex' }} />
                <span style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A', letterSpacing: '0.12em' }}>
                  SMARTBID HUB // CADERNO EXECUTIVO
                </span>
              </div>
              <div
                style={{
                  padding: '7px 18px',
                  borderRadius: '999px',
                  background: '#E05A1B',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  display: 'flex',
                }}
              >
                {category}
              </div>
            </div>

            {/* Manchete Gigante + Tese */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', width: '896px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '896px' }}>
                <span
                  style={{
                    fontSize: '64px',
                    fontWeight: 800,
                    lineHeight: 1.03,
                    letterSpacing: '-0.04em',
                    color: '#0F172A',
                  }}
                >
                  {firstHalf}
                </span>
                <span
                  style={{
                    fontSize: '64px',
                    fontWeight: 800,
                    lineHeight: 1.03,
                    letterSpacing: '-0.04em',
                    color: '#1B4D3E',
                  }}
                >
                  {secondHalf}
                </span>
              </div>

              <div
                style={{
                  borderLeft: '6px solid #E05A1B',
                  paddingLeft: '24px',
                  display: 'flex',
                  width: '860px',
                }}
              >
                <span style={{ fontSize: '23px', fontWeight: 600, color: '#334155', lineHeight: 1.38 }}>
                  {dynamicThesis}
                </span>
              </div>
            </div>

            {/* 3 Colunas Arquiteturais */}
            <div
              style={{
                display: 'flex',
                gap: '22px',
                paddingTop: '28px',
                borderTop: '1.5px solid #CBD5E1',
                width: '896px',
              }}
            >
              {cards.slice(0, 3).map((c, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    background: '#F8FAFC',
                    borderRadius: '20px',
                    padding: '24px',
                    border: '1px solid #E2E8F0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: '"Archivo Black", sans-serif', fontSize: '28px', color: '#E05A1B' }}>
                      {`0${idx + 1}`}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: '#1B4D3E' }}>{c.metric}</span>
                  </div>
                  <span style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', lineHeight: 1.2 }}>
                    {c.title}
                  </span>
                  <span style={{ fontSize: '15px', fontWeight: 500, color: '#475569', lineHeight: 1.32 }}>
                    {c.subtitle}
                  </span>
                </div>
              ))}
            </div>

            {/* Barra Sólida Esmeralda */}
            <div
              style={{
                width: '896px',
                borderRadius: '22px',
                background: '#1B4D3E',
                padding: '24px 32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <span style={{ fontSize: '20px', fontWeight: 800, color: '#FFFFFF' }}>
                  Do cálculo da CCT à assinatura da proposta comercial
                </span>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#A7F3D0' }}>
                  smartbidhub.com.br  •  Experimente sem cartão de crédito
                </span>
              </div>
              <div
                style={{
                  padding: '14px 28px',
                  borderRadius: '999px',
                  background: '#FF6B1A',
                  color: '#FFFFFF',
                  fontSize: '17px',
                  fontWeight: 800,
                  display: 'flex',
                }}
              >
                30 dias grátis →
              </div>
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1350, fonts }
    );
  }

  // ============================================================================
  // MODELO 05: VITRINE HERO + 6 TELAS REAIS DO SISTEMA (style=lphero) — 1080 x 1350 px
  // ============================================================================
  if (resolvedStyle === 'lphero') {
    const { whitePart, orangePart } = splitUpperHeadline(rawTitle);

    const LPHERO_SCREENS = [
      'fpv_table',
      'proposals_radar',
      'sales_funnel',
      'annual_pipeline',
      'pic_implantation',
      'cct_database',
    ] as const;
    type LpHeroScreen = (typeof LPHERO_SCREENS)[number];

    let screenVariant: LpHeroScreen = deck.preferredScreen;
    if (
      rawScreenParam === 'fpv_table' ||
      rawScreenParam === 'proposals_radar' ||
      rawScreenParam === 'sales_funnel' ||
      rawScreenParam === 'annual_pipeline' ||
      rawScreenParam === 'pic_implantation' ||
      rawScreenParam === 'cct_database'
    ) {
      screenVariant = rawScreenParam;
    } else if (deck.preferredScreen === 'fpv_table' && chronoIdx % 2 === 1) {
      screenVariant = LPHERO_SCREENS[chronoIdx % LPHERO_SCREENS.length];
    }

    const subtitleByVariant: Record<LpHeroScreen, string> = {
      fpv_table:
        'Pare de enviar seu Excel interno para o setor de Compras. Gere o Extrato Analítico Auditável (Montantes A, B, BDI e Impostos) em 1 clique:',
      proposals_radar:
        'Acompanhe todas as versões (REV-01, REV-02), metas da equipe e saiba o minuto exato em que o comprador abriu sua proposta:',
      sales_funnel:
        'Visualize a conversão real de Leads → Contatos → Visitas Técnicas → Propostas Emitidas → Contratos Fechados em tempo real:',
      annual_pipeline:
        'Controle o pipeline anual de orçamentos, alertas de data-base da CCT e simule a transição PIS/COFINS → IBS/CBS 2027 sem perder margem:',
      pic_implantation:
        'Transforme propostas aprovadas em contratos ativos sem ruído entre Comercial, RH/DP, Compras de EPIs e Supervisão Operacional:',
      cct_database:
        'Vincule pisos salariais, adicionais, vale-refeição e benefícios obrigatórios de cada sindicato diretamente na linha do posto:',
    };

    const pillsByVariant: Record<LpHeroScreen, [string, string, string]> = {
      fpv_table: ['Protege seu Excel interno', 'Padrão Compras B2B & Editais', '⚡ Gerado em 1 clique na FPV'],
      proposals_radar: ['Histórico REV-01 e REV-02', 'Rastreio de Leitura ao Vivo', '⚡ Radar de Metas & Conversão'],
      sales_funnel: ['5 Etapas do Funil B2B', 'Gestão de Visitas & ATAs', '⚡ Taxa de Fechamento ao Vivo'],
      annual_pipeline: ['Alerta Automático de CCT', 'Simulador IBS + CBS 2027', '⚡ Memória de Repactuação'],
      pic_implantation: ['Handover Comercial → Operação', 'SLA de RH, ASO & Enxoval', '⚡ Kanban PIC em Tempo Real'],
      cct_database: ['Pisos & Benefícios por Região', 'Lupa Auditável de Encargos', '⚡ Atualização Rápida na FPV'],
    };

    const windowBarByVariant: Record<LpHeroScreen, { url: string; badge1: string; badge2: string }> = {
      fpv_table: {
        url: 'app.smartbidhub.com.br • Extrato da Proposta #FPV-2027',
        badge1: 'Memória Auditada por CCT',
        badge2: 'Fórmulas Internas Protegidas',
      },
      proposals_radar: {
        url: 'app.smartbidhub.com.br • Central de Propostas & Radar Comercial',
        badge1: 'Assinatura Digital Ativa',
        badge2: 'Telemetria em Tempo Real',
      },
      sales_funnel: {
        url: 'app.smartbidhub.com.br • Funil Comercial de Conversão',
        badge1: 'CONV. LEADS → VENDAS: 7.4%',
        badge2: 'FECHAMENTO PROPOSTAS: 18.5%',
      },
      annual_pipeline: {
        url: 'app.smartbidhub.com.br • Pipeline de Orçamentos Anuais & Repactuação',
        badge1: 'Motor Tributário 2027 Ativo',
        badge2: '3 CCTs com Data-Base no Mês',
      },
      pic_implantation: {
        url: 'app.smartbidhub.com.br • Implantação de Contratos (PIC)',
        badge1: '12 Postos em Mobilização',
        badge2: 'SLA Operacional: 98.4%',
      },
      cct_database: {
        url: 'app.smartbidhub.com.br • Central Inteligente de Convenções Coletivas (CCT)',
        badge1: 'Cargos & Benefícios Homologados',
        badge2: 'Vínculo Direto com a FPV',
      },
    };

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1350px',
            display: 'flex',
            background: '#F6F5F0',
            padding: '24px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
          }}
        >
          <div
            style={{
              width: '1032px',
              height: '1302px',
              borderRadius: '36px',
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '56px 58px 0 58px',
              background: 'linear-gradient(145deg, #1E5D47 0%, #0E3427 48%, #071D15 100%)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '-220px',
                left: '-320px',
                width: '1100px',
                height: '1100px',
                borderRadius: '9999px',
                border: '1px solid rgba(255,255,255,0.06)',
                display: 'flex',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: '-160px',
                right: '-160px',
                width: '520px',
                height: '520px',
                borderRadius: '9999px',
                background: 'radial-gradient(circle, rgba(224,90,27,0.34) 0%, rgba(224,90,27,0) 70%)',
                display: 'flex',
              }}
            />

            {/* TOPO */}
            <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '20px', width: '916px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '916px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 20px',
                    borderRadius: '999px',
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.15)',
                  }}
                >
                  <div style={{ width: '9px', height: '9px', borderRadius: '999px', background: '#FF7838', display: 'flex' }} />
                  <span style={{ fontSize: '14px', fontWeight: 800, color: '#E2E8F0', letterSpacing: '0.08em' }}>
                    {category}
                  </span>
                </div>

                <div
                  style={{
                    padding: '10px 22px',
                    borderRadius: '999px',
                    background: '#E05A1B',
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: 800,
                    display: 'flex',
                  }}
                >
                  <span>Teste grátis de 30 dias ↗</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '916px', marginTop: '2px' }}>
                <div
                  style={{
                    fontFamily: '"Archivo Black", "Plus Jakarta Sans", sans-serif',
                    fontSize: '52px',
                    fontWeight: 400,
                    lineHeight: 1.0,
                    letterSpacing: '-0.025em',
                    color: '#F5EFE6',
                    display: 'flex',
                    width: '916px',
                  }}
                >
                  {whitePart}
                </div>
                <div
                  style={{
                    fontFamily: '"Archivo Black", "Plus Jakarta Sans", sans-serif',
                    fontSize: '52px',
                    fontWeight: 400,
                    lineHeight: 1.0,
                    letterSpacing: '-0.025em',
                    color: '#FF7838',
                    display: 'flex',
                    width: '916px',
                  }}
                >
                  {orangePart}
                </div>
              </div>

              <div
                style={{
                  fontSize: '20px',
                  fontWeight: 500,
                  lineHeight: 1.38,
                  color: '#D8E6DD',
                  display: 'flex',
                  width: '890px',
                }}
              >
                {subtitleByVariant[screenVariant]}
              </div>

              <div style={{ display: 'flex', gap: '14px', width: '916px' }}>
                {[0, 1].map((pillIdx) => (
                  <div
                    key={pillIdx}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '14px',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      color: '#FFFFFF',
                      fontSize: '15px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <path d="M5 13L9 17L19 7" stroke="#34D399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>{pillsByVariant[screenVariant][pillIdx]}</span>
                  </div>
                ))}
                <div
                  style={{
                    padding: '10px 18px',
                    borderRadius: '14px',
                    background: 'rgba(224,90,27,0.22)',
                    border: '1px solid rgba(255,120,56,0.45)',
                    color: '#FF9E6D',
                    fontSize: '15px',
                    fontWeight: 800,
                    display: 'flex',
                  }}
                >
                  {pillsByVariant[screenVariant][2]}
                </div>
              </div>
            </div>

            {/* JANELA DO SISTEMA */}
            <div
              style={{
                position: 'relative',
                width: '916px',
                borderRadius: '26px 26px 0 0',
                background: '#0B231A',
                padding: '14px 14px 0 14px',
                border: '1.5px solid rgba(255,255,255,0.18)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: '18px 18px 0 0',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  width: '888px',
                }}
              >
                <div
                  style={{
                    background: '#F8FAFC',
                    padding: '13px 22px',
                    borderBottom: '1px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '888px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '11px', height: '11px', borderRadius: '99px', background: '#CBD5E1', display: 'flex' }} />
                    <div style={{ width: '11px', height: '11px', borderRadius: '99px', background: '#CBD5E1', display: 'flex' }} />
                    <div style={{ width: '11px', height: '11px', borderRadius: '99px', background: '#CBD5E1', display: 'flex' }} />
                    <span style={{ marginLeft: '10px', fontSize: '13px', fontWeight: 700, color: '#64748B' }}>
                      {windowBarByVariant[screenVariant].url}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: '99px',
                        background: '#ECFDF5',
                        color: '#059669',
                        fontSize: '12px',
                        fontWeight: 800,
                      }}
                    >
                      {windowBarByVariant[screenVariant].badge1}
                    </span>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: '99px',
                        background: '#FFF7ED',
                        color: '#C2410C',
                        fontSize: '12px',
                        fontWeight: 800,
                      }}
                    >
                      {windowBarByVariant[screenVariant].badge2}
                    </span>
                  </div>
                </div>

                {screenVariant === 'proposals_radar' ? (
                  <div style={{ padding: '18px 22px 24px 22px', display: 'flex', flexDirection: 'column', gap: '14px', width: '888px' }}>
                    <div
                      style={{
                        borderRadius: '16px',
                        background: 'linear-gradient(135deg, #1E3A8A 0%, #172554 100%)',
                        padding: '16px 22px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        color: '#FFFFFF',
                        width: '844px',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#BFDBFE' }}>
                          META CORPORATIVA • COCKPIT EXECUTIVO DE CONVERSÃO
                        </span>
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '10px', padding: '7px 12px', display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '10px', color: '#93C5FD', fontWeight: 700 }}>RUN-RATE MENSAL</span>
                            <span style={{ fontSize: '15px', fontWeight: 800 }}>R$ 784.500,00</span>
                          </div>
                          <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '10px', padding: '7px 12px', display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '10px', color: '#93C5FD', fontWeight: 700 }}>EM NEGOCIAÇÃO</span>
                            <span style={{ fontSize: '15px', fontWeight: 800 }}>R$ 1.840.200,00</span>
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                        <span style={{ fontSize: '10px', color: '#93C5FD', fontWeight: 700 }}>ACEITO NO MÊS</span>
                        <span style={{ fontSize: '24px', fontWeight: 800 }}>R$ 312.800,00</span>
                        <span style={{ fontSize: '11px', color: '#FDE68A', fontWeight: 700 }}>78.2% da Meta</span>
                      </div>
                    </div>

                    <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #CBD5E1', display: 'flex', flexDirection: 'column', width: '844px' }}>
                      <div style={{ background: '#163B88', padding: '10px 16px', display: 'flex', fontSize: '10px', fontWeight: 800, color: '#FFFFFF', width: '844px' }}>
                        <span style={{ width: '155px' }}>FPV REFERÊNCIA</span>
                        <span style={{ width: '250px' }}>CLIENTE CORPORATIVO</span>
                        <span style={{ width: '140px' }}>EXECUTIVO</span>
                        <span style={{ width: '120px' }}>MENSAL</span>
                        <span style={{ width: '95px' }}>STATUS</span>
                        <span style={{ width: '52px' }}>LEITURA</span>
                      </div>
                      {[
                        { ref: 'FPV-108-REV-02', client: 'Condomínio Corporate Tower', owner: 'Lucas Mendes', val: 'R$ 42.890,00', status: 'APROVADA', track: 'Lida 4x' },
                        { ref: 'FPV-108-REV-01', client: 'Condomínio Corporate Tower', owner: 'Lucas Mendes', val: 'R$ 45.120,00', status: 'REVISADA v1', track: 'Histórico' },
                        { ref: 'FPV-107-REV-01', client: 'Indústria Metalúrgica Atlas', owner: 'Camila Rocha', val: 'R$ 68.450,00', status: 'APROVADA', track: 'Lida 6x' },
                        { ref: 'FPV-106-REV-01', client: 'Centro Logístico Sul Brasil', owner: 'Rafael Costa', val: 'R$ 31.940,00', status: 'EM ANÁLISE', track: 'Há 4 min' },
                      ].map((row, idx) => (
                        <div key={idx} style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', borderBottom: idx < 3 ? '1px solid #E2E8F0' : 'none', fontSize: '12px', background: '#FFFFFF', width: '844px' }}>
                          <span style={{ width: '155px', fontWeight: 800, color: '#0F172A' }}>{row.ref}</span>
                          <span style={{ width: '250px', fontWeight: 700, color: '#1E293B' }}>{row.client}</span>
                          <span style={{ width: '140px', color: '#475569', fontWeight: 600 }}>{row.owner}</span>
                          <span style={{ width: '120px', fontWeight: 800, color: '#163B88' }}>{row.val}</span>
                          <span style={{ width: '95px', fontWeight: 800, color: '#0F172A', fontSize: '10px' }}>{row.status}</span>
                          <span style={{ width: '52px', fontWeight: 800, color: '#059669', fontSize: '11px' }}>{row.track}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : screenVariant === 'sales_funnel' ? (
                  <div style={{ padding: '18px 22px 24px 22px', display: 'flex', flexDirection: 'column', gap: '14px', width: '888px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 800, color: '#163B88' }}>
                      FUNIL COMERCIAL DE CONVERSÃO B2B (JORNADA COMPLETA EM 5 ETAPAS)
                    </span>
                    <div style={{ display: 'flex', gap: '20px', alignItems: 'center', width: '844px' }}>
                      <div style={{ width: '440px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                        {[
                          { w: '430px', bg: '#1D4ED8', num: '240', label: 'LEADS MAPEADOS' },
                          { w: '360px', bg: '#4338CA', num: '68', label: 'CONTATADOS' },
                          { w: '295px', bg: '#D97706', num: '42', label: 'VISITAS TÉCNICAS' },
                          { w: '235px', bg: '#7E22CE', num: '96', label: 'PROPOSTAS + REV' },
                          { w: '180px', bg: '#059669', num: '18', label: 'FECHAMENTOS' },
                        ].map((st, idx) => (
                          <div key={idx} style={{ width: st.w, height: '56px', borderRadius: '12px', background: st.bg, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '25px', fontWeight: 800 }}>{st.num}</span>
                            <span style={{ fontSize: '11px', fontWeight: 800 }}>{st.label}</span>
                          </div>
                        ))}
                      </div>
                      <div style={{ width: '384px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {[
                          { step: '1. PROSPECÇÃO', desc: 'Oportunidades no radar', metric: '100%', color: '#1D4ED8' },
                          { step: '2. CONEXÃO', desc: 'Decisores qualificados', metric: '28.3%', color: '#4338CA' },
                          { step: '3. VISTORIA', desc: 'Levantamento & ATA', metric: '61.8%', color: '#D97706' },
                          { step: '4. ORÇAMENTOS', desc: 'Propostas rastreadas', metric: 'Ativo', color: '#7E22CE' },
                          { step: '5. CONTRATOS', desc: 'Taxa de conversão real', metric: '18.5%', color: '#059669' },
                        ].map((card, idx) => (
                          <div key={idx} style={{ width: '384px', height: '56px', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#FFFFFF', padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontSize: '11px', fontWeight: 800, color: card.color }}>{card.step}</span>
                              <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>{card.desc}</span>
                            </div>
                            <span style={{ fontSize: '18px', fontWeight: 800, color: card.color }}>{card.metric}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : screenVariant === 'pic_implantation' ? (
                  /* TELA 5 (NOVA): KANBAN DE IMPLANTAÇÃO DE CONTRATO (PIC) */
                  <div style={{ padding: '18px 22px 24px 22px', display: 'flex', flexDirection: 'column', gap: '14px', width: '888px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '844px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 800, color: '#1B4D3E' }}>
                        PROCESSO DE IMPLANTAÇÃO DE CONTRATOS (PIC) • HANDOVER 360°
                      </span>
                      <span style={{ fontSize: '12px', fontWeight: 800, color: '#059669', background: '#ECFDF5', padding: '4px 12px', borderRadius: '8px' }}>
                        Zero Atraso de Partida
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', width: '844px' }}>
                      {[
                        {
                          col: '1. KICK-OFF & MINUTA',
                          accent: '#1D4ED8',
                          items: [
                            { c: 'Logística Atlântico', d: '06 Postos • Portaria 24h', s: 'Contrato Assinado' },
                            { c: 'Edifício Paulista One', d: '08 Postos • Limpeza', s: 'FPV Validada' },
                          ],
                        },
                        {
                          col: '2. RH, ASO & ADMISSÃO',
                          accent: '#D97706',
                          items: [
                            { c: 'Hospital Santa Clara', d: '14 Aux. Hospitalares', s: 'Exames Concluídos' },
                            { c: 'Indústria Atlas S/A', d: '04 Vigilantes 12x36', s: 'Integração SST' },
                          ],
                        },
                        {
                          col: '3. EPIS, QUÍMICOS & START',
                          accent: '#059669',
                          items: [
                            { c: 'Condomínio Alpha Park', d: 'Enxoval NR-6 + Lavadora', s: 'Operação Iniciada (OK)' },
                            { c: 'Rede Sul Atacadista', d: 'Kit Saneantes Entregue', s: 'SLA 100% Ativo (OK)' },
                          ],
                        },
                      ].map((lane, lIdx) => (
                        <div
                          key={lIdx}
                          style={{
                            flex: 1,
                            background: '#F8FAFC',
                            borderRadius: '14px',
                            border: '1px solid #E2E8F0',
                            padding: '12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '2px solid #E2E8F0', paddingBottom: '8px' }}>
                            <div style={{ width: '9px', height: '9px', borderRadius: '99px', background: lane.accent, display: 'flex' }} />
                            <span style={{ fontSize: '11px', fontWeight: 800, color: '#0F172A' }}>{lane.col}</span>
                          </div>
                          {lane.items.map((card, cIdx) => (
                            <div
                              key={cIdx}
                              style={{
                                background: '#FFFFFF',
                                borderRadius: '12px',
                                padding: '12px',
                                border: '1px solid #E2E8F0',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px',
                              }}
                            >
                              <span style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A' }}>{card.c}</span>
                              <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748B' }}>{card.d}</span>
                              <span style={{ fontSize: '11px', fontWeight: 800, color: lane.accent, marginTop: '4px' }}>{card.s}</span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : screenVariant === 'cct_database' ? (
                  /* TELA 6 (NOVA): CENTRAL INTELIGENTE DE CONVENÇÕES COLETIVAS (CCT) */
                  <div style={{ padding: '18px 22px 24px 22px', display: 'flex', flexDirection: 'column', gap: '14px', width: '888px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '844px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 800, color: '#1B4D3E' }}>
                        BANCO DE CONVENÇÕES COLETIVAS (CCT) • PISOS, BENEFÍCIOS & INSALUBRIDADE
                      </span>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#1D4ED8', background: '#EFF6FF', padding: '4px 12px', borderRadius: '8px' }}>
                        Sincronizado à FPV
                      </span>
                    </div>
                    <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #CBD5E1', display: 'flex', flexDirection: 'column', width: '844px' }}>
                      <div style={{ background: '#113328', padding: '10px 16px', display: 'flex', fontSize: '10px', fontWeight: 800, color: '#FFFFFF', width: '844px' }}>
                        <span style={{ width: '230px' }}>SINDICATO / ABRANGÊNCIA</span>
                        <span style={{ width: '215px' }}>FUNÇÃO NORMATIVA</span>
                        <span style={{ width: '115px' }}>PISO BASE</span>
                        <span style={{ width: '135px' }}>VR + CESTA</span>
                        <span style={{ width: '115px' }}>ADICIONAL</span>
                      </div>
                      {[
                        { sind: 'SIEMACO / SEAC-SP (Asseio)', role: 'Auxiliar de Limpeza', wage: 'R$ 1.694,00', ben: 'R$ 26,50/d + Cesta', add: 'Insalub. 20%/40%' },
                        { sind: 'SINDEEPRES / Portaria SP', role: 'Controlador de Acesso', wage: 'R$ 1.982,40', ben: 'R$ 28,90/d + Seg.', add: 'Noturno +20%' },
                        { sind: 'SEAC-PR (Curitiba & Região)', role: 'Líder de Conservação', wage: 'R$ 2.180,00', ben: 'R$ 27,00/d + Saúde', add: 'Gratificação CCT' },
                        { sind: 'SINDESP / Vigilância', role: 'Vigilante Patrimonial', wage: 'R$ 2.490,00', ben: 'R$ 38,50/d + Seguro', add: 'Pericul. +30%' },
                      ].map((row, idx) => (
                        <div key={idx} style={{ padding: '13px 16px', display: 'flex', alignItems: 'center', borderBottom: idx < 3 ? '1px solid #E2E8F0' : 'none', fontSize: '12px', background: '#FFFFFF', width: '844px' }}>
                          <span style={{ width: '230px', fontWeight: 800, color: '#0F172A' }}>{row.sind}</span>
                          <span style={{ width: '215px', fontWeight: 700, color: '#334155' }}>{row.role}</span>
                          <span style={{ width: '115px', fontWeight: 800, color: '#1B4D3E' }}>{row.wage}</span>
                          <span style={{ width: '135px', fontWeight: 600, color: '#475569' }}>{row.ben}</span>
                          <span style={{ width: '115px', fontWeight: 800, color: '#C2410C', fontSize: '11px' }}>{row.add}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : screenVariant === 'annual_pipeline' ? (
                  <div style={{ padding: '18px 22px 24px 22px', display: 'flex', flexDirection: 'column', gap: '14px', width: '888px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '844px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 800, color: '#163B88' }}>
                        PIPELINE DE CONTRATOS ANUAIS & SIMULAÇÃO TRIBUTÁRIA
                      </span>
                      <span style={{ fontSize: '12px', fontWeight: 800, color: '#059669', background: '#ECFDF5', padding: '5px 12px', borderRadius: '8px' }}>
                        Receita Anual Sob Gestão: R$ 14.820.000,00
                      </span>
                    </div>
                    <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #CBD5E1', display: 'flex', flexDirection: 'column', width: '844px' }}>
                      <div style={{ background: '#163B88', padding: '10px 16px', display: 'flex', fontSize: '10px', fontWeight: 800, color: '#FFFFFF', width: '844px' }}>
                        <span style={{ width: '120px' }}>ID / PROPOSTA</span>
                        <span style={{ width: '250px' }}>CLIENTE CORPORATIVO</span>
                        <span style={{ width: '145px' }}>REGIME / CENÁRIO</span>
                        <span style={{ width: '130px' }}>ANUAL (12M)</span>
                        <span style={{ width: '100px' }}>STATUS</span>
                        <span style={{ width: '65px' }}>REVISÃO</span>
                      </div>
                      {[
                        { id: 'FPV-114', client: 'Complexo Empresarial Alpha Park', tax: 'IVA Dual (IBS/CBS)', val: 'R$ 514.680,00', st: 'APROVADA', ver: 'v2 (CCT)' },
                        { id: 'FPV-113', client: 'Hospital & Maternidade Santa Clara', tax: 'Lucro Real (Crédito)', val: 'R$ 1.284.900,00', st: 'APROVADA', ver: 'v1' },
                        { id: 'FPV-112', client: 'Rede Atacadista Sul Brasil', tax: 'Lucro Presumido', val: 'R$ 892.400,00', st: 'EM REAJUSTE', ver: '+6.8% CCT' },
                        { id: 'FPV-111', client: 'Parque Industrial Metropolitano', tax: 'Simples Anexo III', val: 'R$ 748.200,00', st: 'APROVADA', ver: 'v1' },
                      ].map((row, idx) => (
                        <div key={idx} style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', borderBottom: idx < 3 ? '1px solid #E2E8F0' : 'none', fontSize: '12px', background: '#FFFFFF', width: '844px' }}>
                          <span style={{ width: '120px', fontWeight: 800, color: '#0F172A' }}>{row.id}</span>
                          <span style={{ width: '250px', fontWeight: 700, color: '#1E293B' }}>{row.client}</span>
                          <span style={{ width: '145px', fontWeight: 700, color: '#1D4ED8' }}>{row.tax}</span>
                          <span style={{ width: '130px', fontWeight: 800, color: '#0F172A' }}>{row.val}</span>
                          <span style={{ width: '100px', fontWeight: 800, color: '#334155', fontSize: '10px' }}>{row.st}</span>
                          <span style={{ width: '65px', fontWeight: 800, color: '#059669', fontSize: '11px' }}>{row.ver}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: '18px 22px 24px 22px', display: 'flex', flexDirection: 'column', width: '888px' }}>
                    <div style={{ borderRadius: '14px', overflow: 'hidden', border: '1px solid #CBD5E1', display: 'flex', flexDirection: 'column', width: '844px' }}>
                      <div style={{ background: '#163B88', padding: '12px 20px', display: 'flex', justifyContent: 'center', color: '#FFFFFF', fontSize: '16px', fontWeight: 800, letterSpacing: '0.1em', width: '844px' }}>
                        PLANILHA DE CUSTOS — DEMONSTRATIVO ANALÍTICO
                      </div>
                      <div style={{ background: '#F8FAFC', padding: '9px 20px', display: 'flex', fontSize: '11px', fontWeight: 800, color: '#475569', borderBottom: '1px solid #E2E8F0', width: '844px' }}>
                        <span style={{ width: '400px' }}>1) FUNÇÃO / ESCALA</span>
                        <span style={{ width: '90px' }}>POSTOS</span>
                        <span style={{ width: '120px' }}>ESCALA</span>
                        <span style={{ width: '110px' }}>UNITÁRIO</span>
                        <span style={{ width: '84px' }}>TOTAL</span>
                      </div>
                      <div style={{ padding: '11px 20px', display: 'flex', fontSize: '13px', color: '#0F172A', borderBottom: '1px solid #F1F5F9', width: '844px' }}>
                        <span style={{ width: '400px', fontWeight: 700 }}>Auxiliar de Limpeza & Conservação (Insalub. 20%)</span>
                        <span style={{ width: '90px', fontWeight: 800 }}>04</span>
                        <span style={{ width: '120px', fontWeight: 600, color: '#475569' }}>5x2 (44h)</span>
                        <span style={{ width: '110px', fontWeight: 600 }}>R$ 4.605,00</span>
                        <span style={{ width: '84px', fontWeight: 800 }}>R$ 18.420,00</span>
                      </div>
                      <div style={{ padding: '11px 20px', display: 'flex', fontSize: '13px', color: '#0F172A', borderBottom: '1px solid #E2E8F0', width: '844px' }}>
                        <span style={{ width: '400px', fontWeight: 700 }}>Porteiro / Controlador de Acesso Diurno e Noturno</span>
                        <span style={{ width: '90px', fontWeight: 800 }}>04</span>
                        <span style={{ width: '120px', fontWeight: 600, color: '#475569' }}>12x36 (24h)</span>
                        <span style={{ width: '110px', fontWeight: 600 }}>R$ 5.390,00</span>
                        <span style={{ width: '84px', fontWeight: 800 }}>R$ 21.560,00</span>
                      </div>
                      <div style={{ padding: '10px 20px', display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#0F172A', background: '#E2E8F0', fontWeight: 800, width: '844px' }}>
                        <span>Montante B (EPIs, Saneantes e Máquinas) + BDI & Impostos Gross-up</span>
                        <span>R$ 14.890,00</span>
                      </div>
                      <div style={{ background: '#0F296B', padding: '13px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#FFFFFF', width: '844px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 800 }}>TOTAL MENSAL AUDITADO DO CONTRATO</span>
                        <span style={{ fontSize: '20px', fontWeight: 800, color: '#FF9E6D' }}>R$ 54.870,00</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1350, fonts }
    );
  }

  // ============================================================================
  // MODELO 01: CASCATA 3D DE AGÊNCIA DINÂMICA (style=cascade) — 1080 x 1350 px
  // ============================================================================
  const { whitePart, orangePart } = splitUpperHeadline(rawTitle);
  const spacedKicker = category.split('').join(' ');

  const cardBackgrounds = [
    'linear-gradient(135deg, #0A251C 0%, #12382A 100%)',
    'linear-gradient(135deg, #153E2F 0%, #1F523F 100%)',
    'linear-gradient(135deg, #2D5C49 0%, #3E735D 100%)',
    'linear-gradient(135deg, #B9CBBF 0%, #9EB5A6 100%)',
    'linear-gradient(135deg, #F5EFE4 0%, #DFD6C5 100%)',
  ];

  const cardMarginsLeft = ['36px', '28px', '18px', '8px', '0px'];

  return new ImageResponse(
    (
      <div
        style={{
          width: '1080px',
          height: '1350px',
          position: 'relative',
          overflow: 'hidden',
          background: 'radial-gradient(circle at 25% 22%, #1C5641 0%, #0D3325 52%, #061A12 100%)',
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-between',
          padding: '76px 56px 64px 72px',
          fontFamily: '"Plus Jakarta Sans", sans-serif',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-160px',
            right: '-140px',
            width: '540px',
            height: '540px',
            borderRadius: '9999px',
            background: 'linear-gradient(135deg, rgba(167,204,180,0.42) 0%, rgba(45,106,79,0.12) 100%)',
            display: 'flex',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-260px',
            left: '-180px',
            width: '720px',
            height: '520px',
            borderRadius: '9999px',
            background: 'linear-gradient(25deg, #04120C 0%, rgba(28,86,65,0.45) 100%)',
            borderTop: '1.5px solid rgba(181,210,190,0.22)',
            display: 'flex',
          }}
        />

        {/* COLUNA ESQUERDA */}
        <div
          style={{
            position: 'relative',
            width: '575px',
            height: '1210px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '34px' }}>
              <span style={{ fontSize: '15px', fontWeight: 700, color: '#D8E6DD', letterSpacing: '0.16em' }}>
                {spacedKicker}
              </span>
              <div style={{ width: '84px', height: '3px', background: '#E05A1B', display: 'flex' }} />
            </div>

            <div
              style={{
                fontFamily: '"Archivo Black", sans-serif',
                fontSize: whitePart.length + orangePart.length > 48 ? '60px' : '68px',
                lineHeight: 1.0,
                letterSpacing: '-0.02em',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                marginBottom: '34px',
                width: '565px',
              }}
            >
              <div style={{ color: '#F5EFE6', display: 'flex', width: '565px' }}>{whitePart}</div>
              <div style={{ color: '#FF7838', display: 'flex', width: '565px' }}>{orangePart}</div>
            </div>

            {/* Gancho e Subtítulo 100% Dinâmicos por Pilar/Artigo */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', width: '525px' }}>
              <div
                style={{
                  fontSize: '26px',
                  fontWeight: 800,
                  lineHeight: 1.24,
                  color: '#FFFFFF',
                  letterSpacing: '-0.015em',
                  display: 'flex',
                }}
              >
                {deck.cascadeHook}
              </div>
              <div
                style={{
                  fontSize: '21px',
                  fontWeight: 500,
                  lineHeight: 1.38,
                  color: '#D0DDD5',
                  display: 'flex',
                }}
              >
                {clampText(article?.excerpt || deck.cascadeSubtitle, 132)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', width: '540px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '530px',
                height: '80px',
                padding: '0 34px',
                borderRadius: '999px',
                background: 'linear-gradient(90deg, #E05A1B 0%, #F06D2F 100%)',
                boxShadow: '0 16px 36px rgba(224,90,27,0.32)',
              }}
            >
              <span style={{ fontSize: '22px', fontWeight: 800, color: '#FFFFFF' }}>
                Começar teste grátis de 30 dias
              </span>
              <span style={{ fontSize: '28px', fontWeight: 800, color: '#FFFFFF' }}>→</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              {deck.bottomBadges.map((b, i) => (
                <div
                  key={i}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '999px',
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(216,230,221,0.28)',
                    color: '#D8E6DD',
                    fontSize: '14px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path d="M5 13L9 17L19 7" stroke="#34D399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA: 5 CARDS EM CASCATA 3D */}
        <div
          style={{
            position: 'relative',
            width: '365px',
            height: '1210px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            paddingTop: '20px',
          }}
        >
          {cards.map((card, idx) => {
            const isLightCard = idx >= 3;
            return (
              <div
                key={idx}
                style={{
                  transform: 'skewY(-6deg)',
                  marginTop: idx === 0 ? '0px' : '-20px',
                  marginLeft: cardMarginsLeft[idx],
                  background: cardBackgrounds[idx],
                  border: isLightCard ? '1px solid rgba(255,255,255,0.75)' : '1px solid rgba(184,212,194,0.3)',
                  borderRadius: '20px',
                  padding: idx === 4 ? '20px 22px 26px 22px' : '20px 22px 32px 22px',
                  boxShadow: '0 18px 38px rgba(0,0,0,0.42)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  width: '328px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: isLightCard ? '#112A20' : '#C2DACB' }}>
                    {`0${idx + 1}`}
                  </span>
                  <span style={{ fontSize: '12px', fontWeight: 800, color: isLightCard ? '#C2410C' : '#FF9E6D' }}>
                    {card.metric}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', width: '280px' }}>
                  <span style={{ fontSize: '20px', fontWeight: 800, color: isLightCard ? '#0F291E' : '#FFFFFF' }}>
                    {card.title}
                  </span>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: isLightCard ? 700 : 500,
                      color: isLightCard ? '#264637' : '#D0E3D7',
                      lineHeight: 1.28,
                    }}
                  >
                    {card.subtitle}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts }
  );
}
