const fs = require("fs/promises");
const path = require("path");

async function readJson(fileName) {
  const filePath = path.join(__dirname, fileName);
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw);
}

function buildCreditMap(syllabus) {
  const creditsByCourse = {};
  const patternCredits = [];
  syllabus.forEach(course => {
    if (!course || !Array.isArray(course.semesters)) return;
    course.semesters.forEach(semester => {
      if (!semester || !Array.isArray(semester.subjects)) return;
      semester.subjects.forEach(subject => {
        const code = subject.code || subject.course_code;
        if (!code) return;
        const credit = subject.credits;
        if (typeof credit !== 'number') return;

        if (/xx/i.test(code)) {
          const prefix = code.replace(/xx/ig, "");
          patternCredits.push({ prefix, credits: credit });
        } else {
          creditsByCourse[String(code)] = credit;
        }
      });
    });
  });

  return function lookupCredits(code) {
    if (!code) return undefined;
    if (creditsByCourse[code] !== undefined) return creditsByCourse[code];
    for (const p of patternCredits) {
      if (String(code).startsWith(p.prefix)) return p.credits;
    }
    return undefined;
  };
}

async function calculateCGPA() {
  try {
    const [results, syllabus, gradePoints] = await Promise.all([
      readJson("result.json"),
      readJson("syllabus.json"),
      readJson("grade.json")
    ]);

    const lookupCredits = buildCreditMap(syllabus);

    for (const student of results) {
      let totalGradepoints = 0;
      let totalCredits = 0;

      if (!Array.isArray(student.marks)) continue;

      student.marks.forEach(semester => {
        if (!Array.isArray(semester.subjects)) return;
        semester.subjects.forEach(course => {
          const cr = lookupCredits(course.course_code);
          const points = gradePoints[course.grade];

          if (cr !== undefined && points !== undefined && !Number.isNaN(points)) {
            totalGradepoints += points * cr;
            totalCredits += cr;
          }
        });
      });

      const cgpa = totalCredits > 0 ? totalGradepoints / totalCredits : 0;
      student.cgpa = cgpa.toFixed(2);
    }

    return results;
  } catch (error) {
    console.error("Failed to calculate CGPA:", error.message);
    return [];
  }
}

module.exports = { calculateCGPA };