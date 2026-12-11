import api from './api';

// ============================================
// SUPPLIER API SERVICE
// ============================================

// Lấy danh sách nhà cung cấp (có search, filter, phân trang)
export const getSuppliers = (params = {}) => {
  return api.get('/suppliers', { params });
};

// Lấy chi tiết nhà cung cấp
export const getSupplierById = (id) => {
  return api.get(`/suppliers/${id}`);
};

// Tạo nhà cung cấp mới
export const createSupplier = (data) => {
  return api.post('/suppliers', data);
};

// Cập nhật thông tin nhà cung cấp
export const updateSupplier = (id, data) => {
  return api.put(`/suppliers/${id}`, data);
};

// Khóa / Mở khóa nhà cung cấp
export const toggleSupplierStatus = (id) => {
  return api.patch(`/suppliers/${id}/toggle-status`);
};

// Xóa nhà cung cấp (khóa mềm)
export const deleteSupplier = (id) => {
  return api.delete(`/suppliers/${id}`);
};
