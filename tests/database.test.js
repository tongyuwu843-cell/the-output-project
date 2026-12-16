import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
test('Two-person pairing, RLS, log revisions, daily totals, HKT cutoff and one push per device', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  const sql = fs.readFileSync('supabase/migrations/001_room.sql', 'utf8')
  const run = (s) => db.exec(s)
  const rows = async (s) => (await db.query(s)).rows
  const uid = (n) => '00000000-0000-4000-8000-00000000000' + n
  const login = (n) => run("reset role;set role authenticated;set app.uid='" + uid(n) + "'")
  await run(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;
 grant usage on schema auth to authenticated;
 insert into auth.users values ('${uid(1)}'),('${uid(2)}'),('${uid(3)}');
 create publication supabase_realtime;`)
  try {
    await run(sql)
  } catch (e) {
    console.error(e.message, e.position, sql.slice(e.position - 80, +e.position + 100))
    throw e
  }
  await login(1)
  await run("select pair_room(null,'jerry')")
  const room = (await rows('select * from rooms'))[0]
  await login(2)
  assert.equal((await rows('select * from rooms')).length, 0)
  await run("select pair_room('" + room.room_code + "','jerry')")
  assert.equal((await rows('select member from profiles where user_id=auth.uid()'))[0].member, 'jonus')
  await run('update profiles set ml_per_rep=5')
  assert.equal(+(await rows("select ml_per_rep from profiles where member='jerry'"))[0].ml_per_rep, 3.5)
  await run(
    'insert into push_subscriptions(endpoint,user_id,keys) values(\'https://example.org/test\',auth.uid(),\'{"auth":"example","p256dh":"example"}\')'
  )
  await login(1)
  assert.equal((await rows('select * from push_subscriptions')).length, 0)
  const add = (n) =>
    "insert into daily_logs(room_id,user_id,reps,minutes,tags) values('" +
    room.id +
    "','" +
    uid(n) +
    "',2,20,array['News'])"
  await run(add(1))
  await run('update daily_logs set steps=123')
  const [log] = await rows('select * from daily_logs')
  assert.equal(log.revision, 2)
  assert.equal(+(await rows('select * from daily_totals'))[0].milk_volume_ml, 7)
  await run('reset role')
  await run(fs.readFileSync('supabase/migrations/002_daily_steps.sql', 'utf8'))
  await login(1)
  assert.equal(+(await rows('select steps from daily_totals'))[0].steps, 123)
  assert.equal((await rows('select count(*)::int n from daily_logs'))[0].n, 2)
  await run('update daily_logs set steps=456 where is_steps')
  await assert.rejects(
    run(
      "insert into daily_logs(room_id,user_id,is_steps,steps) values('" + room.id + "',auth.uid(),true,220)"
    ),
    /unique/
  )
  await assert.rejects(run('update daily_logs set steps=20 where not is_steps'), /separate_steps/)
  await assert.rejects(run('update profiles set ml_per_rep=5'), /permission denied/)
  await login(2)
  await assert.rejects(run(add(1)), /row-level security/)
  await assert.rejects(run("update profiles set member='jerry'"), /permission denied/)
  await run('update daily_logs set steps=10;delete from daily_logs')
  assert.equal((await rows('select * from daily_logs where is_steps'))[0].steps, 456)
  await login(3)
  await assert.rejects(run("select pair_room('" + room.room_code + "','jonus')"), /expired/)
  await run("select pair_room(null,'jerry')")
  assert.equal((await rows('select * from daily_logs')).length, 0)
  await run('reset role')
  // Replace only the clock expression in a second copy of the function for a deterministic cutoff test.
  const check = sql.slice(
    sql.indexOf('create function output_private.check_reminders'),
    sql.indexOf('revoke all on function output_private.check_reminders')
  )
  for (const time of ['15:59', '16:00']) {
    await run(
      check
        .replace('create function', 'create or replace function')
        .replace(
          "now() at time zone 'Asia/Hong_Kong'",
          "(now() at time zone 'Asia/Hong_Kong')::date + time '" + time + "'"
        )
    )
    await run('select output_private.check_reminders();select output_private.check_reminders()')
    assert.equal((await rows('select * from push_queue')).length, time === '15:59' ? 0 : 1)
  }
  await run('set role service_role')
  assert.equal((await rows('select * from claim_reminders()')).length, 1)
  assert.equal((await rows('select * from claim_reminders()')).length, 0)
  await login(1)
  await run('delete from daily_logs')
  assert.equal((await rows('select * from daily_logs')).length, 0)
  assert.equal((await rows("select * from activity_feed where kind='changed'")).length, 2)
  await run('reset role')
  await run(fs.readFileSync('supabase/migrations/003_profile_names.sql', 'utf8'))
  await run("insert into auth.users values ('" + uid(4) + "'),('" + uid(5) + "')")
  await login(1)
  await run("update profiles set display_name='Alex'")
  assert.equal((await rows('select count(*)::int n from profiles where display_name is null'))[0].n, 1)
  await login(2)
  await assert.rejects(run("update profiles set display_name='alex'"), /unique/)
  await run("update profiles set display_name='Sky'")
  await login(4)
  await run("select pair_named_room(null,'Alex')")
  const invite = (await rows('select room_code from rooms'))[0].room_code
  await login(5)
  await assert.rejects(run("select pair_named_room('" + invite + "','Alex')"), /unique/)
  await run("select pair_named_room('" + invite + "','Sky')")
  assert.deepEqual(
    (await rows('select display_name from profiles order by display_name')).map((r) => r.display_name),
    ['Alex', 'Sky']
  )
})
