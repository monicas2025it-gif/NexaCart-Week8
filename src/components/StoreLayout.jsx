import { Outlet } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'

export default function StoreLayout() {
  return <><Header /><main className="page-main"><Outlet /></main><Footer /></>
}
