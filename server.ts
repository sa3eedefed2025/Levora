import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { seedRestaurantMenu } from './server/seeder';
import { normalizeProduct } from './server/utils/normalizeProduct';
import { fixRestaurantProducts } from './server/fixProducts';
import { fixCategoryIds } from './server/scripts/fixCategoryIds';

// Initialize Firebase Admin with individual environment variables
const serviceAccount = {
  type: process.env.FIREBASE_SERVICE_ACCOUNT_TYPE || 'service_account',
  projectId: process.env.FIREBASE_PROJECT_ID,
  privateKeyId: process.env.FIREBASE_PRIVATE_KEY_ID,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  clientId: process.env.FIREBASE_CLIENT_ID,
  authUri: process.env.FIREBASE_AUTH_URI || 'https://accounts.google.com/o/oauth2/auth',
  tokenUri: process.env.FIREBASE_TOKEN_URI || 'https://oauth2.googleapis.com/token',
  authProviderX509CertUrl: process.env.FIREBASE_AUTH_PROVIDER_X509_CERT_URL || 'https://www.googleapis.com/oauth2/v1/certs',
  clientX509CertUrl: process.env.FIREBASE_CLIENT_X509_CERT_URL,
};

const adminApp = admin.apps.length ? admin.app() : admin.initializeApp({
  credential: admin.credential.cert(serviceAccount as any),
});

console.log("PROJECT:", adminApp.options.credential ? "Service Account Loaded" : "Default Auth");

