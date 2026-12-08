import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ServerList from "./ServerList";

const server = {
  server_name: "minecraft-test",
  game: "minecraft",
  port_number: 25566,
  status: "running",
};

const defaultProps = {
  servers: [server],
  loading: false,
  error: "",
  onRefresh: vi.fn(),
  onStart: vi.fn(),
  onStop: vi.fn(),
  onRestart: vi.fn(),
  onRemove: vi.fn(),
  activeActions: {},
};

describe("ServerList", () => {
  it("shows a loading message", () => {
    render(
      <ServerList
        {...defaultProps}
        loading={true}
      />
    );

    expect(screen.getByText("Loading servers...")).toBeInTheDocument();
  });

  it("shows an error message and retry button", () => {
    const onRefresh = vi.fn();

    render(
      <ServerList
        {...defaultProps}
        servers={[]}
        error="Backend unavailable"
        onRefresh={onRefresh}
      />
    );

    expect(screen.getByText("Backend unavailable")).toBeInTheDocument();

    const retryButton = screen.getByRole("button", {
      name: /try again/i,
    });

    expect(retryButton).toBeInTheDocument();
  });

it("hides administrative actions for viewers", () => {
  render(
    <ServerList
      servers={[
        {
          server_name: "minecraft-test",
          game: "minecraft",
          port_number: 25565,
          status: "running",
        },
      ]}
      isAdmin={false}
      onOpen={vi.fn()}
      onStart={vi.fn()}
      onStop={vi.fn()}
      onRestart={vi.fn()}
      onRemove={vi.fn()}
    />,
  );

  expect(
    screen.getByRole("button", {
      name: "Details",
    }),
  ).toBeInTheDocument();

  expect(
    screen.queryByRole("button", {
      name: "Start",
    }),
  ).not.toBeInTheDocument();

  expect(
    screen.queryByRole("button", {
      name: "Remove",
    }),
  ).not.toBeInTheDocument();
});

  it("shows the empty state", () => {
    render(
      <ServerList
        {...defaultProps}
        servers={[]}
      />
    );

    expect(screen.getByText("No servers deployed")).toBeInTheDocument();
  });

  it("calls the open callback", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();

    render(
      <ServerList
        servers={[
          {
            server_name: "minecraft-test",
            game: "minecraft",
            port_number: 25566,
            status: "running",
          },
        ]}
        loading={false}
        error=""
        isAdmin={true}
        onRefresh={vi.fn()}
        onOpen={onOpen}
        onStart={vi.fn()}
        onStop={vi.fn()}
        onRestart={vi.fn()}
        onRemove={vi.fn()}
      />
    );

    await user.click(
      screen.getByRole("button", {
        name: "Details",
      })
    );

    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({
        server_name: "minecraft-test",
      })
    );
  });

  it("shows server information", () => {
    render(<ServerList {...defaultProps} />);

    expect(screen.getByText("minecraft-test")).toBeInTheDocument();
    expect(screen.getByText(/minecraft\s+·\s+Port\s+25566/i)).toBeInTheDocument();
    expect(screen.getByText(/25566/)).toBeInTheDocument();
    expect(screen.getByText("Running")).toBeInTheDocument();
  });

  it("calls the start callback", async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();

    render(
      <ServerList
        {...defaultProps}
        isAdmin={true}
        onStart={onStart}
      />
    );

    await user.click(
      screen.getByRole("button", { name: /^start$/i })
    );

    expect(onStart).toHaveBeenCalledWith(server);
  });

  it("calls the stop callback", async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();

    render(
      <ServerList
        {...defaultProps}
        isAdmin={true}
        onStop={onStop}
      />
    );

    await user.click(
      screen.getByRole("button", { name: /^stop$/i })
    );

    expect(onStop).toHaveBeenCalledWith(server);
  });

  it("calls the restart callback", async () => {
    const user = userEvent.setup();
    const onRestart = vi.fn();

    render(
      <ServerList
        {...defaultProps}
        isAdmin={true}
        onRestart={onRestart}
      />
    );

    await user.click(
      screen.getByRole("button", { name: /^restart$/i })
    );

    expect(onRestart).toHaveBeenCalledWith(server);
  });

  it("calls the remove callback", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();

    render(
      <ServerList
        {...defaultProps}
        isAdmin={true}
        onRemove={onRemove}
      />
    );

    await user.click(
      screen.getByRole("button", { name: /^remove$/i })
    );

    expect(onRemove).toHaveBeenCalledWith(server);
  });

  it("disables a button while an action is active", () => {
    render(
      <ServerList
        {...defaultProps}
        isAdmin={true}
        activeActions={{
          "minecraft-test-start": true,
        }}
      />
    );

    const startButton = screen.getByRole("button", {
      name: /starting/i,
    });

    expect(startButton).toBeDisabled();
  });
});
