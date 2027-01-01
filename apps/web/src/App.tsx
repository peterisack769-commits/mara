import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  Coins,
  Globe,
  Menu,
  Moon,
  Scale,
  Sun,
  Terminal,
  TrendingUp,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useMaraStore } from './hooks/useMaraStore';
import { SpotMarketTerminal } from './components/SpotMarketTerminal';
import { PerpsTerminal } from './components/PerpsTerminal';
import { PredictionsTerminal } from './components/PredictionsTerminal';
import { PortfolioView } from './components/PortfolioView';
import { CommandTerminal } from './components/CommandTerminal';
import { RiskLab } from './components/RiskLab';

type NavTab = 'spot' | 'perps' | 'forex' | 'stocks' | 'predictions' | 'portfolio' | 'cli' | 'lab';

const NAV_ITEMS: Array<{ id: NavTab; label: string; short: string; icon: React.ReactNode }> = [
  { id: 'spot', label: 'Crypto Spot', short: 'Spot', icon: <Coins size={17} /> },
  { id: 'perps', label: 'Perpetuals', short: 'Perps', icon: <TrendingUp size={17} /> },
  { id: 'forex', label: 'Forex & Metals', short: 'FX', icon: <Globe size={17} /> },
  { id: 'stocks', label: 'Equities', short: 'Stocks', icon: <BarChart3 size={17} /> },
  { id: 'predictions', label: 'Predictions', short: 'Predict', icon: <Activity size={17} /> },
  { id: 'portfolio', label: 'Portfolio', short: 'Wallet', icon: <Briefcase size={17} /> },
  { id: 'cli', label: 'Mara CLI', short: 'CLI', icon: <Terminal size={17} /> },
  { id: 'lab', label: 'Risk Lab', short: 'Lab', icon: <Scale size={17} /> }
];

