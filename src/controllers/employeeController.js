const employeeService = require("../services/employeeService");

class EmployeeController {
    // kita gunakan arrow function untuk hindari reference 'this'
    getEmployeesWithDepartment = async (req, res, next) => {
        try {
            const data = await employeeService.getAllEmployeesWithDepartment();

            //di sini response di inject dan override message nya
            return res.success(
                "Employees with departments retrieved successfully.",
                data,
                200,
            );
        } catch (error) {
            // jika error akan di forward ke globalErrorHandler
            next(error);
        }
    };
}

module.exports = new EmployeeController();