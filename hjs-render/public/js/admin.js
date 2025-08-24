
async function init(){
  const cfg = await fetch('/api/config').then(r=>r.json()).catch(_=>({apiConfigured:false}));
  document.getElementById('cfg').textContent = cfg.apiConfigured ? 'API AKTIF' : 'API NONAKTIF';
  const data = await fetch('/data/products.json').then(r=>r.json());
  const editor = document.getElementById('editor');
  for(const g of data.games){
    const section = document.createElement('div');
    section.innerHTML = `<h3>${g.name}</h3>`;
    const table = document.createElement('table'); table.className='table';
    table.innerHTML = `<tr><th>Label</th><th>SKU</th><th>Harga</th></tr>`;
    for(const it of g.items){
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${it.label}</td><td><input value="${it.sku||''}" disabled></td><td>${new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(it.price_idr)}</td>`;
      table.appendChild(tr);
    }
    section.appendChild(table); editor.appendChild(section);
  }
  document.getElementById('saveDefaults').onclick = async ()=>{
    const res = await fetch('/api/save-sku-defaults',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({time:Date.now()})}).then(r=>r.json()).catch(_=>({ok:false}));
    alert(res.ok?'Tersimpan':'Gagal menyimpan');
  };
}
init();
