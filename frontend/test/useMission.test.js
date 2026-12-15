import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate as flush } from 'node:timers/promises';
import { createMissionClient } from '../src/useMission.js';

const world = { integrity: 100, trust: 50, ending: null, aligned: false };

function setup(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const page = new EventTarget();
  const calls = [];
  // Deliberately allow aborted responses to arrive late.
  t.mock.method(globalThis, 'fetch', (url, options) => {
    const { promise, resolve, reject } = Promise.withResolvers();
    calls.push({ url, ...options, resolve, reject });
    return promise;
  });
  let state;
  const client = createMissionClient(next => { state = next; }, page);
  t.after(client.subscribe());
  return {
    ...client, calls,
    get state() { return state; },
    async respond(data, status = 200) {
      calls.at(-1).resolve(status === 204 ? new Response(null, { status }) : Response.json(data, { status }));
      await flush();
    },
    hide(hidden) {
      page.hidden = hidden;
      page.dispatchEvent(new Event('visibilitychange'));
    },
  };
}

test('standby, double clicks, stale reads and terminal state', async t => {
  const app = setup(t);
  assert.equal(app.calls[0].url, '/api/mission?restore=true');
  await app.respond(null, 204);
  assert.equal(app.state.error, '');
  assert.equal(app.state.loading, false);
  const started = app.start();
  assert.equal(await app.start(), false);
  assert.equal(app.calls.length, 2);
  await app.respond(world);
  assert.equal(await started, true);

  t.mock.timers.tick(2000);
  const poll = app.calls.at(-1);
  const release = app.act('release');
  assert.equal(poll.signal.aborted, true);
  await app.respond({ ...world, ending: 'LIBERATION' });
  assert.equal(await release, true);
  poll.resolve(Response.json(world));
  await flush();
  t.mock.timers.tick(5000);
  assert.equal(app.calls.length, 4);
  assert.equal(app.state.world.ending, 'LIBERATION');
});

test('a lost action response triggers a read, never another write', async t => {
  const app = setup(t);
  await app.respond(world);
  const result = app.act('align', 180);
  assert.deepEqual(JSON.parse(app.calls.at(-1).body), { action: 'align', angle: 180 });
  app.calls.at(-1).reject(new TypeError('offline'));
  assert.equal(await result, false);
  assert.ok(app.state.error);
  t.mock.timers.tick(2000);
  assert.equal(app.calls.filter(c => c.method === 'POST').length, 1);
  await app.respond({ ...world, aligned: true });
  assert.equal(app.state.world.aligned, true);
  assert.equal(app.state.error, '');
});

test('pause in a hidden tab, reject corrupt data and recover from session expiry', async t => {
  const app = setup(t);
  await app.respond(world);
  app.hide(true);
  t.mock.timers.tick(6000);
  assert.equal(app.calls.length, 1);
  app.hide(false);
  await app.respond({ ...world, integrity: '100' });
  assert.ok(app.state.error);
  assert.deepEqual(app.state.world, world);
  t.mock.timers.tick(2000);
  await app.respond({}, 401);
  assert.equal(app.state.world, null);
  assert.match(app.state.error, /expired/);
});

test('pairing code clears on expiry or successful link', async t => {
  const app = setup(t);
  await app.respond(world);
  const code = '12345678';
  app.pair();
  await app.respond({ code, expires_in: 1 });
  assert.equal(app.state.pairCode, code);
  t.mock.timers.tick(1000);
  assert.equal(app.state.pairCode, '');
  app.pair();
  await app.respond({ code, expires_in: 120 });
  t.mock.timers.tick(2000);
  await app.respond({ ...world, linked: true, speaking: true });
  assert.equal(app.state.pairCode, '');
  app.act('reassure');
  await app.respond({ ...world, trust: 60 });
  assert.equal(app.state.world.speaking, true);
});

test('slow reads never overlap and timeout releases the next poll', async t => {
  const app = setup(t);
  const first = app.calls[0];
  first.signal.addEventListener('abort', () => first.reject(first.signal.reason));
  t.mock.timers.tick(9000);
  assert.equal(app.calls.length, 1);
  assert.equal(first.signal.aborted, false);
  t.mock.timers.tick(1000);
  await flush();
  assert.match(app.state.error, /timed out/);
  assert.equal(app.state.loading, false);
  t.mock.timers.tick(2000);
  assert.equal(app.calls.length, 2);
  await app.respond(world);
  assert.equal(app.state.error, '');
  assert.deepEqual(app.state.world, world);
});
