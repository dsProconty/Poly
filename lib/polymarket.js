const CLOB_BASE  = 'https://clob.polymarket.com';
const GAMMA_BASE = 'https://gamma-api.polymarket.com';

const MIN_VOLUME    = parseFloat(process.env.MIN_MARKET_VOLUME   || '100');
const MIN_YES_PROB  = parseFloat(process.env.MIN_YES_PROB        || '30');
const MAX_YES_PROB  = parseFloat(process.env.MAX_YES_PROB        || '70');
const MAX_DAYS      = parseInt(process.env.MAX_DAYS_TO_RESOLVE || '7');

// Gamma API: paginamos por fecha Y por volumen para capturar tanto partidos prÃ³ximos
// como mercados populares (NBA/MLB/NHL) que pueden estar en pÃ¡ginas tardÃ­as si se ordena solo por fecha
const PAGES_BY_DATE   = 5; // 500 mercados ordenados por endDate asc (partidos prÃ³ximos)
const PAGES_BY_VOLUME = 3; // 300 mercados ordenados por volumen desc (NBA/MLB/NHL populares)

// â”€â”€â”€ BLOCKLISTS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

// Temas NO deportivos que Polymarket mezcla bajo tag "sports"
const NON_SPORTS = [
  // PolÃ­tica
  'invade','invasion','taiwan','ceasefire','election','president',
  'congress','senate','nuclear','war ','legislation','government',
  'treaty','sanctions','referendum',
  // Crypto / finanzas
  'bitcoin','btc','ethereum','eth','crypto','token','nft','coin',
  'stock','nasdaq','s&p','interest rate','fed rate','recession',
  // Entretenimiento / cultura pop
  'gta','album','movie','film','song','award','oscar','grammy',
  'emmy','box office','rihanna','taylor','kanye','drake','carti',
  'playboi','rapper','singer','actress','actor',
  // ReligiÃ³n / sci-fi
  'jesus','christ','god ','allah','alien','ufo','apocalypse',
  // Clima
  'hurricane','earthquake','tornado','flood','tsunami',
  // Tech
  'iphone','android','openai','chatgpt','tesla','spacex',
];

// Futuros de temporada completa (resuelven en meses)
// NO incluir series de playoffs â€” esas resuelven en dÃ­as/semanas
const FUTURES = [
  'nba champion','nba mvp',
  'super bowl','nfl champion','nfl mvp',
  'world series','mlb champion','cy young',
  'stanley cup','nhl champion','hart trophy','vezina',
  'win the league','win the pennant','win the season',
  'la liga title','premier league title','bundesliga title',
  'serie a title','ligue 1 title',
  'champions league winner','world cup winner',
  // Variantes de "ganar el mundial/torneo" sin la palabra "winner"
  'win the world cup','win the fifa','win the copa america',
  'win the euro ','win the euros','win the euro 20','win the uefa euro','win the champions league','uefa euro 20',
  'win the premier league','win the la liga','win the bundesliga',
  'win the serie a','win the ligue 1',
  'ballon d\'or','mvp award','rookie of the year',
  'heisman','golden boot','golden glove',
];

// Esports
const ESPORTS = [
  'counter-strike','cs2','csgo','valorant','dota','league of legends',
  'lol ','overwatch','rocket league','fortnite','pubg','esport',
  'starcraft','hearthstone','call of duty warzone',
];

// Props que no son ganador del partido
const PROPS = [
  'set winner','game winner','map winner','total games','total sets',
  'total maps','over/','under/','spread','handicap',' ats ',
  'bo3','bo5','best of 3','best of 5','first to','most aces',
  'most kills','player props','anytime scorer','correct score',
  'both teams to score','clean sheet',
  // Empates â€” el bot los predice mal y sesgan todas las apuestas
  'end in a draw','end in draw','in a draw?','will it be a draw',
  'draw at halftime','draw at half','halftime draw','draw in the',
  'result in a draw','finish in a draw','end as a draw',': draw ',': draw?',
  // Draft picks y eventos no deportivos que se cuelan
  'draft pick','be the first pick','be the second pick','be the third pick',
  'draft position','mock draft',
  // Eventos disciplinarios/administrativos â€” NO son resultados de partidos
  'removed from','banned from','suspended from','excluded from','disqualified from',
  'fired from','resign from','retire from','stripped of',
  'receive a ban','receive a suspension','face suspension',
  // Props de inning/cuarto/periodo
  'run scored in the first','score in the first','first inning','first quarter score',
  'first half score','score first','first blood','first basket',
  // Props de jugador (disponibilidad, portada, transferencia)
  'be on the cover','appear on','sign with','play for','transfer to',
  'suit up for','start for','feature in','be traded','be released',
  // Props de stats de jugador individual
  'most strikeouts','most home runs','most points','most rebounds',
  'most assists','most touchdowns','most yards','most saves',
  'batting average','era under','ops over',
  // Premios y recognition
  'be named','win the award','receive the','be selected',
  'make the all-star','make the roster','be drafted',
];

