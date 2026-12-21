-- Sri Sakthi Kitchen: secure monthly invoice cron bridge
-- Run once in Supabase SQL Editor as postgres.
-- Allows only service_role to invoke the existing admin-guarded generator.

CREATE OR REPLACE FUNCTION public.cron_generate_monthly_invoice(
  p_customer_id uuid,
  p_month date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'service_role only';
  END IF;

  -- The existing generator checks the configured admin UUID.
  -- This scoped claim is set only inside this protected function.
  PERFORM set_config(
    'request.jwt.claim.sub',
    '6470eaec-093f-440d-8bf9-0853a9206131',
    true
  );

  RETURN public.generate_monthly_invoice(p_customer_id, p_month);
END;
$$;

REVOKE ALL ON FUNCTION public.cron_generate_monthly_invoice(uuid, date)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.cron_generate_monthly_invoice(uuid, date)
  TO service_role;
