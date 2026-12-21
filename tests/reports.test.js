import { describe, it, expect } from 'vitest';
import { lowStockReport, inventorySummary, categoryBreakdown } from '../src/reports.js';

const inventory = {
  products: [
    { id: 'a', sku: 'A', name: 'Item A', category: 'tools', quantity: 0, price: 10, threshold: 10 },
    { id: 'b', sku: 'B', name: 'Item B', category: 'tools', quantity: 2, price: 20, threshold: 10 },
    { id: 'c', sku: 'C', name: 'Item C', category: 'office', quantity: 6, price: 5, threshold: 10 },
    { id: 'd', sku: 'D', name: 'Item D', category: 'office', quantity: 9, price: 4, threshold: 10 },
    { id: 'e', sku: 'E', name: 'Item E', category: 'office', quantity: 50, price: 2, threshold: 10 }
  ]
};

describe('reports', () => {
  it('classifies low stock severities and orders them by urgency', () => {
    const report = lowStockReport(inventory);
    expect(report.totalFlagged).toBe(4);
    expect(report.outOfStockCount).toBe(1);
    expect(report.criticalCount).toBe(1);
    expect(report.warningCount).toBe(1);
    expect(report.items.map((i) => i.severity)).toEqual(['out', 'critical', 'warning', 'low']);
    expect(report.estimatedRestockCost).toBeGreaterThan(0);
    expect(report.estimatedRestockCostFormatted.startsWith('$')).toBe(true);
  });

  it('supports overriding threshold and filtering by category', () => {
    const report = lowStockReport(inventory, 5, { category: 'tools' });
    expect(report.totalFlagged).toBe(2);
    expect(report.items.every((i) => i.category === 'tools')).toBe(true);
  });

  it('computes inventory summary totals and category breakdown', () => {
    const summary = inventorySummary(inventory);
    expect(summary.totalProducts).toBe(5);
    expect(summary.totalUnits).toBe(67);
    expect(summary.totalValue).toBe(206);
    expect(summary.lowStockCount).toBe(4);
    expect(summary.outOfStockCount).toBe(1);
    expect(summary.highestValueItem.id).toBe('e');
    expect(summary.categories.tools.count).toBe(2);
    expect(summary.categories.office.count).toBe(3);
  });

  it('sorts category breakdown by value descending', () => {
    const breakdown = categoryBreakdown(inventory);
    expect(breakdown[0].category).toBe('office');
    expect(breakdown[1].category).toBe('tools');
  });
});
