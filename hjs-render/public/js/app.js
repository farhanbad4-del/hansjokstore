
const state = { catalog: null, config: { apiConfigured: false } };
const rupiah = n => new Intl.NumberFormat('id-ID', {style:'currency', currency:'IDR', maximumFractionDigits:0}).format(n);

async function load(){
  document.getElementById('y').textContent = new Date().getFullYear();
  const base = await fetch('/data/products.json').then(r=>r.json());
  state.catalog = base.games;

  try{
    const cfg = await fetch('/api/config').then(r=>r.json());
    state.config = cfg;
    document.getElementById('api-status').innerHTML = cfg.apiConfigured ? 'Mode API AKTIF (APIGames).' : 'Mode API NONAKTIF. Order akan dialihkan ke WhatsApp.';
  }catch{
    document.getElementById('api-status').textContent = 'Server belum aktif (jalankan: npm start).';
  }
  render();
}

function render(){
  const grid = document.getElementById('game-grid');
  const q = document.getElementById('search').value?.toLowerCase() || '';
  const list = state.catalog.filter(g => g.name.toLowerCase().includes(q));
  grid.innerHTML = '';
  for(const g of list){
    const card = document.createElement('div'); card.className='card';
    card.innerHTML = `
      <img src="/images/${g.id}.svg" alt="${g.name}" loading="lazy">
      <div class="info"><div><div style="font-weight:800">${g.name}</div><small style="color:#9aa4b2">${g.publisher}</small></div></div>
      <div class="list">
        ${g.items.map(it=>`
          <div class="item">
            <div>${it.label}</div>
            <div class="price">${rupiah(it.price_idr)}</div>
            <a class="btn" href="#" data-order='${JSON.stringify({gid:g.id,label:it.label,sku:it.sku})}'>Beli</a>
          </div>`).join('')}
      </div>`;
    grid.appendChild(card);
  }
  grid.querySelectorAll('[data-order]').forEach(btn=>btn.addEventListener('click', (e)=>{
    e.preventDefault();
    openOrder(JSON.parse(btn.dataset.order));
  }));
}
function openOrder({gid,label,sku}){
  const g = state.catalog.find(x=>x.id===gid);
  const item = g.items.find(x=>x.label===label);
  const modal = document.createElement('div'); modal.className='modal active';
  modal.innerHTML = `
    <div class="sheet">
      <h3>Order ${g.name} — ${label}</h3>
      <form class="form" id="orderForm">
        <input type="hidden" name="gid" value="${gid}"/>
        <input type="hidden" name="label" value="${label}"/>
        <label>Tujuan (ID)<input required name="tujuan" placeholder="${g.tujuan_placeholder}"></label>
        ${g.needs_server?`<label>Server<input name="server_id" placeholder="${g.server_placeholder}"></label>`:''}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn">Bayar & Proses</button>
          <button type="button" class="btn ghost" id="cancel">Batal</button>
        </div>
        <small style="color:#9aa4b2">SKU: <b>${sku}</b> • Harga: ${rupiah(item.price_idr)}</small>
      </form>
      <div id="orderResult" style="margin-top:10px"></div>
    </div>`;
  document.body.appendChild(modal);
  modal.querySelector('#cancel').onclick = ()=>modal.remove();

  modal.querySelector('#orderForm').onsubmit = async (ev)=>{
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const body = { gid: fd.get('gid'), label: fd.get('label'), tujuan: fd.get('tujuan'), server_id: fd.get('server_id')||'' };
    const resEl = modal.querySelector('#orderResult');
    if(!state.config.apiConfigured){
      const url = `https://wa.me/6281234567890?text=${encodeURIComponent(`Order ${g.name} - ${label}\nID: ${body.tujuan}${body.server_id?`\nServer: ${body.server_id}`:''}\nHarga: ${rupiah(item.price_idr)}`)}`;
      window.open(url, '_blank'); return;
    }
    resEl.textContent = 'Memproses...';
    try{
      const r = await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data = await r.json(); resEl.innerHTML = `<pre style="white-space:pre-wrap;background:#0c0f14;border:1px solid #1f2633;padding:10px;border-radius:12px">${JSON.stringify(data,null,2)}</pre>`;
    }catch(e){ resEl.textContent = 'Gagal: '+e.message; }
  };
}

document.getElementById('search').addEventListener('input', render);
document.getElementById('cek-transaksi').addEventListener('click', async (e)=>{
  e.preventDefault();
  const refId = prompt('Masukkan Ref ID order:');
  if(!refId) return;
  try{ const d = await fetch(`/api/status?ref_id=${encodeURIComponent(refId)}`).then(r=>r.json()); alert(JSON.stringify(d,null,2)); }
  catch{ alert('Gagal cek status.'); }
});

load();
