import { describe, it, expect } from 'vitest';
import { searchProducts, filterByCategory, findDuplicates } from '../src/search.js';

const sampleInventory = {
  products: [
    {
      id: 'kb-1',
      sku: 'KB-001',
      name: 'Mechanical Keyboard',
      category: 'electronics',
      supplier: 'KeyCo',
      quantity: 15,
      price: 80,
      threshold: 10
    },
    {
      id: 'ms-1',
      sku: 'MS-001',
      name: 'Wireless Mouse',
      category: 'electronics',
      supplier: 'ClickLab',
      quantity: 3,
      price: 35,
      threshold: 8
    },
    {
      id: 'dk-1',
      sku: 'DK-001',
      name: 'Standing Desk',
      category: 'furniture',
      supplier: 'WoodWorks',
      quantity: 0,
      price: 399,
      threshold: 2
    },
    {
      id: 'ch-1',
      sku: 'CH-001',
      name: 'Desk Lamp',
      category: 'furniture',
      supplier: 'KeyCo',
      quantity: 20,
      price: 45,
      threshold: 5
    }
  ]
};

describe('search', () => {
  it('matches across name, sku, category, and supplier', () => {
    expect(searchProducts(sampleInventory, 'keyboard')).toHaveLength(1);
    expect(searchProducts(sampleInventory, 'MS-001')).toHaveLength(1);
    expect(searchProducts(sampleInventory, 'keyco')).toHaveLength(2);
    expect(searchProducts(sampleInventory, 'furniture')).toHaveLength(2);
  });

  it('supports exact matching', () => {
    expect(searchProducts(sampleInventory, 'keyboard', { exact: true })).toHaveLength(0);
    expect(searchProducts(sampleInventory, 'KB-001', { exact: true })).toHaveLength(1);
  });

  it('applies category, price, inStock, and lowStockOnly filters', () => {
    const res1 = searchProducts(sampleInventory, '', {
      category: 'electronics',
      minPrice: 40
    });
    expect(res1.map((p) => p.id)).toEqual(['kb-1']);

    const res2 = searchProducts(sampleInventory, '', {
      maxPrice: 50,
      inStock: true
    });
    expect(res2.map((p) => p.id)).toEqual(['ms-1', 'ch-1']);

    const res3 = searchProducts(sampleInventory, '', { lowStockOnly: true });
    expect(res3.map((p) => p.id)).toEqual(['ms-1', 'dk-1']);
  });

  it('filters by category case-insensitively', () => {
    const furniture = filterByCategory(sampleInventory, 'Furniture');
    expect(furniture).toHaveLength(2);
  });

  it('detects duplicate product names', () => {
    const inv = {
      products: [
        { id: '1', name: 'Notebook' },
        { id: '2', name: 'notebook ' },
        { id: '3', name: 'Pen' }
      ]
    };
    const dupes = findDuplicates(inv);
    expect(dupes).toHaveLength(1);
    expect(dupes[0].id).toBe('2');
  });
});
