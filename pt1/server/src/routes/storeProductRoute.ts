import { Router, Request, Response } from 'express';
import { addStoreProduct, deleteStoreProduct } from '../services/database';
import { getStoreProductsByStoreId } from '../services/database';
const router = Router();

// PUT (add/update)
router.put('/:store_id/:fdc_id', async (req: Request, res: Response) => {
  const store_id = Number(req.params.store_id);
  const fdc_id = Number(req.params.fdc_id);

  const newItem = {
    ...req.body,
    store_id,
    fdc_id
  };

  try {
    const result = await addStoreProduct(newItem);
    return res.status(200).json({
      message: 'StoreProduct added/updated',
      data: result
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error updating StoreProduct' });
  }
});

// DELETE
router.delete('/:store_id/:fdc_id', async (req: Request, res: Response) => {
  const store_id = Number(req.params.store_id);
  const fdc_id = Number(req.params.fdc_id);

  try {
    await deleteStoreProduct(store_id, fdc_id);
    return res.status(200).json({ message: 'StoreProduct deleted' });
  } catch (error: any) {
    if (error.message === 'StoreProduct not found') {
      return res.status(404).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Error deleting StoreProduct' });
  }
});

router.get("/", async (req: Request, res: Response) => {
  const store_id = req.query.store_id as string;

  try {
    if (!store_id) {
      return res.status(400).json({ message: "store_id is required" });
    }

    const result = await getStoreProductsByStoreId(Number(store_id));
    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ message: "Error fetching store products" });
  }
});

export default router;