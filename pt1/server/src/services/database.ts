import { Store } from '../models/store';
import { StoreProduct } from '../models/storeProduct';
import { store_data, StoreProduct_data } from '../../../data/grocery';

import { Origin, rankStores } from '../../../../shared/distance';

export function findStores(
  filters: { search?: string; city?: string; state?: string; zip_code?: string },
  origin: Origin | null
): Store[] {
  const search = filters.search?.toLowerCase();
  const city = filters.city?.toLowerCase();
  const state = filters.state?.toLowerCase();
  const matches = store_data.filter(store =>
    (!search || store.store_name.toLowerCase().includes(search)) &&
    (!city || store.city?.toLowerCase() === city) &&
    (!state || store.state?.toLowerCase() === state) &&
    (!filters.zip_code || store.zip_code === filters.zip_code)
  );

  // Limiting first would hide closer stores outside the first 200 entries.
  return rankStores(matches, origin).slice(0, 200);
}

// Get all store names
export async function getAllStoreNames(): Promise<string[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const names = store_data
        .slice(0, 200)
        .map((store) => store.store_name);

      resolve(names);
    }, 300);
  });
}


// Add a store-product record
export async function addStoreProduct(newItem: StoreProduct): Promise<StoreProduct> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const index = StoreProduct_data.findIndex(
          (item) =>
            item.store_id === newItem.store_id &&
            item.fdc_id === newItem.fdc_id
        );

        if (index !== -1) {
          // update existing
          StoreProduct_data[index] = newItem;
        } else {
          // insert new
          StoreProduct_data.push(newItem);
        }

        resolve(newItem);
      } catch (error) {
        reject(error);
      }
    }, 300);
  });
}

export async function deleteStoreProduct(
  store_id: number,
  fdc_id: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const index = StoreProduct_data.findIndex(
          (item) =>
            item.store_id === store_id &&
            item.fdc_id === fdc_id
        );

        if (index === -1) {
          return reject(new Error("StoreProduct not found"));
        }

        // remove the item
        StoreProduct_data.splice(index, 1);

        resolve();
      } catch (error) {
        reject(error);
      }
    }, 300);
  });
}

export async function getStoreProductsByStoreId(
  store_id: number
): Promise<StoreProduct[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const filtered = StoreProduct_data.filter(
        (item) => item.store_id === store_id
      );
      resolve(filtered);
    }, 300);
  });
}
