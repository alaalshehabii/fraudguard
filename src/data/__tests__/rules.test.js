import { describe, it, expect } from 'vitest';
import {
  riskLevelFromScore, evaluateTransaction, evaluateAll, recommend, explainIndicators, RULES,
} from '../rules.js';

// A baseline "clean" transaction that triggers no rules.
function cleanTx(over = {}) {
  return {
    id: 'TXN-TEST',
    customerId: 'C999',
    amount: 100,
    currency: 'BHD',
    country: 'Bahrain',
    merchant: 'Local Shop',
    category: 'Retail',
    device: 'iPhone 14 Pro',
    ip: '192.168.1.1',
    date: '2024-07-01T12:00:00Z', // midday UTC → not off-hours
    fraudIndicators: [],
    ...over,
  };
}

describe('riskLevelFromScore — band boundaries', () => {
  it('maps scores to the correct band', () => {
    expect(riskLevelFromScore(0)).toBe('low');
    expect(riskLevelFromScore(39)).toBe('low');
    expect(riskLevelFromScore(40)).toBe('medium');
    expect(riskLevelFromScore(64)).toBe('medium');
    expect(riskLevelFromScore(65)).toBe('high');
    expect(riskLevelFromScore(84)).toBe('high');
    expect(riskLevelFromScore(85)).toBe('critical');
    expect(riskLevelFromScore(100)).toBe('critical');
  });
});

describe('evaluateTransaction — scoring', () => {
  it('a clean transaction triggers no rules and scores 0 (low)', () => {
    const { score, level, triggered } = evaluateTransaction(cleanTx(), RULES);
    expect(score).toBe(0);
    expect(level).toBe('low');
    expect(triggered).toHaveLength(0);
  });

  it('a single large transfer scores exactly its weight (25 → low)', () => {
    const { score, level, triggered } = evaluateTransaction(cleanTx({ amount: 6000 }), RULES);
    expect(score).toBe(25);
    expect(level).toBe('low');
    expect(triggered.map(r => r.name)).toEqual(['Large transfer']);
  });

  it('sums the weights of every triggered rule', () => {
    // Russia (30) + Burner Phone device (22) + USD cross-border (15) + amount 6000 (25) = 92
    const tx = cleanTx({ country: 'Russia', device: 'Burner Phone', currency: 'USD', amount: 6000 });
    const { score, level } = evaluateTransaction(tx, RULES);
    expect(score).toBe(92);
    expect(level).toBe('critical');
  });

  it('caps the score at 100 when many rules fire', () => {
    const tx = cleanTx({
      country: 'Russia',
      amount: 9500,               // structuring (28) + large transfer (25)
      currency: 'USD',            // cross-border (15)
      device: 'Unknown Device',   // new device (22)
      category: 'Crypto Exchange',// crypto (20)
      ip: '45.33.32.156',         // suspicious ip (18)
      date: '2024-07-01T03:00:00Z', // off-hours (12)
      fraudIndicators: ['rapid succession'], // velocity (24)
    });
    const { score, level } = evaluateTransaction(tx, RULES);
    expect(score).toBe(100);
    expect(level).toBe('critical');
  });

  it('respects disabled rules', () => {
    const disabled = RULES.map(r => r.name === 'Large transfer' ? { ...r, enabled: false } : r);
    const { score } = evaluateTransaction(cleanTx({ amount: 6000 }), disabled);
    expect(score).toBe(0);
  });
});

describe('evaluateAll — decoration', () => {
  it('returns effective score, level, indicators, and a recommendation', () => {
    const [tx] = evaluateAll([cleanTx({ amount: 6000 })], RULES);
    expect(tx.riskScore).toBe(25);
    expect(tx.riskLevel).toBe('low');
    expect(tx.fraudIndicators).toContain('Large transfer');
    expect(typeof tx.recommendedAction).toBe('string');
  });
});

describe('recommend & explainIndicators', () => {
  it('recommends the right action per band', () => {
    expect(recommend('critical')).toMatch(/block/i);
    expect(recommend('low')).toMatch(/no immediate action|monitoring/i);
  });
  it('explains a clean transaction as low risk', () => {
    expect(explainIndicators(['No active fraud signals'], 'low')).toMatch(/low risk/i);
  });
  it('explains fired indicators with the band', () => {
    expect(explainIndicators(['Large transfer'], 'high')).toMatch(/HIGH risk/);
  });
});
