-- Kho ảnh của quà Noel. Chạy MỘT lần trong SQL Editor của dự án Supabase dùng chung.
-- Chỉ tạo thứ có tiền tố gift_, không đụng bảng nào sẵn có.
-- Máy chủ chỉ giữ ảnh và lời ghi đã mã hóa; khóa nằm trong link (#k=), không gửi lên đây.
-- Ai có link thì xem và sửa được. "Xóa" chỉ ẩn đi, khôi phục bằng: update public.gift_photos set hidden = false where id = '...';
-- Gỡ sạch sau mùa Noel:
--   drop table public.gift_photos, public.gift_albums;
--   drop function public.gift_check, public.gift_list, public.gift_get, public.gift_add, public.gift_replace, public.gift_hide;

begin;

-- Album do chủ quà đăng ký trước, người ngoài không tự tạo được.
create table if not exists public.gift_albums (
  album text primary key check (album ~ '^[a-z0-9]{16}$'),
  write_hash text not null check (write_hash ~ '^[a-f0-9]{64}$')
);

create table if not exists public.gift_photos (
  id uuid primary key default gen_random_uuid(),
  album text not null references public.gift_albums on delete cascade,
  data text not null check (length(data) <= 700000),
  note text not null default '' check (length(note) <= 600),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists gift_photos_album on public.gift_photos (album, created_at);

-- Không có policy nào: không đọc, ghi thẳng vào bảng được, chỉ đi qua các hàm bên dưới.
alter table public.gift_albums enable row level security;
alter table public.gift_photos enable row level security;
revoke all on public.gift_albums, public.gift_photos from anon, authenticated;

create or replace function public.gift_check(p_album text, p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.gift_albums a
    where a.album = p_album and a.write_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
  ) then
    raise exception 'Link không đúng' using errcode = '28000';
  end if;
end $$;

create or replace function public.gift_list(p_album text, p_token text) returns table (id uuid, note text)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gift_check(p_album, p_token);
  return query
    select p.id, p.note from public.gift_photos p
    where p.album = p_album and not p.hidden
    order by p.created_at, p.id;
end $$;

create or replace function public.gift_get(p_album text, p_token text, p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gift_check(p_album, p_token);
  return (select p.data from public.gift_photos p where p.id = p_id and p.album = p_album and not p.hidden);
end $$;

-- Tối đa 12 ảnh đang hiện, 60 ảnh tính cả ảnh đã ẩn, để không ai làm đầy cơ sở dữ liệu.
create or replace function public.gift_add(p_album text, p_token text, p_data text, p_note text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  perform public.gift_check(p_album, p_token);
  perform 1 from public.gift_albums a where a.album = p_album for update; -- hai người thêm cùng lúc thì xếp hàng
  if (select count(*) from public.gift_photos p where p.album = p_album and not p.hidden) >= 12 then
    raise exception 'Album đã đủ 12 ảnh';
  end if;
  if (select count(*) from public.gift_photos p where p.album = p_album) >= 60 then
    raise exception 'Album đã đổi ảnh quá nhiều lần';
  end if;
  insert into public.gift_photos (album, data, note) values (p_album, p_data, coalesce(p_note, ''))
  returning gift_photos.id into new_id;
  return new_id;
end $$;

-- Đổi ảnh trong một lần: ẩn ảnh cũ và thêm ảnh mới giữ nguyên vị trí (created_at của ảnh cũ).
-- Không có trạng thái nửa vời (mất ảnh cũ mà chưa có ảnh mới), và dùng được cả khi album đã đủ 12 ảnh.
create or replace function public.gift_replace(p_album text, p_token text, p_old uuid, p_data text, p_note text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  old_at timestamptz;
  new_id uuid;
begin
  perform public.gift_check(p_album, p_token);
  perform 1 from public.gift_albums a where a.album = p_album for update;
  select p.created_at into old_at from public.gift_photos p where p.id = p_old and p.album = p_album and not p.hidden;
  if old_at is null then
    raise exception 'Ảnh này không còn trong album';
  end if;
  if (select count(*) from public.gift_photos p where p.album = p_album) >= 60 then
    raise exception 'Album đã đổi ảnh quá nhiều lần';
  end if;
  update public.gift_photos p set hidden = true where p.id = p_old;
  insert into public.gift_photos (album, data, note, created_at) values (p_album, p_data, coalesce(p_note, ''), old_at)
  returning gift_photos.id into new_id;
  return new_id;
end $$;

create or replace function public.gift_hide(p_album text, p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gift_check(p_album, p_token);
  update public.gift_photos p set hidden = true where p.id = p_id and p.album = p_album;
end $$;

revoke execute on function
  public.gift_check(text, text),
  public.gift_list(text, text),
  public.gift_get(text, text, uuid),
  public.gift_add(text, text, text, text),
  public.gift_replace(text, text, uuid, text, text),
  public.gift_hide(text, text, uuid)
from public, anon, authenticated;

grant execute on function
  public.gift_list(text, text),
  public.gift_get(text, text, uuid),
  public.gift_add(text, text, text, text),
  public.gift_replace(text, text, uuid, text, text),
  public.gift_hide(text, text, uuid)
to anon, authenticated;

commit;
