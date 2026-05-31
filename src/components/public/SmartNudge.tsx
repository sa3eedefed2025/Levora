import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus } from 'lucide-react';

interface SmartNudgeProps {
  product: { id: string; nameAr: string; name: string; price: number; image: string };
  onClose: () => void;
  onAdd: (id: string, delta: number) => void;
  currency: string;
}

export function SmartNudge({ product, onClose, onAdd, currency }: SmartNudgeProps) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-24 right-4 left-4 z-[90] bg-white rounded-2xl p-4 shadow-2xl border border-neutral-100 flex items-center gap-4 max-w-sm mx-auto"
      >
        <button onClick={onClose} className="absolute top-2 right-2 text-neutral-400">
          <X size={16} />
        </button>
        <img src={product.image} className="w-16 h-16 rounded-xl object-cover" />
        <div className="flex-1 text-right">
          <h4 className="font-bold text-xs">{product.nameAr || product.name}</h4>
          <p className="text-[10px] font-black text-indigo-600">{product.price.toFixed(2)} {currency}</p>
        </div>
        <button
          onClick={() => { onAdd(product.id, 1); onClose(); }}
          className="bg-neutral-900 text-white p-3 rounded-xl"
        >
          <Plus size={20} />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
