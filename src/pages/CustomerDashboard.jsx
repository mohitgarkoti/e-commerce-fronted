import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { User, ClipboardList, MapPin, Heart, Bell, Key, Landmark, Loader, CheckCircle2, Truck } from 'lucide-react';
import { logoutUser, updateUserProfile } from '../redux/authSlice';
import { useGlobal } from '../context/GlobalContext';
import ProductCard from '../components/ProductCard';
import api from '../services/api';

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { refreshCart } = useGlobal();

  const { user, isAuthenticated } = useSelector((state) => state.auth);

  // Tabs: 'profile' | 'orders' | 'addresses' | 'wishlist' | 'notifications' | 'password'
  const [activeTab, setActiveTab] = useState('orders');

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [wishlistProducts, setWishlistProducts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profileForm, setProfileForm] = useState({ name: '', avatar: '' });

  // Password fields
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwdMsg, setPwdMsg] = useState({ success: '', error: '' });

  // Address fields
  const [addressForm, setAddressForm] = useState({ street: '', city: '', state: '', postalCode: '', phone: '' });

  // Selected Order for Detail popup
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    } else {
      setProfileForm({ name: user.name, avatar: user.avatar || '' });
      loadOrders();
      loadAddresses();
      loadWishlist();
      loadNotifications();
    }
  }, [isAuthenticated]);

  const loadOrders = async () => {
    try {
      setOrdersLoading(true);
      const res = await api.get('/orders/my-orders');
      setOrders(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setOrdersLoading(false);
    }
  };

  const loadAddresses = async () => {
    try {
      const res = await api.get('/users/profile');
      if (res.data.data.addresses) {
        setAddresses(res.data.data.addresses);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadWishlist = async () => {
    try {
      const res = await api.get('/wishlist');
      setWishlistProducts(res.data.data.products || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadNotifications = async () => {
    // Return dummy notifications for UX completeness since we have the DB schema
    setNotifications([
      { _id: '1', title: 'Welcome to Garkoti!', message: 'Explore our catalog of premium general products.', createdAt: new Date() },
      { _id: '2', title: 'Order Confirmed!', message: 'Your payment was validated successfully.', createdAt: new Date() }
    ]);
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/users/profile', profileForm);
      dispatch(updateUserProfile(res.data.data));
      alert('Profile updated successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMsg({ success: '', error: '' });
    try {
      await api.put('/users/change-password', passwordForm);
      setPwdMsg({ success: 'Password changed successfully!', error: '' });
      setPasswordForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setPwdMsg({ success: '', error: err.response?.data?.message || 'Failed to change password' });
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      // In a real database address book, we POST /api/addresses or update profile
      // We can update the profile directly by adding address to addresses array!
      const updatedAddresses = [...addresses, addressForm];
      const res = await api.put('/users/profile', { addresses: updatedAddresses });
      // Update local address state
      await loadAddresses();
      setAddressForm({ street: '', city: '', state: '', postalCode: '', phone: '' });
      alert('Address added successfully!');
    } catch (err) {
      alert('Failed to add address');
    }
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    refreshCart();
    navigate('/');
  };

  const handleDownloadInvoice = (id) => {
    window.location.href = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${id}/invoice`;
  };

  // Tracking Timeline Status Mapping
  const orderStages = ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered'];

  const getStageIndex = (status) => {
    return orderStages.indexOf(status);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
      
      {/* 1. SIDEBAR NAVIGATION */}
      <aside className="md:col-span-3 rounded-lg border border-cream-dark bg-white p-4 shadow-sm flex flex-row md:flex-col overflow-x-auto md:overflow-x-visible gap-2 max-w-full pb-2 md:pb-4 scrollbar-none">
        <div className="hidden md:flex items-center gap-3 border-b border-cream-dark pb-4 mb-2">
          {user?.avatar ? (
            <img src={user.avatar} alt="avatar" className="h-10 w-10 rounded-full object-cover" />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cream-dark text-primary font-bold">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="overflow-hidden">
            <h4 className="font-serif text-sm font-bold text-charcoal truncate">{user?.name}</h4>
            <span className="text-[10px] text-charcoal-light uppercase font-semibold">Member</span>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'orders' ? 'bg-primary text-cream-light' : 'text-charcoal hover:bg-cream-dark'
          }`}
        >
          <ClipboardList size={14} />
          <span>My Orders</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'profile' ? 'bg-primary text-cream-light' : 'text-charcoal hover:bg-cream-dark'
          }`}
        >
          <User size={14} />
          <span>Account Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('addresses')}
          className={`flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'addresses' ? 'bg-primary text-cream-light' : 'text-charcoal hover:bg-cream-dark'
          }`}
        >
          <MapPin size={14} />
          <span>Saved Addresses</span>
        </button>

        <button
          onClick={() => setActiveTab('wishlist')}
          className={`flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'wishlist' ? 'bg-primary text-cream-light' : 'text-charcoal hover:bg-cream-dark'
          }`}
        >
          <Heart size={14} />
          <span>My Wishlist</span>
        </button>

        <button
          onClick={() => setActiveTab('password')}
          className={`flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'password' ? 'bg-primary text-cream-light' : 'text-charcoal hover:bg-cream-dark'
          }`}
        >
          <Key size={14} />
          <span>Change Password</span>
        </button>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded text-red-600 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 md:mt-4"
        >
          <Key size={14} className="rotate-185" />
          <span>Log Out</span>
        </button>
      </aside>

      {/* 2. TAB DETAILS PANEL (9 columns) */}
      <main className="md:col-span-9 rounded-lg border border-cream-dark bg-white p-6 shadow-sm">
        
        {/* A. ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="flex flex-col gap-6">
            <h3 className="font-serif text-base font-bold text-primary border-b border-cream-dark pb-2">Order History</h3>

            {ordersLoading ? (
              <div className="flex h-48 items-center justify-center">
                <Loader size={28} className="animate-spin text-primary" />
              </div>
            ) : orders.length === 0 ? (
              <p className="text-xs text-charcoal-light italic">No orders found. Add items to your cart to checkout!</p>
            ) : (
              <div className="flex flex-col gap-4">
                {orders.map((ord) => (
                  <div key={ord._id} className="rounded-lg border border-cream-dark p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
                    <div>
                      <span className="font-bold text-charcoal block">Order ID: #{ord._id}</span>
                      <span className="text-[10px] text-charcoal-light block mt-1">
                        Placed: {new Date(ord.createdAt).toLocaleDateString()} | Amount: <strong>INR {ord.finalAmount.toFixed(2)}</strong>
                      </span>
                      <span className="mt-2 inline-block rounded bg-primary-light/10 text-primary px-2 py-0.5 font-bold uppercase text-[9px]">
                        Status: {ord.orderStatus}
                      </span>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="rounded border border-cream-dark bg-cream-light py-1.5 px-3 text-[10px] font-bold text-charcoal hover:bg-cream-dark"
                      >
                        Track / View
                      </button>
                      <button
                        onClick={() => handleDownloadInvoice(ord._id)}
                        className="rounded bg-primary text-cream-light py-1.5 px-3 text-[10px] font-bold hover:bg-primary-dark"
                      >
                        Invoice
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* B. PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="flex flex-col gap-4">
            <h3 className="font-serif text-base font-bold text-primary border-b border-cream-dark pb-2">Account Details</h3>
            <form onSubmit={handleProfileUpdate} className="grid grid-cols-1 gap-4 max-w-md mt-2">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Email (Cannot Change)</label>
                <input
                  type="email"
                  disabled
                  value={user?.email}
                  className="rounded border border-cream-dark p-2 bg-cream-dark text-charcoal-light cursor-not-allowed"
                />
              </div>
              <button
                type="submit"
                className="mt-2 rounded bg-primary text-cream-light py-2 px-6 text-xs font-bold transition-all shadow self-start"
              >
                Save Profile
              </button>
            </form>
          </div>
        )}

        {/* C. ADDRESSES TAB */}
        {activeTab === 'addresses' && (
          <div className="flex flex-col gap-6">
            <h3 className="font-serif text-base font-bold text-primary border-b border-cream-dark pb-2">Saved Shipping Addresses</h3>

            {/* List addresses */}
            {addresses.length === 0 ? (
              <p className="text-xs text-charcoal-light italic">No addresses saved yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr, idx) => (
                  <div key={idx} className="rounded-lg border border-cream-dark p-4 flex flex-col gap-1.5 text-xs text-charcoal relative">
                    <span className="font-bold block">Address Book #{idx + 1}</span>
                    <span>{addr.street}</span>
                    <span>{addr.city}, {addr.state} - {addr.postalCode}</span>
                    <span>Phone: {addr.phone}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Add new address */}
            <form onSubmit={handleAddAddress} className="border-t border-cream-dark pt-6 flex flex-col gap-4 max-w-md">
              <h4 className="font-serif text-xs font-bold text-primary uppercase">Add Address Book Entry</h4>
              <div className="flex flex-col gap-1.5 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Street</label>
                <input
                  type="text"
                  required
                  value={addressForm.street}
                  onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-bold text-charcoal-light uppercase">City</label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-bold text-charcoal-light uppercase">State</label>
                  <input
                    type="text"
                    required
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-bold text-charcoal-light uppercase">ZIP Code</label>
                  <input
                    type="text"
                    required
                    value={addressForm.postalCode}
                    onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-bold text-charcoal-light uppercase">Phone</label>
                  <input
                    type="tel"
                    required
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                    className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded bg-primary text-cream-light py-2 px-6 text-xs font-bold transition-all shadow self-start mt-2"
              >
                Add Address
              </button>
            </form>
          </div>
        )}

        {/* D. WISHLIST TAB */}
        {activeTab === 'wishlist' && (
          <div className="flex flex-col gap-6">
            <h3 className="font-serif text-base font-bold text-primary border-b border-cream-dark pb-2">My Saved Items</h3>

            {wishlistProducts.length === 0 ? (
              <p className="text-xs text-charcoal-light italic">Your wishlist is currently empty.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {wishlistProducts.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* E. PASSWORD TAB */}
        {activeTab === 'password' && (
          <div className="flex flex-col gap-4">
            <h3 className="font-serif text-base font-bold text-primary border-b border-cream-dark pb-2">Change Password</h3>
            <form onSubmit={handlePasswordChange} className="grid grid-cols-1 gap-4 max-w-md mt-2">
              {pwdMsg.success && <p className="text-xs text-emerald-600 font-bold">{pwdMsg.success}</p>}
              {pwdMsg.error && <p className="text-xs text-red-600 font-bold">{pwdMsg.error}</p>}
              
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">Current Password</label>
                <input
                  type="password"
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase">New Password</label>
                <input
                  type="password"
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="mt-2 rounded bg-primary text-cream-light py-2 px-6 text-xs font-bold transition-all shadow self-start"
              >
                Update Password
              </button>
            </form>
          </div>
        )}
      </main>

      {/* TRACKING DETAILS MODAL POPUP */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-lg border shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-cream-light px-5 py-4 border-b flex justify-between items-center">
              <span className="font-serif text-sm font-bold text-primary">Track Order #{selectedOrder._id}</span>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-charcoal hover:text-primary text-xs font-bold"
              >
                Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex flex-col gap-6">
              
              {/* Order Tracking Timeline Graphic */}
              <div className="flex flex-col gap-4">
                <h4 className="text-xs font-bold text-charcoal uppercase tracking-wider">Delivery Milestone Timeline</h4>
                
                {/* Horizontal status line */}
                <div className="relative flex justify-between items-center mt-6">
                  {/* Background connector bar */}
                  <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-cream-dark z-0" />
                  
                  {/* Progress colored fill */}
                  <div
                    className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary z-0 transition-all duration-500"
                    style={{
                      width: `${(getStageIndex(selectedOrder.orderStatus) / (orderStages.length - 1)) * 100}%`,
                    }}
                  />

                  {orderStages.map((stage, idx) => {
                    const currentIdx = getStageIndex(selectedOrder.orderStatus);
                    const isActive = idx <= currentIdx;
                    return (
                      <div key={stage} className="relative z-10 flex flex-col items-center">
                        <div
                          className={`h-6 w-6 rounded-full flex items-center justify-center border transition-all ${
                            isActive
                              ? 'bg-primary border-primary text-white font-extrabold text-[10px]'
                              : 'bg-white border-cream-dark text-charcoal-light text-[9px]'
                          }`}
                        >
                          {isActive ? <CheckCircle2 size={12} className="fill-current text-white text-primary" /> : idx + 1}
                        </div>
                        <span className="text-[8px] uppercase font-bold text-charcoal mt-1.5 rotate-45 sm:rotate-0 translate-y-2 sm:translate-y-0 text-center">
                          {stage}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tracking ID details if shipped */}
              {selectedOrder.trackingId && (
                <div className="mt-8 rounded-lg bg-primary/5 p-4 border border-primary/20 flex items-center gap-3 text-xs text-charcoal">
                  <Truck size={24} className="text-primary shrink-0" />
                  <div>
                    <span className="font-bold block">Carrier Shipment Linked</span>
                    <span className="text-[10px] text-charcoal-light">Tracking Reference: <strong>{selectedOrder.trackingId}</strong></span>
                  </div>
                </div>
              )}

              {/* Full tracking log list */}
              <div className="flex flex-col gap-3 mt-4">
                <h4 className="text-xs font-bold text-charcoal uppercase tracking-wider">Tracking History Log</h4>
                <div className="border border-cream-dark rounded-lg overflow-hidden text-xs text-charcoal">
                  {selectedOrder.trackingHistory?.map((log, index) => (
                    <div key={index} className="flex justify-between p-3 border-b border-cream-dark last:border-b-0">
                      <div>
                        <span className="font-bold uppercase text-[10px] block text-primary">{log.status}</span>
                        <span className="text-charcoal-light mt-0.5 block">{log.comment}</span>
                      </div>
                      <span className="text-[9px] text-charcoal-light uppercase shrink-0">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
