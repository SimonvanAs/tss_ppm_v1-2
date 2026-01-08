-- Migration: Simplify role model from 5 roles to 4 roles
-- Issue: GitHub #91
--
-- Before: EMPLOYEE, MANAGER, HR, OPCO_ADMIN, TSS_SUPER_ADMIN
-- After: EMPLOYEE, MANAGER, HR, ADMIN
--
-- TSS_SUPER_ADMIN users get ADMIN role + groupAccess=true
-- OPCO_ADMIN users get ADMIN role

-- Step 1: Update TSS_SUPER_ADMIN users to have groupAccess=true
-- (so their cross-OpCo access is preserved)
UPDATE "User" SET "groupAccess" = true WHERE role = 'TSS_SUPER_ADMIN';

-- Step 2: Create new enum type with simplified roles
CREATE TYPE "UserRole_new" AS ENUM ('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN');

-- Step 3: Update users with old admin roles to new ADMIN role
-- This is done via a temporary column to handle the enum transition
ALTER TABLE "User" ADD COLUMN "role_new" "UserRole_new";

-- Map old roles to new roles
UPDATE "User" SET "role_new" = 'EMPLOYEE' WHERE role = 'EMPLOYEE';
UPDATE "User" SET "role_new" = 'MANAGER' WHERE role = 'MANAGER';
UPDATE "User" SET "role_new" = 'HR' WHERE role = 'HR';
UPDATE "User" SET "role_new" = 'ADMIN' WHERE role = 'OPCO_ADMIN';
UPDATE "User" SET "role_new" = 'ADMIN' WHERE role = 'TSS_SUPER_ADMIN';

-- Step 4: Drop old column and rename new column
ALTER TABLE "User" DROP COLUMN "role";
ALTER TABLE "User" RENAME COLUMN "role_new" TO "role";

-- Set default value
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'EMPLOYEE'::"UserRole_new";
ALTER TABLE "User" ALTER COLUMN "role" SET NOT NULL;

-- Step 5: Drop old enum and rename new enum
DROP TYPE "UserRole";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
