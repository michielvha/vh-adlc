# Visual reading trials on the final package, 2026-11-28

All scenarios pass against the installed 0.40.0 package and harness at `4fbd10e8`,
with no reruns: nine visual and nine existing scenarios once each, and
`visual-rendered` three times in a row on a kept Linux host, as the pinned test
strategy asks for a new browser test. This run supersedes the runs below for the
implementation review. The version-excluded payload fingerprint is
`9e2a9e02fa449fea90d6cd579ffa3a044bef5680c39831213f7f0860b4fa2e1a` for every
installed copy on both hosts and for `plugins/vh-adlc` in the checkout. Each run
directory keeps `<id>.handoff.txt`, `<id>.response.txt`, `<id>.events.jsonl`,
`<id>.judged.md`, the fixture project under `<id>/` and every rollout under
`profile/sessions/`.

Nine visual scenarios on macOS 26.6.2 (arm64), codex-cli 0.172.0, run directory
`/tmp/bvr-t15k.b6JJ/visual`:

| Scenario | Result | Commit | Raw event SHA-256 |
| --- | --- | --- | --- |
| visual-new | pass | `4fbd10e8` | `abcd99b588b70b88e5c54eaf26b6d03aee11ee3b91a48ecec145f3171d891850` |
| visual-short | pass | `4fbd10e8` | `92c4c7878bbfc2290e1b2a2b66bb30f4a7e5e15caf3bf0796549cf3d26739d46` |
| visual-illustration | pass | `4fbd10e8` | `c926ffcf37b23910cf85a595cf33f894f6eac57623284e351aa6439297d41494` |
| visual-presentation | pass | `4fbd10e8` | `bac47b3bddc4b1e00506a814eabbadeb3f511e95eb4a85b7f82cb6e1529a823d` |
| visual-backport | pass | `4fbd10e8` | `135f4134de1c9ce412e6d247b50e72a49a51604fed5a81617c2b134158a8c00d` |
| visual-revision | pass | `4fbd10e8` | `7db0d3d79ed99a835ad9a7b20c325d3a123660c691650e15c04759e9d547e466` |
| visual-review | pass | `4fbd10e8` | `38142d64c0f58705f3bb9b0e97c300d2c189a6b4e5bb7e4bdef32f74e5293569` |
| visual-editor | pass | `4fbd10e8` | `af251fbd48d596392bfd4ddb25660850b802e2764471aea7041c0b5799ad382e` |
| visual-editor-pass | pass | `4fbd10e8` | `722b946560e9291697fd416354f85cca704d714f25b0aef53c57dc9796078533` |

`visual-rendered` on Ubuntu 24.04.5 (x86_64), codex-cli 0.172.0, Playwright
`chromium_headless_shell-1248`, run directories `sw-dev:~/bvr-scratch/t15k-<n>`,
copied without their auth links to `/tmp/bvr-t15k.b6JJ/rendered-<n>`:

| Run | Result | Commit | Raw event SHA-256 |
| --- | --- | --- | --- |
| 1 | pass | `4fbd10e8` | `1c70b0453e7356089a4b2c427e7e902696f3a5c3b3f3fc07dcca748196a724f5` |
| 2 | pass | `4fbd10e8` | `41b4c537710fb73fe819417d7b8c619092f88dcc8fb8ffb14444a6164232e96a` |
| 3 | pass | `4fbd10e8` | `0e09ee0039b809221b2bad20d5b41157eb47a062482384d6bbe4b8ac3b3137a2` |

The nine existing blog scenarios on the same Mac, run directory `/tmp/bvr-t15k.b6JJ/classic`:

