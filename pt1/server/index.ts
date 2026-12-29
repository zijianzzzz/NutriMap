import express, { Request, Response } from 'express';
import storeRoute from './src/routes/storeRoute';
import storeProductRoute from './src/routes/storeProductRoute';

const app = express();
const PORT = Number(process.env.PORT || 3007);

app.use(express.json());

app.get('/api', (req: Request, res: Response) => {
  res.send('API is running');
});

app.use('/api/stores', storeRoute);
app.use('/api/store-products', storeProductRoute);

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Server is running on http://127.0.0.1:${PORT}`);
});