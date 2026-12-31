import React, { useEffect, useRef } from 'react';
import type { Candle, PerpPosition } from '@mara/core';

interface CandlestickChartProps {
  candles: Candle[];
  symbol: string;
  activePositions?: PerpPosition[];
}

export function formatPrice(price: number): string {
  if (!Number.isFinite(price)) return '0.00';
  if (price >= 1000) return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (price >= 1) return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  if (price >= 0.01) return price.toFixed(4);
  return price.toFixed(7);
}

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  candles,
  symbol,
  activePositions = []
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || candles.length === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(200, Math.floor(rect.height));

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const styles = getComputedStyle(document.documentElement);
    const upColor = styles.getPropertyValue('--up').trim() || '#00c087';
    const downColor = styles.getPropertyValue('--down').trim() || '#f6465d';
    const borderColor = styles.getPropertyValue('--border-subtle').trim() || '#232b36';
    const mutedColor = styles.getPropertyValue('--text-muted').trim() || '#6b7687';
    const accentColor = styles.getPropertyValue('--accent').trim() || '#f0b90b';

    const padRight = 72;
    const padTop = 14;
    const padBottom = 24;
    const plotW = width - padRight;
    const plotH = height - padTop - padBottom;

    const visible = candles.slice(-70);
    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of visible) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
    }
    const range = Math.max(maxP - minP, maxP * 0.002);
    minP -= range * 0.08;
    maxP += range * 0.08;

    const yFor = (p: number) => padTop + ((maxP - p) / (maxP - minP)) * plotH;

    // Subtle horizontal price levels
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = mutedColor;
    ctx.textAlign = 'left';

    const gridSteps = 5;
    for (let i = 0; i <= gridSteps; i++) {
      const p = maxP - ((maxP - minP) * i) / gridSteps;
      const y = Math.round(yFor(p)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();
      ctx.fillText(formatPrice(p), plotW + 6, y + 4);
    }

    // Candles
    const step = plotW / visible.length;
    const bodyW = Math.max(3, Math.floor(step * 0.64));

    visible.forEach((c, idx) => {
      const x = idx * step + step * 0.5;
      const isUp = c.close >= c.open;
      const color = isUp ? upColor : downColor;

      // Wick
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x, yFor(c.high));
      ctx.lineTo(x, yFor(c.low));
      ctx.stroke();

      // Body
      const top = yFor(Math.max(c.open, c.close));
      const bot = yFor(Math.min(c.open, c.close));
      const bh = Math.max(1.5, bot - top);
      ctx.fillStyle = color;
      ctx.fillRect(x - bodyW / 2, top, bodyW, bh);
    });

    // Active position entry / liq markers
    for (const pos of activePositions) {
      if (pos.symbol !== symbol) continue;
      const drawLine = (price: number, color: string, label: string) => {
        if (price < minP || price > maxP) return;
        const y = Math.round(yFor(price)) + 0.5;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotW, y);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = color;
        ctx.fillText(label, 6, y - 4);
      };
      drawLine(pos.entryPrice, accentColor, `${pos.side.toUpperCase()} ${pos.leverage}x Entry`);
      drawLine(pos.liquidationPrice, downColor, 'LIQ');
      if (pos.takeProfit) drawLine(pos.takeProfit, upColor, 'TP');
      if (pos.stopLoss) drawLine(pos.stopLoss, downColor, 'SL');
    }

    // Current price dashed line & badge
    const last = visible[visible.length - 1];
    const lastY = yFor(last.close);
    const lastColor = last.close >= last.open ? upColor : downColor;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = lastColor;
    ctx.beginPath();
    ctx.moveTo(0, lastY);
    ctx.lineTo(plotW, lastY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = lastColor;
    ctx.fillRect(plotW + 2, lastY - 9, padRight - 4, 18);
    ctx.fillStyle = '#0b0e11';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillText(formatPrice(last.close), plotW + 6, lastY + 3.5);
  }, [candles, symbol, activePositions]);

  return (
    <div className="chart-canvas-wrap">
      <canvas ref={canvasRef} className="chart-canvas" aria-label={`${symbol} price chart`} />
    </div>
  );
};
