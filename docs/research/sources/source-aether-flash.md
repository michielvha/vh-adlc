---
title: "Aether Flash"
description: "No: the app runs on Apple Silicon only and is days old. The model inside it works without the app."
verdict: "no"
received: "2026-12-29"
urls:
  - https://github.com/d-ufrik/aether-flash
  - https://huggingface.co/oracomputing/Qwen4-35B-A3B-Ora-GGUF
follow_ups: []
---

Received 2026-12-29 with the question whether it helps to run easy coding work locally. The pages were read, and the app was not installed.

The app is MIT-licensed, needs an Apple Silicon Mac, and had its first listed releases two days earlier. Its installer removes the macOS quarantine flag and checks no published hash.

The model it uses, Qwen4-35B-A3B compressed by Ora Computing under Apache-2.0, was tried once with `llama.cpp` through Claude Code on an M5 Pro. On one small Go task it wrote correct code in four minutes, at about 65 to 75 tokens per second. One task does not show that it can carry a vh-adlc feature.
