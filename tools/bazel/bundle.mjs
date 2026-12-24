const [entrypoint, outputDirectory] = process.argv.slice(2);

if (!entrypoint || !outputDirectory) {
  throw new Error("usage: bun bundle.mjs <entrypoint> <output-directory>");
}

const result = await Bun.build({
  entrypoints: [entrypoint],
  outdir: outputDirectory,
  target: "browser",
  minify: true,
});

if (!result.success) {
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}
