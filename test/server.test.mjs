import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import test from 'node:test';

test('beatapi-kling-4-5-mcp stdio initialize, tools/list, and zero-key specs & cost tools pass', async () => {
  const child = spawn(process.execPath, ['dist/index.js'], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, BEATAPI_API_KEY: '' },
  });
  let buf = '';
  const pending = new Map();
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buf += chunk;
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined && pending.has(msg.id)) {
        const fn = pending.get(msg.id);
        pending.delete(msg.id);
        fn(msg);
      }
    }
  });
  let id = 1;
  const call = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const reqId = id++;
      const t = setTimeout(() => reject(new Error('timeout ' + method)), 8000);
      pending.set(reqId, (msg) => {
        clearTimeout(t);
        resolve(msg);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: reqId, method, params }) + '\n');
    });
  try {
    const init = await call('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0' },
    });
    assert.equal(init.result.serverInfo.name, 'beatapi-kling-4-5-mcp');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }) + '\n');

    const list = await call('tools/list');
    const names = list.result.tools.map((t) => t.name);
    assert.ok(names.includes('kling45_text_to_video'));
    assert.ok(names.includes('kling45_image_to_video'));
    assert.ok(names.includes('kling45_finalize_draft'));
    assert.ok(names.includes('kling45_get_task'));
    assert.ok(names.includes('kling45_pricing_and_specs'));
    assert.ok(names.includes('kling45_estimate_cost'));

    const specs = await call('tools/call', { name: 'kling45_pricing_and_specs', arguments: {} });
    assert.equal(specs.result.isError, undefined);
    const parsed = JSON.parse(specs.result.content[0].text);
    assert.equal(parsed.defaultModel, 'kling-v4.5-preview');
    assert.equal(parsed.status, 'live');
    assert.equal(parsed.duration.min, 4);
    assert.equal(parsed.duration.max, 45);

    const cost = await call('tools/call', {
      name: 'kling45_estimate_cost',
      arguments: { duration: 8, draft_takes: 1, final_renders: 1 },
    });
    assert.equal(cost.result.isError, undefined);
    const costParsed = JSON.parse(cost.result.content[0].text);
    assert.equal(costParsed.breakdown_usd.draft_480p, 0.392);
    assert.equal(costParsed.breakdown_usd.final_1080p, 1.2608);
    assert.equal(costParsed.total_usd, 1.6528);
  } finally {
    child.kill('SIGTERM');
  }
});
