const { build } = require('vite');
build()
  .then(() => console.log('SUCCESS'))
  .catch(err => {
    console.error('ERROR:', JSON.stringify(err, null, 2));
    process.exit(1);
  });
