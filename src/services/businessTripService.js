const businessTripRepository = require("../repositories/businessTripRepository");
const { BadRequestError, NotFoundError } = require("../utils/customError");

const DETAILS_ALLOWED_STATUSES = [
  "approved",
  "processed",
  "transfer",
  "completed",
];

const APPROVAL_STATUSES = ["approved", "pending", "cancelled"];

const BUSINESS_TRIP_STATUS_LABELS = {
  new_request: "New Request",
  approved: "Approved",
  processed: "Processed",
  cancelled: "Cancelled",
  pending: "Pending",
  transfer: "Transfer",
  completed: "Completed",
};

function formatBusinessTripStatus(status) {
  const normalized = String(status).trim().toLowerCase();
  return (
    BUSINESS_TRIP_STATUS_LABELS[normalized] ??
    normalized.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
  );
}

function parseDisplayDate(dateValue) {
  const trimmed = String(dateValue).trim();
  const displayMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (displayMatch) {
    const day = Number(displayMatch[1]);
    const month = Number(displayMatch[2]);
    const year = Number(displayMatch[3]);
    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  return parseDateOnly(dateValue);
}

function calculateTripDurationDays(startDate, endDate) {
  const start = parseDisplayDate(startDate);
  const end = parseDisplayDate(endDate);

  if (!start || !end) {
    return 0;
  }

  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  return Math.floor((end - start) / MS_PER_DAY) + 1;
}

function mapBusinessTripRow(trip) {
  return {
    ...trip,
    tripDurationDays: Number(
      trip.tripDurationDays ??
        calculateTripDurationDays(
          trip.businessTripStartDate,
          trip.businessTripEndDate,
        ),
    ),
  };
}

function mapBusinessTripMutationResponse(trip) {
  return {
    ...mapBusinessTripRow(trip),
    businessTripStatus: formatBusinessTripStatus(trip.businessTripStatus),
  };
}

function mapBusinessTripList(trips) {
  return trips.map(mapBusinessTripRow);
}

function validateBusinessTripId(businessTripId) {
  if (!businessTripId || String(businessTripId).trim() === "") {
    throw new BadRequestError("Business trip ID is required.");
  }

  return String(businessTripId).trim();
}

function validatePurpose(purpose) {
  if (!purpose || String(purpose).trim() === "") {
    throw new BadRequestError("Purpose is required.");
  }

  const normalizedPurpose = String(purpose).trim();
  if (normalizedPurpose.length > 100) {
    throw new BadRequestError("Purpose max 100 characters.");
  }

  return normalizedPurpose;
}

function parseDateOnly(dateValue) {
  const trimmed = String(dateValue).trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  date.setHours(0, 0, 0, 0);
  return date;
}

function formatDateOnlyISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function validateFilterDateRange(startDate, endDate) {
  if (!startDate || String(startDate).trim() === "") {
    throw new BadRequestError("Start date is required.");
  }

  if (!endDate || String(endDate).trim() === "") {
    throw new BadRequestError("End date is required.");
  }

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);

  if (!start || !end) {
    throw new BadRequestError("Start date or end date is invalid.");
  }

  if (end < start) {
    throw new BadRequestError("End date cannot be earlier than start date.");
  }

  return {
    startDate: formatDateOnlyISO(start),
    endDate: formatDateOnlyISO(end),
  };
}

function validateDateRange(startDate, endDate) {
  if (!startDate || String(startDate).trim() === "") {
    throw new BadRequestError("Start date is required.");
  }

  if (!endDate || String(endDate).trim() === "") {
    throw new BadRequestError("End date is required.");
  }

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);

  if (!start || !end) {
    throw new BadRequestError("Start date or end date is invalid.");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (start < today) {
    throw new BadRequestError("Start date cannot be earlier than today.");
  }

  if (end < today) {
    throw new BadRequestError("End date cannot be earlier than today.");
  }

  if (end < start) {
    throw new BadRequestError("End date cannot be earlier than start date.");
  }

  return {
    startDate: formatDateOnlyISO(start),
    endDate: formatDateOnlyISO(end),
  };
}

function validateTeamIds(teamEmployeeIds) {
  if (!Array.isArray(teamEmployeeIds) || teamEmployeeIds.length === 0) {
    throw new BadRequestError("At least one team member is required.");
  }

  return teamEmployeeIds.map((employeeId) => Number(employeeId));
}

function validateDestinationId(destinationId) {
  const id = Number(destinationId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError("Destination ID must be a positive number.");
  }

  return id;
}

function normalizeStatus(status) {
  return String(status).trim().toLowerCase();
}

const TEAM_ALLOWANCE_TYPES = ["transport", "daily", "meal"];

function buildAllowanceRecords(accommodation, teamAllowances, tripDurationDays) {
  const allowanceQty = Number(tripDurationDays);
  const records = [];

  if (accommodation) {
    records.push({
      employeeId: null,
      allowanceType: "accommodation",
      allowanceRate: Number(accommodation.allowanceRate),
      allowanceQty,
    });
  }

  for (const team of teamAllowances) {
    for (const allowance of team.allowances) {
      records.push({
        employeeId: Number(team.employeeId),
        allowanceType: String(allowance.allowanceType).toLowerCase(),
        allowanceRate: Number(allowance.allowanceRate),
        allowanceQty,
      });
    }
  }

  return records;
}

