
import express from 'express';

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    message: 'Splitify API is running',
    timestamp: new Date().toISOString(),
  });
});

export default app;
