# Elering

Estnische Strompreise (Nord-Pool-Day-Ahead-Markt) aus den offenen Daten von Elering. Cloud-Zugriff, ohne Konto und ohne API-Schlüssel.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Elering** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

- **Preiszone**: Estland, Lettland, Litauen oder Finnland.
- **MwSt. (%)**: wird auf den Marktpreis aufgeschlagen (Estland: 24 %).
- **Günstig bis / Teuer ab (EUR/kWh)**: Schwellen inklusive MwSt., die das Preisniveau festlegen.

Die Schaltfläche **Verbindung zu Elering testen** prüft, ob die Preise geladen werden können.

## Verwendung

Legen Sie das Gerät **Electricity price (Elering)** im Tab Erkennung an. Es veröffentlicht in EUR/kWh inklusive MwSt.: aktuellen Preis, nächsten Preis sowie Durchschnitt, Minimum und Maximum des Tages (estnische Zeit). Die Werte werden jede Minute aktualisiert; die Preise werden alle 30 Minuten von Elering neu geladen und bleiben bei einem Ausfall erhalten.

## Szenen und Dashboards

- **Auslöser „Strompreisniveau geändert“**: löst aus, wenn der Preis zwischen günstig, normal und teuer wechselt. Filter auf das neue Niveau; Variablen: `level`, `previous_level`, `price`.
- **Aktion „Strompreise aktualisieren“**: lädt die Preise sofort neu. Ausgabe: `price`.
- **Aktion „Günstigste Stunde finden“**: schaut 1 bis 48 Stunden voraus. Ausgaben: `found`, `price`, `start_time` (Zeit in Tallinn), `hours_from_now`.
- **Widget „Strompreis“**: aktueller Preis live, Niveau, günstigster und teuerster Zeitraum des Tages und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-elering/issues).
