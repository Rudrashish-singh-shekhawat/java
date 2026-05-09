// ======================================================
// CONFIG
// ======================================================

const CONFIG = {

    RESULTS_FILE: './result.json',

    SYLLABUS_FILE: './syllabus.json',

    GRADE_FILE: './grade.json'
};

// ======================================================
// GLOBAL STORAGE
// ======================================================

window.studentsData = [];

// ======================================================
// UTILITIES
// ======================================================

function escapeHtml(str){

    return String(str ?? '')
    .replace(
        /[&<>"']/g,
        s => ({
            '&':'&amp;',
            '<':'&lt;',
            '>':'&gt;',
            '"':'&quot;',
            "'":'&#39;'
        }[s])
    );
}

function formatCgpa(value){

    return value == null
    ? 'N/A'
    : value.toFixed(2);
}

function getMedal(rank){

    switch(rank){

        case 1:
            return '🥇';

        case 2:
            return '🥈';

        case 3:
            return '🥉';

        default:
            return '';
    }
}

// ======================================================
// FETCH JSON
// ======================================================

async function fetchJson(url){

    const response =
    await fetch(url);

    if(!response.ok){

        throw new Error(
            `Failed to load ${url}`
        );
    }

    return response.json();
}

// ======================================================
// FETCH DATA
// ======================================================

async function fetchData(){

    const [
        results,
        syllabus,
        gradePoints
    ] = await Promise.all([

        fetchJson(
            CONFIG.RESULTS_FILE
        ),

        fetchJson(
            CONFIG.SYLLABUS_FILE
        ),

        fetchJson(
            CONFIG.GRADE_FILE
        )

    ]);

    return {

        results,

        syllabus,

        gradePoints
    };
}

// ======================================================
// CREDIT MAP
// ======================================================

function buildCreditMap(syllabusData){

    const map = new Map();

    function addSubject(subject){

        if(!subject || !subject.code)
            return;

        const code =
        String(subject.code)
        .trim()
        .toUpperCase();

        const credit =
        Number(
            subject.credit ??
            subject.credits
        );

        if(!Number.isNaN(credit)){

            map.set(code,credit);
        }
    }

    const branches =
    Array.isArray(syllabusData)
    ? syllabusData
    : syllabusData.branches ?? [];

    branches.forEach(branch=>{

        const semesters =
        Array.isArray(branch.semesters)
        ? branch.semesters
        : Object.values(
            branch.semesters ?? {}
        );

        semesters.forEach(semester=>{

            (semester.subjects ?? [])
            .forEach(addSubject);

        });

    });

    return map;
}

// ======================================================
// CGPA
// ======================================================

function computeCgpa(
    student,
    creditMap,
    gradePoints
){

    let totalPoints = 0;

    let totalCredits = 0;

    for(const semester
    of student.marks ?? []){

        for(const subject
        of semester.subjects ?? []){

            const code =
            String(
            subject.course_code ?? ''
            )
            .trim()
            .toUpperCase();

            const credit =
            creditMap.get(code);

            if(credit == null)
                continue;

            const grade =
            String(
            subject.grade ?? ''
            )
            .trim()
            .toUpperCase();

            const points =
            gradePoints[grade];

            if(points == null)
                continue;

            totalPoints +=
            Number(points) * credit;

            totalCredits += credit;
        }
    }

    return {

        cgpa:
        totalCredits === 0
        ? null
        : totalPoints / totalCredits,

        totalCredits
    };
}

// ======================================================
// PROCESS STUDENTS
// ======================================================

function processStudents(
    results,
    creditMap,
    gradePoints
){

    const students =
    results.map(student=>{

        const calculation =
        computeCgpa(
            student,
            creditMap,
            gradePoints
        );

        return {

            ...student,

            cgpa:
            calculation.cgpa,

            totalCredits:
            calculation.totalCredits
        };

    });

    students.sort((a,b)=>{

        if(a.cgpa == null)
            return 1;

        if(b.cgpa == null)
            return -1;

        return b.cgpa - a.cgpa;
    });

    students.forEach((student,index)=>{

        student.rank =
        index + 1;

    });

    return students;
}

// ======================================================
// CARD
// ======================================================

function createStudentCardHtml(
    student,
    index
){

    return `

    <div
    onclick="showStudent(${index})"
    class="
    relative
    overflow-hidden
    rounded-3xl
    border border-white/10
    bg-[#08131f]
    p-6
    cursor-pointer
    hover:scale-[1.02]
    hover:border-cyan-400/30
    transition-all duration-300">

      <!-- GLOW -->

      <div class="
      absolute -top-10 -right-10
      w-40 h-40
      rounded-full
      bg-cyan-400/10
      blur-3xl">
      </div>

      <div class="relative z-10">

        <!-- TOP -->

        <div class="
        flex items-start
        justify-between gap-4">

          <div>

            <p class="
            text-xs uppercase
            tracking-[3px]
            text-gray-500">

              Student

            </p>

            <h2 class="
            mt-3
            text-3xl
            font-black
            text-white">

              ${escapeHtml(
                student.Student_Name
              )}

            </h2>

          </div>

          <!-- RANK -->

          <div class="
          w-20 h-20
          rounded-3xl
          bg-gradient-to-br
          from-cyan-400
          to-emerald-400
          flex flex-col
          items-center
          justify-center">

            <span class="text-xl">

              ${getMedal(
                student.rank
              )}

            </span>

            <span class="
            text-black
            font-black
            text-lg">

              #${student.rank}

            </span>

          </div>

        </div>

        <!-- INFO -->

        <div class="
        mt-8
        grid gap-4">

          <!-- ROLL -->

          <div class="
          rounded-2xl
          bg-white/[0.03]
          border border-white/5
          p-4">

            <p class="
            text-xs uppercase
            tracking-[2px]
            text-gray-500">

              Roll Number

            </p>

            <h3 class="
            mt-2
            text-white
            font-bold">

              ${escapeHtml(
                student.University_RollNo
              )}

            </h3>

          </div>

          <!-- CGPA -->

          <div class="
          rounded-2xl
          bg-cyan-400/[0.06]
          border border-cyan-400/10
          p-4">

            <p class="
            text-xs uppercase
            tracking-[2px]
            text-cyan-300/70">

              CGPA

            </p>

            <h2 class="
            mt-2
            text-5xl
            font-black
            text-cyan-300">

              ${formatCgpa(
                student.cgpa
              )}

            </h2>

          </div>

        </div>

      </div>

    </div>
    `;
}

// ======================================================
// RENDER
// ======================================================

function renderStudents(
    container,
    students
){

    window.studentsData =
    students;

    container.innerHTML =
    students
    .map((student,index)=>
        createStudentCardHtml(
            student,
            index
        )
    )
    .join('');
}

// ======================================================
// SHOW STUDENT
// ======================================================

function showStudent(index){

    const student =
    window.studentsData[index];

    const modal =
    document.getElementById(
    'studentModal'
    );

    const content =
    document.getElementById(
    'modalContent'
    );

    let totalSubjects = 0;

    (student.marks ?? []).forEach(
    semester=>{

        totalSubjects +=
        (semester.subjects ?? []).length;

    });

    // SEMESTERS

    const semesters =
    (student.marks ?? [])

    .map((semester,semIndex)=>{

        const subjects =
        (semester.subjects ?? [])

        .map(subject=>{

            const grade =
            subject.grade ?? 'N/A';

            const gradeColor =
            grade.startsWith('O')
            ? 'text-emerald-400'

            : grade.startsWith('A')
            ? 'text-cyan-400'

            : grade.startsWith('B')
            ? 'text-yellow-400'

            : 'text-red-400';

            // SUBJECT DETAILS

            const subjectDetails = `

            <div class="
            grid grid-cols-2
            gap-4">

              <!-- SUBJECT -->

              <div class="
              rounded-xl
              bg-white/[0.03]
              border border-white/5
              p-4">

                <p class="
                text-xs uppercase
                tracking-[2px]
                text-gray-500">

                  Subject

                </p>

                <h3 class="
                mt-2
                text-white
                font-bold">

                  ${escapeHtml(
                    subject.course_title ?? 'N/A'
                  )}

                </h3>

              </div>

              <!-- CODE -->

              <div class="
              rounded-xl
              bg-white/[0.03]
              border border-white/5
              p-4">

                <p class="
                text-xs uppercase
                tracking-[2px]
                text-gray-500">

                  Code

                </p>

                <h3 class="
                mt-2
                text-cyan-300
                font-bold">

                  ${escapeHtml(
                    subject.course_code ?? 'N/A'
                  )}

                </h3>

              </div>

              <!-- MIDTERM -->

              <div class="
              rounded-xl
              bg-white/[0.03]
              border border-white/5
              p-4">

                <p class="
                text-xs uppercase
                tracking-[2px]
                text-gray-500">

                  Midterm

                </p>

                <h3 class="
                mt-2
                text-yellow-300
                font-bold">

                  ${escapeHtml(
                    subject.marks_midterm ?? 'N/A'
                  )}

                </h3>

              </div>

              <!-- ENDTERM -->

              <div class="
              rounded-xl
              bg-white/[0.03]
              border border-white/5
              p-4">

                <p class="
                text-xs uppercase
                tracking-[2px]
                text-gray-500">

                  Endterm

                </p>

                <h3 class="
                mt-2
                text-emerald-300
                font-bold">

                  ${escapeHtml(
                    subject.marks_endterm ?? 'N/A'
                  )}

                </h3>

              </div>

            </div>
            `;

            return `

            <div class="
            rounded-2xl
            border border-white/10
            bg-white/[0.03]
            overflow-hidden">

              <!-- TOP -->

              <div class="
              px-4 md:px-6
              py-4
              flex items-center
              justify-between
              gap-4
              border-b border-white/5">

                <!-- LEFT -->

                <div class="min-w-0">

                  <h2 class="
                  text-lg md:text-2xl
                  font-black
                  text-white
                  truncate">

                    ${escapeHtml(
                      subject.course_code
                    )}

                  </h2>

                  <p class="
                  text-sm text-gray-500
                  mt-1 truncate">

                    ${escapeHtml(
                      subject.course_title ??
                      'Subject'
                    )}

                  </p>

                </div>

                <!-- GRADE -->

                <div class="
                min-w-[70px]
                md:min-w-[90px]
                h-12 md:h-14
                rounded-xl
                bg-black/20
                border border-white/10
                flex items-center
                justify-center
                shrink-0">

                  <span class="
                  text-xl md:text-2xl
                  font-black
                  ${gradeColor}">

                    ${grade}

                  </span>

                </div>

              </div>

              <!-- DETAILS -->

              <div class="
              p-4 md:p-5">

                ${subjectDetails}

              </div>

            </div>
            `;

        }).join('');

        return `

        <div class="mt-12">

          <!-- HEADER -->

          <div class="
          flex items-center
          justify-between
          mb-5">

            <div>

              <h2 class="
              text-2xl
              font-black
              text-white">

                Semester ${semIndex + 1}

              </h2>

              <p class="
              text-sm text-gray-500
              mt-1">

                Academic Performance

              </p>

            </div>

            <div class="
            px-4 py-2
            rounded-full
            bg-cyan-400/10
            border border-cyan-400/20
            text-cyan-300
            text-sm">

              ${(semester.subjects ?? []).length}
              Subjects

            </div>

          </div>

          <!-- SUBJECTS -->

          <div class="space-y-4">

            ${subjects}

          </div>

        </div>
        `;

    }).join('');

    // FINAL HTML

    content.innerHTML = `

    <div>

      <!-- PROFILE -->

      <div class="
      relative overflow-hidden
      rounded-[32px]
      border border-white/10
      bg-gradient-to-br
      from-cyan-500/10
      via-emerald-500/5
      to-fuchsia-500/10
      p-6 md:p-8
      mb-10">

        <!-- GLOW -->

        <div class="
        absolute -top-20 -right-20
        w-72 h-72
        rounded-full
        bg-cyan-400/10
        blur-[100px]">
        </div>

        <div class="relative z-10">

          <!-- TOP -->

          <div class="
          flex flex-col md:flex-row
          items-start
          justify-between
          gap-6">

            <div>

              <p class="
              uppercase tracking-[4px]
              text-xs text-cyan-300/70">

                Student Profile

              </p>

              <h1 class="
              mt-4
              text-3xl md:text-5xl
              font-black
              text-white">

                ${escapeHtml(
                  student.Student_Name
                )}

              </h1>

              <p class="
              mt-4
              text-gray-400">

                Roll Number:
                ${escapeHtml(
                  student.University_RollNo
                )}

              </p>

            </div>

            <!-- RANK -->

            <div class="
            w-28 h-28
            rounded-[28px]
            bg-gradient-to-br
            from-cyan-400
            to-emerald-400
            flex flex-col
            items-center
            justify-center
            shrink-0">

              <span class="text-2xl">

                ${getMedal(
                  student.rank
                )}

              </span>

              <h2 class="
              text-3xl
              font-black
              text-black">

                #${student.rank}

              </h2>

            </div>

          </div>

          <!-- STATS -->

          <div class="
          grid grid-cols-2 md:grid-cols-4
          gap-4 mt-10">

            <!-- CGPA -->

            <div class="
            rounded-2xl
            bg-white/[0.03]
            border border-white/10
            p-5">

              <p class="
              text-xs uppercase
              tracking-[2px]
              text-gray-500">

                CGPA

              </p>

              <h2 class="
              mt-3
              text-4xl
              font-black
              text-cyan-300">

                ${formatCgpa(
                  student.cgpa
                )}

              </h2>

            </div>

            <!-- CREDITS -->

            <div class="
            rounded-2xl
            bg-white/[0.03]
            border border-white/10
            p-5">

              <p class="
              text-xs uppercase
              tracking-[2px]
              text-gray-500">

                Credits

              </p>

              <h2 class="
              mt-3
              text-4xl
              font-black
              text-emerald-300">

                ${student.totalCredits}

              </h2>

            </div>

            <!-- SUBJECTS -->

            <div class="
            rounded-2xl
            bg-white/[0.03]
            border border-white/10
            p-5">

              <p class="
              text-xs uppercase
              tracking-[2px]
              text-gray-500">

                Subjects

              </p>

              <h2 class="
              mt-3
              text-4xl
              font-black
              text-fuchsia-300">

                ${totalSubjects}

              </h2>

            </div>

            <!-- SEMESTERS -->

            <div class="
            rounded-2xl
            bg-white/[0.03]
            border border-white/10
            p-5">

              <p class="
              text-xs uppercase
              tracking-[2px]
              text-gray-500">

                Semesters

              </p>

              <h2 class="
              mt-3
              text-4xl
              font-black
              text-yellow-300">

                ${(student.marks ?? []).length}

              </h2>

            </div>

          </div>

        </div>

      </div>

      <!-- SEMESTERS -->

      ${semesters}

    </div>
    `;

    modal.classList.remove(
    'hidden'
    );

    modal.classList.add(
    'flex'
    );
}

// ======================================================
// CLOSE MODAL
// ======================================================

document.addEventListener(
'click',
(e)=>{

    const modal =
    document.getElementById(
    'studentModal'
    );

    const closeBtn =
    document.getElementById(
    'closeModal'
    );

    if(
      e.target === modal ||
      e.target === closeBtn
    ){

        modal.classList.add(
        'hidden'
        );

        modal.classList.remove(
        'flex'
        );
    }
});

// ======================================================
// MAIN
// ======================================================

async function main(){

    const container =
    document.getElementById(
    'container'
    );

    const status =
    document.getElementById(
    'status'
    );

    try{

        status.textContent =
        'Loading data...';

        const {
            results,
            syllabus,
            gradePoints
        } = await fetchData();

        const creditMap =
        buildCreditMap(
            syllabus
        );

        const rankedStudents =
        processStudents(
            results,
            creditMap,
            gradePoints
        );

        renderStudents(
            container,
            rankedStudents
        );

        status.textContent =
        `Displayed ${rankedStudents.length} students`;

    }catch(error){

        console.error(error);

        status.textContent =
        `Error:
        ${error.message}`;
    }
}

// ======================================================
// START
// ======================================================

document.addEventListener(
'DOMContentLoaded',
main
);