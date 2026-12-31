import type {
  AccountSummary,
  AssetClass,
  LimitOrder,
  MaraAccountState,
  MarketAsset,
  OrderSide,
  PerpPosition,
  PositionSide,
  PredictionMarket,
  PredictionOutcome,
  TradeRecord
} from './types.js';

const SPOT_FEE_RATE = 0.001; // 0.10%
const PERP_FEE_RATE = 0.0005; // 0.05%
const MAINTENANCE_MARGIN_RATE = 0.005; // 0.5%
const PREDICTION_FEE_RATE = 0.002; // 0.20%

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createInitialAccount(
  startingBalance = 100_000,
  accountName = 'Mara Main'
): MaraAccountState {
  const now = Date.now();
  return {
    version: 1,
    accountName,
    startingBalance,
    cashBalance: startingBalance,
    realizedPnl: 0,
    spotHoldings: {},
    limitOrders: [],
    perpPositions: [],
    predictionPositions: [],
    trades: [],
    equityHistory: [{ timestamp: now, equity: startingBalance }],
    createdAt: now
  };
}

export function calculateLiquidationPrice(
  entryPrice: number,
  leverage: number,
  side: PositionSide
): number {
  const marginFraction = 1 / leverage;
  const moveToLiq = Math.max(0.002, marginFraction - MAINTENANCE_MARGIN_RATE);
  if (side === 'long') {
    return Math.max(0.0000001, entryPrice * (1 - moveToLiq));
  }
  return entryPrice * (1 + moveToLiq);
}

export function calculatePerpUnrealizedPnl(
  position: PerpPosition,
  markPrice: number
): number {
  const diff =
    position.side === 'long'
      ? markPrice - position.entryPrice
      : position.entryPrice - markPrice;
  return diff * position.quantity;
}

export function executeSpotOrStockOrder(
  state: MaraAccountState,
  asset: MarketAsset,
  side: OrderSide,
  usdAmount: number
): { state: MaraAccountState; error?: string } {
  if (!Number.isFinite(usdAmount) || usdAmount <= 0) {
    return { state, error: 'Order amount must be greater than $0.' };
  }
  const price = asset.price;
  const fee = usdAmount * SPOT_FEE_RATE;
  const existing = state.spotHoldings[asset.symbol];
  const moduleName =
    asset.assetClass === 'stock'
      ? 'stock'
      : asset.assetClass === 'forex'
      ? 'forex'
      : 'spot';

  if (side === 'buy') {
    const totalCost = usdAmount + fee;
    if (totalCost > state.cashBalance + 1e-6) {
      return { state, error: 'Insufficient cash balance for this order.' };
    }
    const qtyBought = usdAmount / price;
    const prevQty = existing?.quantity ?? 0;
    const prevCost = existing ? existing.quantity * existing.avgEntryPrice : 0;
    const newQty = prevQty + qtyBought;
    const newAvg = (prevCost + usdAmount) / newQty;

    const trade: TradeRecord = {
      id: uid('tr'),
      timestamp: Date.now(),
      module: moduleName,
      symbol: asset.symbol,
      action: 'BUY',
      quantity: qtyBought,
      price,
      notional: usdAmount,
      fee
    };

    return {
      state: {
        ...state,
        cashBalance: Math.max(0, state.cashBalance - totalCost),
        spotHoldings: {
          ...state.spotHoldings,
          [asset.symbol]: {
            symbol: asset.symbol,
            assetClass: asset.assetClass,
            quantity: newQty,
            avgEntryPrice: newAvg
          }
        },
        trades: [trade, ...state.trades].slice(0, 250)
      }
    };
  }

  // SELL
  if (!existing || existing.quantity <= 0) {
    return { state, error: `No ${asset.symbol} position to sell.` };
  }
  const maxUsd = existing.quantity * price;
  const sellUsd = Math.min(usdAmount, maxUsd);
  const qtySold = sellUsd / price;
  const sellFee = sellUsd * SPOT_FEE_RATE;
  const costBasisSold = qtySold * existing.avgEntryPrice;
  const realizedPnl = sellUsd - costBasisSold - sellFee;
  const remainingQty = existing.quantity - qtySold;

  const nextHoldings = { ...state.spotHoldings };
  if (remainingQty <= 1e-10 || remainingQty * price < 0.01) {
    delete nextHoldings[asset.symbol];
  } else {
    nextHoldings[asset.symbol] = {
      ...existing,
      quantity: remainingQty
    };
  }

  const trade: TradeRecord = {
    id: uid('tr'),
    timestamp: Date.now(),
    module: moduleName,
    symbol: asset.symbol,
    action: 'SELL',
    quantity: qtySold,
    price,
    notional: sellUsd,
    fee: sellFee,
    realizedPnl
  };

  return {
    state: {
      ...state,
      cashBalance: state.cashBalance + sellUsd - sellFee,
      realizedPnl: state.realizedPnl + realizedPnl,
      spotHoldings: nextHoldings,
      trades: [trade, ...state.trades].slice(0, 250)
    }
  };
}

