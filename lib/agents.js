const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'qwen/qwen3.8-27b';

function groqHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
  };
}

// ─────────────────────────────────────────────
// AGENTE 1 — Análisis deportivo
// Decide si hay edge entre la estimación propia
// y la probabilidad implícita del mercado
// ─────────────────────────────────────────────
export async function analyzeMarket(market, context = null) {
  const contextSection = context
    ? `\nContexto deportivo reciente:\n${context}\n`
    : '';

  const typeSection = {
    GOAL_TOTAL: `
Tipo de mercado: TOTAL DE GOLES del partido.
YES = "${market.yesLabel}", NO = "${market.noLabel}".
Analiza goles a favor y en contra, forma ofensiva, defensas, bajas y estilo de juego.
REC_PROB es tu probabilidad de YES.
`,
    ADVANCE: `
Tipo de mercado: CLASIFICACIÓN a la siguiente ronda (incluye prórroga y penales).
YES = "${market.yesLabel}", NO = "${market.noLabel}".
Analiza resultado de la ida si existe, localía, plantillas, forma y experiencia en eliminatorias.
REC_PROB es tu probabilidad de YES.
`,
  }[market.marketType] || '';

  const prompt = `
Eres un analista deportivo experto en predicción de partidos. Evalúa esta oportunidad en Polymarket:

Pregunta: ${market.question}
Probabilidad implícita del mercado (YES): ${market.yesProb.toFixed(1)}%
Volumen total: $${market.volume}
Cierre estimado: ${market.endDate}
${contextSection}${typeSection}
Tu tarea: comparar tu estimación de probabilidad con la del mercado y detectar edge real.

REGLAS DE EDGE (puntos de diferencia entre tu estimación y el mercado):
- 15+ puntos → VALUE=HIGH (apuesta clara)
- 10-14 puntos → VALUE=MEDIUM (apuesta justificada)
- 8-9 puntos → VALUE=LOW (apuesta pequeña)
- <8 puntos → VALUE=NONE, SKIP=true (no hay edge suficiente)

REGLAS GENERALES:
- Si el mercado ya dice 30-70%, hay mucha información; necesitas razón sólida para diferir.
- Si hay contexto de noticias, úsalo para ajustar tu estimación.
- Cuando no tienes información suficiente para diferir del mercado, usa VALUE=NONE.

Responde EXACTAMENTE en este formato, sin texto adicional:
REC_SIDE: YES o NO
REC_TEAM: [nombre del equipo favorito o NO_BET]
REC_PROB: [tu estimación en número entero, ej: 62]
VALUE: HIGH, MEDIUM, LOW o NONE
SKIP: true o false
`.trim();

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: groqHeaders(),
    body: JSON.stringify({
      model: GROQ_MODEL,
      max_tokens: 150,
      temperature: 0.2,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq Agente1 error: ${res.status} — ${err}`);
  }

  const data = await res.json();
  // Strip <think>...</think> blocks that reasoning models add
  const raw = data.choices[0].message.content;
  const text = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  const recProb = parseFloat(text.match(/REC_PROB:\s*([\d.]+)/i)?.[1] || 0);
  let recSide = text.match(/REC_SIDE:\s*(\w+)/i)?.[1]?.toUpperCase() || 'NO';
  let recTeam = text.match(/REC_TEAM:\s*(.+)/i)?.[1]?.trim() || 'NO_BET';

  // En goles y avance el lado se deriva de la probabilidad, para que no se contradigan
  if (typeSection) {
    recSide = recProb > market.yesProb ? 'YES' : 'NO';
    recTeam = recSide === 'YES' ? market.yesLabel : market.noLabel;
  }

  return {
    recSide,
    recTeam,
    recProb,
    value: text.match(/VALUE:\s*(HIGH|MEDIUM|LOW|NONE)/i)?.[1]?.toUpperCase() || 'NONE',
    skip: text.match(/SKIP:\s*(\w+)/i)?.[1]?.toLowerCase() === 'true',
    raw: text,
  };
}

// ─────────────────────────────────────────────
// AGENTE 2 — Bankroll manager
// Recibe la decisión ya aprobada del Agente 1
// y determina el monto de stake
// ─────────────────────────────────────────────
export async function getBankrollStake({ market, analysis, bankroll }) {
  const { availableCash, initialBankroll, openPositionsCount, openExposure } = bankroll;

  const [teamA, teamB] = market.question.split(' vs ').map(s => s.trim());

  const confidence =
    market.volume > 10000 ? 'HIGH' :
    market.volume > 1000  ? 'MEDIUM' : 'LOW';

  const prompt = [
    'Eres un gestor de bankroll ultracorto para autopilot paper trading.',
    'Ya existe una decision deportiva previa favorable y NO puedes convertirla en SKIP.',
    'No debes hacer all-in.',
    'Debes tratar el bankroll como un presupuesto total para repartir entre muchas apuestas futuras.',
    'Tu objetivo es maximizar la cantidad de apuestas viables y la calidad del despliegue del capital.',
    'Si el edge es muy fuerte puedes sugerir algo mas alto, pero normalmente debes preservar capital.',
    'Una oportunidad con confianza MEDIUM y tesis razonable si puede merecer stake pequeno o medio.',
    'Tu unico trabajo es elegir el monto prudente de stake para esta entrada ya aprobada.',
    '',
    '## CONTEXTO',
    `Cash disponible: $${availableCash.toFixed(2)}`,
    `Bankroll inicial: $${initialBankroll.toFixed(2)}`,
    `Posiciones abiertas: ${openPositionsCount}`,
    `Exposicion abierta: $${openExposure.toFixed(2)}`,
    `Partido: ${teamA} vs ${teamB}`,
    `Prediccion: ${analysis.recSide} / ${analysis.recTeam} / ${analysis.recProb}%`,
    `Confianza: ${confidence}`,
    `Value: ${analysis.value}`,
    '',
    '## GUIA DE SIZING',
    '- Stakes pequenos tipicos: 1-2 USD para edges modestos o dudas.',
    '- Stakes medios tipicos: 3-5 USD para buenas oportunidades.',
    '- Stakes altos tipicos: 6-10 USD solo si la conviccion es excepcional.',
    '- Si la confianza es MEDIUM pero la idea sigue siendo jugable, prioriza stakes pequenos.',
    '- Si el cash disponible es menor a 1 USD, no hay stake posible.',
    '- Evita recomendar un stake que deje la cartera demasiado seca.',
    '',
    '## REGLA DE RESPUESTA',
    'Responde exactamente con este formato, sin texto adicional:',
    '**STAKE_USD:** [numero con 0-2 decimales, entre 1 y cash disponible]',
    '**RAZON:** [1 oracion corta]',
  ].join('\n');

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: groqHeaders(),
    body: JSON.stringify({
      model: GROQ_MODEL,
      max_tokens: 100,
      temperature: 0.2,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq Agente2 error: ${res.status} — ${err}`);
  }

  const data = await res.json();
  const text = data.choices[0].message.content;

  const stakeMatch = text.match(/\*\*STAKE_USD:\*\*\s*([\d.]+)/);
  const razonMatch = text.match(/\*\*RAZON:\*\*\s*(.+)/);

  // Fallback defensivo si el parseo falla
  const stakeUsd = stakeMatch
    ? Math.min(parseFloat(stakeMatch[1]), availableCash)
    : 1.00;

  return {
    stakeUsd,
    reason: razonMatch?.[1]?.trim() || 'Stake mínimo por fallo de parseo',
    parseOk: !!stakeMatch,
    raw: text,
  };
}
