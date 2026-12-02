import { useState, useEffect, useCallback } from 'react';
import { isValidSession } from './api/auth';

export async function getServerSideProps({ req }) {
  if (!isValidSession(req)) {
    return { redirect: { destination: '/login', permanent: false } };
  }
  return { props: {} };
}

const fmt = (n) =>
  n == null ? '—' : `$${parseFloat(n).toFixed(2)}`;

const pct = (n) =>
  n == null ? '—' : `${parseFloat(n).toFixed(1)}%`;

function SideBadge({ side, team, question }) {
  if (/: (O\/U [\d.]+|Team to Advance)$/.test(question || ''))
    return (
      <span title={team} style={{display:'inline-block',fontSize:11,fontWeight:600,padding:'3px 10px',borderRadius:12,background:'#DBEAFE',color:'#1E40AF'}}>
        {team}
      </span>
    );
  if (side === 'YES')
    return (
      <span style={{display:'inline-flex',alignItems:'center',gap:3,fontSize:11,fontWeight:600,padding:'3px 10px',borderRadius:20,background:'#D1FAE5',color:'#065F46'}}>
        ↑ Sí gana
      </span>
    );
  return (
    <span style={{display:'inline-flex',alignItems:'center',gap:3,fontSize:11,fontWeight:600,padding:'3px 10px',borderRadius:20,background:'#FEE2E2',color:'#991B1B'}}>
      ↓ No gana
    </span>
  );
}

function StatusBadge({ value }) {
  if (value === 'open')
    return <span style={{fontSize:10,fontWeight:600,padding:'3px 9px',borderRadius:20,background:'#FEF3C7',color:'#92400E'}}>Activa</span>;
  if (value === 'win')
    return <span style={{fontSize:10,fontWeight:600,padding:'3px 9px',borderRadius:20,background:'#D1FAE5',color:'#065F46'}}>Ganó</span>;
  if (value === 'loss')
    return <span style={{fontSize:10,fontWeight:600,padding:'3px 9px',borderRadius:20,background:'#FEE2E2',color:'#991B1B'}}>Perdió</span>;
  return <span style={{fontSize:10,color:'#64748B'}}>{value}</span>;
}

function EdgeBadge({ market, bot }) {
  const diff = parseFloat(bot) - parseFloat(market);
  if (isNaN(diff)) return null;
  const abs = Math.abs(diff).toFixed(1);
  if (Math.abs(diff) >= 10)
    return <span style={{fontSize:10,fontWeight:600,padding:'2px 8px',borderRadius:20,background:'#D1FAE5',color:'#065F46',whiteSpace:'nowrap'}}>+{abs} pts</span>;
  if (Math.abs(diff) >= 8)
    return <span style={{fontSize:10,fontWeight:600,padding:'2px 8px',borderRadius:20,background:'#DBEAFE',color:'#1E40AF',whiteSpace:'nowrap'}}>+{abs} pts</span>;
  return <span style={{fontSize:10,fontWeight:600,padding:'2px 8px',borderRadius:20,background:'#F1F5F9',color:'#64748B',whiteSpace:'nowrap'}}>{diff > 0 ? '+' : ''}{abs} pts</span>;
}

function ProbCompare({ market, bot }) {
  const m = parseFloat(market) || 0;
  const b = parseFloat(bot) || 0;
  return (
    <div style={{display:'flex',flexDirection:'column',gap:4}}>
      <div style={{display:'flex',alignItems:'center',gap:6}}>
        <span style={{fontSize:10,color:'#94A3B8',minWidth:42}}>Mercado</span>
        <div style={{flex:1,height:4,background:'#E2E8F0',borderRadius:2,overflow:'hidden'}}>
          <div style={{width:`${m}%`,height:'100%',background:'#94A3B8',borderRadius:2}} />
        </div>
        <span style={{fontSize:11,fontWeight:500,color:'#64748B',minWidth:34,textAlign:'right'}}>{m.toFixed(0)}%</span>
      </div>
      <div style={{display:'flex',alignItems:'center',gap:6}}>
        <span style={{fontSize:10,color:'#3B82F6',minWidth:42}}>Bot</span>
        <div style={{flex:1,height:4,background:'#E2E8F0',borderRadius:2,overflow:'hidden'}}>
          <div style={{width:`${b}%`,height:'100%',background:'#3B82F6',borderRadius:2}} />
        </div>
        <span style={{fontSize:11,fontWeight:500,color:'#3B82F6',minWidth:34,textAlign:'right'}}>{b.toFixed(0)}%</span>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, color }) {
  return (
    <div style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,padding:'16px 20px',display:'flex',flexDirection:'column',gap:4}}>
      <span style={{fontSize:11,textTransform:'uppercase',letterSpacing:'0.06em',color:'#94A3B8',fontWeight:500}}>{label}</span>
      <span style={{fontSize:24,fontWeight:600,color: color || '#0F172A',lineHeight:1}}>{value}</span>
      {sub && <span style={{fontSize:11,color:'#94A3B8',marginTop:2}}>{sub}</span>}
    </div>
  );
}

