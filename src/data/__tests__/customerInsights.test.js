import { describe, it, expect } from 'vitest';
import { applyStanding, getCustomerSummary, getLinkedCustomers, TIERS } from '../customerInsights.js';

function scoredTx(over = {}) {
  return {
    id: 'TXN-1',
    customerId: 'C1',
    customerName: 'Test User',
    riskScore: 50,
    riskLevel: 'medium',
    fraudIndicators: ['No active fraud signals'],
    device: 'Device-A',
    ip: '10.0.0.1',
    amount: 1000,
    date: '2024-07-01',
    status: 'pending',
    ...over,
  };
}

describe('applyStanding', () => {
  it('Trusted subtracts 35 points', () => {
    const [tx] = applyStanding([scoredTx({ riskScore: 50 })], { C1: 'trusted' });
    expect(tx.riskScore).toBe(15);
    expect(tx.riskLevel).toBe('low');
    expect(tx.customerTier).toBe('trusted');
  });
  it('Restricted adds 32 points', () => {
    const [tx] = applyStanding([scoredTx({ riskScore: 50 })], { C1: 'restricted' });
    expect(tx.riskScore).toBe(82);
    expect(tx.riskLevel).toBe('high');
  });
  it('Watch adds 12 points', () => {
    const [tx] = applyStanding([scoredTx({ riskScore: 50 })], { C1: 'watch' });
    expect(tx.riskScore).toBe(62);
  });
  it('Normal / unset leaves the score unchanged', () => {
    const [a] = applyStanding([scoredTx({ riskScore: 50 })], { C1: 'normal' });
    expect(a.riskScore).toBe(50);
    const [b] = applyStanding([scoredTx({ riskScore: 50 })], {});
    expect(b.riskScore).toBe(50);
  });
  it('clamps within 0–100', () => {
    const [low] = applyStanding([scoredTx({ riskScore: 10 })], { C1: 'trusted' });
    expect(low.riskScore).toBe(0);
    const [high] = applyStanding([scoredTx({ riskScore: 95 })], { C1: 'restricted' });
    expect(high.riskScore).toBe(100);
  });
  it('exposes the expected tier deltas', () => {
    expect(TIERS.trusted.delta).toBe(-35);
    expect(TIERS.restricted.delta).toBe(32);
  });
  it('a hard blocklist match stays Critical even for a Trusted customer', () => {
    const [tx] = applyStanding([scoredTx({ riskScore: 92, riskLevel: 'critical', watchHit: 'block' })], { C1: 'trusted' });
    expect(tx.riskLevel).toBe('critical');
    expect(tx.riskScore).toBeGreaterThanOrEqual(85);
  });
});

describe('getCustomerSummary', () => {
  it('aggregates a customer\'s transactions', () => {
    const txns = [
      scoredTx({ id: 'a', customerId: 'C1', riskScore: 90, riskLevel: 'critical', amount: 500 }),
      scoredTx({ id: 'b', customerId: 'C1', riskScore: 10, riskLevel: 'low', amount: 1500 }),
      scoredTx({ id: 'c', customerId: 'C2', riskScore: 40, riskLevel: 'medium' }),
    ];
    const s = getCustomerSummary('C1', txns);
    expect(s.count).toBe(2);
    expect(s.flagged).toBe(1);       // one critical
    expect(s.avg).toBe(50);          // (90+10)/2
    expect(s.max).toBe(90);
    expect(s.totalValue).toBe(2000);
  });
});

describe('getLinkedCustomers — fraud ring', () => {
  it('links customers who share a device', () => {
    const txns = [
      scoredTx({ id: 'a', customerId: 'C1', device: 'Fingerprint-X', ip: '1.1.1.1' }),
      scoredTx({ id: 'b', customerId: 'C2', device: 'Fingerprint-X', ip: '2.2.2.2' }),
      scoredTx({ id: 'c', customerId: 'C3', device: 'Other', ip: '3.3.3.3' }),
    ];
    const links = getLinkedCustomers('C1', txns);
    const ids = links.map(l => l.customerId);
    expect(ids).toContain('C2');
    expect(ids).not.toContain('C3');
    expect(links.find(l => l.customerId === 'C2').via[0]).toMatch(/Device/);
  });
});
