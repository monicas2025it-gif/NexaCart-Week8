import { Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from './AdminLayout'
import Dashboard from './Dashboard'
import ProductsAdmin from './ProductsAdmin'
import CategoriesAdmin from './CategoriesAdmin'
import OrdersAdmin from './OrdersAdmin'
import CustomersAdmin from './CustomersAdmin'
import InventoryAdmin from './InventoryAdmin'
import OffersAdmin from './OffersAdmin'
import StoreSettingsAdmin from './StoreSettingsAdmin'
import ReturnsAdmin from './ReturnsAdmin'

export default function AdminPage() {
  return <Routes><Route element={<AdminLayout />}>
    <Route index element={<Dashboard />} />
    <Route path="products" element={<ProductsAdmin />} />
    <Route path="categories" element={<CategoriesAdmin />} />
    <Route path="orders" element={<OrdersAdmin />} />
    <Route path="returns" element={<ReturnsAdmin />} />
    <Route path="customers" element={<CustomersAdmin />} />
    <Route path="inventory" element={<InventoryAdmin />} />
    <Route path="sales" element={<Dashboard analytics />} />
    <Route path="analytics" element={<Dashboard analytics />} />
    <Route path="offers" element={<OffersAdmin />} />
    <Route path="settings" element={<StoreSettingsAdmin />} />
    <Route path="*" element={<Navigate to="/admin" replace />} />
  </Route></Routes>
}
