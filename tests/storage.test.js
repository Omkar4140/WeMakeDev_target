import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  ensureFile,
  loadInventory,
  saveInventory,
  backupInventory,
  deleteInventoryFile
} from '../src/storage.js';

describe('storage', () => {
  let tmpDir;
  let filePath;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-storage-'));
    filePath = path.join(tmpDir, 'inventory.json');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('creates an initial inventory file when missing', () => {
    ensureFile(filePath);
    expect(fs.existsSync(filePath)).toBe(true);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    expect(Array.isArray(data.products)).toBe(true);
    expect(data.products).toHaveLength(0);
  });

  it('returns an empty inventory when file does not exist', () => {
    const data = loadInventory(filePath);
    expect(data.products).toEqual([]);
  });

  it('saves and reloads inventory data', () => {
    const sample = {
      products: [{ id: 'p1', name: 'Widget', quantity: 5, price: 9.99 }]
    };
    saveInventory(filePath, sample);
    const loaded = loadInventory(filePath);
    expect(loaded.products).toHaveLength(1);
    expect(loaded.products[0].name).toBe('Widget');
    expect(loaded.updatedAt).toBeTruthy();
  });

  it('handles array format saved directly in JSON', () => {
    fs.writeFileSync(filePath, JSON.stringify([{ id: 'a1', name: 'Cable', quantity: 3, price: 4.5 }]));
    const loaded = loadInventory(filePath);
    expect(loaded.products).toHaveLength(1);
    expect(loaded.products[0].id).toBe('a1');
  });

  it('falls back to empty inventory on malformed JSON', () => {
    fs.writeFileSync(filePath, '{ not valid json');
    const loaded = loadInventory(filePath);
    expect(loaded.products).toEqual([]);
  });

  it('creates a backup copy of an existing file', () => {
    saveInventory(filePath, { products: [{ id: 'x', name: 'Item', quantity: 1, price: 1 }] });
    const backupPath = backupInventory(filePath);
    expect(backupPath).toBeTruthy();
    expect(fs.existsSync(backupPath)).toBe(true);
  });

  it('deletes an existing inventory file and returns false when missing', () => {
    saveInventory(filePath, { products: [] });
    expect(deleteInventoryFile(filePath)).toBe(true);
    expect(fs.existsSync(filePath)).toBe(false);
    expect(deleteInventoryFile(filePath)).toBe(false);
  });
});
