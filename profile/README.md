# RemakeLive

**Open-source tools for creators and the developers who build for them.**

We build local-first apps for live production, reusable Vue libraries, and Rust infrastructure. The pieces can be used independently or together.

[Explore RemakeLive](https://remakelive.stream/) · [Try TikTools](https://remakelive.github.io/TikTools-app/demo/) · [Download TikTools](https://github.com/RemakeLive/TikTools-app/releases)

[![TikTools: live events, automations, viewer points and overlays](https://raw.githubusercontent.com/RemakeLive/TikTools-app/remake/assets/intro.webp)](https://remakelive.github.io/TikTools-app/demo/)

## For creators

| Project | What it does |
| --- | --- |
| [TikTools](https://github.com/RemakeLive/TikTools-app) | Local livestream automation, event feed, viewer points and extensible plugins. Windows and Linux; headless CLI. |
| [Next Desk](https://github.com/RemakeLive/Next-Desk) | Control apps, audio and OBS from a browser or paired phone. [Demo](https://remakelive.github.io/Next-Desk/demo.html) |
| [Effect Bridge](https://github.com/RemakeLive/effect-bridge) | Real-time video effects, face tracking and gift animations. [Editor](https://remakelive.github.io/effect-bridge/) |
| [nnnoiseless](https://github.com/RemakeLive/nnnoiseless) · [Apps](https://github.com/RemakeLive/nnnoiseless-apps) | Speech denoising in Rust, with browser and desktop applications. |

TikTok LIVE is the initial supported platform. [Twitch](https://github.com/RemakeLive/tiktools-provider-twitch) and [Kick](https://github.com/RemakeLive/tiktools-provider-kick) are experimental standalone providers.

## For developers

| Project | Build with it |
| --- | --- |
| [Stage Engine](https://github.com/RemakeLive/stage-engine) | Composable Vue scenes, animations and overlays; a browser editor and standalone HTML export. [Playground](https://remakelive.github.io/stage-engine/) |
| [VizePress](https://github.com/RemakeLive/vizepress) | Markdown and Vue documentation sites, compiled with Vize. [Docs](https://remakelive.github.io/vizepress/) |
| [Remake UI](https://github.com/RemakeLive/remake-ui) | Accessible, themeable Vue components and layout primitives. |
| [WindRust](https://github.com/RemakeLive/windrust) | Rust-powered utility CSS compiler. [Playground](https://remakelive.github.io/windrust/PLAYGROUND.html) |
| [Tour Engine](https://github.com/RemakeLive/tour-engine) | Framework-independent interactive walkthroughs and scripted demos. |
| [Host Runtime](https://github.com/RemakeLive/host-runtime) | Rust command registry, transports and native webview integration. |
| [Prebind](https://github.com/RemakeLive/prebind) | Build Rust providers once; generate lightweight clients for separate consumers. |

Many of our Vue projects are powered by [Vize](https://github.com/ubugeeei-prod/vize), an independent open-source Vue toolchain: TikTools, its landing, Next Desk, Effect Bridge, VizePress and Stage Engine.

## Extend TikTools

- [Provider SDK](https://github.com/RemakeLive/tiktools-provider-sdk) — connect new LIVE platforms.
- [Plugin SDK](https://github.com/RemakeLive/tiktools-plugin-sdk) · [Example plugins](https://github.com/RemakeLive/plugins-example-tiktools) · [Toolchain](https://github.com/RemakeLive/tiktools-toolchain) — build, package and test extensions.
- [RemakeBackend](https://github.com/RemakeLive/RemakeBackend) — experimental self-hosted document and workspace service.

Contributions, bug reports and ideas are welcome in the repository that owns the feature. [All repositories](https://github.com/orgs/RemakeLive/repositories).
