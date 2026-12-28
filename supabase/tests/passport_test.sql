-- Passport checks: stamps and photos stay private until both households share, and strangers only ever see a number.
create temp table p_res(n serial, name text, ok boolean, info text);
grant all on p_res to authenticated, anon; grant usage on sequence p_res_n_seq to authenticated, anon;
create function pg_temp.id(k text) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-' || lpad(k, 12, '0'))::uuid $$;
insert into auth.users(id,email) select pg_temp.id('a'||i), 'pp'||i||'@test.invalid' from generate_series(1,12) i;
insert into households(id,name,join_code,friend_code) select pg_temp.id('c'||i), 'PP House '||i, 'PJ'||lpad(i::text,6,'0'), 'PF'||lpad(i::text,6,'0') from generate_series(1,12) i;
insert into members(user_id,household_id,display_name) select pg_temp.id('a'||i), pg_temp.id('c'||i), 'P'||i from generate_series(1,12) i;
insert into friendships(household_id,friend_household_id) values (pg_temp.id('c1'),pg_temp.id('c2')),(pg_temp.id('c2'),pg_temp.id('c1'));
create function pg_temp.be(i int) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id('a'||i), 'role','authenticated')::text, true) $$;
create function pg_temp.r(t text, o boolean, i text default null) returns void language sql as $$ insert into p_res(name,ok,info) values (t,o,i) $$;

insert into p_res(name,ok) values ('seasons follow the calendar', season_of('2026-12-01')='2026-winter' and season_of('2027-02-28')='2026-winter' and season_of('2027-03-01')='2027-spring' and season_of('2027-08-31')='2027-summer' and season_of('2027-09-01')='2027-autumn');

set local role authenticated; select pg_temp.be(1);
do $$ declare n int; s text; d date := (now() at time zone 'Europe/Zurich')::date; begin
  insert into stamps(household_id,source,ref,title,canton,boxes,been_on) values (my_household(),'place','rigi','Rigi','SZ','{fog}',d) returning season into s;
  perform pg_temp.r('a family can stamp a place, and the season is set for them', s = season_of(d), s);
  begin insert into stamps(household_id,source,ref,title,been_on) values (my_household(),'place','rigi','Rigi again',d); perform pg_temp.r('the same place counts once a season', false); exception when unique_violation then perform pg_temp.r('the same place counts once a season', true); end;
  insert into stamps(household_id,source,ref,title,been_on,approx) values (my_household(),'place','rigi','Rigi',d-400,true); perform pg_temp.r('an older visit to the same place can be added', true);
  begin insert into stamps(household_id,source,title,been_on) values (my_household(),'own','Tomorrow',d+5); perform pg_temp.r('future days are refused', false); exception when others then perform pg_temp.r('future days are refused', true); end;
  begin insert into stamps(household_id,source,title,been_on) values (pg_temp.id('c2'),'own','Evil',d); perform pg_temp.r('cannot stamp for another family', false); exception when others then perform pg_temp.r('cannot stamp for another family', true); end;
  begin insert into stamps(household_id,source,title,been_on,visible_from) values (my_household(),'own','Early',d,now()); perform pg_temp.r('cannot set when friends see it', false); exception when insufficient_privilege then perform pg_temp.r('cannot set when friends see it', true); end;
  insert into stamp_photos(stamp_id,household_id,path,shared) select id, my_household(), my_household()||'/aaaaaaaa-1.jpg', true from stamps where not approx;
  insert into storage.objects(bucket_id,name) values ('postcards', my_household()||'/aaaaaaaa-1.jpg');
  begin insert into storage.objects(bucket_id,name) values ('postcards', pg_temp.id('c2')||'/x.jpg'); perform pg_temp.r('cannot put files in another family''s folder', false); exception when others then perform pg_temp.r('cannot put files in another family''s folder', true); end;
  begin update stamp_photos set hidden = false; perform pg_temp.r('owner cannot undo a report', false); exception when insufficient_privilege then perform pg_temp.r('owner cannot undo a report', true); end;
  begin update stamp_photos set path = pg_temp.id('c2')||'/aaaaaaaa-1.jpg'; perform pg_temp.r('photo path must stay in the own folder', false); exception when others then perform pg_temp.r('photo path must stay in the own folder', true); end;
end $$;
reset role;
-- pretend it's the next morning
alter table stamps disable trigger user; alter table stamp_photos disable trigger user;
update stamps set visible_from = now() - interval '1 hour' where household_id = pg_temp.id('c1') and not approx;
update stamp_photos set visible_from = now() - interval '1 hour';

set local role authenticated; select pg_temp.be(2);
do $$ declare n int; m int; begin
  select count(*) into n from stamps; select count(*) into m from stamp_photos; perform pg_temp.r('a friend sees nothing by default', n=0 and m=0, n||'/'||m);
  select count(*) into n from storage.objects; perform pg_temp.r('a friend cannot open the file by default', n=0, n::text);
  update friendships set share_stamps = true where household_id = my_household();
  select count(*) into n from stamps; perform pg_temp.r('switching on one side only shows nothing', n=0, n::text);
  update friendships set share_stamps = true where household_id = pg_temp.id('c1'); get diagnostics n = row_count; perform pg_temp.r('cannot switch it on for the other family', n=0, n::text);
