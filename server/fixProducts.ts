import admin from 'firebase-admin';

/**
 * Fixes product data for a specific restaurant by mapping legacy 'category' strings 
 * to 'categoryId', converting prices to numbers, and ensuring status flags exist.
 */
export async function fixRestaurantProducts(db: admin.firestore.Firestore, restaurantId: string) {
  console.log("🚀 START FIXING PRODUCTS FOR RESTAURANT:", restaurantId);

  const restaurantRef = db.collection("restaurants").doc(restaurantId);

  // 1. Get all products and categories for mapping
  const [productsSnap, categoriesSnap] = await Promise.all([
    restaurantRef.collection("products").get(),
    restaurantRef.collection("categories").get()
  ]);

  // 2. Build a map of category names to their IDs for quick lookup
  const categoryMap: Record<string, string> = {};

  categoriesSnap.forEach(doc => {
    const data = doc.data();
    // Support both name, nameAr, nameEn
    const name = data.nameAr || data.name || data.nameEn;
    if (name) {
      categoryMap[name.toLowerCase().trim()] = doc.id;
    }
  });

  console.log("📂 CATEGORY MAP LOADED:", Object.keys(categoryMap).length, "categories found.");

  let batch = db.batch();
  let opCount = 0;
  let fixedCount = 0;

  for (const doc of productsSnap.docs) {
    const data = doc.data();
    let updates: any = {};

    // ✅ FIX category (string) -> categoryId (id)
    if (!data.categoryId && data.category) {
      const catName = String(data.category).toLowerCase().trim();

      if (categoryMap[catName]) {
        updates.categoryId = categoryMap[catName];
      } else {
        // 🔥 If category doesn't exist, create it on the fly
        const newCatRef = restaurantRef.collection("categories").doc();
        const newCatId = newCatRef.id;
        
        await newCatRef.set({
          id: newCatId,
          nameAr: data.category,
          nameEn: data.category,
          order: 99,
          isActive: true,
          isDeleted: false,
          isManaged: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

        updates.categoryId = newCatId;
        categoryMap[catName] = newCatId; // Update map for subsequent products
        console.log(`🆕 Created New Category: "${data.category}" (${newCatId})`);
      }
    }

    // ✅ FIX price string to number
    if (data.price !== undefined && typeof data.price !== "number") {
      updates.price = Number(data.price) || 0;
    }

    // ✅ FIX missing flags
    if (data.isDeleted === undefined) updates.isDeleted = false;
    if (data.isAvailable === undefined) updates.isAvailable = true;

    // ✅ FIX naming fallback (ensure one of nameAr/nameEn exists if only 'name' was used)
    if (!data.nameAr && (data.name || data.nameEn)) {
        updates.nameAr = data.nameAr || data.name || data.nameEn;
    }
    if (!data.nameEn && (data.name || data.nameAr)) {
        updates.nameEn = data.nameEn || data.name || data.nameAr;
    }

    // Add updatedAt
    if (Object.keys(updates).length > 0) {
      updates.updatedAt = admin.firestore.FieldValue.serverTimestamp();
      batch.update(doc.ref, updates);
      opCount++;
      fixedCount++;
    }

    // Handle large batches
    if (opCount >= 400) {
      await batch.commit();
      batch = db.batch();
      opCount = 0;
    }
  }

  if (opCount > 0) {
    await batch.commit();
  }

  console.log(`✅ PRODUCTS FIXED SUCCESSFULLY: ${fixedCount} items updated.`);
  return { success: true, fixedCount };
}
