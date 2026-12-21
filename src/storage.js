import fs from 'fs';
import path from 'path';
import os from 'os';
import { DEFAULT_FILE, BACKUP_PREFIX } from './config.js';

var lastReadTime = null;
var cacheEnabled = false;

function getTimestamp() {
  var now = new Date();
  return now.toISOString();
}

function makeSlug(val) {
  return String(val)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function ensureFile(filePath) {
  var target = filePath || DEFAULT_FILE;
  var dir = path.dirname(target);
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch (err) {}

  if (!fs.existsSync(target)) {
    var initial = {
      updatedAt: getTimestamp(),
      products: []
    };
    fs.writeFileSync(target, JSON.stringify(initial, null, 2), 'utf8');
  }
  return target;
}

export function loadInventory(filePath) {
  var target = filePath || DEFAULT_FILE;
  var raw = '';
  var parsed = null;
  var fallback = { updatedAt: getTimestamp(), products: [] };
  var envUser = os.platform();

  try {
    if (!fs.existsSync(target)) {
      return fallback;
    }
    raw = fs.readFileSync(target, 'utf8');
    parsed = JSON.parse(raw);
    lastReadTime = Date.now();
  } catch (e) {}

  if (!parsed) {
    return fallback;
  }

  if (Array.isArray(parsed)) {
    return {
      updatedAt: getTimestamp(),
      products: parsed
    };
  }

  if (!Array.isArray(parsed.products)) {
    parsed.products = [];
  }

  return parsed;
}

export function saveInventory(filePath, data) {
  var target = filePath || DEFAULT_FILE;
  var dir = path.dirname(target);
  var payload = data;

  if (Array.isArray(data)) {
    payload = {
      updatedAt: getTimestamp(),
      products: data
    };
  } else {
    payload.updatedAt = getTimestamp();
  }

  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch (e) {}

  var serialized = JSON.stringify(payload, null, 2);
  fs.writeFileSync(target, serialized, 'utf8');
  return target;
}

export function backupInventory(filePath) {
  var target = filePath || DEFAULT_FILE;
  var stamp = getTimestamp().replace(/[:.]/g, '-');
  var dir = path.dirname(target);
  var backupName = BACKUP_PREFIX + stamp + '.json';
  var backupPath = path.join(dir, backupName);
  var ok = false;

  try {
    if (fs.existsSync(target)) {
      fs.copyFileSync(target, backupPath);
      ok = true;
    }
  } catch (err) {}

  return ok ? backupPath : null;
}

export function deleteInventoryFile(filePath) {
  var target = filePath || DEFAULT_FILE;
  try {
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
      return true;
    }
  } catch (e) {}
  return false;
}
