'use client';

import React, { useState } from 'react';
import { ArrowLeft, Upload, X, Star, Plus, AlertCircle } from 'lucide-react';
import { uploadImageFile } from '../../utils/fileUpload';
import type { Product, ProductCategory, ProductColor } from '../../types';

interface ProductFormPageProps {
  initialProduct?: Product | null;
  onSave: (product: Product, isNew: boolean) => Promise<void>;
  onCancel: () => void;
}

const SIZE_PRESETS = ['Free Size', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '38', '40', '42', '44'];

const ZARI_OPTIONS = [
  'Electroplated gold zari',
  'Pure gold zari',
  'Copper zari',
  'Silver zari',
  'No zari / plain border',
];

const CATEGORY_OPTIONS: Array<{ value: ProductCategory; label: string }> = [
  { value: 'women', label: 'Sarees' },
  { value: 'men', label: 'Men' },
  { value: 'kids', label: 'Kids' },
];

const SUBCATEGORY_SUGGESTIONS: Record<ProductCategory, string[]> = {
  women: ['Kasavu Sarees', 'Tissue Sarees', 'Set Mundu', 'Cotton Sarees'],
  men: ['Double Mundu', 'Kasavu Mundu', 'Linen Shirts', 'Kerala Shirts'],
  kids: ['Pattu Pavada', 'Kids Mundu Set', 'Kids Festive Wear'],
};

function extractZariFromProduct(product?: Product | null): string {
  if (!product) return 'Electroplated gold zari';
  const match = (product.details || []).find((d) => /^zari:/i.test(d.trim()));
  if (match) return match.replace(/^zari:\s*/i, '').trim();
  return 'Electroplated gold zari';
}

