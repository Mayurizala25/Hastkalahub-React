import api from "../api";

export const defaultHandmadeCategories = [
  "Paintings (Warli, Madhubani)",
  "Handicrafts",
  "Pottery & Clay Art",
  "Wooden Crafts",
  "Textile & Handloom",
  "Embroidery",
  "Handmade Jewelry",
  "Home Decor",
  "Bamboo Crafts",
  "Leather Crafts",
  "Paper Crafts",
  "Tribal Art",
  "Metal Crafts",
];

const categoryService = {
  async getCategories(params = {}) {
    const res = await api.get("/categories", { params });
    return res.data?.data || [];
  },

  async getProducts(params = {}) {
    const res = await api.get("/products", { params });
    return res.data?.data || [];
  },

  async getProductsByCategory(categoryId, search = "") {
    const params = {};
    if (categoryId && categoryId !== "all") params.categoryId = categoryId;
    if (search?.trim()) params.search = search.trim();
    return this.getProducts(params);
  },

  async getArtistsByCategory(categoryId) {
    const products = await this.getProductsByCategory(categoryId);
    const map = new Map();
    products.forEach((p) => {
      const artist = p.createdBy || p.artistId;
      if (artist?._id && !map.has(artist._id)) {
        map.set(artist._id, artist);
      }
    });
    return Array.from(map.values());
  },

  async createCategory(payload) {
    const res = await api.post("/categories", payload);
    return res.data?.data;
  },

  async updateCategory(id, payload) {
    const res = await api.put(`/categories/${id}`, payload);
    return res.data?.data;
  },

  async deleteCategory(id) {
    const res = await api.delete(`/categories/${id}`);
    return res.data;
  },
};

export default categoryService;
