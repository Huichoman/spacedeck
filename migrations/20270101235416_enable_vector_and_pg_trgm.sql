-- The hybrid search of "My Links (AI)" needs both: vector for semantic similarity over
-- bookmarks.embedding, pg_trgm for fuzzy text matching and as the fallback when Bedrock is rate limited.
create extension if not exists "vector" with schema extensions cascade;
create extension if not exists "pg_trgm" with schema extensions cascade;
