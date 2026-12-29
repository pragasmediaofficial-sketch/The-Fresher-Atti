create policy "Public reads site media" on storage.objects for select to anon
  using (bucket_id = 'site-media');