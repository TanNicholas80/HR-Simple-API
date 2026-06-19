const businessTripService = require("../services/businessTripService");

class BusinessTripController {
  findAll = async (req, res, next) => {
    try {
      const data = await businessTripService.getAllBusinessTrips();
      return res.success("Fetch all business trip data", data);
    } catch (error) {
      next(error);
    }
  };

  filter = async (req, res, next) => {
    try {
      const { startDate, endDate, businessTripStatus, keyword } = req.query;
      const data = await businessTripService.getFilteredBusinessTrips(
        startDate,
        endDate,
        businessTripStatus,
        keyword,
      );
      return res.success("Business trip filtered successfully", data);
    } catch (error) {
      next(error);
    }
  };

  findById = async (req, res, next) => {
    try {
      const { id } = req.params;
      const data = await businessTripService.getBusinessTripById(id);
      return res.success("Business trip retrieved successfully", data);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const {
        destinationId,
        purpose,
        startDate,
        endDate,
        teamEmployeeIds,
        actionBy,
      } = req.body;

      const data = await businessTripService.createBusinessTrip(
        destinationId,
        purpose,
        startDate,
        endDate,
        teamEmployeeIds,
        actionBy,
      );

      return res.success("Business trip created successfully", data, 201);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const { id } = req.params;
      const {
        destinationId,
        purpose,
        startDate,
        endDate,
        teamEmployeeIds,
      } = req.body;

      const data = await businessTripService.updateBusinessTrip(
        id,
        destinationId,
        purpose,
        startDate,
        endDate,
        teamEmployeeIds,
      );

      return res.success("Business trip updated successfully", data);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req, res, next) => {
    try {
      const { id } = req.params;
      await businessTripService.deleteBusinessTrip(id);
      return res.success("Business trip deleted successfully", null);
    } catch (error) {
      next(error);
    }
  };

  approve = async (req, res, next) => {
    try {
      const { id } = req.params;
      const { approvedBy, businessTripApprovedNotes, businessTripStatus } =
        req.body;

      const data = await businessTripService.approveBusinessTrip(
        id,
        approvedBy,
        businessTripApprovedNotes,
        businessTripStatus,
      );

      return res.success("Business trip approved successfully", data);
    } catch (error) {
      next(error);
    }
  };

  getAllowances = async (req, res, next) => {
    try {
      const { id } = req.params;
      const data = await businessTripService.getAllowances(id);
      return res.success("Business trip allowances retrieved successfully", data);
    } catch (error) {
      next(error);
    }
  };

  getHistory = async (req, res, next) => {
    try {
      const { id } = req.params;
      const data = await businessTripService.getHistory(id);
      return res.success("Business trip history retrieved successfully", data);
    } catch (error) {
      next(error);
    }
  };

  getDetails = async (req, res, next) => {
    try {
      const { id } = req.params;
      const data = await businessTripService.getDetails(id);
      return res.success("Business trip details retrieved successfully", data);
    } catch (error) {
      next(error);
    }
  };

  finance = async (req, res, next) => {
    try {
      const { id } = req.params;
      const { actionBy, payment, accommodation, teamAllowances } = req.body;

      const data = await businessTripService.processFinanceAllowance(
        id,
        payment,
        accommodation,
        teamAllowances,
        actionBy,
      );

      return res.success("Business trip finance processed successfully", data);
    } catch (error) {
      next(error);
    }
  };

  uploadEvidence = async (req, res, next) => {
    try {
      const { id } = req.params;
      const { imagePaths } = req.body;

      const data = await businessTripService.uploadEvidence(id, imagePaths);
      return res.success("Business trip evidence uploaded successfully", data);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = new BusinessTripController();
