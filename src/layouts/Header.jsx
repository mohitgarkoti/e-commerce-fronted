import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Search, Heart, ShoppingBag, User as UserIcon, LogOut, ChevronDown, Menu, X, PhoneCall, Mail } from 'lucide-react';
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

  // Handle outside clicks to close search/profile dropdowns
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

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-cream-dark shadow-sm glassmorphism">
      {/* Top Banner Contact Details */}
      <div className="hidden bg-[#0B1528] px-8 py-2 text-xs text-white md:flex md:justify-between md:items-center border-b border-white/10">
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
          <Link to="/about" className="hover:text-accent transition-colors">About Us</Link>
          <Link to="/contact" className="hover:text-accent transition-colors">Contact Us</Link>
          <Link to="/faqs" className="hover:text-accent transition-colors">FAQs</Link>
        </div>
      </div>

      {/* Main Header Container */}
      <div className="flex items-center justify-between px-4 py-4 md:px-8 bg-white">
        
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

      {/* DYNAMIC MEGA MENU FOR DESKTOP */}
      <nav className="hidden border-t border-cream-dark bg-white md:block">
        <div className="mx-auto max-w-7xl px-8 py-3 flex items-center justify-between">
          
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
          <ul className="flex items-center gap-6">
            <li>
              <Link to="/" className="text-xs font-bold text-charcoal hover:text-accent transition-colors uppercase border-b-2 border-accent pb-1">
                Home
              </Link>
            </li>
            {categories.slice(0, 6).map((cat) => {
              const catSubs = subCategories.filter((sub) => sub.category?._id === cat._id);

              return (
                <li
                  key={cat._id}
                  onMouseEnter={() => setActiveCategoryDropdown(cat._id)}
                  onMouseLeave={() => setActiveCategoryDropdown(null)}
                  className="relative"
                >
                  <Link
                    to={`/shop?category=${cat.slug}`}
                    className="flex items-center gap-0.5 text-xs font-bold text-charcoal hover:text-accent transition-colors uppercase"
                  >
                    <span>{cat.name}</span>
                    {catSubs.length > 0 && <ChevronDown size={12} />}
                  </Link>

                  {/* Dropdown list for subcategories */}
                  {activeCategoryDropdown === cat._id && catSubs.length > 0 && (
                    <div className="absolute left-0 mt-2 w-52 rounded-md border border-cream-dark bg-white py-2 shadow-lg z-50">
                      {catSubs.map((sub) => (
                        <Link
                          key={sub._id}
                          to={`/shop?subcategory=${sub.slug}`}
                          className="block px-4 py-2 text-xs text-charcoal hover:bg-[#F8FAFC] transition-colors"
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
