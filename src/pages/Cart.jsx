import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Trash2, ShoppingBag, ArrowRight, Tag, Percent } from 'lucide-react';
import { useGlobal } from '../context/GlobalContext';
import api from '../services/api';
import {
  setCartSuccess,
  setCartFailure,
  setCartLoading,
  updateGuestQty,
  removeGuestItem,
} from '../redux/cartSlice';

export default function Cart() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { refreshCart } = useGlobal();

  const { items, couponCode, discount, loading, isGuestCart } = useSelector((state) => state.cart);
  const { isAuthenticated } = useSelector((state) => state.auth);

  const [couponInput, setCouponInput] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  const defaultImage = 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=500';

  const handleQtyChange = async (productId, newQty, currentStock) => {
    if (newQty < 1) return;
    if (newQty > currentStock) {
      alert(`Only ${currentStock} units available in stock.`);
      return;
    }

    if (isAuthenticated) {
      try {
        dispatch(setCartLoading());
        const res = await api.put('/cart', { productId, quantity: newQty });
        dispatch(setCartSuccess(res.data.data));
      } catch (err) {
        dispatch(setCartFailure(err.response?.data?.message || 'Failed to update quantity'));
      }
    } else {
      dispatch(updateGuestQty({ productId, quantity: newQty }));
    }
  };

  const handleRemove = async (productId) => {
    if (isAuthenticated) {
      try {
        dispatch(setCartLoading());
        const res = await api.delete(`/cart/${productId}`);
        dispatch(setCartSuccess(res.data.data));
      } catch (err) {
        dispatch(setCartFailure(err.response?.data?.message || 'Failed to remove item'));
      }
    } else {
      dispatch(removeGuestItem(productId));
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponSuccess('');
    setCouponError('');

    if (!couponInput.trim()) return;

    if (!isAuthenticated) {
      setCouponError('Please log in or register to use coupon discount codes.');
      return;
    }

    try {
      setCouponLoading(true);
      const res = await api.post('/coupons/apply', { code: couponInput.trim() });
      dispatch(setCartSuccess(res.data.data));
      setCouponSuccess(`Coupon ${couponInput.trim().toUpperCase()} applied successfully!`);
      setCouponInput('');
    } catch (err) {
      setCouponError(err.response?.data?.message || 'Invalid or expired coupon');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      setCouponLoading(true);
      const res = await api.post('/coupons/remove');
      dispatch(setCartSuccess(res.data.data));
      setCouponSuccess('');
    } catch (err) {
      console.error(err);
    } finally {
      setCouponLoading(false);
    }
  };

  // Calculations
  let subtotal = 0;
  items.forEach((item) => {
    if (item.product) {
      const price = item.product.salePrice && item.product.salePrice < item.product.price
        ? item.product.salePrice
        : item.product.price;
      subtotal += price * item.quantity;
    }
  });

  const couponDiscount = discount || 0;
  const taxableAmount = Math.max(0, subtotal - couponDiscount);
  const taxAmount = Math.round(taxableAmount * 0.18 * 100) / 100; // 18% GST
  const shippingCharges = taxableAmount === 0 ? 0 : taxableAmount > 20000 ? 0 : 500;
  const finalTotal = Math.round((taxableAmount + taxAmount + shippingCharges) * 100) / 100;

  if (items.length === 0) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center text-center gap-4">
        <div className="rounded-full bg-cream-dark p-6 text-charcoal-light">
          <ShoppingBag size={48} />
        </div>
        <h2 className="font-serif text-lg sm:text-xl font-bold text-charcoal">Your shopping cart is empty</h2>
        <p className="text-xs text-charcoal-light max-w-xs">Fill it with premium walnut desks, ergonomic chairs, and Chesterfield sofas.</p>
        <Link
          to="/shop"
          className="rounded bg-primary hover:bg-primary-dark text-cream-light py-2.5 px-6 text-xs font-bold transition-all shadow"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-2xl font-extrabold text-charcoal">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Cart items table (8 columns) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="rounded-lg border border-cream-dark bg-white overflow-hidden shadow-sm">
            
            {/* Headers (desktop) */}
            <div className="hidden sm:grid grid-cols-12 gap-4 bg-cream-light p-4 text-[10px] font-bold uppercase tracking-wider text-charcoal-light border-b border-cream-dark">
              <span className="col-span-6">Product Details</span>
              <span className="col-span-2 text-right">Price</span>
              <span className="col-span-2 text-center">Quantity</span>
              <span className="col-span-2 text-right">Total</span>
            </div>

            <div className="flex flex-col">
              {items.map((item) => {
                if (!item.product) return null;
                const { _id, name, slug, sku, price, salePrice, images, quantity: stock } = item.product;
                const activePrice = salePrice && salePrice < price ? salePrice : price;
                const imgUrl = images[0]?.secure_url || defaultImage;

                return (
                  <div
                    key={_id}
                    className="grid grid-cols-12 gap-4 p-4 border-b border-cream-dark items-center text-charcoal"
                  >
                    
                    {/* Details Column */}
                    <div className="col-span-12 sm:col-span-6 flex gap-3 items-center">
                      <img src={imgUrl} alt={name} className="h-16 w-16 object-cover rounded border border-cream-dark" />
                      <div className="overflow-hidden">
                        <Link to={`/product/${slug}`} className="font-serif text-sm font-bold truncate hover:text-primary transition-colors block">
                          {name}
                        </Link>
                        <span className="text-[10px] text-charcoal-light uppercase block mt-0.5">{sku}</span>
                        <button
                          onClick={() => handleRemove(_id)}
                          className="flex items-center gap-1 text-[10px] text-red-500 font-semibold mt-2 hover:text-red-700 transition-colors"
                        >
                          <Trash2 size={11} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>

                    {/* Price Column */}
                    <div className="col-span-4 sm:col-span-2 sm:text-right flex sm:flex-col items-center sm:items-end gap-1.5 sm:gap-0">
                      <span className="text-[10px] text-charcoal-light sm:hidden">Price:</span>
                      <span className="text-xs font-bold">INR {activePrice}</span>
                    </div>

                    {/* Quantity controls */}
                    <div className="col-span-4 sm:col-span-2 flex items-center justify-center">
                      <div className="flex items-center border border-cream-dark rounded bg-cream-light h-8">
                        <button
                          onClick={() => handleQtyChange(_id, item.quantity - 1, stock)}
                          className="px-2 text-charcoal hover:text-primary font-bold h-full"
                        >
                          -
                        </button>
                        <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                        <button
                          onClick={() => handleQtyChange(_id, item.quantity + 1, stock)}
                          className="px-2 text-charcoal hover:text-primary font-bold h-full"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Subtotal Column */}
                    <div className="col-span-4 sm:col-span-2 text-right flex sm:flex-col items-center justify-end sm:items-end gap-1.5 sm:gap-0">
                      <span className="text-[10px] text-charcoal-light sm:hidden">Total:</span>
                      <span className="text-xs font-bold text-primary">
                        INR {(activePrice * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Order summary & coupon (4 columns) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Coupon Form */}
          <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-3">
            <h3 className="font-serif text-sm font-bold text-primary flex items-center gap-1.5">
              <Tag size={15} />
              <span>Promo Coupon</span>
            </h3>

            {couponCode ? (
              <div className="rounded border border-accent/30 bg-accent/5 p-3 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-charcoal block uppercase">{couponCode}</span>
                  <span className="text-[10px] text-emerald-600 font-semibold block mt-0.5">Applied discount: INR {discount}</span>
                </div>
                <button
                  onClick={handleRemoveCoupon}
                  disabled={couponLoading}
                  className="text-[10px] text-red-500 font-bold hover:text-red-700 underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter code (e.g. SAVE10)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  className="w-full rounded border border-cream-dark bg-cream-light py-2 px-3 text-xs focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={couponLoading}
                  className="rounded bg-primary hover:bg-primary-dark text-cream-light py-2 px-4 text-xs font-bold transition-all shadow"
                >
                  Apply
                </button>
              </form>
            )}

            {couponSuccess && <p className="text-[10px] text-emerald-600 font-bold mt-1">{couponSuccess}</p>}
            {couponError && <p className="text-[10px] text-red-500 font-bold mt-1">{couponError}</p>}
          </div>

          {/* Order Summary Calculations */}
          <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary">Order Summary</h3>

            <div className="flex flex-col gap-2.5 text-xs text-charcoal border-b border-cream-dark pb-4">
              <div className="flex justify-between">
                <span className="text-charcoal-light">Subtotal</span>
                <span>INR {subtotal.toFixed(2)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Discount</span>
                  <span>- INR {couponDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-charcoal-light">GST Tax (18%)</span>
                <span>INR {taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal-light">Shipping Fee</span>
                <span>{shippingCharges === 0 ? 'FREE' : `INR ${shippingCharges.toFixed(2)}`}</span>
              </div>
            </div>

            <div className="flex justify-between items-baseline">
              <span className="font-serif text-sm font-bold text-primary">Order Total</span>
              <span className="text-base font-extrabold text-primary">INR {finalTotal.toFixed(2)}</span>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="mt-2 w-full rounded bg-primary hover:bg-primary-dark text-cream-light py-3 text-xs font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 shadow"
            >
              <span>Proceed To Checkout</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
