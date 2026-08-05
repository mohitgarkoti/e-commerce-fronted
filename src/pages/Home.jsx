import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Flame, ShieldCheck, Truck, RotateCcw, Award, PlayCircle, Sparkles } from 'lucide-react';
import { useGlobal } from '../context/GlobalContext';
import ProductCard from '../components/ProductCard';
import CountDownTimer from '../components/CountDownTimer';
import api from '../services/api';

export default function Home() {
  const { categories, settings } = useGlobal();
  const navigate = useNavigate();

  const [heroBanners, setHeroBanners] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [bestSellers, setBestSellers] = useState([]);
  const [trending, setTrending] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [flashSaleProduct, setFlashSaleProduct] = useState(null);

  const fetchHomeData = async () => {
    try {
      const [bannersRes, bestRes, trendRes, newRes] = await Promise.all([
        api.get('/banners?type=hero'),
        api.get('/products?isBestSeller=true&limit=8'),
        api.get('/products?isTrending=true&limit=8'),
        api.get('/products?limit=8'),
      ]);

      setHeroBanners(bannersRes.data.data);
      setBestSellers(bestRes.data.data.products);
      setTrending(trendRes.data.data.products);
      setNewArrivals(newRes.data.data.products);

      // Select first sale product as flash sale
      const allProducts = newRes.data.data.products;
      const saleItem = allProducts.find((p) => p.salePrice && p.salePrice < p.price);
      if (saleItem) {
        setFlashSaleProduct(saleItem);
      } else if (allProducts.length > 0) {
        setFlashSaleProduct(allProducts[0]);
      }
    } catch (err) {
      console.error('Failed to load home page products:', err);
    }
  };

  useEffect(() => {
    fetchHomeData();
  }, []);

  // Slide interval rotation
  useEffect(() => {
    if (heroBanners.length > 1) {
      const timer = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % heroBanners.length);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [heroBanners]);

  const defaultHeroBanners = [
    {
      title: 'Upgrade Your Lifestyle',
      subtitle: 'Latest Electronics, Premium Fashion & Daily Essentials',
      image: { secure_url: '/hero_banner_lifestyle.png' },
      link: '/shop',
    }
  ];

  const bannersToRender = heroBanners.length > 0 ? heroBanners : defaultHeroBanners;

  return (
    <div className="flex flex-col gap-12 pb-12">
      {/* 1. HERO SLIDER */}
      <section className="relative min-h-[420px] sm:min-h-[450px] md:h-[480px] lg:h-[520px] xl:h-[560px] w-full overflow-hidden rounded-2xl bg-gradient-to-r from-[#EAF3FF] via-[#F4F8FE] to-[#EAF3FF] border border-blue-100/60 shadow-sm">
        {bannersToRender.map((banner, index) => (
          <div
            key={index}
            className={`absolute inset-0 h-full w-full flex flex-col md:flex-row items-center justify-between px-6 sm:px-12 md:px-20 py-8 gap-6 md:gap-8 transition-all duration-700 ${
              index === currentSlide ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none invisible'
            }`}
          >
            {/* Left Side Content */}
            <div className="w-full md:w-1/2 flex flex-col items-center md:items-start text-center md:text-left z-10 max-w-xl">
              <span className="rounded-full bg-blue-100/80 border border-blue-200/50 text-accent text-[10px] font-bold px-3.5 py-1.5 uppercase tracking-wider mb-3">
                Limited Time Offer
              </span>
              <h2 className="font-sans text-2xl sm:text-4xl md:text-5xl font-extrabold text-[#0B1528] leading-tight tracking-tight">
                {banner.title}
              </h2>
              <p className="mt-3 text-xs sm:text-sm md:text-base text-gray-500 font-medium leading-relaxed max-w-md">
                {banner.subtitle}
              </p>
              <div className="mt-5 md:mt-8">
                <Link
                  to={banner.link || '/shop'}
                  className="rounded bg-accent hover:bg-accent-dark text-white px-6 py-3 text-xs font-bold transition-all shadow-md hover:shadow-lg flex items-center gap-2"
                >
                  <span>Shop Now</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            {/* Right Side Showcase Image */}
            <div className="w-full md:w-1/2 h-[180px] sm:h-[220px] md:h-full flex items-center justify-center z-10 relative">
              <img
                src={banner.image?.secure_url || '/hero_banner_lifestyle.png'}
                alt={banner.title}
                className="max-h-full max-w-full object-contain rounded-lg"
              />
            </div>
          </div>
        ))}

        {/* Decorative banner dots matching screenshot */}
        {bannersToRender.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
            {bannersToRender.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentSlide(i)}
                className={`h-2 w-2 rounded-full transition-all ${
                  i === currentSlide ? 'bg-accent w-5' : 'bg-accent/30'
                }`}
              />
            ))}
          </div>
        )}
      </section>

      {/* 2. VALUE PROPS / TRUST BADGES */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 bg-white py-6 px-8 rounded-xl border border-cream-dark shadow-sm -mt-6 mx-4 z-20 relative">
        <div className="flex items-center gap-3 justify-center sm:justify-start">
          <div className="text-accent shrink-0 p-2.5 bg-blue-50 rounded-full">
            <Truck size={20} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-charcoal">Free Delivery</h4>
            <p className="text-[10px] text-charcoal-light">On orders above ₹499</p>
          </div>
        </div>
        <div className="flex items-center gap-3 justify-center border-y sm:border-y-0 sm:border-x border-cream-dark py-4 sm:py-0 px-0 sm:px-6">
          <div className="text-accent shrink-0 p-2.5 bg-blue-50 rounded-full">
            <RotateCcw size={20} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-charcoal">Easy Returns</h4>
            <p className="text-[10px] text-charcoal-light">7 days return policy</p>
          </div>
        </div>
        <div className="flex items-center gap-3 justify-center sm:justify-start">
          <div className="text-accent shrink-0 p-2.5 bg-blue-50 rounded-full">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-charcoal">Secure Payment</h4>
            <p className="text-[10px] text-charcoal-light">100% secure checkout</p>
          </div>
        </div>
      </section>

      {/* 3. DYNAMIC CATEGORIES MENU */}
      <section className="flex flex-col gap-4 text-center mt-6">
        <div>
          <h3 className="font-sans text-xl sm:text-2xl font-bold text-primary">Featured Categories</h3>
          <p className="text-xs text-charcoal-light mt-1">Explore our premium general departments and collections</p>
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-6 md:gap-10">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/shop?category=${cat.slug}`}
              className="group flex flex-col items-center gap-2.5"
            >
              <div className="relative h-20 w-20 sm:h-24 sm:w-24 overflow-hidden rounded-full border border-cream-dark bg-white shadow-sm flex items-center justify-center p-3 transition-all duration-300 group-hover:border-accent group-hover:shadow-md group-hover:scale-105">
                <img
                  src={cat.image?.secure_url}
                  alt={cat.name}
                  className="h-full w-full object-contain transition-transform"
                />
              </div>
              <span className="text-xs font-bold text-charcoal group-hover:text-accent transition-colors uppercase tracking-wide">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 8.5 DYNAMIC PROMOTIONAL VIDEO ADS SHOWCASE SECTION */}
      {settings?.videoAd?.enabled !== false && (settings?.videoAd?.videoUrl || settings?.videoAd?.title) && (
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B1528] via-[#1E293B] to-[#0B1528] text-white p-6 sm:p-10 shadow-xl border border-slate-700/50">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
            {/* Left: Video Player */}
            <div className="w-full lg:w-3/5 rounded-xl overflow-hidden shadow-2xl border border-white/10 relative group bg-black aspect-video flex items-center justify-center">
              {settings?.videoAd?.videoUrl ? (
                settings.videoAd.videoUrl.includes('youtube.com') || settings.videoAd.videoUrl.includes('youtu.be') ? (
                  <iframe
                    src={settings.videoAd.videoUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                    title="Promotional Video Ad"
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={settings.videoAd.videoUrl}
                    controls
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="w-full h-full object-cover"
                  />
                )
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
                  <PlayCircle size={48} className="text-amber-400 animate-bounce mb-2" />
                  <span className="text-xs font-semibold">Promotional Video Showcase</span>
                </div>
              )}
            </div>

            {/* Right: Content */}
            <div className="w-full lg:w-2/5 flex flex-col gap-4 text-center lg:text-left">
              <span className="self-center lg:self-start inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-400/30 px-3 py-1 text-[10px] uppercase font-bold tracking-wider text-amber-300">
                <Sparkles size={12} className="text-amber-400" />
                <span>Featured Video Ad</span>
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                {settings?.videoAd?.title || 'Experience Premium Shopping'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
                {settings?.videoAd?.subtitle || 'Discover luxury collections, authentic organic goods, and high-performance electronics.'}
              </p>
              {settings?.videoAd?.linkUrl && (
                <Link
                  to={settings.videoAd.linkUrl}
                  className="mt-2 inline-flex items-center justify-center gap-2 rounded bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-6 py-3 text-xs transition-all shadow-lg active:scale-95 self-center lg:self-start"
                >
                  <span>{settings?.videoAd?.linkText || 'Explore Collection'}</span>
                  <ArrowRight size={14} />
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. FLASH SALE & OFFERS */}
      {flashSaleProduct && (
        <section className="rounded-xl border border-accent/30 bg-accent/5 p-6 md:p-8 flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-primary">
              <Flame size={20} className="fill-current text-accent" />
              <span className="text-xs font-bold uppercase tracking-wider">Flash Sale Ending Soon</span>
            </div>

            <h3 className="font-serif text-xl sm:text-3xl font-extrabold text-charcoal">
              Exclusive 24-Hour Premium Offers
            </h3>
            <p className="text-xs text-charcoal-light leading-relaxed">
              Get the best discounts on top-rated electronics, daily groceries, and trending apparel. Order before the countdown resets to claim your benefits!
            </p>

            <CountDownTimer />

            <div className="mt-2 flex">
              <Link
                to={`/product/${flashSaleProduct.slug}`}
                className="rounded bg-primary hover:bg-primary-dark text-cream-light py-2 px-5 text-xs font-bold transition-all shadow"
              >
                Claim Offer Now
              </Link>
            </div>
          </div>

          {/* Flash sale highlighted card */}
          <div className="w-full max-w-xs shrink-0">
            <h4 className="text-[10px] font-bold uppercase text-charcoal-light mb-2 text-center tracking-wider">Featured Deal</h4>
            <ProductCard product={flashSaleProduct} />
          </div>
        </section>
      )}

      {/* 5. BEST SELLERS */}
      {bestSellers.length > 0 && (
        <section className="flex flex-col gap-6">
          <div className="flex items-end justify-between border-b border-cream-dark pb-3">
            <div>
              <h3 className="font-serif text-lg sm:text-2xl font-bold text-primary">Best Selling Products</h3>
              <p className="text-xs text-charcoal-light mt-1">Our most loved signature products</p>
            </div>
            <Link to="/shop?sort=best_selling" className="text-xs font-semibold text-primary hover:text-accent flex items-center gap-0.5 transition-colors">
              <span>View All</span>
              <ArrowRight size={13} />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {bestSellers.map((prod) => (
              <ProductCard key={prod._id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* 6. PROMO BANNER SECTION */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="relative aspect-[21/9] rounded-xl overflow-hidden bg-primary/20 group">
          <div className="absolute inset-0 bg-charcoal/20 z-10 transition-opacity group-hover:bg-charcoal/35" />
          <img
            src="https://images.unsplash.com/photo-1498049794561-7780e7231661?w=800"
            alt="Electronics collection"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-103"
          />
          <div className="absolute inset-0 z-20 flex flex-col justify-center p-6 text-white">
            <span className="text-[9px] uppercase font-bold text-accent tracking-widest">Tech Carnival</span>
            <h4 className="font-serif text-lg sm:text-xl font-bold mt-1">Flagship 5G Smartphones</h4>
            <Link to="/shop?category=electronics" className="text-xs font-semibold underline mt-3 hover:text-accent transition-colors">
              Explore 25% Off
            </Link>
          </div>
        </div>

        <div className="relative aspect-[21/9] rounded-xl overflow-hidden bg-primary/20 group">
          <div className="absolute inset-0 bg-charcoal/20 z-10 transition-opacity group-hover:bg-charcoal/35" />
          <img
            src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800"
            alt="Fashion collection"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-103"
          />
          <div className="absolute inset-0 z-20 flex flex-col justify-center p-6 text-white">
            <span className="text-[9px] uppercase font-bold text-accent tracking-widest">Style Spotlight</span>
            <h4 className="font-serif text-lg sm:text-xl font-bold mt-1">Trending Combed Cotton Tees</h4>
            <Link to="/shop?category=fashion" className="text-xs font-semibold underline mt-3 hover:text-accent transition-colors">
              Shop Collections
            </Link>
          </div>
        </div>
      </section>

      {/* 7. NEW ARRIVALS */}
      {newArrivals.length > 0 && (
        <section className="flex flex-col gap-6">
          <div className="flex items-end justify-between border-b border-cream-dark pb-3">
            <div>
              <h3 className="font-serif text-lg sm:text-2xl font-bold text-primary">New Arrivals</h3>
              <p className="text-xs text-charcoal-light mt-1">Fresh designer releases this season</p>
            </div>
            <Link to="/shop?sort=newest" className="text-xs font-semibold text-primary hover:text-accent flex items-center gap-0.5 transition-colors">
              <span>View All</span>
              <ArrowRight size={13} />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {newArrivals.map((prod) => (
              <ProductCard key={prod._id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* 8. TRENDING PRODUCTS */}
      {trending.length > 0 && (
        <section className="flex flex-col gap-6">
          <div className="flex items-end justify-between border-b border-cream-dark pb-3">
            <div>
              <h3 className="font-serif text-lg sm:text-2xl font-bold text-primary">Trending Designs</h3>
              <p className="text-xs text-charcoal-light mt-1">Products capturing modern design trends</p>
            </div>
            <Link to="/shop?sort=newest" className="text-xs font-semibold text-primary hover:text-accent flex items-center gap-0.5 transition-colors">
              <span>View All</span>
              <ArrowRight size={13} />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {trending.map((prod) => (
              <ProductCard key={prod._id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* 9. TESTIMONIALS SLIDER */}
      <section className="flex flex-col gap-4 text-center bg-cream-dark/45 p-8 rounded-xl border border-cream-dark">
        <div>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-primary">Client Experiences</h3>
          <p className="text-xs text-charcoal-light mt-1">What premium shoppers say about Garkoti</p>
        </div>

        <div className="mt-6 max-w-2xl mx-auto flex flex-col gap-4">
          <p className="font-serif italic text-sm sm:text-base text-charcoal leading-relaxed">
            "I ordered my flagship smartphone and organic arabica coffee beans from Garkoti. The delivery was incredibly fast, the products were well-packaged, and the quality exceeded my expectations. Highly recommended!"
          </p>
          <div>
            <h5 className="text-xs font-extrabold text-primary">Mohit Sharma</h5>
            <span className="text-[10px] text-charcoal-light uppercase font-medium">Software Professional, Noida</span>
          </div>
        </div>
      </section>

      {/* 10. BRANDS SECTION */}
      <section className="flex flex-col gap-4 text-center">
        <h4 className="text-[10px] font-bold uppercase tracking-widest text-charcoal-light">Popular Brands at Garkoti</h4>
        <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16 opacity-55 hover:opacity-75 transition-opacity">
          <span className="font-serif text-sm font-bold tracking-wider">SAMSUNG</span>
          <span className="font-serif text-sm font-bold tracking-wider">APPLE</span>
          <span className="font-serif text-sm font-bold tracking-wider">NESTLE</span>
          <span className="font-serif text-sm font-bold tracking-wider">NIKE</span>
        </div>
      </section>
    </div>
  );
}
