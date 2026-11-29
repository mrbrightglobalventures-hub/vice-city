import { MissionDef } from './types';

export const MISSIONS: MissionDef[] = [
  {
    id: 1,
    title: 'Street Introduction',
    subtitle: 'Neon Strip · Starter Contract',
    description:
      'Get your bearings on the Neon Strip. Enter the White Wedding Limousine parked beside you and cruise through the boulevard checkpoints.',
    objectiveText: 'Enter the White Wedding Limousine beside you.',
    rewardMoney: 500,
    startPos: { x: 0, z: 10 },
    targetPos: { x: 0, z: -60 },
    type: 'intro_drive',
  },
  {
    id: 2,
    title: 'Getaway Driver',
    subtitle: 'Westside Extraction · High Speed',
    description:
      'A crew courier needs an urgent ride out of downtown. Drive across the city to the Westside Safehouse while dodging avenue traffic.',
    objectiveText: 'Drive to the Westside Safehouse.',
    rewardMoney: 1200,
    unlockVehicle: 'sedan',
    startPos: { x: 0, z: 0 },
    targetPos: { x: -102, z: 34 },
    type: 'getaway',
  },
  {
    id: 3,
    title: 'Gang Territory',
    subtitle: 'Waterfront Plaza · Armed Assault',
    description:
      'Red Syndicate enforcers have locked down the Waterfront Plaza east of the canal. Cross the bridge and clear out all 5 hostiles.',
    objectiveText: 'Eliminate all Red Syndicate enforcers at Waterfront Plaza.',
    rewardMoney: 2000,
    unlockWeapon: 'rifle',
    startPos: { x: -102, z: 34 },
    targetPos: { x: 114, z: 30 },
    type: 'gang_clear',
  },
  {
    id: 4,
    title: 'Police Escape',
    subtitle: '3-Star Heat · Desert Run',
    description:
      'VCSD units have flagged your plates! Shake the pursuing patrol cruisers and reach the Canyon Outpost in the Desert Outskirts.',
    objectiveText: 'Escape the police pursuit and reach Canyon Outpost.',
    rewardMoney: 3000,
    unlockVehicle: 'suv',
    unlockWeapon: 'shotgun',
    startPos: { x: 0, z: 0 },
    targetPos: { x: -158, z: -156 },
    type: 'police_escape',
  },
  {
    id: 5,
    title: 'Final Delivery',
    subtitle: 'Dominion Heist · Grand Finale',
    description:
      'Intercept the Syndicate Ledger at the Apex Fuel desert depot, then deliver it to the Mirage Penthouse dock under heavy heat.',
    objectiveText: 'Collect the Syndicate Ledger at Apex Fuel.',
    rewardMoney: 5000,
    unlockVehicle: 'motorcycle',
    startPos: { x: 30, z: -152 },
    targetPos: { x: 24, z: -24 },
    type: 'final_delivery',
  },
];
