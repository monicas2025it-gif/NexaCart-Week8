import { useEffect, useState } from 'react'
import { supabase } from '../services/supabase'

export function useProducts({ categoryId, search, sort, minPrice, maxPrice, limit = 100, featured } = {}) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      if (!supabase) {
        setProducts([])
        setLoading(false)
        return
      }
      try {
        let query = supabase.from('products').select('*, category:categories(id, name)').eq('is_active', true)
        if (categoryId) query = query.eq('category_id', categoryId)
        if (search?.trim()) query = query.ilike('name', `%${search.trim().replace(/[%_]/g, '')}%`)
        if (minPrice) query = query.gte('price', Number(minPrice))
        if (maxPrice) query = query.lte('price', Number(maxPrice))
        if (featured) query = query.eq('is_featured', true)
        if (sort === 'price-asc') query = query.order('price', { ascending: true })
        else if (sort === 'price-desc') query = query.order('price', { ascending: false })
        else if (sort === 'popular') query = query.order('sold_count', { ascending: false })
        else query = query.order('created_at', { ascending: false })
        const { data, error: requestError } = await query.limit(limit)
        if (active) {
          setProducts(data || [])
          setError(requestError?.message || '')
        }
      } catch (requestError) {
        if (active) {
          setProducts([])
          setError(requestError.message || 'Unable to load products right now.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [categoryId, search, sort, minPrice, maxPrice, limit, featured])

  return { products, loading, error }
}
