import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  collection,
  query,
  where,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Restaurant, Product } from '../../types';
import { ModernMenu } from '../../components/menu/ModernMenu';

import { ErrorBoundary } from '../../components/ErrorBoundary';

export default function PublicMenu() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const tableNumber = params.get("table") || undefined;
  
  const [restaurant, setRestaurant] = useState<Restaurant | null>(() => {
    // Try to restore from cache for instant UI
    if (!slug) return null;
    const cached = localStorage.getItem(`menu_${slug}`);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        return parsed.restaurant;
      } catch (e) { return null; }
    }
    return null;
  });

  const [products, setProducts] = useState<Product[]>(() => {
    if (!slug) return [];
    const cached = localStorage.getItem(`menu_${slug}`);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        return parsed.products || [];
      } catch (e) { return []; }
    }
    return [];
  });

  const [isLoading, setIsLoading] = useState(!restaurant); // Only show loading if no cache
  const [liveTheme, setLiveTheme] = useState<any>(null);
  const [liveMenu, setLiveMenu] = useState<any>(null);
  const [liveOffers, setLiveOffers] = useState<any>(null);

  // Parse theme if in preview
  const isPreview = params.get("preview") === "true";
  
  const previewTheme = params.get("theme");
  const previewMenu = params.get("menu");
  const previewOffers = params.get("offers");
  
  useEffect(() => {
    if (!isPreview) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'PREVIEW_UPDATE') {
        if (event.data.theme) setLiveTheme(event.data.theme);
        if (event.data.menu) setLiveMenu(event.data.menu);
        if (event.data.offers) setLiveOffers(event.data.offers);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isPreview]);

  useEffect(() => {
    if (!slug) return;

    let isMounted = true;
    let unsubResto: () => void | undefined;
    let unsubProds: () => void | undefined;

    // 1. Resolve Slug to Restaurant
    const qResto = query(collection(db, 'restaurants'), where('slug', '==', slug));
    unsubResto = onSnapshot(qResto, (snapshot) => {
      if (!isMounted) return;
      if (!snapshot.empty) {
        const restoDoc = snapshot.docs[0];
        const restoData = { id: restoDoc.id, ...restoDoc.data() } as Restaurant;
        setRestaurant(restoData);
        setIsLoading(false);
      } else {
        setIsLoading(false);
      }
    }, (err) => {
      console.error("Resto Listener Error:", err);
      setIsLoading(false);
    });

    // 2. Resolve Products (Optimistic & Reactive)
    // If we have a cached restaurant, start fetching its products IMMEDIATELY
    const initialId = restaurant?.id;
    if (initialId) {
      const qInitialProds = query(collection(db, 'restaurants', initialId, 'products'), where('isDeleted', '==', false));
      unsubProds = onSnapshot(qInitialProds, (prodSnap) => {
        if (!isMounted) return;
        const docs = prodSnap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
        setProducts(docs);
        
        // Update Cache
        if (restaurant) {
          localStorage.setItem(`menu_${slug}`, JSON.stringify({
            restaurant: restaurant,
            products: docs,
            timestamp: Date.now()
          }));
        }
      });
    }

    return () => {
      isMounted = false;
      if (unsubResto) unsubResto();
      if (unsubProds) unsubProds();
    };
  }, [slug, restaurant?.id]); // Re-run if slug or resolved ID changes

  if (isLoading && !restaurant) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-[#FF6B00] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-neutral-400 font-bold animate-pulse">جاري تحضير المنيو...</p>
      </div>
    </div>
  );
  if (!restaurant) return <div className="p-20 text-center text-neutral-400">المنيو غير متاح حالياً</div>;

  let currentTheme = liveTheme || restaurant?.theme;
  let currentMenu = liveMenu;
  let currentOffers = liveOffers || (restaurant as any)?.offers || [];

  if (isPreview && !liveTheme) {
    if (previewTheme) {
      try {
        currentTheme = JSON.parse(decodeURIComponent(previewTheme));
      } catch (e) {
        console.error("Failed to parse preview theme", e);
      }
    }
  }

  if (isPreview && !liveMenu) {
    if (previewMenu) {
      try {
        currentMenu = JSON.parse(decodeURIComponent(previewMenu));
      } catch (e) {
        console.error("Failed to parse preview menu", e);
      }
    }
  }

  if (isPreview && !liveOffers) {
    if (previewOffers) {
      try {
        currentOffers = JSON.parse(decodeURIComponent(previewOffers));
      } catch (e) {
        console.error("Failed to parse preview offers", e);
      }
    }
  }

  // ALWAYS use ModernMenu now as per user's requests to "fix" it
  return (
    <ErrorBoundary>
      <ModernMenu
        restaurant={{...restaurant, theme: currentTheme}}
        products={products || []}
        managedCategories={currentMenu}
        tableNumber={tableNumber}
        offers={currentOffers}
      />
    </ErrorBoundary>
  );
}