const MOBILE_PRIMARY_TABS: NavTab[] = ['spot', 'perps', 'forex', 'portfolio'];
const MOBILE_MORE_TABS: NavTab[] = ['predictions', 'stocks', 'cli', 'lab'];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('spot');
  const [moreOpen, setMoreOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const store = useMaraStore();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const pnlUp = store.summary.totalPnl >= 0;
  const cryptoLive = store.feedMode === 'live' && store.liveConnected;
  const isMoreActive = MOBILE_MORE_TABS.includes(activeTab);

  return (
    <div className="mara-shell">
      {/* Desktop Sidebar */}
      <aside className="mara-sidebar">
        <div className="mara-brand">
          <div className="mara-logo-mark">M</div>
          <div className="mara-brand-text">
            <span className="mara-brand-name">MARA</span>
            <span className="mara-brand-sub">Multi-Market Terminal</span>
          </div>
        </div>

        <nav className="mara-nav" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`mara-nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="mara-sidebar-footer">
          <div>Paper Trading Mode · No Real Funds</div>
          <div className="mono">v1.0.0 · Web / Desktop / Mobile</div>
        </div>
      </aside>

      {/* Top Status Bar */}
      <header className="mara-topbar">
        <div className="mobile-brand">
          <div className="mara-logo-mark">M</div>
          <span className="mara-brand-name" style={{ fontSize: 14 }}>MARA</span>
        </div>

        <div className="topbar-metrics">
          <div className="topbar-stat">
            <span className="topbar-stat-label">Equity</span>
            <span className="topbar-stat-val mono">
              ${store.summary.totalEquity.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="topbar-stat topbar-stat-hide-mobile">
            <span className="topbar-stat-label">Available Cash</span>
            <span className="topbar-stat-val mono">
              ${store.summary.cashBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="topbar-stat">
            <span className="topbar-stat-label">Total PnL</span>
            <span className={`topbar-stat-val mono ${pnlUp ? 'text-up' : 'text-down'}`}>
              {pnlUp ? '+' : ''}${store.summary.totalPnl.toFixed(2)} ({pnlUp ? '+' : ''}
              {store.summary.totalPnlPct.toFixed(2)}%)
            </span>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-sm"
            title="Toggle Live Market Data vs Offline Simulation"
            onClick={() =>
              store.setFeedMode((m) => (m === 'live' ? 'simulated' : 'live'))
            }
          >
            {store.feedMode === 'live' && store.liveConnected ? (
              <Wifi size={14} className="text-up" />
            ) : (
              <WifiOff size={14} className="text-muted" />
            )}
            <span className="feed-label">
              {store.feedMode === 'live'
                ? store.liveConnected
                  ? 'Live Feed'
                  : 'Sim Fallback'
                : 'Sim Mode'}
            </span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            aria-label="Toggle color theme"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mara-main">
        {!store.ready ? (
          <p className="text-muted" style={{ padding: 32, textAlign: 'center' }}>Getting prices...</p>
        ) : (
          <>
        {activeTab === 'spot' && (
          <SpotMarketTerminal
            live={cryptoLive}
            title="Crypto Spot"
            assetClass="crypto"
            assets={store.assets}
            candlesBySymbol={store.candlesBySymbol}
            holdings={store.account.spotHoldings}
            limitOrders={store.account.limitOrders}
            cashBalance={store.account.cashBalance}
            onSpotOrder={store.submitSpotOrder}
            onLimitOrder={store.submitLimitOrder}
            onCancelLimit={store.removeLimitOrder}
          />
        )}

        {activeTab === 'perps' && (
          <PerpsTerminal
            cryptoLive={cryptoLive}
            assets={store.assets}
            candlesBySymbol={store.candlesBySymbol}
            positions={store.account.perpPositions}
            cashBalance={store.account.cashBalance}
            onOpenPerp={store.submitPerpOrder}
            onClosePerp={store.closePerp}
          />
        )}

        {activeTab === 'forex' && (
          <SpotMarketTerminal
            live={false}
            title="Forex & Metals"
            assetClass="forex"
            assets={store.assets}
            candlesBySymbol={store.candlesBySymbol}
            holdings={store.account.spotHoldings}
            limitOrders={store.account.limitOrders}
            cashBalance={store.account.cashBalance}
            onSpotOrder={store.submitSpotOrder}
            onLimitOrder={store.submitLimitOrder}
            onCancelLimit={store.removeLimitOrder}
          />
        )}

        {activeTab === 'stocks' && (
          <SpotMarketTerminal
            live={false}
            title="Equities"
            assetClass="stock"
            assets={store.assets}
            candlesBySymbol={store.candlesBySymbol}
            holdings={store.account.spotHoldings}
            limitOrders={store.account.limitOrders}
            cashBalance={store.account.cashBalance}
            onSpotOrder={store.submitSpotOrder}
            onLimitOrder={store.submitLimitOrder}
            onCancelLimit={store.removeLimitOrder}
          />
        )}

        {activeTab === 'predictions' && (
          <PredictionsTerminal
            live={store.livePredictions}
            markets={store.predictions}
            positions={store.account.predictionPositions}
            cashBalance={store.account.cashBalance}
            onBuyShares={store.buyPrediction}
            onSellPosition={store.sellPrediction}
            onSimulateResolve={store.simulateResolveMarket}
          />
        )}

        {activeTab === 'portfolio' && (
          <PortfolioView
            account={store.account}
            summary={store.summary}
            onReset={store.resetAccount}
            onRestore={store.restoreAccount}
          />
        )}

        {activeTab === 'cli' && <CommandTerminal onRunCommand={store.runCliCommand} />}

        {activeTab === 'lab' && <RiskLab />}
          </>
        )}
      </main>

      {/* Mobile More Desks Sheet */}
      {moreOpen && (
        <div className="mobile-more-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="mobile-more-sheet" onClick={(e) => e.stopPropagation()}>
            {NAV_ITEMS.filter((i) => MOBILE_MORE_TABS.includes(i.id)).map((item) => (
              <button
                key={item.id}
                type="button"
                className={`mobile-more-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setMoreOpen(false);
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav" aria-label="Mobile Navigation">
        {NAV_ITEMS.filter((i) => MOBILE_PRIMARY_TABS.includes(i.id)).map((item) => (
          <button
            key={item.id}
            type="button"
            className={activeTab === item.id && !moreOpen ? 'active' : ''}
            onClick={() => {
              setActiveTab(item.id);
              setMoreOpen(false);
            }}
          >
            {item.icon}
            <span>{item.short}</span>
          </button>
        ))}
        <button
          type="button"
          className={moreOpen || isMoreActive ? 'active' : ''}
          onClick={() => setMoreOpen((v) => !v)}
        >
          <Menu size={17} />
          <span>More</span>
        </button>
      </nav>

      {store.toast && (
        <div className={`mara-toast ${store.toast.isError ? 'error' : ''}`}>
          {store.toast.message}
        </div>
      )}
    </div>
  );
}
