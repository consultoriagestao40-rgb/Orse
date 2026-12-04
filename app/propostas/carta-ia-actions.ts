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
): Promise<{ success: boolean; html?: string; error?: string }> {
  const user = await getLoggedUser();
  if (!user) return { success: false, error: 'Sessão expirada. Faça login novamente.' };

  const textoLimpo = (texto || '').trim();
  if (textoLimpo.length < 5) {
    return { success: false, error: 'Escreva pelo menos uma frase para a IA poder melhorar o texto.' };
  }
  if (textoLimpo.length > 8000) {
    return { success: false, error: 'Texto muito longo para uma carta de 1 folha. Resuma antes de pedir à IA.' };
  }

  const prompt = buildPrompt(textoLimpo, secao, contexto);

  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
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
          if (html) return { success: true, html };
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
        if (html) return { success: true, html };
      }
    } catch (err) {
      console.warn('[carta-ia] Falha na OpenAI:', err);
    }
  }

  if (!geminiKey && !openaiKey) {
    return {
      success: false,
      error: 'IA não configurada no servidor. Cadastre a variável GEMINI_API_KEY (ou OPENAI_API_KEY) nas variáveis de ambiente.',
    };
  }
  return { success: false, error: 'A IA não respondeu agora. Tente novamente em alguns segundos.' };
}