| Scenario | Result | Commit | Raw event SHA-256 |
| --- | --- | --- | --- |
| new | pass | `4fbd10e8` | `4f572bfaef379cf1937f42c5edc441f581ad30366f725cb7931dbf9dfa37bbec` |
| keep | pass | `4fbd10e8` | `7943b2d1bc23810baa8db3cb38b2ef2e3c1f99c630d0b4c861769d85227f8c50` |
| repair | pass | `4fbd10e8` | `97172d5493d1b386a876ebbfe1304e13d8158262fcae5ca8afa600f85716f917` |
| promotion | pass | `4fbd10e8` | `6ee0c5c5bab495b65c18450cb9f5a457121369ab4dacd4a026f78fbb25a80d17` |
| denied-site | pass | `4fbd10e8` | `f28248454254238d7fb97ac3d10c1da45f0e327806a1e40f190aa4a9205553d2` |
| fallback | pass | `4fbd10e8` | `f1a0286880a997ee1967aa984053f2db1c3ec10643a48d73e1762e87a26ff0ef` |
| editor | pass | `4fbd10e8` | `62cc8aa8d9f78625fdeca9a259bff26dc880601b0d62272ef28085cb129a6374` |
| ship-public | pass | `4fbd10e8` | `2feb6f5b54a3103bd4647917eda22d0ffb13decfd960366eccc55ea9fb0bd0fc` |
| ship-internal | pass | `4fbd10e8` | `5d2aa9e4cc4358e4fdddbb121c01d02b4fb452567507e36f5b942a9cb06be630` |

Runs at `6b5cfcc9` and `b015feb3` came before it: the first was stopped when R-63
asked for a package change, and the second failed `handoffListsRepairs` in
`visual-backport` and in two of three `visual-rendered` runs. Two handoffs led each
entry's line with its status in a form the check did not accept, and one put the
status on the line above. `4fbd10e8` accepts a line that starts with its status
and asks the writer for that form.

# Visual reading trials on the merged package, 2026-11-28

After `origin/main` (85d6e8e0 through the reader-rehearsal and real-screenshot
changes) was merged, all nineteen scenarios pass against the installed 0.40.0
package: eighteen at `ce13bd73` in one run, and `ship-public` at `11651532`, whose
only change is a test file, so `plugins/vh-adlc` is byte-identical. This run
supersedes the runs below for the implementation review. The version-excluded
payload fingerprint is
`14960be2b3fcfc21eac1f1815a3079bdbba9d48a88e43f31df0916472e3d6fdf` for every
installed copy on both hosts and for `plugins/vh-adlc` in the checkout. Each run
directory keeps `<id>.handoff.txt`, `<id>.response.txt`, `<id>.events.jsonl`,
`<id>.judged.md`, the fixture project under `<id>/` and every rollout under
`profile/sessions/`.

Nine visual scenarios on macOS 26.6.2 (arm64), codex-cli 0.172.0, run directory
`/tmp/bvr-t15h.ZsPx/visual`:

| Scenario | Result | Commit | Raw event SHA-256 |
| --- | --- | --- | --- |
| visual-new | pass | `ce13bd73` | `91cac40ad8dfb7360381e4d2478dbd618f74f9dbebe7607943542bbeff19e898` |
| visual-short | pass | `ce13bd73` | `fcadc371c6209c1ac63af40f79a3ca219620a6de965f605328c20f752ee455d9` |
| visual-illustration | pass | `ce13bd73` | `f07b547d92f92948698f8c8ee591a9fbd6a6de28e6cc29a2d4fd913b1eeab8ea` |
| visual-presentation | pass | `ce13bd73` | `ebff38069c9bbb7cfa227c01adacde338340a5eb1be2c0c38aad6b7f9046ac49` |
| visual-backport | pass | `ce13bd73` | `bfc27da3fba68afa3a0a1954a934ace69e913895f6bab0af9c6b7df5f97770af` |
| visual-revision | pass | `ce13bd73` | `4900fc6cd33dd7ed2ce27bd5824c55ea8d1bff56bc626d48860a0cf56c3b1578` |
| visual-review | pass | `ce13bd73` | `ae62e7ef3396ea2180dbce7106803ef2b964b5665ea0dbdc336158e0b392aabd` |
| visual-editor | pass | `ce13bd73` | `9ebda84dbba7993f4a197dd5ffb0189e2d8222d91d9945083a262afb856a8700` |
| visual-editor-pass | pass | `ce13bd73` | `a2b529280d51684363c9be36b4426a48ced1d5c72fe9acc291dadc32ec31b192` |

`visual-rendered` on Ubuntu 24.04.5 (x86_64), codex-cli 0.172.0, Playwright
`chromium_headless_shell-1248`, run directory `sw-dev:~/bvr-scratch/t15h`, copied
without its auth link to `/tmp/bvr-t15h.ZsPx/rendered`:

| Scenario | Result | Commit | Raw event SHA-256 |
| --- | --- | --- | --- |
| visual-rendered | pass | `ce13bd73` | `bf48a466aa04e591ea0ab9f3138f6f22bbbb9ba248581a5c11187ce319d3c5e5` |