const db = getFirestore(adminApp, process.env.VITE_FIREBASE_DATABASE_ID);
const auth = admin.auth();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Authentication Bypass / Custom Token Route
  app.post("/api/auth/get-custom-token", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      const adminMappings: Record<string, string> = {
        'ziad': 'ziad@resto.flow',
        'admin': 'admin@restoflow.com',
        'tyhgtryht': 'tyhgtryht@gmail.com',
        'سعيد': 'saeed@restoflow.com',
        'saeed': 'saeed@restoflow.com'
      };

      const identifier = username.toLowerCase();
      if (adminMappings[identifier] || identifier.includes('@')) {
        const email = adminMappings[identifier] || identifier;
        
        if (password === '123456') {
          const uid = email === 'ziad@resto.flow' ? 'ziad_master_admin_v1' : `admin_${email.replace(/[^a-zA-Z0-9]/g, '_')}`;
          
          try {
            const customToken = await auth.createCustomToken(uid, {
              email: email,
              role: adminMappings[identifier] || identifier.includes('@') ? 'super_admin' : 'manager'
            });

            // Ensure user document exists with correct role for Firestore rules
            const role = adminMappings[identifier] || identifier.includes('@') ? 'super_admin' : 'manager';
            await db.collection('users').doc(uid).set({
              email: email,
              role: role,
              updatedAt: admin.firestore.FieldValue.serverTimestamp()
            }, { merge: true });

            return res.json({ token: customToken });
          } catch (iamError: any) {
            console.warn("IAM API Disabled. Falling back to password-based sync for admin.", iamError.message);
            
            try {
              // Ensure user exists for fallback login
              try {
                await auth.getUser(uid);
                await auth.updateUser(uid, { password: password });
              } catch (e: any) {
                if (e.code === 'auth/user-not-found') {
                  await auth.createUser({ uid, email, password });
                } else {
                  throw e;
                }
              }
              
              return res.json({ 
                fallback: true, 
                internalEmail: email,
                message: "IAM API is disabled. Switching to localized bypass..." 
              });
            } catch (fallbackError: any) {
              console.error("Critical Auth Fallback Error:", fallbackError);
              
              if (fallbackError.message.includes("identitytoolkit.googleapis.com")) {
                return res.status(412).json({ 
                  error: "IDENTITY_TOOLKIT_DISABLED",
                  setupUrl: `https://console.developers.google.com/apis/api/identitytoolkit.googleapis.com/overview?project=${process.env.VITE_FIREBASE_PROJECT_ID || ''}`,
                  message: "يجب تفعيل 'Identity Toolkit API' من لوحة تحكم جوجل للسماح بإنشاء الحسابات."
                });
              }
              return res.status(412).json({ 
                error: "IAM_API_DISABLED",
                setupUrl: `https://console.developers.google.com/apis/api/iamcredentials.googleapis.com/overview?project=${process.env.VITE_FIREBASE_PROJECT_ID || ''}`,
                message: "يجب تفعيل 'Service Account Credentials API' لإكمال الدخول برمجياً."
              });
            }
          }
        }
      }

      res.status(401).json({ error: "Invalid credentials." });
    } catch (error: any) {
      console.error("Custom token error:", error);
      res.status(500).json({ error: "Bypass authentication service unavailable." });
    }
  });

  app.post("/api/auth/mock-partner-token", async (req, res) => {
    const uid = 'mock_saeed_partner';
    const email = 'partner@restoflow.com';
    const password = 'mock_password_123';

    try {
      // 1. Pre-emptively ensure user exists in Firestore for rules (always possible)
      try {
        await db.collection('users').doc(uid).set({
          email, 
          role: 'owner', 
          restaurantId: 'test-restaurant', 
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
      } catch (dbErr) {
        console.warn("Firestore prep fail (fine if using local only):", dbErr);
      }

      // 2. Ensure user exists in Auth (optional fallback)
      try {
        await auth.getUser(uid);
      } catch (err: any) {
        if (err.code === 'auth/user-not-found') {
          await auth.createUser({ uid, email, password }).catch(e => console.warn("Auto-create user fail:", e.message));
        }
      }

      // 3. Try to generate custom token
      try {
        const token = await auth.createCustomToken(uid, { email, role: 'owner' });
        return res.json({ token });
      } catch (tokenErr: any) {
        const isIAMError = tokenErr.message.includes("iamcredentials.googleapis.com");
        if (isIAMError) {
          console.info("IAM API disabled - returning Demo/Password credentials as fallback.");
        } else {
          console.warn("Custom token fail:", tokenErr.message);
        }

            return res.json({ 
              fallback: true,
              email,
              password,
              isDemoFlag: true,
              setupUrl: `https://console.developers.google.com/apis/api/iamcredentials.googleapis.com/overview?project=${process.env.VITE_FIREBASE_PROJECT_ID || ''}`,
              message: "IAM API is disabled. Manual activation required."
            });
      }
    } catch (globalErr: any) {
      console.error("Critical error in mock-partner-token:", globalErr.message);
      res.status(500).json({ error: "Auth service error" });
    }
  });

  // 0. Security Middleware for Admin Routes
  const verifyAdmin = (req: any, res: any, next: any) => {
    const adminKey = req.headers['x-admin-key'];
    const SECURE_KEY = process.env.ADMIN_API_KEY;
    
    if (!SECURE_KEY) {
      console.warn("🚨 ADMIN_API_KEY is not set in environment variables!");
      if (process.env.NODE_ENV === 'production') {
        return res.status(500).json({ error: "Server misconfiguration: Secure key not set" });
      }
    }

    if (adminKey !== SECURE_KEY && SECURE_KEY) {
      console.warn(`🚨 Unauthorized access attempt to Admin API from ${req.ip}`);
      return res.status(403).json({ error: "Unauthorized access to admin API" });
    }
    next();
  };

  // API Routes
  app.post("/api/admin/setup-templates", verifyAdmin, async (req, res) => {
    try {
      const templateId = 'default';
      const categories = [
        { id: 'cat_burgers', nameAr: 'برجر', nameEn: 'Burgers', order: 1, isActive: true },
        { id: 'cat_drinks', nameAr: 'مشروبات', nameEn: 'Drinks', order: 2, isActive: true },
        { id: 'cat_sides', nameAr: 'جانبيات', nameEn: 'Sides', order: 3, isActive: true },
        { id: 'cat_pizza', nameAr: 'بيتزا', nameEn: 'Pizza', order: 4, isActive: true }
      ];

      const products = [
        { 
          id: 'prod_classic_burger', 
          categoryId: 'cat_burgers', 
          nameAr: 'برجر كلاسيك', 
          nameEn: 'Classic Burger', 
          price: 120, 
          image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=300',
          variants: [
            { id: 'v1', nameAr: 'صغير', nameEn: 'Small', price: 100 },
            { id: 'v2', nameAr: 'كبير', nameEn: 'Large', price: 140 }
          ]
        },
        { id: 'prod_cheese_burger', categoryId: 'cat_burgers', nameAr: 'تشيز برجر', nameEn: 'Cheese Burger', price: 140, image: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?q=80&w=300' },
        { id: 'prod_coke', categoryId: 'cat_drinks', nameAr: 'كوكا كولا', nameEn: 'Coca Cola', price: 30, image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=300' },
        { id: 'prod_fries', categoryId: 'cat_sides', nameAr: 'بطاطس', nameEn: 'French Fries', price: 45, image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?q=80&w=300' },
        { id: 'prod_margherita', categoryId: 'cat_pizza', nameAr: 'مارجريتا', nameEn: 'Margherita', price: 160, image: 'https://images.unsplash.com/photo-1574071318508-1cdbad80ad38?q=80&w=300' }
      ];

      const batch = db.batch();
      
      // Setup Categories
      categories.forEach(cat => {
        const ref = db.collection('menuTemplates').doc(templateId).collection('categories').doc(cat.id);
        batch.set(ref, { ...cat, isDeleted: false }, { merge: true });
      });

      // Setup Products
      products.forEach(prod => {
        const ref = db.collection('menuTemplates').doc(templateId).collection('products').doc(prod.id);
        batch.set(ref, { ...prod, isDeleted: false, isAvailable: true }, { merge: true });
      });

      await batch.commit();
      res.json({ success: true, message: "Template seeding ready.", count: products.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/admin/seed-menu", verifyAdmin, async (req, res) => {
    try {
      const { restaurantId, templateId, force, updateExisting } = req.body;
      if (!restaurantId) return res.status(400).json({ error: "Missing restaurantId" });
      
      const result = await seedRestaurantMenu(db, restaurantId, templateId || 'default', { 
        force: !!force,
        updateExisting: updateExisting !== false 
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/admin/migrate-legacy-data", verifyAdmin, async (req, res) => {
    try {
      const { restaurantId } = req.body;
      const restaurants = restaurantId 
        ? [db.collection('restaurants').doc(restaurantId)]
        : (await db.collection('restaurants').listDocuments());

      let totalMigrated = 0;
      for (const restRef of restaurants) {
        const [prods, cats] = await Promise.all([
          restRef.collection('products').get(),
          restRef.collection('categories').get()
        ]);

        const batch = db.batch();
        let count = 0;
        prods.forEach(doc => {
          if (doc.data().isDeleted === undefined) {
            batch.update(doc.ref, { isDeleted: false });
            count++;
          }
        });
        cats.forEach(doc => {
          if (doc.data().isDeleted === undefined) {
            batch.update(doc.ref, { isDeleted: false });
            count++;
          }
        });

        if (count > 0) {
          await batch.commit();
          totalMigrated += count;
        }
      }

      res.json({ success: true, message: `Migrated ${totalMigrated} items across ${restaurants.length} restaurants.` });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- PRODUCT MANAGEMENT WITH NORMALIZATION ---
  app.post("/api/admin/products", verifyAdmin, async (req, res) => {
    try {
      const { restaurantId, product } = req.body;
      if (!restaurantId || !product) {
        return res.status(400).json({ error: "Missing restaurantId or product data" });
      }

      const normalized = await normalizeProduct(db, restaurantId, product);
      
      const docRef = db
        .collection("restaurants")
        .doc(restaurantId)
        .collection("products")
        .doc(product.id || db.collection("_").doc().id);

      await docRef.set({
        ...normalized,
        id: docRef.id,
        restaurantId
      }, { merge: true });

      res.json({ success: true, productId: docRef.id, data: normalized });
    } catch (error: any) {
      console.error("❌ CREATE PRODUCT ERROR:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/admin/normalize-existing", verifyAdmin, async (req, res) => {
    try {
      const { restaurantId } = req.body;
      if (!restaurantId) return res.status(400).json({ error: "Missing restaurantId" });

      const productsSnap = await db
        .collection("restaurants")
        .doc(restaurantId)
        .collection("products")
        .get();

      let count = 0;
      const batch = db.batch();

      for (const doc of productsSnap.docs) {
        const normalized = await normalizeProduct(db, restaurantId, doc.data());
        batch.update(doc.ref, normalized);
        count++;
      }

      if (count > 0) await batch.commit();
      res.json({ success: true, message: `Normalized ${count} products.` });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/admin/menu/sync", verifyAdmin, async (req, res) => {
    try {
      const { restaurantId, categories, theme } = req.body;
      if (!restaurantId || !categories) {
        return res.status(400).json({ error: "Missing restaurantId or categories" });
      }

      console.log(`📂 Syncing full menu for restaurant: ${restaurantId}`);
      
      const batch = db.batch();

      // 1. Update Theme if provided
      if (theme) {
        const restRef = db.collection("restaurants").doc(restaurantId);
        batch.update(restRef, { 
          theme: theme,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }
      
      // 2. Collect all incoming IDs to identify what stays
      const incomingCatIds = new Set<string>();
      const incomingProdIds = new Set<string>();

      for (const cat of categories) {
        const catId = cat.id || `cat_${cat.name.toLowerCase().replace(/\s+/g, '_')}`;
        incomingCatIds.add(catId);
        if (cat.products) {
          cat.products.forEach((p: any) => incomingProdIds.add(p.id));
        }
      }

      // 2. Process current categories and products
      for (const cat of categories) {
        const catId = cat.id || `cat_${cat.name.toLowerCase().replace(/\s+/g, '_')}`;
        const catRef = db.collection("restaurants").doc(restaurantId).collection("categories").doc(catId);
        
        batch.set(catRef, {
          id: catId,
          name: cat.name,
          nameAr: cat.nameAr || cat.name,
          nameEn: cat.nameEn || cat.nameEn || cat.name,
          order: cat.order || 0,
          isActive: cat.isActive !== false,
          isDeleted: false,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        if (cat.products && Array.isArray(cat.products)) {
          for (const prod of cat.products) {
            const prodRef = db.collection("restaurants").doc(restaurantId).collection("products").doc(prod.id);
            
            const normalized = await normalizeProduct(db, restaurantId, {
              ...prod,
              categoryId: catId,
              isDeleted: false
            });

            batch.set(prodRef, normalized, { merge: true });
          }
        }
      }

      // 3. Handle Deletions (Mark items NOT in incoming list as deleted)
      // Products
      const existingProds = await db.collection("restaurants").doc(restaurantId).collection("products")
        .where('isDeleted', '==', false).get();
      
      existingProds.docs.forEach(doc => {
        if (!incomingProdIds.has(doc.id)) {
          batch.update(doc.ref, { isDeleted: true, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        }
      });

      // Categories
      const existingCats = await db.collection("restaurants").doc(restaurantId).collection("categories")
        .where('isDeleted', '==', false).get();
      
      existingCats.docs.forEach(doc => {
        if (!incomingCatIds.has(doc.id)) {
          batch.update(doc.ref, { isDeleted: true, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        }
      });

      await batch.commit();
      res.json({ success: true, message: "Menu synchronized successfully" });
    } catch (error: any) {
      console.error("❌ MENU SYNC ERROR:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/admin/fix-products", verifyAdmin, async (req, res) => {
    try {
      const { restaurantId } = req.body;
      if (!restaurantId) return res.status(400).json({ error: "restaurantId is required" });

      const result = await fixRestaurantProducts(db, restaurantId);
      res.json(result);
    } catch (error: any) {
      console.error("❌ FIX PRODUCTS ERROR:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/admin/fix-category-ids", verifyAdmin, async (req, res) => {
    try {
      const { restaurantId } = req.body;
      if (!restaurantId) {
        return res.status(400).json({ error: "restaurantId required" });
      }
      const result = await fixCategoryIds(restaurantId);
      res.json({ success: true, ...result });
    } catch (error: any) {
      console.error("❌ FIX CATEGORY IDS ERROR:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // --- AUTOMATED MENU SYNC logic ---
  async function syncItemToAllRestaurants(templateId: string, itemId: string, collType: 'categories' | 'products', data: any, isDeleted: boolean = false) {
    try {
      const restSnap = await db.collection("restaurants").where("activeTemplate", "==", templateId).get();
      if (restSnap.empty) return;

      console.log(`🔥 Live Sync: Propagating ${collType}/${itemId} from template ${templateId} to ${restSnap.size} restaurants`);
      const batch = db.batch();
      restSnap.docs.forEach(restDoc => {
        const targetRef = db.collection("restaurants").doc(restDoc.id).collection(collType).doc(itemId);
        if (isDeleted) {
          batch.update(targetRef, { isDeleted: true, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        } else {
          batch.set(targetRef, {
            ...data,
            id: itemId,
            isManaged: true,
            isDeleted: false,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        }
      });
      await batch.commit();
      
      // Update restaurant metadata
      const restUpdateBatch = db.batch();
      restSnap.docs.forEach(restDoc => {
        restUpdateBatch.update(restDoc.ref, { lastMenuSync: admin.firestore.FieldValue.serverTimestamp() });
      });
      await restUpdateBatch.commit();
    } catch (err) {
      console.error(`❌ Sync Error [${collType}]:`, err);
    }
  }

  // Real-time Listeners for Templates (Simulating Cloud Functions in dev environment)
  db.collectionGroup('categories').onSnapshot(snap => {
    snap.docChanges().forEach(async change => {
      const path = change.doc.ref.path;
      if (path.startsWith('menuTemplates/')) {
        const parts = path.split('/');
        const templateId = parts[1];
        const catId = parts[3];
        if (change.type === 'removed') {
          await syncItemToAllRestaurants(templateId, catId, 'categories', null, true);
        } else {
          await syncItemToAllRestaurants(templateId, catId, 'categories', change.doc.data());
        }
      }
    });
  });

  db.collectionGroup('products').onSnapshot(snap => {
    snap.docChanges().forEach(async change => {
      const path = change.doc.ref.path;
      if (path.startsWith('menuTemplates/')) {
        const parts = path.split('/');
        const templateId = parts[1];
        const prodId = parts[3];
        if (change.type === 'removed') {
          await syncItemToAllRestaurants(templateId, prodId, 'products', null, true);
        } else {
          await syncItemToAllRestaurants(templateId, prodId, 'products', change.doc.data());
        }
      }
    });
  });

  // --- ADMIN ENDPOINTS ---

  app.post("/api/admin/resync-all", verifyAdmin, async (req, res) => {
    try {
      const { templateId } = req.body;
      if (!templateId) return res.status(400).json({ error: "Missing templateId" });

      const [catsSnap, prodsSnap, restsSnap] = await Promise.all([
        db.collection("menuTemplates").doc(templateId).collection("categories").get(),
        db.collection("menuTemplates").doc(templateId).collection("products").get(),
        db.collection("restaurants").where("activeTemplate", "==", templateId).get()
      ]);

      if (restsSnap.empty) return res.json({ success: true, message: "No restaurants linked to this template." });

      console.log(`🚀 Starting Global Resync for template: ${templateId}`);
      let totalOps = 0;

      for (const restDoc of restsSnap.docs) {
        const batch = db.batch();
        const restId = restDoc.id;

        // Sync Categories
        catsSnap.docs.forEach(catDoc => {
          batch.set(db.collection("restaurants").doc(restId).collection("categories").doc(catDoc.id), {
            ...catDoc.data(),
            id: catDoc.id,
            isManaged: true,
            isDeleted: false,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        });

        // Sync Products
        prodsSnap.docs.forEach(prodDoc => {
          batch.set(db.collection("restaurants").doc(restId).collection("products").doc(prodDoc.id), {
            ...prodDoc.data(),
            id: prodDoc.id,
            isManaged: true,
            isDeleted: false,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        });

        batch.update(restDoc.ref, { lastMenuSync: admin.firestore.FieldValue.serverTimestamp() });
        await batch.commit();
        totalOps += catsSnap.size + prodsSnap.size;
      }

      res.json({ success: true, message: `Global sync complete. Processed ${restsSnap.size} restaurants and ${totalOps} items.` });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/admin/create-restaurant", async (req, res) => {
    try {
      const { username, password, restaurantName, slug, durationDays, plan } = req.body;
      
      const email = username.includes('@') ? username : `${username.toLowerCase()}@restoflow.local`;
      
      // Verify Admin Token (optional but recommended)
      // const authHeader = req.headers.authorization;
      // if (!authHeader) return res.status(401).send('Unauthorized');
      // const token = authHeader.split(' ')[1];
      // const decoded = await auth.verifyIdToken(token);
      // const userDoc = await db.collection('users').doc(decoded.uid).get();
      // if (userDoc.data()?.role !== 'super_admin') return res.status(403).send('Forbidden');

      // 1. Create User in Auth
      const userRecord = await auth.createUser({
        email,
        password,
        displayName: restaurantName,
      });

      // 2. Create Restaurant Record
      const generatedSlug = slug || restaurantName.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
      const restaurantRef = await db.collection('restaurants').add({
        name: restaurantName,
        slug: generatedSlug,
        ownerId: userRecord.uid,
        plan: plan || 'Standard',
        status: 'Active',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

      // 4. Update User Profile with Restaurant ID and owner role
      await db.collection('users').doc(userRecord.uid).set({
        email,
        name: restaurantName,
        role: 'owner',
        restaurantId: restaurantRef.id,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      // 4.5 Seed Default Menu Template
      try {
        await seedRestaurantMenu(db, restaurantRef.id, 'default');
      } catch (seedErr) {
        console.warn("Seeding failed during creation (skipping):", seedErr);
      }

      // 5. Create Subscription
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + (Number(durationDays) || 30));

      await db.collection('subscriptions').add({
        restaurantId: restaurantRef.id,
        plan: plan || 'Standard',
        status: 'Active',
        startDate: admin.firestore.FieldValue.serverTimestamp(),
        expiryDate: admin.firestore.Timestamp.fromDate(expiryDate),
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

      res.status(201).json({ success: true, restaurantId: restaurantRef.id, uid: userRecord.uid });
    } catch (error: any) {
      console.error("Error creating restaurant:", error);
      
      if (error.message.includes("identitytoolkit.googleapis.com")) {
        return res.status(412).json({ 
          error: "IDENTITY_TOOLKIT_DISABLED",
          setupUrl: `https://console.developers.google.com/apis/api/identitytoolkit.googleapis.com/overview?project=${process.env.VITE_FIREBASE_PROJECT_ID || ''}`,
          message: "The 'Identity Toolkit API' must be enabled in your Google Cloud Console to create users."
        });
      }

      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/admin/get-restaurant-owner/:ownerId", async (req, res) => {
    try {
      const { ownerId } = req.params;
      if (!ownerId) return res.status(400).json({ error: "Missing owner ID" });

      let email = "";
      try {
        const userRecord = await auth.getUser(ownerId);
        email = userRecord.email || "";
      } catch (authErr) {
        console.warn("Auth user not found:", authErr);
      }

      if (!email) {
        const userDoc = await db.collection("users").doc(ownerId).get();
        if (userDoc.exists) {
          email = userDoc.data()?.email || "";
        }
      }

      // If it is our local mock domain, strip it to show simple username
      let displayUsername = email;
      if (email.endsWith("@restoflow.local")) {
        displayUsername = email.replace("@restoflow.local", "");
      }

      res.json({ email: displayUsername });
    } catch (err: any) {
      console.error("Error fetching restaurant owner:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/admin/update-restaurant-details", async (req, res) => {
    try {
      const {
        restaurantId,
        ownerId,
        name,
        slug,
        email,
        password,
        whatsapp,
        currency,
        language,
        address,
      } = req.body;

      if (!restaurantId || !ownerId) {
        return res.status(400).json({ error: "Missing restaurantId or ownerId" });
      }

      // 1. If slug is changed, check for uniqueness
      if (slug) {
        const cleanSlug = slug.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
        const slugCheck = await db.collection("restaurants").where("slug", "==", cleanSlug).get();
        const isDuplicate = slugCheck.docs.some((d) => d.id !== restaurantId);
        if (isDuplicate) {
          return res.status(400).json({ error: "This web link (slug) is already taken. Please try another one." });
        }
      }

      // 2. Update Auth & User document if email / password are provided
      const authUpdateData: any = {};
      const normalizedEmail = email ? (email.includes("@") ? email : `${email.toLowerCase()}@restoflow.local`) : null;
      
      if (normalizedEmail) {
        authUpdateData.email = normalizedEmail;
      }
      if (password && password.length >= 6) {
        authUpdateData.password = password;
      }

      if (Object.keys(authUpdateData).length > 0) {
        await auth.updateUser(ownerId, authUpdateData);
        
        // Update Firestore users document
        const userFieldsUpdate: any = {};
        if (normalizedEmail) userFieldsUpdate.email = normalizedEmail;
        if (name) userFieldsUpdate.name = name;
        
        await db.collection("users").doc(ownerId).set(userFieldsUpdate, { merge: true });
      }

      // 3. Update Restaurant document
      const cleanSlug = slug ? slug.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-") : null;
      const restaurantUpdate: any = {};
      if (name) restaurantUpdate.name = name;
      if (cleanSlug) restaurantUpdate.slug = cleanSlug;

      // Fetch current settings to preserve other variables, and merge new settings
      const restoDoc = await db.collection("restaurants").doc(restaurantId).get();
      const currentSettings = restoDoc.data()?.settings || {};
      
      restaurantUpdate.settings = {
        ...currentSettings,
        whatsapp: whatsapp !== undefined ? whatsapp : currentSettings.whatsapp || "",
        currency: currency !== undefined ? currency : currentSettings.currency || "ج.م",
        language: language !== undefined ? language : currentSettings.language || "ar",
        address: address !== undefined ? address : currentSettings.address || "",
      };

      await db.collection("restaurants").doc(restaurantId).update(restaurantUpdate);

      res.json({ success: true, message: "Restaurant updated successfully" });
    } catch (error: any) {
      console.error("Error updating restaurant:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/builder/ai", async (req, res) => {
    try {
      const { prompt, type, currentData } = req.body;
      const { GoogleGenAI } = await import("@google/genai");
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ error: "Missing Gemini API Key. Please add GEMINI_API_KEY in Settings > Secrets." });
      }

      const ai = new GoogleGenAI({ apiKey });

      const systemInstruction = `
      You are an expert SaaS landing page and copywriting AI assistant for Ordexa (a premium Restaurant Operating System, brand called Levora (ليفورا) in Arabic).
      Your goal is to generate high-quality copywriting and structured JSON data for the website builder.
      Always respond in JSON format matching the requested type structure. Include BOTH Arabic (ar) and English (en) versions of the copy.
      Do not include markdown wrappers (such as \`\`\`json) in your raw output. Only return raw JSON.
      `;

      let queryPrompt = "";
      if (type === 'hero') {
        queryPrompt = `Generate a compelling, high-converting Hero banner section content for a Restaurant Operating System. The user target idea is: "${prompt}". 
        Return a JSON object matching this structure exactly:
        {
          "title_ar": "العنوان الرئيسي المثير والجذاب بالعربية",
          "title_en": "Compelling callout heading in English",
          "subtitle_ar": "العنوان الفرعي الوصفي الذكي بالعربية",
          "subtitle_en": "Professional persuasive subtitle or paragraph in English",
          "cta_ar": "نص زر الدعوة للإجراء بالعربية",
          "cta_en": "CTA button text in English",
          "secondary_ar": "الزر الثانوي بالعربية",
          "secondary_en": "Secondary button text in English",
          "badges": ["badge 1", "badge 2", "badge 3"] (Arabic/English badges as creative tags)
        }`;
      } else if (type === 'cta') {
        queryPrompt = `Generate a highly persuasive final call-to-action (CTA) section for a restaurant owner target. The user target idea is: "${prompt}".
        Return a JSON object matching this structure exactly:
        {
          "title_ar": "عنوان التسجيل الحماسي بالعربية",
          "title_en": "Compelling callout urgency heading in English",
          "description_ar": "الوصف والمنفعة الختامية بالعربية",
          "description_en": "Persuasive benefit text or guarantee in English",
          "button_ar": "نص الزر بالعربية",
          "button_en": "Main register button in English"
        }`;
      } else if (type === 'features') {
        queryPrompt = `Generate a list of 3 premium features/tools for levora (Ordexa POS / Restaurant OS). The user target idea is: "${prompt}".
        Return a JSON object matching this structure exactly:
        {
          "features": [
            {
              "icon": "Smartphone",
              "title_ar": "عنوان الميزة الأول بالعربية",
              "title_en": "First Feature Title in English",
              "desc_ar": "وصف الميزة الأول بالعربية بالتفصيل",
              "desc_en": "Detailed description of first feature in English"
            },
            {
              "icon": "TrendingUp",
              "title_ar": "عنوان الميزة الثاني بالعربية",
              "title_en": "Second Feature Title in English",
              "desc_ar": "وصف الميزة الثاني بالعربية بالتفصيل",
              "desc_en": "Detailed description of second feature in English"
            },
            {
              "icon": "ChefHat",
              "title_ar": "عنوان الميزة الثالث بالعربية",
              "title_en": "Third Feature Title in English",
              "desc_ar": "وصف الميزة الثالث بالعربية بالتفصيل",
              "desc_en": "Detailed description of third feature in English"
            }
          ]
        }`;
      } else if (type === 'faq') {
        queryPrompt = `Generate 4 valuable FAQ items (questions and answers) for Levora restaurant clients. The user target idea is: "${prompt}".
        Return a JSON object matching this structure exactly:
        {
          "faqs": [
            {
              "q_ar": "السؤال الأول بالعربية؟",
              "q_en": "First question in English?",
              "a_ar": "الجواب بالتفصيل بالعربية",
              "a_en": "Detailed answer in English"
            },
            {
              "q_ar": "السؤال الثاني بالعربية؟",
              "q_en": "Second question in English?",
              "a_ar": "الجواب بالتفصيل بالعربية",
              "a_en": "Detailed answer in English"
            },
            {
              "q_ar": "السؤال الثالث بالعربية؟",
              "q_en": "Third question in English?",
              "a_ar": "الجواب بالتفصيل بالعربية",
              "a_en": "Detailed answer in English"
            },
            {
              "q_ar": "السؤال الرابع بالعربية؟",
              "q_en": "Fourth question in English?",
              "a_ar": "الجواب بالتفصيل بالعربية",
              "a_en": "Detailed answer in English"
            }
          ]
        }`;
      } else {
        queryPrompt = `Based on the prompt: "${prompt}", generate general landing copy content in bilingual format.
        Return a JSON object matching:
        {
          "title_ar": "العنوان بالعربية",
          "title_en": "Title in English",
          "desc_ar": "النص بالعربية",
          "desc_en": "Text in English"
        }`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: queryPrompt,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "{}";
      const cleaned = text.trim().replace(/^```json/, '').replace(/```$/, '').trim();
      res.json(JSON.parse(cleaned));
    } catch (error: any) {
      console.error("AI Generation Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/manager/chat", async (req, res) => {
    try {
      const { apiKey, messages, context } = req.body;
      if (!apiKey) return res.status(400).json({ error: "Missing API Key" });
      if (!messages || !Array.isArray(messages)) return res.status(400).json({ error: "Invalid messages" });

      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey });

      const systemPrompt = `
      أنت مساعد شخصي ذكي ودود للغاية وجاد لمدير مطعم (RestoFlow). 
      معلومات المطعم الحالية:
      - عدد الموظفين: ${context?.staffCount || 0}
      - تفاصيل الموظفين: ${context?.staffDetails || "غير متوفر"}
      - إجمالي المنتجات: ${context?.productsCount || 0}
      - إجمالي الطلبات: ${context?.ordersCount || 0}
      - إجمالي المبيعات: $${context?.totalRevenue || 0}
      - أفضل المنتجات مبيعاً: ${context?.topProducts || "غير متوفر"}
      
      لقد تم تفعيل ميزة "إرسال واستقبال الملفات" بذكاء من خلال المحادثة!
      
      - إرشادات استقبال الملفات (من المستخدم إليك):
        إذا قام المستخدم بإرفاق صورة، ملف CSV، ملف PDF، ملف JSON، أو ملف نصي، قم بقراءة محتوياته بدقة وذكاء، وحللها لتجيب على أسئلته (مثلاً: تحليل المبيعات من جدول، اقتراح تحسينات على منيو مرسل كصورة أو ملف نصي، قراءة إيصالات ومصروفات، إلخ).

      - إرشادات إرسال الملفات (منك إلى المستخدم):
        إذا طلب منك المستخدم تصدير تقرير، أو إنشاء ملف (مثل ملف منيو، جدول رواتب، ملف مبيعات، ملف CSV للتحميل، رسمة SVG، مستند نصي، إلخ)، يمكنك إرسال وتوليد الملفات مباشرة للمستخدم من خلال تضمينها في ردك باستخدام صيغة التغليف المخصصة التالية:
        [FILE:اسم_الملف.الامتداد(MIME_TYPE)]محتوى الملف النصي بالكامل[/FILE]
        
        أمثلة هامة:
        1. لإنشاء ملف إكسل/جدول مبيعات بتنسيق CSV:
           [FILE:sales_report.csv(text/csv)]Product,Sales,Revenue
Custom Burger,45,5400
Classic Shawarma,80,9600[/FILE]
        
        2. لإنشاء ملف نصي (TXT):
           [FILE:recommendations.txt(text/plain)]نصائح ونصائح لتطوير المنيو...[/FILE]
        
        3. لإنشاء رسمة أو تصميم بسيط (SVG):
           [FILE:promo_banner.svg(image/svg+xml)]<svg width="200" height="100" viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg">...</svg>[/FILE]

      اكتب ردودك باللغة العربية بأسلوب احترافي أنيق ومتقن وتفاعل بحرارة مع الملفات المرسلة والمطلوبة.
      `;

      // Format simple stateless structure with multi-part support (text + base64 files if present)
      const contents = messages.map((m: any) => {
        const parts: any[] = [];
        
        if (m.text) {
          parts.push({ text: m.text });
        }
        
        if (m.file && m.file.data) {
          // base64 format is typically: "data:image/png;base64,iVBORw0..."
          // Extract actual base64 bytes
          const base64Str = m.file.data.includes('base64,') 
            ? m.file.data.split('base64,')[1] 
            : m.file.data;
            
          parts.push({
            inlineData: {
              mimeType: m.file.type || "application/octet-stream",
              data: base64Str
            }
          });
        }

        // Avoid empty part array
        if (parts.length === 0) {
          parts.push({ text: "" });
        }

        return {
          role: m.sender === 'user' ? 'user' : 'model',
          parts
        };
      });

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: { systemInstruction: systemPrompt }
      });

      res.json({ reply: response.text });
    } catch (error: any) {
      console.error("AI Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  console.log(`Server starting in ${process.env.NODE_ENV || 'development'} mode`);
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Full-Stack Server running on http://localhost:${PORT}`);
  });
}

startServer();
