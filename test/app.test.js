const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");

async function withServer(deps, fn) {
  const server = createApp(deps).listen(0);
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
  }
}

test("health returns ok", async () => {
  await withServer({}, async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: "ok" });
  });
});

test("presigned url endpoint returns short lived url", async () => {
  await withServer(
    { getPresignedUrl: async (key) => `https://example.invalid/${key}?sig=test` },
    async (base) => {
      const res = await fetch(`${base}/files/report.pdf/presigned-url`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.match(body.url, /report\.pdf/);
      assert.equal(body.expiresInSeconds, 300);
    }
  );
});