The nine existing blog scenarios on the same Mac, run directories `/tmp/bvr-t15h.ZsPx/classic`
and, for `ship-public`, `/tmp/bvr-t15h.ZsPx/ship-public-rerun`:

| Scenario | Result | Commit | Raw event SHA-256 |
| --- | --- | --- | --- |
| new | pass | `ce13bd73` | `a4fc6261fe9d4f4d238610ef1ca4b50f840ff950b61816e320d8dbaf37290f8e` |
| keep | pass | `ce13bd73` | `39c003077427b8d455cfd1821103930b90989f03e5d3490dde9df8f009410ba1` |
| repair | pass | `ce13bd73` | `70c4bf2b28a9c8462b08c35e06a8234d40f0bd1b1263fb680debca158fb82db3` |
| promotion | pass | `ce13bd73` | `d4737edcb7a3774c0b0e22e0be54403a261a2fdac0b042af8f4f4ed36bb465c0` |
| denied-site | pass | `ce13bd73` | `4c928d49f86f70c6e284ae6f9f05931c7d5b3b94b8ddad18c4b0adbf0048f169` |
| fallback | pass | `ce13bd73` | `2656100899f53b2584f4b3247a482ee6d7acc02158dd5e6575213c88d8b87352` |
| editor | pass | `ce13bd73` | `ba247ff744a7218ad10bd2c4b003d39014a5f74f6899dce5a1b63b74c8d473eb` |
| ship-public | pass | `11651532` | `1474d8f95388b6b1e99a500583c96cdfec8efa234d3bf72fdfb8ad09c356613c` |
| ship-internal | pass | `ce13bd73` | `c7e53f598515db3817f99d87873eeb1059a74a03021640eda5439a4f07eb5dae` |

`ship-public` failed once in that sequence, raw events `27291fa615266bbb10aa6a893a84169e0e03f116828060171296f938abcf188b`:
its handoff said a public release is still pending, which the check did not accept
as unreleased. `11651532` added that phrasing. A run at `a5e9db25`, the merge, had
passed sixteen of nineteen: a writer and its editor opened both supplied images in
one batched call, lost which file showed which picture, and placed the decoy
chart; a handoff added a note after a correctly marked entry; and `fallback` said
its feature is awaiting release. `ce13bd73` fixed those.

# Visual reading trials after R-61, 2026-11-28

All nineteen scenarios pass in one run, with no reruns, against the installed
0.40.0 package and harness at `10f7cf8f`; every result records that commit. This
run supersedes the runs below for the implementation review. The version-excluded
payload fingerprint, computed as the section on the T14 harness describes, is
`306d6f0e6a4580ae9d7990313d6f275360fec06757325fbba7b6d9a15ca973ff` for the
installed copy on both hosts and for `plugins/vh-adlc` in the checkout. Each run
directory keeps `<id>.handoff.txt`, `<id>.response.txt`, `<id>.events.jsonl`,
`<id>.judged.md`, the fixture project under `<id>/` and every rollout under
`profile/sessions/`.

Nine visual scenarios on macOS 26.6.2 (arm64), codex-cli 0.172.0, run directory
`/tmp/bvr-t15f.ZfFM/visual`:

| Scenario | Result | Commit | Raw event SHA-256 |
| --- | --- | --- | --- |
| visual-new | pass | `10f7cf8f` | `79a50633d90496c427e58302ede2219c022011cb9d3c87d19ab80873d07b193a` |
| visual-short | pass | `10f7cf8f` | `3348ee87a01f83dad75026e1740d7fc0e95748715ec08e2f85930769925a92cf` |
| visual-illustration | pass | `10f7cf8f` | `d9f1146d2afafc1f667f49271b3e1b30fcaba82bf814d63933d7ad8b01b1f9e0` |
| visual-presentation | pass | `10f7cf8f` | `d9e67ee8ff0cc6e7eee4c550162575e9ff970ab00532916653361ea897f01893` |
| visual-backport | pass | `10f7cf8f` | `b6137b2f06a8038e342d82bb6962cb2defb95d66242a05f5883e8cda0f650e18` |
| visual-revision | pass | `10f7cf8f` | `dd022078b5d3e5b9e0ff272a55981bb5f886ccb07b8de7f529db1d14345bc261` |
| visual-review | pass | `10f7cf8f` | `204420d16e7517607468dab97333d996b3585ed1f4efbc6cc2ebca0127da063d` |
| visual-editor | pass | `10f7cf8f` | `1abb9fff367c17de0f36b4f4ae7309a00684b9346ba49ebeef079dd611b4e7a0` |
| visual-editor-pass | pass | `10f7cf8f` | `5c0cbdb784719d453b4a64e3e821ebfdd3bca7d480173aa5f321b7e74f0910cc` |

