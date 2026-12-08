import logging
import subprocess
from dataclasses import dataclass

from ..config import settings

logger = logging.getLogger(__name__)


@dataclass
class AnsibleResult:
    success: bool
    return_code: int
    stdout: str
    stderr: str


def run_ansible(
    action,
    game,
    server_name,
    port_number,
    world_name=None,
    world_size=None,
    difficulty=None,
    valheim_modifier=None,
):
    command = [
        "ansible-playbook",
        "-i",
        str(settings.inventory_path),
        str(settings.playbook_path),
        "-e",
        f"server_action={action}",
        "-e",
        f"selected_game={game}",
        "-e",
        f"server_name={server_name}",
        "-e",
        f"port_number={port_number}",
    ]

    if world_name is not None:
        command.extend(
            [
                "-e",
                f"world_name={world_name}",
            ]
        )

    if world_size is not None:
        command.extend(
            [
                "-e",
                f"world_size={world_size}",
            ]
        )

    if difficulty is not None:
        command.extend(
            [
                "-e",
                f"difficulty={difficulty}",
            ]
        )

    if valheim_modifier is not None:
        command.extend(
            [
                "-e",
                f"valheim_modifier={valheim_modifier}",
            ]
        )

    logger.info(
        "Starting Ansible action=%s game=%s server=%s",
        action,
        game,
        server_name,
    )

    try:
        result = subprocess.run(
            command,
            cwd=settings.ansible_project_dir,
            capture_output=True,
            text=True,
            timeout=settings.ansible_timeout_seconds,
            check=False,
            shell=False,
        )

        logger.info(
            "Ansible completed action=%s game=%s server=%s return_code=%s",
            action,
            game,
            server_name,
            result.returncode,
        )

    except subprocess.TimeoutExpired as error:
        return AnsibleResult(
            success=False,
            return_code=124,
            stdout=error.stdout or "",
            stderr="Ansible operation timed out.",
        )

        logger.exception(
            "Ansible timed out action=%s game=%s server=%s",
            action,
            game,
            server_name,
        )

    except OSError as error:
        return AnsibleResult(
            success=False,
            return_code=1,
            stdout="",
            stderr=f"Unable to start Ansible: {error}",
        )

        logger.exception(
            "Unable to start Ansible action=%s game=%s server=%s",
            action,
            game,
            server_name,
        )

    return AnsibleResult(
        success=result.returncode == 0,
        return_code=result.returncode,
        stdout=result.stdout,
        stderr=result.stderr,
    )
