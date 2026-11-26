// Stops with a plain message when Node is too old, instead of a confusing error from a dependency.
const REQUIRED = 24;
const major = Number(process.versions.node.split(".")[0]);
if (major < REQUIRED) {
  console.error(
    `\nAccountable needs Node ${REQUIRED} or later, and this terminal is using Node ${process.versions.node}.\n` +
      `Run "nvm use" in the project folder (it picks the version in .nvmrc), then try again.\n`,
  );
  process.exit(1);
}
