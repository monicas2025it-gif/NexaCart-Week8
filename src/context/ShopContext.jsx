import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../services/supabase'

const ShopContext = createContext(null)

export function ShopProvider({ children }) {
  const { user } = useAuth()
  const [cart, setCart] = useState([])
  const [wishlist, setWishlist] = useState([])
  const [refreshKey, setRefreshKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [shippingThreshold, setShippingThreshold] = useState(1999)

  async function refresh() {
    if (!supabase || !user) {
      setCart([])
      setWishlist([])
      return
    }
    const [cartResult, wishResult] = await Promise.all([
      supabase.from('cart_items').select('id, quantity, product:products(*,category:categories(name))').eq('user_id', user.id),
      supabase.from('wishlist_items').select('id, product:products(*,category:categories(name))').eq('user_id', user.id),
    ])
    if (cartResult.error) console.error('Unable to load cart:', cartResult.error.message)
    if (wishResult.error) console.error('Unable to load wishlist:', wishResult.error.message)
    setCart(cartResult.data || [])
    setWishlist(wishResult.data || [])
  }

  useEffect(() => { refresh() }, [user?.id, refreshKey])
  useEffect(() => {
    if (!supabase) return
    supabase.from('store_settings').select('free_shipping_threshold').eq('id', 1).maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error('Unable to load store settings:', error.message)
        if (data) setShippingThreshold(Number(data.free_shipping_threshold))
      })
      .catch((error) => console.error('Unable to load store settings:', error.message))
  }, [])

  async function addToCart(product, quantity = 1) {
    if (!user) return { error: 'Please log in to add items to your cart.' }
    if (product.stock_quantity < quantity) return { error: 'There is not enough stock for that quantity.' }
    setBusy(true)
    try {
      const { data: existing, error: lookupError } = await supabase
        .from('cart_items').select('id, quantity').eq('user_id', user.id).eq('product_id', product.id).maybeSingle()
      if (lookupError) return { error: lookupError.message }
      const nextQuantity = (existing?.quantity || 0) + quantity
      if (nextQuantity > product.stock_quantity) return { error: 'That quantity exceeds available stock.' }
      const result = existing
        ? await supabase.from('cart_items').update({ quantity: nextQuantity }).eq('id', existing.id)
        : await supabase.from('cart_items').insert({ user_id: user.id, product_id: product.id, quantity })
      if (result.error) return { error: result.error.message }
      await refresh()
      return { error: null }
    } catch (error) {
      return { error: error.message || 'Unable to update your cart right now.' }
    } finally {
      setBusy(false)
    }
  }

  async function setQuantity(item, quantity) {
    if (quantity < 1) return removeFromCart(item.id)
    if (quantity > item.product.stock_quantity) return { error: 'That quantity exceeds available stock.' }
    try {
      const { error } = await supabase.from('cart_items').update({ quantity }).eq('id', item.id)
      if (!error) await refresh()
      return { error: error?.message || null }
    } catch (error) {
      return { error: error.message || 'Unable to update your cart right now.' }
    }
  }

  async function removeFromCart(id) {
    try {
      const { error } = await supabase.from('cart_items').delete().eq('id', id)
      if (!error) await refresh()
      return { error: error?.message || null }
    } catch (error) {
      return { error: error.message || 'Unable to remove this item right now.' }
    }
  }

  async function toggleWishlist(product) {
    if (!user) return { error: 'Please log in to save wishlist items.' }
    const found = wishlist.find((entry) => entry.product?.id === product.id)
    try {
      const result = found
        ? await supabase.from('wishlist_items').delete().eq('id', found.id)
        : await supabase.from('wishlist_items').insert({ user_id: user.id, product_id: product.id })
      if (!result.error) await refresh()
      return { error: result.error?.message || null }
    } catch (error) {
      return { error: error.message || 'Unable to update your wishlist right now.' }
    }
  }

  const value = useMemo(() => ({
    cart, wishlist, busy, refresh, shippingThreshold,
    itemCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    cartTotal: cart.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0),
    addToCart, setQuantity, removeFromCart, toggleWishlist,
    isWishlisted: (id) => wishlist.some((item) => item.product?.id === id),
    reload: () => setRefreshKey((key) => key + 1),
  }), [cart, wishlist, busy])

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

export const useShop = () => useContext(ShopContext)
