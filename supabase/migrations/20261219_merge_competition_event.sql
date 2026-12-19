-- Merge competitions and events into one category without losing posts.
ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_category_check;
UPDATE public.posts SET category = 'competition_event' WHERE category IN ('competition', 'event');
ALTER TABLE public.posts
  ADD CONSTRAINT posts_category_check CHECK (category IN ('scholarship', 'competition_event'));
