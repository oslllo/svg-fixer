"use strict";

const fs = require("fs-extra");
const { emptyDir, isEmptyDir } = require(".");
const { execFile } = require("child_process");
const { promisify } = require("util");
const { assert, path2 } = require("./helper");

const runCli = promisify(execFile);
const timeout = 20000;
var destination = "temp";

if (!fs.existsSync(destination)) {
  fs.mkdirSync(destination);
}

describe("test.cli", () => {
  beforeEach(() => {
    emptyDir(destination);
  });
  it("works with direct path to a SVG", async function () {
    this.timeout(timeout); // eslint-disable-line no-invalid-this
    assert.isTrue(isEmptyDir(destination));
    const { stderr } = await runCli(process.execPath, ["src/cli.js", "-s", path2.direct.relative, "-d", destination]);
    if (stderr) {
      process.stderr.write(stderr);
    }
    assert.isFalse(isEmptyDir(destination));
    assert.equal(fs.readdirSync(destination).length, 1);
  });
  it("works with path to a directory containing multiple SVGs", async function () {
    this.timeout(timeout); // eslint-disable-line no-invalid-this
    assert.isTrue(isEmptyDir(destination));
    const { stderr } = await runCli(process.execPath, ["src/cli.js", "-s", path2.double.relative, "-d", destination]);
    if (stderr) {
      process.stderr.write(stderr);
    }
    assert.isFalse(isEmptyDir(destination));
    assert.equal(fs.readdirSync(destination).length, 2);
  });
  it("throws with invalid source path", async function () {
    this.timeout(timeout); // eslint-disable-line no-invalid-this
    assert.isTrue(isEmptyDir(destination));
    var error;
    try {
      await runCli(process.execPath, ["src/cli.js", "-s", "./invalid/destination", "-d", destination]);
    } catch (err) {
      error = err;
    }
    assert.instanceOf(error, Error);
    assert.equal(error.code, 1);
    assert.include(error.stdout, "source path ./invalid/destination does not exist.");
    assert.isTrue(isEmptyDir(destination));
  });
});
