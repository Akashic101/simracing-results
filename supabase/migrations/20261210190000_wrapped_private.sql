-- Wrapped is private: only the signed-in driver sees their own cards, unless they turned on
-- driver_settings.wrapped_shared. The "wrapped" storage bucket (made public by
-- wrapped/upload.ts so far) becomes private, and reads go through these policies.
--
-- Bucket layout (see wrapped/upload.ts):
--   <year>/index.json                  every driver incl. Discord ids → service role only
--   <year>/<steam guid>/manifest.json, *.webp
--
-- The website loads the cards with signed URLs (createSignedUrl) for the signed-in owner,
-- or for anyone when the driver shares their Wrapped.
--
-- Skipped when the storage schema isn't there (local database started without storage).

do $migration$
begin
	if not exists (select 1 from pg_namespace where nspname = 'storage') then
		raise notice 'storage schema missing: Wrapped bucket policies skipped';
		return;
	end if;

	insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
	values ('wrapped', 'wrapped', false, array['image/webp', 'application/json'], 5242880)
	on conflict (id) do update set public = false;

	execute $sql$
		create policy "wrapped: owner or shared" on storage.objects for select to anon, authenticated
		using (
			bucket_id = 'wrapped'
			and (storage.foldername(name))[2] is not null
			and (
				(storage.foldername(name))[2] = public.current_steam_guid()
				or exists (
					select 1 from public.driver_settings ds
					where ds.steam_guid = (storage.foldername(name))[2] and ds.wrapped_shared
				)
			)
		)
	$sql$;
end;
$migration$;