end $$;
reset role; set local role authenticated; select pg_temp.be(1); update friendships set share_stamps = true where household_id = my_household(); reset role;
set local role authenticated; select pg_temp.be(2);
do $$ declare n int; m int; k int; begin
  select count(*) into n from stamps; select count(*) into m from stamp_photos; select count(*) into k from storage.objects; perform pg_temp.r('with both on, a friend sees the stamp and the shared photo', n=1 and m=1 and k=1, n||'/'||m||'/'||k);
  delete from stamps; get diagnostics n = row_count; perform pg_temp.r('a friend cannot delete them', n=0, n::text);
end $$;
reset role; set local role authenticated; select pg_temp.be(1); update stamp_photos set shared = false; reset role;
set local role authenticated; select pg_temp.be(2);
do $$ declare m int; k int; begin select count(*) into m from stamp_photos; select count(*) into k from storage.objects; perform pg_temp.r('an unshared photo disappears for friends, file included', m=0 and k=0, m||'/'||k); end $$;
reset role; update stamp_photos set shared = true, visible_from = now() + interval '5 hours';
set local role authenticated; select pg_temp.be(2);
do $$ declare m int; begin select count(*) into m from stamp_photos; perform pg_temp.r('a new photo waits until the next morning', m=0, m::text); end $$;
reset role; update stamp_photos set visible_from = now() - interval '1 hour';
set local role authenticated; select pg_temp.be(3);
do $$ declare n int; m int; k int; p uuid; begin
  select count(*) into n from stamps; select count(*) into m from stamp_photos; select count(*) into k from storage.objects; perform pg_temp.r('a stranger sees no stamps, photos or files', n=0 and m=0 and k=0, n||'/'||m||'/'||k);
  select count(*) into n from been_counts(array['rigi']); perform pg_temp.r('no number below 10 families', n=0, n::text);
end $$;
reset role;
insert into stamps(household_id,source,ref,title,been_on,season) select pg_temp.id('c'||i),'place','rigi','Rigi',current_date, season_of((now() at time zone 'Europe/Zurich')::date) from generate_series(3,10) i;
set local role authenticated; select pg_temp.be(11);
do $$ declare n int; begin select count(*) into n from been_counts(array['rigi']); perform pg_temp.r('nine families: still no number', n=0, n::text); end $$;
reset role; insert into stamps(household_id,source,ref,title,been_on,season) values (pg_temp.id('c12'),'place','rigi','Rigi',current_date, season_of((now() at time zone 'Europe/Zurich')::date));
set local role authenticated; select pg_temp.be(11);
do $$ declare n int; begin select families into n from been_counts(array['rigi']); perform pg_temp.r('ten families: the number shows', n=10, n::text); end $$;
reset role; select set_config('test.photo', (select id::text from stamp_photos limit 1), true);
set local role authenticated; select pg_temp.be(3);
do $$ begin perform report_photo(current_setting('test.photo')::uuid); perform pg_temp.r('a stranger cannot report by guessing', false); exception when others then perform pg_temp.r('a stranger cannot report by guessing', true); end $$;
reset role; set local role authenticated; select pg_temp.be(2);
do $$ declare m int; begin perform report_photo(current_setting('test.photo')::uuid,'x'); select count(*) into m from stamp_photos; perform pg_temp.r('a reported photo is hidden at once', m=0, m::text); end $$;
do $$ begin perform admin_photo_decide(current_setting('test.photo')::uuid, true); perform pg_temp.r('only an admin can bring it back', false); exception when others then perform pg_temp.r('only an admin can bring it back', true); end $$;
insert into household_blocks(household_id,blocked_household_id) values (my_household(), pg_temp.id('c1'));
do $$ declare n int; begin select count(*) into n from stamps; perform pg_temp.r('blocking hides their stamps', n=0, n::text); end $$;
reset role; insert into stamps(household_id,source,title,been_on,season,visible_from) values (pg_temp.id('c2'),'own','Secret',current_date,'2026-winter',now()-interval '1 day');
set local role authenticated; select pg_temp.be(1);
do $$ declare n int; begin select count(*) into n from stamps where household_id = pg_temp.id('c2'); perform pg_temp.r('and they cannot see yours either', n=0, n::text); end $$;
do $$ declare n int; begin perform delete_my_account(); perform pg_temp.r('deleting the account works', true); end $$;
reset role;
do $$ declare n int; m int; begin select count(*) into n from stamps where household_id = pg_temp.id('c1'); select count(*) into m from stamp_photos; perform pg_temp.r('and takes the stamps and photos along', n=0 and m=0, n||'/'||m); end $$;
set local role anon;
do $$ begin perform 1 from stamps; perform pg_temp.r('signed-out visitors cannot read stamps', false); exception when insufficient_privilege then insert into p_res(name,ok) values ('signed-out visitors cannot read stamps', true); end $$;
do $$ begin perform been_counts(array['rigi']); insert into p_res(name,ok) values ('signed-out visitors cannot read numbers', false); exception when insufficient_privilege then insert into p_res(name,ok) values ('signed-out visitors cannot read numbers', true); end $$;
reset role;
select name, ok, info from p_res order by n;
