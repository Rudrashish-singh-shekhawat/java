const express = require('express');

const path = require('path');

const os = require('os');

const app = express();

const PORT = 3000;

// Serve static files

app.use(
  express.static(
    path.join(__dirname)
  )
);

// Home route

app.get('/', (req, res) => {

  res.sendFile(
    path.join(
      __dirname,
      'index.html'
    )
  );

});

// Start server

app.listen(PORT, '0.0.0.0', () => {

  console.log(`
  Server running on:

  Local:
  http://localhost:${PORT}
  `);

  // SHOW LOCAL NETWORK IP

  const interfaces =
  os.networkInterfaces();

  for(const name in interfaces){

    for(const net of interfaces[name]){

      if(
        net.family === 'IPv4' &&
        !net.internal
      ){

        console.log(`
        Network:
        http://${net.address}:${PORT}
        `);

      }
    }
  }

});