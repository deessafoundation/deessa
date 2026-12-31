-- Apply before deploying the newsletter consent flow. No email is sent by this migration.
BEGIN;

ALTER TABLE public.newsletter_subscriptions
  ADD COLUMN IF NOT EXISTS confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS consent_text text,
  ADD COLUMN IF NOT EXISTS consent_version text;

-- Never invent consent for legacy records. Existing NULL confirmed_at values stay NULL.
UPDATE public.newsletter_subscriptions
SET status = CASE WHEN status = 'bounced' THEN 'bounced' ELSE 'unsubscribed' END,
    is_active = false
WHERE is_active IS NOT TRUE OR status IS NULL OR status IN ('unsubscribed', 'bounced');
ALTER TABLE public.newsletter_subscriptions
  ALTER COLUMN status SET NOT NULL,
  ALTER COLUMN is_active SET NOT NULL;
ALTER TABLE public.newsletter_subscriptions
  ADD CONSTRAINT newsletter_status_consistent CHECK (is_active = (status = 'active'));
ALTER TABLE public.newsletter_subscriptions DROP CONSTRAINT IF EXISTS newsletter_subscriptions_source_check;
ALTER TABLE public.newsletter_subscriptions ADD CONSTRAINT newsletter_subscriptions_source_check
  CHECK (source IN ('footer', 'homepage_popup', 'event_registration', 'donation', 'manual_admin', 'import', 'website_signup'));

CREATE TABLE public.newsletter_subscription_requests (
  email text PRIMARY KEY,
  name text,
  confirmation_token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  requested_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  consent_text text NOT NULL,
  consent_version text NOT NULL
);

CREATE TABLE public.newsletter_consent_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id uuid NOT NULL REFERENCES public.newsletter_subscriptions(id) ON DELETE CASCADE,
  event text NOT NULL CHECK (event IN ('confirmed', 'unsubscribed')),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  consent_text text,
  consent_version text
);

ALTER TABLE public.newsletter_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscription_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_consent_events ENABLE ROW LEVEL SECURITY;

-- All access is through service-role server code, with admin checks on management actions.
-- Remove ALL legacy policies, including anonymous insertion and unrestricted reads.
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename IN (
      'newsletter_subscriptions', 'newsletter_campaigns',
      'newsletter_subscription_requests', 'newsletter_consent_events'
    )
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
  END LOOP;
END $$;
REVOKE ALL ON public.newsletter_subscriptions, public.newsletter_campaigns,
  public.newsletter_subscription_requests, public.newsletter_consent_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.newsletter_subscriptions, public.newsletter_campaigns,
  public.newsletter_subscription_requests, public.newsletter_consent_events TO service_role;

CREATE OR REPLACE FUNCTION public.request_newsletter_confirmation(
  p_email text, p_name text, p_consent_text text, p_consent_version text
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE result uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(p_email));
  DELETE FROM newsletter_subscription_requests WHERE expires_at < now();
  IF EXISTS (SELECT 1 FROM newsletter_subscriptions WHERE email = p_email AND
    (status = 'bounced' OR (status = 'active' AND is_active AND confirmed_at IS NOT NULL))) THEN
    RETURN NULL;
  END IF;
  INSERT INTO newsletter_subscription_requests (email, name, consent_text, consent_version)
  VALUES (p_email, p_name, p_consent_text, p_consent_version)
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name, confirmation_token = gen_random_uuid(), requested_at = now(),
    expires_at = now() + interval '24 hours', consent_text = EXCLUDED.consent_text,
    consent_version = EXCLUDED.consent_version
  WHERE newsletter_subscription_requests.requested_at < now() - interval '30 minutes'
  RETURNING confirmation_token INTO result;
  RETURN result;
END $$;

