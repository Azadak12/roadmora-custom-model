/* Checks that api.js renews a stale login once and retries. No real network calls. */
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { supabase } = await vite.ssrLoadModule('/src/lib/supabaseClient.js');
const api = await vite.ssrLoadModule('/src/lib/api.js');
after(() => vite.close());

let token, refreshes, refreshError, calls;
beforeEach(() => {
  token = 'stale'; refreshes = 0; refreshError = null; calls = [];
  supabase.auth.getSession = async () => ({ data: { session: { access_token: token } } });
  supabase.auth.refreshSession = async () => {
    refreshes += 1;
    if (!refreshError) token = 'fresh';
    return { error: refreshError };
  };
  globalThis.fetch = async (url, options) => {
    calls.push(options);
    return options.headers.Authorization === 'Bearer fresh'
      ? Response.json({ ok: true })
      : Response.json({ detail: 'Invalid or expired token' }, { status: 401 });
  };
});

test('stale token is renewed and the read retried', async () => {
  assert.deepEqual(await api.getAdminStats(), { ok: true });
  assert.equal(refreshes, 1);
  assert.equal(calls.length, 2);
});

test('retried write keeps its method, body and content type', async () => {
  await api.postAssessment({ a: 1 });
  assert.equal(calls[1].method, 'POST');
  assert.equal(calls[1].body, '{"a":1}');
  assert.equal(calls[1].headers['Content-Type'], 'application/json');
});

test('valid token does not trigger a refresh', async () => {
  token = 'fresh';
  await api.getResults();
  assert.equal(refreshes, 0);
  assert.equal(calls.length, 1);
});

test('failed renewal reports the error without retrying', async () => {
  refreshError = new Error('revoked');
  await assert.rejects(api.getAdminUsers(), /Invalid or expired token/);
  assert.equal(calls.length, 1);
});
