const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const Category = require("../models/Category");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const categories = [
  {
    name: "Paintings (Warli, Madhubani)",
    description: "Traditional folk and contemporary handmade paintings from regional Indian styles.",
    image: "painting1.jpg",
    isActive: true,
  },
  { name: "Handicrafts", description: "General handmade decorative and utility craft products.", image: "handicraft.jpg", isActive: true },
  { name: "Pottery & Clay Art", description: "Hand-thrown pottery, terracotta, and clay sculptures.", image: "pottery1.jpg", isActive: true },
  { name: "Wooden Crafts", description: "Carved and handcrafted wooden artifacts and lifestyle products.", image: "fallback.jpg", isActive: true },
  { name: "Textile & Handloom", description: "Handloom fabrics, woven art, and handmade textile products.", image: "Textile.jpg", isActive: true },
  { name: "Embroidery", description: "Hand-embroidered textiles and stitched decorative pieces.", image: "embrodary.jpg", isActive: true },
  { name: "Handmade Jewelry", description: "Artisan jewelry made by hand with beads, metal, clay, and natural materials.", image: "jewellary.jpg", isActive: true },
  { name: "Home Decor", description: "Handcrafted decor items for living spaces.", image: "homedecor2.jpg", isActive: true },
  { name: "Bamboo Crafts", description: "Eco-friendly bamboo handmade products and decor.", image: "fallback.jpg", isActive: true },
  { name: "Leather Crafts", description: "Handmade leather accessories and crafted leather goods.", image: "Accessories-bag.jpg", isActive: true },
  { name: "Paper Crafts", description: "Origami, paper art, stationery, and handmade paper products.", image: "fallback.jpg", isActive: true },
  { name: "Tribal Art", description: "Indigenous tribal art and heritage craft products.", image: "fallback.jpg", isActive: true },
  { name: "Metal Crafts", description: "Hand-beaten, engraved, and sculpted metal craft items.", image: "fallback.jpg", isActive: true },
  { name: "Resin Art", description: "Beautiful resin-based handmade art and decor.", image: "resin1.jpg", isActive: true },
];

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    for (const entry of categories) {
      await Category.findOneAndUpdate(
        { name: new RegExp(`^${entry.name}$`, "i") },
        { $set: entry },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    console.log(`Seeded ${categories.length} categories successfully.`);
    process.exit(0);
  } catch (error) {
    console.error("Category seed failed:", error);
    process.exit(1);
  }
}

run();
