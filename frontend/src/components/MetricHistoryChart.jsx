function MetricHistoryChart({
  title,
  values = [],
  color = "#38bdf8",
  unit = "%",
  maxValue,
}) {
  const width = 640;
  const height = 220;
  const padding = 28;

  const numericValues = values.filter(
    (value) => typeof value === "number" && Number.isFinite(value)
  );

  if (numericValues.length === 0) {
    return (
      <section className="metric-chart">
        <h4>{title}</h4>
        <p className="empty-chart">Waiting for metric history...</p>
      </section>
    );
  }

  const highestValue =
    maxValue ?? Math.max(...numericValues, 1);

  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const points = numericValues
    .map((value, index) => {
      const x =
        padding +
        (index / Math.max(numericValues.length - 1, 1)) *
          chartWidth;

      const y =
        height -
        padding -
        (Math.min(value, highestValue) / highestValue) *
          chartHeight;

      return `${x},${y}`;
    })
    .join(" ");

  const latestValue =
    numericValues[numericValues.length - 1];

  return (
    <section className="metric-chart">
      <div className="metric-chart-header">
        <h4>{title}</h4>
        <strong>
          {latestValue.toFixed(1)}
          {unit}
        </strong>
      </div>

      <svg
        className="metric-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${title} history`}
      >
        <line
          x1={padding}
          y1={padding}
          x2={padding}
          y2={height - padding}
          className="chart-axis"
        />

        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          className="chart-axis"
        />

        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="metric-chart-labels">
        <span>Older</span>
        <span>Latest</span>
      </div>
    </section>
  );
}

export default MetricHistoryChart;
