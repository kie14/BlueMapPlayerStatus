# BlueMap Player Status

A Paper add-on that enhances BlueMap's existing player markers with live player statistics without replacing their head icons.

## Features

- Direction arrow around the native player head, with camera projection when available and a north-relative fallback.
- Red health, yellow hunger and silver armour bars.
- Live block coordinates (X, Y, Z).
- UUID-based matching and automatic removal of stale overlays.
- Configurable server update interval (one second by default).

## Requirements

Paper, BlueMap with native live player markers enabled, and Java 21 or newer for the build. The web extension targets BlueMap 5.31's native marker structure. The compile-time dependencies are Paper API 1.21.8 and BlueMap API 2.7.3. Compatibility with other versions is not guaranteed.

## Build

With Maven and JDK 21 installed:

```sh
mvn clean package
```

On Windows with Docker Desktop, alternatively run:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

The resulting artifact is `target/bluemap-player-status-1.0.1.jar`.

## Installation

1. Stop the Minecraft server and remove any previous version of this add-on.
2. Copy the JAR into the server's `plugins` directory and start the server.
3. Set `webroot` in `plugins/BlueMapPlayerStatus/config.yml` to the actual BlueMap webroot. The supplied default is `/data/bluemap/web` for Docker; a typical non-Docker installation uses `bluemap/web`.
4. Append these entries to the existing lists in BlueMap's `webapp.conf` (do not duplicate keys):

```hocon
scripts: [ "player-status/status.js" ]
styles: [ "player-status/status.css" ]
```

5. Restart the server and hard-refresh the map in your browser.

The add-on installs its web assets automatically on startup. No map re-render is needed.

## Configuration

```yaml
webroot: /data/bluemap/web
update-ticks: 20
hide-sneaking: true
require-atomic-move: false
```

The permission `bluemapplayerstatus.share` defaults to true. Deny it for players whose statistics should not be published. Invisible, spectator, dead and vanished players are excluded; sneaking players are excluded by default, as are players hidden by the BlueMap API. Verify compatibility with any additional vanish plugin.

## Privacy and caching

The `player-status/players.json` endpoint exposes eligible players' UUIDs, health, hunger, armour and exact in-game coordinates to map visitors. Restrict access to the entire map and endpoint if needed. Bypass proxy caching for this endpoint. Removing the add-on requires removing its script/style entries and deleting the generated `player-status` directory to prevent stale data exposure.

## Compatibility and release status

Version 1.0.1 retains the last valid browser snapshot for up to five seconds, isolates marker failures, and logs non-atomic filesystem fallback once. Set hide-sneaking to false only if you want to publish sneaking players whose BlueMap visibility permits it. Set require-atomic-move to true only on a filesystem supporting atomic replacement; otherwise startup or publishing may fail. The underlying intermittent web-server error is not proven resolved. JavaScript syntax is checked; the Maven build and live runtime have not been independently verified for this release. The web integration relies on BlueMap 5.31 internals and may require updates for later releases. Test before production use.
