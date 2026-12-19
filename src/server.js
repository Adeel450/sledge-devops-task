const { createApp } = require("./app");
const { getPresignedUrl, loadAppSecret } = require("./aws");

async function start() {
  await loadAppSecret();
  const port = Number(process.env.PORT || 3000);
  createApp({ getPresignedUrl }).listen(port, () => {
    console.log(JSON.stringify({ level: "info", message: "listening", port }));
  });
}

start().catch((err) => {
  console.error(JSON.stringify({ level: "error", message: err.message }));
  process.exit(1);
});
