import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { parseArgs, runCli } from '../src/cli.js';

describe('cli and commands', () => {
  let tmpDir;
  let invFile;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-cli-'));
    invFile = path.join(tmpDir, 'inventory.json');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('parses flags, equals syntax, short flags, and positionals', () => {
    const parsed = parseArgs([
      'add',
      '--name=USB Hub',
      '--min-price',
      '10',
      '--in-stock',
      '-f',
      'data.json',
      'extra'
    ]);
    expect(parsed._).toEqual(['add', 'extra']);
    expect(parsed.name).toBe('USB Hub');
    expect(parsed.minPrice).toBe('10');
    expect(parsed.inStock).toBe(true);
    expect(parsed.file).toBe('data.json');
  });

  it('shows help and version output', () => {
    expect(runCli(['--help']).exitCode).toBe(0);
    expect(runCli(['--help']).output).toContain('inventory-tracker');
    expect(runCli(['--version']).output).toContain('v1.0.0');
  });

  it('runs add, list, search, low-stock, summary, and remove workflow', () => {
    const add1 = runCli([
      'add',
      '--file', invFile,
      '--id', 'KB-1',
      '--sku', 'KB-1',
      '--name', 'Keyboard',
      '--category', 'electronics',
      '--qty', '20',
      '--price', '75',
      '--threshold', '10'
    ]);
    expect(add1.exitCode).toBe(0);
    expect(add1.output).toContain('Added product KB-1');

    const add2 = runCli([
      'add',
      '--file', invFile,
      '--id', 'MS-1',
      '--name', 'Mouse',
      '--category', 'electronics',
      '--qty', '4',
      '--price', '25',
      '--threshold', '10'
    ]);
    expect(add2.exitCode).toBe(0);

    const listRes = runCli(['list', '--file', invFile, '--format', 'json', '--sort', 'price']);
    expect(listRes.exitCode).toBe(0);
    const listed = JSON.parse(listRes.output);
    expect(listed.map((p) => p.id)).toEqual(['MS-1', 'KB-1']);

    const searchRes = runCli(['search', 'mouse', '--file', invFile, '--format', 'json']);
    expect(searchRes.exitCode).toBe(0);
    expect(JSON.parse(searchRes.output)).toHaveLength(1);

    const lowRes = runCli(['low-stock', '--file', invFile, '--format', 'json']);
    expect(lowRes.exitCode).toBe(0);
    const lowReport = JSON.parse(lowRes.output);
    expect(lowReport.totalFlagged).toBe(1);
    expect(lowReport.items[0].id).toBe('MS-1');

    const lowCsv = runCli(['low-stock', '--file', invFile, '--format', 'csv']);
    expect(lowCsv.exitCode).toBe(0);
    expect(lowCsv.output).toContain('MS-1');

    const sumRes = runCli(['summary', '--file', invFile, '--format', 'json']);
    expect(sumRes.exitCode).toBe(0);
    const summary = JSON.parse(sumRes.output);
    expect(summary.totalProducts).toBe(2);
    expect(summary.totalValue).toBe(1600);

    const rmRes = runCli(['remove', '--file', invFile, '--id', 'MS-1']);
    expect(rmRes.exitCode).toBe(0);
    expect(rmRes.output).toContain('Removed product MS-1');

    const rmMissing = runCli(['remove', '--file', invFile, '--id', 'MS-1']);
    expect(rmMissing.exitCode).toBe(1);
  });

  it('returns exitCode 1 for unknown command', () => {
    const res = runCli(['bogus']);
    expect(res.exitCode).toBe(1);
    expect(res.output).toContain('Unknown command');
  });
});
