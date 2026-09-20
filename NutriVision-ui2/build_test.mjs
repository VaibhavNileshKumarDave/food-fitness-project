import { build } from 'vite';
try {
  const result = await build({ logLevel: 'info' });
  console.log('SUCCESS');
} catch (err) {
  console.error('ERROR:', err.message);
  console.error(err.stack);
  process.exit(1);
}
