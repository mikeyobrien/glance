#!/usr/bin/env node
import { runCli } from "./run.js";

const args = process.argv.slice(2);

const result = await runCli(args, {
  env: process.env as Record<string, string | undefined>,
});

if (result.stdout) {
  process.stdout.write(result.stdout + "\n");
}
if (result.stderr) {
  process.stderr.write("Error: " + result.stderr + "\n");
}

process.exit(result.exitCode);
