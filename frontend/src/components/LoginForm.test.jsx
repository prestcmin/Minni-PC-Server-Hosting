import {
  render,
  screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import LoginForm from "./LoginForm";
import { login } from "../services/api";

vi.mock("../services/api", () => ({
  login: vi.fn(),
}));

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits credentials and reports the authenticated user", async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();

    login.mockResolvedValue({
      success: true,
      user: {
        id: 1,
        username: "preston",
        role: "admin",
        is_active: true,
      },
    });

    render(<LoginForm onLogin={onLogin} />);

    await user.type(
      screen.getByLabelText("Username"),
      "preston",
    );

    await user.type(
      screen.getByLabelText("Password"),
      "correct-password",
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      }),
    );

    expect(login).toHaveBeenCalledWith(
      "preston",
      "correct-password",
    );

    expect(onLogin).toHaveBeenCalledWith(
      expect.objectContaining({
        username: "preston",
        role: "admin",
      }),
    );
  });

  it("shows a login error", async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();

    login.mockRejectedValue(
      new Error("Invalid username or password."),
    );

    render(<LoginForm onLogin={onLogin} />);

    await user.type(
      screen.getByLabelText("Username"),
      "preston",
    );

    await user.type(
      screen.getByLabelText("Password"),
      "wrong-password",
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      }),
    );

    expect(
      await screen.findByText(
        "Invalid username or password.",
      ),
    ).toBeInTheDocument();

    expect(onLogin).not.toHaveBeenCalled();
  });
});