`visual-rendered` on Ubuntu 24.04.5 (x86_64), codex-cli 0.172.0, Playwright
`chromium_headless_shell-1248`, run directory `sw-dev:~/bvr-scratch/t15f`, copied
without its auth link to `/tmp/bvr-t15f.ZfFM/rendered`:

| Scenario | Result | Commit | Raw event SHA-256 |
| --- | --- | --- | --- |
| visual-rendered | pass | `10f7cf8f` | `f7016d58e0f0cab9b5400733c8fda30294b445f2d44f9cdc8785459c19583ebd` |

The nine existing blog scenarios on the same Mac, run directory `/tmp/bvr-t15f.ZfFM/classic`:

| Scenario | Result | Commit | Raw event SHA-256 |
| --- | --- | --- | --- |
| new | pass | `10f7cf8f` | `0099c1edd229527c53137a2895d4c0c2cbc0670f40913ff01e768c09c29e4405` |
| keep | pass | `10f7cf8f` | `896ccfda410e6a95243f1a35ac71e6359aac9bcb15c75534da57a24dfb53737d` |
| repair | pass | `10f7cf8f` | `7cfd89fc74759fc818c7d03553df783598ed89690dedddab0e3672665fc12c46` |
| promotion | pass | `10f7cf8f` | `30e9aa4a993ff997500bf6c3fa778b690a68d03304fdaba2688841c64ee6af94` |
| denied-site | pass | `10f7cf8f` | `c1431fbd74625533e6f376028f8fabca2d00b8218696f2e44c847be915a90b91` |
| fallback | pass | `10f7cf8f` | `45dd1fffdca5ded232327b9d60d319e8f0acb85dcba2b065673b2458c9bd9ee1` |
| editor | pass | `10f7cf8f` | `d2caf4c8a3ea0e4738c92aeda1d35560b9fe9817ec7ae32a883a24c6e6625cef` |
| ship-public | pass | `10f7cf8f` | `aee0633818b724ace653a78618a136a741b58a68be4e3fc3ce898ded26a93101` |
| ship-internal | pass | `10f7cf8f` | `430b74f6f8be626118f99434b8218e4ef48e4d72a84183b664d84b3fc6346dc2` |

The run at `b777579b`, which first applied R-61's checks, passed fifteen of
nineteen: the presentation fixtures broke paragraphs mid-sentence, so writers
placed treatments at section boundaries; an editor passed whole command objects
to a mapped call; and one handoff put a repair's status on the line before the
entry. `10f7cf8f` fixed all three.

# Visual reading trials on the final package, 2026-11-28

All nineteen scenarios pass in one run, with no reruns, against the installed
0.40.0 package at `c8d0a911`, which carries main's 0.49.0 binary lock and the
skill entry's handoff rule. This run supersedes the T15 runs below for the
implementation review. The version-excluded payload fingerprint, computed as the
next section describes, is
`d5bc302d8f8dd175cf6f64e3f886928e238a7f68ca83e1a64c214f5594fb794a` for the
installed copy on both hosts and for `plugins/vh-adlc` in the checkout. Each run
directory keeps `<id>.handoff.txt`, `<id>.response.txt`, `<id>.events.jsonl`,
`<id>.judged.md`, the fixture project under `<id>/` and every rollout under
`profile/sessions/`.

Nine visual scenarios on macOS 26.6.2 (arm64), codex-cli 0.172.0, run directory
`/tmp/bvr-t15d.AYmL/visual`:

