const { ApiResponse, asyncHandler } = require("../utils");
const { toCsv } = require("../utils/csv");
const { buildLedger, ledgerCsv } = require("../services/marksLedger.service");

/**
 * @desc    Class marks ledger for one exam and class section. JSON by default;
 *          ?format=csv downloads it as a spreadsheet (like the fee reports).
 * @route   GET /api/v1/exams/:id/ledger?classId=&sectionId=[&format=csv]
 * @access  Private/Admin, Exam Officer
 */
const getLedger = asyncHandler(async (req, res) => {
  const ledger = await buildLedger({
    schoolId: req.user.schoolId,
    examId: parseInt(req.params.id, 10),
    classId: parseInt(req.query.classId, 10),
    sectionId: parseInt(req.query.sectionId, 10),
    viewer: req.user,
  });

  if (req.query.format === "csv") {
    const { columns, rows, filename } = ledgerCsv(ledger);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(toCsv(columns, rows));
  }
  return ApiResponse.success(res, ledger, "Marks ledger");
});

module.exports = { getLedger };
