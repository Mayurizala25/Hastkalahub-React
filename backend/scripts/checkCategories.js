const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const CategorySchema = new mongoose.Schema({}, { strict: false });
const Category = mongoose.model('Category', CategorySchema);

async function checkCategories() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hastkalahub');
    const categories = await Category.find({}).sort({ createdAt: -1 });
    console.log(JSON.stringify(categories, null, 2));
    await mongoose.connection.close();
  } catch (err) {
    console.error(err);
  }
}

checkCategories();
