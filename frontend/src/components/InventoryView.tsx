import React, { useState } from 'react';
import {
  Package, Search, Plus, AlertCircle, ArrowUpRight, ArrowDownLeft,
  Filter, CheckCircle2, ShoppingCart, RefreshCw, Mic, Sparkles
} from 'lucide-react';
import { Product } from '../types';

interface InventoryViewProps {
  products: Product[];
  onRefresh: () => void;
  onOpenVoice: () => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  onRefresh,
  onOpenVoice
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const categories = ['all', 'Vegetables', 'Groceries', 'Staples', 'Snacks', 'Oils', 'Dairy', 'Pulses', 'Grains'];

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.hindi_name && p.hindi_name.includes(searchTerm));
    const matchesCat = categoryFilter === 'all' || p.category.toLowerCase() === categoryFilter.toLowerCase();
    return matchesSearch && matchesCat;
  });

  const lowStockCount = products.filter((p) => p.stock_quantity <= p.min_stock_threshold).length;

  return (
    <div className="space-y-5">
      {/* Quick Voice Bar for Inventory */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-4 sm:p-5 rounded-2xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-blue-200" />
            Voice Stock Intake & Sales
          </span>
          <h3 className="font-extrabold text-lg">
            "Aaj 20 kilo aloo aaya" ya "5 packet Maggi bik gaya"
          </h3>
          <p className="text-xs text-blue-100">
            Units like kg, litres, packets, pieces, and boxes automatically parsed without typing.
          </p>
        </div>

        <button
          onClick={onOpenVoice}
          className="flex items-center justify-center gap-2 bg-white text-blue-900 font-bold px-4 py-2.5 rounded-xl shadow-sm hover:bg-blue-50 transition-all active:scale-95 text-xs sm:text-sm shrink-0"
        >
          <Mic className="w-4 h-4 text-blue-600" />
          <span>Voice Stock Entry • बोलें</span>
        </button>
      </div>

      {/* Low Stock Warning Banner if applicable */}
      {lowStockCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900">
                {lowStockCount} Products are Below Minimum Safety Threshold
              </h4>
              <p className="text-xs text-amber-700">
                Stock is running critically low for Chini (Sugar), Maggi and Amul Milk. Restock order suggested.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Search and Category Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search items (e.g. Aloo, Chini, Maggi, Atta)..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
          />
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap capitalize ${
                categoryFilter === c
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Products Catalogue Table / Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredProducts.map((prod) => {
          const isLow = prod.stock_quantity <= prod.min_stock_threshold;
          const isOut = prod.stock_quantity <= 0;

          return (
            <div
              key={prod.id}
              className={`p-4 rounded-2xl border bg-white shadow-sm transition-all hover:shadow-md ${
                isOut
                  ? 'border-red-300 ring-1 ring-red-100'
                  : isLow
                  ? 'border-amber-300 ring-1 ring-amber-100'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-900 text-sm">
                      {prod.name}
                    </h4>
                    {prod.hindi_name && (
                      <span className="text-xs text-slate-400 font-medium">
                        ({prod.hindi_name})
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md inline-block mt-1">
                    {prod.category}
                  </span>
                </div>

                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                    isOut
                      ? 'bg-red-100 text-red-800'
                      : isLow
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                </span>
              </div>

              {/* Quantity indicator */}
              <div className="mt-4 p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                <span className="text-xs text-slate-500 font-semibold">
                  Available Quantity:
                </span>
                <span
                  className={`text-base font-black ${
                    isOut ? 'text-red-600' : isLow ? 'text-amber-600' : 'text-slate-900'
                  }`}
                >
                  {prod.stock_quantity} {prod.unit}
                </span>
              </div>

              {/* Price & Safety limit */}
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Threshold: {prod.min_stock_threshold} {prod.unit}</span>
                <span className="font-bold text-slate-900">Sell: ₹{prod.selling_price}/{prod.unit}</span>
              </div>

              {/* Suggested Reorder prompt if low */}
              {isLow && (
                <div className="mt-3 pt-2.5 border-t border-amber-100 flex items-center justify-between text-xs">
                  <span className="text-amber-800 font-semibold text-[11px]">
                    Reorder Suggestion: +{Math.max(15, prod.min_stock_threshold * 2)} {prod.unit}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
