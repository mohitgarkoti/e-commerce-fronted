import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Search, Heart, ShoppingBag, User as UserIcon, LogOut, ChevronDown, Menu, X, PhoneCall, Mail, Sparkles } from 'lucide-react';
import { useGlobal } from '../context/GlobalContext';
import { logoutUser } from '../redux/authSlice';
import useDebounce from '../hooks/useDebounce';
import api from '../services/api';

export default function Header() {
  const { categories, subCategories, settings, refreshCart } = useGlobal();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const { items } = useSelector((state) => state.cart);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategoryDropdown, setActiveCategoryDropdown] = useState(null);
  
  // Search Autocomplete state
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // Redesigned UI State
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef(null);
  const navDropdownRef = useRef(null);

  const debouncedSearch = useDebounce(searchQuery, 400);
  const searchRef = useRef(null);
  const profileRef = useRef(null);

  // Fetch autocomplete suggestions
  useEffect(() => {
    const getSuggestions = async () => {
      if (debouncedSearch.trim().length >= 2) {
        try {
          const res = await api.get(`/products/autocomplete?q=${debouncedSearch}`);
          setSuggestions(res.data.data);
          setSuggestionsOpen(true);
        } catch (err) {
          console.error(err);
        }
      } else {
        setSuggestions([]);
        setSuggestionsOpen(false);
      }
    };
    getSuggestions();
  }, [debouncedSearch]);

  // Handle outside clicks to close search/profile/category dropdowns
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSuggestionsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(event.target)) {
        setCategoryMenuOpen(false);
      }
      if (navDropdownRef.current && !navDropdownRef.current.contains(event.target)) {
        setActiveCategoryDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim() || selectedCategory) {
      setSuggestionsOpen(false);
      let targetUrl = '/shop?';
      const params = [];
      if (searchQuery.trim()) {
        params.push(`search=${encodeURIComponent(searchQuery.trim())}`);
      }
      if (selectedCategory) {
        params.push(`category=${selectedCategory}`);
      }
      navigate(targetUrl + params.join('&'));
    }
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    setProfileDropdownOpen(false);
    refreshCart();
    navigate('/');
  };

  // Get total item count in cart
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const festiveOffer = settings?.festiveOffer;
  const isFestiveOfferVisible = Boolean(
    festiveOffer &&
    festiveOffer.enabled !== false &&
    festiveOffer.enabled !== 'false' &&
    festiveOffer.enabled !== 0
  );

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-cream-dark shadow-sm glassmorphism">
      
      {/* DYNAMIC FESTIVE OFFER ANNOUNCEMENT BAR */}
      {isFestiveOfferVisible && (
        <div className="bg-gradient-to-r from-[#6A0DAD] via-[#D4AF37] to-[#8B0000] text-white py-1.5 px-4 text-center text-xs font-bold shadow-sm relative overflow-hidden transition-all duration-300">
          <div className="mx-auto w-full max-w-[1800px] flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[9px] sm:text-[10px] uppercase font-extrabold tracking-wider border border-white/30 backdrop-blur-md text-amber-200">
              <Sparkles size={11} className="text-amber-200 animate-spin" />
              <span>{festiveOffer?.badgeText || 'FESTIVE OFFER'}</span>
            </span>
            <span className="tracking-wide text-white drop-shadow-sm text-[11px] sm:text-xs">
              {festiveOffer?.text || '🎉 Special Festive Offer: Extra 20% OFF on all orders! Use Code: FESTIVE20'}
            </span>
            {festiveOffer?.linkUrl && (
              <Link
                to={festiveOffer.linkUrl}
                className="underline hover:text-amber-200 font-extrabold text-[11px] whitespace-nowrap transition-colors ml-1"
              >
                {festiveOffer?.linkText || 'Shop Offers →'}
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Top Banner Contact Details */}
      <div className="hidden bg-[#0B1528] py-2 text-xs text-white md:block border-b border-white/10">
        <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <PhoneCall size={13} className="text-accent-light" />
              <span>Support: {settings?.contactInfo?.phone || '+91-8888888888'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail size={13} className="text-accent-light" />
              <span>{settings?.contactInfo?.email || 'support@garkoti.com'}</span>
            </div>
          </div>
          <div className="flex items-center gap-6 text-slate-300 font-medium">
            <Link to="/contact" className="hover:text-accent transition-colors">Contact Us</Link>
            {(settings?.socialLinks?.facebook || settings?.socialLinks?.instagram || settings?.socialLinks?.twitter || settings?.socialLinks?.youtube) && (
              <div className="flex items-center gap-3 border-l border-white/20 pl-4">
                {settings?.socialLinks?.facebook && (
                  <a href={settings.socialLinks.facebook} target="_blank" rel="noreferrer" className="text-slate-300 hover:text-accent transition-colors" title="Facebook">
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/>
                    </svg>
                  </a>
                )}
                {settings?.socialLinks?.instagram && (
                  <a href={settings.socialLinks.instagram} target="_blank" rel="noreferrer" className="text-slate-300 hover:text-accent transition-colors" title="Instagram">
                    <svg className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]" viewBox="0 0 24 24">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </a>
                )}
                {settings?.socialLinks?.twitter && (
                  <a href={settings.socialLinks.twitter} target="_blank" rel="noreferrer" className="text-slate-300 hover:text-accent transition-colors" title="Twitter">
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                  </a>
                )}
                {settings?.socialLinks?.youtube && (
                  <a href={settings.socialLinks.youtube} target="_blank" rel="noreferrer" className="text-slate-300 hover:text-accent transition-colors" title="YouTube">
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.108C19.53 3.5 12 3.5 12 3.5s-7.53 0-9.388.555A3.003 3.003 0 0 0 .502 6.163C0 8.07 0 12 0 12s0 3.93.502 5.837a3.003 3.003 0 0 0 2.11 2.108C4.47 20.5 12 20.5 12 20.5s7.53 0 9.388-.555a3.003 3.003 0 0 0 2.11-2.108C24 15.93 24 12 24 12s0-3.93-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Header Container */}
      <div className="bg-white py-4">
        <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 flex items-center justify-between">
        
        {/* Mobile menu trigger */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-charcoal hover:text-primary md:hidden"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* LOGO */}
        <Link to="/" className="flex items-center gap-2">
          {settings?.websiteLogo?.secure_url ? (
            <img
              src={settings.websiteLogo.secure_url}
              alt="Garkoti Store Logo"
              className="h-10 object-contain"
            />
          ) : (
            <span className="font-serif text-2xl font-bold tracking-wider text-primary">
              GARKOTI<span className="text-accent">.</span>
            </span>
          )}
        </Link>

        {/* SEARCH BAR WITH SUGGESTIONS */}
        <div ref={searchRef} className="relative hidden w-full max-w-xl md:block">
          <form onSubmit={handleSearchSubmit} className="flex items-center rounded-full border border-cream-dark bg-[#F8FAFC] py-1 pl-4 pr-1 focus-within:ring-1 focus-within:ring-accent focus-within:border-accent">
            <input
              type="text"
              placeholder="Search electronics, groceries, fashion..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (suggestions.length > 0) setSuggestionsOpen(true);
              }}
              className="w-full bg-transparent text-xs py-1.5 focus:outline-none placeholder-gray-400 text-charcoal font-medium"
            />
            <div className="flex items-center h-full px-4 border-l border-cream-dark shrink-0">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-transparent text-xs text-charcoal font-semibold focus:outline-none cursor-pointer pr-1"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.slug}>{cat.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="rounded-full bg-accent hover:bg-accent-dark text-white p-2.5 shrink-0 transition-colors flex items-center justify-center">
              <Search size={15} />
            </button>
          </form>

          {/* Autocomplete Dropdown list */}
          {suggestionsOpen && suggestions.length > 0 && (
            <div className="absolute left-0 mt-2 w-full rounded-lg border border-cream-dark bg-white p-2 shadow-lg max-h-96 overflow-y-auto z-50">
              <p className="px-3 py-1 text-xs font-semibold text-charcoal-light">Products</p>
              {suggestions.map((p) => (
                <div
                  key={p._id}
                  onClick={() => {
                    setSuggestionsOpen(false);
                    setSearchQuery('');
                    navigate(`/product/${p.slug}`);
                  }}
                  className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-cream-dark transition-colors"
                >
                  <img
                    src={p.images[0]?.secure_url}
                    alt={p.name}
                    className="h-10 w-10 rounded object-cover"
                  />
                  <div className="flex-1 overflow-hidden">
                    <p className="truncate text-xs font-medium text-charcoal">{p.name}</p>
                    <p className="text-[10px] text-charcoal-light uppercase">{p.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-primary">
                      INR {p.salePrice || p.price}
                    </p>
                    {p.stockStatus === 'out_of_stock' && (
                      <span className="text-[8px] text-red-500 font-semibold uppercase">Out of Stock</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ICONS WRAPPER */}
        <div className="flex items-center gap-6">
          
          {/* Wishlist Link */}
          <Link
            to="/wishlist"
            className="flex items-center gap-1.5 text-charcoal hover:text-accent font-semibold text-xs transition-colors"
            title="Wishlist"
          >
            <Heart size={20} />
            <span className="hidden lg:inline">Wishlist</span>
          </Link>

          {/* Cart Link */}
          <Link
            to="/cart"
            className="flex items-center gap-1.5 text-charcoal hover:text-accent font-semibold text-xs transition-colors"
            title="Cart"
          >
            <div className="relative">
              <ShoppingBag size={20} />
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[9px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </div>
            <span className="hidden lg:inline">Cart</span>
          </Link>

          {/* Profile Dropdown */}
          <div ref={profileRef} className="relative">
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-1.5 text-charcoal hover:text-accent font-semibold text-xs transition-colors focus:outline-none"
            >
              {isAuthenticated && user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-5 w-5 rounded-full object-cover border border-cream-dark"
                />
              ) : (
                <UserIcon size={20} />
              )}
              <span>Account</span>
              <ChevronDown size={14} />
            </button>

            {/* Profile menu */}
            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2.5 w-48 rounded-md border border-cream-dark bg-white py-1 shadow-lg z-50">
                {isAuthenticated ? (
                  <>
                    <div className="px-4 py-2 border-b border-cream-dark">
                      <p className="text-xs font-bold text-charcoal truncate">{user?.name}</p>
                      <p className="text-[10px] text-charcoal-light truncate">{user?.email}</p>
                    </div>

                    <Link
                      to={user?.role === 'admin' ? '/admin' : '/dashboard'}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="block px-4 py-2 text-xs text-charcoal hover:bg-cream-dark"
                    >
                      {user?.role === 'admin' ? 'Admin Panel' : 'Customer Dashboard'}
                    </Link>

                    {!user || user.role !== 'admin' ? (
                      <>
                        <Link
                          to="/dashboard/orders"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="block px-4 py-2 text-xs text-charcoal hover:bg-cream-dark"
                        >
                          My Orders
                        </Link>
                        <Link
                          to="/dashboard/profile"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="block px-4 py-2 text-xs text-charcoal hover:bg-cream-dark"
                        >
                          Account Profile
                        </Link>
                      </>
                    ) : null}

                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs text-red-600 hover:bg-red-50"
                    >
                      <LogOut size={14} />
                      <span>Log Out</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="block px-4 py-2 text-xs text-charcoal hover:bg-[#F8FAFC] font-bold"
                    >
                      Log In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="block px-4 py-2 text-xs text-charcoal hover:bg-[#F8FAFC] font-bold"
                    >
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>

      {/* DYNAMIC MEGA MENU FOR DESKTOP */}
      <nav className="hidden border-t border-cream-dark bg-white md:block">
        <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 py-3 flex items-center justify-between">
          
          {/* Left: Shop by Category Button */}
          <div className="flex items-center gap-4">
            <div className="relative" ref={categoryMenuRef}>
              <button
                onClick={() => setCategoryMenuOpen(!categoryMenuOpen)}
                className="flex items-center gap-2 rounded bg-accent hover:bg-accent-dark text-white px-4 py-2 text-xs font-bold transition-colors"
              >
                <Menu size={16} />
                <span>Shop by Category</span>
                <ChevronDown size={14} />
              </button>
              {categoryMenuOpen && (
                <div className="absolute left-0 mt-2 w-56 rounded-md border border-cream-dark bg-white py-2 shadow-lg z-50">
                  {categories.map((cat) => (
                    <Link
                      key={cat._id}
                      to={`/shop?category=${cat.slug}`}
                      onClick={() => setCategoryMenuOpen(false)}
                      className="block px-4 py-2 text-xs text-charcoal hover:bg-[#F8FAFC] transition-colors uppercase font-bold"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <span className="text-gray-300 text-sm font-light">|</span>
          </div>

          {/* Center: Main Navigation Links */}
          <ul className="flex items-center gap-6" ref={navDropdownRef}>
            <li>
              <Link to="/" className="text-xs font-bold text-charcoal hover:text-accent transition-colors uppercase border-b-2 border-accent pb-1">
                Home
              </Link>
            </li>
            {categories.slice(0, 6).map((cat) => {
              const catSubs = subCategories.filter((sub) => sub.category?._id === cat._id);
              const isOpen = activeCategoryDropdown === cat._id;

              return (
                <li
                  key={cat._id}
                  onMouseEnter={() => setActiveCategoryDropdown(cat._id)}
                  className="relative"
                >
                  <div className="flex items-center gap-1">
                    <Link
                      to={`/shop?category=${cat.slug}`}
                      onClick={() => setActiveCategoryDropdown(null)}
                      className="text-xs font-bold text-charcoal hover:text-accent transition-colors uppercase py-1"
                    >
                      {cat.name}
                    </Link>

                    {catSubs.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setActiveCategoryDropdown(isOpen ? null : cat._id);
                        }}
                        className="p-1 text-charcoal hover:text-accent focus:outline-none cursor-pointer"
                        aria-label="Toggle Subcategories"
                      >
                        <ChevronDown
                          size={13}
                          className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-accent' : ''}`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Dropdown list for subcategories */}
                  {isOpen && catSubs.length > 0 && (
                    <div
                      className="absolute left-0 mt-1.5 w-52 rounded-md border border-cream-dark bg-white py-2 shadow-lg z-50 animate-in fade-in slide-in-from-top-1 duration-150"
                      onMouseLeave={() => setActiveCategoryDropdown(null)}
                    >
                      {catSubs.map((sub) => (
                        <Link
                          key={sub._id}
                          to={`/shop?subcategory=${sub.slug}`}
                          onClick={() => setActiveCategoryDropdown(null)}
                          className="block px-4 py-2 text-xs font-semibold text-charcoal hover:bg-[#F8FAFC] hover:text-accent transition-colors"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Right: Deals of the Day Button */}
          <Link
            to="/shop?isSale=true"
            className="flex items-center gap-1.5 rounded-full bg-orange-50 hover:bg-orange-100 text-[#FF6A39] px-4 py-1.5 text-xs font-bold transition-colors border border-orange-100"
          >
            <span className="animate-pulse">🔥</span>
            <span>Deals of the Day</span>
          </Link>
          
        </div>
      </nav>
    </header>

    {/* MOBILE NAVIGATION SIDEBAR */}
    {mobileMenuOpen && (
      <div className="fixed inset-0 z-50 md:hidden">
        {/* Backdrop overlay */}
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="absolute inset-0 bg-charcoal/40 backdrop-blur-sm"
        />
        {/* Drawer content */}
        <div className="relative w-64 bg-white p-6 shadow-xl h-full overflow-y-auto z-10">
          <div className="flex items-center justify-between border-b border-cream-dark pb-4">
            <span className="font-serif text-xl font-bold text-primary">GARKOTI MENU</span>
            <button onClick={() => setMobileMenuOpen(false)} className="text-charcoal">
              <X size={20} />
            </button>
          </div>

          <div className="mt-6 flex flex-col gap-4">
            {/* Search for mobile */}
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-full border border-cream-dark bg-cream-light py-1.5 pl-3 pr-8 text-xs focus:border-accent focus:outline-none"
              />
              <button type="submit" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-charcoal">
                <Search size={14} />
              </button>
            </form>

            <ul className="flex flex-col gap-4">
              <li>
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-bold text-charcoal hover:text-primary block"
                >
                  HOME
                </Link>
              </li>
              {categories.map((cat) => {
                const catSubs = subCategories.filter((sub) => sub.category?._id === cat._id);
                return (
                  <li key={cat._id}>
                    <Link
                      to={`/shop?category=${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-xs font-bold text-charcoal hover:text-primary block uppercase"
                    >
                      {cat.name}
                    </Link>
                    {catSubs.length > 0 && (
                      <ul className="pl-4 mt-2 flex flex-col gap-2 border-l border-cream-dark">
                        {catSubs.map((sub) => (
                          <li key={sub._id}>
                            <Link
                                to={`/shop?subcategory=${sub.slug}`}
                                onClick={() => setMobileMenuOpen(false)}
                                className="text-[11px] text-charcoal-light hover:text-primary block"
                            >
                              {sub.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
              <li>
                <Link
                  to="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-bold text-charcoal hover:text-primary block"
                >
                  ALL PRODUCTS
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    )}
  </>
);
}
