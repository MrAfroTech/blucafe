-- ===========================================================================
-- 006_ready_for_pickup.sql — "Ready for pickup" step for paid orders.
-- Run after 005. Additive and idempotent; other clients are unaffected
-- (they simply never use the new action).
--
-- Staff mark a paid, open order ready; the customer gets a "ready for pickup"
-- message on the channels they chose and the status page shows it. The order
-- stays open until staff mark it completed (handed over), as before.
-- ===========================================================================

alter table public.client_orders add column if not exists ready_at timestamptz;
alter table public.client_orders add column if not exists ready_by_name text;

-- History: allow 'ready' events next to the existing ones (keeps 003/004's).
alter table public.client_order_events drop constraint if exists client_order_events_field_check;
alter table public.client_order_events add constraint client_order_events_field_check
  check (field in ('payment_status', 'order_status', 'payment_flag', 'created', 'zelle_request', 'loyalty', 'ready'));

-- Messages: allow the ready-for-pickup message (keeps 004's review request).
alter table public.client_notifications drop constraint if exists client_notifications_kind_check;
alter table public.client_notifications add constraint client_notifications_kind_check
  check (kind in ('order_placed', 'payment_confirmed', 'order_cancelled', 'review_request', 'order_ready'));

create or replace function public.ordering_mark_ready(
  p_client_id uuid,
  p_order_id uuid,
  p_staff uuid,
  p_staff_name text
) returns jsonb
language plpgsql as $$
declare
  v_order public.client_orders%rowtype;
begin
  if not exists (select 1 from public.client_users cu
                  where cu.client_id = p_client_id and cu.user_id = p_staff and cu.is_active) then
    raise exception 'not_client_staff' using errcode = 'P0001';
  end if;

  select * into v_order from public.client_orders
   where id = p_order_id and client_id = p_client_id
   for update;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;
  if v_order.ready_at is not null then
    return jsonb_build_object('result', 'already_ready');
  end if;
  if v_order.order_status <> 'open' or v_order.payment_status <> 'paid' then
    raise exception 'invalid_transition' using errcode = 'P0001';
  end if;

  update public.client_orders set ready_at = now(), ready_by_name = p_staff_name where id = p_order_id;
  insert into public.client_order_events (order_id, client_id, field, from_value, to_value, actor_type, actor_id, actor_name, reason)
  values (p_order_id, p_client_id, 'ready', null, 'ready_for_pickup', 'staff', p_staff, p_staff_name, null);

  return jsonb_build_object('result', 'ok');
end;
$$;

revoke all on function public.ordering_mark_ready(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.ordering_mark_ready(uuid, uuid, uuid, text) to service_role;
