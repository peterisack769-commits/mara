import React, { useMemo, useState } from 'react';
import type {
  AssetClass,
  Candle,
  LimitOrder,
  MarketAsset,
  OrderSide,
  SpotHolding
} from '@mara/core';
import { CandlestickChart, formatPrice } from './CandlestickChart';
import { PriceSource } from './PriceSource';

interface SpotMarketTerminalProps {
  live: boolean;
  title: string;
  assetClass: AssetClass;
  assets: MarketAsset[];
  candlesBySymbol: Record<string, Candle[]>;
  holdings: Record<string, SpotHolding>;
  limitOrders: LimitOrder[];
  cashBalance: number;
  onSpotOrder: (symbol: string, side: OrderSide, usdAmount: number) => void;
  onLimitOrder: (symbol: string, side: OrderSide, targetPrice: number, usdAmount: number) => void;
  onCancelLimit: (orderId: string) => void;
}

export const SpotMarketTerminal: React.FC<SpotMarketTerminalProps> = ({
  live,
  title,
  assetClass,
  assets,
  candlesBySymbol,
  holdings,
  limitOrders,
  cashBalance,
  onSpotOrder,
  onLimitOrder,
  onCancelLimit
}) => {
  const filteredAssets = useMemo(
    () => assets.filter((a) => a.assetClass === assetClass),
    [assets, assetClass]
  );

  const [selectedSymbol, setSelectedSymbol] = useState<string>(filteredAssets[0]?.symbol || '');
  const [search, setSearch] = useState('');
  const [side, setSide] = useState<OrderSide>('buy');
  const [orderType, setOrderType] = useState<'market' | 'limit'>('market');
  const [usdInput, setUsdInput] = useState('1000');
  const [limitPriceInput, setLimitPriceInput] = useState('');

  const activeAsset =
    filteredAssets.find((a) => a.symbol === selectedSymbol) || filteredAssets[0];

  const visibleList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return filteredAssets;
    return filteredAssets.filter(
      (a) => a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
    );
  }, [filteredAssets, search]);

  const activeHolding = activeAsset ? holdings[activeAsset.symbol] : undefined;
  const activeHoldingUsd =
    activeHolding && activeAsset ? activeHolding.quantity * activeAsset.price : 0;

  const classHoldings = useMemo(
    () => Object.values(holdings).filter((h) => h.assetClass === assetClass),
    [holdings, assetClass]
  );

  const classOrders = useMemo(
    () => limitOrders.filter((o) => o.assetClass === assetClass),
    [limitOrders, assetClass]
  );

  const handleQuickPct = (pct: number) => {
    const base = side === 'buy' ? cashBalance * 0.998 : activeHoldingUsd;
    setUsdInput(Math.max(0, Math.floor(base * pct)).toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAsset) return;
    const amount = parseFloat(usdInput);
    if (orderType === 'market') {
      onSpotOrder(activeAsset.symbol, side, amount);
    } else {
      const target = parseFloat(limitPriceInput || String(activeAsset.price));
      onLimitOrder(activeAsset.symbol, side, target, amount);
    }
  };

  if (!activeAsset) return null;
  const estAmount = parseFloat(usdInput) || 0;
  const estQty = estAmount / activeAsset.price;
  const estFee = estAmount * 0.001;

  return (
    <div className="terminal-grid">
      {/* Market List */}
      <section className="panel market-sidebar-panel">
        <div className="panel-header">
          <h2 className="panel-title">{title}</h2>
          <span className="pill pill-neutral">{filteredAssets.length}</span>
        </div>
        <div className="market-filter-wrap" style={{ padding: '10px 10px 6px' }}>
          <input
            className="input"
            placeholder="Filter ticker..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="market-list">
          {visibleList.map((asset) => {
            const up = asset.change24hPct >= 0;
            return (
              <button
                key={asset.symbol}
                type="button"
                className={`market-row ${asset.symbol === activeAsset.symbol ? 'active' : ''}`}
                onClick={() => {
                  setSelectedSymbol(asset.symbol);
                  setLimitPriceInput(formatPrice(asset.price).replace(/,/g, ''));
                }}
              >
                <div>
                  <div className="market-sym">{asset.symbol}</div>
                  <div className="market-name">{asset.name}</div>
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

      {/* Chart + Holdings */}
      <div className="terminal-center">
        <section className="panel">
          <div className="chart-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{activeAsset.symbol}</h1>
                <span className="text-muted" style={{ fontSize: 13 }}>
                  {activeAsset.name}
                </span>
                {activeAsset.sector && <span className="pill pill-neutral">{activeAsset.sector}</span>}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 4 }}>
                <span className="chart-price-main mono">${formatPrice(activeAsset.price)}</span>
                <span
                  className={`pill mono ${activeAsset.change24hPct >= 0 ? 'pill-up' : 'pill-down'}`}
                >
                  {activeAsset.change24hPct >= 0 ? '+' : ''}
                  {activeAsset.change24hPct.toFixed(2)}%
                </span>
                <PriceSource live={live} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 18, fontSize: 12 }}>
              <div>
                <div className="text-muted">24h High</div>
                <div className="mono">${formatPrice(activeAsset.high24h)}</div>
              </div>
              <div>
                <div className="text-muted">24h Low</div>
                <div className="mono">${formatPrice(activeAsset.low24h)}</div>
              </div>
            </div>
          </div>
          <CandlestickChart
            candles={candlesBySymbol[activeAsset.symbol] || []}
            symbol={activeAsset.symbol}
          />
        </section>

        {/* Holdings Table */}
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Open Holdings ({classHoldings.length})</h2>
            <span className="text-muted" style={{ fontSize: 12 }}>
              Open Limit Orders: {classOrders.length}
            </span>
          </div>
          <div className="table-wrap">
            <table className="mara-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Quantity</th>
                  <th>Avg Entry</th>
                  <th>Mark Price</th>
                  <th>Market Value</th>
                  <th>Unrealized PnL</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {classHoldings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-muted" style={{ textAlign: 'center', padding: 18 }}>
                      No {title.toLowerCase()} holdings yet. Place an order on the right to start.
                    </td>
                  </tr>
                ) : (
                  classHoldings.map((h) => {
                    const mark = assets.find((a) => a.symbol === h.symbol)?.price ?? h.avgEntryPrice;
                    const value = h.quantity * mark;
                    const pnl = (mark - h.avgEntryPrice) * h.quantity;
                    const pnlPct = ((mark - h.avgEntryPrice) / h.avgEntryPrice) * 100;
                    return (
                      <tr key={h.symbol}>
                        <td style={{ fontWeight: 600 }}>{h.symbol}</td>
                        <td className="mono">{h.quantity.toFixed(4)}</td>
                        <td className="mono">${formatPrice(h.avgEntryPrice)}</td>
                        <td className="mono">${formatPrice(mark)}</td>
                        <td className="mono">${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                        <td className={`mono ${pnl >= 0 ? 'text-up' : 'text-down'}`}>
                          {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} ({pnlPct >= 0 ? '+' : ''}
                          {pnlPct.toFixed(2)}%)
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => onSpotOrder(h.symbol, 'sell', value)}
                          >
                            Close 100%
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {classOrders.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border-subtle)', padding: '10px 14px' }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Pending Limit Orders</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {classOrders.map((o) => (
                  <div
                    key={o.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 12.5,
                      padding: '6px 10px',
                      borderRadius: 7,
                      background: 'var(--bg-canvas)'
                    }}
                  >
                    <span className="mono">
                      <strong className={o.side === 'buy' ? 'text-up' : 'text-down'}>
                        {o.side.toUpperCase()}
                      </strong>{' '}
                      {o.symbol} · ${o.usdAmount.toLocaleString()} @ ${formatPrice(o.targetPrice)}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onCancelLimit(o.id)}
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Order Ticket */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Order Ticket</h2>
          <span className="mono text-muted" style={{ fontSize: 11.5 }}>
            {activeAsset.symbol}
          </span>
        </div>
        <form className="panel-body" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="segmented">
            <button
              type="button"
              className={side === 'buy' ? 'active-up' : ''}
              onClick={() => setSide('buy')}
            >
              Buy
            </button>
            <button
              type="button"
              className={side === 'sell' ? 'active-down' : ''}
              onClick={() => setSide('sell')}
            >
              Sell
            </button>
          </div>

          <div className="segmented">
            <button
              type="button"
              className={orderType === 'market' ? 'active-neutral' : ''}
              onClick={() => setOrderType('market')}
            >
              Market
            </button>
            <button
              type="button"
              className={orderType === 'limit' ? 'active-neutral' : ''}
              onClick={() => {
                setOrderType('limit');
                if (!limitPriceInput) {
                  setLimitPriceInput(formatPrice(activeAsset.price).replace(/,/g, ''));
                }
              }}
            >
              Limit
            </button>
          </div>

          {orderType === 'limit' && (
            <div className="field">
              <div className="field-label">
                <span>Target Price (USD)</span>
                <span className="mono text-muted">Mark: {formatPrice(activeAsset.price)}</span>
              </div>
              <input
                className="input mono"
                type="number"
                step="any"
                value={limitPriceInput}
                onChange={(e) => setLimitPriceInput(e.target.value)}
                required
              />
            </div>
          )}

          <div className="field">
            <div className="field-label">
              <span>Amount (USD)</span>
              <span className="mono text-muted">
                {side === 'buy'
                  ? `Cash: $${cashBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                  : `Held: $${activeHoldingUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
              </span>
            </div>
            <input
              className="input mono"
              type="number"
              step="any"
              min="1"
              value={usdInput}
              onChange={(e) => setUsdInput(e.target.value)}
              required
            />
          </div>

          <div className="quick-pcts">
            {[0.1, 0.25, 0.5, 1].map((p) => (
              <button key={p} type="button" onClick={() => handleQuickPct(p)}>
                {p * 100}%
              </button>
            ))}
          </div>

          <div className="summary-rows mono">
            <div className="summary-row">
              <span>Est. Quantity</span>
              <span>
                {estQty.toFixed(5)} {activeAsset.symbol}
              </span>
            </div>
            <div className="summary-row">
              <span>Execution Price</span>
              <span>${formatPrice(activeAsset.price)}</span>
            </div>
            <div className="summary-row">
              <span>Est. Fee (0.10%)</span>
              <span>${estFee.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            className={`btn btn-block ${side === 'buy' ? 'btn-up' : 'btn-down'}`}
          >
            {orderType === 'market' ? 'Place Market' : 'Place Limit'} {side === 'buy' ? 'Buy' : 'Sell'}
          </button>
        </form>
      </section>
    </div>
  );
};
