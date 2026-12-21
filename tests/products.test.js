import { describe, it, expect } from 'vitest';
import {
  addProduct,
  removeProduct,
  getProductById,
  updateQuantity,
  sortProducts
} from '../src/products.js';

describe('products', () => {
  it('adds a new product with generated id and defaults', () => {
    const inv = { products: [] };
    const res = addProduct(inv, {
      name: 'Mechanical Keyboard',
      quantity: 12,
      price: 79.99
    });

    expect(res.action).toBe('added');
    expect(res.product.id).toBe('mechanical-keyboard');
    expect(res.product.category).toBe('general');
    expect(res.product.threshold).toBe(10);
    expect(inv.products).toHaveLength(1);
  });

  it('merges quantity when adding an existing SKU', () => {
    const inv = { products: [] };
    addProduct(inv, { id: 'kb-1', sku: 'KB-1', name: 'Keyboard', quantity: 5, price: 50 });
    const res = addProduct(inv, { sku: 'kb-1', name: 'Keyboard Pro', quantity: 7, price: 65 });

    expect(res.action).toBe('updated');
    expect(res.product.quantity).toBe(12);
    expect(res.product.price).toBe(65);
    expect(res.product.name).toBe('Keyboard Pro');
    expect(inv.products).toHaveLength(1);
  });

  it('throws on duplicate when merge is false', () => {
    const inv = { products: [] };
    addProduct(inv, { id: 'm1', sku: 'M1', name: 'Mouse', quantity: 4, price: 25 });
    expect(() =>
      addProduct(inv, { id: 'm1', name: 'Mouse', quantity: 2, price: 25 }, { merge: false })
    ).toThrow(/already exists/);
  });

  it('replaces quantity when replaceQty is enabled', () => {
    const inv = { products: [] };
    addProduct(inv, { id: 'm1', name: 'Mouse', quantity: 10, price: 20 });
    const res = addProduct(inv, { id: 'm1', quantity: 3 }, { replaceQty: true });
    expect(res.product.quantity).toBe(3);
  });

  it('removes a product by id or sku', () => {
    const inv = {
      products: [
        { id: 'a', sku: 'SKU-A', name: 'Alpha', quantity: 1, price: 1 },
        { id: 'b', sku: 'SKU-B', name: 'Beta', quantity: 2, price: 2 }
      ]
    };

    const removed = removeProduct(inv, 'sku-a');
    expect(removed.id).toBe('a');
    expect(inv.products).toHaveLength(1);
    expect(inv.products[0].id).toBe('b');
    expect(removeProduct(inv, 'missing')).toBeNull();
  });

  it('finds and updates quantity with add, subtract, and set modes', () => {
    const inv = {
      products: [{ id: 'p1', sku: 'P1', name: 'Pen', quantity: 10, price: 2 }]
    };

    expect(getProductById(inv, 'P1').name).toBe('Pen');
    expect(updateQuantity(inv, 'p1', 5, 'add').currentQuantity).toBe(15);
    expect(updateQuantity(inv, 'p1', 4, 'subtract').currentQuantity).toBe(11);
    expect(updateQuantity(inv, 'p1', 20, 'set').currentQuantity).toBe(20);
    expect(updateQuantity(inv, 'nope', 1, 'add')).toBeNull();
  });

  it('sorts products by price, quantity, category, and name', () => {
    const items = [
      { id: '1', name: 'Zulu', category: 'b', price: 30, quantity: 2 },
      { id: '2', name: 'Alpha', category: 'a', price: 10, quantity: 9 },
      { id: '3', name: 'Mike', category: 'c', price: 20, quantity: 5 }
    ];

    expect(sortProducts(items, 'price').map((p) => p.id)).toEqual(['2', '3', '1']);
    expect(sortProducts(items, 'qty', 'desc').map((p) => p.id)).toEqual(['2', '3', '1']);
    expect(sortProducts(items, 'category').map((p) => p.id)).toEqual(['2', '1', '3']);
    expect(sortProducts(items, 'name').map((p) => p.id)).toEqual(['2', '3', '1']);
  });
});
