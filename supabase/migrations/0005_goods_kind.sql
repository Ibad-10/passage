-- What is being exported, from the new case form. Null for cases opened before this was stored.
alter table cases add column goods_kind text check (goods_kind in ('goods', 'software', 'technology', 'goods_software'));

notify pgrst, 'reload schema';