export function placeLimitOrder(
  state: MaraAccountState,
  asset: MarketAsset,
  side: OrderSide,
  targetPrice: number,
  usdAmount: number
): { state: MaraAccountState; error?: string } {
  if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
    return { state, error: 'Limit price must be positive.' };
  }
  if (!Number.isFinite(usdAmount) || usdAmount <= 0) {
    return { state, error: 'Order amount must be positive.' };
  }
  const order: LimitOrder = {
    id: uid('lim'),
    symbol: asset.symbol,
    assetClass: asset.assetClass,
    side,
    targetPrice,
    usdAmount,
    quantity: usdAmount / targetPrice,
    createdAt: Date.now()
  };
  return {
    state: {
      ...state,
      limitOrders: [order, ...state.limitOrders]
    }
  };
}

export function cancelLimitOrder(state: MaraAccountState, orderId: string): MaraAccountState {
  return {
    ...state,
    limitOrders: state.limitOrders.filter((o) => o.id !== orderId)
  };
}

export function openPerpPosition(
  state: MaraAccountState,
  asset: MarketAsset,
  side: PositionSide,
  margin: number,
  leverage: number,
  takeProfit?: number,
  stopLoss?: number
): { state: MaraAccountState; error?: string } {
  if (!Number.isFinite(margin) || margin <= 0) {
    return { state, error: 'Margin must be greater than $0.' };
  }
  const clampedLev = Math.min(100, Math.max(1, Math.round(leverage)));
  const notional = margin * clampedLev;
  const openFee = notional * PERP_FEE_RATE;
  const totalRequired = margin + openFee;

  if (totalRequired > state.cashBalance + 1e-6) {
    return { state, error: 'Insufficient cash for margin + opening fee.' };
  }

  const entryPrice = asset.price;
  const liquidationPrice = calculateLiquidationPrice(entryPrice, clampedLev, side);

  if (takeProfit !== undefined) {
    if (side === 'long' && takeProfit <= entryPrice) {
      return { state, error: 'Long Take Profit must be above entry price.' };
    }
    if (side === 'short' && takeProfit >= entryPrice) {
      return { state, error: 'Short Take Profit must be below entry price.' };
    }
  }
  if (stopLoss !== undefined) {
    if (side === 'long' && stopLoss >= entryPrice) {
      return { state, error: 'Long Stop Loss must be below entry price.' };
    }
    if (side === 'short' && stopLoss <= entryPrice) {
      return { state, error: 'Short Stop Loss must be above entry price.' };
    }
  }

  const position: PerpPosition = {
    id: uid('perp'),
    symbol: asset.symbol,
    side,
    leverage: clampedLev,
    margin,
    notional,
    quantity: notional / entryPrice,
    entryPrice,
    liquidationPrice,
    takeProfit,
    stopLoss,
    openedAt: Date.now()
  };

  const trade: TradeRecord = {
    id: uid('tr'),
    timestamp: Date.now(),
    module: 'perps',
    symbol: `${asset.symbol}-PERP`,
    action: `OPEN ${side.toUpperCase()} ${clampedLev}x`,
    quantity: position.quantity,
    price: entryPrice,
    notional,
    fee: openFee
  };

  return {
    state: {
      ...state,
      cashBalance: Math.max(0, state.cashBalance - totalRequired),
      perpPositions: [position, ...state.perpPositions],
      trades: [trade, ...state.trades].slice(0, 250)
    }
  };
}

export function closePerpPosition(
  state: MaraAccountState,
  positionId: string,
  markPrice: number,
  reason = 'CLOSE'
): MaraAccountState {
  const pos = state.perpPositions.find((p) => p.id === positionId);
  if (!pos) return state;

  const isLiquidated = reason === 'LIQUIDATED';
  const rawPnl = isLiquidated ? -pos.margin : calculatePerpUnrealizedPnl(pos, markPrice);
  const closeFee = isLiquidated ? 0 : pos.quantity * markPrice * PERP_FEE_RATE;
  const netPnl = isLiquidated ? -pos.margin : rawPnl - closeFee;
  const returnedCash = Math.max(0, pos.margin + netPnl);

  const trade: TradeRecord = {
    id: uid('tr'),
    timestamp: Date.now(),
    module: 'perps',
    symbol: `${pos.symbol}-PERP`,
    action: `${reason} ${pos.side.toUpperCase()} ${pos.leverage}x`,
    quantity: pos.quantity,
    price: markPrice,
    notional: pos.quantity * markPrice,
    fee: closeFee,
    realizedPnl: netPnl
  };

  return {
    ...state,
    cashBalance: state.cashBalance + returnedCash,
    realizedPnl: state.realizedPnl + netPnl,
    perpPositions: state.perpPositions.filter((p) => p.id !== positionId),
    trades: [trade, ...state.trades].slice(0, 250)
  };
}

