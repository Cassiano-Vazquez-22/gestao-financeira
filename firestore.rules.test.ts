/**
 * Security Rules Specification Tests (Dirty Dozen Adversarial Payloads)
 * Verifies that all 12 invalid payloads are rejected by firestore.rules.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Unauthenticated gasto create',
    auth: null,
    path: '/gastos/gasto1',
    operation: 'create',
    payload: { ownerId: 'u1', categoria: 'Gasolina', descricao: 'Posto', valor: 100, autor: 'Legends', data: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '2. Unverified email gasto create',
    auth: { uid: 'u1', token: { email_verified: false } },
    path: '/gastos/gasto2',
    operation: 'create',
    payload: { ownerId: 'u1', categoria: 'Gasolina', descricao: 'Posto', valor: 100, autor: 'Legends', data: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '3. Identity spoofing ownerId mismatch',
    auth: { uid: 'u1', token: { email_verified: true } },
    path: '/gastos/gasto3',
    operation: 'create',
    payload: { ownerId: 'victim', categoria: 'Gasolina', descricao: 'Posto', valor: 100, autor: 'Legends', data: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '4. Shadow field injection on gasto',
    auth: { uid: 'u1', token: { email_verified: true } },
    path: '/gastos/gasto4',
    operation: 'create',
    payload: { ownerId: 'u1', categoria: 'Gasolina', descricao: 'Posto', valor: 100, autor: 'Legends', data: 'SERVER_TIME', isAdmin: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '5. Client-forged timestamp on gasto create',
    auth: { uid: 'u1', token: { email_verified: true } },
    path: '/gastos/gasto5',
    operation: 'create',
    payload: { ownerId: 'u1', categoria: 'Gasolina', descricao: 'Posto', valor: 100, autor: 'Legends', data: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '6. Invalid category enum',
    auth: { uid: 'u1', token: { email_verified: true } },
    path: '/gastos/gasto6',
    operation: 'create',
    payload: { ownerId: 'u1', categoria: 'Invalida', descricao: 'Posto', valor: 100, autor: 'Legends', data: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '7. Oversized description (>160 chars)',
    auth: { uid: 'u1', token: { email_verified: true } },
    path: '/gastos/gasto7',
    operation: 'create',
    payload: { ownerId: 'u1', categoria: 'Gasolina', descricao: 'x'.repeat(200), valor: 100, autor: 'Legends', data: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '8. Negative valor',
    auth: { uid: 'u1', token: { email_verified: true } },
    path: '/gastos/gasto8',
    operation: 'create',
    payload: { ownerId: 'u1', categoria: 'Gasolina', descricao: 'Posto', valor: -50, autor: 'Legends', data: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '9. Poisoned document ID',
    auth: { uid: 'u1', token: { email_verified: true } },
    path: `/gastos/${'a'.repeat(150)}`,
    operation: 'create',
    payload: { ownerId: 'u1', categoria: 'Gasolina', descricao: 'Posto', valor: 50, autor: 'Legends', data: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '10. Cross-user configuracoes write',
    auth: { uid: 'attacker', token: { email_verified: true } },
    path: '/configuracoes/victim',
    operation: 'create',
    payload: { ownerId: 'victim', Gasolina: 400, Transporte: 150, 'Alimentação': 1200, Lanche: 200, Entretenimento: 300, Contas: 300, updatedAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '11. Shadow field injection on configuracoes',
    auth: { uid: 'u1', token: { email_verified: true } },
    path: '/configuracoes/u1',
    operation: 'update',
    payload: { ownerId: 'u1', Gasolina: 500, Transporte: 150, 'Alimentação': 1200, Lanche: 200, Entretenimento: 300, Contas: 300, updatedAt: 'SERVER_TIME', role: 'admin' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '12. Unauthorized list on configuracoes',
    auth: { uid: 'u1', token: { email_verified: true } },
    path: '/configuracoes',
    operation: 'list',
    payload: null,
    expected: 'PERMISSION_DENIED'
  }
];
