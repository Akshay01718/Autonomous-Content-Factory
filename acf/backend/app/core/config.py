from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    groq_api_key: str
    model: str = "llama-3.3-70b-versatile"
    cors_origins: list[str] = ["http://localhost:5173", "https://*.vercel.app"]

    class Config:
        env_file = ".env"


settings = Settings()
