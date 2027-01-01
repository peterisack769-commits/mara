import type { Candle, MarketAsset, PredictionMarket } from './types.js';

export const DEFAULT_CRYPTO_ASSETS: MarketAsset[] = [
  { symbol: 'BTC', name: 'Bitcoin', assetClass: 'crypto', binanceSymbol: 'BTCUSDT', price: 94250, open24h: 92800, change24hPct: 1.56, high24h: 95120, low24h: 92100, volume24h: 28400000000, volatility: 0.0014 },
  { symbol: 'ETH', name: 'Ethereum', assetClass: 'crypto', binanceSymbol: 'ETHUSDT', price: 3320, open24h: 3250, change24hPct: 2.15, high24h: 3380, low24h: 3210, volume24h: 15200000000, volatility: 0.0018 },
  { symbol: 'SOL', name: 'Solana', assetClass: 'crypto', binanceSymbol: 'SOLUSDT', price: 198.4, open24h: 191.2, change24hPct: 3.77, high24h: 204.0, low24h: 189.5, volume24h: 5100000000, volatility: 0.0026 },
  { symbol: 'BNB', name: 'BNB', assetClass: 'crypto', binanceSymbol: 'BNBUSDT', price: 695.0, open24h: 688.0, change24hPct: 1.02, high24h: 704.0, low24h: 681.0, volume24h: 1900000000, volatility: 0.0016 },
  { symbol: 'XRP', name: 'XRP', assetClass: 'crypto', binanceSymbol: 'XRPUSDT', price: 2.18, open24h: 2.11, change24hPct: 3.32, high24h: 2.24, low24h: 2.08, volume24h: 4200000000, volatility: 0.0024 },
  { symbol: 'DOGE', name: 'Dogecoin', assetClass: 'crypto', binanceSymbol: 'DOGEUSDT', price: 0.324, open24h: 0.312, change24hPct: 3.85, high24h: 0.335, low24h: 0.308, volume24h: 2600000000, volatility: 0.0032 },
  { symbol: 'SUI', name: 'Sui', assetClass: 'crypto', binanceSymbol: 'SUIUSDT', price: 4.12, open24h: 3.96, change24hPct: 4.04, high24h: 4.25, low24h: 3.89, volume24h: 1450000000, volatility: 0.003 },
  { symbol: 'AVAX', name: 'Avalanche', assetClass: 'crypto', binanceSymbol: 'AVAXUSDT', price: 37.8, open24h: 38.4, change24hPct: -1.56, high24h: 39.2, low24h: 37.1, volume24h: 680000000, volatility: 0.0025 },
  { symbol: 'LINK', name: 'Chainlink', assetClass: 'crypto', binanceSymbol: 'LINKUSDT', price: 22.45, open24h: 21.8, change24hPct: 2.98, high24h: 23.1, low24h: 21.4, volume24h: 820000000, volatility: 0.0023 },
  { symbol: 'ADA', name: 'Cardano', assetClass: 'crypto', binanceSymbol: 'ADAUSDT', price: 0.895, open24h: 0.91, change24hPct: -1.65, high24h: 0.93, low24h: 0.88, volume24h: 910000000, volatility: 0.0024 },
  { symbol: 'ARB', name: 'Arbitrum', assetClass: 'crypto', binanceSymbol: 'ARBUSDT', price: 0.785, open24h: 0.76, change24hPct: 3.29, high24h: 0.81, low24h: 0.75, volume24h: 410000000, volatility: 0.0029 },
  { symbol: 'AAVE', name: 'Aave', assetClass: 'crypto', binanceSymbol: 'AAVEUSDT', price: 318.5, open24h: 309.0, change24hPct: 3.07, high24h: 326.0, low24h: 304.0, volume24h: 520000000, volatility: 0.0026 },
  { symbol: 'NEAR', name: 'NEAR Protocol', assetClass: 'crypto', binanceSymbol: 'NEARUSDT', price: 5.18, open24h: 5.02, change24hPct: 3.19, high24h: 5.34, low24h: 4.95, volume24h: 390000000, volatility: 0.0028 },
  { symbol: 'PEPE', name: 'Pepe', assetClass: 'crypto', binanceSymbol: 'PEPEUSDT', price: 0.0000184, open24h: 0.0000175, change24hPct: 5.14, high24h: 0.0000192, low24h: 0.0000171, volume24h: 1950000000, volatility: 0.0042 }
];

