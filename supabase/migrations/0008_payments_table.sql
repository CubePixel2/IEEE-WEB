-- Payments tracking table for Razorpay Checkout & Direct UPI QR verification (0008_payments_table.sql)

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  plan_id text not null check (plan_id in ('monthly', 'semester', 'annual')),
  amount_inr integer not null check (amount_inr > 0),
  method text not null check (method in ('razorpay', 'upi_manual')),
  status text not null check (status in ('created', 'pending_verification', 'paid', 'failed', 'rejected')),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_signature text,
  utr_number text,
  payer_note text,
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_user_id on public.payments(user_id, created_at desc);
create index if not exists idx_payments_status on public.payments(status, created_at desc);
create index if not exists idx_payments_reviewed_by on public.payments(reviewed_by);

-- Prevent duplicate UTR reuse across non-rejected manual UPI payments
create unique index if not exists idx_payments_unique_active_utr
  on public.payments (upper(trim(utr_number)))
  where utr_number is not null and status <> 'rejected';

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at
before update on public.payments
for each row execute function private.set_updated_at();

alter table public.payments enable row level security;
revoke all on public.payments from anon, authenticated;
grant select on public.payments to authenticated;

drop policy if exists "payments_select_own_or_admin" on public.payments;
create policy "payments_select_own_or_admin" on public.payments
  for select to authenticated
  using (user_id = (select auth.uid()) or private.has_min_role('admin'));
