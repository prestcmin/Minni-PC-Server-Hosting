from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


PROJECT_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    ansible_timeout_seconds: int = 900

    ansible_project_dir: Path = PROJECT_ROOT

    ansible_inventory: str = (
        "server-management/inventory.ini"
    )

    ansible_playbook: str = (
        "server-management/site.yaml"
    )

    session_cookie_name: str = "minni_pc_session"

    session_expire_hours: int = 2

    session_cookie_secure: bool = False

    model_config = SettingsConfigDict(
        env_file=(
            "backend/.env",
            ".env",
        ),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    frontend_origins: str = (
        "http://192.168.1.134:5173,"
        "http://100.70.209.29:5173,"
        "http://localhost:5173,"
        "http://127.0.0.1:5173"
    )

    @property
    def frontend_origin_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.frontend_origins.split(",")
            if origin.strip()
        ]

    @property
    def inventory_path(self) -> Path:
        return self.ansible_project_dir / self.ansible_inventory

    @property
    def playbook_path(self) -> Path:
        return self.ansible_project_dir / self.ansible_playbook


settings = Settings()
