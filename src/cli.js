#!/usr/bin/env node

"use strict";

const SVGFixer = require("../");
const colors = require("ansi-colors");
const fs = require("fs");
var argvs = require("yargs/yargs")(process.argv.slice(2)); // eslint-disable-line no-magic-numbers

argvs
  .usage("\nUsage: oslllo-svg-fixer [source] [destination] [options]")
  .option("source", {
    alias: "s",
    describe: "path containing SVG(s).",
    type: "string",
    demandOption: true,
  })
  .option("destination", {
    alias: "d",
    describe: "path to store fixed SVG(s).",
    type: "string",
    demandOption: true,
  })
  .option("strict-destination", {
    alias: "sd",
    describe: "throw if destination path does not exist.",
    default: true,
    type: "boolean",
  })
  .option("show-progress", {
    alias: "sp",
    describe: "show progress bar in CLI.",
    default: true,
    type: "boolean",
  })
  .option("trace-resolution", {
    alias: "tr",
    describe: "resolution of trace image: larger == higher quality and slower processing",
    default: 600,
    type: "number",
  })
  .help();

argvs = argvs.argv;

const source = argvs["source"]; // eslint-disable-line dot-notation
const destination = argvs["destination"]; // eslint-disable-line dot-notation
const options = {
  showProgressBar: argvs["show-progress"],
  throwIfDestinationDoesNotExist: argvs["strict-destination"],
  traceResolution: argvs["trace-resolution"],
};

(async () => {
  try {
    await SVGFixer(source, destination, options).fix();
    process.exit(0); // eslint-disable-line no-process-exit, no-magic-numbers
  } catch (err) {
    const message = "\n" + colors.red("ERR: " + err.message + "\n") +
      colors.yellow("STACK: " + err.stack + "\n");
    fs.writeSync(process.stdout.fd, message);
    process.exit(1); // eslint-disable-line no-process-exit, no-magic-numbers
  }
})();
