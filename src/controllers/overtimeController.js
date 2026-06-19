const overtimeService = require("../services/overtimeService");

class OvertimeController {
  // Manager view: employeeName, dates, project, times, totalHours, status
  findAllManager = async (req, res, next) => {
    try {
      const data = await overtimeService.getAllManagerOvertime();
      return res.success("Fetch all manager overtime data", data);
    } catch (error) {
      next(error);
    }
  };

  // User view: dates, project, times, totalHours, status, approvedByName
  findAllUser = async (req, res, next) => {
    try {
      const { employeeId } = req.params;
      const data = await overtimeService.getAllUserOvertime(employeeId);
      return res.success("Fetch all user overtime data", data);
    } catch (error) {
      next(error);
    }
  };

  filterManager = async (req, res, next) => {
    try {
      const { periodYear, periodMonth } = req.query;
      const data = await overtimeService.getManagerFilteredOvertime(
        periodYear,
        periodMonth,
      );
      return res.success("Manager overtime filtered successfully", data);
    } catch (error) {
      next(error);
    }
  };

  filterUser = async (req, res, next) => {
    try {
      const { employeeId } = req.params;
      const { periodYear, periodMonth } = req.query;
      const data = await overtimeService.getUserFilteredOvertime(
        employeeId,
        periodYear,
        periodMonth,
      );
      return res.success("User overtime filtered successfully", data);
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const {
        overtimeProject,
        overtimeDate,
        overtimeStartTime,
        overtimeEndTime,
        overtimeEmployee,
      } = req.body;

      const data = await overtimeService.createOvertime(
        overtimeProject,
        overtimeDate,
        overtimeStartTime,
        overtimeEndTime,
        overtimeEmployee,
      );

      return res.success("Overtime created successfully", data, 201);
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const { id } = req.params;
      const {
        overtimeProject,
        overtimeDate,
        overtimeStartTime,
        overtimeEndTime,
      } = req.body;

      const data = await overtimeService.updateOvertime(
        id,
        overtimeProject,
        overtimeDate,
        overtimeStartTime,
        overtimeEndTime,
      );

      return res.success("Overtime updated successfully", data);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req, res, next) => {
    try {
      const { id } = req.params;
      await overtimeService.deleteOvertime(id);
      return res.success("Overtime deleted successfully", null);
    } catch (error) {
      next(error);
    }
  };

  approve = async (req, res, next) => {
    try {
      const { id } = req.params;
      const { approvedBy, overtimeNotes, overtimeStatus } = req.body;

      const data = await overtimeService.approveOvertime(
        id,
        approvedBy,
        overtimeNotes,
        overtimeStatus,
      );

      return res.success("Overtime approved successfully", data);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = new OvertimeController();
