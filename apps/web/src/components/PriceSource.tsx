import React from 'react';

/** Says whether a price comes from the real market or is made up for practice. */
export const PriceSource: React.FC<{ live: boolean }> = ({ live }) => (
  <span className={`pill ${live ? 'pill-up' : 'pill-neutral'}`}>{live ? 'Live price' : 'Simulated price'}</span>
);
