# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- First version of the Elering integration, created from the Gladys JavaScript template.
- Electricity price device (current, next, daily average, lowest and highest price, EUR/kWh with VAT) from the Elering open data, for Estonia, Latvia, Lithuania and Finland.
- Scene trigger `price_level_changed`, scene actions `refresh_prices` and `get_cheapest_hour`, dashboard widget `price_overview`, configuration button `test_connection`.
- Descriptions and texts in English, French, German and Spanish; cover image.

### Changed

- SDK `@gladysassistant/integration-sdk` checked against its latest release (0.16.1, already current).

### Removed

- The template demo devices, the Open-Meteo example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-elering/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-elering/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-elering/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-elering/releases/tag/v1.1.0
