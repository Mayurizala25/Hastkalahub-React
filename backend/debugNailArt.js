require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('./models/Category');
const Product = require('./models/Product');
const User = require('./models/User');

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
    
    const allCats = await Category.find({ isActive: true });
    const nailCat = allCats.find(c => c.name.toLowerCase().includes('nail'));
    
    console.log('Nail Cat: ' + nailCat.name);
    
    const nailProds = await Product.find({ categoryId: nailCat._id });
    console.log('Nail Art Products: ' + nailProds.length);
    
    if (nailProds.length > 0) {
      const p = nailProds[0];
      const artist = await User.findById(p.artistId);
      console.log('Product ' + p.title + ' artistId: ' + p.artistId);
      console.log('Artist: ' + (artist ? artist.name + ' (' + artist.craftCategory + ')' : 'NOT FOUND'));
    }
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
})();
