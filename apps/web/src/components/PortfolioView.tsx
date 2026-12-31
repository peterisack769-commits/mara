import React, { useState } from 'react';
import {
  exportAccountJson,
  exportTradesToCsv,
  parseAccountJson,
  type AccountSummary,
  type MaraAccountState
} from '@mara/core';

interface PortfolioViewProps {
  account: MaraAccountState;
  summary: AccountSummary;
  onReset: (balance: number) => void;
  onRestore: (next: MaraAccountState) => void;
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  account,
  summary,
  onReset,
  onRestore
}) => {
  const [resetAmount, setResetAmount] = useState('100000');

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseAccountJson(String(reader.result || ''));
      if (parsed) onRestore(parsed);
    };
    reader.readAsText(file);
  };

  const allocations = [
    { label: 'Available Cash', value: summary.cashBalance },
    { label: 'Crypto Spot', value: summary.spotValue },
    { label: 'Forex & Metals', value: summary.forexValue },
    { label: 'Equities', value: summary.stockValue },
    { label: 'Perps Margin + PnL', value: Math.max(0, summary.perpMarginLocked + summary.perpUnrealizedPnl) },
    { label: 'Prediction Shares', value: summary.predictionValue }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total Equity</span>
          <span className="kpi-val mono">
            ${summary.totalEquity.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Return</span>
          <span className={`kpi-val mono ${summary.totalPnl >= 0 ? 'text-up' : 'text-down'}`}>
            {summary.totalPnl >= 0 ? '+' : ''}${summary.totalPnl.toFixed(2)} (
            {summary.totalPnlPct >= 0 ? '+' : ''}
            {summary.totalPnlPct.toFixed(2)}%)
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Realized / Unrealized</span>
          <span className="kpi-val mono" style={{ fontSize: 16 }}>
            <span className={summary.realizedPnl >= 0 ? 'text-up' : 'text-down'}>
              ${summary.realizedPnl.toFixed(0)}
            </span>{' '}
            /{' '}
            <span className={summary.unrealizedPnl >= 0 ? 'text-up' : 'text-down'}>
              ${summary.unrealizedPnl.toFixed(0)}
            </span>
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Win Rate ({summary.totalTrades} trades)</span>
          <span className="kpi-val mono">{summary.winRate.toFixed(1)}%</span>
        </div>
      </div>

      {/* Allocation + Controls */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Cross-Market Allocation</h2>
          </div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {allocations.map((item) => {
              const pct =
                summary.totalEquity > 0 ? Math.min(100, (item.value / summary.totalEquity) * 100) : 0;
              return (
                <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                    <span>{item.label}</span>
                    <span className="mono">
                      ${item.value.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div style={{ height: 6, borderRadius: 99, background: 'var(--bg-canvas)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent)' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Account Management & Export</h2>
          </div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <div className="field-label">
                <span>Reset Virtual Paper Balance (USD)</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  className="select mono"
                  value={resetAmount}
                  onChange={(e) => setResetAmount(e.target.value)}
                >
                  <option value="10000">$10,000</option>
                  <option value="50000">$50,000</option>
                  <option value="100000">$100,000</option>
                  <option value="500000">$500,000</option>
                  <option value="1000000">$1,000,000</option>
                </select>
                <button
                  type="button"
                  className="btn btn-accent"
                  onClick={() => onReset(Number(resetAmount))}
                >
                  Reset
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  downloadFile('mara-trades.csv', exportTradesToCsv(account.trades), 'text/csv')
                }
              >
                Export Trades CSV
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  downloadFile(
                    'mara-backup.json',
                    exportAccountJson(account),
                    'application/json'
                  )
                }
              >
                Backup JSON
              </button>
              <label className="btn" style={{ cursor: 'pointer' }}>
                Import Backup
                <input type="file" accept=".json" hidden onChange={handleImport} />
              </label>
            </div>
          </div>
        </section>
      </div>

      {/* Trade Ledger */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Trade Ledger ({account.trades.length})</h2>
        </div>
        <div className="table-wrap">
          <table className="mara-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Desk</th>
                <th>Symbol</th>
                <th>Action</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Notional</th>
                <th>Fee</th>
                <th>Realized PnL</th>
              </tr>
            </thead>
            <tbody>
              {account.trades.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-muted" style={{ textAlign: 'center', padding: 18 }}>
                    No trades recorded yet.
                  </td>
                </tr>
              ) : (
                account.trades.map((t) => (
                  <tr key={t.id}>
                    <td className="mono text-muted">
                      {new Date(t.timestamp).toLocaleTimeString()}
                    </td>
                    <td>
                      <span className="pill pill-neutral">{t.module.toUpperCase()}</span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{t.symbol}</td>
                    <td className="mono">{t.action}</td>
                    <td className="mono">{t.quantity.toFixed(4)}</td>
                    <td className="mono">${t.price.toFixed(4)}</td>
                    <td className="mono">${t.notional.toFixed(2)}</td>
                    <td className="mono text-muted">${t.fee.toFixed(2)}</td>
                    <td
                      className={`mono ${
                        t.realizedPnl === undefined
                          ? 'text-muted'
                          : t.realizedPnl >= 0
                          ? 'text-up'
                          : 'text-down'
                      }`}
                    >
                      {t.realizedPnl === undefined
                        ? '—'
                        : `${t.realizedPnl >= 0 ? '+' : ''}$${t.realizedPnl.toFixed(2)}`}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
