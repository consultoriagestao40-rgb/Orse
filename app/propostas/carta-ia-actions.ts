'use server';

import { getLoggedUser } from '@/app/propostas/actions';

type SecaoCarta = 'texto' | 'condicoes';

type ContextoCarta = {
  cliente?: string;
  empresa?: string;
  referencia?: string;
};

const ALLOWED_TAGS = /<(?!\/?(p|br|strong|b|em|i|u|ul|ol|li)\b)[^>]*>/gi;

function sanitizeHtml(html: string): string {
  return html
    .replace(/```(html)?/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(ALLOWED_TAGS, '')
    .replace(/\s(on\w+|style|class)="[^"]*"/gi, '')
    .trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CORRECOES_ORTOGRAFICAS: Array<[RegExp, string]> = [
  [/\blimpza\b/gi, 'limpeza'],
  [/\blimpesa\b/gi, 'limpeza'],
  [/\bhigeniza[cç][aã]o\b/gi, 'higienização'],
  [/\bhigienizacao\b/gi, 'higienização'],
  [/\bconservacao\b/gi, 'conservação'],
  [/\bconservasao\b/gi, 'conservação'],
  [/\bmanutencao\b/gi, 'manutenção'],
  [/\bterceriza[cç][aã]o\b/gi, 'terceirização'],
  [/\bterceirizacao\b/gi, 'terceirização'],
  [/\bproficional\b/gi, 'profissional'],
  [/\bproficionais\b/gi, 'profissionais'],
  [/\bservico\b/gi, 'serviço'],
  [/\bservicos\b/gi, 'serviços'],
  [/\bmaquina\b/gi, 'máquina'],
  [/\bmaquinas\b/gi, 'máquinas'],
  [/\bquimico\b/gi, 'químico'],
  [/\bquimicos\b/gi, 'químicos'],
  [/\bdiario\b/gi, 'diário'],
  [/\bdiaria\b/gi, 'diária'],
  [/\bdiarias\b/gi, 'diárias'],
  [/\bhorario\b/gi, 'horário'],
  [/\bhorarios\b/gi, 'horários'],
  [/\btecnico\b/gi, 'técnico'],
  [/\btecnica\b/gi, 'técnica'],
  [/\barea\b/gi, 'área'],
  [/\bareas\b/gi, 'áreas'],
  [/\bnao\b/gi, 'não'],
  [/\bsao\b/gi, 'são'],
  [/\bcondicao\b/gi, 'condição'],
  [/\bcondicoes\b/gi, 'condições'],
  [/\breajuste\b/gi, 'reajuste'],
  [/\bnecessario\b/gi, 'necessário'],
  [/\bnecessarios\b/gi, 'necessários'],
  [/\bmao de obra\b/gi, 'mão de obra'],
  [/\b(\d+)\s*[xX]\s*(\d+)\b/g, '$1x$2'],
  [/\s{2,}/g, ' '],
];

function corrigirFrase(linha: string): string {
  let out = linha.replace(/^[-•*–—\s]+/, '').trim();
  for (const [regex, rep] of CORRECOES_ORTOGRAFICAS) {
    out = out.replace(regex, rep);
  }

  // Expande sigla ASG mantendo o sentido singular/plural
  out = out.replace(/\b(0?[2-9]|[1-9]\d+)\s+ASG\b/gi, '$1 Auxiliares de Serviços Gerais (ASG)');
  out = out.replace(/\b0?1\s+ASG\b/gi, '01 Auxiliar de Serviços Gerais (ASG)');
  out = out.replace(/\bASG\b(?!\))/g, 'Auxiliar de Serviços Gerais (ASG)');

  // Melhora expressão "com insumos de limpeza"
  out = out.replace(/\bcom insumos de limpeza\b/gi, 'incluindo fornecimento de insumos e produtos profissionais de limpeza');

  if (!out) return '';
  out = out.charAt(0).toUpperCase() + out.slice(1);
  return out;
}

function redigirTextoComercialNativo(
  texto: string,
  secao: SecaoCarta,
  ctx: ContextoCarta
): string {
  const linhasBrutas = texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (secao === 'condicoes') {
    const itens = linhasBrutas
      .map((l) => corrigirFrase(l))
      .filter(Boolean)
      .map((l) => (/[.;!?]$/.test(l) ? l : `${l};`));

    if (itens.length === 0) return `<p>${escapeHtml(corrigirFrase(texto))}</p>`;
    if (itens.length === 1) {
      const unica = itens[0].replace(/;$/, '.');
      return `<p>${escapeHtml(unica)}</p>`;
    }
    const lastIdx = itens.length - 1;
    itens[lastIdx] = itens[lastIdx].replace(/;$/, '.');
    return `<ul>${itens.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;
  }

  // Seção "texto" (Objeto principal da proposta)
  const itensMelhorados = linhasBrutas
    .map((l) => corrigirFrase(l))
    .filter(Boolean)
    .map((l, idx, arr) => {
      const semPontuacao = l.replace(/[.;]+$/, '');
      return idx === arr.length - 1 ? `${semPontuacao}.` : `${semPontuacao};`;
    });

  const clienteLimpo = (ctx.cliente || '').trim();
  const refLimpa = (ctx.referencia || '').trim();
  const ehRefGenerica = !refLimpa || refLimpa.toLowerCase().startsWith('proposta comercial');

  const abertura = `<p>Apresentamos nossa proposta comercial para a prestação de serviços especializados${
    !ehRefGenerica ? ` de <strong>${escapeHtml(refLimpa.toLowerCase())}</strong>` : ''
  }${
    clienteLimpo ? `, estruturada sob medida para atender às necessidades operacionais da <strong>${escapeHtml(clienteLimpo)}</strong>` : ', estruturada sob medida para atender às necessidades operacionais da sua empresa'
  }, com foco em qualidade, padronização e continuidade no atendimento.</p>`;

  const corpo =
    itensMelhorados.length > 0
      ? `<p><strong>Escopo contemplado nesta proposta:</strong></p><ul>${itensMelhorados
          .map((item) => `<li>${escapeHtml(item)}</li>`)
          .join('')}</ul>`
      : `<p>${escapeHtml(corrigirFrase(texto))}</p>`;

  const fechamento = `<p>Todos os serviços serão conduzidos por equipe uniformizada, treinada e acompanhada por supervisão operacional, assegurando alto padrão de execução e conformidade com as normas vigentes.</p>`;

  return `${abertura}${corpo}${fechamento}`;
}

function buildPrompt(texto: string, secao: SecaoCarta, ctx: ContextoCarta) {
  const objetivo =
    secao === 'condicoes'
      ? 'Reescreva as CONDIÇÕES COMERCIAIS (pagamento, faturamento, reajuste, validade, prazos) de forma clara, objetiva e profissional, em itens curtos.'
      : 'Reescreva o TEXTO PRINCIPAL / OBJETO de uma proposta comercial B2B de serviços (facilities, limpeza, conservação, portaria, manutenção ou similar), de forma clara, profissional e persuasiva, valorizando os benefícios para o cliente.';

  return `Você é um redator comercial sênior especializado em propostas B2B de serviços terceirizados no Brasil.
${objetivo}

Regras obrigatórias:
- Escreva em português do Brasil, tom formal e cordial, sem exageros nem jargões vazios.
- Preserve TODOS os fatos informados: quantidades, cargos, escalas (ex.: 12x36), horários, equipamentos, metragens, valores e prazos. Não invente números, marcas, certificações, prazos ou valores que não estejam no texto.
- Pode organizar em 1 a 3 parágrafos curtos e, se ajudar, uma lista com marcadores para itens (postos, equipamentos, características).
- O resultado precisa caber em uma única folha A4 junto com valores e assinatura: no máximo cerca de 170 palavras.
- Não inclua saudação, assinatura, data, nome do cliente como cabeçalho nem valores em reais que não estejam no texto original.
- Responda APENAS com HTML simples usando somente as tags <p>, <strong>, <em>, <ul>, <ol>, <li> e <br>. Sem markdown, sem comentários.

Contexto: cliente "${ctx.cliente || 'não informado'}"; empresa emissora "${ctx.empresa || 'não informada'}"; referência "${ctx.referencia || 'não informada'}".

TEXTO ESCRITO PELO VENDEDOR:
"""
${texto}
"""`;
}

export async function melhorarTextoCartaIA(
  texto: string,
  secao: SecaoCarta = 'texto',
  contexto: ContextoCarta = {}
): Promise<{ success: boolean; html?: string; motor?: 'ia' | 'nativo'; error?: string }> {
  const user = await getLoggedUser();
  if (!user) return { success: false, error: 'Sessão expirada. Faça login novamente.' };

  const textoLimpo = (texto || '').trim();
  if (textoLimpo.length < 5) {
    return { success: false, error: 'Escreva pelo menos uma frase para melhorar o texto.' };
  }
  if (textoLimpo.length > 8000) {
    return { success: false, error: 'Texto muito longo para uma carta de 1 folha. Resuma antes de continuar.' };
  }

  const prompt = buildPrompt(textoLimpo, secao, contexto);

  const geminiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (geminiKey) {
    for (const modelName of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.5 },
            }),
            signal: AbortSignal.timeout(20000),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const raw = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
          const html = sanitizeHtml(raw);
          if (html) return { success: true, html, motor: 'ia' };
        } else {
          console.warn(`[carta-ia] Gemini ${modelName} respondeu ${res.status}`);
        }
      } catch (err) {
        console.warn(`[carta-ia] Falha no modelo ${modelName}:`, err);
      }
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.5,
          messages: [{ role: 'user', content: prompt }],
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (res.ok) {
        const data = await res.json();
        const html = sanitizeHtml(data?.choices?.[0]?.message?.content || '');
        if (html) return { success: true, html, motor: 'ia' };
      }
    } catch (err) {
      console.warn('[carta-ia] Falha na OpenAI:', err);
    }
  }

  // Fallback imediato: Motor Redator Comercial Nativo (funciona mesmo sem GEMINI_API_KEY / OPENAI_API_KEY na Vercel)
  const htmlNativo = redigirTextoComercialNativo(textoLimpo, secao, contexto);
  return { success: true, html: htmlNativo, motor: 'nativo' };
}
