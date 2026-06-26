import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, Download, ShoppingBag, Truck } from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../services/api';

export default function OrderConfirmation() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Trigger success confetti
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#7A4B1A', '#D4AF37', '#FDFBF7', '#1C1917'],
    });

    if (orderId) {
      api.get(`/orders/${orderId}`)
        .then((res) => {
          setOrder(res.data.data);
        })
        .catch((err) => console.error(err))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [orderId]);

  const handleDownloadInvoice = () => {
    if (!orderId) return;
    window.location.href = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${orderId}/invoice`;
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex h-[300px] flex-col items-center justify-center text-center">
        <h4 className="font-serif text-lg font-bold text-charcoal">No Order Record Specified</h4>
        <Link to="/shop" className="mt-2 text-xs text-primary underline">Browse Catalog</Link>
      </div>
    );
  }

  const clientName = order.user ? order.user.name : order.guestInfo?.name;

  return (
    <div className="mx-auto max-w-2xl flex flex-col gap-6 py-6 items-center">
      
      {/* 1. SUCCESS CARD HEADER */}
      <div className="flex flex-col items-center text-center gap-3">
        <div className="rounded-full bg-emerald-50 p-4 text-emerald-600 animate-pulse">
          <CheckCircle2 size={48} className="fill-current text-white" />
        </div>
        
        <h1 className="font-serif text-2xl sm:text-3xl font-extrabold text-charcoal">
          Thank you for your order, {clientName}!
        </h1>
        
        <p className="text-xs text-charcoal-light max-w-md">
          Your order has been recorded successfully. A confirmation invoice email is being sent to your inbox.
        </p>

        <div className="mt-2 rounded bg-cream-dark/50 px-4 py-2 border border-cream-dark text-xs font-bold text-primary">
          Order ID: #{order._id}
        </div>
      </div>

      {/* 2. ORDER DETAILS TABLE */}
      <div className="w-full rounded-lg border border-cream-dark bg-white overflow-hidden shadow-sm mt-4">
        <div className="bg-cream-light px-5 py-3 border-b border-cream-dark flex items-center justify-between">
          <span className="font-serif text-xs font-bold text-primary">Order Summary</span>
          <span className="text-[10px] text-charcoal-light uppercase font-semibold">
            {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
          </span>
        </div>

        <div className="p-5 flex flex-col gap-4">
          
          {/* Items */}
          <div className="flex flex-col gap-2.5 border-b border-cream-dark pb-4">
            {order.items.map((item) => (
              <div key={item.product} className="flex items-center justify-between text-xs text-charcoal">
                <span>
                  {item.name} <strong className="text-primary">x{item.quantity}</strong>
                </span>
                <span className="font-bold">INR {(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>

          {/* Pricing calculations */}
          <div className="flex flex-col gap-2 border-b border-cream-dark pb-4 text-xs text-charcoal">
            <div className="flex justify-between">
              <span className="text-charcoal-light">Subtotal</span>
              <span>INR {order.totalAmount.toFixed(2)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Discount Applied</span>
                <span>- INR {order.discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-charcoal-light">GST Tax (18%)</span>
              <span>INR {order.taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-charcoal-light">Shipping Charges</span>
              <span>INR {order.shippingCharges.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex justify-between items-baseline text-charcoal">
            <span className="font-serif text-xs font-bold text-primary">Total Amount paid</span>
            <span className="text-sm font-extrabold text-primary">INR {order.finalAmount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* 3. ACTIONS ROW */}
      <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
        <button
          onClick={handleDownloadInvoice}
          className="rounded border border-primary text-primary hover:bg-cream-dark h-11 px-6 text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95"
        >
          <Download size={14} />
          <span>Download Invoice PDF</span>
        </button>

        <Link
          to="/shop"
          className="rounded bg-primary text-cream-light hover:bg-primary-dark h-11 px-8 text-xs font-bold transition-all flex items-center gap-1.5 shadow active:scale-95"
        >
          <ShoppingBag size={14} />
          <span>Continue Shopping</span>
        </Link>
      </div>
    </div>
  );
}
