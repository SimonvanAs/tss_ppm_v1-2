-- Migration: Add groupAccess flag to users
-- Enables cross-OpCo visibility for TSS group-level users

-- Add groupAccess column with default value of false
ALTER TABLE "users" ADD COLUMN "groupAccess" BOOLEAN NOT NULL DEFAULT false;
