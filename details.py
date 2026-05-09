from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select
from selenium.common.exceptions import NoAlertPresentException
import json
import time

# -------------------------------
# Setup driver (lightweight)
# -------------------------------
options = webdriver.ChromeOptions()
options.add_argument("--headless=new")
options.add_argument("--disable-gpu")
options.add_argument("--no-sandbox")
options.add_argument("--disable-dev-shm-usage")

driver = webdriver.Chrome(options=options)

URL = "https://rtu.sumsraj.com/CollegePortal/Certificates/ApplyCertificateTC_CC.aspx"

all_data = []

# -------------------------------
# Main loop
# -------------------------------
for i in range(1, 70):

    roll = f"23EUCME{i:03d}"
    print("Processing:", roll)

    try:
        # 🔥 Reload page each time (important)
        driver.get(URL)
        time.sleep(1)

        # Select certificate
        Select(driver.find_element(By.ID, "ctl00_ContentPlaceHolder1_ddl_certificateType"))\
            .select_by_visible_text("Bonafide Certificate")

        time.sleep(0.5)

        # Enter roll number
        box = driver.find_element(By.ID, "ctl00_ContentPlaceHolder1_txt_Enrollrollno")
        box.send_keys(roll)

        # Click Get Details
        driver.find_element(By.ID, "ctl00_ContentPlaceHolder1_get_details").click()
        time.sleep(0.7)

        # Handle alert (invalid roll)
        try:
            driver.switch_to.alert.accept()
            print("❌ Not found")
            continue
        except NoAlertPresentException:
            pass

        # Extract data
        name = driver.find_element(By.ID, "ctl00_ContentPlaceHolder1_R_txtCCNameN").get_attribute("value")

        if not name.strip():
            print("❌ Empty")
            continue

        data = {
            "roll_no": roll,
            "candidate_name": name,
            "father_name": driver.find_element(By.ID, "ctl00_ContentPlaceHolder1_R_txtCCFNameN").get_attribute("value"),
            "mother_name": driver.find_element(By.ID, "ctl00_ContentPlaceHolder1_R_txtCCMNameN").get_attribute("value"),
            "enrollment_no": driver.find_element(By.ID, "ctl00_ContentPlaceHolder1_txt_CCEnrollmentno").get_attribute("value"),
            "degree_name": Select(driver.find_element(By.ID, "ctl00_ContentPlaceHolder1_D_CCddldegreeid")).first_selected_option.text,
            "branch_name": Select(driver.find_element(By.ID, "ctl00_ContentPlaceHolder1_D_CCddlBranchid")).first_selected_option.text
        }

        print("✅", data)
        all_data.append(data)

    except Exception as e:
        print("⚠️ Skip:", roll)

# -------------------------------
# Close browser
# -------------------------------
driver.quit()

# -------------------------------
# 🔥 OVERWRITE JSON FILE
# -------------------------------
with open("students.json", "w", encoding="utf-8") as f:
    json.dump(all_data, f, indent=4, ensure_ascii=False)

print("\n🚀 DONE — JSON OVERWRITTEN (OLD DATA REMOVED)")