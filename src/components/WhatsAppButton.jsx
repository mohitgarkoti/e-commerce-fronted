import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useGlobal } from '../context/GlobalContext';

export default function WhatsAppButton() {
  const { settings } = useGlobal();

  // Strip non-numbers from contact phone for URL
  const rawPhone = settings?.contactInfo?.phone || '9999999999';
  const cleanPhone = rawPhone.replace(/[^\d]/g, '');

  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    'Hi Garkoti Support, I am interested in your products and have a query.'
  )}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg hover:scale-110 hover:bg-[#20ba5a] active:scale-95 transition-all duration-300"
      title="Chat on WhatsApp"
    >
      <MessageCircle size={28} className="fill-current" />
    </a>
  );
}
