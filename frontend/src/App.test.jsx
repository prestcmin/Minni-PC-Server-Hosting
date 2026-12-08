import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import {
  getCurrentUser,
  getHealth,
  getServerMetrics,
  listServers,
} from "./services/api";
import userEvent from "@testing-library/user-event";

vi.mock("./services/api", () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  getHealth: vi.fn(),
  getServerMetrics: vi.fn(),
  listServers: vi.fn(),
  deployServer: vi.fn(),
  startServer: vi.fn(),
  stopServer: vi.fn(),
  restartServer: vi.fn(),
  removeServer: vi.fn(),
}));

describe("App", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads and displays servers", async () => {
    const user = userEvent.setup();

    getCurrentUser.mockResolvedValue({
      id: 1,
      username: "test-admin",
      role: "admin",
      is_active: true,
    });

    getHealth.mockResolvedValue({
      status: "healthy",
    });

    getServerMetrics.mockResolvedValue({
      status: "running",
      uptime_seconds: 3600,
      cpu_percent: 8.14,
      memory_usage_bytes: 256 * 1024 * 1024,
      memory_limit_bytes: 2 * 1024 * 1024 * 1024,
      memory_percent: 12.5,
      network_rx_bytes: 1000,
      network_tx_bytes: 2000,
    });

    listServers.mockResolvedValue([
      {
        server_name: "minecraft-test",
        game: "minecraft",
        port_number: 25566,
        status: "running",
      },
    ]);

    render(<App />);

    const serversButton = await screen.findByRole("button", {
      name: "Servers",
    });

    await user.click(serversButton);

    expect(await screen.findByText("minecraft-test")).toBeInTheDocument();
  });

  it("shows live dashboard metrics", async () => {
    getHealth.mockResolvedValue({
      status: "healthy",
    });

    listServers.mockResolvedValue([
      {
        server_name: "terraria-world-test",
        game: "terraria",
        port_number: 7780,
        status: "running",
      },
    ]);

    render(<App />);

    const cpuLabel = await screen.findByText("Total CPU usage");

    const cpuCard = cpuLabel.closest(".metric-card");

    expect(cpuCard).not.toBeNull();
    expect(cpuCard).toHaveTextContent("8.1");

    const memoryValue = screen.getByText("256.0 MB");
    const memoryCard = memoryValue.closest(".metric-card");

    expect(memoryCard).toHaveTextContent("12.5% of allocated memory");

    expect(screen.getByText("256.0 MB")).toBeInTheDocument();

    expect(screen.getByText("2.9 KB")).toBeInTheDocument();
  });

  it("aggregates resource metrics across servers", async () => {
    getCurrentUser.mockResolvedValue({
      id: 1,
      username: "test-admin",
      role: "admin",
      is_active: true,
    });

    listServers.mockResolvedValue([
      {
        server_name: "terraria-test",
        game: "terraria",
        port_number: 7777,
        status: "running",
      },
      {
        server_name: "minecraft-test",
        game: "minecraft",
        port_number: 25565,
        status: "running",
      },
    ]);

    getServerMetrics
      .mockResolvedValueOnce({
        cpu_percent: 8.1,
        memory_usage_bytes: 1024 * 1024 * 512,
        memory_limit_bytes: 1024 * 1024 * 1024,
        memory_percent: 50,
        network_rx_bytes: 1000,
        network_tx_bytes: 2000,
      })
      .mockResolvedValueOnce({
        cpu_percent: 12.4,
        memory_usage_bytes: 1024 * 1024 * 512,
        memory_limit_bytes: 1024 * 1024 * 1024,
        memory_percent: 50,
        network_rx_bytes: 3000,
        network_tx_bytes: 4000,
      });

    render(<App />);

    expect(await screen.findByText("Total CPU usage")).toBeInTheDocument();

    const cpuCard = screen.getByText("Total CPU usage").closest(".metric-card");

    expect(cpuCard).toHaveTextContent("20.5%");

    expect(screen.getByText("1.0 GB")).toBeInTheDocument();

    expect(
      screen.getByText("Aggregated across 2 servers."),
    ).toBeInTheDocument();
  });

  it("shows an error when servers cannot be loaded", async () => {
    getHealth.mockResolvedValue({
      status: "healthy",
    });

    listServers.mockRejectedValue(new Error("Backend unavailable"));

    render(<App />);

    expect(await screen.findByText("Backend unavailable")).toBeInTheDocument();
  });
});
