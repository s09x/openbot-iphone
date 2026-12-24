# OpenBot for iPhone, own version

The iPhone app of [OpenBot](https://github.com/openbot-hub/openbot) with own changes. This repository holds only the app and the
packages that it needs. Server, desktop app and website are not part of it.

| Folder | Content |
| :--- | :--- |
| `apps/mobile` | the app |
| `packages` | shared code that the app imports: contracts, translations, connection, brand, logging |
| `patches` | fixes for packages from npm |
| `scripts` | steps that the app build calls |

Builds are published under [Releases](https://github.com/s09x/openbot-iphone/releases) without a signature. To install one, sign it with your own
certificate. A tag `v…` starts the build, which puts `OpenBot.ipa` into the release of that tag. What such a build contains is in
[the README of the app](apps/mobile/README.md).

## Check

```bash
bun install --frozen-lockfile
bun run typecheck
```

## License

[PolyForm Noncommercial 1.0.0](LICENSE), as OpenBot. See [NOTICE](NOTICE).
