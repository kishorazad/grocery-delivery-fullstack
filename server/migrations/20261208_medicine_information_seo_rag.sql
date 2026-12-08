ALTER TABLE public.medicine_catalog_admin ADD COLUMN IF NOT EXISTS seo_slug TEXT, ADD COLUMN IF NOT EXISTS seo_title TEXT, ADD COLUMN IF NOT EXISTS meta_description TEXT, ADD COLUMN IF NOT EXISTS content_review_status TEXT NOT NULL DEFAULT 'PENDING', ADD COLUMN IF NOT EXISTS source_cleared BOOLEAN NOT NULL DEFAULT FALSE, ADD COLUMN IF NOT EXISTS rag_status TEXT NOT NULL DEFAULT 'PENDING', ADD COLUMN IF NOT EXISTS rag_indexed_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS medicine_catalog_admin_seo_slug_uq ON public.medicine_catalog_admin (seo_slug) WHERE seo_slug IS NOT NULL AND seo_slug <> '';
CREATE INDEX IF NOT EXISTS medicine_catalog_admin_publish_rag_idx ON public.medicine_catalog_admin (is_published,is_archived,rag_status);
-- No records are auto-published.
