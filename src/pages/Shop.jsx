import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, ArrowDownAZ, HelpCircle, Check, X } from 'lucide-react';
import { useGlobal } from '../context/GlobalContext';
import ProductCard from '../components/ProductCard';
import api from '../services/api';

export default function Shop() {
  const { categories, subCategories } = useGlobal();
  const [searchParams, setSearchParams] = useSearchParams();

  // Read URL parameters
  const categoryParam = searchParams.get('category') || '';
  const subcategoryParam = searchParams.get('subcategory') || '';
  const searchParam = searchParams.get('search') || '';
  const sortParam = searchParams.get('sort') || 'newest';
  const minPriceParam = searchParams.get('minPrice') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '';
  const brandParam = searchParams.get('brand') || '';
  const materialParam = searchParams.get('material') || '';
  const colorParam = searchParams.get('color') || '';
  const ratingParam = searchParams.get('rating') || '';
  const stockParam = searchParams.get('stockStatus') || '';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalProducts, setTotalProducts] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filter lists fetched dynamically from backend
  const [brands, setBrands] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [colors, setColors] = useState([]);

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const query = new URLSearchParams();
        if (categoryParam) query.set('category', categoryParam);
        if (subcategoryParam) query.set('subcategory', subcategoryParam);
        if (searchParam) query.set('search', searchParam);
        if (minPriceParam) query.set('minPrice', minPriceParam);
        if (maxPriceParam) query.set('maxPrice', maxPriceParam);
        if (ratingParam) query.set('rating', ratingParam);
        if (stockParam) query.set('stockStatus', stockParam);

        const res = await api.get(`/products/filters?${query.toString()}`);
        setBrands(res.data.data.brands || []);
        setMaterials(res.data.data.materials || []);
        setColors(res.data.data.colors || []);
      } catch (err) {
        console.error('Failed to load filter options:', err);
      }
    };
    fetchFilters();
  }, [categoryParam, subcategoryParam, searchParam, minPriceParam, maxPriceParam, ratingParam, stockParam]);

  // Local state for sidebar toggles (for responsive mobile drawers)
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams(searchParams);
      query.set('page', String(currentPage));
      query.set('limit', '12');

      const res = await api.get(`/products?${query.toString()}`);
      setProducts(res.data.data.products);
      setTotalProducts(res.data.data.total);
      setTotalPages(res.data.data.pages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1); // Reset page on filter changes
  }, [categoryParam, subcategoryParam, searchParam, sortParam, brandParam, materialParam, colorParam, ratingParam, stockParam]);

  useEffect(() => {
    fetchProducts();
  }, [currentPage, searchParams]);

  const updateParam = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  };

  const handleCheckboxFilter = (key, value, isChecked) => {
    const newParams = new URLSearchParams(searchParams);
    const existingValues = newParams.get(key) ? newParams.get(key).split(',') : [];

    if (isChecked) {
      if (!existingValues.includes(value)) existingValues.push(value);
    } else {
      const idx = existingValues.indexOf(value);
      if (idx > -1) existingValues.splice(idx, 1);
    }

    if (existingValues.length > 0) {
      newParams.set(key, existingValues.join(','));
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="flex flex-col gap-6">
      
      {/* Search query header banner if searching */}
      {searchParam && (
        <div className="rounded-lg bg-cream-dark/40 p-4 border border-cream-dark">
          <p className="text-xs font-semibold text-charcoal">
            Search results for: <span className="text-primary italic">"{searchParam}"</span> ({totalProducts} items found)
          </p>
        </div>
      )}

      {/* Main Grid: Sidebar filter + Product list */}
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* SIDEBAR FILTERS (DESKTOP) */}
        <aside className="hidden md:flex md:w-64 md:flex-col gap-6 shrink-0 border-r border-cream-dark pr-6">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-sm font-bold text-primary flex items-center gap-1">
              <SlidersHorizontal size={14} />
              <span>Filters</span>
            </h3>
            <button
              onClick={clearFilters}
              className="text-[10px] underline text-charcoal-light hover:text-primary transition-colors"
            >
              Clear All
            </button>
          </div>

          {/* 1. Category Filter */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-extrabold text-charcoal tracking-wide uppercase">Category</h4>
            <div className="flex flex-col gap-1.5 mt-1">
              {categories.map((cat) => (
                <label key={cat._id} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                  <input
                    type="checkbox"
                    checked={categoryParam === cat.slug}
                    onChange={(e) => updateParam('category', e.target.checked ? cat.slug : '')}
                    className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                  />
                  <span className="capitalize">{cat.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 2. Subcategory Filter (filtered dynamically matching parent category) */}
          {categoryParam && (
            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-extrabold text-charcoal tracking-wide uppercase">Sub Category</h4>
              <div className="flex flex-col gap-1.5 mt-1">
                {subCategories
                  .filter((sub) => sub.category?.slug === categoryParam)
                  .map((sub) => (
                    <label key={sub._id} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                      <input
                        type="checkbox"
                        checked={subcategoryParam === sub.slug}
                        onChange={(e) => updateParam('subcategory', e.target.checked ? sub.slug : '')}
                        className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                      />
                      <span>{sub.name}</span>
                    </label>
                  ))}
              </div>
            </div>
          )}

          {/* 3. Price Filter */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-extrabold text-charcoal tracking-wide uppercase">Price Range</h4>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                placeholder="Min"
                value={minPriceParam}
                onChange={(e) => updateParam('minPrice', e.target.value)}
                className="w-full rounded border border-cream-dark bg-cream-light py-1 px-2 text-xs focus:outline-none"
              />
              <span className="text-xs text-charcoal-light">-</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPriceParam}
                onChange={(e) => updateParam('maxPrice', e.target.value)}
                className="w-full rounded border border-cream-dark bg-cream-light py-1 px-2 text-xs focus:outline-none"
              />
            </div>
          </div>

          {/* 4. Brand Filter */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-extrabold text-charcoal tracking-wide uppercase">Brand</h4>
            <div className="flex flex-col gap-1.5 mt-1">
              {brands.map((b) => (
                <label key={b} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                  <input
                    type="checkbox"
                    checked={brandParam.split(',').includes(b)}
                    onChange={(e) => handleCheckboxFilter('brand', b, e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                  />
                  <span>{b}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 5. Material Filter */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-extrabold text-charcoal tracking-wide uppercase">Material</h4>
            <div className="flex flex-col gap-1.5 mt-1">
              {materials.map((m) => (
                <label key={m} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                  <input
                    type="checkbox"
                    checked={materialParam.split(',').includes(m)}
                    onChange={(e) => handleCheckboxFilter('material', m, e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                  />
                  <span>{m}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 6. Color Filter */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-extrabold text-charcoal tracking-wide uppercase">Color</h4>
            <div className="flex flex-col gap-1.5 mt-1">
              {colors.map((c) => (
                <label key={c} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                  <input
                    type="checkbox"
                    checked={colorParam.split(',').includes(c)}
                    onChange={(e) => handleCheckboxFilter('color', c, e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                  />
                  <span>{c}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 7. Rating Filter */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-extrabold text-charcoal tracking-wide uppercase">Min Rating</h4>
            <div className="flex flex-col gap-1.5 mt-1">
              {[4, 3, 2].map((num) => (
                <label key={num} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                  <input
                    type="radio"
                    name="rating"
                    checked={ratingParam === String(num)}
                    onChange={() => updateParam('rating', String(num))}
                    className="h-3.5 w-3.5 border-cream-dark text-primary focus:ring-accent"
                  />
                  <span>{num}+ Stars</span>
                </label>
              ))}
            </div>
          </div>

          {/* 8. Availability */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-extrabold text-charcoal tracking-wide uppercase">Availability</h4>
            <label className="flex items-center gap-2 text-xs text-charcoal mt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={stockParam === 'in_stock'}
                onChange={(e) => updateParam('stockStatus', e.target.checked ? 'in_stock' : '')}
                className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
              />
              <span>In Stock Only</span>
            </label>
          </div>
        </aside>

        {/* PRODUCT SECTION */}
        <div className="flex-1 flex flex-col gap-6">
          
          {/* Top Sort / Mobile filters trigger row */}
          <div className="flex items-center justify-between border-b border-cream-dark pb-3">
            <p className="text-xs text-charcoal-light">Showing {products.length} of {totalProducts} items</p>
            
            <div className="flex items-center gap-4">
              {/* Mobile filter button */}
              <button
                onClick={() => setShowMobileFilters(true)}
                className="md:hidden flex items-center gap-1.5 rounded border border-cream-dark px-3 py-1.5 text-xs text-charcoal font-medium hover:bg-cream-dark transition-colors"
              >
                <SlidersHorizontal size={13} />
                <span>Filters</span>
              </button>

              {/* Sort Selection */}
              <div className="flex items-center gap-1 text-xs">
                <span className="text-charcoal-light hidden sm:inline">Sort By:</span>
                <select
                  value={sortParam}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  className="rounded border border-cream-dark bg-cream-light py-1 px-2 text-xs focus:outline-none"
                >
                  <option value="newest">Newest First</option>
                  <option value="best_selling">Best Selling</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Catalog grid */}
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : products.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center gap-3">
              <HelpCircle size={40} className="text-charcoal-light" />
              <h4 className="font-serif text-base font-bold text-charcoal">No Products Found</h4>
              <p className="text-xs text-charcoal-light max-w-xs">Adjust your parameters or clear current search criteria.</p>
              <button
                onClick={clearFilters}
                className="mt-2 rounded bg-primary text-cream-light px-4 py-2 text-xs font-bold transition-all"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
              {products.map((prod) => (
                <ProductCard key={prod._id} product={prod} />
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-8 flex justify-center items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
                className={`rounded border px-3 py-1 text-xs font-bold transition-colors ${
                  currentPage === 1
                    ? 'border-cream-dark text-charcoal-light cursor-not-allowed'
                    : 'border-primary text-primary hover:bg-primary hover:text-cream-light'
                }`}
              >
                Prev
              </button>
              
              {[...Array(totalPages)].map((_, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    onClick={() => setCurrentPage(p)}
                    className={`rounded h-7 w-7 text-xs font-bold transition-all ${
                      currentPage === p
                        ? 'bg-primary text-cream-light'
                        : 'border border-cream-dark text-charcoal hover:bg-cream-dark'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => prev + 1)}
                className={`rounded border px-3 py-1 text-xs font-bold transition-colors ${
                  currentPage === totalPages
                    ? 'border-cream-dark text-charcoal-light cursor-not-allowed'
                    : 'border-primary text-primary hover:bg-primary hover:text-cream-light'
                }`}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MOBILE FILTERS SIDE DRAWER */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 flex justify-end md:hidden">
          {/* Backdrop */}
          <div
            onClick={() => setShowMobileFilters(false)}
            className="absolute inset-0 bg-charcoal/40 backdrop-blur-sm"
          />
          {/* Drawer Content */}
          <div className="relative w-80 bg-white p-6 shadow-xl flex flex-col h-full overflow-y-auto z-10">
            <div className="flex items-center justify-between border-b border-cream-dark pb-4">
              <h3 className="font-serif text-sm font-bold text-primary flex items-center gap-1">
                <SlidersHorizontal size={14} />
                <span>Filters</span>
              </h3>
              <button onClick={() => setShowMobileFilters(false)} className="text-charcoal">
                <X size={20} />
              </button>
            </div>

            {/* Mobile filters fields list */}
            <div className="flex flex-col gap-6 mt-6 pb-24">
              {/* 1. Category Filter */}
              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-bold text-charcoal uppercase tracking-wide">Category</h4>
                <div className="flex flex-col gap-1.5 mt-1">
                  {categories.map((cat) => (
                    <label key={cat._id} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                      <input
                        type="checkbox"
                        checked={categoryParam === cat.slug}
                        onChange={(e) => updateParam('category', e.target.checked ? cat.slug : '')}
                        className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                      />
                      <span className="capitalize">{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 2. Subcategory Filter */}
              {categoryParam && (
                <div className="flex flex-col gap-2">
                  <h4 className="text-xs font-bold text-charcoal uppercase tracking-wide">Sub Category</h4>
                  <div className="flex flex-col gap-1.5 mt-1">
                    {subCategories
                      .filter((sub) => sub.category?.slug === categoryParam)
                      .map((sub) => (
                        <label key={sub._id} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                          <input
                            type="checkbox"
                            checked={subcategoryParam === sub.slug}
                            onChange={(e) => updateParam('subcategory', e.target.checked ? sub.slug : '')}
                            className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                          />
                          <span>{sub.name}</span>
                        </label>
                      ))}
                  </div>
                </div>
              )}

              {/* 3. Price Filter */}
              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-bold text-charcoal uppercase tracking-wide">Price Range</h4>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPriceParam}
                    onChange={(e) => updateParam('minPrice', e.target.value)}
                    className="w-full rounded border border-cream-dark bg-cream-light py-1 px-2 text-xs focus:outline-none"
                  />
                  <span className="text-xs text-charcoal-light">-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPriceParam}
                    onChange={(e) => updateParam('maxPrice', e.target.value)}
                    className="w-full rounded border border-cream-dark bg-cream-light py-1 px-2 text-xs focus:outline-none"
                  />
                </div>
              </div>

              {/* 4. Brand Filter */}
              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-bold text-charcoal uppercase tracking-wide">Brand</h4>
                <div className="flex flex-col gap-1.5 mt-1">
                  {brands.map((b) => (
                    <label key={b} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                      <input
                        type="checkbox"
                        checked={brandParam.split(',').includes(b)}
                        onChange={(e) => handleCheckboxFilter('brand', b, e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                      />
                      <span>{b}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 5. Material Filter */}
              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-bold text-charcoal uppercase tracking-wide">Material</h4>
                <div className="flex flex-col gap-1.5 mt-1">
                  {materials.map((m) => (
                    <label key={m} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                      <input
                        type="checkbox"
                        checked={materialParam.split(',').includes(m)}
                        onChange={(e) => handleCheckboxFilter('material', m, e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                      />
                      <span>{m}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 6. Color Filter */}
              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-bold text-charcoal uppercase tracking-wide">Color</h4>
                <div className="flex flex-col gap-1.5 mt-1">
                  {colors.map((c) => (
                    <label key={c} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                      <input
                        type="checkbox"
                        checked={colorParam.split(',').includes(c)}
                        onChange={(e) => handleCheckboxFilter('color', c, e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                      />
                      <span>{c}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 7. Rating Filter */}
              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-bold text-charcoal uppercase tracking-wide">Min Rating</h4>
                <div className="flex flex-col gap-1.5 mt-1">
                  {[4, 3, 2].map((num) => (
                    <label key={num} className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
                      <input
                        type="radio"
                        name="rating-mobile"
                        checked={ratingParam === String(num)}
                        onChange={() => updateParam('rating', String(num))}
                        className="h-3.5 w-3.5 border-cream-dark text-primary focus:ring-accent"
                      />
                      <span>{num}+ Stars</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 8. Availability */}
              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-bold text-charcoal uppercase tracking-wide">Availability</h4>
                <label className="flex items-center gap-2 text-xs text-charcoal mt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stockParam === 'in_stock'}
                    onChange={(e) => updateParam('stockStatus', e.target.checked ? 'in_stock' : '')}
                    className="h-3.5 w-3.5 rounded border-cream-dark text-primary focus:ring-accent"
                  />
                  <span>In Stock Only</span>
                </label>
              </div>
            </div>

            {/* Sticky mobile action footer */}
            <div className="fixed bottom-0 left-0 right-0 p-4 border-t bg-white flex gap-4 z-50">
              <button
                onClick={() => {
                  clearFilters();
                  setShowMobileFilters(false);
                }}
                className="flex-1 border py-2 text-xs font-bold text-charcoal rounded hover:bg-cream-dark transition-all"
              >
                Clear
              </button>
              <button
                onClick={() => setShowMobileFilters(false)}
                className="flex-1 bg-primary py-2 text-xs font-bold text-cream-light rounded hover:bg-primary-dark transition-all"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
