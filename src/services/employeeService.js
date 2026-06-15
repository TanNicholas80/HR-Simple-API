const employeeRepository = require("../repositories/employeeRepository");
const { NotFoundError } = require("../utils/customError");

class EmployeeService {
    async getAllEmployeesWithDepartment() {
        const employees = await employeeRepository.findAllWithDepartment();

        // Validasi: Jika data kosong atau tidak ada employee sama sekali
        if (!employees || employees.length === 0) {
            throw new NotFoundError("No employees or departments found in the database.");
        }

        return employees;
    }
}

module.exports = new EmployeeService();