// Palabras que CONFIRMAN que es un partido deportivo real
const SPORTS_CONFIRM = [
  ' vs ',' vs. ',' v ',' v. ',' @ ',   // "Team A vs. Team B" y "Team A v Team B"
  'match winner','match result','moneyline','win the game','win the match',
  'win on 20',                           // "Will X win on 2025-11-28?" â†’ fecha de partido
  'beats ','defeats ','beat ','defeat ',
  // Avance en competiciÃ³n
  'advance to','advance in','to advance',
  'to win the series','win the series',
  'win game ','to win game',             // "Will X win Game 3?"
  'game 1','game 2','game 3','game 4','game 5','game 6','game 7',
  // Ligas y torneos especÃ­ficos
  'nba','nfl','mlb','nhl','mls','ufc','atp','wta','pga',
  'premier league','la liga','champions league','europa league',
  'conference league','bundesliga','serie a','ligue 1','eredivisie',
  'primeira liga','super lig',
  // Abreviaturas UEFA usadas en tÃ­tulos de Polymarket
  'ucl ','uefa','cl final','cl quarter','cl semi',
  ' ufc ',' nba ',' nfl ',' mlb ',' nhl ',
  'ncaa','march madness',
  'copa america','euro ','world cup','davis cup','grand slam',
  'wimbledon','us open','french open','australian open',
  'ipl','cricket','nrl','afl','super rugby',
  ' playoff',' playoffs','conference final','semifinal','quarterfinal',
  // Equipos NBA mÃ¡s frecuentes (para tÃ­tulos sin "vs" ni "nba")
  'celtics','lakers','warriors','nuggets','thunder','timberwolves',
  'cavaliers','knicks','pacers','heat','bucks','76ers',
  // Equipos MLB
  'yankees','dodgers','mets','cubs','red sox','astros','braves',
  'padres','phillies','giants','cardinals','diamondbacks','orioles',
  // Equipos NHL
  'bruins','maple leafs','rangers','penguins','avalanche','oilers',
  'panthers','lightning','capitals','jets','stars','kings',
];

// â”€â”€â”€ HELPERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

// Solo goles del partido completo: "A vs. B: O/U 2.5" (sin mitades, equipos, corners ni jugadores)
function getMarketType(m) {
  const type = (m.sportsMarketType || '').toLowerCase();
  if (type === 'soccer_team_to_advance') return 'ADVANCE';
  if (type === 'totals' && m._soccer && /: O\/U [0-5]\.5$/.test(m.question || '')) return 'GOAL_TOTAL';
  return 'WIN';
}

function parseList(v) {
  if (typeof v === 'string') { try { return JSON.parse(v); } catch { return []; } }
  return Array.isArray(v) ? v : [];
}

export function matchKey(question) {
  return (question || '').replace(/: (O\/U [\d.]+|Team to Advance)$/, '');
}

// Una sola línea de goles por partido (la más cercana a 50%): las demás están correlacionadas
function oneTotalPerMatch(markets) {
  const best = new Map();
  for (const m of markets.filter(m => m.marketType === 'GOAL_TOTAL')) {
    const key = matchKey(m.question);
    const prev = best.get(key);
    if (!prev || Math.abs(m.yesProb - 50) < Math.abs(prev.yesProb - 50)) best.set(key, m);
  }
  return markets.filter(m => m.marketType !== 'GOAL_TOTAL' || best.get(matchKey(m.question)) === m);
}

// Alterna tipos para que cada corrida evalúe una mezcla
export function interleaveByType(markets) {
  const queues = ['WIN', 'GOAL_TOTAL', 'ADVANCE'].map(t => markets.filter(m => m.marketType === t));
  const out = [];
  while (queues.some(q => q.length)) {
    for (const q of queues) if (q.length) out.push(q.shift());
  }
  return out;
}

