import { useState, useEffect, useMemo } from 'react';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useLastOrder } from './useLastOrder';

export interface FirestoreOffer {
  id: string;
  title: string;
  message: string;
  type: 'percentage' | 'fixed' | 'free_item' | 'custom';
  value: number;
  trigger: 'first_time' | 'returning' | 'favorite_item' | 'manual' | 'product';
  active: boolean;
  productId?: string;
  startAt?: Timestamp;
  endAt?: Timestamp;
  priority: number;
  targetItem?: string;
}

export interface MatchedOffer {
  id: string;
  text: string;
  discountNote: string;
  emoji: string;
  isFirestore: boolean;
  expiresInSeconds?: number;
  type?: string;
  value?: number;
  productId?: string;
}

export function useOffers(restaurantId?: string) {
  const { lastOrder } = useLastOrder();
  const [firestoreOffers, setFirestoreOffers] = useState<FirestoreOffer[]>([]);
  const [isDismissed, setIsDismissed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!restaurantId) return;

    const q = query(
      collection(db, 'restaurants', restaurantId, 'offers'),
      where('active', '==', true)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const now = Date.now();
      const offers = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as FirestoreOffer))
        .filter(offer => {
          if (offer.startAt && offer.startAt.toMillis() > now) return false;
          if (offer.endAt && offer.endAt.toMillis() < now) return false;
          return true;
        })
        .sort((a, b) => (b.priority || 0) - (a.priority || 0));
      
      setFirestoreOffers(offers);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching offers:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [restaurantId]);

  const productOffers = useMemo(() => {
    return firestoreOffers.filter(o => o.trigger === 'product' && o.productId);
  }, [firestoreOffers]);

  const matchedOffer = useMemo((): MatchedOffer | null => {
    if (isDismissed) return null;

    // 1. Try to match Firestore offers first (excluding pure product discounts that aren't 'banner-worthy' unless manual)
    const bannerOffers = firestoreOffers.filter(o => o.trigger !== 'product' || o.type === 'custom' || o.type === 'free_item');

    for (const fOffer of bannerOffers) {
      let matched = false;

      switch (fOffer.trigger) {
        case 'manual':
          matched = true;
          break;
        case 'returning':
          if (lastOrder && (Date.now() - lastOrder.createdAt > 6 * 60 * 60 * 1000)) {
            matched = true;
          }
          break;
        case 'favorite_item':
          if (lastOrder && lastOrder.items.some(i => i.name.toLowerCase().includes(fOffer.targetItem?.toLowerCase() || ''))) {
            matched = true;
          }
          break;
        case 'first_time':
          if (!lastOrder) {
            matched = true;
          }
          break;
      }

      if (matched) {
        const expiresInSeconds = fOffer.endAt 
          ? Math.floor((fOffer.endAt.toMillis() - Date.now()) / 1000) 
          : undefined;

        return {
          id: fOffer.id,
          text: fOffer.message,
          discountNote: fOffer.title,
          emoji: fOffer.type === 'percentage' ? '🏷️' : fOffer.type === 'fixed' ? '💸' : fOffer.type === 'free_item' ? '🎁' : '✨',
          isFirestore: true,
          expiresInSeconds,
          type: fOffer.type,
          value: fOffer.value,
          productId: fOffer.productId
        };
      }
    }

    // 2. Fallback to local Smart Offer logic if no Firestore offers matched
    if (!lastOrder) {
      return {
        id: 'local_first_time',
        text: 'أول طلب؟ خد خصم 5% على طلبك النهارده',
        discountNote: 'خصم 5% (أول طلب)',
        emoji: '⭐',
        isFirestore: false
      };
    }

    const age = Date.now() - lastOrder.createdAt;
    if (age > 6 * 60 * 60 * 1000) {
      return {
        id: 'local_welcome_back',
        text: 'وحشتنا! خد خصم 10% على طلبك النهارده',
        discountNote: 'خصم 10% (عرض العودة)',
        emoji: '🎁',
        isFirestore: false
      };
    }

    return null;
  }, [firestoreOffers, lastOrder, isDismissed]);

  const dismissOffer = () => setIsDismissed(true);

  return { offer: matchedOffer, productOffers, dismissOffer, loading };
}
