import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  appendTickToCandles,
  buyPredictionShares,
  cancelLimitOrder,
  closePerpPosition,
  computeAccountSummary,
  createInitialAccount,
  DEFAULT_CRYPTO_ASSETS,
  DEFAULT_FOREX_ASSETS,
  DEFAULT_PREDICTION_MARKETS,
  DEFAULT_STOCK_ASSETS,
  executeMaraCommand,
  executeSpotOrStockOrder,
  fetchLiveCandles,
  fetchLiveCryptoTickers,
  fetchLivePolymarkets,
  generateInitialCandles,
  loadAccountState,
  loadLastPrices,
  openPerpPosition,
  placeLimitOrder,
  processMarketTickTriggers,
  saveAccountState,
  saveLastPrices,
  sellPredictionPosition,
  stepAssetPrice,
  stepPredictionMarket,
  type Candle,
  type FeedMode,
  type MaraAccountState,
  type MarketAsset,
  type OrderSide,
  type PositionSide,
  type PredictionMarket,
  type PredictionOutcome
} from '@mara/core';

export interface ToastNotice {
  message: string;
  isError?: boolean;
}

/** The built-in assets at the last price we saw for each. */
function startingAssets(): MarketAsset[] {
  const last = loadLastPrices();
  return [...DEFAULT_CRYPTO_ASSETS, ...DEFAULT_FOREX_ASSETS, ...DEFAULT_STOCK_ASSETS].map((a) => {
    const price = last[a.symbol];
    if (!price) return a;
    const open24h = (a.open24h * price) / a.price;
    return {
      ...a,
      price,
      open24h,
      high24h: Math.max(price, open24h),
      low24h: Math.min(price, open24h)
    };
  });
}

