---
title: Open your site on your phone
description: Run Subito with --host and open your site on a phone or tablet in the same Wi-Fi. Changes show up on every device when you save.
menu: Open it on your phone
animation: phone
---

## Start it with --host

By default only your own computer can open the page. Add `--host` to allow other devices:

```sh
pnpm subito --host
```

```text
  Local    http://localhost:3000
  Network  http://192.168.1.20:3000
```

Open the network address on a phone in the same Wi-Fi. When you save a file, every open page updates.

To always do this, set `host: true` in the [config](../config/).

> Everyone on that network can then read your project's source code. Use it only on networks you trust.

## If the page does not load

- **Firewall:** allow Node when your computer asks, or in its firewall settings
- **Another network:** check that the phone uses the same Wi-Fi and not mobile data. Guest networks often keep devices apart
- **“Forbidden”:** use the IP address and not the name of your computer. To use a name, set it as `host`

## What is different from localhost

Browsers allow some features only on `localhost` or HTTPS, such as the camera, the location and service workers. They do not work at a network address.
