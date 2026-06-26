import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import Ratings from './Ratings';
import api from '../services/api';
import { useGlobal } from '../context/GlobalContext';
import { addGuestItem } from '../redux/cartSlice';

export default function ProductCard({ product }) {
  const { _id, name, slug, sku, price, salePrice, images, ratings, stockStatus } = product;

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { refreshCart } = useGlobal();
  const { isAuthenticated } = useSelector((state) => state.auth);

  const [inWishlist, setInWishlist] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const defaultImage = 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=500';
  const imgUrl = images[0]?.secure_url || defaultImage;

  // Check if item is in wishlist on mount/auth state change
  const checkWishlist = () => {
    if (isAuthenticated) {
      api.get('/wishlist')
        .then((res) => {
          const list = res.data.data.products || [];
          setInWishlist(list.some((p) => p._id === _id));
        })
        .catch((err) => console.error(err));
    } else {
      const local = localStorage.getItem('garkoti_guest_wishlist');
      const list = local ? JSON.parse(local) : [];
      setInWishlist(list.includes(_id));
    }
  };

  useEffect(() => {
    checkWishlist();
  }, [_id, isAuthenticated]);

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (wishlistLoading) return;
    setWishlistLoading(true);

    if (isAuthenticated) {
      try {
        if (inWishlist) {
          await api.delete(`/wishlist/${_id}`);
          setInWishlist(false);
        } else {
          await api.post('/wishlist', { productId: _id });
          setInWishlist(true);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setWishlistLoading(false);
      }
    } else {
      // Guest local wishlist
      const local = localStorage.getItem('garkoti_guest_wishlist');
      let list = local ? JSON.parse(local) : [];
      
      if (inWishlist) {
        list = list.filter((id) => id !== _id);
        setInWishlist(false);
      } else {
        list.push(_id);
        setInWishlist(true);
      }
      localStorage.setItem('garkoti_guest_wishlist', JSON.stringify(list));
      setWishlistLoading(false);
    }
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (stockStatus === 'out_of_stock') return;

    if (isAuthenticated) {
      try {
        await api.post('/cart', { productId: _id, quantity: 1 });
        await refreshCart();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to add item to cart');
      }
    } else {
      dispatch(addGuestItem({ product, quantity: 1 }));
      alert('Added to guest cart!');
    }
  };

  // Calculate discount percentage
  const discountPercentage = salePrice && salePrice < price
    ? Math.round(((price - salePrice) / price) * 100)
    : 0;

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-lg border border-cream-dark bg-white shadow-sm hover:shadow-md transition-all duration-300">
      
      {/* Product Image Area */}
      <div className="relative aspect-square overflow-hidden bg-cream-dark cursor-pointer" onClick={() => navigate(`/product/${slug}`)}>
        <img
          src={imgUrl}
          alt={name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Badges */}
        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1.5">
          {discountPercentage > 0 && (
            <span className="rounded bg-accent px-2 py-0.5 text-[9px] font-bold text-charcoal uppercase">
              {discountPercentage}% OFF
            </span>
          )}
          {stockStatus === 'out_of_stock' ? (
            <span className="rounded bg-red-600 px-2 py-0.5 text-[9px] font-bold text-white uppercase">
              Out of stock
            </span>
          ) : stockStatus === 'low_stock' ? (
            <span className="rounded bg-amber-500 px-2 py-0.5 text-[9px] font-bold text-charcoal uppercase">
              Low Stock
            </span>
          ) : null}
        </div>

        {/* Wishlist Floating Button */}
        <button
          onClick={handleWishlistToggle}
          disabled={wishlistLoading}
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-cream-dark shadow bg-white/80 backdrop-blur-sm transition-colors hover:bg-white`}
        >
          <Heart
            size={16}
            fill={inWishlist ? '#4F46E5' : 'none'}
            stroke={inWishlist ? '#4F46E5' : '#0f172a'}
          />
        </button>
      </div>

      {/* Product Details Content */}
      <div className="flex flex-1 flex-col p-4">
        <span className="text-[10px] uppercase tracking-wider text-charcoal-light font-medium">{sku}</span>
        
        <h4 className="mt-1 font-serif text-sm font-semibold text-charcoal truncate hover:text-primary transition-colors cursor-pointer" onClick={() => navigate(`/product/${slug}`)}>
          {name}
        </h4>

        {/* Ratings Star Row */}
        <div className="mt-1.5 flex items-center gap-1.5">
          <Ratings rating={ratings} size={13} />
          <span className="text-[10px] text-charcoal-light">({ratings || 0})</span>
        </div>

        {/* Pricing & Add to Cart Footer */}
        <div className="mt-auto pt-4 flex items-center justify-between">
          <div className="flex flex-col">
            {salePrice ? (
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-primary">INR {salePrice}</span>
                <span className="text-xs text-charcoal-light line-through">INR {price}</span>
              </div>
            ) : (
              <span className="text-sm font-extrabold text-primary">INR {price}</span>
            )}
          </div>

          <button
            onClick={handleAddToCart}
            disabled={stockStatus === 'out_of_stock'}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-all ${
              stockStatus === 'out_of_stock'
                ? 'bg-cream-dark text-charcoal-light cursor-not-allowed'
                : 'bg-primary text-cream-light hover:bg-primary-dark active:scale-90'
            }`}
            title="Add to Cart"
          >
            <ShoppingCart size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
