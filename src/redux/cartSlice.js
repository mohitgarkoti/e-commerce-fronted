import { createSlice } from '@reduxjs/toolkit';

// Retrieve guest cart from localStorage
const getLocalGuestCart = () => {
  const cart = localStorage.getItem('garkoti_guest_cart');
  return cart ? JSON.parse(cart) : [];
};

const initialState = {
  items: [], // Array of { product: { _id, name, price, images, stockStatus, etc }, quantity }
  couponCode: null,
  discount: 0,
  loading: false,
  error: null,
  isGuestCart: true,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setCartLoading: (state) => {
      state.loading = true;
    },
    setCartSuccess: (state, action) => {
      state.loading = false;
      state.items = action.payload.items || [];
      state.couponCode = action.payload.couponCode || null;
      state.discount = action.payload.discount || 0;
      state.isGuestCart = false;
      state.error = null;
    },
    setCartFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    // Guest Reducers (Local Storage Only)
    initGuestCart: (state) => {
      state.items = getLocalGuestCart();
      state.couponCode = null;
      state.discount = 0;
      state.isGuestCart = true;
    },
    addGuestItem: (state, action) => {
      const { product, quantity } = action.payload;
      const existing = state.items.find((item) => item.product._id === product._id);
      
      if (existing) {
        existing.quantity += quantity;
      } else {
        state.items.push({ product, quantity });
      }
      localStorage.setItem('garkoti_guest_cart', JSON.stringify(state.items));
      state.isGuestCart = true;
    },
    updateGuestQty: (state, action) => {
      const { productId, quantity } = action.payload;
      const item = state.items.find((item) => item.product._id === productId);
      if (item) {
        item.quantity = quantity;
        localStorage.setItem('garkoti_guest_cart', JSON.stringify(state.items));
      }
      state.isGuestCart = true;
    },
    removeGuestItem: (state, action) => {
      const productId = action.payload;
      state.items = state.items.filter((item) => item.product._id !== productId);
      localStorage.setItem('garkoti_guest_cart', JSON.stringify(state.items));
      state.isGuestCart = true;
    },
    clearGuestCart: (state) => {
      state.items = [];
      state.couponCode = null;
      state.discount = 0;
      localStorage.removeItem('garkoti_guest_cart');
      state.isGuestCart = true;
    },
  },
});

export const {
  setCartLoading,
  setCartSuccess,
  setCartFailure,
  initGuestCart,
  addGuestItem,
  updateGuestQty,
  removeGuestItem,
  clearGuestCart,
} = cartSlice.actions;

export default cartSlice.reducer;