CREATE OR REPLACE FUNCTION public.confirm_newsletter_subscription(p_token uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE req newsletter_subscription_requests%ROWTYPE; sub_id uuid;
BEGIN
  SELECT * INTO req FROM newsletter_subscription_requests WHERE confirmation_token = p_token;
  IF NOT FOUND THEN RETURN false; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(req.email));
  SELECT * INTO req FROM newsletter_subscription_requests
    WHERE confirmation_token = p_token AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM newsletter_subscriptions WHERE email = req.email AND status = 'bounced') THEN
    DELETE FROM newsletter_subscription_requests WHERE confirmation_token = p_token;
    RETURN false;
  END IF;
  INSERT INTO newsletter_subscriptions
    (email, name, source, status, is_active, confirmed_at, consent_at, consent_text, consent_version)
  VALUES (req.email, req.name, 'website_signup', 'active', true, now(), req.requested_at, req.consent_text, req.consent_version)
  ON CONFLICT (email) DO UPDATE SET
    name = COALESCE(EXCLUDED.name, newsletter_subscriptions.name),
    status = 'active', is_active = true, unsubscribed_at = NULL, confirmed_at = now(),
    consent_at = EXCLUDED.consent_at, consent_text = EXCLUDED.consent_text,
    consent_version = EXCLUDED.consent_version, updated_at = now()
  RETURNING id INTO sub_id;
  INSERT INTO newsletter_consent_events (subscriber_id, event, consent_text, consent_version)
    VALUES (sub_id, 'confirmed', req.consent_text, req.consent_version);
  DELETE FROM newsletter_subscription_requests WHERE confirmation_token = p_token;
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.unsubscribe_newsletter_by_token(token_input uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE sub newsletter_subscriptions%ROWTYPE;
BEGIN
  SELECT * INTO sub FROM newsletter_subscriptions WHERE unsubscribe_token = token_input;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false); END IF;
  PERFORM pg_advisory_xact_lock(hashtext(sub.email));
  UPDATE newsletter_subscriptions SET status = 'unsubscribed', is_active = false,
    confirmed_at = NULL, unsubscribed_at = COALESCE(unsubscribed_at, now()), updated_at = now()
    WHERE id = sub.id;
  -- A confirmation requested before this opt-out must not restore the subscription.
  DELETE FROM newsletter_subscription_requests WHERE email = sub.email;
  RETURN jsonb_build_object('success', true);
END $$;

-- Admin suppressions also invalidate pending confirmation requests and confirmation evidence.
CREATE FUNCTION public.record_newsletter_suppression()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.status <> 'active' OR NEW.is_active IS NOT TRUE THEN
    NEW.confirmed_at := NULL;
    DELETE FROM newsletter_subscription_requests WHERE email = NEW.email;
    IF NEW.status = 'unsubscribed' AND OLD.status IS DISTINCT FROM 'unsubscribed' THEN
      INSERT INTO newsletter_consent_events (subscriber_id, event) VALUES (NEW.id, 'unsubscribed');
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.record_newsletter_suppression() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER newsletter_suppression BEFORE UPDATE OF status, is_active ON public.newsletter_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.record_newsletter_suppression();

CREATE FUNCTION public.record_newsletter_acceptance(p_subscriber_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  UPDATE newsletter_subscriptions
  SET emails_sent_count = COALESCE(emails_sent_count, 0) + 1,
    last_emailed_at = now(), updated_at = now()
  WHERE id = p_subscriber_id;
$$;
REVOKE ALL ON FUNCTION public.record_newsletter_acceptance(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_newsletter_acceptance(uuid) TO service_role;

-- Disable the old consent bypass, even for stale application code.
CREATE OR REPLACE FUNCTION public.resubscribe_newsletter_by_token(token_input uuid)
RETURNS jsonb LANGUAGE sql SET search_path = public, pg_temp AS $$
  SELECT jsonb_build_object('success', false, 'error', 'Email confirmation is required');
$$;

REVOKE ALL ON FUNCTION public.request_newsletter_confirmation(text, text, text, text),
  public.confirm_newsletter_subscription(uuid), public.unsubscribe_newsletter_by_token(uuid),
  public.resubscribe_newsletter_by_token(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_newsletter_confirmation(text, text, text, text),
  public.confirm_newsletter_subscription(uuid), public.unsubscribe_newsletter_by_token(uuid) TO service_role;

COMMIT;