function isRealSportsMatch(m) {
  if (m.closed === true) return false;
  // Estos tipos vienen etiquetados por Polymarket; no necesitan las listas de texto
  if (getMarketType(m) !== 'WIN') return true;

  const text = ((m.question || '') + ' ' + (m.title || '')).toLowerCase();
  const type  = (m.sportsMarketType || '').toLowerCase();

  // FIX: rechazar mercados cuya fecha de partido YA PASÃ“ aunque el orÃ¡culo no haya resuelto.
  // Ej: "Will X win on 2026-02-02?" con endDate=2026-04-30 (orÃ¡culo lento).
  const pastDateMatch = text.match(/win on (\d{4}-\d{2}-\d{2})/);
  if (pastDateMatch && new Date(pastDateMatch[1]) < new Date()) return false;

  if (FUTURES.some(k => text.includes(k)))      return false;
  if (NON_SPORTS.some(k => text.includes(k)))   return false;
  if (ESPORTS.some(k => text.includes(k)))      return false;
  if (PROPS.some(k => text.includes(k)))        return false;

  // Tipo explÃ­cito de Polymarket â€” moneyline siempre es partido directo
  if (['moneyline','cricket_completed_match','soccer_team_to_advance'].includes(type)) return true;

  return SPORTS_CONFIRM.some(k => text.includes(k));
}

function parseYesPrice(m) {
  if (Array.isArray(m.tokens)) {
    const t = m.tokens.find(t =>
      t.outcome?.toLowerCase() === 'yes' || t.name?.toLowerCase() === 'yes'
    );
    if (t?.price) return parseFloat(t.price);
  }
  let outcomes = m.outcomes;
  let prices   = m.outcomePrices;
  if (typeof outcomes === 'string') { try { outcomes = JSON.parse(outcomes); } catch { outcomes = []; } }
  if (typeof prices   === 'string') { try { prices   = JSON.parse(prices);   } catch { prices   = []; } }
  if (Array.isArray(outcomes) && Array.isArray(prices)) {
    const idx = outcomes.findIndex(o =>
      (typeof o === 'string' ? o : o?.name || '').toLowerCase() === 'yes'
    );
    if (idx >= 0) return parseFloat(prices[idx]) || 0;
  }
  return 0;
}

function normalizeSport(question, tags) {
  const t = ((question || '') + ' ' + JSON.stringify(tags || '')).toLowerCase();
  if (/\bnba\b|lakers|celtics|warriors|knicks|bulls|heat|bucks|nets|suns|clippers/.test(t)) return 'NBA';
  if (/\bnfl\b|packers|cowboys|chiefs|patriots|eagles|49ers|ravens|bills/.test(t))           return 'NFL';
  if (/\bnhl\b|hockey|bruins|maple leafs|penguins|rangers|avalanche|oilers/.test(t))         return 'NHL';
  if (/\bmlb\b|baseball|dodgers|yankees|mets|cubs|red sox|astros|braves/.test(t))            return 'MLB';
  if (/\bmma\b|\bufc\b|boxing/.test(t))                                                       return 'MMA';
  if (/\batp\b|\bwta\b|tennis|sinner|alcaraz|djokovic|nadal|federer|swiatek/.test(t))        return 'TENNIS';
  if (/champions league/.test(t))                                                             return 'UCL';
  if (/premier league|epl/.test(t))                                                           return 'EPL';
  if (/la liga/.test(t))                                                                      return 'LA_LIGA';
  if (/bundesliga/.test(t))                                                                   return 'BUNDESLIGA';
  if (/serie a/.test(t))                                                                      return 'SERIE_A';
  if (/ligue 1/.test(t))                                                                      return 'LIGUE_1';
  if (/cricket|ipl/.test(t))                                                                  return 'CRICKET';
  if (/\bncaa\b|march madness|college/.test(t))                                               return 'NCAA';
  if (/\bmls\b/.test(t))                                                                      return 'MLS';
  // Ligas latinoamericanas
  if (/liga mx|america|chivas|cruz azul|pumas|tigres|monterrey|santos|leon/.test(t))          return 'LIGA_MX';
  if (/river plate|boca junior|racing|independiente|san lorenzo|estudiantes/.test(t))         return 'ARGENTINA';
  if (/america de cali|millonarios|nacional|junior|santa fe|once caldas/.test(t))             return 'COLOMBIA';
  if (/flamengo|palmeiras|corinthians|atletico mineiro|fluminense|santos/.test(t))            return 'BRAZIL';
  // FÃºtbol africano / otros
  if (/olympic|wydad|raja|ahly|zamalek|esperance|sfaxien/.test(t))                           return 'AFRICA';
  // PatrÃ³n genÃ©rico: "win on YYYY-MM-DD" â†’ probablemente fÃºtbol
  if (/win on \d{4}-\d{2}-\d{2}/.test(t))                                                    return 'SOCCER';
  if (/soccer|football/.test(t))                                                              return 'SOCCER';
  return 'SOCCER'; // Default â€” la mayorÃ­a de mercados sin keyword son fÃºtbol
}

