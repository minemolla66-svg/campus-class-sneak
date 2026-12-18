CREATE TABLE public.site_texts (
  key text PRIMARY KEY,
  value text NOT NULL
);
GRANT SELECT ON public.site_texts TO anon, authenticated;
GRANT ALL ON public.site_texts TO service_role;
ALTER TABLE public.site_texts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public text reading" ON public.site_texts FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.site_texts (key, value) VALUES ('text_edit_test', 'hello');