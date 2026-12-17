# RemakeLive

**Local-first tools for livestreamers and creators.**

Our flagship, [TikTools](https://github.com/RemakeLive/TikTools-app), brings live chat, engagement events, viewer points, automations, and OBS overlays to Windows and Linux. The app runs locally, and the native CLI supports headless workflows, including Termux on Android.

[Download TikTools](https://github.com/RemakeLive/TikTools-app/releases) · [Try the demo](https://remakelive.github.io/TikTools-app/demo/) · [Read the docs](https://remakelive.github.io/TikTools-app/en/user/) · [Documentación en español](https://remakelive.github.io/TikTools-app/es/user/)

[![TikTools live feed, automations, viewer points, and OBS overlays](https://raw.githubusercontent.com/RemakeLive/TikTools-app/remake/assets/intro.webp)](https://remakelive.github.io/TikTools-app/demo/)

## Platforms

TikTok LIVE is the supported starting point. We're building out Twitch and Kick through standalone providers, with room for more platforms over time.

| Platform | Status |
| --- | --- |
| [TikTok LIVE](https://github.com/RemakeLive/tiktools-provider-tiktok) | Supported in TikTools today. |
| [Twitch](https://github.com/RemakeLive/tiktools-provider-twitch) | Experimental standalone provider for read-only chat. |
| [Kick](https://github.com/RemakeLive/tiktools-provider-kick) | Experimental read-only chat provider; [live pilot and rollout](https://github.com/RemakeLive/TikTools-app/issues/307) are still pending. |

## Build with us

- **LIVE providers:** [Provider SDK](https://github.com/RemakeLive/tiktools-provider-sdk) for connecting new platforms through a shared event protocol.
- **Plugins:** [Plugin SDK](https://github.com/RemakeLive/tiktools-plugin-sdk), [example plugins](https://github.com/RemakeLive/plugins-example-tiktools), and the [toolchain](https://github.com/RemakeLive/tiktools-toolchain) for building and packaging plugins.
- **Web tooling:** [VizePress](https://github.com/RemakeLive/vizepress) for Markdown and Vue documentation sites, [WindRust](https://github.com/RemakeLive/windrust) for utility CSS, and [Tour Engine](https://github.com/RemakeLive/tour-engine) for interactive guides.

Bug reports and contributions are welcome in the repository that owns the feature.
