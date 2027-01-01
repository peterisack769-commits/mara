import React, { useMemo, useState } from 'react';
import {
  calculateLiquidationPrice,
  calculatePerpUnrealizedPnl,
  type Candle,
  type MarketAsset,
  type PerpPosition,
  type PositionSide
} from '@mara/core';
import { CandlestickChart, formatPrice } from './CandlestickChart';
import { PriceSource } from './PriceSource';

interface PerpsTerminalProps {
  cryptoLive: boolean;
  assets: MarketAsset[];
  candlesBySymbol: Record<string, Candle[]>;
  positions: PerpPosition[];
  cashBalance: number;
  onOpenPerp: (
    symbol: string,
    side: PositionSide,
    margin: number,
    leverage: number,
    takeProfit?: number,
    stopLoss?: number
  ) => void;
  onClosePerp: (positionId: string) => void;
}

export const PerpsTerminal: React.FC<PerpsTerminalProps> = ({
  cryptoLive,
  assets,
  candlesBySymbol,
  positions,
  cashBalance,
  onOpenPerp,
  onClosePerp
}) => {
  const perpAssets = useMemo(
    () => assets.filter((a) => a.assetClass === 'crypto' || a.assetClass === 'forex'),
    [assets]
  );

  const [selectedSymbol, setSelectedSymbol] = useState(perpAssets[0]?.symbol || 'BTC');
  const [side, setSide] = useState<PositionSide>('long');
  const [marginInput, setMarginInput] = useState('1000');
  const [leverage, setLeverage] = useState(10);
  const [tpInput, setTpInput] = useState('');
  const [slInput, setSlInput] = useState('');

  const activeAsset = perpAssets.find((a) => a.symbol === selectedSymbol) || perpAssets[0];
  if (!activeAsset) return null;

  const margin = parseFloat(marginInput) || 0;
  const notional = margin * leverage;
  const estFee = notional * 0.0005;
  const estLiq = calculateLiquidationPrice(activeAsset.price, leverage, side);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tp = tpInput.trim() ? parseFloat(tpInput) : undefined;
    const sl = slInput.trim() ? parseFloat(slInput) : undefined;
    onOpenPerp(activeAsset.symbol, side, margin, leverage, tp, sl);
    setTpInput('');
    setSlInput('');
  };

  return (
    <div className="terminal-grid">
      {/* Perp Markets */}
      <section className="panel market-sidebar-panel">
        <div className="panel-header">
          <h2 className="panel-title">Perpetuals (Up to 100x)</h2>
          <span className="pill pill-neutral">{perpAssets.length}</span>
        </div>
        <div className="market-list">
          {perpAssets.map((asset) => {
            const up = asset.change24hPct >= 0;
            return (
              <button
                key={asset.symbol}
                type="button"
                className={`market-row ${asset.symbol === activeAsset.symbol ? 'active' : ''}`}
                onClick={() => setSelectedSymbol(asset.symbol)}
              >
                <div>
                  <div className="market-sym">{asset.symbol}-PERP</div>
                  <div className="market-name">{asset.assetClass.toUpperCase()}</div>
                </div>
                <div className="market-price-col mono">
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{formatPrice(asset.price)}</div>
                  <div className={up ? 'text-up' : 'text-down'} style={{ fontSize: 11 }}>
                    {up ? '+' : ''}
                    {asset.change24hPct.toFixed(2)}%
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Chart + Open Positions */}
      <div className="terminal-center">
        <section className="panel">
          <div className="chart-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                  {activeAsset.symbol}-PERP
                </h1>
                <span className="pill pill-neutral">Isolated Margin</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 4 }}>
                <span className="chart-price-main mono">${formatPrice(activeAsset.price)}</span>
                <span
                  className={`pill mono ${activeAsset.change24hPct >= 0 ? 'pill-up' : 'pill-down'}`}
                >
                  {activeAsset.change24hPct >= 0 ? '+' : ''}
                  {activeAsset.change24hPct.toFixed(2)}%
                </span>
                <PriceSource live={cryptoLive && activeAsset.assetClass === 'crypto'} />
              </div>
            </div>
            <div style={{ fontSize: 12, textAlign: 'right' }}>
              <div className="text-muted">Est. Liquidation ({leverage}x {side.toUpperCase()})</div>
              <div className="mono text-down" style={{ fontWeight: 600 }}>
                ${formatPrice(estLiq)}
              </div>
            </div>
          </div>
          <CandlestickChart
            candles={candlesBySymbol[activeAsset.symbol] || []}
            symbol={activeAsset.symbol}
            activePositions={positions}
          />
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Active Leveraged Positions ({positions.length})</h2>
          </div>
          <div className="table-wrap">
            <table className="mara-table">
              <thead>
                <tr>
                  <th>Contract</th>
                  <th>Side</th>
                  <th>Margin</th>
                  <th>Size</th>
                  <th>Entry</th>
                  <th>Mark</th>
                  <th>Liq. Price</th>
                  <th>TP / SL</th>
                  <th>Unrealized PnL</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {positions.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-muted" style={{ textAlign: 'center', padding: 18 }}>
                      No active leveraged positions. Auto-liquidation & TP/SL triggers run on every tick.
                    </td>
                  </tr>
                ) : (
                  positions.map((pos) => {
                    const mark = assets.find((a) => a.symbol === pos.symbol)?.price ?? pos.entryPrice;
                    const pnl = calculatePerpUnrealizedPnl(pos, mark);
                    const roi = (pnl / pos.margin) * 100;
                    return (
                      <tr key={pos.id}>
                        <td style={{ fontWeight: 600 }}>{pos.symbol}-PERP</td>
                        <td>
                          <span className={`pill ${pos.side === 'long' ? 'pill-up' : 'pill-down'}`}>
                            {pos.side.toUpperCase()} {pos.leverage}x
                          </span>
                        </td>
                        <td className="mono">${pos.margin.toFixed(2)}</td>
                        <td className="mono">${pos.notional.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                        <td className="mono">${formatPrice(pos.entryPrice)}</td>
                        <td className="mono">${formatPrice(mark)}</td>
                        <td className="mono text-down">${formatPrice(pos.liquidationPrice)}</td>
                        <td className="mono text-muted">
                          {pos.takeProfit ? formatPrice(pos.takeProfit) : '—'} /{' '}
                          {pos.stopLoss ? formatPrice(pos.stopLoss) : '—'}
                        </td>
                        <td className={`mono ${pnl >= 0 ? 'text-up' : 'text-down'}`}>
                          {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} ({roi >= 0 ? '+' : ''}
                          {roi.toFixed(1)}%)
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => onClosePerp(pos.id)}
                          >
                            Close
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Leverage Order Ticket */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Open Position</h2>
          <span className="pill pill-neutral mono">{leverage}x</span>
        </div>
        <form
          className="panel-body"
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: 13 }}
        >
          <div className="segmented">
            <button
              type="button"
              className={side === 'long' ? 'active-up' : ''}
              onClick={() => setSide('long')}
            >
              Long
            </button>
            <button
              type="button"
              className={side === 'short' ? 'active-down' : ''}
              onClick={() => setSide('short')}
            >
              Short
            </button>
          </div>

          <div className="field">
            <div className="field-label">
              <span>Leverage</span>
              <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                {leverage}x
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={100}
              value={leverage}
              onChange={(e) => setLeverage(Number(e.target.value))}
            />
            <div className="quick-pcts">
              {[2, 5, 20, 50].map((lv) => (
                <button key={lv} type="button" onClick={() => setLeverage(lv)}>
                  {lv}x
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <div className="field-label">
              <span>Collateral Margin (USD)</span>
              <span className="mono text-muted">
                Avail: ${cashBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
            </div>
            <input
              className="input mono"
              type="number"
              step="any"
              min="10"
              value={marginInput}
              onChange={(e) => setMarginInput(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div className="field">
              <div className="field-label">
                <span>Take Profit</span>
              </div>
              <input
                className="input mono"
                type="number"
                step="any"
                placeholder="Optional"
                value={tpInput}
                onChange={(e) => setTpInput(e.target.value)}
              />
            </div>
            <div className="field">
              <div className="field-label">
                <span>Stop Loss</span>
              </div>
              <input
                className="input mono"
                type="number"
                step="any"
                placeholder="Optional"
                value={slInput}
                onChange={(e) => setSlInput(e.target.value)}
              />
            </div>
          </div>

          <div className="summary-rows mono">
            <div className="summary-row">
              <span>Position Notional</span>
              <span>${notional.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>
            <div className="summary-row">
              <span>Est. Liquidation</span>
              <span className="text-down">${formatPrice(estLiq)}</span>
            </div>
            <div className="summary-row">
              <span>Opening Fee (0.05%)</span>
              <span>${estFee.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            className={`btn btn-block ${side === 'long' ? 'btn-up' : 'btn-down'}`}
          >
            Open {side === 'long' ? 'Long' : 'Short'} {leverage}x
          </button>
        </form>
      </section>
    </div>
  );
};
