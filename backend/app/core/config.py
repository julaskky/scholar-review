from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "ScholarReview"
    environment: str = "development"

    secret_key: str

    database_url: str = "sqlite:///./scholar_review.db"

    access_token_minutes: int = 30

    cookie_secure: bool = False
    cookie_samesite: str = "lax"

    frontend_origin: str = "http://localhost:5173"

    # Local AI configuration
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1:8b"
    ollama_timeout_seconds: int = 180

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )


settings = Settings()