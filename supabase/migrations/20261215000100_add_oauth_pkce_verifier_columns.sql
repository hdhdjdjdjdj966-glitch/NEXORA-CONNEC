-- Store Salesforce PKCE verifier separately from the OAuth state digest.
-- Apply only after review in a non-production Supabase branch, then deploy the matching Edge Function.
alter table public.provider_oauth_states
  add column if not exists pkce_verifier_ciphertext text,
  add column if not exists pkce_verifier_iv text;

comment on column public.provider_oauth_states.pkce_verifier_ciphertext is
  'AES-GCM encrypted Salesforce PKCE verifier; populated only for Salesforce authorization attempts.';
comment on column public.provider_oauth_states.pkce_verifier_iv is
  'AES-GCM IV for pkce_verifier_ciphertext; populated only for Salesforce authorization attempts.';
