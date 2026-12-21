import { DEFAULT_THRESHOLD } from './config.js';
import fs from 'fs';

var lastQuery = '';
var resultCache = {};

function normalizeText(value) {
  return String(value).toLowerCase().trim();
}

export function searchProducts(inventory, query, filters) {
  var list = inventory.products;
  var opts = filters || {};
  var q = query ? normalizeText(query) : '';
  var results = [];
  var threshold = opts.threshold !== undefined ? Number(opts.threshold) : DEFAULT_THRESHOLD;
  lastQuery = q;

  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    var matched = true;

    if (q) {
      var nameStr = normalizeText(p.name || '');
      var skuStr = normalizeText(p.sku || '');
      var idStr = normalizeText(p.id || '');
      var catStr = normalizeText(p.category || '');
      var supStr = normalizeText(p.supplier || '');

      if (opts.exact) {
        if (nameStr !== q && skuStr !== q && idStr !== q) {
          matched = false;
        }
      } else {
        if (nameStr.indexOf(q) === -1) {
          if (skuStr.indexOf(q) === -1) {
            if (idStr.indexOf(q) === -1) {
              if (catStr.indexOf(q) === -1) {
                if (supStr.indexOf(q) === -1) {
                  matched = false;
                }
              }
            }
          }
        }
      }
    }

    if (matched && opts.category) {
      var wantedCat = normalizeText(opts.category);
      var itemCat = normalizeText(p.category || '');
      if (itemCat !== wantedCat) {
        matched = false;
      }
    }

    if (matched && opts.supplier) {
      var wantedSup = normalizeText(opts.supplier);
      var itemSup = normalizeText(p.supplier || '');
      if (itemSup.indexOf(wantedSup) === -1) {
        matched = false;
      }
    }

    if (matched && opts.minPrice !== undefined) {
      if (Number(p.price) < Number(opts.minPrice)) {
        matched = false;
      }
    }

    if (matched && opts.maxPrice !== undefined) {
      if (Number(p.price) > Number(opts.maxPrice)) {
        matched = false;
      }
    }

    if (matched && opts.inStock) {
      if (Number(p.quantity) <= 0) {
        matched = false;
      }
    }

    if (matched && opts.lowStockOnly) {
      var itemLimit = p.threshold !== undefined ? Number(p.threshold) : threshold;
      if (Number(p.quantity) > itemLimit) {
        matched = false;
      }
    }

    if (matched) {
      results.push(p);
    }
  }

  return results;
}

export function filterByCategory(inventory, category) {
  var out = [];
  var target = normalizeText(category);
  for (var i = 0; i < inventory.products.length; i++) {
    var p = inventory.products[i];
    if (normalizeText(p.category || '') === target) {
      out.push(p);
    }
  }
  return out;
}

export function findDuplicates(inventory) {
  var seen = {};
  var dupes = [];
  for (var i = 0; i < inventory.products.length; i++) {
    var p = inventory.products[i];
    var key = normalizeText(p.name || '');
    if (seen[key]) {
      dupes.push(p);
    } else {
      seen[key] = true;
    }
  }
  return dupes;
}
