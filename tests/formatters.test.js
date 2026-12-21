import { describe, it, expect } from 'vitest';
import {
  formatProductRow,
  formatProductTable,
  formatSummaryText,
  formatLowStockText
} from '../src/formatters.js';

const sampleProducts = [
  { id: 'kb-1', sku: 'KB-1', name: 'Keyboard, RGB', category: 'peripherals', quantity: 25, price: 79.5, threshold: 10, supplier: 'Acme, Inc' },
  { id: 'ms-1', sku: 'MS-1', name: 'Mouse', category: 'peripherals', quantity: 3, price: 19.99, threshold: 10 },
  { id: 'hd-1', sku: 'HD-1', name: 'Headset', category: 'audio', quantity: 0, price: 49, threshold: 5 }
];

describe('formatters', () => {
  it('marks OK, LOW, and OUT status in product rows', () => {
    expect(formatProductRow(sampleProducts[0])).toContain('OK');
    expect(formatProductRow(sampleProducts[1])).toContain('LOW');
    expect(formatProductRow(sampleProducts[2])).toContain('OUT');
  });

  it('formats table, compact, json, and csv outputs', () => {
    const table = formatProductTable(sampleProducts);
    expect(table).toContain('ID');
    expect(table).toContain('Keyboard, RGB');

    const compact = formatProductTable(sampleProducts, { compact: true });
    expect(compact).toContain('[LOW]');
    expect(compact).toContain('[OUT]');

    const json = formatProductTable(sampleProducts, { format: 'json' });
    expect(JSON.parse(json)).toHaveLength(3);

    const csv = formatProductTable(sampleProducts, { format: 'csv' });
    expect(csv).toContain('"Keyboard, RGB"');
    expect(csv).toContain('"Acme, Inc"');
  });

  it('handles empty lists for each format', () => {
    expect(formatProductTable([])).toBe('No products found.');
    expect(formatProductTable([], { format: 'json' })).toBe('[]');
    expect(formatProductTable([], { format: 'csv' })).toContain('id,sku,name');
  });

  it('formats summary and low stock text reports', () => {
    const summaryText = formatSummaryText({
      totalProducts: 2,
      totalUnits: 15,
      totalValue: 120.5,
      lowStockCount: 1,
      outOfStockCount: 0,
      categories: { tools: { count: 2, units: 15, value: 120.5 } }
    });
    expect(summaryText).toContain('$120.50');
    expect(summaryText).toContain('tools');

    expect(formatLowStockText({ items: [] })).toContain('sufficiently stocked');
    const reportText = formatLowStockText({
      threshold: 10,
      totalFlagged: 1,
      estimatedRestockCost: 45,
      items: [
        {
          id: 'ms-1',
          name: 'Mouse',
          quantity: 3,
          effectiveThreshold: 10,
          severity: 'critical',
          suggestedReorder: 12
        }
      ]
    });
    expect(reportText).toContain('[CRITICAL]');
    expect(reportText).toContain('$45.00');
  });
});
