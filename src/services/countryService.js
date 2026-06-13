const countryRepository = require("../repositories/countryRepository");
const regionRepository = require("../repositories/regionRepository");

class CountryService {
  normalizeId(id) {
    return String(id).trim();
  }

  async validateRegionId(regionId) {
    const normalizedRegionId = this.normalizeId(regionId);
    if (!normalizedRegionId) {
      const error = new Error("Region ID wajib diisi");
      error.statusCode = 400;
      throw error;
    }
    const region = await regionRepository.findById(normalizedRegionId);
    if (!region) {
      const error = new Error(
        `Region dengan ID ${normalizedRegionId} tidak ditemukan`,
      );
      error.statusCode = 400;
      throw error;
    }
    return normalizedRegionId;
  }

  async getAllCountry() {
    return await countryRepository.findAll();
  }

  async getCountryById(id) {
    const country = await countryRepository.findById(id);
    if (!country) {
      const error = new Error(`Country with ID ${id} not found.`);
      error.statusCode = 404;
      throw error;
    }
    return country;
  }

  async createCountry(countryId, countryName, regionId) {
    const normalizedCountryId = this.normalizeId(countryId);
    if (!normalizedCountryId) {
      const error = new Error("Country ID wajib diisi");
      error.statusCode = 400;
      throw error;
    }
    if (!countryName) {
      const error = new Error("Nama country wajib diisi");
      error.statusCode = 400;
      throw error;
    }
    if (countryName.length > 50) {
      const error = new Error(
        "Country length name too long! Max 50 character.",
      );
      error.statusCode = 400;
      throw error;
    }
    const normalizedRegionId = await this.validateRegionId(regionId);
    const existing = await countryRepository.findById(normalizedCountryId);
    if (existing) {
      const error = new Error(
        `Country dengan ID ${normalizedCountryId} sudah ada`,
      );
      error.statusCode = 409;
      throw error;
    }
    return await countryRepository.create(
      normalizedCountryId,
      countryName,
      normalizedRegionId,
    );
  }

  async updateCountry(countryId, countryName, regionId) {
    const normalizedCountryId = this.normalizeId(countryId);
    if (!countryName || countryName.trim() === "") {
      const error = new Error("Nama country tidak boleh kosong!");
      error.statusCode = 400;
      throw error;
    }
    if (countryName.length > 50) {
      const error = new Error(
        "Country length name too long! Max 50 character.",
      );
      error.statusCode = 400;
      throw error;
    }
    const normalizedRegionId = await this.validateRegionId(regionId);
    const updatedCountry = await countryRepository.update(
      normalizedCountryId,
      countryName,
      normalizedRegionId,
    );
    if (!updatedCountry) {
      const error = new Error(
        `Country dengan ID ${normalizedCountryId} tidak ditemukan`,
      );
      error.statusCode = 404;
      throw error;
    }
    return updatedCountry;
  }

  async deleteCountry(id) {
    const isDeleted = await countryRepository.delete(id);
    if (!isDeleted) {
      const error = new Error(`Country dengan ID ${id} tidak ditemukan`);
      error.statusCode = 401;
      throw error;
    }
    return true;
  }
}

module.exports = new CountryService();
