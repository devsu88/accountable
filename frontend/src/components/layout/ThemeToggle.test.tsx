import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeToggle } from "./ThemeToggle";

const html = document.documentElement;
const icon = (button: HTMLElement) => button.querySelector("svg")?.getAttribute("class") ?? "";

afterEach(() => {
  localStorage.clear();
  delete html.dataset.theme;
});

test("a button named 'Dark mode', not pressed and showing a moon in light mode", () => {
  render(<ThemeToggle />);
  const button = screen.getByRole("button", { name: "Dark mode" });
  expect(button).toHaveAttribute("aria-pressed", "false");
  expect(icon(button)).toContain("lucide-moon");
});

test("a click turns dark mode on with a sun, and a second click turns it off", async () => {
  const user = userEvent.setup();
  render(<ThemeToggle />);
  const button = screen.getByRole("button", { name: "Dark mode" });

  await user.click(button);
  expect(button).toHaveAttribute("aria-pressed", "true");
  expect(icon(button)).toContain("lucide-sun");
  expect(html).toHaveAttribute("data-theme", "dark");
  expect(localStorage.getItem("accountable-theme")).toBe("dark");

  await user.click(button);
  expect(button).toHaveAttribute("aria-pressed", "false");
  expect(icon(button)).toContain("lucide-moon");
  expect(html).not.toHaveAttribute("data-theme");
  expect(localStorage.getItem("accountable-theme")).toBe("light");
});

test("Enter and Space switch it from the keyboard", async () => {
  const user = userEvent.setup();
  render(<ThemeToggle />);
  const button = screen.getByRole("button", { name: "Dark mode" });
  button.focus();
  await user.keyboard("{Enter}");
  expect(button).toHaveAttribute("aria-pressed", "true");
  await user.keyboard(" ");
  expect(button).toHaveAttribute("aria-pressed", "false");
});

test("starts pressed when <html> is already dark", () => {
  html.dataset.theme = "dark";
  render(<ThemeToggle />);
  const button = screen.getByRole("button", { name: "Dark mode" });
  expect(button).toHaveAttribute("aria-pressed", "true");
  expect(icon(button)).toContain("lucide-sun");
});
