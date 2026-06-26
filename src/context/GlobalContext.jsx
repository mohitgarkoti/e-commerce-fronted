import React, { createContext, useContext, useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import api from '../services/api';
import { setCartSuccess, setCartFailure, initGuestCart } from '../redux/cartSlice';

const GlobalContext = createContext();

export const useGlobal = () => useContext(GlobalContext);

export const GlobalProvider = ({ children }) => {
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);

  // 1. Fetch Global Settings, Categories, and Subcategories
  const fetchGlobalData = async () => {
    try {
      setLoading(true);
      const [settingsRes, categoriesRes, subCategoriesRes] = await Promise.all([
        api.get('/settings'),
        api.get('/categories?activeOnly=true'),
        api.get('/subcategories?activeOnly=true'),
      ]);

      setSettings(settingsRes.data.data);
      setCategories(categoriesRes.data.data);
      setSubCategories(subCategoriesRes.data.data);

      // Inject SEO elements dynamically
      if (settingsRes.data.data) {
        const seo = settingsRes.data.data.seoSettings;
        if (seo) {
          document.title = seo.metaTitle || 'Garkoti E-Commerce Store';
          
          let metaDesc = document.querySelector('meta[name="description"]');
          if (!metaDesc) {
            metaDesc = document.createElement('meta');
            metaDesc.name = 'description';
            document.head.appendChild(metaDesc);
          }
          metaDesc.content = seo.metaDescription || '';
        }

        // Inject Favicon dynamically if provided
        if (settingsRes.data.data.favicon?.secure_url) {
          let faviconLink = document.querySelector('link[rel="icon"]') || document.querySelector('link[rel="shortcut icon"]');
          if (!faviconLink) {
            faviconLink = document.createElement('link');
            faviconLink.rel = 'icon';
            document.head.appendChild(faviconLink);
          }
          faviconLink.href = settingsRes.data.data.favicon.secure_url;
        }
      }
    } catch (err) {
      console.error('Failed to load global workspace data:', err);
    } finally {
      setLoading(false);
    }
  };

  // 2. Load Cart
  const loadUserCart = async () => {
    if (isAuthenticated) {
      try {
        const res = await api.get('/cart');
        dispatch(setCartSuccess(res.data.data));
      } catch (err) {
        dispatch(setCartFailure(err.response?.data?.message || 'Failed to fetch cart'));
      }
    } else {
      dispatch(initGuestCart());
    }
  };

  // 3. Merge Guest Cart to User Cart after login
  const mergeGuestCart = async () => {
    const guestCart = localStorage.getItem('garkoti_guest_cart');
    if (guestCart) {
      const items = JSON.parse(guestCart);
      if (items.length > 0) {
        try {
          for (const item of items) {
            await api.post('/cart', {
              productId: item.product._id,
              quantity: item.quantity,
            });
          }
          // Clear local guest cart
          localStorage.removeItem('garkoti_guest_cart');
        } catch (err) {
          console.error('Failed to merge guest cart items:', err);
        }
      }
    }
    // Refresh user cart
    await loadUserCart();
  };

  useEffect(() => {
    fetchGlobalData();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      mergeGuestCart();
    } else {
      loadUserCart();
    }
  }, [isAuthenticated]);

  return (
    <GlobalContext.Provider
      value={{
        categories,
        subCategories,
        settings,
        loading,
        refreshGlobalData: fetchGlobalData,
        refreshCart: loadUserCart,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};

export default GlobalProvider;
