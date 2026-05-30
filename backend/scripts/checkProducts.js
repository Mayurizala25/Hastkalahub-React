const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const ProductSchema = new mongoose.Schema({}, { strict: false });
const Product = mongoose.model('Product', ProductSchema);

async function checkProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hastkalahub');
    const products = await Product.find({ title: /Nail/i });
    console.log(JSON.stringify(products, null, 2));
    await mongoose.connection.close();
  } catch (err) {
    console.error(err);
  }
}

checkProducts();
