import api from './api';

// ============================================
// STATISTIC API SERVICE
// ============================================

export const getOverviewStats = (params = {}) => {
  return api.get('/statistics/overview', { params });
};

export const getRevenueChart = (params = {}) => {
  return api.get('/statistics/revenue-chart', { params });
};

export const getTopProducts = (params = {}) => {
  return api.get('/statistics/top-products', { params });
};

export const getOrderStatusDistribution = (params = {}) => {
  return api.get('/statistics/order-status', { params });
};
