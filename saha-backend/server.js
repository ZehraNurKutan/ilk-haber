const express = require('express');
const cors = require('cors');
require('dotenv').config();

const aiRoutes = require('./routes/ai');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: '*' }));
app.use(express.json());

app.use('/api/ai', aiRoutes);

app.get('/', (req, res) => {
  res.json({ status: 'OK', message: 'SAHA Backend is running!' });
});
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'SAHA Backend calisıyor!' });
});
app.listen(PORT, () => {
  console.log('SAHA Backend http://localhost:' + PORT);
});

process.on('uncaughtException', (err) => {
  console.error('Error:', err);
});
setInterval(() => {}, 1000);