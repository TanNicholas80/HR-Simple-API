const overtimeRepository = require("../repositories/overtimeRepository");
const { BadRequestError, NotFoundError } = require("../utils/customError");

const MONTH_TO_NUMBER = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

function validatePeriodYear(periodYear) {
  if (periodYear === undefined || periodYear === null || periodYear === "") {
    throw new BadRequestError("Period year is required.");
  }

  const year = Number(periodYear);
  if (!Number.isInteger(year)) {
    throw new BadRequestError("Period year must be a valid number.");
  }

  return year;
}

function validatePeriodMonth(periodMonth) {
  if (!periodMonth || String(periodMonth).trim() === "") {
    throw new BadRequestError("Period month is required.");
  }

  const monthNumber = MONTH_TO_NUMBER[String(periodMonth).trim().toLowerCase()];
  if (!monthNumber) {
    throw new BadRequestError(
      "Period month must be a valid month name (January to December).",
    );
  }

  return monthNumber;
}

function validateEmployeeId(employeeId) {
  if (!employeeId || String(employeeId).trim() === "") {
    throw new BadRequestError("Employee ID is required.");
  }

  return String(employeeId).trim();
}

function validateOvertimeId(overtimeId) {
  if (!overtimeId || String(overtimeId).trim() === "") {
    throw new BadRequestError("Overtime ID is required.");
  }

  return String(overtimeId).trim();
}

function validateOvertimeProject(overtimeProject) {
  if (!overtimeProject || String(overtimeProject).trim() === "") {
    throw new BadRequestError("Overtime project is required.");
  }

  const project = String(overtimeProject).trim();
  if (project.length > 50) {
    throw new BadRequestError(
      "Overtime project is too long. Maximum 50 characters.",
    );
  }

  return project;
}

function validateOvertimeDate(overtimeDate) {
  if (!overtimeDate || String(overtimeDate).trim() === "") {
    throw new BadRequestError("Overtime date is required.");
  }

  const date = new Date(overtimeDate);
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestError("Overtime date is invalid.");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);

  if (date < today) {
    throw new BadRequestError("Overtime date cannot be earlier than today.");
  }

  return String(overtimeDate).trim();
}

function parseTimeToSeconds(timeValue) {
  const parts = String(timeValue).trim().split(":").map(Number);

  if (parts.length < 2 || parts.length > 3 || parts.some(Number.isNaN)) {
    throw new BadRequestError("Time must be in HH:mm or HH:mm:ss format.");
  }

  const [hours, minutes, seconds = 0] = parts;

  if (
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59 ||
    seconds < 0 ||
    seconds > 59
  ) {
    throw new BadRequestError("Time must be in HH:mm or HH:mm:ss format.");
  }

  return hours * 3600 + minutes * 60 + seconds;
}

