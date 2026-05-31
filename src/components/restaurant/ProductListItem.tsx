import React from 'react';
import { safeText } from '../../lib/render';

interface Product {
  id: string;
  name: string;
  nameAr?: string;
  price: number;
  image: string;
  description?: string;
  isAvailable?: boolean;
  status?: string;
}

interface ProductListItemProps {
  product: Product;
  qty: number;
  onUpdateQty: (delta: number) => void;
  primaryColor: string;
}

export const ProductListItem = ({ product, qty, onUpdateQty, primaryColor }: ProductListItemProps) => {
  const isAvailable = product.isAvailable !== false && product.status !== 'sold_out';

  return (
    <div className="flex items-center gap-3 px-3 py-2 border-b border-gray-100 bg-white hover:bg-gray-50 transition-colors active:scale-[0.99]" dir="rtl">
      <img src={product.image} alt={safeText(product.nameAr || product.name)} className="w-14 h-14 rounded-lg object-cover" />
      <div className="flex-1 min-w-0 text-right">
        <h4 className="font-semibold text-gray-900 text-sm truncate">{safeText(product.nameAr || product.name)}</h4>
        <p className="text-gray-500 text-xs truncate">{safeText(product.description) || 'وصف لذيذ للطبق'}</p>
        <div className="text-[11px] text-yellow-500 mt-0.5">★★★★☆</div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="text-sm font-bold text-green-600">{safeText(product.price)} ج</span>
        {isAvailable ? (
          <div className="flex items-center gap-1 bg-gray-100 rounded-full px-1">
            <button onClick={() => onUpdateQty(-1)} className="w-6 h-6 rounded-full text-gray-600">-</button>
            <span className="text-xs font-medium w-4 text-center">{qty}</span>
            <button 
              onClick={() => onUpdateQty(1)}
              style={{ color: primaryColor }}
              className="w-6 h-6 rounded-full font-bold"
            >+</button>
          </div>
        ) : (
          <span className="text-[10px] text-red-500">غير متاح</span>
        )}
      </div>
    </div>
  );
};
