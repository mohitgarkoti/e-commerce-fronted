import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  TrendingUp,
  ShoppingBag,
  FolderOpen,
  Users,
  LayoutGrid,
  FileEdit,
  Tag,
  Settings as SettingsIcon,
  CirclePlus,
  Trash2,
  ListOrdered,
  Eye,
  Loader,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { useGlobal } from '../context/GlobalContext';

const productSchema = yup.object().shape({
  name: yup.string().required('Product name is required'),
  sku: yup.string().required('SKU code is required'),
  quantity: yup
    .number()
    .typeError('Quantity must be a number')
    .min(0, 'Quantity cannot be negative')
    .required('Quantity is required'),
  category: yup.string().required('Category is required'),
  subcategory: yup.string().required('Subcategory is required'),
  price: yup
    .number()
    .typeError('Price must be a number')
    .positive('Price must be positive')
    .required('Base price is required'),
  salePrice: yup
    .number()
    .transform((val, orig) => (orig === '' ? undefined : val))
    .typeError('Sale price must be a number')
    .positive('Sale price must be positive')
    .optional()
    .test('is-less-than-price', 'Sale price must be less than base price', function (value) {
      const { price } = this.parent;
      return value === undefined || value < price;
    }),
  shortDescription: yup.string().required('Short description is required'),
  fullDescription: yup.string().required('Full description is required'),
  material: yup.string().optional(),
  brand: yup.string().optional(),
  color: yup.string().optional(),
  length: yup.number().typeError('Must be a number').optional().nullable(),
  width: yup.number().typeError('Must be a number').optional().nullable(),
  height: yup.number().typeError('Must be a number').optional().nullable(),
  tags: yup.string().optional(),
  isFeatured: yup.boolean().optional(),
  isTrending: yup.boolean().optional(),
  isBestSeller: yup.boolean().optional(),
  images: yup
    .mixed()
    .required('At least one image is required')
    .test('fileRequired', 'At least one image is required', (value) => {
      return value && value.length > 0;
    }),
});