export function buyPredictionShares(
  state: MaraAccountState,
  market: PredictionMarket,
  outcome: PredictionOutcome,
  usdAmount: number
): { state: MaraAccountState; error?: string } {
  if (market.resolved) {
    return { state, error: 'Market is already resolved.' };
  }
  if (!Number.isFinite(usdAmount) || usdAmount <= 0) {
    return { state, error: 'Stake must be greater than $0.' };
  }
  const fee = usdAmount * PREDICTION_FEE_RATE;
  const totalCost = usdAmount + fee;
  if (totalCost > state.cashBalance + 1e-6) {
    return { state, error: 'Insufficient cash balance.' };
  }
  const price = outcome === 'YES' ? market.yesPrice : market.noPrice;
  const shares = usdAmount / price;

  const existingIdx = state.predictionPositions.findIndex(
    (p) => p.marketId === market.id && p.outcome === outcome
  );
  const nextPositions = [...state.predictionPositions];
  if (existingIdx >= 0) {
    const prev = nextPositions[existingIdx];
    const totalShares = prev.shares + shares;
    const totalBasis = prev.costBasis + usdAmount;
    nextPositions[existingIdx] = {
      ...prev,
      shares: totalShares,
      costBasis: totalBasis,
      avgPrice: totalBasis / totalShares
    };
  } else {
    nextPositions.unshift({
      id: uid('pred'),
      marketId: market.id,
      question: market.question,
      outcome,
      shares,
      avgPrice: price,
      costBasis: usdAmount,
      openedAt: Date.now()
    });
  }

  const trade: TradeRecord = {
    id: uid('tr'),
    timestamp: Date.now(),
    module: 'prediction',
    symbol: `${market.slug.slice(0, 18)} (${outcome})`,
    action: `BUY ${outcome}`,
    quantity: shares,
    price,
    notional: usdAmount,
    fee
  };

  return {
    state: {
      ...state,
      cashBalance: Math.max(0, state.cashBalance - totalCost),
      predictionPositions: nextPositions,
      trades: [trade, ...state.trades].slice(0, 250)
    }
  };
}

export function sellPredictionPosition(
  state: MaraAccountState,
  positionId: string,
  market: PredictionMarket
): MaraAccountState {
  const pos = state.predictionPositions.find((p) => p.id === positionId);
  if (!pos) return state;

  const currentPrice =
    market.resolved !== null && market.resolved !== undefined
      ? market.resolved === pos.outcome
        ? 1
        : 0
      : pos.outcome === 'YES'
      ? market.yesPrice
      : market.noPrice;

  const proceeds = pos.shares * currentPrice;
  const fee = proceeds * PREDICTION_FEE_RATE;
  const realizedPnl = proceeds - pos.costBasis - fee;

  const trade: TradeRecord = {
    id: uid('tr'),
    timestamp: Date.now(),
    module: 'prediction',
    symbol: `${market.slug.slice(0, 18)} (${pos.outcome})`,
    action: market.resolved ? `SETTLE ${pos.outcome}` : `SELL ${pos.outcome}`,
    quantity: pos.shares,
    price: currentPrice,
    notional: proceeds,
    fee,
    realizedPnl
  };

  return {
    ...state,
    cashBalance: state.cashBalance + Math.max(0, proceeds - fee),
    realizedPnl: state.realizedPnl + realizedPnl,
    predictionPositions: state.predictionPositions.filter((p) => p.id !== positionId),
    trades: [trade, ...state.trades].slice(0, 250)
  };
}

/**
 * Evaluates all open limit orders, TP/SL triggers, and perp liquidations against latest prices.
 */
