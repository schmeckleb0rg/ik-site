-- ============================================================
-- Migration: Add new columns for months, coordinates, and education fields
-- Run this in the Supabase SQL Editor on your existing database
-- ============================================================

-- Add month fields for precise date ranges
ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS start_month integer DEFAULT 1;
ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS end_month integer DEFAULT 12;

-- Add lat/lng for globe markers
ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS location_lat double precision;
ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS location_lng double precision;

-- Add education-specific fields (nested programs: [{subSchool, majors[], minors[]}])
ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS programs jsonb DEFAULT '[]'::jsonb;

-- Ensure storage buckets exist
INSERT INTO storage.buckets (id, name, public) VALUES ('portfolio-uploads', 'portfolio-uploads', true)
ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('canvas-images', 'canvas-images', true)
ON CONFLICT DO NOTHING;
