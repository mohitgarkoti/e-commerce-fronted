import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, MessageSquare, Clock, Award } from 'lucide-react';
import { useGlobal } from '../context/GlobalContext';

export default function Footer() {
  const { settings, categories } = useGlobal();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  return (
    <footer className="bg-charcoal text-cream-light mt-auto">
      {/* Top Newsletter / CTA banner */}
      <div className="mx-auto max-w-[1800px] px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16">
        <div className="bg-[#EBF3FE] border border-blue-100 rounded-xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-accent text-white p-3.5 shrink-0 flex items-center justify-center shadow-md shadow-accent/15">
              <Award size={26} className="fill-current text-white" />
            </div>
            <div>
              <h3 className="text-base md:text-lg font-bold text-[#0B1528] tracking-tight">Join the Garkoti Premium Club</h3>
              <p className="text-xs text-slate-500 mt-1 font-medium">Subscribe to receive launch alerts, premium discounts, and exclusive offers.</p>
            </div>
          </div>
          <form onSubmit={handleSubscribe} className="flex w-full max-w-md items-center gap-2">
            <input
              type="email"
              placeholder="Your email address..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded bg-white border border-cream-dark py-2.5 px-4 text-xs text-charcoal focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent font-medium shadow-sm"
            />
            <button
              type="submit"
              className="rounded bg-accent hover:bg-accent-dark text-white py-2.5 px-6 text-xs font-bold transition-all shadow-md hover:shadow-lg whitespace-nowrap"
            >
              {subscribed ? 'Subscribed!' : 'Subscribe Now'}
            </button>
          </form>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="mx-auto max-w-[1800px] px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* About & Socials */}
        <div className="flex flex-col gap-4">
          <span className="font-serif text-xl font-bold tracking-wider text-white">GARKOTI<span className="text-accent">.</span></span>
          <p className="text-xs text-slate-300 leading-relaxed font-medium">
            {settings?.cmsPages?.aboutUs || 'Providing premium products ranging from state-of-the-art consumer electronics and organic grocery items to the latest trending fashion apparel.'}
          </p>
          {/* Social Icons */}
          <div className="flex items-center gap-3 mt-1">
            {settings?.socialLinks?.facebook && (
              <a href={settings.socialLinks.facebook} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all" title="Facebook">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/>
                </svg>
              </a>
            )}
            {settings?.socialLinks?.instagram && (
              <a href={settings.socialLinks.instagram} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all" title="Instagram">
                <svg className="w-4 h-4 stroke-current fill-none stroke-[2]" viewBox="0 0 24 24">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
            )}
            {settings?.socialLinks?.twitter && (
              <a href={settings.socialLinks.twitter} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-[#1DA1F2] text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all" title="Twitter">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
            )}
            {settings?.socialLinks?.youtube && (
              <a href={settings.socialLinks.youtube} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-[#FF0000] text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all" title="YouTube">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.108C19.53 3.5 12 3.5 12 3.5s-7.53 0-9.388.555A3.003 3.003 0 0 0 .502 6.163C0 8.07 0 12 0 12s0 3.93.502 5.837a3.003 3.003 0 0 0 2.11 2.108C4.47 20.5 12 20.5 12 20.5s7.53 0 9.388-.555a3.003 3.003 0 0 0 2.11-2.108C24 15.93 24 12 24 12s0-3.93-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </a>
            )}
          </div>
        </div>

        {/* Categories Quick Links */}
        <div>
          <h4 className="font-sans text-xs font-bold text-accent mb-4 tracking-wider uppercase">CATEGORIES</h4>
          <ul className="flex flex-col gap-3 text-xs text-slate-300 font-medium">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat._id}>
                <Link to={`/shop?category=${cat.slug}`} className="hover:text-accent transition-colors capitalize">
                  {cat.name}
                </Link>
              </li>
            ))}
            <li><Link to="/shop" className="hover:text-accent transition-colors">All Products</Link></li>
          </ul>
        </div>

        {/* Corporate Policies */}
        <div>
          <h4 className="font-sans text-xs font-bold text-accent mb-4 tracking-wider uppercase">POLICIES</h4>
          <ul className="flex flex-col gap-3 text-xs text-slate-300 font-medium">
            <li><Link to="/about" className="hover:text-accent transition-colors">About Us</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-accent transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms-conditions" className="hover:text-accent transition-colors">Terms & Conditions</Link></li>
            <li><Link to="/return-policy" className="hover:text-accent transition-colors">Return Policy</Link></li>
            <li><Link to="/shipping-policy" className="hover:text-accent transition-colors">Shipping Policy</Link></li>
            <li><Link to="/cancellation-policy" className="hover:text-accent transition-colors">Cancellation Policy</Link></li>
            <li><Link to="/faqs" className="hover:text-accent transition-colors">FAQs & Help</Link></li>
          </ul>
        </div>

        {/* Contact Info */}
        <div className="flex flex-col gap-4 text-xs text-slate-300 font-medium">
          <h4 className="font-sans text-xs font-bold text-accent mb-1 tracking-wider uppercase">GET IN TOUCH</h4>
          <div className="flex items-start gap-3">
            <MapPin size={16} className="text-accent shrink-0 mt-0.5" />
            <span>{settings?.contactInfo?.address || 'Garkoti Central Tower, Sector 62, Noida, UP, India'}</span>
          </div>
          <div className="flex items-center gap-3">
            <Phone size={16} className="text-accent shrink-0" />
            <span>{settings?.contactInfo?.phone || '+91-8888888888'}</span>
          </div>
          <div className="flex items-center gap-3">
            <Mail size={16} className="text-accent shrink-0" />
            <span>{settings?.contactInfo?.email || 'support@garkoti.com'}</span>
          </div>
          <div className="flex items-center gap-3">
            <Clock size={16} className="text-accent shrink-0" />
            <span>{settings?.contactInfo?.businessHours || 'Mon - Sat: 10:00 AM - 8:00 PM'}</span>
          </div>
        </div>
      </div>

      {/* Bottom copyright banner */}
      <div className="bg-[#060b16] text-[11px] text-slate-400 border-t border-white/5 py-4">
        <div className="mx-auto max-w-[1800px] px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="font-medium">&copy; {new Date().getFullYear()} Garkoti E-Commerce. All Rights Reserved.</p>
          
          {/* Payment Badges */}
          <div className="flex items-center gap-2">
            {/* Visa */}
            <div className="bg-white rounded px-2.5 py-1 flex items-center justify-center h-6 w-10 shadow-sm select-none">
              <span className="text-[10px] font-extrabold italic text-[#1A1F71] tracking-tighter">VISA</span>
            </div>
            {/* Mastercard */}
            <div className="bg-white rounded px-2 py-1 flex items-center justify-center h-6 w-10 shadow-sm relative overflow-hidden select-none">
              <div className="flex items-center gap-0.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EB001B] opacity-90 shrink-0"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#F79E1B] opacity-90 shrink-0 -ml-1.5"></span>
              </div>
            </div>
            {/* UPI */}
            <div className="bg-white rounded px-2 py-1 flex items-center justify-center h-6 w-10 shadow-sm select-none">
              <span className="text-[9px] font-black text-[#0F703C] tracking-tighter">UPI</span>
            </div>
            {/* Paytm */}
            <div className="bg-white rounded px-2 py-1 flex items-center justify-center h-6 w-10 shadow-sm select-none">
              <span className="text-[9px] font-extrabold text-[#002E7E] tracking-tight">Pay<span className="text-[#00B9F5]">tm</span></span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
