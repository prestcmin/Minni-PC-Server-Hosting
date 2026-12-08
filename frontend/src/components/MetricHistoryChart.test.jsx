import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import MetricHistoryChart from "./MetricHistoryChart";

describe("MetricHistoryChart", () => {
  it("shows a waiting message when no history exists", () => {
    render(
      <MetricHistoryChart
        title="CPU usage"
        values={[]}
      />
    );

    expect(
      screen.getByText("Waiting for metric history...")
    ).toBeInTheDocument();
  });

  it("renders the latest metric value", () => {
    render(
      <MetricHistoryChart
        title="CPU usage"
        values={[4.2, 8.1, 6.5]}
      />
    );

    expect(screen.getByText("CPU usage")).toBeInTheDocument();
    expect(screen.getByText("6.5%")).toBeInTheDocument();
  });

  it("renders an accessible chart", () => {
    render(
      <MetricHistoryChart
        title="Memory usage"
        values={[10, 20, 30]}
        unit="%"
      />
    );

    expect(
      screen.getByRole("img", {
        name: "Memory usage history",
      })
    ).toBeInTheDocument();
  });
});
