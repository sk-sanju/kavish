'use client';

import React, { useState, useMemo } from 'react';
import { Search, Plus, Pencil, Trash2, Check, X, AlertCircle, Download } from 'lucide-react';
import { useProducts } from '../../context/ProductContext';
import { useAdmin } from '../../context/AdminContext';
import { useAuth } from '../../context/AuthContext';
import { ProductFormPage } from './ProductFormPage';
import { formatRupees } from '../../utils/adminFormat';
import { toTitleCase, getCanonicalCategoryName } from '../../utils/format';
import type { Product } from '../../types';

interface ProductManagementProps {
  isOwnerRole?: boolean;
}

export const ProductManagement: React.FC<ProductManagementProps> = ({ isOwnerRole = true }) => {
  const { products, addProduct, updateProduct, deleteProduct } = useProducts();
  const { addAuditLog } = useAdmin();
  const { adminProfile } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Quick inline edit state for price & stock
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [quickPrice, setQuickPrice] = useState('');
  const [quickStock, setQuickStock] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      const qty = p.stockCount ?? (p.inStock ? 10 : 0);
      const lowLimit = p.lowStockThreshold ?? 5;
      if (stockFilter === 'instock' && qty <= 0) return false;
      if (stockFilter === 'low' && (qty <= 0 || qty > lowLimit)) return false;
      if (stockFilter === 'out' && qty > 0) return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.fabric || '').toLowerCase().includes(q)
      );
    });
  }, [products, searchTerm, categoryFilter, stockFilter]);

  const syncProductToServer = async (product: Product) => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || 'Server rejected this product update.');
    }
  };

  const handleSaveForm = async (product: Product, isNew: boolean) => {
    await syncProductToServer(product);
    if (isNew) {
      addProduct(product);
    } else {
      updateProduct(product);
    }

    addAuditLog({
      adminName: adminProfile?.name || 'Admin',
      adminRole: isOwnerRole ? 'Owner' : 'Staff',
      action: isNew ? `Added product: ${product.name}` : `Updated product: ${product.name}`,
      entity: 'Product',
      entityId: product.id,
      newValue: `${formatRupees(product.price)} / stock ${product.stockCount ?? 0}`,
    });

    setShowForm(false);
    setEditingProduct(null);
    setFeedback({ type: 'ok', text: isNew ? `Added "${product.name}".` : `Saved "${product.name}".` });
  };

  const startQuickEdit = (p: Product) => {
    setQuickEditId(p.id);
    setQuickPrice(String(p.price));
    setQuickStock(String(p.stockCount ?? (p.inStock ? 10 : 0)));
    setFeedback(null);
  };

  const saveQuickEdit = async (p: Product) => {
    const nextPrice = Math.max(1, Math.round(Number(quickPrice) || p.price));
    const nextStock = Math.max(0, Math.floor(Number(quickStock) || 0));
    const updated: Product = {
      ...p,
      price: nextPrice,
      stockCount: nextStock,
      inStock: nextStock > 0,
      discountPercentage:
        p.originalPrice && p.originalPrice > nextPrice
          ? Math.round(((p.originalPrice - nextPrice) / p.originalPrice) * 100)
          : undefined,
      updatedAt: new Date().toISOString(),
    };

    try {
      await syncProductToServer(updated);
      updateProduct(updated);
      addAuditLog({
        adminName: adminProfile?.name || 'Admin',
        adminRole: isOwnerRole ? 'Owner' : 'Staff',
        action: `Quick edit: ${p.name}`,
        entity: 'Product',
        entityId: p.id,
        previousValue: `${formatRupees(p.price)} / stock ${p.stockCount ?? 0}`,
        newValue: `${formatRupees(nextPrice)} / stock ${nextStock}`,
      });
      setQuickEditId(null);
      setFeedback({ type: 'ok', text: `Updated price and stock for "${toTitleCase(p.name)}".` });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Could not save quick edit.' });
    }
  };

  const handleDelete = async (p: Product) => {
    if (!isOwnerRole) {
      setFeedback({ type: 'err', text: 'Only the owner can delete products.' });
      return;
    }
    if (!window.confirm(`Delete "${toTitleCase(p.name)}"? This cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Could not delete product.');
      }
      deleteProduct(p.id);
      addAuditLog({
        adminName: adminProfile?.name || 'Admin',
        adminRole: 'Owner',
        action: `Deleted product: ${p.name}`,
        entity: 'Product',
        entityId: p.id,
      });
      setFeedback({ type: 'ok', text: `Deleted "${toTitleCase(p.name)}".` });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Could not delete product.' });
    }
  };

  // Single-page Add / Edit form
  if (showForm) {
    return (
      <ProductFormPage
        initialProduct={editingProduct}
        onSave={handleSaveForm}
        onCancel={() => {
          setShowForm(false);
          setEditingProduct(null);
        }}
      />
    );
  }

  const lowStockCount = products.filter((p) => {
    const qty = p.stockCount ?? (p.inStock ? 10 : 0);
    return qty > 0 && qty <= (p.lowStockThreshold ?? 5);
  }).length;

  const handleDownloadCsv = () => {
    const sourceList = filteredProducts.length > 0 ? filteredProducts : products;
    const headers = [
      'ID',
      'SKU',
      'Name',
      'Subtitle',
      'Category',
      'Type',
      'Collection',
      'Price (INR)',
      'MRP (INR)',
      'Discount %',
      'Stock',
      'In Stock',
      'Low Stock Alert',
      'Fabric',
      'Zari Type',
      'Sizes',
      'Colours',
      'Length / Fit',
      'New Arrival',
      'Best Seller',
      'Images',
    ];

    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = sourceList.map((p) => {
      const zariLine = (p.details || []).find((d) => /^zari:/i.test(d.trim()));
      const zari = zariLine ? zariLine.replace(/^zari:\s*/i, '').trim() : '';
      const qty = p.stockCount ?? (p.inStock ? 10 : 0);
      return [
        p.id,
        p.sku || '',
        toTitleCase(p.name),
        p.subtitle || '',
        getCanonicalCategoryName(p.category),
        p.subcategory || '',
        p.collection || '',
        p.price,
        p.originalPrice ?? '',
        p.discountPercentage ?? '',
        qty,
        qty > 0 ? 'Yes' : 'No',
        p.lowStockThreshold ?? 5,
        p.fabric || '',
        zari,
        (p.sizes || []).join('; '),
        (p.colors || []).map((c) => c.name).join('; '),
        p.fitInformation || '',
        p.isNew ? 'Yes' : 'No',
        p.isBestSeller ? 'Yes' : 'No',
        (p.images || []).join(' | '),
      ]
        .map(escapeCsv)
        .join(',');
    });

    const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n');
    // UTF-8 BOM so Excel displays ₹ and Unicode text cleanly
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kavish-products-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#292522]">Products</h1>
          <p className="text-sm text-[#5C554E] tabular-nums">
            {products.length} products
            {lowStockCount > 0 ? ` • ${lowStockCount} low on stock` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={products.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#FFFFFF] hover:bg-[#F8F5EF] border border-[#E6DFD3] text-[#292522] text-sm font-medium rounded-md cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setShowForm(true);
              setFeedback(null);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] text-sm font-semibold rounded-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add product</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-3.5 py-2.5 rounded-md border text-sm flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[#ECF4EF] border-[#23533A]/25 text-[#23533A]'
              : 'bg-[#F9EDED] border-[#7F1D1D]/25 text-[#7F1D1D]'
          }`}
        >
          {feedback.type === 'ok' ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="w-4 h-4 text-[#5C554E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, SKU or fabric"
            aria-label="Search products"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B]"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E6DFD3] rounded-md text-[#292522]"
        >
          <option value="all">All categories</option>
          <option value="women">Sarees</option>
          <option value="men">Men</option>
          <option value="kids">Kids</option>
        </select>

        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          aria-label="Filter by stock"
          className="px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E6DFD3] rounded-md text-[#292522]"
        >
          <option value="all">All stock</option>
          <option value="instock">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>

      {/* Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-10 text-center">
          <p className="text-sm font-medium text-[#292522]">
            {searchTerm.trim() ? 'No products match your search.' : 'No products found.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table with Quick Inline Edit */}
          <div className="hidden md:block bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E6DFD3] bg-[#FCFBF8] text-left text-xs font-semibold text-[#5C554E]">
                  <th className="py-2.5 px-3">Product</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-right">Price</th>
                  <th className="py-2.5 px-3 text-right">Stock</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {filteredProducts.map((p) => {
                  const isQuickEditing = quickEditId === p.id;
                  const qty = p.stockCount ?? (p.inStock ? 10 : 0);
                  const isLow = qty > 0 && qty <= (p.lowStockThreshold ?? 5);

                  return (
                    <tr key={p.id} className="hover:bg-[#FCFBF8]">
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={p.images?.[0] || '/assets/categories/women_kasavu.jpg'}
                            alt={p.name}
                            className="w-9 h-12 object-cover rounded-sm border border-[#E6DFD3] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-[#292522] truncate max-w-[300px]">
                              {toTitleCase(p.name)}
                            </div>
                            <div className="text-xs text-[#5C554E] truncate max-w-[300px]">
                              {p.sku || '—'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-2 px-3 text-[#5C554E] whitespace-nowrap">
                        {getCanonicalCategoryName(p.category)}
                      </td>

                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        {isQuickEditing ? (
                          <input
                            type="number"
                            min={1}
                            value={quickPrice}
                            onChange={(e) => setQuickPrice(e.target.value)}
                            className="w-24 px-2 py-1 text-right text-sm border border-[#641E2B] rounded-sm tabular-nums"
                            aria-label="Quick edit price"
                          />
                        ) : (
                          <div>
                            <span className="font-semibold text-[#292522]">{formatRupees(p.price)}</span>
                            {p.originalPrice && p.originalPrice > p.price && (
                              <div className="text-[11px] text-[#5C554E] line-through">
                                {formatRupees(p.originalPrice)}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        {isQuickEditing ? (
                          <input
                            type="number"
                            min={0}
                            value={quickStock}
                            onChange={(e) => setQuickStock(e.target.value)}
                            className="w-20 px-2 py-1 text-right text-sm border border-[#641E2B] rounded-sm tabular-nums"
                            aria-label="Quick edit stock"
                          />
                        ) : (
                          <span
                            className={`inline-block text-xs font-medium px-2 py-0.5 rounded-sm border ${
                              qty === 0
                                ? 'bg-[#F9EDED] text-[#7F1D1D] border-[#7F1D1D]/25'
                                : isLow
                                ? 'bg-[#FDF4E3] text-[#7A5618] border-[#B99A61]/50'
                                : 'bg-[#ECF4EF] text-[#23533A] border-[#23533A]/25'
                            }`}
                          >
                            {qty === 0 ? 'Out of stock' : `${qty} left`}
                          </span>
                        )}
                      </td>

                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        {isQuickEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => saveQuickEdit(p)}
                              className="px-2.5 py-1 text-xs font-medium bg-[#641E2B] text-[#FFFFFF] rounded-md cursor-pointer inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setQuickEditId(null)}
                              className="p-1 text-[#5C554E] hover:text-[#292522] cursor-pointer"
                              aria-label="Cancel quick edit"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startQuickEdit(p)}
                              className="px-2 py-1 text-xs text-[#292522] hover:bg-[#F8F5EF] border border-[#E6DFD3] rounded-md cursor-pointer"
                            >
                              Quick edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p);
                                setShowForm(true);
                                setFeedback(null);
                              }}
                              className="p-1.5 text-[#5C554E] hover:text-[#641E2B] hover:bg-[#F8F5EF] rounded-md cursor-pointer"
                              title="Edit full product"
                              aria-label={`Edit ${p.name}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            {isOwnerRole && (
                              <button
                                type="button"
                                onClick={() => handleDelete(p)}
                                className="p-1.5 text-[#5C554E] hover:text-[#7F1D1D] hover:bg-[#F9EDED] rounded-md cursor-pointer"
                                title="Delete product"
                                aria-label={`Delete ${p.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-2.5">
            {filteredProducts.map((p) => {
              const qty = p.stockCount ?? (p.inStock ? 10 : 0);
              return (
                <div key={p.id} className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-3 flex gap-3">
                  <img
                    src={p.images?.[0] || '/assets/categories/women_kasavu.jpg'}
                    alt={p.name}
                    className="w-14 h-[74px] object-cover rounded-sm border border-[#E6DFD3] shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="font-medium text-sm text-[#292522] truncate">
                        {toTitleCase(p.name)}
                      </div>
                      <div className="flex items-center gap-2 text-xs mt-0.5 tabular-nums">
                        <span className="font-semibold text-[#292522]">{formatRupees(p.price)}</span>
                        <span className="text-[#5C554E]">• {qty === 0 ? 'Out of stock' : `${qty} left`}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(p);
                          setShowForm(true);
                        }}
                        className="px-2.5 py-1 text-xs font-medium text-[#641E2B] border border-[#E6DFD3] rounded-md cursor-pointer"
                      >
                        Edit
                      </button>
                      {isOwnerRole && (
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="px-2.5 py-1 text-xs text-[#7F1D1D] border border-[#E6DFD3] rounded-md cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
