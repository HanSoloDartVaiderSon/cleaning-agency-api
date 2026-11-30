"""Настройка pytest: чистая временная БД на каждую тестовую сессию."""
import os
import sys
import tempfile

# Используем отдельную временную БД, чтобы не трогать рабочую
_tmp = tempfile.mktemp(suffix=".db")
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}"
os.environ["APP_ENV"] = "test"

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Создаём таблицы до импорта приложения
from app.database import Base, engine  # noqa: E402
from app.models import models  # noqa: E402,F401

Base.metadata.create_all(bind=engine)