'use client';

import { useState, useEffect, useRef } from 'react';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { AnimatePresence, motion } from 'framer-motion';
import { useUIStore } from '@/store/uiStore';

const MOCK_ORDERS = [
  { id: 'RE847291', date: '12 Mar 2026', items: [{ name: 'Urban Flux Tee (M)', code: 'UFT', price: '₹2,199' }, { name: 'Block Core Set (L)', code: 'BCS', price: '₹3,099' }], status: 'shipped', activeStep: 2 },
  { id: 'RE731056', date: '5 Mar 2026', items: [{ name: 'Soft Drape Tee (S)', code: 'SDT', price: '₹2,499' }], status: 'delivered', activeStep: 4 },
  { id: 'RE612834', date: '1 Mar 2026', items: [{ name: 'Drift Wave Tee (M)', code: 'DWT', price: '₹2,399' }], status: 'processing', activeStep: 1 },
];

export default function OrderTrackingOverlay() {
  const { isOrderTrackingOpen, closeOrderTracking } = useUIStore();
  const [input, setInput] = useState('');
  const [result, setResult] = useState<(typeof MOCK_ORDERS)[0] | null | 'error'>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEscapeKey(closeOrderTracking, isOrderTrackingOpen);

  useEffect(() => {
    if (isOrderTrackingOpen) {
      setInput('');
      setResult(null);
      const t = setTimeout(() => inputRef.current?.focus(), 150);
      return () => clearTimeout(t);
    }
  }, [isOrderTrackingOpen]);

  const track = () => {
    const id = input.trim().toUpperCase();
    const order = MOCK_ORDERS.find((o) => o.id === id) ||
      (id.startsWith('RE') && id.length >= 8 ? MOCK_ORDERS[0] : null);
    setResult(order ?? 'error');
  };

  const STEPS = (order: (typeof MOCK_ORDERS)[0]) => [
    { label: 'Order Placed', sub: 'Payment confirmed', time: order.date },
    { label: 'Processing', sub: 'Preparing at warehouse', time: '+1 day' },
    { label: 'Shipped', sub: order.status === 'delivered' ? 'Dispatched' : order.activeStep >= 2 ? 'In transit' : 'Pending', time: order.activeStep >= 2 ? '+2 days' : '—' },
    { label: 'Out for Delivery', sub: order.status === 'delivered' ? 'With delivery partner' : 'Pending', time: order.activeStep >= 3 ? '+4 days' : '—' },
    { label: 'Delivered', sub: order.status === 'delivered' ? 'Successfully delivered' : 'Pending', time: order.status === 'delivered' ? '+5 days' : '—' },
  ];

  const statusBadge = (status: string) => ({
    class: { shipped: 'ot-status-shipped', processing: 'ot-status-processing', delivered: 'ot-status-delivered' }[status] ?? '',
    label: { shipped: 'Shipped', processing: 'Processing', delivered: 'Delivered' }[status] ?? status,
  });

  return (
    <AnimatePresence>
      {isOrderTrackingOpen && (
        <motion.div
          className="ot-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={(e) => e.target === e.currentTarget && closeOrderTracking()}
        >
          <motion.div
            className="ot-box"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="ot-box-header">
              <span className="ot-box-title">Track Order</span>
              <button
              className="overlay-close-x"
              onClick={closeOrderTracking}
              aria-label="Close"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
              </svg>
            </button>
            </div>

            <div className="ot-box-body">
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 20, lineHeight: 1.7 }}>
                Enter your order ID to track your delivery in real-time.
                <span style={{ color: 'var(--mid-gray)', marginLeft: 8, fontSize: 11 }}>Try: RE847291</span>
              </div>

              <div className="ot-input-row">
                <input
                  ref={inputRef}
                  className="ot-input"
                  placeholder="Enter Order ID (e.g. RE847291)"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && track()}
                />
                <button className="ot-track-btn" onClick={track}>Track</button>
              </div>

              {result === 'error' && (
                <div style={{ padding: 24, border: '1px solid rgba(239,35,60,0.2)', background: 'rgba(239,35,60,0.05)', fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
                  No order found for <strong style={{ color: 'var(--white)' }}>{input}</strong>. Please check and try again.
                </div>
              )}

              {result && result !== 'error' && (() => {
                const order = result;
                const badge = statusBadge(order.status);
                return (
                  <>
                    <div className="ot-order-card">
                      <div className="ot-order-meta">
                        <div>
                          <div className="ot-order-num">#{order.id}</div>
                          <div className="ot-order-date">Placed on {order.date}</div>
                        </div>
                        <div className={`ot-order-status ${badge.class}`}>{badge.label}</div>
                      </div>

                      <div className="ot-timeline">
                        {STEPS(order).map((step, i) => (
                          <div key={i} className={`ot-step${i < order.activeStep ? ' done' : ''}${i === order.activeStep ? ' active' : ''}`}>
                            <div className="ot-step-left">
                              <div className="ot-step-dot" />
                              <div className="ot-step-line" />
                            </div>
                            <div className="ot-step-content">
                              <div className="ot-step-label">{step.label}</div>
                              <div className="ot-step-sub">{step.sub}</div>
                              <div className="ot-step-time">{step.time}</div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--mid-gray)', marginBottom: 14 }}>
                        Items in this order
                      </div>
                      <div className="ot-items">
                        {order.items.map((item, i) => (
                          <div key={i} className="ot-item">
                            <div className="ot-item-thumb">{item.code}</div>
                            <div className="ot-item-name">{item.name}</div>
                            <div className="ot-item-price">{item.price}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="ot-delivery-note">
                      <strong>Estimated delivery:</strong> {order.status === 'delivered' ? 'Delivered' : '4–8 business days'} ·
                      Contact: <strong>support@rarease.com</strong>
                    </div>
                  </>
                );
              })()}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
