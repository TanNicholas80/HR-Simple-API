const regionRepository = require("../repositories/regionRepository");

class RegionService {
  async getAllRegion() {
    return await regionRepository.findAll();
  }

  async getRegionById(id) {
    const region = await regionRepository.findById(id);
    if (!region) {
      const error = new Error(`Region with ID ${id} not found.`);
      error.statusCode = 404;
      throw error;
    }
    return region;
  }

  async createRegion(regionName) {
    // VALIDASI: regionname ga boleh kosong dan max length 50 karakter
    if (!regionName) {
      const error = new Error("Nama region wajib diisi");
      error.statusCode = 400;
      throw error;
    }
    if (regionName.length > 50) {
      const error = new Error(
        "Region length name too long! Max 50 character.",
      );
      error.statusCode = 400;
      throw error;
    }
    return await regionRepository.create(regionName);
  }

  async updateRegion(id, data) {
    // 1. Validasi Input Bisnis
    if (!data.regionName || data.regionName.trim() === "") {
      const error = new Error("Nama region tidak boleh kosong!");
      error.statusCode = 400;
      throw error;
    }
    // 2. Eksekusi ke Repository
    const updatedRegion = await regionRepository.update(
      id,
      data.regionName,
    );
    // 3. Jika data tidak ditemukan di DB Oracle
    if (!updatedRegion) {
      const error = new Error(`Region dengan ID ${id} tidak ditemukan`);
      error.statusCode = 401;
      throw error;
    }
    return updatedRegion;
  }

  async deleteRegion(id) {
    const isDeleted = await regionRepository.delete(id);
    if (!isDeleted) {
      const error = new Error(`Region dengan ID ${id} tidak ditemukan`);
      error.statusCode = 401;
      throw error;
    }
    return true;
  }
}

module.exports = new RegionService();
