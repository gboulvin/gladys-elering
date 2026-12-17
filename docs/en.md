# Elering

Estonian electricity prices (Nord Pool day-ahead market) from the Elering open data. Cloud access, no account, no API key.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Elering** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

- **Price zone**: Estonia, Latvia, Lithuania or Finland.
- **VAT (%)**: added to the market price (Estonia: 24 %).
- **Cheap price below / Expensive price from (EUR/kWh)**: thresholds, VAT included, that define the price level.

The **Test the Elering connection** button checks that the prices can be loaded.

## Usage

Create the device **Electricity price (Elering)** from the Discovery tab. It publishes, in EUR/kWh with VAT: the current price, the next price, and the average, lowest and highest prices of the day (Estonian time). Values refresh every minute; prices are reloaded from Elering every 30 minutes, and kept if Elering is unreachable.

## Scenes and dashboards

- **Trigger "Electricity price level changed"**: fires when the price moves between cheap, normal and expensive. Filter on the new level; variables: `level`, `previous_level`, `price`.
- **Action "Refresh electricity prices"**: reloads the prices now. Output: `price`.
- **Action "Find the cheapest hour"**: looks ahead 1 to 48 hours. Outputs: `found`, `price`, `start_time` (Tallinn time), `hours_from_now`.
- **Widget "Electricity price"**: live current price, level, cheapest and dearest slots of the day, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-elering/issues).