const COL_OPEN = '2fr 0.7fr 0.55fr 1.7fr 0.75fr 0.65fr';
const COL_CLOSED = '2fr 0.7fr 0.55fr 1.7fr 0.6fr 0.65fr';

function TableHead({ cols, children }) {
  return (
    <div style={{display:'grid',gridTemplateColumns:cols,padding:'10px 16px',borderBottom:'1px solid #F1F5F9',gap:8,background:'#F8FAFC'}}>
      {children}
    </div>
  );
}

function TH({ right, children }) {
  return (
    <div style={{fontSize:10,textTransform:'uppercase',letterSpacing:'0.06em',color:'#94A3B8',fontWeight:600,textAlign: right ? 'right' : 'left'}}>
      {children}
    </div>
  );
}

function OpenRow({ p }) {
  return (
    <div style={{display:'grid',gridTemplateColumns:COL_OPEN,padding:'13px 16px',borderBottom:'1px solid #F1F5F9',gap:8,alignItems:'center',transition:'background .15s'}}
      onMouseEnter={e => e.currentTarget.style.background='#F8FAFC'}
      onMouseLeave={e => e.currentTarget.style.background='transparent'}>
      <div style={{minWidth:0}}>
        <div style={{fontSize:13,fontWeight:500,color:'#0F172A',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}} title={p.question}>
          {p.question}
        </div>
        <div style={{fontSize:11,color:'#94A3B8',marginTop:2}}>
          {p.end_date ? new Date(p.end_date).toLocaleDateString('es-ES',{day:'2-digit',month:'short'}) : '—'}
        </div>
      </div>
      <div><SideBadge side={p.rec_side} team={p.rec_team} question={p.question} /></div>
      <div style={{textAlign:'right',fontSize:13,fontWeight:600,color:'#0F172A'}}>{fmt(p.stake_usd)}</div>
      <div><ProbCompare market={p.market_prob} bot={p.rec_prob} /></div>
      <div style={{textAlign:'right'}}><EdgeBadge market={p.market_prob} bot={p.rec_prob} /></div>
      <div style={{textAlign:'right'}}><StatusBadge value={p.status} /></div>
    </div>
  );
}

function ClosedRow({ p }) {
  const pnl = parseFloat(p.pnl) || 0;
  return (
    <div style={{display:'grid',gridTemplateColumns:COL_CLOSED,padding:'11px 16px',borderBottom:'1px solid #F1F5F9',gap:8,alignItems:'center',transition:'background .15s'}}
      onMouseEnter={e => e.currentTarget.style.background='#F8FAFC'}
      onMouseLeave={e => e.currentTarget.style.background='transparent'}>
      <div style={{minWidth:0}}>
        <div style={{fontSize:12,fontWeight:500,color:'#334155',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}} title={p.question}>
          {p.question}
        </div>
        <div style={{fontSize:10,color:'#94A3B8',marginTop:1}}>
          {p.closed_at ? new Date(p.closed_at).toLocaleDateString('es-ES',{day:'2-digit',month:'short',year:'2-digit'}) : '—'}
        </div>
      </div>
      <div><SideBadge side={p.rec_side} team={p.rec_team} question={p.question} /></div>
      <div style={{textAlign:'right',fontSize:12,fontWeight:500,color:'#64748B'}}>{fmt(p.stake_usd)}</div>
      <div><ProbCompare market={p.market_prob} bot={p.rec_prob} /></div>
      <div style={{textAlign:'right',fontSize:12,fontWeight:600,color: pnl >= 0 ? '#059669' : '#DC2626'}}>
        {pnl >= 0 ? '+' : ''}{fmt(pnl)}
      </div>
      <div style={{textAlign:'right'}}><StatusBadge value={p.outcome} /></div>
    </div>
  );
}