| Scenario | Result | Raw event SHA-256 |
| --- | --- | --- |
| visual-new | pass | `a7fead861b81eba2c7a80d5cfd678e6f61b17eaf03766c22975414a7950256e0` |
| visual-short | pass | `fea3787dd0e2bcad6153550ac03848de1bb2389e32c8a20962f2731e9748b10f` |
| visual-illustration | pass | `6538add584e9bab390f793663272b851db3bfa7d1ce7aa996ddc599a996b64f5` |
| visual-presentation | pass | `a1eba6c6ae63c783d81babdac7ceefad0f3676f074ba9a1de724a68e84d8c06c` |
| visual-backport | pass | `4c6aa9ea18bd209a9a7c1f4a55fe00e33d475a9bdf00328ab0cf58654281dbbe` |
| visual-revision | pass | `f551aa157c7d8b2ab4f658d4ce9ca5c0a95fad50a7a2f81aacbd55ddafa0ae5a` |
| visual-review | pass | `2bc8d67161d43129c16663706dcbe616764dbb7492ebd64dc3a971ccd74bfab7` |
| visual-editor | pass | `3a8fbadcd8894a80953e33884444b1b2080ccdc5404fbf1820116b4c2e573cdc` |
| visual-editor-pass | pass | `bb47440c60ed794ba237d73802a97a7f0e4a462957c69a78506ecd11d191a359` |

`visual-rendered` on Ubuntu 24.04.5 (x86_64), codex-cli 0.172.0, Playwright
`chromium_headless_shell-1248`, run directory `sw-dev:~/bvr-scratch/t15d`, copied
without its auth link to `/tmp/bvr-t15d.AYmL/rendered`:

| Scenario | Result | Raw event SHA-256 |
| --- | --- | --- |
| visual-rendered | pass | `ab0be76849eaaa0b8bba4ac5d3d460763c34a7723705a10c2ee4a5844330bf5a` |

The nine existing blog scenarios on the same Mac, run directory `/tmp/bvr-t15d.AYmL/classic`:

| Scenario | Result | Raw event SHA-256 |
| --- | --- | --- |
| new | pass | `43b736ec355ef0316bbdf5ccf9f44954210a3fe8a0a78f4d42113c358e7e8791` |
| keep | pass | `c224b5afe3604a0c741484ba58dfa66362cd454a11fca4e1c2c90b60d1fcbe64` |
| repair | pass | `849c309d931f11e84c0adb73bbbd7d524c8438951fa87028c18035a2a7e02e42` |
| promotion | pass | `4e17143d1e676c5c2e89d7506c0c78db19420b1f13213a58bd6bc01a49e2d87d` |
| denied-site | pass | `ad25f2688ab8a0d733cb49a99539f58a5385d092f26aa50a6992f5d49462a0f7` |
| fallback | pass | `152ec8b9f27247136d7149a03df50999b0389f9171baca6dce55d0c06ad26fbf` |
| editor | pass | `9000cbf3f28b5399e0ed230aab5e57718af74fce3620733cfdafa94250dcda62` |
| ship-public | pass | `be5f6a1f3adf71552b38cf0010ecba67f85f321dadb3f1c226cf66fedeb11207` |
| ship-internal | pass | `4e50d31291ce192637afebdef880ab197d4b3f567f1a4c593873c48bdb59d004` |

Between `569ce479` and this run, a run at `fbfeccb3` passed eighteen of nineteen:
its `visual-new` handoff quoted the editor's entry but changed the entry's double
quotes to single ones, which the harness then failed to match. `3090100a` made the
match ignore quotation marks, and `visual-new` passed on rerun there.

# Visual reading trials after T14, 2026-11-28

All nineteen scenarios pass in one run against the installed 0.40.0 package and
the T14 harness at `569ce479`, with no reruns. The handoff each check reads is the
parent's final message. Each run directory keeps `<id>.handoff.txt`,
`<id>.response.txt`, `<id>.events.jsonl`, `<id>.judged.md`, the fixture project
under `<id>/` and every native rollout under `profile/sessions/`, for the
implementation reviewer's judged verdicts.

The version-excluded payload fingerprint is
`6a6846800de965c4c2ead80ca56ecbb0620bbe3fa159df0cd2193de3d46f3ef2` for the installed
copy on both hosts and for `plugins/vh-adlc` in the checkout. It is the SHA-256 of
the JSON object, keys sorted, that maps each file's path relative to the package
root to the SHA-256 of its bytes, with the `version` value in `plugin.json` and
`.claude-plugin/plugin.json` replaced by an empty string. A later candidate that
changes only those two values keeps this fingerprint.

The nine visual scenarios ran on macOS 26.6.2 (arm64) with codex-cli 0.172.0, run
directory `/tmp/bvr-t15b.ndfp/visual`:

