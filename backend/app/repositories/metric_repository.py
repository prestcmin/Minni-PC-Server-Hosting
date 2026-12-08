from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..models.database import ServerMetricSample


METRIC_RETENTION_HOURS = 12


def delete_expired_samples(
    database: Session,
) -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(
        hours=METRIC_RETENTION_HOURS
    )

    result = database.execute(
        delete(ServerMetricSample).where(
            ServerMetricSample.collected_at < cutoff
        )
    )

    return result.rowcount or 0


def create_sample(
    database: Session,
    server_id: int,
    metrics: dict,
) -> ServerMetricSample:
    sample = ServerMetricSample(
        server_id=server_id,
        cpu_percent=metrics.get("cpu_percent"),
        memory_usage_bytes=metrics.get(
            "memory_usage_bytes"
        ),
        memory_limit_bytes=metrics.get(
            "memory_limit_bytes"
        ),
        memory_percent=metrics.get("memory_percent"),
        network_rx_bytes=metrics.get(
            "network_rx_bytes"
        ),
        network_tx_bytes=metrics.get(
            "network_tx_bytes"
        ),
    )

    database.add(sample)
    database.flush()

    delete_expired_samples(database)

    database.commit()
    database.refresh(sample)

    return sample


def list_for_server(
    database: Session,
    server_id: int,
    limit: int = 30,
) -> list[ServerMetricSample]:
    return list(
        database.scalars(
            select(ServerMetricSample)
            .where(
                ServerMetricSample.server_id == server_id
            )
            .order_by(
                ServerMetricSample.collected_at.desc()
            )
            .limit(limit)
        ).all()
    )
