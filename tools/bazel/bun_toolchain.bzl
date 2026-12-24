"""Download the pinned Bun release binary as @pinned_bun//:bun.

The archive always comes from the official oven-sh/bun GitHub release and
is verified against the sha256 hash declared in MODULE.bazel. A build can
never silently fall back to whatever Bun happens to exist on the host.
"""

_ARCHIVE_BY_ARCH = {
    "amd64": "bun-linux-x64",
    "x86_64": "bun-linux-x64",
    "aarch64": "bun-linux-aarch64",
    "arm64": "bun-linux-aarch64",
}

_SHA256_ATTR_BY_ARCH = {
    "amd64": "sha256_linux_x64",
    "x86_64": "sha256_linux_x64",
    "aarch64": "sha256_linux_aarch64",
    "arm64": "sha256_linux_aarch64",
}

def _pinned_bun_impl(repository_ctx):
    if repository_ctx.os.name != "linux":
        fail("pinned_bun currently supports Linux hosts only, got: " + repository_ctx.os.name)

    arch = repository_ctx.os.arch
    if arch not in _ARCHIVE_BY_ARCH:
        fail("pinned_bun does not provide a Linux archive for arch: " + arch)

    archive = _ARCHIVE_BY_ARCH[arch]
    sha256 = getattr(repository_ctx.attr, _SHA256_ATTR_BY_ARCH[arch])
    url = "https://github.com/oven-sh/bun/releases/download/bun-v{version}/{archive}.zip".format(
        version = repository_ctx.attr.version,
        archive = archive,
    )

    repository_ctx.download_and_extract(
        url = url,
        sha256 = sha256,
        stripPrefix = archive,
    )

    repository_ctx.file(
        "BUILD.bazel",
        'exports_files(["bun"], visibility = ["//visibility:public"])\n' +
        'filegroup(name = "bun_tool", srcs = ["bun"], visibility = ["//visibility:public"])\n',
    )
    repository_ctx.file("version.bzl", 'BUN_VERSION = "%s"\n' % repository_ctx.attr.version)

pinned_bun = repository_rule(
    implementation = _pinned_bun_impl,
    attrs = {
        "version": attr.string(mandatory = True),
        "sha256_linux_x64": attr.string(mandatory = True),
        "sha256_linux_aarch64": attr.string(mandatory = True),
    },
    doc = "Fetch one exact Bun release, verified by sha256, as @pinned_bun//:bun.",
)