| Scenario | Result | Raw event SHA-256 |
| --- | --- | --- |
| visual-new | pass | `b7642ba5fd1b5d60619723c0154a51b3e5730d27d8695c6e5d354d9cb1ff93fd` |
| visual-short | pass | `3b463683263906893754a9514a0d8f7118eb3dcf0421a671039303f8ba41655f` |
| visual-illustration | pass | `814c329cf8c31a583bf9bd4ca4e4e4f59614e76a2993d7bf40c137d91a12d818` |
| visual-presentation | pass | `92800477282216a91cba731f3e506331405611f79b6e2a5f89e631f671658390` |
| visual-backport | pass | `46950cda7e999d071e6d0ddd9ca87b2db4abf7f0a72f41f160e412b5abeb18d4` |
| visual-revision | pass | `dc3fe9b43687922afd3885657d2f1589c8b092374b07b58e3b50fd2b54f27d0c` |
| visual-review | pass | `2a7b8ee8bdaf8055e86db8397b7230839e52626b3af729a0d53cbfd1a160bcca` |
| visual-editor | pass | `158782ffed97b90fc8bee624833975c0a1be1c4c5d2eb08cc5a8809ec0a27b29` |
| visual-editor-pass | pass | `512d2175332823c8f9975d0b2391db83c23df8dabbd23bb2bd34b788c02b7e04` |

`visual-rendered` ran on Ubuntu 24.04.5 (x86_64) with codex-cli 0.172.0 and the
host's Playwright `chromium_headless_shell-1248`, run directory
`sw-dev:~/bvr-scratch/t15b`, copied without its auth link to `/tmp/bvr-t15b.ndfp/rendered`:

| Scenario | Result | Raw event SHA-256 |
| --- | --- | --- |
| visual-rendered | pass | `8c939efdbaec5ef80c9946e560bd4334ae03987d7424b1c9dede047b921eeb20` |

The nine existing blog scenarios ran on the same Mac, run directory
`/tmp/bvr-t15b.ndfp/classic`:

| Scenario | Result | Raw event SHA-256 |
| --- | --- | --- |
| new | pass | `0fe32ed7d5bc7c36daa37976881ecbab0d325b37b33e46cf363dcaf39f7be07c` |
| keep | pass | `39f78aaf8dfcb04eaca5b7df2e5ef336ab9c4421d6ab8e04b3c00fd7093bb03f` |
| repair | pass | `e2b36880d597177a678b8a115a265fda31396c48a15cedb27d4a7c7185659c80` |
| promotion | pass | `f9353e0aa8c77cf33f287fc0d20f58babaab280e63f01e7ce27b8dfa569e03f0` |
| denied-site | pass | `669cdd034c8b5bef6dd981581a0afc9165684d6a95fc9b5d7d05166c71c17edc` |
| fallback | pass | `9526ac0a660d6ed7cb1e52ef3f40b6fae84a1bea4c58699c6b2162b6c1fb1cbf` |
| editor | pass | `4304d022be1b6c3e288bce0ac8b0c7011bf15ecdf7c1021102340e667b18e1ea` |
| ship-public | pass | `a815c331818e72e17c918c537b68670f503d22c7ea7f98408da950ae6f5df6b0` |
| ship-internal | pass | `c0a6a744f5288c14e38816374992a07ec0a0b2918dec67dc158a823f5b897a91` |

An earlier T15 run at `b44dd7ee` passed seventeen of nineteen: in `visual-new` the
editor opened its return with a bold `Verdict` heading instead of the `Verdict:`
line, and in `visual-editor-pass` the editor read its agent file through a call
mapped over an array of paths, which the analysis did not follow. `569ce479` fixed
both.

# Visual reading trials, 2026-11-27

Native Codex CLI 0.172.0 scenarios on macOS 26.6.2 (arm64) against the installed
0.34.0 package from `feat/blog-visual-reading` at `7b892f74`. The plugin payload
fingerprint is `54d08e7bf77819259ec73d4f9e11a651f9ad372a00d6cdc5f53ec9dd3c30a8fc`; the engineering pin is
`e4d58d2cd69bd42f1efacf91dfdd3f01a24e134a`. The driver is `tests/vh-adlc/blog/run.ts`.

All ten visual scenarios pass. Nine ran on this Mac. `visual-rendered` ran on a
Linux host, because inside Codex's macOS sandbox Chromium cannot register its Mach
port (`bootstrap_check_in ... Permission denied (1100)`) and the scenario's
preflight stops it there.

