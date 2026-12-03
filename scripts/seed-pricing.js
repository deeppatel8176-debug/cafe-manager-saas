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

async function run() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS saas_pricing_plans (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      badge VARCHAR(50),
      description TEXT,
      monthly_price NUMERIC(10, 2) NOT NULL,
      yearly_price NUMERIC(10, 2) NOT NULL,
      max_tables INT DEFAULT 0,
      max_staff INT DEFAULT 0,
      features JSONB DEFAULT '[]'::jsonb,
      is_popular BOOLEAN DEFAULT false,
      is_active BOOLEAN DEFAULT true,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);

  const check = await pool.query('SELECT count(*) FROM saas_pricing_plans');
  if (parseInt(check.rows[0].count) === 0) {
    await pool.query(`
      INSERT INTO saas_pricing_plans 
        (id, name, badge, description, monthly_price, yearly_price, max_tables, max_staff, features, is_popular, is_active)
      VALUES 
        ('starter', 'Starter Cafe', 'Best for Small Cafes', 'Everything essential to replace handwritten KOTs and run your counter smoothly.', 999, 799, 10, 1, '["Single Counter Fast POS Terminal (F2)", "Up to 10 Visual Floor Tables", "Standard Kitchen KDS Display", "Direct 80mm and 58mm Thermal Print", "GST Compliant Invoicing and CGST/SGST", "Daily Day-End Sales Reports", "Single Staff User Account"]'::jsonb, false, true),
        ('pro', 'Pro Cafe and Bistro', 'Most Popular', 'Supercharge busy cafes with dual kitchen and barista routing, QR dining, and analytics.', 1999, 1599, 0, 5, '["Unlimited Cafe Tables and Custom Floor Sections", "Full Screen Kitchen KDS and Chime Sound Alerts", "Table QR Standee Generator for Digital Menus", "Fast Multi-User Shift Switching (Cashier / Chef / Manager)", "Live Orders Stream and Table Bill Settlement Dock", "Thermal Print and Instant PDF Tax Invoice Share", "Real-time Sales, Hourly Peaks and GST Reports", "Customer Directory (CRM) and Order History"]'::jsonb, true, true),
        ('enterprise', 'Multi-Outlet Chain', 'For Fast-Growing Brands', 'Multi-store control hub with centralized administration, custom branding and dedicated SLA.', 3999, 3199, 0, 999, '["Multi-Tenant Central Super Admin Hub", "Unlimited Outlets and Counter Terminals", "Custom Cafe Receipt Branding and Logo Printing", "Priority 24/7 Dedicated Support and Onboarding", "Advanced GST and Audit Exports", "Multi-Staff Unlimited Role Management", "Custom Hardware and Thermal Printer Pairing Assistance"]'::jsonb, false, true);
    `);
    console.log('Seeded saas_pricing_plans successfully!');
  } else {
    console.log('saas_pricing_plans already exists with rows:', check.rows[0].count);
  }
  pool.end();
}

run().catch((e) => {
  console.error(e);
  pool.end();
});