function validateFinanceAllowancePayload(trip, accommodation, teamAllowances) {
  if (!Array.isArray(teamAllowances) || teamAllowances.length === 0) {
    throw new BadRequestError("At least one team member allowance is required.");
  }

  const tripDurationDays = Number(trip.tripDurationDays);
  if (!Number.isInteger(tripDurationDays) || tripDurationDays <= 0) {
    throw new BadRequestError("Trip duration days must be greater than zero.");
  }

  const teamIds = new Set(
    (trip.teams || []).map((member) => Number(member.employeeId)),
  );

  if (teamIds.size === 0) {
    throw new BadRequestError("Business trip team members are required.");
  }

  const seen = new Set();

  for (const team of teamAllowances) {
    const employeeId = Number(team.employeeId);

    if (!teamIds.has(employeeId)) {
      throw new BadRequestError(
        `Employee ${employeeId} is not a member of this business trip team.`,
      );
    }

    if (!Array.isArray(team.allowances) || team.allowances.length === 0) {
      throw new BadRequestError(
        `At least one allowance item is required for employee ${employeeId}.`,
      );
    }

    for (const allowance of team.allowances) {
      const allowanceType = String(allowance.allowanceType).toLowerCase();

      if (!TEAM_ALLOWANCE_TYPES.includes(allowanceType)) {
        throw new BadRequestError(
          `Team allowance type must be one of: ${TEAM_ALLOWANCE_TYPES.join(", ")}.`,
        );
      }

      const key = `${employeeId}-${allowanceType}`;
      if (seen.has(key)) {
        throw new BadRequestError(
          `Duplicate ${allowanceType} allowance for employee ${employeeId}.`,
        );
      }

      seen.add(key);
    }
  }

  return buildAllowanceRecords(
    accommodation,
    teamAllowances,
    tripDurationDays,
  );
}

function mapAllowanceResponse(allowances, tripDurationDays) {
  return {
    ...allowances,
    tripDurationDays,
  };
}

function assertStatus(trip, allowedStatuses, actionMessage) {
  const currentStatus = normalizeStatus(trip.businessTripStatus);
  const allowed = allowedStatuses.map((status) => normalizeStatus(status));

  if (!allowed.includes(currentStatus)) {
    throw new BadRequestError(actionMessage);
  }
}

class BusinessTripService {
  async getTripOrThrow(businessTripId) {
    const id = validateBusinessTripId(businessTripId);
    const trip = await businessTripRepository.findById(id);

    if (!trip) {
      throw new NotFoundError(`Business trip with ID ${id} not found.`);
    }

    return mapBusinessTripRow(trip);
  }

  async getAllBusinessTrips() {
    const trips = await businessTripRepository.findAll();

    if (!trips || trips.length === 0) {
      throw new NotFoundError("No business trips found in the database.");
    }

    return mapBusinessTripList(trips);
  }

  async getFilteredBusinessTrips(
    startDate,
    endDate,
    businessTripStatus = null,
    keyword = null,
  ) {
    const { startDate: validatedStartDate, endDate: validatedEndDate } =
      validateFilterDateRange(startDate, endDate);

    const trips = await businessTripRepository.filterPeriod(
      validatedStartDate,
      validatedEndDate,
      businessTripStatus,
      keyword,
    );

    if (!trips || trips.length === 0) {
      throw new NotFoundError("No business trips found for the selected filter.");
    }

    return mapBusinessTripList(trips);
  }

  async getBusinessTripById(businessTripId) {
    return this.getTripOrThrow(businessTripId);
  }

  async createBusinessTrip(
    destinationId,
    purpose,
    startDate,
    endDate,
    teamEmployeeIds,
    actionBy = null,
  ) {
    const validatedDestinationId = validateDestinationId(destinationId);
    const validatedPurpose = validatePurpose(purpose);
    const { startDate: validatedStartDate, endDate: validatedEndDate } =
      validateDateRange(startDate, endDate);
    const validatedTeamIds = validateTeamIds(teamEmployeeIds);

    return mapBusinessTripMutationResponse(
      await businessTripRepository.create(
        validatedDestinationId,
        validatedPurpose,
        validatedStartDate,
        validatedEndDate,
        validatedTeamIds,
        actionBy,
      ),
    );
  }

  async updateBusinessTrip(
    businessTripId,
    destinationId,
    purpose,
    startDate,
    endDate,
    teamEmployeeIds,
  ) {
    const trip = await this.getTripOrThrow(businessTripId);
    assertStatus(
      trip,
      ["new_request"],
      "Edit is only allowed when status is new_request.",
    );

    const validatedDestinationId = validateDestinationId(destinationId);
    const validatedPurpose = validatePurpose(purpose);
    const { startDate: validatedStartDate, endDate: validatedEndDate } =
      validateDateRange(startDate, endDate);
    const validatedTeamIds = validateTeamIds(teamEmployeeIds);

    const updated = await businessTripRepository.update(
      businessTripId,
      validatedDestinationId,
      validatedPurpose,
      validatedStartDate,
      validatedEndDate,
      validatedTeamIds,
    );

    if (!updated) {
      throw new NotFoundError(
        `Business trip with ID ${businessTripId} not found.`,
      );
    }

    return mapBusinessTripMutationResponse(updated);
  }

