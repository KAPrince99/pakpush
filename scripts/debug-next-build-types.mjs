import { appendFileSync, existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const LOG_PATH =
  "c:\\Users\\BLUEWAVE COMP\\projects\\pakstudios\\.cursor\\debug-050412.log";
const ENDPOINT =
  "http://127.0.0.1:7540/ingest/faa147ba-8f95-40d2-8986-ebadf869f56d";
const SESSION = "050412";
const phase = process.argv[2] || "inspect";

async function log(hypothesisId, location, message, data) {
  const payload = {
    sessionId: SESSION,
    runId: phase,
    hypothesisId,
    location,
    message,
    data,
    timestamp: Date.now(),
  };
  appendFileSync(LOG_PATH, `${JSON.stringify(payload)}\n`);
  await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": SESSION,
    },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

function inspectGenerated(filePath) {
  if (!existsSync(filePath)) {
    return { exists: false };
  }
  const text = readFileSync(filePath, "utf8");
  const lines = text.split(/\r?\n/);
  const stat = statSync(filePath);
  return {
    exists: true,
    size: stat.size,
    mtime: stat.mtime.toISOString(),
    lineCount: lines.length,
    line100: lines[99] ?? null,
    line113: lines[112] ?? null,
    line350: lines[349] ?? null,
    hasTornContext: lines.some((line) => line.startsWith("ntext for Next.js")),
    hasTornLayout: lines.some((line) => line === "tRoute]>"),
    hasTornValidator: lines.some((line) => line === "r>"),
  };
}

const cwd = process.cwd();
const tsConfigPath = path.resolve(cwd, "tsconfig.json");
const configFile = ts.readConfigFile(tsConfigPath, ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(
  configFile.config,
  ts.sys,
  path.dirname(tsConfigPath),
);
const nextEnv = existsSync("next-env.d.ts")
  ? readFileSync("next-env.d.ts", "utf8")
  : "";
const tsconfig = JSON.parse(readFileSync("tsconfig.json", "utf8"));
const devTypesDir = path.join(cwd, ".next", "dev", "types");
const routesFileName = parsed.fileNames.find((fileName) =>
  fileName.replaceAll("\\", "/").endsWith(".next/dev/types/routes.d.ts"),
);
const filteredByStartsWith = parsed.fileNames.filter((fileName) =>
  fileName.startsWith(devTypesDir),
);
const posixDevTypes = parsed.fileNames.filter((fileName) =>
  fileName.replaceAll("\\", "/").includes("/.next/dev/types/"),
);
const posixProdTypes = parsed.fileNames.filter((fileName) => {
  const posix = fileName.replaceAll("\\", "/");
  return posix.includes("/.next/types/") && !posix.includes("/.next/dev/types/");
});

await log("A", "scripts/debug-next-build-types.mjs:generated", "Generated type file integrity", {
  phase,
  nodeEnv: process.env.NODE_ENV ?? null,
  nextEnvImport: nextEnv
    .split(/\r?\n/)
    .find((line) => line.includes(".next/")) ?? null,
  devRoutes: inspectGenerated(".next/dev/types/routes.d.ts"),
  devValidator: inspectGenerated(".next/dev/types/validator.ts"),
  prodRoutes: inspectGenerated(".next/types/routes.d.ts"),
  prodValidator: inspectGenerated(".next/types/validator.ts"),
});

await log("B", "scripts/debug-next-build-types.mjs:tsconfig", "tsconfig include paths for Next types", {
  phase,
  include: tsconfig.include,
  includesDevTypes: Array.isArray(tsconfig.include)
    ? tsconfig.include.includes(".next/dev/types/**/*.ts")
    : false,
  includesProdTypes: Array.isArray(tsconfig.include)
    ? tsconfig.include.includes(".next/types/**/*.ts")
    : false,
});

await log("C", "scripts/debug-next-build-types.mjs:concurrency", "Dev/build generated type timestamps", {
  phase,
  devRoutesMtime: existsSync(".next/dev/types/routes.d.ts")
    ? statSync(".next/dev/types/routes.d.ts").mtime.toISOString()
    : null,
  prodRoutesMtime: existsSync(".next/types/routes.d.ts")
    ? statSync(".next/types/routes.d.ts").mtime.toISOString()
    : null,
  nextEnvMtime: existsSync("next-env.d.ts")
    ? statSync("next-env.d.ts").mtime.toISOString()
    : null,
});

await log("D", "scripts/debug-next-build-types.mjs:source", "Buffer refresh source still unrelated to generated types", {
  phase,
  refreshCallsLiveQuery: readFileSync(
    "hooks/buffer/use-buffer-channels.ts",
    "utf8",
  ).includes("listBufferChannelsQuery(true)"),
});

await log("E", "scripts/debug-next-build-types.mjs:filter", "Next Windows path filter vs TypeScript fileNames", {
  phase,
  cwd,
  pathSep: path.sep,
  nextDevTypesDir: devTypesDir,
  routesFileName: routesFileName ?? null,
  routesStartsWithNextFilter: routesFileName
    ? routesFileName.startsWith(devTypesDir)
    : null,
  filteredByStartsWithCount: filteredByStartsWith.length,
  posixDevTypeFileCount: posixDevTypes.length,
  posixProdTypeFileCount: posixProdTypes.length,
  posixDevTypeFiles: posixDevTypes,
});

const buildTsConfigPath = path.resolve(cwd, "tsconfig.build.json");
const buildConfigExists = existsSync(buildTsConfigPath);
let buildDevTypeFileCount = null;
let buildProdTypeFileCount = null;
let buildExclude = null;
if (buildConfigExists) {
  const buildConfigFile = ts.readConfigFile(buildTsConfigPath, ts.sys.readFile);
  const buildParsed = ts.parseJsonConfigFileContent(
    buildConfigFile.config,
    ts.sys,
    path.dirname(buildTsConfigPath),
  );
  buildExclude = buildConfigFile.config.exclude ?? null;
  buildDevTypeFileCount = buildParsed.fileNames.filter((fileName) =>
    fileName.replaceAll("\\", "/").includes("/.next/dev/types/"),
  ).length;
  buildProdTypeFileCount = buildParsed.fileNames.filter((fileName) => {
    const posix = fileName.replaceAll("\\", "/");
    return posix.includes("/.next/types/") && !posix.includes("/.next/dev/types/");
  }).length;
}

await log("E", "scripts/debug-next-build-types.mjs:build-tsconfig", "Production tsconfig excludes leftover dev types", {
  phase,
  buildConfigExists,
  buildExclude,
  buildDevTypeFileCount,
  buildProdTypeFileCount,
  nextConfigUsesBuildTsconfig: readFileSync("next.config.ts", "utf8").includes(
    'tsconfigPath: isProd ? "tsconfig.build.json"',
  ),
});
