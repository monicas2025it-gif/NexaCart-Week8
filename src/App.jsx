import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import StoreLayout from './components/StoreLayout'
import { RequireAdmin, RequireAuth } from './components/RouteGuards'
import { Loading } from './components/Feedback'
import { isSupabaseConfigured } from './services/supabase'

const HomePage = lazy(() => import('./pages/HomePage'))
const ProductsPage = lazy(() => import('./pages/ProductsPage'))
const ProductPage = lazy(() => import('./pages/ProductPage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const AuthActionPage = lazy(() => import('./pages/AuthActionPage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const WishlistPage = lazy(() => import('./pages/WishlistPage'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'))
const OrdersPage = lazy(() => import('./pages/OrdersPage'))
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const AdminPage = lazy(() => import('./admin/AdminPage'))

function SetupNotice() {
  if (isSupabaseConfigured) return null
  return <div className="setup-notice"><strong>Supabase setup needed.</strong> Add the project URL and anon key to <code>.env</code>, then restart the dev server. Browse pages will show live database results once configured.</div>
}

export default function App() {
  return <><SetupNotice /><Suspense fallback={<Loading />}><Routes>
    <Route element={<StoreLayout />}>
      <Route index element={<HomePage />} />
      <Route path="products" element={<ProductsPage />} />
      <Route path="product/:id" element={<ProductPage />} />
      <Route path="login" element={<AuthPage />} />
      <Route path="signup" element={<AuthPage signup />} />
      <Route path="auth/callback" element={<AuthActionPage mode="callback" />} />
      <Route path="forgot-password" element={<AuthActionPage mode="forgot" />} />
      <Route path="reset-password" element={<AuthActionPage mode="reset" />} />
      <Route path="cart" element={<CartPage />} />
      <Route path="wishlist" element={<WishlistPage />} />
      <Route path="checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
      <Route path="orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />
      <Route path="orders/:id" element={<RequireAuth><OrderDetailPage /></RequireAuth>} />
      <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
    <Route path="/admin/*" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
  </Routes></Suspense></>
}