  async deleteBusinessTrip(businessTripId) {
    const trip = await this.getTripOrThrow(businessTripId);
    assertStatus(
      trip,
      ["new_request", "approved"],
      "Delete is only allowed when status is new_request or approved.",
    );

    const isDeleted = await businessTripRepository.delete(businessTripId);
    if (!isDeleted) {
      throw new NotFoundError(
        `Business trip with ID ${businessTripId} not found.`,
      );
    }

    return true;
  }

  async getAllowances(businessTripId) {
    const trip = await this.getTripOrThrow(businessTripId);
    assertStatus(
      trip,
      DETAILS_ALLOWED_STATUSES,
      "Allowances are only available after the trip has been approved.",
    );

    const allowances = await businessTripRepository.findAllowancesByTripId(
      businessTripId,
      trip.teams,
    );

    return mapAllowanceResponse(allowances, trip.tripDurationDays);
  }

  async getHistory(businessTripId) {
    const trip = await this.getTripOrThrow(businessTripId);
    assertStatus(
      trip,
      DETAILS_ALLOWED_STATUSES,
      "History is only available after the trip has been approved.",
    );

    const history = await businessTripRepository.findHistoryByTripId(
      businessTripId,
    );

    if (!history || history.length === 0) {
      throw new NotFoundError("No history found for this business trip.");
    }

    return history;
  }

  async getDetails(businessTripId) {
    const trip = await this.getTripOrThrow(businessTripId);
    assertStatus(
      trip,
      DETAILS_ALLOWED_STATUSES,
      "Details are only available after the trip has been approved.",
    );

    const [allowances, history] = await Promise.all([
      businessTripRepository.findAllowancesByTripId(businessTripId, trip.teams),
      businessTripRepository.findHistoryByTripId(businessTripId),
    ]);

    return {
      trip: mapBusinessTripRow(trip),
      allowances: mapAllowanceResponse(allowances, trip.tripDurationDays),
      history,
    };
  }

  async approveBusinessTrip(
    businessTripId,
    approvedBy,
    businessTripApprovedNotes,
    businessTripStatus,
  ) {
    const trip = await this.getTripOrThrow(businessTripId);
    assertStatus(
      trip,
      ["new_request"],
      "Approval is only allowed when status is new_request.",
    );

    if (!approvedBy) {
      throw new BadRequestError("Approved by is required.");
    }

    const status = String(businessTripStatus).trim().toLowerCase();
    if (!APPROVAL_STATUSES.includes(status)) {
      throw new BadRequestError(
        `Business trip status must be one of: ${APPROVAL_STATUSES.join(", ")}.`,
      );
    }

    const approved = await businessTripRepository.approveBusinessTrip(
      businessTripId,
      approvedBy,
      businessTripApprovedNotes,
      status,
    );

    if (!approved) {
      throw new NotFoundError(
        `Business trip with ID ${businessTripId} not found.`,
      );
    }

    return approved;
  }

  async processFinanceAllowance(
    businessTripId,
    paymentData,
    accommodation,
    teamAllowances,
    actionBy,
  ) {
    const trip = await this.getTripOrThrow(businessTripId);
    assertStatus(
      trip,
      ["approved"],
      "Finance process is only allowed when status is approved.",
    );

    if (!actionBy) {
      throw new BadRequestError("Action by is required.");
    }

    const allowanceRecords = validateFinanceAllowancePayload(
      trip,
      accommodation,
      teamAllowances,
    );

    const result = await businessTripRepository.financeAllowance(
      businessTripId,
      paymentData,
      allowanceRecords,
      actionBy,
    );

    const allowances = await businessTripRepository.findAllowancesByTripId(
      businessTripId,
      trip.teams,
    );

    return {
      ...result,
      ...mapAllowanceResponse(allowances, trip.tripDurationDays),
    };
  }

  async uploadEvidence(businessTripId, imagePaths) {
    const trip = await this.getTripOrThrow(businessTripId);
    assertStatus(
      trip,
      ["processed"],
      "Upload evidence is only allowed when status is processed.",
    );

    if (!Array.isArray(imagePaths) || imagePaths.length === 0) {
      throw new BadRequestError("At least one image path is required.");
    }

    const allowances = await businessTripRepository.findAllowancesByTripId(
      businessTripId,
      trip.teams,
    );

    if (!allowances.totalExpenditure || allowances.totalExpenditure <= 0) {
      throw new BadRequestError(
        "Allowances must exist before uploading evidence.",
      );
    }

    return businessTripRepository.uploadEvidence(businessTripId, imagePaths);
  }
}

module.exports = new BusinessTripService();