function Section({ title, count, children, empty }) {
  return (
    <div style={{marginBottom:24}}>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
        <span style={{fontSize:13,fontWeight:500,color:'#334155'}}>{title}</span>
        <span style={{fontSize:11,color:'#94A3B8',background:'#F1F5F9',padding:'1px 8px',borderRadius:20}}>{count}</span>
      </div>
      <div style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,overflow:'hidden'}}>
        {children || (
          <div style={{padding:'32px 16px',textAlign:'center',color:'#94A3B8',fontSize:13}}>{empty}</div>
        )}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLog, setActionLog] = useState(null);
  const [running, setRunning] = useState(null);
  const [showArchived, setShowArchived] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/status');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const id = setInterval(fetchStatus, 30000);
    return () => clearInterval(id);
  }, [fetchStatus]);

  async function runAction(action, label) {
    setRunning(label);
    setActionLog(null);
    try {
      const res = await fetch(`/api/trigger?action=${action}`, { method: 'POST' });
      const json = await res.json();
      setActionLog({ label, ok: res.ok, data: json });
      await fetchStatus();
    } catch (err) {
      setActionLog({ label, ok: false, data: { error: err.message } });
    } finally {
      setRunning(null);
    }
  }

  const bankroll = data?.bankroll;
  const open = data?.openPositions || [];
  const closed = data?.closedPositions || [];

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const closedThisMonth = closed.filter(p => p.closed_at && new Date(p.closed_at) >= startOfMonth);
  const closedArchived = closed.filter(p => !p.closed_at || new Date(p.closed_at) < startOfMonth);

  const openExposure = open.reduce((s, p) => s + parseFloat(p.stake_usd || 0), 0);
  const stats = data?.stats;
  const totalPnl = stats?.totalPnl ?? 0;
  const wins = stats?.totalWins ?? 0;
  const losses = stats?.totalLosses ?? 0;
  const winRate = wins + losses > 0 ? ((wins / (wins + losses)) * 100).toFixed(0) : null;

  const btnBase = {
    fontSize:12, fontWeight:500, padding:'7px 14px', borderRadius:8,
    border:'1px solid #E2E8F0', background:'#fff', color:'#334155',
    cursor:'pointer', display:'flex', alignItems:'center', gap:5,
    transition:'background .15s',
  };

  return (
    <div style={{minHeight:'100vh',background:'#F8FAFC',fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',color:'#0F172A'}}>

      {/* Header */}
      <header style={{background:'#fff',borderBottom:'1px solid #E2E8F0',padding:'0 24px',height:56,display:'flex',alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,zIndex:10}}>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <div style={{width:8,height:8,borderRadius:'50%',background:'#10B981',animation:'pulse 2s infinite'}} />
          <span style={{fontSize:15,fontWeight:600,color:'#0F172A'}}>PolyBot</span>
          <span style={{fontSize:12,color:'#94A3B8',marginLeft:2}}>paper trading</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <button onClick={fetchStatus} style={btnBase} disabled={!!running}>
            ↻ Actualizar
          </button>
          <button
            onClick={() => runAction('run-bot', 'run-bot')}
            disabled={!!running}
            style={{...btnBase, background: running ? '#E2E8F0' : '#0F172A', color:'#fff', border:'none', opacity: running ? 0.6 : 1}}>
            {running === 'run-bot' ? '⏳ Corriendo…' : '▶ Correr bot'}
          </button>
          <button onClick={() => runAction('resolve', 'resolve')} disabled={!!running} style={btnBase}>
            {running === 'resolve' ? '⏳…' : '✓ Resolver'}
          </button>
          <button onClick={() => runAction('close-futures', 'close-futures')} disabled={!!running}
            style={{...btnBase, color:'#92400E', borderColor:'#FCD34D'}}>
            {running === 'close-futures' ? '⏳…' : '✕ Futuros'}
          </button>
          <button
            onClick={async () => {
              if (!confirm('¿Resetear bankroll a $100 y borrar todas las posiciones?')) return;
              setRunning('reset');
              try {
                const r = await fetch('/api/reset', { method: 'POST' });
                const j = await r.json();
                setActionLog({ label: 'reset', ok: r.ok, data: j });
                await fetchStatus();
              } finally { setRunning(null); }
            }}
            disabled={!!running}
            style={{...btnBase, color:'#991B1B', borderColor:'#FECACA'}}>
            {running === 'reset' ? '⏳…' : '⚠ Reset'}
          </button>
          <button
            onClick={async () => { await fetch('/api/auth', { method: 'DELETE' }); window.location.href = '/login'; }}
            style={{...btnBase, color:'#94A3B8'}}>
            Salir
          </button>
        </div>
      </header>

      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}`}</style>

      <main style={{maxWidth:1000,margin:'0 auto',padding:'28px 20px',display:'flex',flexDirection:'column',gap:0}}>

        {/* Error */}
        {error && (
          <div style={{background:'#FEF2F2',border:'1px solid #FECACA',borderRadius:10,padding:'12px 16px',fontSize:13,color:'#991B1B',marginBottom:20}}>
            Error cargando datos: {error}
          </div>
        )}

        {/* Action log */}
        {actionLog && (
          <div style={{
            background: actionLog.ok ? '#F0FDF4' : '#FEF2F2',
            border: `1px solid ${actionLog.ok ? '#BBF7D0' : '#FECACA'}`,
            borderRadius:10, padding:'12px 16px', marginBottom:20,
            color: actionLog.ok ? '#14532D' : '#991B1B',
          }}>
            <div style={{fontSize:12,fontWeight:600,textTransform:'uppercase',marginBottom:4}}>{actionLog.label}</div>
            <pre style={{fontSize:11,color:'#64748B',whiteSpace:'pre-wrap',fontFamily:'monospace'}}>
              {JSON.stringify(actionLog.data, null, 2)}
            </pre>
          </div>
        )}

        {/* Stats */}
        {loading ? (
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:28}}>
            {[...Array(4)].map((_,i) => (
              <div key={i} style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,height:84,animation:'pulse 1.5s infinite'}} />
            ))}
          </div>
        ) : (
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:28}}>
            <StatCard
              label="Saldo disponible"
              value={fmt(bankroll?.available_cash)}
              sub={`inicio: ${fmt(bankroll?.initial_bankroll)}`}
              color={parseFloat(bankroll?.available_cash) >= parseFloat(bankroll?.initial_bankroll) ? '#059669' : '#DC2626'}
            />
            <StatCard
              label="En juego"
              value={fmt(openExposure)}
              sub={`${open.length} apuesta${open.length !== 1 ? 's' : ''} activa${open.length !== 1 ? 's' : ''}`}
              color="#D97706"
            />
            <StatCard
              label="Ganancia total"
              value={(totalPnl >= 0 ? '+' : '') + fmt(totalPnl)}
              sub={`${wins} ganadas / ${losses} perdidas`}
              color={totalPnl >= 0 ? '#059669' : '#DC2626'}
            />
            <StatCard
              label="Precisión"
              value={winRate != null ? `${winRate}%` : '—'}
              sub={`${wins + losses} cerradas`}
              color="#2563EB"
            />
          </div>
        )}

        {/* Open positions */}
        <Section title="Apuestas activas" count={open.length} empty="Sin apuestas activas">
          {open.length > 0 && (
            <>
              <TableHead cols={COL_OPEN}>
                <TH>Partido</TH>
                <TH>Lado</TH>
                <TH right>Monto</TH>
                <TH>Mercado vs Bot</TH>
                <TH right>Ventaja</TH>
                <TH right>Estado</TH>
              </TableHead>
              {open.map(p => <OpenRow key={p.id} p={p} />)}
            </>
          )}
        </Section>

        {/* Closed this month */}
        <Section title="Cerradas este mes" count={closedThisMonth.length} empty="Sin apuestas cerradas este mes">
          {closedThisMonth.length > 0 && (
            <>
              <TableHead cols={COL_CLOSED}>
                <TH>Partido</TH>
                <TH>Lado</TH>
                <TH right>Monto</TH>
                <TH>Mercado vs Bot</TH>
                <TH right>P&amp;L</TH>
                <TH right>Resultado</TH>
              </TableHead>
              {closedThisMonth.map(p => <ClosedRow key={p.id} p={p} />)}
            </>
          )}
        </Section>

        {/* Archived */}
        {closedArchived.length > 0 && (
          <div style={{marginBottom:24}}>
            <button
              onClick={() => setShowArchived(v => !v)}
              style={{background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:6,fontSize:12,color:'#94A3B8',padding:'4px 0',marginBottom:10}}>
              <span>{showArchived ? '▼' : '▶'}</span>
              <span>Historial anterior ({closedArchived.length} apuestas)</span>
            </button>
            {showArchived && (
              <div style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,overflow:'hidden',opacity:.75}}>
                <TableHead cols={COL_CLOSED}>
                  <TH>Partido</TH>
                  <TH>Lado</TH>
                  <TH right>Monto</TH>
                  <TH>Mercado vs Bot</TH>
                  <TH right>P&amp;L</TH>
                  <TH right>Resultado</TH>
                </TableHead>
                {closedArchived.map(p => <ClosedRow key={p.id} p={p} />)}
              </div>
            )}
          </div>
        )}

      </main>

      <footer style={{textAlign:'center',fontSize:11,color:'#CBD5E1',padding:'12px 0 20px',borderTop:'1px solid #F1F5F9',background:'#fff',marginTop:8}}>
        Paper trading · sin dinero real · actualización automática cada 30s
      </footer>
    </div>
  );
}
