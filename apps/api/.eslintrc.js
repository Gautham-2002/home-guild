/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,
  extends: ["@kaamwala/eslint-config"],
  parserOptions: {
    project: "./tsconfig.eslint.json",
    tsconfigRootDir: __dirname,
  },
};
