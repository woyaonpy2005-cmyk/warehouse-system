const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const MONGO_URI =
  process.env.MONGO_URI ||
  'mongodb+srv://woyaonpy2005_db_user:Lim050831.@cluster0.ztvp8bb.mongodb.net/warehouse_system?appName=Cluster0';

app.use(cors());
app.use(express.json({ limit: '10mb' }));
// 直接把当前根目录作为静态资源目录（适配 index.html 与图片同级存放）
app.use(express.static(__dirname));

mongoose
  .connect(MONGO_URI)
  .then(() => console.log('✅ MongoDB 连接成功'))
  .catch((err) => console.error('❌ MongoDB 连接失败:', err));

const itemSchema = new mongoose.Schema(
  {
    zoneId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, default: 1, min: 1 },
    isUnknownQty: { type: Boolean, default: false },
    photo: { type: String, default: '' }
  },
  { timestamps: true }
);

const Item = mongoose.model('Item', itemSchema);

// 获取全部物品
app.get('/api/items', async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: '获取物品列表失败' });
  }
});

// 新增物品
app.post('/api/items', async (req, res) => {
  try {
    const { zoneId, name, quantity, isUnknownQty, photo } = req.body;
    if (!zoneId || !name || !name.trim()) {
      return res.status(400).json({ error: '位置和物品名称不能为空' });
    }

    const unknown = Boolean(isUnknownQty);
    const parsedQty = unknown ? 1 : Math.max(1, parseInt(quantity, 10) || 1);

    const newItem = await Item.create({
      zoneId,
      name: name.trim(),
      quantity: parsedQty,
      isUnknownQty: unknown,
      photo: photo || ''
    });

    res.status(201).json(newItem);
  } catch (err) {
    res.status(500).json({ error: '新增物品失败' });
  }
});

// 修改物品
app.put('/api/items/:id', async (req, res) => {
  try {
    const { name, quantity, isUnknownQty, photo } = req.body;
    const updateData = {};

    if (typeof name === 'string' && name.trim()) {
      updateData.name = name.trim();
    }
    if (typeof isUnknownQty === 'boolean') {
      updateData.isUnknownQty = isUnknownQty;
    }
    if (quantity !== undefined) {
      updateData.quantity = Math.max(1, parseInt(quantity, 10) || 1);
    }
    if (photo !== undefined) {
      updateData.photo = photo;
    }

    const updated = await Item.findByIdAndUpdate(req.params.id, updateData, {
      new: true
    });
    if (!updated) {
      return res.status(404).json({ error: '未找到该物品' });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: '更新物品失败' });
  }
});

// 删除物品
app.delete('/api/items/:id', async (req, res) => {
  try {
    const deleted = await Item.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: '未找到该物品' });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: '删除物品失败' });
  }
});

// 兜底返回根目录的 index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 仓库系统运行在端口 ${PORT}`);
});