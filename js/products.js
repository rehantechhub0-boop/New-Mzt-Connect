/**
 * MZG Connect - Dedicated Products & Services Catalog Engine
 * Supports ?shop=id filtering, multi-item tick-mark selection, price sorting,
 * and shop-grouped WhatsApp inquiry builder.
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const state = {
    selectedGroup: 'all',
    selectedShopId: 'all',
    searchQuery: '',
    sortBy: 'default',
    selectedKeys: new Set()
  };

  // Build flat catalog list from all 10 verified businesses
  const allCatalogItems = [];
  businesses.forEach(shop => {
    if (shop.products && shop.products.length > 0) {
      shop.products.forEach((prod, idx) => {
        allCatalogItems.push({
          uid: `${shop.id}-${idx}`,
          shopId: shop.id,
          shopName: shop.name,
          shopCategory: shop.category,
          categorySlug: shop.categorySlug,
          whatsapp: shop.whatsapp,
          hasUnconfirmedContact: !!shop.hasUnconfirmedContact,
          name: prod.name,
          description: prod.description || '',
          price: prod.price || 'Ask Price',
          numericPrice: parsePrice(prod.price),
          image: prod.image || shop.image
        });
      });
    } else if (shop.services && shop.services.length > 0) {
      shop.services.forEach((srv, idx) => {
        allCatalogItems.push({
          uid: `${shop.id}-srv-${idx}`,
          shopId: shop.id,
          shopName: shop.name,
          shopCategory: shop.category,
          categorySlug: shop.categorySlug,
          whatsapp: shop.whatsapp,
          hasUnconfirmedContact: !!shop.hasUnconfirmedContact,
          name: srv,
          description: `Verified service at ${shop.name}`,
          price: shop.priceRange || 'Ask Price',
          numericPrice: parsePrice(shop.priceRange),
          image: shop.image
        });
      });
    }
  });

  // DOM Elements
  const header = document.getElementById('main-header');
  const sideDockNav = document.getElementById('side-dock-nav');
  const scrollProgressBar = document.getElementById('scroll-progress-bar');
  const backToTopBtn = document.getElementById('back-to-top-btn');
  const mobileMenuToggleBtn = document.getElementById('mobile-menu-toggle-btn');
  const mobileMenuSheet = document.getElementById('mobile-menu-sheet');

  const catalogEyebrow = document.getElementById('catalog-eyebrow');
  const catalogHeading = document.getElementById('catalog-heading');
  const catalogCountBadge = document.getElementById('catalog-count-badge');
  const catalogGrid = document.getElementById('catalog-grid');
  const catalogShopSelect = document.getElementById('catalog-shop-select');
  const catalogSortSelect = document.getElementById('catalog-sort-select');
  const catalogSearchInput = document.getElementById('catalog-search-input');
  const catalogResetBtn = document.getElementById('catalog-reset-btn');
  const filterPills = document.querySelectorAll('.filter-tab-pill');

  const inquiryBar = document.getElementById('catalog-inquiry-bar');
  const catalogBarText = document.getElementById('catalog-bar-text');
  const catalogSendWaBtn = document.getElementById('catalog-send-wa-btn');
  const catalogClearBtn = document.getElementById('catalog-clear-btn');

  const waModal = document.getElementById('catalog-wa-modal');
  const closeWaModalBtn = document.getElementById('close-wa-modal-btn');
  const waModalBody = document.getElementById('catalog-wa-modal-body');

  function parsePrice(str) {
    if (!str) return 999999;
    const cleaned = String(str).replace(/,/g, '');
    const match = cleaned.match(/\d+/);
    return match ? parseInt(match[0], 10) : 999999;
  }

  function matchesGroup(slug, group) {
    if (group === 'all') return true;
    if (group === 'food') return slug === 'bakery' || slug === 'restaurant';
    if (group === 'fashion') return slug === 'boutique' || slug === 'tailor';
    if (group === 'beauty') return slug === 'beauty-parlour' || slug === 'gift-shop';
    if (group === 'services') return slug === 'tuition-centre' || slug === 'mobile';
    return slug === group;
  }

  function populateShopSelect() {
    if (!catalogShopSelect) return;
    businesses.forEach(shop => {
      const opt = document.createElement('option');
      opt.value = String(shop.id);
      opt.textContent = `${shop.name} (${shop.products ? shop.products.length : 0} items)`;
      catalogShopSelect.appendChild(opt);
    });
  }

  function checkQueryParam() {
    const params = new URLSearchParams(window.location.search);
    const shopParam = params.get('shop');
    if (shopParam) {
      const id = parseInt(shopParam, 10);
      const shop = businesses.find(b => b.id === id);
      if (shop) {
        state.selectedShopId = String(shop.id);
        if (catalogShopSelect) catalogShopSelect.value = state.selectedShopId;
        updateCatalogHeader(shop);
      }
    }
  }

  function updateCatalogHeader(shop) {
    if (shop) {
      if (catalogEyebrow) catalogEyebrow.textContent = `${shop.category} • ${shop.landmark}`;
      if (catalogHeading) catalogHeading.textContent = `${shop.name} — Full Catalog`;
    } else {
      if (catalogEyebrow) catalogEyebrow.textContent = `Muzaffargarh • Verified Store Catalog`;
      if (catalogHeading) catalogHeading.textContent = `All Verified Products & Services`;
    }
  }

  function getFilteredItems() {
    const items = allCatalogItems.filter(item => {
      if (state.selectedShopId !== 'all' && String(item.shopId) !== state.selectedShopId) {
        return false;
      }
      if (!matchesGroup(item.categorySlug, state.selectedGroup)) {
        return false;
      }
      if (state.searchQuery.trim()) {
        const q = state.searchQuery.toLowerCase().trim();
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.shopName.toLowerCase().includes(q) &&
          !item.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    if (state.sortBy === 'price-asc') {
      items.sort((a, b) => a.numericPrice - b.numericPrice);
    } else if (state.sortBy === 'price-desc') {
      items.sort((a, b) => b.numericPrice - a.numericPrice);
    }

    return items;
  }

  function renderCatalog() {
    if (!catalogGrid) return;
    const items = getFilteredItems();

    if (catalogCountBadge) {
      catalogCountBadge.textContent = `${items.length} Verified Item${items.length === 1 ? '' : 's'}`;
    }

    if (items.length === 0) {
      catalogGrid.innerHTML = `
        <div class="col-span-full py-16 text-center space-y-3 bg-white rounded-3xl border border-[#E5E7EB] p-8">
          <h3 class="text-lg font-bold text-[#111827]">No matching items found</h3>
          <p class="text-xs sm:text-sm text-[#4B5563]">Try resetting your shop or category filters.</p>
          <button id="empty-reset-btn" class="px-5 py-2.5 rounded-xl bg-[#059669] text-white text-xs font-bold cursor-pointer">
            Show All Items
          </button>
        </div>
      `;
      document.getElementById('empty-reset-btn')?.addEventListener('click', resetFilters);
      refreshIcons();
      return;
    }

    // Group items cleanly by Category (zero mixed-up list)
    const groupedByCategory = new Map();
    items.forEach(item => {
      const cat = item.shopCategory || 'Other';
      if (!groupedByCategory.has(cat)) groupedByCategory.set(cat, []);
      groupedByCategory.get(cat).push(item);
    });

    catalogGrid.innerHTML = Array.from(groupedByCategory.entries()).map(([catName, catItems]) => {
      const shopNames = [...new Set(catItems.map(i => i.shopName))].join(', ');
      return `
        <section class="space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#E5E7EB]">
            <div class="flex items-center gap-2.5">
              <span class="w-2.5 h-2.5 rounded-full bg-[#059669]"></span>
              <h2 class="text-lg sm:text-xl font-extrabold text-[#111827] tracking-tight">${catName}</h2>
              <span class="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-bold">${catItems.length} Item${catItems.length > 1 ? 's' : ''}</span>
            </div>
            <span class="text-xs font-medium text-[#4B5563]">${shopNames}</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            ${catItems.map((item, idx) => {
              const isSelected = state.selectedKeys.has(item.uid);
              return `
                <article class="product-select-card business-card card-enter ${isSelected ? 'selected' : ''} flex flex-col justify-between overflow-hidden" data-uid="${item.uid}" style="animation-delay: ${Math.min(idx * 30, 240)}ms;">
                  <div class="relative w-full aspect-[4/3] bg-[#F8FAFC] overflow-hidden">
                    <img src="${item.image}" alt="${item.name}" loading="lazy" class="w-full h-full object-cover">
                    <div class="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] font-bold text-[#059669] shadow-sm">
                      ${item.shopName}
                    </div>
                  </div>

                  <div class="p-4 flex-1 flex items-center justify-between gap-3">
                    <div class="min-w-0 space-y-1">
                      <h3 class="text-xs sm:text-sm font-bold text-[#111827] truncate">${item.name}</h3>
                      <p class="text-[11px] text-[#4B5563] line-clamp-1">${item.description}</p>
                      <div class="text-xs font-semibold text-[#059669]">${item.price}</div>
                    </div>

                    <div class="tick-circle" aria-hidden="true">
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }).join('');

    catalogGrid.querySelectorAll('.product-select-card').forEach(card => {
      card.addEventListener('click', () => {
        const uid = card.dataset.uid;
        if (state.selectedKeys.has(uid)) {
          state.selectedKeys.delete(uid);
          card.classList.remove('selected');
        } else {
          state.selectedKeys.add(uid);
          card.classList.add('selected');
        }
        updateInquiryBar();
      });
    });

    refreshIcons();
  }

  function updateInquiryBar() {
    const count = state.selectedKeys.size;
    if (count > 0) {
      catalogBarText.textContent = `${count} Item${count > 1 ? 's' : ''} Selected`;
      inquiryBar.classList.remove('hidden-bar');
      inquiryBar.classList.add('visible-bar');
      if (backToTopBtn) backToTopBtn.classList.add('shifted-up');
    } else {
      inquiryBar.classList.remove('visible-bar');
      inquiryBar.classList.add('hidden-bar');
      if (backToTopBtn) backToTopBtn.classList.remove('shifted-up');
    }
  }

  function handleSendWhatsApp() {
    const selectedItems = allCatalogItems.filter(i => state.selectedKeys.has(i.uid));
    if (selectedItems.length === 0) return;

    // Group by shopId
    const byShop = new Map();
    selectedItems.forEach(item => {
      if (!byShop.has(item.shopId)) byShop.set(item.shopId, []);
      byShop.get(item.shopId).push(item);
    });

    // If all selected items belong to 1 confirmed shop, open WhatsApp directly
    if (byShop.size === 1) {
      const [shopId, items] = Array.from(byShop.entries())[0];
      const shop = businesses.find(b => b.id === shopId);
      if (shop && !shop.hasUnconfirmedContact) {
        const list = items.map(i => `${i.name} (${i.price})`).join(', ');
        const msg = `Assalam-o-Alaikum ${shop.name}, maine MZG Connect par aapki shop dekhi. Mujhe in cheezon ki detail/price chahiye: ${list}.`;
        window.open(`https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank');
        return;
      }
    }

    // Multiple shops (or unconfirmed contact): show grouped WhatsApp modal
    waModalBody.innerHTML = Array.from(byShop.entries()).map(([shopId, items]) => {
      const shop = businesses.find(b => b.id === shopId);
      const list = items.map(i => `${i.name} (${i.price})`).join(', ');
      const msg = `Assalam-o-Alaikum ${shop.name}, maine MZG Connect par aapki shop dekhi. Mujhe in cheezon ki detail/price chahiye: ${list}.`;
      const waUrl = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(msg)}`;

      return `
        <div class="p-4 rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-extrabold text-[#111827]">${shop.name}</span>
            <span class="text-[11px] font-semibold text-[#059669]">${items.length} Item${items.length > 1 ? 's' : ''}</span>
          </div>
          <ul class="text-xs text-[#4B5563] space-y-1 list-disc list-inside">
            ${items.map(i => `<li><strong class="text-[#111827]">${i.name}</strong> — ${i.price}</li>`).join('')}
          </ul>
          ${shop.hasUnconfirmedContact
            ? `<div class="text-xs font-semibold text-[#4B5563] bg-white border border-[#E5E7EB] rounded-xl py-2 px-3 text-center">Contact Updating • In-Store Visit Only</div>`
            : `<a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-1.5 bg-[#059669] hover:bg-[#047857] text-white py-2.5 px-4 rounded-xl text-xs font-bold transition-colors"><i data-lucide="message-circle" class="w-3.5 h-3.5"></i><span>Message ${shop.name} on WhatsApp</span></a>`
          }
        </div>
      `;
    }).join('');

    waModal.classList.remove('closed');
    waModal.classList.add('open');
    document.body.classList.add('overflow-hidden');
    refreshIcons();
  }

  function closeWaModal() {
    waModal?.classList.remove('open');
    waModal?.classList.add('closed');
    document.body.classList.remove('overflow-hidden');
  }

  function resetFilters() {
    state.selectedGroup = 'all';
    state.selectedShopId = 'all';
    state.searchQuery = '';
    state.sortBy = 'default';
    if (catalogShopSelect) catalogShopSelect.value = 'all';
    if (catalogSortSelect) catalogSortSelect.value = 'default';
    if (catalogSearchInput) catalogSearchInput.value = '';
    filterPills.forEach(p => p.classList.toggle('active', p.dataset.filterGroup === 'all'));
    updateCatalogHeader(null);
    renderCatalog();
  }

  function setupListeners() {
    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        state.selectedGroup = pill.dataset.filterGroup || 'all';
        renderCatalog();
      });
    });

    catalogShopSelect?.addEventListener('change', (e) => {
      state.selectedShopId = e.target.value;
      const shop = state.selectedShopId === 'all' ? null : businesses.find(b => String(b.id) === state.selectedShopId);
      updateCatalogHeader(shop);
      renderCatalog();
    });

    catalogSortSelect?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderCatalog();
    });

    catalogSearchInput?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderCatalog();
    });

    catalogResetBtn?.addEventListener('click', resetFilters);
    catalogSendWaBtn?.addEventListener('click', handleSendWhatsApp);
    catalogClearBtn?.addEventListener('click', () => {
      state.selectedKeys.clear();
      updateInquiryBar();
      renderCatalog();
    });

    closeWaModalBtn?.addEventListener('click', closeWaModal);
    waModal?.addEventListener('click', (e) => {
      if (e.target === waModal) closeWaModal();
    });

    mobileMenuToggleBtn?.addEventListener('click', () => mobileMenuSheet?.classList.toggle('hidden'));

    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      const isDocked = scrollY > 180;
      if (header) header.classList.toggle('docked-side', isDocked);
      if (sideDockNav) sideDockNav.classList.toggle('visible', isDocked);
      if (scrollProgressBar) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min((scrollY / docHeight) * 100, 100) : 0;
        scrollProgressBar.style.width = `${pct}%`;
      }
      if (backToTopBtn) backToTopBtn.classList.toggle('visible', scrollY > 350);
    }, { passive: true });

    backToTopBtn?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && waModal?.classList.contains('open')) {
        closeWaModal();
      }
    });
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  populateShopSelect();
  checkQueryParam();
  setupListeners();
  renderCatalog();
  refreshIcons();
});
