'use strict';
/**
 * Delete the SQLite database (plus WAL/SHM files) so the next server start
 * recreates it with fresh demo data.
 *
 *   npm run reset-db
 */
const fs = require('node:fs');
const env = require('../src/env');

if (env.DB_FILE === ':memory:') {
  console.log('DB_FILE is :memory: — nothing to reset.');
  process.exit(0);
}

let removed = 0;
for (const file of [env.DB_FILE, env.DB_FILE + '-wal', env.DB_FILE + '-shm']) {
  if (fs.existsSync(file)) {
    fs.rmSync(file, { force: true });
    removed++;
  }
}

console.log(removed
  ? `Removed ${env.DB_FILE} (and WAL/SHM). It will be recreated with demo data on the next server start.`
  : `No database found at ${env.DB_FILE} — nothing to remove.`);
