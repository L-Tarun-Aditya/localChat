const http = require('http');

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/log') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        console.log('\n--- NEW LOG ---');
        console.log('Prompt:', data.prompt);
        console.log('Response:', data.response);
        console.log('-----------------\n');
      } catch (e) {
        console.log('Received log (not JSON):', body);
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok' }));
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(3000, () => {
  console.log('Log server (prompt server) listening on port 3000');
});
