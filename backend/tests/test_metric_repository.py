from datetime import datetime, timedelta, timezone

from backend.app.models.database import ServerMetricSample
from backend.app.repositories.metric_repository import (
    create_sample,
    list_for_server,
)


def test_create_sample_removes_samples_older_than_twelve_hours(
    database,
):
    old_time = datetime.now(timezone.utc) - timedelta(
        hours=13
    )

    old_sample = ServerMetricSample(
        server_id=1,
        cpu_percent=5.0,
        memory_percent=10.0,
        collected_at=old_time,
    )

    database.add(old_sample)
    database.commit()

    create_sample(
        database=database,
        server_id=1,
        metrics={
            "cpu_percent": 8.0,
            "memory_usage_bytes": 100,
            "memory_limit_bytes": 1000,
            "memory_percent": 10.0,
            "network_rx_bytes": 200,
            "network_tx_bytes": 300,
        },
    )

    samples = list_for_server(
        database=database,
        server_id=1,
    )

    assert len(samples) == 1
    assert samples[0].cpu_percent == 8.0
