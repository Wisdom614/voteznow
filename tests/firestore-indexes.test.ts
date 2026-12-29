import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type IndexField = {
  fieldPath: string;
  order: 'ASCENDING' | 'DESCENDING';
};

type IndexDefinition = {
  collectionGroup: string;
  queryScope: 'COLLECTION' | 'COLLECTION_GROUP';
  fields: IndexField[];
};

const EXPECTED_INDEXES: IndexDefinition[] = [
  {
    collectionGroup: 'events',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'organizerId', order: 'ASCENDING' },
      { fieldPath: 'updatedAt', order: 'DESCENDING' },
    ],
  },
  {
    collectionGroup: 'votes',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'eventId', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ],
  },
  {
    collectionGroup: 'votes',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'eventId', order: 'ASCENDING' },
      { fieldPath: 'contestantId', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ],
  },
  {
    collectionGroup: 'commissionLedger',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'organizerId', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ],
  },
  {
    collectionGroup: 'commissionLedger',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'eventId', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ],
  },
  {
    collectionGroup: 'payoutRequests',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'organizerId', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ],
  },
  {
    collectionGroup: 'paymentTransactions',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'eventId', order: 'ASCENDING' },
      { fieldPath: 'status', order: 'ASCENDING' },
    ],
  },
  {
    collectionGroup: 'paymentTransactions',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'eventId', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ],
  },
];

describe('firestore.indexes.json', () => {
  it('defines all 8 required composite indexes for Standard Edition queries', () => {
    const filePath = resolve(process.cwd(), 'firestore.indexes.json');
    const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as {
      indexes?: IndexDefinition[];
      fieldOverrides?: unknown[];
    };

    expect(Array.isArray(parsed.indexes)).toBe(true);
    expect(Array.isArray(parsed.fieldOverrides)).toBe(true);
    expect(parsed.indexes).toHaveLength(EXPECTED_INDEXES.length);

    for (const expected of EXPECTED_INDEXES) {
      expect(parsed.indexes).toContainEqual(expected);
    }
  });
});
