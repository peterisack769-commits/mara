import React, { useState } from 'react';
import { calculateLiquidationPrice, type PositionSide } from '@mara/core';

export const RiskLab: React.FC = () => {
  const [accountSize, setAccountSize] = useState(100_000);
  const [riskPct, setRiskPct] = useState(1.5);
  const [entry, setEntry] = useState(94000);
  const [stop, setStop] = useState(91500);
  const [target, setTarget] = useState(101500);
  const [leverage, setLeverage] = useState(10);
  const [side, setSide] = useState<PositionSide>('long');

  const riskUsd = (accountSize * riskPct) / 100;
  const stopDist = Math.abs(entry - stop);
  const stopPct = entry > 0 ? (stopDist / entry) * 100 : 0;
  const rewardDist = Math.abs(target - entry);
  const rrRatio = stopDist > 0 ? rewardDist / stopDist : 0;
  const recommendedNotional = stopPct > 0 ? (riskUsd / stopPct) * 100 : 0;
  const requiredMargin = leverage > 0 ? recommendedNotional / leverage : recommendedNotional;
  const liqPrice = calculateLiquidationPrice(entry, leverage, side);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="panel">
        <div className="panel-header">
          <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
            Mara Risk & Liquidation Lab
          </h1>
          <span className="pill pill-neutral">Interactive Position Sizer</span>
        </div>
        <div
          className="panel-body"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 16
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="segmented">
              <button
                type="button"
                className={side === 'long' ? 'active-up' : ''}
                onClick={() => setSide('long')}
              >
                Long Setup
              </button>
              <button
                type="button"
                className={side === 'short' ? 'active-down' : ''}
                onClick={() => setSide('short')}
              >
                Short Setup
              </button>
            </div>
            <div className="field">
              <div className="field-label">
                <span>Account Equity (USD)</span>
              </div>
              <input
                className="input mono"
                type="number"
                value={accountSize}
                onChange={(e) => setAccountSize(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <div className="field-label">
                <span>Max Risk Per Trade (%)</span>
                <span className="mono">{riskPct}% (${riskUsd.toFixed(0)})</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={10}
                step={0.25}
                value={riskPct}
                onChange={(e) => setRiskPct(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <div className="field-label">
                <span>Leverage ({leverage}x)</span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={leverage}
                onChange={(e) => setLeverage(Number(e.target.value))}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <div className="field-label">
                <span>Entry Price</span>
              </div>
              <input
                className="input mono"
                type="number"
                step="any"
                value={entry}
                onChange={(e) => setEntry(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <div className="field-label">
                <span>Stop Loss Price</span>
              </div>
              <input
                className="input mono"
                type="number"
                step="any"
                value={stop}
                onChange={(e) => setStop(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <div className="field-label">
                <span>Take Profit Target</span>
              </div>
              <input
                className="input mono"
                type="number"
                step="any"
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="summary-rows mono" style={{ justifyContent: 'center', gap: 12 }}>
            <div className="summary-row">
              <span>Risk Budget</span>
              <span className="text-down">${riskUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>
            <div className="summary-row">
              <span>Stop Distance</span>
              <span>{stopPct.toFixed(2)}%</span>
            </div>
            <div className="summary-row">
              <span>Reward : Risk Ratio</span>
              <span className={rrRatio >= 2 ? 'text-up' : ''}>{rrRatio.toFixed(2)} R</span>
            </div>
            <div className="summary-row">
              <span>Recommended Position Size</span>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                ${recommendedNotional.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </div>
            <div className="summary-row">
              <span>Required Margin ({leverage}x)</span>
              <span>${requiredMargin.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>
            <div className="summary-row">
              <span>Est. Liquidation Price</span>
              <span className="text-down">${liqPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
