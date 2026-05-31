import { 
  signInAnonymously, 
  User 
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  collection, 
  writeBatch,
  serverTimestamp 
} from 'firebase/firestore';
import { auth, db } from './firebase';

export async function loginAsGuest(): Promise<{ uid: string } | null> {
  try {
    // Generate a unique random ID for this session
    const guestId = `demo_${Math.random().toString(36).substring(2, 10)}`;
    const restaurantId = `demo_res_${guestId}`;
    
    // Seed initial data for the demo restaurant using the generated ID
    await seedDemoData(guestId, restaurantId);
    
    return { uid: guestId };
  } catch (error) {
    console.error('Demo setup failed:', error);
    throw error;
  }
}

async function seedDemoData(userId: string, restaurantId: string) {
  const batch = writeBatch(db);

  // 1. Create User Profile
  const userRef = doc(db, 'users', userId);
  batch.set(userRef, {
    uid: userId,
    email: `guest_${userId}@levora.demo`,
    name: 'زائر ليفورا (تجريبي)',
    role: 'owner',
    restaurantId: restaurantId,
    isDemo: true,
    createdAt: serverTimestamp()
  });

  // 2. Create Restaurant
  const restoRef = doc(db, 'restaurants', restaurantId);
  batch.set(restoRef, {
    id: restaurantId,
    name: 'مطعم ليفورا ديمو',
    slug: `demo-${restaurantId}`,
    ownerId: userId,
    plan: 'Standard',
    status: 'Active',
    isDemo: true,
    settings: {
      primaryColor: '#4361EE',
      darkMode: false,
      currency: 'EGP',
      language: 'ar'
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  // 3. Categories
  const categories = [
    { id: 'cat1', nameAr: 'البيتزا الإيطالية', nameEn: 'Italian Pizza', order: 0, isActive: true },
    { id: 'cat2', nameAr: 'المشروبات الباردة', nameEn: 'Cold Drinks', order: 1, isActive: true },
  ];

  categories.forEach(cat => {
    const catRef = doc(db, 'restaurants', restaurantId, 'categories', cat.id);
    batch.set(catRef, {
      ...cat,
      restaurantId,
      isDeleted: false
    });
  });

  // 4. Products
  const products = [
    { 
      id: 'prod1', 
      categoryId: 'cat1', 
      nameAr: 'بيتزا مارجريتا', 
      nameEn: 'Margherita Pizza', 
      price: 120, 
      status: 'available',
      image: 'https://images.unsplash.com/photo-1574071318508-1cdbad80ad38?q=80&w=400'
    },
    { 
      id: 'prod2', 
      categoryId: 'cat1', 
      nameAr: 'بيتزا بيبروني', 
      nameEn: 'Pepperoni Pizza', 
      price: 150, 
      status: 'available',
      image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?q=80&w=400'
    },
    { 
      id: 'prod3', 
      categoryId: 'cat2', 
      nameAr: 'عصير برتقال فريش', 
      nameEn: 'Fresh Orange Juice', 
      price: 45, 
      status: 'available',
      image: 'https://images.unsplash.com/photo-1621506289937-98e2609935b6?q=80&w=400'
    },
  ];

  products.forEach(prod => {
    const prodRef = doc(db, 'restaurants', restaurantId, 'products', prod.id);
    batch.set(prodRef, {
      ...prod,
      restaurantId,
      isDeleted: false,
      views: 0,
      salesCount: 0
    });
  });

  // 5. Tables
  const tables = [
    { id: 't1', number: '1', status: 'available', type: 'table' },
    { id: 't2', number: '2', status: 'available', type: 'table' },
    { id: 't3', number: '3', status: 'available', type: 'table' },
  ];

  tables.forEach(table => {
    const tableRef = doc(db, 'restaurants', restaurantId, 'tables', table.id);
    batch.set(tableRef, {
      ...table,
      restaurantId
    });
  });

  await batch.commit();
}
