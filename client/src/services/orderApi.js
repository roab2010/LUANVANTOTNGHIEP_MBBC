import api from './api';

// ============================================
// ORDER API SERVICE
// ============================================

export const getOrders = (params = {}) => {
  return api.get('/orders', { params });
};

export const getMyOrders = (params = {}) => {
  return api.get('/orders/my-orders', { params });
};

export const getOrderById = (id) => {
  return api.get(`/orders/${id}`);
};

export const createOrder = (data) => {
  return api.post('/orders', data);
};

export const updateOrderStatus = (id, data) => {
  return api.put(`/orders/${id}/status`, data);
};

export const updateOrderAdminNote = (id, data) => {
  return api.put(`/orders/${id}/admin-note`, data);
};

export const cancelMyOrder = (id, data = {}) => {
  return api.put(`/orders/${id}/cancel`, data);
};

export const submitRefundBankInfo = (id, data) => {
  return api.put(`/orders/${id}/refund-bank-info`, data);
};

export const confirmOrderRefund = (id, data) => {
  return api.put(`/orders/${id}/confirm-refund`, data);
};

export const deleteOrder = (id) => {
  return api.delete(`/orders/${id}`);
};

export const createVnpayPaymentUrl = (data) => {
  return api.post('/payments/vnpay/create-url', data);
};

export const verifyVnpayReturn = (params) => {
  return api.get('/payments/vnpay/return', { params });
};
