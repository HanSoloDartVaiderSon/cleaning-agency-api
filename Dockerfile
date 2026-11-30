# Клининговое агентство API — Docker-образ
FROM python:3.12-slim

WORKDIR /code

# Копируем зависимости и устанавливаем
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Копируем исходники
COPY app ./app
COPY client ./client

# Создаём непривилегированного пользователя
RUN useradd --create-home appuser
USER appuser

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]