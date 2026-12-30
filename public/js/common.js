// Picture shown when a product photo is missing
const PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='100%' height='100%' fill='%23f2e3c6'/><text x='50%' y='50%' font-size='64' text-anchor='middle' dominant-baseline='middle'>🏺</text></svg>";

// Shows 1299 as ₹1,299
const money = n => '₹' + Number(n).toLocaleString('en-IN');

// Makes text safe to show on a page
const esc = s => String(s).replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

// Talks to our server
async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

// ---------- The cart (saved in the browser) ----------
const Cart = {
  get() {
    try { return JSON.parse(localStorage.getItem('cart')) || []; }
    catch { return []; }
  },
  save(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateBadge();
  },
  add(product, qty = 1) {
    const cart = this.get();
    const found = cart.find(i => i.id === product.id);
    if (found) {
      found.quantity += qty;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: qty
      });
    }
    this.save(cart);
  },
  setQty(id, qty) {
    let cart = this.get();
    if (qty < 1) {
      cart = cart.filter(i => i.id !== id);
    } else {
      cart.find(i => i.id === id).quantity = qty;
    }
    this.save(cart);
  },
  remove(id) { this.save(this.get().filter(i => i.id !== id)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((sum, i) => sum + i.quantity, 0); },
  total() { return this.get().reduce((sum, i) => sum + i.price * i.quantity, 0); }
};

// Updates the little number next to the cart icon
function updateBadge() {
  const badge = document.getElementById('cart-count');
  if (badge) badge.textContent = Cart.count();
}

// ---------- The top menu bar ----------
async function renderNav() {
  let user = null;
  try { user = (await api('/api/me')).user; } catch {}

  document.getElementById('site-header').innerHTML = `
    <div class="nav">
      <a class="logo" href="/">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <path d="M40 54 Q26 72 40 94 Q60 104 80 94 Q94 72 80 54 Z" fill="#C8342B" stroke="#1B1B1B" stroke-width="2.5"/>
          <rect x="46" y="44" width="28" height="11" fill="#C8342B" stroke="#1B1B1B" stroke-width="2.5"/>
          <rect x="41" y="37" width="38" height="9" rx="2" fill="#FFF4D6" stroke="#1B1B1B" stroke-width="2.5"/>
          <path d="M33 68 H87" stroke="#FFF4D6" stroke-width="3"/>
          <path d="M36 82 l6 -7 6 7 6 -7 6 7 6 -7 6 7 6 -7 6 7" fill="none" stroke="#D4A24C" stroke-width="2.5" stroke-linejoin="round"/>
          <ellipse cx="90" cy="24" rx="20" ry="14" fill="#7A4A2E" stroke="#1B1B1B" stroke-width="2.5"/>
          <polygon points="79,34 75,45 88,37" fill="#7A4A2E" stroke="#1B1B1B" stroke-width="2.5" stroke-linejoin="round"/>
          <circle cx="90" cy="24" r="5" fill="#D4A24C"/>
          <circle cx="80" cy="24" r="2" fill="#D4A24C"/>
          <circle cx="100" cy="24" r="2" fill="#D4A24C"/>
        </svg>
        <span class="wordmark"><span class="name">Terra<b>Tales</b></span><small>Handmade · Heartfelt · Timeless</small></span>
      </a>
      <nav>
        <a href="/">Shop</a>
                <a href="/map.html">Craft Map</a>
        ${user
          ? `<a href="/orders.html">My Orders</a>
             <a href="#" id="logout">Logout (${esc(user.name)})</a>`
          : `<a href="/login.html">Login</a>
             <a href="/register.html">Register</a>`}
        <a href="/cart.html" class="cart-link">Cart (<span id="cart-count">0</span>)</a>
                <button id="theme-toggle" class="theme-toggle" type="button" aria-label="Switch between day and evening mode" title="Day / evening mode">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path class="flame" d="M16 15 Q10 10 16 2 Q22 10 16 15 Z"/>
            <path d="M4 17 Q16 31 28 17 Z" fill="#C8342B" stroke="#1B1B1B" stroke-width="2" stroke-linejoin="round"/>
          </svg>
        </button>
      </nav>
    </div>`;

  updateBadge();
  const toggle = document.getElementById('theme-toggle');
  toggle.onclick = () => {
    const root = document.documentElement;
    const isEvening = root.getAttribute('data-theme') === 'evening';
    if (isEvening) {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', 'evening');
    }
    try { localStorage.setItem('theme', isEvening ? 'day' : 'evening'); } catch (e) {}
  };
  const logout = document.getElementById('logout');
  if (logout) {
    logout.onclick = async e => {
      e.preventDefault();
      await api('/api/logout', { method: 'POST' });
      location.href = '/';
    };
  }
  return user;
}

// A small popup message, like "Added to cart"
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}
// Adds the AI-generated images note to the footer on every page
(function renderAiImageNote() {
  document.addEventListener('DOMContentLoaded', () => {
    const footer = document.querySelector('footer');
    if (!footer) return;
    if (footer.querySelector('.ai-image-note')) return;

    const note = document.createElement('p');
    note.className = 'credit ai-image-note';
    note.textContent = 'Note: Product images are AI-GENERATED for DEMO purposes.';
    footer.appendChild(note);
  });
})();
