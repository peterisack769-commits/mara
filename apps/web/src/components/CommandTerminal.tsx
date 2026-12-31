import React, { useState } from 'react';
import type { CommandResult } from '@mara/core';

interface CommandTerminalProps {
  onRunCommand: (cmd: string) => CommandResult;
}

interface LogEntry {
  text: string;
  kind: 'cmd' | 'out' | 'err';
}

export const CommandTerminal: React.FC<CommandTerminalProps> = ({ onRunCommand }) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [logs, setLogs] = useState<LogEntry[]>([
    { text: 'Mara Command Terminal v1.0 — Multi-Asset Paper Execution CLI', kind: 'out' },
    { text: 'Type "help" to list commands (e.g. "markets forex", "buy BTC 1000", "long ETH 500 20x", "status").', kind: 'out' }
  ]);

  const submit = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (trimmed.toLowerCase() === 'clear') {
      setLogs([]);
      setInput('');
      return;
    }
    const res = onRunCommand(trimmed);
    setLogs((prev) => [
      ...prev,
      { text: `mara> ${trimmed}`, kind: 'cmd' },
      ...res.output.map((line) => ({
        text: line,
        kind: (res.isError ? 'err' : 'out') as 'out' | 'err'
      }))
    ]);
    setHistory((prev) => [trimmed, ...prev.slice(0, 49)]);
    setHistIdx(-1);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      submit(input);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIdx = Math.min(history.length - 1, histIdx + 1);
      if (nextIdx >= 0 && history[nextIdx]) {
        setHistIdx(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIdx = histIdx - 1;
      if (nextIdx >= 0 && history[nextIdx]) {
        setHistIdx(nextIdx);
        setInput(history[nextIdx]);
      } else {
        setHistIdx(-1);
        setInput('');
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel">
        <div className="panel-header" style={{ flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Mara Command Terminal</h1>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['status', 'markets crypto', 'markets forex', 'buy BTC 1000', 'long SOL 500 10x', 'help'].map(
              (preset) => (
                <button
                  key={preset}
                  type="button"
                  className="btn btn-sm mono"
                  onClick={() => submit(preset)}
                >
                  {preset}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      <div className="cli-console">
        <div className="cli-output">
          {logs.map((entry, idx) => (
            <div
              key={idx}
              className="cli-line"
              style={{
                color:
                  entry.kind === 'cmd'
                    ? '#f0b90b'
                    : entry.kind === 'err'
                    ? '#f6465d'
                    : '#d7e2f0'
              }}
            >
              {entry.text}
            </div>
          ))}
        </div>
        <div className="cli-input-row">
          <span style={{ color: '#f0b90b', fontWeight: 700 }}>mara&gt;</span>
          <input
            className="cli-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter command (e.g. buy EUR/USD 2500, long BTC 1000 10x, status)..."
            autoFocus
          />
          <button type="button" className="btn btn-sm btn-accent" onClick={() => submit(input)}>
            Run
          </button>
        </div>
      </div>
    </div>
  );
};
