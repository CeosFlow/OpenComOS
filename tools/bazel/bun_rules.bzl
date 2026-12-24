"""CoFactory frontend build rules backed by the pinned Bun toolchain.

- cofactory_vite_build: production web build through Vite.
- cofactory_bun_build: direct browser bundle of one entry point.

Both rules stage the project tree into a temporary directory inside the
sandbox, link the root node_modules for resolution, and fail before any
action runs if a secret-like file is declared as an input.
"""

def _reject_secret_inputs(files):
    for f in files:
        name = f.basename
        if name == ".env.example":
            continue
        if name.startswith(".env") or name.endswith(".pem") or name.endswith(".key"):
            fail("secret-like file must never be a build input: " + f.path)

def _stage_project(ctx):
    return (
        'WORK="$(mktemp -d "$PWD/.cofactory-stage.XXXXXX")" && ' +
        "trap 'rm -rf \"$WORK\"' EXIT && " +
        "for item in index.html package.json vite.config.ts src public; do " +
        'if [ -e "{root}/$item" ]; then cp -rL "{root}/$item" "$WORK/"; fi; done'
    ).format(root = ctx.attr.project_root)

def _vite_build_impl(ctx):
    _reject_secret_inputs(ctx.files.srcs + ctx.files.config)

    out = ctx.actions.declare_directory(ctx.label.name)
    command = (
        "set -eu && " +
        'OUT="$PWD/{out}" && BUN="$PWD/{bun}" && ' +
        "{stage} && " +
        'ln -s "$PWD/node_modules" "$WORK/node_modules" && cd "$WORK" && ' +
        '"$BUN" run --bun vite build --outDir dist && ' +
        'mkdir -p "$OUT" && cp -r dist/. "$OUT"/'
    ).format(
        out = out.path,
        bun = ctx.executable._bun.path,
        stage = _stage_project(ctx),
    )

    ctx.actions.run_shell(
        command = command,
        tools = [ctx.executable._bun],
        inputs = depset(ctx.files.srcs + ctx.files.config + ctx.files.node_modules),
        outputs = [out],
        env = {"NODE_ENV": "production"},
        mnemonic = "CoFactoryViteBuild",
        progress_message = "Building %s with Vite" % ctx.label,
    )
    return [DefaultInfo(files = depset([out]))]

cofactory_vite_build = rule(
    implementation = _vite_build_impl,
    attrs = {
        "config": attr.label(mandatory = True, allow_single_file = True),
        "project_root": attr.string(mandatory = True),
        "srcs": attr.label_list(allow_files = True),
        "node_modules": attr.label(default = Label("//:node_modules")),
        "_bun": attr.label(
            default = Label("@pinned_bun//:bun"),
            executable = True,
            cfg = "exec",
            allow_files = True,
        ),
    },
)

def _bun_build_impl(ctx):
    _reject_secret_inputs(ctx.files.srcs + [ctx.file.entry])

    out = ctx.actions.declare_directory(ctx.attr.out or ctx.label.name)
    root = ctx.attr.project_root
    entry = ctx.file.entry
    entry_rel = entry.path[len(root) + 1:] if entry.path.startswith(root + "/") else entry.path
    srcs = [f for f in ctx.files.srcs if f.path != entry.path]

    command = (
        "set -eu && " +
        'OUT="$PWD/{out}" && BUN="$PWD/{bun}" && BUNDLE="$PWD/{bundle}" && ' +
        "{stage} && " +
        'ln -s "$PWD/node_modules" "$WORK/node_modules" && cd "$WORK" && ' +
        '"$BUN" "$BUNDLE" "{entry}" "$OUT"'
    ).format(
        out = out.path,
        bun = ctx.executable._bun.path,
        bundle = ctx.file._bundle_script.path,
        stage = _stage_project(ctx),
        entry = entry_rel,
    )

    ctx.actions.run_shell(
        command = command,
        tools = [ctx.executable._bun, ctx.file._bundle_script],
        inputs = depset([entry] + srcs + ctx.files.node_modules),
        outputs = [out],
        env = {"NODE_ENV": "production"},
        mnemonic = "CoFactoryBunBuild",
        progress_message = "Bundling %s with Bun" % ctx.label,
    )
    return [DefaultInfo(files = depset([out]))]

cofactory_bun_build = rule(
    implementation = _bun_build_impl,
    attrs = {
        "entry": attr.label(mandatory = True, allow_single_file = True),
        "project_root": attr.string(mandatory = True),
        "srcs": attr.label_list(allow_files = True),
        "node_modules": attr.label(default = Label("//:node_modules")),
        "out": attr.string(),
        "_bun": attr.label(
            default = Label("@pinned_bun//:bun"),
            executable = True,
            cfg = "exec",
            allow_files = True,
        ),
        "_bundle_script": attr.label(
            default = Label("//tools/bazel:bundle.mjs"),
            allow_single_file = True,
        ),
    },
)
