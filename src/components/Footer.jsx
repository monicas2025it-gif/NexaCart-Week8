import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand"><Link to="/" className="brand"><span className="brand-mark">N</span><span>Nexa<span>Cart</span><small>FIND YOUR NEXT FAVORITE</small></span></Link><p>Good things for every day. Explore the little things that make life feel more like you.</p></div>
        <div><h4>Explore</h4><Link to="/products">All products</Link><Link to="/products?sort=popular">Bestsellers</Link><Link to="/products?sort=newest">New arrivals</Link></div>
        <div><h4>Your account</h4><Link to="/account">My account</Link><Link to="/orders">Order tracking</Link><Link to="/wishlist">Wishlist</Link></div>
        <div><h4>Need a hand?</h4><a href="mailto:hello@nexacart.example">hello@nexacart.example</a><span>Mon–Sat, 9am–6pm IST</span><span>Made for everyday discovery.</span></div>
      </div>
      <div className="footer-bottom"><div className="container"><span>© {new Date().getFullYear()} NexaCart. All rights reserved.</span><span>Secure shopping · Cash on Delivery available</span></div></div>
    </footer>
  )
}
