-- PillNow admin-managed medicine layer.
-- Keeps medicine_catalog_staging (the original 543,261 source records) unchanged.
CREATE TABLE IF NOT EXISTS public.medicine_catalog_admin (
    medicine_id TEXT PRIMARY KEY,
    medicine_name TEXT NOT NULL,
    manufacturer TEXT,
    dosage_form TEXT,
    pack_size TEXT,
    composition TEXT,
    price_reference TEXT,
    prescription_status TEXT,
    is_discontinued TEXT,
    chemical_class TEXT,
    therapeutic_class TEXT,
    action_class TEXT,
    habit_forming TEXT,
    generic_names TEXT,
    source_count INTEGER NOT NULL DEFAULT 0,
    source_flags JSONB NOT NULL DEFAULT '{}'::jsonb,
    selling_price NUMERIC(12,2),
    mrp NUMERIC(12,2),
    stock INTEGER NOT NULL DEFAULT 0,
    image_url TEXT,
    description TEXT,
    uses TEXT,
    benefits TEXT,
    side_effects TEXT,
    how_to_use TEXT,
    storage TEXT,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS medicine_catalog_admin_name_idx
ON public.medicine_catalog_admin USING gin (to_tsvector('simple', medicine_name));
CREATE INDEX IF NOT EXISTS medicine_catalog_admin_published_idx
ON public.medicine_catalog_admin (is_published, is_archived);
