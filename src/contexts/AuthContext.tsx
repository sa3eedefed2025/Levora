import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User, signInAnonymously } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isOwner: boolean;
  logout: () => Promise<void>;
  signInAsGuest: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  isOwner: false,
  logout: async () => {},
  signInAsGuest: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    if (typeof localStorage === 'undefined') return null;
    const cached = localStorage.getItem('cached_profile');
    if (!cached) return null;
    try {
      const data = JSON.parse(cached);
      return data;
    } catch (e) {
      localStorage.removeItem('cached_profile');
      return null;
    }
  });
  const [loading, setLoading] = useState(!profile); // Don't block if we have a cached profile

  useEffect(() => {
    const restoreDemo = async () => {
      const demoUid = sessionStorage.getItem('demo_guest_uid');
      if (demoUid && !user) {
        setLoading(true);
        try {
          // If we have a demo UID, we should also ensure we are signed in anonymously if possible
          if (!auth.currentUser) {
            try {
              await signInAnonymously(auth);
            } catch (e) {
              console.warn("Anonymous auth disabled or restricted, using mock profile only");
            }
          }
          
          const profileDoc = await getDoc(doc(db, 'users', demoUid));
          if (profileDoc.exists()) {
            const profileData = { uid: demoUid, ...profileDoc.data() } as UserProfile;
            setProfile(profileData);
            localStorage.setItem('cached_profile', JSON.stringify(profileData));
            
            // Set mock user if real auth not available
            if (!auth.currentUser) {
              setUser({
                uid: demoUid,
                email: profileData.email,
                isAnonymous: true,
                displayName: profileData.name
              } as any);
            }
          }
        } catch (e) {
          console.warn("Failed to restore demo session:", e);
        } finally {
          setLoading(false);
        }
      }
    };

    restoreDemo();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const demoUid = sessionStorage.getItem('demo_guest_uid');
      
      if (firebaseUser) {
        setUser(firebaseUser);
      } else if (demoUid) {
        // Already handled in restoreDemo or will be handled below if needed
        // Just don't clear it yet
      } else {
        setUser(null);
      }
      
      if (firebaseUser || demoUid) {
        try {
          const effectiveUid = demoUid || firebaseUser?.uid || '';
          if (!effectiveUid) return;

          const userDoc = await getDoc(doc(db, 'users', effectiveUid));
          if (userDoc.exists()) {
            const profileData = { uid: effectiveUid, ...userDoc.data() } as UserProfile;
            
            // Check for expiration
            if (profileData.isDemo && profileData.expiresAt) {
              const expiryDate = new Date(profileData.expiresAt);
              if (new Date() > expiryDate) {
                console.warn("Demo session expired");
                await logout();
                return;
              }
            }

            // Skip suspension checks for demo users
            if (!profileData.isDemo && profileData.restaurantId && profileData.role !== 'admin' && profileData.role !== 'super_admin') {
              const restoDoc = await getDoc(doc(db, 'restaurants', profileData.restaurantId));
              let isSuspendedOrExpired = false;
              
              if (restoDoc.exists()) {
                const restoStatus = restoDoc.data().status;
                if (restoStatus === 'Suspended' || restoStatus === 'Expired') {
                  isSuspendedOrExpired = true;
                }
              }

              // Double safety: Verify actual subscription date in subscriptions collection
              if (!isSuspendedOrExpired) {
                const { query, collection, where, getDocs } = await import('firebase/firestore');
                const subQuery = query(collection(db, 'subscriptions'), where('restaurantId', '==', profileData.restaurantId));
                const subSnap = await getDocs(subQuery);
                
                if (!subSnap.empty) {
                  const now = new Date();
                  subSnap.forEach((doc) => {
                    const subData = doc.data();
                    if (subData.status === 'Expired') {
                      isSuspendedOrExpired = true;
                    } else if (subData.expiryDate) {
                      const expiryDate = subData.expiryDate.toDate?.() || new Date(subData.expiryDate.seconds * 1000);
                      if (expiryDate < now) {
                        isSuspendedOrExpired = true;
                      }
                    }
                  });
                }
              }

              if (isSuspendedOrExpired) {
                await auth.signOut();
                setProfile(null);
                localStorage.removeItem('cached_profile');
                setLoading(false);
                if (!window.location.search.includes('error=suspended')) {
                  window.location.href = '/login?error=suspended';
                }
                return;
              }
            }
            
            setProfile(profileData);
            localStorage.setItem('cached_profile', JSON.stringify(profileData));
          } else if (firebaseUser.isAnonymous && demoUid) {
             // We are signed in anonymously but the profile hasn't been created yet or uid mismatch
             // This is handled in signInAsGuest
          } else {
            setProfile(null);
          }
        } catch (e) {
          console.warn("Firestore error in AuthContext:", e);
        }
      } else {
        const demoUid = sessionStorage.getItem('demo_guest_uid');
        if (!demoUid) {
          setProfile(null);
          localStorage.removeItem('cached_profile');
        }
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    // Background Warming: Fetch critical data as soon as we know the restaurantId
    const rid = typeof profile?.restaurantId === 'string' ? profile.restaurantId : null;
    if (rid) {
      console.log("🔥 Warming background data for restaurant:", rid);
      
      // Warm up restaurant doc
      getDoc(doc(db, 'restaurants', rid)).catch(() => {});

      // Warm up categories and products (with a slight delay to prioritize restaurant doc)
      setTimeout(async () => {
        try {
          const { getDocs, query, collection, limit, where } = await import('firebase/firestore');
          
          // Preload first 20 products
          const qProd = query(collection(db, 'restaurants', rid, 'products'), limit(20), where('isDeleted', '==', false));
          const prodSnap = await getDocs(qProd);
          const products = prodSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          localStorage.setItem(`products_${rid}`, JSON.stringify(products));

          // Preload categories
          const qCat = query(collection(db, 'restaurants', rid, 'categories'));
          const catSnap = await getDocs(qCat);
          const categories = catSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          localStorage.setItem(`categories_${rid}`, JSON.stringify(categories));

          console.log("✅ Background warming complete");
        } catch (err) {
          console.warn("Failed background warming:", err);
        }
      }, 500);
    }
  }, [profile?.restaurantId]);

  useEffect(() => {
    if (profile?.isDemo && profile?.expiresAt) {
      const checkSession = () => {
        const expiryDate = new Date(profile.expiresAt!);
        if (new Date() > expiryDate) {
          logout();
        }
      };

      const interval = setInterval(checkSession, 10000); // Check every 10 seconds
      return () => clearInterval(interval);
    }
  }, [profile]);

  const logout = async () => {
    const profileToClean = profile;
    
    // 1. CLEAR STATE IMMEDIATELY (REMAINING SYNC)
    sessionStorage.removeItem('demo_guest_uid');
    localStorage.removeItem('cached_profile');
    setProfile(null);
    setUser(null);

    // 2. Clear all local caches to ensure fresh start on re-login
    if (typeof localStorage !== 'undefined') {
      const keys = Object.keys(localStorage);
      keys.forEach(k => {
        if (k.startsWith('products_') || k.startsWith('categories_') || k.startsWith('orders_')) {
          localStorage.removeItem(k);
        }
      });
    }

    // 3. BACKGROUND EVERYTHING ELSE
    (async () => {
      try {
        await auth.signOut();
        if (profileToClean?.isDemo && profileToClean.uid) {
          const { deleteDoc, doc } = await import('firebase/firestore');
          await deleteDoc(doc(db, 'demo_sessions', profileToClean.uid));
          if (profileToClean.restaurantId) {
            await deleteDoc(doc(db, 'restaurants', profileToClean.restaurantId));
          }
          await deleteDoc(doc(db, 'users', profileToClean.uid));
        }
      } catch (e) {
        console.warn("Background signout/cleanup error:", e);
      }
    })();
  };

  const signInAsGuest = async () => {
    // 1. Set local profile first for instant UI response if we want to skip waiting
    // But we need the demoId and expiration.
    
    const timestamp = Date.now();
    const demoId = `demo_${timestamp}_${Math.random().toString(36).substring(2, 7)}`;
    const restaurantId = `demo_res_${demoId}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const profileData = { 
      uid: demoId, 
      email: `${demoId}@levora.demo`,
      name: 'Demo User',
      role: 'owner',
      isDemo: true,
      restaurantId: restaurantId,
      expiresAt: expiresAt
    } as UserProfile;

    // Concurrency check (still needed but make it snappier)
    const sessionsRef = collection(db, 'demo_sessions');
    const now = new Date().toISOString();
    
    try {
      // Use a limit(11) to check if we are at the limit without fetching everything
      const { query, where, getDocs, limit } = await import('firebase/firestore');
      const activeSessionsQuery = query(sessionsRef, where('expiresAt', '>', now), limit(11));
      const sessionsSnap = await getDocs(activeSessionsQuery);
      
      if (sessionsSnap.size >= 10) {
        throw new Error('وصل عدد المستخدمين التجريبيين للحد الأقصى (10).');
      }

      // Background sign in anonymously
      signInAnonymously(auth).catch(() => {});

      // Parallel writes
      await Promise.all([
        setDoc(doc(db, 'demo_sessions', demoId), { uid: demoId, expiresAt, createdAt: new Date().toISOString() }),
        setDoc(doc(db, 'users', demoId), { ...profileData, createdAt: new Date().toISOString() }),
        setDoc(doc(db, 'restaurants', restaurantId), {
          id: restaurantId,
          name: 'مطعم ليفورا ديمو',
          ownerId: demoId,
          status: 'Active',
          plan: 'Premium',
          isDemo: true,
          createdAt: new Date().toISOString()
        })
      ]);

      // Set state and cache
      sessionStorage.setItem('demo_guest_uid', demoId);
      setProfile(profileData);
      localStorage.setItem('cached_profile', JSON.stringify(profileData));
      
      if (!auth.currentUser) {
        setUser({
          uid: demoId,
          email: profileData.email,
          isAnonymous: true,
          displayName: 'Demo User'
        } as any);
      }
    } catch (e: any) {
      console.error("Guest login failed:", e);
      throw e;
    }
  };

  const value = {
    user,
    profile,
    loading,
    isAdmin: profile?.role === 'admin' || profile?.role === 'super_admin',
    isOwner: profile?.role === 'owner' || profile?.role === 'manager' || profile?.isDemo === true,
    logout,
    signInAsGuest
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
