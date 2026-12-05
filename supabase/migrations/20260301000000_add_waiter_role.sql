-- Add 'waiter' role to user_role enum for POS-only order-taking staff
DO $$ BEGIN
    ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'waiter';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
