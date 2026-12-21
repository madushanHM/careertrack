begin;
create table public.applications(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 company text not null check(length(trim(company)) between 1 and 100),
 title text not null check(length(trim(title)) between 1 and 150),
 stage text not null check(stage in ('Saved','Applied','Interview','Offer','Accepted','Rejected')),
 salary text check(length(salary)<=80), location text check(length(location)<=150),
 url text check(length(url)<=2000 and (url='' or url ~ '^https?://[^[:space:]]+$')),
 notes text check(length(notes)<=5000), interview timestamptz, deadline date,
 created timestamptz not null default now(), updated timestamptz not null default now()
);
create table public.activity(
 id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users on delete cascade,
 message text not null, created timestamptz not null default now()
);
create index on public.applications(owner,updated desc);
create index on public.activity(owner,created desc);
alter table public.applications enable row level security;
alter table public.activity enable row level security;
revoke all on public.applications,public.activity from public,anon,authenticated;
grant select,delete on public.applications to authenticated;
grant insert(company,title,stage,salary,location,url,notes,interview,deadline),update(company,title,stage,salary,location,url,notes,interview,deadline) on public.applications to authenticated;
grant select on public.activity to authenticated;
create policy own on public.applications to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
create policy own on public.activity for select to authenticated using(owner=auth.uid());
create function public.log_change() returns trigger language plpgsql security definer set search_path='' as $$
declare r public.applications;
begin
 if tg_op='DELETE' then r:=old; else new.updated:=now(); r:=new; end if;
 if exists(select 1 from auth.users where id=r.owner) then
 insert into public.activity(owner,message) values(r.owner,
 case when tg_op='DELETE' then 'Deleted' when tg_op='INSERT' then 'Added' when old.stage<>new.stage then 'Moved' else 'Updated' end
 ||' '||r.title||' at '||r.company||' · '||r.stage);
 end if;
 return r;
end $$;
create trigger history before insert or update or delete on public.applications for each row execute function public.log_change();
commit;
