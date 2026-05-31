import { onDocumentCreated, onDocumentUpdated, onDocumentDeleted } from "firebase-functions/v2/firestore";
import * as admin from "firebase-admin";

/**
 * PRODUCTION CLOUD FUNCTIONS V2
 * 
 * Logic to sync changes from templates to ALL restaurants using that template.
 */

const db = admin.firestore();

/**
 * Propagates a change (create/update) for a template item (category or product)
 * to all restaurants currently assigned to that template.
 */
async function syncItemToRestaurants(
  templateId: string, 
  itemId: string, 
  collectionName: "categories" | "products", 
  data: any,
  isDeleted: boolean = false
) {
  // 1. Find all restaurants using this template
  const restaurantsSnap = await db.collection("restaurants")
    .where("activeTemplate", "==", templateId)
    .get();

  if (restaurantsSnap.empty) return;

  console.log(`🔥 Syncing ${collectionName}/${itemId} to ${restaurantsSnap.size} restaurants`);

  const BATCH_SIZE = 400;
  let batch = db.batch();
  let opCount = 0;

  for (const restDoc of restaurantsSnap.docs) {
    const restId = restDoc.id;
    const targetRef = db.collection("restaurants")
      .doc(restId)
      .collection(collectionName)
      .doc(itemId);

    if (isDeleted) {
      // Soft delete in restaurants
      batch.update(targetRef, { 
        isDeleted: true,
        updatedAt: admin.firestore.FieldValue.serverTimestamp() 
      });
    } else {
      // Upsert
      batch.set(targetRef, {
        ...data,
        id: itemId,
        isManaged: true,
        isDeleted: false,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    }

    opCount++;
    if (opCount >= BATCH_SIZE) {
      await batch.commit();
      batch = db.batch();
      opCount = 0;
    }
  }

  if (opCount > 0) {
    await batch.commit();
  }

  // Record sync timestamp on the template
  await db.collection("menuTemplates").doc(templateId).update({
    lastSyncAt: admin.firestore.FieldValue.serverTimestamp()
  }).catch(() => {}); // Simple catch if doc is busy
}

// --- TRIGGERS FOR CATEGORIES ---

export const syncCategoryCreate = onDocumentCreated("menuTemplates/{templateId}/categories/{categoryId}", async (event) => {
  const data = event.data?.data();
  if (!data) return;
  await syncItemToRestaurants(event.params.templateId, event.params.categoryId, "categories", data);
});

export const syncCategoryUpdate = onDocumentUpdated("menuTemplates/{templateId}/categories/{categoryId}", async (event) => {
  const data = event.data?.after.data();
  if (!data) return;
  await syncItemToRestaurants(event.params.templateId, event.params.categoryId, "categories", data);
});

export const syncCategoryDelete = onDocumentDeleted("menuTemplates/{templateId}/categories/{categoryId}", async (event) => {
  await syncItemToRestaurants(event.params.templateId, event.params.categoryId, "categories", null, true);
});

// --- TRIGGERS FOR PRODUCTS ---

export const syncProductCreate = onDocumentCreated("menuTemplates/{templateId}/products/{productId}", async (event) => {
    const data = event.data?.data();
    if (!data) return;
    await syncItemToRestaurants(event.params.templateId, event.params.productId, "products", data);
});

export const syncProductUpdate = onDocumentUpdated("menuTemplates/{templateId}/products/{productId}", async (event) => {
    const data = event.data?.after.data();
    if (!data) return;
    await syncItemToRestaurants(event.params.templateId, event.params.productId, "products", data);
});

export const syncProductDelete = onDocumentDeleted("menuTemplates/{templateId}/products/{productId}", async (event) => {
    await syncItemToRestaurants(event.params.templateId, event.params.productId, "products", null, true);
});
