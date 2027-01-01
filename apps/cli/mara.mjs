#!/usr/bin/env node
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  createInitialAccount,
  DEFAULT_CRYPTO_ASSETS,
  DEFAULT_FOREX_ASSETS,
  DEFAULT_PREDICTION_MARKETS,
  DEFAULT_STOCK_ASSETS,
  executeMaraCommand,
  fetchLiveCryptoTickers
} from '@mara/core';

const STATE_FILE = path.join(os.homedir(), '.mara-cli-state.json');

function loadCliState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    }
  } catch {
    // fallback to fresh state
  }
  return createInitialAccount(100_000, 'Mara CLI');
}

function saveCliState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

async function main() {
  const args = process.argv.slice(2).join(' ').trim() || 'help';
  const assets = [...DEFAULT_CRYPTO_ASSETS, ...DEFAULT_FOREX_ASSETS, ...DEFAULT_STOCK_ASSETS];

  const live = await fetchLiveCryptoTickers(DEFAULT_CRYPTO_ASSETS);
  const assetsBySymbol = {};
  for (const a of assets) {
    assetsBySymbol[a.symbol] = live && live[a.symbol] ? { ...a, ...live[a.symbol] } : a;
  }

  const predictionsById = {};
  for (const m of DEFAULT_PREDICTION_MARKETS) {
    predictionsById[m.id] = m;
  }

  console.log(live ? 'Crypto: live prices. Forex and stocks: simulated.' : 'Prices are simulated: no connection to the live feed.');
  const state = loadCliState();
  const result = executeMaraCommand(args, state, assetsBySymbol, predictionsById);
  if (result.state !== state) {
    saveCliState(result.state);
  }
  for (const line of result.output) {
    console.log(line);
  }
  if (result.isError) process.exit(1);
}

main();