export function processMarketTickTriggers(
  state: MaraAccountState,
  assetsBySymbol: Record<string, MarketAsset>
): MaraAccountState {
  let next = state;

  // 1. Check perp liquidations & TP/SL
  for (const pos of state.perpPositions) {
    const asset = assetsBySymbol[pos.symbol];
    if (!asset) continue;
    const p = asset.price;
    const hitLiq =
      (pos.side === 'long' && p <= pos.liquidationPrice) ||
      (pos.side === 'short' && p >= pos.liquidationPrice);
    if (hitLiq) {
      next = closePerpPosition(next, pos.id, p, 'LIQUIDATED');
      continue;
    }
    const hitTp =
      pos.takeProfit !== undefined &&
      ((pos.side === 'long' && p >= pos.takeProfit) ||
        (pos.side === 'short' && p <= pos.takeProfit));
    if (hitTp) {
      next = closePerpPosition(next, pos.id, p, 'TAKE PROFIT');
      continue;
    }
    const hitSl =
      pos.stopLoss !== undefined &&
      ((pos.side === 'long' && p <= pos.stopLoss) ||
        (pos.side === 'short' && p >= pos.stopLoss));
    if (hitSl) {
      next = closePerpPosition(next, pos.id, p, 'STOP LOSS');
    }
  }

  // 2. Check limit orders
  if (next.limitOrders.length > 0) {
    const remaining: LimitOrder[] = [];
    for (const order of next.limitOrders) {
      const asset = assetsBySymbol[order.symbol];
      if (!asset) {
        remaining.push(order);
        continue;
      }
      const triggered =
        (order.side === 'buy' && asset.price <= order.targetPrice) ||
        (order.side === 'sell' && asset.price >= order.targetPrice);
      if (triggered) {
        const res = executeSpotOrStockOrder(next, asset, order.side, order.usdAmount);
        if (!res.error) {
          next = res.state;
        } else {
          remaining.push(order);
        }
      } else {
        remaining.push(order);
      }
    }
    if (remaining.length !== next.limitOrders.length) {
      next = { ...next, limitOrders: remaining };
    }
  }

  return next;
}

export function computeAccountSummary(
  state: MaraAccountState,
  assetsBySymbol: Record<string, MarketAsset>,
  predictionsById: Record<string, PredictionMarket>
): AccountSummary {
  let spotValue = 0;
  let stockValue = 0;
  let forexValue = 0;
  let spotUnrealized = 0;

  for (const holding of Object.values(state.spotHoldings)) {
    const mark = assetsBySymbol[holding.symbol]?.price ?? holding.avgEntryPrice;
    const val = holding.quantity * mark;
    const pnl = (mark - holding.avgEntryPrice) * holding.quantity;
    if (holding.assetClass === 'stock') stockValue += val;
    else if (holding.assetClass === 'forex') forexValue += val;
    else spotValue += val;
    spotUnrealized += pnl;
  }

  let perpMarginLocked = 0;
  let perpUnrealizedPnl = 0;
  for (const pos of state.perpPositions) {
    const mark = assetsBySymbol[pos.symbol]?.price ?? pos.entryPrice;
    perpMarginLocked += pos.margin;
    perpUnrealizedPnl += calculatePerpUnrealizedPnl(pos, mark);
  }

  let predictionValue = 0;
  let predictionUnrealized = 0;
  for (const pos of state.predictionPositions) {
    const market = predictionsById[pos.marketId];
    const mark = market
      ? pos.outcome === 'YES'
        ? market.yesPrice
        : market.noPrice
      : pos.avgPrice;
    const val = pos.shares * mark;
    predictionValue += val;
    predictionUnrealized += val - pos.costBasis;
  }

  const totalEquity =
    state.cashBalance +
    spotValue +
    stockValue +
    forexValue +
    perpMarginLocked +
    perpUnrealizedPnl +
    predictionValue;

  const totalPnl = totalEquity - state.startingBalance;
  const totalPnlPct =
    state.startingBalance > 0 ? (totalPnl / state.startingBalance) * 100 : 0;

  const closedTrades = state.trades.filter((t) => t.realizedPnl !== undefined);
  const wins = closedTrades.filter((t) => (t.realizedPnl ?? 0) > 0).length;
  const winRate = closedTrades.length > 0 ? (wins / closedTrades.length) * 100 : 0;

  return {
    cashBalance: state.cashBalance,
    spotValue,
    stockValue,
    forexValue,
    perpMarginLocked,
    perpUnrealizedPnl,
    predictionValue,
    totalEquity,
    totalPnl,
    totalPnlPct,
    realizedPnl: state.realizedPnl,
    unrealizedPnl: spotUnrealized + perpUnrealizedPnl + predictionUnrealized,
    winRate,
    totalTrades: state.trades.length
  };
}

export function exportTradesToCsv(trades: TradeRecord[]): string {
  const headers = ['Timestamp', 'Module', 'Symbol', 'Action', 'Quantity', 'Price', 'Notional', 'Fee', 'RealizedPnL'];
  const rows = trades.map((t) => [
    new Date(t.timestamp).toISOString(),
    t.module,
    t.symbol,
    t.action,
    t.quantity.toFixed(6),
    t.price.toFixed(6),
    t.notional.toFixed(2),
    t.fee.toFixed(4),
    t.realizedPnl !== undefined ? t.realizedPnl.toFixed(2) : ''
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function filterAssetsByClass(
  assets: MarketAsset[],
  assetClass: AssetClass
): MarketAsset[] {
  return assets.filter((a) => a.assetClass === assetClass);
}
