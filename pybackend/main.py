# from pdf2image import convert_from_path
# from PIL import Image

# from surya.foundation import FoundationPredictor
# from surya.recognition import RecognitionPredictor
# from surya.detection import DetectionPredictor

# import mysql.connector
# import requests
# import json

# POPPLER_PATH = r".\poppler\Library\bin"

# def extract_text_from_pdf(pdf_path):
#     images = convert_from_path(pdf_path, dpi=150, poppler_path=POPPLER_PATH)

#     foundation = FoundationPredictor()      # No model_name allowed
#     recognition = RecognitionPredictor(foundation)
#     detection = DetectionPredictor()

#     full_text = ""

#     for idx, img in enumerate(images):
#         print(f"Processing page {idx+1}/{len(images)}...")

#         results = recognition([img], det_predictor=detection)
#         page = results[0]

#         for line in page.text_lines:
#             full_text += line.text + "\n"

#     return full_text


# # if __name__ == "__main__":
# pdf = "test2.pdf"
# extracted_text = extract_text_from_pdf(pdf)

# print("\n========== SURYA OCR OUTPUT ==========\n")
# print(extracted_text)


# # MySQL Database details
# db = mysql.connector.connect(
#     host="localhost",
#     user="root",
#     password="",
#     database="ocrtest"
# )

# cursor = db.cursor()

# response = requests.post(
#   url="https://openrouter.ai/api/v1/chat/completions",
#   headers={
#     "Authorization": "Bearer os.getenv("OPENROUTER_API_KEY")",
#     "HTTP-Referer": "<YOUR_SITE_URL>",
#     "X-Title": "<YOUR_SITE_NAME>",
#   },
#   data=json.dumps({
#     "model": "openai/gpt-oss-20b:free",
#     "messages": [
#       {
#         "role": "user",
#         "content": f"""
# Read this text carefully:

# {extracted_text}

# Return only:
# ✔ SQL INSERT queries  
# ✔ No commentary  
# ✔ No explanation  
# ✔ No markdown  
# ✔ Only raw SQL
# ✔ skip if any questions it have 1,2,3 option only

# give value for correct_answer, section, difficulty according to you.

# Example format:
# INSERT INTO questions 
# (question_text, option_a, option_b, option_c, option_d, correct_answer, section, difficulty, created_by)
# VALUES 
# ('Question text here',
#  'Option A here',
#  'Option B here',
#  'Option C here',
#  'Option D here',
#  'A',                         -- or 'B', 'C', 'D'
#  'general_studies',           -- or 'csat'
#  'medium',                    -- easy | medium | hard
#  1                            -- created_by
# );

# START NOW.
# """
#       }
#     ]
#   })
# )

# print(response.json())

# result = response.json()

# # Extract SQL text
# sql_text = result["choices"][0]["message"]["content"]

# print("\n================ SQL GENERATED ================\n")
# print(sql_text)
# print("\n===============================================\n")

# # =============================
# # STEP 2: RUN SQL IN DATABASE
# # =============================

# queries = sql_text.strip().split(";")

# for q in queries:
#     q = q.strip()
#     if q == "":
#         continue

#     try:
#         cursor.execute(q + ";")
#         print("[OK] Insert executed")
#     except Exception as e:
#         print("[ERROR] Could not execute:", q)
#         print("Error:", e)

# db.commit()
# cursor.close()
# db.close()

# print("\nAll done!")








from fastapi import FastAPI, UploadFile, File
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import mysql.connector
import tempfile
import os
from pdf2image import convert_from_path
from PIL import Image
from openai import OpenAI

from surya.foundation import FoundationPredictor
from surya.recognition import RecognitionPredictor
from surya.detection import DetectionPredictor

POPPLER_PATH = r".\poppler\Library\bin"

app = FastAPI(title="AI OCR to SQL API")

origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    # Add your production frontend URL here when deploying, e.g.:
    # "https://www.your-frontend-domain.com", 
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# ===========================
# OCR FUNCTION
# ===========================
def extract_text_from_pdf(pdf_path):
    images = convert_from_path(pdf_path, dpi=150, poppler_path=POPPLER_PATH)

    foundation = FoundationPredictor()
    recognition = RecognitionPredictor(foundation)
    detection = DetectionPredictor()

    full_text = ""

    for img in images:
        results = recognition([img], det_predictor=detection)
        page = results[0]

        for line in page.text_lines:
            full_text += line.text + "\n"

    return full_text


# ===========================
# API ENDPOINT
# ===========================
@app.post("/ai/pdf")
async def process_pdf(file: UploadFile = File(...)):
    try:
        # Save uploaded PDF to temp file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp.write(await file.read())
            pdf_path = tmp.name

        # 1. OCR PDF → Text
        extracted_text = extract_text_from_pdf(pdf_path)

        # 2. Send OCR text to NVIDIA API
        client = OpenAI(
            base_url="https://integrate.api.nvidia.com/v1",
            api_key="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"  # Replace with your actual API key
        )

        completion = client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=[
                {"role": "system", "content": ""},
                {
                    "role": "user",
                    "content": f"""
Read this text carefully:

{extracted_text}

Return only:
✔ SQL INSERT queries  
✔ No commentary  
✔ No explanation  
✔ No markdown  
✔ Only raw SQL
✔ skip if any questions it have 1,2,3 option only

give value for correct_answer, section, difficulty according to you.

Example:
INSERT INTO questions (question_text, option_a, option_b, option_c, option_d, correct_answer, section, difficulty, created_by)
VALUES ('Q', 'A', 'B', 'C', 'D', 'A', 'general_studies', 'medium', 1);

START NOW.
"""
                }
            ],
            temperature=0.95,
            top_p=0.7,
            max_tokens=4096
        )
        
        sql_text = completion.choices[0].message.content
        print("\n================ SQL GENERATED ================\n")
        print(sql_text)

        # ===========================
        # 3. RUN SQL ON MYSQL
        # ===========================
        db = mysql.connector.connect(
            host="localhost",
            user="root",
            password="",
            database="mpsc_exam_system",
            auth_plugin='mysql_native_password'
        )
        cursor = db.cursor()

        queries = sql_text.strip().split(";")

        executed = []
        errors = []

        for q in queries:
            q = q.strip()
            if q == "":
                continue

            try:
                cursor.execute(q + ";")
                executed.append(q)
            except Exception as e:
                errors.append({"query": q, "error": str(e)})

        db.commit()
        cursor.close()
        db.close()

        return JSONResponse({
            "status": "success",
            "executed_queries": executed,
            "errors": errors
        })

    except Exception as e:
        return JSONResponse({"status": "error", "message": str(e)}, status_code=500)


# ===========================
# RUN SERVER
# ===========================
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=5001, reload=True)
