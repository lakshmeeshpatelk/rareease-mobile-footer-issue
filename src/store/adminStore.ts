'use client';

import { create } from 'zustand';
import { MOCK_ADMIN_ORDERS, type AdminOrder } from '@/lib/adminData';
import { MOCK_PRODUCTS } from '@/lib/mockData';
import type { Product } from '@/types';

// Auth lives in sessionStorage (same as admin/page.tsx)
const AUTH_KEY = 'rareease-admin-auth';

interface AdminState {
  isAuthenticated: boolean;
  activeSection: string;
  orders: AdminOrder[];
  products: Product[];
  toast: { msg: string; type: 'success' | 'error' } | null;

  login: (password: string) => boolean;
  logout: () => void;
  checkAuth: () => void;
  setSection: (s: string) => void;
  updateOrderStatus: (id: string, status: AdminOrder['status']) => void;
  toggleProductActive: (id: string) => void;
  toggleProductFeatured: (id: string) => void;
  updateProductPrice: (id: string, price: number, originalPrice?: number) => void;
  updateProductBadge: (id: string, badge: string) => void;
  updateVariantStock: (productId: string, variantId: string, qty: number) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  clearToast: () => void;
}

export const useAdminStore = create<AdminState>((set, get) => ({
  isAuthenticated: false,
  activeSection: 'dashboard',
  orders: MOCK_ADMIN_ORDERS,
  products: MOCK_PRODUCTS,
  toast: null,

  login: (password) => {
    const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || 'rareease2025';
    if (password === ADMIN_PASSWORD) {
      if (typeof window !== 'undefined') sessionStorage.setItem(AUTH_KEY, '1');
      set({ isAuthenticated: true });
      return true;
    }
    return false;
  },

  logout: () => {
    if (typeof window !== 'undefined') sessionStorage.removeItem(AUTH_KEY);
    set({ isAuthenticated: false, activeSection: 'dashboard' });
  },

  checkAuth: () => {
    if (typeof window !== 'undefined' && sessionStorage.getItem(AUTH_KEY) === '1')
      set({ isAuthenticated: true });
  },

  setSection: (s) => set({ activeSection: s }),

  updateOrderStatus: (id, status) =>
    set((state) => ({ orders: state.orders.map((o) => o.id === id ? { ...o, status } : o) })),

  toggleProductActive: (id) =>
    set((state) => ({ products: state.products.map((p) => p.id === id ? { ...p, is_active: !p.is_active } : p) })),

  toggleProductFeatured: (id) =>
    set((state) => ({ products: state.products.map((p) => p.id === id ? { ...p, is_featured: !p.is_featured } : p) })),

  updateProductPrice: (id, price, originalPrice) =>
    set((state) => ({ products: state.products.map((p) => p.id === id ? { ...p, price, original_price: originalPrice } : p) })),

  updateProductBadge: (id, badge) =>
    set((state) => ({ products: state.products.map((p) => p.id === id ? { ...p, badge: badge || undefined } : p) })),

  updateVariantStock: (productId, variantId, qty) =>
    set((state) => ({
      products: state.products.map((p) => {
        if (p.id !== productId) return p;
        return { ...p, inventory: p.inventory?.map((inv) => inv.variant_id === variantId ? { ...inv, quantity: qty } : inv) };
      }),
    })),

  showToast: (msg, type = 'success') => {
    set({ toast: { msg, type } });
    setTimeout(() => get().clearToast(), 3000);
  },

  clearToast: () => set({ toast: null }),
}));
