import admin from "firebase-admin";

/**
 * Normalizes product data to ensure consistency across the system.
 * Handles category resolution, price numeric conversion, and status flags.
 */
export async function normalizeProduct(
  db: admin.firestore.Firestore,
  restaurantId: string,
  product: any
) {
  // Ensure we have a valid ID or generate one
  const idValue = product.id || db.collection("_").doc().id;

  const normalized: any = {
    id: idValue,
    nameAr: (product.nameAr || product.name || "منتج غير مسمى").trim(),
    nameEn: (product.nameEn || product.name || "Unnamed Product").trim(),
    price: Number(product.price) || 0,
    isAvailable: product.isAvailable ?? true,
    isDeleted: product.isDeleted ?? false,
    isManaged: product.isManaged ?? false,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  if (product.createdAt) {
    normalized.createdAt = product.createdAt;
  } else {
    normalized.createdAt = admin.firestore.FieldValue.serverTimestamp();
  }

  // Handle Category logic: ensure we have a valid categoryId
  let catId = product.categoryId;

  // If we have a category name but no ID, try to resolve it
  if (!catId && product.category) {
    const slug = product.category
      .toLowerCase()
      .trim()
      .replace(/[\s_-]+/g, "_")
      .replace(/^-+|-+$/g, "");
    
    // Check if the name itself is already a category ID (starts with cat_)
    if (product.category.startsWith('cat_')) {
      catId = product.category;
    } else {
      catId = `cat_${slug || 'general'}`;
    }

    // Auto-create/Verify category document
    const catRef = db
      .collection("restaurants")
      .doc(restaurantId)
      .collection("categories")
      .doc(catId);

    const catSnap = await catRef.get();

    if (!catSnap.exists) {
      // Try to find if a category with THIS NAME already exists but has a different ID
      // (This is an extra safety check)
      const existingCats = await db
        .collection("restaurants")
        .doc(restaurantId)
        .collection("categories")
        .where("nameEn", "==", product.category)
        .limit(1)
        .get();

      if (!existingCats.empty) {
        catId = existingCats.docs[0].id;
      } else {
        console.log(`📂 Auto-creating category: ${catId} for restaurant: ${restaurantId}`);
        await catRef.set({
          id: catId,
          name: product.category,
          nameAr: product.category,
          nameEn: product.category,
          order: 99,
          isActive: true,
          isDeleted: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }
  }

  normalized.categoryId = catId || "cat_general";
  
  // Backwards compatibility: keep 'category' field if it was passed
  if (product.category) normalized.category = product.category;

  // Preserve other relevant fields
  if (product.image) normalized.image = product.image;
  if (product.description) normalized.description = product.description;
  if (product.variants || product.sizes) normalized.variants = product.variants || product.sizes || [];

  return normalized;
}
