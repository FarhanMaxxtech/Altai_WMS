// test-device.js
import net from 'net';

const client = new net.Socket();

client.connect(8080, '192.168.0.101', () => {
  console.log('Connected to RFID reader!');
  client.write(JSON.stringify({ OP: 'VersionGet' }) + '\n');
});

client.on('data', (data) => {
  console.log('Response:', data.toString());
  client.destroy();
});

client.on('error', (err) => {
  console.log('Connection failed:', err.message);
});