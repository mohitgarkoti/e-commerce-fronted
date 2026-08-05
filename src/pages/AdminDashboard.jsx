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
  Mail,
  CheckCircle,
  Clock,
  MessageSquare,
  AlertTriangle,
  ToggleLeft,
  ToggleRight,
  PackageX,
  PackageCheck,
  DollarSign,
  Layers,
  Sparkles,
  Gift,
  Video,
  PlayCircle,
  Film,
  Download,
  Upload,
  FileSpreadsheet,
  Save,
} from 'lucide-react';
import * as XLSX from 'xlsx';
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

  // Inquiries State
  const [inquiries, setInquiries] = useState([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState('all');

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
        festiveOfferEnabled: settingsData.festiveOffer?.enabled !== false,
        festiveOfferBadgeText: settingsData.festiveOffer?.badgeText || 'FESTIVE OFFER',
        festiveOfferText: settingsData.festiveOffer?.text || '🎉 Special Festive Offer: Extra 20% OFF on all orders! Use Code: FESTIVE20',
        festiveOfferLinkText: settingsData.festiveOffer?.linkText || 'Shop Offers',
        festiveOfferLinkUrl: settingsData.festiveOffer?.linkUrl || '/shop',
        videoAdEnabled: settingsData.videoAd?.enabled !== false,
        videoAdTitle: settingsData.videoAd?.title || 'Experience Premium Shopping',
        videoAdSubtitle: settingsData.videoAd?.subtitle || 'Watch our video showcase of sustainable craftsmanship & modern luxury.',
        videoAdUrl: settingsData.videoAd?.videoUrl || '',
        videoAdLinkText: settingsData.videoAd?.linkText || 'Explore Collection',
        videoAdLinkUrl: settingsData.videoAd?.linkUrl || '/shop',
        promoVideoFile: null,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const fetchInquiries = async () => {
    setInquiriesLoading(true);
    try {
      const res = await api.get(`/inquiries?status=${inquiryStatusFilter}`);
      setInquiries(res.data.data);
    } catch (err) {
      console.error('Failed to load inquiries:', err);
    } finally {
      setInquiriesLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'inquiries') {
      fetchInquiries();
    }
  }, [activeTab, inquiryStatusFilter]);

  const handleUpdateInquiryStatus = async (id, status) => {
    try {
      await api.patch(`/inquiries/${id}/status`, { status });
      fetchInquiries();
    } catch (err) {
      alert('Failed to update inquiry status');
    }
  };

  const handleDeleteInquiry = async (id) => {
    if (window.confirm('Are you sure you want to delete this enquiry?')) {
      try {
        await api.delete(`/inquiries/${id}`);
        fetchInquiries();
      } catch (err) {
        alert('Failed to delete inquiry');
      }
    }
  };

  const handleAutoSaveFestiveOffer = async (updatedFields) => {
    const updatedForm = { ...settingsForm, ...updatedFields };
    setSettingsForm(updatedForm);

    const festiveOffer = {
      enabled: updatedForm.festiveOfferEnabled,
      badgeText: updatedForm.festiveOfferBadgeText,
      text: updatedForm.festiveOfferText,
      linkText: updatedForm.festiveOfferLinkText,
      linkUrl: updatedForm.festiveOfferLinkUrl,
    };

    try {
      const data = new FormData();
      data.append('festiveOffer', JSON.stringify(festiveOffer));
      await api.put('/settings', data);
      await loadDashboardData();
    } catch (err) {
      console.error('Auto save error:', err);
    }
  };

  const handleToggleStockStatus = async (productId, currentStatus) => {
    const nextStatus = currentStatus === 'out_of_stock' ? 'in_stock' : 'out_of_stock';
    const targetProduct = allProducts.find((p) => p._id === productId);
    const prodName = targetProduct ? targetProduct.name : 'this product';

    if (!window.confirm(`Are you sure you want to mark product "${prodName}" as ${nextStatus === 'out_of_stock' ? 'OUT OF STOCK' : 'IN STOCK'}?`)) {
      return;
    }

    try {
      await api.patch(`/products/${productId}/stock`, { stockStatus: nextStatus });
      loadDashboardData();
    } catch (err) {
      alert('Failed to update stock status');
    }
  };

  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [editingProductModal, setEditingProductModal] = useState(null);
  const [adminOrderStatusFilter, setAdminOrderStatusFilter] = useState('all');
  const [rowDrafts, setRowDrafts] = useState({});

  const handleRowInputChange = (productId, field, value) => {
    setRowDrafts((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        [field]: value,
      },
    }));
  };

  const handleSaveRowClick = async (product) => {
    const draft = rowDrafts[product._id];
    if (!draft || (draft.price === undefined && draft.salePrice === undefined && draft.quantity === undefined)) {
      alert('No edits made to save for this product row.');
      return;
    }

    const newPrice = draft.price !== undefined && draft.price !== '' ? draft.price : product.price;
    const newSalePrice = draft.salePrice !== undefined ? draft.salePrice : product.salePrice;
    const newQty = draft.quantity !== undefined && draft.quantity !== '' ? draft.quantity : product.quantity;

    if (!window.confirm(`Are you sure you want to save updates for product "${product.name}"?\n\n• Base Price: INR ${newPrice}\n• Sale Price: ${newSalePrice ? 'INR ' + newSalePrice : 'None'}\n• Stock Qty: ${newQty}`)) {
      return;
    }

    try {
      await Promise.all([
        api.put(`/products/${product._id}`, {
          price: Number(newPrice),
          salePrice: newSalePrice !== '' && newSalePrice !== null ? Number(newSalePrice) : null,
        }),
        api.patch(`/products/${product._id}/stock`, {
          quantity: Number(newQty),
        }),
      ]);

      setRowDrafts((prev) => {
        const copy = { ...prev };
        delete copy[product._id];
        return copy;
      });
      await loadDashboardData();
    } catch (err) {
      alert('Failed to save row changes');
    }
  };

  const handleDownloadExcelTemplate = () => {
    const templateData = [
      {
        'Name': 'Smart LED TV 55 Inch 4K',
        'Price': 45000,
        'SalePrice': 39999,
        'Quantity': 25,
        'StockStatus': 'in_stock',
        'Category': 'Electronics',
        'Subcategory': 'Televisions',
        'SKU': 'ELEC-TV55-4K',
        'ShortDescription': 'Ultra HD 4K Smart TV with Dolby Audio',
        'Description': 'Experience cinematic brilliance with 55 inch 4K Ultra HD Display, Android OS, and Dolby Surround Sound.',
        'ImageUrl': 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=500',
      },
      {
        'Name': 'Organic Roasted Coffee Beans 500g',
        'Price': 799,
        'SalePrice': 649,
        'Quantity': 100,
        'StockStatus': 'in_stock',
        'Category': 'Grocery',
        'Subcategory': 'Beverages',
        'SKU': 'GROC-COFFEE-500G',
        'ShortDescription': '100% Organic Arabica Whole Coffee Beans',
        'Description': 'Freshly harvested, dark roasted 100% Arabica coffee beans directly from South Indian coffee estates.',
        'ImageUrl': 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=500',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'ProductsTemplate');
    XLSX.writeFile(workbook, 'Garkoti_Bulk_Products_Template.xlsx');
  };

  const handleBulkExcelUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!window.confirm(`Are you sure you want to bulk upload products from file "${file.name}"?`)) {
      e.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setAnalyticsLoading(true);
      const res = await api.post('/products/bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = res.data.data;
      alert(`🎉 Bulk Upload Finished!\n\n• Processed: ${data.totalRows} rows\n• Created New: ${data.createdCount} products\n• Updated Existing: ${data.updatedCount} products\n• Errors: ${data.failuresCount}`);
      await loadDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to process bulk upload file');
    } finally {
      setAnalyticsLoading(false);
      e.target.value = '';
    }
  };

  const handleSaveEditProductModal = async (e) => {
    e.preventDefault();
    if (!editingProductModal) return;

    if (!window.confirm(`Are you sure you want to save modifications for product "${editingProductModal.name}"?`)) {
      return;
    }

    try {
      await api.put(`/products/${editingProductModal._id}`, {
        name: editingProductModal.name,
        price: Number(editingProductModal.price),
        salePrice: editingProductModal.salePrice ? Number(editingProductModal.salePrice) : null,
        quantity: Number(editingProductModal.quantity),
        stockStatus: editingProductModal.stockStatus,
        category: editingProductModal.category?._id || editingProductModal.category,
        subcategory: editingProductModal.subcategory?._id || editingProductModal.subcategory || undefined,
        shortDescription: editingProductModal.shortDescription,
        isFeatured: editingProductModal.isFeatured,
        isTrending: editingProductModal.isTrending,
        isBestSeller: editingProductModal.isBestSeller,
      });
      alert('Product details updated successfully!');
      setEditingProductModal(null);
      loadDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update product');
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
    const targetProduct = allProducts.find((p) => p._id === id);
    const prodName = targetProduct ? targetProduct.name : 'this product';

    if (window.confirm(`Are you sure you want to PERMANENTLY DELETE product "${prodName}"? This action cannot be undone.`)) {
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
      const festiveOffer = {
        enabled: settingsForm.festiveOfferEnabled,
        badgeText: settingsForm.festiveOfferBadgeText,
        text: settingsForm.festiveOfferText,
        linkText: settingsForm.festiveOfferLinkText,
        linkUrl: settingsForm.festiveOfferLinkUrl,
      };
      const videoAd = {
        enabled: settingsForm.videoAdEnabled,
        title: settingsForm.videoAdTitle,
        subtitle: settingsForm.videoAdSubtitle,
        videoUrl: settingsForm.videoAdUrl,
        linkText: settingsForm.videoAdLinkText,
        linkUrl: settingsForm.videoAdLinkUrl,
      };

      data.append('contactInfo', JSON.stringify(contactInfo));
      data.append('socialLinks', JSON.stringify(socialLinks));
      data.append('seoSettings', JSON.stringify(seoSettings));
      data.append('paymentSettings', JSON.stringify(paymentSettings));
      data.append('festiveOffer', JSON.stringify(festiveOffer));
      data.append('videoAd', JSON.stringify(videoAd));

      if (settingsForm.websiteLogoFile) {
        data.append('websiteLogo', settingsForm.websiteLogoFile);
      }
      if (settingsForm.faviconFile) {
        data.append('favicon', settingsForm.faviconFile);
      }
      if (settingsForm.promoVideoFile) {
        data.append('promoVideo', settingsForm.promoVideoFile);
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
          { id: 'festive', name: 'Festive Header Banner', icon: Sparkles },
          { id: 'video', name: 'Video Ads Manager', icon: Video },
          { id: 'inventory', name: 'Stock & Inventory Alerts', icon: AlertTriangle },
          { id: 'categories', name: 'Categories', icon: FolderOpen },
          { id: 'subcategories', name: 'Sub Categories', icon: LayoutGrid },
          { id: 'products', name: 'Products Catalog', icon: ShoppingBag },
          { id: 'orders', name: 'Order Logs', icon: ListOrdered },
          { id: 'coupons', name: 'Discount Coupons', icon: Tag },
          { id: 'inquiries', name: 'Enquiries & Messages', icon: Mail },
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
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-charcoal-light">Total Revenue</span>
                <DollarSign size={16} className="text-emerald-600" />
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-extrabold text-primary mt-1">
                INR {analytics.totalRevenue?.toFixed(2)}
              </h3>
              <p className="text-[10px] text-emerald-600 font-bold mt-1">Today: INR {analytics.todayRevenue?.toFixed(2) || '0.00'}</p>
            </div>

            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-charcoal-light">Total Orders</span>
                <ListOrdered size={16} className="text-blue-600" />
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-extrabold text-primary mt-1">
                {analytics.totalOrders}
              </h3>
              <p className="text-[10px] text-amber-600 font-bold mt-1">Pending: {analytics.ordersByStatus?.pending || 0} Orders</p>
            </div>

            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-charcoal-light">Active Products</span>
                <ShoppingBag size={16} className="text-indigo-600" />
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-extrabold text-primary mt-1">
                {analytics.totalProducts}
              </h3>
              <p className="text-[10px] text-emerald-600 font-bold mt-1">In Stock: {analytics.stockSummary?.inStock || 0}</p>
            </div>

            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-charcoal-light">Stock Alerts</span>
                <AlertTriangle size={16} className="text-red-500" />
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-extrabold text-red-600 mt-1">
                {analytics.stockSummary?.outOfStock || 0} Out
              </h3>
              <p className="text-[10px] text-amber-600 font-bold mt-1">Low Stock: {analytics.stockSummary?.lowStock || 0}</p>
            </div>
          </div>

          {/* Order Status Badges Bar */}
          {analytics.ordersByStatus && (
            <div className="rounded-lg border border-cream-dark bg-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-bold text-charcoal-light uppercase text-[10px]">Order Status Overview:</span>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-[10px] font-bold">Pending: {analytics.ordersByStatus.pending}</span>
                <span className="rounded-full bg-blue-100 text-blue-800 px-3 py-1 text-[10px] font-bold">Confirmed: {analytics.ordersByStatus.confirmed}</span>
                <span className="rounded-full bg-indigo-100 text-indigo-800 px-3 py-1 text-[10px] font-bold">Processing: {analytics.ordersByStatus.processing}</span>
                <span className="rounded-full bg-purple-100 text-purple-800 px-3 py-1 text-[10px] font-bold">Shipped: {analytics.ordersByStatus.shipped}</span>
                <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-[10px] font-bold">Delivered: {analytics.ordersByStatus.delivered}</span>
                <span className="rounded-full bg-red-100 text-red-800 px-3 py-1 text-[10px] font-bold">Cancelled: {analytics.ordersByStatus.cancelled}</span>
              </div>
            </div>
          )}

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
          {/* Daily Sales & Payout History Table */}
          <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-serif text-sm font-bold text-primary flex items-center gap-2">
                <DollarSign size={16} className="text-emerald-600" />
                <span>Daily Sales & Payout History Log</span>
              </h3>
              <span className="text-[11px] text-gray-500 font-medium">Last 30 Days Record</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-charcoal">
                <thead className="bg-[#F8FAFC] border-b border-cream-dark uppercase text-[10px] font-bold text-charcoal-light">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Orders Count</th>
                    <th className="p-3">Units Sold</th>
                    <th className="p-3">Total Payout / Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-dark">
                  {analytics.salesAnalytics?.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-xs text-gray-400 italic">No sales logs found for the selected period.</td>
                    </tr>
                  ) : (
                    analytics.salesAnalytics?.map((day) => (
                      <tr key={day._id} className="hover:bg-[#F8FAFC]/60 transition-colors">
                        <td className="p-3 font-bold text-charcoal">{day._id}</td>
                        <td className="p-3 font-semibold text-blue-600">{day.orders} Orders</td>
                        <td className="p-3 font-semibold text-indigo-600">{day.itemsSold || day.orders} Items</td>
                        <td className="p-3 font-extrabold text-emerald-600">INR {day.sales.toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Category Inventory & Sales Breakdown Table */}
          {analytics.categorySummary && (
            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-serif text-sm font-bold text-primary flex items-center gap-2">
                  <Layers size={16} className="text-indigo-600" />
                  <span>Category Inventory & Sales Summary</span>
                </h3>
                <span className="text-[11px] text-gray-500 font-medium">Real-time Stock Breakdown</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-charcoal">
                  <thead className="bg-[#F8FAFC] border-b border-cream-dark uppercase text-[10px] font-bold text-charcoal-light">
                    <tr>
                      <th className="p-3">Category</th>
                      <th className="p-3">Total Products</th>
                      <th className="p-3">In Stock</th>
                      <th className="p-3">Out of Stock</th>
                      <th className="p-3">Total Units Sold</th>
                      <th className="p-3 text-right">Revenue Generated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-dark">
                    {analytics.categorySummary.map((cat) => (
                      <tr key={cat.categoryId} className="hover:bg-[#F8FAFC]/60 transition-colors">
                        <td className="p-3 font-bold text-primary">{cat.categoryName}</td>
                        <td className="p-3 font-semibold">{cat.totalProducts}</td>
                        <td className="p-3 font-bold text-emerald-600">{cat.inStock}</td>
                        <td className="p-3 font-bold text-red-600">{cat.outOfStock}</td>
                        <td className="p-3 font-extrabold text-indigo-600">{cat.totalSold} Units</td>
                        <td className="p-3 text-right font-extrabold text-emerald-700">INR {cat.totalRevenue?.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* INVENTORY & STOCK ALERTS TAB */}
      {activeTab === 'inventory' && (
        <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-6">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="font-serif text-lg font-bold text-primary flex items-center gap-2">
                <AlertTriangle size={20} className="text-red-500" />
                <span>Inventory & Stock Alerts Portal</span>
              </h3>
              <p className="text-xs text-charcoal-light mt-0.5">Quickly restock low-inventory items and manage Out-Of-Stock statuses</p>
            </div>
            <button
              onClick={loadDashboardData}
              className="flex items-center gap-1.5 rounded bg-cream-dark hover:bg-cream-dark/80 px-3 py-1.5 text-xs font-bold text-charcoal"
            >
              <RefreshCw size={13} />
              <span>Refresh Stock</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-charcoal border-collapse">
              <thead className="bg-[#F8FAFC] border-b border-cream-dark uppercase text-[10px] font-bold text-charcoal-light">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Current Stock</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Quick Restock</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-dark">
                {allProducts.filter((p) => p.stockStatus === 'out_of_stock' || p.stockStatus === 'low_stock' || p.quantity <= 5).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-xs text-gray-500 italic">All products are currently well-stocked in inventory!</td>
                  </tr>
                ) : (
                  allProducts
                    .filter((p) => p.stockStatus === 'out_of_stock' || p.stockStatus === 'low_stock' || p.quantity <= 5)
                    .map((p) => {
                      const isOut = p.stockStatus === 'out_of_stock' || p.quantity === 0;
                      return (
                        <tr key={p._id} className="hover:bg-[#F8FAFC]/60 transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <img src={p.images[0]?.secure_url} alt="prod" className="h-10 w-10 rounded object-cover border" />
                              <div>
                                <span className="font-bold text-charcoal block">{p.name}</span>
                                <span className="text-[10px] text-gray-500">Price: INR {p.salePrice || p.price}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 font-mono uppercase font-bold">{p.sku}</td>
                          <td className="p-3 font-extrabold text-charcoal">{p.quantity} units</td>
                          <td className="p-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
                                isOut ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {isOut ? 'OUT OF STOCK' : 'LOW STOCK'}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                id={`restock-input-${p._id}`}
                                defaultValue={p.quantity === 0 ? 10 : p.quantity}
                                className="w-16 rounded border border-cream-dark px-2 py-1 text-xs font-bold text-center"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const val = document.getElementById(`restock-input-${p._id}`)?.value;
                                  if (val) handleUpdateStockQuantity(p._id, val);
                                }}
                                className="rounded bg-primary hover:bg-primary-dark text-white px-3 py-1 text-[10px] font-bold"
                              >
                                Save Qty
                              </button>
                            </div>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleStockStatus(p._id, p.stockStatus)}
                              className={`rounded px-3 py-1 text-[10px] font-bold text-white shadow-sm ${
                                isOut ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
                              }`}
                            >
                              {isOut ? 'Mark In Stock' : 'Mark Out of Stock'}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEDICATED FESTIVE HEADER BANNER TAB VIEW */}
      {activeTab === 'festive' && (
        <form onSubmit={handleSaveSettings} className="rounded-lg border border-amber-300 bg-white p-6 shadow-sm flex flex-col gap-6 font-sans">
          <div className="flex items-center justify-between border-b border-amber-200 pb-3">
            <div>
              <h3 className="font-serif text-lg font-extrabold text-amber-900 flex items-center gap-2">
                <Sparkles size={20} className="text-amber-600 animate-spin" />
                <span>Festive Header Announcement Banner Control</span>
              </h3>
              <p className="text-xs text-charcoal-light mt-0.5">Dynamically enable or disable the festive offer header banner across the entire store. All changes auto-save instantly on edit!</p>
            </div>
            
            {/* ENABLE / DISABLE TOGGLE SWITCH */}
            <div className="flex items-center gap-3 bg-amber-50 px-4 py-2 rounded-full border border-amber-200 shadow-sm">
              <span className={`text-xs font-extrabold uppercase ${settingsForm.festiveOfferEnabled ? 'text-emerald-700' : 'text-red-600'}`}>
                Status: {settingsForm.festiveOfferEnabled ? 'ENABLED (VISIBLE)' : 'DISABLED (HIDDEN)'}
              </span>
              <button
                type="button"
                onClick={() => handleAutoSaveFestiveOffer({ festiveOfferEnabled: !settingsForm.festiveOfferEnabled })}
                className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors ${
                  settingsForm.festiveOfferEnabled ? 'bg-emerald-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settingsForm.festiveOfferEnabled ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-amber-900 uppercase">Offer Badge Text</label>
              <input
                type="text"
                placeholder="e.g. FESTIVE OFFER / DIWALI SALE"
                value={settingsForm.festiveOfferBadgeText || ''}
                onChange={(e) => handleAutoSaveFestiveOffer({ festiveOfferBadgeText: e.target.value })}
                className="rounded border border-amber-300 p-2.5 bg-amber-50/30 text-xs font-bold text-amber-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-amber-900 uppercase">CTA Button / Link Text</label>
              <input
                type="text"
                placeholder="e.g. Shop Offers →"
                value={settingsForm.festiveOfferLinkText || ''}
                onChange={(e) => handleAutoSaveFestiveOffer({ festiveOfferLinkText: e.target.value })}
                className="rounded border border-amber-300 p-2.5 bg-amber-50/30 text-xs font-bold text-amber-900 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="sm:col-span-2 flex flex-col gap-1 text-xs">
              <label className="font-bold text-amber-900 uppercase">Main Announcement Message Text</label>
              <input
                type="text"
                placeholder="e.g. 🎉 Special Festive Offer: Extra 20% OFF on all orders! Use Code: FESTIVE20"
                value={settingsForm.festiveOfferText || ''}
                onChange={(e) => handleAutoSaveFestiveOffer({ festiveOfferText: e.target.value })}
                className="rounded border border-amber-300 p-2.5 bg-amber-50/30 text-xs font-semibold text-charcoal focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-amber-900 uppercase">Target Link URL</label>
              <input
                type="text"
                placeholder="e.g. /shop"
                value={settingsForm.festiveOfferLinkUrl || ''}
                onChange={(e) => handleAutoSaveFestiveOffer({ festiveOfferLinkUrl: e.target.value })}
                className="rounded border border-amber-300 p-2.5 bg-amber-50/30 text-xs text-charcoal focus:outline-none font-mono focus:border-amber-500"
              />
            </div>
          </div>

          {/* Real-time Header Preview */}
          <div className="flex flex-col gap-1.5 border-t border-amber-200 pt-4">
            <span className="text-xs font-bold text-amber-900 uppercase flex items-center gap-1">
              <Eye size={14} />
              <span>Live Website Header Preview:</span>
            </span>
            {settingsForm.festiveOfferEnabled ? (
              <div className="bg-gradient-to-r from-[#6A0DAD] via-[#D4AF37] to-[#8B0000] text-white py-2 px-4 rounded text-center text-xs font-bold flex items-center justify-center gap-3 flex-wrap shadow-md">
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[9px] uppercase font-extrabold tracking-wider border border-white/30 text-amber-200">
                  <Sparkles size={11} className="inline mr-1 animate-spin" />
                  {settingsForm.festiveOfferBadgeText || 'FESTIVE OFFER'}
                </span>
                <span className="text-[11px] sm:text-xs">{settingsForm.festiveOfferText || 'Announcement text preview...'}</span>
                <span className="underline text-amber-200 font-extrabold text-[11px]">{settingsForm.festiveOfferLinkText || 'Shop Offers →'}</span>
              </div>
            ) : (
              <div className="bg-gray-100 border border-dashed border-gray-300 p-3 rounded text-center text-xs text-gray-500 italic">
                Festive Offer Banner is currently DISABLED. It will not render on the website header.
              </div>
            )}
          </div>
        </form>
      )}

      {/* DEDICATED VIDEO ADS MANAGER TAB VIEW */}
      {activeTab === 'video' && (
        <form onSubmit={handleSaveSettings} className="rounded-lg border border-slate-700 bg-[#0B1528] text-white p-6 shadow-xl flex flex-col gap-6 font-sans">
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-4">
            <div>
              <h3 className="font-serif text-lg font-extrabold text-amber-400 flex items-center gap-2">
                <Video size={22} className="text-amber-400" />
                <span>Promotional Video Ads & Showcase Manager</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">Upload full video files directly to Cloudinary or embed external video links to showcase video ads on Homepage</p>
            </div>
            
            {/* ENABLE / DISABLE TOGGLE SWITCH */}
            <div className="flex items-center gap-3 bg-slate-800/80 px-4 py-2 rounded-full border border-slate-700 shadow-inner">
              <span className={`text-xs font-extrabold uppercase ${settingsForm.videoAdEnabled ? 'text-emerald-400' : 'text-rose-400'}`}>
                Status: {settingsForm.videoAdEnabled ? 'ENABLED (VISIBLE)' : 'DISABLED (HIDDEN)'}
              </span>
              <button
                type="button"
                onClick={() => setSettingsForm({ ...settingsForm, videoAdEnabled: !settingsForm.videoAdEnabled })}
                className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors ${
                  settingsForm.videoAdEnabled ? 'bg-emerald-600' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settingsForm.videoAdEnabled ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Cloudinary Video File Upload */}
            <div className="flex flex-col gap-2 bg-slate-800/50 p-4 rounded-lg border border-slate-700">
              <label className="text-xs font-extrabold text-amber-300 uppercase flex items-center gap-1.5">
                <Film size={15} />
                <span>Upload Video File (Cloudinary)</span>
              </label>
              <p className="text-[10px] text-slate-400">Upload MP4, WebM, MOV video files directly to your Cloudinary storage.</p>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setSettingsForm({ ...settingsForm, promoVideoFile: e.target.files[0] })}
                className="rounded border border-slate-600 p-2 bg-slate-900 text-xs text-slate-200"
              />
              {settingsForm.videoAdUrl && !settingsForm.promoVideoFile && (
                <span className="text-[10px] text-emerald-400 font-mono block truncate">Active Video URL: {settingsForm.videoAdUrl}</span>
              )}
            </div>

            {/* External Video Link */}
            <div className="flex flex-col gap-2 bg-slate-800/50 p-4 rounded-lg border border-slate-700">
              <label className="text-xs font-extrabold text-amber-300 uppercase flex items-center gap-1.5">
                <PlayCircle size={15} />
                <span>External Video / YouTube Link</span>
              </label>
              <p className="text-[10px] text-slate-400">Or paste YouTube video URL, Vimeo, or direct MP4 video link.</p>
              <input
                type="text"
                placeholder="e.g. https://www.youtube.com/watch?v=VIDEO_ID or direct MP4 URL"
                value={settingsForm.videoAdUrl || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, videoAdUrl: e.target.value })}
                className="rounded border border-slate-600 p-2.5 bg-slate-900 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-slate-300 uppercase">Video Section Title</label>
              <input
                type="text"
                placeholder="e.g. Experience Premium Shopping"
                value={settingsForm.videoAdTitle || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, videoAdTitle: e.target.value })}
                className="rounded border border-slate-700 p-2.5 bg-slate-900 text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-slate-300 uppercase">Video Section Subtitle</label>
              <input
                type="text"
                placeholder="e.g. Watch our video showcase of sustainable craftsmanship"
                value={settingsForm.videoAdSubtitle || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, videoAdSubtitle: e.target.value })}
                className="rounded border border-slate-700 p-2.5 bg-slate-900 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-slate-300 uppercase">CTA Button Text</label>
              <input
                type="text"
                placeholder="e.g. Explore Collection"
                value={settingsForm.videoAdLinkText || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, videoAdLinkText: e.target.value })}
                className="rounded border border-slate-700 p-2.5 bg-slate-900 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex flex-col gap-1 text-xs">
              <label className="font-bold text-slate-300 uppercase">Target Link URL</label>
              <input
                type="text"
                placeholder="e.g. /shop"
                value={settingsForm.videoAdLinkUrl || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, videoAdLinkUrl: e.target.value })}
                className="rounded border border-slate-700 p-2.5 bg-slate-900 text-xs text-slate-200 focus:outline-none focus:border-amber-400 font-mono"
              />
            </div>
          </div>

          {/* Real-time Video Preview */}
          <div className="flex flex-col gap-2 border-t border-slate-700 pt-4">
            <span className="text-xs font-bold text-amber-300 uppercase flex items-center gap-1">
              <Eye size={14} />
              <span>Live Admin Video Preview:</span>
            </span>
            {settingsForm.videoAdEnabled ? (
              <div className="rounded-xl overflow-hidden bg-black p-4 border border-slate-700 flex flex-col md:flex-row items-center gap-6">
                <div className="w-full md:w-1/2 aspect-video bg-slate-900 rounded overflow-hidden flex items-center justify-center border border-slate-800">
                  {settingsForm.videoAdUrl ? (
                    settingsForm.videoAdUrl.includes('youtube.com') || settingsForm.videoAdUrl.includes('youtu.be') ? (
                      <iframe
                        src={settingsForm.videoAdUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                        title="Video Preview"
                        className="w-full h-full border-0"
                      />
                    ) : (
                      <video src={settingsForm.videoAdUrl} controls className="w-full h-full object-cover" />
                    )
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 text-slate-400 text-xs text-center">
                      <PlayCircle size={32} className="text-amber-400 mb-1" />
                      <span>Upload video file or paste video URL to view live preview</span>
                    </div>
                  )}
                </div>
                <div className="w-full md:w-1/2 flex flex-col gap-2 text-left">
                  <span className="text-[10px] font-bold text-amber-400 uppercase">Featured Video Ad</span>
                  <h4 className="font-serif text-lg font-bold text-white">{settingsForm.videoAdTitle || 'Title Preview'}</h4>
                  <p className="text-xs text-slate-300">{settingsForm.videoAdSubtitle || 'Subtitle preview...'}</p>
                  <span className="mt-2 inline-block rounded bg-amber-500 text-slate-950 px-4 py-1.5 text-xs font-bold self-start">
                    {settingsForm.videoAdLinkText || 'Explore Collection'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900 border border-dashed border-slate-700 p-4 rounded text-center text-xs text-slate-400 italic">
                Video Ads Section is currently DISABLED. It will not render on the website homepage.
              </div>
            )}
          </div>

          <div className="flex justify-end border-t border-slate-700 pt-4">
            <button
              type="submit"
              className="rounded bg-amber-500 hover:bg-amber-600 text-slate-950 px-8 py-2.5 text-xs font-extrabold shadow transition-all active:scale-95"
            >
              Save Video Ad Settings
            </button>
          </div>
        </form>
      )}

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
          <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            {/* BULK EXCEL UPLOAD & TEMPLATE DOWNLOAD TOOLBAR */}
            <div className="bg-gradient-to-r from-[#0B1528] via-[#1E293B] to-[#0B1528] text-white p-4 rounded-lg flex flex-wrap items-center justify-between gap-4 shadow-md">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={22} className="text-amber-400" />
                <div>
                  <h4 className="font-serif text-xs font-bold uppercase tracking-wider text-amber-300">Bulk Product Inventory Manager</h4>
                  <p className="text-[10px] text-slate-300">Download Excel format, fill products in bulk, and upload to create or update all items at once!</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadExcelTemplate}
                  className="rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/40 px-3.5 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 shadow"
                >
                  <Download size={14} />
                  <span>Download Excel Template</span>
                </button>

                <label className="rounded bg-amber-500 hover:bg-amber-600 text-slate-950 px-4 py-1.5 text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer shadow active:scale-95">
                  <Upload size={14} />
                  <span>Bulk Upload (Excel / CSV)</span>
                  <input
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    onChange={handleBulkExcelUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3">
              <div>
                <h3 className="font-serif text-sm font-bold text-primary">Active Catalog & Cost/Stock Control</h3>
                <p className="text-[11px] text-gray-500">Edit fields and click "Save Row" to update catalog items</p>
              </div>

              {/* Category & Stock Filter Controls */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {/* Search Box */}
                <input
                  type="text"
                  placeholder="Search by name or SKU..."
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                  className="rounded border border-cream-dark px-3 py-1.5 bg-cream-light text-xs focus:outline-none focus:border-primary"
                />

                {/* Category Dropdown Filter */}
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="rounded border border-cream-dark px-3 py-1.5 bg-cream-light text-xs font-bold text-primary focus:outline-none"
                >
                  <option value="">-- All Categories --</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name} ({allProducts.filter((p) => (p.category?._id || p.category) === cat._id).length})
                    </option>
                  ))}
                </select>

                {/* Stock Filter Dropdown */}
                <select
                  value={stockFilter}
                  onChange={(e) => setStockFilter(e.target.value)}
                  className="rounded border border-cream-dark px-3 py-1.5 bg-cream-light text-xs font-bold focus:outline-none"
                >
                  <option value="all">All Stock Statuses</option>
                  <option value="in_stock">In Stock Only</option>
                  <option value="low_stock">Low Stock (&le; 5)</option>
                  <option value="out_of_stock">Out of Stock Only</option>
                </select>
              </div>
            </div>

            {/* Filter Result Badge */}
            <div className="flex justify-between items-center text-xs text-gray-500 font-semibold px-1">
              <span>
                Showing{' '}
                <strong className="text-primary">
                  {
                    allProducts.filter((p) => {
                      if (selectedCategoryFilter && (p.category?._id || p.category) !== selectedCategoryFilter) return false;
                      if (stockFilter === 'in_stock' && (p.stockStatus === 'out_of_stock' || p.quantity === 0)) return false;
                      if (stockFilter === 'out_of_stock' && !(p.stockStatus === 'out_of_stock' || p.quantity === 0)) return false;
                      if (stockFilter === 'low_stock' && p.quantity > 5) return false;
                      if (productSearchTerm) {
                        const q = productSearchTerm.toLowerCase();
                        if (!p.name?.toLowerCase().includes(q) && !p.sku?.toLowerCase().includes(q)) return false;
                      }
                      return true;
                    }).length
                  }
                </strong>{' '}
                products
                {selectedCategoryFilter && ` in "${categories.find((c) => c._id === selectedCategoryFilter)?.name}"`}
              </span>

              {(selectedCategoryFilter || stockFilter !== 'all' || productSearchTerm) && (
                <button
                  onClick={() => {
                    setSelectedCategoryFilter('');
                    setStockFilter('all');
                    setProductSearchTerm('');
                  }}
                  className="text-primary hover:underline text-[11px] font-bold"
                >
                  Clear Filters
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-charcoal border-collapse">
                <thead className="bg-[#F8FAFC] border-b border-cream-dark uppercase text-[10px] font-bold text-charcoal-light">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Base Price / Sale Price (INR)</th>
                    <th className="p-3">Stock Qty</th>
                    <th className="p-3">Stock Status</th>
                    <th className="p-3">Stock Action</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-dark">
                  {allProducts
                    .filter((p) => {
                      if (selectedCategoryFilter && (p.category?._id || p.category) !== selectedCategoryFilter) return false;
                      if (stockFilter === 'in_stock' && (p.stockStatus === 'out_of_stock' || p.quantity === 0)) return false;
                      if (stockFilter === 'out_of_stock' && !(p.stockStatus === 'out_of_stock' || p.quantity === 0)) return false;
                      if (stockFilter === 'low_stock' && p.quantity > 5) return false;
                      if (productSearchTerm) {
                        const q = productSearchTerm.toLowerCase();
                        if (!p.name?.toLowerCase().includes(q) && !p.sku?.toLowerCase().includes(q)) return false;
                      }
                      return true;
                    })
                    .map((p) => {
                      const isOut = p.stockStatus === 'out_of_stock' || p.quantity === 0;
                      return (
                        <tr key={p._id} className="hover:bg-[#F8FAFC]/60 transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <img src={p.images[0]?.secure_url} alt="prod" className="h-10 w-10 rounded object-cover border" />
                              <div>
                                <span className="font-bold text-charcoal block">{p.name}</span>
                                <span className="text-[10px] font-mono text-gray-500 uppercase">SKU: {p.sku} | Sold: {p.totalSold || 0}</span>
                              </div>
                            </div>
                          </td>

                          {/* Category Name */}
                          <td className="p-3 font-semibold text-primary">
                            {p.category?.name || categories.find((c) => c._id === (p.category?._id || p.category))?.name || 'Uncategorized'}
                          </td>

                          {/* Inline Price / Cost Editor */}
                          <td className="p-3">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-gray-400">Base:</span>
                                <input
                                  type="number"
                                  value={rowDrafts[p._id]?.price !== undefined ? rowDrafts[p._id].price : p.price}
                                  onChange={(e) => handleRowInputChange(p._id, 'price', e.target.value)}
                                  className="w-20 rounded border border-cream-dark px-1.5 py-0.5 text-xs font-bold focus:border-primary bg-white"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-emerald-600">Sale:</span>
                                <input
                                  type="number"
                                  value={rowDrafts[p._id]?.salePrice !== undefined ? (rowDrafts[p._id].salePrice || '') : (p.salePrice || '')}
                                  placeholder="None"
                                  onChange={(e) => handleRowInputChange(p._id, 'salePrice', e.target.value)}
                                  className="w-20 rounded border border-cream-dark px-1.5 py-0.5 text-xs font-bold text-emerald-600 focus:border-primary bg-white"
                                />
                              </div>
                            </div>
                          </td>

                          {/* Stock Qty Input */}
                          <td className="p-3">
                            <input
                              type="number"
                              value={rowDrafts[p._id]?.quantity !== undefined ? rowDrafts[p._id].quantity : p.quantity}
                              onChange={(e) => handleRowInputChange(p._id, 'quantity', e.target.value)}
                              className="w-16 rounded border border-cream-dark px-2 py-1 text-xs font-bold focus:border-primary bg-white"
                            />
                          </td>

                          {/* Stock Status Badge */}
                          <td className="p-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
                                isOut
                                  ? 'bg-red-100 text-red-700'
                                  : p.quantity <= 5
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {isOut ? 'OUT OF STOCK' : p.stockStatus === 'low_stock' ? 'LOW STOCK' : 'IN STOCK'}
                            </span>
                          </td>

                          {/* 1-Click Stock Toggle Button */}
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => handleToggleStockStatus(p._id, p.stockStatus)}
                              className={`flex items-center gap-1 rounded px-3 py-1 text-[10px] font-bold transition-all shadow-sm ${
                                isOut
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'bg-red-600 hover:bg-red-700 text-white'
                              }`}
                            >
                              {isOut ? (
                                <>
                                  <PackageCheck size={12} />
                                  <span>Mark In Stock</span>
                                </>
                              ) : (
                                <>
                                  <PackageX size={12} />
                                  <span>Mark Out of Stock</span>
                                </>
                              )}
                            </button>
                          </td>

                          {/* Actions: Edit Modal & Delete */}
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Explicit Save Row Button */}
                              {rowDrafts[p._id] && (
                                <button
                                  onClick={() => handleSaveRowClick(p)}
                                  className="flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 text-[10px] font-extrabold shadow transition-all animate-pulse"
                                  title="Click to save modifications for this row"
                                >
                                  <Save size={12} />
                                  <span>Save Row</span>
                                </button>
                              )}
                              <button
                                onClick={() => setEditingProductModal(p)}
                                className="text-primary hover:text-accent p-1.5 rounded hover:bg-cream-dark/50"
                                title="Edit Product Details"
                              >
                                <FileEdit size={16} />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p._id)}
                                className="text-red-500 hover:text-red-700 p-1.5 rounded hover:bg-red-50"
                                title="Delete Product"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* FULL EDIT PRODUCT MODAL */}
      {editingProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-lg bg-white p-6 shadow-2xl flex flex-col gap-4 my-8">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-serif text-lg font-bold text-primary flex items-center gap-2">
                <FileEdit size={18} />
                <span>Edit Product Details</span>
              </h3>
              <button
                onClick={() => setEditingProductModal(null)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditProductModal} className="flex flex-col gap-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-charcoal-light uppercase">Product Name</label>
                  <input
                    type="text"
                    required
                    value={editingProductModal.name || ''}
                    onChange={(e) => setEditingProductModal({ ...editingProductModal, name: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-charcoal-light uppercase">SKU Code</label>
                  <input
                    type="text"
                    disabled
                    value={editingProductModal.sku || ''}
                    className="rounded border border-cream-dark p-2 bg-gray-100 text-gray-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-charcoal-light uppercase">Base Price (INR)</label>
                  <input
                    type="number"
                    required
                    value={editingProductModal.price || ''}
                    onChange={(e) => setEditingProductModal({ ...editingProductModal, price: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none font-bold"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-charcoal-light uppercase">Sale Price (INR)</label>
                  <input
                    type="number"
                    value={editingProductModal.salePrice || ''}
                    onChange={(e) => setEditingProductModal({ ...editingProductModal, salePrice: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none text-emerald-700 font-bold"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-charcoal-light uppercase">Quantity in Stock</label>
                  <input
                    type="number"
                    required
                    value={editingProductModal.quantity !== undefined ? editingProductModal.quantity : 0}
                    onChange={(e) => setEditingProductModal({ ...editingProductModal, quantity: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-charcoal-light uppercase">Stock Status</label>
                  <select
                    value={editingProductModal.stockStatus || 'in_stock'}
                    onChange={(e) => setEditingProductModal({ ...editingProductModal, stockStatus: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light font-bold"
                  >
                    <option value="in_stock">IN STOCK</option>
                    <option value="low_stock">LOW STOCK</option>
                    <option value="out_of_stock">OUT OF STOCK</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-charcoal-light uppercase">Category</label>
                  <select
                    value={editingProductModal.category?._id || editingProductModal.category || ''}
                    onChange={(e) => setEditingProductModal({ ...editingProductModal, category: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light font-bold"
                  >
                    <option value="">-- Choose Category --</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-bold text-charcoal-light uppercase">Short Description</label>
                <input
                  type="text"
                  value={editingProductModal.shortDescription || ''}
                  onChange={(e) => setEditingProductModal({ ...editingProductModal, shortDescription: e.target.value })}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
              </div>

              <div className="flex gap-6 mt-2">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingProductModal.isFeatured || false}
                    onChange={(e) => setEditingProductModal({ ...editingProductModal, isFeatured: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <span>Featured Banner</span>
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingProductModal.isTrending || false}
                    onChange={(e) => setEditingProductModal({ ...editingProductModal, isTrending: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <span>Trending Product</span>
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingProductModal.isBestSeller || false}
                    onChange={(e) => setEditingProductModal({ ...editingProductModal, isBestSeller: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <span>Best Seller Badge</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 border-t pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => setEditingProductModal(null)}
                  className="rounded border border-gray-300 px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-primary text-cream-light px-6 py-2 text-xs font-bold hover:bg-primary-dark shadow"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* E. ORDER STATUS MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-6">
          {/* Order Status Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3">
            <div>
              <h3 className="font-serif text-sm font-bold text-primary">Client Orders Tracker & Status Manager</h3>
              <p className="text-[11px] text-gray-500">Filter orders by status and update progress in real-time</p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {['all', 'pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setAdminOrderStatusFilter(st)}
                  className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase transition-all ${
                    adminOrderStatusFilter === st
                      ? 'bg-primary text-cream-light shadow-sm'
                      : 'border border-cream-dark bg-cream-light text-charcoal hover:bg-cream-dark'
                  }`}
                >
                  {st} ({st === 'all' ? allOrders.length : allOrders.filter((o) => o.orderStatus === st).length})
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex flex-col gap-4">
            {allOrders.filter((o) => adminOrderStatusFilter === 'all' || o.orderStatus === adminOrderStatusFilter).length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500 italic">No orders found under status "{adminOrderStatusFilter}".</div>
            ) : (
              allOrders
                .filter((o) => adminOrderStatusFilter === 'all' || o.orderStatus === adminOrderStatusFilter)
                .map((ord) => (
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
            ))
          )}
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

      {/* H. ENQUIRIES & MESSAGES TAB */}
      {activeTab === 'inquiries' && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-cream-dark pb-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-primary">Customer Enquiries & Contact Submissions</h3>
              <p className="text-xs text-charcoal-light mt-0.5">Manage customer inquiries received via Contact Us page & email triggers</p>
            </div>
            
            <div className="flex items-center gap-3">
              <select
                value={inquiryStatusFilter}
                onChange={(e) => setInquiryStatusFilter(e.target.value)}
                className="rounded border border-cream-dark px-3 py-1.5 text-xs text-charcoal font-semibold bg-white focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="contacted">Contacted</option>
                <option value="resolved">Resolved</option>
              </select>

              <button
                onClick={fetchInquiries}
                className="flex items-center gap-1.5 rounded bg-cream-dark hover:bg-cream-dark/80 px-3 py-1.5 text-xs font-bold text-charcoal transition-colors"
              >
                <RefreshCw size={13} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {inquiriesLoading ? (
            <div className="py-12 text-center text-xs text-charcoal-light flex items-center justify-center gap-2">
              <Loader size={16} className="animate-spin text-accent" />
              <span>Loading customer inquiries...</span>
            </div>
          ) : inquiries.length === 0 ? (
            <div className="py-12 text-center bg-white rounded-lg border border-cream-dark p-8">
              <MessageSquare size={32} className="mx-auto text-charcoal-light opacity-40 mb-2" />
              <p className="text-xs font-bold text-charcoal">No customer enquiries found</p>
              <p className="text-[11px] text-charcoal-light mt-1">Submitted messages through the Contact Us page will be listed here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-cream-dark bg-white shadow-sm">
              <table className="w-full text-left text-xs text-charcoal">
                <thead className="bg-[#F8FAFC] border-b border-cream-dark uppercase text-[10px] font-bold text-charcoal-light">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Message</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-dark">
                  {inquiries.map((inq) => (
                    <tr key={inq._id} className="hover:bg-[#F8FAFC]/60 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-gray-500 font-medium">
                        {new Date(inq.createdAt).toLocaleDateString()} <br/>
                        <span className="text-[10px]">{new Date(inq.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-charcoal">{inq.name}</div>
                        <a href={`mailto:${inq.email}`} className="text-accent hover:underline text-[11px]">{inq.email}</a>
                      </td>
                      <td className="px-4 py-3 font-medium whitespace-nowrap">
                        {inq.phone ? (
                          <a href={`tel:${inq.phone}`} className="text-gray-700 hover:text-accent">{inq.phone}</a>
                        ) : (
                          <span className="text-gray-400 italic">N/A</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-primary max-w-xs truncate">
                        {inq.subject}
                      </td>
                      <td className="px-4 py-3 max-w-md">
                        <p className="line-clamp-2 text-gray-600 leading-snug">{inq.message}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider ${
                            inq.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : inq.status === 'contacted'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {inq.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <select
                            value={inq.status}
                            onChange={(e) => handleUpdateInquiryStatus(inq._id, e.target.value)}
                            className="rounded border border-cream-dark text-[11px] px-2 py-1 bg-white font-medium focus:outline-none"
                          >
                            <option value="pending">Pending</option>
                            <option value="contacted">Contacted</option>
                            <option value="resolved">Resolved</option>
                          </select>

                          <button
                            onClick={() => handleDeleteInquiry(inq._id)}
                            className="text-red-500 hover:text-red-700 p-1 transition-colors"
                            title="Delete Inquiry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
