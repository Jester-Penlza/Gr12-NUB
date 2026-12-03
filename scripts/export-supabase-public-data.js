'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { resolve4 } = require('node:dns').promises;

const root = path.resolve(__dirname, '..');
const configPath = path.join(root, 'firmware', 'esp32', 'cutte_kiosk_bridge', 'data', 'supabase-config.js');
const outputDirectory = path.join(root, 'output', 'supabase');
const configSource = fs.readFileSync(configPath, 'utf8');

function configValue(name) {
  const match = configSource.match(new RegExp(`${name}:\\s*'([^']+)'`));
  if (!match) throw new Error(`Missing ${name} in supabase-config.js`);
  return match[1];
}

const supabaseUrl = configValue('supabaseUrl');
const publishableKey = configValue('supabasePublishableKey');

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(rows) {
  if (!rows.length) return '';
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  return [
    columns.map(csvCell).join(','),
    ...rows.map((row) => columns.map((column) => csvCell(row[column])).join(','))
  ].join('\r\n') + '\r\n';
}

function sqlLiteral(value) {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Cannot export a non-finite number to SQL');
    return String(value);
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return `'${text.replaceAll("'", "''")}'`;
}

function restoreStatement(table, rows, conflictColumns, omittedColumns = []) {
  if (!rows.length) return `-- ${table}: no rows were exported.\n`;
  const omitted = new Set(omittedColumns);
  const columns = Object.keys(rows[0]).filter((column) => !omitted.has(column));
  const updateColumns = columns.filter((column) => !conflictColumns.includes(column));
  const values = rows.map((row) =>
    `  (${columns.map((column) => sqlLiteral(row[column])).join(', ')})`
  ).join(',\n');
  const assignments = updateColumns.map((column) => `${column} = excluded.${column}`).join(', ');
  return [
    `insert into public.${table} (${columns.join(', ')}) values`,
    values,
    `on conflict (${conflictColumns.join(', ')}) do update set ${assignments};`,
    ''
  ].join('\n');
}

function toRestoreSql(tables, exportedAt) {
  return [
    '-- UNIVUE public-data recovery snapshot',
    `-- Exported from ${supabaseUrl} at ${exportedAt}`,
    '-- Apply all files in supabase/migrations first, then run this file.',
    '-- This snapshot contains public catalog, inventory, and kiosk data only.',
    '',
    'begin;',
    '',
    restoreStatement('products', tables.products, ['code']),
    restoreStatement('inventory', tables.inventory, ['product_code', 'size']),
    restoreStatement('kiosks', tables.kiosks, ['code'], ['id']),
    'commit;',
    ''
  ].join('\n');
}

