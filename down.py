import asyncio
import json
import os

from playwright.async_api import async_playwright

# ==========================================
# SETTINGS
# ==========================================

URL = "https://rtu.sumsraj.com/Exam/Report/DownloadGradesheet.aspx"

JSON_FILE = r"C:\Users\rudrashish\OneDrive\Desktop\code\c coding\java\students.json"

DOWNLOAD_DIR = r"C:\Users\rudrashish\OneDrive\Desktop\code\results"

CONCURRENT_TASKS = 5

# ==========================================
# CREATE DOWNLOAD FOLDER
# ==========================================

os.makedirs(DOWNLOAD_DIR, exist_ok=True)

# ==========================================
# LOAD STUDENTS
# ==========================================

with open(JSON_FILE, "r", encoding="utf-8") as f:
    students = json.load(f)

print(f"TOTAL STUDENTS: {len(students)}")

# ==========================================
# PROCESS STUDENT
# ==========================================

async def process_student(browser, student):

    roll = student["roll_no"]

    try:

        context = await browser.new_context(
            accept_downloads=True
        )

        page = await context.new_page()

        print(f"START: {roll}")

        # ==========================================
        # OPEN PAGE
        # ==========================================

        await page.goto(URL)

        await page.wait_for_selector(
            "#ctl00_ContentPlaceHolder1_ddlSession"
        )

        # ==========================================
        # SESSION
        # 2024-2025 = value 21
        # ==========================================

        await page.select_option(
            "#ctl00_ContentPlaceHolder1_ddlSession",
            label="2025 - 2026"
        )

        await page.wait_for_timeout(1000)

        # ==========================================
        # EXAM CATEGORY
        # index=3 = ODD SEMESTER
        # change if needed
        # ==========================================

        await page.select_option(
            "#ctl00_ContentPlaceHolder1_ddlExamCategory",
            label="ODD SEMESTER"
        )

        await page.wait_for_timeout(1000)

        # ==========================================
        # DEGREE
        # ==========================================

        await page.select_option(
            "#ctl00_ContentPlaceHolder1_ddlDegree",
            label="B. Tech"
        )

        await page.wait_for_timeout(1000)

        # ==========================================
        # SEMESTER
        # index=1 = 1st sem
        # change if needed
        # ==========================================

        await page.select_option(
            "#ctl00_ContentPlaceHolder1_ddlDegreeCycle",
            label="B. Tech IIIrd Sem"
        )

        # ==========================================
        # ROLL NUMBER
        # ==========================================

        await page.fill(
            "#ctl00_ContentPlaceHolder1_txtRollNo",
            roll
        )

        # ==========================================
        # FATHER NAME
        # FIRST 4 LETTERS
        # ==========================================

        father = student["father_name"][:4]

        await page.fill(
            "#ctl00_ContentPlaceHolder1_txtFathersName",
            father
        )

        # ==========================================
        # DOWNLOAD PDF
        # ==========================================

        async with page.expect_download(
            timeout=120000
        ) as download_info:

            await page.click(
                "#ctl00_ContentPlaceHolder1_btnDownload"
            )

        download = await download_info.value

        save_path = os.path.join(
            DOWNLOAD_DIR,
            f"{roll}.pdf"
        )

        await download.save_as(save_path)

        print(f"DOWNLOADED: {roll}")

        await context.close()

    except Exception as e:

        print(f"FAILED: {roll}")
        print(e)

# ==========================================
# WORKER
# ==========================================

async def worker(browser, queue):

    while not queue.empty():

        student = await queue.get()

        await process_student(
            browser,
            student
        )

        queue.task_done()

# ==========================================
# MAIN
# ==========================================

async def main():

    queue = asyncio.Queue()

    for student in students:

        await queue.put(student)

    async with async_playwright() as p:

        browser = await p.chromium.launch(
            headless=True
        )

        tasks = []

        for _ in range(CONCURRENT_TASKS):

            task = asyncio.create_task(
                worker(browser, queue)
            )

            tasks.append(task)

        await queue.join()

        for task in tasks:
            task.cancel()

        await browser.close()

# ==========================================
# RUN
# ==========================================

asyncio.run(main())