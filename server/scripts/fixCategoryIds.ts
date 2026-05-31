import admin from "firebase-admin";

function slugifyCategory(name: string) {
  return "cat_" + name.toLowerCase().replace(/\s+/g, "_");
}

export async function fixCategoryIds(restaurantId: string) {
  const db = admin.firestore();
  const restaurantRef = db.collection("restaurants").doc(restaurantId);

  const productsSnap = await restaurantRef.collection("products").get();

  console.log(`🔍 Found ${productsSnap.size} products for restaurant ${restaurantId}`);

  const batch = db.batch();
  let fixed = 0;

  for (const doc of productsSnap.docs) {
    const data = doc.data();

    let categoryId = data.categoryId;

    // ❌ لو categoryId غلط أو رقم
    if (!categoryId || categoryId.length < 3 || categoryId === "1") {
      if (data.category) {
        // ✅ حول category النصية
        categoryId = slugifyCategory(data.category);
      } else {
        // 🔥 fallback
        categoryId = "cat_general";
      }
    }

    // 🧱 إنشاء category لو مش موجودة
    const catRef = restaurantRef.collection("categories").doc(categoryId);
    const catDoc = await catRef.get();

    if (!catDoc.exists) {
      batch.set(catRef, {
        id: categoryId,
        name: data.category || "General",
        nameAr: data.category || "عام",
        nameEn: data.category || "General",
        isDeleted: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    // ✅ تحديث المنتج
    batch.set(
      restaurantRef.collection("products").doc(doc.id),
      {
        categoryId,
        isDeleted: data.isDeleted ?? false,
        isAvailable: data.isAvailable ?? true,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      },
      { merge: true }
    );

    fixed++;
  }

  await batch.commit();

  console.log(`✅ Fixed ${fixed} products`);
  return { fixed };
}
