document.addEventListener('DOMContentLoaded', function(){
  // Open/close cart drawer
  function openCart(){
    const drawer = document.getElementById('cart-drawer');
    if(!drawer) return;
    drawer.setAttribute('aria-hidden','false');
  }
  function closeCart(){
    const drawer = document.getElementById('cart-drawer');
    if(!drawer) return;
    drawer.setAttribute('aria-hidden','true');
  }

  document.body.addEventListener('click', function(e){
    const add = e.target.closest('.add-to-cart');
    if(add){
      e.preventDefault();
      const variantId = add.getAttribute('data-variant-id');
      if(!variantId) return;
      add.classList.add('loading');
      fetch('/cart/add.js', {
        method: 'POST',
        headers: {'Content-Type':'application/json','Accept':'application/json'},
        body: JSON.stringify({id: variantId, quantity: 1})
      }).then(r=>{
        if(!r.ok) throw new Error('Network response not ok');
        return r.json();
      }).then(item=>{
        add.classList.remove('loading');
        openCart();
        refreshCart();
      }).catch(err=>{
        console.warn('Add-to-cart failed, using local demo fallback.', err);
        add.classList.remove('loading');
        simulateLocalAdd(variantId, add);
      });
    }

    const qv = e.target.closest('.quick-view');
    if(qv){
      e.preventDefault();
      const handle = qv.getAttribute('data-product-handle');
      if(!handle) return;
      openQuickView(handle);
    }

    if(e.target.matches('[data-drawer-close]') || e.target.closest('[data-drawer-close]')){
      closeCart();
    }
  });

  // Refresh cart drawer contents
  function refreshCart(){
    // Try live cart endpoint; if it fails, use demo cart from localStorage
    fetch('/cart.js', {credentials:'same-origin'}).then(r=>{
      if(!r.ok) throw new Error('No cart');
      return r.json();
    }).then(cart=>{
      renderCartItems(cart.items);
    }).catch(()=>{
      const demo = JSON.parse(localStorage.getItem('demo_cart')||'[]');
      renderCartItems(demo);
    });
  }

  function renderCartItems(items){
    const container = document.querySelector('[data-cart-items]');
    if(!container) return;
    if(!items || items.length === 0){
      container.innerHTML = '<p class="muted">Your cart is empty.</p>';
      return;
    }
    container.innerHTML = '';
    items.forEach(it=>{
      const el = document.createElement('div');
      el.className = 'cart-item';
      el.innerHTML = `
        <div class="cart-item__info">
          <div class="cart-item__title">${escapeHtml(it.product_title||it.title||'Item')}</div>
          <div class="cart-item__qty">Qty: ${it.quantity||1}</div>
        </div>
        <div class="cart-item__price">${it.final_line_price ? (Shopify.formatMoney ? Shopify.formatMoney(it.final_line_price) : (it.final_line_price/100).toFixed(2)) : (it.price ? (it.price/100).toFixed(2) : '')}</div>
      `;
      container.appendChild(el);
    });
  }

  // Local demo fallback: simulate adding to cart and persist in localStorage
  function simulateLocalAdd(variantId, buttonEl){
    const demo = JSON.parse(localStorage.getItem('demo_cart')||'[]');
    // try to find existing
    let item = demo.find(i=>i.variant_id==variantId);
    if(item) item.quantity = (item.quantity||1)+1;
    else demo.push({variant_id: variantId, title: 'Demo product', quantity: 1, price: 1000});
    localStorage.setItem('demo_cart', JSON.stringify(demo));
    openCart();
    refreshCart();
  }

  function escapeHtml(str){ return String(str).replace(/[&"'<>]/g,function(s){return{'&':'&amp;','"':'&quot;','\'':'&#39;','<':'&lt;','>':'&gt;'}[s];}); }

  // Quick view: fetch product JSON and show modal
  function openQuickView(handle){
    fetch(`/products/${handle}.js`).then(r=>r.json()).then(product=>{
      showQuickViewModal(product);
    }).catch(err=>console.error(err));
  }

  function showQuickViewModal(product){
    let modal = document.getElementById('quick-view-modal');
    if(!modal){
      modal = document.createElement('div');
      modal.id = 'quick-view-modal';
      modal.className = 'quick-view-modal';
      modal.innerHTML = `
        <div class="quick-view__backdrop"></div>
        <div class="quick-view__panel">
          <button class="quick-view__close">&times;</button>
          <div class="quick-view__body"></div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector('.quick-view__backdrop').addEventListener('click', ()=>modal.remove());
      modal.querySelector('.quick-view__close').addEventListener('click', ()=>modal.remove());
    }
    const body = modal.querySelector('.quick-view__body');
    body.innerHTML = `
      <h3>${escapeHtml(product.title)}</h3>
      <img src="${product.images && product.images[0] ? product.images[0] : ''}" alt="${escapeHtml(product.title)}" style="max-width:100%">
      <p class="price">${product.price/100}</p>
      <button class="btn add-to-cart" data-variant-id="${product.variants[0].id}">Add to cart</button>
    `;
  }

  // Initial refresh
  refreshCart();
});