function resolvesWithinDays(endDate) {
  if (!endDate) return true;
  const diff = (new Date(endDate) - new Date()) / 86400000;
  return diff >= 0 && diff <= MAX_DAYS;
}

function toMarket(m) {
  const marketType = getMarketType(m);
  // En goles y avance no hay "Yes": YES = primer resultado (Over / primer equipo)
  const outcomes = parseList(m.outcomes);
  const yesPrice = marketType === 'WIN'
    ? parseYesPrice(m)
    : parseFloat(parseList(m.outcomePrices)[0]) || 0;

  let yesLabel = 'YES', noLabel = 'NO';
  if (marketType === 'GOAL_TOTAL') {
    const line = m.question.match(/O\/U ([\d.]+)$/)[1];
    yesLabel = `Más de ${line} goles`;
    noLabel  = `Menos de ${line} goles`;
  } else if (marketType === 'ADVANCE') {
    yesLabel = `Pasa ${outcomes[0]}`;
    noLabel  = `Pasa ${outcomes[1]}`;
  }

  return {
    marketId: m.conditionId || m.condition_id,
    question: m.question,
    marketType,
    yesLabel,
    noLabel,
    sport:    marketType === 'WIN' ? normalizeSport(m.question, m.tags) : 'SOCCER',
    volume:   parseFloat(m.volume)    || 0,
    liquidity:parseFloat(m.liquidity) || 0,
    yesProb:  yesPrice * 100,
    noProb:   (1 - yesPrice) * 100,
    startDate:m.startDate || m.gameStartTime,
    endDate:  m.endDate   || m.end_date_iso,
    resolved: m.resolved  || false,
    outcome:  m.outcome   || null,
  };
}

// â”€â”€â”€ EXPORTED FUNCTIONS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

// Tags de Polymarket Gamma Events para los deportes mÃ¡s activos
// IMPORTANTE: cada liga grande tiene su propio tag_slug, ademÃ¡s del genÃ©rico 'soccer'
const SPORT_TAGS = [
  // Baloncesto
  'nba', 'nfl', 'mlb', 'nhl', 'mls', 'ufc', 'tennis',
  // FÃºtbol genÃ©rico
  'soccer',
  // FÃºtbol europeo â€” ligas y torneos con tag propio en Polymarket
  'champions-league', 'europa-league', 'conference-league',
  'premier-league', 'la-liga', 'serie-a', 'bundesliga', 'ligue-1',
  'eredivisie', 'primeira-liga', 'super-lig',
  // Otros torneos internacionales
  'world-cup', 'copa-america', 'euro-2024',
  // Baloncesto playoffs (temporada april-mayo)
  'nba-playoffs',
  // Cricket, rugby
  'cricket', 'rugby',
];

/**
 * Gamma Events API â€” consulta por sport tag_slug para obtener mercados del dÃ­a.
 * Reemplaza la Gateway API que no funciona.
 * Cada tag devuelve hasta 200 eventos activos de esa liga.
 */
const SOCCER_TAGS = new Set([
  'soccer', 'mls', 'champions-league', 'europa-league', 'conference-league',
  'premier-league', 'la-liga', 'serie-a', 'bundesliga', 'ligue-1',
  'eredivisie', 'primeira-liga', 'super-lig', 'world-cup', 'copa-america', 'euro-2024',
]);

async function fetchEventsByTags() {
  try {
    const results = await Promise.all(
      SPORT_TAGS.map(tag =>
        fetch(`${GAMMA_BASE}/events?active=true&closed=false&tag_slug=${tag}&limit=200`)
          .then(r => r.ok ? r.json() : [])
          .then(data => {
            // /events devuelve array de eventos; cada evento tiene .markets[]
            const events = Array.isArray(data) ? data : (data.data || []);
            const markets = events.flatMap(e => e.markets || [e]);
            return SOCCER_TAGS.has(tag) ? markets.map(m => ({ ...m, _soccer: true })) : markets;
          })
          .catch(() => [])
      )
    );

    // Deduplicar por conditionId
    const seen = new Set();
    return results.flat().filter(m => {
      const id = m.conditionId || m.condition_id;
      if (!id || seen.has(id)) return false;
      seen.add(id); return true;
    });
  } catch {
    return [];
  }
}

/**
 * Pagina la Gamma API en paralelo por dos criterios:
 *  - endDate ascendente: captura partidos que resuelven pronto
 *  - volume descendente: captura mercados populares (NBA/MLB/NHL) aunque tengan
 *    fecha lejana o estÃ©n enterrados en las pÃ¡ginas tardÃ­as del orden por fecha
 */
