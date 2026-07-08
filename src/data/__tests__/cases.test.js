import { describe, it, expect } from 'vitest';
import { seedCaseFields, slaInfo, computeCaseMetrics, OUTCOMES, SLA_HOURS } from '../cases.js';

const HOUR = 3600000;

describe('constants', () => {
  it('maps outcomes to a transaction status', () => {
    expect(OUTCOMES.confirmed_fraud.maps).toBe('rejected');
    expect(OUTCOMES.false_positive.maps).toBe('approved');
    expect(OUTCOMES.legitimate.maps).toBe('approved');
  });
  it('has an SLA target per risk level', () => {
    expect(SLA_HOURS.critical).toBe(4);
    expect(SLA_HOURS.low).toBe(48);
  });
});

describe('seedCaseFields', () => {
  it('a pending transaction becomes an unassigned open case', () => {
    const f = seedCaseFields({ id: 'TXN-00007', status: 'pending', date: '2024-07-01' });
    expect(f.workState).toBe('unassigned');
    expect(f.resolution).toBeNull();
  });
  it('an approved transaction carries a legitimate resolution', () => {
    const f = seedCaseFields({ id: 'TXN-00008', status: 'approved', date: '2024-07-01', reviewedBy: 'Noor' });
    expect(f.workState).toBe('resolved');
    expect(f.resolution.outcome).toBe('legitimate');
  });
  it('a rejected transaction carries a confirmed_fraud resolution', () => {
    const f = seedCaseFields({ id: 'TXN-00009', status: 'rejected', date: '2024-07-01', reviewedBy: 'Noor' });
    expect(f.resolution.outcome).toBe('confirmed_fraud');
  });
});

describe('slaInfo', () => {
  const now = Date.now();
  it('flags an overdue critical case as breached', () => {
    const tx = { riskLevel: 'critical', workState: 'assigned', caseCreatedAt: new Date(now - 10 * HOUR).toISOString() };
    const info = slaInfo(tx, now);
    expect(info.state).toBe('breached'); // critical SLA is 4h, aged 10h
    expect(info.ageHrs).toBe(10);
  });
  it('flags a fresh case as on time', () => {
    const tx = { riskLevel: 'low', workState: 'assigned', caseCreatedAt: new Date(now - 1 * HOUR).toISOString() };
    expect(slaInfo(tx, now).state).toBe('ontime'); // low SLA is 48h
  });
  it('reports resolved cases as resolved', () => {
    const tx = { riskLevel: 'high', workState: 'resolved', caseCreatedAt: new Date(now - 100 * HOUR).toISOString() };
    expect(slaInfo(tx, now).state).toBe('resolved');
  });
});

describe('computeCaseMetrics', () => {
  const now = Date.now();
  const txns = [
    { workState: 'resolved', amount: 5000, resolution: { outcome: 'confirmed_fraud', resolvedAt: new Date(now).toISOString() }, caseCreatedAt: new Date(now - 3 * HOUR).toISOString() },
    { workState: 'resolved', amount: 200,  resolution: { outcome: 'false_positive', resolvedAt: new Date(now).toISOString() }, caseCreatedAt: new Date(now - 1 * HOUR).toISOString() },
    { workState: 'resolved', amount: 999,  resolution: { outcome: 'legitimate', resolvedAt: new Date(now).toISOString() }, caseCreatedAt: new Date(now - 2 * HOUR).toISOString() },
    { workState: 'assigned', riskLevel: 'critical', amount: 0, caseCreatedAt: new Date(now - 10 * HOUR).toISOString() },
  ];
  it('computes resolved, open, fraud value, and false-positive rate', () => {
    const m = computeCaseMetrics(txns, now);
    expect(m.resolved).toBe(3);
    expect(m.open).toBe(1);
    expect(m.fraudCount).toBe(1);
    expect(m.fraudValue).toBe(5000);
    expect(m.fpRate).toBe(33);      // 1 of 3 resolved
    expect(m.breached).toBe(1);     // the aged critical case
  });
});
