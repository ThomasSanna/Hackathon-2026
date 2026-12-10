from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, PostgresDsn, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACK_DIR = Path(__file__).resolve().parents[2]
# Single .env at the repository root, shared with docker compose; absent inside containers.
ROOT_ENV_FILE = BACK_DIR.parent / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT_ENV_FILE, extra="ignore")

    environment: Literal["development", "test", "production"] = "development"

    postgres_host: str = "localhost"
    postgres_port: int = 5432
    postgres_user: str
    postgres_password: SecretStr
    postgres_db: str

    jwt_secret_key: SecretStr = Field(min_length=32)
    jwt_algorithm: Literal["HS256", "HS384", "HS512"] = "HS256"
    access_token_expire_minutes: int = Field(default=60, gt=0)

    cors_origins: list[str] = ["http://localhost:3000"]
    # Front-end base URL used to build the links sent by e-mail.
    public_app_url: str = "http://localhost:3000"

    # IPv4 literal: compose publishes ports on 127.0.0.1 only, and "localhost" may try ::1 first.
    smtp_host: str = "127.0.0.1"
    smtp_port: int = 1025
    smtp_username: str | None = None
    smtp_password: SecretStr | None = None
    smtp_starttls: bool = False
    mail_from: str = "FiereLink <no-reply@fierelink.local>"

    access_link_ttl_days: int = Field(default=60, gt=0)
    invitation_ttl_days: int = Field(default=14, gt=0)
    # Visitor name and e-mail are erased this many days after the fair ends.
    booking_retention_days: int = Field(default=90, gt=0)
    # Free-text survey answers are erased after this many days.
    survey_text_retention_days: int = Field(default=730, gt=0)

    upload_dir: Path = BACK_DIR / "uploads"
    max_upload_bytes: int = Field(default=10 * 1024 * 1024, gt=0)

    # Submissions allowed per client IP and per hour on public forms (login included).
    public_form_rate_limit: int = Field(default=20, gt=0)
    # Survey answers per IP and per hour: higher, a volunteer's tablet serves a whole queue.
    survey_rate_limit: int = Field(default=300, gt=0)

    # Plain property rather than a field so the password never appears in dumps or reprs.
    @property
    def database_url(self) -> str:
        return PostgresDsn.build(
            scheme="postgresql+psycopg",
            username=self.postgres_user,
            password=self.postgres_password.get_secret_value(),
            host=self.postgres_host,
            port=self.postgres_port,
            path=self.postgres_db,
        ).unicode_string()


@lru_cache
def get_settings() -> Settings:
    return Settings()
