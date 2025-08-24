
const express = require('express');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/data', express.static(path.join(__dirname, 'data')));
app.use(express.static(path.join(__dirname, 'public')));

// health check for Render
app.get('/health', (req,res)=>res.json({ok:true}));

app.get('/api/config', (req,res)=>{
  const apiConfigured = !!(process.env.MERCHANT_ID && process.env.SECRET);
  res.json({ apiConfigured });
});

app.post('/api/save-sku-defaults', (req,res)=>res.json({ok:true}));

function signature(merchantId, secret, refId){
  return crypto.createHash('md5').update(`${merchantId}:${secret}:${refId}`).digest('hex');
}

app.post('/api/order', async (req,res)=>{
  const { gid, label, tujuan, server_id } = req.body||{};
  if(!process.env.MERCHANT_ID || !process.env.SECRET) return res.status(400).json({error:'API not configured'});

  const catalog = JSON.parse(fs.readFileSync(path.join(__dirname,'data','products.json'),'utf8'));
  const g = catalog.games.find(x=>x.id===gid); if(!g) return res.status(400).json({error:'game invalid'});
  const it = g.items.find(x=>x.label===label); if(!it) return res.status(400).json({error:'item invalid'});
  const sku = it.sku;
  const ref_id = 'HJ'+Date.now().toString(36);
  const sign = signature(process.env.MERCHANT_ID, process.env.SECRET, ref_id);

  const url = new URL('https://v1.apigames.id/v2/transaksi');
  url.searchParams.set('ref_id', ref_id);
  url.searchParams.set('merchant_id', process.env.MERCHANT_ID);
  url.searchParams.set('produk', sku);
  url.searchParams.set('tujuan', tujuan);
  if(server_id) url.searchParams.set('server_id', server_id);
  url.searchParams.set('signature', sign);

  try{
    const {data} = await axios.get(url.toString(), {timeout:15000});
    res.json({ ref_id, request:{sku,tujuan,server_id}, response:data });
  }catch(e){
    res.status(500).json({ error: e.message, ref_id });
  }
});

app.get('/api/status', async (req,res)=>{
  const ref_id = req.query.ref_id;
  if(!ref_id) return res.status(400).json({error:'ref_id diperlukan'});
  if(!process.env.MERCHANT_ID || !process.env.SECRET) return res.status(400).json({error:'API not configured'});
  const sign = signature(process.env.MERCHANT_ID, process.env.SECRET, ref_id);

  const url = new URL('https://v1.apigames.id/v2/transaksi');
  url.searchParams.set('ref_id', ref_id);
  url.searchParams.set('merchant_id', process.env.MERCHANT_ID);
  url.searchParams.set('signature', sign);
  try{ const {data} = await axios.get(url.toString(), {timeout:15000}); res.json(data); }
  catch(e){ res.status(500).json({error:e.message}); }
});

app.post('/api/webhook/apigames', (req,res)=>res.json({ok:true}));

app.listen(PORT, ()=>console.log(`HansJok Store on http://localhost:${PORT}`));
