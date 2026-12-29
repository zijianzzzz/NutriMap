import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import { Store } from '../models/store';

interface StoreProduct {
  store_id: number;
  fdc_id: number;
}

function generateRandomStoreProducts(storeId: number): StoreProduct[] {
  const products: StoreProduct[] = [];

  for (let i = 0; i < 10; i++) {
    products.push({
      store_id: storeId,
      fdc_id: Math.floor(Math.random() * 101) // 0 to 100
    });
  }

  return products;
}

export function generateStoreDataFile(): Promise<void> {
  return new Promise((resolve, reject) => {
    const stores: Store[] = [];
    const storeProducts: StoreProduct[] = [];

    const inputPath = path.join(__dirname, '../../../data/grocery.csv');
    const outputPath = path.join(__dirname, '../../../data/grocery.ts');

    fs.createReadStream(inputPath)
      .pipe(csv())
      .on('data', (data) => {
        const rawStoreId = data.store_id ?? data['﻿store_id'];
        const parsedStoreId = parseInt(rawStoreId, 10);

        const store: Store = {
          store_id: parsedStoreId,
          store_name: data.store_name,
          address: data.address || undefined,
          city: data.city || undefined,
          state: data.state || undefined,
          zip_code: data.zip_code || undefined,
          latitude: data.latitude ? parseFloat(data.latitude) : undefined,
          longitude: data.longitude ? parseFloat(data.longitude) : undefined
        };

        stores.push(store);

        const randomProducts = generateRandomStoreProducts(parsedStoreId);
        storeProducts.push(...randomProducts);
      })
      .on('end', () => {
        const fileContent =
          `export const store_data = ${JSON.stringify(stores, null, 2)};\n\n` +
          `export const StoreProduct_data = ${JSON.stringify(storeProducts, null, 2)};\n`;

        fs.writeFileSync(outputPath, fileContent);
        console.log(`Generated: ${outputPath}`);
        resolve();
      })
      .on('error', (error) => reject(error));
  });
}

generateStoreDataFile().catch(console.error);