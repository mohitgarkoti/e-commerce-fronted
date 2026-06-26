import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Heart, Trash2, ShoppingCart, ShoppingBag, Loader, ArrowRight } from 'lucide-react';
import { useGlobal } from '../context/GlobalContext';
import { addGuestItem } from '../redux/cartSlice';
import api from '../services/api';

export default function Wishlist() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { refreshCart } = useGlobal();

  const { isAuthenticated } = useSelector((state) => state.auth);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const defaultImage = 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=500';

  const loadWishlist = async () => {
    try {
      setLoading(true);
      setError('');
      if (isAuthenticated) {
        // Authenticated user wishlist
        const res = await api.get('/wishlist');
        setProducts(res.data.data.products || []);
      } else {
        // Guest user wishlist using IDs stored in localStorage
        const local = localStorage.getItem('garkoti_guest_wishlist');
        const ids = local ? JSON.parse(local) : [];
        if (ids.length === 0) {
          setProducts([]);
        } else {
          // Fetch product details for each ID in parallel
          const fetchPromises = ids.map(async (id) => {
            try {
              const res = await api.get(`/products/${id}`);
              return res.data.data; // Product object
            } catch (err) {
              console.error(`Failed to fetch product ${id}`, err);
              return null; // Return null so we can filter it out
            }
          });
          const fetched = await Promise.all(fetchPromises);
          setProducts(fetched.filter((p) => p !== null));
        }
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load wishlist items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, [isAuthenticated]);

  const handleRemove = async (productId) => {
    try {
      if (isAuthenticated) {
        await api.delete(`/wishlist/${productId}`);
        setProducts((prev) => prev.filter((p) => p._id !== productId));
      } else {
        const local = localStorage.getItem('garkoti_guest_wishlist');
        let ids = local ? JSON.parse(local) : [];
        ids = ids.filter((id) => id !== productId);
        localStorage.setItem('garkoti_guest_wishlist', JSON.stringify(ids));
        setProducts((prev) => prev.filter((p) => p._id !== productId));
      }
    } catch (err) {
      console.error(err);
      alert('Failed to remove item from wishlist.');
    }
  };

  const handleAddToCart = async (product) => {
    if (product.stockStatus === 'out_of_stock') return;

    if (isAuthenticated) {
      try {
        await api.post('/cart', { productId: product._id, quantity: 1 });
        await refreshCart();
        alert('Added to cart successfully!');
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to add item to cart');
      }
    } else {
      dispatch(addGuestItem({ product, quantity: 1 }));
      alert('Added to guest cart!');
    }
  };

  if (loading) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center">
        <Loader className="animate-spin text-primary" size={40} />
        <p className="text-xs text-charcoal-light mt-2 font-medium">Loading your wishlist...</p>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center text-center gap-4">
        <div className="rounded-full bg-cream-dark p-6 text-charcoal-light">
          <Heart size={48} />
        </div>
        <h2 className="font-serif text-lg sm:text-xl font-bold text-charcoal">Your Wishlist is empty</h2>
        <p className="text-xs text-charcoal-light max-w-xs">
          Explore our collection and add your favorite products to your wishlist.
        </p>
        <Link
          to="/shop"
          className="rounded bg-primary hover:bg-primary-dark text-cream-light py-2.5 px-6 text-xs font-bold transition-all shadow"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <Heart size={24} className="text-accent fill-current" />
        <h1 className="font-serif text-2xl font-extrabold text-charcoal">My Wishlist</h1>
      </div>

      {error && <p className="text-xs text-red-600 font-bold">{error}</p>}

      <div className="rounded-lg border border-cream-dark bg-white overflow-hidden shadow-sm">
        {/* Desktop Headers */}
        <div className="hidden sm:grid grid-cols-12 gap-4 bg-cream-light p-4 text-[10px] font-bold uppercase tracking-wider text-charcoal-light border-b border-cream-dark">
          <span className="col-span-6">Product Details</span>
          <span className="col-span-2 text-right">Price</span>
          <span className="col-span-2 text-center">Stock Status</span>
          <span className="col-span-2 text-right">Actions</span>
        </div>

        <div className="flex flex-col">
          {products.map((product) => {
            const { _id, name, slug, sku, price, salePrice, images, stockStatus } = product;
            const activePrice = salePrice && salePrice < price ? salePrice : price;
            const imgUrl = images[0]?.secure_url || defaultImage;

            return (
              <div
                key={_id}
                className="grid grid-cols-12 gap-4 p-4 border-b border-cream-dark items-center text-charcoal"
              >
                {/* Details Column */}
                <div className="col-span-12 sm:col-span-6 flex gap-3 items-center">
                  <img
                    src={imgUrl}
                    alt={name}
                    className="h-16 w-16 object-cover rounded border border-cream-dark cursor-pointer"
                    onClick={() => navigate(`/product/${slug}`)}
                  />
                  <div className="overflow-hidden">
                    <Link
                      to={`/product/${slug}`}
                      className="font-serif text-sm font-bold truncate hover:text-primary transition-colors block"
                    >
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

                {/* Stock Status Column */}
                <div className="col-span-4 sm:col-span-2 text-center flex sm:flex-col items-center justify-center">
                  <span className="text-[10px] text-charcoal-light sm:hidden mr-1">Status:</span>
                  {stockStatus === 'out_of_stock' ? (
                    <span className="rounded bg-red-100 text-red-600 px-2.5 py-0.5 text-[9px] font-bold uppercase">
                      Out of stock
                    </span>
                  ) : stockStatus === 'low_stock' ? (
                    <span className="rounded bg-amber-100 text-amber-600 px-2.5 py-0.5 text-[9px] font-bold uppercase">
                      Low Stock
                    </span>
                  ) : (
                    <span className="rounded bg-emerald-100 text-emerald-600 px-2.5 py-0.5 text-[9px] font-bold uppercase">
                      In Stock
                    </span>
                  )}
                </div>

                {/* Action Buttons Column */}
                <div className="col-span-4 sm:col-span-2 text-right flex justify-end gap-2 items-center">
                  <button
                    onClick={() => handleAddToCart(product)}
                    disabled={stockStatus === 'out_of_stock'}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-bold transition-all shadow-sm ${
                      stockStatus === 'out_of_stock'
                        ? 'bg-cream-dark text-charcoal-light cursor-not-allowed'
                        : 'bg-primary text-cream-light hover:bg-primary-dark active:scale-95'
                    }`}
                  >
                    <ShoppingCart size={12} />
                    <span className="hidden md:inline">Add to Cart</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