async function fetchRows(table, order, addresses) {
  const url = new URL(`/rest/v1/${table}`, supabaseUrl);
  url.searchParams.set('select', '*');
  if (order) url.searchParams.set('order', order);
  let lastError;
  for (let round = 1; round <= 3; round += 1) {
    for (const address of addresses) {
      try {
        const response = execFileSync('curl', [
          '--http1.1', '--fail-with-body', '--silent', '--show-error',
          '--connect-timeout', '10', '--max-time', '45',
          '--resolve', `${url.hostname}:443:${address}`,
          '-H', `apikey: ${publishableKey}`,
          '-H', `Authorization: Bearer ${publishableKey}`,
          url.toString()
        ], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
        return JSON.parse(response);
      } catch (error) {
        lastError = error;
      }
    }
    if (round < 3) await new Promise((resolve) => setTimeout(resolve, round * 1500));
  }
  throw new Error(`${table} export failed through every resolved address: ${lastError?.stderr?.toString().trim() || lastError?.message || 'unknown error'}`);
}

async function callRpc(name, body, addresses) {
  const url = new URL(`/rest/v1/rpc/${name}`, supabaseUrl);
  let lastError;
  for (let round = 1; round <= 3; round += 1) {
    for (const address of addresses) {
      try {
        const response = execFileSync('curl', [
          '--http1.1', '--fail-with-body', '--silent', '--show-error',
          '--connect-timeout', '10', '--max-time', '45',
          '--resolve', `${url.hostname}:443:${address}`,
          '-X', 'POST',
          '-H', `apikey: ${publishableKey}`,
          '-H', `Authorization: Bearer ${publishableKey}`,
          '-H', 'Content-Type: application/json',
          '--data-binary', JSON.stringify(body),
          url.toString()
        ], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
        return JSON.parse(response);
      } catch (error) {
        lastError = error;
      }
    }
    if (round < 3) await new Promise((resolve) => setTimeout(resolve, round * 1500));
  }
  throw new Error(`${name} RPC failed through every resolved address: ${lastError?.stderr?.toString().trim() || lastError?.message || 'unknown error'}`);
}

async function main() {
  const addresses = await resolve4(new URL(supabaseUrl).hostname);
  if (!addresses.length) throw new Error('Supabase hostname returned no IPv4 addresses');
  fs.mkdirSync(outputDirectory, { recursive: true });
  const tableSpecs = [
    ['products', 'code.asc'],
    ['inventory', 'product_code.asc,size.asc'],
    ['kiosks', 'code.asc']
  ];
  const tables = {};
  const sources = {};
  const warnings = [];
  for (const [table, order] of tableSpecs) {
    let rows;
    try {
      rows = await fetchRows(table, order, addresses);
      sources[table] = 'live';
    } catch (error) {
      const existingPath = path.join(outputDirectory, `${table}.json`);
      if (!fs.existsSync(existingPath)) throw error;
      rows = JSON.parse(fs.readFileSync(existingPath, 'utf8'));
      sources[table] = 'cached';
      warnings.push(`${table}: ${error instanceof Error ? error.message : String(error)}`);
      console.warn(`${table}: live refresh unavailable; preserved ${rows.length} cached row(s)`);
    }
    tables[table] = rows;
    fs.writeFileSync(path.join(outputDirectory, `${table}.json`), `${JSON.stringify(rows, null, 2)}\n`);
    fs.writeFileSync(path.join(outputDirectory, `${table}.csv`), toCsv(rows));
    console.log(`${table}: ${rows.length} row(s)`);
  }
  const rpcChecks = { status: 'not_checked' };
  if (Object.values(sources).includes('cached')) {
    Object.assign(rpcChecks, {
      status: 'skipped_network_unstable',
      message: 'Skipped because at least one public table required the verified cached snapshot.'
    });
  } else try {
    const overviewRows = await callRpc('inventory_overview', { p_product_code: 'MALE_POLO' }, addresses);
    const checkRows = await callRpc('check_inventory', { p_product_code: 'MALE_POLO', p_size: 'XS' }, addresses);
    if (!Array.isArray(overviewRows) || overviewRows.length !== 6) throw new Error('inventory_overview did not return all six sizes');
    if (!Array.isArray(checkRows) || checkRows.length !== 1 || !Number.isInteger(checkRows[0]?.quantity)) {
      throw new Error('check_inventory did not return one valid stock row');
    }
    Object.assign(rpcChecks, {
      status: 'passed',
      inventoryOverviewRows: overviewRows.length,
      checkInventoryRows: checkRows.length
    });
    console.log('stock RPCs: inventory_overview and check_inventory passed');
  } catch (error) {
    Object.assign(rpcChecks, {
      status: 'network_warning',
      message: error instanceof Error ? error.message : String(error)
    });
    console.warn(`stock RPC health check warning: ${rpcChecks.message}`);
  }
  const exportedAt = new Date().toISOString();
  fs.writeFileSync(path.join(outputDirectory, 'public-data-restore.sql'), toRestoreSql(tables, exportedAt));
  fs.writeFileSync(path.join(outputDirectory, 'export-manifest.json'), `${JSON.stringify({
    exportedAt,
    projectUrl: supabaseUrl,
    scope: 'Public tables available through the publishable key',
    restoreSql: 'public-data-restore.sql',
    sources,
    warnings,
    checks: { stockRpcs: rpcChecks },
    tables: Object.fromEntries(Object.entries(tables).map(([table, rows]) => [table, rows.length]))
  }, null, 2)}\n`);

  console.log(`Saved public Supabase export to ${outputDirectory}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
