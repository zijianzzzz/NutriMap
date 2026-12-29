import { Router, Request, Response } from 'express';
import {
  getAllStores,
  getAllStoreNames,
  getStoresByName,
  getStoresByCity,
  getStoresByState,
  getStoresByZipCode
} from '../services/database';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string | undefined;
    const city = req.query.city as string | undefined;
    const state = req.query.state as string | undefined;
    const zipCode = req.query.zip_code as string | undefined;

    if (!search && !city && !state && !zipCode) {
      const allStores = await getAllStores();
      return res.status(200).json(allStores);
    }

    if (search) {
      const stores = await getStoresByName(search);
      return res.status(200).json(stores);
    }

    if (city) {
      const stores = await getStoresByCity(city);
      return res.status(200).json(stores);
    }

    if (state) {
      const stores = await getStoresByState(state);
      return res.status(200).json(stores);
    }

    if (zipCode) {
      const stores = await getStoresByZipCode(zipCode);
      return res.status(200).json(stores);
    }

    return res.status(400).json({ message: 'Invalid query' });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching stores' });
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