export const ProductFormPage: React.FC<ProductFormPageProps> = ({
  initialProduct,
  onSave,
  onCancel,
}) => {
  const isEditing = !!initialProduct;

  const [name, setName] = useState(initialProduct?.name || '');
  const [subtitle, setSubtitle] = useState(initialProduct?.subtitle || '');
  const [sku, setSku] = useState(initialProduct?.sku || '');
  const [category, setCategory] = useState<ProductCategory>(initialProduct?.category || 'women');
  const [subcategory, setSubcategory] = useState(initialProduct?.subcategory || 'Kasavu Sarees');
  const [isFestive, setIsFestive] = useState(
    (initialProduct?.collection || '').toLowerCase().includes('festive') ||
      (initialProduct?.collection || '').toLowerCase().includes('bridal')
  );

  const [price, setPrice] = useState(initialProduct?.price ? String(initialProduct.price) : '');
  const [originalPrice, setOriginalPrice] = useState(
    initialProduct?.originalPrice ? String(initialProduct.originalPrice) : ''
  );
  const [stockCount, setStockCount] = useState(
    initialProduct?.stockCount != null ? String(initialProduct.stockCount) : '10'
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    initialProduct?.lowStockThreshold != null ? String(initialProduct.lowStockThreshold) : '5'
  );

  const [images, setImages] = useState<string[]>(initialProduct?.images || []);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [sizes, setSizes] = useState<string[]>(initialProduct?.sizes?.length ? initialProduct.sizes : ['Free Size']);
  const [customSize, setCustomSize] = useState('');

  const [colors, setColors] = useState<ProductColor[]>(
    initialProduct?.colors?.length ? initialProduct.colors : [{ name: 'Kasavu Gold', hex: '#B99A61' }]
  );
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#B99A61');

  const [fabric, setFabric] = useState(initialProduct?.fabric || 'Pure Handloom Cotton');
  const [zariType, setZariType] = useState(extractZariFromProduct(initialProduct));
  const [lengthInfo, setLengthInfo] = useState(initialProduct?.fitInformation || '');
  const [description, setDescription] = useState(initialProduct?.description || '');

  const [isNewArrival, setIsNewArrival] = useState(initialProduct?.isNew ?? true);
  const [isBestSeller, setIsBestSeller] = useState(initialProduct?.isBestSeller ?? false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const priceNum = Number(price) || 0;
  const mrpNum = Number(originalPrice) || 0;
  const discountPct =
    mrpNum > priceNum && priceNum > 0 ? Math.round(((mrpNum - priceNum) / mrpNum) * 100) : 0;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImage(true);
    setErrorMsg(null);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await uploadImageFile(file);
        if (url) uploaded.push(url);
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not upload photo. Try a smaller image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    setImages((prev) => [...prev, clean]);
    setImageUrlInput('');
  };

  const makePrimaryImage = (idx: number) => {
    if (idx === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(idx, 1);
      return [picked, ...copy];
    });
  };

  const removeImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const addCustomSize = () => {
    const clean = customSize.trim();
    if (!clean) return;
    if (!sizes.includes(clean)) setSizes((prev) => [...prev, clean]);
    setCustomSize('');
  };

  const addColor = () => {
    const clean = newColorName.trim();
    if (!clean) return;
    setColors((prev) => [...prev, { name: clean, hex: newColorHex }]);
    setNewColorName('');
  };

  const removeColor = (idx: number) => {
    setColors((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('Please enter a product name.');
      return;
    }
    if (priceNum <= 0) {
      setErrorMsg('Please enter a valid selling price.');
      return;
    }
    if (images.length === 0) {
      setErrorMsg('Please add at least one product photo.');
      return;
    }

    const parsedStock = Math.max(0, Math.floor(Number(stockCount) || 0));
    const parsedThreshold = Math.max(0, Math.floor(Number(lowStockThreshold) || 5));
    const existingDetails = (initialProduct?.details || []).filter((d) => !/^zari:/i.test(d.trim()));
    const updatedDetails = zariType ? [`Zari: ${zariType}`, ...existingDetails] : existingDetails;

    const product: Product = {
      id: initialProduct?.id || `prod-${Date.now()}`,
      name: name.trim(),
      subtitle: subtitle.trim(),
      sku: sku.trim() || `KV-${Date.now().toString().slice(-6)}`,
      category,
      subcategory: subcategory.trim() || SUBCATEGORY_SUGGESTIONS[category][0],
      collection: isFestive ? 'festive-edit' : initialProduct?.collection && initialProduct.collection !== 'festive-edit' ? initialProduct.collection : 'kerala-classics',
      price: priceNum,
      originalPrice: mrpNum > priceNum ? mrpNum : undefined,
      discountPercentage: discountPct > 0 ? discountPct : undefined,
      rating: initialProduct?.rating ?? 0,
      reviewCount: initialProduct?.reviewCount ?? 0,
      inStock: parsedStock > 0,
      stockCount: parsedStock,
      lowStockThreshold: parsedThreshold,
      allowBackorders: initialProduct?.allowBackorders ?? false,
      brand: initialProduct?.brand || 'Kavish Handlooms',
      isNew: isNewArrival,
      isBestSeller,
      isFeatured: isBestSeller,
      images,
      sizes: sizes.length > 0 ? sizes : ['Free Size'],
      colors: colors.length > 0 ? colors : [{ name: 'Kasavu Gold', hex: '#B99A61' }],
      fabric: fabric.trim(),
      details: updatedDetails,
      careInstructions: initialProduct?.careInstructions || [
        'Dry clean recommended for zari and tissue weaves.',
        'For pure cotton, gently hand wash separately in cold water.',
        'Dry in shade and store folded in a soft cloth bag.',
      ],
      fitInformation: lengthInfo.trim() || undefined,
      description: description.trim() || undefined,
      tags: initialProduct?.tags || [],
      status: initialProduct?.status || 'Active',
      updatedAt: new Date().toISOString(),
      createdAt: initialProduct?.createdAt || new Date().toISOString(),
    };

    setIsSaving(true);
    try {
      await onSave(product, !isEditing);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not save product. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 border border-[#E6DFD3] bg-[#FFFFFF] hover:bg-[#F8F5EF] rounded-md text-[#292522] cursor-pointer"
            aria-label="Back to products"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-[#292522]">
              {isEditing ? 'Edit product' : 'Add product'}
            </h1>
            <p className="text-xs text-[#5C554E]">
              {isEditing ? `Editing ${initialProduct?.name}` : 'All details on one page.'}
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-[#F9EDED] border border-[#7F1D1D]/25 text-[#7F1D1D] text-sm rounded-md flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Photos */}
        <section className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#292522]">Photos</h2>
            <span className="text-xs text-[#5C554E]">First photo is shown on the shop page</span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
            {images.map((img, idx) => (
              <div
                key={`${idx}-${img.slice(0, 24)}`}
                className="relative aspect-[3/4] rounded-md overflow-hidden border border-[#E6DFD3] bg-[#EFEAE0] group"
              >
                <img src={img} alt={`Product photo ${idx + 1}`} className="w-full h-full object-cover" />
                {idx === 0 && (
                  <span className="absolute top-1 left-1 bg-[#292522]/85 text-[#FFFFFF] text-[10px] px-1.5 py-0.5 rounded-sm">
                    Main
                  </span>
                )}
                <div className="absolute top-1 right-1 flex gap-1">
                  {idx !== 0 && (
                    <button
                      type="button"
                      onClick={() => makePrimaryImage(idx)}
                      className="p-1 bg-[#FFFFFF]/90 text-[#292522] rounded-sm cursor-pointer"
                      title="Set as main photo"
                      aria-label="Set as main photo"
                    >
                      <Star className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="p-1 bg-[#FFFFFF]/90 text-[#7F1D1D] rounded-sm cursor-pointer"
                    title="Remove photo"
                    aria-label="Remove photo"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}

            <label className="aspect-[3/4] rounded-md border border-dashed border-[#B99A61] bg-[#F8F5EF] hover:bg-[#EFEAE0] flex flex-col items-center justify-center gap-1.5 text-xs text-[#5C554E] cursor-pointer text-center p-2">
              <Upload className="w-4 h-4 text-[#641E2B]" />
              <span>{uploadingImage ? 'Uploading...' : 'Upload photos'}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFileUpload}
                disabled={uploadingImage}
              />
            </label>
          </div>

          <div className="flex gap-2 pt-1">
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="Or paste an image URL"
              className="flex-1 px-3 py-1.5 text-sm border border-[#E6DFD3] rounded-md bg-[#FFFFFF] focus:outline-none focus:border-[#641E2B]"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="px-3 py-1.5 text-sm border border-[#E6DFD3] bg-[#F8F5EF] hover:bg-[#EFEAE0] rounded-md text-[#292522] cursor-pointer"
            >
              Add URL
            </button>
          </div>
        </section>

        {/* Basic details */}
        <section className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#292522]">Basic details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="pf-name" className="block text-xs font-medium text-[#5C554E] mb-1">
                Product name *
              </label>
              <input
                id="pf-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Kasavu Cotton Set Mundu"
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B]"
              />
            </div>

            <div>
              <label htmlFor="pf-subtitle" className="block text-xs font-medium text-[#5C554E] mb-1">
                Short line (optional)
              </label>
              <input
                id="pf-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. 2-inch gold border"
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B]"
              />
            </div>

            <div>
              <label htmlFor="pf-sku" className="block text-xs font-medium text-[#5C554E] mb-1">
                SKU (optional)
              </label>
              <input
                id="pf-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Auto-generated if left blank"
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="pf-category" className="block text-xs font-medium text-[#5C554E] mb-1">
                Category
              </label>
              <select
                id="pf-category"
                value={category}
                onChange={(e) => {
                  const next = e.target.value as ProductCategory;
                  setCategory(next);
                  setSubcategory(SUBCATEGORY_SUGGESTIONS[next][0]);
                }}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md bg-[#FFFFFF] focus:outline-none focus:border-[#641E2B]"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pf-subcategory" className="block text-xs font-medium text-[#5C554E] mb-1">
                Type
              </label>
              <input
                id="pf-subcategory"
                type="text"
                list="pf-subcat-list"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B]"
              />
              <datalist id="pf-subcat-list">
                {SUBCATEGORY_SUGGESTIONS[category].map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFestive}
                onChange={(e) => setIsFestive(e.target.checked)}
                className="accent-[#641E2B]"
              />
              <span>Show under Bridal &amp; Festive</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
                className="accent-[#641E2B]"
              />
              <span>New arrival</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
                className="accent-[#641E2B]"
              />
              <span>Best seller</span>
            </label>
          </div>
        </section>

        {/* Price & Stock */}
        <section className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#292522]">Price &amp; stock</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div>
              <label htmlFor="pf-price" className="block text-xs font-medium text-[#5C554E] mb-1">
                Selling price (₹) *
              </label>
              <input
                id="pf-price"
                type="number"
                min={1}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md tabular-nums focus:outline-none focus:border-[#641E2B]"
              />
            </div>

            <div>
              <label htmlFor="pf-mrp" className="block text-xs font-medium text-[#5C554E] mb-1">
                MRP / before discount (₹)
              </label>
              <input
                id="pf-mrp"
                type="number"
                min={0}
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md tabular-nums focus:outline-none focus:border-[#641E2B]"
              />
              {discountPct > 0 && (
                <p className="text-[11px] text-[#641E2B] mt-1 font-medium">{discountPct}% off</p>
              )}
            </div>

            <div>
              <label htmlFor="pf-stock" className="block text-xs font-medium text-[#5C554E] mb-1">
                Stock quantity
              </label>
              <input
                id="pf-stock"
                type="number"
                min={0}
                value={stockCount}
                onChange={(e) => setStockCount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md tabular-nums focus:outline-none focus:border-[#641E2B]"
              />
            </div>

            <div>
              <label htmlFor="pf-lowstock" className="block text-xs font-medium text-[#5C554E] mb-1">
                Low stock alert at
              </label>
              <input
                id="pf-lowstock"
                type="number"
                min={0}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md tabular-nums focus:outline-none focus:border-[#641E2B]"
              />
            </div>
          </div>
        </section>

        {/* Fabric, Zari, Sizes & Description */}
        <section className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#292522]">Fabric, zari &amp; sizes</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="pf-fabric" className="block text-xs font-medium text-[#5C554E] mb-1">
                Fabric
              </label>
              <input
                id="pf-fabric"
                type="text"
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                placeholder="e.g. Pure Handloom Cotton"
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B]"
              />
            </div>

            <div>
              <label htmlFor="pf-zari" className="block text-xs font-medium text-[#5C554E] mb-1">
                Zari type
              </label>
              <select
                id="pf-zari"
                value={zariType}
                onChange={(e) => setZariType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md bg-[#FFFFFF] focus:outline-none focus:border-[#641E2B]"
              >
                {ZARI_OPTIONS.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pf-length" className="block text-xs font-medium text-[#5C554E] mb-1">
                Length / fit
              </label>
              <input
                id="pf-length"
                type="text"
                value={lengthInfo}
                onChange={(e) => setLengthInfo(e.target.value)}
                placeholder="e.g. 5.5 m + blouse piece"
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B]"
              />
            </div>
          </div>

          {/* Sizes */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#5C554E]">Sizes</span>
            <div className="flex flex-wrap gap-1.5">
              {SIZE_PRESETS.map((sz) => {
                const selected = sizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => toggleSize(sz)}
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      selected
                        ? 'bg-[#641E2B] text-[#FFFFFF] border-[#641E2B] font-medium'
                        : 'bg-[#FFFFFF] text-[#292522] border-[#E6DFD3] hover:bg-[#F8F5EF]'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 max-w-xs">
              <input
                type="text"
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                placeholder="Add custom size"
                className="flex-1 px-2.5 py-1.5 text-xs border border-[#E6DFD3] rounded-md"
              />
              <button
                type="button"
                onClick={addCustomSize}
                className="px-2.5 py-1.5 text-xs border border-[#E6DFD3] bg-[#F8F5EF] rounded-md cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
          </div>

          {/* Colours */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#5C554E]">Colours</span>
            <div className="flex flex-wrap gap-2">
              {colors.map((c, idx) => (
                <span
                  key={`${c.name}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-[#E6DFD3] rounded-md bg-[#F8F5EF]"
                >
                  <span className="w-3 h-3 rounded-full border border-black/15" style={{ backgroundColor: c.hex }} />
                  <span>{c.name}</span>
                  <button
                    type="button"
                    onClick={() => removeColor(idx)}
                    className="text-[#5C554E] hover:text-[#7F1D1D] cursor-pointer"
                    aria-label={`Remove ${c.name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 max-w-sm">
              <input
                type="color"
                value={newColorHex}
                onChange={(e) => setNewColorHex(e.target.value)}
                className="w-9 h-8 p-0.5 border border-[#E6DFD3] rounded-md cursor-pointer"
                aria-label="Colour swatch"
              />
              <input
                type="text"
                value={newColorName}
                onChange={(e) => setNewColorName(e.target.value)}
                placeholder="e.g. Maroon Border"
                className="flex-1 px-2.5 py-1.5 text-xs border border-[#E6DFD3] rounded-md"
              />
              <button
                type="button"
                onClick={addColor}
                className="px-2.5 py-1.5 text-xs border border-[#E6DFD3] bg-[#F8F5EF] rounded-md cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="pf-desc" className="block text-xs font-medium text-[#5C554E] mb-1">
              Description (optional)
            </label>
            <textarea
              id="pf-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write a short note about the weave, border and occasion."
              className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B]"
            />
          </div>
        </section>

        {/* Save Bar */}
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#292522] border border-[#E6DFD3] bg-[#FFFFFF] hover:bg-[#F8F5EF] rounded-md cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || uploadingImage}
            className="px-5 py-2 text-sm font-semibold text-[#FFFFFF] bg-[#641E2B] hover:bg-[#4A141E] rounded-md cursor-pointer disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Save product'}
          </button>
        </div>
      </form>
    </div>
  );
};
