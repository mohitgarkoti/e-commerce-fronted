import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { ShoppingCart, Heart, Send, CheckCircle2, ChevronRight, Info } from 'lucide-react';
import { useGlobal } from '../context/GlobalContext';
import Ratings from '../components/Ratings';
import ProductCard from '../components/ProductCard';
import api from '../services/api';
import { addGuestItem } from '../redux/cartSlice';

export default function ProductDetails() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { refreshCart } = useGlobal();
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  
  // Reviews & Related State
  const [reviews, setReviews] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  // Review Form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');

  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [inWishlist, setInWishlist] = useState(false);

  const defaultImage = 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=500';

  const checkWishlistState = (productId) => {
    if (isAuthenticated) {
      api.get('/wishlist')
        .then((res) => {
          const list = res.data.data.products || [];
          setInWishlist(list.some((p) => p._id === productId));
        })
        .catch((err) => console.error(err));
    } else {
      const local = localStorage.getItem('garkoti_guest_wishlist');
      const list = local ? JSON.parse(local) : [];
      setInWishlist(list.includes(productId));
    }
  };

  const fetchProductDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/products/${idOrSlug}`);
      const prod = res.data.data;
      setProduct(prod);
      
      const mainImg = prod.images[0]?.secure_url || defaultImage;
      setActiveImage(mainImg);

      // Check wishlist
      checkWishlistState(prod._id);

      // Save to Recently Viewed
      saveRecentlyViewed(prod);

      // Fetch Reviews & Related Products
      const [reviewsRes, relatedRes] = await Promise.all([
        api.get(`/reviews/product/${prod._id}`),
        api.get(`/products?category=${prod.category?._id}&limit=5`),
      ]);

      setReviews(reviewsRes.data.data);
      
      // Filter out the current product from related list
      const relatedFiltered = relatedRes.data.data.products.filter((p) => p._id !== prod._id).slice(0, 4);
      setRelatedProducts(relatedFiltered);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const saveRecentlyViewed = (prod) => {
    const local = localStorage.getItem('garkoti_recently_viewed');
    let list = local ? JSON.parse(local) : [];

    // Filter duplicates
    list = list.filter((item) => item._id !== prod._id);
    list.unshift({
      _id: prod._id,
      name: prod.name,
      slug: prod.slug,
      sku: prod.sku,
      price: prod.price,
      salePrice: prod.salePrice,
      images: prod.images,
      ratings: prod.ratings,
      stockStatus: prod.stockStatus,
    });

    // Limit to 4 items
    const truncated = list.slice(0, 4);
    setRecentlyViewed(truncated);
    localStorage.setItem('garkoti_recently_viewed', JSON.stringify(truncated));
  };

  useEffect(() => {
    fetchProductDetails();
  }, [idOrSlug, isAuthenticated]);

  const handleWishlistToggle = async () => {
    if (!product || wishlistLoading) return;
    setWishlistLoading(true);

    if (isAuthenticated) {
      try {
        if (inWishlist) {
          await api.delete(`/wishlist/${product._id}`);
          setInWishlist(false);
        } else {
          await api.post('/wishlist', { productId: product._id });
          setInWishlist(true);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setWishlistLoading(false);
      }
    } else {
      const local = localStorage.getItem('garkoti_guest_wishlist');
      let list = local ? JSON.parse(local) : [];
      if (inWishlist) {
        list = list.filter((id) => id !== product._id);
        setInWishlist(false);
      } else {
        list.push(product._id);
        setInWishlist(true);
      }
      localStorage.setItem('garkoti_guest_wishlist', JSON.stringify(list));
      setWishlistLoading(false);
    }
  };

  const handleAddToCart = async (isBuyNow = false) => {
    if (!product || product.stockStatus === 'out_of_stock') return;

    if (isAuthenticated) {
      try {
        await api.post('/cart', { productId: product._id, quantity });
        await refreshCart();
        if (isBuyNow) {
          navigate('/checkout');
        } else {
          alert('Product added to cart!');
        }
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to add product to cart');
      }
    } else {
      dispatch(addGuestItem({ product, quantity }));
      if (isBuyNow) {
        navigate('/checkout');
      } else {
        alert('Product added to guest cart!');
      }
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewSuccess('');
    setReviewError('');

    if (!reviewComment.trim()) {
      setReviewError('Review comment cannot be empty.');
      return;
    }

    try {
      const res = await api.post('/reviews', {
        productId: product._id,
        rating: reviewRating,
        comment: reviewComment,
      });

      setReviewSuccess('Thank you! Review submitted successfully.');
      setReviewComment('');
      
      // Refresh reviews
      const updatedReviews = await api.get(`/reviews/product/${product._id}`);
      setReviews(updatedReviews.data.data);
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Failed to post review. You can only review purchased products.');
    }
  };

  if (loading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex h-[300px] flex-col items-center justify-center text-center">
        <h4 className="font-serif text-lg font-bold text-charcoal">Product Not Found</h4>
        <Link to="/shop" className="mt-2 text-xs text-primary underline">Back to Catalog</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-12 pb-12">
      
      {/* 1. BREADCRUMBS */}
      <nav className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-charcoal-light tracking-wide">
        <Link to="/" className="hover:text-primary">Home</Link>
        <ChevronRight size={10} />
        <Link to={`/shop?category=${product.category?.slug}`} className="hover:text-primary">{product.category?.name}</Link>
        <ChevronRight size={10} />
        <span className="text-primary">{product.name}</span>
      </nav>

      {/* 2. PRODUCT VIEW */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12">
        
        {/* Left: Images Column (5 columns) */}
        <div className="md:col-span-5 flex flex-col gap-4">
          <div className="relative aspect-square overflow-hidden rounded-lg border border-cream-dark bg-white group cursor-crosshair">
            <img
              src={activeImage}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-130 origin-center"
            />
          </div>

          {/* Thumbnail strip */}
          {product.images?.length > 1 && (
            <div className="flex gap-3 overflow-x-auto">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(img.secure_url)}
                  className={`relative h-16 w-16 overflow-hidden rounded border bg-white shrink-0 ${
                    activeImage === img.secure_url ? 'border-primary ring-1 ring-primary' : 'border-cream-dark'
                  }`}
                >
                  <img src={img.secure_url} alt="thumbnail" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info (7 columns) */}
        <div className="md:col-span-7 flex flex-col gap-5">
          <div>
            <span className="text-xs uppercase font-semibold text-charcoal-light tracking-widest">{product.sku}</span>
            <h1 className="font-serif text-2xl md:text-3xl font-extrabold text-charcoal mt-1">{product.name}</h1>
            
            <div className="mt-2 flex items-center gap-2">
              <Ratings rating={product.ratings} size={15} />
              <span className="text-xs text-charcoal-light">({reviews.length} Customer Reviews)</span>
            </div>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            {product.salePrice ? (
              <>
                <span className="text-2xl font-extrabold text-primary">INR {product.salePrice}</span>
                <span className="text-sm text-charcoal-light line-through">INR {product.price}</span>
              </>
            ) : (
              <span className="text-2xl font-extrabold text-primary">INR {product.price}</span>
            )}
          </div>

          <p className="text-xs text-charcoal-light leading-relaxed border-t border-cream-dark pt-3">
            {product.shortDescription}
          </p>

          {/* Availability Status */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-charcoal-light font-medium">Availability:</span>
            {product.stockStatus === 'out_of_stock' || product.quantity <= 0 ? (
              <span className="text-red-600 font-extrabold uppercase tracking-wide">Out of Stock</span>
            ) : (
              <span className="text-emerald-600 font-extrabold uppercase tracking-wide">
                {product.stockStatus === 'low_stock' ? `Low Stock (Only ${product.quantity} left)` : 'In Stock'}
              </span>
            )}
          </div>

          {/* Quantity selector and Cart controls */}
          {product.stockStatus === 'out_of_stock' || product.quantity <= 0 ? (
            <div className="flex flex-col gap-3 border-t border-cream-dark pt-4 max-w-md">
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center">
                <span className="text-xs font-extrabold text-red-700 uppercase tracking-wider block">Currently Out of Stock</span>
                <p className="text-[11px] text-red-600 mt-1 font-medium">This product is out of stock. You can add it to your wishlist to receive updates when it's back in stock!</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  disabled
                  className="flex h-11 flex-1 items-center justify-center rounded bg-slate-200 text-slate-500 text-xs font-bold cursor-not-allowed uppercase tracking-wider"
                >
                  Out of Stock
                </button>
                <button
                  onClick={handleWishlistToggle}
                  className="flex h-11 w-11 items-center justify-center rounded border border-cream-dark hover:bg-cream-light transition-colors"
                  title="Add to Wishlist"
                >
                  <Heart size={18} fill={inWishlist ? '#4F46E5' : 'none'} stroke={inWishlist ? '#4F46E5' : '#0f172a'} />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4 border-t border-cream-dark pt-4">
              <div className="flex items-center border border-cream-dark rounded bg-cream-light h-11">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 text-charcoal hover:text-primary font-bold h-full"
                >
                  -
                </button>
                <span className="px-4 text-xs font-bold text-charcoal">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(product.quantity, q + 1))}
                  className="px-3 text-charcoal hover:text-primary font-bold h-full"
                >
                  +
                </button>
              </div>

              <button
                onClick={() => handleAddToCart(false)}
                className="flex h-11 items-center justify-center gap-1.5 rounded bg-cream hover:bg-cream-dark border border-primary px-6 text-xs font-bold text-primary transition-all active:scale-95"
              >
                <ShoppingCart size={16} />
                <span>Add To Cart</span>
              </button>

              <button
                onClick={() => handleAddToCart(true)}
                className="flex h-11 items-center justify-center rounded bg-primary hover:bg-primary-dark px-8 text-xs font-bold text-cream-light transition-all active:scale-95 shadow"
              >
                Buy Now
              </button>

              <button
                onClick={handleWishlistToggle}
                className="flex h-11 w-11 items-center justify-center rounded border border-cream-dark hover:bg-cream-light transition-colors"
                title="Add to Wishlist"
              >
                <Heart size={18} fill={inWishlist ? '#4F46E5' : 'none'} stroke={inWishlist ? '#4F46E5' : '#0f172a'} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3. PRODUCT SPECIFICATIONS */}
      <section className="border-t border-cream-dark pt-8">
        <h3 className="font-serif text-lg font-bold text-primary mb-4">Specifications</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-charcoal border border-cream-dark rounded-lg overflow-hidden">
          <div className="flex justify-between p-3 border-b md:border-r border-cream-dark">
            <span className="font-bold text-charcoal-light uppercase">Material</span>
            <span>{product.material || 'Premium Grade'}</span>
          </div>
          <div className="flex justify-between p-3 border-b border-cream-dark">
            <span className="font-bold text-charcoal-light uppercase">Brand</span>
            <span>{product.brand || 'Garkoti Prime'}</span>
          </div>
          <div className="flex justify-between p-3 border-b md:border-r border-cream-dark md:border-b-0">
            <span className="font-bold text-charcoal-light uppercase">Color</span>
            <span>{product.color || 'As Shown'}</span>
          </div>
          <div className="flex justify-between p-3 border-b md:border-b-0 border-cream-dark">
            <span className="font-bold text-charcoal-light uppercase">Dimensions</span>
            <span>
              {product.dimensions?.length}L x {product.dimensions?.width}W x {product.dimensions?.height}H cm
            </span>
          </div>
        </div>
      </section>

      {/* 4. DETAILS FULL DESCRIPTION */}
      <section className="flex flex-col gap-3">
        <h3 className="font-serif text-lg font-bold text-primary">Full Description</h3>
        <p className="text-xs text-charcoal-light leading-relaxed whitespace-pre-line">
          {product.fullDescription}
        </p>
      </section>

      {/* 5. CUSTOMER REVIEWS */}
      <section className="border-t border-cream-dark pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Show reviews lists (8 columns) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <h3 className="font-serif text-lg font-bold text-primary">Customer Reviews</h3>
          
          {reviews.length === 0 ? (
            <p className="text-xs text-charcoal-light italic">No reviews yet. Be the first to share your experience!</p>
          ) : (
            <div className="flex flex-col gap-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="border-b border-cream-dark pb-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-charcoal">{rev.user?.name}</span>
                      {rev.verifiedPurchase && (
                        <span className="flex items-center gap-0.5 text-[9px] font-bold text-emerald-600 uppercase">
                          <CheckCircle2 size={10} className="fill-current text-white" />
                          <span>Verified Purchase</span>
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-charcoal-light">{new Date(rev.createdAt).toLocaleDateString()}</span>
                  </div>
                  <Ratings rating={rev.rating} size={12} />
                  <p className="text-xs text-charcoal-light leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Submit review form (5 columns) */}
        <div className="lg:col-span-5 bg-cream-dark/35 border border-cream-dark rounded-lg p-6 flex flex-col gap-4">
          <h4 className="font-serif text-sm font-bold text-primary">Write a Review</h4>
          {isAuthenticated ? (
            <form onSubmit={handleReviewSubmit} className="flex flex-col gap-4">
              {reviewSuccess && <p className="text-xs text-emerald-600 font-bold">{reviewSuccess}</p>}
              {reviewError && <p className="text-xs text-red-600 font-bold">{reviewError}</p>}
              
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-charcoal-light uppercase">Rating</label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="rounded border border-cream-dark bg-white p-2 text-xs focus:outline-none"
                >
                  <option value={5}>5 Stars (Excellent)</option>
                  <option value={4}>4 Stars (Very Good)</option>
                  <option value={3}>3 Stars (Average)</option>
                  <option value={2}>2 Stars (Poor)</option>
                  <option value={1}>1 Star (Unusable)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-charcoal-light uppercase">Comments</label>
                <textarea
                  rows={4}
                  placeholder="Share details of your product and service experience..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="rounded border border-cream-dark bg-white p-2 text-xs focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="rounded bg-primary hover:bg-primary-dark text-cream-light py-2 px-4 text-xs font-bold transition-all shadow flex items-center justify-center gap-1.5"
              >
                <Send size={13} />
                <span>Submit Review</span>
              </button>
            </form>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-4 border border-dashed border-cream-dark rounded">
              <Info size={24} className="text-charcoal-light" />
              <p className="text-xs text-charcoal-light mt-2 max-w-[200px]">You must be logged in to leave a product review.</p>
              <Link to="/login" className="mt-3 rounded bg-primary text-cream-light py-1.5 px-4 text-[10px] font-bold uppercase tracking-wider">
                Log In
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 6. RELATED PRODUCTS */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-cream-dark pt-8 flex flex-col gap-6">
          <div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-primary">Related Collections</h3>
            <p className="text-xs text-charcoal-light mt-0.5">Explore similar products in this category</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 7. RECENTLY VIEWED PRODUCTS */}
      {recentlyViewed.length > 0 && (
        <section className="border-t border-cream-dark pt-8 flex flex-col gap-6">
          <div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-primary">Recently Viewed</h3>
            <p className="text-xs text-charcoal-light mt-0.5">Your recently explored products catalog</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {recentlyViewed.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