function formatTimeToHHmmss(timeValue) {
  const parts = String(timeValue).trim().split(":").map(Number);
  const [hours, minutes, seconds = 0] = parts;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function calculateTotalHours(overtimeStartTime, overtimeEndTime) {
  const startSeconds = parseTimeToSeconds(overtimeStartTime);
  const endSeconds = parseTimeToSeconds(overtimeEndTime);
  const diffSeconds = endSeconds - startSeconds;

  const hours = Math.floor(diffSeconds / 3600);
  const minutes = Math.floor((diffSeconds % 3600) / 60);
  const seconds = diffSeconds % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function validateOvertimeTimeRange(overtimeStartTime, overtimeEndTime) {
  if (!overtimeStartTime || String(overtimeStartTime).trim() === "") {
    throw new BadRequestError("Overtime start time is required.");
  }

  if (!overtimeEndTime || String(overtimeEndTime).trim() === "") {
    throw new BadRequestError("Overtime end time is required.");
  }

  const startSeconds = parseTimeToSeconds(overtimeStartTime);
  const endSeconds = parseTimeToSeconds(overtimeEndTime);

  if (startSeconds >= endSeconds) {
    throw new BadRequestError(
      "Overtime start time must be before overtime end time.",
    );
  }

  const startTime = formatTimeToHHmmss(overtimeStartTime);
  const endTime = formatTimeToHHmmss(overtimeEndTime);
  const totalHours = calculateTotalHours(startTime, endTime);

  return { startTime, endTime, totalHours };
}

// Status yang boleh di-set melalui proses approval.
// Status awal saat employee membuat overtime adalah "Request" (di-set di repository),
// lalu manager bisa mengubah ke salah satu status berikut.
const VALID_OVERTIME_STATUSES = ["approved", "pending", "cancelled", "rejected"];

function validateApprovedBy(approvedBy) {
  if (!approvedBy || String(approvedBy).trim() === "") {
    throw new BadRequestError("Approved by is required.");
  }

  return String(approvedBy).trim();
}

function validateOvertimeStatus(overtimeStatus) {
  if (!overtimeStatus || String(overtimeStatus).trim() === "") {
    throw new BadRequestError("Overtime status is required.");
  }

  const status = String(overtimeStatus).trim();
  if (!VALID_OVERTIME_STATUSES.includes(status)) {
    throw new BadRequestError(
      `Overtime status must be one of: ${VALID_OVERTIME_STATUSES.join(", ")}.`,
    );
  }

  return status;
}

function formatTotalHours(totalHours) {
  return Number(Number(totalHours).toFixed(2));
}

function mapManagerOvertimeRow(row) {
  return {
    overtimeId: row.overtimeId,
    employeeName: row.employeeName,
    overtimeDate: row.overtimeDate,
    overtimeProject: row.overtimeProject,
    overtimeStartTime: row.overtimeStartTime,
    overtimeEndTime: row.overtimeEndTime,
    totalHours: formatTotalHours(row.totalHours),
    overtimeStatus: row.overtimeStatus,
  };
}

function mapUserOvertimeRow(row) {
  return {
    overtimeId: row.overtimeId,
    overtimeDate: row.overtimeDate,
    overtimeProject: row.overtimeProject,
    overtimeStartTime: row.overtimeStartTime,
    overtimeEndTime: row.overtimeEndTime,
    totalHours: formatTotalHours(row.totalHours),
    overtimeStatus: row.overtimeStatus,
    approvedByName: row.approvedByName ?? null,
  };
}

function mapManagerOvertimeList(rows) {
  return rows.map(mapManagerOvertimeRow);
}

function mapUserOvertimeList(rows) {
  return rows.map(mapUserOvertimeRow);
}

class OvertimeService {
  // Find All Overtime
  async getAllManagerOvertime() {
    const overtime = await overtimeRepository.findAll();

    // Validasi: Jika data kosong atau tidak ada overtime sama sekali
    if (!overtime || overtime.length === 0) {
      throw new NotFoundError("No overtime found in the database.");
    }

    return mapManagerOvertimeList(overtime);
  }

  async getAllUserOvertime(employeeId) {
    const overtime = await overtimeRepository.findAll(employeeId);

    if (!overtime || overtime.length === 0) {
      throw new NotFoundError("No overtime found in the database.");
    }

    return mapUserOvertimeList(overtime);
  }

  // Filtering overtime
  async getManagerFilteredOvertime(periodYear, periodMonth) {
    const year = validatePeriodYear(periodYear);
    const month = validatePeriodMonth(periodMonth);

    const overtime = await overtimeRepository.filterOvertime(year, month);

    if (!overtime || overtime.length === 0) {
      throw new NotFoundError("No overtime found for the selected period.");
    }

    return mapManagerOvertimeList(overtime);
  }

  async getUserFilteredOvertime(employeeId, periodYear, periodMonth) {
    const validatedEmployeeId = validateEmployeeId(employeeId);
    const year = validatePeriodYear(periodYear);
    const month = validatePeriodMonth(periodMonth);

    const overtime = await overtimeRepository.filterOvertime(
      year,
      month,
      validatedEmployeeId,
    );

    if (!overtime || overtime.length === 0) {
      throw new NotFoundError("No overtime found for the selected period.");
    }

    return mapUserOvertimeList(overtime);
  }

  // Create Overtime
  async createOvertime(
    overtimeProject,
    overtimeDate,
    overtimeStartTime,
    overtimeEndTime,
    overtimeEmployee,
  ) {
    const project = validateOvertimeProject(overtimeProject);
    const date = validateOvertimeDate(overtimeDate);
    const { startTime, endTime, totalHours } = validateOvertimeTimeRange(
      overtimeStartTime,
      overtimeEndTime,
    );
    const employeeId = validateEmployeeId(overtimeEmployee);

    const created = await overtimeRepository.createOvertime(
      project,
      date,
      startTime,
      endTime,
      employeeId,
    );

    return {
      ...created,
      totalHours,
    };
  }

  // Update Overtime
  async updateOvertime(
    overtimeId,
    overtimeProject,
    overtimeDate,
    overtimeStartTime,
    overtimeEndTime,
  ) {
    const id = validateOvertimeId(overtimeId);
    const project = validateOvertimeProject(overtimeProject);
    const date = validateOvertimeDate(overtimeDate);
    const { startTime, endTime, totalHours } = validateOvertimeTimeRange(
      overtimeStartTime,
      overtimeEndTime,
    );

    const updated = await overtimeRepository.updateOvertime(
      id,
      project,
      date,
      startTime,
      endTime,
    );

    if (!updated) {
      throw new NotFoundError(`Overtime with ID ${id} not found.`);
    }

    return {
      ...updated,
      totalHours,
    };
  }

  // Delete Overtime
  async deleteOvertime(overtimeId) {
    const id = validateOvertimeId(overtimeId);

    const isDeleted = await overtimeRepository.deleteOvertime(id);
    if (!isDeleted) {
      throw new NotFoundError(`Overtime with ID ${id} not found.`);
    }

    return true;
  }

  // Approve Overtime
  async approveOvertime(
    overtimeId,
    approvedBy,
    overtimeNotes,
    overtimeStatus,
  ) {
    const id = validateOvertimeId(overtimeId);
    const approver = validateApprovedBy(approvedBy);
    const status = validateOvertimeStatus(overtimeStatus);

    const approved = await overtimeRepository.approveOvertime(
      id,
      approver,
      overtimeNotes,
      status,
    );

    if (!approved) {
      throw new NotFoundError(`Overtime with ID ${id} not found.`);
    }

    return approved;
  }
}

module.exports = new OvertimeService();
