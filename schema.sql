create table books (
  id bigint generated always as identity primary key,
  title text not null, author text not null,
  copies int not null check (copies > 0)
);
create table members (
  id bigint generated always as identity primary key,
  name text not null
);
create table loans (
  id bigint generated always as identity primary key,
  book_id bigint not null references books(id),
  member_id bigint not null references members(id),
  due_date date not null,
  returned_at date
);
alter table books enable row level security;
alter table members enable row level security;
alter table loans enable row level security;
create policy "read" on books for select to anon using (true);
create policy "add" on books for insert to anon with check (true);
create policy "read" on members for select to anon using (true);
create policy "add" on members for insert to anon with check (true);
create policy "read" on loans for select to anon using (true);
create policy "add" on loans for insert to anon with check (true);
create policy "return" on loans for update to anon using (true) with check (true);
grant select, insert on books, members, loans to anon;
grant update on loans to anon;
