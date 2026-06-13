const countryService = require("../services/countryService");

class CountryController {
  async findAll(req, res, next) {
    try {
      const data = await countryService.getAllCountry();

      return res.success("Fetch all data countries", data);
      /*  return res.status(200).json({
                success : true,
                message : 'Fetch all data countries',
                data : countries
            }) */
    } catch (error) {}
  }

  async findById(req, res, next) {
    try {
      const { id } = req.params;
      const data = await countryService.getCountryById(id);

      return res.success("Countries retrieved successfully", data);

      /* return res.status(200).json({
                success: true,
                message: 'Country found.',
                data: country
            }); */
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const { countryId, countryName, regionId } = req.body;
      const data = await countryService.createCountry(
        countryId,
        countryName,
        regionId,
      );

      return res.success("Country created successfully", data);
      /* return res.status(201).json({
        success: true,
        message: 'Country created.',
        data: newCountry
        }); */
    } catch (error) {
      next(error);
    }
  }

  update = async (req, res, next) => {
    try {
      const { id } = req.params;
      const { countryName, regionId } = req.body;
      const data = await countryService.updateCountry(
        id,
        countryName,
        regionId,
      );
      return res.success("Country updated successfully", data);
      /* return res.json({
        success: true,
        statusCode: 200,
        message: 'Country updated',
        data: updatedData
        }); */
    } catch (error) {
      next(error); // Lempar ke Global Error Handler Expres
    }
  };

  remove = async (req, res, next) => {
    try {
      const { id } = req.params;
      await countryService.deleteCountry(id);
      return res.success("Country deleted successfully", null);
      /* return res.json({
    success: true,
    statusCode: 200,
    message: 'Country removed'
    }); */
    } catch (error) {
      next(error);
    }
  };
}

module.exports = new CountryController();
