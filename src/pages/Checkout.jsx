import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { ShieldCheck, Truck, CreditCard, Landmark, CircleCheck } from 'lucide-react';
import { useGlobal } from '../context/GlobalContext';
import api from '../services/api';
import { clearGuestCart } from '../redux/cartSlice';

const getCheckoutSchema = (isAuthenticated) => {
  return yup.object().shape({
    street: yup.string().required('Street address is required'),
    city: yup.string().required('City is required'),
    state: yup.string().required('State/Province is required'),
    postalCode: yup
      .string()
      .required('Postal / ZIP Code is required')
      .matches(/^\d{5,6}$/, 'Must be a valid 5 or 6 digit code'),
    country: yup.string().required('Country is required'),
    phone: yup
      .string()
      .required('Recipient phone number is required')
      .matches(/^\d{10}$/, 'Must be a 10 digit number'),
    // Guest info fields validated only for guest checkouts
    ...(!isAuthenticated && {
      guestName: yup.string().required('Full name is required'),
      guestEmail: yup.string().email('Invalid email address').required('Email is required'),
      guestPhone: yup
        .string()
        .required('Contact phone is required')
        .matches(/^\d{10}$/, 'Must be a 10 digit phone number'),
    }),
  });
};

export default function Checkout() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { refreshCart } = useGlobal();

  const { items, couponCode, discount } = useSelector((state) => state.cart);
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  const [paymentMethod, setPaymentMethod] = useState('cod'); // 'cod' or 'razorpay'
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [loading, setLoading] = useState(false);
  const isOrderPlaced = useRef(false);

  const schema = getCheckoutSchema(isAuthenticated);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      street: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      phone: '',
      guestName: '',
      guestEmail: '',
      guestPhone: '',
    },
  });

  useEffect(() => {
    if (items.length === 0 && !isOrderPlaced.current) {
      navigate('/cart');
    }
    fetchAddresses();
  }, [items]);

  const fetchAddresses = async () => {
    if (isAuthenticated) {
      try {
        // Assume address models or profiles have addresses
        // For local robustness, we check the user profile or custom API
        // If it fails, standard address forms will always be available!
        const res = await api.get('/users/profile');
        if (res.data.data.addresses) {
          setSavedAddresses(res.data.data.addresses);
        }
      } catch (err) {
        console.log('No saved address book fetched.');
      }
    }
  };

  const handleSavedAddressSelect = (addrId) => {
    setSelectedAddressId(addrId);
    const selected = savedAddresses.find((a) => a._id === addrId);
    if (selected) {
      setValue('street', selected.street, { shouldValidate: true });
      setValue('city', selected.city, { shouldValidate: true });
      setValue('state', selected.state, { shouldValidate: true });
      setValue('postalCode', selected.postalCode, { shouldValidate: true });
      setValue('country', selected.country, { shouldValidate: true });
      setValue('phone', selected.phone, { shouldValidate: true });
    }
  };

  // Dynamically load Razorpay SDK script
  const loadRazorpaySDK = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleCheckoutSubmit = async (data) => {
    setLoading(true);

    // Prepare Items payload
    const itemsPayload = items.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      sku: item.product.sku,
      price: item.product.salePrice || item.product.price,
      quantity: item.quantity,
      image: item.product.images[0]?.secure_url || '',
    }));

    const payload = {
      items: itemsPayload,
      shippingAddress: {
        street: data.street,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        country: data.country,
        phone: data.phone,
      },
      paymentMethod,
      couponCode,
    };

    if (!isAuthenticated) {
      payload.guestInfo = {
        name: data.guestName,
        email: data.guestEmail,
        phone: data.guestPhone,
      };
    }

    try {
      const orderRes = await api.post('/orders', payload);

      if (paymentMethod === 'cod') {
        const order = orderRes.data.data.order;
        isOrderPlaced.current = true;
        navigate(`/order-confirmation?orderId=${order._id}`);
        if (!isAuthenticated) dispatch(clearGuestCart());
        refreshCart();
      } else if (paymentMethod === 'razorpay') {
        const { orderId, razorpayOrder, razorpayKey } = orderRes.data.data;

        // Check if mock order (starts with order_mock_)
        if (razorpayOrder.id.startsWith('order_mock_')) {
          // Instantly simulate successful checkout verify
          const verifyPayload = {
            orderId,
            razorpayOrderId: razorpayOrder.id,
            razorpayPaymentId: `pay_mock_${Math.random().toString(36).substring(2, 10)}`,
            razorpaySignature: 'mock_signature',
          };
          
          await api.post('/orders/verify', verifyPayload);
          isOrderPlaced.current = true;
          navigate(`/order-confirmation?orderId=${orderId}`);
          if (!isAuthenticated) dispatch(clearGuestCart());
          refreshCart();
        } else {
          // Open real Razorpay modal
          const sdkLoaded = await loadRazorpaySDK();
          if (!sdkLoaded) {
            alert('Razorpay payment gateway failed to load. Please check connection.');
            setLoading(false);
            return;
          }

          const options = {
            key: razorpayKey,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            name: 'Garkoti E-Commerce',
            description: 'Order Payment',
            order_id: razorpayOrder.id,
            handler: async function (response) {
              try {
                const verifyPayload = {
                  orderId,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                };
                
                await api.post('/orders/verify', verifyPayload);
                isOrderPlaced.current = true;
                navigate(`/order-confirmation?orderId=${orderId}`);
                if (!isAuthenticated) dispatch(clearGuestCart());
                refreshCart();
              } catch (err) {
                alert('Payment verification failed on server.');
              }
            },
            prefill: {
              name: isAuthenticated ? user.name : data.guestName,
              email: isAuthenticated ? user.email : data.guestEmail,
              contact: data.phone,
            },
            theme: {
              color: '#4F46E5',
            },
          };

          const rzp1 = new window.Razorpay(options);
          rzp1.open();
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Checkout failed. Please try again.');
    } finally {
      setLoading(false);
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
  const taxAmount = Math.round(taxableAmount * 0.18 * 100) / 100;
  const shippingCharges = taxableAmount === 0 ? 0 : taxableAmount > 20000 ? 0 : 500;
  const finalTotal = Math.round((taxableAmount + taxAmount + shippingCharges) * 100) / 100;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-2xl font-extrabold text-charcoal">Secure Checkout</h1>

      <form onSubmit={handleSubmit(handleCheckoutSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Columns: Guest Info & Address Form (8 columns) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Guest Contact Details */}
          {!isAuthenticated && (
            <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
              <h3 className="font-serif text-sm font-bold text-primary">1. Contact Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1 text-xs">
                  <label className="font-bold text-charcoal-light uppercase">Full Name</label>
                  <input
                    type="text"
                    {...register('guestName')}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                  />
                  {errors.guestName && (
                    <span className="text-[10px] text-red-600 font-bold mt-1">
                      {errors.guestName.message}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1 text-xs">
                  <label className="font-bold text-charcoal-light uppercase">Email Address</label>
                  <input
                    type="text"
                    {...register('guestEmail')}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                  />
                  {errors.guestEmail && (
                    <span className="text-[10px] text-red-600 font-bold mt-1">
                      {errors.guestEmail.message}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1 text-xs sm:col-span-2">
                  <label className="font-bold text-charcoal-light uppercase">Contact Phone</label>
                  <input
                    type="text"
                    {...register('guestPhone')}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                  />
                  {errors.guestPhone && (
                    <span className="text-[10px] text-red-600 font-bold mt-1">
                      {errors.guestPhone.message}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
 
          {/* Shipping Address Form */}
          <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary">
              {isAuthenticated ? '1. Shipping Address' : '2. Shipping Address'}
            </h3>
 
            {/* Saved Address Book select for members */}
            {isAuthenticated && savedAddresses.length > 0 && (
              <div className="flex flex-col gap-1.5 text-xs mb-2">
                <label className="font-bold text-charcoal-light uppercase">Select Saved Address</label>
                <select
                  value={selectedAddressId}
                  onChange={(e) => handleSavedAddressSelect(e.target.value)}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                >
                  <option value="">-- Use New Address --</option>
                  {savedAddresses.map((addr) => (
                    <option key={addr._id} value={addr._id}>
                      {addr.street}, {addr.city} ({addr.phone})
                    </option>
                  ))}
                </select>
              </div>
            )}
 
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 text-xs sm:col-span-2">
                <label className="font-bold text-charcoal-light uppercase">Street Address</label>
                <input
                  type="text"
                  {...register('street')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errors.street && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">
                    {errors.street.message}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">City</label>
                <input
                  type="text"
                  {...register('city')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errors.city && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">
                    {errors.city.message}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">State / Province</label>
                <input
                  type="text"
                  {...register('state')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errors.state && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">
                    {errors.state.message}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Postal / ZIP Code</label>
                <input
                  type="text"
                  {...register('postalCode')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errors.postalCode && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">
                    {errors.postalCode.message}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Country</label>
                <input
                  type="text"
                  {...register('country')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errors.country && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">
                    {errors.country.message}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1 text-xs sm:col-span-2">
                <label className="font-bold text-charcoal-light uppercase">Recipient Phone Number</label>
                <input
                  type="text"
                  {...register('phone')}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
                {errors.phone && (
                  <span className="text-[10px] text-red-600 font-bold mt-1">
                    {errors.phone.message}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Payment Selection Box */}
          <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary">
              {isAuthenticated ? '2. Payment Method' : '3. Payment Method'}
            </h3>

            <div className="flex flex-col gap-3">
              <label className="rounded-lg border p-4 flex items-center gap-3 cursor-pointer transition-colors hover:bg-cream-light/35 border-cream-dark">
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="h-4 w-4 text-primary"
                />
                <Landmark size={20} className="text-primary" />
                <div className="flex-1 text-xs">
                  <span className="font-bold text-charcoal block">Cash on Delivery (COD)</span>
                  <span className="text-[10px] text-charcoal-light mt-0.5">Pay in cash upon physical receipt.</span>
                </div>
              </label>

              <label className="rounded-lg border p-4 flex items-center gap-3 cursor-pointer transition-colors hover:bg-cream-light/35 border-cream-dark">
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="h-4 w-4 text-primary"
                />
                <CreditCard size={20} className="text-primary" />
                <div className="flex-1 text-xs">
                  <span className="font-bold text-charcoal block">Online Payment (Razorpay)</span>
                  <span className="text-[10px] text-charcoal-light mt-0.5">Debit/Credit Cards, UPI, NetBanking.</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Order Item Summary & Submit (4 columns) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="rounded-lg border border-cream-dark bg-white p-5 shadow-sm flex flex-col gap-4">
            <h3 className="font-serif text-sm font-bold text-primary">Your Order</h3>

            {/* Item list summaries */}
            <div className="flex flex-col gap-3 max-h-60 overflow-y-auto border-b border-cream-dark pb-4">
              {items.map((item) => (
                <div key={item.product?._id} className="flex gap-2.5 items-center justify-between text-xs text-charcoal">
                  <span className="truncate flex-1 pr-4">
                    {item.product?.name} <strong className="text-primary">x{item.quantity}</strong>
                  </span>
                  <span className="font-semibold shrink-0">
                    INR {((item.product?.salePrice || item.product?.price) * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Pricing Summary */}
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
              <span className="font-serif text-sm font-bold text-primary">Grand Total</span>
              <span className="text-base font-extrabold text-primary">INR {finalTotal.toFixed(2)}</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded bg-primary hover:bg-primary-dark text-cream-light py-3 text-xs font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 shadow"
            >
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-cream-light border-t-transparent" />
              ) : (
                <>
                  <ShieldCheck size={15} />
                  <span>Place Order Now</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
