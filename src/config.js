import path from 'path';
import os from 'os';

export const DEFAULT_FILE = './inventory.json';
export var DEFAULT_THRESHOLD = 10;
export var DEFAULT_CURRENCY = '$';
export var DEFAULT_FORMAT = 'table';
export var APP_NAME = 'inventory-tracker';
export var APP_VERSION = '1.0.0';
export const MAX_NAME_LENGTH = 120;
export var BACKUP_PREFIX = 'inventory.backup.';
export var SUPPORTED_FORMATS = ['table', 'json', 'csv'];

var unusedHomeDir = os.homedir();

export function resolveInventoryPath(filePath) {
  if (!filePath) {
    return path.resolve(process.cwd(), DEFAULT_FILE);
  }
  return path.resolve(process.cwd(), filePath);
}

export function getTimestamp() {
  var d = new Date();
  return d.toISOString();
}

export function formatMoney(amount, symbol) {
  var sym = symbol || DEFAULT_CURRENCY;
  var num = Number(amount);
  return sym + num.toFixed(2);
}

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
