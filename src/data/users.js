/**
 * Hardcoded staff accounts for the FraudGuard fraud-operations team,
 * based at the bank's Manama headquarters.
 * In a real app these would live behind an auth API.
 */
export const USERS = [
  {
    id: 1,
    username: 'analyst',
    password: 'Analyst123',
    role: 'analyst',
    name: 'Noor Al-Ansari',
    email: 'noor.alansari@fraudguard.bh',
    avatar: 'NA',
    department: 'Fraud Analysis',
  },
  {
    id: 3,
    username: 'admin',
    password: 'Admin123',
    role: 'admin',
    name: 'Layla Hassan',
    email: 'layla.hassan@fraudguard.bh',
    avatar: 'LH',
    department: 'System Administration',
  },
];
