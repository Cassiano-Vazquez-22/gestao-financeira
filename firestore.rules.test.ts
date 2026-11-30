/**
 * Security TDD Specification for Gestão Orçamentária de Casal (`firestore.rules`)
 * Verifies that all "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

const AUTHORIZED_EMAIL = 'cassianovazquez@gmail.com';
const OUTSIDER_EMAIL = 'intruso@example.com';

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    name: '1. Unauthenticated Write to /gastos',
    operation: 'create',
    path: '/gastos/doc_1',
    auth: null,
    payload: {
      ownerId: 'user_a',
      allowedEmails: [AUTHORIZED_EMAIL],
      categoria: 'Gasolina',
      descricao: 'Posto',
      valor: 100,
      autor: 'Legends',
      data: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unauthorized Verified Email Write to /gastos',
    operation: 'create',
    path: '/gastos/doc_2',
    auth: { uid: 'outsider', email: OUTSIDER_EMAIL, email_verified: true },
    payload: {
      ownerId: 'outsider',
      allowedEmails: [OUTSIDER_EMAIL],
      categoria: 'Gasolina',
      descricao: 'Posto',
      valor: 100,
      autor: 'Legends',
      data: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified Email Spoofing Attack',
    operation: 'create',
    path: '/gastos/doc_3',
    auth: { uid: 'spoof', email: AUTHORIZED_EMAIL, email_verified: false },
    payload: {
      ownerId: 'spoof',
      allowedEmails: [AUTHORIZED_EMAIL],
      categoria: 'Gasolina',
      descricao: 'Posto',
      valor: 100,
      autor: 'Legends',
      data: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Identity Spoofing on ownerId',
    operation: 'create',
    path: '/gastos/doc_4',
    auth: { uid: 'user_a', email: AUTHORIZED_EMAIL, email_verified: true },
    payload: {
      ownerId: 'other_uid',
      allowedEmails: [AUTHORIZED_EMAIL],
      categoria: 'Gasolina',
      descricao: 'Posto',
      valor: 100,
      autor: 'Legends',
      data: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow Field Injection on /gastos',
    operation: 'create',
    path: '/gastos/doc_5',
    auth: { uid: 'user_a', email: AUTHORIZED_EMAIL, email_verified: true },
    payload: {
      ownerId: 'user_a',
      allowedEmails: [AUTHORIZED_EMAIL],
      categoria: 'Gasolina',
      descricao: 'Posto',
      valor: 100,
      autor: 'Legends',
      data: 'SERVER_TIMESTAMP',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Client-Spoofed Timestamp on /gastos',
    operation: 'create',
    path: '/gastos/doc_6',
    auth: { uid: 'user_a', email: AUTHORIZED_EMAIL, email_verified: true },
    payload: {
      ownerId: 'user_a',
      allowedEmails: [AUTHORIZED_EMAIL],
      categoria: 'Gasolina',
      descricao: 'Posto',
      valor: 100,
      autor: 'Legends',
      data: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. AllowedEmails Array Poisoning (Unauthorized Email)',
    operation: 'create',
    path: '/gastos/doc_7',
    auth: { uid: 'user_a', email: AUTHORIZED_EMAIL, email_verified: true },
    payload: {
      ownerId: 'user_a',
      allowedEmails: [AUTHORIZED_EMAIL, OUTSIDER_EMAIL],
      categoria: 'Gasolina',
      descricao: 'Posto',
      valor: 100,
      autor: 'Legends',
      data: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Invalid Category Enum',
    operation: 'create',
    path: '/gastos/doc_8',
    auth: { uid: 'user_a', email: AUTHORIZED_EMAIL, email_verified: true },
    payload: {
      ownerId: 'user_a',
      allowedEmails: [AUTHORIZED_EMAIL],
      categoria: 'Crypto',
      descricao: 'Compra',
      valor: 100,
      autor: 'Legends',
      data: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Description Resource Exhaustion (> 160 chars)',
    operation: 'create',
    path: '/gastos/doc_9',
    auth: { uid: 'user_a', email: AUTHORIZED_EMAIL, email_verified: true },
    payload: {
      ownerId: 'user_a',
      allowedEmails: [AUTHORIZED_EMAIL],
      categoria: 'Lanche',
      descricao: 'A'.repeat(200),
      valor: 30,
      autor: 'Ambos',
      data: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Negative Salary Value on /configuracoes/casal_metas',
    operation: 'update',
    path: '/configuracoes/casal_metas',
    auth: { uid: 'user_a', email: AUTHORIZED_EMAIL, email_verified: true },
    payload: {
      updatedBy: 'user_a',
      Gasolina: 400,
      Transporte: 150,
      'Alimentação': 1200,
      Lanche: 200,
      Entretenimento: 300,
      Contas: 300,
      salarioLegends: -500,
      salarioNandaii: 3000,
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Arbitrary Config Document Hijack',
    operation: 'create',
    path: '/configuracoes/arbitrary_id',
    auth: { uid: 'user_a', email: AUTHORIZED_EMAIL, email_verified: true },
    payload: {
      updatedBy: 'user_a',
      Gasolina: 400,
      Transporte: 150,
      'Alimentação': 1200,
      Lanche: 200,
      Entretenimento: 300,
      Contas: 300,
      salarioLegends: 4000,
      salarioNandaii: 3500,
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Blanket List on /configuracoes',
    operation: 'list',
    path: '/configuracoes',
    auth: { uid: 'user_a', email: AUTHORIZED_EMAIL, email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
