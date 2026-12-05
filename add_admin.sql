-- Admin hereglegch nemeh.
-- 1) Supabase Dashboard > Authentication > Users > Add user > Create new user
--    Email: octo.nothing77@gmail.com (nuuts ugee tend oruulna, "Auto Confirm User" songono)
-- 2) Dooroh SQL-iig SQL Editor deer ajilluulna:
insert into admins (user_id)
select id from auth.users where email = 'octo.nothing77@gmail.com'
on conflict do nothing;
