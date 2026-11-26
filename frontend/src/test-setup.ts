import "@testing-library/jest-dom/vitest";

// jsdom has no layout, so these browser methods don't exist.
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
