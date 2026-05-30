require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Product = require('./models/Product');

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
    
    const allArtists = await User.find({ role: 'artist' }).select('name craftCategory _id').sort('name');
    console.log('✅ ALL ARTISTS:\n');
    for (const artist of allArtists) {
      const productCount = await Product.countDocuments({ artistId: artist._id });
      console.log('  ' + artist.name + ' → ' + artist.craftCategory + ' (' + productCount + ' products)');
    }
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
})();
