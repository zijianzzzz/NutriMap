import { Store } from '../models/store';
import { StoreProduct } from '../models/storeProduct';
import { store_data, StoreProduct_data } from '../../../data/grocery';

// Get all stores
export async function getAllStores(): Promise<Store[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(store_data.slice(0, 200));
    }, 300);
  });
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

// Search by store name
export async function getStoresByName(search: string): Promise<Store[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const filtered = store_data.filter((store) =>
        store.store_name.toLowerCase().includes(search.toLowerCase())
      );
      resolve(filtered.slice(0, 200));
    }, 300);
  });
}

// Filter by city
export async function getStoresByCity(city: string): Promise<Store[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const filtered = store_data.filter(
        (store) => store.city && store.city.toLowerCase() === city.toLowerCase()
      );
      resolve(filtered.slice(0, 200));
    }, 300);
  });
}

// Filter by state
export async function getStoresByState(state: string): Promise<Store[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const filtered = store_data.filter(
        (store) => store.state && store.state.toLowerCase() === state.toLowerCase()
      );
      resolve(filtered.slice(0, 200));
    }, 300);
  });
}

export async function getStoresByZipCode(zipCode: string): Promise<Store[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const filtered = store_data.filter(
        (store) => store.zip_code && store.zip_code === zipCode
      );
      resolve(filtered.slice(0, 200));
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