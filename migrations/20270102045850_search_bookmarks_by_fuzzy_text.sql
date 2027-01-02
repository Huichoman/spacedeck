-- "My Links" search by fuzzy text (PRD 4.2): the part of the hybrid search that needs no AI, and
-- what the search falls back to when a limit on AI requests is reached (PRD 4.10).
--
-- The function runs with the caller's rights (SECURITY INVOKER is the default), so row level
-- security decides what can be found: a visitor without a session searches the demo links, a
-- signed-in user their own.

create function public.search_bookmarks(query text, max_results integer default 20)
returns table (
  id          uuid,
  space_id    uuid,
  folder_id   uuid,
  url         text,
  title       text,
  favicon_url text,
  user_note   text,
  ai_summary  text,
  tags        text[],
  score       real
)
language sql
stable
-- Empty, with every name below qualified: the function must not pick up a table or operator
-- that a caller's own search path puts in front.
set search_path = ''
as $$
  with words as (
    -- Each word costs a pass over every link, so only the first eight are read: a longer query
    -- is searched as if it ended there.
    select typed.word
    from regexp_split_to_table(lower(search_bookmarks.query), '[^[:alnum:]]+') with ordinality as typed (word, position)
    where typed.word <> ''
    order by typed.position
    limit 8
  ),
  searched as (
    select
      b.id,
      lower(b.title) as title_text,
      -- The text the PRD names for search: title, note, summary and tags.
      lower(concat_ws(' ', b.title, b.user_note, b.ai_summary, array_to_string(b.tags, ' '))) as all_text
    from public.bookmarks b
    where not b.is_archived
  ),
  matched as (
    select
      s.id,
      min(strength.in_all) as weakest,
      -- A word found in the title counts in full; found only in the rest, for four fifths.
      avg(greatest(strength.in_title, 0.8 * strength.in_all)) as score
    from searched s
    cross join words w
    cross join lateral (
      -- How well one word of the query is found in a text: fully when a word of the text starts
      -- with it, which is what typing looks like midway; otherwise by how alike the closest whole
      -- word is, which is what forgives a typing mistake.
      select
        case
          when exists (
            select 1 from regexp_split_to_table(s.title_text, '[^[:alnum:]]+') as part where starts_with(part, w.word)
          ) then 1
          else extensions.strict_word_similarity(w.word, s.title_text)
        end as in_title,
        case
          when exists (
            select 1 from regexp_split_to_table(s.all_text, '[^[:alnum:]]+') as part where starts_with(part, w.word)
          ) then 1
          else extensions.strict_word_similarity(w.word, s.all_text)
        end as in_all
    ) strength
    group by s.id
  )
  select
    b.id, b.space_id, b.folder_id, b.url, b.title, b.favicon_url, b.user_note, b.ai_summary, b.tags,
    m.score::real
  from matched m
  join public.bookmarks b on b.id = m.id
  -- Every word of the query has to be found. 0.37 lets a word with one wrong, missing or swapped
  -- letter through ("metrcs" for metrics, "chek" for check). A short word that only begins like
  -- the one typed can pass too ("lisbo" and list); its low score leaves it at the end.
  where m.weakest >= 0.37
  order by m.score desc, b.title, b.id
  limit least(greatest(search_bookmarks.max_results, 1), 50);
$$;

-- A new function is callable by no one through the Data API until it is granted.
grant execute on function public.search_bookmarks(text, integer) to anon, authenticated;
