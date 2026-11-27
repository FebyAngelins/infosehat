# pakai Python 3.12 supaya cocok dengan scikit-learn 1.6.1
FROM python:3.12-slim

WORKDIR /app

# instal library
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# salin semua file website
COPY . .

# Hugging Face Spaces memakai port 7860
EXPOSE 7860
CMD ["streamlit", "run", "app.py", "--server.port=7860", "--server.address=0.0.0.0"]
