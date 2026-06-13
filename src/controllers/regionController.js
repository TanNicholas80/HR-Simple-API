const regionService = require("../services/regionService");

class RegionController {
  async findAll(req, res, next) {
    try {
      const data = await regionService.getAllRegion();

      return res.success("Fetch all data regions", data);
      /*  return res.status(200).json({
                success : true,
                message : 'Fetch all data regions',
                data : regions
            }) */
    } catch (error) {}
  }

  async findById(req, res, next) {
    try {
      const { id } = req.params;
      const data = await regionService.getRegionById(id);

      return res.success("Regions retrieved successfully", data);

      /* return res.status(200).json({
                success: true,
                message: 'Region found.',
                data: region
            }); */
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const { regionName } = req.body;
      const data = await regionService.createRegion(regionName);

      return res.success("Region created successfully", data);
      /* return res.status(201).json({
        success: true,
        message: 'Region created.',
        data: newRegion
        }); */
    } catch (error) {
      next(error);
    }
  }

  update = async (req, res, next) => {
    try {
      const { id } = req.params;
      const data = await regionService.updateRegion(id, req.body);
      return res.success("Region updated successfully", data);
      /* return res.json({
        success: true,
        statusCode: 200,
        message: 'Region updated',
        data: updatedData
        }); */
    } catch (error) {
      next(error); // Lempar ke Global Error Handler Expres
    }
  };

  remove = async (req, res, next) => {
    try {
      const { id } = req.params;
      await regionService.deleteRegion(id);
      return res.success("Region deleted successfully", null);
      /* return res.json({
    success: true,
    statusCode: 200,
    message: 'Region removed'
    }); */
    } catch (error) {
      next(error);
    }
  };
}

module.exports = new RegionController();
