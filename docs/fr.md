# Elering

Prix de l'électricité estoniens (marché Nord Pool, jour suivant) issus des données ouvertes d'Elering. Accès cloud, sans compte ni clé d'API.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Elering** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

- **Zone de prix** : Estonie, Lettonie, Lituanie ou Finlande.
- **TVA (%)** : ajoutée au prix du marché (Estonie : 24 %).
- **Prix bas jusqu'à / Prix élevé à partir de (EUR/kWh)** : seuils, TVA incluse, qui définissent le niveau de prix.

Le bouton **Tester la connexion à Elering** vérifie que les prix se chargent.

## Utilisation

Créez l'appareil **Electricity price (Elering)** depuis l'onglet Découverte. Il publie, en EUR/kWh TVA incluse : le prix actuel, le prix suivant, et les prix moyen, minimum et maximum du jour (heure estonienne). Les valeurs sont rafraîchies chaque minute ; les prix sont rechargés depuis Elering toutes les 30 minutes et conservés si Elering est injoignable.

## Scènes et tableaux de bord

- **Déclencheur « Niveau du prix de l'électricité modifié »** : se déclenche quand le prix passe de bas à normal ou élevé (ou inversement). Filtre sur le nouveau niveau ; variables : `level`, `previous_level`, `price`.
- **Action « Actualiser les prix de l'électricité »** : recharge les prix maintenant. Sortie : `price`.
- **Action « Trouver l'heure la moins chère »** : regarde 1 à 48 heures devant. Sorties : `found`, `price`, `start_time` (heure de Tallinn), `hours_from_now`.
- **Widget « Prix de l'électricité »** : prix actuel en direct, niveau, créneaux le moins et le plus cher du jour, bouton d'actualisation.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-elering/issues).
