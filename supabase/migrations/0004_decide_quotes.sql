-- Route B shows two quotes (setup and per shipment) that are decided together. Same guarantees as
-- decide_quote, for a set: every quote must still be open and belong to the case, the case moves
-- once, and anything else rolls the whole call back. decide_quote stays for already deployed code.
create or replace function decide_quotes(
  p_case_id uuid, p_quote_ids uuid[], p_user_id uuid, p_status quote_status, p_from case_state, p_to case_state
) returns void
language plpgsql
set search_path = public
as $$
declare v_count int;
begin
  update quotes
     set status = p_status,
         approved_by = case when p_status = 'approved' then p_user_id end,
         approved_at = case when p_status = 'approved' then now() end
   where id = any(p_quote_ids) and case_id = p_case_id and status = 'shown';
  get diagnostics v_count = row_count;
  if v_count = 0 or v_count is distinct from cardinality(p_quote_ids) then
    raise exception 'quote is no longer open';
  end if;
  update cases set state = p_to where id = p_case_id and state = p_from;
  if not found then
    raise exception 'case is no longer awaiting this quote';
  end if;
end $$;

revoke execute on function decide_quotes(uuid, uuid[], uuid, quote_status, case_state, case_state) from public, anon, authenticated;
grant execute on function decide_quotes(uuid, uuid[], uuid, quote_status, case_state, case_state) to service_role;

notify pgrst, 'reload schema';
