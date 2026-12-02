const server = Bun.serve({
  port: 3000,
  hostname: '0.0.0.0',
  fetch() {
    return new Response('Hello from Bun 🐰\n');
  },
});

console.log(`Bun listening on http://localhost:${server.port}`);
