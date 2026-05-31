import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Package, Scale, FileText, ShoppingCart, AlertCircle, 
  Plus, Edit, Trash2, Search, ArrowRightLeft, TrendingDown, RefreshCw, BarChart2, Calendar
} from 'lucide-react';
import { Product, Ingredient, Unit, Recipe, InventoryTransaction, RecipeItem } from '../../../types';

interface InventorySystemProps {
  restaurantId: string;
  products: Product[];
}

export default function InventorySystem({ restaurantId, products }: InventorySystemProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'ingredients' | 'recipes' | 'purchases' | 'transactions' | 'reports'>('overview');
  const [showAddIngredientModal, setShowAddIngredientModal] = useState(false);
  
  // Reports State
  const [reportStartDate, setReportStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1); // First day of current month
    return date.toISOString().split('T')[0];
  });
  const [reportEndDate, setReportEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  
  // Recipe State
  const [showAddRecipeModal, setShowAddRecipeModal] = useState(false);
  const [currentRecipe, setCurrentRecipe] = useState<Partial<Recipe>>({ productId: '', items: [] });
  const [currentRecipeItem, setCurrentRecipeItem] = useState<{ ingredientId: string, quantityUsed: number | string }>({ ingredientId: '', quantityUsed: '' });

  // Purchase Entry State
  const [purchaseItems, setPurchaseItems] = useState<{ingredientId: string, quantity: number, unitText: string}[]>([]);
  const [currentPurchaseItem, setCurrentPurchaseItem] = useState({ ingredientId: '', quantity: '', unitText: '' });

  // Add Ingredient Form State
  const [newIngredient, setNewIngredient] = useState<Partial<Ingredient>>({
    name: '', category: '', sku: '', currentQuantity: 0, minQuantityAlert: 0, purchasePrice: 0, unitId: ''
  });
  // Mock Data for MVP (In a real app, this would come from Firebase/Laravel)
  const [units] = useState<Unit[]>([
    { id: '1', name: 'Kilogram', abbreviation: 'KG', conversionFactor: 1000 },
    { id: '2', name: 'Gram', abbreviation: 'g', baseUnitId: '1', conversionFactor: 1 },
    { id: '3', name: 'Liter', abbreviation: 'L', conversionFactor: 1000 },
    { id: '4', name: 'Milliliter', abbreviation: 'ml', baseUnitId: '3', conversionFactor: 1 },
    { id: '5', name: 'Piece', abbreviation: 'pcs', conversionFactor: 1 },
  ]);

  const [ingredients, setIngredients] = useState<Ingredient[]>(() => {
    const saved = localStorage.getItem('restoflow_ingredients');
    return saved ? JSON.parse(saved) : [];
  });

  const [recipes, setRecipes] = useState<Recipe[]>(() => {
    const saved = localStorage.getItem('restoflow_recipes');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [transactions, setTransactions] = useState<InventoryTransaction[]>(() => {
    const saved = localStorage.getItem('restoflow_transactions');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('restoflow_ingredients', JSON.stringify(ingredients));
  }, [ingredients]);

  useEffect(() => {
    localStorage.setItem('restoflow_recipes', JSON.stringify(recipes));
  }, [recipes]);

  useEffect(() => {
    localStorage.setItem('restoflow_transactions', JSON.stringify(transactions));
  }, [transactions]);

  
  const [searchQuery, setSearchQuery] = useState('');

  // OVERVIEW
  const lowStockIngredients = ingredients.filter(i => i.currentQuantity <= i.minQuantityAlert);

  const formatQuantity = (quantity: number, unitId: string) => {
    const unit = units.find(u => u.id === unitId);
    if (!unit) return `${quantity} ${unitId}`;
    
    // Auto convert to higher units for display if needed
    if (unit.baseUnitId) {
      const baseUnit = units.find(u => u.id === unit.baseUnitId);
      if (baseUnit && quantity >= baseUnit.conversionFactor) {
        return `${(quantity / baseUnit.conversionFactor).toFixed(2)} ${baseUnit.abbreviation}`;
      }
    }
    return `${quantity} ${unit.abbreviation}`;
  };

  const [editingIngredientId, setEditingIngredientId] = useState<string | null>(null);

  const handleSaveIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIngredient.name) return;
    
    if (editingIngredientId) {
      setIngredients(ingredients.map(ing => 
        ing.id === editingIngredientId ? { ...ing, ...newIngredient as Ingredient, sku: newIngredient.sku || ing.sku || `ING-${Math.floor(Math.random()*1000000)}` } : ing
      ));
    } else {
      const ingredient: Ingredient = {
        ...newIngredient as Ingredient,
        sku: newIngredient.sku || `ING-${Math.floor(Math.random()*1000000)}`,
        id: Math.random().toString(36).substr(2, 9),
        restaurantId,
        status: 'active'
      };
      setIngredients([...ingredients, ingredient]);
    }
    
    setShowAddIngredientModal(false);
    setEditingIngredientId(null);
    setNewIngredient({ name: '', category: '', sku: '', currentQuantity: 0, minQuantityAlert: 0, purchasePrice: 0, unitId: '' });
  };

  const handleEditIngredient = (ingredient: Ingredient) => {
    setNewIngredient(ingredient);
    setEditingIngredientId(ingredient.id);
    setShowAddIngredientModal(true);
  };

  const handleDeleteIngredient = (id: string) => {
    setIngredients(ingredients.filter(ing => ing.id !== id));
  };

  const handleAddRecipeItem = () => {
    if (!currentRecipeItem.ingredientId || !currentRecipeItem.quantityUsed) return;
    
    // Default to the ingredient's unit
    const ingredient = ingredients.find(i => i.name === currentRecipeItem.ingredientId || i.id === currentRecipeItem.ingredientId);
    if (!ingredient) {
      alert('المكون غير موجود، يرجى اختياره من القائمة أو إضافته أولاً');
      return;
    }

    setCurrentRecipe({
      ...currentRecipe,
      items: [...(currentRecipe.items || []), {
        ingredientId: ingredient.id,
        quantityUsed: Number(currentRecipeItem.quantityUsed),
        unitId: ingredient.unitId
      }]
    });
    setCurrentRecipeItem({ ingredientId: '', quantityUsed: '' });
  };

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRecipe.productId || !currentRecipe.items || currentRecipe.items.length === 0) return;
    
    // Check if a recipe for this product already exists and replace it, or add new
    const newRecipe: Recipe = {
      id: currentRecipe.id || Math.random().toString(36).substr(2, 9),
      restaurantId,
      productId: currentRecipe.productId,
      items: currentRecipe.items as RecipeItem[]
    };

    setRecipes(prev => {
      const existing = prev.findIndex(r => r.productId === newRecipe.productId);
      if (existing !== -1) {
        const next = [...prev];
        next[existing] = newRecipe;
        return next;
      }
      return [newRecipe, ...prev];
    });

    setShowAddRecipeModal(false);
    setCurrentRecipe({ productId: '', items: [] });
  };

  const handleAddPurchaseItem = () => {
    if (!currentPurchaseItem.ingredientId || !currentPurchaseItem.quantity) return;
    
    const ingredient = ingredients.find(i => i.name === currentPurchaseItem.ingredientId || i.id === currentPurchaseItem.ingredientId);
    
    if (!ingredient) {
      alert('المكون غير موجود، يرجى اختياره من القائمة أو إضافته أولاً');
      return;
    }

    setPurchaseItems([...purchaseItems, {
      ingredientId: ingredient.id,
      quantity: Number(currentPurchaseItem.quantity),
      unitText: currentPurchaseItem.unitText || ingredient.unitId || ''
    }]);
    setCurrentPurchaseItem({ ingredientId: '', quantity: '', unitText: '' });
  };

  const handleSavePurchase = () => {
    if (purchaseItems.length === 0) return;
    
    const newTransactions: InventoryTransaction[] = [];
    const updatedIngredients = [...ingredients];
    
    purchaseItems.forEach(item => {
      const idx = updatedIngredients.findIndex(i => i.id === item.ingredientId);
      if (idx !== -1) {
        const beforeQty = updatedIngredients[idx].currentQuantity;
        updatedIngredients[idx].currentQuantity += item.quantity;
        
        newTransactions.push({
          id: Math.random().toString(36).substr(2, 9),
          restaurantId,
          ingredientId: item.ingredientId,
          type: 'purchase',
          quantity: item.quantity,
          beforeQuantity: beforeQty,
          afterQuantity: updatedIngredients[idx].currentQuantity,
          userId: 'current-user',
          date: new Date().toISOString()
        });
      }
    });
    
    setIngredients(updatedIngredients);
    setTransactions([...newTransactions, ...transactions]);
    setPurchaseItems([]);
    setActiveTab('overview');
  };

  return (
    <div className="flex flex-col h-full bg-brand-gray" dir="rtl">
      {/* Header */}
      <header className="bg-white p-6 border-b border-border-main flex gap-4 overflow-x-auto custom-scrollbar shadow-sm z-10 shrink-0">
        {[
          { id: 'overview', name: 'نظرة عامة', icon: BarChart2 },
          { id: 'ingredients', name: 'المكونات الأصناف', icon: Package },
          { id: 'recipes', name: 'الوصفات (الربط)', icon: FileText },
          { id: 'purchases', name: 'مشتريات جديدة', icon: ShoppingCart },
          { id: 'transactions', name: 'سجل الحركات', icon: ArrowRightLeft },
          { id: 'reports', name: 'التقارير', icon: Calendar },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold whitespace-nowrap transition-all ${
              activeTab === tab.id 
                ? 'bg-brand-orange text-white shadow-md shadow-brand-orange/20' 
                : 'bg-brand-gray text-text-muted hover:bg-brand-gray/80 hover:text-text-main'
            }`}
          >
            <tab.icon size={20} />
            {tab.name}
          </button>
        ))}
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar">
        <AnimatePresence mode="wait">
          
          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <motion.div key="overview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-8 max-w-7xl mx-auto">
              {/* Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                 <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex items-center justify-between">
                    <div>
                       <p className="text-sm font-bold text-text-muted mb-1">إجمالي المكونات</p>
                       <p className="text-3xl font-black text-text-main">{ingredients.length}</p>
                    </div>
                    <div className="w-14 h-14 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center">
                       <Package size={28} />
                    </div>
                 </div>
                 
                 <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex items-center justify-between">
                    <div>
                       <p className="text-sm font-bold text-text-muted mb-1">تنبيهات نقص المخزون</p>
                       <p className="text-3xl font-black text-red-500">{lowStockIngredients.length}</p>
                    </div>
                    <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center">
                       <AlertCircle size={28} />
                    </div>
                 </div>
                 
                 <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex items-center justify-between">
                    <div>
                       <p className="text-sm font-bold text-text-muted mb-1">الوصفات المربوطة</p>
                       <p className="text-3xl font-black text-text-main">{recipes.length}</p>
                    </div>
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center">
                       <FileText size={28} />
                    </div>
                 </div>
                 
                 <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main flex items-center justify-between">
                    <div>
                       <p className="text-sm font-bold text-text-muted mb-1">قيمة المخزون (التقريبية)</p>
                       <p className="text-3xl font-black text-text-main">
                         {ingredients.reduce((acc, curr) => acc + (curr.currentQuantity * (curr.purchasePrice / Math.max(1, (units.find(u => u.id === curr.unitId)?.conversionFactor || 1)))), 0).toFixed(0)} <span className="text-sm text-text-muted">ج.م</span>
                       </p>
                    </div>
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center">
                       <TrendingDown size={28} />
                    </div>
                 </div>
              </div>

              {/* Low Stock Alerts */}
              {lowStockIngredients.length > 0 && (
                <div className="bg-red-50 border border-red-100 p-6 rounded-3xl shadow-soft">
                   <h3 className="text-xl font-black text-red-600 mb-6 flex items-center gap-2">
                     <AlertCircle size={24} /> النواقص الهامة
                   </h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                     {lowStockIngredients.map(ing => (
                       <div key={ing.id} className="bg-white p-5 rounded-2xl shadow-sm border border-red-100 flex items-center justify-between">
                          <div>
                             <h4 className="font-bold text-text-main">{ing.name}</h4>
                             <p className="text-xs text-text-muted mt-1 font-bold tracking-widest">{ing.sku}</p>
                          </div>
                          <div className="text-left">
                             <p className="text-lg font-black text-red-500">{formatQuantity(ing.currentQuantity, ing.unitId)}</p>
                             <p className="text-[10px] text-text-muted font-bold">الحد الأدنى: {formatQuantity(ing.minQuantityAlert, ing.unitId)}</p>
                          </div>
                       </div>
                     ))}
                   </div>
                </div>
              )}

              {/* All Ingredients Stock */}
              <div className="bg-white rounded-3xl shadow-soft border border-border-main p-6">
                 <h3 className="text-xl font-black text-text-main mb-6 flex items-center gap-2">
                   <Package size={24} className="text-brand-orange" /> المخزون الجاري
                 </h3>
                 <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-right whitespace-nowrap">
                       <thead>
                          <tr className="bg-brand-gray/50 text-text-muted text-sm border-b border-border-main">
                             <th className="p-4 font-bold">المكون</th>
                             <th className="p-4 font-bold">التصنيف</th>
                             <th className="p-4 font-bold">الكمية المتوفرة</th>
                             <th className="p-4 font-bold">الحد الأدنى</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-border-main">
                          {ingredients.map(ing => (
                             <tr key={ing.id} className="hover:bg-brand-gray/30 transition-colors">
                                <td className="p-4">
                                   <p className="font-black text-text-main">{ing.name}</p>
                                   <p className="text-xs text-text-muted mt-0.5 tracking-widest">{ing.sku}</p>
                                </td>
                                <td className="p-4 text-sm font-bold text-text-muted">{ing.category}</td>
                                <td className="p-4 font-black">
                                   <span className={ing.currentQuantity <= ing.minQuantityAlert ? 'text-red-500' : 'text-brand-orange'}>
                                      {formatQuantity(ing.currentQuantity, ing.unitId)}
                                   </span>
                                </td>
                                <td className="p-4 text-sm font-bold text-text-muted">
                                   {formatQuantity(ing.minQuantityAlert, ing.unitId)}
                                </td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
              </div>
            </motion.div>
          )}

          {/* TAB: INGREDIENTS */}
          {activeTab === 'ingredients' && (
            <motion.div key="ingredients" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
               <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-6 rounded-3xl shadow-soft border border-border-main">
                  <div className="relative w-full sm:w-96">
                     <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" size={20} />
                     <input 
                       type="text" 
                       placeholder="ابحث عن مكون..."
                       value={searchQuery}
                       onChange={(e) => setSearchQuery(e.target.value)}
                       className="w-full bg-brand-gray pl-4 pr-12 py-3 rounded-xl font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange transition-all"
                     />
                  </div>
                  <button onClick={() => {
                     setEditingIngredientId(null);
                     setNewIngredient({ name: '', category: '', sku: '', currentQuantity: 0, minQuantityAlert: 0, purchasePrice: 0, unitId: '' });
                     setShowAddIngredientModal(true);
                  }} className="w-full sm:w-auto bg-brand-orange text-white px-8 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md hover:bg-orange-600 transition-all">
                     <Plus size={20} /> إضافة مكون
                  </button>
               </div>

               <div className="bg-white rounded-3xl shadow-soft border border-border-main overflow-hidden">
                  <div className="overflow-x-auto custom-scrollbar">
                     <table className="w-full text-right whitespace-nowrap">
                        <thead className="bg-brand-gray/50 border-b border-border-main text-sm font-bold text-text-muted">
                           <tr>
                              <th className="p-5">رمز SKU</th>
                              <th className="p-5">اسم المكون</th>
                              <th className="p-5">التصنيف</th>
                              <th className="p-5">الكمية الحالية</th>
                              <th className="p-5">تنبيه النقص</th>
                              <th className="p-5">السعر</th>
                              <th className="p-5 text-center">إجراءات</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-border-main">
                           {ingredients.filter(i => i.name.includes(searchQuery) || i.sku.includes(searchQuery)).map(ing => (
                             <tr key={ing.id} className="hover:bg-brand-gray/20 transition-all group">
                                <td className="p-5 font-mono text-xs">{ing.sku}</td>
                                <td className="p-5 font-bold text-text-main">{ing.name}</td>
                                <td className="p-5">
                                   <span className="bg-brand-gray px-3 py-1 rounded-full text-xs font-bold text-text-muted">{ing.category}</span>
                                </td>
                                <td className="p-5 font-bold">
                                   <span className={ing.currentQuantity <= ing.minQuantityAlert ? 'text-red-500' : 'text-text-main'}>
                                      {formatQuantity(ing.currentQuantity, ing.unitId)}
                                   </span>
                                </td>
                                <td className="p-5 font-bold text-text-muted text-sm">{formatQuantity(ing.minQuantityAlert, ing.unitId)}</td>
                                <td className="p-5 font-bold text-brand-orange">{ing.purchasePrice} ج / {(units.find(u => u.id === ing.unitId)?.baseUnitId ? units.find(u => u.id === units.find(u2 => u2.id === ing.unitId)?.baseUnitId)?.abbreviation : units.find(u => u.id === ing.unitId)?.abbreviation) || ing.unitId}</td>
                                <td className="p-5">
                                   <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                      <button onClick={() => handleEditIngredient(ing)} className="p-2 bg-brand-gray rounded-lg hover:text-brand-orange transition-colors"><Edit size={16} /></button>
                                      <button onClick={() => handleDeleteIngredient(ing.id)} className="p-2 bg-brand-gray rounded-lg hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                                   </div>
                                </td>
                             </tr>
                           ))}
                           {ingredients.length === 0 && (
                             <tr>
                               <td colSpan={7} className="p-10 text-center text-text-muted font-bold">لا توجد مكونات بعد</td>
                             </tr>
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>
            </motion.div>
          )}

          {/* TAB: RECIPES */}
          {activeTab === 'recipes' && (
            <motion.div key="recipes" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
               <div className="bg-blue-50 border border-blue-100 p-6 rounded-3xl shadow-soft mb-8 flex flex-col md:flex-row gap-6 items-center">
                  <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-blue-500 shadow-sm shrink-0">
                     <FileText size={32} />
                  </div>
                  <div className="flex-1 text-center md:text-right">
                     <h3 className="text-xl font-black text-blue-800 mb-2">كيف تعمل الوصفات؟</h3>
                     <p className="text-blue-600 font-medium">الوصفة تربط بين منتج يظهر للزبون، والمكونات الأساسية المستخدمة فيه. عند إتمام طلب بيع من الشاشة الرئيسية للصندوق (POS)، سيقوم النظام بخصم المكونات تلقائياً من المخزون بناءً على الوصفات المسجلة هنا.</p>
                  </div>
               </div>

               <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-6 rounded-3xl shadow-soft border border-border-main">
                  <h2 className="text-xl font-black text-text-main flex items-center gap-2">
                     <Package size={24} className="text-brand-orange" />
                     رسبي المنتجات
                  </h2>
                  <button onClick={() => setShowAddRecipeModal(true)} className="w-full sm:w-auto bg-brand-orange text-white px-8 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md hover:bg-orange-600 transition-all">
                     <Plus size={20} /> إضافة وصفة جديدة
                  </button>
               </div>
               
               {recipes.length === 0 ? (
                  <div className="bg-white p-16 rounded-3xl shadow-soft border border-dashed border-border-main text-center flex flex-col items-center justify-center">
                     <FileText size={64} className="text-text-muted/20 mb-6" />
                     <h3 className="text-2xl font-black text-text-muted mb-2">لا توجد وصفات مسجلة</h3>
                     <p className="text-text-muted max-w-sm mb-6">قم بإضافة وصفات للمنتجات لكي يقوم النظام بخصم المخزون تلقائياً عند بيع المتنجات</p>
                     <button onClick={() => setShowAddRecipeModal(true)} className="bg-brand-gray text-text-main px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-brand-orange hover:text-white transition-all shadow-sm">
                        <Plus size={20} /> إضافة الوصفة الأولى
                     </button>
                  </div>
               ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                     {recipes.map(recipe => (
                        <div key={recipe.id} className="bg-white p-6 rounded-3xl shadow-soft border border-border-main relative group">
                           <div className="absolute top-4 left-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                              <button onClick={() => {
                                 setCurrentRecipe(recipe);
                                 setShowAddRecipeModal(true);
                              }} className="p-2 bg-brand-gray rounded-lg hover:text-brand-orange transition-colors"><Edit size={16} /></button>
                              <button onClick={() => {
                                 if (window.confirm('هل أنت متأكد من حذف هذه الوصفة؟')) {
                                    setRecipes(recipes.filter(r => r.id !== recipe.id));
                                 }
                              }} className="p-2 bg-brand-gray rounded-lg hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                           </div>
                           <h3 className="text-xl font-black text-text-main mb-4">{products.find(p => p.id === recipe.productId)?.name || 'منتج غير معروف'}</h3>
                           <div className="space-y-3">
                              {recipe.items.map((item, idx) => {
                                 const ing = ingredients.find(i => i.id === item.ingredientId);
                                 return (
                                    <div key={idx} className="flex justify-between items-center bg-brand-gray/50 px-4 py-2 rounded-xl">
                                       <span className="font-bold text-text-main text-sm">{ing?.name}</span>
                                       <span className="font-bold text-text-muted text-sm">{item.quantityUsed} {ing?.unitId}</span>
                                    </div>
                                 )
                              })}
                           </div>
                        </div>
                     ))}
                  </div>
               )}
            </motion.div>
          )}

          {/* TAB: PURCHASES */}
          {activeTab === 'purchases' && (
            <motion.div key="purchases" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
               <div className="bg-white p-6 rounded-3xl shadow-soft border border-border-main">
                  <h2 className="text-xl font-black text-text-main mb-6 flex items-center gap-2">
                     <ShoppingCart size={24} className="text-brand-orange" />
                     إدخال مشتريات (زيادة المخزون)
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                     <div className="md:col-span-2 space-y-6">
                        <div className="bg-brand-gray/30 p-6 rounded-2xl border border-border-main space-y-6">
                           <h3 className="font-bold text-text-main">أصناف الفاتورة</h3>
                           <div className="grid grid-cols-12 gap-4 items-end">
                              <div className="col-span-12 md:col-span-4 space-y-2 text-right">
                                 <label className="text-xs font-bold text-text-muted">المكون</label>
                                 <input 
                                    list="purchase-ingredients-list"
                                    value={currentPurchaseItem.ingredientId} 
                                    onChange={e => setCurrentPurchaseItem({...currentPurchaseItem, ingredientId: e.target.value})} 
                                    placeholder="اكتب اسم المكون..."
                                    className="w-full bg-white border border-border-main px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" 
                                 />
                                 <datalist id="purchase-ingredients-list">
                                    {ingredients.map(i => <option key={i.id} value={i.name} />)}
                                 </datalist>
                              </div>
                              <div className="col-span-6 md:col-span-3 space-y-2 text-right">
                                 <label className="text-xs font-bold text-text-muted">الكمية</label>
                                 <input value={currentPurchaseItem.quantity} onChange={e => setCurrentPurchaseItem({...currentPurchaseItem, quantity: e.target.value})} type="number" className="w-full bg-white border border-border-main px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" />
                              </div>
                              <div className="col-span-6 md:col-span-3 space-y-2 text-right">
                                 <label className="text-xs font-bold text-text-muted">الوحدة</label>
                                 <input value={currentPurchaseItem.unitText} onChange={e => setCurrentPurchaseItem({...currentPurchaseItem, unitText: e.target.value})} type="text" placeholder="مثال: كيلو، كرتونة..." className="w-full bg-white border border-border-main px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" />
                              </div>
                              <div className="col-span-12 md:col-span-2">
                                 <button type="button" onClick={handleAddPurchaseItem} className="w-full bg-brand-gray text-brand-orange hover:bg-brand-orange hover:text-white px-4 py-3 rounded-xl font-bold flex items-center justify-center transition-all h-[46px]">
                                    إضافة
                                 </button>
                              </div>
                           </div>
                        </div>
                     </div>
                     
                     <div className="md:col-span-1 bg-brand-gray p-6 rounded-2xl flex flex-col justify-between">
                         <div>
                            <h3 className="text-lg font-black text-text-main mb-6 border-b border-border-main pb-4">ملخص الفاتورة المضافة</h3>
                            {purchaseItems.length === 0 ? (
                               <p className="text-text-muted font-bold text-center py-10 opacity-50">لا يوجد أصناف في هذه الفاتورة</p>
                            ) : (
                               <div className="space-y-4 mb-6 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                                  {purchaseItems.map((item, idx) => {
                                     const ing = ingredients.find(i => i.id === item.ingredientId);
                                     return (
                                        <div key={idx} className="bg-white p-3 rounded-xl shadow-sm text-right relative group">
                                           <button onClick={() => setPurchaseItems(purchaseItems.filter((_, i) => i !== idx))} className="absolute top-2 left-2 p-1 text-red-500 opacity-0 group-hover:opacity-100 transition-all bg-red-50 rounded-lg"><Trash2 size={14} /></button>
                                           <p className="font-bold text-sm text-text-main pr-2 border-r-2 border-brand-orange">{ing?.name}</p>
                                           <div className="flex justify-between items-center mt-2 px-2">
                                              <p className="text-xs font-bold text-text-muted">الكمية: {item.quantity}</p>
                                              <p className="text-xs font-bold text-text-main text-left">الوحدة: {item.unitText}</p>
                                           </div>
                                        </div>
                                     );
                                  })}
                               </div>
                            )}
                         </div>
                         <button onClick={handleSavePurchase} disabled={purchaseItems.length === 0} className="w-full bg-brand-orange text-white py-4 rounded-xl font-black text-lg shadow-md hover:bg-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                            اعتماد الفاتورة (حفظ)
                         </button>
                     </div>
                  </div>
               </div>
            </motion.div>
          )}

          {/* TAB: TRANSACTIONS */}
          {activeTab === 'transactions' && (
            <motion.div key="transactions" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
               <div className="bg-white rounded-3xl shadow-soft border border-border-main overflow-hidden">
                  <div className="p-6 border-b border-border-main flex justify-between items-center bg-brand-gray/30">
                     <h2 className="text-xl font-black text-text-main flex items-center gap-2">
                        <ArrowRightLeft size={24} className="text-brand-orange" />
                        حركة المخزون الشاملة
                     </h2>
                  </div>
                  {transactions.length === 0 ? (
                     <div className="p-20 text-center flex flex-col items-center">
                        <RefreshCw size={48} className="text-text-muted/20 mb-4" />
                        <h3 className="text-xl font-bold text-text-muted">لا يوجد أي حركات للمخزون مسجلة بعد</h3>
                     </div>
                  ) : (
                     <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-right whitespace-nowrap">
                           <thead>
                              <tr className="bg-brand-gray/50 text-text-muted text-sm border-b border-border-main">
                                 <th className="p-4 font-bold">التاريخ</th>
                                 <th className="p-4 font-bold">المكون</th>
                                 <th className="p-4 font-bold">نوع الحركة</th>
                                 <th className="p-4 font-bold">التغير في الكمية</th>
                                 <th className="p-4 font-bold">الكمية بعد الحركة</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-border-main">
                              {transactions.map(t => {
                                const ingredient = ingredients.find(i => i.id === t.ingredientId);
                                return (
                                 <tr key={t.id} className="hover:bg-brand-gray/30 transition-colors">
                                    <td className="p-4 font-bold text-sm text-text-muted">{new Date(t.date).toLocaleString('ar-EG')}</td>
                                    <td className="p-4 font-black text-text-main">{ingredient?.name || 'مكون محذوف'}</td>
                                    <td className="p-4">
                                       <span className={`px-2 py-1 rounded-lg text-xs font-bold ${
                                         t.type === 'purchase' ? 'bg-emerald-50 text-emerald-600' :
                                         t.type === 'sale' ? 'bg-red-50 text-red-600' :
                                         'bg-blue-50 text-blue-600'
                                       }`}>
                                          {t.type === 'purchase' ? 'مشتريات (+)' : t.type === 'sale' ? 'مبيعات/استهلاك (-)' : 'تعديل يدوي'}
                                       </span>
                                    </td>
                                    <td className="p-4 font-bold max-w-xs" dir="ltr">
                                       {t.quantity > 0 ? `+${t.quantity}` : t.quantity}
                                    </td>
                                    <td className="p-4 font-black text-brand-orange">{t.afterQuantity} <span className="text-xs text-text-muted font-normal">{ingredient?.unitId}</span></td>
                                 </tr>
                                );
                              })}
                           </tbody>
                        </table>
                     </div>
                  )}
               </div>
            </motion.div>
          )}

          {/* TAB: REPORTS */}
          {activeTab === 'reports' && (
            <motion.div key="reports" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-7xl mx-auto">
               <div className="bg-white rounded-3xl shadow-soft border border-border-main overflow-hidden p-6 mb-6">
                  <div className="flex flex-col md:flex-row gap-4 items-end mb-8 border-b border-border-main pb-8">
                     <div className="flex-1 space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">من تاريخ</label>
                        <input 
                           type="date" 
                           value={reportStartDate} 
                           onChange={(e) => setReportStartDate(e.target.value)}
                           className="w-full bg-brand-gray border-none px-4 py-3 rounded-2xl font-bold text-text-main focus:outline-none focus:ring-2 focus:ring-brand-orange" 
                        />
                     </div>
                     <div className="flex-1 space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">إلى تاريخ</label>
                        <input 
                           type="date" 
                           value={reportEndDate} 
                           onChange={(e) => setReportEndDate(e.target.value)}
                           className="w-full bg-brand-gray border-none px-4 py-3 rounded-2xl font-bold text-text-main focus:outline-none focus:ring-2 focus:ring-brand-orange" 
                        />
                     </div>
                  </div>

                  {(() => {
                    const filteredTxs = transactions.filter(t => {
                      const tDate = new Date(t.date).toISOString().split('T')[0];
                      return tDate >= reportStartDate && tDate <= reportEndDate;
                    });
                    
                    if (filteredTxs.length === 0) {
                      return (
                         <div className="p-20 text-center flex flex-col items-center">
                            <Calendar size={48} className="text-text-muted/20 mb-4" />
                            <h3 className="text-xl font-bold text-text-muted">لا يوجد أي بيانات في هذه الفترة المحددة</h3>
                         </div>
                      );
                    }

                    const totalsByIngredient = new Map<string, { purchased: number, consumed: number }>();
                    filteredTxs.forEach(t => {
                      if (!totalsByIngredient.has(t.ingredientId)) {
                        totalsByIngredient.set(t.ingredientId, { purchased: 0, consumed: 0 });
                      }
                      const stats = totalsByIngredient.get(t.ingredientId)!;
                      if (t.type === 'purchase') stats.purchased += t.quantity;
                      if (t.type === 'sale') stats.consumed += Math.abs(t.quantity);
                    });

                    return (
                      <div className="space-y-8">
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100 flex items-center justify-between">
                               <div className="space-y-1">
                                  <p className="text-emerald-800 text-sm font-bold">إجمالي المشتريات للفترة</p>
                                  <h3 className="text-2xl font-black text-emerald-600">
                                     {filteredTxs.filter(t => t.type === 'purchase').length} حركة
                                  </h3>
                               </div>
                               <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-emerald-500 shadow-sm">
                                  <TrendingDown size={24} />
                               </div>
                            </div>
                            <div className="bg-red-50 rounded-2xl p-6 border border-red-100 flex items-center justify-between">
                               <div className="space-y-1">
                                  <p className="text-red-800 text-sm font-bold">إجمالي المبيعات/الاستهلاك للفترة</p>
                                  <h3 className="text-2xl font-black text-red-600">
                                     {filteredTxs.filter(t => t.type === 'sale').length} حركة
                                  </h3>
                               </div>
                               <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-red-500 shadow-sm">
                                  <FileText size={24} />
                               </div>
                            </div>
                         </div>

                         <div>
                            <h3 className="text-lg font-black text-text-main mb-4 flex items-center gap-2">
                               <Package size={20} className="text-brand-orange" />
                               ملخص حركة المكونات
                            </h3>
                            <div className="overflow-x-auto custom-scrollbar border-x border-t border-border-main rounded-2xl">
                               <table className="w-full text-right whitespace-nowrap">
                                  <thead>
                                     <tr className="bg-brand-gray/50 text-text-muted text-sm border-b border-border-main">
                                        <th className="p-4 font-bold">المكون</th>
                                        <th className="p-4 font-bold text-emerald-600">إجمالي المشتريات (+)</th>
                                        <th className="p-4 font-bold text-red-600">إجمالي الاستهلاك (-)</th>
                                        <th className="p-4 font-bold">المخزون الحالي</th>
                                     </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border-main">
                                     {Array.from(totalsByIngredient.entries()).map(([ingId, stats]) => {
                                       const ingredient = ingredients.find(i => i.id === ingId);
                                       if (!ingredient) return null;
                                       return (
                                          <tr key={ingId} className="hover:bg-brand-gray/30 transition-colors">
                                             <td className="p-4 font-black text-text-main">{ingredient.name}</td>
                                             <td className="p-4 font-bold text-emerald-600">
                                                {stats.purchased > 0 ? '+' : ''}{stats.purchased} <span className="text-xs text-text-muted font-normal">{ingredient.unitId}</span>
                                             </td>
                                             <td className="p-4 font-bold text-red-600">
                                                {stats.consumed > 0 ? '-' : ''}{stats.consumed} <span className="text-xs text-text-muted font-normal">{ingredient.unitId}</span>
                                             </td>
                                             <td className="p-4 font-black text-brand-orange">
                                                {ingredient.currentQuantity} <span className="text-xs text-text-muted font-normal">{ingredient.unitId}</span>
                                             </td>
                                          </tr>
                                       );
                                     })}
                                  </tbody>
                               </table>
                            </div>
                         </div>
                      </div>
                    );
                  })()}

               </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* Add Ingredient Modal */}
      <AnimatePresence>
        {showAddIngredientModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="absolute inset-0 bg-text-main/60 backdrop-blur-sm"
               onClick={() => setShowAddIngredientModal(false)}
            />
            <motion.div
               initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
               className="bg-white w-full max-w-xl rounded-3xl shadow-2xl relative z-10 overflow-hidden"
               dir="rtl"
            >
               <div className="p-6 border-b border-border-main flex justify-between items-center bg-brand-gray/30">
                  <h3 className="text-xl font-black text-text-main">{editingIngredientId ? 'تعديل المكون' : 'إضافة مكون جديد'}</h3>
                  <button onClick={() => setShowAddIngredientModal(false)} className="p-2 bg-white rounded-lg hover:text-red-500 hover:bg-red-50 transition-all">✖</button>
               </div>
               
               <form onSubmit={handleSaveIngredient} className="p-6 space-y-6">
                  <div className="space-y-2 text-right">
                     <label className="text-sm font-bold text-text-muted">اسم المكون <span className="text-red-500">*</span></label>
                     <input required value={newIngredient.name} onChange={e => setNewIngredient({...newIngredient, name: e.target.value})} type="text" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">التصنيف</label>
                        <input value={newIngredient.category} onChange={e => setNewIngredient({...newIngredient, category: e.target.value})} type="text" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" />
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">وحدة القياس</label>
                        <input value={newIngredient.unitId} onChange={e => setNewIngredient({...newIngredient, unitId: e.target.value})} type="text" placeholder="مثال: كجم، لتر، قطعة" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" />
                     </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">الكمية الافتتاحية</label>
                        <input value={newIngredient.currentQuantity} onChange={e => setNewIngredient({...newIngredient, currentQuantity: Number(e.target.value)})} type="number" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" />
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">تنبيه النقص</label>
                        <input value={newIngredient.minQuantityAlert} onChange={e => setNewIngredient({...newIngredient, minQuantityAlert: Number(e.target.value)})} type="number" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" />
                     </div>
                     <div className="space-y-2 text-right">
                        <label className="text-sm font-bold text-text-muted">التكلفة</label>
                        <input value={newIngredient.purchasePrice} onChange={e => setNewIngredient({...newIngredient, purchasePrice: Number(e.target.value)})} type="number" className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" />
                     </div>
                  </div>

                  <div className="flex gap-4 pt-4 border-t border-border-main">
                     <button type="button" onClick={() => setShowAddIngredientModal(false)} className="flex-1 bg-brand-gray text-text-main py-4 rounded-xl font-bold hover:bg-gray-200 transition-all">إلغاء</button>
                     <button type="submit" className="flex-[2] bg-brand-orange text-white py-4 rounded-xl font-bold shadow-md hover:bg-orange-600 transition-all">حفظ المكون</button>
                  </div>
               </form>
            </motion.div>
          </div>
         )}
      </AnimatePresence>

      {/* Add Recipe Modal */}
      <AnimatePresence>
        {showAddRecipeModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="absolute inset-0 bg-text-main/60 backdrop-blur-sm"
               onClick={() => setShowAddRecipeModal(false)}
            />
            <motion.div
               initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
               className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl relative z-10 overflow-hidden"
               dir="rtl"
            >
               <div className="p-6 border-b border-border-main flex justify-between items-center bg-brand-gray/30">
                  <h3 className="text-xl font-black text-text-main">إضافة وصفة منتج</h3>
                  <button onClick={() => setShowAddRecipeModal(false)} className="p-2 bg-white rounded-lg hover:text-red-500 hover:bg-red-50 transition-all">✖</button>
               </div>
               
               <form onSubmit={handleSaveRecipe} className="p-6 space-y-6">
                  <div className="space-y-2 text-right">
                     <label className="text-sm font-bold text-text-muted">المنتج المرتبط <span className="text-red-500">*</span></label>
                     <select required value={currentRecipe.productId} onChange={e => setCurrentRecipe({...currentRecipe, productId: e.target.value})} className="w-full bg-brand-gray px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange">
                        <option value="">اختر منتجاً...</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                     </select>
                  </div>

                  <div className="bg-brand-gray p-4 rounded-xl space-y-4">
                    <h4 className="font-bold text-text-main text-right">مكونات الوصفة</h4>
                    <div className="flex gap-4 items-end">
                       <div className="flex-[2] space-y-2 text-right">
                          <label className="text-xs font-bold text-text-muted">المكون</label>
                          <input 
                             list="recipe-ingredients-list"
                             value={currentRecipeItem.ingredientId} 
                             onChange={e => setCurrentRecipeItem({...currentRecipeItem, ingredientId: e.target.value})} 
                             placeholder="اكتب اسم المكون..."
                             className="w-full bg-white border border-border-main px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" 
                          />
                          <datalist id="recipe-ingredients-list">
                             {ingredients.map(i => <option key={i.id} value={i.name} />)}
                          </datalist>
                       </div>
                       <div className="flex-1 space-y-2 text-right">
                          <label className="text-xs font-bold text-text-muted">الكمية</label>
                          <input value={currentRecipeItem.quantityUsed} onChange={e => setCurrentRecipeItem({...currentRecipeItem, quantityUsed: e.target.value})} type="number" step="any" min="0" className="w-full bg-white border border-border-main px-4 py-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-orange" />
                       </div>
                       <button type="button" onClick={handleAddRecipeItem} className="bg-brand-orange text-white px-4 py-3 rounded-xl font-bold hover:bg-orange-600 transition-all mb-[2px]">
                          إضافة
                       </button>
                    </div>

                    {currentRecipe.items && currentRecipe.items.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-border-main space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
                        {currentRecipe.items.map((item, idx) => {
                          const ing = ingredients.find(i => i.id === item.ingredientId);
                          return (
                            <div key={idx} className="bg-white p-3 rounded-lg shadow-sm flex items-center justify-between">
                              <button type="button" onClick={() => setCurrentRecipe({...currentRecipe, items: currentRecipe.items?.filter((_, i) => i !== idx)})} className="p-1 text-red-500 hover:bg-red-50 rounded bg-red-50/50"><Trash2 size={14} /></button>
                              <div className="flex items-center gap-4 text-sm font-bold">
                                <span>{item.quantityUsed} {ing?.unitId}</span>
                                <span>{ing?.name}</span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-4 pt-4 border-t border-border-main">
                     <button type="button" onClick={() => setShowAddRecipeModal(false)} className="flex-1 bg-brand-gray text-text-main py-4 rounded-xl font-bold hover:bg-gray-200 transition-all">إلغاء</button>
                     <button type="submit" disabled={!currentRecipe.productId || !currentRecipe.items || currentRecipe.items.length === 0} className="flex-[2] bg-brand-orange text-white py-4 rounded-xl font-bold shadow-md hover:bg-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed">حفظ الوصفة</button>
                  </div>
               </form>
            </motion.div>
          </div>
         )}
      </AnimatePresence>
    </div>
  );
}
