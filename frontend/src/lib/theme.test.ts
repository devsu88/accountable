import { THEME_KEY, currentTheme, setTheme } from "./theme";

const html = document.documentElement;

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  delete html.dataset.theme;
});

test("light when nothing is saved", () => {
  expect(localStorage.getItem(THEME_KEY)).toBeNull();
  expect(currentTheme()).toBe("light");
  expect(html).not.toHaveAttribute("data-theme");
});

test("setTheme('dark') sets data-theme on <html> and saves it", () => {
  setTheme("dark");
  expect(html).toHaveAttribute("data-theme", "dark");
  expect(currentTheme()).toBe("dark");
  expect(localStorage.getItem(THEME_KEY)).toBe("dark");
});

test("setTheme('light') removes the attribute and saves it", () => {
  setTheme("dark");
  setTheme("light");
  expect(html).not.toHaveAttribute("data-theme");
  expect(currentTheme()).toBe("light");
  expect(localStorage.getItem(THEME_KEY)).toBe("light");
});

test("when storage throws, switching still works and nothing crashes", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Storage is blocked", "SecurityError");
  });
  expect(() => setTheme("dark")).not.toThrow();
  expect(currentTheme()).toBe("dark");
  expect(() => setTheme("light")).not.toThrow();
  expect(currentTheme()).toBe("light");
});