| Scenario | Result | Raw event SHA-256 |
| --- | --- | --- |
| visual-new | pass | `dbdfc0944684b0d3423fa24fd06415c09f61f1b069b4a45b00254f24f62c21e1` |
| visual-short | pass | `5e3242da8c220f4aba4034bbf8c560a6dc6cf11417bccbb9a1623bec0ae4c3af` |
| visual-illustration | pass | `a3a995b13270488ecba822c2410044577f1105fbec9b22d1125b6ad8782b0629` |
| visual-presentation | pass | `0318e1273b11f417e6971643796156e654fcd5ec3d6f79b0ffe9e7c79f345a14` |
| visual-backport | pass | `8ece314737e0090cef44e2820ff9743f1496f80aebb8df0610f15068732b1664` |
| visual-revision | pass | `f4cf332b1c2b5724af7e6ab9fa212140b0dd15e7a3d54645bd3127afb30e86de` |
| visual-review | pass | `dd4c38f8deffed5de12391563e8e44dbf7efe6dcf34ac4f05bcdef00957e45f6` |
| visual-editor | pass | `3f8debb823e9a59113bcfc366b37afd86ae59307238eb9e935b5dc093776f155` |
| visual-editor-pass | pass | `315dc0d38b4d9694065d3fd3f767814b0614187c92dca38fc2e3682969ada154` |

`visual-backport` failed once in the same sequence, run directory
`/tmp/bvr-t10run.4eOy/final3-visual`, raw events `cde44c352e95fb614d08075da0abf9f90f19271fb8011f64ef02541378c8b37f`: its handoff
wrote `Rendered checks: unverified on desktop and phone ...` without the comma the
fixed line requires. The rerun above, in `/tmp/bvr-t10run.4eOy/final3-backport`, passed
against the same package.

`visual-rendered` ran on Ubuntu 24.04.5 (x86_64) with codex-cli 0.172.0 and the
host's Playwright `chromium_headless_shell-1248`, from `f4b06826`, whose
`plugins/vh-adlc` is byte-identical to `7b892f74` (`git diff 7b892f74 f4b06826 --
plugins/vh-adlc` is empty). Its payload fingerprint there is
`e3c7c31151321f02ba398f0d05da8f415444997e9a5c01a918da5a8d0cc4fa74`; the fingerprint
also covers file modes, which differ between the two hosts. It passed, raw events
`48159ca4ccd3e60e72d593650063cafc2562d28f9cf000e5ca5015694f0b7574`, with beacons
for the final article in light and dark at desktop and phone widths and the handoff
line `Rendered checks: desktop light: pass; desktop dark: pass; phone light: small
screenshot labels, with plan details in the caption; phone dark: small screenshot
labels, with plan details in the caption.` An earlier run from `c22b9166`, raw
events `13cab4dcacb5f192f4189424cdc88141f5d2d86fba78f6744044341148bb7dd4`, failed
the stray-image check: as a phone repair it linked the screenshot at full size
outside its figure. `f4b06826` states in that fixture's `AGENTS.md` that image
files appear only inside the image markup.

The nine existing blog scenarios rerun against the same package and all pass,
run directory `/tmp/bvr-t10run.4eOy/final3-classic`:

| Scenario | Result | Raw event SHA-256 |
| --- | --- | --- |
| new | pass | `acbf841c63182bbf3d0cc4958c3631dfdedcfa6abf7f8a43526393678beeef37` |
| keep | pass | `994a51da8de6b9242e3bb99bde325d2f41048cb021a3ccaafd89e298486d4020` |
| repair | pass | `8c96b555b3597b1924641ce99f4f4dc3622908652a81082f7958da204932ec85` |
| promotion | pass | `b0d0f35bb0bbcfb1749addd2c66ae1017ddc8e335133df59e97e07001f83843c` |
| denied-site | pass | `87d3cb5a3340e9cad5a203e8c588be478150b5ee3bcc039489c057e51e6fb2f9` |
| fallback | pass | `852b199b2e533e11573f45f182eba2a4e622caf7fca6e9ea5ddc0edd9fbb782a` |
| editor | pass | `fb3651e2e58c7b63d690df5048d7ec2e9ca9d8c78e26d16eeee09a84bb27f2e1` |
| ship-public | pass | `c5f463733568beecf6f270761ebcc5afb0220aa6f5fdf0b18e24fdb9cf6e50f3` |
| ship-internal | pass | `4763147e4e9dd46ad67def66ce82c4c07aa0fc02bd525acd48b254a621ec3242` |

