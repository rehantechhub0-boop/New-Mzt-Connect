/**
 * MZG Connect - Fresh Bright Emerald Client Application Engine
 * 60fps Zero-Lag Micro-Interactions + 5 Advanced Utility Engines:
 *   1. Multi-Dimensional Smart Filter & Sort (Category, Market Area, Distance, Rating, PKT Open Now)
 *   2. Interactive "Quick Inquiry / Order Builder" inside Slide-Over Detail Drawer
 *   3. Side-by-Side Shop Comparison Tool (Compare up to 3 Shops)
 *   4. Deep-Link Shop Sharing (?shop=id) + One-Click Copy Phone/Address
 *   5. Saved Shops Drawer + Recently Viewed Strip (LocalStorage)
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // =========================================================================
  // State Store
  // =========================================================================
  const state = {
    selectedGroup: 'all',
    selectedArea: 'all',
    searchQuery: '',
    onlyOpenNow: false,
    sortBy: 'nearest',
    savedShopIds: loadStorageArray('mzg_saved_shops'),
    recentShopIds: loadStorageArray('mzg_recent_shops'),
    compareShopIds: [],
    activeDrawerShopId: null,
    drawerSelectedItems: new Set()
  };

  // Cache DOM Elements
  const header = document.getElementById('main-header');
  const navLinks = document.querySelectorAll('.nav-link');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
  const mobileMenuSheet = document.getElementById('mobile-menu-sheet');
  const mobileMenuToggleBtn = document.getElementById('mobile-menu-toggle-btn');
  const savedBadgeCount = document.getElementById('saved-badge-count');
  const openSavedDrawerBtn = document.getElementById('open-saved-drawer-btn');

  // Market & Directory Controls
  const headerSearchJumpBtn = document.getElementById('header-search-jump-btn');
  const trendingPicksGrid = document.getElementById('trending-picks-grid');
  const marketCards = document.querySelectorAll('.market-pill-card');
  const shopsGrid = document.getElementById('shops-grid');
  const shopsCountBadge = document.getElementById('shops-count-badge');
  const pktLiveClock = document.getElementById('pkt-live-clock');
  const shopsSearchInput = document.getElementById('shops-search-input');
  const filterGroupPills = document.querySelectorAll('.filter-tab-pill');
  const shopsAreaSelect = document.getElementById('shops-area-select');
  const shopsSortSelect = document.getElementById('shops-sort-select');
  const filterOpenNowBtn = document.getElementById('filter-open-now-btn');

  // Recently Viewed Strip
  const recentlyViewedBar = document.getElementById('recently-viewed-bar');
  const recentlyViewedList = document.getElementById('recently-viewed-list');

  // Comparison Tool
  const compareBar = document.getElementById('compare-bar');
  const compareBarText = document.getElementById('compare-bar-text');
  const openCompareModalBtn = document.getElementById('open-compare-modal-btn');
  const clearCompareBtn = document.getElementById('clear-compare-btn');
  const compareModal = document.getElementById('compare-modal');
  const closeCompareModalBtn = document.getElementById('close-compare-modal-btn');
  const compareModalBody = document.getElementById('compare-modal-body');

  // Slide-Over Shop Detail Drawer
  const shopDrawerBackdrop = document.getElementById('shop-drawer-backdrop');
  const shopDrawer = document.getElementById('shop-drawer');
  const closeShopDrawerBtn = document.getElementById('close-shop-drawer-btn');
  const drawerShareBtn = document.getElementById('drawer-share-btn');
  const drawerShopImg = document.getElementById('drawer-shop-img');
  const drawerLiveStatus = document.getElementById('drawer-live-status');
  const drawerBookmarkBtn = document.getElementById('drawer-bookmark-btn');
  const drawerCategoryLabel = document.getElementById('drawer-category-label');
  const drawerRatingBadge = document.getElementById('drawer-rating-badge');
  const drawerShopName = document.getElementById('drawer-shop-name');
  const drawerLandmark = document.getElementById('drawer-landmark');
  const drawerVerifiedMeta = document.getElementById('drawer-verified-meta');
  const drawerTimings = document.getElementById('drawer-timings');
  const drawerPhoneDisplay = document.getElementById('drawer-phone-display');
  const drawerCopyPhoneBtn = document.getElementById('drawer-copy-phone-btn');
  const drawerFullAddress = document.getElementById('drawer-full-address');
  const drawerCopyAddressBtn = document.getElementById('drawer-copy-address-btn');
  const drawerMapLink = document.getElementById('drawer-map-link');
  const drawerDescription = document.getElementById('drawer-description');
  const drawerFullCatalogLink = document.getElementById('drawer-full-catalog-link');
  const drawerSelectedCount = document.getElementById('drawer-selected-count');
  const drawerProductsList = document.getElementById('drawer-products-list');
  const scrollProgressBar = document.getElementById('scroll-progress-bar');
  const backToTopBtn = document.getElementById('back-to-top-btn');
  const drawerUnconfirmedBadge = document.getElementById('drawer-unconfirmed-badge');
  const drawerActionsContainer = document.getElementById('drawer-actions-container');
  const drawerWhatsappBtn = document.getElementById('drawer-whatsapp-btn');
  const drawerWaBtnLabel = document.getElementById('drawer-wa-btn-label');
  const drawerCallBtn = document.getElementById('drawer-call-btn');

  // Saved Shops Drawer
  const savedDrawerBackdrop = document.getElementById('saved-drawer-backdrop');
  const savedDrawer = document.getElementById('saved-drawer');
  const closeSavedDrawerBtn = document.getElementById('close-saved-drawer-btn');
  const savedDrawerList = document.getElementById('saved-drawer-list');
  const savedDrawerCount = document.getElementById('saved-drawer-count');
  const clearAllSavedBtn = document.getElementById('clear-all-saved-btn');

  // Product Lightbox Modal
  const imageLightbox = document.getElementById('image-lightbox');
  const closeLightboxBtn = document.getElementById('close-lightbox-btn');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxPrice = document.getElementById('lightbox-price');
  const lightboxWaBtn = document.getElementById('lightbox-wa-btn');

  // List Your Business Form
  const listShopForm = document.getElementById('list-shop-form');

  // Toast Notification
  const toastPill = document.getElementById('toast-pill');
  const toastText = document.getElementById('toast-text');
  let toastTimer = null;

  // =========================================================================
  // Helpers: Distance, Delivery/Pickup, PKT Engine
  // =========================================================================
  function getDistanceMeters(shop) {
    if (!shop || !shop.landmark) return 9999;
    const text = shop.landmark.toLowerCase();
    if (text.includes('directly at qinwan chowk')) return 0;
    const match = text.match(/(\d+)\s*m/);
    return match ? parseInt(match[1], 10) : 999;
  }

  function getDistanceLabel(shop) {
    const m = getDistanceMeters(shop);
    return m === 0 ? '0m (At Qinwan Chowk)' : `${m}m from Qinwan Chowk`;
  }

  function getDeliveryMode(shop) {
    if (shop.categorySlug === 'bakery' || shop.categorySlug === 'restaurant') {
      return 'Pickup & Local Delivery';
    }
    if (shop.categorySlug === 'beauty-parlour' || shop.categorySlug === 'mobile') {
      return 'In-Store Service';
    }
    return 'In-Store & Pickup';
  }

  function getPKTDate() {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    return new Date(utc + (3600000 * 5));
  }

  function updatePKTClock() {
    if (!pktLiveClock) return;
    const pkt = getPKTDate();
    let hours = pkt.getHours();
    const mins = String(pkt.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    pktLiveClock.innerHTML = `
      <span class="pulse-emerald-dot"></span>
      <span>PKT &bull; ${hours}:${mins} ${ampm}</span>
    `;
  }

  function getShopLiveStatus(shop) {
    if (!shop.openHour || !shop.closeHour) {
      return { status: 'open', label: 'Open Daily', class: 'status-open', dotClass: 'bg-emerald-500' };
    }

    const pkt = getPKTDate();
    const currentMinutes = pkt.getHours() * 60 + pkt.getMinutes();
    const openMinutes = shop.openHour * 60 + (shop.openMinute || 0);
    const closeMinutes = shop.closeHour * 60 + (shop.closeMinute || 0);

    let isOpen = false;
    let isClosingSoon = false;

    if (closeMinutes > openMinutes) {
      isOpen = currentMinutes >= openMinutes && currentMinutes < closeMinutes;
      if (isOpen && (closeMinutes - currentMinutes) <= 45) isClosingSoon = true;
    } else {
      isOpen = currentMinutes >= openMinutes || currentMinutes < closeMinutes;
      const minutesToClose = currentMinutes >= openMinutes
        ? (1440 - currentMinutes + closeMinutes)
        : (closeMinutes - currentMinutes);
      if (isOpen && minutesToClose <= 45) isClosingSoon = true;
    }

    if (isOpen) {
      return isClosingSoon
        ? { status: 'closing-soon', label: 'Closes Soon', class: 'status-closing-soon', dotClass: 'bg-amber-500' }
        : { status: 'open', label: 'Open Now', class: 'status-open', dotClass: 'bg-emerald-500' };
    }

    return { status: 'closed', label: 'Closed Now', class: 'status-closed', dotClass: 'bg-gray-400' };
  }

  // =========================================================================
  // 1. MULTI-DIMENSIONAL SMART FILTER & SORT ENGINE
  // =========================================================================
  function matchesGroup(shop, group) {
    if (group === 'all') return true;
    if (group === 'food') return shop.categorySlug === 'bakery' || shop.categorySlug === 'restaurant';
    if (group === 'fashion') return shop.categorySlug === 'boutique' || shop.categorySlug === 'tailor';
    if (group === 'beauty') return shop.categorySlug === 'beauty-parlour' || shop.categorySlug === 'gift-shop';
    if (group === 'services') return shop.categorySlug === 'tuition-centre' || shop.categorySlug === 'mobile';
    return shop.categorySlug === group;
  }

  function matchesArea(shop, area) {
    if (area === 'all') return true;
    const target = area.toLowerCase();
    const lm = (shop.landmark || '').toLowerCase();
    const addr = (shop.address || '').toLowerCase();
    if (target === 'qinwan chowk') {
      return lm.includes('directly at qinwan chowk') || addr.includes('main qinwan chowk') || addr.startsWith('qinwan chowk');
    }
    return lm.includes(target) || addr.includes(target);
  }

  function getFilteredShops() {
    const filtered = businesses.filter(shop => {
      if (!matchesGroup(shop, state.selectedGroup)) return false;
      if (!matchesArea(shop, state.selectedArea)) return false;

      if (state.onlyOpenNow && getShopLiveStatus(shop).status === 'closed') {
        return false;
      }

      if (state.searchQuery.trim()) {
        const q = state.searchQuery.toLowerCase().trim();
        const matchesName = shop.name.toLowerCase().includes(q);
        const matchesCat = shop.category.toLowerCase().includes(q);
        const matchesLandmark = shop.landmark.toLowerCase().includes(q);
        const matchesDesc = shop.description.toLowerCase().includes(q);
        const matchesServices = shop.services.some(s => s.toLowerCase().includes(q));
        const matchesProducts = shop.products ? shop.products.some(p => p.name.toLowerCase().includes(q)) : false;
        if (!matchesName && !matchesCat && !matchesLandmark && !matchesDesc && !matchesServices && !matchesProducts) {
          return false;
        }
      }

      return true;
    });

    if (state.sortBy === 'nearest') {
      filtered.sort((a, b) => getDistanceMeters(a) - getDistanceMeters(b));
    } else if (state.sortBy === 'rating') {
      filtered.sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
    } else if (state.sortBy === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (state.sortBy === 'open-first') {
      const rank = { open: 0, 'closing-soon': 1, closed: 2 };
      filtered.sort((a, b) => rank[getShopLiveStatus(a).status] - rank[getShopLiveStatus(b).status]);
    }

    return filtered;
  }

  // =========================================================================
  // 2. DIRECTORY RENDERING (0ms Hover Delay + Compare Toggle)
  // =========================================================================
  function renderDirectory() {
    if (!shopsGrid) return;

    const filtered = getFilteredShops();

    if (shopsCountBadge) {
      const openCount = filtered.filter(s => getShopLiveStatus(s).status !== 'closed').length;
      shopsCountBadge.textContent = filtered.length === businesses.length
        ? `10 Verified Shops (${openCount} Open Now)`
        : `Showing ${filtered.length} of ${businesses.length} Shops`;
    }

    if (filtered.length === 0) {
      shopsGrid.innerHTML = `
        <div class="col-span-1 md:col-span-2 lg:col-span-3 py-16 text-center space-y-4 bg-white rounded-3xl border border-[#E2E8F0] p-8">
          <div class="w-14 h-14 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center mx-auto">
            <i data-lucide="search-x" class="w-7 h-7"></i>
          </div>
          <h3 class="text-lg font-bold text-[#0F172A]">No matching businesses</h3>
          <p class="text-xs sm:text-sm text-[#475569] max-w-md mx-auto">
            Try clearing your search or switching category/area filters to view all 10 physically verified shops.
          </p>
          <button id="reset-all-filters-btn" class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold transition-colors cursor-pointer">
            <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
            <span>Reset All Filters</span>
          </button>
        </div>
      `;
      const resetBtn = document.getElementById('reset-all-filters-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', resetAllFilters);
      }
      refreshIcons();
      return;
    }

    shopsGrid.innerHTML = filtered.map((shop, index) => {
      const live = getShopLiveStatus(shop);
      const isSaved = state.savedShopIds.includes(shop.id);
      const isCompared = state.compareShopIds.includes(shop.id);
      const productsCount = shop.products ? shop.products.length : 0;
      const deliveryMode = getDeliveryMode(shop);

      return `
        <article id="shop-card-${shop.id}" class="business-card card-enter group" style="animation-delay: ${index * 45}ms;">
          
          <!-- Photo Media -->
          <div class="relative w-full aspect-[4/3] bg-[#F3F7F5] overflow-hidden cursor-pointer card-title-trigger" data-shop-id="${shop.id}">
            <img
              src="${shop.image || 'images/logo.webp'}"
              alt="${shop.name} in Muzaffargarh"
              loading="lazy"
              class="w-full h-full object-cover"
            >
            <div class="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none"></div>

            <!-- Top Left: Rating Pill -->
            <div class="absolute top-3 left-3 z-10 flex items-center gap-1 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-bold text-[#0F172A] shadow-sm">
              <span class="text-[#D97706]">&#9733;</span>
              <span>${shop.rating.toFixed(1)}</span>
            </div>

            <!-- Top Right: Bookmark Button -->
            <button
              class="btn-bookmark ${isSaved ? 'is-saved' : ''} absolute top-3 right-3 z-10 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shadow-sm"
              data-shop-id="${shop.id}"
              title="${isSaved ? 'Remove from Saved' : 'Save Business'}"
            >
              <i data-lucide="bookmark" class="w-4 h-4 ${isSaved ? 'text-red-600 fill-red-600' : 'text-[#475569]'}"></i>
            </button>
          </div>

          <!-- Card Body -->
          <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
            
            <div class="space-y-2.5">
              <!-- Top Meta Row: Category + Live Status -->
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-bold text-[#475569] uppercase tracking-wider truncate">
                  ${shop.category}
                </span>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold ${live.status === 'open' ? 'text-[#059669]' : live.status === 'closing-soon' ? 'text-[#B45309]' : 'text-[#475569]'} shrink-0">
                  ${live.status === 'open'
                    ? `<span class="pulse-emerald-dot"></span>`
                    : `<span class="w-1.5 h-1.5 rounded-full ${live.dotClass}"></span>`
                  }
                  <span>${live.label}</span>
                </span>
              </div>

              <!-- Shop Name + Verified Checkmark -->
              <h3 class="text-[19px] font-bold text-[#0F172A] group-hover:text-[#059669] transition-colors leading-snug cursor-pointer card-title-trigger flex items-center gap-1.5" data-shop-id="${shop.id}">
                <span class="truncate">${shop.name}</span>
                <svg class="w-4 h-4 text-[#059669] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-label="Verified Business">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.2 14.2l-3.5-3.5 1.4-1.4 2.1 2.1 5.3-5.3 1.4 1.4-6.7 6.7z"/>
                </svg>
              </h3>

              <!-- Landmark + Price Range + Delivery/Pickup Micro-Badge -->
              <div class="space-y-1.5 text-xs text-[#475569]">
                <div class="flex items-center gap-1.5">
                  <i data-lucide="map-pin" class="w-3.5 h-3.5 text-[#059669] shrink-0"></i>
                  <span class="truncate">${shop.landmark}</span>
                </div>
                <div class="flex items-center justify-between gap-2 text-[11px]">
                  <span class="font-semibold text-[#0F172A]">${shop.priceRange || 'Local Rates'}</span>
                  <span class="px-2 py-0.5 rounded-md bg-[#F3F7F5] text-[#475569] font-medium border border-[#E2E8F0]">${deliveryMode}</span>
                </div>
              </div>
            </div>

            <!-- Card Footer: View Details + WhatsApp + Compare Toggle -->
            <div class="pt-3 border-t border-[#E2E8F0]/70 space-y-2">
              <div class="flex items-center gap-2">
                <button
                  class="btn-open-drawer flex-1 py-2.5 px-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                  data-shop-id="${shop.id}"
                >
                  View Details${productsCount > 0 ? ` (${productsCount})` : ''}
                </button>

                ${shop.hasUnconfirmedContact ? `
                  <div class="py-2.5 px-3 rounded-xl bg-[#F3F7F5] text-[#475569] text-center text-xs font-semibold border border-[#E2E8F0] shrink-0">
                    Contact Updating
                  </div>
                ` : `
                  <a
                    href="https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(`Assalam-o-Alaikum ${shop.name}, maine MZG Connect par aapki shop dekhi.`)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="btn-emerald-sheen flex items-center justify-center gap-1.5 bg-[#059669] hover:bg-[#047857] text-white py-2.5 px-3.5 rounded-xl font-bold text-xs shrink-0"
                  >
                    <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
                    <span>WhatsApp</span>
                  </a>
                `}
              </div>

              <!-- Subtle Compare Toggle -->
              <button
                class="btn-toggle-compare w-full py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${isCompared ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]' : 'text-[#475569] hover:bg-[#F3F7F5]'}"
                data-shop-id="${shop.id}"
              >
                <i data-lucide="${isCompared ? 'check-square' : 'square'}" class="w-3.5 h-3.5"></i>
                <span>${isCompared ? 'Added to Compare' : 'Compare Shop'}</span>
              </button>
            </div>

          </div>

        </article>
      `;
    }).join('');

    bindCardEventListeners();
    refreshIcons();
  }

  function resetAllFilters() {
    state.selectedGroup = 'all';
    state.selectedArea = 'all';
    state.searchQuery = '';
    state.onlyOpenNow = false;
    state.sortBy = 'nearest';
    if (shopsSearchInput) shopsSearchInput.value = '';
    if (shopsAreaSelect) shopsAreaSelect.value = 'all';
    if (shopsSortSelect) shopsSortSelect.value = 'nearest';
    filterGroupPills.forEach(p => p.classList.toggle('active', p.dataset.filterGroup === 'all'));
    marketCards.forEach(m => m.classList.remove('active'));
    updateOpenNowButton();
    renderDirectoryWithTransition();
  }

  function bindCardEventListeners() {
    document.querySelectorAll('.btn-open-drawer, .card-title-trigger').forEach(el => {
      el.addEventListener('click', () => {
        const id = parseInt(el.dataset.shopId, 10);
        if (id) openShopDrawer(id);
      });
    });

    document.querySelectorAll('.btn-bookmark').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.shopId, 10);
        if (id) toggleBookmark(id);
      });
    });

    document.querySelectorAll('.btn-toggle-compare').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.shopId, 10);
        if (id) toggleCompareShop(id);
      });
    });
  }

  // =========================================================================
  // 3. SIDE-BY-SIDE SHOP COMPARISON TOOL
  // =========================================================================
  function toggleCompareShop(shopId) {
    const idx = state.compareShopIds.indexOf(shopId);
    if (idx > -1) {
      state.compareShopIds.splice(idx, 1);
    } else {
      if (state.compareShopIds.length >= 3) {
        showToast('You can compare up to 3 shops at once');
        return;
      }
      state.compareShopIds.push(shopId);
    }
    updateCompareBar();
    renderDirectory();
  }

  function updateCompareBar() {
    if (!compareBar) return;
    const count = state.compareShopIds.length;
    if (count >= 2) {
      compareBarText.textContent = `Compare Selected Shops (${count})`;
      compareBar.classList.remove('hidden-bar');
      compareBar.classList.add('visible-bar');
      if (backToTopBtn) backToTopBtn.classList.add('shifted-up');
    } else {
      compareBar.classList.remove('visible-bar');
      compareBar.classList.add('hidden-bar');
      if (backToTopBtn) backToTopBtn.classList.remove('shifted-up');
    }
  }

  function openCompareModal() {
    if (state.compareShopIds.length < 2) {
      showToast('Select at least 2 shops to compare');
      return;
    }
    const selected = state.compareShopIds.map(id => businesses.find(b => b.id === id)).filter(Boolean);

    compareModalBody.innerHTML = `
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[540px]">
          <thead>
            <tr class="border-b border-[#E2E8F0]">
              <th class="py-3 px-3 text-xs font-bold text-[#475569] uppercase w-36">Attribute</th>
              ${selected.map(s => `
                <th class="py-3 px-3">
                  <div class="flex items-center gap-2.5">
                    <img src="${s.image}" alt="${s.name}" class="w-10 h-10 rounded-lg object-cover border border-[#E2E8F0]">
                    <div>
                      <div class="text-sm font-extrabold text-[#0F172A]">${s.name}</div>
                      <div class="text-[11px] font-semibold text-[#059669]">${s.category}</div>
                    </div>
                  </div>
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E2E8F0] text-xs">
            <tr>
              <td class="py-3.5 px-3 font-bold text-[#0F172A]">Distance</td>
              ${selected.map(s => `<td class="py-3.5 px-3 text-[#475569] font-medium">${getDistanceLabel(s)}</td>`).join('')}
            </tr>
            <tr>
              <td class="py-3.5 px-3 font-bold text-[#0F172A]">Price Range</td>
              ${selected.map(s => `<td class="py-3.5 px-3 font-semibold text-[#0F172A]">${s.priceRange || 'Local Rates'}</td>`).join('')}
            </tr>
            <tr>
              <td class="py-3.5 px-3 font-bold text-[#0F172A]">Live PKT Status</td>
              ${selected.map(s => {
                const live = getShopLiveStatus(s);
                return `<td class="py-3.5 px-3"><span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${live.class}">${live.label}</span></td>`;
              }).join('')}
            </tr>
            <tr>
              <td class="py-3.5 px-3 font-bold text-[#0F172A]">Rating</td>
              ${selected.map(s => `<td class="py-3.5 px-3 font-bold text-[#0F172A]"><span class="text-[#D97706]">&#9733;</span> ${s.rating.toFixed(1)} (${s.reviewsCount} reviews)</td>`).join('')}
            </tr>
            <tr>
              <td class="py-3.5 px-3 font-bold text-[#0F172A]">Delivery / Pickup</td>
              ${selected.map(s => `<td class="py-3.5 px-3 text-[#475569]">${getDeliveryMode(s)}</td>`).join('')}
            </tr>
            <tr>
              <td class="py-3.5 px-3 font-bold text-[#0F172A]">Direct Action</td>
              ${selected.map(s => `
                <td class="py-3.5 px-3">
                  ${s.hasUnconfirmedContact
                    ? `<span class="inline-block px-3 py-1.5 rounded-lg bg-[#F3F7F5] text-[#475569] font-semibold">Contact Updating</span>`
                    : `<a href="https://wa.me/${s.whatsapp}?text=${encodeURIComponent(`Assalam-o-Alaikum ${s.name}, maine MZG Connect par aapki shop dekhi.`)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 bg-[#059669] hover:bg-[#047857] text-white px-3.5 py-2 rounded-xl font-bold transition-colors"><i data-lucide="message-circle" class="w-3.5 h-3.5"></i><span>WhatsApp</span></a>`
                  }
                </td>
              `).join('')}
            </tr>
          </tbody>
        </table>
      </div>
    `;

    compareModal.classList.remove('closed');
    compareModal.classList.add('open');
    document.body.classList.add('overflow-hidden');
    refreshIcons();
  }

  function closeCompareModal() {
    if (!compareModal) return;
    compareModal.classList.remove('open');
    compareModal.classList.add('closed');
    document.body.classList.remove('overflow-hidden');
  }

  // =========================================================================
  // 4. SLIDE-OVER SHOP DETAIL DRAWER & QUICK INQUIRY BUILDER
  // =========================================================================
  function openShopDrawer(shopId) {
    const shop = businesses.find(b => b.id === shopId);
    if (!shop) return;

    state.activeDrawerShopId = shopId;
    state.drawerSelectedItems.clear();
    recordRecentlyViewed(shopId);

    const live = getShopLiveStatus(shop);
    const isSaved = state.savedShopIds.includes(shopId);

    drawerShopImg.src = shop.image || 'images/logo.webp';
    drawerShopImg.alt = shop.name;

    drawerLiveStatus.className = `inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${live.class} shadow-sm`;
    drawerLiveStatus.innerHTML = `
      <span class="w-2 h-2 rounded-full ${live.dotClass} ${live.status === 'open' ? 'animate-pulse' : ''}"></span>
      <span>${live.label}</span>
    `;

    drawerCategoryLabel.textContent = shop.category;
    if (drawerRatingBadge) {
      drawerRatingBadge.innerHTML = `&#9733; ${shop.rating.toFixed(1)} (${shop.reviewsCount})`;
    }
    drawerShopName.textContent = shop.name;
    drawerLandmark.textContent = shop.landmark;

    if (drawerVerifiedMeta) {
      drawerVerifiedMeta.innerHTML = `
        <span class="inline-flex items-center gap-1 text-[#059669] font-semibold">
          <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
          <span>${shop.verifiedDate || 'Physically Verified'}</span>
        </span>
        <span class="text-[#CBD5E1]">&bull;</span>
        <span>Owner/Contact: <strong class="text-[#0F172A]">${shop.contactPerson || 'Owner'}</strong></span>
      `;
    }

    drawerTimings.textContent = shop.timingsDisplay;
    if (drawerPhoneDisplay) {
      drawerPhoneDisplay.textContent = shop.hasUnconfirmedContact ? 'Contact Updating' : shop.phoneDisplay;
    }
    drawerFullAddress.textContent = shop.address;
    drawerMapLink.href = shop.googleMapsUrl || `https://maps.google.com/?q=${encodeURIComponent(shop.name + ' Muzaffargarh')}`;
    drawerDescription.textContent = shop.description;

    // Share Link Action (?shop=id)
    if (drawerShareBtn) {
      drawerShareBtn.onclick = () => {
        const url = `${window.location.origin}${window.location.pathname}?shop=${shop.id}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(() => {
            showToast('Shop link copied to clipboard!');
          }).catch(() => showToast('Link ready: ?shop=' + shop.id));
        } else {
          showToast('Share link: ?shop=' + shop.id);
        }
      };
    }

    // One-Click Copy Phone & Address
    if (drawerCopyPhoneBtn) {
      drawerCopyPhoneBtn.onclick = () => {
        if (shop.hasUnconfirmedContact) {
          showToast('Contact number is updating');
          return;
        }
        navigator.clipboard.writeText(shop.phoneDisplay).then(() => {
          showToast('Copied to clipboard!');
        }).catch(() => showToast('Copied: ' + shop.phoneDisplay));
      };
    }

    if (drawerCopyAddressBtn) {
      drawerCopyAddressBtn.onclick = () => {
        navigator.clipboard.writeText(shop.address).then(() => {
          showToast('Copied to clipboard!');
        }).catch(() => showToast('Copied: ' + shop.address));
      };
    }

    if (drawerFullCatalogLink) {
      drawerFullCatalogLink.href = `products.html?shop=${shop.id}`;
    }

    // Unified Integrated Tick-Mark Product & Service Selection Cards
    const selectableItems = [];
    if (shop.products && shop.products.length > 0) {
      shop.products.forEach((p, idx) => {
        selectableItems.push({
          key: `${p.name} (${p.price})`,
          name: p.name,
          description: p.description || '',
          price: p.price,
          image: p.image,
          productIdx: idx
        });
      });
    } else if (shop.services && shop.services.length > 0) {
      shop.services.forEach(s => {
        selectableItems.push({
          key: s,
          name: s,
          description: `Verified service at ${shop.name}`,
          price: shop.priceRange || 'Ask Price',
          image: null,
          productIdx: -1
        });
      });
    }

    if (selectableItems.length > 0) {
      drawerProductsList.innerHTML = selectableItems.map((item) => `
        <div
          class="product-select-card p-3.5 flex items-center gap-3"
          data-select-key="${item.key.replace(/"/g, '&quot;')}"
        >
          ${item.image ? `
            <img
              src="${item.image}"
              alt="${item.name}"
              class="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#E2E8F0] cursor-zoom-in product-lightbox-trigger hover:opacity-90 transition-opacity"
              data-product-idx="${item.productIdx}"
              loading="lazy"
              title="Click to enlarge"
            >
          ` : ''}
          <div class="flex-1 min-w-0 space-y-0.5">
            <h5 class="text-xs font-bold text-[#0F172A] truncate">${item.name}</h5>
            <p class="text-[11px] text-[#475569] line-clamp-1">${item.description}</p>
            <div class="text-xs font-semibold text-[#059669]">${item.price}</div>
          </div>
          <div class="tick-circle" aria-hidden="true">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
        </div>
      `).join('');

      drawerProductsList.querySelectorAll('.product-select-card').forEach(card => {
        card.addEventListener('click', () => {
          const key = card.dataset.selectKey;
          if (state.drawerSelectedItems.has(key)) {
            state.drawerSelectedItems.delete(key);
            card.classList.remove('selected');
          } else {
            state.drawerSelectedItems.add(key);
            card.classList.add('selected');
          }
          updateDrawerWhatsAppLink(shop);
        });
      });

      drawerProductsList.querySelectorAll('.product-lightbox-trigger').forEach(imgEl => {
        imgEl.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = parseInt(imgEl.dataset.productIdx, 10);
          const prod = shop.products[idx];
          if (prod && prod.image) openLightbox(prod, shop);
        });
      });
    } else {
      drawerProductsList.innerHTML = `<div class="text-xs text-[#475569] italic p-4 text-center bg-[#F3F7F5] rounded-xl border border-[#E2E8F0]">Contact storekeeper on WhatsApp for daily availability.</div>`;
    }

    updateDrawerWhatsAppLink(shop);
    updateDrawerBookmarkButton(isSaved);

    if (shop.hasUnconfirmedContact) {
      drawerUnconfirmedBadge.classList.remove('hidden');
      drawerActionsContainer.classList.add('hidden');
    } else {
      drawerUnconfirmedBadge.classList.add('hidden');
      drawerActionsContainer.classList.remove('hidden');
      drawerCallBtn.href = `tel:${shop.phoneDisplay}`;
    }

    shopDrawerBackdrop.classList.remove('closed');
    shopDrawerBackdrop.classList.add('open');
    shopDrawer.classList.remove('closed');
    shopDrawer.classList.add('open');
    document.body.classList.add('overflow-hidden');

    refreshIcons();
  }

  function updateDrawerWhatsAppLink(shop) {
    const count = state.drawerSelectedItems.size;
    if (drawerSelectedCount) {
      drawerSelectedCount.textContent = `${count} Selected`;
    }
    if (!drawerWhatsappBtn || shop.hasUnconfirmedContact) return;

    const items = Array.from(state.drawerSelectedItems);
    const msg = items.length > 0
      ? `Assalam-o-Alaikum ${shop.name}, maine MZG Connect par aapki shop dekhi. Mujhe in cheezon ki detail/price chahiye: ${items.join(', ')}.`
      : `Assalam-o-Alaikum ${shop.name}, maine MZG Connect par aapki shop dekhi. Mujhe aapki services aur prices ki detail chahiye.`;

    drawerWhatsappBtn.href = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(msg)}`;
    if (drawerWaBtnLabel) {
      drawerWaBtnLabel.textContent = items.length > 0
        ? `Order ${items.length} Selected Item${items.length > 1 ? 's' : ''} on WhatsApp`
        : `Send Inquiry on WhatsApp`;
    }
  }

  function closeShopDrawer() {
    state.activeDrawerShopId = null;
    shopDrawerBackdrop.classList.remove('open');
    shopDrawerBackdrop.classList.add('closed');
    shopDrawer.classList.remove('open');
    shopDrawer.classList.add('closed');
    document.body.classList.remove('overflow-hidden');
  }

  function openLightbox(product, shop) {
    if (!imageLightbox) return;
    lightboxImg.src = product.image;
    lightboxImg.alt = product.name;
    lightboxTitle.textContent = product.name;
    lightboxPrice.textContent = `${product.price} • ${shop.name}`;
    if (shop.hasUnconfirmedContact) {
      lightboxWaBtn.classList.add('hidden');
    } else {
      lightboxWaBtn.classList.remove('hidden');
      const msg = encodeURIComponent(`Assalam-o-Alaikum ${shop.name}, maine MZG Connect par aapki shop dekhi. Mujhe "${product.name}" (${product.price}) ki detail/price chahiye.`);
      lightboxWaBtn.href = `https://wa.me/${shop.whatsapp}?text=${msg}`;
    }
    imageLightbox.classList.remove('closed');
    imageLightbox.classList.add('open');
  }

  function closeLightbox() {
    if (!imageLightbox) return;
    imageLightbox.classList.remove('open');
    imageLightbox.classList.add('closed');
  }

  function updateDrawerBookmarkButton(isSaved) {
    if (!drawerBookmarkBtn) return;
    if (isSaved) {
      drawerBookmarkBtn.classList.add('text-red-600', 'bg-red-50');
      drawerBookmarkBtn.innerHTML = `<i data-lucide="bookmark" class="w-4 h-4 fill-red-600"></i>`;
    } else {
      drawerBookmarkBtn.classList.remove('text-red-600', 'bg-red-50');
      drawerBookmarkBtn.innerHTML = `<i data-lucide="bookmark" class="w-4 h-4"></i>`;
    }
    refreshIcons();
  }

  // =========================================================================
  // 5. LOCALSTORAGE: SAVED SHOPS & RECENTLY VIEWED STRIP
  // =========================================================================
  function loadStorageArray(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  function saveStorageArray(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }

  function recordRecentlyViewed(shopId) {
    state.recentShopIds = [shopId, ...state.recentShopIds.filter(id => id !== shopId)].slice(0, 4);
    saveStorageArray('mzg_recent_shops', state.recentShopIds);
    renderRecentlyViewed();
  }

  function renderRecentlyViewed() {
    if (!recentlyViewedBar || !recentlyViewedList) return;
    const recentShops = state.recentShopIds
      .map(id => businesses.find(b => b.id === id))
      .filter(Boolean);

    if (recentShops.length === 0) {
      recentlyViewedBar.classList.add('hidden');
      return;
    }

    recentlyViewedBar.classList.remove('hidden');
    recentlyViewedList.innerHTML = recentShops.map(shop => `
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F3F7F5] hover:bg-[#ECFDF5] border border-[#E2E8F0] hover:border-[#059669] text-xs font-semibold text-[#0F172A] transition-colors cursor-pointer"
        onclick="window.mzgApp.openShop(${shop.id})"
      >
        <img src="${shop.image}" alt="${shop.name}" class="w-4 h-4 rounded-full object-cover">
        <span>${shop.name}</span>
      </button>
    `).join('');
  }

  function toggleBookmark(shopId) {
    const idx = state.savedShopIds.indexOf(shopId);
    const shop = businesses.find(b => b.id === shopId);
    const shopName = shop ? shop.name : 'Business';
    let msg = '';

    if (idx > -1) {
      state.savedShopIds.splice(idx, 1);
      msg = `Removed ${shopName} from saved`;
    } else {
      state.savedShopIds.push(shopId);
      msg = `Saved ${shopName} to your list`;
    }

    saveStorageArray('mzg_saved_shops', state.savedShopIds);
    updateSavedBadgeCount();
    renderDirectory();

    if (state.activeDrawerShopId === shopId) {
      updateDrawerBookmarkButton(state.savedShopIds.includes(shopId));
    }
    if (savedDrawer.classList.contains('open')) {
      renderSavedDrawer();
    }
    showToast(msg);
  }

  function updateSavedBadgeCount() {
    if (savedBadgeCount) savedBadgeCount.textContent = state.savedShopIds.length;
    if (savedDrawerCount) savedDrawerCount.textContent = state.savedShopIds.length;
  }

  function openSavedDrawer() {
    renderSavedDrawer();
    savedDrawerBackdrop.classList.remove('closed');
    savedDrawerBackdrop.classList.add('open');
    savedDrawer.classList.remove('closed');
    savedDrawer.classList.add('open');
    document.body.classList.add('overflow-hidden');
  }

  function closeSavedDrawer() {
    savedDrawerBackdrop.classList.remove('open');
    savedDrawerBackdrop.classList.add('closed');
    savedDrawer.classList.remove('open');
    savedDrawer.classList.add('closed');
    document.body.classList.remove('overflow-hidden');
  }

  function renderSavedDrawer() {
    if (!savedDrawerList) return;
    const savedShops = businesses.filter(b => state.savedShopIds.includes(b.id));

    if (savedShops.length === 0) {
      savedDrawerList.innerHTML = `
        <div class="py-16 text-center space-y-3">
          <div class="w-12 h-12 rounded-full bg-[#F3F7F5] text-[#475569] flex items-center justify-center mx-auto">
            <i data-lucide="bookmark" class="w-5 h-5"></i>
          </div>
          <h4 class="text-sm font-bold text-[#0F172A]">No saved businesses yet</h4>
          <p class="text-xs text-[#475569] max-w-xs mx-auto">Click the bookmark icon on any shop card to save it here.</p>
        </div>
      `;
      refreshIcons();
      return;
    }

    savedDrawerList.innerHTML = savedShops.map(shop => `
      <div class="p-3 rounded-xl border border-[#E2E8F0] bg-[#F3F7F5] flex items-center gap-3">
        <img src="${shop.image || 'images/logo.webp'}" alt="${shop.name}" class="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#E2E8F0]">
        <div class="flex-1 min-w-0">
          <span class="text-[10px] font-bold text-[#059669] uppercase">${shop.category}</span>
          <h5 class="text-xs font-bold text-[#0F172A] truncate">${shop.name}</h5>
          <p class="text-[11px] text-[#475569] truncate">${shop.landmark}</p>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button class="p-1.5 rounded-lg text-[#059669] hover:bg-[#ECFDF5] cursor-pointer" onclick="window.mzgApp.openShopFromSaved(${shop.id})" title="View Details">
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          </button>
          <button class="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer" onclick="window.mzgApp.removeSaved(${shop.id})" title="Remove">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    `).join('');

    refreshIcons();
  }

  // =========================================================================
  // 6. TOAST, SCROLL SPY, REVEAL, COUNTERS, FAQ, FORM
  // =========================================================================
  function showToast(message) {
    if (!toastPill || !toastText) return;
    toastText.textContent = message;
    toastPill.classList.remove('opacity-0', 'pointer-events-none');
    toastPill.classList.add('opacity-100');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastPill.classList.remove('opacity-100');
      toastPill.classList.add('opacity-0', 'pointer-events-none');
    }, 2800);
  }

  function initScrollSpy() {
    const sections = ['home', 'markets', 'shops', 'mission', 'list-business', 'faq']
      .map(id => document.getElementById(id))
      .filter(Boolean);

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
          });
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });

    sections.forEach(sec => observer.observe(sec));
  }

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    if (header) header.classList.toggle('scrolled', scrollY > 20);

    if (scrollProgressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min((scrollY / docHeight) * 100, 100) : 0;
      scrollProgressBar.style.width = `${pct}%`;
    }

    if (backToTopBtn) {
      backToTopBtn.classList.toggle('visible', scrollY > 350);
    }
  }, { passive: true });

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function initScrollReveal() {
    const reveals = document.querySelectorAll('.reveal-wrap');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('active');
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    reveals.forEach(el => observer.observe(el));
  }

  function initStatCounters() {
    const counters = document.querySelectorAll('.stat-counter');
    let hasAnimated = false;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !hasAnimated) {
          hasAnimated = true;
          counters.forEach(counter => {
            const target = parseInt(counter.dataset.target, 10);
            const suffix = counter.dataset.suffix || '';
            animateCounter(counter, target, suffix);
          });
        }
      });
    }, { threshold: 0.25 });
    counters.forEach(c => observer.observe(c));
  }

  function animateCounter(el, target, suffix) {
    if (target === 0) {
      el.textContent = `0${suffix}`;
      return;
    }
    const duration = 900;
    const start = performance.now();
    function update(now) {
      const progress = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.floor(ease * target)}${suffix}`;
      if (progress < 1) requestAnimationFrame(update);
      else el.textContent = `${target}${suffix}`;
    }
    requestAnimationFrame(update);
  }

  function initFaqAccordion() {
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
      const head = item.querySelector('.faq-header');
      if (head) {
        head.addEventListener('click', () => {
          const isOpen = item.classList.contains('open');
          faqItems.forEach(i => i.classList.remove('open'));
          if (!isOpen) item.classList.add('open');
        });
      }
    });
  }

  function initListBusinessForm() {
    if (!listShopForm) return;
    listShopForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const shopName = document.getElementById('form-shop-name')?.value.trim();
      const ownerName = document.getElementById('form-owner-name')?.value.trim();
      const category = document.getElementById('form-category')?.value;
      const whatsapp = document.getElementById('form-whatsapp')?.value.trim();
      const location = document.getElementById('form-location')?.value.trim();
      const timings = document.getElementById('form-timings')?.value.trim();

      if (!shopName || !ownerName || !category || !whatsapp || !location || !timings) {
        alert('Please fill out all 6 required fields.');
        return;
      }

      const message = [
        `*MZG Connect - New Business Verification Request*`,
        ``,
        `Shop / Business: ${shopName}`,
        `Owner / Contact: ${ownerName}`,
        `Category: ${category}`,
        `WhatsApp Number: ${whatsapp}`,
        `Location / Landmark: ${location}`,
        `Operating Hours & Services:`,
        `${timings}`,
        ``,
        `_Submitted via MZG Connect Verification Portal_`
      ].join('\n');

      window.open(`https://wa.me/923427883728?text=${encodeURIComponent(message)}`, '_blank');
      showToast('Opening WhatsApp with your shop details...');
      listShopForm.reset();
    });
  }

  // =========================================================================
  // 7. EVENT LISTENERS & DEEP-LINK CHECK
  // =========================================================================
  function renderDirectoryWithTransition() {
    if (!shopsGrid) {
      renderDirectory();
      return;
    }
    shopsGrid.classList.add('grid-fading-out');
    setTimeout(() => {
      renderDirectory();
      shopsGrid.classList.remove('grid-fading-out');
      shopsGrid.classList.add('grid-fading-in');
      setTimeout(() => {
        shopsGrid.classList.remove('grid-fading-in');
      }, 220);
    }, 180);
  }

  function renderTrendingPicks() {
    if (!trendingPicksGrid) return;
    const featuredIds = [1, 2, 4, 6];
    const picks = featuredIds
      .map(id => businesses.find(b => b.id === id))
      .filter(b => b && b.products && b.products.length > 0)
      .map(b => ({ shop: b, item: b.products[0] }));

    trendingPicksGrid.innerHTML = picks.map(({ shop, item }) => `
      <article class="hover-lift bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden flex flex-col cursor-pointer" onclick="window.mzgApp.openShop(${shop.id})">
        <div class="relative w-full aspect-[4/3] bg-[#F3F7F5] overflow-hidden">
          <img src="${item.image || shop.image}" alt="${item.name}" loading="lazy" class="w-full h-full object-cover">
          <div class="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-sm px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#059669] shadow-sm">
            ${shop.name}
          </div>
        </div>
        <div class="p-3.5 space-y-1">
          <h4 class="text-xs font-bold text-[#0F172A] truncate">${item.name}</h4>
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-bold text-[#059669]">${item.price}</span>
            <span class="text-[#475569] font-medium">View &rarr;</span>
          </div>
        </div>
      </article>
    `).join('');
  }

  function setupEventListeners() {
    if (headerSearchJumpBtn) {
      headerSearchJumpBtn.addEventListener('click', () => {
        document.getElementById('shops')?.scrollIntoView({ behavior: 'smooth' });
        setTimeout(() => shopsSearchInput?.focus(), 350);
      });
    }
    filterGroupPills.forEach(pill => {
      pill.addEventListener('click', () => {
        filterGroupPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        state.selectedGroup = pill.dataset.filterGroup || 'all';
        renderDirectoryWithTransition();
      });
    });

    marketCards.forEach(card => {
      card.addEventListener('click', () => {
        const market = card.dataset.market;
        const alreadyActive = state.selectedArea === market;
        state.selectedArea = alreadyActive ? 'all' : market;

        marketCards.forEach(c => c.classList.toggle('active', c.dataset.market === state.selectedArea));
        if (shopsAreaSelect) shopsAreaSelect.value = state.selectedArea;

        document.getElementById('shops')?.scrollIntoView({ behavior: 'smooth' });
        renderDirectoryWithTransition();
      });
    });

    if (shopsAreaSelect) {
      shopsAreaSelect.addEventListener('change', (e) => {
        state.selectedArea = e.target.value;
        marketCards.forEach(c => c.classList.toggle('active', c.dataset.market === state.selectedArea));
        renderDirectoryWithTransition();
      });
    }

    if (shopsSortSelect) {
      shopsSortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderDirectoryWithTransition();
      });
    }

    if (shopsSearchInput) {
      let searchDebounce;
      shopsSearchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => renderDirectory(), 50);
      });
    }

    if (filterOpenNowBtn) {
      filterOpenNowBtn.addEventListener('click', () => {
        state.onlyOpenNow = !state.onlyOpenNow;
        updateOpenNowButton();
        renderDirectoryWithTransition();
      });
    }

    if (openCompareModalBtn) openCompareModalBtn.addEventListener('click', openCompareModal);
    if (closeCompareModalBtn) closeCompareModalBtn.addEventListener('click', closeCompareModal);
    if (compareModal) {
      compareModal.addEventListener('click', (e) => {
        if (e.target === compareModal) closeCompareModal();
      });
    }
    if (clearCompareBtn) {
      clearCompareBtn.addEventListener('click', () => {
        state.compareShopIds = [];
        updateCompareBar();
        renderDirectory();
      });
    }

    if (mobileMenuToggleBtn && mobileMenuSheet) {
      mobileMenuToggleBtn.addEventListener('click', () => mobileMenuSheet.classList.toggle('hidden'));
      mobileNavLinks.forEach(link => link.addEventListener('click', () => mobileMenuSheet.classList.add('hidden')));
    }

    if (openSavedDrawerBtn) openSavedDrawerBtn.addEventListener('click', openSavedDrawer);
    if (closeSavedDrawerBtn) closeSavedDrawerBtn.addEventListener('click', closeSavedDrawer);
    if (savedDrawerBackdrop) savedDrawerBackdrop.addEventListener('click', closeSavedDrawer);
    if (clearAllSavedBtn) {
      clearAllSavedBtn.addEventListener('click', () => {
        if (confirm('Clear all saved businesses?')) {
          state.savedShopIds = [];
          saveStorageArray('mzg_saved_shops', []);
          updateSavedBadgeCount();
          renderSavedDrawer();
          renderDirectory();
          showToast('Cleared all saved businesses');
        }
      });
    }

    if (closeShopDrawerBtn) closeShopDrawerBtn.addEventListener('click', closeShopDrawer);
    if (shopDrawerBackdrop) shopDrawerBackdrop.addEventListener('click', closeShopDrawer);
    if (drawerBookmarkBtn) {
      drawerBookmarkBtn.addEventListener('click', () => {
        if (state.activeDrawerShopId) toggleBookmark(state.activeDrawerShopId);
      });
    }

    if (closeLightboxBtn) closeLightboxBtn.addEventListener('click', closeLightbox);
    if (imageLightbox) {
      imageLightbox.addEventListener('click', (e) => {
        if (e.target === imageLightbox) closeLightbox();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (imageLightbox && imageLightbox.classList.contains('open')) return closeLightbox();
        if (compareModal && compareModal.classList.contains('open')) return closeCompareModal();
        if (shopDrawer.classList.contains('open')) return closeShopDrawer();
        if (savedDrawer.classList.contains('open')) return closeSavedDrawer();
      }
    });
  }

  function updateOpenNowButton() {
    if (!filterOpenNowBtn) return;
    const dot = filterOpenNowBtn.querySelector('.indicator-dot');
    if (state.onlyOpenNow) {
      filterOpenNowBtn.classList.add('bg-[#059669]', 'border-[#059669]', 'text-white');
      filterOpenNowBtn.classList.remove('bg-white', 'text-[#475569]', 'border-[#E2E8F0]');
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-white animate-pulse indicator-dot';
    } else {
      filterOpenNowBtn.classList.remove('bg-[#059669]', 'border-[#059669]', 'text-white');
      filterOpenNowBtn.classList.add('bg-white', 'text-[#475569]', 'border-[#E2E8F0]');
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-gray-300 indicator-dot';
    }
  }

  function checkDeepLink() {
    const params = new URLSearchParams(window.location.search);
    const shopParam = params.get('shop');
    if (shopParam) {
      const id = parseInt(shopParam, 10);
      if (id && businesses.some(b => b.id === id)) {
        setTimeout(() => openShopDrawer(id), 250);
      }
    }
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  // =========================================================================
  // GLOBAL APP HOOKS
  // =========================================================================
  window.mzgApp = {
    openShop: (id) => openShopDrawer(id),
    openShopFromSaved: (id) => {
      closeSavedDrawer();
      setTimeout(() => openShopDrawer(id), 200);
    },
    removeSaved: (id) => toggleBookmark(id)
  };

  // =========================================================================
  // INITIALIZATION
  // =========================================================================
  updatePKTClock();
  setInterval(updatePKTClock, 30000);
  updateSavedBadgeCount();
  renderRecentlyViewed();
  renderTrendingPicks();
  setupEventListeners();
  renderDirectory();
  initScrollSpy();
  initScrollReveal();
  initStatCounters();
  initFaqAccordion();
  initListBusinessForm();
  refreshIcons();
  checkDeepLink();

});