export const DEFAULT_STOCK_ASSETS: MarketAsset[] = [
  { symbol: 'NVDA', name: 'NVIDIA Corp.', assetClass: 'stock', sector: 'Semiconductors', price: 138.4, open24h: 135.2, change24hPct: 2.37, high24h: 140.1, low24h: 134.5, volume24h: 48200000, volatility: 0.0019 },
  { symbol: 'AAPL', name: 'Apple Inc.', assetClass: 'stock', sector: 'Consumer Tech', price: 248.6, open24h: 246.9, change24hPct: 0.69, high24h: 250.2, low24h: 245.8, volume24h: 32400000, volatility: 0.0011 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', assetClass: 'stock', sector: 'Cloud & AI', price: 436.2, open24h: 432.5, change24hPct: 0.86, high24h: 439.0, low24h: 431.0, volume24h: 21100000, volatility: 0.0012 },
  { symbol: 'TSLA', name: 'Tesla Inc.', assetClass: 'stock', sector: 'Automotive & AI', price: 412.8, open24h: 421.0, change24hPct: -1.95, high24h: 424.5, low24h: 407.2, volume24h: 64900000, volatility: 0.0029 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', assetClass: 'stock', sector: 'E-Commerce', price: 224.1, open24h: 221.4, change24hPct: 1.22, high24h: 226.0, low24h: 220.5, volume24h: 29800000, volatility: 0.0014 },
  { symbol: 'META', name: 'Meta Platforms', assetClass: 'stock', sector: 'Social & AI', price: 604.5, open24h: 598.0, change24hPct: 1.09, high24h: 609.2, low24h: 594.8, volume24h: 14700000, volatility: 0.0016 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', assetClass: 'stock', sector: 'Search & Cloud', price: 194.3, open24h: 192.1, change24hPct: 1.15, high24h: 196.0, low24h: 191.4, volume24h: 23500000, volatility: 0.0013 },
  { symbol: 'AMD', name: 'Advanced Micro Devices', assetClass: 'stock', sector: 'Semiconductors', price: 126.9, open24h: 124.8, change24hPct: 1.68, high24h: 129.4, low24h: 123.7, volume24h: 36100000, volatility: 0.0024 },
  { symbol: 'PLTR', name: 'Palantir Technologies', assetClass: 'stock', sector: 'Enterprise AI', price: 78.4, open24h: 75.9, change24hPct: 3.29, high24h: 80.2, low24h: 74.8, volume24h: 54300000, volatility: 0.0031 },
  { symbol: 'COIN', name: 'Coinbase Global', assetClass: 'stock', sector: 'Crypto Equity', price: 268.2, open24h: 261.0, change24hPct: 2.76, high24h: 274.5, low24h: 258.4, volume24h: 12800000, volatility: 0.003 }
];

export const DEFAULT_FOREX_ASSETS: MarketAsset[] = [
  { symbol: 'EUR/USD', name: 'Euro / US Dollar', assetClass: 'forex', sector: 'Major FX', price: 1.0842, open24h: 1.0815, change24hPct: 0.25, high24h: 1.0868, low24h: 1.0798, volume24h: 112000000000, volatility: 0.0005 },
  { symbol: 'GBP/USD', name: 'British Pound / US Dollar', assetClass: 'forex', sector: 'Major FX', price: 1.2695, open24h: 1.2652, change24hPct: 0.34, high24h: 1.2724, low24h: 1.2638, volume24h: 78000000000, volatility: 0.0006 },
  { symbol: 'USD/JPY', name: 'US Dollar / Japanese Yen', assetClass: 'forex', sector: 'Major FX', price: 154.62, open24h: 155.18, change24hPct: -0.36, high24h: 155.75, low24h: 154.1, volume24h: 95000000000, volatility: 0.0007 },
  { symbol: 'USD/KES', name: 'US Dollar / Kenyan Shilling', assetClass: 'forex', sector: 'Regional FX', price: 129.25, open24h: 129.1, change24hPct: 0.12, high24h: 129.6, low24h: 128.9, volume24h: 420000000, volatility: 0.0004 },
  { symbol: 'AUD/USD', name: 'Australian Dollar / US Dollar', assetClass: 'forex', sector: 'Major FX', price: 0.6548, open24h: 0.652, change24hPct: 0.43, high24h: 0.6572, low24h: 0.6505, volume24h: 41000000000, volatility: 0.0006 },
  { symbol: 'USD/CHF', name: 'US Dollar / Swiss Franc', assetClass: 'forex', sector: 'Major FX', price: 0.8841, open24h: 0.8862, change24hPct: -0.24, high24h: 0.8879, low24h: 0.882, volume24h: 39000000000, volatility: 0.0005 },
  { symbol: 'XAU/USD', name: 'Gold Spot / US Dollar', assetClass: 'forex', sector: 'Metals', price: 2748.5, open24h: 2729.0, change24hPct: 0.71, high24h: 2759.2, low24h: 2721.4, volume24h: 64000000000, volatility: 0.0009 },
  { symbol: 'XAG/USD', name: 'Silver Spot / US Dollar', assetClass: 'forex', sector: 'Metals', price: 32.18, open24h: 31.74, change24hPct: 1.39, high24h: 32.55, low24h: 31.6, volume24h: 18500000000, volatility: 0.0014 }
];

export const DEFAULT_PREDICTION_MARKETS: PredictionMarket[] = [
  {
    id: 'pm-btc-150k',
    slug: 'will-btc-hit-150k',
    question: 'Will Bitcoin reach $150,000 before July 2027?',
    category: 'Crypto',
    yesPrice: 0.44,
    noPrice: 0.56,
    volume: 14820000,
    endDate: '2027-07-01',
    resolved: null
  },
  {
    id: 'pm-eth-5k',
    slug: 'will-eth-break-5k',
    question: 'Will Ethereum trade above $5,000 this quarter?',
    category: 'Crypto',
    yesPrice: 0.31,
    noPrice: 0.69,
    volume: 8940000,
    endDate: '2027-03-31',
    resolved: null
  },
  {
    id: 'pm-fed-cut',
    slug: 'fed-rate-cut-next-fomc',
    question: 'Will the Federal Reserve cut rates at the next FOMC meeting?',
    category: 'Macro',
    yesPrice: 0.62,
    noPrice: 0.38,
    volume: 23100000,
    endDate: '2027-02-01',
    resolved: null
  },
  {
    id: 'pm-sol-flip',
    slug: 'sol-new-ath-q1',
    question: 'Will Solana set a new all-time high in Q1?',
    category: 'Crypto',
    yesPrice: 0.53,
    noPrice: 0.47,
    volume: 6420000,
    endDate: '2027-03-31',
    resolved: null
  },
  {
    id: 'pm-sp500-7k',
    slug: 'sp500-above-7000',
    question: 'Will the S&P 500 close above 7,000 before mid-year?',
    category: 'Equities',
    yesPrice: 0.49,
    noPrice: 0.51,
    volume: 11250000,
    endDate: '2027-06-30',
    resolved: null
  },
  {
    id: 'pm-ai-benchmark',
    slug: 'frontier-model-arc-agi',
    question: 'Will an open-weights AI model score >85% on ARC-AGI this year?',
    category: 'Tech',
    yesPrice: 0.58,
    noPrice: 0.42,
    volume: 4780000,
    endDate: '2027-12-31',
    resolved: null
  },
  {
    id: 'pm-gold-3500',
    slug: 'gold-above-3500',
    question: 'Will spot Gold exceed $3,500/oz within 90 days?',
    category: 'Macro',
    yesPrice: 0.37,
    noPrice: 0.63,
    volume: 5310000,
    endDate: '2027-04-01',
    resolved: null
  },
  {
    id: 'pm-nvda-4t',
    slug: 'nvda-market-cap-4t',
    question: 'Will NVIDIA close a trading week above $4.5T market cap?',
    category: 'Equities',
    yesPrice: 0.46,
    noPrice: 0.54,
    volume: 7650000,
    endDate: '2027-06-01',
    resolved: null
  }
];

export function generateInitialCandles(
  currentPrice: number,
  volatility: number,
  count = 90,
  intervalMs = 60_000
): Candle[] {
  const candles: Candle[] = [];
  const now = Date.now();
  // Walk backwards then reverse so last candle lands cleanly at currentPrice
  const closes: number[] = [currentPrice];
  for (let i = 1; i < count; i++) {
    const prev = closes[i - 1];
    const shock = (Math.random() - 0.5) * 2 * volatility * 2.2;
    closes.push(Math.max(prev / (1 + shock), prev * 0.5));
  }
  closes.reverse();

  for (let i = 0; i < count; i++) {
    const close = closes[i];
    const open = i === 0 ? close * (1 + (Math.random() - 0.5) * volatility) : closes[i - 1];
    const spread = Math.max(Math.abs(close - open), close * volatility * (0.6 + Math.random()));
    const high = Math.max(open, close) + spread * Math.random() * 0.8;
    const low = Math.max(0.0000001, Math.min(open, close) - spread * Math.random() * 0.8);
    candles.push({
      time: now - (count - 1 - i) * intervalMs,
      open,
      high,
      low,
      close,
      volume: Math.round((50 + Math.random() * 450) * 100) / 100
    });
  }
  return candles;
}

export function stepAssetPrice(asset: MarketAsset): MarketAsset {
  const drift = (Math.random() - 0.498) * 2 * asset.volatility;
  const nextPrice = Math.max(0.0000001, asset.price * (1 + drift));
  const change24hPct = ((nextPrice - asset.open24h) / asset.open24h) * 100;
  return {
    ...asset,
    price: nextPrice,
    change24hPct,
    high24h: Math.max(asset.high24h, nextPrice),
    low24h: Math.min(asset.low24h, nextPrice)
  };
}

export function stepPredictionMarket(market: PredictionMarket): PredictionMarket {
  if (market.resolved) return market;
  const delta = (Math.random() - 0.5) * 0.012;
  const yesPrice = Math.min(0.98, Math.max(0.02, Number((market.yesPrice + delta).toFixed(3))));
  return {
    ...market,
    yesPrice,
    noPrice: Number((1 - yesPrice).toFixed(3))
  };
}

export function appendTickToCandles(candles: Candle[], price: number, intervalMs = 60_000): Candle[] {
  if (candles.length === 0) {
    return [{ time: Date.now(), open: price, high: price, low: price, close: price, volume: 10 }];
  }
  const now = Date.now();
  const last = candles[candles.length - 1];
  if (now - last.time >= intervalMs) {
    const next: Candle = {
      time: now,
      open: last.close,
      high: Math.max(last.close, price),
      low: Math.min(last.close, price),
      close: price,
      volume: Math.round((20 + Math.random() * 120) * 100) / 100
    };
    return [...candles.slice(-119), next];
  }
  const updated: Candle = {
    ...last,
    high: Math.max(last.high, price),
    low: Math.min(last.low, price),
    close: price,
    volume: Number((last.volume + Math.random() * 8).toFixed(2))
  };
  return [...candles.slice(0, -1), updated];
}

/**
 * Fetches live 24h crypto ticker prices from Binance public REST API.
 * Returns null if network is offline or blocked so caller can fall back cleanly.
 */
export async function fetchLiveCryptoTickers(
  assets: MarketAsset[]
): Promise<Record<string, Partial<MarketAsset>> | null> {
  const symbols = assets.filter((a) => a.binanceSymbol).map((a) => a.binanceSymbol!);
  if (symbols.length === 0) return null;

  try {
    const encoded = encodeURIComponent(JSON.stringify(symbols));
    const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${encoded}`, {
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      symbol: string;
      lastPrice: string;
      openPrice: string;
      priceChangePercent: string;
      highPrice: string;
      lowPrice: string;
      quoteVolume: string;
    }>;
    const updates: Record<string, Partial<MarketAsset>> = {};
    for (const row of data) {
      const match = assets.find((a) => a.binanceSymbol === row.symbol);
      if (!match) continue;
      const price = parseFloat(row.lastPrice);
      if (!Number.isFinite(price) || price <= 0) continue;
      updates[match.symbol] = {
        price,
        open24h: parseFloat(row.openPrice) || match.open24h,
        change24hPct: parseFloat(row.priceChangePercent) || 0,
        high24h: parseFloat(row.highPrice) || price,
        low24h: parseFloat(row.lowPrice) || price,
        volume24h: parseFloat(row.quoteVolume) || match.volume24h
      };
    }
    return Object.keys(updates).length > 0 ? updates : null;
  } catch {
    return null;
  }
}

/** Real one-minute candles for a crypto asset, or null when Binance cannot be reached. */
export async function fetchLiveCandles(binanceSymbol: string, count = 90): Promise<Candle[] | null> {
  try {
    const res = await fetch(
      `https://api.binance.com/api/v3/klines?symbol=${binanceSymbol}&interval=1m&limit=${count}`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<[number, string, string, string, string, string]>;
    return rows.map(([time, open, high, low, close, volume]) => ({
      time,
      open: Number(open),
      high: Number(high),
      low: Number(low),
      close: Number(close),
      volume: Number(volume)
    }));
  } catch {
    return null;
  }
}

/**
 * Fetches active Polymarket prediction markets from public Gamma API.
 * Falls back to null if unreachable or CORS-restricted in browser.
 */
export async function fetchLivePolymarkets(limit = 10): Promise<PredictionMarket[] | null> {
  try {
    const res = await fetch(
      `https://gamma-api.polymarket.com/markets?active=true&closed=false&limit=${limit}&order=volume24hr&ascending=false`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      id?: string;
      slug?: string;
      question?: string;
      category?: string;
      outcomePrices?: string;
      volume?: string | number;
      endDate?: string;
    }>;
    const parsed: PredictionMarket[] = [];
    for (const row of rows) {
      if (!row.id || !row.question || !row.outcomePrices) continue;
      let prices: string[] = [];
      try {
        prices = JSON.parse(row.outcomePrices);
      } catch {
        continue;
      }
      const yes = parseFloat(prices[0]);
      if (!Number.isFinite(yes) || yes <= 0.01 || yes >= 0.99) continue;
      parsed.push({
        id: String(row.id),
        slug: row.slug || String(row.id),
        question: row.question,
        category: row.category || 'Markets',
        yesPrice: Number(yes.toFixed(3)),
        noPrice: Number((1 - yes).toFixed(3)),
        volume: Number(row.volume) || 0,
        endDate: row.endDate ? row.endDate.slice(0, 10) : 'TBD',
        resolved: null
      });
    }
    return parsed.length >= 3 ? parsed : null;
  } catch {
    return null;
  }
}
