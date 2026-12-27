-- Browsers upload case files straight to the bucket through signed URLs, so the bucket itself
-- enforces the 25 MB limit (same value as the case_files.size_bytes check).
update storage.buckets set file_size_limit = 26214400 where id = 'case-files';
