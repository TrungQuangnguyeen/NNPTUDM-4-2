(() => {
  const API_BASE = 'https://api.escuelajs.co/api/v1/products';
  let allProducts = [];
  let filteredProducts = [];
  let currentPage = 1;
  let pageSize = 10;
  let sortField = null;
  let sortDirection = 'asc';
  let tooltipInstances = [];
  let isLoading = false;

  const tableBody = document.getElementById('tableBody');
  const searchInput = document.getElementById('searchInput');
  const pageSizeSelect = document.getElementById('pageSize');
  const pageInfo = document.getElementById('pageInfo');
  const prevPageBtn = document.getElementById('prevPage');
  const nextPageBtn = document.getElementById('nextPage');
  const exportBtn = document.getElementById('exportCsv');
  const createBtn = document.getElementById('createBtn');
  const detailModalEl = document.getElementById('detailModal');
  const detailModal = new bootstrap.Modal(detailModalEl);
  const createModalEl = document.getElementById('createModal');
  const createModalInstance = new bootstrap.Modal(createModalEl);
  const loadingOverlay = document.getElementById('loadingOverlay');
  const toastContainer = document.getElementById('toastContainer');

  const detailId = document.getElementById('detailId');
  const detailTitle = document.getElementById('detailTitle');
  const detailPrice = document.getElementById('detailPrice');
  const detailDescription = document.getElementById('detailDescription');
  const detailCategoryId = document.getElementById('detailCategoryId');
  const detailImages = document.getElementById('detailImages');
  const detailPreview = document.getElementById('detailPreview');

  const statTotal = document.getElementById('statTotal');
  const statAvg = document.getElementById('statAvg');
  const statCategories = document.getElementById('statCategories');
  const statPageCount = document.getElementById('statPageCount');

  function setLoading(state) {
    isLoading = state;
    loadingOverlay.style.display = state ? 'flex' : 'none';
    document.querySelectorAll('button, input, select, textarea').forEach(el => {
      if (state) el.setAttribute('disabled', 'true'); else el.removeAttribute('disabled');
    });
  }

  function showToast(message, variant = 'primary') {
    const wrapper = document.createElement('div');
    wrapper.className = `toast align-items-center text-bg-${variant} border-0`;
    wrapper.role = 'alert';
    wrapper.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">${message}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>`;
    toastContainer.appendChild(wrapper);
    const toast = new bootstrap.Toast(wrapper, { delay: 2500 });
    toast.show();
    wrapper.addEventListener('hidden.bs.toast', () => wrapper.remove());
  }

  async function fetchProducts() {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}?offset=0&limit=200`);
      if (!res.ok) throw new Error('Failed to fetch products');
      const data = await res.json();
      allProducts = Array.isArray(data) ? data : [];
      filteredProducts = allProducts;
      render();
      showToast('Loaded products', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    const keyword = searchInput.value.toLowerCase();
    filteredProducts = allProducts.filter(p => p.title.toLowerCase().includes(keyword));
    
    if (sortField) {
      filteredProducts.sort((a, b) => {
        const valA = sortField === 'price' ? Number(a[sortField]) : String(a[sortField]).toLowerCase();
        const valB = sortField === 'price' ? Number(b[sortField]) : String(b[sortField]).toLowerCase();
        if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
        if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
    }
  }

  function paginate(items) {
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    const slice = items.slice(start, end);
    pageInfo.textContent = `Page ${currentPage} / ${totalPages} • Showing ${slice.length} of ${total}`;
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === totalPages;
    return slice;
  }

  function clearTooltips() {
    tooltipInstances.forEach(t => t.dispose());
    tooltipInstances = [];
  }

  function renderRows(rows) {
    clearTooltips();
    tableBody.innerHTML = rows.map(p => {
      const img = Array.isArray(p.images) && p.images.length ? p.images[0] : '';
      const category = p.category && p.category.name ? p.category.name : 'N/A';
      const safeDesc = (p.description || '').replace(/"/g, '&quot;');
      const imageHtml = img 
        ? `<div class="image-cell"><img src="${img}" alt="${p.title}" onerror="this.parentElement.classList.add('placeholder'); this.parentElement.innerHTML = '📷';" /></div>`
        : `<div class="image-cell placeholder">📷</div>`;
      return `
        <tr data-id="${p.id}" data-bs-toggle="tooltip" data-bs-title="${safeDesc}">
          <th scope="row">${p.id}</th>
          <td>${p.title}</td>
          <td>$${p.price}</td>
          <td><span class="badge rounded-pill badge-soft">${category}</span></td>
          <td>${imageHtml}</td>
        </tr>
      `;
    }).join('');
    tooltipInstances = [...document.querySelectorAll('[data-bs-toggle="tooltip"]')].map(el => new bootstrap.Tooltip(el));
  }

  function renderStats(pageRows) {
    const total = filteredProducts.length;
    const avg = total ? (filteredProducts.reduce((s, p) => s + Number(p.price || 0), 0) / total) : 0;
    const categories = new Set(filteredProducts.map(p => p.category?.name).filter(Boolean));
    statTotal.textContent = total;
    statAvg.textContent = `$${avg.toFixed(2)}`;
    statCategories.textContent = categories.size || '0';
    statPageCount.textContent = pageRows.length;
  }

  function render() {
    applyFilters();
    const pageRows = paginate(filteredProducts);
    renderRows(pageRows);
    updateSortButtons();
  }

  function setSort(field) {
    if (sortField === field) {
      if (sortDirection === 'asc') {
        sortDirection = 'desc';
      } else {
        sortField = null;
        sortDirection = 'asc';
      }
    } else {
      sortField = field;
      sortDirection = 'asc';
    }
    render();
  }

  function updateSortButtons() {
    document.querySelectorAll('.btn-sort').forEach(btn => {
      const field = btn.dataset.sort;
      btn.classList.remove('active', 'asc', 'desc');
      
      if (field === sortField) {
        btn.classList.add('active', sortDirection);
      }
    });
  }

  function csvEscape(val) {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function exportCsv() {
    const pageRows = paginate(filteredProducts);
    const headers = ['id','title','price','category','images'];
    const lines = [headers.join(',')];
    pageRows.forEach(p => {
      const cat = p.category?.name || '';
      const imgs = Array.isArray(p.images) ? p.images.join('|') : '';
      lines.push([
        csvEscape(p.id),
        csvEscape(p.title),
        csvEscape(p.price),
        csvEscape(cat),
        csvEscape(imgs)
      ].join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `products_page_${currentPage}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Exported current view to CSV', 'success');
  }

  function openDetail(id) {
    const product = allProducts.find(p => p.id == id);
    if (!product) return;
    detailId.value = product.id;
    detailTitle.value = product.title;
    detailPrice.value = product.price;
    detailDescription.value = product.description || '';
    detailCategoryId.value = product.category?.id || '';
    detailImages.value = Array.isArray(product.images) ? product.images.join(',') : '';
    const img = Array.isArray(product.images) && product.images.length ? product.images[0] : '';
    detailPreview.src = img;
    detailModal.show();
  }

  async function saveDetail() {
    const id = detailId.value;
    const payload = {
      title: detailTitle.value.trim(),
      price: Number(detailPrice.value),
      description: detailDescription.value.trim(),
      categoryId: Number(detailCategoryId.value),
      images: detailImages.value.split(',').map(s => s.trim()).filter(Boolean)
    };
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Update failed');
      const updated = await res.json();
      allProducts = allProducts.map(p => p.id == id ? updated : p);
      render();
      detailModal.hide();
      showToast('Updated product', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }

  async function createProduct() {
    const payload = {
      title: document.getElementById('createTitle').value.trim(),
      price: Number(document.getElementById('createPrice').value),
      description: document.getElementById('createDescription').value.trim(),
      categoryId: Number(document.getElementById('createCategoryId').value),
      images: document.getElementById('createImages').value.split(',').map(s => s.trim()).filter(Boolean)
    };
    try {
      setLoading(true);
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Create failed');
      const created = await res.json();
      allProducts = [created, ...allProducts];
      currentPage = 1;
      render();
      createModalInstance.hide();
      document.getElementById('createForm').reset();
      showToast('Created product', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }

  function bindEvents() {
    searchInput.addEventListener('input', () => { currentPage = 1; render(); });
    pageSizeSelect.addEventListener('change', () => { pageSize = Number(pageSizeSelect.value); currentPage = 1; render(); });
    prevPageBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; render(); } });
    nextPageBtn.addEventListener('click', () => { currentPage++; render(); });
    exportBtn.addEventListener('click', exportCsv);
    createBtn.addEventListener('click', () => createModalInstance.show());
    
    document.querySelectorAll('.btn-sort').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        setSort(btn.dataset.sort);
      });
    });
    
    tableBody.addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-id]');
      if (tr) openDetail(tr.dataset.id);
    });
    document.getElementById('saveDetail').addEventListener('click', saveDetail);
    document.getElementById('createSubmit').addEventListener('click', createProduct);
  }

  bindEvents();
  fetchProducts();
})();
