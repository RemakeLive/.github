# RemakeLive

**Open-source tools for creators and the developers who build for them.**

We build local-first apps for live production, reusable Vue libraries, and Rust infrastructure. The pieces can be used independently or together.

[RemakeLive Studio](https://remakelive.stream/remakelive-studio/) · [Try the demo](https://remakelive.stream/remakelive-studio/demo/) · [Read the guides](https://remakelive.stream/remakelive-studio/en/) · [Download the desktop app](https://github.com/RemakeLive/remakelive-studio/releases)

[![RemakeLive Studio with live events, automations, viewer points and overlays](https://remakelive.stream/remakelive-studio/social/remakelive-studio.png)](https://remakelive.stream/remakelive-studio/demo/)

## For creators

| Project | What it does |
| --- | --- |
| [RemakeLive Studio](https://github.com/RemakeLive/remakelive-studio) | Local livestream automation, event feed, viewer points and extensible plugins. Windows and Linux; headless CLI. |
| [Next Desk](https://github.com/RemakeLive/Next-Desk) | Control apps, audio and OBS from a browser or paired phone. [Demo](https://remakelive.github.io/Next-Desk/demo.html) |
| [Effect Bridge](https://github.com/RemakeLive/effect-bridge) | Real-time video effects, face tracking and gift animations. [Editor](https://remakelive.github.io/effect-bridge/) |
| [nnnoiseless](https://github.com/RemakeLive/nnnoiseless) · [Apps](https://github.com/RemakeLive/nnnoiseless-apps) | Speech denoising in Rust, with browser and desktop applications. |

TikTok LIVE is the initial supported platform. [Twitch](https://github.com/RemakeLive/remakelive-studio-provider-twitch) and [Kick](https://github.com/RemakeLive/remakelive-studio-provider-kick) are experimental standalone providers.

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

Many of our Vue projects are powered by [Vize](https://github.com/ubugeeei-prod/vize), an independent open-source Vue toolchain: RemakeLive Studio, its landing, Next Desk, Effect Bridge, VizePress and Stage Engine.

## Extend RemakeLive Studio

- [Provider SDK](https://github.com/RemakeLive/remakelive-studio-provider-sdk) — connect new LIVE platforms.
- [Plugin SDK](https://github.com/RemakeLive/remakelive-studio-plugin-sdk) · [Example plugins](https://github.com/RemakeLive/remakelive-studio-plugins) · [Toolchain](https://github.com/RemakeLive/remakelive-studio-toolchain) — build, package and test extensions.
- [RemakeBackend](https://github.com/RemakeLive/RemakeBackend) — experimental self-hosted document and workspace service.

Contributions, bug reports and ideas are welcome in the repository that owns the feature. [All repositories](https://github.com/orgs/RemakeLive/repositories).
