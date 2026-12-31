export type AssetClass = 'crypto' | 'stock' | 'forex';
export type FeedMode = 'live' | 'simulated';
export type OrderSide = 'buy' | 'sell';
export type PositionSide = 'long' | 'short';
export type PredictionOutcome = 'YES' | 'NO';

export interface Candle {
  time: number; // unix ms
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketAsset {
  symbol: string;
  name: string;
  assetClass: AssetClass;
  binanceSymbol?: string;
  price: number;
  open24h: number;
  change24hPct: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  volatility: number; // per-tick volatility for simulated mode
  sector?: string;
}

export interface SpotHolding {
  symbol: string;
  assetClass: AssetClass;
  quantity: number;
  avgEntryPrice: number;
}

export interface LimitOrder {
  id: string;
  symbol: string;
  assetClass: AssetClass;
  side: OrderSide;
  targetPrice: number;
  usdAmount: number;
  quantity: number;
  createdAt: number;
}

export interface PerpPosition {
  id: string;
  symbol: string;
  side: PositionSide;
  leverage: number;
  margin: number; // collateral locked in USD
  notional: number; // margin * leverage
  quantity: number; // notional / entryPrice
  entryPrice: number;
  liquidationPrice: number;
  takeProfit?: number;
  stopLoss?: number;
  openedAt: number;
}

export interface PredictionMarket {
  id: string;
  slug: string;
  question: string;
  category: string;
  yesPrice: number; // 0.01 to 0.99
  noPrice: number;  // 1 - yesPrice
  volume: number;
  endDate: string;
  resolved?: PredictionOutcome | null;
}

export interface PredictionPosition {
  id: string;
  marketId: string;
  question: string;
  outcome: PredictionOutcome;
  shares: number;
  avgPrice: number;
  costBasis: number;
  openedAt: number;
}

export interface TradeRecord {
  id: string;
  timestamp: number;
  module: 'spot' | 'perps' | 'prediction' | 'stock' | 'forex';
  symbol: string;
  action: string;
  quantity: number;
  price: number;
  notional: number;
  fee: number;
  realizedPnl?: number;
  note?: string;
}

export interface EquityPoint {
  timestamp: number;
  equity: number;
}

export interface MaraAccountState {
  version: number;
  accountName: string;
  startingBalance: number;
  cashBalance: number;
  realizedPnl: number;
  spotHoldings: Record<string, SpotHolding>;
  limitOrders: LimitOrder[];
  perpPositions: PerpPosition[];
  predictionPositions: PredictionPosition[];
  trades: TradeRecord[];
  equityHistory: EquityPoint[];
  createdAt: number;
}

export interface AccountSummary {
  cashBalance: number;
  spotValue: number;
  stockValue: number;
  forexValue: number;
  perpMarginLocked: number;
  perpUnrealizedPnl: number;
  predictionValue: number;
  totalEquity: number;
  totalPnl: number;
  totalPnlPct: number;
  realizedPnl: number;
  unrealizedPnl: number;
  winRate: number;
  totalTrades: number;
}
