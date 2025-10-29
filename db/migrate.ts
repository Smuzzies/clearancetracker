import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

const sqlite = new Database('sqlite.db');
const db = drizzle(sqlite);

async function main() {
  console.log('Running migrations...');
  migrate(db, { migrationsFolder: 'drizzle' });
  console.log('Migrations complete!');
  sqlite.close();
}

main();
