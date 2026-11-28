const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://postgres:Saas_DB_123@db.ljpyhufcvvxgkmszohpw.supabase.co:5432/postgres',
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
