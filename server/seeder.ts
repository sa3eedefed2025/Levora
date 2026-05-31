import admin from 'firebase-admin';

/**
 * Helper to split an array into chunks for Firestore batches.
 */
function chunkArray<T>(array: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

/**
 * SMART SEEDER (Production Grade)
 * Synchronizes a restaurant menu with a global template.
 */
export async function seedRestaurantMenu(
  db: admin.firestore.Firestore,
  restaurantId: string,
  templateId: string = 'default',
  options: { force?: boolean; updateExisting?: boolean; cleanOrphans?: boolean } = {}
) {
  const stats = {
    restaurantId,
    templateId,
    categoriesSynced: 0,
    productsSynced: 0,
    orphansCleaned: 0,
    status: 'PROCESSING'
  };

  try {
    const restaurantRef = db.collection('restaurants').doc(restaurantId);

    // 1. Fetch Template Data
    const [templateCatsSnap, templateProdsSnap] = await Promise.all([
      db.collection('menuTemplates').doc(templateId).collection('categories').get(),
      db.collection('menuTemplates').doc(templateId).collection('products').get()
    ]);

    if (templateCatsSnap.empty) throw new Error(`Template ${templateId} has no categories.`);

    // 2. Load Existing Data for Orphanage Check
    const [existingCatsSnap, existingProdsSnap] = await Promise.all([
      restaurantRef.collection('categories').where('isManaged', '==', true).get(),
      restaurantRef.collection('products').where('isManaged', '==', true).get()
    ]);

    const templateCatIds = new Set(templateCatsSnap.docs.map(d => d.id));
    const templateProdIds = new Set(templateProdsSnap.docs.map(d => d.id));

    // 3. SYNC CATEGORIES
    const catBatch = db.batch();
    templateCatsSnap.forEach(doc => {
      const data = doc.data();
      const targetRef = restaurantRef.collection('categories').doc(doc.id);
      
      catBatch.set(targetRef, {
        ...data,
        id: doc.id,
        restaurantId,
        isManaged: true,
        isDeleted: false, // Ensure it's active
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
      
      stats.categoriesSynced++;
    });

    // 4. Handle Category Orphans (Soft Delete)
    existingCatsSnap.forEach(doc => {
      if (!templateCatIds.has(doc.id)) {
        catBatch.update(restaurantRef.collection('categories').doc(doc.id), {
          isDeleted: true,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        stats.orphansCleaned++;
      }
    });
    await catBatch.commit();

    // 5. SYNC PRODUCTS
    const productsToSync = templateProdsSnap.docs.map(doc => {
      const data = doc.data();
      const targetRef = restaurantRef.collection('products').doc(doc.id);
      
      return {
        ref: targetRef,
        data: {
          ...data,
          id: doc.id,
          restaurantId,
          isManaged: true,
          isDeleted: false,
          price: Number(data.price) || 0,
          isAvailable: data.isAvailable ?? true,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }
      };
    });

    const prodChunks = chunkArray(productsToSync, 400);
    for (const chunk of prodChunks) {
      const batch = db.batch();
      chunk.forEach(item => batch.set(item.ref, item.data, { merge: true }));
      
      // Cleanup orphans in this chunk too if necessary
      await batch.commit();
      stats.productsSynced += chunk.length;
    }

    // 6. Handle Product Orphans (Soft Delete)
    const prodCleanupBatch = db.batch();
    let cleanupCount = 0;
    existingProdsSnap.forEach(doc => {
      if (!templateProdIds.has(doc.id)) {
        prodCleanupBatch.update(restaurantRef.collection('products').doc(doc.id), {
          isDeleted: true,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        cleanupCount++;
      }
    });

    if (cleanupCount > 0) {
      await prodCleanupBatch.commit();
      stats.orphansCleaned += cleanupCount;
    }

    // 7. Update Restaurant Metadata (Advanced Versioning)
    await restaurantRef.update({
      menuVersion: admin.firestore.FieldValue.increment(1),
      lastMenuSync: admin.firestore.FieldValue.serverTimestamp(),
      activeTemplate: templateId,
      syncStats: stats
    });

    stats.status = 'SUCCESS';
    return { success: true, stats };

  } catch (error: any) {
    console.error(`❌ Seeder Error [${restaurantId}]:`, error);
    return { success: false, error: error.message, stats };
  }
}
