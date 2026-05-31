import React from 'react';
import { safeText } from '../../lib/render';

interface Product {
  id: string;
  name: string;
  nameAr?: string;
  price: number;
  image: string;
  isAvailable?: boolean;
  status?: string;
}

interface ProductCardProps {
  product: Product;
  qty: number;
  onUpdateQty: (delta: number) => void;
  primaryColor: string;
}

export const ProductCard = ({ product, qty, onUpdateQty, primaryColor }: ProductCardProps) => {
  const isAvailable = product.isAvailable !== false && product.status !== 'sold_out';

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-3 flex gap-3 text-right">
      <img src={product.image} alt={safeText(product.nameAr || product.name)} className="w-24 h-24 rounded-lg object-cover" />
      <div className="flex-1 flex flex-col justify-between text-right">
        <div>
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">{safeText(product.nameAr || product.name)}</h3>
          <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">{safeText(product.price)} EGP</p>
        </div>
        
        {isAvailable ? (
          <div className="flex items-center gap-2 mt-2">
            <button 
              onClick={() => onUpdateQty(-1)}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center font-bold"
            >
              -
            </button>
            <span className="font-bold w-6 text-center">{qty}</span>
            <button 
              onClick={() => onUpdateQty(1)}
              style={{ backgroundColor: primaryColor }}
              className="w-8 h-8 rounded-full text-white flex items-center justify-center font-bold"
            >
              +
            </button>
          </div>
        ) : (
          <span className="text-xs text-red-500 font-bold">غير متاح</span>
        )}
      </div>
    </div>
  );
};
