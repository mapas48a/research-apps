import { test } from 'node:test';
import assert from 'node:assert/strict';
import { body, handle } from '../src/lib/backend.js';

const encoder = new TextEncoder();
const request = stream => ({ body: stream });
const complete = text => new ReadableStream({
  start(controller) { controller.enqueue(encoder.encode(text)); controller.close(); },
});

test('reads normal JSON and accepts exactly 16 KiB', async () => {
  assert.deepEqual(await body(request(complete('{"ok":true}'))), { ok: true });
  const value = 'a'.repeat(16376);
  assert.deepEqual(await body(request(complete(`{"x":"${value}"}`))), { x: value });
});

test('rejects oversized body without waiting for cancellation', async () => {
  let cancelled = false;
  const stream = new ReadableStream({
    start(controller) { controller.enqueue(encoder.encode('x'.repeat(16385))); },
    cancel() { cancelled = true; return new Promise(() => {}); },
  });
  assert.equal((await handle(body)(request(stream))).status, 413);
  assert.equal(cancelled, true);
  assert.equal(stream.locked, false);
});

test('incomplete and slowly arriving bodies time out absolutely', { timeout: 20000 }, async () => {
  let cancelled = false, controller;
  const incomplete = new ReadableStream({
    start(c) { c.enqueue(encoder.encode('{')); },
    cancel() { cancelled = true; return new Promise(() => {}); },
  });
  const slow = new ReadableStream({ start(c) { controller = c; c.enqueue(encoder.encode('{')); } });
  const interval = setInterval(() => controller.enqueue(encoder.encode(' ')), 1000);
  try {
    const [response, slowResponse] = await Promise.all([handle(body)(request(incomplete)), handle(body)(request(slow))]);
    assert.equal(response.status, 408);
    assert.equal(slowResponse.status, 408);
    assert.equal(cancelled, true);
    assert.equal(incomplete.locked, false);
    assert.equal(slow.locked, false);
  } finally { clearInterval(interval); }
});

test('preserves stream errors and releases the reader', async () => {
  const failure = new Error('stream failed');
  const stream = new ReadableStream({ start(controller) { controller.error(failure); } });
  await assert.rejects(body(request(stream)), error => error === failure);
  assert.equal(stream.locked, false);
});
