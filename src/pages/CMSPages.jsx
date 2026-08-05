import React, { useState } from 'react';
import { useGlobal } from '../context/GlobalContext';
import { Mail, Phone, MapPin, Send, HelpCircle, Loader2 } from 'lucide-react';
import api from '../services/api';

// ================= ABOUT US PAGE =================
export function AboutUs() {
  const { settings } = useGlobal();
  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto py-6">
      <h1 className="font-serif text-2xl md:text-4xl font-extrabold text-primary border-b pb-3">About Garkoti</h1>
      <p className="text-sm text-charcoal leading-relaxed whitespace-pre-line">
        {settings?.cmsPages?.aboutUs || 'Garkoti is an industry pioneer in premium general online commerce. We deliver high-quality consumer electronics, daily groceries, and trending fashion wear directly to your doorstep.'}
      </p>
    </div>
  );
}

// ================= CONTACT US PAGE =================
export function ContactUs() {
  const { settings } = useGlobal();

  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/inquiries', form);
      setSuccess(res.data?.message || 'Thank you! Your enquiry has been submitted and saved. Confirmation email sent!');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
      setTimeout(() => setSuccess(''), 8000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit inquiry. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 py-6 items-start">
      
      {/* Contact Form Column (7 cols) */}
      <form onSubmit={handleSubmit} className="md:col-span-7 rounded-lg border border-cream-dark bg-white p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-serif text-xl font-bold text-primary">Get In Touch</h2>
        <p className="text-xs text-charcoal-light">Send us details about your orders, accounts, or catalog questions.</p>

        {success && (
          <div className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 font-bold">
            {success}
          </div>
        )}

        {error && (
          <div className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700 font-bold">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
          <div className="flex flex-col gap-1 text-xs">
            <label className="font-bold text-charcoal-light uppercase">Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1 text-xs">
            <label className="font-bold text-charcoal-light uppercase">Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1 text-xs">
            <label className="font-bold text-charcoal-light uppercase">Phone Number</label>
            <input
              type="tel"
              placeholder="+91-9999999999"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1 text-xs">
            <label className="font-bold text-charcoal-light uppercase">Subject *</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1 text-xs">
          <label className="font-bold text-charcoal-light uppercase">Inquiry Message *</label>
          <textarea
            rows={5}
            required
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="rounded bg-primary hover:bg-primary-dark text-cream-light py-2.5 px-6 text-xs font-bold transition-all shadow flex items-center justify-center gap-1.5 self-start disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              <span>Submitting...</span>
            </>
          ) : (
            <>
              <Send size={13} />
              <span>Submit Inquiry</span>
            </>
          )}
        </button>
      </form>

      {/* Info Column (5 cols) */}
      <div className="md:col-span-5 flex flex-col gap-6 text-xs text-charcoal">
        <div className="rounded-lg border border-cream-dark bg-cream-dark/25 p-5 flex flex-col gap-4">
          <h3 className="font-serif text-sm font-bold text-primary">Office Contact Information</h3>
          
          <div className="flex items-start gap-2.5">
            <MapPin size={16} className="text-primary shrink-0 mt-0.5" />
            <span>{settings?.contactInfo?.address || 'Garkoti Central Tower, Sector 62, Noida, UP, India'}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Phone size={16} className="text-primary shrink-0" />
            <span>{settings?.contactInfo?.phone || '+91-8888888888'}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Mail size={16} className="text-primary shrink-0" />
            <span>{settings?.contactInfo?.email || 'support@garkoti.com'}</span>
          </div>
        </div>

        {/* Dummy Map Visual */}
        <div className="rounded-lg border border-cream-dark bg-white overflow-hidden aspect-video relative flex items-center justify-center text-center p-6 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]">
          <span className="text-[10px] font-bold uppercase text-charcoal-light tracking-wider">Map: Sector 62, Noida</span>
        </div>
      </div>
    </div>
  );
}

// ================= FAQS PAGE =================
export function FAQs() {
  const { settings } = useGlobal();
  const [openIndex, setOpenIndex] = useState(null);

  const defaultFaqs = [
    { question: 'What categories do you deliver?', answer: 'We deliver grocery essentials, consumer electronics, smart gadgets, and trending fashion wear directly to your doorstep.' },
    { question: 'What is your shipping policy?', answer: 'We ship across major metropolitan areas in India. Rates are calculated based on size and weight.' },
  ];

  const faqs = settings?.cmsPages?.faqs || defaultFaqs;

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto py-6">
      <h1 className="font-serif text-2xl md:text-3xl font-extrabold text-primary border-b pb-3 text-center">Frequently Asked Questions</h1>
      
      <div className="flex flex-col gap-3 mt-4">
        {faqs.map((faq, index) => (
          <div key={index} className="rounded-lg border border-cream-dark bg-white overflow-hidden">
            <button
              onClick={() => setOpenIndex(openIndex === index ? null : index)}
              className="w-full text-left p-4 flex items-center justify-between text-xs font-bold text-charcoal hover:bg-cream-light transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <HelpCircle size={14} className="text-primary" />
                {faq.question}
              </span>
              <span className="text-primary text-sm font-extrabold">{openIndex === index ? '-' : '+'}</span>
            </button>
            {openIndex === index && (
              <div className="p-4 border-t border-cream-dark text-xs text-charcoal-light leading-relaxed bg-cream-light/35">
                {faq.answer}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ================= PRIVACY POLICY =================
export function PrivacyPolicy() {
  const { settings } = useGlobal();
  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto py-6">
      <h1 className="font-serif text-2xl md:text-3xl font-extrabold text-primary border-b pb-3">Privacy Policy</h1>
      <p className="text-sm text-charcoal leading-relaxed whitespace-pre-line">
        {settings?.cmsPages?.privacyPolicy || 'We value your privacy and protect your user data in accordance with regulatory laws.'}
      </p>
    </div>
  );
}

// ================= TERMS & CONDITIONS =================
export function TermsConditions() {
  const { settings } = useGlobal();
  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto py-6">
      <h1 className="font-serif text-2xl md:text-3xl font-extrabold text-primary border-b pb-3">Terms & Conditions</h1>
      <p className="text-sm text-charcoal leading-relaxed whitespace-pre-line">
        {settings?.cmsPages?.termsConditions || 'By using our site, you agree to our terms of service, payment, and delivery policies.'}
      </p>
    </div>
  );
}

// ================= RETURN POLICY =================
export function ReturnPolicy() {
  const { settings } = useGlobal();
  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto py-6">
      <h1 className="font-serif text-2xl md:text-3xl font-extrabold text-primary border-b pb-3">Return Policy</h1>
      <p className="text-sm text-charcoal leading-relaxed whitespace-pre-line">
        {settings?.cmsPages?.returnPolicy || 'We offer returns within 7 days for products that show manufacturing defects or shipping damage.'}
      </p>
    </div>
  );
}
