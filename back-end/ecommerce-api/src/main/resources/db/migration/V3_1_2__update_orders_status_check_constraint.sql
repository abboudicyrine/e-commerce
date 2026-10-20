-- ==============================================================================
-- MAISON M — V3.1.2 POSTGRESQL CHECK CONSTRAINT MIGRATION
-- Objective: Update 'orders_status_check' constraint to permit 'DELIVERED'.
-- Target Table: orders (public schema)
-- Database: ecommerce_db
-- Safety: Non-destructive, transactional, repeatable, preserves historical data.
-- ==============================================================================

BEGIN;

-- 1. Drop existing check constraint that only allowed ('PENDING', 'CONFIRMED', 'CANCELLED')
ALTER TABLE orders 
    DROP CONSTRAINT IF EXISTS orders_status_check;

-- 2. Re-create the check constraint to include 'DELIVERED' alongside existing statuses
ALTER TABLE orders 
    ADD CONSTRAINT orders_status_check 
    CHECK (status IN ('PENDING', 'CONFIRMED', 'DELIVERED', 'CANCELLED'));

COMMIT;