const couponSchema = yup.object().shape({
  code: yup
    .string()
    .required('Coupon code is required')
    .uppercase(),
  discountType: yup.string().oneOf(['percentage', 'flat']).required('Discount type is required'),
  discountValue: yup
    .number()
    .typeError('Discount value must be a number')
    .positive('Must be positive')
    .required('Discount value is required')
    .when('discountType', {
      is: 'percentage',
      then: () => yup.number().max(100, 'Percentage cannot exceed 100%'),
    }),
  expiryDate: yup
    .date()
    .typeError('Expiry date is required')
    .required('Expiry date is required')
    .min(new Date(new Date().setHours(0,0,0,0)), 'Expiry date must be today or in the future'),
  usageLimit: yup
    .number()
    .typeError('Usage limit must be a number')
    .positive('Must be positive')
    .required('Usage limit is required'),
});

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { refreshGlobalData, categories, subCategories } = useGlobal();
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  // Tab State: 'dashboard' | 'categories' | 'subcategories' | 'products' | 'orders' | 'coupons' | 'settings'
  const [activeTab, setActiveTab] = useState('dashboard');

  // Analytics & Orders states
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [allOrders, setAllOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Lists
  const [allProducts, setAllProducts] = useState([]);
  const [allCoupons, setAllCoupons] = useState([]);

  // Form Creation/Edits states
  const [categoryForm, setCategoryForm] = useState({ name: '', image: null, isActive: true });
  const [subForm, setSubForm] = useState({ name: '', category: '', isActive: true });
  
  const {
    register: registerProduct,
    handleSubmit: handleSubmitProduct,
    formState: { errors: errorsProduct },
    reset: resetProduct,
    watch: watchProduct,
    setValue: setValueProduct,
  } = useForm({
    resolver: yupResolver(productSchema),
    defaultValues: {
      name: '',
      sku: '',
      shortDescription: '',
      fullDescription: '',
      category: '',
      subcategory: '',
      price: '',
      salePrice: '',
      quantity: '',
      material: '',
      brand: '',
      color: '',
      length: '',
      width: '',
      height: '',
      tags: '',
      isFeatured: false,
      isTrending: false,
      isBestSeller: false,
    },
  });

  const {
    register: registerCoupon,
    handleSubmit: handleSubmitCoupon,
    formState: { errors: errorsCoupon },
    reset: resetCoupon,
  } = useForm({
    resolver: yupResolver(couponSchema),
    defaultValues: {
      code: '',
      discountType: 'percentage',
      discountValue: '',
      expiryDate: '',
      usageLimit: 100,
    },
  });

  const [settingsForm, setSettingsForm] = useState({
    email: '',
    phone: '',
    address: '',
    businessHours: '',
    facebook: '',
    instagram: '',
    twitter: '',
    youtube: '',
    metaTitle: '',
    metaDescription: '',
    aboutUs: '',
    contactUs: '',
    privacyPolicy: '',
    termsConditions: '',
    returnPolicy: '',
    razorpayKeyId: '',
    faqs: [],
    websiteLogoUrl: '',
    faviconUrl: '',
    websiteLogoFile: null,
    faviconFile: null,
  });

  const [allBanners, setAllBanners] = useState([]);
  const [bannerForm, setBannerForm] = useState({ title: '', subtitle: '', type: 'hero', link: '', image: null, active: true });

  const [trackingForm, setTrackingForm] = useState({ trackingId: '', carrier: '' });
  const [editingOrderId, setEditingOrderId] = useState('');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/login');
    } else {
      loadDashboardData();
    }
  }, [isAuthenticated, user]);

  const loadDashboardData = async () => {
    try {
      setAnalyticsLoading(true);
      const [analyticsRes, ordersRes, productsRes, couponsRes, settingsRes, bannersRes] = await Promise.all([
        api.get('/settings/dashboard'),
        api.get('/orders'),
        api.get('/products?isActive=all&limit=50'),
        api.get('/coupons'),
        api.get('/settings'),
        api.get('/banners'),
      ]);

      setAnalytics(analyticsRes.data.data);
      setAllOrders(ordersRes.data.data.orders);
      setAllProducts(productsRes.data.data.products);
      setAllCoupons(couponsRes.data.data);
      setAllBanners(bannersRes.data.data || []);

      const settingsData = settingsRes.data.data;
      setSettingsForm({
        email: settingsData.contactInfo?.email || '',
        phone: settingsData.contactInfo?.phone || '',
        address: settingsData.contactInfo?.address || '',
        businessHours: settingsData.contactInfo?.businessHours || '',
        facebook: settingsData.socialLinks?.facebook || '',
        instagram: settingsData.socialLinks?.instagram || '',
        twitter: settingsData.socialLinks?.twitter || '',
        youtube: settingsData.socialLinks?.youtube || '',
        metaTitle: settingsData.seoSettings?.metaTitle || '',
        metaDescription: settingsData.seoSettings?.metaDescription || '',
        aboutUs: settingsData.cmsPages?.aboutUs || '',
        contactUs: settingsData.cmsPages?.contactUs || '',
        privacyPolicy: settingsData.cmsPages?.privacyPolicy || '',
        termsConditions: settingsData.cmsPages?.termsConditions || '',
        returnPolicy: settingsData.cmsPages?.returnPolicy || '',
        razorpayKeyId: settingsData.paymentSettings?.razorpayKeyId || '',
        faqs: settingsData.cmsPages?.faqs || [],
        websiteLogoUrl: settingsData.websiteLogo?.secure_url || '',
        faviconUrl: settingsData.favicon?.secure_url || '',
        websiteLogoFile: null,
        faviconFile: null,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    const data = new FormData();
    data.append('name', categoryForm.name);
    data.append('image', categoryForm.image);
    data.append('isActive', String(categoryForm.isActive));

    try {
      await api.post('/categories', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCategoryForm({ name: '', image: null, isActive: true });
      await refreshGlobalData();
      alert('Category created successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create category');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (window.confirm('WARNING: Deleting this category will delete all associated subcategories and products. Proceed?')) {
      try {
        await api.delete(`/categories/${id}`);
        await refreshGlobalData();
        await loadDashboardData();
      } catch (err) {
        alert('Failed to delete category');
      }
    }
  };

  const handleCreateSubcategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/subcategories', subForm);
      setSubForm({ name: '', category: '', isActive: true });
      await refreshGlobalData();
      alert('Subcategory created successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create subcategory');
    }
  };

  const handleDeleteSub = async (id) => {
    if (window.confirm('Deleting this subcategory will cascade delete all products inside it. Proceed?')) {
      try {
        await api.delete(`/subcategories/${id}`);
        await refreshGlobalData();
        await loadDashboardData();
      } catch (err) {
        alert('Failed to delete subcategory');
      }
    }
  };

  const handleCreateProduct = async (formData) => {
    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      if (key === 'images') {
        if (formData.images && formData.images.length > 0) {
          Array.from(formData.images).forEach((img) => data.append('images', img));
        }
      } else {
        data.append(key, formData[key] === undefined || formData[key] === null ? '' : formData[key]);
      }
    });

    // Append dimensions as nested JSON string
    const dims = {
      length: Number(formData.length || 0),
      width: Number(formData.width || 0),
      height: Number(formData.height || 0),
    };
    data.append('dimensions', JSON.stringify(dims));

    try {
      await api.post('/products', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      resetProduct();
      await loadDashboardData();
      alert('Product created successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create product');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await api.delete(`/products/${id}`);
        await loadDashboardData();
      } catch (err) {
        alert('Failed to delete product');
      }
    }
  };

  const handleOrderStatusUpdate = async (id, status) => {
    try {
      await api.put(`/orders/${id}/status`, { status });
      await loadDashboardData();
      alert('Order status updated!');
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleLinkTracking = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/orders/${editingOrderId}/tracking`, trackingForm);
      setEditingOrderId('');
      setTrackingForm({ trackingId: '', carrier: '' });
      await loadDashboardData();
      alert('Tracking information linked!');
    } catch (err) {
      alert('Failed to link tracking');
    }
  };

  const handleCreateCoupon = async (formData) => {
    try {
      await api.post('/coupons', formData);
      resetCoupon();
      await loadDashboardData();
      alert('Coupon created!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create coupon');
    }
  };

  const handleDeleteCoupon = async (id) => {
    try {
      await api.delete(`/coupons/${id}`);
      await loadDashboardData();
    } catch (err) {
      alert('Failed to delete coupon');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const data = new FormData();
      
      const contactInfo = {
        email: settingsForm.email,
        phone: settingsForm.phone,
        address: settingsForm.address,
        businessHours: settingsForm.businessHours,
      };
      const socialLinks = {
        facebook: settingsForm.facebook,
        instagram: settingsForm.instagram,
        twitter: settingsForm.twitter,
        youtube: settingsForm.youtube,
      };
      const seoSettings = {
        metaTitle: settingsForm.metaTitle,
        metaDescription: settingsForm.metaDescription,
      };
      const paymentSettings = {
        razorpayKeyId: settingsForm.razorpayKeyId,
      };

      data.append('contactInfo', JSON.stringify(contactInfo));
      data.append('socialLinks', JSON.stringify(socialLinks));
      data.append('seoSettings', JSON.stringify(seoSettings));
      data.append('paymentSettings', JSON.stringify(paymentSettings));

      if (settingsForm.websiteLogoFile) {
        data.append('websiteLogo', settingsForm.websiteLogoFile);
      }
      if (settingsForm.faviconFile) {
        data.append('favicon', settingsForm.faviconFile);
      }

      await api.put('/settings', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Update CMS pages & FAQs
      await api.put('/settings/cms', {
        aboutUs: settingsForm.aboutUs,
        contactUs: settingsForm.contactUs,
        privacyPolicy: settingsForm.privacyPolicy,
        termsConditions: settingsForm.termsConditions,
        returnPolicy: settingsForm.returnPolicy,
        faqs: settingsForm.faqs,
      });

      await refreshGlobalData();
      await loadDashboardData();
      alert('Website settings updated successfully!');
    } catch (err) {
      alert('Failed to save settings: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleCreateBanner = async (e) => {
    e.preventDefault();
    if (!bannerForm.image) {
      alert('Please select a banner image');
      return;
    }
    const data = new FormData();
    data.append('title', bannerForm.title);
    data.append('subtitle', bannerForm.subtitle);
    data.append('type', bannerForm.type);
    data.append('link', bannerForm.link);
    data.append('active', String(bannerForm.active));
    data.append('image', bannerForm.image);

    try {
      await api.post('/banners', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBannerForm({ title: '', subtitle: '', type: 'hero', link: '', image: null, active: true });
      await loadDashboardData();
      alert('Banner created successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create banner');
    }
  };

  const handleDeleteBanner = async (id) => {
    if (window.confirm('Are you sure you want to delete this banner?')) {
      try {
        await api.delete(`/banners/${id}`);
        await loadDashboardData();
        alert('Banner deleted successfully!');
      } catch (err) {
        alert('Failed to delete banner');
      }
    }
  };

  if (analyticsLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-cream">
        <div className="flex flex-col items-center gap-3">
          <Loader size={32} className="animate-spin text-primary" />
          <span className="text-xs text-charcoal font-bold">Compiling Garkoti Panel...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* 1. ADMIN PANEL HEADER */}
      <div className="flex items-center justify-between border-b border-cream-dark pb-4">
        <div>
          <h1 className="font-serif text-2xl font-extrabold text-primary">Admin Control Center</h1>
          <p className="text-xs text-charcoal-light mt-0.5">Manage products, verify payments, track deliveries, configure websites</p>
        </div>
        <button
          onClick={loadDashboardData}
          className="rounded border border-cream-dark bg-cream-light p-2 hover:bg-cream-dark transition-colors"
          title="Refresh metrics"
        >
          <RefreshCw size={14} className="text-charcoal" />
        </button>
      </div>

      {/* 2. TAB TOGGLES LIST */}
      <div className="flex flex-row md:flex-wrap overflow-x-auto md:overflow-x-visible gap-2.5 border-b border-cream-dark pb-3 max-w-full scrollbar-none shrink-0">
        {[
          { id: 'dashboard', name: 'Dashboard Widget', icon: TrendingUp },
          { id: 'categories', name: 'Categories', icon: FolderOpen },
          { id: 'subcategories', name: 'Sub Categories', icon: LayoutGrid },
          { id: 'products', name: 'Products Catalog', icon: ShoppingBag },
          { id: 'orders', name: 'Order Logs', icon: ListOrdered },
          { id: 'coupons', name: 'Coupons Manager', icon: Tag },
          { id: 'banners', name: 'Banners Manager', icon: LayoutGrid },
          { id: 'settings', name: 'CMS & Settings', icon: SettingsIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setEditingOrderId('');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-primary text-cream-light'
                  : 'border border-cream-dark text-charcoal hover:bg-cream-dark'
              }`}
            >
              <Icon size={14} />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* 3. TABS VIEWS */}
      
      {/* A. DASHBOARD METRICS */}
      {activeTab === 'dashboard' && analytics && (
        <div className="flex flex-col gap-8">
          {/* Analytical Widgets Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-charcoal-light">Total Revenue</span>
              <h3 className="font-serif text-xl sm:text-2xl font-extrabold text-primary mt-1">
                INR {analytics.totalRevenue?.toFixed(2)}
              </h3>
            </div>
            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-charcoal-light">Total Orders</span>
              <h3 className="font-serif text-xl sm:text-2xl font-extrabold text-primary mt-1">
                {analytics.totalOrders}
              </h3>
            </div>
            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-charcoal-light">Active Products</span>
              <h3 className="font-serif text-xl sm:text-2xl font-extrabold text-primary mt-1">
                {analytics.totalProducts}
              </h3>
            </div>
            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-charcoal-light">Registered Customers</span>
              <h3 className="font-serif text-xl sm:text-2xl font-extrabold text-primary mt-1">
                {analytics.totalCustomers}
              </h3>
            </div>
          </div>

          {/* Daily Sales Bar Chart Simulation */}
          <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary">Daily Sales History (Last 7 Days)</h3>
            <div className="flex items-end justify-between gap-2 h-48 pt-6 border-b border-cream-dark">
              {analytics.salesAnalytics?.length === 0 ? (
                <p className="text-xs text-charcoal-light italic text-center w-full pb-10">No recent sales records compiled.</p>
              ) : (
                analytics.salesAnalytics.map((day) => {
                  const maxAmt = Math.max(...analytics.salesAnalytics.map((d) => d.sales), 100);
                  const htPercent = (day.sales / maxAmt) * 100;
                  return (
                    <div key={day._id} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[9px] font-bold text-primary">INR {day.sales}</span>
                      <div
                        className="w-full bg-primary rounded-t transition-all duration-500 hover:bg-primary-dark"
                        style={{ height: `${Math.max(10, htPercent)}%` }}
                      />
                      <span className="text-[9px] text-charcoal-light font-bold mt-1 shrink-0">{day._id}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* B. CATEGORIES CRUD */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Add Category Form */}
          <form onSubmit={handleCreateCategory} className="lg:col-span-4 rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary border-b pb-2 flex items-center gap-1.5">
              <CirclePlus size={16} />
              <span>Create Category</span>
            </h3>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Category Name</label>
              <input
                type="text"
                required
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Upload Image</label>
              <input
                type="file"
                required
                onChange={(e) => setCategoryForm({ ...categoryForm, image: e.target.files[0] })}
                className="rounded border border-cream-dark p-2 bg-cream-light"
              />
            </div>

            <button
              type="submit"
              className="mt-2 rounded bg-primary text-cream-light py-2 px-5 text-xs font-bold transition-all shadow self-start"
            >
              Add Category
            </button>
          </form>

          {/* List Categories */}
          <div className="lg:col-span-8 rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
            <h3 className="font-serif text-sm font-bold text-primary mb-4 border-b pb-2">Active Categories</h3>
            <div className="flex flex-col gap-3">
              {categories.map((cat) => (
                <div key={cat._id} className="flex items-center justify-between border-b pb-3 text-xs">
                  <div className="flex items-center gap-3">
                    <img src={cat.image?.secure_url} alt="cat" className="h-10 w-10 rounded-full object-cover" />
                    <div>
                      <span className="font-bold text-charcoal">{cat.name}</span>
                      <span className="text-[10px] text-charcoal-light block">Slug: {cat.slug}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteCategory(cat._id)}
                    className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* C. SUBCATEGORIES CRUD */}
      {activeTab === 'subcategories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Add Subcategory Form */}
          <form onSubmit={handleCreateSubcategory} className="lg:col-span-4 rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary border-b pb-2 flex items-center gap-1.5">
              <CirclePlus size={16} />
              <span>Create Subcategory</span>
            </h3>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Subcategory Name</label>
              <input
                type="text"
                required
                value={subForm.name}
                onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
                className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Parent Category</label>
              <select
                required
                value={subForm.category}
                onChange={(e) => setSubForm({ ...subForm, category: e.target.value })}
                className="rounded border border-cream-dark p-2 bg-cream-light"
              >
                <option value="">-- Choose Category --</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="mt-2 rounded bg-primary text-cream-light py-2 px-5 text-xs font-bold transition-all shadow self-start"
            >
              Add Subcategory
            </button>
          </form>

          {/* List Subcategories */}
          <div className="lg:col-span-8 rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
            <h3 className="font-serif text-sm font-bold text-primary mb-4 border-b pb-2">Active Subcategories</h3>
            <div className="flex flex-col gap-3">
              {subCategories.map((sub) => (
                <div key={sub._id} className="flex items-center justify-between border-b pb-3 text-xs">
                  <div>
                    <span className="font-bold text-charcoal">{sub.name}</span>
                    <span className="text-[10px] text-charcoal-light block">Parent Category: {sub.category?.name || 'Linked'}</span>
                  </div>
                  <button
                    onClick={() => handleDeleteSub(sub._id)}
                    className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* D. PRODUCTS CRUD CATALOG */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 gap-8">
          
          {/* Add Product Form */}
          <form onSubmit={handleSubmitProduct(handleCreateProduct)} className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary border-b pb-2 flex items-center gap-1.5">
              <CirclePlus size={16} />
              <span>Add Product Catalog Entry</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Name</label>
                <input
                  type="text"
                  {...registerProduct('name')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errorsProduct.name && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.name.message}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">SKU Code</label>
                <input
                  type="text"
                  {...registerProduct('sku')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errorsProduct.sku && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.sku.message}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Quantity</label>
                <input
                  type="number"
                  {...registerProduct('quantity')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errorsProduct.quantity && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.quantity.message}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Parent Category</label>
                <select
                  {...registerProduct('category')}
                  onChange={(e) => {
                    registerProduct('category').onChange(e);
                    setValueProduct('subcategory', '');
                  }}
                  className="rounded border border-cream-dark p-2 bg-cream-light"
                >
                  <option value="">-- Choose Category --</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errorsProduct.category && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.category.message}</span>
                )}
              </div>

              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Sub Category</label>
                <select
                  disabled={!watchProduct('category')}
                  {...registerProduct('subcategory')}
                  className="rounded border border-cream-dark p-2 bg-cream-light disabled:opacity-50"
                >
                  <option value="">-- Choose Subcategory --</option>
                  {subCategories
                    .filter((sub) => sub.category?._id === watchProduct('category'))
                    .map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.name}
                      </option>
                    ))}
                </select>
                {errorsProduct.subcategory && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.subcategory.message}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Base Price (INR)</label>
                <input
                  type="number"
                  {...registerProduct('price')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errorsProduct.price && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.price.message}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Sale Price (INR, Optional)</label>
                <input
                  type="number"
                  {...registerProduct('salePrice')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errorsProduct.salePrice && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.salePrice.message}</span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Short Description</label>
              <input
                type="text"
                {...registerProduct('shortDescription')}
                className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
              />
              {errorsProduct.shortDescription && (
                <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.shortDescription.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Full Detailed Description</label>
              <textarea
                rows={4}
                {...registerProduct('fullDescription')}
                className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
              />
              {errorsProduct.fullDescription && (
                <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.fullDescription.message}</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Material</label>
                <input
                  type="text"
                  {...registerProduct('material')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errorsProduct.material && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.material.message}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Brand</label>
                <input
                  type="text"
                  {...registerProduct('brand')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errorsProduct.brand && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.brand.message}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Color</label>
                <input
                  type="text"
                  {...registerProduct('color')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errorsProduct.color && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.color.message}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Length (cm)</label>
                <input
                  type="number"
                  {...registerProduct('length')}
                  className="rounded border border-cream-dark p-2 bg-cream-light"
                />
                {errorsProduct.length && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.length.message}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Width (cm)</label>
                <input
                  type="number"
                  {...registerProduct('width')}
                  className="rounded border border-cream-dark p-2 bg-cream-light"
                />
                {errorsProduct.width && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.width.message}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Height (cm)</label>
                <input
                  type="number"
                  {...registerProduct('height')}
                  className="rounded border border-cream-dark p-2 bg-cream-light"
                />
                {errorsProduct.height && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.height.message}</span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Upload Images (Hold Ctrl to select multiple)</label>
              <input
                type="file"
                multiple
                {...registerProduct('images')}
                className="rounded border border-cream-dark p-2 bg-cream-light"
              />
              {errorsProduct.images && (
                <span className="text-[10px] text-red-600 font-bold mt-1">{errorsProduct.images.message}</span>
              )}
            </div>

            <div className="flex gap-6 mt-2 text-xs">
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  {...registerProduct('isFeatured')}
                  className="h-4 w-4"
                />
                <span>Featured Banner</span>
              </label>
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  {...registerProduct('isTrending')}
                  className="h-4 w-4"
                />
                <span>Trending Product</span>
              </label>
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  {...registerProduct('isBestSeller')}
                  className="h-4 w-4"
                />
                <span>Best Seller Badge</span>
              </label>
            </div>

            <button
              type="submit"
              className="mt-2 rounded bg-primary text-cream-light py-2.5 px-6 text-xs font-bold transition-all shadow self-start"
            >
              Add Product Catalog
            </button>
          </form>

          {/* List Products Catalog */}
          <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
            <h3 className="font-serif text-sm font-bold text-primary mb-4 border-b pb-2">Active Catalog List</h3>
            <div className="flex flex-col gap-3">
              {allProducts.map((p) => (
                <div key={p._id} className="flex items-center justify-between border-b pb-3 text-xs gap-4">
                  <div className="flex items-center gap-3">
                    <img src={p.images[0]?.secure_url} alt="prod" className="h-10 w-10 rounded object-cover" />
                    <div>
                      <span className="font-bold text-charcoal block">{p.name}</span>
                      <span className="text-[10px] text-charcoal-light uppercase font-semibold">
                        SKU: {p.sku} | Price: INR {p.price} | Stock: {p.quantity} ({p.stockStatus})
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteProduct(p._id)}
                    className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* E. ORDER STATUS MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-6">
          <h3 className="font-serif text-sm font-bold text-primary border-b pb-2">Client Orders Tracker</h3>
          
          <div className="flex flex-col gap-4">
            {allOrders.map((ord) => (
              <div key={ord._id} className="border border-cream-dark rounded-lg p-4 flex flex-col gap-3 text-xs text-charcoal">
                <div className="flex justify-between items-start border-b pb-2">
                  <div>
                    <span className="font-bold block">Order ID: #{ord._id}</span>
                    <span className="text-[10px] text-charcoal-light mt-0.5">Placed: {new Date(ord.createdAt).toLocaleDateString()}</span>
                  </div>
                  <span className="font-bold text-primary">INR {ord.finalAmount.toFixed(2)}</span>
                </div>

                <div className="flex flex-wrap gap-4 items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-charcoal-light uppercase">Status</span>
                      <select
                        value={ord.orderStatus}
                        onChange={(e) => handleOrderStatusUpdate(ord._id, e.target.value)}
                        className="rounded border bg-cream-light py-1 px-2 text-xs focus:outline-none"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="processing">Processing</option>
                        <option value="packed">Packed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-charcoal-light uppercase">Payment</span>
                      <span className="rounded bg-cream-dark px-2 py-0.5 font-bold uppercase text-[9px]">
                        {ord.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {editingOrderId === ord._id ? (
                      <form onSubmit={handleLinkTracking} className="flex gap-2 items-center">
                        <input
                          type="text"
                          placeholder="Tracking ID"
                          required
                          value={trackingForm.trackingId}
                          onChange={(e) => setTrackingForm({ ...trackingForm, trackingId: e.target.value })}
                          className="rounded border py-1 px-2 text-xs w-28"
                        />
                        <input
                          type="text"
                          placeholder="Carrier"
                          value={trackingForm.carrier}
                          onChange={(e) => setTrackingForm({ ...trackingForm, carrier: e.target.value })}
                          className="rounded border py-1 px-2 text-xs w-24"
                        />
                        <button type="submit" className="rounded bg-primary text-cream-light px-2 py-1 text-xs font-bold">
                          Link
                        </button>
                        <button onClick={() => setEditingOrderId('')} className="text-[10px] text-red-500 font-bold underline">
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingOrderId(ord._id);
                          setTrackingForm({ trackingId: ord.trackingId || '', carrier: '' });
                        }}
                        className="rounded border px-3 py-1.5 text-[10px] font-bold hover:bg-cream-dark"
                      >
                        {ord.trackingId ? `Edit Tracking (${ord.trackingId})` : 'Link Carrier Shipment'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* F. COUPON CODES MANAGER */}
      {activeTab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Add Coupon Form */}
          <form onSubmit={handleSubmitCoupon(handleCreateCoupon)} className="lg:col-span-4 rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary border-b pb-2 flex items-center gap-1.5">
              <CirclePlus size={16} />
              <span>Create Promo Coupon</span>
            </h3>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Coupon Code</label>
              <input
                type="text"
                placeholder="E.g. SAVE20"
                {...registerCoupon('code')}
                className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
              />
              {errorsCoupon.code && (
                <span className="text-[10px] text-red-600 font-bold mt-1">{errorsCoupon.code.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Discount Type</label>
              <select
                {...registerCoupon('discountType')}
                className="rounded border border-cream-dark p-2 bg-cream-light"
              >
                <option value="percentage">Percentage Discount (%)</option>
                <option value="flat">Flat Cash Discount (INR)</option>
              </select>
              {errorsCoupon.discountType && (
                <span className="text-[10px] text-red-600 font-bold mt-1">{errorsCoupon.discountType.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Discount Value</label>
              <input
                type="number"
                {...registerCoupon('discountValue')}
                className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
              />
              {errorsCoupon.discountValue && (
                <span className="text-[10px] text-red-600 font-bold mt-1">{errorsCoupon.discountValue.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Expiry Date</label>
              <input
                type="date"
                {...registerCoupon('expiryDate')}
                className="rounded border border-cream-dark p-2 bg-cream-light"
              />
              {errorsCoupon.expiryDate && (
                <span className="text-[10px] text-red-600 font-bold mt-1">{errorsCoupon.expiryDate.message}</span>
              )}
            </div>

            <button
              type="submit"
              className="mt-2 rounded bg-primary text-cream-light py-2 px-5 text-xs font-bold transition-all shadow self-start"
            >
              Generate Coupon
            </button>
          </form>

          {/* List Coupons */}
          <div className="lg:col-span-8 rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
            <h3 className="font-serif text-sm font-bold text-primary mb-4 border-b pb-2">Active Promo Coupons</h3>
            <div className="flex flex-col gap-3">
              {allCoupons.map((coup) => (
                <div key={coup._id} className="flex items-center justify-between border-b pb-3 text-xs">
                  <div>
                    <span className="font-bold text-charcoal block uppercase">{coup.code}</span>
                    <span className="text-[10px] text-charcoal-light mt-0.5">
                      Type: {coup.discountType} | Value: {coup.discountValue} | Expiry: {new Date(coup.expiryDate).toLocaleDateString()}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDeleteCoupon(coup._id)}
                    className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* G. BANNERS CRUD MANAGER */}
      {activeTab === 'banners' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Add Banner Form */}
          <form onSubmit={handleCreateBanner} className="lg:col-span-4 rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary border-b pb-2 flex items-center gap-1.5">
              <CirclePlus size={16} />
              <span>Create Slider Banner</span>
            </h3>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Banner Title</label>
              <input
                type="text"
                required
                value={bannerForm.title}
                onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Banner Subtitle</label>
              <input
                type="text"
                value={bannerForm.subtitle}
                onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Banner Link URL</label>
              <input
                type="text"
                placeholder="e.g. /shop?category=electronics"
                value={bannerForm.link}
                onChange={(e) => setBannerForm({ ...bannerForm, link: e.target.value })}
                className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-charcoal-light uppercase">Upload Banner Image</label>
              <input
                type="file"
                required
                onChange={(e) => setBannerForm({ ...bannerForm, image: e.target.files[0] })}
                className="rounded border border-cream-dark p-2 bg-cream-light"
              />
            </div>

            <button
              type="submit"
              className="mt-2 rounded bg-primary text-cream-light py-2 px-5 text-xs font-bold transition-all shadow self-start hover:bg-primary-dark"
            >
              Add Banner
            </button>
          </form>

          {/* List Banners */}
          <div className="lg:col-span-8 rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
            <h3 className="font-serif text-sm font-bold text-primary mb-4 border-b pb-2">Active Slider Banners</h3>
            <div className="flex flex-col gap-3">
              {allBanners.length === 0 ? (
                <p className="text-xs text-charcoal-light italic">No banners active. Default fallback banner is shown on Homepage.</p>
              ) : (
                allBanners.map((banner) => (
                  <div key={banner._id} className="flex items-center justify-between border-b pb-3 text-xs gap-4">
                    <div className="flex items-center gap-3">
                      <img src={banner.image?.secure_url} alt="banner" className="h-12 w-20 rounded object-cover" />
                      <div>
                        <span className="font-bold text-charcoal">{banner.title}</span>
                        <span className="text-[10px] text-charcoal-light block">Subtitle: {banner.subtitle || 'N/A'}</span>
                        <span className="text-[10px] text-charcoal-light block">Link: {banner.link || 'N/A'}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteBanner(banner._id)}
                      className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* H. CMS PAGES & WEBSITE SETTINGS */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="rounded-lg border border-cream-dark bg-white p-6 shadow-sm flex flex-col gap-6 font-sans">
          <h3 className="font-serif text-sm font-bold text-primary border-b pb-2 flex items-center gap-1.5">
            <SettingsIcon size={16} />
            <span>Configure Website Brand Details</span>
          </h3>

          {/* 1. Logo & Favicon Upload Section */}
          <div className="border border-cream-dark p-4 rounded-lg flex flex-col gap-4">
            <h4 className="font-serif text-xs font-bold text-primary border-b pb-1.5">Logo & Favicon</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Logo */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-charcoal-light uppercase">Website Logo</label>
                {settingsForm.websiteLogoUrl && (
                  <img src={settingsForm.websiteLogoUrl} alt="Logo Preview" className="h-12 object-contain self-start border p-1 bg-cream-light rounded" />
                )}
                <input
                  type="file"
                  onChange={(e) => setSettingsForm({ ...settingsForm, websiteLogoFile: e.target.files[0] })}
                  className="rounded border border-cream-dark p-2 bg-cream-light text-xs"
                />
              </div>

              {/* Favicon */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-charcoal-light uppercase">Website Favicon</label>
                {settingsForm.faviconUrl && (
                  <img src={settingsForm.faviconUrl} alt="Favicon Preview" className="h-8 w-8 object-contain self-start border p-1 bg-cream-light rounded" />
                )}
                <input
                  type="file"
                  onChange={(e) => setSettingsForm({ ...settingsForm, faviconFile: e.target.files[0] })}
                  className="rounded border border-cream-dark p-2 bg-cream-light text-xs"
                />
              </div>
            </div>
          </div>

          {/* 2. Contact Details Section */}
          <div className="border border-cream-dark p-4 rounded-lg flex flex-col gap-4">
            <h4 className="font-serif text-xs font-bold text-primary border-b pb-1.5">Company Contact Info</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Contact Email</label>
                <input
                  type="email"
                  value={settingsForm.email}
                  onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Contact Phone</label>
                <input
                  type="text"
                  value={settingsForm.phone}
                  onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Office Address</label>
                <input
                  type="text"
                  value={settingsForm.address}
                  onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Business Hours</label>
                <input
                  type="text"
                  value={settingsForm.businessHours}
                  onChange={(e) => setSettingsForm({ ...settingsForm, businessHours: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
            </div>
          </div>

          {/* 3. Payment Gateway Config */}
          <div className="border border-cream-dark p-4 rounded-lg flex flex-col gap-4">
            <h4 className="font-serif text-xs font-bold text-primary border-b pb-1.5">Payment Gateway Configuration</h4>
            <div className="flex flex-col gap-1 text-xs max-w-sm">
              <label className="font-bold text-charcoal-light uppercase">Razorpay Key ID</label>
              <input
                type="text"
                value={settingsForm.razorpayKeyId}
                onChange={(e) => setSettingsForm({ ...settingsForm, razorpayKeyId: e.target.value })}
                className="rounded border p-2 bg-cream-light"
              />
            </div>
          </div>

          {/* 4. Social Links Section */}
          <div className="border border-cream-dark p-4 rounded-lg flex flex-col gap-4">
            <h4 className="font-serif text-xs font-bold text-primary border-b pb-1.5">Social Media Coordinates</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Facebook URL</label>
                <input
                  type="text"
                  value={settingsForm.facebook}
                  onChange={(e) => setSettingsForm({ ...settingsForm, facebook: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Instagram URL</label>
                <input
                  type="text"
                  value={settingsForm.instagram}
                  onChange={(e) => setSettingsForm({ ...settingsForm, instagram: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Twitter URL</label>
                <input
                  type="text"
                  value={settingsForm.twitter}
                  onChange={(e) => setSettingsForm({ ...settingsForm, twitter: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">YouTube URL</label>
                <input
                  type="text"
                  value={settingsForm.youtube}
                  onChange={(e) => setSettingsForm({ ...settingsForm, youtube: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
            </div>
          </div>

          {/* 5. SEO Section */}
          <div className="border border-cream-dark p-4 rounded-lg flex flex-col gap-4">
            <h4 className="font-serif text-xs font-bold text-primary border-b pb-1.5">SEO Configurations</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Meta Title (SEO)</label>
                <input
                  type="text"
                  value={settingsForm.metaTitle}
                  onChange={(e) => setSettingsForm({ ...settingsForm, metaTitle: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Meta Description (SEO)</label>
                <input
                  type="text"
                  value={settingsForm.metaDescription}
                  onChange={(e) => setSettingsForm({ ...settingsForm, metaDescription: e.target.value })}
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
            </div>
          </div>

          {/* 6. CMS Pages Content Section */}
          <div className="border border-cream-dark p-4 rounded-lg flex flex-col gap-4">
            <h4 className="font-serif text-xs font-bold text-primary border-b pb-1.5">CMS Pages & Policy Documents</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">About Us CMS Content</label>
                <textarea
                  rows={4}
                  value={settingsForm.aboutUs}
                  onChange={(e) => setSettingsForm({ ...settingsForm, aboutUs: e.target.value })}
                  className="rounded border p-2 bg-cream-light focus:outline-none text-xs"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Contact Us Page Intro Text</label>
                <textarea
                  rows={4}
                  value={settingsForm.contactUs}
                  onChange={(e) => setSettingsForm({ ...settingsForm, contactUs: e.target.value })}
                  className="rounded border p-2 bg-cream-light focus:outline-none text-xs"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Privacy Policy Text</label>
                <textarea
                  rows={4}
                  value={settingsForm.privacyPolicy}
                  onChange={(e) => setSettingsForm({ ...settingsForm, privacyPolicy: e.target.value })}
                  className="rounded border p-2 bg-cream-light focus:outline-none text-xs"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Terms & Conditions Text</label>
                <textarea
                  rows={4}
                  value={settingsForm.termsConditions}
                  onChange={(e) => setSettingsForm({ ...settingsForm, termsConditions: e.target.value })}
                  className="rounded border p-2 bg-cream-light focus:outline-none text-xs"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs md:col-span-2">
                <label className="font-bold text-charcoal-light uppercase">Return Policy Text</label>
                <textarea
                  rows={3}
                  value={settingsForm.returnPolicy}
                  onChange={(e) => setSettingsForm({ ...settingsForm, returnPolicy: e.target.value })}
                  className="rounded border p-2 bg-cream-light focus:outline-none text-xs"
                />
              </div>
            </div>
          </div>

          {/* 7. FAQs List Builder Section */}
          <div className="border border-cream-dark p-4 rounded-lg flex flex-col gap-4">
            <h4 className="font-serif text-xs font-bold text-primary border-b pb-1.5">Frequently Asked Questions (FAQs) Builder</h4>
            
            {/* List of current FAQs */}
            <div className="flex flex-col gap-3">
              {settingsForm.faqs.map((faq, idx) => (
                <div key={idx} className="flex items-start justify-between border border-cream-dark rounded p-3 text-xs bg-cream-light/35">
                  <div className="flex-1">
                    <p className="font-bold text-charcoal">Q: {faq.question}</p>
                    <p className="text-charcoal-light mt-1">A: {faq.answer}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const updatedFaqs = settingsForm.faqs.filter((_, i) => i !== idx);
                      setSettingsForm({ ...settingsForm, faqs: updatedFaqs });
                    }}
                    className="text-red-500 hover:text-red-700 ml-2 mt-0.5 shrink-0"
                    title="Delete FAQ"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {settingsForm.faqs.length === 0 && (
                <p className="text-xs text-charcoal-light italic">No FAQs added yet. Please use the builder below to add FAQs.</p>
              )}
            </div>

            {/* Add FAQ controls */}
            <div className="flex flex-col sm:flex-row gap-3 items-end border-t border-cream-dark pt-3">
              <div className="flex-1 flex flex-col gap-1 text-xs w-full">
                <label className="font-bold text-charcoal-light uppercase">Question</label>
                <input
                  type="text"
                  id="new-faq-q"
                  placeholder="e.g. Is COD available?"
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
              <div className="flex-1 flex flex-col gap-1 text-xs w-full">
                <label className="font-bold text-charcoal-light uppercase">Answer</label>
                <input
                  type="text"
                  id="new-faq-a"
                  placeholder="e.g. Yes, COD is supported for most pin codes."
                  className="rounded border p-2 bg-cream-light"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const qInput = document.getElementById('new-faq-q');
                  const aInput = document.getElementById('new-faq-a');
                  if (qInput && aInput && qInput.value.trim() && aInput.value.trim()) {
                    const newFaq = { question: qInput.value.trim(), answer: aInput.value.trim() };
                    setSettingsForm({ ...settingsForm, faqs: [...settingsForm.faqs, newFaq] });
                    qInput.value = '';
                    aInput.value = '';
                  } else {
                    alert('Please enter both a question and an answer.');
                  }
                }}
                className="rounded bg-accent hover:bg-accent-dark text-white py-2.5 px-4 text-xs font-bold transition-all shrink-0 w-full sm:w-auto"
              >
                Add FAQ
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="rounded bg-primary text-cream-light py-2.5 px-6 text-xs font-bold transition-all shadow self-start hover:bg-primary-dark"
          >
            Save Website Configurations
          </button>
        </form>
      )}
    </div>
  );
}
