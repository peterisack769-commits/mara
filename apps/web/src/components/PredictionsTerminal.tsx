import React, { useMemo, useState } from 'react';
import type { PredictionMarket, PredictionOutcome, PredictionPosition } from '@mara/core';
import { PriceSource } from './PriceSource';

interface PredictionsTerminalProps {
  live: boolean;
  markets: PredictionMarket[];
  positions: PredictionPosition[];
  cashBalance: number;
  onBuyShares: (marketId: string, outcome: PredictionOutcome, usdAmount: number) => void;
  onSellPosition: (positionId: string) => void;
  onSimulateResolve: (marketId: string, outcome: PredictionOutcome) => void;
}

export const PredictionsTerminal: React.FC<PredictionsTerminalProps> = ({
  live,
  markets,
  positions,
  cashBalance,
  onBuyShares,
  onSellPosition,
  onSimulateResolve
}) => {
  const [category, setCategory] = useState('All');
  const [stake, setStake] = useState('250');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(markets.map((m) => m.category)))],
    [markets]
  );

  const visible = useMemo(
    () => (category === 'All' ? markets : markets.filter((m) => m.category === category)),
    [markets, category]
  );

  const stakeNum = parseFloat(stake) || 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="panel">
        <div className="panel-header" style={{ flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Mara Prediction Markets</h1>
            <PriceSource live={live} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`btn btn-sm ${category === cat ? 'btn-accent' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="text-muted" style={{ fontSize: 12 }}>
              Quick Stake (USD):
            </span>
            <input
              className="input mono"
              style={{ width: 110, padding: '6px 9px' }}
              type="number"
              min="10"
              value={stake}
              onChange={(e) => setStake(e.target.value)}
            />
            <span className="mono text-muted" style={{ fontSize: 12 }}>
              Cash: ${cashBalance.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </div>
        </div>
      </div>

      {/* Active Prediction Positions */}
      {positions.length > 0 && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Your Active Outcome Shares ({positions.length})</h2>
          </div>
          <div className="table-wrap">
            <table className="mara-table">
              <thead>
                <tr>
                  <th>Market</th>
                  <th>Outcome</th>
                  <th>Shares</th>
                  <th>Avg Price</th>
                  <th>Current</th>
                  <th>Value</th>
                  <th>Unrealized PnL</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((pos) => {
                  const m = markets.find((mk) => mk.id === pos.marketId);
                  const cur = m
                    ? m.resolved
                      ? m.resolved === pos.outcome
                        ? 1
                        : 0
                      : pos.outcome === 'YES'
                      ? m.yesPrice
                      : m.noPrice
                    : pos.avgPrice;
                  const val = pos.shares * cur;
                  const pnl = val - pos.costBasis;
                  return (
                    <tr key={pos.id}>
                      <td style={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {pos.question}
                      </td>
                      <td>
                        <span className={`pill ${pos.outcome === 'YES' ? 'pill-up' : 'pill-down'}`}>
                          {pos.outcome}
                        </span>
                      </td>
                      <td className="mono">{pos.shares.toFixed(1)}</td>
                      <td className="mono">{(pos.avgPrice * 100).toFixed(1)}¢</td>
                      <td className="mono">{(cur * 100).toFixed(1)}¢</td>
                      <td className="mono">${val.toFixed(2)}</td>
                      <td className={`mono ${pnl >= 0 ? 'text-up' : 'text-down'}`}>
                        {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onSellPosition(pos.id)}
                        >
                          {m?.resolved ? 'Settle' : 'Sell'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Market Cards */}
      <div className="pred-grid">
        {visible.map((m) => {
          const yesPct = Math.round(m.yesPrice * 100);
          const noPct = 100 - yesPct;
          const yesPayout = stakeNum > 0 ? stakeNum / m.yesPrice : 0;
          const noPayout = stakeNum > 0 ? stakeNum / m.noPrice : 0;
          return (
            <article key={m.id} className="panel" style={{ justifyContent: 'space-between' }}>
              <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="pill pill-neutral">{m.category}</span>
                  <span className="mono text-muted" style={{ fontSize: 11.5 }}>
                    Vol ${(m.volume / 1_000_000).toFixed(1)}M · Ends {m.endDate}
                  </span>
                </div>

                <h3 style={{ margin: 0, fontSize: 14.5, lineHeight: 1.4 }}>{m.question}</h3>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      marginBottom: 5
                    }}
                    className="mono"
                  >
                    <span className="text-up">YES {yesPct}%</span>
                    <span className="text-down">NO {noPct}%</span>
                  </div>
                  <div className="pred-bar">
                    <div className="pred-bar-yes" style={{ width: `${yesPct}%` }} />
                  </div>
                </div>

                {m.resolved ? (
                  <div className="pill pill-neutral" style={{ justifyContent: 'center', padding: 8 }}>
                    Resolved: {m.resolved}
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-up"
                        onClick={() => onBuyShares(m.id, 'YES', stakeNum)}
                      >
                        Buy YES {yesPct}¢
                      </button>
                      <button
                        type="button"
                        className="btn btn-down"
                        onClick={() => onBuyShares(m.id, 'NO', stakeNum)}
                      >
                        Buy NO {noPct}¢
                      </button>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11,
                        color: 'var(--text-muted)'
                      }}
                      className="mono"
                    >
                      <span>Win payout: ${yesPayout.toFixed(0)}</span>
                      <span>Win payout: ${noPayout.toFixed(0)}</span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderTop: '1px solid var(--border-subtle)',
                        paddingTop: 8,
                        fontSize: 11
                      }}
                    >
                      <span className="text-muted">Test resolution:</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onSimulateResolve(m.id, 'YES')}
                        >
                          Resolve YES
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onSimulateResolve(m.id, 'NO')}
                        >
                          Resolve NO
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
