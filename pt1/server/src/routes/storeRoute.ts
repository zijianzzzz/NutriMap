import { Router, Request, Response } from 'express';
import { parseOrigin } from '../../../../shared/distance';
import { findStores, getAllStoreNames } from '../services/database';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const { search, city, state, zip_code, latitude, longitude } = req.query;
  if ((search !== undefined && typeof search !== 'string') ||
      (city !== undefined && typeof city !== 'string') ||
      (state !== undefined && typeof state !== 'string') ||
      (zip_code !== undefined && typeof zip_code !== 'string')) {
    return res.status(400).json({ message: 'Each store filter must be a single value.' });
  }

  try {
    const origin = parseOrigin(latitude, longitude);
    return res.json(findStores({ search, city, state, zip_code }, origin));
  } catch (error) {
    if (error instanceof RangeError) return res.status(400).json({ message: error.message });
    throw error;
  }
});

router.get('/names', async (req: Request, res: Response) => {
  try {
    const names = await getAllStoreNames();
    return res.status(200).json(names);
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching store names' });
  }
});

export default router;
