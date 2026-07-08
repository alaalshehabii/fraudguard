import { describe, it, expect } from 'vitest';
import { watchlistMatches, applyWatchlist, countWatchlistMatches } from '../watchlist.js';

// A minimal already-scored transaction (as produced by evaluateAll).
function scoredTx(over = {}) {
  return {
    id: 'TXN-1',
    customerId: 'C1',
    customerName: 'Test User',
    iban: 'BH29 BMAG 1299 1234 56',
    device: 'iPhone 14 Pro',
    ip: '45.33.32.156',
    country: 'Nigeria',
    merchant: 'Shop',
    riskScore: 30,
    riskLevel: 'low',
    fraudIndicators: ['No active fraud signals'],
    ...over,
  };
}

describe('watchlistMatches', () => {
  it('matches a country case-insensitively', () => {
    expect(watchlistMatches({ active: true, kind: 'country', value: 'nigeria' }, scoredTx())).toBe(true);
  });
  it('matches an IP exactly', () => {
    expect(watchlistMatches({ active: true, kind: 'ip', value: '45.33.32.156' }, scoredTx())).toBe(true);
    expect(watchlistMatches({ active: true, kind: 'ip', value: '1.2.3.4' }, scoredTx())).toBe(false);
  });
  it('matches an IBAN ignoring spaces', () => {
    expect(watchlistMatches({ active: true, kind: 'iban', value: 'BH29BMAG12991234' }, scoredTx())).toBe(true);
  });
  it('ignores inactive entries', () => {
    expect(watchlistMatches({ active: false, kind: 'country', value: 'Nigeria' }, scoredTx())).toBe(false);
  });
});

describe('applyWatchlist', () => {
  it('a block entry forces the transaction to Critical', () => {
    const [tx] = applyWatchlist([scoredTx()], [
      { id: 'w1', active: true, kind: 'country', value: 'Nigeria', severity: 'block' },
    ]);
    expect(tx.riskLevel).toBe('critical');
    expect(tx.riskScore).toBeGreaterThanOrEqual(85);
    expect(tx.fraudIndicators).toContain('Blocklisted');
    expect(tx.watchHit).toBe('block');
  });

  it('a watch entry adds 20 points and a Watchlisted flag', () => {
    const [tx] = applyWatchlist([scoredTx({ riskScore: 30 })], [
      { id: 'w2', active: true, kind: 'country', value: 'Nigeria', severity: 'watch' },
    ]);
    expect(tx.riskScore).toBe(50);
    expect(tx.riskLevel).toBe('medium');
    expect(tx.fraudIndicators).toContain('Watchlisted');
    expect(tx.watchHit).toBe('watch');
  });

  it('leaves non-matching transactions untouched', () => {
    const input = scoredTx({ country: 'Bahrain' });
    const [tx] = applyWatchlist([input], [
      { id: 'w3', active: true, kind: 'country', value: 'Nigeria', severity: 'block' },
    ]);
    expect(tx.riskScore).toBe(30);
    expect(tx.riskLevel).toBe('low');
  });
});

describe('countWatchlistMatches', () => {
  it('counts how many transactions an entry matches', () => {
    const txns = [scoredTx({ id: 'a', country: 'Nigeria' }), scoredTx({ id: 'b', country: 'Bahrain' })];
    expect(countWatchlistMatches({ kind: 'country', value: 'Nigeria' }, txns)).toBe(1);
  });
});
