-- Site content edited from /admin/site (page photos, gallery…): one JSON value per key.
create table if not exists site_content (
  id         text        primary key,
  value      jsonb       not null,
  updated_at timestamptz not null default now()
);

alter table site_content enable row level security;
