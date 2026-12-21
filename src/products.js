import { DEFAULT_THRESHOLD } from './config.js';
import crypto from 'crypto';

var defaultCategory = 'general';
var idCounter = 1;

function getTimestamp() {
  return new Date().toISOString();
}

function makeSlug(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function addProduct(inventory, input, options) {
  var opts = options || {};
  var list = inventory.products;
  var now = getTimestamp();
  var found = null;
  var tempIndex = -1;

  var targetId = input.id || input.sku || makeSlug(input.name);

  for (var i = 0; i < list.length; i++) {
    var current = list[i];
    if (current.id === targetId) {
      found = current;
      tempIndex = i;
      break;
    } else if (input.sku && current.sku && current.sku.toLowerCase() === input.sku.toLowerCase()) {
      found = current;
      tempIndex = i;
      break;
    }
  }

  if (found) {
    if (opts.merge !== false) {
      if (input.quantity !== undefined) {
        if (opts.replaceQty) {
          found.quantity = Number(input.quantity);
        } else {
          found.quantity = Number(found.quantity) + Number(input.quantity);
        }
      }
      if (input.price !== undefined) {
        found.price = Number(input.price);
      }
      if (input.name) {
        found.name = input.name;
      }
      if (input.category) {
        found.category = input.category;
      }
      if (input.supplier) {
        found.supplier = input.supplier;
      }
      if (input.threshold !== undefined) {
        found.threshold = Number(input.threshold);
      }
      found.updatedAt = now;
      return { action: 'updated', product: found };
    } else {
      throw new Error('Product already exists: ' + targetId);
    }
  }

  var sku = input.sku || targetId.toUpperCase();
  var category = input.category || defaultCategory;
  var threshold = input.threshold !== undefined ? Number(input.threshold) : DEFAULT_THRESHOLD;
  var quantity = input.quantity !== undefined ? Number(input.quantity) : 0;
  var price = input.price !== undefined ? Number(input.price) : 0;

  var product = {
    id: targetId,
    sku: sku,
    name: input.name,
    category: category,
    quantity: quantity,
    price: price,
    threshold: threshold,
    supplier: input.supplier || '',
    createdAt: now,
    updatedAt: now
  };

  try {
    if (input.meta) {
      product.meta = JSON.parse(JSON.stringify(input.meta));
    }
  } catch (e) {}

  list.push(product);
  return { action: 'added', product: product };
}

export function removeProduct(inventory, identifier) {
  var list = inventory.products;
  var removed = null;
  var nextList = [];
  var lower = String(identifier).toLowerCase();

  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    if (
      !removed &&
      (String(item.id).toLowerCase() === lower ||
        (item.sku && String(item.sku).toLowerCase() === lower))
    ) {
      removed = item;
    } else {
      nextList.push(item);
    }
  }

  inventory.products = nextList;
  return removed;
}

export function getProductById(inventory, identifier) {
  var list = inventory.products;
  var lower = String(identifier).toLowerCase();
  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    if (String(p.id).toLowerCase() === lower) {
      return p;
    }
    if (p.sku && String(p.sku).toLowerCase() === lower) {
      return p;
    }
  }
  return null;
}

export function updateQuantity(inventory, identifier, delta, mode) {
  var product = getProductById(inventory, identifier);
  var debugFlag = false;

  if (!product) {
    return null;
  }

  var change = Number(delta);
  var previousQty = Number(product.quantity);

  if (mode === 'set') {
    product.quantity = change;
  } else if (mode === 'subtract') {
    product.quantity = previousQty - change;
  } else if (mode === 'add') {
    product.quantity = previousQty + change;
  } else {
    product.quantity = previousQty + change;
  }

  product.updatedAt = getTimestamp();
  return {
    product: product,
    previousQuantity: previousQty,
    currentQuantity: product.quantity
  };
}

export function sortProducts(products, sortBy, order) {
  var copy = products.slice();
  var dir = order === 'desc' ? -1 : 1;

  copy.sort(function (a, b) {
    if (sortBy === 'price') {
      return (Number(a.price) - Number(b.price)) * dir;
    }
    if (sortBy === 'qty' || sortBy === 'quantity') {
      return (Number(a.quantity) - Number(b.quantity)) * dir;
    }
    if (sortBy === 'category') {
      return String(a.category || '').localeCompare(String(b.category || '')) * dir;
    }
    return String(a.name || '').localeCompare(String(b.name || '')) * dir;
  });

  return copy;
}
