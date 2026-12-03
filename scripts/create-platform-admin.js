const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

function getDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    const env = fs.readFileSync(envPath, 'utf8');
    const match = env.match(/^DATABASE_URL=(.+)$/m);
    if (match) return match[1].trim().replace(/^['"]|['"]$/g, '');
  }
  throw new Error('DATABASE_URL not found in environment or .env.local');
}

const pool = new Pool({
  connectionString: getDatabaseUrl(),
  ssl: { rejectUnauthorized: false },
});

async function main() {
  try {
    const res = await pool.query(`
      INSERT INTO profiles (full_name, email, role, is_active, is_platform_admin, password_hash)
      VALUES (
        'Platform Admin',
        'admin@cafemanager.io',
        'super_admin',
        true,
        true,
        crypt('Admin@1234', gen_salt('bf', 10))
      )
      ON CONFLICT (email) DO UPDATE SET
        is_platform_admin = true,
        role = 'super_admin',
        is_active = true,
        password_hash = crypt('Admin@1234', gen_salt('bf', 10))
      RETURNING id, full_name, email, is_platform_admin, role;
    `);
    console.log('Platform admin created/updated:', JSON.stringify(res.rows[0], null, 2));
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await pool.end();
  }
}

main();