export function useMaraStore() {
  const [account, setAccount] = useState<MaraAccountState>(() => loadAccountState());
  const [feedMode, setFeedMode] = useState<FeedMode>('live');
  const [liveConnected, setLiveConnected] = useState(false);
  // False until the first price check has answered. Nothing trades or triggers before that
  const [ready, setReady] = useState(false);
  const [livePredictions, setLivePredictions] = useState(false);
  const wasLive = useRef(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const [assets, setAssets] = useState<MarketAsset[]>(startingAssets);

  const [predictions, setPredictions] = useState<PredictionMarket[]>(() => [
    ...DEFAULT_PREDICTION_MARKETS
  ]);

  const [candlesBySymbol, setCandlesBySymbol] = useState<Record<string, Candle[]>>(() => {
    const map: Record<string, Candle[]> = {};
    for (const a of assets) {
      map[a.symbol] = generateInitialCandles(a.price, a.volatility);
    }
    return map;
  });

  const toastTimer = useRef<number | null>(null);
  const notify = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Persist account state
  useEffect(() => {
    saveAccountState(account);
  }, [account]);

  const assetsBySymbol = useMemo(() => {
    const map: Record<string, MarketAsset> = {};
    for (const a of assets) map[a.symbol] = a;
    return map;
  }, [assets]);

  const predictionsById = useMemo(() => {
    const map: Record<string, PredictionMarket> = {};
    for (const m of predictions) map[m.id] = m;
    return map;
  }, [predictions]);

  const summary = useMemo(
    () => computeAccountSummary(account, assetsBySymbol, predictionsById),
    [account, assetsBySymbol, predictionsById]
  );

  // Live API poll (crypto + prediction markets)
  useEffect(() => {
    if (feedMode !== 'live') {
      setLiveConnected(false);
      wasLive.current = false;
      setReady(true);
      return;
    }
    let cancelled = false;

    // The chart starts on made-up history. Swap in the real one the first time we go live
    const loadRealCandles = async (updates: Record<string, Partial<MarketAsset>>) => {
      const loaded = await Promise.all(
        DEFAULT_CRYPTO_ASSETS.map(async (a) => {
          const price = updates[a.symbol]?.price ?? a.price;
          const real = a.binanceSymbol ? await fetchLiveCandles(a.binanceSymbol) : null;
          return [a.symbol, real ?? generateInitialCandles(price, a.volatility)] as const;
        })
      );
      if (!cancelled) setCandlesBySymbol((prev) => ({ ...prev, ...Object.fromEntries(loaded) }));
    };

    const syncLive = async () => {
      const cryptoUpdates = await fetchLiveCryptoTickers(DEFAULT_CRYPTO_ASSETS);
      if (cancelled) return;
      if (cryptoUpdates) {
        setLiveConnected(true);
        setAssets((prev) =>
          prev.map((a) => (cryptoUpdates[a.symbol] ? { ...a, ...cryptoUpdates[a.symbol] } : a))
        );
        if (!wasLive.current) {
          wasLive.current = true;
          await loadRealCandles(cryptoUpdates);
        }
      } else {
        setLiveConnected(false);
      }
      if (!cancelled) setReady(true);
    };

    const syncPredictions = async () => {
      const liveMarkets = await fetchLivePolymarkets(10);
      if (!cancelled && liveMarkets && liveMarkets.length > 0) {
        setPredictions(liveMarkets);
        setLivePredictions(true);
      }
    };

    syncLive();
    syncPredictions();
    const id = window.setInterval(syncLive, 6000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [feedMode]);

  // Smooth tick loop for charts, simulated markets, and TP/SL/Liq/Limit triggers
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      setAssets((prevAssets) => {
        const nextAssets = prevAssets.map((a) => {
          // In live mode, keep live crypto synced from API while giving subtle micro-ticks for forex/stocks or offline fallback
          // If a live feed drops, hold the last real price. Inventing moves could close somebody's trade
          if (feedMode === 'live' && wasLive.current && a.assetClass === 'crypto') {
            return a;
          }
          return stepAssetPrice(a);
        });

        const nextMap: Record<string, MarketAsset> = {};
        for (const a of nextAssets) nextMap[a.symbol] = a;

        setCandlesBySymbol((prevCandles) => {
          const updated: Record<string, Candle[]> = {};
          for (const a of nextAssets) {
            updated[a.symbol] = appendTickToCandles(prevCandles[a.symbol] || [], a.price);
          }
          return updated;
        });

        setAccount((prevAcc) => {
          const triggered = processMarketTickTriggers(prevAcc, nextMap);
          return triggered;
        });

        return nextAssets;
      });

      if (!livePredictions) setPredictions((prev) => prev.map((m) => stepPredictionMarket(m)));
    }, 1500);

    return () => window.clearInterval(id);
  }, [feedMode, liveConnected, ready, livePredictions]);

  useEffect(() => {
    if (ready) saveLastPrices(Object.fromEntries(assets.map((a) => [a.symbol, a.price])));
  }, [ready, assets]);

  // Periodic equity curve snapshot
  useEffect(() => {
    const id = window.setInterval(() => {
      setAccount((prev) => {
        const eq = computeAccountSummary(prev, assetsBySymbol, predictionsById).totalEquity;
        const last = prev.equityHistory[prev.equityHistory.length - 1];
        if (last && Math.abs(last.equity - eq) < 0.5 && Date.now() - last.timestamp < 15000) {
          return prev;
        }
        return {
          ...prev,
          equityHistory: [...prev.equityHistory.slice(-119), { timestamp: Date.now(), equity: eq }]
        };
      });
    }, 5000);
    return () => window.clearInterval(id);
  }, [assetsBySymbol, predictionsById]);

  // Trading actions
  const submitSpotOrder = useCallback(
    (symbol: string, side: OrderSide, usdAmount: number) => {
      const asset = assetsBySymbol[symbol];
      if (!asset) return;
      const res = executeSpotOrStockOrder(account, asset, side, usdAmount);
      if (res.error) {
        notify(res.error, true);
        return;
      }
      setAccount(res.state);
      notify(`${side.toUpperCase()} $${usdAmount.toLocaleString()} ${symbol} filled`);
    },
    [account, assetsBySymbol, notify]
  );

  const submitLimitOrder = useCallback(
    (symbol: string, side: OrderSide, targetPrice: number, usdAmount: number) => {
      const asset = assetsBySymbol[symbol];
      if (!asset) return;
      const res = placeLimitOrder(account, asset, side, targetPrice, usdAmount);
      if (res.error) {
        notify(res.error, true);
        return;
      }
      setAccount(res.state);
      notify(`Limit ${side.toUpperCase()} ${symbol} placed @ $${targetPrice}`);
    },
    [account, assetsBySymbol, notify]
  );

  const removeLimitOrder = useCallback(
    (orderId: string) => {
      setAccount((prev) => cancelLimitOrder(prev, orderId));
      notify('Limit order cancelled');
    },
    [notify]
  );

  const submitPerpOrder = useCallback(
    (
      symbol: string,
      side: PositionSide,
      margin: number,
      leverage: number,
      takeProfit?: number,
      stopLoss?: number
    ) => {
      const asset = assetsBySymbol[symbol];
      if (!asset) return;
      const res = openPerpPosition(account, asset, side, margin, leverage, takeProfit, stopLoss);
      if (res.error) {
        notify(res.error, true);
        return;
      }
      setAccount(res.state);
      notify(`Opened ${leverage}x ${side.toUpperCase()} on ${symbol}`);
    },
    [account, assetsBySymbol, notify]
  );

  const closePerp = useCallback(
    (positionId: string) => {
      const pos = account.perpPositions.find((p) => p.id === positionId);
      if (!pos) return;
      const mark = assetsBySymbol[pos.symbol]?.price ?? pos.entryPrice;
      setAccount((prev) => closePerpPosition(prev, positionId, mark, 'CLOSE'));
      notify(`Closed ${pos.symbol} ${pos.side.toUpperCase()} position`);
    },
    [account.perpPositions, assetsBySymbol, notify]
  );

  const buyPrediction = useCallback(
    (marketId: string, outcome: PredictionOutcome, usdAmount: number) => {
      const market = predictionsById[marketId];
      if (!market) return;
      const res = buyPredictionShares(account, market, outcome, usdAmount);
      if (res.error) {
        notify(res.error, true);
        return;
      }
      setAccount(res.state);
      notify(`Bought $${usdAmount.toLocaleString()} of ${outcome} shares`);
    },
    [account, predictionsById, notify]
  );

  const sellPrediction = useCallback(
    (positionId: string) => {
      const pos = account.predictionPositions.find((p) => p.id === positionId);
      if (!pos) return;
      const market = predictionsById[pos.marketId] ?? {
        id: pos.marketId,
        slug: pos.marketId,
        question: pos.question,
        category: 'Markets',
        yesPrice: pos.outcome === 'YES' ? pos.avgPrice : 1 - pos.avgPrice,
        noPrice: pos.outcome === 'NO' ? pos.avgPrice : 1 - pos.avgPrice,
        volume: 0,
        endDate: 'TBD',
        resolved: null
      };
      setAccount((prev: MaraAccountState) => sellPredictionPosition(prev, positionId, market));
      notify(`Closed ${pos.outcome} prediction position`);
    },
    [account.predictionPositions, predictionsById, notify]
  );

  const simulateResolveMarket = useCallback(
    (marketId: string, outcome: PredictionOutcome) => {
      setPredictions((prev) =>
        prev.map((m) =>
          m.id === marketId
            ? {
                ...m,
                resolved: outcome,
                yesPrice: outcome === 'YES' ? 1 : 0,
                noPrice: outcome === 'NO' ? 1 : 0
              }
            : m
        )
      );
      notify(`Simulated resolution: ${outcome}`);
    },
    [notify]
  );

  const runCliCommand = useCallback(
    (cmd: string) => {
      const result = executeMaraCommand(cmd, account, assetsBySymbol, predictionsById);
      if (result.state !== account) {
        setAccount(result.state);
      }
      return result;
    },
    [account, assetsBySymbol, predictionsById]
  );

  const resetAccount = useCallback(
    (startingBalance: number) => {
      setAccount(createInitialAccount(startingBalance, account.accountName));
      notify(`Account reset to $${startingBalance.toLocaleString()}`);
    },
    [account.accountName, notify]
  );

  const restoreAccount = useCallback(
    (nextState: MaraAccountState) => {
      setAccount(nextState);
      notify('Account backup imported');
    },
    [notify]
  );

  return {
    account,
    assets,
    assetsBySymbol,
    predictions,
    predictionsById,
    candlesBySymbol,
    summary,
    feedMode,
    setFeedMode,
    liveConnected,
    livePredictions,
    ready,
    toast,
    submitSpotOrder,
    submitLimitOrder,
    removeLimitOrder,
    submitPerpOrder,
    closePerp,
    buyPrediction,
    sellPrediction,
    simulateResolveMarket,
    runCliCommand,
    resetAccount,
    restoreAccount
  };
}