async function fetchAllMarkets() {
  const byDatePages   = Array.from({ length: PAGES_BY_DATE },   (_, i) => i);
  const byVolumePages = Array.from({ length: PAGES_BY_VOLUME }, (_, i) => i);

  const [byDate, byVolume] = await Promise.all([
    Promise.all(byDatePages.map(i =>
      fetch(`${GAMMA_BASE}/markets?active=true&closed=false&archived=false&limit=100&offset=${i * 100}&order=endDate&ascending=true`)
        .then(r => r.ok ? r.json() : []).catch(() => [])
    )).then(b => b.flat()),

    Promise.all(byVolumePages.map(i =>
      fetch(`${GAMMA_BASE}/markets?active=true&closed=false&archived=false&limit=100&offset=${i * 100}&order=volume&ascending=false`)
        .then(r => r.ok ? r.json() : []).catch(() => [])
    )).then(b => b.flat()),
  ]);

  // Combinar y deduplicar: por-fecha primero (prioridad cronolÃ³gica)
  const raw = [...byDate, ...byVolume];
  const seen = new Set();
  return raw.filter(m => {
    const id = m.conditionId || m.condition_id;
    if (!id || seen.has(id)) return false;
    seen.add(id); return true;
  });
}

function applyFilters(markets, withDateFilter) {
  const filtered = markets
    .filter(isRealSportsMatch)
    .map(toMarket)
    .filter(m =>
      m.volume   > MIN_VOLUME   &&
      m.yesProb >= MIN_YES_PROB &&
      m.yesProb <= MAX_YES_PROB &&
      (!withDateFilter || resolvesWithinDays(m.endDate))
    )
    .sort((a, b) => new Date(a.endDate) - new Date(b.endDate));

  return interleaveByType(oneTotalPerMatch(filtered));
}

export async function getSportsMarkets() {
  // Fuente 1: Gamma Events por tag_slug (NBA, NHL, MLB, etc. â€” mercados del dÃ­a)
  // Fuente 2: Gamma Markets paginado por fecha+volumen (cobertura amplia)
  // Ambas corren en paralelo para minimizar latencia
  const [tagMarkets, paginatedMarkets] = await Promise.all([
    fetchEventsByTags(),
    fetchAllMarkets(),
  ]);

  // Combinar y deduplicar â€” tag markets tienen prioridad (mÃ¡s relevantes)
  const seen = new Set();
  const combined = [...tagMarkets, ...paginatedMarkets].filter(m => {
    const id = m.conditionId || m.condition_id;
    if (!id || seen.has(id)) return false;
    seen.add(id); return true;
  });

  const filtered = applyFilters(combined, true);

  // Si no hay nada con filtro de fecha, relajar el filtro como Ãºltimo recurso
  if (!filtered.length) return applyFilters(combined, false);
  return filtered;
}

/**
 * VersiÃ³n sin filtro de fecha â€” usada por debug-markets.
 */
export async function getSportsMarketsFromMarkets() {
  const [tagMarkets, paginatedMarkets] = await Promise.all([
    fetchEventsByTags(),
    fetchAllMarkets(),
  ]);
  const seen = new Set();
  const combined = [...tagMarkets, ...paginatedMarkets].filter(m => {
    const id = m.conditionId || m.condition_id;
    if (!id || seen.has(id)) return false;
    seen.add(id); return true;
  });
  return applyFilters(combined, false);
}

/**
 * Estado de un mercado por condition_id (para resolve-positions).
 */
export async function getMarketById(conditionId) {
  const res = await fetch(`${CLOB_BASE}/markets/${conditionId}`);
  if (!res.ok) throw new Error(`CLOB error ${conditionId}: ${res.status}`);
  const m = await res.json();

  // Token YES; en mercados Over/Under o de avance es el primero (Over / primer equipo)
  const tokens = Array.isArray(m.tokens) ? m.tokens : [];
  const yesToken = tokens.find(t => t.outcome?.toLowerCase() === 'yes') || tokens[0];
  const yesPrice = yesToken?.price != null ? parseFloat(yesToken.price) : null;
  const officialWinner = Boolean(m.closed) && tokens.some(t => t.winner);

  return {
    marketId:  m.condition_id,
    question:  m.question,
    resolved:  officialWinner,
    outcome:   officialWinner ? (yesToken.winner ? 'YES' : 'NO') : null,
    yesPrice,                          // null si no disponible
  };
}


