# RemakeLive

**Automation tools for streamers and content creators.**

RemakeLive builds fast, local-first desktop software that helps creators run
their live streams with less manual work: capture live events, reward viewers,
automate repeat actions, and show polished overlays in OBS.

## Flagship: TikTools

TikTools connects a Windows or Linux desktop to a TikTok LIVE. It shows chat
and engagement events, keeps viewer points, and runs automation rules locally
on your computer. Released binaries need no Rust, Cargo, or Bun to install.

[![TikTools: connect to a LIVE, watch events, automate reactions, preview OBS overlays and reward viewers](https://raw.githubusercontent.com/RemakeLive/TikTools-app/remake/assets/intro.webp)](https://remakelive.github.io/TikTools-app/demo/)

- **Live feed** — chat and engagement events with filters and a viewer
  inspector, so nothing important scrolls away unseen.
- **Points** — viewer point rules, rankings, and statistics that reward the
  people who keep showing up.
- **Automations** — events, actions, variables, and templates that turn repeat
  stream tasks into rules that run themselves.
- **Overlays** — widgets and Browser Sources for OBS, from predictions and
  goals to alerts viewers actually read.
- **Plugins** — optional integrations that extend TikTools without bloating
  the core app.
- **Headless CLI** — the same workflow from a native CLI, including Termux on
  Android.

Start here:
[Download a release](https://github.com/RemakeLive/TikTools-app/releases) ·
[Try the interactive demo](https://remakelive.github.io/TikTools-app/demo/) ·
[Read the documentation](https://remakelive.github.io/TikTools-app/en/user/) ·
[Documentación en español](https://remakelive.github.io/TikTools-app/es/user/)

## Built for a streamer's workflow

1. **Go live.** Connect the creator who is streaming and start watching events
   arrive in real time.
2. **See everything.** The live feed keeps chat and engagement events
   inspectable instead of lost in the scroll.
3. **Reward viewers.** Points, rankings, and statistics turn attendance and
   participation into recognition.
4. **Automate the repeats.** Rules react to events with actions, variables,
   and templates while you focus on the stream.
5. **Show it on OBS.** Overlays and widgets bring the same events to your
   audience.

## More from RemakeLive

- [tiktools-plugin-sdk](https://github.com/RemakeLive/tiktools-plugin-sdk) —
  Rust SDK and versioned contracts for building TikTools plugins.
- [tour-engine](https://github.com/RemakeLive/tour-engine) —
  framework-independent DOM engine for interactive guided tours.

## Principles

- **Local first.** The LIVE connection, points, and automations run on the
  creator's own machine. Cloud features are optional backups and a shared
  library, reviewed before restore.
- **Start without a toolchain.** Released binaries install and run directly;
  developers get one documented setup path.
- **Built in the open.** Issues and pull requests are welcome in each
  repository. Problems found in upstream projects are reported upstream
  instead of being worked around in silence.

[TikTools repository](https://github.com/RemakeLive/TikTools-app) ·
[Latest release](https://github.com/RemakeLive/TikTools-app/releases/latest) ·
[Documentation](https://remakelive.github.io/TikTools-app/en/user/)
