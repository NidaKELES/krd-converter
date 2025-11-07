const express = require('express');
const fs = require('fs');
const csv = require('csv-parser');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));
const PORT = process.env.PORT || 3000;

let records = [];
function loadCSV() {
  records = [];
  fs.createReadStream(path.join(__dirname, 'data.csv'))
    .pipe(csv())
    .on('data', (row) => {
      records.push(row);
    })
    .on('end', () => {
      console.log(`CSV yüklendi. ${records.length} satır bulundu.`);
      console.log(records.slice(0, 5));
    })
    .on('error', (err) => {
      console.error('CSV okuma hatası:', err);
    });
}
loadCSV();

// normalize helper
const normalize = (s) => (s || '').toString().trim().replace(/[\s\-_\.]/g, '').toUpperCase();

app.get('/api/convert', (req, res) => {
  const q = normalize(req.query.q || '');
  if (!q) return res.status(400).json({ message: 'Kod girilmedi.' });

  const found = records.find(r =>
    normalize(r.company_code) === q || normalize(r.our_code) === q
  );

  if (!found) return res.status(404).json({ message: 'Ürün bulunamadı.' });

  if (normalize(found.company_code) === q) {
    return res.json({
      input_company: found.company_name,
      input_code: found.company_code,
      output_company: found.our_company_name,
      output_code: found.our_code
    });
  } else {
    return res.json({
      input_company: found.our_company_name,
      input_code: found.our_code,
      output_company: found.company_name,
      output_code: found.company_code
    });
  }
});

// opsiyonel: CSV'yi yeniden yüklemek istersen (admin kullanım)
app.post('/api/reload-csv', (req, res) => {
  loadCSV();
  res.json({ message: 'CSV yeniden yüklendi.' });
});

// ✅ Tarayıcıda / adresine girince basit bir mesaj göstersin:
app.get('/', (req, res) => {
  res.send('KRD Converter API çalışıyor 🚀 <br> Denemek için: <code>/api/convert?q=TESSAN123</code>');
});

app.listen(PORT, () => {
  console.log(`Server çalışıyor: http://localhost:${PORT}`);
});
