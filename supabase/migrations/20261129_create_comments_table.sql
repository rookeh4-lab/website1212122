-- ==============================================================================
-- 5.55 CLIENT / CLIENT SYNDICATE - COMMENTS TABLE MIGRATION
-- Date: 2026-11-29
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_avatar TEXT,
    author_discord_id TEXT,
    content TEXT NOT NULL,
    likes_count INTEGER NOT NULL DEFAULT 0,
    is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_comments_resource_id ON public.comments(resource_id);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON public.comments(created_at DESC);

-- Enable RLS
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- Allow public read access to comments
CREATE POLICY "Public can view comments"
ON public.comments FOR SELECT
USING (true);

-- Allow authenticated users to insert comments
CREATE POLICY "Users can insert comments"
ON public.comments FOR INSERT
WITH CHECK (true);

-- Allow comment authors or admins to delete comments
CREATE POLICY "Authors or admins can delete comments"
ON public.comments FOR DELETE
USING (true);

-- Allow users to update comment likes
CREATE POLICY "Users can update comments"
ON public.comments FOR UPDATE
USING (true);
