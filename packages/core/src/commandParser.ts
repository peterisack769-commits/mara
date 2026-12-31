import {
  closePerpPosition,
  computeAccountSummary,
  createInitialAccount,
  executeSpotOrStockOrder,
  openPerpPosition
} from './engines.js';
import type { MaraAccountState, MarketAsset, PredictionMarket } from './types.js';

export interface CommandResult {
  output: string[];
  state: MaraAccountState;
  isError?: boolean;
}

export function executeMaraCommand(
  rawInput: string,
  state: MaraAccountState,
  assetsBySymbol: Record<string, MarketAsset>,
  predictionsById: Record<string, PredictionMarket>
): CommandResult {
  const cleaned = rawInput.trim().replace(/^mara\s+/i, '');
  if (!cleaned) {
    return { output: [], state };
  }
  const tokens = cleaned.split(/\s+/);
  const cmd = tokens[0].toLowerCase();

  if (cmd === 'help' || cmd === '?') {
    return {
      state,
      output: [
        'Mara Command Terminal — Available Commands:',
        '  status                          Show equity, cash, PnL, and open positions',
        '  markets [crypto|forex|stock]    List available assets & current prices',
        '  buy <SYMBOL> <USD>              Market buy spot crypto, forex, or stock',
        '  sell <SYMBOL> <USD>             Market sell spot crypto, forex, or stock',
        '  long <SYMBOL> <MARGIN> <LEVx>   Open leveraged long (e.g. long BTC 1000 10x)',
        '  short <SYMBOL> <MARGIN> <LEVx>  Open leveraged short (e.g. short ETH 500 20x)',
        '  close <ID|all>                  Close a leveraged position or all positions',
        '  reset [BALANCE]                 Reset paper account (default $100,000)'
      ]
    };
  }

  if (cmd === 'status' || cmd === 'balance') {
    const summary = computeAccountSummary(state, assetsBySymbol, predictionsById);
    const lines = [
      `Account: ${state.accountName}`,
      `Total Equity: $${summary.totalEquity.toLocaleString(undefined, { maximumFractionDigits: 2 })} (${summary.totalPnl >= 0 ? '+' : ''}${summary.totalPnlPct.toFixed(2)}%)`,
      `Cash: $${summary.cashBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })} | Realized PnL: $${summary.realizedPnl.toFixed(2)} | Unrealized: $${summary.unrealizedPnl.toFixed(2)}`,
      `Holdings: ${Object.keys(state.spotHoldings).length} | Perp Positions: ${state.perpPositions.length} | Predictions: ${state.predictionPositions.length}`
    ];
    return { state, output: lines };
  }

  if (cmd === 'markets' || cmd === 'ls') {
    const filter = tokens[1]?.toLowerCase();
    const list = Object.values(assetsBySymbol).filter(
      (a) => !filter || a.assetClass === filter
    );
    const lines = list.map(
      (a) =>
        `${a.symbol.padEnd(9)} [${a.assetClass.toUpperCase().padEnd(6)}]  $${a.price < 1 ? a.price.toFixed(5) : a.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}  (${a.change24hPct >= 0 ? '+' : ''}${a.change24hPct.toFixed(2)}%)`
    );
    return { state, output: lines.length ? lines : ['No matching markets found.'] };
  }

  if (cmd === 'buy' || cmd === 'sell') {
    const sym = tokens[1]?.toUpperCase();
    const amount = parseFloat(tokens[2] || '');
    const asset = sym ? assetsBySymbol[sym] : undefined;
    if (!asset) {
      return {
        state,
        isError: true,
        output: [`Unknown symbol "${tokens[1] ?? ''}". Run "markets" to see valid tickers.`]
      };
    }
    const res = executeSpotOrStockOrder(state, asset, cmd, amount);
    if (res.error) {
      return { state, isError: true, output: [`Error: ${res.error}`] };
    }
    return {
      state: res.state,
      output: [
        `Executed ${cmd.toUpperCase()} $${amount.toLocaleString()} of ${asset.symbol} @ $${asset.price < 1 ? asset.price.toFixed(5) : asset.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
      ]
    };
  }

  if (cmd === 'long' || cmd === 'short') {
    const sym = tokens[1]?.toUpperCase();
    const margin = parseFloat(tokens[2] || '');
    const levRaw = (tokens[3] || '10').replace(/x$/i, '');
    const leverage = parseFloat(levRaw);
    const asset = sym ? assetsBySymbol[sym] : undefined;
    if (!asset) {
      return {
        state,
        isError: true,
        output: [`Unknown symbol "${tokens[1] ?? ''}". Example: long BTC 1000 10x`]
      };
    }
    const res = openPerpPosition(state, asset, cmd, margin, leverage);
    if (res.error) {
      return { state, isError: true, output: [`Error: ${res.error}`] };
    }
    const opened = res.state.perpPositions[0];
    return {
      state: res.state,
      output: [
        `Opened ${cmd.toUpperCase()} ${opened.leverage}x ${asset.symbol} | Margin: $${opened.margin.toFixed(2)} | Entry: $${opened.entryPrice.toFixed(2)} | Liq: $${opened.liquidationPrice.toFixed(2)}`
      ]
    };
  }

  if (cmd === 'close') {
    const target = tokens[1];
    if (!target) {
      return { state, isError: true, output: ['Usage: close <positionId|all>'] };
    }
    if (target.toLowerCase() === 'all') {
      let next = state;
      const count = state.perpPositions.length;
      for (const pos of state.perpPositions) {
        const mark = assetsBySymbol[pos.symbol]?.price ?? pos.entryPrice;
        next = closePerpPosition(next, pos.id, mark, 'CLI CLOSE');
      }
      return { state: next, output: [`Closed ${count} leveraged position(s).`] };
    }
    const pos = state.perpPositions.find((p) => p.id === target || p.symbol === target.toUpperCase());
    if (!pos) {
      return { state, isError: true, output: [`Position "${target}" not found.`] };
    }
    const mark = assetsBySymbol[pos.symbol]?.price ?? pos.entryPrice;
    const next = closePerpPosition(state, pos.id, mark, 'CLI CLOSE');
    return { state: next, output: [`Closed ${pos.symbol} ${pos.side.toUpperCase()} @ $${mark.toFixed(2)}`] };
  }

  if (cmd === 'reset') {
    const bal = parseFloat(tokens[1] || '100000');
    const safeBal = Number.isFinite(bal) && bal >= 100 ? bal : 100_000;
    return {
      state: createInitialAccount(safeBal, state.accountName),
      output: [`Account reset to $${safeBal.toLocaleString()} virtual USD.`]
    };
  }

  return {
    state,
    isError: true,
    output: [`Unknown command "${cmd}". Type "help" for available Mara commands.`]
  };
}
