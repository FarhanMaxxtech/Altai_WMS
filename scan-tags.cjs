const net = require('net');
const client = new net.Socket();

client.connect(8080, '192.168.0.101', () => {
  console.log('Connected! Starting continuous scan... (Ctrl+C to stop)');

  client.write(JSON.stringify({
    OP: 'AutoInvSet',
    mode: 'TCP',
    duration: 10000,
    start1: 'NONE',
    stop1: 'NONE',
    start2: 'NONE',
    stop2: 'NONE',
    count: 10,
  }) + '\n');
});

client.on('data', (data) => {
  console.log('Tag detected:', data.toString());
});

client.on('error', (err) => {
  console.log('Error:', err.message);
});

client.on('close', () => {
  console.log('Connection closed');
});

process.on('SIGINT', () => {
  console.log('\nStopping scan...');
  client.write(JSON.stringify({ OP: 'AutoInvSet', mode: 'NONE' }) + '\n');
  setTimeout(() => process.exit(0), 500);
});