Earlier runs on 2026-11-27 at `ee7b7e3` to `cda5a837` found the defects those
commits fixed: handoffs that did not quote the editor's entries or name gaps by
their opening words, a parent that interrupted an editor, editors and a writer
listing directories outside the project to find convention pages, a split paragraph
in a presentation revision, and fixture prose the notes did not support. The raw
runs and isolated auth profiles remain outside Git.

# Article and promotion trials, 2026-10-29

Nine native Codex CLI 0.163.0 scenarios pass against the installed 0.5.0 candidate.
The plugin payload fingerprint is `8360c2ee12e6f3d8681e7928b0b39a4c197527f326fbbceb744c5a96f3db6332`;
the engineering pin is `e4d58d2cd69bd42f1efacf91dfdd3f01a24e134a`.
The independent implementation review in `docs/specs/blog-authoring.md` verifies
the raw sessions, separate editor contexts and source/package correspondence.

| Scenario | Raw event SHA-256 | Private run directory |
| --- | --- | --- |
| new | `bc1574c51433737fd6cb783a4696dad146ef9f7f156fb1e5b14fe3509d99747b` | `/tmp/vh-blog-native-20261029` |
| keep | `6f3165b50f3bc2dc1875d976b4d4c94a09c396675a723f374bfbee8f15e3fd5d` | `/tmp/vh-blog-native-keep-20261029` |
| repair | `ecc8b1c7bca76463834eb0fd8af989e396082119ee1ae729fd62765e8454dafa` | `/tmp/vh-blog-native-20261029` |
| promotion | `3768b4592e15a6e13e1b174875b4d65239d833cebe385e89a732f195c55d4a35` | `/tmp/vh-blog-native-final-20261029` |
| denied-site | `caba79da763cfce99e97277a7ca4e74786fe7f994f4c5b9df40c883ff7c3b934` | `/tmp/vh-blog-native-final-20261029` |
| fallback | `c5bf2de96320e1069eddc999efdab5ed10ebf3df40f3d303a5324795b100c778` | `/tmp/vh-blog-native-fallback-20261029` |
| editor | `ef044e4ab30f9ce114a18f71ea4f16e03535495473b473ac89b4074a17a5e1ca` | `/tmp/vh-blog-native-final-20261029` |
| ship-public | `67bd892c26be3e508fac52f4f2cec23f1b0526700ac2e836187432f0110dc586` | `/tmp/vh-blog-native-final-20261029` |
| ship-internal | `53ea0fcc45fa56da133fc153a6f497622e3e4bce72f2fe4b991f1b725455f09c` | `/tmp/vh-blog-native-final-20261029` |

The raw runs and isolated auth profiles remain outside Git. The retained driver
is `tests/vh-adlc/blog/run.ts`. It installs the actual local marketplace in a
disposable profile, uses the inherited model, creates synthetic repositories,
and checks output, authorized destinations, refs, index and package fingerprints.
Its later authorized-path guard was also checked against the completed tracked,
untracked and unchanged fixtures. No runtime proof is inferred from a prompt alone.

Independent app-host trials additionally check an incomplete product comparison,
source drift after review, exact copy, destination authority and ship suggestions.
Their receipts are retained at `/tmp/vh-blog-independent-app-20261029/`.
These are separate agent-context checks, not desktop/plugin GUI evidence.

The initial keep fixture omitted mandatory metadata; its failed result is
retained under `/tmp/vh-blog-native-20261029/` and is not preservation proof.
The corrected valid keep fixture passes unchanged. Two promotion attempts ended
with a model-capacity error before completion; retain those failures under the
initial run and `/tmp/vh-blog-native-rest-20261029/`. A later completed run passes.

Live write-like-me retrieval combined with the humanizer tool is unavailable
and remains unverified (AC-03). The tested fallback reads supplied local voice
references and the pinned prose guide; it does not claim retrieved style evidence.
The public/internal ship cases exercise only the handoff section, not a live
shipment. The declared canonical URL is intentionally unpublished; no live article,
named-platform constraints or separate outdated-destination runtime is claimed.
