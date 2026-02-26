import { Readable } from "node:stream";
import { GlanceClient } from "./api-client.js";
import {
  readFileSource,
  readStdinSource,
  readUrlSource,
  inferContentType,
} from "./source.js";
import { parseDuration } from "./duration.js";
import { formatUploadResult, formatStatus, formatRevoke } from "./output.js";

export interface RunOptions {
  env?: Record<string, string | undefined>;
  fetch?: typeof globalThis.fetch;
  stdin?: string;
}

export interface RunResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

/**
 * Testable CLI runner. Parses args, executes commands, returns output.
 * Does not call process.exit or write to real stdout/stderr.
 */
export async function runCli(
  args: string[],
  opts: RunOptions = {},
): Promise<RunResult> {
  const env = opts.env ?? {};
  const fetchFn = opts.fetch ?? globalThis.fetch;

  try {
    // Parse subcommand
    const [command, ...rest] = args;

    if (!command || command === "help" || command === "--help") {
      return ok(usage());
    }

    // Validate config for all commands
    const apiKey = env.GLANCE_API_KEY;
    const baseUrl = env.GLANCE_BASE_URL;

    if (!apiKey) {
      return fail("Missing GLANCE_API_KEY environment variable");
    }
    if (!baseUrl) {
      return fail("Missing GLANCE_BASE_URL environment variable");
    }

    const client = new GlanceClient({ baseUrl, apiKey, fetch: fetchFn });

    switch (command) {
      case "upload":
        return await handleUpload(rest, client, fetchFn, opts);
      case "status":
        return await handleStatus(rest, client);
      case "revoke":
        return await handleRevoke(rest, client);
      default:
        return fail(`Unknown command: ${command}. Run 'glance help' for usage.`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return fail(message);
  }
}

async function handleUpload(
  args: string[],
  client: GlanceClient,
  fetchFn: typeof globalThis.fetch,
  opts: RunOptions,
): Promise<RunResult> {
  // Parse upload flags
  let filePath: string | undefined;
  let fromUrl: string | undefined;
  let useStdin = false;
  let contentType: string | undefined;
  let ttl = "1h"; // default
  let isPrivate = false;
  let burnAfterRead = false;
  let jsonOutput = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case "--stdin":
        useStdin = true;
        break;
      case "--from-url":
        fromUrl = args[++i];
        if (!fromUrl) return fail("--from-url requires a URL argument");
        break;
      case "--type":
        contentType = args[++i];
        if (!contentType) return fail("--type requires a value (html, markdown, text)");
        break;
      case "--ttl":
        ttl = args[++i];
        if (!ttl) return fail("--ttl requires a duration (e.g., 1h, 30m, 7d)");
        break;
      case "--private":
        isPrivate = true;
        break;
      case "--burn-after-read":
        burnAfterRead = true;
        break;
      case "--json":
        jsonOutput = true;
        break;
      default:
        if (arg.startsWith("-")) {
          return fail(`Unknown flag: ${arg}`);
        }
        filePath = arg;
    }
  }

  // Determine source and content
  let content: string;

  if (useStdin) {
    if (!contentType) {
      return fail("--type is required when using --stdin (cannot infer from filename)");
    }
    const stream = opts.stdin !== undefined
      ? Readable.from([opts.stdin])
      : process.stdin;
    content = await readStdinSource(stream);
  } else if (fromUrl) {
    content = await readUrlSource(fromUrl, fetchFn);
    if (!contentType) {
      contentType = inferContentType(fromUrl);
    }
  } else if (filePath) {
    content = await readFileSource(filePath);
    if (!contentType) {
      contentType = inferContentType(filePath);
    }
  } else {
    return fail("No input source. Provide a file path, --stdin, or --from-url <url>");
  }

  if (!content) {
    return fail("Input is empty");
  }

  // Parse TTL
  let ttlSeconds: number;
  try {
    ttlSeconds = parseDuration(ttl);
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }

  // Upload
  const result = await client.upload({
    content,
    contentType: contentType!,
    ttlSeconds,
    private: isPrivate || undefined,
    burnAfterRead: burnAfterRead || undefined,
  });

  return ok(formatUploadResult(result, { json: jsonOutput }));
}

async function handleStatus(
  args: string[],
  client: GlanceClient,
): Promise<RunResult> {
  let jsonOutput = false;
  let id: string | undefined;

  for (const arg of args) {
    if (arg === "--json") {
      jsonOutput = true;
    } else if (!arg.startsWith("-")) {
      id = arg;
    }
  }

  if (!id) {
    return fail("Usage: glance status <render-id>");
  }

  const meta = await client.status(id);
  return ok(formatStatus(meta, { json: jsonOutput }));
}

async function handleRevoke(
  args: string[],
  client: GlanceClient,
): Promise<RunResult> {
  let jsonOutput = false;
  let id: string | undefined;

  for (const arg of args) {
    if (arg === "--json") {
      jsonOutput = true;
    } else if (!arg.startsWith("-")) {
      id = arg;
    }
  }

  if (!id) {
    return fail("Usage: glance revoke <render-id>");
  }

  const result = await client.revoke(id);
  return ok(formatRevoke(result, { json: jsonOutput }));
}

function ok(stdout: string): RunResult {
  return { exitCode: 0, stdout, stderr: "" };
}

function fail(stderr: string): RunResult {
  return { exitCode: 1, stdout: "", stderr };
}

function usage(): string {
  return `glance — secure one-off render and share

Usage:
  glance upload <file> [options]     Upload a file
  glance upload --stdin [options]    Upload from stdin
  glance upload --from-url <url>     Fetch URL and upload
  glance status <id>                 Check render status
  glance revoke <id>                 Revoke a render

Upload options:
  --type <html|markdown|text>   Content type (auto-detected from extension)
  --ttl <duration>              Time to live (default: 1h, e.g., 30m, 24h, 7d)
  --private                     Create private render
  --burn-after-read             Delete after first view
  --json                        Output as JSON
  --copy                        Copy URL to clipboard
  --open                        Open URL in browser

Environment:
  GLANCE_API_KEY     API key for authentication (required)
  GLANCE_BASE_URL    API base URL (required)`;
}
